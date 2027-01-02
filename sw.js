// 인터넷이 없을 때도 앱 화면이 열리게 한다. 성도 자료는 여기에 저장하지 않는다.
const CACHE = "gyogu-v14";
const WAIT = 3000;   // 이만큼 기다려도 오지 않으면 저장해 둔 화면을 먼저 보인다
const FILES = ["./", "manifest.webmanifest", "icon-180.png?v=2", "icon-192.png?v=2", "leaflet.js", "leaflet.css"];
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
  // 늘 새 것을 먼저 받고, 안 되거나 너무 느리면 저장해 둔 것을 쓴다
  const kept = () => caches.match(key);
  const fresh = fetch(e.request).then(async res => {
    if (res.ok) { const copy = res.clone(); await caches.open(CACHE).then(c => c.put(key, copy)).catch(() => {}); return res; }
    return (await kept()) || res;
  });
  e.waitUntil(fresh.catch(() => {}));   // 저장해 둔 것을 보인 뒤에도 새것은 마저 받아 둔다
  e.respondWith(new Promise((ok, no) => {
    const slow = setTimeout(() => kept().then(c => { if (c) ok(c); }), WAIT);
    fresh.then(ok, err => kept().then(c => c ? ok(c) : no(err))).finally(() => clearTimeout(slow));
  }));
});
