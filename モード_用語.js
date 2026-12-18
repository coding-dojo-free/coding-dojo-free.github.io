/* 辞書。言葉の一覧と習得、その問題、エラー文と問題の検索を一つの画面にまとめる。 */
(function () {
  var app = window.StudyApp;
  var ui = window.StudyUI;
  var sound = window.StudySound;
  var ROW_OF = {};
  "あいうえお".split("").forEach(function (ch) { ROW_OF[ch] = "あ"; });
  "かきくけこがぎぐげご".split("").forEach(function (ch) { ROW_OF[ch] = "か"; });
  "さしすせそざじずぜぞ".split("").forEach(function (ch) { ROW_OF[ch] = "さ"; });
  "たちつてとだぢづでど".split("").forEach(function (ch) { ROW_OF[ch] = "た"; });
  "なにぬねの".split("").forEach(function (ch) { ROW_OF[ch] = "な"; });
  "はひふへほばびぶべぼぱぴぷぺぽ".split("").forEach(function (ch) { ROW_OF[ch] = "は"; });
  "まみむめも".split("").forEach(function (ch) { ROW_OF[ch] = "ま"; });
  "やゆよ".split("").forEach(function (ch) { ROW_OF[ch] = "や"; });
  "らりるれろ".split("").forEach(function (ch) { ROW_OF[ch] = "ら"; });
  "わをん".split("").forEach(function (ch) { ROW_OF[ch] = "わ"; });

  function state() { return app.getState(); }
  function h(tag, attrs, children) { return app.h(tag, attrs, children); }

  function session() {
    if (!state().termSession) state().termSession = freshSession();
    return state().termSession;
  }

  function freshSession() {
    return { phase: "list", query: "", category: "", name: "", drawer: false, returnScreen: "" };
  }

  function toHiragana(text) {
    return String(text || "").replace(/[\u30A1-\u30F6]/g, function (ch) {
      return String.fromCharCode(ch.charCodeAt(0) - 0x60);
    });
  }

  function rowOf(term) {
    var reading = toHiragana(term.reading || term.name);
    var first = reading.charAt(0);
    return ROW_OF[first] || "その他";
  }

  var KANA = "ぁあぃいぅうぇえぉおかきくけこがぎぐげごさしすせそざじずぜぞたっちつてとだぢづでどなにぬねのはひふへほばびぶべぼぱぴぷぺぽまみむめもゃやゅゆょよらりるれろゎわゐゑをんー"; // 文体チェックの対象外

  function kanaRank(ch) {
    var index = KANA.indexOf(ch);
    return index === -1 ? 1000 + ch.charCodeAt(0) : index;
  }

  function sortedTerms() {
    return window.QUESTION_BANK.terms.slice().sort(function (a, b) {
      var ar = toHiragana(a.reading || a.name);
      var br = toHiragana(b.reading || b.name);
      var length = Math.max(ar.length, br.length);
      for (var i = 0; i < length; i++) {
        var left = i < ar.length ? kanaRank(ar.charAt(i)) : -1;
        var right = i < br.length ? kanaRank(br.charAt(i)) : -1;
        if (left !== right) return left - right;
      }
      return 0;
    });
  }

  function termQuestions() {
    return window.QUESTION_BANK.questions.filter(function (question) {
      return (question.tags || []).indexOf("用語") !== -1;
    });
  }

  // 「用語」の問題が無い言葉では、その言葉が関連用語に入っている問題を出す
  function questionsFor(name) {
    var hasName = function (question) { return (question.terms || []).indexOf(name) !== -1; };
    var tagged = termQuestions().filter(hasName);
    if (tagged.length) return tagged;
    var simple = [];
    window.SIMPLE_MODE.sites.forEach(function (site) {
      site.steps.forEach(function (step) { simple.push(step.question); });
    });
    return window.QUESTION_BANK.questions.concat(simple).filter(hasName);
  }

  function matches(term, query) {
    if (!query) return true;
    var hay = [term.name, term.reading, term.short, term.categoryName].join(" ").toLowerCase();
    return hay.indexOf(String(query).trim().toLowerCase()) !== -1;
  }

  // 習得の印。出題される問題の箱から決めるだけで、箱は変えない
  function status(name) {
    var list = questionsFor(name);
    var boxes = list.map(function (question) { return (state().save.progress[question.id] || {}).box || 0; });
    if (!list.length || boxes.every(function (box) { return box === 0; })) return "new";
    var steady = list.every(function (question, i) { return boxes[i] >= 3 && !app.isDue(question); });
    return steady ? "steady" : "due";
  }
  var STATUS = { "new": ["・", "未出題"], due: ["△", "復習待ち"], steady: ["○", "安定"] };

  function termByName(name) {
    return window.QUESTION_BANK.terms.filter(function (term) { return term.name === name; })[0] || null;
  }

  function choose(name) {
    var current = session();
    sound.play("tap");
    current.phase = "list";
    current.name = name;
    current.drawer = false;
    if (!current.returnScreen) {
      state().quiz = null;
      state().quizNext = null;
    }
    app.render();
  }

  function lookup() {
    var query = session().query || "";
    if (!window.StudyDict || !StudyDict.fold(query)) return null;
    StudyDict.prepare(window.QUESTION_BANK, window.SIMPLE_MODE);
    return StudyDict.search(StudyDict.index(), query);
  }

  function solveHit(question, questions) {
    var rest = questions.filter(function (item) { return item.id !== question.id; });
    app.startTraining(false, { questions: [question].concat(rest).slice(0, 30), fromDictionary: true });
  }

  function backToList() {
    var current = session();
    current.phase = "list";
    state().afterGrade = null;
    state().quiz = null;
    state().quizNext = null;
    app.render();
  }

  function nextTerm() {
    var quiz = state().quiz;
    var current = session();
    if (!quiz || quiz.phase !== "explain" || current.phase !== "play") return;
    if (current.cursor + 1 >= current.queue.length) {
      current.phase = "done";
      state().quiz = null;
      state().quizNext = null;
      app.render();
      return;
    }
    current.cursor += 1;
    app.beginQuiz(current.queue[current.cursor], false);
    app.render();
  }

  function startQuiz(name, questions) {
    var current = session();
    var queue = app.shuffle(questions || questionsFor(name)).slice(0, state().save.settings.sessionSize);
    if (!queue.length) return;
    state().afterGrade = function (quiz) {
      if (state().screen !== "terms" || current.phase !== "play") return;
      current.answered += 1;
      if (!quiz.result.correct && !current.requeued[quiz.question.id]) {
        current.requeued[quiz.question.id] = true;
        current.queue.push(quiz.question);
      }
      if (quiz.result.correct) current.correct += 1;
    };
    state().quizNext = nextTerm;
    state().xpGained = 0;
    Object.assign(current, { phase: "play", title: name, name: questions ? "" : name, queue: queue, cursor: 0, requeued: {}, correct: 0, answered: 0, drawer: false });
    app.beginQuiz(queue[0], false);
    app.render();
  }

  function bookWords() {
    var book = app.views.book;
    return book && book.bookWords ? book.bookWords() : { learned: [], all: [] };
  }

  function shownTerms() {
    var current = session();
    return sortedTerms().filter(function (term) {
      return matches(term, current.query) && (!current.category || term.category === current.category);
    });
  }

  function listNodes() {
    var terms = shownTerms();
    var nodes = [];
    if (!terms.length) {
      nodes.push(h("p", { className: "empty", text: "一致する用語はない。" }));
      var found = lookup();
      if (found && found.similar && found.similar.length) {
        nodes.push(h("h3", { text: "似ている言葉" }));
        found.similar.forEach(function (term) {
          nodes.push(h("button", {
            type: "button", className: "term-row", "data-term": term.name,
            onClick: function () { choose(term.name); }
          }, [h("span", { text: term.name }), h("em", { text: term.short || "" })]));
        });
      }
    }
    // 参考書で習った言葉を先に並べ、習っていない言葉は下にまとめる
    var learned = bookWords().learned;
    var first = terms.filter(function (term) { return learned.indexOf(term.name) >= 0; });
    var rest = terms.filter(function (term) { return learned.indexOf(term.name) < 0; });
    function addRows(list) {
      var lastRow = "";
      list.forEach(function (term) {
        var row = rowOf(term);
        if (row !== lastRow) {
          lastRow = row;
          nodes.push(h("h3", { text: row + "行" }));
        }
        var mark = STATUS[status(term.name)];
        nodes.push(h("button", {
          type: "button", className: "term-row", "data-term": term.name,
          "aria-pressed": String(session().name === term.name),
          onClick: function () { choose(term.name); }
        }, [h("span", { text: term.name }), h("em", { text: mark[0] + " " + mark[1] })]));
      });
    }
    if (first.length) {
      nodes.push(h("h3", { className: "term-group", text: "参考書で習った言葉" }));
      addRows(first);
      if (rest.length) nodes.push(h("h3", { className: "term-group", text: "まだ習っていない" }));
    }
    addRows(rest);
    return nodes;
  }

  function repaintList() {
    var list = document.getElementById("term-list");
    if (list) list.replaceChildren.apply(list, listNodes());
  }

  function repaintHits() {
    var host = document.getElementById("dict-hits");
    if (!host) return;
    var found = lookup();
    var panel = found ? hitPanel(found) : null;
    host.replaceChildren.apply(host, panel ? [panel] : []);
  }

  function tabs() {
    var current = session();
    var items = [["", "すべて"]].concat(window.QUESTION_BANK.categories.map(function (item) { return [item.category, item.categoryName]; }));
    return h("div", { className: "chips tabs" }, items.map(function (item) {
      return h("button", {
        type: "button", className: "chip", "aria-pressed": String(current.category === item[0]), "data-tab": item[0], text: item[1],
        onClick: function () { sound.play("tap"); current.category = item[0]; app.render(); }
      });
    }));
  }

  function side() {
    var current = session();
    var words = bookWords();
    var names = window.QUESTION_BANK.terms.map(function (term) { return term.name; });
    var inBook = words.all.filter(function (name) { return names.indexOf(name) >= 0; }).length;
    var learnedCount = words.learned.filter(function (name) { return names.indexOf(name) >= 0; }).length;
    // 新しい参考書が無い版(無料版)では、前と同じ「覚えた用語」を出す
    var steady = window.QUESTION_BANK.terms.filter(function (term) { return status(term.name) === "steady"; }).length;
    return h("div", { className: "term-side" + (current.drawer ? " open" : "") }, [
      h("button", { type: "button", className: "ui-btn sub small drawer-button", id: "drawer", text: current.drawer ? "一覧を閉じる" : "用語の一覧を開く", onClick: function () { sound.play("tap"); current.drawer = !current.drawer; app.render(); } }),
      h("div", { className: "term-index ui-panel" }, [
        h("p", { className: "learned", text: inBook ? "参考書で習った言葉 " + learnedCount + " / " + inBook : "覚えた用語 " + steady + " / " + names.length }),
        tabs(),
        h("input", {
          id: "term-search", type: "search", className: "ui-input", placeholder: "言葉やエラー文", "aria-label": "辞書を検索", value: current.query || "",
          onInput: function (event) {
            // 入力欄は作り直さず、一覧と検索結果だけを描き直す(日本語の変換を途切れさせない)
            current.query = event.target.value;
            var picked = termByName(current.name);
            if (picked && !matches(picked, current.query)) {
              current.name = "";
              var shown = document.getElementById("term-entry");
              if (shown) shown.remove();
            }
            repaintList();
            repaintHits();
          }
        }),
        h("div", { id: "term-list", "data-scroll": "terms" }, listNodes())
      ])
    ]);
  }

  function entry(term) {
    var similar = term.confusedWith || [];
    var count = questionsFor(term.name).length;
    var lesson = app.views.book && app.views.book.lessonOf ? app.views.book.lessonOf(term.name) : null;
    return h("div", { className: "ui-panel entry" }, [
      h("h2", { text: term.name })
    ].concat(ui.termDetail(term), [
      lesson ? ui.button(lesson.label, "sub", function () { app.views.book.openSection(lesson.id); }, { id: "lesson-" + lesson.id }) : null,
      similar.length ? h("p", { className: "extras" }, [document.createTextNode("まぎらわしい言葉: ")].concat(similar.map(function (name) {
        return h("button", { type: "button", className: "term-inline", text: name, onClick: function () { if (termByName(name)) choose(name); } });
      }))) : null,
      count ? ui.button("この用語の問題を解く（" + count + "問）", "main", function () { startQuiz(term.name); }, { id: "solve-" + term.name }) : h("p", { text: "この用語の問題は、まだない。" })
    ]));
  }

  function main() {
    var current = session();
    var quiz = state().quiz;
    if (current.phase === "done") {
      return [ui.resultPanel({
        title: "調査おわり", kind: "quiet",
        scores: [["正解", current.correct], ["解答", current.answered], ["経験値 +", state().xpGained]],
        actions: [ui.button("辞書へもどる", "main", backToList, { id: "to-list" }), ui.button("ホームへ", "sub", app.goStart)]
      })];
    }
    if (current.phase === "play" && quiz) {
      var nodes = [h("div", { className: "ask ui-panel" }, ui.askColumns([
        ui.questionHead(quiz.question, current.title + "　" + (current.cursor + 1) + " / " + current.queue.length)
      ].concat(ui.questionNodes(quiz, { twoStep: true, submitLabel: "提示する" }))))];
      if (quiz.phase === "explain") {
        nodes.push(ui.explainPanel(quiz, [
          ui.button("次へ", "main", nextTerm, { id: "next-button" }),
          ui.button("もういちど解く", "sub", app.retryQuiz, { id: "retry-button" })
        ]));
      }
      nodes.push(h("div", { className: "acts low" }, [ui.button("辞書へもどる", "sub small", backToList)]));
      return nodes;
    }
    var term = termByName(current.name);
    var found = lookup();
    var hits = found ? hitPanel(found) : null;
    var body = [];
    if (term) body.push(h("div", { id: "term-entry" }, [entry(term)]));
    else if (!hits) body.push(h("div", { className: "ui-panel entry" }, [h("h2", { text: "辞書" }), h("p", { text: "一覧から言葉を選ぶと、説明と、その言葉を使う問題が出る" })]));
    body.push(h("div", { id: "dict-hits" }, hits ? [hits] : []));
    var backNames = { training: "トレーニング", battle: "対戦", story: "ストーリー", simple: "シンプル", book: "参考書", start: "ホーム" };
    var back = current.returnScreen ? ui.button((backNames[current.returnScreen] || "前の画面") + "へもどる", "sub small", function () {
      var screen = session().returnScreen;
      session().returnScreen = "";
      app.setScreen(screen);
    }, { id: "dict-return" }) : null;
    body.push(h("div", { className: "acts low" }, [
      h("button", { type: "button", className: "ui-btn pink", id: "solve-all", onClick: function () { sound.play("tap"); startQuiz("用語の問題", termQuestions()); } }, [
        document.createTextNode("用語の問題をまとめて解く"),
        h("br", { className: "phone-only" }),
        document.createTextNode("（" + termQuestions().length + "問）")
      ]),
      back,
      ui.button("ホームへ", "sub small", app.goStart)
    ]));
    return body;
  }

  function hitPanel(found) {
    var nodes = [];
    if (found.errors.length) {
      nodes.push(h("h3", { text: "エラー文 " + found.errors.length + "件" }));
      found.errors.slice(0, 8).forEach(function (hit) {
        nodes.push(h("p", { className: "dict-row static", text: hit.text + "（" + hit.count + "問）" }));
      });
    }
    if (found.questions.length) {
      nodes.push(h("h3", { text: "問題 " + found.questions.length + "件" }));
      var questions = found.questions.map(function (hit) { return hit.question; });
      found.questions.slice(0, 8).forEach(function (hit) {
        nodes.push(h("div", { className: "dict-question" }, [
          h("span", { className: "dict-row static", text: StudyDict.head(hit.question.prompt) }),
          h("button", {
            type: "button", className: "dict-solve", text: "解く",
            onClick: function () { sound.play("go"); solveHit(hit.question, questions); }
          })
        ]));
      });
    }
    return nodes.length ? h("div", { className: "ui-panel entry" }, nodes) : null;
  }

  function viewTerms() {
    var current = session();
    return h("section", { className: "view terms" }, [
      side(),
      h("div", { className: "term-main", "data-scroll": "main" + current.phase + current.name + (current.cursor || 0) + (state().quiz ? state().quiz.phase : "") }, main())
    ]);
  }
  viewTerms.after = function () {
    ui.afterExplain();
    ui.runCounts(document.getElementById("app"));
    var entry = document.getElementById("term-entry");
    var scroller = document.querySelector("#app .view.terms");
    if (!entry || !scroller) return;
    if (!window.matchMedia("(max-width: 799px), (max-aspect-ratio: 1/1)").matches) return;
    var top = entry.getBoundingClientRect().top - scroller.getBoundingClientRect().top + scroller.scrollTop;
    scroller.scrollTop = Math.max(0, top - 8);
  };

  function openTerms(options) {
    options = options || {};
    var s = state();
    s.notice = "";
    s.termPopup = null;
    if (options.keepQuiz) {
      s.termSession = freshSession();
      s.termSession.returnScreen = options.returnScreen || "";
      app.setScreen("terms");
      return;
    }
    s.afterGrade = null;
    s.quiz = null;
    s.quizNext = null;
    s.termSession = freshSession();
    app.setScreen("terms");
  }

  app.views.terms = viewTerms;
  app.views.terms.open = openTerms;
})();
