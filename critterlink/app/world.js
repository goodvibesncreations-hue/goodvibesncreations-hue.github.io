// The Reach: the world on the phone's screen. A map everybody shares, a walker,
// the critter behind them, things in the brush and people on the roads.
import { FOLK, LANDS, LOOKS, MARO } from "./folk.js";
import { light } from "./scene.js";
import { BERRIES, OUTFITS } from "./jobs.js";
import { AT as CUP, cupTable } from "./cup.js";
import { ROMY, petals, deck, cart } from "./rose.js";
import { HOST, CRATE, fireworks, burst, dress } from "./party.js";
import { FISH, BOOT } from "./story.js";
import { ROOMS, FURN, DOORS, OWN } from "./rooms.js";

const W = 120, H = 96, T = 32;  // tiles, and canvas pixels in a tile (art is drawn at half that: 16)
const NONE = 0, PATH = 1, BRUSH = 2, TREE = 3, WATER = 4, ROCK = 5, BRIDGE = 6, SOLID = 7, BLOOM = 8;
const HOME = [60, 50], HUB = [[60, 83], [19, 66], [22, 22], [60, 13], [99, 24], [101, 70]], GATE = [73, 46];
const hash = (x, y, s = 0) => { let h = Math.imul(x + 374, 668265263) ^ Math.imul(y + 91, 374761393) ^ Math.imul(s + 7, 1274126177); h = Math.imul(h ^ h >>> 13, 1103515245); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
const noise = (x, y, s) => { const a = Math.floor(x), b = Math.floor(y), u = x - a, v = y - b, f = t => t * t * (3 - 2 * t), m = (p, q, t) => p + (q - p) * t; return m(m(hash(a, b, s), hash(a + 1, b, s), f(u)), m(hash(a, b + 1, s), hash(a + 1, b + 1, s), f(u)), f(v)); };
const D = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };

// ---- the map ----
export function makeMap() {
  const m = { w: W, h: H, t: new Uint8Array(W * H), z: new Uint8Array(W * H), builds: [], signs: [], stones: [], folk: [] }, at = (x, y) => y * W + x;
  const hubs = HUB.map(h => Math.hypot(h[0] - HOME[0], h[1] - HOME[1]));
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const jx = x + 9 * (noise(x / 9, y / 9, 1) - .5), jy = y + 9 * (noise(x / 9, y / 9, 2) - .5), dv = Math.hypot(jx - HOME[0], jy - HOME[1]);
    let b = 0, best = dv - 9;
    HUB.forEach((h, i) => { const d = Math.hypot(jx - h[0], jy - h[1]) - (i ? 3 : 0); if (d < best) { best = d; b = i; } });
    const h = HUB[b], cross = (jx - HOME[0]) * (h[1] - HOME[1]) - (jy - HOME[1]) * (h[0] - HOME[0]);
    m.z[at(x, y)] = b * 3 + (dv < hubs[b] - 7 ? 0 : cross > 0 ? 1 : 2);
    const a = noise(x / 5, y / 5, 10), c = noise(x / 4.5, y / 4.5, 20), g = noise(x / 6, y / 6, 30), r = hash(x, y, 3);
    let t = NONE;
    if (b === 0) t = a > .68 ? TREE : c > .58 ? BRUSH : r < .02 ? TREE : r < .13 ? BLOOM : NONE;
    if (b === 1) t = a > .57 ? WATER : c > .56 ? BRUSH : r < .02 ? TREE : r < .1 ? BLOOM : NONE;
    if (b === 2) t = a > .69 ? WATER : c > .58 ? BRUSH : r < .07 ? ROCK : r < .12 ? BLOOM : NONE;
    if (b === 3) t = a > .56 ? TREE : c > .5 ? BRUSH : r < .05 ? TREE : r < .12 ? BLOOM : NONE;
    if (b === 4) t = c > .57 ? BRUSH : r < .02 ? ROCK : r < .1 ? BLOOM : NONE;
    if (b === 5) t = g > .76 ? WATER : a > .62 ? TREE : c > .52 ? BRUSH : r < .04 ? TREE : r < .15 ? BLOOM : NONE;
    m.t[at(x, y)] = t;
  }
  const land = (x, y) => Math.floor(m.z[at(x, y)] / 3);
  for (let y = 4; y < H - 6; y += 6) for (let x = 3 + (y / 6 % 2) * 3; x < W - 6; x += 7)  // the city's blocks
    if (hash(x, y, 40) < .62 && [[0, 0], [3, 0], [0, 2], [3, 2]].every(([a, b]) => land(x + a, y + b) === 4) && Math.hypot(x + 2 - HUB[4 + 1][0], y - HUB[4 + 1][1]) > 7 && land(x + 1, y) === 4) build(x, y, 4, 3, 4);
  function build(x, y, w, h, kind) { m.builds.push({ x, y, w, h, kind, s: Math.floor(hash(x, y, 9) * 1000) }); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) m.t[at(x + i, y + j)] = SOLID; }
  const free = (x, y) => { m.builds = m.builds.filter(b => { if (x < b.x || y < b.y || x >= b.x + b.w || y >= b.y + b.h) return true; for (let j = 0; j < b.h; j++) for (let i = 0; i < b.w; i++) m.t[at(b.x + i, b.y + j)] = NONE; return false; }); };
  const roadAt = (a, b, t, bend) => { const x = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t, l = Math.hypot(b[0] - a[0], b[1] - a[1]), s = Math.sin(t * Math.PI) * Math.sin(t * 7 + bend) * 4; return [x - (b[1] - a[1]) / l * s, y + (b[0] - a[0]) / l * s]; };
  const road = (a, b, bend) => { for (let t = 0; t <= 1; t += .004) { const p = roadAt(a, b, t, bend).map(Math.round); for (const [i, j] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { const x = p[0] + i, y = p[1] + j, k = at(x, y); if (m.t[k] === SOLID) free(x, y); m.t[k] = m.t[k] === WATER || m.t[k] === BRIDGE ? BRIDGE : PATH; } } };
  const clear = (c, r) => { for (let y = c[1] - r; y <= c[1] + r; y++) for (let x = c[0] - r; x <= c[0] + r; x++) if (Math.hypot(x - c[0], y - c[1]) <= r + .3) { if (m.t[at(x, y)] === SOLID) free(x, y); m.t[at(x, y)] = hash(x, y, 5) < .08 ? BLOOM : NONE; } };
  clear(HOME, 9); HUB.forEach(h => clear(h, 4)); clear(GATE, 3);
  const ring = [0, 1, 2, 3, 4, 5, 0];
  HUB.forEach((h, i) => road(HOME, [h[0], h[1] + 1], i));
  for (let i = 0; i < 6; i++) road([HUB[ring[i]][0], HUB[ring[i]][1] + 1], [HUB[ring[i + 1]][0], HUB[ring[i + 1]][1] + 1], i + 3);
  road([62, 50], [GATE[0], GATE[1] + 1], 2);
  [[51, 44], [65, 43], [50, 53], [66, 54]].forEach(([x, y], i) => { free(x, y); build(x, y, 4, 3, 10 + i); });
  if ([...Array(12).keys()].every(i => [NONE, BLOOM, TREE, BRUSH].includes(m.t[at(61 + i % 4, 42 + (i >> 2))]))) build(61, 42, 4, 3, 14);  // The Long Odds
  for (const b of m.builds) if (b.kind >= 10) for (const i of [1, 2]) m.t[at(b.x + i, b.y + b.h)] = PATH;
  for (let y = 48; y <= 52; y++) for (let x = 57; x <= 63; x++) if (m.t[at(x, y)] !== SOLID) m.t[at(x, y)] = PATH;
  m.fire = [60, 50]; m.t[at(60, 50)] = SOLID;
  HUB.forEach((h, i) => { m.t[at(h[0], h[1] - 1)] = SOLID; m.stones.push({ x: h[0], y: h[1] - 1, land: i }); });
  m.t[at(...GATE)] = m.t[at(GATE[0] + 1, GATE[1])] = SOLID; m.gate = GATE;
  // people: beside the road, never on it
  for (const f of FOLK) {
    let x, y;
    if (f.keeper !== undefined) { x = HUB[f.keeper][0] + 1; y = HUB[f.keeper][1]; }
    else {
      const h = HUB[f.at[0]], p = roadAt(HOME, [h[0], h[1] + 1], f.at[1], f.at[0]).map(Math.round); let best = 99;
      for (let j = -5; j <= 5; j++) for (let i = -5; i <= 5; i++) {
        const k = at(p[0] + i, p[1] + j), d = Math.abs(i) + Math.abs(j) + (Math.sign(i) === Math.sign(f.at[2]) ? 0 : 1);
        if (m.t[k] !== PATH && m.t[k] !== WATER && m.t[k] !== SOLID && m.t[k] !== BRIDGE && d < best && [[0, 1], [0, -1], [1, 0], [-1, 0]].some(([a, b]) => m.t[at(p[0] + i + a, p[1] + j + b)] === PATH)) { best = d; x = p[0] + i; y = p[1] + j; }
      }
    }
    for (const [i, j] of [[-1, 0], [0, 0], [1, 0], [-1, 1], [0, 1], [1, 1], [0, 2]]) if ([TREE, ROCK].includes(m.t[at(x + i, y + j)]) || !(i || j)) m.t[at(x + i, y + j)] = NONE;  // (nobody hides behind a tree)
    m.folk.push({ ...f, x, y, d: "down" });
  }
  m.folk.push({ ...MARO, x: 61, y: 49, d: "down" });
  HUB.forEach((h, i) => { const p = roadAt(HOME, [h[0], h[1] + 1], .24, i).map(Math.round); for (const [a, b] of [[2, 0], [-1, 0], [0, 2], [0, -1], [3, 0], [-2, 0], [0, 3], [0, -2]]) { const x = p[0] + a, y = p[1] + b; if (![PATH, SOLID, BRIDGE].includes(m.t[at(x, y)]) && !m.folk.some(f => f.x === x && f.y === y)) { m.t[at(x, y)] = SOLID; m.signs.push({ x, y, land: i }); break; } } });
  edge(m); reach(m, 60, 52);
  stock(m); ponds(m); reach(m, 60, 52);
  return m;
}
function edge(m) { for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++) if (x < 2 || y < 2 || x > m.w - 3 || y > m.h - 3) m.t[y * m.w + x] = m.far ? WATER : Math.floor(m.z[y * m.w + x] / 3) === 1 ? WATER : [2, 4].includes(Math.floor(m.z[y * m.w + x] / 3)) ? ROCK : TREE; }
export const blocked = t => t === TREE || t === WATER || t === ROCK || t === SOLID;
function reach(m, x, y) {  // brush nobody can get to becomes something solid
  const seen = new Uint8Array(m.w * m.h), q = [y * m.w + x]; seen[q[0]] = 1;
  while (q.length) { const k = q.pop(); for (const d of [1, -1, m.w, -m.w]) { const n = k + d; if (!seen[n] && !blocked(m.t[n])) { seen[n] = 1; q.push(n); } } }
  m.reach = seen;
  for (let k = 0; k < seen.length; k++) if (!seen[k] && !blocked(m.t[k])) m.t[k] = [2, 4].includes(Math.floor(m.z[k] / 3)) ? ROCK : TREE;
}
// Ponds, where a land hasn't any water of its own: 3 each, with open ground all the way round, so they never cut anything off.
function ponds(m) {
  for (const land of [0, 3]) {
    const all = [];
    for (let y = 5; y < m.h - 6; y++) for (let x = 5; x < m.w - 6; x++) {
      if (Math.floor(m.z[y * m.w + x] / 3) !== land || Math.hypot(x - HOME[0], y - HOME[1]) < 10) continue;
      let ok = true, way = false;
      for (let j = -2; j <= 2 && ok; j++) for (let i = -3; i <= 3 && ok; i++) { const k = (y + j) * m.w + x + i; ok = [NONE, BRUSH, BLOOM, TREE].includes(m.t[k]); if (m.reach[k] && (Math.abs(j) === 2 || Math.abs(i) === 3)) way = true; }
      ok = ok && way;
      if (ok && ![...m.folk, ...m.things, ...m.spots, ...m.signs].some(q => Math.max(Math.abs(q.x - x), Math.abs(q.y - y)) < 4)) all.push([x, y, hash(x, y, 97)]);
    }
    const got = [];
    for (const [x, y] of all.sort((a, b) => a[2] - b[2])) if (got.length < 3 && got.every(g => Math.hypot(g[0] - x, g[1] - y) > 9)) { got.push([x, y]); for (let j = -1; j <= 1; j++) for (let i = -2; i <= 2; i++) if (!(j && Math.abs(i) === 2)) m.t[(y + j) * m.w + x + i] = WATER; for (let j = -2; j <= 2; j++) for (let i = -3; i <= 3; i++) { const k = (y + j) * m.w + x + i; if (m.t[k] === TREE) m.t[k] = NONE; } }
    m.ponds = [...(m.ponds || []), ...got];
  }
}
// Bushes, chests and spots for lost things, off the roads. The same for everybody.
function stock(m) {
  m.things = []; m.spots = [];
  const near = new Uint8Array(m.w * m.h);  // how far from a road, up to 6
  for (let d = 1; d <= 6; d++) for (let y = 1; y < m.h - 1; y++) for (let x = 1; x < m.w - 1; x++) { const k = y * m.w + x; if (near[k] || m.t[k] === PATH || m.t[k] === BRIDGE) continue; for (const n of [1, -1, m.w, -m.w]) if (d === 1 ? m.t[k + n] === PATH || m.t[k + n] === BRIDGE : near[k + n] === d - 1) near[k] = d; }
  const taken = [...m.folk, ...m.stones, ...m.signs, { x: m.gate[0], y: m.gate[1] }, { x: 60, y: 50 }];
  for (const land of m.far ? [6] : [0, 1, 2, 3, 4, 5]) {
    const all = [];
    for (let y = 3; y < m.h - 3; y++) for (let x = 3; x < m.w - 3; x++) {
      const k = y * m.w + x;
      if (!m.reach[k] || (m.t[k] !== NONE && m.t[k] !== BLOOM) || Math.floor(m.z[k] / 3) !== land || (!m.far && Math.hypot(x - HOME[0], y - HOME[1]) < 11)) continue;
      let open = 0; for (const j of [-1, 0, 1]) for (const i of [-1, 0, 1]) if (!blocked(m.t[k + i + j * m.w])) open++;
      if (open === 9) all.push({ x, y, far: near[k] || 7, h: hash(x, y, 90) });
    }
    const pick = (n, gap, least, order) => { const out = []; for (const lo of [least, 1]) for (const p of [...all].sort(order)) { if (out.length >= n) break; if (p.far < lo || taken.some(q => Math.max(Math.abs(q.x - p.x), Math.abs(q.y - p.y)) < 3) || out.some(q => Math.hypot(q.x - p.x, q.y - p.y) < gap)) continue; out.push(p); taken.push(p); } return out; };
    const any = (a, b) => a.h - b.h, deep = (a, b) => b.far - a.far || a.h - b.h;
    if (!m.far) {
      pick(3, 12, 4, deep).forEach((p, i) => { m.things.push({ kind: "chest", x: p.x, y: p.y, land, i, id: "c" + land + i }); });
      pick(7, 7, 2, any).forEach((p, i) => { m.things.push({ kind: "bush", x: p.x, y: p.y, land, id: "b" + land + i }); });
    }
    pick(m.far ? 1 : 3, 9, 3, (a, b) => hash(a.x, a.y, 91) - hash(b.x, b.y, 91)).forEach(p => m.spots.push({ x: p.x, y: p.y, land }));
  }
  for (const q of m.things) m.t[q.y * m.w + q.x] = SOLID;
}
export function makeFar() {  // past the gate
  const w = 34, h = 34, m = { w, h, far: true, t: new Uint8Array(w * h), z: new Uint8Array(w * h).fill(18), builds: [], signs: [], stones: [], folk: [] };
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const c = noise(x / 4, y / 4, 60), a = noise(x / 5, y / 5, 61), d = Math.hypot(x - 17, y - 17); m.t[y * w + x] = d > 14.5 ? WATER : d < 3 ? NONE : a > .72 ? WATER : a < .2 ? ROCK : c > .5 ? BRUSH : hash(x, y, 62) < .1 ? BLOOM : NONE; }
  m.gate = [17, 15]; m.t[15 * w + 17] = m.t[15 * w + 18] = SOLID;
  edge(m); reach(m, 17, 17);
  stock(m);
  // the boat lies in the water at the south edge (shore.js)
  let best = -1; for (let y = 4; y < h - 1; y++) for (let x = 3; x < w - 3; x++) { const v = y * 2 - Math.abs(x - 17); if (m.t[y * w + x] === WATER && m.t[(y + 1) * w + x] === WATER && m.reach[(y - 1) * w + x] && v > best) { best = v; m.boat = [x, y]; } }
  return m;
}
export function makeShore() {  // across the water: one road, a jetty, and a hill
  const w = 44, h = 38, m = { w, h, far: true, shore: true, t: new Uint8Array(w * h), z: new Uint8Array(w * h).fill(18), builds: [], signs: [], stones: [], folk: [], gate: null, lamps: [] }, at = (x, y) => y * w + x;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const d = ((x - 22) / 19.5) ** 2 + ((y - 17) / 14) ** 2 + (noise(x / 4, y / 4, 80) - .5) * .22, c = noise(x / 4, y / 4, 81), a = noise(x / 5, y / 5, 82); m.t[at(x, y)] = d > 1 ? WATER : a < .24 ? ROCK : c > .57 ? BRUSH : hash(x, y, 83) < .1 ? BLOOM : NONE; }
  const lay = (x0, y0, x1, y1, t) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) m.t[at(x, y)] = t; };
  lay(6, 15, 37, 24, NONE); lay(18, 7, 26, 14, NONE); lay(18, 25, 26, 30, NONE);  // room round the road, the hill and the landing
  for (let y = 15; y <= 24; y++) for (let x = 6; x <= 37; x++) if (hash(x, y, 84) < .08) m.t[at(x, y)] = BLOOM;
  lay(6, 20, 37, 21, PATH); lay(21, 9, 22, 19, PATH); lay(21, 22, 22, 30, PATH); lay(21, 31, 22, 33, BRIDGE);
  for (const [x, y, kind] of [[7, 16, 20], [15, 16, 22], [26, 16, 23], [33, 16, 21], [10, 23, 24], [28, 23, 25]]) { m.builds.push({ x, y, w: 4, h: 3, kind, s: kind }); lay(x, y, x + 3, y + 2, SOLID); if (y < 20) lay(x + 1, y + 3, x + 2, y + 3, PATH); }
  for (const x of [6, 14, 19, 25, 32, 37]) { m.lamps.push([x, 22]); m.t[at(x, 22)] = SOLID; }
  m.bench = [23, 19]; lay(23, 19, 24, 19, SOLID);
  m.stones.push({ x: 21, y: 8, land: 6 }); m.t[at(21, 8)] = SOLID; m.t[at(22, 8)] = NONE;
  m.boat = [23, 33]; m.start = [22, 33];
  edge(m); lay(21, 31, 22, 33, BRIDGE); m.t[at(23, 33)] = WATER;
  reach(m, 22, 30); m.things = []; m.spots = [];
  for (const q of [[9, 11], [34, 11], [33, 28]]) { const [x, y] = roomy(m, ...q); m.spots.push({ x, y, land: 7 }); }
  return m;
}

