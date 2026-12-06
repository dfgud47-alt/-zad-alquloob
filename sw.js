const C = "zad-quloob-v3";
const F = [
  "./",
  "./index.html",
  "./style.css",
  "./app.js",
  "./manifest.webmanifest",
  "./icon-192.png",
  "./icon-512.png"
];

self.addEventListener("install", e =>
  e.waitUntil(caches.open(C).then(c => c.addAll(F)))
);

self.addEventListener("activate", e =>
  e.waitUntil(
    caches.keys().then(a =>
      Promise.all(a.filter(k => k !== C).map(k => caches.delete(k)))
    )
  )
);

self.addEventListener("fetch", e =>
  e.respondWith(
    caches.match(e.request).then(r => r || fetch(e.request))
  )
);
