// Keeps the app on the phone, so it opens with no signal. VERSION is filled in by build.sh.
const V = "critterlink-10fd02ff2c";
const FILES = ["./", "index.html", "style.css", "app.js", "engine.js", "scene.js", "world.js", "folk.js", "jobs.js", "rooms.js", "story.js", "camps.js", "games.js", "raids.js", "png.js", "sound.js", "songs.js", "game.wasm", "manifest.webmanifest", "icons/icon-192.png", "icons/icon-180.png",
  "fonts/jersey-15-latin-400-normal.woff2", "fonts/atkinson-hyperlegible-latin-400-normal.woff2", "fonts/atkinson-hyperlegible-latin-700-normal.woff2"];
self.addEventListener("install", e => e.waitUntil(caches.open(V).then(c => c.addAll(FILES.map(f => new Request(f, { cache: "reload" })))).then(() => self.skipWaiting())));
self.addEventListener("activate", e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith("critterlink-") && k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener("fetch", e => {
  const u = new URL(e.request.url);
  if (e.request.method !== "GET" || !u.href.startsWith(self.registration.scope)) return;
  e.respondWith(caches.open(V).then(c => c.match(e.request, { ignoreSearch: true })).then(r => r || fetch(e.request)));
});
