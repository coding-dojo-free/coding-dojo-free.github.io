/* トレーニングモード。練習部屋。1問を大きく出し、答えたら解説を下から出す。 */
(function () {
  var app = window.StudyApp;
  var ui = window.StudyUI;

  function state() { return app.getState(); }
  function h(tag, attrs, children) { return app.h(tag, attrs, children); }

  function viewSetup() {
    var training = state().training;
    var review = h("button", { type: "button", className: "chip", "data-filter": "review", "aria-pressed": String(!!training.reviewOnly), text: "復習だけ" });
    review.addEventListener("click", function () {
      training.reviewOnly = !training.reviewOnly;
      review.setAttribute("aria-pressed", String(training.reviewOnly));
    });
    var go = function () { app.startTraining(!!training.reviewOnly, { useSetup: true }); };
    return h("section", { className: "view room" }, [
      h("div", { className: "ui-panel sheet", "data-scroll": "setup" }, [
        h("h1", { text: "トレーニング" }),
        h("div", { className: "acts" }, [
          ui.button("おまかせで" + state().save.settings.sessionSize + "問", "main", app.startQuick, { id: "quick-start" }),
          ui.button("下の条件ではじめる", "lime", go, { id: "start-session" })
        ])
      ].concat(ui.mainFilters(), [
        ui.filterGroup("形式", "types", Object.keys(app.TYPE_LABELS).map(function (key) { return [key, app.TYPE_LABELS[key]]; })),
        ui.filterGroup("レベル", "levels", [[1, "基礎"], [2, "実務"], [3, "応用"]]),
        h("div", { className: "filter" }, [h("h3", { text: "そのほか" }), h("div", { className: "chips" }, [review])]),
        ui.button("ホームへ", "sub small", app.goStart)
      ]))
    ]);
  }

  function storyBack(training) {
    var book = training && training.options && training.options.book;
    if (book && app.views.book) {
      return ui.button("参考書へもどる", "main", function () {
        app.views.book.openSection(book.sectionId);
      }, { id: "back-book" });
    }
    var story = training && training.options && training.options.story;
    if (!story || !app.views.story) return null;
    var dojo = (window.STORY_DOJOS || []).filter(function (item) { return item.id === story.dojoId; })[0];
    return ui.button((dojo ? dojo.name : "道場") + "へもどる", "main", function () {
      app.views.story.backFromTraining(story.dojoId);
    }, { id: "back-dojo" });
  }

  function viewEmpty() {
    var back = storyBack(state().training);
    return h("section", { className: "view room" }, [
      h("div", { className: "ui-panel sheet" }, [
        h("h1", { text: "トレーニング" }),
        h("p", { text: state().training.reviewOnly ? "復習が来ている問題はない。" : "この条件の問題がない。" }),
        h("div", { className: "acts" }, [back, back ? null : ui.button("条件を選び直す", "main", app.openTraining), ui.button("ホームへ", "sub", app.goStart)])
      ])
    ]);
  }

  function viewDone() {
    var training = state().training;
    var actions = [];
    var back = storyBack(training);
    if (back) actions.push(back);
    actions.push(ui.button("もう一度この条件で", back ? "sub" : "main", function () { app.againTraining(training); }, { id: "again" }));
    actions.push(ui.button("ホームへ", "sub", app.goStart));
    return h("section", { className: "view room" }, [
      ui.resultPanel({
        title: "今日は " + state().save.todayCount + " 問",
        kind: "quiet",
        scores: [["正解", training.correct], ["解答", training.answered], ["経験値 +", state().xpGained]],
        actions: actions
      })
    ]);
  }

  function dots(training) {
    var nodes = training.queue.map(function (question, index) {
      var mark = training.marks[index];
      return h("i", { className: (mark === true ? "ok" : mark === false ? "ng" : "") + (index === training.cursor ? " now" : ""), text: mark === true ? "○" : mark === false ? "×" : "" });
    });
    nodes.push(h("span", { className: "dots-more", hidden: true }));
    return h("div", { className: "dots", "aria-label": "この回の正誤" }, nodes);
  }

  function fitDots() {
    var box = document.querySelector(".room .dots");
    if (!box) return;
    var more = box.querySelector(".dots-more");
    var items = Array.prototype.filter.call(box.children, function (node) { return node.tagName === "I"; });
    if (!more || !items.length) return;
    items.forEach(function (node) { node.hidden = false; });
    more.hidden = true;
    var hand = window.matchMedia("(max-width: 799px), (max-aspect-ratio: 1/1)").matches;
    if (!hand) return;
    var top = items[0].offsetTop;
    var per = 1;
    var index;
    for (index = 1; index < items.length; index += 1) {
      if (items[index].offsetTop !== top) break;
      per += 1;
    }
    var cap = Math.max(1, per * 2 - 2);
    if (items.length <= cap) return;
    var current = 0;
    items.forEach(function (node, itemIndex) { if (node.classList.contains("now")) current = itemIndex; });
    var start = Math.max(0, Math.min(current - Math.floor(cap / 2), items.length - cap));
    items.forEach(function (node, itemIndex) { node.hidden = itemIndex < start || itemIndex >= start + cap; });
    more.hidden = false;
    more.textContent = "ほか " + (items.length - cap);
  }

  function viewPlay() {
    var training = state().training;
    var quiz = state().quiz;
    var question = quiz.question;
    var due = app.selectableQuestions(true, false).length;
    var info = (app.TYPE_LABELS[question.type] || question.type) + "・" + (app.LEVEL_LABELS[question.level] || "");
    var body = ui.askColumns([ui.questionHead(question, info)].concat(ui.questionNodes(quiz)));
    var nodes = [
      h("p", { className: "room-info" }, [
        h("span", { text: (training.cursor + 1) + "問目 / " + training.queue.length }),
        h("span", { text: "今日 " + state().save.todayCount + " 問　復習 " + due })
      ]),
      h("div", { className: "ask ui-panel" }, body)
    ];
    if (quiz.phase === "explain") {
      nodes.push(ui.explainPanel(quiz, [
        ui.button("もういちど解く", "main", app.retryQuiz, { id: "retry-button" }),
        ui.button("次へ", "sub", function () { if (state().quizNext) state().quizNext(); }, { id: "next-button" })
      ]));
    }
    return h("section", { className: "view room" }, [
      h("div", { className: "room-scroll", "data-scroll": "play" + training.cursor }, nodes),
      dots(training)
    ]);
  }

  function viewTraining() {
    var training = state().training;
    if (!training || training.phase === "setup") return viewSetup();
    if (training.phase === "empty") return viewEmpty();
    if (training.phase === "done") return viewDone();
    return viewPlay();
  }
  viewTraining.after = function () {
    ui.afterExplain();
    ui.runCounts(document.getElementById("app"));
    fitDots();
    var input = document.getElementById("answer-input");
    if (input && window.matchMedia("(min-width: 800px)").matches) input.focus({ preventScroll: true });
  };

  window.addEventListener("resize", fitDots);
  app.views.training = viewTraining;
})();
