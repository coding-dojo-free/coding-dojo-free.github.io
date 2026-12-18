/* ストーリーの計算だけ。画面は持たない。node からも読める。 */
(function (root) {
  var MAIN = [
    { id: "d01", name: "入門の門", hp: 22, atk: 7, acc: 0.45, heals: 0, charge: 0, recommend: 1, reward: 30 },
    { id: "d02", name: "全景道場", hp: 28, atk: 9, acc: 0.50, heals: 0, charge: 0.10, recommend: 3, reward: 40 },
    { id: "d03", name: "文書道場", hp: 32, atk: 10, acc: 0.52, heals: 1, charge: 0.10, recommend: 4, reward: 50 },
    { id: "d07", name: "早業道場", hp: 36, atk: 11, acc: 0.55, heals: 1, charge: 0.15, recommend: 5, reward: 60 },
    { id: "d04", name: "黒窓道場", hp: 40, atk: 12, acc: 0.58, heals: 1, charge: 0.15, recommend: 5, reward: 70 },
    { id: "s-git", name: "分かれ道道場", hp: 44, atk: 13, acc: 0.60, heals: 1, charge: 0.20, recommend: 6, reward: 80 },
    { id: "d05", name: "往来道場", hp: 48, atk: 14, acc: 0.62, heals: 1, charge: 0.20, recommend: 7, reward: 90 },
    { id: "d08", name: "契約道場", hp: 50, atk: 15, acc: 0.64, heals: 2, charge: 0.20, recommend: 7, reward: 100 },
    { id: "d06", name: "関所道場", hp: 54, atk: 16, acc: 0.66, heals: 2, charge: 0.25, recommend: 8, reward: 110 },
    { id: "s-ai", name: "からくり道場", hp: 58, atk: 17, acc: 0.68, heals: 2, charge: 0.25, recommend: 9, reward: 120 },
    { id: "s-py", name: "蛇道場", hp: 62, atk: 17, acc: 0.69, heals: 2, charge: 0.25, recommend: 9, reward: 130 },
    { id: "d10b", name: "おさらい道場", hp: 66, atk: 17, acc: 0.69, heals: 2, charge: 0.25, recommend: 9, reward: 150 },
    { id: "d11", name: "総本山", hp: 72, atk: 18, acc: 0.70, heals: 2, charge: 0.30, recommend: 10, reward: 200 }
  ];

  function levelOf(exp) {
    var lv = 1;
    var point = Math.max(0, exp || 0);
    while (lv < 20 && point >= 15 * (lv + 1) * lv) lv += 1;
    return lv;
  }

  function maxHp(level) { return 30 + 5 * (level - 1); }
  function attackOf(level) { return 6 + (level - 1); }

  function levelRate(level) {
    if (level >= 3) return 1.4;
    if (level === 2) return 1.2;
    return 1;
  }

  function pyRound(n) {
    var base = Math.floor(n);
    var diff = n - base;
    if (diff > 0.5) return base + 1;
    if (diff < 0.5) return base;
    return base % 2 === 0 ? base : base + 1;
  }

  function heroDamage(attack, questionLevel, roll, charged, foeGuarding) {
    var amount = attack * levelRate(questionLevel) * roll * (charged ? 1.5 : 1) * (foeGuarding ? 0.5 : 1);
    return Math.max(1, pyRound(amount));
  }

  function foeDamage(attack, roll, charged, heroGuarding) {
    var amount = attack * roll * (charged ? 2 : 1) * (heroGuarding ? 0.5 : 1);
    return Math.max(1, pyRound(amount));
  }

  function feel(level, recommend) {
    if (level >= recommend) return "有利";
    if (level === recommend - 1) return "互角";
    return "厳しい";
  }

  function isBattleQuestion(question) {
    if (!question) return false;
    if (question.type === "choice" || question.type === "next_step" || question.type === "bug_line") return true;
    return question.type === "predict" && Array.isArray(question.choices) && question.choices.length > 0;
  }

  function battleReady(questions) {
    return (questions || []).filter(isBattleQuestion);
  }

  function preparing(dojo, questions) {
    if (!dojo || dojo.kind === "final") return false;
    return battleReady(questions).length < 6;
  }

  function cleared(story, dojo, questions) {
    if (!story || !dojo) return false;
    if (story.cleared && story.cleared[dojo.id] && story.cleared[dojo.id].wins >= 1) return true;
    if (preparing(dojo, questions) && story.practice && (story.practice[dojo.id] || 0) >= 10) return true;
    return false;
  }

  function orderedMain(dojos) {
    return (dojos || []).filter(function (dojo) {
      return dojo.kind === "main" || dojo.kind === "final";
    }).slice().sort(function (a, b) { return a.order - b.order; });
  }

  function findDojo(dojos, id) {
    for (var i = 0; i < dojos.length; i++) if (dojos[i].id === id) return dojos[i];
    return null;
  }

  function canEnter(story, dojos, dojo, questionsOf) {
    if (!dojo) return false;
    var questions = questionsOf ? questionsOf(dojo) : [];
    if (dojo.kind === "side") {
      var gate = findDojo(dojos, dojo.unlockAfter);
      return !!(gate && cleared(story, gate, questionsOf(gate)));
    }
    var mains = orderedMain(dojos);
    var index = -1;
    mains.forEach(function (item, i) { if (item.id === dojo.id) index = i; });
    if (index <= 0) return true;
    var prev = mains[index - 1];
    return cleared(story, prev, questionsOf(prev));
  }

  function markOf(story, dojos, dojo, questionsOf) {
    var questions = questionsOf(dojo);
    if (!canEnter(story, dojos, dojo, questionsOf)) return "鍵";
    if (cleared(story, dojo, questions)) return "突破済み";
    if (preparing(dojo, questions)) return "準備中";
    return "挑める";
  }

  function spotlightId(story, dojos, questionsOf) {
    var mains = orderedMain(dojos);
    for (var i = 0; i < mains.length; i++) {
      if (markOf(story, dojos, mains[i], questionsOf) !== "突破済み" && canEnter(story, dojos, mains[i], questionsOf)) return mains[i].id;
    }
    return "";
  }

  function shuffle(list, rng) {
    var copy = list.slice();
    for (var i = copy.length - 1; i > 0; i--) {
      var j = Math.floor(rng() * (i + 1));
      var tmp = copy[i];
      copy[i] = copy[j];
      copy[j] = tmp;
    }
    return copy;
  }

  function buildQueue(questions, progress, today, wins, rng) {
    var pool = battleReady(questions);
    var used = {};
    var due = shuffle(pool.filter(function (question) {
      var item = progress[question.id];
      return item && item.box >= 1 && item.nextDate && item.nextDate <= today;
    }), rng).slice(0, 3);
    due.forEach(function (question) { used[question.id] = true; });
    var rest = pool.filter(function (question) { return !used[question.id]; });
    var unseen = shuffle(rest.filter(function (question) { return !progress[question.id]; }), rng);
    var seen = shuffle(rest.filter(function (question) { return !!progress[question.id]; }), rng);
    var ordered = due.concat(unseen, seen);
    if (wins) return shuffle(ordered, rng);
    return ordered.filter(function (question) { return (question.level || 1) < 3; })
      .concat(ordered.filter(function (question) { return (question.level || 1) >= 3; }));
  }

  function foeAct(foe, rng) {
    if (foe.hp <= 0.35 * foe.max && foe.heals > 0 && rng() < 0.6) {
      return { kind: "heal", hp: Math.min(foe.max, foe.hp + pyRound(0.25 * foe.max)) };
    }
    if (!foe.charged && rng() < foe.charge) return { kind: "charge" };
    if (rng() < 0.08) return { kind: "guard" };
    return { kind: "attack" };
  }

  function battleOnce(accuracy, level, foe, rng, buff) {
    buff = buff || 0;
    var hmax = pyRound((30 + 5 * (level - 1)) * (1 + 0.1 * buff));
    var hp = hmax;
    var atk = 6 + (level - 1);
    var heals = 3 + buff;
    var fhp = foe.hp;
    var fmax = fhp;
    var fheals = foe.heals;
    var guard = false;
    var ki = false;
    var fch = false;
    var fguard = false;
    var asked = 0;
    for (var turn = 0; turn < 60; turn++) {
      asked += 1;
      if (rng() < accuracy) {
        if (hp <= 0.4 * hmax && heals > 0) {
          hp = Math.min(hmax, hp + pyRound(0.35 * hmax));
          heals -= 1;
        } else if (fch && !guard) {
          guard = true;
          ki = true;
        } else {
          var roll = 0.9 + rng() * 0.2;
          var rate = rng() < 0.5 ? 1 : (rng() < 0.8 ? 1.2 : 1.4);
          var dealt = atk * rate * roll * (ki ? 1.5 : 1) * (fguard ? 0.5 : 1);
          ki = false;
          fhp -= Math.max(1, pyRound(dealt));
        }
      }
      fguard = false;
      if (fhp <= 0) return { win: true, asked: asked };
      if (rng() < foe.acc) {
        var action = foeAct({ hp: fhp, max: fmax, heals: fheals, charged: fch, charge: foe.charge }, rng);
        if (action.kind === "heal") { fhp = action.hp; fheals -= 1; }
        else if (action.kind === "charge") fch = true;
        else if (action.kind === "guard") fguard = true;
        else {
          var foeRoll = 0.9 + rng() * 0.2;
          var hit = foe.atk * foeRoll * (fch ? 2 : 1) * (guard ? 0.5 : 1);
          fch = false;
          hp -= Math.max(1, pyRound(hit));
        }
      }
      guard = false;
      if (hp <= 0) return { win: false, asked: asked };
    }
    return { win: false, asked: asked };
  }

  function runTable(rng, times) {
    var levels = [2, 3, 4, 5, 5, 6, 6, 7, 7, 8, 9, 9, 9];
    var rates = [0.5, 0.6, 0.7, 0.8];
    return MAIN.map(function (foe, index) {
      var row = { name: foe.name, level: levels[index], rates: {}, asked: 0 };
      rates.forEach(function (rate) {
        var wins = 0;
        for (var i = 0; i < times; i++) if (battleOnce(rate, levels[index], foe, rng, 0).win) wins += 1;
        row.rates[String(rate)] = wins / times;
      });
      var sum = 0;
      for (var n = 0; n < times; n++) sum += battleOnce(0.7, levels[index], foe, rng, 0).asked;
      row.asked = sum / times;
      return row;
    });
  }

  var api = {
    MAIN: MAIN,
    levelOf: levelOf,
    maxHp: maxHp,
    attackOf: attackOf,
    levelRate: levelRate,
    heroDamage: heroDamage,
    foeDamage: foeDamage,
    feel: feel,
    isBattleQuestion: isBattleQuestion,
    battleReady: battleReady,
    preparing: preparing,
    cleared: cleared,
    canEnter: canEnter,
    markOf: markOf,
    spotlightId: spotlightId,
    buildQueue: buildQueue,
    foeAct: foeAct,
    battleOnce: battleOnce,
    runTable: runTable,
    pyRound: pyRound
  };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  if (root) root.StoryCalc = api;
})(typeof window !== "undefined" ? window : (typeof global !== "undefined" ? global : this));
