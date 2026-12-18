/* ストーリーモード。道のり、修行、バトル。計算は ストーリー_計算.js。 */
(function () {
  var app = window.StudyApp;
  var ui = window.StudyUI;
  var fx = window.StudyFx;
  var sound = window.StudySound;
  var calc = window.StoryCalc;

  function state() { return app.getState(); }
  function h(tag, attrs, children) { return app.h(tag, attrs, children); }
  function save() { return state().save.story; }
  function dojos() { return window.STORY_DOJOS || []; }
  function findDojo(id) {
    for (var i = 0; i < dojos().length; i++) if (dojos()[i].id === id) return dojos()[i];
    return null;
  }
  function answerText(question) {
  if (!question) return "";
  if (Array.isArray(question.choices) && Number.isInteger(question.answer)) return question.choices[question.answer] || "";
  if (question.type === "bug_line" && Number.isInteger(question.answer)) return (question.answer + 1) + "行目";
  return "";
}
  function heroName() {
    var name = (save().heroName || "").trim();
    return name || "ハジメ";
  }
  function level() { return calc.levelOf(save().exp); }
  function questionsOf(dojo) {
    return (dojo.questionIds || []).map(function (id) {
      var question = app.questionById(id);
      if (!question && !questionsOf.warned[id]) {
        questionsOf.warned[id] = true;
        console.warn("道場の問題が見つからない", dojo.id, id);
      }
      return question;
    }).filter(Boolean);
  }
  questionsOf.warned = {};

  function run() {
    if (!state().story) {
      state().story = { phase: save().prologueSeen ? "map" : "prologue", page: 0, dojoId: "", battle: null, replay: false, mercy: false };
    }
    return state().story;
  }

  var clock = { id: 0, fn: null };
  function stopClock() {
    clock.fn = null;
    if (clock.id) cancelAnimationFrame(clock.id);
    clock.id = 0;
  }
  function armGrade() {
    state().afterGrade = onBattleGrade;
  }
  function clearGrade() {
    if (state().afterGrade === onBattleGrade) state().afterGrade = null;
  }
  function wait(ms, fn) {
    stopClock();
    clock.fn = fn;
    var start = 0;
    var left = ms;
    function frame(now) {
      if (clock.fn !== fn) return;
      if (state().pause || state().dictionary) {
        start = now;
        clock.id = requestAnimationFrame(frame);
        return;
      }
      if (!start) start = now;
      left -= now - start;
      start = now;
      if (left <= 0) {
        clock.fn = null;
        fn();
        return;
      }
      clock.id = requestAnimationFrame(frame);
    }
    clock.id = requestAnimationFrame(frame);
  }
  function skipWait() {
    var fn = clock.fn;
    if (!fn) return false;
    stopClock();
    fn();
    return true;
  }

  function firstBattle() {
    var story = save();
    return !Object.keys(story.cleared).length && !Object.keys(story.lossStreak).length && !Object.keys(story.kokoroe).length;
  }

  function practiceList(dojo) {
    var all = questionsOf(dojo);
    var due = [];
    var fresh = [];
    var rest = [];
    all.forEach(function (question) {
      if (app.isDue(question)) due.push(question);
      else if (!state().save.progress[question.id]) fresh.push(question);
      else rest.push(question);
    });
    rest.sort(function (a, b) {
      var left = (state().save.progress[a.id] || {}).nextDate || "";
      var right = (state().save.progress[b.id] || {}).nextDate || "";
      return left < right ? -1 : left > right ? 1 : 0;
    });
    var size = state().save.settings.sessionSize || 10;
    return app.shuffle(app.shuffle(due).concat(app.shuffle(fresh), rest).slice(0, size));
  }

  function practiceOptions(dojo, fixed) {
    var options = {
      questions: fixed ? fixed.slice() : practiceList(dojo),
      story: { dojoId: dojo.id },
      afterGrade: function () {
        var quiz = state().quiz;
        if (!quiz || !quiz.result) return;
        var story = save();
        var before = calc.levelOf(story.exp);
        story.exp += quiz.result.correct ? 5 : 1;
        if (calc.preparing(dojo, questionsOf(dojo))) story.practice[dojo.id] = (story.practice[dojo.id] || 0) + 1;
        app.userPersist();
        if (calc.levelOf(story.exp) > before) sound.play("levelup");
      }
    };
    options.rebuild = function () { return practiceOptions(dojo, fixed || null); };
    return options;
  }

  // 修行できるのは、いま挑める道場と突破した道場だけ。鍵の道場はまだ
  function canPractice(dojo) {
    return calc.markOf(save(), dojos(), dojo, questionsOf) !== "鍵";
  }

  function startPractice(dojo, fixed) {
    if (!canPractice(dojo)) return;
    app.startTraining(false, practiceOptions(dojo, fixed));
  }

  function aheadStats(dojo) {
    var mains = dojos().filter(function (item) { return item.kind === "main" || item.kind === "final"; })
      .slice().sort(function (a, b) { return a.order - b.order; });
    var index = 0;
    mains.forEach(function (item, i) { if (item.id === dojo.id) index = i; });
    var next = mains[Math.min(mains.length - 1, index + 2)] || dojo;
    return next.stats;
  }

  function startBattle(dojo, advanced) {
    if (!advanced && calc.preparing(dojo, questionsOf(dojo))) return;
    var stats = advanced ? aheadStats(dojo) : dojo.stats;
    var story = save();
    var kokoro = Math.min(3, story.kokoroe[dojo.id] || 0);
    var acc = stats.acc;
    if (run().mercy && (story.lossStreak[dojo.id] || 0) >= 2) acc = Math.max(0.2, acc - 0.1);
    var max = calc.pyRound(calc.maxHp(level()) * (1 + 0.1 * kokoro));
    var ids = advanced ? (dojo.advancedIds || []) : (dojo.questionIds || []);
    var pool = ids.map(app.questionById).filter(function (question) { return question && calc.isBattleQuestion(question); });
    var wins = !advanced && story.cleared[dojo.id] && story.cleared[dojo.id].wins;
    var queue = calc.buildQueue(pool, state().save.progress, state().today, wins, Math.random);
    if (!queue.length) return;
    var seen = (story.cleared[dojo.id] && story.cleared[dojo.id].wins) || story.lossStreak[dojo.id];
    run().mercy = false;
    run().phase = "battle";
    run().dojoId = dojo.id;
    run().outcome = "";
    run().gain = 0;
    run().battle = {
      advanced: !!advanced,
      queue: queue,
      turn: 0,
      step: "intro",
      introPage: 0,
      command: 0,
      message: dojo.master.intro,
      misses: [],
      pending: "",
      current: null,
      foeQuestion: null,
      foeShown: false,
      foeCorrect: false,
      flash: "",
      hero: { hp: max, max: max, atk: calc.attackOf(level()), heals: 3 + kokoro, guard: false, charged: false },
      foe: { hp: stats.hp, max: stats.hp, atk: stats.atk, acc: acc, heals: stats.heals, charge: stats.charge || 0, guard: false, charged: false }
    };
    story.last = dojo.id;
    armGrade();
    app.userPersist();
    if (seen) wait(800, function () {
      var battle = run().battle;
      if (battle && battle.step === "intro") beginAsk();
    });
    app.render();
  }

  // タッチの端末には数字キーが無いので、ボタンの話だけにする
  function touchDevice() {
    return window.matchMedia("(hover: none) and (pointer: coarse)").matches;
  }

  var BATTLE_TIPS = [
    "ボタンか数字キーで答える。正解すると技を選べる。",
    "ぼうぎょは相手の次の一撃を半分にし、次のこうげきが強くなる。",
    "まちがえると技は出ない。負けても経験値は減らない。"
  ];

  // 師範の口上のあと、初めての勝負だけ、戦い方を1枚ずつ見せてから始める
  function introNext() {
    var b = run().battle;
    if (!b || b.step !== "intro") return;
    stopClock();
    var page = (b.introPage || 0) + 1;
    if (firstBattle() && page <= BATTLE_TIPS.length) {
      b.introPage = page;
      b.message = BATTLE_TIPS[page - 1];
      if (page === 1 && touchDevice()) b.message = "ボタンを押して答える。正解すると技を選べる。";
      app.render();
      return;
    }
    beginAsk();
  }

  function beginAsk() {
    var b = run().battle;
    if (!b) return;
    if (b.turn >= b.queue.length) {
      var dojo = findDojo(run().dojoId);
      var ids = b.advanced ? dojo.advancedIds : dojo.questionIds;
      var pool = ids.map(app.questionById).filter(function (question) { return question && calc.isBattleQuestion(question); });
      b.queue = calc.buildQueue(pool, state().save.progress, state().today, 1, Math.random);
      b.turn = 0;
    }
    var question = b.queue[b.turn];
    b.turn += 1;
    if (b.step === "intro") b.message = "";
    b.step = "ask";
    b.pending = "";
    b.current = question;
    b.flash = "";
    armGrade();
    app.beginQuiz(question, false);
    state().quizNext = null;
    app.render();
  }

  function toCommand() {
    var b = run().battle;
    b.step = "command";
    b.pending = "";
    b.command = 0;
    app.render();
  }

  function onBattleGrade(quiz) {
    var b = run().battle;
    if (state().screen !== "story" || !b || b.step !== "ask") return;
    var story = save();
    var before = calc.levelOf(story.exp);
    story.exp += quiz.result.correct ? 3 : 1;
    app.userPersist();
    if (calc.levelOf(story.exp) > before) sound.play("levelup");
    if (state().rankUp) {
      fx.stamp("昇段! " + state().rankUp, "rankup", 1700, 46);
      sound.play("rankup");
      state().rankUp = "";
    }
    if (quiz.result.correct) {
      b.pending = "command";
      sound.play("ok");
      state().quizNext = null;
      wait(fx.isCalm() ? 100 : 400, function () {
        if (!run().battle) return;
        toCommand();
      });
      return;
    }
    if (b.misses.indexOf(quiz.question.id) < 0) b.misses.push(quiz.question.id);
    b.step = "miss";
    sound.play("ng");
    state().quizNext = function () { foeTurn(); };
    if (!state().save.settings.waitOnMiss) wait(1500, function () { foeTurn(); });
  }

  function heroAct(kind) {
    var b = run().battle;
    var dojo = findDojo(run().dojoId);
    if (!b || b.step !== "command") return;
    var question = b.current;
    if (kind === "heal") {
      if (b.hero.heals <= 0) return;
      b.hero.hp = Math.min(b.hero.max, b.hero.hp + calc.pyRound(b.hero.max * 0.35));
      b.hero.heals -= 1;
      b.message = heroName() + "は かいふくした!";
      sound.play("heal");
    } else if (kind === "guard") {
      b.hero.guard = true;
      b.hero.charged = true;
      b.message = heroName() + "は ぼうぎょした!";
      sound.play("guard");
    } else {
      var roll = 0.9 + Math.random() * 0.2;
      var damage = calc.heroDamage(b.hero.atk, question.level || 1, roll, b.hero.charged, b.foe.guard);
      b.hero.charged = false;
      b.foe.guard = false;
      b.foe.hp = Math.max(0, b.foe.hp - damage);
      b.message = heroName() + "の こうげき! " + damage;
      b.flash = "foe";
      sound.play("hit");
    }
    b.step = "act";
    b.pending = b.foe.hp <= 0 ? "win" : "foe";
    app.render();
    wait(fx.isCalm() ? 100 : 400, function () {
      if (!run().battle) return;
      if (b.foe.hp <= 0) finish(true);
      else foeTurn();
    });
  }

  function solvedPool(dojo, advanced, currentId) {
    var ids = advanced ? (dojo.advancedIds || []) : (dojo.questionIds || []);
    return ids.map(app.questionById).filter(function (question) {
      if (!question || question.id === currentId || !calc.isBattleQuestion(question)) return false;
      var progress = state().save.progress[question.id];
      return progress && progress.correct >= 1;
    });
  }

  function foeTurn() {
    var b = run().battle;
    var dojo = findDojo(run().dojoId);
    if (!b || !dojo || b.step === "foe") return;
    stopClock();
    state().quizNext = null;
    var pool = solvedPool(dojo, b.advanced, b.current && b.current.id);
    var question = pool.length ? pool[Math.floor(Math.random() * pool.length)] : null;
    b.step = "foe";
    b.pending = "";
    b.foeQuestion = question;
    b.foeShown = false;
    b.foeCorrect = Math.random() < b.foe.acc;
    b.flash = "";
    b.message = question ? "" : (dojo.master.name + "は 構えている…");
    app.render();
    wait(600, revealFoe);
  }

  function revealFoe() {
    var b = run().battle;
    var dojo = findDojo(run().dojoId);
    if (!b || !dojo) return;
    b.foeShown = true;
    if (!b.foeCorrect) {
      b.message = dojo.master.name + "は 答えに迷った!";
      b.hero.guard = false;
      b.pending = "next";
      app.render();
      wait(900, function () { beginAsk(); });
      return;
    }
    var foe = b.foe;
    var action = calc.foeAct(foe, Math.random);
    if (action.kind === "heal") {
      foe.hp = action.hp;
      foe.heals -= 1;
      b.message = dojo.master.name + "は かいふくした!";
      sound.play("heal");
    } else if (action.kind === "charge") {
      foe.charged = true;
      b.message = dojo.master.name + "は 気をためている!";
      sound.play("charge");
    } else if (action.kind === "guard") {
      foe.guard = true;
      b.message = dojo.master.name + "は ぼうぎょした!";
      sound.play("guard");
    } else {
      var roll = 0.9 + Math.random() * 0.2;
      var damage = calc.foeDamage(foe.atk, roll, foe.charged, b.hero.guard);
      foe.charged = false;
      b.hero.hp = Math.max(0, b.hero.hp - damage);
      b.message = dojo.master.name + "の こうげき! " + damage;
      b.flash = "hero";
      sound.play("hit");
    }
    b.hero.guard = false;
    b.pending = b.hero.hp <= 0 ? "lose" : "next";
    app.render();
    wait(900, function () {
      if (b.hero.hp <= 0) finish(false);
      else beginAsk();
    });
  }

  function canFlee(b) {
    return !!b && (b.step === "ask" || b.step === "miss" || b.step === "command");
  }

  function askFlee() {
    var b = run().battle;
    if (!canFlee(b)) return;
    b.fleeFrom = b.step;
    b.step = "flee";
    b.message = "にげるか？";
    app.render();
  }

  function cancelFlee() {
    var b = run().battle;
    if (!b || b.step !== "flee") return;
    b.step = b.fleeFrom || "ask";
    b.fleeFrom = "";
    b.message = "";
    app.render();
  }

  function finish(win, fled) {
    stopClock();
    var screen = run();
    var b = screen.battle;
    var dojo = findDojo(screen.dojoId);
    if (!b || !dojo) return;
    var story = save();
    var id = dojo.id;
    var first = !(story.cleared[id] && story.cleared[id].wins >= 1);
    screen.outcome = win ? "win" : (fled ? "flee" : "lose");
    screen.phase = "result";
    if (win) {
      var gain = 40;
      if (!b.advanced) {
        gain = dojo.kind === "side" ? (first ? 60 : 30) : (first ? dojo.reward : Math.round(dojo.reward / 2));
        if (!story.cleared[id]) story.cleared[id] = { wins: 1, firstDate: state().today };
        else story.cleared[id].wins += 1;
      } else story.advanced[id] = (story.advanced[id] || 0) + 1;
      story.exp += gain;
      screen.gain = gain;
      delete story.lossStreak[id];
      delete story.kokoroe[id];
      if (!b.advanced && id === "d11" && first) {
        story.endingSeen = true;
        screen.phase = "ending";
      }
      sound.play("win");
    } else {
      story.kokoroe[id] = Math.min(3, (story.kokoroe[id] || 0) + 1);
      story.lossStreak[id] = (story.lossStreak[id] || 0) + 1;
      screen.gain = 0;
      sound.play("lose");
    }
    var beforeLevel = calc.levelOf(story.exp - (win ? screen.gain : 0));
    clearGrade();
    app.userPersist();
    if (win && calc.levelOf(story.exp) > beforeLevel) sound.play("levelup");
    app.render();
  }

  function dots(who, palette, rank) {
    if (!window.StudyDots) return h("span", {});
    var canvas = who === "hero" ? StudyDots.hero(rank || app.rankName()) : StudyDots.master("shihan", palette || "moss");
    return canvas;
  }

  function gauge(label, hp, max, kind) {
    var cells = [];
    var filled = Math.round(20 * Math.max(0, hp) / Math.max(1, max));
    for (var i = 0; i < 20; i++) cells.push(h("i", { className: i < filled ? "on" : "" }));
    return h("div", { className: "story-hp " + kind }, [
      h("b", { text: label }),
      h("span", { className: "story-bar", role: "img", "aria-label": label + "の体力 " + hp + " / " + max }, cells),
      h("small", { text: hp + " / " + max })
    ]);
  }

  function kokoroMarks(id) {
    var n = Math.min(3, (save().kokoroe[id] || 0));
    if (!n) return "";
    return "心得 " + "●".repeat(n) + "○".repeat(3 - n) + "　負けるたびに1つたまり、次の勝負で体力と回復が少し増える。";
  }

  function kokoroBlock(id) {
    var n = Math.min(3, (save().kokoroe[id] || 0));
    if (!n) return null;
    return h("div", { className: "dojo-kokoro" }, [
      h("p", {}, [h("b", { text: "心得 " + "●".repeat(n) + "○".repeat(3 - n) })]),
      h("p", { text: "負けるたびに1つたまり、次の勝負で体力と回復が少し増える。" })
    ]);
  }

  function statusLabel(mark) {
    if (mark === "挑める") return "挑戦できる";
    if (mark === "突破済み") return "突破した";
    if (mark === "鍵") return "まだ開いていない";
    return "準備中";
  }

  function feelParts(mood) {
    if (mood === "有利") return { stars: "★★★", label: "勝ちやすい" };
    if (mood === "互角") return { stars: "★★", label: "五分五分" };
    return { stars: "★", label: "まだ厳しい" };
  }

  function actionRow(button, caption, flag) {
    return h("div", { className: "dojo-action" + (flag ? " first" : "") }, [
      flag ? h("em", { className: "dojo-first", text: flag }) : null,
      button,
      caption ? h("small", { text: caption }) : null
    ]);
  }

  function open() {
    var current = state().story;
    if (current && current.phase === "battle" && current.battle) {
      resume();
      return;
    }
    state().story = {
      phase: save().prologueSeen ? "map" : "prologue",
      page: 0,
      dojoId: save().last || "",
      battle: null,
      replay: false,
      mercy: false
    };
    app.setScreen("story");
  }

  function resume() {
    var screen = run();
    if (!screen.battle || screen.phase !== "battle") {
      open();
      return;
    }
    stopClock();
    app.setScreen("story");
    armGrade();
    var b = screen.battle;
    if (b.step === "intro") {
      var story = save();
      var seen = (story.cleared[screen.dojoId] && story.cleared[screen.dojoId].wins) || story.lossStreak[screen.dojoId];
      if (seen) wait(800, function () {
        var battle = run().battle;
        if (battle && battle.step === "intro") beginAsk();
      });
    } else if (b.pending === "foe") foeTurn();
    else if (b.pending === "next") beginAsk();
    else if (b.pending === "win") finish(true);
    else if (b.pending === "lose") finish(false);
    else if (b.pending === "command") toCommand();
    else if (b.step === "foe") wait(600, revealFoe);
    else if (b.step === "ask" && b.current) {
      app.beginQuiz(b.current, false);
      app.render();
    }
    else if (b.step === "miss") foeTurn();
  }

  function backFromTraining(id) {
    stopClock();
    var screen = run();
    screen.dojoId = id;
    screen.battle = null;
    screen.phase = screen.returnScroll ? "learn" : "dojo";
    screen.returnScroll = false;
    app.setScreen("story");
  }

  function orderedDojos(kind) {
    return dojos().filter(function (dojo) {
      return kind === "side" ? dojo.kind === "side" : dojo.kind !== "side";
    }).slice().sort(function (a, b) { return a.order - b.order; });
  }

  function storyPages() {
    var pages = [
      { kind: "text", title: "プロローグ", text: "町はずれの小さな食堂「はじめ屋」。跡取りの" + heroName() + "は、店のサイトを作ろうとして、まったく動かないページの前で途方に暮れていた。" },
      { kind: "text", title: "プロローグ", text: "そこへ旅の老人が現れる。「Web の技は、各地の道場に散らばっておる。十の道場を破り、総本山で免許皆伝を得れば、お主の店にも客が来よう」" },
      { kind: "name", title: "プロローグ", text: "包丁をキーボードに持ちかえ、道場破りの旅に出た。" }
    ];
    if (run().replay) {
      orderedDojos("main").forEach(function (dojo) { pages.push({ kind: "chapter", dojo: dojo }); });
      orderedDojos("side").forEach(function (dojo) { pages.push({ kind: "chapter", dojo: dojo }); });
    }
    return pages;
  }

  function viewPrologue() {
    var pages = storyPages();
    var page = Math.max(0, Math.min(run().page || 0, pages.length - 1));
    run().page = page;
    var item = pages[page];
    var last = page === pages.length - 1;
    var body = [];
    if (item.kind === "chapter") {
      var dojo = item.dojo;
      body.push(h("p", { className: "story-kicker", text: dojo.chapter || (dojo.kind === "side" ? "外伝" : "") }));
      body.push(h("p", { className: "story-line", text: dojo.name + "　" + dojo.master.name }));
      body.push(h("p", { text: dojo.theme }));
      body.push(h("p", { className: "story-line", text: dojo.master.intro }));
    } else body.push(h("p", { className: "story-line", text: item.text }));
    if (item.kind === "name") {
      var input = h("input", { id: "prologue-name", type: "text", maxlength: "8", value: heroName(), "aria-label": "主人公の名前" });
      body.push(h("label", { className: "story-name" }, [h("span", { text: "なまえ" }), input]));
    }
    var nextLabel = last ? (run().replay ? "街道へ" : "旅に出る") : "次へ";
    var next = last
      ? ui.button(nextLabel, "main", finishPrologue, { id: "prologue-go" })
      : ui.button("次へ", "main", nextPage, { id: "prologue-next" });
    var title = item.kind === "chapter" ? (item.dojo.chapter || item.dojo.name) : item.title;
    return h("section", { className: "view story" }, [
      h("div", { className: "story-window" }, [
        h("div", { className: "story-title", text: title + "　" + (page + 1) + " / " + pages.length }),
        h("div", { className: "story-body" }, body),
        h("div", { className: "acts" }, [next, ui.button("飛ばす", "sub", finishPrologue, { id: "prologue-skip" })])
      ])
    ]);
  }

  // 名前の欄は次のページで消えるので、離れる前に保存する
  function keepName() {
    var input = document.getElementById("prologue-name");
    if (!input) return;
    save().heroName = input.value.trim().slice(0, 8) || "ハジメ";
    app.userPersist();
  }

  function nextPage() {
    keepName();
    run().page = (run().page || 0) + 1;
    app.render();
  }

  function finishPrologue() {
    keepName();
    save().prologueSeen = true;
    app.userPersist();
    run().phase = "map";
    run().page = 0;
    run().replay = false;
    app.render();
  }

  function lessonList(dojoId) {
    var all = window.STORY_LESSONS && window.STORY_LESSONS[dojoId];
    return Array.isArray(all) ? all : [];
  }

  function lessonReadIds(dojoId) {
    var story = save();
    var list = story.lessons && story.lessons[dojoId];
    return Array.isArray(list) ? list : [];
  }

  function lessonProgressText(dojo) {
    var all = lessonList(dojo.id);
    if (!all.length) return "";
    return "巻物 " + lessonReadIds(dojo.id).length + " / " + all.length + " 読んだ";
  }

  function currentLesson() {
    var list = lessonList(run().dojoId);
    var index = run().lesson || 0;
    if (index < 0) index = 0;
    if (index > list.length - 1) index = Math.max(0, list.length - 1);
    run().lesson = index;
    return list[index] || null;
  }

  function markLessonRead(dojo, lesson) {
    if (!lesson) return;
    var story = save();
    if (!story.lessons || typeof story.lessons !== "object" || Array.isArray(story.lessons)) story.lessons = {};
    var list = story.lessons[dojo.id];
    if (!Array.isArray(list)) list = [];
    if (list.indexOf(lesson.id) !== -1) return;
    list.push(lesson.id);
    story.lessons[dojo.id] = list;
    story.exp += 3;
    app.userPersist();
  }

  function openLessonMenu(dojo) {
    run().phase = "learn";
    run().dojoId = dojo.id;
    run().returnScroll = false;
    app.render();
  }

  function textWithTerms(className, text, terms) {
    var node = h("p", { className: className || "" });
    app.appendWithTerms(node, text || "", terms || []);
    return node;
  }

  function viewLearnMenu() {
    var dojo = findDojo(run().dojoId) || dojos()[0];
    if (!dojo) return viewMap();
    var size = state().save.settings.sessionSize || 10;
    return h("section", { className: "view story" }, [
      h("div", { className: "story-window" }, [
        h("div", { className: "story-title" }, [
          dots("hero"),
          h("span", { text: "修行　" + dojo.name })
        ]),
        h("div", { className: "story-body" }, [
          h("p", { text: lessonProgressText(dojo) }),
          actionRow(ui.button("学ぶ", "main", function () {
            if (!app.views.book) return;
            if (dojo.book) app.views.book.openChapter(dojo.book);
            else app.views.book.open();
          }, { id: "learn" }), "この道場に合う参考書の章を開く"),
          actionRow(ui.button("クイズで修行", "lime", function () {
            run().returnScroll = false;
            startPractice(dojo);
          }, { id: "practice-quiz" }), "この道場の問題を" + size + "問")
        ]),
        h("div", { className: "acts" }, [
          ui.button("道場へもどる", "sub", function () { run().phase = "dojo"; app.render(); }, { id: "back-dojo-menu" })
        ])
      ])
    ]);
  }

  function roadButton(dojo) {
    var mark = calc.markOf(save(), dojos(), dojo, questionsOf);
    var spot = calc.spotlightId(save(), dojos(), questionsOf) === dojo.id;
    var kids = [
      h("b", { text: dojo.name }),
      h("small", { text: (dojo.chapter ? dojo.chapter + "　" : "") + statusLabel(mark) + (dojo.kind === "side" ? "・外伝" : "") })
    ];
    var progress = lessonProgressText(dojo);
    if (progress) kids.push(h("small", { text: progress }));
    var node = h("button", {
      type: "button",
      className: "story-stop" + (spot ? " spot" : "") + (mark === "鍵" ? " locked" : ""),
      disabled: mark === "鍵",
      id: "dojo-" + dojo.id
    }, kids);
    node.addEventListener("click", function () {
      sound.play("tap");
      run().phase = "dojo";
      run().dojoId = dojo.id;
      run().battle = null;
      app.render();
    });
    return node;
  }

  function viewMap() {
    var mains = orderedDojos("main");
    var sides = orderedDojos("side");
    return h("section", { className: "view story" }, [
      h("div", { className: "story-window story-map" }, [
        h("div", { className: "story-title" }, [
          dots("hero"),
          h("span", { text: heroName() + "　Lv " + level() + "　" + app.rankName() })
        ]),
        h("div", { className: "story-scroll", "data-scroll": "map" }, [
          h("div", { className: "story-road" }, mains.map(roadButton)),
          h("h2", { text: "外伝" }),
          h("div", { className: "story-road" }, sides.map(roadButton))
        ]),
        h("div", { className: "acts hand-nav" }, [
          ui.button("あらすじ", "sub", function () {
            run().phase = "prologue";
            run().page = 0;
            run().replay = true;
            app.render();
          }),
          ui.button("ホームへ", "sub", app.goStart)
        ])
      ])
    ]);
  }

  function mercyButton(dojo) {
    return ui.button("手加減してもらう", "sub", function () {
      run().mercy = true;
      startBattle(dojo, false);
    }, { id: "mercy" });
  }

  // 道場に合う参考書の章。読んだ節と、節の3問の正解数を数える
  function bookChapterOf(dojo) {
    var book = window.REFERENCE_BOOK_NEW;
    if (!dojo || !dojo.book || !book || !Array.isArray(book.chapters)) return null;
    return book.chapters.filter(function (chapter) { return chapter.id === dojo.book; })[0] || null;
  }

  function bookReadIds() {
    var book = state().save.book;
    return book && Array.isArray(book.read) ? book.read : [];
  }

  function chapterUnread(dojo) {
    var chapter = bookChapterOf(dojo);
    if (!chapter) return false;
    var read = bookReadIds();
    return (chapter.sections || []).some(function (section) { return read.indexOf(section.id) < 0; });
  }

  function sectionRows(dojo) {
    var chapter = bookChapterOf(dojo);
    if (!chapter) return [];
    var read = bookReadIds();
    var progress = state().save.progress || {};
    var rows = (chapter.sections || []).map(function (section, index) {
      var quiz = section.quiz || [];
      var right = quiz.filter(function (id) { return progress[id] && progress[id].correct >= 1; }).length;
      var done = read.indexOf(section.id) >= 0;
      var node = h("button", { type: "button", className: "dojo-section" + (done ? " done" : ""), id: "dojo-sec-" + section.id }, [
        h("span", { className: "dojo-section-mark", text: done ? "読んだ" : "まだ" }),
        h("span", { className: "dojo-section-name", text: (index + 1) + ". " + section.title }),
        h("small", { text: quiz.length ? right + " / " + quiz.length + "問" : "" })
      ]);
      node.addEventListener("click", function () {
        if (app.views.book && app.views.book.openSection) app.views.book.openSection(section.id);
      });
      return node;
    });
    return [h("h2", { className: "dojo-label", text: "参考書の節" })].concat([h("div", { className: "dojo-sections" }, rows)]);
  }

  function viewDojo() {
    var dojo = findDojo(run().dojoId) || dojos()[0];
    if (!dojo) return h("section", { className: "view story" }, [h("p", { text: "道場がない。" })]);
    var mark = calc.markOf(save(), dojos(), dojo, questionsOf);
    var preparing = calc.preparing(dojo, questionsOf(dojo));
    var mood = calc.feel(level(), dojo.recommend);
    var feel = feelParts(mood);
    var rows = [];
    // 章をまだ読み終えていない道場は、読む方を先に出す
    var readFirst = canPractice(dojo) && chapterUnread(dojo);
    var fightRow = mark !== "鍵" && !preparing
      ? actionRow(ui.button("道場破りに挑む", readFirst ? "sub" : "main", function () { startBattle(dojo, false); }, { id: "fight" }), "師範とクイズで勝負")
      : null;
    var practiceRow = canPractice(dojo)
      ? actionRow(ui.button("修行する", readFirst ? "main" : "lime", function () { openLessonMenu(dojo); }, { id: "practice" }), "読んで学ぶ・練習する", readFirst ? "まずはここから" : "")
      : null;
    if (readFirst) {
      rows.push(practiceRow);
      if (fightRow) rows.push(fightRow);
    } else {
      if (fightRow) rows.push(fightRow);
      if (practiceRow) rows.push(practiceRow);
    }
    if ((save().cleared[dojo.id] && save().cleared[dojo.id].wins >= 1) && (dojo.advancedIds || []).length && !preparing) {
      rows.push(actionRow(ui.button("上級の札", "sub", function () { startBattle(dojo, true); }, { id: "advanced" }), "いまより強い問題で勝負"));
    }
    if ((save().lossStreak[dojo.id] || 0) >= 2 && mark !== "鍵" && !preparing) {
      rows.push(actionRow(mercyButton(dojo), "相手が少し弱くなる"));
    }
    rows.push(actionRow(ui.button("街道へもどる", "sub", function () { run().phase = "map"; app.render(); }), ""));
    var tip = save().tipsSeen && save().tipsSeen.dojo ? null : h("div", { className: "dojo-tip", id: "dojo-tip" }, [
      h("p", { text: "道場破りは、師範とクイズで勝負する。修行は、読んで学ぶことだ。" }),
      ui.button("わかった", "small sub", function () {
        if (!save().tipsSeen || typeof save().tipsSeen !== "object") save().tipsSeen = {};
        save().tipsSeen.dojo = true;
        app.userPersist();
        app.render();
      }, { id: "dojo-tip-ok" })
    ]);
    var notes = [
      h("p", { className: "story-line", text: "「" + dojo.master.intro + "」" }),
      tip,
      h("h2", { className: "dojo-label", text: "この道場で学ぶこと" }),
      h("p", { className: "dojo-theme", text: dojo.theme }),
      h("p", { className: "dojo-theme", text: lessonProgressText(dojo) || dojo.chapter || "" })
    ].concat(sectionRows(dojo), [
      h("div", { className: "dojo-feel" }, [
        h("p", {}, [h("b", { text: "勝ちやすさ" }), document.createTextNode("　" + feel.stars + "　" + feel.label)]),
        h("p", { text: "いまの Lv " + level() + "　/　この道場のめやす Lv " + dojo.recommend })
      ])
    ]);
    if (mood === "厳しい") notes.push(h("p", { className: "dojo-warn", text: "修行で Lv を上げると、勝ちやすくなる。" }));
    if (preparing) notes.push(h("p", { text: "準備中。修行を 10 問こなすと、次の道場が開く。（" + (save().practice[dojo.id] || 0) + " / 10）" }));
    notes.push(kokoroBlock(dojo.id));
    var sprite = dots("foe", dojo.master.palette);
    if (dojo.master.scale) sprite.className += " big";
    var name = h("span", { className: "dojo-name" }, [
      h("b", { text: dojo.name }),
      h("span", { className: "dojo-who", text: "　" + dojo.master.name }),
      h("em", { className: "dojo-badge", text: statusLabel(mark) })
    ]);
    return h("section", { className: "view story" }, [
      h("div", { className: "story-window" }, [
        h("div", { className: "story-title" }, [sprite, name]),
        h("div", { className: "story-body" }, notes),
        h("div", { className: "dojo-actions" }, rows)
      ])
    ]);
  }

  function moveCommand(delta) {
    var b = run().battle;
    var next = b.command;
    var i;
    for (i = 0; i < 4; i += 1) {
      next = (next + delta + 4) % 4;
      if (next === 2 && b.hero.heals <= 0) continue;
      b.command = next;
      return;
    }
  }

  // 技の窓はいつも出しておき、こうげき・ぼうぎょ・かいふくは正解した直後だけ押せる。にげるは問題の途中でも押せる
  function commandButtons() {
    var b = run().battle;
    var labels = ["こうげき", "ぼうぎょ", "かいふく", "にげる"];
    return labels.map(function (label, index) {
      var flee = index === 3;
      var active = flee ? canFlee(b) : b.step === "command";
      var disabled = !active || (index === 2 && b.hero.heals <= 0);
      var text = label + (index === 2 ? "（" + b.hero.heals + "）" : "");
      var picked = b.step === "command" && b.command === index;
      return h("button", {
        type: "button",
        className: "ui-btn cmd" + (picked ? " picked" : ""),
        disabled: disabled,
        onClick: function () {
          if (flee) { askFlee(); return; }
          b.command = index;
          heroAct(index === 0 ? "attack" : index === 1 ? "guard" : "heal");
        }
      }, [
        h("span", { className: "cmd-mark", "aria-hidden": "true", text: picked ? "▶" : "" }),
        h("span", { text: text })
      ]);
    });
  }

  function handScreen() {
    return window.matchMedia("(max-width: 799px), (max-aspect-ratio: 1/1)").matches;
  }

  function longChoices(quiz) {
    return !!(quiz && quiz.choiceItems && quiz.choiceItems.some(function (item) {
      return String(item.text || "").replace(/\s/g, "").length > 10;
    }));
  }

  function viewBattle() {
    var screen = run();
    var b = screen.battle;
    var dojo = findDojo(screen.dojoId);
    if (!b || !dojo) return viewMap();
    var quiz = state().quiz;
    var stage = h("div", { className: "story-stage" }, [
      h("div", { className: "who foe" + (b.flash === "foe" ? " flash" : "") }, [
        dots("foe", dojo.master.palette),
        h("span", { text: dojo.master.name })
      ]),
      h("div", { className: "who hero" + (b.flash === "hero" ? " flash" : "") }, [
        dots("hero"),
        h("span", { text: heroName() })
      ])
    ]);
    var foeDot = stage.querySelector(".foe .dot");
    if (dojo.master.scale && foeDot) foeDot.className += " big";
    var panel = [];
    var quizStep = b.step === "flee" ? b.fleeFrom : b.step;
    if (quizStep === "ask" || quizStep === "miss" || quizStep === "command") {
      if (quiz) {
        var askNodes = ui.questionNodes(quiz);
        if (longChoices(quiz) && handScreen()) {
          askNodes.forEach(function (node) {
            if (node && node.classList && node.classList.contains("choices")) node.classList.add("stack");
          });
        }
        panel.push(h("div", { className: "story-ask ui-panel" }, [ui.questionHead(quiz.question, dojo.name)].concat(askNodes)));
        if (b.step === "miss") {
          var reason = app.wrongReasonText(quiz.question, quiz.response || {});
          panel.push(h("p", { className: "story-line", text: (reason || quiz.question.explain || "") }));
          if (state().save.settings.waitOnMiss) panel.push(ui.button("次へ", "main", function () { foeTurn(); }, { id: "next-button" }));
        }
      }
    } else if (b.step === "foe" && b.foeQuestion) {
      panel.push(h("div", { className: "story-ask ui-panel" }, [
        h("p", { text: b.foeQuestion.prompt }),
        b.foeShown ? h("p", { text: "こたえ　" + answerText(b.foeQuestion) }) : null
      ]));
    }
    panel.push(h("p", { className: "story-line", id: "story-message", text: b.message || "" }));
    if (b.step === "intro") panel.push(ui.button("つづける", "main", introNext, { id: "intro-next" }));
    if (b.step === "flee") {
      panel.push(h("div", { className: "acts" }, [
        ui.button("はい", "main", function () { finish(false, true); }, { id: "flee-yes" }),
        ui.button("いいえ", "sub", cancelFlee, { id: "flee-no" })
      ]));
    }
    var section = h("section", { className: "view story story-battle" }, [
      h("div", { className: "story-window" }, [
        h("div", { className: "story-field" }, [
          gauge(dojo.master.name, b.foe.hp, b.foe.max, "foe"),
          gauge(heroName(), b.hero.hp, b.hero.max, "hero"),
          stage,
          b.step === "intro" ? null : h("div", { className: "story-commands" }, commandButtons())
        ]),
        h("div", { className: "story-panel" }, panel)
      ])
    ]);
    section.addEventListener("click", function (event) {
      if (event.target.closest("button")) return;
      if (!skipWait() && run().battle && run().battle.step === "intro") introNext();
    });
    return section;
  }

  function viewResult() {
    var screen = run();
    var dojo = findDojo(screen.dojoId);
    var win = screen.outcome === "win";
    var fled = screen.outcome === "flee";
    var misses = (screen.battle && screen.battle.misses) || [];
    var actions = [
      ui.button("もう一度", "main", function () { startBattle(dojo, !!(screen.battle && screen.battle.advanced)); }, { id: "again-fight" }),
      ui.button("街道へ", "sub", function () { screen.phase = "map"; screen.battle = null; app.render(); })
    ];
    if (!win && !(screen.battle && screen.battle.advanced) && (save().lossStreak[dojo.id] || 0) >= 2) actions.splice(1, 0, mercyButton(dojo));
    if (misses.length) {
      actions.splice(1, 0, ui.button("まちがえた問題を修行", "lime", function () {
        var questions = misses.map(app.questionById).filter(Boolean);
        startPractice(dojo, questions);
      }, { id: "practice-miss" }));
    }
    return h("section", { className: "view story" }, [
      h("div", { className: "story-window" }, [
        h("div", { className: "story-title", text: win ? "勝ち" : fled ? "にげた" : "負け" }),
        h("p", { className: "story-line", text: win ? dojo.master.win : dojo.master.lose }),
        h("p", { text: win ? ("ストーリー経験値 +" + screen.gain + "　Lv " + level()) : kokoroMarks(dojo.id) }),
        h("div", { className: "acts" }, actions)
      ])
    ]);
  }

  function viewEnding() {
    var dojo = findDojo("d11");
    return h("section", { className: "view story" }, [
      h("div", { className: "story-window" }, [
        h("div", { className: "story-title", text: "免許皆伝" }),
        h("p", { className: "story-line", text: dojo ? dojo.master.win : "免許皆伝じゃ。" }),
        h("p", { className: "story-line", text: heroName() + "の店のサイトが開いた。" }),
        h("div", { className: "acts" }, [
          ui.button("シンプルモードへ", "main", function () { app.openNamed("simple", "シンプル"); }, { id: "to-simple" }),
          ui.button("街道へ", "sub", function () { run().phase = "map"; run().battle = null; app.render(); })
        ])
      ])
    ]);
  }

  function viewStory() {
    var phase = run().phase;
    if (phase === "prologue") return viewPrologue();
    if (phase === "dojo") return viewDojo();
    if (phase === "learn") return viewLearnMenu();
    if (phase === "scroll") return viewLearnMenu();
    if (phase === "battle") return viewBattle();
    if (phase === "result") return viewResult();
    if (phase === "ending") return viewEnding();
    return viewMap();
  }

  viewStory.key = function () {
    var screen = run();
    var b = screen.battle;
    var quiz = state().quiz;
    var seen = save().tipsSeen && save().tipsSeen.dojo ? 1 : 0;
    var read = lessonReadIds(screen.dojoId).length;
    return [screen.phase, screen.dojoId, screen.page, screen.lesson, screen.outcome, screen.gain, read, b && b.step, b && b.turn, b && b.command, b && b.message, b && b.hero && b.hero.hp, b && b.foe && b.foe.hp, b && b.foeShown, quiz && quiz.phase, seen].join("|");
  };
  viewStory.onKey = function (event) {
    var screen = run();
    var b = screen.battle;
    if (screen.phase === "prologue" && (event.key === "Enter" || event.key === " ")) {
      if (event.target && (event.target.id === "prologue-name" || event.target.tagName === "BUTTON")) return false;
      if ((screen.page || 0) < storyPages().length - 1) nextPage();
      else finishPrologue();
      return true;
    }
    if (screen.phase !== "battle" || !b) return false;
    // ボタンに合わせて押した Enter は、そのボタンの操作にする
    if ((event.key === "Enter" || event.key === " ") && event.target && event.target.tagName === "BUTTON") return false;
    if (b.step === "flee") {
      if (event.key === "Enter" || event.key === " ") finish(false, true);
      else if (event.key === "Escape") cancelFlee();
      return true;
    }
    // にげるだけは、問題の途中でも 4 キーで受け付ける
    if ((b.step === "ask" || b.step === "miss") && event.key === "4") {
      var quizNow = state().quiz;
      var keyCount = quizNow && quizNow.choiceItems ? quizNow.choiceItems.length : 0;
      if (!keyCount && quizNow && quizNow.question && quizNow.question.type === "bug_line") keyCount = String(quizNow.question.code || "").split("\n").length;
      if (keyCount >= 4) return false;
      askFlee();
      return true;
    }
    if (b.step === "ask") return false;
    if (b.step === "miss") return false;
    if (b.step === "intro" || b.step === "act" || b.step === "foe") {
      if (event.key === "Enter" || event.key === " ") {
        if (!skipWait() && b.step === "intro") introNext();
        return true;
      }
      return false;
    }
    if (b.step !== "command") return false;
    if (event.key === "ArrowRight" || event.key === "ArrowDown") moveCommand(1);
    else if (event.key === "ArrowLeft" || event.key === "ArrowUp") moveCommand(-1);
    else if (event.key >= "1" && event.key <= "4") {
      var index = Number(event.key) - 1;
      if (index === 3) { askFlee(); return true; }
      if (index === 2 && b.hero.heals <= 0) return true;
      heroAct(index === 1 ? "guard" : index === 2 ? "heal" : "attack");
      return true;
    }
    else if (event.key === "Enter" || event.key === " ") {
      if (b.command === 3) { askFlee(); return true; }
      heroAct(b.command === 1 ? "guard" : b.command === 2 ? "heal" : "attack");
      return true;
    } else return false;
    app.render();
    return true;
  };
  viewStory.leave = function () { stopClock(); clearGrade(); };
  function markMore(node) {
    if (!node) return;
    var more = node.scrollHeight > node.clientHeight + 4 && node.scrollTop + node.clientHeight < node.scrollHeight - 4;
    if (more) node.setAttribute("data-more", "1");
    else node.removeAttribute("data-more");
  }

  viewStory.after = function () {
    var ask = document.querySelector(".story-ask");
    if (ask) {
      markMore(ask);
      ask.addEventListener("scroll", function () { markMore(ask); }, { passive: true });
    }
    var choices = document.querySelector(".story-ask .choices.stack");
    if (choices) {
      var wrapped = Array.prototype.some.call(choices.querySelectorAll("span"), function (span) {
        var range = document.createRange();
        range.selectNodeContents(span);
        return range.getClientRects().length > 2;
      });
      choices.classList.toggle("dense", wrapped);
    }
    var b = run().battle;
    if (!b) return;
    if (b.flash === "foe") fx.shakeX(document.querySelector(".story-stage .foe .dot"));
    if (b.flash === "hero") fx.shakeX(document.querySelector(".story-stage .hero .dot"));
    if (b.step === "act" && b.flash === "foe") {
      fx.move(document.querySelector(".story-stage .hero .dot"), [
        { transform: "translateX(0)" },
        { transform: "translateX(18px)" },
        { transform: "translateX(0)" }
      ], fx.isCalm() ? 100 : 400);
    }
  };
  // ホームから、道場の画面を直接開く
  function openDojo(id) {
    open();
    if (run().phase === "battle") return;
    if (!save().prologueSeen) return;
    run().phase = "dojo";
    run().dojoId = id;
    app.render();
  }

  viewStory.open = open;
  viewStory.openDojo = openDojo;
  viewStory.resume = resume;
  viewStory.backFromTraining = backFromTraining;
  viewStory.onBattleGrade = onBattleGrade;

  app.views.story = viewStory;
})();
