// New Year's Eve in the Reach (events.h says when): fireworks, lanterns over the village square, a crate of rockets.
const COL = [["#ffe08a", "#fff6d0"], ["#ff5a7a", "#ffd0d8"], ["#6cd0ff", "#e0f6ff"], ["#b07aff", "#eadcff"], ["#7dff9a", "#e2ffe8"], ["#ffa03c", "#ffe6c4"]];
const rnd = (a, b) => { let h = Math.imul(a | 0, 374761393) ^ Math.imul(b | 0, 668265263); h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
export const HOST = { id: "fizz", name: "Fizz", x: 58, y: 48, d: "down", look: ["#8a5a3c", "#33304f", "#e0407a", "#28304f", 10] };
export const CRATE = [59, 48];
// One burst: q 0..1 from the bang to the last spark.
export function burst(g, x, y, q, seed, r, px = 2) {
  const kind = Math.floor(rnd(seed, 3) * 4), [a, b] = COL[Math.floor(rnd(seed, 4) * COL.length)], [a2] = COL[Math.floor(rnd(seed, 5) * COL.length)], n = kind === 1 ? 16 : 26, out = 1 - (1 - q) ** 3, fall = q * q * r * .5;
  if (q < .5) for (let i = 1; i < 4; i++) { g.globalAlpha = .1 * (1 - q * 2); g.fillStyle = a; g.beginPath(); g.arc(x, y, r * i * .42, 0, 7); g.fill(); }  // it lights up what's around
  if (q < .12) { g.globalAlpha = 1 - q / .12; g.fillStyle = "#fff"; g.fillRect(Math.round(x - px * 2), Math.round(y - px * 2), px * 4, px * 4); }
  for (let ring = 0; ring < (kind === 2 ? 2 : 1); ring++) for (let i = 0; i < n; i++) {
    const w = i / n * 6.283 + rnd(seed, 6), R = r * out * (ring ? .5 : 1) * (kind === 3 ? .55 + .45 * rnd(seed, i + 20) : 1);
    for (let k = 0; k < (kind === 1 ? 5 : 3); k++) {  // a spark and what trails behind it
      const o = R * (1 - k * (kind === 1 ? .13 : .09)), al = (1 - q * q) * (1 - k * .22) * (q > .55 && (i + Math.floor(q * 30)) % 3 === 0 ? .25 : 1);
      if (al <= .04) continue;
      g.globalAlpha = Math.min(1, al * 1.3); g.fillStyle = k ? (ring ? a2 : a) : q < .5 ? b : ring ? a2 : a;
      g.fillRect(Math.round((x + Math.cos(w) * o) / px) * px, Math.round((y + Math.sin(w) * o + fall) / px) * px, px, px);
    }
  }
  g.globalAlpha = 1;
}
// A whole sky of them, the same for as long as you look: t in ms, more: how many at once. Calls bang(seed) as each goes off.
export function fireworks(g, w, h, t, more, calm, bang, state, px = 2) {
  if (calm) { for (let i = 0; i < 3; i++) burst(g, w * (.2 + i * .3), h * (.35 + .2 * (i % 2)), .35, i + 11, Math.min(w, h) * .3, px); return; }
  for (let i = 0; i < more; i++) {
    const p = 3300 + i * 370, k = Math.floor((t + i * 1130) / p), q = ((t + i * 1130) % p) / p, s = k * 13 + i * 7, x = w * (.1 + .8 * rnd(s, 1)), y = h * (.18 + .5 * rnd(s, 2)), r = Math.min(w, h * 1.4) * (.24 + .16 * rnd(s, 7));
    if (q < .26) { const u = q / .26, yy = h + (y - h) * (1 - (1 - u) ** 2); for (let j = 0; j < 4; j++) { g.globalAlpha = (1 - j * .24) * .9; g.fillStyle = j ? "#ffa03c" : "#fff6d0"; g.fillRect(Math.round((x + 3 * Math.sin(u * 14)) / 2) * 2, Math.round((yy + j * 5) / 2) * 2, 2, 4); } g.globalAlpha = 1; }
    else if (q < .86) { burst(g, x, y, (q - .26) / .6, s, r, px); if (state && state[i] !== k) { state[i] = k; bang?.(s); } }
  }
}
// Lanterns on strings over the square, and the crate. up: what stands up, by its foot. glow: what shines at night.
export function dress(g, cx, cy, T, t, calm, up, glow) {
  const lines = [[52, 47.6, 60, 46.4], [60, 46.4, 68, 47.6], [54, 53.4, 60, 54.4], [60, 54.4, 66, 53.4]];
  for (const [x, y] of [[52, 47.6], [60, 46.4], [68, 47.6], [54, 53.4], [60, 54.4], [66, 53.4]]) up.push([y * T + 2, () => { const X = Math.round(x * T - cx), Y = Math.round(y * T - cy); g.fillStyle = "#4a3a33"; g.fillRect(X - 2, Y - 62, 4, 62); g.fillStyle = "#6b4a36"; g.fillRect(X - 2, Y - 62, 2, 62); g.fillStyle = "#facc48"; g.fillRect(X - 4, Y - 66, 8, 6); }]);
  lines.forEach(([x0, y0, x1, y1], l) => {
    const at = u => [(x0 + (x1 - x0) * u) * T, (y0 + (y1 - y0) * u) * T - 60 + 26 * 4 * u * (1 - u) + (calm ? 0 : 1.5 * Math.sin(t / 900 + u * 5 + l))];
    for (let i = 1; i < 8; i++) { const [X, Y] = at(i / 8); if (i % 2) glow.push([X, Y + 12, 40, ["255,214,120", "255,120,150", "120,210,255", "190,150,255"][(i + l) % 4], .13]); }
    up.push([1e6 + l, () => {
      g.fillStyle = "#28304f"; for (let i = 0; i <= 64; i++) { const [X, Y] = at(i / 64); g.fillRect(Math.round((X - cx) / 2) * 2, Math.round((Y - cy) / 2) * 2, 4, 2); }
      for (let i = 1; i < 8; i++) { const [X, Y] = at(i / 8), a = Math.round((X - cx) / 2) * 2, b = Math.round((Y - cy) / 2) * 2, c = ["#facc48", "#ff6f91", "#6cd0ff", "#b894ff"][(i + l) % 4]; g.fillStyle = "#28304f"; g.fillRect(a - 2, b + 2, 4, 2); g.fillStyle = c; g.fillRect(a - 6, b + 4, 12, 12); g.fillRect(a - 4, b + 16, 8, 2); g.fillStyle = "rgba(255,255,255,.55)"; g.fillRect(a - 4, b + 6, 2, 8); }
    }]);
  });
  const [kx, ky] = CRATE; up.push([(ky + 1) * T - 2, () => {
    const X = Math.round(kx * T - cx), Y = Math.round(ky * T - cy);
    for (const [i, c] of [[6, "#ff5a7a"], [13, "#6cd0ff"], [20, "#facc48"]]) { g.fillStyle = "#28304f"; g.fillRect(X + i - 1, Y - 11, 8, 20); g.fillStyle = c; g.fillRect(X + i + 1, Y - 5, 4, 14); g.fillStyle = "#fff6d0"; g.fillRect(X + i + 1, Y - 9, 4, 4); }
    g.fillStyle = "#28304f"; g.fillRect(X + 2, Y + 7, 28, 22); g.fillStyle = "#a8703f"; g.fillRect(X + 4, Y + 9, 24, 18); g.fillStyle = "#7a5638"; g.fillRect(X + 4, Y + 16, 24, 2); g.fillRect(X + 4, Y + 25, 24, 2); g.fillStyle = "#d9b07c"; g.fillRect(X + 4, Y + 9, 24, 2);
  }]);
}
export const clock = s => s >= 3600 ? `${Math.floor(s / 3600)}:${String(Math.floor(s / 60) % 60).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}` : `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
// What the host says: before midnight, and after.
export const FIZZ = {
  before: ["Welcome to the best night of the year! The crate's right there. Point them up, not at me.", "Watch the brush tonight. A lion comes down with the sparks, black as midnight, with its mane on fire. By sunrise it's gone, until next year.", "I've been building these since March. My neighbours are very patient people."],
  after: ["We made it! All of us! I only lost one eyebrow.", "The lion's still about, you know. It leaves at six, with the last of the sparks.", "Same again next year? I'm already sketching a bigger one."],
};
