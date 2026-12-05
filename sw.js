// Network-first service worker: always fresh when online, falls back to cache offline.
const C = "noor-v19";
const SHELL = ["./", "index.html", "icon.svg", "src/main.js", "src/styles/base.css", "src/styles/components.css"];
self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(C).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((x) => x != C).map((x) => caches.delete(x)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", (e) => {
  const u = new URL(e.request.url);
  if (e.request.method != "GET" || u.origin != location.origin) return;
  e.respondWith(
    fetch(e.request)
      .then((r) => {
        const c = r.clone();
        caches.open(C).then((x) => x.put(e.request, c));
        return r;
      })
      .catch(() => caches.match(e.request)),
  );
});
