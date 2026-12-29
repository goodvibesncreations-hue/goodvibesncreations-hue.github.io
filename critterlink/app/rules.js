// The rules of the newer games at The Long Odds, with nothing to look at: roulette, baccarat, video poker, the slot
// machines, connect four and reversi. (chess.js has chess, and boards.js checkers, mancala and darts; cards.js has blackjack, the races, and what beats what in poker.)
import { rank, strength, chance } from "./cards.js";
import { CHESS } from "./chess.js";
import { CHECKERS, MANCALA, DARTS } from "./boards.js";
import { POOL, GOLF } from "./balls.js";
import { DOMINOES } from "./tiles.js";
// ---- roulette: one zero ----
export const WHEEL = [0, 32, 15, 19, 4, 21, 2, 25, 17, 34, 6, 27, 13, 36, 11, 30, 8, 23, 10, 5, 24, 16, 33, 1, 20, 14, 31, 9, 22, 18, 29, 7, 28, 12, 35, 3, 26];
const REDS = new Set([1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36]);
export const red = n => REDS.has(n);
// A bet is on a number (0 to 36), or one of these. x: what comes back for each coin, the coin and all
export const SPOTS = { red: ["Red", n => red(n), 2], black: ["Black", n => n > 0 && !red(n), 2], even: ["Even", n => n > 0 && n % 2 === 0, 2], odd: ["Odd", n => n % 2 === 1, 2], low: ["1 to 18", n => n > 0 && n < 19, 2], high: ["19 to 36", n => n > 18, 2],
  d1: ["1st 12", n => n > 0 && n < 13, 3], d2: ["2nd 12", n => n > 12 && n < 25, 3], d3: ["3rd 12", n => n > 24, 3], c1: ["2 to 1", n => n > 0 && n % 3 === 1, 3], c2: ["2 to 1", n => n > 0 && n % 3 === 2, 3], c3: ["2 to 1", n => n > 0 && n % 3 === 0, 3] };
