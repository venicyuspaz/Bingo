const cacheName = "bingo-v1";
self.addEventListener("install", (event) =>
  event.waitUntil(
    (async () => {
      const cache = await caches.open(cacheName);
      const response = await fetch("./");
      const html = await response.clone().text();
      await cache.addAll([
        "192.png",
        "512.png",
        "manifest.webmanifest",
        ...Array.from(
          html.matchAll(/(?:src|href)="(\.\/assets\/[^"]+)"/g),
          (m) => m[1],
        ),
      ]);
      await cache.put("./", response);
    })(),
  ),
);
self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET" || !req.url.startsWith(self.registration.scope))
    return;
  event.respondWith(
    (async () => {
      const cache = await caches.open(cacheName);
      const key = req.mode === "navigate" ? self.registration.scope : req;
      try {
        const response = await fetch(req);
        if (response.ok) await cache.put(key, response.clone());
        return response;
      } catch {
        return (await cache.match(key)) || Response.error();
      }
    })(),
  );
});
