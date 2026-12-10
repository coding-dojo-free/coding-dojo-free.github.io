/* シンプルモード。正解したステップのコードだけを、プレビューに足す。 */
(function () {
  var app = window.StudyApp;
  var ui = window.StudyUI;
  var fx = window.StudyFx;
  var sound = window.StudySound;

  function state() { return app.getState(); }
  function h(tag, attrs, children) { return app.h(tag, attrs, children); }
  function sites() { return window.SIMPLE_MODE.sites.filter(function (site) { return site.steps.length; }); }
  function site() {
    var list = sites();
    return list.filter(function (one) { return one.id === state().simpleSite; })[0] || list[0] || null;
  }

  function savedOf(current) {
    var saved = state().save.simpleProgress[current.id];
    if (!saved) {
      saved = { nextStep: 0, finished: false, finalStepIndex: null, celebrated: false };
      state().save.simpleProgress[current.id] = saved;
    }
    return saved;
  }
  function progress() { return savedOf(site()); }
  function save() { app.persist(); }

  /* ---- プレビューの組み立て ---- */
  function chunkLines(text, mark) {
    if (!text) return [];
    return String(text).split("\n").filter(function (line) { return line !== ""; }).map(function (line) {
      return { text: line, mark: mark };
    });
  }

  // 最後に足した行と、確認問題で隠す行に印を付ける
  function parts(doneCount, hideStep) {
    var current = site();
    var out = {
      html: chunkLines(current.base.html, ""),
      css: chunkLines(current.base.css, ""),
      js: chunkLines(current.base.js, "")
    };
    for (var i = 0; i < doneCount; i++) {
      var mark = i === hideStep ? "hide" : i === doneCount - 1 && hideStep == null ? "fresh" : "";
      ["html", "css", "js"].forEach(function (kind) {
        out[kind] = out[kind].concat(chunkLines(current.steps[i].add[kind], mark));
      });
    }
    return out;
  }

  function joinParts(list) { return list.map(function (line) { return line.text; }).join("\n"); }

  // そのステップが画面のどこを変えたかを、CSS の指定(セレクタ)で返す
  function targets(add) {
    var found = [];
    if (add.html) {
      var doc = new DOMParser().parseFromString(add.html, "text/html");
      Array.prototype.forEach.call(doc.body.children, function (node) {
        var name = node.tagName.toLowerCase();
        found.push(node.id ? "#" + node.id : node.classList.length ? name + "." + node.classList[0] : name);
      });
    }
    String(add.css || "").replace(/([^{}]+)\{/g, function (all, selector) {
      selector = selector.trim();
      if (selector && selector.charAt(0) !== "@") found.push(selector);
      return all;
    });
    String(add.js || "").replace(/(?:querySelector(?:All)?|getElementById)\(\s*["']([^"']+)["']/g, function (all, selector) {
      found.push(all.indexOf("getElementById") === 0 ? "#" + selector : selector);
      return all;
    });
    return found;
  }

  function srcdoc(doneCount, glowStep, kind) {
    var built = parts(doneCount, null);
    var extra = "";
    if (glowStep != null) {
      var motion = kind === "new"
        ? "@keyframes study-put{0%{transform:scale(0)}43%{transform:scale(1.06)}100%{transform:none}}@keyframes study-glow{0%,60%{outline-color:#FFE14A}100%{outline-color:transparent}}" +
          "[data-study-glow]{outline:4px solid transparent;outline-offset:2px;animation:study-glow .6s" + (fx.isCalm() ? "" : ",study-put .35s") + "}body[data-study-glow]{animation:study-glow .6s;outline-offset:-6px}"
        : "[data-study-glow]{outline:4px solid #FFE14A;outline-offset:2px}body[data-study-glow]{outline-offset:-6px}";
      extra = "<style>" + motion + "</style><script>" + JSON.stringify(targets(site().steps[glowStep].add)).replace(/</g, "\\u003c") +
        ".forEach(function(s){try{document.querySelectorAll(s).forEach(function(n){n.setAttribute('data-study-glow','')})}catch(e){}})</script>";
    }
    return "<!DOCTYPE html><html><head><meta charset=\"utf-8\"><style>" +
      joinParts(built.css) + "</style></head><body>" + joinParts(built.html) +
      "<script>" + joinParts(built.js) + "</script>" + extra + "</body></html>";
  }

  /* ---- 確認問題 ---- */
  function finalQuestion(current, index) {
    var step = current.steps[index];
    var check = step.finalCheck || {};
    var add = step.add;
    var kind = add.html ? "HTML" : add.css ? "CSS" : "JavaScript";
    return {
      id: current.id + "-final-" + (index + 1),
      type: "fill",
      level: 2,
      tags: [],
      prompt: check.prompt || "確認だ。ステップ" + (index + 1) + "で足した" + kind + "を、選択肢なしで1行書いてみよう。",
      code: "",
      accept: check.accept || [add.html || add.css || add.js],
      explain: step.question.explain,
      wrongReasons: {},
      terms: [],
      initialIntervalDays: 0,
      category: "simple",
      categoryName: current.title
    };
  }

  function finalPicks(current) {
    var picks = current.finalCheckFrom;
    return picks.length ? picks : current.steps.map(function (_, index) { return index; });
  }

  // 確認問題も復習に出せるように、出題されうるものをすべて返す
  function simpleFinals() {
    var list = [];
    sites().forEach(function (current) {
      finalPicks(current).forEach(function (index) { list.push(finalQuestion(current, index)); });
    });
    return list;
  }

  /* ---- 進行 ---- */
  function showQuestion() {
    var saved = progress();
    var current = site();
    var question;
    state().simplePhase = "play";
    if (saved.finished) question = null;
    else if (saved.nextStep >= current.steps.length) {
      if (!Number.isInteger(saved.finalStepIndex) || saved.finalStepIndex >= current.steps.length) {
        var picks = finalPicks(current);
        saved.finalStepIndex = picks[Math.floor(Math.random() * picks.length)];
        save();
      }
      question = finalQuestion(current, saved.finalStepIndex);
    } else question = current.steps[saved.nextStep].question;
    state().afterGrade = onGrade;
    state().quizNext = onNext;
    if (question) app.beginQuiz(question, false);
    else state().quiz = null;
    if (!state().simpleView) state().simpleView = "site";
    app.setScreen("simple");
  }

  function onGrade(quiz) {
    if (state().screen !== "simple" || !quiz.result.correct) return;
    var saved = progress();
    if (saved.nextStep >= site().steps.length) saved.finished = true;
    else {
      saved.nextStep += 1;
      state().simpleFresh = saved.nextStep - 1;
      state().simpleView = "site";
      setTimeout(function () { sound.play("put"); }, 220);
    }
    save();
  }

  function onNext() {
    var quiz = state().quiz;
    if (!quiz || quiz.phase !== "explain") return;
    if (!quiz.result.correct) {
      app.beginQuiz(quiz.question, true);
      app.render();
      return;
    }
    var saved = progress();
    // 8つ目まで組み上がったら、確認問題の前に「サイト完成!」を見せる
    if (!saved.finished && saved.nextStep >= site().steps.length && !saved.celebrated) {
      saved.celebrated = true;
      app.addXp(50);
      save();
      state().simplePhase = "complete";
      state().quiz = null;
      state().quizNext = showQuestion;
      app.render();
      sound.play("win");
      fx.confetti();
      setTimeout(ui.flushRankUp, 900);
      return;
    }
    showQuestion();
  }

  function restart() {
    var saved = progress();
    saved.nextStep = 0;
    saved.finished = false;
    saved.finalStepIndex = null;
    saved.celebrated = false;
    save();
    state().xpGained = 0;
    showQuestion();
  }

  /* ---- 画面 ---- */
  function codeList(title, lines) {
    var nodes = [h("h3", { text: title })];
    if (!lines.length) nodes.push(h("p", { className: "meta", text: "まだない" }));
    lines.forEach(function (line) {
      var text = line.mark === "hide" ? "？ ここは、自分で書こう" : line.text;
      nodes.push(h("pre", { className: "code" + (line.mark === "fresh" ? " fresh-line" : "") }, [h("code", { text: (line.mark === "fresh" ? "▶ " : "") + text })]));
    });
    return h("div", {}, nodes);
  }

  function browser(doneCount, checkStep) {
    var view = state().simpleView === "code" ? "code" : "site";
    function tab(name, label) {
      return h("button", { type: "button", className: "tab", "aria-pressed": String(view === name), text: label, onClick: function () { sound.play("tap"); state().simpleView = name; app.render(); } });
    }
    var inside;
    if (view === "code") {
      var built = parts(doneCount, checkStep);
      inside = h("div", { className: "code-view", "data-scroll": "code" }, [codeList("HTML", built.html), codeList("CSS", built.css), codeList("JavaScript", built.js)]);
    } else {
      inside = document.createElement("iframe");
      inside.setAttribute("sandbox", "allow-scripts");
      inside.setAttribute("title", "サイトのプレビュー");
      var fresh = state().simpleFresh;
      state().simpleFresh = null;
      inside.srcdoc = checkStep != null ? srcdoc(doneCount, checkStep, "check") : srcdoc(doneCount, fresh, "new");
    }
    var total = site().steps.length;
    var points = [];
    for (var i = 0; i < total; i++) points.push(h("i", { className: i < doneCount ? "on" : "" }));
    return h("div", { className: "site-side" }, [
      h("div", { className: "browser" }, [
        h("div", { className: "browser-bar" }, [
          h("span", { className: "lights", "aria-hidden": "true" }, [h("i"), h("i"), h("i")]),
          h("span", { className: "address", text: "https://local.site/" }),
          tab("site", "サイト"), tab("code", "コード")
        ]),
        inside
      ]),
      h("div", { className: "steps" }, [h("span", { text: doneCount + "/" + total })].concat(points))
    ]);
  }

  function rankLabel(rank) {
    return rank === 1 ? "やさしい" : rank === 3 ? "むずかしい" : "ふつう";
  }

  function orderedSites() {
    return sites().slice().sort(function (a, b) {
      var left = a.rank === 1 || a.rank === 3 ? a.rank : 2;
      var right = b.rank === 1 || b.rank === 3 ? b.rank : 2;
      return left - right || (a.order || 0) - (b.order || 0);
    });
  }

  function viewPick() {
    return h("section", { className: "view select" }, [
      h("h1", { text: "どのサイトを組み立てる?" }),
      h("div", { className: "foes" }, orderedSites().map(function (one) {
        var saved = state().save.simpleProgress[one.id] || { nextStep: 0, finished: false };
        var mark = saved.finished ? "完成" : Math.min(saved.nextStep, one.steps.length) + "/" + one.steps.length + " まで";
        return h("button", { type: "button", className: "ui-btn foe-btn site-btn", "data-site": one.id, onClick: function () { sound.play("go"); openSite(one.id); } }, [
          fx.picture("simple"),
          h("span", { className: "foe-text" }, [
            h("strong", { text: one.title }),
            h("span", { text: rankLabel(one.rank) + "　" + mark })
          ])
        ]);
      })),
      ui.button("ホームへ", "sub small", app.goStart)
    ]);
  }

  function viewSimple() {
    var current = site();
    if (!current) {
      return h("section", { className: "view select" }, [
        h("h1", { text: "シンプルモードの問題はない。" }),
        ui.button("ホームへ", "main", app.goStart)
      ]);
    }
    if (state().simplePhase === "pick") return viewPick();
    var saved = progress();
    var doneCount = saved.finished ? current.steps.length : Math.min(saved.nextStep, current.steps.length);
    var quiz = state().quiz;
    var checking = !saved.finished && saved.nextStep >= current.steps.length;
    // 最後のステップの解説を見ている間は、まだ確認問題を選んでいないので何も光らせない
    var checkStep = checking && Number.isInteger(saved.finalStepIndex) && state().simplePhase === "play" ? saved.finalStepIndex : null;
    var label = saved.finished ? "完成" : checking ? "確認" : (saved.nextStep + 1) + " / " + current.steps.length;
    var body = [];
    if (state().simplePhase === "complete") {
      body.push(ui.resultPanel({
        title: "サイト完成!", kind: "win small-banner",
        scores: [["部品", current.steps.length], ["経験値 +", state().xpGained]],
        actions: [ui.button("確認問題へ", "main", showQuestion, { id: "to-final" }), ui.button("ホームへ", "sub", app.goStart)]
      }));
    } else if (quiz) {
      body.push(h("div", { className: "ask ui-panel" }, [ui.questionHead(quiz.question, label)].concat(ui.questionNodes(quiz))));
      if (quiz.phase === "explain") {
        body.push(ui.explainPanel(quiz, [
          ui.button(quiz.result.correct ? "次へ" : "もういちど解く", "main", onNext, { id: "next-button" })
        ]));
      }
    } else {
      body.push(h("div", { className: "ask ui-panel" }, [
        h("div", { className: "head" }, [h("span", { className: "cat", text: current.title }), h("span", { className: "meta", text: label })]),
        h("p", { className: "q", text: "トップページができた! プレビューで、ボタンや並びを見てみよう" })
      ]));
    }
    body.push(h("div", { className: "acts low" }, [
      ui.button("最初から作り直す", "sub small", restart),
      sites().length > 1 ? ui.button("サイトを選ぶ", "sub small", function () { openSimple(); }) : null
    ]));
    return h("section", { className: "view simple" }, [
      browser(doneCount, checkStep),
      h("div", { className: "quiz-side", "data-scroll": "quiz" + saved.nextStep + (quiz ? quiz.phase : "") }, body)
    ]);
  }
  function markQuizMore(node) {
    if (!node) return;
    var more = node.scrollHeight > node.clientHeight + 4 && node.scrollTop + node.clientHeight < node.scrollHeight - 4;
    if (more) node.setAttribute("data-more", "1");
    else node.removeAttribute("data-more");
  }

  viewSimple.after = function () {
    ui.afterExplain();
    ui.runCounts(document.getElementById("app"));
    var quiz = document.querySelector("#app .quiz-side");
    if (!quiz) return;
    markQuizMore(quiz);
    quiz.addEventListener("scroll", function () { markQuizMore(quiz); }, { passive: true });
  };
  window.addEventListener("resize", function () { markQuizMore(document.querySelector("#app .quiz-side")); });

  function openSite(id) {
    state().simpleSite = id;
    state().simpleView = "site";
    state().simpleFresh = null;
    state().xpGained = 0;
    showQuestion();
  }

  // サイトが1つなら選ばずに始める
  function openSimple() {
    var list = sites();
    state().quiz = null;
    state().quizNext = null;
    if (list.length === 1) { openSite(list[0].id); return; }
    state().simplePhase = "pick";
    app.setScreen("simple");
  }

  app.simpleFinals = simpleFinals;
  app.views.simple = viewSimple;
  app.views.simple.open = openSimple;
  app.views.simple.openSite = openSite;
})();
