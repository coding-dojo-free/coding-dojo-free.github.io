/* 公開した版が新しくなったとき、下に帯を出す。file:// では何もしない。 */
(function () {
  if (!window.APP_VERSION) return;

  var WAIT = 10 * 60 * 1000;
  var ONCE_KEY = "codingStudyApp.updateOnce";
  var lastAt = 0;
  var pending = "";
  var dismissed = "";
  var stuck = false;
  var flashing = false;
  var band = null;

  function format(stamp) {
    if (!/^\d{12}$/.test(stamp)) return stamp;
    return stamp.slice(0, 4) + "/" + stamp.slice(4, 6) + "/" + stamp.slice(6, 8) + " " + stamp.slice(8, 10) + ":" + stamp.slice(10, 12);
  }

  function answering() {
    var app = window.StudyApp;
    if (!app || !app.getState) return true;
    var s = app.getState();
    if (s.screen === "title") return true;
    if (s.screen === "battle") return !!(s.battle && (s.battle.phase === "play" || s.battle.phase === "count"));
    if (s.screen === "training") return !!(s.training && s.training.phase === "play");
    if (s.screen === "simple") return s.simplePhase === "play";
    if (s.screen === "terms") return !!(s.quiz && (s.quiz.phase === "ask" || s.quiz.phase === "explain"));
    if (s.screen === "story") return !!(s.story && s.story.phase === "battle");
    return false;
  }

  function ensureBand() {
    if (band) return band;
    band = document.createElement("div");
    band.id = "update-banner";
    band.style.display = "none";
    var stage = document.getElementById("stage");
    if (stage) stage.appendChild(band);
    else document.body.appendChild(band);
    return band;
  }

  function hideBand() {
    if (!band) return;
    band.style.display = "none";
    band.replaceChildren();
  }

  function showBand(text, buttons) {
    var node = ensureBand();
    node.replaceChildren();
    var label = document.createElement("p");
    label.textContent = text;
    node.appendChild(label);
    (buttons || []).forEach(function (item) {
      var button = document.createElement("button");
      button.type = "button";
      button.textContent = item.label;
      button.addEventListener("click", item.onClick);
      node.appendChild(button);
    });
    node.style.display = "flex";
  }

  function sync() {
    if (flashing) return;
    if (stuck) {
      if (answering()) hideBand();
      else showBand("まだ切り替わっていません。少し待ってから、もう一度押してください");
      return;
    }
    if (!pending || pending === dismissed || answering()) {
      hideBand();
      return;
    }
    showBand("新しい版があります", [
      { label: "更新する", onClick: function () { apply(pending); } },
      { label: "あとで", onClick: function () { dismissed = pending; sync(); } }
    ]);
  }

  function classify(response) {
    return response.text().then(function (text) {
      var url = response.url || "";
      var head = text.slice(0, 800);
      var login = (response.redirected && /cloudflareaccess|cdn-cgi\/access/i.test(url)) || /cloudflareaccess|cdn-cgi\/access/i.test(head);
      if (login) return { kind: "login" };
      var data = null;
      try { data = JSON.parse(text); } catch (e) { data = null; }
      if (!data || typeof data["版"] !== "string") return { kind: "offline" };
      if (data["版"] !== window.APP_VERSION) return { kind: "new", version: data["版"] };
      return { kind: "latest" };
    });
  }

  function fetchVersion() {
    return fetch("版.json?t=" + Date.now(), { cache: "no-store", credentials: "same-origin" }).then(classify).catch(function () {
      return { kind: "offline" };
    });
  }

  function autoCheck() {
    if (Date.now() - lastAt < WAIT) return;
    lastAt = Date.now();
    fetchVersion().then(function (answer) {
      if (answer.kind === "new") pending = answer.version;
      else if (answer.kind === "latest") pending = "";
      sync();
    });
  }

  function checkManual(done) {
    fetchVersion().then(function (answer) {
      if (answer.kind === "new") pending = answer.version;
      else if (answer.kind === "latest") pending = "";
      sync();
      done(answer);
    });
  }

  function apply(version) {
    if (!version) return;
    try { window.StudyApp.userPersist(); } catch (e) {}
    if (sessionStorage.getItem(ONCE_KEY) === version) {
      stuck = true;
      sync();
      return;
    }
    sessionStorage.setItem(ONCE_KEY, version);
    location.replace(location.pathname + "?v=" + encodeURIComponent(version));
  }

  function flashNew() {
    flashing = true;
    showBand("新しい版になりました");
    window.setTimeout(function () {
      flashing = false;
      sync();
    }, 2000);
  }

  var asked = "";
  try { asked = new URLSearchParams(location.search).get("v") || ""; } catch (e) { asked = ""; }
  if (asked) {
    history.replaceState(null, "", location.pathname + location.hash);
    if (asked === window.APP_VERSION) {
      sessionStorage.removeItem(ONCE_KEY);
      flashNew();
    } else if (sessionStorage.getItem(ONCE_KEY) === asked) {
      stuck = true;
      sync();
    }
  }

  document.addEventListener("visibilitychange", function () {
    if (document.visibilityState === "visible") autoCheck();
  });
  window.addEventListener("pageshow", function () { autoCheck(); });
  autoCheck();

  window.UpdateNotice = {
    format: format,
    sync: sync,
    checkManual: checkManual,
    apply: apply
  };
})();
