/* Vocab PWA service worker
 * - App shell / static assets: cache-first
 * - Page navigations: network only; offline hole /offline page
 * - Authenticated HTML kabhi cache kori na (shared device-e data leak na hote)
 */
const VERSION = "vocab-pwa-v1";
const STATIC_CACHE = `${VERSION}-static`;
const OFFLINE_URL = "/offline";
const PRECACHE = [
  OFFLINE_URL,
  "/icons/icon-192.png",
  "/icons/icon-512.png",
  "/icons/maskable-512.png",
];

async function precacheOffline(cache) {
  const response = await fetch(OFFLINE_URL);
  if (!response.ok) return;
  const html = await response.clone().text();
  await cache.put(OFFLINE_URL, response);

  // Offline page-er nijer hashed CSS/JS chunk gulo-o cache kori, nahole
  // offline-e page-ta style chara dekhabe.
  const assets = [
    ...new Set(html.match(/\/_next\/static\/[^"'\\\s)]+/g) ?? []),
  ];
  await Promise.all(
    assets.map(async (asset) => {
      try {
        const res = await fetch(asset);
        if (res.ok) await cache.put(asset, res);
      } catch {
        // ekta chunk miss holeo baki gulo cache hobe
      }
    }),
  );
}

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(STATIC_CACHE)
      .then(async (cache) => {
        await cache.addAll(PRECACHE);
        await precacheOffline(cache);
      })
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key.startsWith("vocab-pwa-") && key !== STATIC_CACHE)
            .map((key) => caches.delete(key)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

function isStaticAsset(url) {
  return (
    url.pathname.startsWith("/_next/static/") ||
    url.pathname.startsWith("/icons/") ||
    url.pathname === "/icon.png" ||
    url.pathname === "/apple-icon.png"
  );
}

self.addEventListener("fetch", (event) => {
  const request = event.request;

  // POST/PUT server actions, API calls: network only.
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // Page navigations: always fresh; offline hole offline page.
  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request).catch(async () => {
        const cache = await caches.open(STATIC_CACHE);
        const offline = await cache.match(OFFLINE_URL);
        return (
          offline ??
          new Response("You are offline", {
            status: 503,
            headers: { "Content-Type": "text/plain; charset=utf-8" },
          })
        );
      }),
    );
    return;
  }

  // Hashed static assets + icons: cache-first, then network.
  if (isStaticAsset(url)) {
    event.respondWith(
      caches.open(STATIC_CACHE).then(async (cache) => {
        const cached = await cache.match(request);
        if (cached) return cached;
        const response = await fetch(request);
        if (response.ok) cache.put(request, response.clone());
        return response;
      }),
    );
  }
});
