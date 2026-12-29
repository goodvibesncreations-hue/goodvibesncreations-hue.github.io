// Chess: the rules, somebody to play against, and the pieces. White is 0 and goes first. Square 0 is the top left (a8), 63 the bottom right.
// A piece is 1 to 6 (pawn, knight, bishop, rook, queen, king), below nought for black. A move is one number: from * 64 + to.
// A pawn that gets across becomes a queen. For something else, "to" is that many rows short: 1 a knight, 2 a bishop, 3 a rook.
const P = 1, N = 2, B = 3, R = 4, Q = 5, K = 6, abs = Math.abs;
const A64 = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_", BACK = [R, N, B, Q, K, B, N, R];
const STEP = { [N]: [[1, 2], [2, 1], [-1, 2], [-2, 1], [1, -2], [2, -1], [-1, -2], [-2, -1]], [B]: [[1, 1], [1, -1], [-1, 1], [-1, -1]], [R]: [[1, 0], [-1, 0], [0, 1], [0, -1]] }; STEP[Q] = STEP[K] = [...STEP[B], ...STEP[R]];
// where a piece can get to from each square: for the long ones, a list for each way it can go
const WAYS = {}; for (const p of [N, B, R, Q, K]) WAYS[p] = [...Array(64).keys()].map(s => STEP[p].map(([dx, dy]) => { const l = []; for (let x = s % 8 + dx, y = (s >> 3) + dy; x >= 0 && y >= 0 && x < 8 && y < 8; x += dx, y += dy) { l.push(y * 8 + x); if (p === N || p === K) break; } return l; }).filter(l => l.length));
export const MOST = 400;  // moves in a game, both sides together: then it's a draw
const side = v => v > 0 ? 0 : 1, sign = t => t ? -1 : 1;
export function hit(b, s, by) {  // is square s attacked by that side?
  const g = sign(by), x = s % 8, y = (s >> 3) + g; if (y >= 0 && y < 8) { if (x && b[y * 8 + x - 1] === g * P) return true; if (x < 7 && b[y * 8 + x + 1] === g * P) return true; }
  for (const [q] of WAYS[N][s]) if (b[q] === g * N) return true; for (const [q] of WAYS[K][s]) if (b[q] === g * K) return true;
  for (const l of WAYS[B][s]) for (const q of l) { const v = b[q]; if (v) { if (v === g * B || v === g * Q) return true; break; } }
  for (const l of WAYS[R][s]) for (const q of l) { const v = b[q]; if (v) { if (v === g * R || v === g * Q) return true; break; } } return false;
}
const pawn = (b, f, to, l, all) => { const y = to >> 3; l.push(f * 64 + to); if (all && (y === 0 || y === 7)) for (let i = 1; i < 4; i++) l.push(f * 64 + to + (y ? -8 : 8) * i); };
// c: who can still castle, a bit each: 1 white short, 2 white long, 4 black short, 8 black long. e: the square a pawn just skipped, or -1
function gen(o, takes, all = true) {  // everything that could move, kings in danger or not
  const { b, t, c, e } = o, g = sign(t), l = [];
  for (let s = 0; s < 64; s++) {
    const v = b[s]; if (!v || side(v) !== t) continue; const p = abs(v);
    if (p === P) { const x = s % 8, y = s >> 3, f = s - 8 * g, last = f < 8 || f > 55; if (!b[f] && (!takes || last)) { pawn(b, s, f, l, all); if (!takes && y === (t ? 1 : 6) && !b[f - 8 * g]) l.push(s * 64 + f - 8 * g); } for (const d of [-1, 1]) { if (x + d < 0 || x + d > 7) continue; const q = f + d; if ((b[q] && side(b[q]) !== t) || q === e) pawn(b, s, q, l, all); } continue; }
    for (const w of WAYS[p][s]) for (const q of w) { const u = b[q]; if (!u) { if (!takes) l.push(s * 64 + q); continue; } if (side(u) !== t) l.push(s * 64 + q); break; }
    if (p === K && !takes) { const r = t ? 0 : 56, k = t ? c >> 2 : c; if (s === r + 4) { if (k & 1 && !b[r + 5] && !b[r + 6] && !hit(b, r + 4, 1 - t) && !hit(b, r + 5, 1 - t)) l.push(s * 64 + r + 6); if (k & 2 && !b[r + 3] && !b[r + 2] && !b[r + 1] && !hit(b, r + 4, 1 - t) && !hit(b, r + 3, 1 - t)) l.push(s * 64 + r + 2); } }
  } return l;
}
export function parts(o, m) {  // {f from, to where it really lands, up what a pawn turns into or 0}
  const f = m >> 6, to = m & 63, v = o.b[f]; if (abs(v) !== P) return { f, to, up: 0 }; const y0 = f >> 3, y = to >> 3, end = v > 0 ? 0 : 7; if (y0 !== (v > 0 ? 1 : 6)) return { f, to, up: 0 };
  if (y === end) return { f, to, up: Q }; const n = abs(y - end); return y === (v > 0 ? y0 + 1 : y0 - 1) || n <= 3 ? { f, to: end * 8 + to % 8, up: [0, N, B, R][n] } : { f, to, up: 0 };
}
const KEEP = Array(64).fill(15); for (const [s, v] of [[60, 12], [63, 14], [56, 13], [4, 3], [7, 11], [0, 7]]) KEEP[s] = v;
function make(o, m) {  // the position after it
  const { f, to, up } = parts(o, m), b = o.b.slice(), v = b[f], p = abs(v), g = sign(o.t); let took = b[to]; b[f] = 0; b[to] = up ? g * up : v; let e = -1;
  if (p === P) { if (to === o.e) { took = b[to + 8 * g]; b[to + 8 * g] = 0; } if (abs(to - f) === 16) { const q = (to + f) / 2, x = to % 8; if ((x && b[to - 1] === -g * P) || (x < 7 && b[to + 1] === -g * P)) e = q; } }
  if (p === K && abs(to - f) === 2) { const r = to > f ? f + 3 : f - 4; b[(f + to) / 2] = b[r]; b[r] = 0; }
  return { b, t: 1 - o.t, c: o.c & KEEP[f] & KEEP[to], e, took, quiet: p !== P && !took };
}
const king = (b, t) => b.indexOf(sign(t) * K), safe = (o, t) => !hit(o.b, king(o.b, t), 1 - t);
const key = o => o.b.join() + o.t + o.c + "," + o.e;
export function legal(o) { return gen(o, false).filter(m => safe(make(o, m), o.t)); }
function bare(b) {  // not enough left for anybody to win
  const l = []; b.forEach((v, s) => { if (v && abs(v) !== K) l.push([abs(v), (s + (s >> 3)) % 2]); }); if (!l.length) return true; if (l.some(([p]) => p !== N && p !== B)) return false;
  return l.length === 1 || (l.every(([p]) => p === B) && l.every(q => q[1] === l[0][1]));
}
// as one of the games for two (rules.js): over, win (-1 a draw), why
function judge(g) {
  g.l = legal(g); g.chk = !safe(g, g.t); if (!g.l.length) { g.over = true; g.win = g.chk ? 1 - g.t : -1; g.why = g.chk ? "mate" : "stale"; }
  else if (g.seen.filter(k => k === g.seen[g.seen.length - 1]).length > 2) { g.over = true; g.why = "again"; } else if (g.half >= 100) { g.over = true; g.why = "fifty"; } else if (bare(g.b)) { g.over = true; g.why = "bare"; } else if (g.n >= MOST) { g.over = true; g.why = "long"; } return g;
}
export const CHESS = {
  n: "Chess", w: 8, h: 8, most: MOST, size: 2,
  start() { const b = Array(64).fill(0); for (let x = 0; x < 8; x++) { b[x] = -BACK[x]; b[8 + x] = -P; b[48 + x] = P; b[56 + x] = BACK[x]; } return this.from({ b, t: 0, c: 15, e: -1 }); },
  from(o) { const g = { ...o, n: 0, half: 0, over: false, win: -1, lost: [] }; g.seen = [key(g)]; return judge(g); },
  moves: g => g.over ? [] : g.l,
  play(g, m) { const o = make(g, m), q = parts(g, m), k = key(o), half = o.quiet ? g.half + 1 : 0; return judge({ b: o.b, t: o.t, c: o.c, e: o.e, n: g.n + 1, half, over: false, win: -1, seen: half ? [...g.seen, k] : [k], from: q.f, last: q.to, lost: o.took ? [...g.lost, o.took] : g.lost }); },
  code: m => A64[m >> 6] + A64[m & 63], read: c => { const f = A64.indexOf(c[0]), t = A64.indexOf(c[1]); return c.length === 2 && f >= 0 && t >= 0 ? f * 64 + t : -1; },
};
// ---- somebody to play against ----
const VAL = [0, 100, 320, 330, 500, 900, 0];
const T = {  // where each piece likes to be, from white's side, top row first
  [P]: "00000000 99999999 55676555 44576444 33465333 34333343 34411443 33333333", [N]: "01222210 12444421 24566542 24677642 24677642 24566542 12455421 01222210", [B]: "23333332 34444443 34566543 35566553 34666643 36666663 35444453 23233232",
  [R]: "44444444 56666665 34444443 34444443 34444443 34444443 34444443 44465444", [Q]: "12233221 24444442 24555542 34555543 44555543 25555542 24544442 12233221", [K]: "10000001 10000001 10000001 10000001 20000002 31111113 66333366 68533586" }, SCALE = [0, 8, 9, 7, 5, 5, 9];
