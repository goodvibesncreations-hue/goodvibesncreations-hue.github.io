// The Friends' Cup: a week-long tournament, Sunday to Saturday. You put three critters in, evened up to the same strength,
// and fight up to five other people's three whenever you like: nobody has to be on at the same time, their critters play themselves.
// What a friend needs to know (my three, my points) goes in a box only the two of us can read (camps.js: same server, same seals).
import { FOLK } from "./folk.js";
import { sha, hex, int } from "./camps.js";
import { cupBox } from "./bell.js";
export const MATCHES = 5, SWEEP = 2, KEEP = 4;  // matches a week, extra points for three out of three, how many old weeks go along
const DAY0 = Date.UTC(2026, 0, 1) / 86400000;
export const weekOf = ms => Math.floor((Math.floor(ms / 86400000 - 5 / 24) - DAY0 + 4) / 7);  // (the same weeks as the leaderboard's: they turn on Saturday night, US Eastern)
export const endsAt = w => (w * 7 + 7 - 4 + DAY0 + 5 / 24) * 86400000;
export const points = m => m.b.filter(r => r === 1).length + (m.b.length === 3 && m.b.every(r => r === 1) ? SWEEP : 0);
const done = m => m.b.length >= 3 && m.b[m.b.length - 1] >= 0;
// Whatever they sent, this is all it can be. real(d, sp): is there such a critter?
export function cleanCup(c, real) {
  if (!c || c.v !== 1 || !int(c.w, 0, 9999)) return null;
  const t = (Array.isArray(c.t) ? c.t.slice(0, 3) : []).filter(q => Array.isArray(q) && int(q[0], 0, 4294967295) && int(q[1], 0, 999) && real(q[0], q[1])).map(q => [q[0], q[1]]);
  const n = (v, hi) => int(v, 0, hi) ? v : 0, y = Array.isArray(c.you) && int(c.you[0], 0, 9999) && int(c.you[1], 0, 3) ? [c.you[0], c.you[1]] : null;
  const old = (Array.isArray(c.old) ? c.old.slice(0, KEEP) : []).filter(q => Array.isArray(q) && int(q[0], 0, 9999) && int(q[1], 0, 25) && int(q[2], 1, MATCHES)).map(q => [q[0], q[1], q[2]]);
  return { w: c.w, t, s: n(c.s, 25), m: n(c.m, MATCHES), old, you: y };
}
export class Cup {
  // k: s() what's saved, now(), camps() , friends(), look(d, sp) a critter or null, one(seed, el) somebody's critter, save(), prize(result), toast(t)
  constructor(k) { this.k = k; this.asked = -1e12; this.tried = -1e12; this.busy = false; this.state = "idle"; }
  get c() { const s = this.k.s(); return s.cup ??= { w: weekOf(this.k.now()), t: null, m: [], old: [], won: [], f: {}, sent: "" }; }
  get week() { return weekOf(this.k.now()); }
  get score() { return this.c.m.reduce((a, m) => a + points(m), 0); }
  get left() { return MATCHES - this.c.m.length; }
  get in() { return !!this.c.t; }
  get playing() { return this.c.m.find(m => !done(m)); }
  static done(m) { return done(m); }
  enter(list) { const c = this.c; if (c.t || c.w !== this.week || !list.length) return false; c.t = list.slice(0, 3).map(q => [q.d, q.sp]); this.k.save(); this.tried = -1e12; return true; }
  mine() { return (this.c.t || []).map(q => this.k.look(...q)); }
  // the friends in this week's cup, and the villagers who'll fill in: the same five for everybody
  rivals() { const c = this.c; return this.k.friends().map(f => ({ ...f, c: c.f[f.key] })).filter(f => f.c && f.c.w === c.w && f.c.t.length); }
  villagers() {
    const l = FOLK.filter(p => p.keeper === undefined), w = this.c.w, out = [];
    for (let i = 0; i < 5; i++) out.push(l[(w * 5 + i) % l.length]);
    return out.map((p, i) => ({ key: "v:" + p.id, n: p.name, look: p.look, t: [0, 1, 2].map(j => { const c = this.k.one((w * 131 + i * 17 + j * 5 + 9) >>> 0, (w + i + j * (i & 1 ? 1 : 3)) % 4); return [c.d, c.sp]; }) }));
  }
  match(key) { return this.c.m.find(m => m.k === key); }
  // Start a match, or carry on with it. Their three stay as they were when it began.
  open(key) {
    const c = this.c, had = this.match(key); if (had) return had;
    if (!c.t || this.left <= 0 || this.playing || c.w !== this.week) return null;
    const f = this.rivals().find(r => r.key === key), v = !f && this.villagers().find(r => r.key === key), o = f || v; if (!o) return null;
    const m = { k: key, n: o.n, t: f ? f.c.t : v.t, b: [], u: [] }; c.m.push(m); this.k.save(); return m;
  }
  // Who can still go: each of yours once, and round again if you haven't got three.
  free(m) { const n = this.c.t.length, turn = Math.floor(m.u.length / n), l = []; for (let i = 0; i < n; i++) if (m.u.filter(q => q === i).length <= turn) l.push(i); return l; }
  foe(m) { return this.k.look(...m.t[m.b.length % m.t.length]); }
  // A battle's begun: from here on, walking out counts. (Once in a match it doesn't: phones do ring.)
  begin(m, i) { m.b.push(-1); m.u.push(i); this.k.save(); }
  end(won) { const m = this.c.m.find(q => q.b[q.b.length - 1] === -1); if (!m) return null; m.b[m.b.length - 1] = won ? 1 : 0; this.k.save(); this.tried = -1e12; return m; }
  mend() { const m = this.c.m.find(q => q.b[q.b.length - 1] === -1); if (!m) return; if (!m.again) { m.again = 1; m.b.pop(); m.u.pop(); } else m.b[m.b.length - 1] = 0; this.k.save(); }
  table() {
    return this.rank([{ n: "You", me: 1, s: this.score, m: this.c.m.length }, ...this.rivals().map(f => ({ n: f.n, key: f.key, s: f.c.s, m: f.c.m }))]);
  }
  rank(l) { l.sort((a, b) => b.s - a.s || (b.me || 0) - (a.me || 0)); l.forEach(r => { r.p = 1 + l.filter(o => o.s > r.s).length; }); return l; }
  // The week's over: who won it, among me and my friends? Everybody works it out from the same points.
  finish() {
    const c = this.c, w = c.w, mine = { n: "You", me: 1, s: this.score, m: c.m.length };
    const l = this.k.friends().map(f => { const o = c.f[f.key]; if (!o) return null; if (o.w === w) return o.m ? { n: f.n, s: o.s, m: o.m } : null; const q = o.old.find(q => q[0] === w); return q ? { n: f.n, s: q[1], m: q[2] } : null; }).filter(Boolean);
    const res = c.t ? { w, l: this.rank([mine, ...l]).slice(0, 8), s: mine.s, p: mine.p, tie: l.filter(q => q.s === mine.s).length, of: l.length + 1, won: l.length > 0 && mine.p === 1 && mine.s > 0 } : null;
    if (mine.m) c.old = [[w, mine.s, mine.m], ...c.old].slice(0, KEEP);
    if (res && res.won) c.won = [...c.won, w].slice(-60);
    Object.assign(c, { w: this.week, t: null, m: [], sent: "" });
    this.k.save(); this.tried = -1e12; if (res) this.k.prize(res);
  }
  async keys(raw) { return hex((await sha(raw, "cup")).slice(0, 16)); }
  blob(key) { const c = this.c, m = this.match(key); return { v: 1, w: c.w, t: c.t || [], s: this.score, m: c.m.length, old: c.old, you: m && done(m) ? [c.w, m.b.filter(r => r === 1).length] : null }; }
  // Now and then, and at once when something's happened: put mine up, look at theirs. eager: the page is open (2: just now)
  async turn(eager) {
    const C = this.k.camps(), t = this.k.now(), c = this.c; if (this.busy || !C || !C.l.ticket) return;
    const over = c.w < this.week, fr = this.k.friends(); if (!fr.length) { if (over) this.finish(); return; }
    const mark = JSON.stringify([this.blob(""), c.m.filter(done).map(m => m.k), fr.map(f => f.key)]), push = mark !== c.sent && (c.t || c.old.length) && t - this.tried > 20000;
    const look = t - this.asked > (this.state === "bad" ? 20000 : over ? 15000 : eager === 2 ? 8000 : eager ? 60000 : 1800000);
    if (!push && !look) return;
    this.busy = true; this.tried = t; if (look) this.asked = t;
    try {
      const b = await Promise.all(fr.map(async f => ({ f, mine: await this.keys(f.mine), theirs: await this.keys(f.theirs), a: await C.key(f.mine), z: await C.key(f.theirs) }))), q = {};
      if (push) q.w = (await Promise.all(b.map(async o => [o.mine, await C.seal(o.a.k, this.blob(o.f.key))]))).slice(0, 24);
      const beat = push ? c.m.filter(m => done(m) && !m.r && m.b.filter(r => r === 1).length > 1 && fr.some(f => f.key === m.k)) : [];
      if (beat.length) q.k = await Promise.all(beat.map(m => cupBox(fr.find(f => f.key === m.k).mine)));  // (it buzzes, if they want to be told)
      if (look) q.l = b.map(o => o.theirs).slice(0, 24);
      const r = await C.ask(q); this.state = r ? "ok" : "bad"; if (!r) return;
      if (push) c.sent = mark; beat.forEach(m => { m.r = 1; });
      if (look) {
        const had = c.f; c.f = {};
        for (const o of b) if (had[o.f.key]) c.f[o.f.key] = had[o.f.key];
        for (const line of r) if (line.startsWith("L ")) {
          const [, i, , d] = line.split(" "), o = b[+i], v = o && cleanCup(await C.open(o.z.k, d), (d, sp) => !!this.k.look(d, sp)); if (!v) continue;
          const was = had[o.f.key]; c.f[o.f.key] = v;
          if (v.you && v.you[0] === c.w && !(was && was.you && was.you[0] === c.w)) this.k.toast(v.you[1] > 1 ? `${o.f.n} beat your three in the cup, ${v.you[1]} to ${3 - v.you[1]}` : `Your three held off ${o.f.n} in the cup, ${3 - v.you[1]} to ${v.you[1]}`);
        }
        if (over && c.w < this.week) this.finish();
      }
      this.k.save();
    } finally { this.busy = false; }
  }
}
// The cup itself, on its table in the village. shine: 0 to 1
export const AT = [63, 53];
export function cupTable(g, X, Y, t, calm) {
  const p = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(X + x * 2, Y + y * 2, w * 2, h * 2); };
  p(0, 4, 16, 11, "#28304f"); p(1, 5, 14, 9, "#7a2f4f"); p(1, 5, 14, 2, "#d9557f"); for (const x of [1, 5, 9, 13]) p(x, 12, 2, 2, "#facc48");
  cupPic(p, 0, -11);
  if (!calm) { const u = t / 700 % 4; if (u < 1) { const r = Math.round(3 * Math.sin(u * Math.PI)); g.fillStyle = "#fff"; g.fillRect(X + 20 - r, Y - 16, 2 * r + 2, 2); g.fillRect(X + 20, Y - 16 - r, 2, 2 * r + 2); } }
}
export function cupPic(p, x, y) {
  p(x + 2, y + 1, 12, 8, "#28304f"); p(x, y + 2, 16, 5, "#28304f"); p(x + 5, y + 9, 6, 4, "#28304f"); p(x + 3, y + 12, 10, 4, "#28304f");
  p(x + 1, y + 3, 3, 3, "#e0a62c"); p(x + 2, y + 4, 1, 1, "#28304f"); p(x + 12, y + 3, 3, 3, "#e0a62c"); p(x + 13, y + 4, 1, 1, "#28304f");
  p(x + 3, y + 2, 10, 5, "#facc48"); p(x + 4, y + 7, 8, 2, "#e0a62c"); p(x + 3, y + 2, 10, 1, "#fff0b0"); p(x + 4, y + 3, 2, 4, "#fff0b0"); p(x + 11, y + 3, 2, 4, "#e0a62c"); p(x + 7, y + 9, 2, 4, "#e0a62c"); p(x + 4, y + 13, 8, 2, "#facc48");
}
