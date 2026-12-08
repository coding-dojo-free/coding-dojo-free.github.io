/* 対戦モード。正解すると問題の分野の色の玉がもらえ、自分の盤に置いて3つそろえると、
   はじけたブロックが同じ色・同じ列で相手へ飛ぶ。どちらかの盤が10段に達したら終わり。
   盤の計算は パズル.js、盤の表示は 盤.js。勝敗や連鎖は、復習の箱には影響しない。
   状態は appState.battle。画面の部品は試合の始めに一度だけ作り、変わった部分だけを書き換える。 */
(function () {
  var app = window.StudyApp;
  var fx = window.StudyFx;
  var ui = window.StudyUI;
  var sound = window.StudySound;
  var puzzle = window.StudyPuzzle;

  var OPPONENTS = {
    minarai: { name: "見習い", level: "やさしい", line: "いっしょに、がんばろう。", shift: -0.15, low: 0.20, high: 0.85, every: [10, 14], skill: 0.2 },
    shihandai: { name: "師範代", level: "ふつう", line: "手かげんはしないぞ。", shift: 0, low: 0.30, high: 0.85, every: [8, 12], skill: 0.5 },
    shihan: { name: "師範", level: "つよい", line: "すべて見切っておる。", shift: 0.10, low: 0.30, high: 0.90, every: [6, 9], skill: 0.8 }
  };
  // 分野とブロックの色。ここに無い分野には、空いている色を順に当てる
  var COLORS = { git: 1, python: 2, gas: 3, html: 4, ai: 5, web: 6 };
  var START_ROWS = 3;
  var CATEGORY_COUNT = 4;
  var FAST_MS = 5000;
  var PLACE_MS = 7000;
  var WARN_MS = 2500;
  var DANGER_ROWS = 7;
  var D = null;                 // いまの試合の画面部品
  var clock = { frame: 0, last: 0, tasks: [] };

  function state() { return app.getState(); }
  function h(tag, attrs, children) { return app.h(tag, attrs, children); }
  function round2(number) { return Math.round(number * 100) / 100; }
  function foe() { return OPPONENTS[state().battle.opponent]; }
  function other(who) { return who === "me" ? "foe" : "me"; }

  function colorOf(category) {
    if (COLORS[category]) return COLORS[category];
    var rest = window.QUESTION_BANK.categories.map(function (item) { return item.category; }).filter(function (id) { return !COLORS[id]; });
    return Math.max(0, rest.indexOf(category)) % 6 + 1;
  }

  /* ---- 強さ ---- */
  function baseAccuracy() {
    var recent = state().save.recentAnswers;
    if (recent.length < 20) return 0.55;
    var ok = 0;
    recent.slice(-20).forEach(function (value) { if (value) ok += 1; });
    return round2(Math.min(0.85, Math.max(0.30, ok / 20 - 0.05)));
  }

  function opponentAccuracy(id) {
    var one = OPPONENTS[id];
    return round2(Math.min(one.high, Math.max(one.low, baseAccuracy() + one.shift)));
  }

  function reasonLine(quiz) {
    var question = quiz.question;
    var reason = app.wrongReasonText(question, quiz.response);
    if (reason) return reason;
    var parts = String(question.explain || "").split("。");
    return parts[0] + (question.explain.indexOf("。") !== -1 ? "。" : "");
  }

  function headText(text) {
    var value = String(text || "");
    return value.length <= 24 ? value : value.slice(0, 24) + "…";
  }

  // 出題の順番。復習が来ている問題(最大3問)の分野を優先して、1試合4分野にしぼる
  function buildQueue() {
    var pool = app.battleCandidates();
    var due = app.shuffle(pool.filter(function (question) { return app.isDue(question); })).slice(0, 3);
    var categories = [];
    due.concat(app.shuffle(pool)).forEach(function (question) {
      if (categories.length < CATEGORY_COUNT && categories.indexOf(question.category) === -1) categories.push(question.category);
    });
    var dueIds = {};
    due.forEach(function (question) { dueIds[question.id] = true; });
    var rest = app.shuffle(pool.filter(function (question) { return categories.indexOf(question.category) !== -1 && !dueIds[question.id]; }));
    return due.concat(rest);
  }

  // 問題に終わりはない。一巡したら、並びを変えてもう一度出す
  function questionAt(battle, index) {
    while (index >= battle.queue.length) battle.queue = battle.queue.concat(app.shuffle(battle.base));
    return battle.queue[index];
  }

  // 盤に使う色。分野が少ないときは、ほかの色を足して4色にする
  function matchColors(queue) {
    var colors = [];
    queue.forEach(function (question) {
      var color = colorOf(question.category);
      if (colors.indexOf(color) === -1) colors.push(color);
    });
    for (var i = 1; i <= 6 && colors.length < CATEGORY_COUNT; i++) if (colors.indexOf(i) === -1) colors.push(i);
    return colors;
  }

  /* ---- 時計。試合の中の待ち時間はすべてここで数える ---- */
  function at(ms, run) { clock.tasks.push({ time: state().battle.now + ms, run: run }); }

  function startClock() {
    stopClock();
    clock.last = performance.now();
    clock.frame = requestAnimationFrame(tick);
  }

  function stopClock() {
    cancelAnimationFrame(clock.frame);
    clock.frame = 0;
    clock.tasks = [];
  }

  function tick(now) {
    clock.frame = requestAnimationFrame(tick);
    var passed = Math.max(0, Math.min(100, now - clock.last));
    clock.last = now;
    var battle = state().battle;
    if (!battle || state().screen !== "battle") { stopClock(); return; }
    if (state().pause || state().termPopup || state().dictionary) return;
    battle.now += passed;
    var ready = clock.tasks.filter(function (task) { return task.time <= battle.now; });
    clock.tasks = clock.tasks.filter(function (task) { return task.time > battle.now; });
    ready.sort(function (a, b) { return a.time - b.time; }).forEach(function (task) { if (clock.frame) task.run(); });
    if (clock.frame && battle.phase === "play") step(battle, passed);
  }

  /* ---- 毎コマの進行 ---- */
  function step(battle, passed) {
    if (!battle.waiting) cpuTick(battle, passed);
    // 自分の玉を置いている間と、はじけている間は、相手のブロックを待たせる(打ち消せるように)
    if (battle.phase === "play" && battle.pending.me.length && battle.now >= battle.landAt && !battle.busy.me && !battle.pick) land("me");
    if (battle.phase === "play" && battle.pending.foe.length && !battle.busy.foe) land("foe");
    if (battle.phase === "play" && battle.pick) pickTick(battle, passed);
  }

  function newCpuTurn(battle) {
    var every = OPPONENTS[battle.opponent].every;
    battle.cpu = { passed: 0, length: (every[0] + Math.random() * (every[1] - every[0])) * 1000 };
  }

  function cpuTick(battle, passed) {
    var cpu = battle.cpu;
    cpu.passed += passed;
    if (cpu.passed >= cpu.length && !battle.busy.foe) {
      newCpuTurn(battle);
      cpuMove(battle);
    }
    paintGauge(battle);
  }

  function cpuMove(battle) {
    if (Math.random() >= battle.accuracy) {
      say("ミス!");
      mood("foe", "lose", 1200);
      return;
    }
    var color = battle.colors[Math.floor(Math.random() * battle.colors.length)];
    var list = puzzle.options(battle.boards.foe, color);
    if (!list.length) { finish("player"); return; }
    var pick = Math.random() < foe().skill ? list[0] : list[Math.floor(Math.random() * list.length)];
    play("foe", pick.result, Math.max(0, pick.result.chain - 1));
  }

  /* ---- 試合 ---- */
  function newBattle(base, opponent, accuracy, weaker) {
    stopClock();
    var colors = matchColors(base);
    state().battle = {
      id: (state().battle ? state().battle.id : 0) + 1,
      phase: base.length ? "count" : "empty",
      opponent: opponent, accuracy: accuracy, weaker: !!weaker,
      base: base.slice(), queue: base.slice(), cursor: 0, answered: 0, colors: colors,
      boards: { me: puzzle.create(START_ROWS, colors, Math.random), foe: puzzle.create(START_ROWS, colors, Math.random) },
      pending: { me: [], foe: [] }, busy: { me: null, foe: null }, pick: null, landAt: 0,
      combo: 0, best: 0, chain: 0, right: 0, fast: 0, sent: 0, wrongs: [],
      now: 0, askedAt: 0, askPassed: 0, cpu: null, waiting: false, winner: ""
    };
    state().xpGained = 0;
    state().quiz = null;
    state().quizNext = null;
    state().afterGrade = onGrade;
    app.setScreen("battle");
  }

  function openBattle() {
    state().battle = { id: state().battle ? state().battle.id + 1 : 1, phase: "select", opponent: state().save.opponents.last };
    state().quiz = null;
    state().quizNext = null;
    state().afterGrade = null;
    app.setScreen("battle");
  }

  function startAgainst(id) {
    state().save.opponents.last = id;
    app.userPersist();
    newBattle(buildQueue(), id, opponentAccuracy(id), false);
  }

  function rematchWeaker() {
    var battle = state().battle;
    newBattle(battle.base.slice(), battle.opponent, Math.max(0.20, round2(battle.accuracy - 0.15)), true);
  }

  function resumeBattle() {
    state().afterGrade = onGrade;
    state().quizNext = null;
    app.setScreen("battle");
  }

  function countdown() {
    var battle = state().battle;
    battle.phase = "count";
    ["3", "2", "1", "はじめ!"].forEach(function (text, index) {
      at(index * 700, function () {
        var node = fx.bigCount(text, index === 3);
        sound.play(index === 3 ? "go" : "count");
        at(index === 3 ? 560 : 660, function () { node.remove(); });
      });
    });
    at(2700, function () {
      battle.phase = "play";
      newCpuTurn(battle);
      ask();
      if (window.StudyUI) StudyUI.paintShell("battle");
    });
  }

  function ask() {
    var battle = state().battle;
    battle.waiting = false;
    state().quizNext = null;
    app.beginQuiz(questionAt(battle, battle.cursor), false);
    battle.askedAt = battle.now;
    paintQuestion();
    paintTop();
  }

  // 採点が終わった瞬間に呼ばれる
  function onGrade(quiz) {
    var battle = state().battle;
    if (!battle || battle.phase !== "play" || state().screen !== "battle") return;
    battle.isFast = battle.now - battle.askedAt <= FAST_MS;
    battle.answered += 1;
    paintQuestion();
    if (!quiz.result.correct) {
      battle.combo = 0;
      battle.wrongs.push({ id: quiz.question.id, prompt: quiz.question.prompt, line: reasonLine(quiz) });
      sound.play("ng");
      fx.shakeX(D.ask.querySelector(".miss"));
      at(100, function () { fx.stamp("不正解", "ng", 800, 66); });
      paintTop();
      if (state().save.settings.waitOnMiss) {
        battle.waiting = true;
        state().quizNext = nextQuestion;
        D.ask.appendChild(ui.button("次へ", "main", nextQuestion, { id: "next-button" }));
      } else at(1500, nextQuestion);
      return;
    }
    battle.combo += 1;
    battle.right += 1;
    battle.best = Math.max(battle.best, battle.combo);
    if (battle.isFast) battle.fast += 1;
    paintTop();
    sound.play("ok");
    fx.pop(D.ask.querySelector(".right") || D.ask);
    fx.stamp("正解!", "", 480, 66);
    mood("me", "happy", 900);
    battle.placing = colorOf(quiz.question.category);
    at(500, startPlace);
  }

  /* ---- 玉を置く ---- */
  function startPlace() {
    var battle = state().battle;
    if (!battle || battle.phase !== "play") return;
    var list = puzzle.options(battle.boards.me, battle.placing);
    if (!list.length) { finish("cpu"); return; }
    if (state().save.settings.autoPlace) {
      D.me.preview(list[0], battle.placing);
      at(400, function () { settle(list[0]); });
      return;
    }
    battle.pick = { list: list, col: 2, side: false, left: PLACE_MS };
    if (!option(2, false)) { battle.pick.col = list[0].col; battle.pick.side = list[0].side; }
    paintPlace();
  }

  function option(col, side) {
    return state().battle.pick.list.filter(function (one) { return one.col === col && one.side === side; })[0] || null;
  }

  function paintPlace() {
    var color = state().battle.placing;
    D.pair = h("div", { className: "pair" }, [h("div", { className: "block b" + color }), h("div", { className: "block b" + color })]);
    D.hint = h("div", { className: "hint", "aria-live": "polite" });
    D.time = h("i");
    D.root.className = "view battle";
    D.ask.className = "ask ui-panel";
    D.ask.replaceChildren(h("div", { className: "put" }, [
      D.pair, D.hint,
      h("div", { className: "pads" }, [
        ui.button("◀", "sub", function () { moveBy(-1); }, { id: "put-left", "aria-label": "左へ" }),
        ui.button("回す", "sub", turn, { id: "put-turn" }),
        ui.button("▶", "sub", function () { moveBy(1); }, { id: "put-right", "aria-label": "右へ" }),
        ui.button("落とす", "main go", letGo, { id: "put-go" })
      ]),
      h("div", { className: "time" }, [D.time])
    ]));
    D.me.board.className = "board picking";
    moveTo(state().battle.pick.col, state().battle.pick.side);
  }

  function moveTo(col, side) {
    var battle = state().battle;
    col = Math.max(0, Math.min(side ? puzzle.COLS - 2 : puzzle.COLS - 1, col));
    battle.pick.col = col;
    battle.pick.side = side;
    var one = option(col, side);
    D.pair.className = "pair" + (side ? "" : " up");
    D.me.preview(one, battle.placing);
    if (!one) { D.hint.replaceChildren(document.createTextNode("ここには置けない")); return; }
    var burst = one.result.burst;
    D.hint.replaceChildren(
      document.createTextNode(burst ? burst + "個はじける" + (one.result.chain > 1 ? "・" + one.result.chain + "連鎖!" : "") : "まだ消えない"),
      h("small", { text: burst ? "はじけた色が、そのまま相手へ飛ぶ" : "同じ色を2つ、相手へ送る" })
    );
  }
  function moveBy(step) { var pick = state().battle.pick; if (pick) moveTo(pick.col + step, pick.side); }
  function turn() { var pick = state().battle.pick; if (pick) moveTo(pick.col, !pick.side); }

  function letGo() {
    var battle = state().battle;
    if (!battle || !battle.pick) return;
    var one = option(battle.pick.col, battle.pick.side);
    if (!one) { sound.play("ng"); return; }
    settle(one);
  }

  function pickTick(battle, passed) {
    battle.pick.left -= passed;
    D.time.style.transform = "scaleX(" + Math.max(0, battle.pick.left / PLACE_MS) + ")";
    if (battle.pick.left <= 0) settle(option(battle.pick.col, battle.pick.side) || battle.pick.list[0]);
  }

  function settle(one) {
    var battle = state().battle;
    battle.pick = null;
    battle.placing = 0;
    D.me.preview(null);
    D.me.board.className = "board";
    if (battle.isFast) fx.stamp("速攻! +1", "fast", 520, 46);
    var bonus = (battle.combo >= 3 ? 1 : 0) + (battle.isFast ? 1 : 0) + Math.max(0, one.result.chain - 1);
    D.ask.querySelectorAll("button").forEach(function (node) { node.disabled = true; });
    play("me", one.result, bonus);
  }

  /* ---- 落とす → はじける(連鎖) → 同じ色のまま飛ぶ ---- */
  function play(who, result, bonus) {
    var battle = state().battle;
    var mine = D[who], yours = D[other(who)];
    var time = 430;
    battle.busy[who] = { result: result, bonus: bonus };
    mine.paint(result.start, 11);
    at(230, function () { sound.play("land"); fx.thud(mine.board); });
    result.steps.forEach(function (one, index) {
      at(time, function () {
        mine.pop(one.cells);
        sound.play("combo", index + 1);
        if (result.chain > 1) fx.stamp((index + 1) + "連鎖!", "combo-s", 620, 24, Math.min(1.7, 0.9 + index * 0.25));
        if (index >= 2) mine.flash(0.2, 80);
      });
      at(time + 300, function () {
        mine.paint(one.after);
        window.StudyBoard.flyCells(mine, one.cells, yours);
        sound.play("fly");
      });
      time += 660;
    });
    at(time + (result.steps.length ? 60 : 0), function () { resolve(who, true); });
  }

  // はじけ終わった結果を盤に確定し、相手へ送る
  function resolve(who, show) {
    var battle = state().battle;
    var doing = battle.busy[who];
    if (!doing) return;
    battle.busy[who] = null;
    battle.boards[who] = doing.result.board;
    var list = puzzle.attack(doing.result, doing.bonus);
    if (show) {
      D[who].paint(doing.result.board);
      if (!doing.result.steps.length) {
        window.StudyBoard.flyCells(D[who], doing.result.placed, D[other(who)]);
        sound.play("fly");
      }
    }
    // こちらへ落ちてくる途中のブロックがあれば、先に打ち消す
    var cut = Math.min(battle.pending[who].length, list.length);
    if (cut) {
      battle.pending[who].splice(0, cut);
      list.splice(0, cut);
      if (show) {
        D[who].incoming(battle.pending[who]);
        fx.stamp("打ち消し " + cut, "fast", 700, 34);
      }
    }
    battle.pending[other(who)] = battle.pending[other(who)].concat(list);
    if (who === "me") {
      battle.sent += list.length;
      battle.chain = Math.max(battle.chain, doing.result.chain);
      if (puzzle.full(battle.boards.me)) { if (show) finish("cpu"); return; }
      if (show) at(500, nextQuestion);
    } else {
      if (puzzle.full(battle.boards.foe)) { if (show) finish("player"); return; }
      battle.landAt = battle.now + WARN_MS;
      if (show && list.length) {
        D.me.incoming(battle.pending.me);
        sound.play("warn");
        mood("foe", "happy", 1200);
      }
    }
  }

  // 送られたブロックが積もる
  function land(side) {
    var battle = state().battle;
    var list = battle.pending[side];
    battle.pending[side] = [];
    battle.boards[side] = puzzle.receive(battle.boards[side], list).board;
    D[side].incoming([]);
    D[side].paint(battle.boards[side], 11);
    mood(side, "worry", 1000);
    at(240, function () { sound.play("land"); fx.thud(D[side].board, list.length > 5); });
    if (side === "me" && state().save.settings.vibrate && navigator.vibrate && !fx.isCalm()) navigator.vibrate(40);
    if (puzzle.full(battle.boards[side])) finish(side === "me" ? "cpu" : "player");
  }

  function nextQuestion() {
    var battle = state().battle;
    if (!battle || battle.phase !== "play") return;
    battle.cursor += 1;
    ask();
  }

  function finish(winner) {
    var battle = state().battle;
    if (!battle || battle.phase !== "play") return;
    battle.phase = "over";
    battle.winner = winner;
    battle.pick = null;
    state().quiz = null;
    state().quizNext = null;
    D.ask.inert = true;
    D.me.preview(null);
    var save = state().save;
    if (winner === "player") {
      save.battleRecord.wins += 1;
      save.opponents.wins[battle.opponent] = (save.opponents.wins[battle.opponent] || 0) + 1;
      app.addXp(30);
    } else save.battleRecord.losses += 1;
    app.persist();
    D.me.incoming([]);
    D.foe.incoming([]);
    at(1000, showResult);
  }

  /* ---- 画面 ---- */
  function mood(who, name, ms) {
    var battle = state().battle;
    if (!D || D.moods[who] === name && !ms) return;
    D.moods[who] = name;
    D.faces[who].forEach(function (node) {
      var kind = who === "me" ? "me" : battle.opponent;
      var canvas = window.StudyDots ? StudyDots.face(kind, name, who === "me" ? app.rankName() : "") : fx.face(kind, name);
      node.replaceChildren(canvas);
    });
    if (name === "happy" || name === "win") D.faces[who].forEach(function (node) { fx.move(node, [{ transform: "none" }, { transform: "translateY(-10%)" }, { transform: "none" }], 320); });
    if (ms) at(ms, function () { if (battle.phase === "play" && D.moods[who] === name) mood(who, usual(who)); });
  }
  function usual(who) { return puzzle.height(state().battle.boards[who]) >= DANGER_ROWS ? "worry" : "normal"; }

  function say(text) {
    D.say.textContent = text;
    at(1200, function () { if (D.say.textContent === text) D.say.textContent = ""; });
    if (D.say.offsetParent === null) fx.stamp("相手 " + text, "note", 700, 16);
  }

  function paintTop() {
    var battle = state().battle;
    D.number.textContent = battle.cursor + 1;
    var upcoming = questionAt(battle, battle.cursor + 1);
    D.next.replaceChildren(h("span", { text: "次の色" }), h("i", { className: "block b" + colorOf(upcoming.category) }));
    var hot = battle.combo >= 2;
    D.combo.textContent = battle.combo;
    D.center.className = "center" + (hot ? " hot" : "");
  }

  function paintGauge(battle) {
    var rate = Math.min(1, battle.cpu.passed / battle.cpu.length);
    D.gauges.forEach(function (node) { node.style.transform = "scaleX(" + rate + ")"; });
  }

  function paintQuestion() {
    var quiz = state().quiz;
    if (!quiz) { D.ask.replaceChildren(h("p", { className: "ready", text: "よーい…" })); return; }
    var hasCode = !!quiz.question.code;
    var nodes = [ui.questionHead(quiz.question, "", colorOf(quiz.question.category))].concat(ui.questionNodes(quiz, { oneTap: true }));
    D.ask.className = "ask ui-panel" + (hasCode ? " has-code" : "");
    D.root.className = "view battle";
    if (hasCode && quiz.question.type !== "bug_line") {
      nodes = [h("div", { className: "ask-left" }, nodes.slice(0, 2))].concat(nodes.slice(2));
    }
    D.ask.replaceChildren.apply(D.ask, nodes);
    if (quiz.phase === "ask") D.ask.scrollTop = 0;
    // 長い答えは先に1列にしてから、入りきらなければ盤を縮める
    fitChoices();
    if (askOverflows()) D.root.className = "view battle tight";
    fitChoices();
    if (askOverflows()) D.root.className = "view battle tight tighter";
    fitChoices();
    if (quiz.phase === "ask") fx.move(D.ask, [{ opacity: 0.2 }, { opacity: 1 }], 150);
  }

  function askOverflows() {
    if (!D || !D.ask) return false;
    if (D.ask.scrollHeight > D.ask.clientHeight + 2) return true;
    var last = D.ask.querySelector(".choices .ui-btn:last-child");
    return !!last && last.getBoundingClientRect().bottom > window.innerHeight - 4;
  }

  function fitChoices() {
    var choices = D && D.ask && D.ask.querySelector(".choices");
    if (!choices) return;
    choices.classList.remove("stack", "dense");
    var hand = window.matchMedia("(max-width: 799px), (max-aspect-ratio: 1/1), ((max-height: 500px) and (min-aspect-ratio: 1/1))").matches;
    if (!hand || choices.children.length < 2) return;
    var spans = choices.querySelectorAll("span");
    var long = Array.prototype.some.call(spans, function (span) {
      return span.textContent.replace(/\s/g, "").length > 10;
    });
    if (!long) return;
    choices.classList.add("stack");
    var wrapped = Array.prototype.some.call(spans, function (span) {
      var range = document.createRange();
      range.selectNodeContents(span);
      return range.getClientRects().length > 2;
    });
    if (wrapped) choices.classList.add("dense");
  }

  function buildMatch() {
    var battle = state().battle;
    var one = foe();
    D = { moods: {}, faces: { me: [], foe: [] }, gauges: [] };
    function faceNode(who) {
      var node = h("div", { className: "face f-" + who });
      D.faces[who].push(node);
      return node;
    }
    function gauge(className, label) {
      var bar = h("i");
      D.gauges.push(bar);
      return h("div", { className: "gauge " + className }, [h("span", { text: label }), h("div", {}, [bar])]);
    }
    D.me = window.StudyBoard.view("me", DANGER_ROWS);
    D.foe = window.StudyBoard.view("cpu", DANGER_ROWS);
    D.next = h("div", { className: "next" });
    D.lane = h("div", { className: "lane" });
    D.ask = h("div", { className: "ask ui-panel", "data-scroll": "ask" });
    D.number = h("span", { className: "num", text: "1" });
    D.combo = h("span", { className: "num", text: "0" });
    D.say = h("div", { className: "say" });
    D.center = h("div", { className: "center" }, [
      h("div", { className: "qno" }, [document.createTextNode("問 "), D.number]),
      h("div", { className: "vs" }, [h("b", { text: "VS" })]),
      h("div", { className: "combo" }, [document.createTextNode("コンボ ×"), D.combo])
    ]);
    D.over = h("div", { className: "over" });
    D.root = h("section", { className: "view battle" }, [
      h("div", { className: "top" }, [
        h("div", { className: "who" }, [faceNode("me"), h("span", { text: "あなた" })]),
        D.center,
        h("div", { className: "who r" }, [h("span", { text: one.name }), faceNode("foe")])
      ]),
      h("div", { className: "mid" }, [
        h("div", { className: "corner" }, [faceNode("me"), D.next, gauge("", one.name + "の番まで")]),
        D.me.root, D.lane, D.foe.root,
        h("div", { className: "corner" }, [faceNode("foe"), D.say, h("div", { className: "gauge blank", "aria-hidden": "true" }, [h("span", { text: "　" }), h("div")])])
      ]),
      gauge("m", "相手の番まで"),
      D.ask,
      D.over
    ]);
    D.me.paint(battle.boards.me);
    D.foe.paint(battle.boards.foe);
    D.me.incoming(battle.pending.me);
    var drag = null;
    var ignoreClick = false;
    D.me.grid.addEventListener("pointerdown", function (event) {
      if (!state().battle || !state().battle.pick) return;
      if (event.pointerType === "mouse" && event.button !== 0) return;
      drag = { x: event.clientX, col: state().battle.pick.col, moved: false };
    });
    D.me.grid.addEventListener("pointermove", function (event) {
      if (!drag || !state().battle || !state().battle.pick) return;
      var box = D.me.grid.getBoundingClientRect();
      var cell = box.width / puzzle.COLS;
      if (cell < 1) return;
      var steps = Math.round((event.clientX - drag.x) / cell);
      if (!steps) return;
      drag.moved = true;
      moveTo(drag.col + steps, state().battle.pick.side);
    });
    D.me.grid.addEventListener("pointerup", function () {
      if (drag && drag.moved) ignoreClick = true;
      drag = null;
    });
    D.me.grid.addEventListener("pointercancel", function () { drag = null; });
    D.me.grid.addEventListener("click", function (event) {
      if (ignoreClick) { ignoreClick = false; return; }
      if (!state().battle || !state().battle.pick) return;
      var box = D.me.grid.getBoundingClientRect();
      var col = Math.floor((event.clientX - box.left) / box.width * puzzle.COLS);
      var pick = state().battle.pick;
      // 同じ列をもう一度押すと落とす。指を離しただけでは落とさない
      if (pick.col === Math.min(col, pick.side ? puzzle.COLS - 2 : puzzle.COLS - 1)) letGo();
      else { sound.play("tap"); moveTo(col, pick.side); }
    });
    mood("me", "normal");
    mood("foe", "normal");
    paintTop();
    return D.root;
  }

  function afterMatch() {
    var battle = state().battle;
    if (battle.phase === "result" || battle.phase === "over") { battle.phase = "result"; showResult(); return; }
    startClock();
    mood("me", usual("me"));
    mood("foe", usual("foe"));
    if (battle.phase === "count") {
      state().quiz = null;
      paintQuestion();
      countdown();
      return;
    }
    // 途中から再開。答え終わっていた問題なら次へ進める
    if (battle.resumeQuiz) {
      state().quiz = battle.resumeQuiz;
      battle.resumeQuiz = null;
    }
    paintQuestion();
    if (battle.pick) battle.pick = null;
    if (puzzle.full(battle.boards.me)) finish("cpu");
    else if (puzzle.full(battle.boards.foe)) finish("player");
    else if (battle.placing) at(300, startPlace);
    else if (state().quiz && state().quiz.phase === "explain") at(300, nextQuestion);
    else battle.askedAt = battle.now - battle.askPassed;
  }

  // ホームなどへ離れる。タイマーと動きをすべて止め、続きから遊べるように覚えておく
  function leave() {
    var battle = state().battle;
    stopClock();
    fx.clear();
    D = null;
    if (!battle) return;
    if (battle.phase === "play") {
      // はじけている途中なら、結果だけ先に確定しておく
      resolve("me", false);
      resolve("foe", false);
      battle.resumeQuiz = state().quiz;
      battle.askPassed = battle.now - battle.askedAt;
    } else if (battle.phase !== "count") state().battle = null;
  }

  function showResult() {
    var battle = state().battle;
    var win = battle.winner === "player";
    var lose = !win;
    battle.phase = "result";
    state().quiz = null;
    state().quizNext = null;
    state().afterGrade = null;
    stopClock();
    var seen = {};
    battle.wrongs.forEach(function (item) { seen[item.id] = item; });
    var missed = Object.keys(seen);
    var actions = [];
    if (lose) {
      actions.push(ui.button("同じ問題でもう1試合（CPUを一段弱く）", "main", rematchWeaker, { id: "weaker-rematch" }));
      actions.push(ui.button("間違えた問題をトレーニングで見る", "sub", function () {
        var list = missed.map(app.questionById).filter(Boolean);
        state().battle = null;
        if (list.length) app.startTraining(false, { questions: list });
        else app.startTraining(true);
      }, { id: "see-missed" }));
    } else {
      actions.push(ui.button("もう1試合", "main", function () { startAgainst(battle.opponent); }, { id: "again" }));
      actions.push(ui.button("相手を変える", "sub", openBattle));
    }
    actions.push(ui.button("ホームへ", "sub", app.goStart));
    var rest = missed.length - 3;
    var notes = h("div", { className: "ui-panel notes" }, [
      missed.length ? h("ul", {}, missed.slice(0, 3).map(function (id) {
        return h("li", {}, [h("b", { text: headText(seen[id].prompt) }), h("span", { text: seen[id].line })]);
      })) : null,
      rest > 0 ? h("p", { text: "ほか " + rest + " 件を復習へ" }) : null,
      h("p", { text: missed.length ? "復習に入れた問題は、" + missed.length + "問" : "間違えた問題はない。" }),
      h("p", { className: "meta", id: "cpu-rate", text: foe().name + "の正解率 " + battle.accuracy.toFixed(2) + "（" + (battle.weaker ? "一段弱い" : foe().level) + "）" })
    ]);
    var box = ui.resultPanel({
      title: win ? "WIN!" : "負け",
      kind: win ? "win" : "quiet",
      scores: [["正解", battle.right], ["最大連鎖", battle.chain], ["最大コンボ", battle.best], ["送った数", battle.sent], ["経験値 +", state().xpGained]],
      extra: notes,
      actions: actions
    });
    D.over.replaceChildren(box);
    D.over.style.display = "flex";
    D.ask.inert = true;
    var banner = box.querySelector(".banner");
    var late = box.querySelector(".acts");
    mood("me", win ? "win" : "lose");
    mood("foe", win ? "lose" : "normal");
    if (win) {
      sound.play("win");
      D.foe.flash(0.7, 400);
      fx.confetti();
      fx.move(banner, [{ transform: "translateY(-140%)" }, { transform: "translateY(8%)", offset: 0.75 }, { transform: "none" }], { duration: 350, easing: "ease-in" });
    } else {
      sound.play("lose");
      fx.move(banner, [{ opacity: 0 }, { opacity: 1 }], 350);
    }
    fx.move(late, [{ opacity: 0 }, { opacity: 0, offset: 0.8 }, { opacity: 1 }], 800);
    ui.runCounts(box);
    setTimeout(ui.flushRankUp, 1100);
  }

  // 置き方の切り替え(設定にも同じものがある)
  function placeSwitch() {
    var settings = state().save.settings;
    function chip(value, label) {
      return h("button", {
        type: "button", className: "chip", "data-place": value ? "auto" : "self", "aria-pressed": String(settings.autoPlace === value), text: label,
        onClick: function () {
          settings.autoPlace = value;
          app.userPersist();
          sound.play("tap");
          document.querySelectorAll("[data-place]").forEach(function (node) { node.setAttribute("aria-pressed", String((node.getAttribute("data-place") === "auto") === value)); });
        }
      });
    }
    return h("div", { className: "chips" }, [chip(false, "自分で置く"), chip(true, "おまかせで置く")]);
  }

  // 玉を置いている間のキー: 左右で動かす、上かスペースで回す、下か Enter で落とす
  function onKey(event) {
    var battle = state().battle;
    if (!battle || !battle.pick) return false;
    var act = { ArrowLeft: function () { moveBy(-1); }, ArrowRight: function () { moveBy(1); }, ArrowUp: turn, " ": turn, ArrowDown: letGo, Enter: letGo }[event.key];
    if (!act) return false;
    if (act !== letGo) sound.play("tap");
    act();
    return true;
  }

  /* ---- 相手選び ---- */
  function viewSelect() {
    var wins = state().save.opponents.wins;
    return h("section", { className: "view select" }, [
      h("h1", { text: "だれとクイズ対戦する?" }),
      h("div", { className: "foes" }, Object.keys(OPPONENTS).map(function (id) {
        var one = OPPONENTS[id];
        var node = h("button", { type: "button", className: "ui-btn foe-btn" + (state().save.opponents.last === id ? " chosen" : ""), id: "foe-" + id, "data-foe": id, onClick: function () { sound.play("go"); startAgainst(id); } }, [
          h("span", { className: "face f-foe" }, [window.StudyDots ? StudyDots.face(id, "normal") : fx.face(id, "normal")]),
          h("span", { className: "foe-text" }, [
            h("strong", { text: one.name }),
            h("span", { className: "level", text: one.level + (state().save.opponents.last === id ? "・前回の相手" : "") }),
            h("span", { text: one.line }),
            h("span", { className: "wins", text: "勝ち " + (wins[id] || 0) })
          ])
        ]);
        return node;
      })),
      h("div", { className: "ui-panel how" }, [
        h("p", { className: "how-long", text: "クイズに正解すると、その分野の色の玉がもらえる。パズルで3つそろえると相手へ飛び、相手の盤を10段まで積ませたら勝ち。" }),
        h("p", { className: "how-short", text: "クイズで玉をもらい、3つそろうと相手へ飛ぶ。" }),
        placeSwitch()
      ]),
      h("details", { className: "ui-panel more-filters" }, [h("summary", { text: "出題する分野を選ぶ" })].concat(ui.mainFilters())),
      ui.button("ホームへ", "sub small", app.goStart)
    ]);
  }

  function viewEmpty() {
    return h("section", { className: "view select" }, [
      h("h1", { text: "この分野の組み合わせでは、対戦できる問題がない。" }),
      ui.button("相手と分野を選び直す", "main", openBattle),
      ui.button("ホームへ", "sub", app.goStart)
    ]);
  }

  function viewBattle() {
    var battle = state().battle;
    if (!battle || battle.phase === "select") return viewSelect();
    if (battle.phase === "empty") return viewEmpty();
    return buildMatch();
  }
  viewBattle.key = function () {
    var battle = state().battle;
    if (!battle || battle.phase === "select" || battle.phase === "empty") return "menu" + (battle ? battle.id + battle.phase : "");
    return "match" + battle.id;
  };
  viewBattle.after = function () {
    var battle = state().battle;
    if (!battle || battle.phase === "select" || battle.phase === "empty") {
      var chosen = document.querySelector(".foe-btn.chosen");
      if (chosen) chosen.focus({ preventScroll: true });
      return;
    }
    afterMatch();
  };
  viewBattle.leave = leave;
  viewBattle.open = openBattle;
  viewBattle.resume = resumeBattle;
  viewBattle.onKey = onKey;

  window.addEventListener("resize", function () { if (D && D.ask) fitChoices(); });
  app.views.battle = viewBattle;
  window.StudyBattle = { opponentAccuracy: opponentAccuracy, OPPONENTS: OPPONENTS, colorOf: colorOf };
})();
