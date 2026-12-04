// 無料版だけの表示。ホームに案内の帯、道のりに「準備中」を出す。
(function () {
  var conf = window.FREE_EDITION || {};
  var url = typeof conf.feedbackUrl === "string" && /^https:\/\//.test(conf.feedbackUrl) ? conf.feedbackUrl : "";

  function el(tag, cls, text) {
    var node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text) node.textContent = text;
    return node;
  }

  function feedbackLink() {
    var a = el("a", "ui-btn sub small free-feedback", "感想を送る");
    a.href = url;
    a.target = "_blank";
    a.rel = "noopener";
    return a;
  }

  function decorate() {
    var home = document.querySelector("#app .view.home");
    if (home && !home.querySelector(".free-band")) {
      var band = el("div", "free-band");
      band.appendChild(el("span", "free-tag", "無料版"));
      band.appendChild(el("span", "free-text", conf.bandText || ""));
      if (url) band.appendChild(feedbackLink());
      var logo = home.querySelector(".logo");
      if (logo && logo.nextSibling) home.insertBefore(band, logo.nextSibling);
      else home.appendChild(band);
    }
    var stops = document.querySelectorAll("#app .view.story .story-stop");
    if (stops.length) {
      var last = stops[stops.length - 1];
      var parent = last.parentNode;
      if (parent && !parent.querySelector(".free-story-note")) {
        var note = el("div", "free-story-note");
        note.appendChild(el("p", "", conf.storyNote || ""));
        if (url) note.appendChild(feedbackLink());
        parent.appendChild(note);
      }
    }
  }

  var waiting = false;
  function schedule() {
    if (waiting) return;
    waiting = true;
    requestAnimationFrame(function () { waiting = false; decorate(); });
  }
  var root = document.getElementById("app");
  if (root && window.MutationObserver) new MutationObserver(schedule).observe(root, { childList: true, subtree: true });
  schedule();
})();
