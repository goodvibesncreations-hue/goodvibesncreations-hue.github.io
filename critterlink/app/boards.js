// More games for the house and the yard: checkers, mancala and darts. The rules, and somebody to play against.
// They work like the others in rules.js: moves so far are a string, the first to go is 0, and a turn can be more than one move.
const A64 = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";
// ---- checkers. 1 a piece, 2 a king, below nought for the second player. The first plays up the board. ----
// You have to jump if you can, and keep jumping. A piece that's just been crowned stops there.
const DIAG = [[-1, -1], [1, -1], [-1, 1], [1, 1]];
function steps(b, s, jump) {  // where the piece on s can go: from * 64 + to
  const v = b[s], me = v > 0 ? 1 : -1, x = s % 8, y = s >> 3, l = []; for (const [dx, dy] of DIAG) { if (Math.abs(v) === 1 && dy !== -me) continue; const X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X > 7 || Y > 7) continue; const u = b[Y * 8 + X];
    if (!jump) { if (!u) l.push(s * 64 + Y * 8 + X); continue; } const X2 = X + dx, Y2 = Y + dy; if (u * me < 0 && X2 >= 0 && Y2 >= 0 && X2 < 8 && Y2 < 8 && !b[Y2 * 8 + X2]) l.push(s * 64 + Y2 * 8 + X2); } return l;
}
function all(b, t) { const me = t ? -1 : 1; let j = [], w = []; for (let s = 0; s < 64; s++) if (b[s] * me > 0) { j.push(...steps(b, s, true)); if (!j.length) w.push(...steps(b, s, false)); } return j.length ? { l: j, jump: true } : { l: w, jump: false }; }
export const CHECKERS = {
  n: "Checkers", most: 240, size: 2,
  start() { return this.from(Array.from({ length: 64 }, (_, i) => (i % 8 + (i >> 3)) % 2 ? i < 24 ? -1 : i > 39 ? 1 : 0 : 0)); },
  from: (b, t = 0) => ({ b, t, n: 0, half: 0, go: -1, over: false, win: -1, ...all(b, t) }),
  moves: g => g.over ? [] : g.l,
  play(g, m) {
    const f = m >> 6, to = m & 63, b = g.b.slice(), v = b[f], hop = Math.abs(to - f) > 9, mid = (f + to) / 2; b[f] = 0; b[to] = v; if (hop) b[mid] = 0; const crown = Math.abs(v) === 1 && (to >> 3) === (v > 0 ? 0 : 7); if (crown) b[to] = v * 2;
    const o = { b, t: g.t, n: g.n + 1, half: hop || Math.abs(v) === 1 ? 0 : g.half + 1, go: -1, over: false, win: -1, from: f, last: to, took: hop ? mid : -1, crown };
    if (hop && !crown) { const more = steps(b, to, true); if (more.length && o.n < this.most) return { ...o, go: to, l: more, jump: true, pass: 1 }; }
    o.t = 1 - g.t; Object.assign(o, all(b, o.t)); if (!o.l.length) { o.over = true; o.win = g.t; } else if (o.half >= 60 || o.n >= this.most) o.over = true; return o;
  },
  count: g => [g.b.filter(v => v > 0).length, g.b.filter(v => v < 0).length],
  code: m => A64[m >> 6] + A64[m & 63], read: c => { const f = A64.indexOf(c[0]), t = A64.indexOf(c[1]); return c.length === 2 && f >= 0 && t >= 0 ? f * 64 + t : -1; },
  worth(g) { let s = 0, a = 0, z = 0; for (let i = 0; i < 64; i++) { const v = g.b[i]; if (!v) continue; const y = i >> 3, x = i % 8, mid = x > 1 && x < 6 ? 3 : 0; if (v > 0) { a++; s += v === 2 ? 170 + mid * 2 : 100 + (7 - y) * 3 + mid + (y === 7 ? 8 : 0); } else { z++; s -= v === -2 ? 170 + mid * 2 : 100 + y * 3 + mid + (y === 0 ? 8 : 0); } } return s + (a - z) * 60 / (a + z) * 4; },
  deep: [0, 1, 3, 14], fuzz: [0, 90, 18, 4],
};
// ---- mancala (the kalah way). 0 to 5 are the first player's cups and 6 their store; 7 to 12 the second's, and 13. ----
export const MANCALA = {
  n: "Mancala", most: 200,
  start: () => ({ b: [4, 4, 4, 4, 4, 4, 0, 4, 4, 4, 4, 4, 4, 0], t: 0, n: 0, over: false, win: -1, sown: [], got: 0 }),
  moves: g => g.over ? [] : [0, 1, 2, 3, 4, 5].filter(i => g.b[i + 7 * g.t]),
  play(g, x) {
    const b = g.b.slice(), t = g.t, home = 6 + 7 * t, theirs = 13 - 7 * t, sown = []; let i = x + 7 * t, k = b[i], got = 0; b[i] = 0; while (k) { i = (i + 1) % 14; if (i === theirs) continue; b[i]++; k--; sown.push(i); }
    if (i !== home && i >= 7 * t && i < home && b[i] === 1 && b[12 - i]) { got = b[12 - i] + 1; b[home] += got; b[i] = b[12 - i] = 0; }  // (the last one in an empty cup of your own takes what's across from it)
    const o = { b, t: i === home ? t : 1 - t, n: g.n + 1, over: false, win: -1, from: x + 7 * t, sown, got, pass: i === home ? 1 : 0 }, sum = a => b.slice(a, a + 6).reduce((p, q) => p + q, 0), p = sum(0), q = sum(7);
    if (!p || !q || o.n >= this.most) { b[6] += p; b[13] += q; for (let j = 0; j < 13; j++) if (j !== 6) b[j] = 0; o.over = true; o.pass = 0; o.win = b[6] > b[13] ? 0 : b[13] > b[6] ? 1 : -1; } return o;
  },
  count: g => [g.b[6], g.b[13]], code: x => String(x), read: c => /^[0-5]$/.test(c) ? +c : -1,
  worth: g => (g.b[6] - g.b[13]) * 10 + (g.b.slice(0, 6).reduce((a, q) => a + q, 0) - g.b.slice(7, 13).reduce((a, q) => a + q, 0)) * 2, deep: [0, 1, 3, 16], fuzz: [0, 60, 14, 2],
};
// Looks ahead, a step deeper each time, until it's deep enough or out of time. 1 easy, 2 medium, 3 hard
const LATE = {};
function look(D, g, d, a, z, C) {  // for the first player
  if ((++C.n & 255) === 0 && performance.now() > C.end) throw LATE; if (g.over) return g.win < 0 ? 0 : (g.win ? -1 : 1) * (100000 - g.n); if (d <= 0 && !(g.jump && C.n < 4e5)) return D.worth(g);
  const up = !g.t; let best = up ? -1e9 : 1e9; for (const m of D.moves(g)) { const o = D.play(g, m), v = look(D, o, o.t === g.t ? d : d - 1, a, z, C); if (up) { if (v > best) best = v; if (v > a) a = v; } else { if (v < best) best = v; if (v < z) z = v; } if (a >= z) break; } return best;
}
export function plan(D, g, level = 2, ms = 450, r = Math.random) {
  const l = D.moves(g); if (l.length === 1) return l[0]; if (level === 1 && r() < .2) return l[Math.floor(r() * l.length)]; const C = { n: 0, end: performance.now() + ms }, s = g.t ? -1 : 1; let list = l.map(m => { const o = D.play(g, m); return { m, o, z: r() * D.fuzz[level] }; });
  for (let d = 0; d < D.deep[level]; d++) { try { for (const q of list) q.w = s * look(D, q.o, d, -1e9, 1e9, C); } catch (e) { if (e !== LATE) throw e; break; } for (const q of list) q.v = q.w + q.z; list.sort((a, b) => b.v - a.v); if (Math.abs(list[0].w) > 90000) break; } return list[0].m;
}
// ---- darts: from 301 down to nothing, exactly. Go past it and the turn's lost. A dart is 0 a miss, 1 to 20, 21 to 40 a double, 41 to 60 a treble, 61 the 25 and 62 the bull. ----
export const RING = [20, 1, 18, 4, 13, 6, 10, 15, 2, 17, 3, 19, 7, 16, 8, 11, 14, 9, 12, 5], WIRE = { bull: .055, ring: .125, t0: .55, t1: .64, d0: .91, d1: 1 };  // (a little fatter than a real one, for a phone)
export const points = c => !c ? 0 : c < 61 ? ((c - 1) % 20 + 1) * Math.ceil(c / 20) : c === 61 ? 25 : 50;
export const called = c => !c ? "a miss" : c < 61 ? ["", "double ", "treble "][Math.ceil(c / 20) - 1] + ((c - 1) % 20 + 1) : c === 61 ? "25" : "the bull";
export function lands(x, y) {  // the middle is 0, 0 and the outside of the doubles is 1 away; y is down
  const d = Math.hypot(x, y); if (d <= WIRE.bull) return 62; if (d <= WIRE.ring) return 61; if (d > WIRE.d1) return 0; const n = RING[Math.floor(((Math.atan2(x, -y) / (Math.PI * 2) + 1) * 20 + .5) % 20)]; return n + (d > WIRE.t0 && d <= WIRE.t1 ? 40 : d > WIRE.d0 ? 20 : 0);
}
export function middle(c) {  // the middle of where that is
  if (!c) return [.8, 1.0]; if (c === 62) return [0, 0]; if (c === 61) return [.09, 0]; const a = RING.indexOf((c - 1) % 20 + 1) * Math.PI / 10, m = Math.ceil(c / 20), d = m === 1 ? .78 : m === 2 ? (WIRE.d0 + WIRE.d1) / 2 : (WIRE.t0 + WIRE.t1) / 2; return [Math.sin(a) * d, -Math.cos(a) * d];
}
export const DARTS = {
  n: "Darts", most: 240, from: 301,
  start: () => ({ left: [301, 301], was: 301, t: 0, n: 0, dt: [], prev: [], by: 0, over: false, win: -1 }),
  moves: g => g.over ? [] : THROWS,
  play(g, c) {
    const left = g.left.slice(), t = g.t, o = { left, was: g.was, t, n: g.n + 1, dt: [...g.dt, c], prev: g.prev, by: g.by, over: false, win: -1, bust: 0 }; left[t] -= points(c); if (left[t] < 0) { left[t] = g.was; o.bust = 1; }
    if (!left[t]) { o.over = true; o.win = t; } if (o.over || o.bust || o.dt.length > 2) { o.prev = o.dt; o.by = t; o.dt = []; if (!o.over) { o.t = 1 - t; o.was = left[1 - t]; } } else o.pass = 1;
    if (!o.over && o.n >= this.most) { o.over = true; o.win = left[0] < left[1] ? 0 : left[1] < left[0] ? 1 : -1; } return o;
  },
  count: g => g.left, code: c => A64[c], read: c => { const v = A64.indexOf(c); return v > 62 ? -1 : v; },
};
const THROWS = Array.from({ length: 63 }, (_, i) => i);
const bell = r => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(Math.PI * 2 * r());
export function aimFor(left, level) {  // what to go for
  if (level === 1) return left <= 20 ? left : left === 25 ? 61 : left === 50 ? 62 : left < 40 ? left - 20 : 20; if (left <= 20) return left; if (left <= 40 && left % 2 === 0) return 20 + left / 2; if (left === 50) return 62; if (left === 25) return 61; if (left <= 60 && left % 3 === 0) return 40 + left / 3; return left <= 40 ? left - 20 : left < 61 ? 20 : level === 2 && left < 80 ? 20 : 60;
}
export function toss(g, level = 2, r = Math.random) { const [x, y] = middle(aimFor(g.left[g.t], level)), s = [0, .24, .13, .06][level]; return [x + bell(r) * s, y + bell(r) * s]; }  // where a critter's dart lands
