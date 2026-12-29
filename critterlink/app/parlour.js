// Friends at The Long Odds, when you're not both looking: who's called you to a table, and the games you play a move at
// a time. There's a box on the server for each friend, each way, sealed like the camps (camps.js). In mine for them: the
// table I've called them to, and how our games stand. We each keep every move, so neither phone can make one up.
import { sha, hex, text } from "./camps.js";
import { callBox, moveBox } from "./bell.js";
import { DUELS, replay, codes, may } from "./rules.js";
import { GAMES } from "./tables.js";
const int = (v, lo, hi) => Number.isInteger(v) && v >= lo && v <= hi, hx = (v, n) => typeof v === "string" && new RegExp(`^[0-9a-f]{${n}}$`).test(v);
export const STALE = 3 * 86400000;  // no move for this long, and either of you can start again
export function cleanBox(o) {
  if (!o || o.v !== 1) return null; const c = o.call, d = {};
  for (const k in DUELS) { const q = o.d && o.d[k]; if (q && int(q.n, 1, 1e6) && int(q.id, 0, 4294967295) && int(q.c, 0, 1) && replay(k, q.m)) d[k] = { n: q.n, id: q.id, c: q.c, m: q.m }; }
  return { call: c && hx(c.id, 8) && hx(c.room, 32) && hx(c.key, 64) && typeof c.g === "string" && Object.hasOwn(GAMES, c.g) ? { id: c.id, room: c.room, key: c.key, g: c.g } : null, d };
}
export class Parlour {
  // k: s() what's saved, now(), camps(), friends() [{i, n, key, mine, theirs}], save(), called(friend, call), moved(friend, kind, duel), changed()
  constructor(k) { this.k = k; this.asked = -1e12; this.tried = -1e12; this.busy = false; this.calls = {}; this.table = null; this.bells = []; this.bad = false; }
  get all() { const s = this.k.s(); return s.duels ??= {}; }  // friend's key: {c4: {n, id, c: 1 if I began it (whoever does goes first), m, at, seen}, sent}
  duel(key, kind) { return (this.all[key] || {})[kind] || null; }
  // {g the board, me 0 or 1, mine is it my move?, over, q}
  view(key, kind) { const q = this.duel(key, kind); if (!q) return null; const g = replay(kind, q.m), me = key === "two" ? (g.over ? 0 : g.t) : q.c ? 0 : 1;  // (two: both of us on this phone)
    return { g, me, mine: !g.over && g.t === me, over: g.over, won: g.over && g.win === me, tie: g.over && g.win < 0, q }; }
  canStart(key, kind) { const v = this.view(key, kind); return !v || v.over || (this.k.now() - v.q.at > STALE); }
  begin(key, kind, c = 1, more = {}) { if (!this.canStart(key, kind)) return false; const was = this.duel(key, kind), f = this.all[key] ??= {}; f[kind] = { n: (was ? was.n : 0) + 1, id: crypto.getRandomValues(new Uint32Array(1))[0], c, m: "", at: this.k.now(), ...more }; this.k.save(); return true; }
  play(key, kind, x) {  // x: where, or "!" to give up
    const v = this.view(key, kind); if (!v || !v.mine) return null; const D = DUELS[kind]; if (x !== "!" && !may(D, v.g, x)) return null;
    v.q.m += x === "!" ? "!" : D.code(x); v.q.at = this.k.now(); const w = this.view(key, kind); if (!w.mine) this.ring(key, "d"); this.k.save(); return w;  // (a jump or a dart might not be the end of the turn)
  }
  ring(key, what) { if (!this.bells.some(b => b[0] === key && b[1] === what)) this.bells.push([key, what]); this.tried = -1e12; }
  call(key, t) { this.table = { id: t.id, room: t.room, key: t.key, g: t.g, to: [...(this.table && this.table.id === t.id ? this.table.to : []), key] }; this.ring(key, "a"); }
  uncall() { this.table = null; this.tried = -1e12; }
  get turns() { let n = 0; for (const f of this.k.friends()) for (const k in DUELS) { const v = this.view(f.key, k); if (v && v.mine && v.q.m) n++; } return n; }
  async box(raw) { return hex((await sha(raw, "arcade")).slice(0, 16)); }
  blob(key) { const f = this.all[key] || {}, d = {}, t = this.table; for (const k in DUELS) if (f[k] && f[k].m) d[k] = { n: f[k].n, id: f[k].id, c: f[k].c, m: f[k].m };
    const done = Object.keys(d).filter(k => this.view(key, k).over).sort((a, b) => f[a].at - f[b].at); while (done.length > 1 && JSON.stringify(d).length > 2000) delete d[done.shift()];  // (the box only holds so much, so old games go first)
    return { v: 1, d, ...(t && t.to.includes(key) ? { call: { id: t.id, room: t.room, key: t.key, g: t.g } } : {}) }; }
  take(f, o) {  // what's in a friend's box
    const mine = this.all[f.key] ??= {}; let any = false;
    for (const k in o.d) {
      const t = o.d[k], m = mine[k], fresh = !m || t.n > m.n || (t.n === m.n && t.id > m.id && t.id !== m.id);
      if (fresh) { mine[k] = { n: t.n, id: t.id, c: 1 - t.c, m: t.m, at: this.k.now() }; any = true; this.k.moved(f, k, this.view(f.key, k)); continue; }
      if (t.n !== m.n || t.id !== m.id || t.c === m.c || t.m.length <= m.m.length || !t.m.startsWith(m.m)) continue;
      const me = m.c ? 0 : 1; let g = replay(k, m.m), ok = true; for (const c of codes(k, t.m.slice(m.m.length))) { if (g.over || g.t === me) ok = false; else g = c === "!" ? { ...g, over: true } : DUELS[k].play(g, DUELS[k].read(c)); } if (!ok) continue;  // (only their own moves are news)
      m.m = t.m; m.at = this.k.now(); any = true; this.k.moved(f, k, this.view(f.key, k));
    }
    const had = this.calls[f.key]; if (o.call) { if (!had || had.id !== o.call.id) { this.calls[f.key] = o.call; any = true; this.k.called(f, o.call); } } else if (had) { delete this.calls[f.key]; any = true; } return any;
  }
  // eager: 2 the page is open and I'm waiting, 1 I'm in the arcade, 0 out and about
  async turn(eager) {
    const C = this.k.camps(), t = this.k.now(); if (this.busy || !C || !C.l.ticket) return; const fr = this.k.friends().slice(0, 24); if (!fr.length) return;
    const put = fr.filter(f => { const s = JSON.stringify(this.blob(f.key)), had = (this.all[f.key] || {}).sent; return s !== (had || '{"v":1,"d":{}}'); }), push = put.length && t - this.tried > 4000, look = t - this.asked > (eager === 2 ? 5000 : eager ? 15000 : 75000); if (!push && !look) return;
    this.busy = true; if (push) this.tried = t; if (look) this.asked = t;
    try {
      const q = {}, said = put.map(f => JSON.stringify(this.blob(f.key))), bells = this.bells.filter(b => put.some(f => f.key === b[0])).slice(0, 5);
      if (push) { q.w = await Promise.all(put.map(async (f, i) => [await this.box(f.mine), await C.seal((await C.key(f.mine)).k, JSON.parse(said[i]))])); if (bells.length) q.k = await Promise.all(bells.map(([key, w]) => (w === "a" ? callBox : moveBox)(put.find(f => f.key === key).mine))); }
      if (look) q.l = await Promise.all(fr.map(f => this.box(f.theirs)));
      const r = await C.ask(q); this.bad = !r; if (!r) return;
      if (push) { put.forEach((f, i) => { (this.all[f.key] ??= {}).sent = said[i]; }); this.bells = this.bells.filter(b => !bells.includes(b)); }
      let any = false; if (look) for (const l of r) if (l.startsWith("L ")) { const [, i, , d] = l.split(" "), f = fr[+i], o = f && cleanBox(await C.open((await C.key(f.theirs)).k, d)); if (o && this.take(f, o)) any = true; }
      if (push || any) this.k.save(); if (any) this.k.changed();
    } finally { this.busy = false; }
  }
}
void text;
