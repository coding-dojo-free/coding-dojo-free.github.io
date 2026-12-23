/* タイトル画面。はじめると、のれんをくぐってメニュー(start)へ進む。 */
(function () {
  var app = window.StudyApp;
  var fx = window.StudyFx;
  var sound = window.StudySound;
  var SVG = "http://www.w3.org/2000/svg";
  var COLORS = [1, 2, 4, 5, 3, 6];
  var RAIN = ["</>", "{ }", ";", "( )", "=>", "#", "[ ]", "$", "</>", "{ }"];

  function state() { return app.getState(); }
  function h(tag, attrs, children) { return app.h(tag, attrs, children); }

  function svg(tag, attrs, children) {
    var node = document.createElementNS(SVG, tag);
    Object.keys(attrs || {}).forEach(function (key) {
      if (key === "text") node.textContent = attrs[key];
      else node.setAttribute(key, attrs[key]);
    });
    (children || []).forEach(function (child) { if (child) node.appendChild(child); });
    return node;
  }

  function dojo() {
    return svg("svg", { viewBox: "0 0 140 135", "aria-hidden": "true" }, [
      svg("path", { d: "M6 58 Q22 62 36 32 L104 32 Q118 62 134 58 L130 67 L10 67 Z", fill: "#2A1848" }),
      svg("rect", { x: "44", y: "22", width: "52", height: "11", rx: "3", fill: "#2A1848" }),
      svg("rect", { x: "16", y: "67", width: "7", height: "60", fill: "#C77B3B", stroke: "#2A1848", "stroke-width": "2" }),
      svg("rect", { x: "117", y: "67", width: "7", height: "60", fill: "#C77B3B", stroke: "#2A1848", "stroke-width": "2" }),
      svg("rect", { x: "23", y: "67", width: "94", height: "60", fill: "#130D31" }),
      svg("text", { class: "title-glow", x: "70", y: "119", "text-anchor": "middle", "font-family": "Fredoka, sans-serif", "font-weight": "700", "font-size": "22", fill: "#FFE14A", text: "</>" }),
      svg("g", { class: "title-noren title-n1" }, [
        svg("rect", { x: "24", y: "68", width: "29", height: "30", fill: "#FF5B7A" }),
        svg("text", { x: "38", y: "89", "text-anchor": "middle", "font-family": "Zen Maru Gothic, sans-serif", "font-weight": "900", "font-size": "16", fill: "#FFF4DC", text: "道" })
      ]),
      svg("g", { class: "title-noren title-n2" }, [
        svg("rect", { x: "55", y: "68", width: "30", height: "30", fill: "#FF5B7A" }),
        svg("circle", { cx: "70", cy: "83", r: "7", fill: "none", stroke: "#FFF4DC", "stroke-width": "2.5" })
      ]),
      svg("g", { class: "title-noren title-n3" }, [
        svg("rect", { x: "87", y: "68", width: "29", height: "30", fill: "#FF5B7A" }),
        svg("text", { x: "102", y: "89", "text-anchor": "middle", "font-family": "Zen Maru Gothic, sans-serif", "font-weight": "900", "font-size": "16", fill: "#FFF4DC", text: "場" })
      ]),
      svg("rect", { x: "10", y: "127", width: "120", height: "6", fill: "#2A1848" })
    ]);
  }

  function rain() {
    var host = h("div", { className: "title-rain", "aria-hidden": "true" });
    RAIN.forEach(function (text, index) {
      var bit = h("i", { text: text });
      bit.style.left = (4 + index * 9.6) + "%";
      bit.style.setProperty("--c", "var(--block-" + COLORS[index % 6] + ")");
      bit.style.setProperty("--t", (11 + (index * 7) % 9) + "s");
      bit.style.setProperty("--d", "-" + (index * 2.3) + "s");
      host.appendChild(bit);
    });
    return host;
  }

  function logo() {
    var row = h("div", { className: "title-blocks", "aria-hidden": "true" });
    "コーディング".split("").forEach(function (ch, index) {
      var block = h("span", { className: "block title-block b" + COLORS[index], text: ch });
      block.style.setProperty("--i", index);
      row.appendChild(block);
    });
    return h("div", { className: "title-logo" }, [
      row,
      h("div", { className: "title-big", "aria-hidden": "true", text: "道場" }),
      h("h1", { className: "title-name", text: "コーディング道場" })
    ]);
  }

  function dueText() {
    if (!state().title || !state().title.ready || !state().filters) return "復習 …";
    var due = app.selectableQuestions(true, false).length;
    return due ? "復習 " + due + "件" : "今日の復習はなし";
  }

  function fitTitleFoot() {
    var foot = document.querySelector(".title-foot");
    var due = document.getElementById("title-due");
    if (!foot || !due) return;
    var full = dueText();
    due.textContent = full;
    var chips = foot.querySelectorAll(".title-chip");
    Array.prototype.forEach.call(chips, function (chip) {
      chip.style.paddingLeft = "";
      chip.style.paddingRight = "";
      chip.style.fontSize = "";
    });
    if (getComputedStyle(foot).display === "contents") return;
    var overflows = function () { return foot.scrollWidth > foot.clientWidth + 1; };
    if (!overflows()) return;
    Array.prototype.forEach.call(chips, function (chip) {
      chip.style.paddingLeft = "8px";
      chip.style.paddingRight = "8px";
    });
    if (!overflows()) return;
    Array.prototype.forEach.call(chips, function (chip) { chip.style.fontSize = "14px"; });
    if (overflows() && full === "今日の復習はなし") due.textContent = "復習なし";
  }

  function countText() {
    if (!state().title || !state().title.ready) return "";
    var bank = window.QUESTION_BANK;
    return "問題 " + bank.questions.length + "問・用語 " + bank.terms.length + "語";
  }

  function soundLabel() {
    return state().save.settings.soundOn ? "音を消す" : "音を出す";
  }

  function paintSound(button) {
    button.textContent = state().save.settings.soundOn ? "♪" : "×";
    button.setAttribute("aria-label", soundLabel());
  }

  function begin() {
    var current = state();
    if (!current.title || !current.title.ready || current.title.going || current.screen !== "title") return;
    current.title.going = true;
    if (sound.ready) sound.ready();
    sound.play("go");
    var view = document.querySelector(".view.title");
    if (view) view.classList.add("title-going");
    var wait = fx.isCalm() ? 150 : 700;
    setTimeout(function () {
      if (state().screen !== "title") return;
      app.setScreen("start");
    }, wait);
  }

  function toggleSound(event) {
    event.stopPropagation();
    if (sound.ready) sound.ready();
    var settings = state().save.settings;
    var next = !settings.soundOn;
    if (!next) sound.play("tap");
    settings.soundOn = next;
    app.userPersist();
    sound.apply(settings.soundOn, settings.volume);
    if (next) {
      sound.play("tap");
      if (window.StudyBgm) window.StudyBgm.kick();
    }
    paintSound(event.currentTarget);
  }

  function viewTitle() {
    var title = state().title || { ready: false, loaded: 0, total: 1 };
    var single = title.total <= 1;
    var percent = title.total ? Math.round(title.loaded / title.total * 100) : 0;
    var button = h("button", {
      type: "button", className: "title-start" + (title.ready ? " title-ready" : ""), id: "title-start",
      disabled: title.ready ? null : true,
      onClick: function (event) { event.stopPropagation(); begin(); }
    }, [
      h("b", { id: "title-label", text: title.ready ? "はじめる" : "じゅんび中…" }),
      h("small", { id: "title-sub", text: title.ready ? "TAP TO START" : "LOADING" }),
      h("div", { className: "title-bar" + (single ? " title-bar-wait" : ""), id: "title-bar", style: { display: title.ready ? "none" : "block" } }, [
        h("i", { id: "title-bar-i" })
      ])
    ]);
    var soundButton = h("button", { type: "button", className: "title-sound", id: "title-sound", onClick: toggleSound });
    paintSound(soundButton);
    var due = h("span", { className: "title-chip" + (dueText().indexOf("件") !== -1 && dueText().indexOf("なし") === -1 ? " title-due" : ""), id: "title-due", text: dueText() });
    var section = h("section", { className: "view title" }, [
      rain(),
      logo(),
      h("div", { className: "title-moon", "aria-hidden": "true" }),
      h("div", { className: "title-dojo", "aria-hidden": "true" }, [dojo()]),
      button,
      h("div", { className: "title-next", id: "title-next" }),
      h("div", { className: "title-foot" }, [
        h("div", { className: "title-corner title-left" }, [
          h("span", { className: "title-chip", id: "title-rank", text: app.rankName() }),
          due
        ]),
        h("div", { className: "title-corner title-right" }, [soundButton])
      ]),
      h("div", { className: "title-count", id: "title-count", text: countText() }),
      h("div", { className: "title-veil", "aria-hidden": "true" })
    ]);
    section.addEventListener("click", function (event) {
      if (event.target.closest("button")) return;
      begin();
    });
    var bar = button.querySelector("#title-bar-i");
    // 1つにまとめた版では割合が出せない。動く帯で、読んでいることだけを見せる
    if (bar && !single) bar.style.width = percent + "%";
    return section;
  }

  viewTitle.after = function () {
    fitTitleFoot();
  };
  window.addEventListener("resize", function () {
    if (document.querySelector(".view.title .title-foot")) fitTitleFoot();
  });

  viewTitle.key = function () { return "title"; };
  viewTitle.onKey = function (event) {
    if (event.target && event.target.id === "title-sound") return false;
    if (event.key !== "Enter" && event.key !== " ") return false;
    begin();
    return true;
  };

  window.StudyTitle = {
    progress: function () {
      var title = state().title;
      var bar = document.getElementById("title-bar-i");
      if (!title || !bar || title.total <= 1) return;
      bar.style.width = Math.round(title.loaded / title.total * 100) + "%";
    },
    ready: function () {
      var button = document.getElementById("title-start");
      var label = document.getElementById("title-label");
      var sub = document.getElementById("title-sub");
      var bar = document.getElementById("title-bar");
      var due = document.getElementById("title-due");
      var count = document.getElementById("title-count");
      if (button) {
        button.disabled = false;
        button.classList.add("title-ready");
      }
      if (label) label.textContent = "はじめる";
      if (sub) sub.textContent = "TAP TO START";
      if (bar) bar.style.display = "none";
      if (due) {
        due.textContent = dueText();
        due.classList.toggle("title-due", due.textContent.indexOf("なし") === -1 && due.textContent.indexOf("件") !== -1);
      }
      if (count) count.textContent = countText();
      fitTitleFoot();
      if (button) button.focus();
    }
  };

  app.views.title = viewTitle;
})();
