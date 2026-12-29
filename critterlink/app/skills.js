// Attacks: which four each critter takes into a battle, how good it's got at them, and learning new ones (rules: src/skills.h).
export const SLOTS = 4, USES = [0, 8, 20, 40, 70];
export const rankOf = n => { let r = 1; while (r < 5 && n >= USES[r]) r++; return r; };
export class Skills {
  // k: s() what's saved, list(el) the ten, usual(level) four ids, save()
  constructor(k) { this.k = k; this.set = -1; this.used = null; this.done = -1; }
  list(c) { return this.k.list(c.el); }
  one(c, id) { return this.list(c)[id - 1]; }
  of(c) {  // what this one's got; one we've not met before brings the usual
    const all = this.k.s().sk ??= {}, e = all[c.d];
    if (e && Array.isArray(e.m) && e.m.length) return e;
    return all[c.d] = { l: c.lv, m: this.k.usual(c.lv), u: {} };
  }
  rank(c, id) { return rankOf(this.of(c).u[id] || 0); }
  prune(keep) { const all = this.k.s().sk; if (!all || Object.keys(all).length < 90) return; const ok = new Set(keep.map(c => String(c.d))); for (const d in all) if (!ok.has(d)) delete all[d]; }
  toggle(c, id) {
    const e = this.of(c), i = e.m.indexOf(id); if (this.one(c, id).lv > c.lv) return "";
    if (i >= 0) { if (e.m.length < 2) return "It needs at least one attack"; e.m.splice(i, 1); } else { if (e.m.length >= SLOTS) return "Four at most. Take one out first"; e.m.push(id); }
    this.k.save(); return "";
  }
  // Somebody's gone up a level: {c, id} for each new attack, in order. The ones there's room for go straight in.
  news(list) {
    const out = [];
    for (const c of list) { const e = this.of(c); if (c.lv <= e.l) { e.l = Math.min(e.l, c.lv); continue; } for (const q of this.list(c)) if (q.lv > e.l && q.lv <= c.lv && !e.m.includes(q.id)) { const room = e.m.length < SLOTS; if (room) e.m.push(q.id); out.push({ d: c.d, id: q.id, room }); } e.l = c.lv; }
    if (out.length) this.k.save(); return out;
  }
  swap(d, out, id) { const e = this.k.s().sk[d], i = e.m.indexOf(out); if (i >= 0) e.m[i] = id; this.k.save(); }
  // Once at the start of a battle: here's what mine brings.
  arm(f, x) {
    if (!f || !f.sk || f.round !== 1 || f.step || this.set === f.id) return false; this.set = f.id; this.used = {};
    if (f.sk.even) return false; x.skills_set(...this.four(f.me)); return true;
  }
  four(c) { const m = this.of(c).m.slice(0, 4), r = i => m[i] ? this.rank(c, m[i]) : 1; return [m[0] || 0, m[1] || 0, m[2] || 0, m[3] || 0, r(0) | r(1) << 3 | r(2) << 6 | r(3) << 9]; }
  // Off to a friend's battle: they're told what it brings before it starts.
  bring(c, x) { x.skills_bring(...this.four(c)); }
  use(id) { if (this.used) this.used[id] = (this.used[id] || 0) + 1; }
  // The battle's over: what it practised. Back come the attacks that went up a rank.
  end(f) {
    if (!f || !f.sk || !this.used || this.done === f.id) return []; this.done = f.id; const u = this.used; this.used = null; return this.practise(f.me, u);
  }
  practise(c, used) {
    const e = this.of(c), up = [];
    for (const [id, n] of Object.entries(used)) { const a = rankOf(e.u[id] || 0); e.u[id] = Math.min(999, (e.u[id] || 0) + n); if (rankOf(e.u[id]) > a) up.push([this.one(c, +id).n, rankOf(e.u[id])]); }
    this.k.save(); return up;
  }
}
// The shield, while one's guarding. hit: 0..1 since something bounced off it, or -1
export function shield(g, x, bottom, t, hit, calm) {
  const cy = bottom - 46, k = calm ? 0 : Math.sin(t / 170) * 1.5, glow = hit >= 0 && hit < 1 ? 1 - hit : 0;
  g.save(); g.lineWidth = 2;
  g.fillStyle = `rgba(126,206,255,${(.2 + .4 * glow).toFixed(2)})`; g.beginPath(); g.ellipse(x, cy, 46 + k, 50 + k, 0, 0, 7); g.fill();
  g.strokeStyle = `rgba(214,242,255,${(.85 + .15 * glow).toFixed(2)})`; g.stroke();
  g.strokeStyle = "rgba(108,182,255,.75)"; g.beginPath(); g.ellipse(x, cy, 42 + k, 46 + k, 0, 0, 7); g.stroke();
  g.strokeStyle = "rgba(255,255,255,.8)"; g.lineWidth = 3; g.beginPath(); g.ellipse(x, cy, 37 + k, 41 + k, 0, 3.5, 4.5); g.stroke();
  if (glow) { g.strokeStyle = `rgba(255,255,255,${glow.toFixed(2)})`; g.lineWidth = 2; g.beginPath(); g.ellipse(x, cy, 46 + 16 * hit, 50 + 16 * hit, 0, 0, 7); g.stroke(); }
  g.restore();
}
