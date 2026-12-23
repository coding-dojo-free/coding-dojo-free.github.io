/* 公開した版が新しくなったとき、下に帯を出す。file:// では何もしない。 */
(function () {
  if (!window.APP_VERSION) return;

  var WAIT = 10 * 60 * 1000;
  var ONCE_KEY = "codingStudyApp.updateOnce";
  var WANT_KEY = "codingStudyApp.wantedVersion";
  var SHELL_KEY = "codingStudyApp.shellVersion";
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
      else showBand("まだ切り替わっていない。少し待ってから、もう一度押してみよう");
      return;
    }
    if (!pending || pending === dismissed || answering()) {
      hideBand();
      return;
    }
    showBand("新しい版があります", [ // 文体チェックの対象外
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

  function remember(version) {
    try { localStorage.setItem(WANT_KEY, version); } catch (e) {}
  }

  function wanted() {
    try { return localStorage.getItem(WANT_KEY) || ""; } catch (e) { return ""; }
  }

  function shellUrls() {
    var path = location.pathname || "/";
    var dir = path.endsWith("/") ? path : path.replace(/[^/]*$/, "");
    if (!dir) dir = "/";
    var urls = [dir, dir + "index.html"];
    if (urls.indexOf(path) === -1) urls.push(path);
    return urls;
  }

  function appHtml(text, finalUrl) {
    if (/cloudflareaccess|cdn-cgi\/access/i.test(finalUrl || "")) return false;
    if (/cloudflareaccess|cdn-cgi\/access/i.test((text || "").slice(0, 800))) return false;
    return text.indexOf("APP_VERSION") !== -1 && text.indexOf(window.APP_VERSION) !== -1;
  }

  function refreshShell() {
    var saved = false;
    return Promise.all(shellUrls().map(function (url) {
      return fetch(url, { cache: "no-store", credentials: "same-origin" }).then(function (response) {
        return response.text().then(function (text) {
          if (!response.ok || response.redirected || !appHtml(text, response.url)) return;
          saved = true;
          return fetch(url, { cache: "reload", credentials: "same-origin" });
        });
      }).catch(function () {});
    })).then(function () { return saved; });
  }

  function armReceiver() {
    if (!navigator.serviceWorker) return Promise.resolve();
    return navigator.serviceWorker.register("更新の受付.js?v=" + encodeURIComponent(window.APP_VERSION)).then(function () {
      return navigator.serviceWorker.ready;
    }).catch(function () {});
  }

  function keepShell() {
    var done = "";
    try { done = localStorage.getItem(SHELL_KEY) || ""; } catch (e) { done = ""; }
    var job = done === window.APP_VERSION ? Promise.resolve() : refreshShell().then(function (saved) {
      if (saved) try { localStorage.setItem(SHELL_KEY, window.APP_VERSION); } catch (e) {}
    });
    return Promise.race([
      job.then(armReceiver),
      new Promise(function (resolve) { window.setTimeout(resolve, 4000); })
    ]);
  }

  function jumpToWanted() {
    var want = wanted();
    // 前に選んだ版より新しい版が開いたときは、古い版へ戻ろうとしない
    if (!want || want <= window.APP_VERSION || asked === want) return false;
    if (sessionStorage.getItem(ONCE_KEY) === want) return false;
    sessionStorage.setItem(ONCE_KEY, want);
    location.replace(location.pathname + "?v=" + encodeURIComponent(want));
    return true;
  }

  function apply(version) {
    if (!version) return;
    try { window.StudyApp.userPersist(); } catch (e) {}
    if (sessionStorage.getItem(ONCE_KEY) === version) {
      stuck = true;
      sync();
      return;
    }
    remember(version);
    sessionStorage.setItem(ONCE_KEY, version);
    location.replace(location.pathname + "?v=" + encodeURIComponent(version));
  }

  function flashNew() {
    flashing = true;
    showBand("新しい版になった");
    window.setTimeout(function () {
      flashing = false;
      sync();
    }, 2000);
  }

  var asked = "";
  try { asked = new URLSearchParams(location.search).get("v") || ""; } catch (e) { asked = ""; }
  if (jumpToWanted()) return;
  if (asked && asked === window.APP_VERSION) {
    remember(asked);
    sessionStorage.removeItem(ONCE_KEY);
    keepShell().then(function () {
      history.replaceState(null, "", location.pathname + location.hash);
      flashNew();
    });
  } else if (asked && sessionStorage.getItem(ONCE_KEY) === asked) {
    history.replaceState(null, "", location.pathname + location.hash);
    stuck = true;
    sync();
  } else {
    if (asked) history.replaceState(null, "", location.pathname + location.hash);
    keepShell();
  }

  document.addEventListener("visibilitychange", function () {
    if (document.visibilityState === "visible") autoCheck();
  });
  window.addEventListener("pageshow", function () { autoCheck(); });
  autoCheck();

  // ネットが無くても遊べるか。更新の受付.js が、全部そろえたあとに置く印を見る
  function offlineReady() {
    if (!navigator.serviceWorker || !window.caches) return Promise.resolve(false);
    var here = new URL("./", location.href);
    var name = "coding-study:" + here.pathname + ":" + window.APP_VERSION;
    return Promise.all([caches.has(name), navigator.serviceWorker.getRegistration()]).then(function (found) {
      if (!found[0] || !found[1] || !found[1].active) return false;
      return caches.open(name).then(function (cache) {
        return cache.match(new URL("準備できた", here).href);
      }).then(function (mark) { return !!mark; });
    }).catch(function () { return false; });
  }

  window.UpdateNotice = {
    offlineReady: offlineReady,
    format: format,
    sync: sync,
    checkManual: checkManual,
    apply: apply
  };
})();