const SPOT = [null, P, N, B, R, Q, K].map(p => p && [...T[p].replace(/ /g, "")].map(d => (+d - (p === P ? 3 : 4)) * SCALE[p])), KEND = [...Array(64).keys()].map(s => 24 - 8 * Math.max(abs(s % 8 - 3.5), abs((s >> 3) - 3.5)) | 0);
function worth(o) {  // for whoever's turn it is
  let s = 0, big = 0; const b = o.b; let kw = 0, kb = 0; for (let i = 0; i < 64; i++) { const v = b[i]; if (!v) continue; const p = abs(v); if (p === K) { if (v > 0) kw = i; else kb = i; continue; } if (p > P) big += VAL[p]; const at = SPOT[p][v > 0 ? i : i ^ 56]; s += v > 0 ? VAL[p] + at : -VAL[p] - at; if (p === P) { const y = v > 0 ? 6 - (i >> 3) : (i >> 3) - 1; if (big < 3000) s += sign(side(v)) * y * y; } }
  if (big < 2700) { s += KEND[kw] - KEND[kb]; if (abs(s) > 300) { const lost = s > 0 ? kb : kw, near = Math.max(abs(kw % 8 - kb % 8), abs((kw >> 3) - (kb >> 3))); s += (s > 0 ? 1 : -1) * ((24 - KEND[lost]) * 2 + (8 - near) * 5); } } else s += SPOT[K][kw] - SPOT[K][kb ^ 56]; return o.t ? -s : s;
}
const TIME = {}, order = (o, l, best) => { const v = m => m === best ? 1e6 : (o.b[m & 63] ? 10 * VAL[abs(o.b[m & 63])] - VAL[abs(o.b[m >> 6])] + 5000 : 0); return l.map(m => [v(m), m]).sort((a, b) => b[0] - a[0]).map(q => q[1]); };
function calm(o, a, z, C, d) {  // only the takes, until it's quiet
  if ((++C.n & 511) === 0 && C.now() > C.end) throw TIME; const v = worth(o); if (v >= z) return v; if (v > a) a = v; if (!d) return a;
  for (const m of order(o, gen(o, true, false))) { const q = make(o, m); if (!safe(q, o.t)) continue; const w = -calm(q, -z, -a, C, d - 1); if (w >= z) return w; if (w > a) a = w; } return a;
}
function look(o, d, a, z, C, ply) {
  if ((++C.n & 511) === 0 && C.now() > C.end) throw TIME; const chk = !safe(o, o.t); if (d <= 0 && !chk) return calm(o, a, z, C, 6); if (ply > 12) return worth(o);
  const k = key(o), had = C.t.get(k); if (had && had.d >= d && ply) { if (had.f === 0 || (had.f > 0 && had.v >= z) || (had.f < 0 && had.v <= a)) return had.v; }
  let best = -1e9, pick = 0, n = 0; const a0 = a; for (const m of order(o, gen(o, false, false), had && had.m)) { const q = make(o, m); if (!safe(q, o.t)) continue; n++; const v = -look(q, d - 1, -z, -a, C, ply + 1); if (v > best) { best = v; pick = m; } if (v > a) a = v; if (a >= z) break; }
  if (!n) return chk ? -100000 + ply : 0; if (C.t.size < 60000) C.t.set(k, { d, v: best, m: pick, f: best >= z ? 1 : best <= a0 ? -1 : 0 }); return best;
}
// level 1 looks at its own move and sometimes daydreams, 2 looks at your answer, 3 looks as far as it can in ms
export function ponder(g, level = 2, ms = 700, r = Math.random) {
  const now = () => performance.now(), C = { n: 0, t: new Map(), now, end: now() + (level > 2 ? ms : 3000) }, l = legal(g); if (l.length === 1) return l[0]; if (level === 1 && r() < .22) return l[Math.floor(r() * l.length)];
  const play = l.filter(m => { const u = parts(g, m).up; return !u || u === Q; }), again = new Map(); for (const k of g.seen || []) again.set(k, (again.get(k) || 0) + 1); let list = play.map(m => ({ m, o: make(g, m), v: 0 })), done = list[0]; const fuzz = [0, 70, 24, 6][level]; for (const q of list) { q.z = r() * fuzz; q.rep = again.get(key(q.o)) || 0; }
  for (let d = 0; d < [0, 1, 2, 12][level]; d++) {
    try { let a = -1e9; for (const q of list) { q.w = -look(q.o, d, -1e9, -(a - fuzz), C, 1); if (q.rep) q.w = Math.min(q.w, q.w > 150 ? 0 : q.w); q.v2 = q.w + q.z; if (q.w > a) a = q.w; } } catch (e) { if (e !== TIME) throw e; break; }
    for (const q of list) q.v = q.v2; list.sort((a, b) => b.v - a.v); done = list[0]; if (done.w > 90000) break;
  } return done.m;
}
// ---- the pieces, drawn on a grid of 12 ----
const ART = [null,
  ["............", "............", "....####....", "...######...", "...######...", "....####....", "...######...", "....####....", "....####....", "...######...", "..########..", "............"],
  ["............", "....#.##....", "...#######..", "..#########.", ".####.#####.", ".##########.", "..##.######.", "....######..", "...######...", "..########..", "..########..", "............"],
  [".....##.....", "....####....", "...###.##...", "..###..###..", "..##..####..", "..########..", "...######...", "....####....", "...######...", "..########..", ".##########.", "............"],
  ["............", "..##.##.##..", "..########..", "..########..", "...######...", "...######...", "...######...", "...######...", "..########..", ".##########.", ".##########.", "............"],
  ["#....##....#", "##...##...##", "##..####..##", "###.####.###", "############", ".##########.", "..########..", "..########..", "...######...", "..########..", ".##########.", "............"],
  [".....##.....", "...######...", ".....##.....", ".####..####.", "#####..#####", "############", "############", ".##########.", "..########..", "..########..", ".##########.", "............"]];
const PATHS = ART.map(a => a && a.map((row, y) => [...row.matchAll(/#+/g)].map(q => `M${q.index} ${y}h${q[0].length}v1h-${q[0].length}z`).join("")).join(""));
export const NAMES = ["", "pawn", "knight", "bishop", "rook", "queen", "king"];
export const piece = v => `<svg viewBox="-1 -1 14 14" aria-hidden="true" class="${v > 0 ? "pw" : "pb"}"><path d="${PATHS[abs(v)]}"/><path class="in" d="${PATHS[abs(v)]}"/>${abs(v) === Q ? `<path class="gd" d="M2 6h8v1h-8zM0 0h1v1h-1zM5 0h2v1h-2zM11 0h1v1h-1z"/>` : ""}</svg>`;
export const square = s => "abcdefgh"[s % 8] + (8 - (s >> 3));
