// Keeps the app on the phone, so it opens with no signal. VERSION is filled in by build.sh.
const V = "critterlink-1b32d96d77";
const FILES = ["./", "index.html", "style.css", "app.js", "engine.js", "scene.js", "world.js", "folk.js", "jobs.js", "rooms.js", "story.js", "camps.js", "games.js", "raids.js", "bell.js", "party.js", "shore.js", "cup.js", "rose.js", "skills.js", "cards.js", "odds.js", "rules.js", "chess.js", "boards.js", "balls.js", "tiles.js", "balltable.js", "tables.js", "parlour.js", "club.js", "png.js", "sound.js", "songs.js", "game.wasm", "manifest.webmanifest", "icons/icon-192.png", "icons/icon-180.png",
  "fonts/jersey-15-latin-400-normal.woff2", "fonts/atkinson-hyperlegible-latin-400-normal.woff2", "fonts/atkinson-hyperlegible-latin-700-normal.woff2"];
self.addEventListener("install", e => e.waitUntil(caches.open(V).then(c => c.addAll(FILES.map(f => new Request(f, { cache: "reload" })))).then(() => self.skipWaiting())));
self.addEventListener("activate", e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith("critterlink-") && k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener("fetch", e => {
  const u = new URL(e.request.url);
  if (e.request.method !== "GET" || !u.href.startsWith(self.registration.scope)) return;
  e.respondWith(caches.open(V).then(c => c.match(e.request, { ignoreSearch: true })).then(r => r || fetch(e.request)));
});
// Something came while the app was closed. What it says is only the kind and the box: whose box it is, this phone knows (bell.js).
const SAYS = { m: "Sent you a message", g: "Left you a gift at your mailbox", r: "Found a boss! Come and fight it together", c: "Beat your three in the Friends' Cup", w: "This week's cup is decided. See who won", a: "Is keeping you a chair at The Long Odds", d: "It's your move", t: "Notifications are working" };
self.addEventListener("push", e => e.waitUntil((async () => {
  let q = {}, names = {};
  try { q = e.data.json(); } catch (x) {}
  try { names = await (await (await caches.open("cl-bell")).match("names")).json(); } catch (x) {}
  const f = names[q.b], k = Object.hasOwn(SAYS, q.k) ? q.k : "m";
  await self.registration.showNotification(k === "t" ? "Critterlink" : k === "w" ? "The Friends' Cup" : f ? f.n : "A friend", { body: SAYS[k], icon: "icons/icon-192.png", tag: k + (q.b || ""), renotify: true, data: { k, b: q.b || "" } });
})()));
self.addEventListener("notificationclick", e => {
  e.notification.close();
  const { k, b } = e.notification.data || {};
  e.waitUntil(self.clients.matchAll({ type: "window", includeUncontrolled: true }).then(l => {
    const c = l.find(c => c.url.startsWith(self.registration.scope));
    if (!c) return self.clients.openWindow("./#from=" + k + b);
    c.postMessage({ from: k + b }); return c.focus();
  }));
});
