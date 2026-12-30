const C = "anbar-v2";
self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(C).then((c) => c.add("/offline.html")));
});
self.addEventListener("fetch", (e) => {
  if (e.request.mode === "navigate")
    e.respondWith(fetch(e.request).catch(() => caches.match("/offline.html")));
});