export const spotOk = s => (Number.isInteger(s) && s >= 0 && s <= 36) || (typeof s === "string" && Object.hasOwn(SPOTS, s));
export const spotName = s => typeof s === "number" ? String(s) : s[0] === "c" ? `column ${s[1]}` : SPOTS[s][0].toLowerCase();
export const spun = (bets, n) => bets.reduce((a, [s, c]) => a + (typeof s === "number" ? s === n ? c * 36 : 0 : SPOTS[s][1](n) ? c * SPOTS[s][2] : 0), 0);
// ---- baccarat: two hands, and you say which will win ----
const pip = c => { const r = rank(c); return r === 12 ? 1 : r > 7 ? 0 : r + 2; };
export const nine = h => h.reduce((a, c) => a + pip(c), 0) % 10;
export function baccarat(d) {  // {p, b}: the player's cards and the banker's, by the book
  const p = [d.pop()], b = [d.pop()]; p.push(d.pop()); b.push(d.pop());
  if (nine(p) > 7 || nine(b) > 7) return { p, b };
  let t = -1; if (nine(p) < 6) { const c = d.pop(); p.push(c); t = pip(c); }
  const n = nine(b); if (t < 0 ? n < 6 : n < 3 || (n === 3 && t !== 8) || (n === 4 && t > 1 && t < 8) || (n === 5 && t > 3 && t < 8) || (n === 6 && (t === 6 || t === 7))) b.push(d.pop());
  return { p, b };
}
export const bacWin = g => { const p = nine(g.p), b = nine(g.b); return p > b ? "p" : b > p ? "b" : "t"; };
export function bacPay(on, bet, g) {  // the banker pays half when it wins with a six; a tie gives back the other two
  const w = bacWin(g); if (w === "t") return on === "t" ? bet * 9 : bet; if (on !== w) return 0;
  return w === "b" && nine(g.b) === 6 ? bet + Math.floor(bet / 2) : bet * 2;
}
// ---- video poker ----
export const DRAWS = [["Royal flush", 250], ["Straight flush", 50], ["Four of a kind", 25], ["Full house", 8], ["Flush", 6], ["Straight", 4], ["Three of a kind", 3], ["Two pairs", 2], ["Jacks or better", 1]];
export function drawn(h) {  // which line of DRAWS, or -1
  const v = strength(h), k = Math.floor(v / 1048576), a = Math.floor(v / 65536) % 16;
  return k === 8 ? (a === 12 ? 0 : 1) : k > 1 ? 9 - k : k === 1 && a > 8 ? 8 : -1;
}
// ---- the slot machines: symbols are 0 to 5, and 5 is the best ----
const reel = w => w.flatMap((n, i) => Array(n).fill(i));
export const LINES = [[3, 4, 5], [0, 1, 2], [6, 7, 8], [0, 4, 8], [6, 4, 2]];
export const MACHINES = {
  slots: { n: "Critter Reels", reel: reel([5, 5, 4, 3, 2, 1]), pays: [8, 10, 18, 40, 100, 200], star: [0, 1, 15] },
  rows: { n: "Berry Patch", reel: reel([5, 5, 4, 3, 2, 1]), pays: [8, 10, 18, 40, 100, 200], star: [0, 1, 15] },
  hold: { n: "Second Chance", reel: reel([4, 4, 3, 3, 2, 2]), pays: [3, 4, 8, 10, 17, 34], star: [0, 0, 0] },
  pot: { n: "The Big Pot", reel: reel([5, 4, 3, 2, 2, 2]), pays: [4, 6, 10, 18, 24, 0], star: [0, 1, 2] },
};
export const POT = { bet: 5, start: 500 };
export function lineOf(m, a) { const M = MACHINES[m]; if (a[0] === a[1] && a[1] === a[2]) return M.pays[a[0]]; return M.star[a.filter(q => q === 5).length]; }
export const roll = (m, r = chance) => { const l = MACHINES[m].reel; return l[Math.floor(r() * l.length)]; };
// ---- games for two, a move at a time. The moves so far are a string, a letter for each; the first to go is 0. ----
const A64 = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";
const EIGHT = [[1, 0], [0, 1], [1, 1], [1, -1], [-1, 0], [0, -1], [-1, -1], [-1, 1]];
export const DUELS = {
  c4: { n: "Connect four", w: 7, h: 6, most: 42,
    start: () => ({ b: Array(42).fill(-1), t: 0, win: -1, over: false, n: 0 }),
    moves: g => g.over ? [] : [0, 1, 2, 3, 4, 5, 6].filter(x => g.b[x] < 0),  // (row 0 is the top)
    play(g, x) {
      let y = 5; while (g.b[y * 7 + x] >= 0) y--; const b = g.b.slice(), me = g.t; b[y * 7 + x] = me; const o = { b, t: 1 - me, win: -1, over: false, n: g.n + 1, last: y * 7 + x };
      for (const [dx, dy] of EIGHT.slice(0, 4)) { const l = [y * 7 + x]; for (const s of [1, -1]) for (let i = 1; i < 4; i++) { const X = x + s * i * dx, Y = y + s * i * dy; if (X < 0 || Y < 0 || X > 6 || Y > 5 || b[Y * 7 + X] !== me) break; l.push(Y * 7 + X); } if (l.length > 3) { o.win = me; o.over = true; o.line = [...(o.line || []), ...l]; } }
      if (o.n === 42) o.over = true; return o;
    },
    code: x => String(x), read: c => /[0-6]/.test(c) ? +c : -1 },
  rv: { n: "Reversi", w: 8, h: 8, most: 60,
    start() { const b = Array(64).fill(-1); b[27] = b[36] = 1; b[28] = b[35] = 0; return { b, t: 0, win: -1, over: false, n: 0 }; },
    flips(g, at, me = g.t) { if (g.b[at] >= 0) return []; const x = at % 8, y = at >> 3, out = []; for (const [dx, dy] of EIGHT) { const l = []; let X = x + dx, Y = y + dy; while (X >= 0 && Y >= 0 && X < 8 && Y < 8 && g.b[Y * 8 + X] === 1 - me) { l.push(Y * 8 + X); X += dx; Y += dy; } if (l.length && X >= 0 && Y >= 0 && X < 8 && Y < 8 && g.b[Y * 8 + X] === me) out.push(...l); } return out; },
    moves(g, me = g.t) { if (g.over) return []; const l = []; for (let i = 0; i < 64; i++) if (this.flips(g, i, me).length) l.push(i); return l; },
    play(g, at) {
      const b = g.b.slice(), me = g.t, f = this.flips(g, at); b[at] = me; for (const i of f) b[i] = me; const o = { b, t: 1 - me, win: -1, over: false, n: g.n + 1, last: at, turned: f };
      if (!this.moves(o).length) { if (this.moves(o, me).length) { o.t = me; o.pass = 1; } else { o.over = true; const [p, q] = this.count(o); o.win = p > q ? 0 : q > p ? 1 : -1; } }
      return o;
    },
    count: g => [g.b.filter(v => v === 0).length, g.b.filter(v => v === 1).length],
    code: x => A64[x], read: c => A64.indexOf(c) },
  ch: CHESS, ck: CHECKERS, mn: MANCALA, da: DARTS, po: POOL, go: GOLF, dm: DOMINOES,
};
export const codes = (kind, m) => (DUELS[kind].size || 1) > 1 ? m.match(new RegExp(`!|[^!]{1,${DUELS[kind].size}}`, "g")) || [] : [...m];  // (a move at chess or checkers is two letters)
// Every move again from the start. null: somebody's sent something that can't be. "!" at the end: whoever's turn it was gave up.
export const may = (D, g, x) => D.ok ? D.ok(g, x) : D.moves(g).includes(x);
const again = new Map();
export function replay(kind, m) {
  const k = kind + m; if (again.has(k)) return again.get(k); const g = replay1(kind, m); if (again.size > 400) again.clear(); again.set(k, g); return g;
}
function replay1(kind, m) {
  const D = Object.hasOwn(DUELS, kind) && DUELS[kind]; if (!D || typeof m !== "string" || m.length > D.most * (D.size || 1) + 1) return null;
  let g = D.start(), l = codes(kind, m); const had = l.length > 1 && again.get(kind + l.slice(0, -1).join("")); if (had) { g = had; l = l.slice(-1); }  // (only the last one's new)
  for (const c of l) { if (g.over) return null; if (c === "!") { g = { ...g, over: true, win: 1 - g.t, quit: 1 }; continue; } const x = D.read(c); if (x < 0 || !may(D, g, x)) return null; g = D.play(g, x); } return g;
}
// Vera, when there's nobody else. She looks a few moves ahead, and she's not always paying attention.
const CORNER = [120, -20, 20, 5, 5, 20, -20, 120, -20, -40, -5, -5, -5, -5, -40, -20, 20, -5, 15, 3, 3, 15, -5, 20, 5, -5, 3, 3, 3, 3, -5, 5];
const WIN4 = (() => { const l = []; for (let y = 0; y < 6; y++) for (let x = 0; x < 7; x++) for (const [dx, dy] of EIGHT.slice(0, 4)) { const X = x + 3 * dx, Y = y + 3 * dy; if (X >= 0 && Y >= 0 && X < 7 && Y < 6) l.push([0, 1, 2, 3].map(i => (y + i * dy) * 7 + x + i * dx)); } return l; })();
function worth(kind, g, me) {
  if (g.over) return g.win < 0 ? 0 : (g.win === me ? 1 : -1) * (10000 - g.n); let s = 0;
  if (kind === "c4") { for (const w of WIN4) { let a = 0, b = 0; for (const i of w) { if (g.b[i] === me) a++; else if (g.b[i] >= 0) b++; } if (!b) s += [0, 1, 4, 12, 0][a]; if (!a) s -= [0, 1, 4, 12, 0][b]; } for (let y = 0; y < 6; y++) { const v = g.b[y * 7 + 3]; if (v >= 0) s += v === me ? 2 : -2; } return s; }
  for (let i = 0; i < 64; i++) if (g.b[i] >= 0) { const y = i >> 3, v = CORNER[(y > 3 ? 7 - y : y) * 8 + i % 8]; s += g.b[i] === me ? v : -v; }
  return s + 6 * (DUELS.rv.moves(g, me).length - DUELS.rv.moves(g, 1 - me).length);
}
function look(kind, g, me, d, a, b) {
  if (g.over || !d) return worth(kind, g, me); const D = DUELS[kind], mine = g.t === me, l = D.moves(g); if (kind === "c4") l.sort((p, q) => Math.abs(p - 3) - Math.abs(q - 3));
  for (const x of l) { const v = look(kind, D.play(g, x), me, d - 1, a, b); if (mine) { if (v > a) a = v; } else if (v < b) b = v; if (a >= b) break; } return mine ? a : b;
}
export function think(kind, g, r = Math.random) {
  const D = DUELS[kind], deep = kind === "c4" ? 4 : 2, l = D.moves(g).map(x => [x, look(kind, D.play(g, x), g.t, deep, -1e9, 1e9) + r() * (kind === "c4" ? 6 : 26)]); l.sort((a, b) => b[1] - a[1]); return l[0][0];
}
