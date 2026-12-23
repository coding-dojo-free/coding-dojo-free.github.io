/* ネットが無くても開けるように、この版の部品を全部取っておく。
   VERSION と FILES は、公開用にまとめるとき ツール/取っておく一覧.js が書きこむ。
   - index.html はネットを先に見る。版の付いた部品は、取ってあるものを先に使う。
   - 新しい版の部品が全部そろってから、古い版を消す。途中で切れたら、古い版のまま動く。 */
var VERSION = "202612230502";
var FILES = [
 "./",
 "app.js?v=202612230502",
 "style.css?v=202612230502",
 "アイコン/180.png",
 "アイコン/192.png",
 "アイコン/512.png",
 "アイコン/512_maskable.png",
 "アプリ情報.webmanifest",
 "ストーリー_計算.js?v=202612230502",
 "ドット絵.js?v=202612230502",
 "パズル.js?v=202612230502",
 "フォント/Fredoka.woff2",
 "フォント/ZenMaruGothic-Black.woff2",
 "フォント/ZenMaruGothic-Medium.woff2",
 "モード_シンプル.js?v=202612230502",
 "モード_ストーリー.js?v=202612230502",
 "モード_タイトル.js?v=202612230502",
 "モード_トレーニング.js?v=202612230502",
 "モード_ホーム.js?v=202612230502",
 "モード_参考書.js?v=202612230502",
 "モード_対戦.js?v=202612230502",
 "モード_用語.js?v=202612230502",
 "モード_辞書.js?v=202612230502",
 "効果音.js?v=202612230502",
 "問題データ/_一覧.js?v=202612230502",
 "問題データ/シンプルモード_名刺カード.js?v=202612230502",
 "問題データ/ストーリー_道場.js?v=202612230502",
 "問題データ/参考書.js?v=202612230502",
 "問題データ/無料版の問題.js?v=202612230502",
 "更新のお知らせ.js?v=202612230502",
 "演出.js?v=202612230502",
 "無料版.css?v=202612230502",
 "無料版.js?v=202612230502",
 "無料版の設定.js?v=202612230502",
 "画面_共通.js?v=202612230502",
 "盤.js?v=202612230502",
 "音楽.js?v=202612230502"
];
var READY = "準備できた";
// 同じ場所(ドメイン)に別の版のアプリを置いても混ざらないよう、フォルダの名前も入れる
var PREFIX = "coding-study:" + new URL("./", self.location.href).pathname + ":";
var CACHE = PREFIX + VERSION;
var OLD_SHELL = "coding-study-shell";

// Cloudflare のログイン画面や、無いファイルの代わりに返ってきた index.html は取っておかない
function goodPage(response, wantsPage) {
  if (!response || !response.ok || response.type !== "basic" || response.redirected) return false;
  if (/cloudflareaccess|cdn-cgi\/access/i.test(response.url || "")) return false;
  var html = /text\/html/i.test(response.headers.get("Content-Type") || "");
  return wantsPage ? html : !html;
}

function keepOne(cache, name) {
  var url = new URL(name, self.location.href).href;
  var page = name === "./";
  return cache.match(url).then(function (saved) {
    if (saved) return null;
    return fetch(url, { cache: page ? "no-store" : "default", credentials: "same-origin" }).then(function (response) {
      if (!goodPage(response, page)) throw new Error("取っておけない: " + name);
      if (!page) return cache.put(url, response);
      return response.clone().text().then(function (text) {
        if (text.indexOf('APP_VERSION = "' + VERSION + '"') === -1) throw new Error("版が違う index.html");
        return cache.put(url, response);
      });
    });
  });
}

// 取っている間に次の版が出ると、新旧が混ざる。最後に版を見て、違えばやめる
function sameVersion() {
  return fetch("版.json?t=" + Date.now(), { cache: "no-store", credentials: "same-origin" }).then(function (response) {
    return response.json();
  }).then(function (data) {
    if (data["版"] !== VERSION) throw new Error("版が変わった");
  });
}

self.addEventListener("install", function (event) {
  if (!VERSION || !FILES.length) return;
  event.waitUntil(caches.open(CACHE).then(function (cache) {
    return Promise.all(FILES.map(function (name) { return keepOne(cache, name); })).then(sameVersion).then(function () {
      return cache.put(new URL(READY, self.location.href).href, new Response(VERSION));
    });
  }).then(function () { return self.skipWaiting(); }, function (error) {
    // 版が変わったときの部品は混ざっているかもしれないので捨てる。切れただけなら、次に続きから取る
    if (!/版が/.test(String(error && error.message))) throw error;
    return caches.delete(CACHE).then(function () { throw error; });
  }));
});

self.addEventListener("activate", function (event) {
  event.waitUntil(caches.keys().then(function (names) {
    return Promise.all(names.filter(function (name) {
      return name === OLD_SHELL || (name.indexOf(PREFIX) === 0 && name !== CACHE);
    }).map(function (name) { return caches.delete(name); }));
  }).then(function () { return self.clients.claim(); }));
});

function savedPage() {
  return caches.open(CACHE).then(function (cache) { return cache.match(new URL("./", self.location.href).href); });
}

self.addEventListener("fetch", function (event) {
  var request = event.request;
  var url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== self.location.origin) return;
  if (request.mode === "navigate") {
    var here = new URL("./", self.location.href).pathname;
    if (url.pathname !== here && url.pathname !== here + "index.html") return;
    event.respondWith(fetch(request, { cache: "no-store", credentials: "same-origin" }).catch(function (error) {
      return savedPage().then(function (saved) {
        if (saved) return saved;
        throw error;
      });
    }));
    return;
  }
  // 版.json と index.html の中身の確かめは、いつもネットを見る
  var name = decodeURIComponent(url.pathname.split("/").pop() || "");
  if (!name || name === "index.html" || name === "版.json" || name === "更新の受付.js") return;
  event.respondWith(caches.open(CACHE).then(function (cache) { return cache.match(request); }).then(function (saved) {
    return saved || fetch(request);
  }));
});
