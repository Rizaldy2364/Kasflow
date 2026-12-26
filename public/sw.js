const prefix = "kashflow-static-";
const version = prefix + "v4";
const offline = "/offline.html";
const files = [offline, "/favicon.ico", "/fonts/hanken-grotesk-latin-wght-normal.woff2",
    "/fonts/instrument-serif-latin-400-normal.woff2", "/apple-touch-icon.png", "/kashflow-192.png",
  "/kashflow-512.png", "/kashflow-maskable-512.png"];

self.addEventListener("install", event => {
  event.waitUntil(caches.open(version).then(cache => cache.addAll(
    files.map(path => new Request(path, { cache: "reload", credentials: "omit", redirect: "error" }))
  )));
});

// Allow existing tabs to finish with their current worker.
self.addEventListener("activate", event => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) {
      if (key.startsWith(prefix) && key !== version) await caches.delete(key);
    }
    await self.clients.claim();
  })());
});

async function asset(request) {
  const cache = await caches.open(version);
  const hit = await cache.match(request);
  if (hit) return hit;
  const response = await fetch(request);
  const type = response.headers.get("Content-Type") || "";
  const policy = response.headers.get("Cache-Control") || "";
  if (response.status === 200 && !response.redirected && /immutable/i.test(policy) &&
      !/private|no-store/i.test(policy) && /^(?:text\/css|(?:text|application)\/javascript|font\/woff2?)(?:;|$)/i.test(type)) {
    await cache.put(request, response.clone()).catch(() => {});
  }
  return response;
}

self.addEventListener("fetch", event => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== self.location.origin ||
      /^\/api(?:\/|$)/i.test(url.pathname) || request.headers.has("range")) return;

  if (request.mode === "navigate") {
    event.respondWith(fetch(request, { cache: "no-store" }).catch(async () =>
      (await caches.open(version)).match(offline).then(page => page || Response.error())
    ));
    return;
  }
  if (url.search || request.headers.has("RSC")) return;
  if (files.includes(url.pathname) ||
      /^\/_next\/static\/(?:chunks|media)\/[\w./~-]+\.(?:js|css|woff2?)$/.test(url.pathname)) {
    event.respondWith(asset(request));
  }
});
