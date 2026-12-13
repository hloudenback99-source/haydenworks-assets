// Asset Foundry shell service worker, on the HQ recipe (Standard 8):
// precaches the app shell only, network-first for navigations, and
// never handles cross-origin API calls (status, inventory, submit,
// reports always go to the network and are never cached).
// HWAF Step 2 (Dec 12, 2026): bumped to v2. The fetch handler is
// cache-first for shell files, so any shipped shell change MUST bump
// this version or returning browsers keep serving the cached shell
// indefinitely (the Step 2 Chrome drive proved v1 did exactly that).
// RES-0001 GUI ship pass (Dec 12, 2026): bumped to v3 for the shell
// changes in plan items 1, 2, 3, 5, 6, 8, 9, 10, 11 and HWAF Steps 3
// and 4.
const CACHE = "asset-foundry-shell-v3";
const SHELL = [
  "./",
  "./index.html",
  "./styles.css",
  "./config.js",
  "./app.mjs",
  "./render.mjs",
  "./data.mjs",
  "./payload.mjs",
  "./orb.mjs",
  "./api.mjs",
  "./manifest.webmanifest",
  "./icon.svg",
  "./icon-192.png",
  "./icon-512.png",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE).then((cache) => cache.addAll(SHELL)).then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return; // API + embeds: network only
  if (event.request.mode === "navigate") {
    event.respondWith(
      fetch(event.request).catch(() => caches.match("./index.html"))
    );
    return;
  }
  event.respondWith(
    caches.match(event.request).then(
      (hit) =>
        hit ||
        fetch(event.request).then((res) => {
          const copy = res.clone();
          caches.open(CACHE).then((cache) => cache.put(event.request, copy));
          return res;
        })
    )
  );
});
