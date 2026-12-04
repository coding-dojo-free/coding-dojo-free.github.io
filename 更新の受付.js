/* ホーム画面から開き直したとき、古いページが残らないように取り直す。 */
var SHELL = "coding-study-shell";

self.addEventListener("install", function () {
  self.skipWaiting();
});

self.addEventListener("activate", function (event) {
  event.waitUntil(self.clients.claim());
});

function shellRequest(url) {
  var name = decodeURIComponent(url.pathname.split("/").pop() || "");
  return url.pathname.endsWith("/") || name === "index.html" || name === "版.json";
}

function goodPage(response) {
  if (!response || !response.ok || response.type !== "basic" || response.redirected) return false;
  return !/cloudflareaccess|cdn-cgi\/access/i.test(response.url || "");
}

function fromNetwork(request) {
  return fetch(request, { cache: "no-store", credentials: "same-origin" }).then(function (response) {
    if (!goodPage(response)) return response;
    var copy = response.clone();
    caches.open(SHELL).then(function (cache) {
      cache.put(request, copy);
    }).catch(function () {});
    return response;
  });
}

self.addEventListener("fetch", function (event) {
  var url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;
  if (event.request.mode !== "navigate" && !shellRequest(url)) return;
  event.respondWith(fromNetwork(event.request).catch(function () {
    return caches.match(event.request).then(function (saved) {
      return saved || fetch(event.request);
    });
  }));
});
