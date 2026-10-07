// Adesua PWA Service Worker - True Offline-First App Shell & Dynamic Cache Architecture
const CACHE_NAME = "adesua-offline-v3";
const STATIC_ASSETS = [
  "/",
  "/index.html",
  "/manifest.webmanifest",
  "/favicon.png",
  "/icon-192.png",
  "/icon-512.png",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(STATIC_ASSETS);
    })
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) => {
      return Promise.all(
        keys.map((key) => {
          if (key !== CACHE_NAME) {
            return caches.delete(key);
          }
        })
      );
    })
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;

  const url = new URL(event.request.url);

  // Bypass Vite HMR dev server internal requests
  if (url.pathname.startsWith("/@") || url.pathname.includes("node_modules") || url.search.includes("t=")) {
    return;
  }

  // SPA Navigation / App Shell route handler
  if (event.request.mode === "navigate") {
    event.respondWith(
      fetch(event.request)
        .then((response) => {
          if (response && response.status === 200) {
            const resClone = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put("/index.html", resClone));
          }
          return response;
        })
        .catch(() => {
          // Serve cached index.html for any SPA navigation route when offline
          return caches.match("/index.html").then((res) => res || caches.match("/"));
        })
    );
    return;
  }

  // Assets (JS, CSS, fonts, images, local static data) - Network first, fallback to cache
  event.respondWith(
    fetch(event.request)
      .then((networkResponse) => {
        if (
          networkResponse &&
          networkResponse.status === 200 &&
          (networkResponse.type === "basic" || networkResponse.type === "cors")
        ) {
          const resClone = networkResponse.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, resClone));
        }
        return networkResponse;
      })
      .catch(() => {
        return caches.match(event.request).then((cachedResponse) => {
          if (cachedResponse) return cachedResponse;
          // Image fallback
          if (event.request.headers.get("accept")?.includes("image")) {
            return caches.match("/favicon.png");
          }
        });
      })
  );
});
