// sw.js — Service Worker Network-First (Version 1000 — Édition Prestige)
// Garantit que toute nouvelle mise à jour sur Netlify s'affiche immédiatement sans Ctrl+Shift+R.

const CACHE_NAME = "studio-ingenierie-prestige-v1000";
const STATIC_ASSETS = ["./", "./index.html", "./manifest.json", "./icon.svg"];

self.addEventListener("install", (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(STATIC_ASSETS).catch(() => {}))
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((key) => key !== CACHE_NAME)
          .map((oldKey) => caches.delete(oldKey))
      )
    ).then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  const url = new URL(req.url);

  // Ne jamais mettre en cache les appels API, fonctions Netlify, Wikipédia ou requêtes POST
  if (
    req.method !== "GET" ||
    url.pathname.startsWith("/.netlify/") ||
    url.origin !== self.location.origin
  ) {
    return;
  }

  // Stratégie Network-First : toujours récupérer la version la plus récente en ligne
  event.respondWith(
    fetch(req)
      .then((res) => {
        if (res && res.status === 200) {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(req, copy));
        }
        return res;
      })
      .catch(() => caches.match(req).then((cached) => cached || caches.match("./index.html")))
  );
});
