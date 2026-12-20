/* ゼロヨンバトル — service worker
   新しい版をGitHubに上げたら VERSION を変えるだけで、ホーム画面のアプリも自動で新しくなります */
const VERSION = "zyb-v1.9.32";
const FILES = ["./", "index.html", "manifest.json", "icon-180.png", "icon-192.png", "icon-512.png"];

self.addEventListener("install", e => {
  // 新しい版は必ずサーバーから取り直す（古いキャッシュを使わない）
  e.waitUntil(caches.open(VERSION).then(c => Promise.all(FILES.map(f =>
    fetch(new Request(f, { cache: "reload" })).then(r => { if (r.ok) return c.put(f, r); })
  ))).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return; // 対戦の通信などはそのまま通す
  // v1.9.31：起動を速く。しまってある版をすぐ出して、裏で最新を取ってしまっておく
  // （新しい版をGitHubに上げると、このファイルのVERSIONが変わるので自動で入れ替わる）
  const net = fetch(req, { cache: "no-store" }).then(res => {
    if (res && res.ok) { const copy = res.clone(); caches.open(VERSION).then(c => c.put(req, copy)); }
    return res;
  }).catch(() => null);
  e.waitUntil(net);
  e.respondWith(caches.match(req, { ignoreSearch: true }).then(hit => {
    if (hit) return hit;
    return net.then(r => r || caches.match("index.html"));
  }));
});