// ---- pixel art, made once: p(x, y, w, h, colour) on a 16-wide grid ----
function art(w, h, fn, line) {
  const c = document.createElement("canvas"); c.width = w; c.height = h;
  const g = c.getContext("2d");
  fn((x, y, a, b, col) => { g.fillStyle = col; g.fillRect(x, y, a, b); }, g);
  if (line) { const d = g.getImageData(0, 0, w, h), o = new Uint8ClampedArray(d.data), on = (x, y) => x >= 0 && y >= 0 && x < w && y < h && d.data[(y * w + x) * 4 + 3] > 99; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (!on(x, y) && (on(x - 1, y) || on(x + 1, y) || on(x, y - 1) || on(x, y + 1))) o.set([22, 24, 50, 255], (y * w + x) * 4); g.putImageData(new ImageData(o, w, h), 0, 0); }
  const big = document.createElement("canvas"); big.width = w * 2; big.height = h * 2;
  const b = big.getContext("2d"); b.imageSmoothingEnabled = false; b.drawImage(c, 0, 0, w * 2, h * 2);
  return big;
}
// ground, its light and dark flecks, road, road's edge, brush (dark, mid, light), tree (dark, mid, light), trunk, water, water's light
const PAL = [
  ["#7cc35a", "#92d56c", "#66ab4c", "#d9b983", "#c09a63", "#2f7a3d", "#44994a", "#79c95c", "#2d6b3c", "#418a48", "#62ab57", "#6b4a36", "#4a9ad4", "#9bd4ee"],
  ["#8cc878", "#a3d98d", "#74b068", "#e8d4a0", "#cdb27a", "#2c7a5c", "#3f9a72", "#74cc97", "#2d6b52", "#3f8a68", "#62ad86", "#6b4a36", "#3f8fd0", "#8fd0ee"],
  ["#b9734c", "#cb875c", "#9f5e40", "#dba778", "#b98052", "#7a2f2a", "#a8452f", "#e07a3f", "#4b2f35", "#64404a", "#86565c", "#3a2529", "#f0642f", "#ffc54a"],
  ["#4f8f4c", "#61a35a", "#417c44", "#b49468", "#957650", "#1f5a3a", "#2f774a", "#56a065", "#1c4a38", "#2a6248", "#3f8059", "#4f392c", "#3a86ac", "#83c2d8"],
  ["#7d8198", "#8d91a8", "#6d7189", "#a7a9ba", "#8b8da2", "#3c6b46", "#55905a", "#86bd6c", "#3d4468", "#4d5685", "#6b75a6", "#33304f", "#4a7fc4", "#96bde8"],
  ["#3f7f78", "#4f948a", "#336b68", "#8d86bd", "#6f689f", "#2a4a80", "#3f62a5", "#62a5d0", "#4a3a85", "#6b52ad", "#a183dc", "#cfc4ec", "#2fb0a5", "#8ff5dd"],
  ["#2b2a5c", "#3a3974", "#22214b", "#4a4790", "#3a3974", "#4a3a9a", "#6e55c8", "#a990f5", "#5a4aa5", "#7a68c8", "#b3a4f0", "#cfc4ec", "#12132e", "#f0f0fa"]];
const cache = new Map(), once = (k, f) => { let v = cache.get(k); if (!v) cache.set(k, v = f()); return v; };
const rnd = s => () => (s = Math.imul(s ^ s >>> 15, 2246822519) + 0x9E3779B9 | 0, ((s ^ s >>> 13) >>> 0) / 4294967296);
const ground = (b, v) => once("g" + b + v, () => art(16, 16, p => { const c = PAL[b], r = rnd(b * 31 + v * 7 + 1); p(0, 0, 16, 16, c[0]); for (let i = 0; i < 5; i++) { const x = r() * 13 | 0, y = r() * 14 | 0; p(x, y, 2, 1, c[1 + (i & 1)]); if (i < 2) p(x + 1, y + 1, 1, 1, c[2]); } if (b === 4) { p(0, 15, 16, 1, c[2]); p(v % 2 ? 15 : 7, 0, 1, 16, c[2]); } }));
const pathTile = (b, v, n) => once("p" + b + v + "," + n, () => art(16, 16, p => { const c = PAL[b], r = rnd(v + 3); p(0, 0, 16, 16, c[3]); for (let i = 0; i < 4; i++) p(r() * 13 | 0, r() * 14 | 0, 2, 1, c[4]); if (n & 1) { p(0, 0, 16, 2, c[4]); p(2, 0, 3, 1, c[0]); p(9, 0, 4, 1, c[0]); } if (n & 2) { p(0, 14, 16, 2, c[4]); p(4, 15, 4, 1, c[0]); p(11, 15, 3, 1, c[0]); } if (n & 4) { p(0, 0, 2, 16, c[4]); p(0, 3, 1, 4, c[0]); p(0, 11, 1, 3, c[0]); } if (n & 8) { p(14, 0, 2, 16, c[4]); p(15, 5, 1, 4, c[0]); p(15, 12, 1, 2, c[0]); } }));
const waterTile = (b, v, f, n) => once("w" + b + v + f + "," + n, () => art(16, 16, p => { const c = PAL[b], r = rnd(v * 5 + f + 2); p(0, 0, 16, 16, c[12]); if (b === 6) { for (let i = 0; i < 2 + v; i++) p(r() * 15 | 0, r() * 15 | 0, 1, 1, i ? "#b9bddb" : c[13]); return; } for (let i = 0; i < 3; i++) p((r() * 10 + f * 2) | 0, r() * 15 | 0, 3 + r() * 3 | 0, 1, c[13]); if (n) { p(0, 0, 16, 3, b === 2 ? "#6a2f28" : c[4]); p(0, 3, 16, 1, b === 2 ? "#ffe08a" : "#e8f6fa"); } }));
const bridge = b => once("b" + b, () => art(16, 16, p => { for (let y = 0; y < 16; y += 4) { p(0, y, 16, 3, b === 2 ? "#6b5a5f" : "#b08355"); p(0, y + 3, 16, 1, "#5f4230"); p(b * 5 % 9 + y / 2, y + 1, 3, 1, b === 2 ? "#84727a" : "#c99c6b"); } }));
const brush = (b, front, f) => once("r" + b + front + f, () => art(16, 16, p => { const c = PAL[b]; if (!front) p(0, 0, 16, 16, c[5]); for (let row = front ? 1 : 0; row < 2; row++) for (let i = 0; i < 5; i++) { const x = i * 3 + (row ? 1 : 0) + (f && i % 2 ? 1 : f && row ? -1 : 0), y = row * 7 + (front ? 1 : 0), k = c[6 + (i + row) % 2]; p(x, y + 1, 2, 8 - (row && !front ? 0 : 1), k); p(x + (i % 2), y, 1, 2, c[7]); } }));
const bloom = (b, v) => once("f" + b + v, () => art(16, 16, p => {
  if (b === 4) { p(3, 9, 6, 3, "#5f637c"); p(4, 10, 2, 1, "#a7a9ba"); return; }
  if (b === 2) { p(4, 8, 5, 4, "#86565c"); p(5, 8, 3, 1, "#cb875c"); return; }
  const col = [["#fff3c4", "#f06ea0", "#facc48"], ["#ffffff", "#c4a0ff", "#facc48"], [], ["#d9553f", "#fff3c4", "#d9553f"], [], ["#8ff5dd", "#f0a5e8", "#8ff5dd"], ["#facc48", "#f0f0fa", "#8ff5dd"]][b][v % 3];
  for (const [x, y] of [[3, 4], [10, 9]].slice(0, 1 + v % 2)) { p(x + 1, y + 2, 1, 3, PAL[b][6]); if (b === 3) { p(x, y, 4, 2, col); p(x + 1, y + 2, 2, 2, "#f3e3c8"); p(x + 1, y, 1, 1, "#fff"); } else { p(x, y, 3, 2, col); p(x + 1, y - 1, 1, 4, col); p(x + 1, y, 1, 1, "#7a4a2f"); } } }));
