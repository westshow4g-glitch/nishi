/*
 * Lets the home-screen app open without a connection (e.g. on the train).
 * All study data lives on the device, so the only thing to cache is the app
 * itself: the page, its scripts, styles, fonts and icons. Same-origin GETs only;
 * links to Google Calendar etc. go straight to the network.
 */
const CACHE = "nishi-app-v2";

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) => cache.addAll(["/", "/manifest.webmanifest", "/icon-192.png"]))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("message", (event) => {
  const { type, urls } = event.data ?? {};
  if (type !== "cache-urls" || !Array.isArray(urls)) return;
  const own = urls.filter((u) => new URL(u).origin === self.location.origin);
  event.waitUntil(
    caches.open(CACHE).then((cache) =>
      Promise.all(
        own.map((u) =>
          cache.match(u).then((hit) => hit || cache.add(u).catch(() => {})),
        ),
      ),
    ),
  );
});

async function networkFirst(request) {
  const cache = await caches.open(CACHE);
  try {
    const response = await fetch(request);
    if (response.ok) cache.put(request, response.clone());
    return response;
  } catch (err) {
    const cached = (await cache.match(request)) ?? (await cache.match("/"));
    if (cached) return cached;
    throw err;
  }
}

async function cacheFirst(request) {
  const cache = await caches.open(CACHE);
  const cached = await cache.match(request);
  if (cached) return cached;
  const response = await fetch(request);
  if (response.ok) cache.put(request, response.clone());
  return response;
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // Pages: try for the newest version, fall back to the saved one when offline.
  if (request.mode === "navigate") {
    event.respondWith(networkFirst(request));
    return;
  }
  // Build files have content hashes in their names, so a saved copy is never stale.
  if (url.pathname.startsWith("/_next/static/")) {
    event.respondWith(cacheFirst(request));
    return;
  }
  // Everything else (icons, manifest): fresh when online, saved copy when not.
  event.respondWith(networkFirst(request));
});
