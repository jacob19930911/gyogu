// 인터넷이 없을 때도 앱 화면이 열리게 한다. 성도 자료는 여기에 저장하지 않는다.
const CACHE = "gyogu-v5";
const FILES = ["./", "manifest.webmanifest", "icon-180.png", "icon-192.png"];
self.addEventListener("install", e => {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)));
});
self.addEventListener("activate", e => e.waitUntil(
  caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith("gyogu-") && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim())));
self.addEventListener("fetch", e => {
  const url = new URL(e.request.url);
  const mine = FILES.map(f => new URL(f, self.registration.scope).href);
  const page = e.request.mode === "navigate";
  if (e.request.method !== "GET" || (!page && !mine.includes(url.href))) return;   // Supabase 요청은 건드리지 않는다
  const key = page ? new URL("./", self.registration.scope).href : url.href;
  // 늘 새 것을 먼저 받고, 안 되면 저장해 둔 것을 쓴다
  e.respondWith(fetch(e.request).then(res => {
    if (res.ok) { const copy = res.clone(); e.waitUntil(caches.open(CACHE).then(c => c.put(key, copy))); }
    return res;
  }).catch(() => caches.match(key)));
});