const tree = (b, v) => once("t" + b + v, () => art(24, 32, p => {
  const [, , , , , , , , d, m, l, tr] = PAL[b], blob = (x, y, w, h, c) => { p(x + 2, y, w - 4, h, c); p(x + 1, y + 1, w - 2, h - 2, c); p(x, y + 2, w, h - 4, c); };
  if (b === 3) { p(10, 26, 4, 6, tr); for (let k = 0; k < 4; k++) { const y = 3 + k * 6, w = 8 + k * 4, x = 12 - w / 2; p(x + 2, y, w - 4, 3, l); p(x + 1, y + 2, w - 2, 3, m); p(x, y + 5, w, 3, d); } p(11, 1, 2, 3, l); return; }
  if (b === 5) { p(9, 14, 6, 18, tr); p(9, 14, 2, 18, "#a99cd0"); blob(1, 3 + v, 22, 13, m); p(3, 13 + v, 18, 3, d); p(6, 4 + v, 6, 2, l); for (const [x, y] of [[5, 8], [14, 6], [17, 10], [10, 10]]) p(x, y + v, 2, 2, "#8ff5dd"); return; }
  p(10, 23, 4, 9, tr); blob(2, 5, 20, 20, d); blob(2, 3, 20, 18, m); blob(5, 3, 11, 9, l); p(6, 15, 3, 2, d); p(14, 12, 4, 2, d); p(9, 18, 4, 2, d); if (b === 0 && v) for (const [x, y] of [[6, 12], [15, 8], [13, 17]]) p(x, y, 2, 2, "#f06ea0"); }, true));
const rock = (b, v) => once("k" + b + v, () => art(20, 24, p => {
  if (b === 4) { if (v) { p(9, 4, 2, 20, "#33304f"); p(5, 3, 10, 2, "#33304f"); p(4, 4, 4, 3, "#facc48"); } else { p(3, 10, 14, 12, "#4d5685"); p(3, 10, 14, 3, "#6b75a6"); p(5, 15, 4, 4, "#33304f"); p(12, 15, 2, 5, "#33304f"); } return; }
  if (b === 6) { p(6, 5, 8, 18, "#7a68c8"); p(8, 2, 4, 21, "#a990f5"); p(9, 3, 2, 14, "#f0f0fa"); p(3, 14, 4, 9, "#6e55c8"); p(14, 12, 4, 11, "#6e55c8"); return; }
  p(4, 9, 12, 14, "#64404a"); p(2, 13, 16, 10, "#64404a"); p(5, 9, 8, 4, "#a07076"); p(3, 13, 5, 4, "#86565c"); if (v) { p(10, 14, 1, 5, "#ff9a3c"); p(11, 18, 2, 1, "#ff9a3c"); } }, true));
