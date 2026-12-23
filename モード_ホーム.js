/* ホーム。ストーリー、参考書、辞書を、対戦と同じ大きさで並べる。 */
(function () {
  var app = window.StudyApp;
  var fx = window.StudyFx;
  var ui = window.StudyUI;
  var sound = window.StudySound;

  function state() { return app.getState(); }
  function h(tag, attrs, children) { return app.h(tag, attrs, children); }

  var MODES = [
    ["battle", "対戦", "クイズ×パズルで勝負", "--cpu"],
    ["simple", "シンプル", "サイトを組み立てる", "--accent-y"],
    ["training", "トレーニング", "解説つきでじっくり", "--accent-l"],
    ["terms", "辞書", "言葉を調べて解く", "--block-5"]
  ];

  function open(id, label) {
    if (id === "training") app.openTraining();
    else app.openNamed(id, label + "モード");
  }

  function modeButton(mode) {
    var node = h("button", { type: "button", className: "ui-btn mode-btn", id: "mode-" + mode[0] }, [
      h("span", {}, [h("strong", { text: mode[1] }), h("small", { text: mode[2] })]),
      fx.picture(mode[0] === "terms" ? "dict" : mode[0])
    ]);
    node.style.setProperty("--c", "var(" + mode[3] + ")");
    node.addEventListener("click", function () {
      sound.play("go");
      fx.flash(mode[3]);
      open(mode[0], mode[1]);
    });
    return node;
  }

  // 途中の試合・途中のサイトがあれば「つづきから」
  function storyResume() {
    var story = state().story;
    if (!story || story.phase !== "battle" || !story.battle || !app.views.story) return null;
    var dojo = (window.STORY_DOJOS || []).filter(function (item) { return item.id === story.dojoId; })[0];
    return { text: "つづきから（" + (dojo ? dojo.name : "ストーリー") + "）", run: function () { app.views.story.resume(); } };
  }

  function resume() {
    var storyNext = storyResume();
    if (storyNext) return storyNext;
    var battle = state().battle;
    if (battle && (battle.phase === "play" || battle.phase === "count")) {
      return { text: "つづきから（クイズ対戦 " + (battle.cursor + 1) + "問目）", run: function () { app.views.battle.resume(); } };
    }
    var found = null;
    window.SIMPLE_MODE.sites.forEach(function (site) {
      var saved = state().save.simpleProgress[site.id];
      if (found || !saved || saved.finished || saved.nextStep < 1) return;
      found = { text: "つづきから（サイト作り " + Math.min(saved.nextStep, site.steps.length) + "/" + site.steps.length + "）", run: function () { app.views.simple.openSite(site.id); } };
    });
    if (found) return found;
    var book = state().save.book;
    if (book && book.last && app.views.book) {
      return { text: "つづきから（参考書）", run: function () { app.views.book.openSection(book.last); } };
    }
    return found;
  }

  function bookSpot() {
    var book = state().save.book;
    if (!book || !book.read || !book.read.length) return "目次から読む";
    return "読んだ " + book.read.length + "節";
  }

  function storySpot() {
    var story = state().save.story || { heroName: "ハジメ", exp: 0 };
    if (state().story && state().story.phase === "battle") return "つづきから";
    if (!window.StoryCalc || !window.STORY_DOJOS) return story.heroName || "ハジメ";
    var id = StoryCalc.spotlightId(story, STORY_DOJOS, function (dojo) {
      return (dojo.questionIds || []).map(app.questionById).filter(Boolean);
    });
    var found = (window.STORY_DOJOS || []).filter(function (item) { return item.id === id; })[0];
    return found ? found.name : (story.heroName || "ハジメ");
  }

  // 読み終えた章の道場(章の無い入門の門を含む)で、まだ突破していない最初の道場
  function readyDojo() {
    if (!window.StoryCalc || !window.STORY_DOJOS) return null;
    var story = state().save.story;
    if (!story) return null;
    var read = (state().save.book && state().save.book.read) || [];
    var chapters = (window.REFERENCE_BOOK_NEW && window.REFERENCE_BOOK_NEW.chapters) || [];
    var questionsOf = function (dojo) { return (dojo.questionIds || []).map(app.questionById).filter(Boolean); };
    var list = STORY_DOJOS.filter(function (dojo) { return dojo.kind !== "side"; }).sort(function (a, b) { return a.order - b.order; })
      .concat(STORY_DOJOS.filter(function (dojo) { return dojo.kind === "side"; }));
    return list.filter(function (dojo) {
      if (StoryCalc.markOf(story, STORY_DOJOS, dojo, questionsOf) !== "挑める") return false;
      var chapter = chapters.filter(function (item) { return item.id === dojo.book; })[0];
      // 新しい参考書が無い版(無料版)では、読んだ章を見ずに道場をすすめる
      if (!chapter) return !dojo.book || !window.REFERENCE_BOOK_NEW;
      return (chapter.sections || []).every(function (section) { return read.indexOf(section.id) >= 0; });
    })[0] || null;
  }

  // 今日の1歩。復習 → 読みかけの節 → 読んだ章の道場 → 次に読む節、の順で1つだけ
  function todayStep(due) {
    if (due) return { text: "復習 " + due + "問", run: function () { app.startTraining(true); } };
    var book = app.views.book && app.views.book.nextRead ? app.views.book.nextRead() : null;
    if (book && book.kind === "resume") return { text: book.label + "のつづきを読む", run: function () { app.views.book.openSection(book.id); } };
    var dojo = readyDojo();
    if (dojo && app.views.story) return { text: dojo.name + "に挑む", run: function () { app.views.story.openDojo(dojo.id); } };
    if (book) return { text: book.label + "を読む", run: function () { app.views.book.openSection(book.id); } };
    if (!window.REFERENCE_BOOK_NEW) return { text: "おまかせで" + state().save.settings.sessionSize + "問", run: app.startQuick };
    return null;
  }

  function todayButton(step) {
    if (!step) return null;
    return h("div", { className: "today-step" }, [
      h("p", { className: "today-label", text: "今日の1歩" }),
      ui.button(step.text, "main", function () { sound.play("go"); step.run(); }, { id: "today-step" })
    ]);
  }

  function extraButton(id, title, note, color, run) {
    var pics = { "story-open": "story", "mode-dict": "dict", "book-open": "book" };
    var node = h("button", { type: "button", className: "ui-btn mode-btn", id: id }, [
      h("span", {}, [h("strong", { text: title }), h("small", { text: note })]),
      fx.picture(pics[id] || "dict")
    ]);
    node.style.setProperty("--c", "var(" + color + ")");
    node.addEventListener("click", function () {
      sound.play("go");
      run();
    });
    return node;
  }

  function viewStart() {
    var save = state().save;
    var due = app.selectableQuestions(true, false).length;
    var row = h("div", { className: "logo-row", "aria-hidden": "true" }, "コーディング".split("").map(function (ch, i) {
      var block = h("div", { className: "block b" + [1, 2, 4, 5, 3, 6][i] }, [h("span", { text: ch })]);
      block.style.setProperty("--i", i);
      return block;
    }));
    var next = resume();
    var streak = save.streak;
    var alive = streak.lastDate === state().today || streak.lastDate === app.addDays(state().today, -1);
    var story = extraButton("story-open", "ストーリー", storySpot(), "--accent-o", function () { if (app.views.story) app.views.story.open(); });
    var bookBtn = extraButton("book-open", "参考書", bookSpot(), "--accent-m", function () { if (app.views.book) app.views.book.open(); });
    if (!Object.keys(save.progress || {}).length) story.className += " glow";
    return h("section", { className: "view home" }, [
      h("div", { className: "logo" }, [
        row,
        h("div", { className: "logo-big", "aria-hidden": "true", text: "道場" }),
        h("h1", { className: "hidden-title", text: "コーディング道場" }),
        h("div", { className: "rank", id: "rank", text: app.rankName() })
      ]),
      todayButton(todayStep(due)),
      h("div", { className: "modes" }, [story, bookBtn].concat(MODES.map(modeButton))),
      h("div", { className: "foot" }, [
        save.settings.showStreak ? h("div", { className: "badge goal" }, [document.createTextNode("連続 " + (alive ? streak.count : 0) + " 日")]) : null,
        due ? h("button", { type: "button", className: "badge due", id: "due-button", onClick: function () { sound.play("go"); app.startTraining(true); } }, [
          document.createTextNode("復習 "), h("span", {}, [h("span", { className: "num", text: String(due) }), document.createTextNode("件")])
        ]) : null,
        next
          ? ui.button(next.text, "sub", next.run, { id: "continue" })
          : ui.button("おまかせで" + save.settings.sessionSize + "問、はじめよう", "sub", app.startQuick, { id: "quick-start" })
      ])
    ]);
  }

  // 背景を泳ぐブロック。画面を作り直しても動きが途切れないよう、一度だけ作る
  (function () {
    var host = document.getElementById("swim");
    for (var i = 0; i < 9; i++) {
      var block = fx.el("i", "block b" + (i % 6 + 1));
      block.style.cssText = "top:" + (i * 11 + 4) + "%;--s:" + (30 + i * 13 % 46) + ";--t:" + (38 + i * 7 % 26) + "s;animation-delay:-" + i * 9 + "s";
      host.appendChild(block);
    }
  })();

  app.views.start = viewStart;
})();
