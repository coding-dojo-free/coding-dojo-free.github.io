/* 全モードで使う画面の部品。上帯、一時停止メニュー、問題の枠、解説、結果の枠、キー操作。
   問題データは必ず textContent で出す。 */
(function () {
  var app = window.StudyApp;
  var fx = window.StudyFx;
  var sound = window.StudySound;
  var MODE_NAMES = { title: "", start: "", battle: "クイズ対戦", simple: "シンプル", training: "トレーニング", terms: "辞書", story: "ストーリー" };
  var overlayKey = "";
  var overlaySave = null;
  var motionQuery = window.matchMedia ? window.matchMedia("(prefers-reduced-motion: reduce)") : null;

  function state() { return app.getState(); }
  function h(tag, attrs, children) { return app.h(tag, attrs, children); }

  function button(text, className, onClick, extra) {
    return h("button", Object.assign({
      type: "button",
      className: "ui-btn " + (className || ""),
      text: text,
      onClick: function (event) { sound.play("tap"); onClick(event); }
    }, extra || {}));
  }

  /* ---- 見た目の設定 ---- */
  function setClass(name, on) {
    if (on) document.documentElement.classList.add(name);
    else document.documentElement.classList.remove(name);
  }

  function applySettings() {
    var settings = state().save.settings;
    var calm = settings.calm === "on" || (settings.calm === "auto" && !!motionQuery && motionQuery.matches);
    setClass("calm", calm);
    setClass("pattern", settings.pattern);
    fx.setCalm(calm);
    sound.apply(settings.soundOn, settings.volume);
  }
  if (motionQuery && motionQuery.addEventListener) motionQuery.addEventListener("change", function () { if (state().save) applySettings(); });

  /* ---- 上帯と重ねる画面 ---- */
  function modeLabel(screen) {
    if (screen === "training" && state().training && state().training.options && state().training.options.story) {
      var id = state().training.options.story.dojoId;
      var dojo = (window.STORY_DOJOS || []).filter(function (item) { return item.id === id; })[0];
      return "修行・" + (dojo ? dojo.name : "道場");
    }
    return MODE_NAMES[screen] || "";
  }

  function paintHud(screen) {
    var hud = document.getElementById("hud");
    var settings = state().save.settings;
    var nodes = [];
    if (screen === "start") nodes.push(loadNode());
    else nodes.push(h("b", { text: "コーディング道場" }), h("span", { className: "mode", text: modeLabel(screen) }));
    var mute = h("button", {
      type: "button", id: "mute-button", "aria-label": settings.soundOn ? "音を消す" : "音を出す",
      onClick: function () {
        settings.soundOn = !settings.soundOn;
        app.userPersist();
        applySettings();
        sound.play("tap");
        paintHud(screen);
        overlayKey = "";
        paintOverlay();
      }
    }, [fx.icon(settings.soundOn ? "on" : "off")]);
    var pause = h("button", { type: "button", id: "pause-button", "aria-label": screen === "start" ? "設定" : "一時停止と設定", onClick: function () { sound.play("tap"); setPause(true); } }, [fx.icon(screen === "start" ? "menu" : "pause")]);
    var tools = [mute, pause];
    if (!(window.StudyDict && StudyDict.blocked())) {
      tools.unshift(h("button", {
        type: "button", id: "dict-open", "aria-label": "辞書を開く",
        onClick: function () { sound.play("tap"); app.openDictionary(); }
      }, [fx.icon("search")]));
    }
    hud.replaceChildren.apply(hud, nodes.concat(tools));
  }

  function loadNode() {
    var skipped = window.QUESTION_BANK.skipped;
    var title = h("b", { text: "コーディング道場" });
    if (!skipped.length) return title;
    return h("span", { className: "load-line" }, [
      title,
      h("button", {
        type: "button", className: "skip-tag",
        onClick: function () { state().showSkipReasons = true; setPause(true); },
        text: "読み飛ばし " + skipped.length + "問"
      })
    ]);
  }

  function setPause(on) {
    state().pause = on;
    if (!on) state().showSkipReasons = false;
    state().notice = on ? state().notice : "";
    paintOverlay();
  }

  function paintShell(screen) {
    applySettings();
    // dictionary が真のあいだは辞書の曲。story は画面名が story のとき。
    if (window.StudyBgm) window.StudyBgm.sync(screen, state().dictionary ? "dictionary" : "");
    document.body.setAttribute("data-screen", screen);
    document.getElementById("hud").style.display = screen === "title" ? "none" : "";
    document.getElementById("swim").style.display = screen === "start" ? "block" : "none";
    paintHud(screen);
    paintOverlay();
    if (window.StudyDict) window.StudyDict.paint();
  }

  function paintOverlay() {
    var host = document.getElementById("overlay");
    var s = state();
    var key = (s.pause ? "pause" : "") + "|" + (s.termPopup ? s.termPopup.name : "") + "|" + s.notice + "|" + s.showSkipReasons;
    var same = key === overlayKey && overlaySave === s.save;
    overlayKey = key;
    overlaySave = s.save;
    var open = !!(s.pause || s.termPopup);
    host.style.display = open ? "flex" : "none";
    document.getElementById("app").inert = open;
    document.getElementById("hud").inert = open;
    if (!same) {
      var scroller = host.querySelector(".pause-panel");
      var top = scroller && s.pause ? scroller.scrollTop : 0;
      host.replaceChildren.apply(host, s.termPopup ? [termPopup()] : s.pause ? [pausePanel()] : []);
      if (top && host.querySelector(".pause-panel")) host.querySelector(".pause-panel").scrollTop = top;
      var first = host.querySelector(".first-focus");
      if (open && first && !top) first.focus({ preventScroll: true });
    }
    paintNotice();
  }

  // 保存の失敗などのお知らせ。設定を開いていないときは下に短く出す
  function paintNotice() {
    var host = document.getElementById("notice");
    var s = state();
    var show = !!s.notice && !s.pause;
    host.style.display = show ? "block" : "none";
    host.textContent = show ? s.notice : "";
  }

  /* ---- 一時停止メニュー(設定) ---- */
  function toggle(label, read, write, id) {
    var node = h("button", { type: "button", className: "switch", role: "switch", id: id || null, "aria-checked": String(!!read()) }, [
      h("span", { text: label }), h("i", {}, [h("em", { text: read() ? "オン" : "オフ" })])
    ]);
    node.addEventListener("click", function () {
      write(!read());
      app.userPersist();
      applySettings();
      sound.play("tap");
      node.setAttribute("aria-checked", String(!!read()));
      node.querySelector("em").textContent = read() ? "オン" : "オフ";
      paintHud(document.body.getAttribute("data-screen"));
    });
    return node;
  }

  function numberField(label, id, read, write, max) {
    return h("label", { className: "set-row" }, [
      h("span", { text: label }),
      h("input", {
        id: id, type: "number", min: "1", max: String(max), value: String(read()),
        onChange: function (event) {
          var number = parseInt(event.target.value, 10);
          if (!Number.isInteger(number) || number < 1 || number > max) {
            event.target.value = String(read());
            return;
          }
          write(number);
          app.userPersist();
          if (state().screen === "start") app.render();
        }
      })
    ]);
  }

  function updateSection() {
    if (!window.APP_VERSION || !window.UpdateNotice) return null;
    var result = h("div", { id: "update-check-result" });
    var offline = h("p", { id: "offline-ready", text: "ネットが無くても遊べる:確かめている" });
    paintOffline(offline);
    return h("div", {}, [
      h("h3", { text: "アプリの更新" }),
      h("p", { text: "いまの版:" + window.UpdateNotice.format(window.APP_VERSION) }),
      offline,
      button("新しい版を確かめる", "small", function () {
        result.textContent = "";
        window.UpdateNotice.checkManual(function (answer) { paintUpdateResult(result, answer); });
      }),
      result
    ]);
  }

  // 準備が終わるまで、設定を開いている間は見直す
  function paintOffline(node) {
    window.UpdateNotice.offlineReady().then(function (ready) {
      node.textContent = "ネットが無くても遊べる:" + (ready ? "準備できた" : "準備中");
      if (!ready) setTimeout(function () { if (node.isConnected) paintOffline(node); }, 2000);
    });
  }

  function paintUpdateResult(node, answer) {
    node.replaceChildren();
    if (!answer || answer.kind === "offline") {
      node.textContent = "確かめられなかった。ネットがつながっているか、見てみよう";
      return;
    }
    if (answer.kind === "latest") {
      node.textContent = "最新だ";
      return;
    }
    if (answer.kind === "login") {
      node.append(document.createTextNode("ログインが切れた。"), button("開き直す", "small", function () { location.reload(); }), document.createTextNode("を押して、メールの PIN を入れ直そう"));
      return;
    }
    node.append(document.createTextNode("新しい版があります"), button("更新する", "small", function () { window.UpdateNotice.apply(answer.version); })); // 文体チェックの対象外
  }

  function pausePanel() {
    var s = state();
    var settings = s.save.settings;
    var playing = s.screen !== "start";
    var volume = h("input", { type: "range", min: "0", max: "100", step: "5", value: String(Math.round(settings.volume * 100)), id: "volume", "aria-label": "音量" });
    volume.addEventListener("input", function () { settings.volume = Number(volume.value) / 100; applySettings(); });
    volume.addEventListener("change", function () { app.userPersist(); sound.play("ok"); });
    var calmOn = function () { return document.documentElement.classList.contains("calm"); };
    var skipped = window.QUESTION_BANK.skipped;
    return h("div", { className: "ui-panel pause-panel", role: "dialog", "aria-label": "設定" }, [
      h("h2", { text: playing ? "一時停止" : "設定" }),
      s.notice ? h("p", { className: "notice", text: s.notice }) : null,
      button(playing ? "再開" : "閉じる", "main first-focus", function () { setPause(false); }, { id: "resume-button" }),
      playing ? button("ホームへ", "sub", app.goStart, { id: "home-button" }) : null,
      h("h3", { text: "音と動き" }),
      toggle("音", function () { return settings.soundOn; }, function (v) { settings.soundOn = v; }, "set-sound"),
      h("label", { className: "set-row" }, [h("span", { text: "音量" }), volume]),
      toggle("動きを減らす", calmOn, function (v) { settings.calm = v ? "on" : "off"; }, "set-calm"),
      settings.calm !== "auto" ? button("動きの設定を端末に合わせる", "small sub", function () { settings.calm = "auto"; app.userPersist(); applySettings(); overlayKey = ""; paintOverlay(); }) : null,
      toggle("色覚サポート（ブロックに模様）", function () { return settings.pattern; }, function (v) { settings.pattern = v; }, "set-pattern"),
      h("div", { className: "pattern-sample", "aria-hidden": "true" }, [1, 2, 3, 4, 5, 6].map(function (n) {
        return h("i", { className: "block swatch b" + n });
      })),
      typeof navigator.vibrate === "function" ? toggle("振動（スマホ）", function () { return settings.vibrate; }, function (v) { settings.vibrate = v; }, "set-vibrate") : null,
      h("h3", { text: "主人公" }),
      heroNameField(s),
      h("h3", { text: "遊び方" }),
      numberField("今日の目標（問）", "daily-goal", function () { return settings.dailyGoal; }, function (v) { settings.dailyGoal = v; }, 100),
      numberField("1回の問題数", "session-size", function () { return settings.sessionSize; }, function (v) { settings.sessionSize = v; }, 50),
      toggle("対戦：不正解のとき、押すまで待つ", function () { return settings.waitOnMiss; }, function (v) { settings.waitOnMiss = v; }, "set-wait"),
      toggle("対戦：玉をおまかせで置く", function () { return settings.autoPlace; }, function (v) { settings.autoPlace = v; }, "set-auto"),
      toggle("連続日数を表示する", function () { return settings.showStreak; }, function (v) { settings.showStreak = v; if (s.screen === "start") app.render(); }, "set-streak"),
      toggle("起動時にタイトル画面を出す", function () { return settings.showTitle !== false; }, function (v) { settings.showTitle = v; }, "set-title"),
      toggle("やさしい問題から出す", function () { return settings.easyFirst !== false; }, function (v) { settings.easyFirst = v; }, "set-easy"),
      h("h3", { text: "進捗" }),
      button("進捗を書き出す(JSON)", "small", app.exportSave),
      button("進捗を読み込む", "small", function () { document.getElementById("import-file").click(); }),
      button("進捗をすべて消す", "small danger", app.resetSave),
      h("input", { id: "import-file", type: "file", accept: "application/json,.json", style: { display: "none" }, onChange: app.onImportFile }),
      updateSection(),
      h("h3", { text: "問題の読み込み" }),
      h("p", { text: app.loadStatusText() }),
      skipped.length ? h("ul", { className: "skip-list" }, skipped.map(function (item) {
        return h("li", { text: item.file + " / " + item.id + " / " + item.reason });
      })) : null,
      checkSection(s)
    ]);
  }

  // この版を確かめた印と短いメモ。端末の中の進捗データ(checks)にだけ残し、書き出しの JSON にも入る
  function checkList(save) {
    return Array.isArray(save.checks) ? save.checks.filter(function (item) {
      return item && typeof item === "object" && typeof item.date === "string";
    }) : [];
  }

  function checkText(item) {
    var version = item.version && window.UpdateNotice ? window.UpdateNotice.format(item.version) : (item.version || "");
    return item.date + (version ? "　" + version : "") + (item.memo ? "　" + item.memo : "");
  }

  function checkSection(s) {
    var last = checkList(s.save).slice(-1)[0];
    var result = h("p", { id: "check-result", text: last ? "前の記録:" + checkText(last) : "まだ記録はない" });
    var memo = h("textarea", { id: "check-memo", className: "ui-input check-memo", maxlength: "200", rows: "3", placeholder: "気づいたこと(200字まで)", "aria-label": "確かめたときのメモ" });
    return h("div", {}, [
      h("h3", { text: "この版の確かめ" }),
      h("p", { text: "iPhone などで確かめたら押す。メモはこの端末の中だけに残る" }),
      memo,
      button("この版を確かめた", "small", function () {
        var now = new Date();
        var pad = function (n) { return (n < 10 ? "0" : "") + n; };
        var item = {
          date: now.getFullYear() + "-" + pad(now.getMonth() + 1) + "-" + pad(now.getDate()) + " " + pad(now.getHours()) + ":" + pad(now.getMinutes()),
          version: window.APP_VERSION || "",
          memo: String(memo.value || "").trim().slice(0, 200)
        };
        s.save.checks = checkList(s.save).concat([item]).slice(-20);
        app.userPersist();
        memo.value = "";
        result.textContent = "記録した:" + checkText(item);
        sound.play("ok");
      }, { id: "check-done" }),
      result
    ]);
  }

  function termPopup() {
    var name = state().termPopup.name;
    var term = window.QUESTION_BANK.terms.filter(function (item) { return item.name === name; })[0];
    // 「タグ」のように意味が分かれた言葉は、名前のかっこを外して当たるものを全部出す
    var same = term ? [] : window.QUESTION_BANK.terms.filter(function (item) {
      return item.name.replace(/\(.*\)$/, "") === name;
    });
    var body = [h("h2", { text: name })];
    if (term) body = body.concat(termDetail(term));
    else if (same.length) {
      same.forEach(function (item) {
        body.push(h("h3", { text: item.name }));
        body = body.concat(termDetail(item));
      });
    } else body.push(h("p", { text: "用語集に、まだこの言葉はない。" }));
    body.push(button("閉じる", "main first-focus", function () {
      state().termPopup = null;
      paintOverlay();
    }, { id: "close-term" }));
    return h("div", { className: "ui-panel popup", role: "dialog", "aria-label": name }, body);
  }

  function termDetail(term) {
    return [
      term.reading ? h("p", { className: "meta", text: term.reading + "　" + term.categoryName }) : null,
      h("p", { className: "term-short", text: term.short }),
      term.detail ? h("p", { text: term.detail }) : null,
      term.example ? h("p", { text: "例: " + term.example }) : null,
      term.analogy ? h("p", { className: "term-analogy", text: "たとえ: " + term.analogy }) : null,
      term.limit ? h("p", { className: "term-limit", text: term.limit }) : null
    ];
  }

  /* ---- 問題の枠 ---- */
  function codeNode(code) { return app.codeBlock(code); }

  function choiceNode(index, text, options) {
    return h("button", Object.assign({
      type: "button",
      className: "ui-btn choice " + (options.className || ""),
      disabled: !!options.disabled,
      onClick: options.onClick
    }, options.attrs || {}), [h("i", { text: options.mark || String(index + 1) }), h("span", { className: options.code ? "code-text" : "", text: text })]);
  }

  // 問題の本体。解説中は、同じ枠に ○ × を付けて残す
  function questionNodes(quiz, options) {
    options = options || {};
    var question = quiz.question;
    var done = quiz.phase === "explain";
    var response = quiz.response || {};
    var label = options.submitLabel || "答える";
    var submit = function () { return button(label, "main", app.submitQuiz, { id: "grade-button" }); };
    var nodes = [];
    if (question.type !== "bug_line" && question.code) nodes.push(codeNode(question.code));
    if (!done && question.hint) {
      if (!quiz.hintOpen) {
        nodes.push(button("ヒント", "sub small", function () {
          quiz.hintOpen = true;
          app.render();
        }, { id: "hint-button" }));
      } else {
        nodes.push(h("p", { className: "hint-line", text: question.hint }));
      }
    }

    if (app.isChoiceQuestion(question)) {
      nodes.push(h("div", { className: "choices" }, quiz.choiceItems.map(function (item, position) {
        var right = done && item.index === question.answer;
        var miss = done && !right && item.index === response.choiceIndex;
        return choiceNode(position, item.text, {
          disabled: done,
          className: right ? "right" : miss ? "miss" : done ? "rest" : quiz.selectedIndex === item.index ? "picked" : "",
          mark: right ? "○" : miss ? "×" : "",
          attrs: { "data-choice": String(item.index) },
          onClick: function () {
            if (!options.twoStep) { app.chooseAnswer(item.index); return; }
            sound.play("tap");
            quiz.selectedIndex = item.index;
            app.render();
          }
        });
      })));
      if (options.twoStep && !done) nodes.push(submit());
      return nodes;
    }

    if (question.type === "bug_line") {
      nodes.push(h("div", { className: "lines" }, question.code.split("\n").map(function (line, index) {
        var right = done && index === question.answer;
        var miss = done && !right && index === response.line;
        return choiceNode(index, line, {
          disabled: done, code: true,
          className: "line " + (right ? "right" : miss ? "miss" : done ? "rest" : quiz.line === index ? "picked" : ""),
          mark: right ? "○" : miss ? "×" : "",
          attrs: { "data-line": String(index) },
          onClick: function () {
            quiz.line = index;
            if (options.oneTap) { app.submitQuiz(); return; }
            sound.play("tap");
            app.render();
          }
        });
      })));
      if (!done && !options.oneTap) nodes.push(button(options.submitLabel || "この行で答える", "main", app.submitQuiz, { id: "grade-button" }));
      return nodes;
    }

    if (app.isTextQuestion(question)) {
      if (done) {
        nodes.push(h("p", { className: "reply " + (quiz.result.correct ? "right" : "miss"), text: (quiz.result.correct ? "○ " : "× ") + (response.text || "（空欄）") }));
        if (question.accept && question.accept.length) nodes.push(h("p", { className: "reply right", text: "正解例: " + question.accept[0] }));
        if (question.type === "term_request") {
          nodes.push(h("p", { className: "reply", text: "模範例: " + question.example }));
          if (quiz.result.missing && quiz.result.missing.length) nodes.push(h("p", { className: "reply miss", text: "足りない言葉: " + quiz.result.missing.join("、") }));
        }
        return nodes;
      }
      var multiline = question.type === "term_request";
      var input = h(multiline ? "textarea" : "input", {
        id: "answer-input", type: multiline ? null : "text", className: "ui-input", value: quiz.draft,
        "aria-label": "答え", autocomplete: "off", autocorrect: "off", autocapitalize: "off", spellcheck: "false",
        onInput: function (event) { quiz.draft = event.target.value; }
      });
      if (multiline) input.rows = 3;
      if (!multiline) nodes.push(symbolKeys(input, quiz));
      nodes.push(input, submit());
      return nodes;
    }

    if (question.type === "order") {
      if (done) {
        if (!quiz.result.correct) nodes.push(h("p", { className: "reply-head", text: "× あなたの順" }), codeNode((response.orderLines || []).join("\n") || "（なし）"));
        nodes.push(h("p", { className: "reply-head", text: "○ 正しい順" }), codeNode(question.lines.join("\n")));
        return nodes;
      }
      nodes.push(h("p", { className: "meta", text: "行をタップして、上から正しい順に並べよう。要らない行は残そう。" }));
      nodes.push(h("div", { className: "slots" }, quiz.order.map(function (item, index) {
        return choiceNode(index, item.text, {
          code: true, className: "line picked", attrs: { "data-ordered": item.key },
          onClick: function () { sound.play("tap"); quiz.pool.push(quiz.order.splice(index, 1)[0]); app.render(); }
        });
      }).concat(quiz.order.length ? [] : [h("p", { className: "empty", text: "ここに並ぶ" })])));
      nodes.push(h("div", { className: "lines" }, quiz.pool.map(function (item, index) {
        return choiceNode(index, item.text, {
          code: true, className: "line", mark: "＋", attrs: { "data-pool": item.key },
          onClick: function () { sound.play("tap"); quiz.order.push(quiz.pool.splice(index, 1)[0]); app.render(); }
        });
      })));
      nodes.push(submit());
      return nodes;
    }

    if (question.type === "match") {
      if (done) {
        if (!quiz.result.correct) nodes.push(h("p", { className: "reply miss", text: "× " + ((response.pairs || []).map(function (pair) { return pair.join("＝"); }).join("、") || "（なし）") }));
        question.pairs.forEach(function (pair) { nodes.push(h("p", { className: "reply right", text: "○ " + pair[0] + "＝" + pair[1] })); });
        return nodes;
      }
      nodes.push(h("p", { className: "meta", text: "左を押してから、右を押すと組になる。組を押すと戻せる。" }));
      nodes.push(h("div", { className: "columns" }, [
        h("div", {}, quiz.leftItems.map(function (text) {
          return h("button", {
            type: "button", className: "ui-btn choice " + (quiz.pickedLeft === text ? "picked" : ""), "data-left": text, text: text,
            onClick: function () { sound.play("tap"); quiz.pickedLeft = text; app.render(); }
          });
        })),
        h("div", {}, quiz.rightItems.map(function (text) {
          return h("button", {
            type: "button", className: "ui-btn choice", "data-right": text, text: text,
            onClick: function () {
              if (!quiz.pickedLeft) return;
              sound.play("put");
              var left = quiz.pickedLeft;
              quiz.made.push({ left: left, right: text });
              quiz.leftItems = quiz.leftItems.filter(function (item) { return item !== left; });
              quiz.rightItems = quiz.rightItems.filter(function (item) { return item !== text; });
              quiz.pickedLeft = null;
              app.render();
            }
          });
        }))
      ]));
      quiz.made.forEach(function (pair, index) {
        nodes.push(h("button", {
          type: "button", className: "ui-btn choice picked", text: pair.left + " ＝ " + pair.right,
          onClick: function () {
            sound.play("tap");
            var back = quiz.made.splice(index, 1)[0];
            quiz.leftItems.push(back.left);
            quiz.rightItems.push(back.right);
            app.render();
          }
        }));
      });
      nodes.push(submit());
    }
    return nodes;
  }

  // 問いと答える所を分けて包む。横向きのスマホだけ左右に並べ、ほかは包みを無いものとして扱う
  function askColumns(nodes) {
    var split = 1;
    while (split < nodes.length && nodes[split] && (nodes[split].matches(".code, .hint-line, #hint-button"))) split += 1;
    return [h("div", { className: "ask-q" }, nodes.slice(0, split)), h("div", { className: "ask-a" }, nodes.slice(split))];
  }

  function symbolKeys(input, quiz) {
    var marks = ["<", ">", "/", "\"", "=", "(", ")", "[", "]", ".", ";"];
    return h("div", { className: "symbols" }, marks.map(function (mark) {
      return h("button", {
        type: "button", className: "symbol", text: mark, "aria-label": "記号 " + mark,
        onPointerDown: function (event) { event.preventDefault(); },
        onClick: function () {
          var start = input.selectionStart || 0;
          var end = input.selectionEnd == null ? start : input.selectionEnd;
          var value = input.value || "";
          input.value = value.slice(0, start) + mark + value.slice(end);
          quiz.draft = input.value;
          var pos = start + mark.length;
          input.setSelectionRange(pos, pos);
          input.focus();
        }
      });
    }));
  }

  function questionHead(question, extra, color) {
    var prompt = h("p", { className: "q" });
    app.appendWithTerms(prompt, question.prompt || "", question.terms);
    return h("div", { className: "head" }, [
      h("span", { className: "cat" + (color ? " tint" : ""), style: color ? { backgroundColor: "var(--block-" + color + ")" } : null, text: question.categoryName || "" }),
      extra ? h("span", { className: "meta", text: extra }) : null,
      prompt
    ]);
  }

  function splitSentence(text) {
    var source = String(text || "").trim();
    var match = source.match(/^[^。！？!?]+[。！？!?]?/);
    if (!match) return { first: source, rest: "" };
    return { first: match[0], rest: source.slice(match[0].length).trim() };
  }

  function correctAnswerText(question) {
    if (Array.isArray(question.choices) && Number.isInteger(question.answer) && question.choices[question.answer]) {
      return question.choices[question.answer];
    }
    if (question.type === "bug_line" && Number.isInteger(question.answer)) {
      var lines = String(question.code || "").split("\n");
      return (question.answer + 1) + "行目　" + (lines[question.answer] || "");
    }
    if (question.accept && question.accept.length) return question.accept[0];
    if (question.type === "order" && question.lines) return question.lines.join("\n");
    if (question.type === "match" && question.pairs) {
      return question.pairs.map(function (pair) { return pair[0] + "＝" + pair[1]; }).join("、");
    }
    if (question.example) return question.example;
    return "";
  }

  /* ---- 解説。下からすっと出る ---- */
  function explainPanel(quiz, actions) {
    var question = quiz.question;
    var nodes = [];
    var ok = !!quiz.result.correct;
    var reason = ok ? "" : app.wrongReasonText(question, quiz.response);
    var parts = splitSentence(question.explain);
    var why = (!ok && reason) ? reason : parts.first;
    var head = h("p", { className: "mark" });
    head.appendChild(h("b", { className: ok ? "ok" : "ng", text: ok ? "正解!" : "不正解" }));
    if (why) {
      head.appendChild(document.createTextNode("　"));
      app.appendWithTerms(head, why, question.terms);
    }
    nodes.push(head);
    var correct = correctAnswerText(question);
    if (correct) {
      var line = h("p", { className: "correct-line" });
      line.appendChild(h("b", { text: "正解の文" }));
      line.appendChild(document.createTextNode("　" + correct));
      nodes.push(line);
    }
    var moreExplain = (!ok && reason) ? String(question.explain || "").trim() : parts.rest;
    if (moreExplain) {
      var text = h("p", { className: "explain" });
      app.appendWithTerms(text, moreExplain, question.terms);
      nodes.push(text);
    }
    var shown = (why || "") + "\n" + (moreExplain || "");
    var extras = (question.terms || []).filter(function (name) { return shown.indexOf(name) === -1; });
    if (extras.length) {
      nodes.push(h("p", { className: "extras" }, extras.map(function (name) {
        return h("button", { type: "button", className: "term-inline", text: name, onClick: function () { app.openTerm(name); } });
      })));
    }
    nodes.push(h("div", { className: "acts" }, actions));
    return h("div", { className: "ui-panel explain-panel" }, nodes);
  }

  // 長い解説は畳み、「続き」で開く。解説が画面の外なら、そこまで動かす
  function afterExplain() {
    var panel = document.querySelector(".explain-panel");
    if (!panel) return;
    var text = panel.querySelector(".explain");
    if (!panel.getAttribute("data-shown")) {
      panel.setAttribute("data-shown", "1");
      fx.move(panel, [{ transform: "translateY(16px)", opacity: 0 }, { transform: "none", opacity: 1 }], 200);
    }
    if (text && text.scrollHeight > text.clientHeight + 4) {
      var more = h("button", { type: "button", className: "more", text: "続き", onClick: function () { text.style.webkitLineClamp = "unset"; more.remove(); } });
      text.after(more);
    }
    scrollToExplain(panel);
  }

  function scrollToExplain(panel) {
    var calm = document.documentElement.classList.contains("calm");
    var behavior = calm ? "auto" : "smooth";
    var scroller = panel.parentElement;
    while (scroller && scroller !== document.body) {
      var style = window.getComputedStyle(scroller);
      if (/(auto|scroll)/.test(style.overflowY) && scroller.scrollHeight > scroller.clientHeight + 4) break;
      scroller = scroller.parentElement;
    }
    if (!scroller || scroller === document.body) {
      panel.scrollIntoView({ block: "start", behavior: behavior });
      return;
    }
    var panelRect = panel.getBoundingClientRect();
    var box = scroller.getBoundingClientRect();
    var hidden = panelRect.top < box.top + 4 || panelRect.bottom > box.bottom - 4;
    if (!hidden) return;
    var top = scroller.scrollTop + (panelRect.top - box.top) - 8;
    scroller.scrollTo({ top: Math.max(0, top), behavior: behavior });
  }

  // 対戦以外で答えたときの反応(対戦は自分で演出する)
  function feedback(quiz) {
    var ok = quiz.result.correct;
    var terms = state().screen === "terms";
    sound.play(ok ? "ok" : "ng");
    fx.stamp(ok ? (terms ? "これだ!" : "正解!") : "ちがう", ok ? "" : "ng", 600, 34);
    var node = document.querySelector(ok ? "#app .right" : "#app .miss");
    if (node) (ok ? fx.pop : fx.shakeX)(node);
    setTimeout(flushRankUp, 750);
  }

  function flushRankUp() {
    var s = state();
    if (!s.rankUp) return;
    fx.stamp("昇段! " + s.rankUp, "rankup", 1700, 46);
    sound.play("rankup");
    s.rankUp = "";
  }

  /* ---- 結果の枠(全モード共通) ---- */
  function resultPanel(options) {
    var score = h("div", { className: "ui-panel score" }, options.scores.map(function (item) {
      var number = h("b", { text: String(item[1]), "data-count": String(item[1]) });
      return h("div", {}, [document.createTextNode(item[0]), number]);
    }));
    return h("div", { className: "result-box" }, [
      h("div", { className: "banner " + (options.kind || ""), text: options.title }),
      score,
      options.extra || null,
      h("div", { className: "acts" }, options.actions)
    ]);
  }

  function runCounts(root) {
    (root || document).querySelectorAll("[data-count]").forEach(function (node) {
      fx.countUp(node, Number(node.getAttribute("data-count")));
      node.removeAttribute("data-count");
    });
  }

  /* ---- 絞り込み ---- */
  function chip(group, id, label) {
    var filters = state().filters[group];
    var node = h("button", { type: "button", className: "chip", "data-filter": group, "data-id": String(id), "aria-pressed": String(!!filters[id]), text: label });
    node.addEventListener("click", function () {
      filters[id] = !filters[id];
      sound.play("tap");
      node.setAttribute("aria-pressed", String(!!filters[id]));
    });
    return node;
  }

  function filterGroup(title, group, items) {
    return h("div", { className: "filter" }, [h("h3", { text: title }), h("div", { className: "chips" }, items.map(function (item) { return chip(group, item[0], item[1]); }))]);
  }

  function mainFilters() {
    return [
      filterGroup("分野", "categories", window.QUESTION_BANK.categories.map(function (item) { return [item.category, item.categoryName]; })),
      filterGroup("テーマ", "themes", [["エラー", "エラー文"], ["コードレビュー", "コードレビュー"], ["テーマなし", "そのほか"]])
    ];
  }

  /* ---- キー操作 ---- */
  function onKey(event) {
    // 日本語の変換を確定する Enter や、Cmd+1 などのブラウザ操作では動かさない
    if (event.isComposing || event.keyCode === 229) return;
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    var s = state();
    if (!s.save || !s.filters) return;
    if (event.key === "Escape") {
      var fleeing = s.screen === "story" && s.story && s.story.battle && s.story.battle.step === "flee" && !s.pause && !s.dictionary && !s.termPopup;
      if (!fleeing) {
        event.preventDefault();
        if (s.screen === "title") return;
        if (s.dictionary) { app.closeDictionary(); return; }
        if (s.termPopup) { s.termPopup = null; paintOverlay(); }
        else setPause(!s.pause);
        return;
      }
    }
    if (s.dictionary) return;
    if (s.termPopup || s.pause) {
      if (event.key.indexOf("Arrow") === 0) moveFocus(event, document.getElementById("overlay"));
      return;
    }
    var view = app.views[s.screen];
    if (view && view.onKey && view.onKey(event)) { event.preventDefault(); return; }
    var typing = event.target && /^(INPUT|TEXTAREA)$/.test(event.target.tagName);
    var quiz = s.quiz;
    if (!typing && event.key >= "1" && event.key <= "9" && quiz && quiz.phase === "ask") {
      var nth = Number(event.key) - 1;
      var target = document.querySelectorAll("#app [data-choice], #app [data-line]")[nth];
      if (target && !target.disabled) { event.preventDefault(); target.click(); }
      return;
    }
    if (event.key.indexOf("Arrow") === 0 && !typing) { moveFocus(event, document.getElementById("app")); return; }
    if (event.key !== "Enter" || !quiz) return;
    if (event.target && event.target.tagName === "BUTTON" && !event.target.disabled && event.target.isConnected) return;
    event.preventDefault();
    if (quiz.phase === "explain") {
      if (s.quizNext) s.quizNext();
      return;
    }
    var grade = document.getElementById("grade-button");
    if (grade) grade.click();
  }

  function moveFocus(event, root) {
    var list = Array.prototype.filter.call(root.querySelectorAll("button:not(:disabled), input:not([type=file]), textarea"), function (node) { return node.offsetParent !== null; });
    if (!list.length) return;
    if (event.target && event.target.type === "range" && /Left|Right/.test(event.key)) return;
    event.preventDefault();
    var now = list.indexOf(document.activeElement);
    var step = /Right|Down/.test(event.key) ? 1 : -1;
    var next = now === -1 ? 0 : (now + step + list.length) % list.length;
    list[next].focus();
  }

  function heroNameField(s) {
    var story = s.save && s.save.story;
    var input = h("input", {
      type: "text", id: "hero-name", maxlength: "8",
      value: story ? story.heroName : "ハジメ",
      "aria-label": "主人公の名前"
    });
    input.addEventListener("change", function () {
      if (!s.save.story) return;
      var name = input.value.trim().slice(0, 8);
      if (!name) name = "ハジメ";
      s.save.story.heroName = name;
      input.value = name;
      app.userPersist();
    });
    return h("label", { className: "set-row" }, [h("span", { text: "名前" }), input]);
  }

  function playingNow() {
    var s = state();
    if (!s.save || s.screen === "start" || s.pause) return false;
    if (s.battle && (s.battle.phase === "play" || s.battle.phase === "count")) return true;
    if (s.screen === "story" && s.story && s.story.phase === "battle") {
      var step = s.story.battle && s.story.battle.step;
      if (step === "ask" || step === "command" || step === "act" || step === "foe" || step === "miss" || step === "intro" || step === "flee") return true;
    }
    return !!(s.quiz && s.quiz.phase === "ask");
  }

  function followViewport() {
    var vv = window.visualViewport;
    var stage = document.getElementById("stage");
    if (!vv || !stage) return;
    var hand = window.matchMedia("(max-width: 799px), (max-aspect-ratio: 1/1), ((max-height: 500px) and (min-aspect-ratio: 1/1))").matches;
    var keyboard = hand && window.innerHeight - vv.height > 80;
    if (!keyboard) {
      stage.style.position = "";
      stage.style.top = "";
      stage.style.height = "";
      stage.style.left = "";
      stage.style.right = "";
      return;
    }
    stage.style.position = "fixed";
    stage.style.left = "0";
    stage.style.right = "0";
    stage.style.top = vv.offsetTop + "px";
    stage.style.height = vv.height + "px";
    var input = document.getElementById("answer-input");
    var grade = document.getElementById("grade-button");
    var ask = input && input.closest(".ask");
    var question = ask && ask.querySelector(".q");
    if (question) question.scrollIntoView({ block: "end" });
    if (input) input.scrollIntoView({ block: "nearest" });
    if (grade) grade.scrollIntoView({ block: "nearest" });
  }

  function bindKeys() {
    if (state().keysBound) return;
    state().keysBound = true;
    document.addEventListener("keydown", onKey);
    document.addEventListener("touchstart", function () {}, { passive: true });
    document.addEventListener("visibilitychange", function () {
      if (document.visibilityState === "hidden" && playingNow()) setPause(true);
    });
    if (window.visualViewport) {
      window.visualViewport.addEventListener("resize", followViewport);
      window.visualViewport.addEventListener("scroll", followViewport);
    }
  }

  window.StudyUI = {
    button: button, paintShell: paintShell, paintOverlay: paintOverlay, setPause: setPause,
    questionNodes: questionNodes, questionHead: questionHead, askColumns: askColumns, explainPanel: explainPanel, afterExplain: afterExplain,
    feedback: feedback, flushRankUp: flushRankUp, resultPanel: resultPanel, runCounts: runCounts,
    mainFilters: mainFilters, filterGroup: filterGroup, chip: chip, termDetail: termDetail, bindKeys: bindKeys
  };
})();