const sign = () => once("sign", () => art(16, 20, p => { p(7, 10, 2, 10, "#5f4230"); p(1, 3, 14, 8, "#b08355"); p(1, 3, 14, 1, "#d9b07c"); p(3, 6, 8, 1, "#5f4230"); p(3, 8, 6, 1, "#5f4230"); }, true));
const stone = (land, lit) => once("s" + land + lit, () => art(24, 40, p => { const c = lit ? ["#facc48", "#6cb6ff", "#ff8a5c", "#7fd06a", "#fff3a0", "#c4a0ff", "#ffffff"][land] : "#3a3f63"; p(4, 34, 16, 6, "#54587a"); p(2, 37, 20, 3, "#454968"); p(6, 6, 12, 29, "#70749a"); p(8, 3, 8, 32, "#7f83aa"); p(8, 3, 3, 32, "#969ac0"); p(10, 9, 4, 1, c); p(9, 10, 1, 4, c); p(14, 10, 1, 4, c); p(10, 14, 4, 1, c); p(11, 11, 2, 2, c); for (const y of [18, 22, 26]) p(11, y, 2, 2, c); }, true));
const arch = open => once("a" + open, () => art(40, 44, p => { if (open) { p(9, 10, 22, 34, "#2b2a5c"); const r = rnd(5); for (let i = 0; i < 26; i++) p(10 + r() * 19 | 0, 11 + r() * 31 | 0, 1, 1, i % 3 ? "#c4a0ff" : "#f0f0fa"); } p(3, 8, 7, 36, "#70749a"); p(30, 8, 7, 36, "#70749a"); p(6, 3, 28, 8, "#7f83aa"); p(9, 1, 22, 4, "#969ac0"); p(3, 8, 2, 36, "#969ac0"); for (let i = 0; i < 6; i++) p(9 + i * 4, 6, 2, 2, open ? "#facc48" : "#3a3f63"); }, true));
const bush = (land, full) => once("bush" + land + full, () => art(20, 20, p => { const c = PAL[land], col = ["#ffb03a", "#f3e3c8", "#ff5a3c", "#a8703f", "#ffe45c", "#8ff5dd"][land]; p(3, 5, 14, 13, c[8]); p(1, 8, 18, 8, c[8]); p(4, 4, 11, 10, c[9]); p(2, 8, 12, 5, c[9]); p(5, 5, 6, 4, c[10]); if (full) for (const [x, y] of [[4, 8], [9, 6], [13, 9], [7, 12], [14, 14], [3, 13]]) { p(x, y, 3, 3, col); p(x, y, 1, 1, "#fff"); } }, true));
const chest = open => once("chest" + open, () => art(18, 18, p => { p(2, 7, 14, 10, "#8a5a34"); p(2, 11, 14, 1, "#5f3d24"); p(2, 7, 2, 10, "#c9974f"); p(14, 7, 2, 10, "#c9974f"); if (open) { p(2, 1, 14, 5, "#6b4428"); p(3, 6, 12, 3, "#2a1a12"); } else { p(2, 4, 14, 5, "#a56f42"); p(2, 4, 14, 1, "#d09a62"); p(7, 8, 4, 4, "#facc48"); p(8, 9, 2, 2, "#5f3d24"); } }, true));
const lost = f => once("lost" + f, () => art(14, 14, p => { p(4, 7, 6, 4, "#facc48"); p(5, 6, 4, 6, "#ffe9a0"); const a = f ? 1 : 0; for (const [x, y] of [[6 + a, 0], [6 - a, 3], [1, 5 + a], [12, 5 - a]]) p(x, y, 1, 2, "#fff"); }));
const fishArt = ([a, b, shape]) => p => {
  const eye = (x, y) => { p(x, y, 2, 2, "#fff"); p(x, y, 1, 1, "#1b1f3b"); };
  if (shape === 0) { p(5, 6, 9, 6, a); p(4, 7, 11, 4, a); p(1, 5, 3, 3, b); p(1, 10, 3, 3, b); p(3, 7, 2, 4, b); p(7, 11, 5, 1, b); eye(11, 7); }
  if (shape === 1) { p(4, 7, 12, 4, a); p(6, 6, 8, 6, a); p(1, 5, 2, 3, b); p(1, 10, 2, 3, b); p(2, 7, 3, 4, b); p(7, 5, 4, 1, b); p(6, 11, 8, 1, b); p(16, 9, 1, 1, b); eye(13, 7); }
  if (shape === 2) { p(5, 4, 8, 10, a); p(4, 6, 11, 6, a); p(1, 4, 3, 4, b); p(1, 10, 3, 4, b); p(3, 7, 2, 4, b); p(7, 2, 5, 2, b); for (const [x, y] of [[6, 8], [8, 6], [8, 10]]) p(x, y, 1, 2, b); eye(11, 6); }
  if (shape === 3) { p(4, 5, 10, 7, a); p(1, 7, 16, 3, a); p(6, 3, 6, 11, a); p(8, 14, 1, 3, b); p(7, 6, 1, 4, b); p(10, 6, 1, 4, b); p(3, 8, 2, 1, b); p(13, 8, 2, 1, b); p(6, 4, 2, 2, "#fff"); p(10, 4, 2, 2, "#fff"); }
  if (shape === 4) { p(5, 2, 6, 12, a); p(5, 10, 11, 5, a); p(5, 15, 11, 2, "#28304f"); p(5, 2, 6, 2, b); p(11, 6, 1, 1, "#facc48"); p(11, 8, 1, 1, "#facc48"); }
};
// what's in the bag, 16 by 16
export const thing = id => once("i" + id, () => art(18, 18, p => {
  const W2 = "#fff", fi = FISH[id] || (id === "boot" ? BOOT : null);
  if (fi) { fishArt(fi.look)(p); return; }
  ({ rose() { p(6, 2, 7, 7, "#ce244c"); p(5, 3, 9, 4, "#ce244c"); p(7, 3, 4, 3, "#f6607c"); p(8, 4, 2, 1, "#ffd0d8"); p(9, 9, 1, 8, "#3d7a46"); p(5, 11, 4, 2, "#4f9a52"); p(10, 13, 4, 2, "#4f9a52"); }, card() { p(2, 4, 14, 10, "#28304f"); p(3, 5, 12, 8, "#fff0e4"); p(5, 7, 8, 1, "#b9a89c"); p(5, 9, 6, 1, "#b9a89c"); p(12, 10, 2, 2, "#ce244c"); }, sunberry() { p(5, 6, 8, 8, "#ffb03a"); p(4, 8, 10, 4, "#ffb03a"); p(6, 7, 2, 2, W2); p(8, 3, 2, 3, "#44994a"); p(10, 3, 3, 2, "#79c95c"); }, reedroot() { p(7, 6, 4, 10, "#f3e3c8"); p(8, 14, 2, 3, "#d9c49a"); p(7, 8, 4, 1, "#c9ad86"); p(7, 11, 4, 1, "#c9ad86"); p(5, 2, 2, 5, "#3f9a72"); p(8, 1, 2, 5, "#74cc97"); p(11, 2, 2, 5, "#3f9a72"); },
    firepepper() { p(6, 5, 5, 6, "#ff5a3c"); p(8, 10, 4, 4, "#ff5a3c"); p(11, 13, 3, 2, "#d9402a"); p(7, 6, 1, 3, "#ffb09a"); p(7, 2, 3, 3, "#44994a"); }, pinenut() { p(6, 4, 6, 11, "#a8703f"); p(5, 6, 8, 7, "#a8703f"); for (const y of [6, 9, 12]) p(5, y, 8, 1, "#6b4428"); p(8, 2, 2, 2, "#6b4a36"); },
    wirecorn() { p(6, 3, 6, 11, "#ffe45c"); for (const y of [4, 7, 10]) for (const x of [6, 9]) p(x, y, 2, 2, "#fff6b8"); p(4, 9, 3, 7, "#55905a"); p(11, 9, 3, 7, "#55905a"); p(12, 2, 3, 1, "#6cb6ff"); p(12, 3, 1, 2, "#6cb6ff"); }, glowcap() { p(3, 5, 12, 5, "#5fe0c4"); p(5, 3, 8, 3, "#8ff5dd"); p(6, 4, 2, 2, W2); p(11, 6, 2, 2, W2); p(7, 10, 4, 6, "#e6e0f6"); },
    honeycake() { p(3, 8, 12, 7, "#d99a4a"); p(3, 6, 12, 3, "#ffd45c"); p(5, 9, 2, 3, "#ffd45c"); p(10, 9, 2, 4, "#ffd45c"); p(8, 3, 2, 3, "#f06ea0"); }, plank() { p(1, 6, 16, 6, "#b08355"); p(1, 6, 16, 1, "#d9b07c"); p(3, 9, 8, 1, "#7a5638"); p(14, 8, 1, 1, "#33304f"); }, lavaglass() { p(6, 3, 5, 12, "#ff7a3c"); p(4, 7, 10, 6, "#c8442a"); p(7, 5, 2, 6, "#ffd45c"); },
    lantern() { p(5, 6, 8, 9, "#ffe08a"); p(4, 5, 10, 2, "#54587a"); p(4, 14, 10, 2, "#54587a"); p(7, 2, 4, 1, "#8d91b8"); p(8, 8, 2, 5, "#ff9a3c"); }, parcel() { p(3, 5, 12, 10, "#c9974f"); p(8, 5, 2, 10, "#d9553f"); p(3, 9, 12, 2, "#d9553f"); p(6, 3, 3, 2, "#d9553f"); p(10, 3, 3, 2, "#d9553f"); }, starglass() { p(8, 1, 3, 4, "#fff"); p(5, 5, 8, 6, "#c4e6ff"); p(6, 4, 5, 9, "#8fd0ee"); p(7, 6, 2, 4, "#fff"); p(3, 8, 3, 2, "#c4a0ff"); p(12, 7, 3, 2, "#c4a0ff"); p(8, 13, 2, 3, "#6cb6ff"); }, letter() { p(2, 4, 14, 10, "#f3e3c8"); p(2, 4, 14, 1, "#d9c49a"); p(4, 7, 9, 1, "#6cb6ff"); p(4, 9, 10, 1, "#6cb6ff"); p(4, 11, 6, 1, "#d9553f"); }, reply() { p(2, 4, 14, 10, "#fff6d0"); p(3, 5, 6, 4, "#e8d4a0"); p(9, 5, 6, 4, "#e8d4a0"); p(7, 8, 4, 3, "#d9553f"); }, post() { p(2, 4, 14, 10, "#f0f0fa"); p(3, 5, 6, 4, "#c9cbe0"); p(9, 5, 6, 4, "#c9cbe0"); p(12, 5, 3, 4, "#4f9152"); p(4, 11, 7, 1, "#8d91b8"); },
    locket() { p(5, 1, 8, 1, "#c9ad86"); p(5, 2, 1, 4, "#c9ad86"); p(12, 2, 1, 4, "#c9ad86"); p(5, 6, 8, 9, "#facc48"); p(8, 8, 2, 5, "#7a5bb0"); p(7, 9, 4, 3, "#c4a0ff"); } })[id]?.();
}, true));
// ---- rooms ----
const HALL = [[4, 10, "out"], [5, 10, "out"]];  // the way out of everybody else's
export function makeRoom(id, put = []) {
  const R = ROOMS[id], w = R.w || 10, h = R.h || 11, m = { w, h, room: id, out: R.out, own: OWN.includes(id), t: new Uint8Array(w * h), builds: [], signs: [], stones: [], things: [], spots: [], folk: R.folk, furn: [], exits: R.exits || HALL };
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (y < 2 || y === h - 1 || (R.side && (x === 0 || x === w - 1))) m.t[y * w + x] = SOLID;
  if (R.out) for (const [x, y, q] of [[9, 3, WATER], [10, 3, WATER], [9, 4, WATER], [10, 4, WATER], [11, 4, WATER], [10, 5, WATER], [2, 2, TREE], [10, 11, TREE], [3, 11, BLOOM], [5, 3, BLOOM], [7, 9, BLOOM], [2, 8, BLOOM], [8, 6, BLOOM], [5, 12, BLOOM]]) m.t[y * w + x] = q;
  for (const [x, y] of m.exits) m.t[y * w + x] = PATH;
  for (const q of R.furn) set(m, q);
  for (const q of put) if (fits(m, ...q)) set(m, q);  // (one that's in the way of a door stays in the pile)
  return m;
}
function set(m, q) { const [k, x, y] = q; m.furn.push(q); if (!FURN[k].flat) for (let j = 0; j < FURN[k].d; j++) for (let i = 0; i < FURN[k].w; i++) m.t[(y + j) * m.w + x + i] = SOLID; }
export function roomy(m, x, y) {  // the nearest open spot to here
  let best = 99, at = [x, y];
  for (let j = -8; j <= 8; j++) for (let i = -8; i <= 8; i++) {
    const X = x + i, Y = y + j, k = Y * m.w + X, d = Math.hypot(i, j);
    if (d >= best || X < 2 || Y < 2 || X > m.w - 3 || Y > m.h - 3 || !m.reach[k] || (m.t[k] !== NONE && m.t[k] !== BLOOM) || m.spots.some(q => q.x === X && q.y === Y)) continue;
    let ok = true; for (const b of [-1, 0, 1]) for (const a of [-1, 0, 1]) if (blocked(m.t[k + a + b * m.w]) || m.folk.some(f => f.x === X + a && f.y === Y + b)) ok = false;
    if (ok) { best = d; at = [X, Y]; }
  }
  return at;
}
// can this piece go with its left top tile here?
export function fits(m, k, x, y) {
  const F = FURN[k];
  if (!F || x < 0 || y < 2 || x + F.w > m.w || y + F.d > m.h - 1) return false;
  for (let j = 0; j < F.d; j++) for (let i = 0; i < F.w; i++) {
    const X = x + i, Y = y + j, q = m.t[Y * m.w + X];
    if (q && q !== BLOOM) return false;
    if (!F.flat && m.exits.some(e => Math.abs(e[0] - X) + Math.abs(e[1] - Y) === 1)) return false;
    if (F.flat && m.furn.some(([q, a, b]) => FURN[q].flat && X >= a && Y >= b && X < a + FURN[q].w && Y < b + FURN[q].d)) return false;
  }
  return true;
}
export const furnPic = k => once("furn" + k, () => art(FURN[k].w * 16, FURN[k].h, FURN[k].draw, !FURN[k].flat));
const plank = (id, v) => once("plank" + id + v, () => art(16, 16, p => { const [a, b] = ROOMS[id].floor; p(0, 0, 16, 16, a); for (const y of [3, 7, 11, 15]) p(0, y, 16, 1, b); p(v * 5 + 2, 0, 1, 3, b); p(14 - v * 4, 8, 1, 3, b); if (v > 1) p(5, 5, 3, 1, b); }));
const walls = (id, sky) => once("walls" + id + sky, () => art((ROOMS[id].w || 10) * 16, 32, p => {
  const R = ROOMS[id], W1 = (R.w || 10) * 16; p(0, 0, W1, 32, R.wall); for (let x = 4; x < W1; x += 12) p(x, 2, 1, 26, "rgba(255,255,255,.09)"); p(0, 0, W1, 2, R.trim); p(0, 27, W1, 5, R.trim); p(0, 27, W1, 1, "rgba(255,255,255,.25)");
  for (const x of [W1 / 2 - 10]) { p(x, 5, 20, 17, "#8a5a34"); p(x + 2, 7, 16, 13, sky); p(x + 2, 13, 16, 1, "#8a5a34"); p(x + 9, 7, 2, 13, "#8a5a34"); p(x - 1, 21, 22, 2, "#b08355"); }
  for (const [x, c] of [[W1 / 2 - 56, "#facc48"], [W1 / 2 + 44, "#6cb6ff"]]) { p(x, 8, 13, 11, "#5f3d24"); p(x + 1, 9, 11, 9, "#1f3f52"); p(x + 2, 14, 9, 3, "#4f9152"); p(x + 7, 10, 3, 3, c); }
}));
const sideWall = id => once("side" + id, () => art(16, 16, p => { const R = ROOMS[id]; p(0, 0, 16, 16, R.trim); p(5, 0, 6, 16, R.wall); p(5, 0, 1, 16, "rgba(255,255,255,.2)"); }));
const sideMat = () => once("sidemat", () => art(16, 16, p => { p(0, 0, 16, 16, "#2a2c4c"); p(2, 1, 12, 14, "#4f9152"); p(4, 3, 8, 10, "#79c95c"); }));
const fence = v => once("fence" + v, () => art(16, 20, p => { if (v) { p(6, 2, 4, 18, "#b08355"); p(6, 2, 4, 1, "#d9b07c"); p(7, 0, 2, 2, "#b08355"); return; } p(0, 6, 16, 3, "#b08355"); p(0, 6, 16, 1, "#d9b07c"); p(0, 12, 16, 3, "#8a5a34"); for (const x of [1, 9]) { p(x, 2, 5, 17, "#b08355"); p(x, 2, 5, 1, "#d9b07c"); p(x + 1, 1, 3, 1, "#b08355"); } }, true));
const mat = () => once("doormat", () => art(32, 16, p => { p(0, 0, 32, 16, "#2a2c4c"); p(2, 1, 28, 10, "#4f9152"); p(4, 3, 24, 6, "#79c95c"); }));
export const dressed = (look, o) => { const w = OUTFITS[o]?.w; return w ? [look[0], look[1], ...w] : look; };
const fire = f => once("fire" + f, () => art(20, 20, p => { p(2, 15, 16, 3, "#5f4230"); p(4, 13, 3, 6, "#6b4a36"); p(13, 13, 3, 6, "#6b4a36"); p(6, 6 - f, 8, 10 + f, "#e2703a"); p(8 + f, 3, 3, 12, "#ff9a3c"); p(8, 9, 4, 6, "#facc48"); p(9, 11, 2, 4, "#fff3c4"); }, true));
const cottage = (kind, lit) => once("cot" + kind + lit, () => art(64, 70, p => {  // on the Other Shore: low, grey, and dark until somebody sees to it
  const w = 64, h = 70, roof = [["#5a5f86", "#454968"], ["#6b5270", "#523d58"], ["#4a6a7c", "#38525f"], ["#54587a", "#43476a"], ["#585c80", "#454968"], ["#50607c", "#3d4a62"]][kind - 20], win = lit ? "#ffe9a0" : "#28304f";
  p(4, 32, w - 8, h - 32, "#c9cbe0"); p(4, h - 6, w - 8, 6, "#9a9dbd"); for (let y = 0; y < 24; y++) p(Math.max(0, 7 - y * .5) | 0, 10 + y, w - 2 * (Math.max(0, 7 - y * .5) | 0), 1, y % 5 === 4 ? roof[1] : roof[0]); p(12, 3, 6, 11, "#70749a");
  p(27, h - 17, 10, 17, kind === 21 ? "#7a5638" : kind === 20 ? "#7a4a5a" : "#454968"); p(34, h - 9, 1, 2, "#facc48");
  for (const x of [10, 44]) { p(x, h - 26, 11, 11, "#54587a"); p(x + 1, h - 25, 9, 9, win); p(x + 5, h - 25, 1, 9, "#54587a"); p(x + 1, h - 21, 9, 1, "#54587a"); if (kind === 20 && !lit) p(x + 1, h - 25, 4, 9, "#8a6a7a"); }
  if (kind === 22) { p(24, 18, 16, 9, "#28304f"); p(31, 19, 3, 3, "#facc48"); p(29, 21, 4, 2, "#facc48"); p(30, 23, 2, 3, "#facc48"); }
}, true));
const lampPost = on => once("lamp" + on, () => art(12, 34, p => { p(5, 8, 2, 25, "#454968"); p(3, 31, 6, 3, "#54587a"); p(2, 2, 8, 8, on ? "#ffe9a0" : "#3a3f63"); p(3, 1, 6, 1, "#70749a"); p(2, 10, 8, 1, "#70749a"); if (on) p(4, 3, 3, 4, "#fff"); }, true));
const boat = () => once("boat", () => art(34, 18, p => { p(2, 7, 30, 6, "#8a6a4a"); p(4, 13, 26, 3, "#6b4a36"); p(1, 5, 5, 4, "#a8703f"); p(28, 5, 5, 4, "#a8703f"); p(2, 7, 30, 1, "#d9b07c"); p(11, 6, 3, 6, "#6b4a36"); p(20, 6, 3, 6, "#6b4a36"); p(30, 2, 2, 5, "#5f4230"); p(28, 1, 5, 4, "#ffe9a0"); }, true));
function house(b) {
  return once("h" + b.kind + b.s, () => art(b.w * 16, b.h * 16 + 22, p => {
    const w = b.w * 16, h = b.h * 16 + 22, r = rnd(b.s + 3);
    if (b.kind === 4) { const wall = ["#59628f", "#6b5f86", "#4d6a86"][b.s % 3], top = 4 + b.s % 14; p(1, top, w - 2, h - top, wall); p(1, top, w - 2, 9, "#8d91b8"); p(1, top + 9, w - 2, 2, "#3a3f63"); p(6, top + 2, 8, 4, "#70749a"); for (let y = top + 15; y < h - 12; y += 9) for (let x = 6; x < w - 8; x += 10) p(x, y, 5, 5, r() > .45 ? "#facc48" : "#33365a"); p(w / 2 - 4, h - 11, 8, 11, "#2a2c4c"); return; }
    const roof = [["#d9553f", "#b03f33"], ["#3f8fc4", "#2f6ea8"], ["#7a5bb0", "#5d4590"], ["#4f9152", "#3a7340"], ["#5a2f66", "#43214e"]][b.kind - 10];
    p(4, 30, w - 8, h - 30, "#f3e3c8"); p(4, h - 6, w - 8, 6, "#c9ad86"); for (let y = 0; y < 26; y++) p(Math.max(0, 9 - y * .5) | 0, 6 + y, w - 2 * (Math.max(0, 9 - y * .5) | 0), 1, y % 6 === 5 ? roof[1] : roof[0]); p(w - 16, 0, 6, 10, "#86727a");
    p(w / 2 - 5, h - 17, 10, 17, "#6b4a36"); p(w / 2 + 2, h - 9, 1, 2, "#facc48"); for (const x of [10, w - 20]) { p(x, h - 25, 10, 9, "#6b4a36"); p(x + 1, h - 24, 8, 7, "#ffe9a0"); p(x + 4, h - 24, 1, 7, "#6b4a36"); }
    if (b.kind === 11) { for (let x = 4; x < w - 4; x += 8) { p(x, h - 32, 4, 7, "#f0f0fa"); p(x + 4, h - 32, 4, 7, "#d9553f"); } p(22, 13, 20, 11, "#5f3d24"); p(23, 14, 18, 9, "#ffe9a0"); p(29, 16, 6, 5, "#d99a4a"); p(29, 15, 6, 2, "#ffd45c"); }  // the shop
    if (b.kind === 13) { p(22, 13, 20, 11, "#5f3d24"); p(23, 14, 18, 9, "#ffe9a0"); p(26, 16, 6, 5, "#7a2f2a"); p(32, 16, 6, 5, "#7a2f2a"); p(27, 16, 5, 4, "#fff"); p(32, 16, 5, 4, "#fff"); }  // the reading room
    if (b.kind === 14) { p(16, 11, 32, 14, "#28304f"); p(17, 12, 30, 12, "#7a1f3c"); for (let i = 0; i < 8; i++) { p(18 + i * 4, 12, 2, 1, "#facc48"); p(18 + i * 4, 23, 2, 1, "#facc48"); } p(20, 15, 6, 6, "#fff"); p(21, 16, 1, 1, "#28304f"); p(24, 19, 1, 1, "#28304f"); p(29, 15, 6, 6, "#facc48"); p(31, 17, 2, 2, "#fff6d0"); p(38, 15, 6, 6, "#fff"); for (const [a, b] of [[39, 16], [42, 16], [39, 19], [42, 19]]) p(a, b, 1, 1, "#28304f"); }
    if (b.kind === 12) for (const x of [9, w - 21]) { p(x, h - 16, 12, 3, "#6b4a36"); for (let i = 0; i < 4; i++) p(x + 1 + i * 3, h - 18, 2, 2, ["#f06ea0", "#facc48"][i % 2]); }
    if (b.kind === 10) { p(28, 14, 3, 3, "#f0f0fa"); p(33, 14, 3, 3, "#f0f0fa"); p(28, 16, 8, 3, "#f0f0fa"); p(30, 19, 4, 2, "#f0f0fa"); p(31, 21, 2, 1, "#f0f0fa"); } }, true));
}
// people: 16 by 22. f: 0 standing, 1 and 2 walking
export function person(look, d, f) {
  const [skin, hair, coat, legs, style, star] = look;
  const hat = style === 10 ? 7 : 0;  // (room for it above the head)
  return once("m" + look.join() + d + f, () => art(18, 24 + hat, p0 => {
    const p = (x, y, w, h, c) => p0(d === "left" ? 18 - (x + 1) - w : x + 1, y + 1 + hat, w, h, c), side = d === "left" || d === "right", up = d === "up", b = f ? 0 : 1, shoe = "#1f1a24", dark = "rgba(16,18,43,.22)";
    if (side) { if (f) { p(4, 17, 3, 3, legs); p(3, 19, 3, 2, shoe); p(9, 17, 3, 3, legs); p(10, 19, 3, 2, shoe); } else { p(6, 17, 4, 3, legs); p(6, 20, 5, 1, shoe); } }
    else { p(4, 17, 3, f === 1 ? 2 : 3, legs); p(4, f === 1 ? 19 : 20, 3, 1, shoe); p(9, 17, 3, f === 2 ? 2 : 3, legs); p(9, f === 2 ? 19 : 20, 3, 1, shoe); }
    p(side ? 5 : 4, 9 + b, side ? 6 : 8, 8, coat); p(side ? 5 : 4, 15 + b, side ? 6 : 8, 2, dark);
    if (side) { const a = f === 1 ? 5 : f === 2 ? 9 : 7; p(a, 10 + b, 3, 5, coat); p(a, 10 + b, 1, 5, dark); p(a, 14 + b, 3, 1, "#8ff5dd"); p(a, 15 + b, 3, 1, skin); }
    else { p(2, 10 + b, 2, 5, coat); p(12, 10 + b, 2, 5, coat); p(2, 15 + b, 2, 1, skin); p(12, 14 + b, 2, 1, "#8ff5dd"); p(12, 15 + b, 2, 1, skin); if (!up) p(7, 9 + b, 2, 6, "rgba(255,255,255,.3)"); }
    p(3, 1 + b, 10, 8, skin);
    if (up) { p(3, b, 10, 8, hair); if (style === 1) p(4, 7 + b, 8, 5, hair); }
    else if (side) { p(3, b, 9, 3, hair); p(3, b, 4, 7, hair); if (style === 1) p(3, 6 + b, 3, 6, hair); p(10, 4 + b, 1, 2, "#1f1a24"); }
    else { p(3, b, 10, 3, hair); p(3, b, 1, 6, hair); p(12, b, 1, 6, hair); if (style === 1) { p(2, 3 + b, 2, 8, hair); p(12, 3 + b, 2, 8, hair); } p(5, 4 + b, 1, 2, "#1f1a24"); p(10, 4 + b, 1, 2, "#1f1a24"); }
    if (style === 2) p(6, 0, 4, 1 + b, hair);
    if (style === 3 && !up) p(side ? 7 : 4, 7 + b, side ? 5 : 8, 3, hair);
    if (style === 5) { p(2, b, 12, 3, coat); p(2, b, 2, 9, coat); p(12, b, 2, 9, coat); if (up) p(3, b, 10, 9, coat); if (side) p(4, b, 4, 9, coat); p(4, b, 8, 1, "rgba(255,255,255,.25)"); }
    if (style === 6) { p(1, 2 + b, 14, 2, "#e8c46a"); p(4, b - 1, 8, 3, "#f3d98a"); p(4, 1 + b, 8, 1, "#d9553f"); }
    if (style === 7) { p(3, b, 10, 3, "#facc48"); p(2, 3 + b, 12, 1, "#d9a02a"); if (!up) { p(side ? 10 : 7, b, 2, 2, "#fff"); } }
    if (style === 8) { p(3, b, 10, 3, "#f0f0fa"); p(3, 3 + b, 10, 1, "#28304f"); if (!up) p(side ? 9 : 7, 1 + b, 2, 1, "#facc48"); }
    if (style === 9) { p(4, b - 1, 8, 1, "#33304f"); p(2, 3 + b, 2, 4, "#6cb6ff"); if (!side) p(12, 3 + b, 2, 4, "#6cb6ff"); }
    if (style === 10) { p(3, b, 10, 2, hair); for (let i = 0; i < 6; i++) p(4 + (i >> 1) + (i & 1), b - 1 - i, 8 - 2 * (i >> 1) - 2 * (i & 1), 1, ["#ff6f91", "#ff6f91", "#fff6d0", "#ff6f91", "#6cd0ff", "#6cd0ff"][i]); p(7, b - 7, 2, 2, "#facc48"); }
    if (star) for (const [x, y] of [[5, 11], [9, 13], [6, 15]]) p(x, y + b, 1, 1, "#ffe9a0");
    if (style === 4) { p(3, b, 10, 3, "#d9553f"); p(3, 2 + b, 10, 1, "#f3e3c8"); }
  }, true));
}

