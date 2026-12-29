// Dominoes, first to 50. Whoever leads deals, by sending a number the whole pack's shuffled with, so both phones deal the same.
// If you can't go, you draw until you can, and if there's nothing left to draw you miss a turn: the game does that for you.
const A64 = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";
export const TILES = []; for (let a = 0; a < 7; a++) for (let b = a; b < 7; b++) TILES.push([a, b]);
export const pips = l => l.reduce((n, i) => n + TILES[i][0] + TILES[i][1], 0), fits = (i, e) => TILES[i][0] === e || TILES[i][1] === e;
function shuffle(seed) { let a = (seed * 7919 + 12345) | 0; const r = () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return (t ^ t >>> 14) >>> 0; }, l = TILES.map((_, i) => i); for (let i = 27; i; i--) { const j = r() % (i + 1); [l[i], l[j]] = [l[j], l[i]]; } return l; }
const plays = (h, e) => { const l = []; for (const i of h) { if (!e) { l.push(i * 2); continue; } if (fits(i, e[0])) l.push(i * 2); if (fits(i, e[1]) && e[0] !== e[1]) l.push(i * 2 + 1); } return l; };
export const TO = 50;
// h: both hands. bone: what's left to draw. row: what's down, left to right, each [tile, turned round?]. e: the numbers at the two ends
export const DOMINOES = {
  n: "Dominoes", most: 240, size: 2, home: 1,
  start: () => ({ deal: 1, t: 0, n: 0, sc: [0, 0], h: [[], []], bone: [], row: [], first: 0, e: null, over: false, win: -1, round: 0, drew: [0, 0], l: null }),
  moves: g => g.over ? [] : g.deal ? DEALS : g.l,
  play(g, x) {
    if (g.deal) { const d = shuffle(x), h = [d.slice(0, 7), d.slice(7, 14)]; return { ...g, deal: 0, n: g.n + 1, h, bone: d.slice(14), row: [], first: 0, e: null, round: g.round + 1, drew: [0, 0], miss: 0, res: null, last: -1, l: plays(h[g.t], null), pass: 0 }; }
    const i = x >> 1, end = x & 1, t = g.t, h = g.h.map((l, k) => k === t ? l.filter(q => q !== i) : l), [a, b] = TILES[i], o = { ...g, n: g.n + 1, h, drew: g.drew.slice(), miss: 0, last: i, pass: 0 }; let row = g.row, e = g.e;
    if (!e) { row = [[i, 0]]; e = [a, b]; } else if (end) { const r = a === e[1] ? 0 : 1; row = [...row, [i, r]]; e = [e[0], r ? a : b]; } else { const r = b === e[0] ? 0 : 1; row = [[i, r], ...row]; o.first = g.first + 1; e = [r ? b : a, e[1]]; } o.row = row; o.e = e; o.bone = g.bone.slice(); o.drew[t] = 0;
    if (!h[t].length) return this.end(o, t);
    for (const k of [1 - t, t]) { let l = plays(o.h[k], e), n = 0; while (!l.length && o.bone.length) { const c = o.bone.pop(); o.h = o.h.map((q, j) => j === k ? [...q, c] : q); n++; l = plays(o.h[k], e); } o.drew[k] = n; if (l.length) { o.t = k; o.l = l; if (k === t) { o.pass = 1; o.miss = 1; } return this.cap(o); } }
    const p = pips(o.h[0]), q = pips(o.h[1]); return this.end(o, p < q ? 0 : q < p ? 1 : -1, true);
  },
  cap(o) { if (o.n >= this.most) { o.over = true; o.win = o.sc[0] > o.sc[1] ? 0 : o.sc[1] > o.sc[0] ? 1 : -1; } return o; },
  end(o, w, stuck) { const n = w < 0 ? 0 : stuck ? Math.abs(pips(o.h[0]) - pips(o.h[1])) : pips(o.h[1 - w]); o.sc = o.sc.map((s, i) => i === w ? s + n : s); o.res = { w, n, stuck: stuck ? 1 : 0, h: o.h }; o.deal = 1; o.l = null; o.t = w < 0 ? 1 - o.t : w; if (w >= 0 && o.sc[w] >= TO) { o.over = true; o.win = w; } return this.cap(o); },
  count: g => g.sc, code: x => A64[x >> 6] + A64[x & 63], read: c => { const a = A64.indexOf(c[0]), b = A64.indexOf(c[1]); return c.length === 2 && a >= 0 && b >= 0 ? a * 64 + b : -1; },
};
const DEALS = Array.from({ length: 4096 }, (_, i) => i);
export function lay(g, level = 2, r = Math.random) {  // a critter's go. It only looks at its own tiles and the table
  if (g.deal) return Math.floor(r() * 4096); if (level === 1) return g.l[Math.floor(r() * g.l.length)]; const h = g.h[g.t], seen = new Set([...h, ...g.row.map(q => q[0])]);
  const v = x => { const i = x >> 1, [a, b] = TILES[i]; let s = a + b + (a === b ? 3 : 0) + r(); if (level > 2) { const o = DOMINOES.play({ ...g, bone: [], h: [[...h], [...h]].map((q, k) => k === g.t ? q : [27]) }, x), e = o.e || [a, b], rest = h.filter(q => q !== i); s += 2.2 * rest.filter(q => fits(q, e[0]) || fits(q, e[1])).length; for (const n of new Set(e)) s -= .7 * TILES.filter((_, q) => !seen.has(q) && fits(q, n)).length; } return s; }; return g.l.map(x => [v(x), x]).sort((a, b) => b[0] - a[0])[0][1];
}
