// Pool and mini golf. Only the shots are sent between phones, and each phone rolls the balls itself, so the sums have to
// come out the same everywhere: plus, minus, times, divide and square roots only. No sines, no hypot, no clock.
const A64 = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_", at = c => A64.indexOf(c), root = Math.sqrt, abs = Math.abs, DT = 1 / 240;
// A direction is one of 4096, round the edge of a square
export function way(a) { const s = a >> 10, k = (a & 1023) - 512, x = [k, 512, -k, -512][s], y = [-512, k, 512, -k][s], d = root(x * x + y * y); return [x / d, y / d]; }
export function toWay(x, y) { const X = abs(x), Y = abs(y); if (!X && !Y) return 512; const f = v => Math.max(0, Math.min(1023, Math.round(v * 512) + 512)); return Y >= X ? y < 0 ? f(x / Y) : 2048 + f(-x / Y) : x > 0 ? 1024 + f(y / X) : 3072 + f(-y / X); }
const nudge = ([x, y], e) => [x - y * e, y + x * e], bell = r => root(-2 * Math.log(1 - r())) * Math.cos(Math.PI * 2 * r());

// ---- pool: a table 100 by 200, you at the bottom. Ball 0 is the white, 1 to 7 plain, 8 the black, 9 to 15 striped ----
export const R = 3, POCKETS = [[0, 0, 6.4], [100, 0, 6.4], [-1.5, 100, 5.8], [101.5, 100, 5.8], [0, 200, 6.4], [100, 200, 6.4]], SPOT = [50, 150];
const RACK = [1, 9, 2, 10, 8, 3, 11, 4, 12, 5, 13, 6, 14, 7, 15], hx = v => 3 + v * 94 / 63, hy = v => 3 + v * 194 / 63;
const speed = p => { const q = (p + 1) / 64; return 25 + 435 * q * (.4 + .6 * q); };
const gate = (y, len) => y < 7.6 || y > len - 7.6 || (len > 150 && abs(y - 100) < 5.9);
// Rolls until everything's still. b: [[x, y] or null]. Gives back where they end, what dropped in order, and the first ball hit
export function roll(b0, dx, dy, v, film) {
  const n = b0.length, x = [], y = [], vx = Array(n).fill(0), vy = Array(n).fill(0), on = [], fell = []; let first = -1, knocks = 0; for (let i = 0; i < n; i++) { on.push(!!b0[i]); x.push(b0[i] ? b0[i][0] : 0); y.push(b0[i] ? b0[i][1] : 0); } vx[0] = dx * v; vy[0] = dy * v;
  for (let s = 0; s < 3600; s++) {
    let moving = false;
    for (let i = 0; i < n; i++) if (on[i] && (vx[i] || vy[i])) {
      const w = root(vx[i] * vx[i] + vy[i] * vy[i]), u = w - (50 + .35 * w) * DT; if (u <= 1) { vx[i] = vy[i] = 0; continue; } moving = true; vx[i] *= u / w; vy[i] *= u / w; x[i] += vx[i] * DT; y[i] += vy[i] * DT;
      if (x[i] < R && !gate(y[i], 200)) { x[i] = R; if (vx[i] < 0) { vx[i] *= -.78; knocks++; } } else if (x[i] > 100 - R && !gate(y[i], 200)) { x[i] = 100 - R; if (vx[i] > 0) { vx[i] *= -.78; knocks++; } }
      if (y[i] < R && !gate(x[i], 100)) { y[i] = R; if (vy[i] < 0) { vy[i] *= -.78; knocks++; } } else if (y[i] > 200 - R && !gate(x[i], 100)) { y[i] = 200 - R; if (vy[i] > 0) { vy[i] *= -.78; knocks++; } }
      let drop = x[i] < -3 || x[i] > 103 || y[i] < -3 || y[i] > 203; for (const [px, py, pr] of POCKETS) { const a = x[i] - px, c = y[i] - py; if (a * a + c * c < pr * pr) drop = true; } if (drop) { on[i] = false; vx[i] = vy[i] = 0; fell.push(i); if (film) film.drops.push([s, i]); }
    }
    for (let i = 0; i < n; i++) if (on[i]) for (let j = i + 1; j < n; j++) if (on[j] && (vx[i] || vy[i] || vx[j] || vy[j])) {
      const a = x[j] - x[i], c = y[j] - y[i], q = a * a + c * c; if (q >= 4 * R * R || !q) continue; const d = root(q), nx = a / d, ny = c / d, deep = (2 * R - d) / 2; x[i] -= nx * deep; y[i] -= ny * deep; x[j] += nx * deep; y[j] += ny * deep;
      const w = (vx[i] - vx[j]) * nx + (vy[i] - vy[j]) * ny; if (w <= 0) continue; const k = w * .98; vx[i] -= k * nx; vy[i] -= k * ny; vx[j] += k * nx; vy[j] += k * ny; if (!i && first < 0) first = j; if (film) film.hits.push([s, w]);
    }
    if (film && s % 4 === 0) film.f.push(x.map((q, i) => on[i] ? [q, y[i]] : null)); if (!moving) break;
  }
  return { b: x.map((q, i) => on[i] ? [q, y[i]] : null), fell, first, knocks };
}
export const film = () => ({ f: [], drops: [], hits: [] });
const free = (b, x, y, skip = 0) => b.every((q, i) => i === skip || !q || (q[0] - x) * (q[0] - x) + (q[1] - y) * (q[1] - y) >= 4 * R * R + .01), split = x => ({ a: Math.floor(x / 262144), p: Math.floor(x / 4096) % 64, h: Math.floor(x / 64) % 64, k: x % 64 });
const group = i => i === 8 ? 8 : i < 8 ? 0 : 1, left = (b, g) => b.reduce((n, q, i) => n + (q && i && group(i) === g ? 1 : 0), 0);
export const POOL = {
  n: "Pool", most: 150, size: 5, home: 1,
  start() { const b = [SPOT.slice()]; let k = 0; for (let r = 0; r < 5; r++) for (let i = 0; i <= r; i++) b[RACK[k++]] = [50 + (i - r / 2) * (2 * R + .04), 56 - r * 5.24]; return { b, t: 0, n: 0, g: [-1, -1], hand: 0, over: false, win: -1, foul: "", fell: [] }; },
  shot: (a, p, h = 0, k = 0) => ((a * 64 + p) * 64 + h) * 64 + k,
  parts: split, white: (g, x) => { const q = split(x); return g.hand ? [hx(q.h), hy(q.k)] : g.b[0]; }, put: (h, k) => [hx(h), hy(k)], near: (x, y) => [Math.max(0, Math.min(63, Math.round((x - 3) * 63 / 94))), Math.max(0, Math.min(63, Math.round((y - 3) * 63 / 194)))],
  open(g, h, k) { const x = hx(h), y = hy(k); return free(g.b, x, y) && POCKETS.every(([a, c, r]) => (a - x) * (a - x) + (c - y) * (c - y) > (r + 1.5) * (r + 1.5)); },
  ok(g, x) { if (g.over || !Number.isInteger(x) || x < 0 || x >= 1073741824) return false; const q = split(x); return g.hand ? this.open(g, q.h, q.k) : !q.h && !q.k; },
  moves: () => [], code: x => { const q = split(x); return A64[q.a >> 6] + A64[q.a & 63] + A64[q.p] + A64[q.h] + A64[q.k]; }, read: c => { if (c.length !== 5) return -1; let v = 0; for (const q of c) { const i = at(q); if (i < 0) return -1; v = v * 64 + i; } return v; },
  // what somebody's after: -1 anything but the black, 0 plain, 1 striped, 8 the black
  after: (g, t = g.t) => g.g[t] < 0 ? -1 : left(g.b, g.g[t]) ? g.g[t] : 8, left: (g, t) => g.g[t] < 0 ? 7 : left(g.b, g.g[t]),
  play(g, x, m) {
    const q = split(x), [dx, dy] = way(q.a), b0 = g.b.slice(); b0[0] = this.white(g, x); const r = roll(b0, dx, dy, speed(q.p), m), t = g.t, want = this.after(g), brk = !g.n, o = { b: r.b, t, n: g.n + 1, g: g.g, hand: 0, over: false, win: -1, foul: "", fell: r.fell, brk, x };
    if (r.fell.includes(0)) o.foul = "in"; else if (r.first < 0) o.foul = "none"; else if (want === -1 ? r.first === 8 : group(r.first) !== want) o.foul = "wrong";
    if (r.fell.includes(8)) { if (brk) { let y = 50; while (!free(r.b, 50, y, 8)) y += y < 50 || y > 188 ? -1 : 1; o.b[8] = [50, y]; } else { o.over = true; o.win = want === 8 && !o.foul ? t : 1 - t; o.black = want === 8 && !o.foul ? "won" : o.foul ? "foul" : "early"; return o; } }
    const mine = r.fell.filter(i => i && i !== 8); let again = false; if (mine.length && !o.foul) { if (want === -1) { again = true; if (!brk) { const k = group(mine[0]); o.g = t ? [1 - k, k] : [k, 1 - k]; o.new = 1; } } else again = mine.some(i => group(i) === want); }
    if (o.foul) { o.hand = 1; if (!o.b[0]) o.b[0] = null; } if (again) o.pass = 1; else o.t = 1 - t; if (o.n >= this.most) { const [p, q] = [0, 1].map(k => o.g[k] < 0 ? 7 : left(o.b, o.g[k])); o.over = true; o.win = p < q ? 0 : q < p ? 1 : -1; } return o;
  },
};
const clear = (b, x0, y0, x1, y1, skip) => { const dx = x1 - x0, dy = y1 - y0, d = dx * dx + dy * dy || 1; return b.every((q, i) => { if (!q || skip.includes(i)) return true; const u = Math.max(0, Math.min(1, ((q[0] - x0) * dx + (q[1] - y0) * dy) / d)), a = q[0] - x0 - u * dx, c = q[1] - y0 - u * dy; return a * a + c * c > 4 * R * R * .97; }); };
export function cue(g, level = 2, r = Math.random) {  // a critter's shot
  const want = POOL.after(g), list = []; if (!g.n) { const [x, y] = nudge([0, -1], (r() - .5) * .03); return POOL.shot(toWay(x, y), 58 + Math.floor(r() * 6)); }
  const goals = g.b.map((q, i) => q && i && (want === -1 ? i !== 8 : group(i) === want) ? i : 0).filter(Boolean);
  for (const i of goals) for (const [px, py] of POCKETS) {
    const [tx, ty] = g.b[i], ax = px < 0 ? 0 : px > 100 ? 100 : px, a = ax - tx, c = py - ty, d = root(a * a + c * c) || 1, ux = a / d, uy = c / d, gx = tx - ux * 2 * R, gy = ty - uy * 2 * R; if (gx < R || gx > 100 - R || gy < R || gy > 200 - R || (py === 100 && abs(ux) < .5) || !clear(g.b, tx, ty, ax - ux * 4, py - uy * 4, [0, i])) continue;
    const from = []; if (g.hand) for (const l of [24, 45, 70]) { const [h, k] = POOL.near(gx - ux * l, gy - uy * l); if (POOL.open(g, h, k)) from.push([hx(h), hy(k), h, k]); } if (!g.hand) from.push([...g.b[0], 0, 0]);
    for (const [wx, wy, h, k] of from) { const e = gx - wx, f = gy - wy, l = root(e * e + f * f) || 1, cut = (e * ux + f * uy) / l; if (cut < .25 || !clear(g.b, wx, wy, gx, gy, [0, i])) continue; list.push({ s: cut * cut / (40 + l * .6 + d), e: e / l, f: f / l, h, k, d: d / cut + l * .5 }); }
  }
  list.sort((a, b) => b.s - a.s); let best = null; const look = (e, f, p, h, k) => { const x = POOL.shot(toWay(e, f), Math.max(4, Math.min(63, p)), h, k); if (!POOL.ok(g, x)) return; const o = POOL.play(g, x), v = o.over ? (o.win === g.t ? 1000 : -1000) : (o.pass ? 100 + 10 * o.fell.length : 0) - (o.foul ? 60 : 0) + (o.pass ? 0 : r() * 8); if (!best || v > best.v) best = { v, e, f, p, h, k }; };
  for (const q of list.slice(0, [0, 3, 6, 10][level])) for (const m of [.8, 1.15]) look(q.e, q.f, Math.round(14 + q.d * .24 * m), q.h, q.k);
  if (!best || best.v < 90) for (let i = 0; i < [0, 8, 24, 50][level]; i++) { let h = 0, k = 0; if (g.hand) { [h, k] = [Math.floor(r() * 64), Math.floor(r() * 64)]; if (!POOL.open(g, h, k)) continue; } const [wx, wy] = g.hand ? [hx(h), hy(k)] : g.b[0], q = g.b[goals[Math.floor(r() * goals.length)]], bank = i % 3 === 2 ? r() < .5 ? [-q[0], q[1]] : [200 - q[0], q[1]] : q; look(bank[0] - wx + (r() - .5) * 8, bank[1] - wy + (r() - .5) * 8, 22 + Math.floor(r() * 26), h, k); }
  if (!best) { for (let i = 0; i < 4096; i++) { const h = i % 64, k = 40 + (i >> 6) % 24; if (POOL.open(g, h, k)) return POOL.shot(512, 20, h, k); } return POOL.shot(512, 20); }
  const [e, f] = nudge([best.e, best.f], bell(r) * [0, .045, .016, .004][level]), l = root(e * e + f * f); return POOL.shot(toWay(e / l, f / l), Math.max(4, Math.min(63, best.p)), best.h, best.k);
}