// ---- the world, going ----
export class World {
  constructor(canvas, hooks, saved) {
    this.c = canvas; this.g = canvas.getContext("2d"); this.k = hooks;
    this.s = { x: 60, y: 53, d: "down", far: 0, lit: 0, beat: {}, seen: [], look: 0, bag: {}, got: {}, jobs: {}, fits: [], fit: null, run: 0, in: null, back: null, coins: 0, home: null, rod: 0, log: {}, camp: null, best: null, cv: 0, cvi: 0, nick: {}, ...(saved || {}) };
    this.maps = [makeMap(), makeFar(), makeShore()]; this.room = null; this.pals = [];
    const H = this.s.home ??= { own: { bed: 1, table: 1 }, put: [["bed", 2, 2], ["table", 7, 5]], tune: null };
    if (!H.den) { if (saved?.home) { H.put = H.put.map(([k, x, y]) => [k, x + 1, y]); if (this.s.in === "home") { this.s.in = null; [this.s.x, this.s.y] = this.s.back || [60, 53]; } } H.den = []; H.yard = []; H.live = {}; }  // (the house got wider in the second version)
    this.s.best = { ...(this.s.best || {}) };
    this.s.camp = { sign: "", book: [], drop: [], out: [], ids: [], gave: {}, ...(this.s.camp || {}) };
    if (this.s.in === "camp") { this.s.in = null; [this.s.x, this.s.y] = this.s.back || [60, 53]; }  // (home from visiting)
    for (const id of ["den", "yard"]) H[id] = makeRoom(id, H[id]).furn.slice(ROOMS[id].furn.length);
    H.put = makeRoom("home", H.put).furn;  // whatever's in the way of a new door goes back in the pile
    if (this.s.in && ROOMS[this.s.in]) this.furnish(); else this.s.in = null;
    this.want = null; this.moving = 0; this.from = [this.s.x, this.s.y]; this.foot = 0; this.cool = 4; this.steps = 0; this.rustle = []; this.friends = []; this.tail = null; this.zone = -1; this.stop = 0;
    if (blocked(this.tile(this.s.x, this.s.y))) { this.s.x = 60; this.s.y = 53; this.s.far = 0; this.s.in = null; }
    this.settle();
  }
  // indoors: the room, and whoever lives there
  furnish() { this.room = makeRoom(this.s.in, OWN.includes(this.s.in) ? this.s.home[this.s.in === "home" ? "put" : this.s.in] : this.s.in === "camp" ? this.camp.yard : []); }
  callPals() {
    const m = this.room;
    this.pals = this.s.in === "camp" ? this.camp.pals.map(p => ({ ...p })) : this.s.in && m.own ? this.k.pals(this.s.in) : [];
    this.pals.forEach((p, i) => { p.x = -9; for (let n = 0; n < 80; n++) { const x = 1 + Math.floor(Math.random() * (m.w - 2)), y = 2 + Math.floor(Math.random() * (m.h - 3)); if (this.open(x, y) && !this.byDoor(x, y) && !(x === this.s.x && y === this.s.y) && !this.pals.some((q, j) => j < i && q.x === x && q.y === y)) { p.x = p.fx = x; p.y = p.fy = y; p.on = 0; p.next = Math.random() * 3000; return; } } });
    this.pals = this.pals.filter(p => p.x >= 0);
  }
  byDoor(x, y) { return this.room.exits.some(e => Math.abs(e[0] - x) + Math.abs(e[1] - y) <= 1); }
  enter(id, x, y, d) { if (!this.s.in) this.s.back = [this.s.x, this.s.y]; this.s.in = id; this.furnish(); const e = this.room.exits[0]; this.s.x = x ?? e[0]; this.s.y = y ?? e[1] - 1; this.s.d = d || "up"; this.settle(); this.callPals(); this.k.save(this.s); }
  leave() { [this.s.x, this.s.y] = this.s.back || [60, 53]; this.s.in = null; this.pals = []; this.s.d = "down"; this.settle(); this.zone = -1; this.cool = 6; this.k.save(this.s); this.look(); }
  amble(dt, now) {  // the ones at home wander about
    for (const p of this.pals) {
      if (p.on > 0) { p.on = Math.max(0, p.on - dt / 520); continue; }
      if (p.next === undefined || now < p.next) { p.next ??= now + 2000; continue; }
      p.next = now + 900 + Math.random() * 4200;
      const [dx, dy] = Object.values(D)[Math.floor(Math.random() * 4)], x = p.x + dx, y = p.y + dy, f = this.facing();
      if (!this.walkable(x, y) || this.byDoor(x, y) || (x === this.s.x && y === this.s.y) || (f && f.p === p)) continue;
      p.fx = p.x; p.fy = p.y; p.x = x; p.y = y; p.on = 1;
    }
  }
  get m() { return this.s.in ? this.room : this.maps[+this.s.far || 0]; }
  told() {  // whoever's part of the story, wherever they are just now
    return this.k.cast(+this.s.far || 0, this.s.in).map(p => { if (!p.near) return p; const [x, y] = (this.stood ??= {})[p.id + p.near] ??= roomy(this.m, ...p.near); return { ...p, x, y }; });
  }
  tile(x, y) { const m = this.m; return x < 0 || y < 0 || x >= m.w || y >= m.h ? TREE : m.t[y * m.w + x]; }
  settle() { this.tail = [this.s.x, this.s.y, this.s.x, this.s.y]; this.from = [this.s.x, this.s.y]; this.rustle = []; this.moving = 0; }
  folk() { const g = this.s.in ? null : this.guest(); return this.s.in ? [...this.room.folk, ...this.told()] : [...this.told(), ...(this.s.far ? [] : this.home()), ...(this.s.far ? [] : this.friends), ...(g ? [g] : []), ...(this.party ? [HOST] : this.rose ? [ROMY] : [])]; }
  home() { const out = this.told().filter(p => p.vale); return out.length ? this.m.folk.filter(p => !out.some(q => q.id === p.id)) : this.m.folk; }  // (whoever's gone dancing isn't where they usually are)
  get rose() { return !this.s.far && this.k.rose(); }  // Valentine's Day
  get party() { return !this.s.far && this.k.party(); }  // New Year's Eve, in the village
  crate(x, y) { return !this.s.in && (this.party || this.rose) && x === CRATE[0] && y === CRATE[1]; }
  light(now) { (this.shots ??= []).push({ at: now, s: Math.floor(Math.random() * 1e6) }); if (this.shots.length > 6) this.shots.shift(); }
  guest() {  // Corvin, wherever he is today: off the road, with room to walk round him
    const c = this.k.guest(); if (!c || (c.far || 0) !== (+this.s.far || 0)) return null;
    if (c.boat) c.near = [this.m.boat[0], this.m.boat[1] - 3];
    const key = c.near.join() + (c.far || 0);
    if (this.stand?.key !== key) { const [x, y] = roomy(this.m, ...c.near); this.stand = { key, x, y }; }
    return { ...c, x: this.stand.x, y: this.stand.y, d: "down" };
  }
  who(x, y) { return this.folk().find(f => f.x === x && f.y === y); }
  cup(x, y) { return !this.s.in && !this.s.far && x === CUP[0] && y === CUP[1]; }
  open(x, y) { return !blocked(this.tile(x, y)) && !this.who(x, y) && !this.crate(x, y) && !this.cup(x, y); }
  walkable(x, y) { return this.open(x, y) && !this.pals.some(p => p.x === x && p.y === y); }
  setFriends(list) { const spot = [[58, 52], [57, 49], [63, 51], [58, 47], [62, 47], [56, 51], [64, 49], [60, 54]]; this.friends = list.slice(0, spot.length).map((f, i) => ({ ...f, x: spot[i][0], y: spot[i][1], d: ["right", "right", "left", "down", "down", "right", "left", "up"][i], look: LOOKS[(f.name.charCodeAt(0) + f.name.length) % LOOKS.length] })).filter(f => !(f.x === this.s.x && f.y === this.s.y)); }
  facing() {  // what's in front: a person, a stone, a sign, the arch or the fire
    const [dx, dy] = D[this.s.d], x = this.s.x + dx, y = this.s.y + dy, m = this.m, f = this.who(x, y);
    if (f) return f.friend !== undefined ? { kind: "friend", f } : { kind: "folk", f };
    if (m.room) {
      const p = this.pals.find(q => q.x === x && q.y === y); if (p) return { kind: "pal", p };
      const at = q => x >= q[1] && y >= q[2] && x < q[1] + FURN[q[0]].w && y < q[2] + FURN[q[0]].d, q = m.furn.find(q => !FURN[q[0]].flat && at(q)) || m.furn.find(at);
      if (q && q[0] === "counter") return { kind: "folk", f: m.folk[0] };
      if (q) return { kind: "furn", q };
      if (m.out && m.own && this.tile(x, y) === WATER && this.k.rod()) return { kind: "water", x, y, land: 9 };
      return m.own && x >= 0 && y >= 0 && x < m.w && y < m.h - 1 && [NONE, BLOOM].includes(m.t[y * m.w + x]) && this.k.spare() ? { kind: "floor", x, y } : null;
    }
    if (dy < 0) { const b = m.builds.find(b => y === b.y + b.h - 1 && (x === b.x + 1 || x === b.x + 2)); if (b) return { kind: "door", b, id: DOORS[b.kind] }; }
    const st = m.stones.find(q => q.x === x && q.y === y); if (st) return { kind: "stone", land: st.land };
    const sg = m.signs.find(q => q.x === x && q.y === y); if (sg) return { kind: "sign", land: sg.land };
    if (m.boat && x === m.boat[0] && y === m.boat[1] && this.k.boat()) return { kind: "boat" };
    if (m.bench && y === m.bench[1] && (x === m.bench[0] || x === m.bench[0] + 1)) return { kind: "bench" };
    if (m.gate && y === m.gate[1] && (x === m.gate[0] || x === m.gate[0] + 1)) return { kind: "gate" };
    if (m.fire && x === m.fire[0] && y === m.fire[1]) return { kind: "fire" };
    if (this.crate(x, y)) return { kind: this.party ? "crate" : "cart" };
    if (this.cup(x, y)) return { kind: "cup" };
    const th = m.things.find(q => q.x === x && q.y === y); if (th) return { kind: th.kind, q: th };
    if ((!m.far || m.shore) && this.tile(x, y) === WATER && this.k.rod()) { const land = Math.floor(m.z[y * m.w + x] / 3); if (land !== 2) return { kind: "water", x, y, land }; }
    return null;
  }
  // lost things: they lie where they lie once somebody's asked you to look
  finds() { return this.m.spots.map((q, i) => { const n = this.m.spots.slice(0, i).filter(o => o.land === q.land).length, id = this.k.lost(q.land, n); return id ? { ...q, item: id, n } : null; }).filter(Boolean); }
  jump(x, y) { this.s.in = null; this.pals = []; this.s.far = 0; this.s.x = x; this.s.y = y; this.s.d = "down"; this.settle(); this.zone = -1; this.cool = 6; this.k.save(this.s); this.look(); }
  go(far, x, y, d) { const from = this.s.far; this.s.in = null; this.pals = []; this.s.far = far; [this.s.x, this.s.y] = x !== undefined ? [x, y] : far === 2 ? this.maps[2].start : far ? (from === 2 ? [this.maps[1].boat[0], this.maps[1].boat[1] - 1] : [17, 17]) : [GATE[0], GATE[1] + 2]; this.s.d = d || (far === 2 || from === 2 ? "up" : "down"); this.settle(); this.zone = -1; this.cool = 6; this.k.save(this.s); this.look(); }
  look() { if (this.s.in) return; const z = this.m.z[this.s.y * this.m.w + this.s.x]; if (z !== this.zone) { this.zone = z; if (!this.s.seen.includes(z)) this.s.seen.push(z); this.k.zone(z); } }
  tick(now) {
    const dt = Math.min(60, now - (this.last || now)); this.last = now;
    if (this.stop > now) return;
    if (this.pals.length) this.amble(dt, now);
    if (this.fish) { this.fishing(dt, now); return; }
    if (this.moving) {
      this.moving -= dt / (this.s.run ? 128 : 205);
      if (this.moving <= 0) { this.moving = 0; this.arrived(now); }
    }
    if (!this.moving && this.want && this.stop <= now) {
      const [dx, dy] = D[this.want], x = this.s.x + dx, y = this.s.y + dy;
      const pal = this.pals.find(p => p.x === x && p.y === y);
      if (!pal || this.s.d !== this.want) this.bump = now;  // (a moment to say hi, then it lets you by)
      this.s.d = this.want;
      if (this.open(x, y) && (!pal || (now - this.bump > 180 && !pal.on))) {
        if (pal) { pal.fx = x; pal.fy = y; pal.x = this.s.x; pal.y = this.s.y; pal.on = 1; pal.next = now + 2500; } this.tail = [this.tail[2], this.tail[3], this.s.x, this.s.y]; this.from = [this.s.x, this.s.y]; this.s.x = x; this.s.y = y; this.moving = 1; this.foot ^= 1; if (this.foot || this.tile(x, y) === BRUSH) this.k.step(this.tile(x, y)); }
    }
    // something moves in the brush nearby
    if (!this.s.in && now > (this.nextRustle || 0)) {
      this.nextRustle = now + 2200;
      this.rustle = this.rustle.filter(r => r.until > now && Math.hypot(r.x - this.s.x, r.y - this.s.y) < 12);
      if (this.rustle.length < 2) for (let i = 0; i < 30; i++) { const x = this.s.x + Math.floor(Math.random() * 13) - 6, y = this.s.y + Math.floor(Math.random() * 13) - 6; if (this.tile(x, y) === BRUSH && Math.hypot(x - this.s.x, y - this.s.y) > 2) { this.rustle.push({ x, y, until: now + 16000, s: Math.random() * 999 }); if (Math.hypot(x - this.s.x, y - this.s.y) < 5) this.k.rustle(); break; } }
    }
  }
  arrived(now) {
    this.steps++; if (this.cool > 0) this.cool--;
    this.look();
    if (this.steps % 25 === 0) this.k.save(this.s);
    if (this.s.in) { const e = this.room.exits.find(e => e[0] === this.s.x && e[1] === this.s.y); if (e) { this.want = null; this.stop = now + 600; this.k.out(e); } return; }
    const found = this.finds().find(q => q.x === this.s.x && q.y === this.s.y);
    if (found) { this.k.found(found); return; }
    if (this.tile(this.s.x, this.s.y) !== BRUSH) return;
    const r = this.rustle.findIndex(q => q.x === this.s.x && q.y === this.s.y);
    if (r >= 0 || (!this.cool && Math.random() < .045)) { if (r >= 0) this.rustle.splice(r, 1); this.cool = 8; this.want = null; this.stop = now + 100; this.k.save(this.s); this.k.meet(); }
  }
  // ---- fishing: wait for it, pull when it bites, then keep the mark inside the green till it's in ----
  cast(q, f, now) { this.want = null; this.fish = { ...q, f, phase: "wait", t0: now, bite: now + f.wait, dips: [.35, .62, .85].map(k => now + f.wait * k), hold: false, m: 30, z: 50, v: 0, p: 38 }; }
  pull(on) {  // the button, down or up
    const F = this.fish; if (!F) return;
    if (on && F.phase === "wait") { this.fish = null; this.k.fishEnd("early"); return; }
    if (on && F.phase === "bite") { F.phase = "reel"; F.since = this.last; this.k.fishSay("reel"); }
    F.hold = on;
  }
  fishing(dt, now) {
    const F = this.fish, f = F.f;
    if (F.phase === "wait") {
      if (this.want) { this.fish = null; this.k.fishEnd("left"); return; }
      if (F.dips.length && now > F.dips[0]) { F.dips.shift(); F.dip = now + 260; this.k.fishSay("dip"); }
      if (now > F.bite) { F.phase = "bite"; F.until = now + [1300, 1100, 950, 850][f.hard]; this.k.fishSay("bite"); }
      return;
    }
    if (F.phase === "bite") { if (now > F.until) { this.fish = null; this.k.fishEnd("slow"); } return; }
    const e = (now - F.since) / 1000, half = [24, 20, 17, 14][f.hard], s = [.7, 1.05, 1.45, 1.9][f.hard];
    F.half = half;
    F.z = 50 + (50 - half) * (.62 * Math.sin(e * s + f.a) + .38 * Math.sin(e * s * 2.3 + f.a * 3));
    F.v = Math.max(-95, Math.min(95, F.v + (F.hold ? 330 : -270) * dt / 1000)); F.m += F.v * dt / 1000;
    if (F.m <= 0 || F.m >= 100) { F.m = F.m <= 0 ? 0 : 100; F.v = 0; }
    const inside = Math.abs(F.m - F.z) <= half; F.in = inside;
    F.p += (inside ? 21 : e < 1.2 ? 0 : -14) * dt / 1000;
    if (inside && now > (F.click || 0)) { F.click = now + 190; this.k.fishSay("click", Math.floor(F.p / 9)); }
    if (F.p >= 100) { this.fish = null; this.k.fishEnd("got", f); } else if (F.p <= 0) { this.fish = null; this.k.fishEnd("lost"); }
  }
  tackle(cx, cy, t, calm) {
    const F = this.fish; if (!F) return;
    const g = this.g, X = this.s.x * T - cx, Y = this.s.y * T - cy, bx = Math.round(F.x * T + 16 - cx), sink = F.phase === "bite" || (F.dip || 0) > this.last ? 5 : 0, by = Math.round(F.y * T + (F.y < this.s.y ? 0 : 18) - cy + sink + (calm ? 0 : 1.5 * Math.sin(t / 380))), side = F.x < this.s.x ? -1 : 1, hx = X + 16 + side * 20, hy = Y - 16;
    g.strokeStyle = "#5f3d24"; g.lineWidth = 3; g.beginPath(); g.moveTo(X + 16 + side * 9, Y + 14); g.lineTo(hx, hy); g.stroke();
    g.strokeStyle = "rgba(240,240,250,.85)"; g.lineWidth = 1; g.beginPath(); g.moveTo(hx, hy); g.quadraticCurveTo((hx + bx) / 2, Math.max(hy, by) + (F.phase === "reel" ? -8 : 10), bx, by); g.stroke();
    g.strokeStyle = "rgba(255,255,255,.55)"; g.beginPath(); g.ellipse(bx, by + 5, 9 + (sink ? 4 : 0), 3, 0, 0, 7); g.stroke();
    g.fillStyle = "#d9553f"; g.fillRect(bx - 4, by - 5, 8, 5); g.fillStyle = "#f0f0fa"; g.fillRect(bx - 4, by, 8, sink ? 1 : 4); g.fillStyle = "#1b1f3b"; g.fillRect(bx - 1, by - 8, 2, 3);
    if (F.phase === "bite") { g.fillStyle = "#1b1f3b"; g.fillRect(X + 7, Y - 54, 18, 30); g.fillStyle = "#facc48"; g.fillRect(X + 13, Y - 49, 6, 13); g.fillRect(X + 13, Y - 33, 6, 5); }
    if (F.phase === "reel") {
      const H1 = 132, L = X > this.c.width / 2 ? X - 62 : X + 48, U = Math.max(74, Math.min(this.c.height - H1 - 12, Y - 60)), at = v => U + H1 - v / 100 * H1;
      g.fillStyle = "#1b1f3b"; g.fillRect(L - 5, U - 5, 46, H1 + 10); g.fillStyle = "#3f8fd0"; g.fillRect(L, U, 20, H1);
      g.fillStyle = F.in ? "#60c46e" : "#44994a"; g.fillRect(L, Math.round(at(F.z + F.half)), 20, Math.round(F.half * 2 / 100 * H1));
      g.fillStyle = "#1b1f3b"; g.fillRect(L - 2, Math.round(at(F.m)) - 4, 24, 8); g.fillStyle = "#fff"; g.fillRect(L, Math.round(at(F.m)) - 2, 20, 4);
      g.fillStyle = "#3a4078"; g.fillRect(L + 26, U, 10, H1); g.fillStyle = F.p < 25 ? "#ff8d85" : "#facc48"; g.fillRect(L + 26, Math.round(at(F.p)), 10, Math.round(F.p / 100 * H1));
    }
  }
  // px: canvas pixels across. min: minute of the day. pet(g, x, y, walking): draws the critter that follows.
  drawRoom(t, min, { pet, partner, calm }) {
    const g = this.g, m = this.room, RW = m.w, RH = m.h, w = this.c.width, h = this.c.height, u = this.moving, X = (this.s.x + (this.from[0] - this.s.x) * u) * T, Y = (this.s.y + (this.from[1] - this.s.y) * u) * T, up = [], glow = [];
    const axis = (size, room, at) => room <= size ? Math.round((room - size) / 2) : Math.round(Math.max(0, Math.min(room - size, at + T / 2 - size / 2)));
    const cx = axis(w, RW * T, X), cy = axis(h, RH * T, Y), put = (im, x, y) => g.drawImage(im, Math.round(x - cx), Math.round(y - cy)), stand = (im, x, y) => put(im, x, y + 48 - im.height), l = light(min);
    const shade = (x, y, r) => { g.fillStyle = "rgba(16,18,43,.25)"; g.fillRect(Math.round(x - r - cx), Math.round(y - 3 - cy), r * 2, 4); g.fillRect(Math.round(x - r + 3 - cx), Math.round(y - 5 - cy), r * 2 - 6, 8); };
    g.imageSmoothingEnabled = false; g.fillStyle = "#12152c"; g.fillRect(0, 0, w, h);
    if (m.out) {  // the yard: grass, a pond, a fence, and the woods behind it
      for (let y = Math.floor(cy / T); y * T < cy + h; y++) for (let x = Math.floor(cx / T); x * T < cx + w; x++) {
        const q = x < 0 || y < 0 || x >= RW || y >= RH ? NONE : m.t[y * RW + x], v = Math.floor(hash(x, y, 70) * 4), beyond = x < 0 || y < 1 || x >= RW || y >= RH;
        if (q === WATER) put(waterTile(0, v, calm ? 0 : (Math.floor(t / 420) + x + y) % 2, m.t[(y - 1) * RW + x] !== WATER ? 1 : 0), x * T, y * T); else put(ground(0, v), x * T, y * T);
        if (q === BLOOM) put(bloom(0, v), x * T, y * T);
        if (q === PATH) put(sideMat(), x * T, y * T);
        if (q === TREE || beyond) up.push([(y + 1) * T - 3, () => put(tree(0, v % 2), x * T - 8, y * T - 34)]);
        else if (q === SOLID && (y === 1 || y === RH - 1)) up.push([(y + 1) * T - 3, () => put(fence(0), x * T, y * T - 8)]);
        else if (q === SOLID && (x === 0 || x === RW - 1)) up.push([(y + 1) * T - 3, () => put(fence(1), x * T, y * T - 8)]);
      }
    } else {
      for (let y = 2; y < RH - 1; y++) for (let x = 0; x < RW; x++) put(plank(m.room, Math.floor(hash(x, y, 80) * 3)), x * T, y * T);
      put(walls(m.room, l.k > .3 ? "#2b2a5c" : "#9bd4ee"), 0, 0);
      if (ROOMS[m.room].side) for (let y = 2; y < RH - 1; y++) for (const x of [0, RW - 1]) if (m.t[y * RW + x] === SOLID) put(sideWall(m.room), x * T, y * T);
      g.fillStyle = "rgba(16,18,43,.22)"; g.fillRect(-cx, 2 * T - cy, RW * T, 6);
      for (const [x, y, to] of m.exits) if (to !== "out") put(sideMat(), x * T, y * T);
      if (m.exits[0][2] === "out") put(mat(), m.exits[0][0] * T, (RH - 1) * T);
    }
    for (const [k, x, y] of m.furn) { const F = FURN[k], go = () => put(furnPic(k), x * T, (y + F.d) * T - F.h * 2); if (F.flat) go(); else up.push([(y + F.d) * T - 3, () => { shade((x + F.w / 2) * T, (y + F.d) * T - 1, F.w * 14); go(); }]); if (F.glow) glow.push([(x + F.w / 2) * T, (y + F.d) * T - F.h * 1.3, 78]); }
    for (const p of this.folk()) { const near = Math.abs(p.x - this.s.x) + Math.abs(p.y - this.s.y) <= 2, d = !near ? p.d : Math.abs(p.x - this.s.x) > Math.abs(p.y - this.s.y) ? (p.x < this.s.x ? "right" : "left") : p.y < this.s.y ? "down" : "up"; up.push([(p.y + 1) * T - 2, () => { shade(p.x * T + 16, p.y * T + 29, 12); stand(person(p.look, d, 0), p.x * T - 2, p.y * T - 18); }]); }
    for (const p of this.pals) { const x = (p.x + (p.fx - p.x) * p.on) * T, y = (p.y + (p.fy - p.y) * p.on) * T, hop = calm ? 0 : p.on ? Math.abs(Math.sin(p.on * 9.4)) * 5 : p.joy > t ? Math.abs(Math.sin((p.joy - t) / 90)) * 9 : 0; up.push([y + T - 4, () => { shade(x + 16, y + 29, 13); partner(g, { c: p }, Math.round(x + 16 - cx), Math.round(y + 28 - hop - cy)); if (p.joy > t) { g.fillStyle = "#f06ea0"; const a = Math.round(x + 16 - cx), b = Math.round(y - 34 - cy - (calm ? 0 : (1 - (p.joy - t) / 1400) * 10)); g.fillRect(a - 6, b, 4, 4); g.fillRect(a + 2, b, 4, 4); g.fillRect(a - 6, b + 2, 12, 4); g.fillRect(a - 4, b + 6, 8, 2); g.fillRect(a - 2, b + 8, 4, 2); } }]); }
    const tx = (this.tail[2] + (this.tail[0] - this.tail[2]) * u) * T, ty = (this.tail[3] + (this.tail[1] - this.tail[3]) * u) * T;
    if (tx !== X || ty !== Y) up.push([ty + T - 2.5, () => { shade(tx + 16, ty + 29, 14); pet(g, tx + 16 - cx, ty + 30 - cy, u > 0); }]);
    up.push([Y + T - 2, () => { shade(X + 16, Y + 29, 12); stand(person(dressed(LOOKS[this.s.look % LOOKS.length], this.s.fit), this.s.d, u > 0 ? (u > .5 ? 1 + this.foot : 0) : 0), X - 2, Y - 18); }]);
    up.sort((a, b) => a[0] - b[0]).forEach(e => e[1]());
    const f = this.facing(); if (f && f.kind === "floor") { g.strokeStyle = "rgba(250,204,72,.8)"; g.lineWidth = 2; g.setLineDash([6, 4]); g.strokeRect(f.x * T - cx + 3, f.y * T - cy + 3, T - 6, T - 6); g.setLineDash([]); }
    if (m.out) {
      if (l.k > .02) { g.globalCompositeOperation = "multiply"; g.fillStyle = `rgb(${l.tint.map(v => Math.round(255 + (v + 40 - 255) * l.k * 1.05)).join()})`; g.fillRect(0, 0, w, h); g.globalCompositeOperation = "lighter"; if (l.k > .2) for (const [x, y, r] of glow) for (let i = 5; i > 0; i--) { g.fillStyle = "rgba(255,214,130,.07)"; g.beginPath(); g.arc(Math.round(x - cx), Math.round(y - cy), r * i / 5, 0, 7); g.fill(); } g.globalCompositeOperation = "source-over"; }
      const sky = this.weather(0); if (sky) this.sky(t, sky, calm);
      this.tackle(cx, cy, t, calm);
    } else if (l.k > .15) { g.save(); g.beginPath(); g.rect(-cx, -cy, RW * T, (RH - 1) * T); g.clip(); g.globalCompositeOperation = "multiply"; g.fillStyle = "rgb(196,186,214)"; g.fillRect(-cx, -cy, RW * T, RH * T); g.globalCompositeOperation = "lighter"; for (const [x, y, r] of glow) for (let i = 5; i > 0; i--) { g.fillStyle = "rgba(255,214,130,.055)"; g.beginPath(); g.arc(Math.round(x - cx), Math.round(y - cy), r * i / 5, 0, 7); g.fill(); } g.restore(); }
  }
  draw(t, min, { pet, partner, calm }) {
    if (this.s.in) return this.drawRoom(t, min, { pet, partner, calm });
    const g = this.g, m = this.m, w = this.c.width, h = this.c.height, u = this.moving, X = (this.s.x + (this.from[0] - this.s.x) * u) * T, Y = (this.s.y + (this.from[1] - this.s.y) * u) * T;
    const cx = Math.round(Math.max(0, Math.min(m.w * T - w, X + T / 2 - w / 2))), cy = Math.round(Math.max(0, Math.min(m.h * T - h, Y + T / 2 - h / 2)));
    const x0 = Math.floor(cx / T), y0 = Math.floor(cy / T), x1 = Math.ceil((cx + w) / T), y1 = Math.ceil((cy + h) / T), f = calm ? 0 : Math.floor(t / 420) % 2;
    const bi = k => m.far ? 6 : Math.floor(m.z[k] / 3), put = (im, x, y) => g.drawImage(im, Math.round(x - cx), Math.round(y - cy)), stand = (im, x, y) => put(im, x, y + 48 - im.height), glow = [];
    g.imageSmoothingEnabled = false;
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
      const k = y * m.w + x, q = this.tile(x, y), b = bi(k), v = Math.floor(hash(x, y, 70) * 4), px = x * T, py = y * T;
      if (q === WATER) { const above = this.tile(x, y - 1); put(waterTile(b, v, (f + x + y) % 2, y > 0 && above !== WATER && above !== BRIDGE && b !== 6 ? 1 : 0), px, py); if (b === 2 || b === 5) glow.push([px + 16, py + 16, 26, b === 2 ? "255,120,40" : "90,230,200", .1]); continue; }
      if (q === BRIDGE) { put(waterTile(b, v, 0, 0), px, py); put(bridge(b), px, py); continue; }
      if (q === PATH) { const e = (i, j) => { const r = this.tile(x + i, y + j); return r !== PATH && r !== BRIDGE && r !== SOLID ? 1 : 0; }; put(pathTile(b, v, e(0, -1) | e(0, 1) << 1 | e(-1, 0) << 2 | e(1, 0) << 3), px, py); continue; }
      if (m.fire && x === m.fire[0] && y === m.fire[1]) { put(pathTile(b, v, 0), px, py); continue; }
      put(ground(b, v), px, py);
      if (q === BLOOM) { put(bloom(b, v), px, py); if (b >= 5) glow.push([px + 12, py + 14, 20, "140,245,221", .16]); }
      if (q === BRUSH) { const r = this.rustle.find(r => r.x === x && r.y === y); put(brush(b, 0, r && Math.floor(t / 110) % 5 < 3 ? Math.floor(t / 110) % 2 : 0), px, py); }
    }
    // everything that stands up, from the back to the front
    const walk = this.moving > 0, tx = (this.tail[2] + (this.tail[0] - this.tail[2]) * u) * T, ty = (this.tail[3] + (this.tail[1] - this.tail[3]) * u) * T, up = [];
    const foots = walk ? (u > .5 ? 1 + this.foot : 0) : 0;
    for (const b of m.builds) if (b.x < x1 + 1 && b.x + b.w > x0 - 1 && b.y < y1 + 3 && b.y + b.h > y0 - 1) { const cot = b.kind >= 20, lit = cot ? (this.k.lamps() > 1 || (this.k.lamps() && b.kind < 23) ? 1 : 0) : 1; up.push([(b.y + b.h) * T - 2, () => put(cot ? cottage(b.kind, lit) : house(b), b.x * T, b.y * T - 44)]); if (lit && (b.kind >= 10 || b.s % 2)) glow.push([(b.x + 2) * T, (b.y + 2) * T, 70, "255,214,120", .2]); }
    for (let y = y0 - 0; y < y1 + 2; y++) for (let x = x0 - 1; x < x1 + 1; x++) {
      if (x < 0 || y < 0 || x >= m.w || y >= m.h) continue;
      const q = this.tile(x, y), b = bi(y * m.w + x), v = Math.floor(hash(x, y, 71) * 2);
      if (q === TREE) up.push([(y + 1) * T - 3, () => put(tree(b, v), x * T - 8, y * T - 34)]);
      if (q === ROCK) { up.push([(y + 1) * T - 3, () => put(rock(b, v), x * T - 4, y * T - 18)]); if (b === 4 && v) glow.push([x * T + 8, y * T, 52, "255,214,120", .34]); if (b === 6) glow.push([x * T + 16, y * T, 44, "180,150,255", .25]); }
      if (q === BRUSH) up.push([(y + 1) * T - 1, () => { const r = this.rustle.find(r => r.x === x && r.y === y), sh = r && Math.floor(t / 110) % 5 < 3; if (r) { const o = Math.floor(t / 700 + r.s) % 4; if (o) { g.fillStyle = "#fff"; for (const e of [9, 19]) g.fillRect(x * T + e - cx, y * T + 12 - cy, 4, 6); g.fillStyle = "#1b1f3b"; for (const e of [9, 19]) g.fillRect(x * T + e + (o === 2 ? 2 : 0) - cx, y * T + 14 - cy, 2, 4); } } put(brush(b, 1, sh ? Math.floor(t / 110) % 2 : 0), x * T, y * T); }]);
    }
    for (const s of m.signs) up.push([(s.y + 1) * T - 2, () => put(sign(), s.x * T, s.y * T - 10)]);
    for (const s of m.stones) { const on = s.land === 6 ? this.k.lamps() > 1 : this.s.lit >> s.land & 1; up.push([(s.y + 1) * T - 2, () => put(stone(s.land, on), s.x * T - 8, s.y * T - 50)]); if (on) glow.push([s.x * T + 16, s.y * T - 10, 96, "255,226,140", .42]); }
    for (const [x, y] of m.lamps || []) { const on = this.k.lamps() ? 1 : 0; up.push([(y + 1) * T - 2, () => put(lampPost(on), x * T + 4, y * T - 36)]); if (on) glow.push([x * T + 16, y * T - 26, 96, "255,226,140", .42]); }
    if (m.bench) up.push([(m.bench[1] + 1) * T - 12, () => put(furnPic("bench"), m.bench[0] * T, m.bench[1] * T - 8)]);
    if (m.boat && this.k.boat()) { const [bx, by] = m.boat; up.push([(by + 1) * T - 1, () => put(boat(), bx * T - (m.shore ? 0 : 18), by * T + (calm ? 0 : Math.round(1.5 * Math.sin(t / 700))))]); glow.push([bx * T + (m.shore ? 60 : 42), by * T + 4, 70, "255,226,140", .4]); }
    if (m.gate) { const [gx, gy] = m.gate, on = m.far || this.s.lit === 63; up.push([(gy + 1) * T - 2, () => put(arch(on ? 1 : 0), gx * T - 8, gy * T - 58)]); if (on) glow.push([gx * T + 32, gy * T - 10, 110, "190,160,255", .4]); }
    for (const q of m.things) if (q.x > x0 - 2 && q.x < x1 + 1 && q.y > y0 - 2 && q.y < y1 + 2) up.push([(q.y + 1) * T - 2, () => { shade(q.x * T + 16, q.y * T + 28, 14); if (q.kind === "chest") put(chest(this.s.got[q.id] ? 1 : 0), q.x * T - 2, q.y * T - 6); else put(bush(q.land, this.k.ripe(q) ? 1 : 0), q.x * T - 4, q.y * T - 10); }]);
    for (const q of this.finds()) { up.push([(q.y + 1) * T - 4, () => put(lost(f), q.x * T + 2, q.y * T + (calm ? 0 : Math.round(2 * Math.sin(t / 260))))]); glow.push([q.x * T + 16, q.y * T + 14, 44, "255,240,170", .4]); }
    if (m.fire) { const [fx, fy] = m.fire; up.push([(fy + 1) * T - 2, () => put(fire(f), fx * T - 4, fy * T - 10)]); glow.push([fx * T + 16, fy * T + 8, 120 + f * 5, "255,170,80", .5]); }
    const shade = (x, y, r) => { g.fillStyle = "rgba(16,18,43,.28)"; g.fillRect(Math.round(x - r - cx), Math.round(y - 3 - cy), r * 2, 4); g.fillRect(Math.round(x - r + 3 - cx), Math.round(y - 5 - cy), r * 2 - 6, 8); };
    const party = this.party, close = party ? Math.max(0, 1 - Math.hypot(this.s.x - 60, this.s.y - 50) / 34) : 0;
    if (!this.s.far) { up.push([(CUP[1] + 1) * T - 2, () => { shade(CUP[0] * T + 16, CUP[1] * T + 29, 15); cupTable(g, Math.round(CUP[0] * T - cx), Math.round(CUP[1] * T - cy), t, calm); }]); glow.push([CUP[0] * T + 16, CUP[1] * T - 4, 40, "255,226,140", .3]); }
    if (party) dress(g, cx, cy, T, t, calm, up, glow);
    if (this.rose) { deck(g, cx, cy, T, t, calm, up, glow); up.push([(CRATE[1] + 1) * T - 2, () => { shade(CRATE[0] * T + 17, CRATE[1] * T + 29, 18); cart(g, Math.round(CRATE[0] * T - cx), Math.round(CRATE[1] * T - cy)); }]); }
    for (const p of this.folk()) if (p.x > x0 - 3 && p.x < x1 + 2 && p.y > y0 - 2 && p.y < y1 + 3) {
      const near = Math.abs(p.x - this.s.x) + Math.abs(p.y - this.s.y) === 1, d = near ? (p.x < this.s.x ? "right" : p.x > this.s.x ? "left" : p.y < this.s.y ? "down" : "up") : p.d;
      up.push([(p.y + 1) * T - 2, () => { shade(p.x * T + 16, p.y * T + 29, 12); stand(person(party && Math.hypot(p.x - 60, p.y - 50) < 13 ? [...p.look.slice(0, 4), 10] : p.look, d, 0), p.x * T - 2 + (p.sway && !calm ? Math.round(3 * Math.sin(t / 640)) : 0), p.y * T - 18); const mk = p.friend !== undefined ? "#60c46e" : p.hi || p.id === "romy" || p.id === "maro" ? this.k.mark(p) : null; if (mk) { const o = calm ? 0 : Math.round(2 * Math.sin(t / 300)); g.fillStyle = "#1b1f3b"; g.fillRect(p.x * T + 11 - cx, p.y * T - 36 + o - cy, 10, 14); g.fillStyle = mk; g.fillRect(p.x * T + 14 - cx, p.y * T - 34 + o - cy, 4, 6); g.fillRect(p.x * T + 14 - cx, p.y * T - 26 + o - cy, 4, 2); } }]);
      if (p.friend !== undefined) up.push([(p.y + 1) * T - 4, () => partner(g, p, (p.x + (p.d === "left" ? 1 : p.d === "right" ? -1 : 1)) * T + 16 - cx, p.y * T + 28 - cy)]);
    }
    if (tx !== X || ty !== Y) up.push([ty + T - 2.5, () => { shade(tx + 16, ty + 29, 14); pet(g, tx + 16 - cx, ty + 30 - cy, walk); }]);
    up.push([Y + T - 2, () => { shade(X + 16, Y + 29, 12); stand(person(dressed(LOOKS[this.s.look % LOOKS.length], this.s.fit), this.s.d, foots), X - 2, Y - 18); }]);
    up.sort((a, b) => a[0] - b[0]).forEach(e => e[1]());
    // the time of day, and what glows in it
    const l = m.far ? { tint: [60, 60, 130], k: .35 } : light(min);
    if (l.k > .02) {
      g.globalCompositeOperation = "multiply"; g.fillStyle = `rgb(${l.tint.map(v => Math.round(255 + (v + 40 - 255) * l.k * 1.05)).join()})`; g.fillRect(0, 0, w, h);
      g.globalCompositeOperation = "lighter";
      if (l.k > .2) for (const [x, y, r, col, a] of glow) for (let i = 5; i > 0; i--) { g.fillStyle = `rgba(${col},${a * l.k * .22})`; g.beginPath(); g.arc(Math.round(x - cx), Math.round(y - cy), r * i / 5, 0, 7); g.fill(); }
      g.globalCompositeOperation = "source-over";
    }
    if (m.far && this.k.lamps() > 1) this.holder(t, X, Y, calm);
    if (this.shine && t - this.shine < 5200) { const u = (t - this.shine) / 5200; g.fillStyle = `rgba(255,250,225,${(.55 * (1 - u) ** 2).toFixed(3)})`; g.fillRect(0, 0, w, h); for (let i = 0; i < 4; i++) { const v = u * 1.7 - i * .16; if (v > 0 && v < 1) { g.strokeStyle = `rgba(255,240,190,${(.7 * (1 - v)).toFixed(3)})`; g.lineWidth = 6; g.beginPath(); g.arc(21.5 * T - cx, 8 * T - cy, v * Math.max(w, h), 0, 7); g.stroke(); } } }
    const sky = this.weather(Math.floor(this.zone / 3)); if (sky) this.sky(t, sky, calm);
    if (party) {  // over the whole Reach, and best from the square
      const n = this.k.party();
      fireworks(g, w, h * .62, t, close > .3 ? n + 1 : 1, calm, s => this.k.bang(s, close > .3 ? 1 : .35), this.lit ??= [], 4);
      for (const q of this.shots || []) { const u = (t - q.at) / 2600, x = CRATE[0] * T + 16 - cx, y0 = CRATE[1] * T - cy, y1 = Math.max(60, y0 - 210); if (u < 0 || u > 1) continue; if (u < .3) { const v = u / .3; g.fillStyle = "#fff6d0"; g.fillRect(Math.round(x + 2 * Math.sin(v * 20)), Math.round(y0 + (y1 - y0) * v), 4, 8); g.fillStyle = "#ffa03c"; g.fillRect(Math.round(x), Math.round(y0 + (y1 - y0) * v + 10), 2, 12); } else { if (!q.bang) { q.bang = 1; this.k.bang(q.s, 1.2); } burst(g, x, y1, (u - .3) / .7, q.s, 130, 4); } }
    }
    if (this.rose) petals(g, w, h, t, calm);
    this.tackle(cx, cy, t, calm);
  }
  holder(t, X, Y, calm) {  // it's still up there, going round: a shape made of stars
    const g = this.g, w = this.c.width, h = this.c.height, s = calm ? 9000 : t, q = (s / 90000) % 1, ox = w * (1.7 - 2.6 * q) - X * .12 + 60, oy = h * .3 + 24 * Math.sin(s / 7000) - Y * .1 + 60;
    for (let i = 0; i < 46; i++) { const a = i / 45, side = i % 2 ? 1 : -1, x = ox + a * 330, fat = 56 * Math.sin(Math.PI * Math.min(1, a * 1.25 + .06)) ** .8, y = oy + side * fat * (a > .8 ? .25 : 1) + 13 * Math.sin(s / 1500 + a * 4) + (a > .86 ? side * (a - .86) * 330 : 0), on = .3 + .3 * Math.sin(s / 800 + i * 1.7); g.fillStyle = `rgba(226,214,255,${on.toFixed(2)})`; g.fillRect(Math.round(x / 2) * 2, Math.round(y / 2) * 2, i % 5 ? 2 : 4, i % 5 ? 2 : 4); }
    g.fillStyle = "rgba(255,236,170,.75)"; g.fillRect(Math.round(ox + 42), Math.round(oy - 10 + 13 * Math.sin(s / 1500 + .5)), 4, 4);
  }
  // what the sky's doing over a land: changes on the hour, the same for everybody
  weather(land, now = Date.now()) {
    if (land === 0 && (this.party || this.rose)) return null;  // (Fizz has arranged for a clear night)
    if (this.s.far || (this.s.in && !ROOMS[this.s.in].out)) return null;
    const h = Math.floor(now / 3600000), r = hash(h % 100003, land, 95), mo = new Date(now).getMonth(), wet = [.24, .3, 0, .24, .34, 0][land], cold = mo === 11 || mo < 2;
    if (r < wet) return cold && (land === 0 || land === 3) ? "snow" : "rain";
    if (land === 2) return r < .45 ? "ash" : null;
    if (land === 5) return r < .7 ? "motes" : "fog";
    return (land === 1 || land === 3) && r > .78 ? "fog" : null;
  }
  sky(t, kind, calm) {
    const g = this.g, w = this.c.width, h = this.c.height, n = Math.round(w * h / 2600), ox = this.s.x * T, oy = this.s.y * T;
    if (calm) t = 0;
    if (kind === "fog") { for (let i = 0; i < 7; i++) { const y = (i * h / 6 + 20 * Math.sin(t / 5200 + i)) | 0, x = ((t / (60 + i * 9) + i * 170) % (w + 400)) - 300; g.fillStyle = "rgba(220,228,244,.055)"; for (let k = 0; k < 7; k++) g.fillRect((x + k * 22 + (k * i % 3) * 8) | 0, y + (k * 7 >> 1) * 2, 330 - k * 44, 64 - (k * 7 >> 1) * 4); } g.fillStyle = "rgba(200,210,232,.16)"; g.fillRect(0, 0, w, h); return; }
    if (kind === "rain") { g.fillStyle = "rgba(24,32,74,.16)"; g.fillRect(0, 0, w, h); }
    for (let i = 0; i < n; i++) {
      const a = hash(i, 1, 96), b = hash(i, 2, 96);
      if (kind === "rain") { const y = (b * h * 7 + t * (.62 + a * .2)) % (h + 20) - 10, x = (a * w * 9 - y * .22 + w) % w; g.fillStyle = "rgba(190,216,255,.5)"; g.fillRect(x | 0, y | 0, 2, 8); g.fillRect((x - 1) | 0, (y + 6) | 0, 2, 4); }
      else if (kind === "snow") { const y = (b * h * 5 + t * (.03 + a * .03)) % (h + 8) - 4, x = (a * w * 7 + 10 * Math.sin(t / 900 + i)) % w; g.fillStyle = "rgba(255,255,255,.85)"; g.fillRect(x | 0, y | 0, i % 3 ? 2 : 4, i % 3 ? 2 : 4); }
      else if (kind === "ash") { if (i % 2) continue; const y = h - (b * h * 5 + t * (.02 + a * .03)) % (h + 8), x = (a * w * 7 + 14 * Math.sin(t / 1100 + i)) % w; g.fillStyle = i % 4 ? "rgba(90,70,74,.6)" : "rgba(255,150,70,.9)"; g.fillRect(x | 0, y | 0, 2, 2); }
      else if (kind === "motes") { if (i % 3) continue; const x = (a * w * 5 + 18 * Math.sin(t / 2100 + i) - ox * .5 % w + w * 9) % w, y = (b * h * 5 + 14 * Math.cos(t / 1700 + i * 2) - oy * .5 % h + h * 9) % h; g.fillStyle = `rgba(143,245,221,${(.35 + .35 * Math.sin(t / 600 + i)).toFixed(2)})`; g.fillRect(x | 0, y | 0, 4, 4); }
    }
  }
  chart(c) {  // the whole Reach on a small canvas; places you haven't been stay dark
    const m = this.maps[0]; c.width = W * 2; c.height = H * 2;
    const g = c.getContext("2d");
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const k = y * W + x, q = m.t[k], p = PAL[Math.floor(m.z[k] / 3)], seen = this.s.seen.includes(m.z[k]); g.fillStyle = !seen ? (q === PATH || q === BRIDGE ? "#3a4078" : "#232850") : q === PATH || q === BRIDGE ? "#f3e3c8" : q === BRUSH ? p[6] : q === TREE ? p[8] : q === WATER ? p[12] : q === SOLID || q === ROCK ? "#5a5f86" : p[0]; g.fillRect(x * 2, y * 2, 2, 2); }
    const dot = (x, y, r, col) => { g.fillStyle = "#1b1f3b"; g.fillRect(x * 2 - r - 1, y * 2 - r - 1, 2 * r + 3, 2 * r + 3); g.fillStyle = col; g.fillRect(x * 2 - r, y * 2 - r, 2 * r + 1, 2 * r + 1); };
    m.stones.forEach(s => dot(s.x, s.y, 3, this.s.lit >> s.land & 1 ? "#facc48" : "#8d91b8")); dot(60, 50, 3, "#ff8a5c"); dot(GATE[0], GATE[1], 3, this.s.lit === 63 ? "#c4a0ff" : "#8d91b8");
    if (!this.s.far) { const [x, y] = this.s.in ? this.s.back : [this.s.x, this.s.y]; dot(x, y, 4, "#ffffff"); }
  }
}
export { LANDS, LOOKS };