// ---- mini golf: six holes, each 10 squares by 16. # wall, . grass, : sand, ~ water, < > ^ v downhill that way, T tee, O hole ----
// 1 2 3 4: a wall that fills one corner of the square (top left, top right, bottom left, bottom right)
export const HOLES = [
  { n: "The warm-up", par: 2, m: ["##########", "##......##", "##..O...##", "##......##", "##......##", "##......##", "##.####.##", "##......##", "##......##", "##......##", "##......##", "##......##", "##......##", "##..T...##", "##......##", "##########"] },
  { n: "Round the corner", par: 2, m: ["##########", "#1......2#", "#........#", "#.O......#", "#........#", "######...#", "######...#", "######...#", "######...#", "######...#", "######...#", "######...#", "######.T.#", "######...#", "##########", "##########"] },
  { n: "The windmill", par: 3, m: ["##########", "##......##", "##..O...##", "##......##", "##......##", "####..####", "####..####", "##......##", "##......##", "##......##", "##......##", "##......##", "##......##", "##..T...##", "##......##", "##########"], gate: [40, 60, 72, 14, 2.4] },
  { n: "Over the duck pond", par: 3, m: ["##########", "#1......2#", "#...O....#", "#........#", "#..~~~~..#", "#..~~~~..#", "#..~~~~..#", "#..~~~~..#", "#..~~~~..#", "#........#", "#...::...#", "#...::...#", "#........#", "#...T....#", "#3......4#", "##########"] },
  { n: "Downhill all the way", par: 3, m: ["##########", "#1......2#", "#.T......#", "#........#", "#vvv######", "#vvv######", "#vvv....2#", "#3.......#", "##.....::#", "######vvv#", "######vvv#", "#1....vvv#", "#::......#", "#.O.....4#", "#......4##", "##########"] },
  { n: "The long way home", par: 4, m: ["##########", "#1..##..2#", "#...##...#", "#.O.##...#", "#...##...#", "#...##...#", "#^^^##...#", "#^^^##...#", "#...##:::#", "#...##...#", "#...##...#", "#...##.T.#", "#...##...#", "#........#", "#3..~~..4#", "##########"], gate: [10, 40, 98, 10, 3.2] },
];
export const BALL = 2.2, CUP = 3.7, LIMIT = 7;
const cell = (h, x, y) => { const r = h.m[Math.floor(y / 10)]; return r ? r[Math.floor(x / 10)] || "#" : "#"; }, solid = c => c === "#";
export const find = (h, c) => { for (let y = 0; y < 16; y++) { const x = h.m[y].indexOf(c); if (x >= 0) return [x * 10 + 5, y * 10 + 5]; } return [50, 80]; };
for (const h of HOLES) { const s = []; for (let y = 0; y < 16; y++) for (let x = 0; x < 10; x++) { const c = h.m[y][x], X = x * 10, Y = y * 10; if (c === "1" || c === "4") s.push([X, Y + 10, X + 10, Y]); if (c === "2" || c === "3") s.push([X, Y, X + 10, Y + 10]); if (!solid(c)) continue; for (const [a, b, l] of [[0, -1, [X, Y, X + 10, Y]], [0, 1, [X, Y + 10, X + 10, Y + 10]], [-1, 0, [X, Y, X, Y + 10]], [1, 0, [X + 10, Y, X + 10, Y + 10]]]) { const q = (h.m[y + b] || "")[x + a]; if (q && !solid(q)) s.push(l); } } h.s = s; }
// The gate goes from side to side: [left, right, y, how wide, seconds there and back]. t in seconds
export const gateAt = (h, t) => { const [a, b, y, w, T] = h.gate, u = t / T - Math.floor(t / T), k = u < .5 ? u * 2 : 2 - u * 2; return [a + (b - w - a) * k, y, w]; };
export function putt(h, x, y, dx, dy, v, t0, m) {  // {x, y, in, wet}
  let vx = dx * v, vy = dy * v; const [ox, oy] = find(h, "O"), x0 = x, y0 = y; const wall = (a, b, c, d) => { const ex = c - a, ey = d - b, u = Math.max(0, Math.min(1, ((x - a) * ex + (y - b) * ey) / (ex * ex + ey * ey))), px = x - a - u * ex, py = y - b - u * ey, q = px * px + py * py; if (q >= BALL * BALL || !q) return; const l = root(q), nx = px / l, ny = py / l, w = vx * nx + vy * ny; x += nx * (BALL - l); y += ny * (BALL - l); if (w < 0) { vx -= 1.72 * w * nx; vy -= 1.72 * w * ny; if (m && w < -12) m.hits.push([m.n, -w]); } };
  for (let s = 0; s < 3600; s++) {
    const c = cell(h, x, y), w = root(vx * vx + vy * vy), u = w - (c === ":" ? 190 : 42 + .25 * w) * DT; if (u <= 1.5) break; vx *= u / w; vy *= u / w; if (c === "<") vx -= 34 * DT; if (c === ">") vx += 34 * DT; if (c === "^") vy -= 34 * DT; if (c === "v") vy += 34 * DT;
    x += vx * DT; y += vy * DT; if (m) m.n = s; for (const q of h.s) wall(q[0], q[1], q[2], q[3]); if (h.gate) { const [gx, gy, gw] = gateAt(h, t0 + s * DT); wall(gx, gy, gx + gw, gy); }
    if (m && s % 4 === 0) m.f.push([x, y]); if (cell(h, x, y) === "~") { if (m) m.f.push([x, y]); return { x: x0, y: y0, wet: 1 }; }
    const a = x - ox, b = y - oy, q = a * a + b * b; if (q < CUP * CUP) { if (u < 95 && q < (CUP - .6) * (CUP - .6)) { if (m) m.f.push([ox, oy]); return { x: ox, y: oy, in: 1 }; } vx -= a * 2.2 * DT * 20; vy -= b * 2.2 * DT * 20; }  // (too quick, and it only leans in)
    if (x < 0 || y < 0 || x > 100 || y > 160) return { x: x0, y: y0 };
  } return { x, y };
}
const pace = p => { const q = (p + 1) / 64; return 18 + 280 * q * (.45 + .55 * q); };
export const GOLF = {
  n: "Mini golf", most: 96, size: 4, home: 1,
  start: () => ({ hole: 0, t: 0, n: 0, at: find(HOLES[0], "T"), st: 0, sc: [[], []], over: false, win: -1 }),
  shot: (a, p, c) => (a * 64 + p) * 64 + c, parts: x => ({ a: Math.floor(x / 4096), p: Math.floor(x / 64) % 64, c: x % 64 }), when: (h, c) => h.gate ? c / 64 * h.gate[4] : 0,
  ok: (g, x) => !g.over && Number.isInteger(x) && x >= 0 && x < 16777216, moves: () => [], code: x => A64[Math.floor(x / 262144)] + A64[Math.floor(x / 4096) % 64] + A64[Math.floor(x / 64) % 64] + A64[x % 64], read: c => { if (c.length !== 4) return -1; let v = 0; for (const q of c) { const i = at(q); if (i < 0) return -1; v = v * 64 + i; } return v; },
  play(g, x, m) {
    const h = HOLES[g.hole], q = this.parts(x), [dx, dy] = way(q.a), r = putt(h, g.at[0], g.at[1], dx, dy, pace(q.p), this.when(h, q.c), m), st = g.st + (r.wet ? 2 : 1), o = { hole: g.hole, t: g.t, n: g.n + 1, at: [r.x, r.y], st, sc: g.sc, over: false, win: -1, wet: r.wet || 0, x };
    if (!r.in && st < LIMIT) { o.pass = 1; return o; } o.sc = g.sc.map((l, i) => i === g.t ? [...l, r.in ? st : LIMIT + 1] : l); o.done = [g.t, g.hole, r.in ? st : LIMIT + 1, r.in ? 1 : 0]; o.st = 0; o.t = 1 - g.t; if (g.t) o.hole++;
    if (o.hole >= HOLES.length) { o.hole = HOLES.length - 1; o.over = true; const [a, b] = this.count(o); o.win = a < b ? 0 : b < a ? 1 : -1; return o; } o.at = find(HOLES[o.hole], "T"); return o;
  },
  count: g => g.sc.map(l => l.reduce((a, b) => a + b, 0)),
};
const paths = HOLES.map(h => { const [ox, oy] = find(h, "O"), d = Array(160).fill(999), q = [Math.floor(oy / 10) * 10 + Math.floor(ox / 10)]; d[q[0]] = 0; while (q.length) { const i = q.shift(), x = i % 10, y = (i - x) / 10; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + a, Y = y + b, j = Y * 10 + X, c = (h.m[Y] || "")[X]; if (c && !solid(c) && c !== "~" && d[j] > d[i] + 1) { d[j] = d[i] + 1; q.push(j); } } } return d; });
export function tee(g, level = 2, r = Math.random) {  // a critter's putt: tries some in its head, and picks the one that ends up nearest
  const h = HOLES[g.hole], [x, y] = g.at, [ox, oy] = find(h, "O"); let best = null; for (let i = 0; i < [0, 14, 70, 170][level]; i++) { const a = i % 4 ? Math.floor(r() * 4096) : toWay(ox - x + (r() - .5) * 6, oy - y + (r() - .5) * 6), p = 6 + Math.floor(r() * 56), c = Math.floor(r() * 64), [dx, dy] = way(a), q = putt(h, x, y, dx, dy, pace(p), GOLF.when(h, c)); const e = q.x - ox, f = q.y - oy, v = q.in ? -10 : q.wet ? 900 : paths[g.hole][Math.floor(q.y / 10) * 10 + Math.floor(q.x / 10)] * 10 + root(e * e + f * f) * .3; if (!best || v < best.v) best = { v, a, p, c }; }
  const e = bell(r) * [0, .07, .034, .013][level], [dx, dy] = nudge(way(best.a), e); return GOLF.shot(toWay(dx, dy), Math.max(0, Math.min(63, Math.round(best.p * (1 + bell(r) * [0, .1, .05, .01][level])))), best.c);
}
