// Boss raids with friends, from anywhere: up to four phones against one boss (raid.h's rules, worked out in core.cpp).
// They share a room on the server. Everybody has a seat in it and writes only there; everything's sealed with the room's
// key, which only the invited friends get. One of them runs the fight: they gather the moves and add a line to its book.
// The book is all it takes to know the whole fight, so when whoever runs it drops out, the next one carries on.
import { sha, hex, b64, un64, text } from "./camps.js";
import { ringBox } from "./bell.js";
const enc = new TextEncoder(), dec = new TextDecoder(), int = (v, lo, hi) => Number.isInteger(v) && v >= lo && v <= hi;
export const TURN = 20000, SHOW = 1250, SEATS = 6, PARTY = 4;
const COST = [0, 0, 2, 0, 1, 1, 1, 2, 3, 2, 2];  // skills.h
const GONE = 20, TAKE = 25, LOBBY = 900000, OLD = 3600000;
const card = c => typeof c === "string" && /^[0-9a-f]{48}$/.test(c), hex32 = v => typeof v === "string" && /^[0-9a-f]{32}$/.test(v), key64 = v => typeof v === "string" && /^[0-9a-f]{64}$/.test(v);
const four = v => int(v, 4194304, 8388607);
// What the others wrote is only ever these things, whatever they wrote.
export function cleanRun(q) {
  if (!q || !int(q.t, 0, 999) || !["lobby", "fight", "off"].includes(q.ph) || !Array.isArray(q.b) || !int(q.b[0], 0, 4294967295) || !int(q.b[1], 0, 999)) return null;
  const r = { t: q.t, ph: q.ph, b: [q.b[0], q.b[1]] };
  if (q.ph !== "fight") return r;
  if (!int(q.d, 0, 4294967295) || !Array.isArray(q.p) || q.p.length < 2 || q.p.length > PARTY || typeof q.h !== "string" || !(q.a ? /^([0-9af]{4}){0,30}$/ : /^([0-3]{4}){0,30}$/).test(q.h)) return null;
  if (q.a) { if (!Array.isArray(q.a) || q.a.length !== q.p.length || !q.a.every(four)) return null; r.a = [...q.a]; }  // everyone's phone has attacks: which each of them brings
  r.d = q.d; r.h = q.h; r.p = q.p.map(m => Array.isArray(m) && int(m[0], 0, SEATS) && card(m[2]) ? [m[0], text(m[1], 10) || "Someone", m[2]] : null);
  return r.p.includes(null) || new Set(r.p.map(m => m[0])).size !== r.p.length ? null : r;
}
export function cleanSeat(o, s) {
  if (!o || o.v !== 1 || o.s !== s || !card(o.c)) return null;
  return { s, n: text(o.n, 10) || "Someone", c: o.c, left: o.left === 1 ? 1 : 0, k: four(o.k) ? o.k : 0, mv: Array.isArray(o.mv) && int(o.mv[0], 0, 30) && (int(o.mv[1], 1, 10) || o.mv[1] === 15) ? [o.mv[0], o.mv[1]] : null, run: cleanRun(o.run) };
}
export const book = (run, rounds = 99) => `${run.d} ${run.b[0]} ${run.b[1]} ${run.p.length} ${run.p.map(m => m[2]).join(" ")}${run.a ? " A " + run.a.join(" ") : ""} ${run.h.slice(0, rounds * 4)}`;
export class Raids {
  // k: name(), pack(pick): its four attacks as a number, keep(o): save it.  ended(why): it's over before it began.  got(what, xp): the prize
  constructor(line, hooks) { this.l = line; this.x = line.e.x; this.k = hooks; this.r = null; this.at = 0; this.busy = false; this.out = []; this.clear(); }
  clear() { this.seats = {}; this.sent = ""; this.pushed = -1e9; this.bad = 0; this.heard = 0; this.shown = -1; this.view = null; this.show = null; this.pickAt = 0; this.dueAt = 0; this.dueFor = -1; this.asks = {}; this.prize = null; }
  save() { this.k.keep(this.r); }
  see(run, rounds) { return this.l.e.json("raid_see", this.l.e.give(book(run, rounds))); }
  // ---- sealing, and the server ----
  async lock(k) { return crypto.subtle.importKey("raw", k, "AES-GCM", false, ["encrypt", "decrypt"]); }
  async seal(k, o) { const iv = crypto.getRandomValues(new Uint8Array(12)), s = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv }, await this.lock(k), enc.encode(JSON.stringify(o)))), all = new Uint8Array(12 + s.length); all.set(iv); all.set(s, 12); return b64(all); }
  async open(k, t) { try { const u = un64(t); return JSON.parse(dec.decode(await crypto.subtle.decrypt({ name: "AES-GCM", iv: u.slice(0, 12) }, await this.lock(k), u.slice(12)))); } catch (e) { return null; } }
  async ask(q) {  // [[seat, seconds ago, data]..], "taken", or null: no answer
    try { const r = await this.l.ask("raid", this.l.e.id + " " + this.l.ticket + "\n" + JSON.stringify(q)); if (r.status === 409) return "taken"; if (!r.ok) return null; const t = await r.text(); return t.startsWith("OK\n") && t.endsWith("E\n") ? t.split("\n").filter(l => l.startsWith("S ")).map(l => l.split(" ").slice(1)).map(l => [+l[0], +l[1], l[2]]) : null; } catch (e) { return null; }
  }
  un(h) { return Uint8Array.from(h.match(/../g), b => parseInt(b, 16)); }
  async note(i, id, theirs) {  // where the invitation for this friend is, and its key
    const p = this.x.camp_key(i, theirs ? 1 : 0); if (!p) return null;
    const raw = this.l.e.mem().slice(p, p + 32); return [hex((await sha(raw, "raid" + id)).slice(0, 16)), await sha(raw, "raidseal" + id), await ringBox(raw)];
  }
  rnd(n) { return crypto.getRandomValues(new Uint8Array(n)); }
  begin(r) { this.clear(); this.r = r; this.x.raid_on(1); this.at = 0; this.save(); }
  // ---- finding one, and joining one ----
  find(pick) {
    const [d, sp] = this.l.e.str(this.x.raid_boss()).split(" ").map(Number), id = (new DataView(this.rnd(4).buffer).getUint32(0) | 1) >>> 0;
    this.x.raid_found();
    this.begin({ id, room: hex(this.rnd(16)), key: hex(this.rnd(32)), seat: 0, host: 1, by: "", c: this.l.e.str(this.x.raid_card(pick)), k: this.four(pick), born: Date.now(), run: { t: 0, ph: "lobby", b: [d, sp] }, from: 0 });
  }
  four(pick) { return this.k.pack ? this.k.pack(pick) : 0; }
  async peek(i, id) {  // what a friend's invitation says: {by, room, key, b}, "late" or null
    const n = await this.note(i, id, true); if (!n || !this.l.ticket) return null;
    const t = await this.ask({ r: n[0], s: 0 }); if (!Array.isArray(t)) return null;
    const o = t[0] && await this.open(n[1], t[0][2]); if (!o || o.v !== 1 || !hex32(o.room) || !key64(o.key)) return "late";
    const s = await this.ask({ r: o.room, s: 0 }); if (!Array.isArray(s)) return null;
    const h = s[0] && cleanSeat(await this.open(this.un(o.key), s[0][2]), 0);
    return h && !h.left && h.run && h.run.ph === "lobby" && s[0][1] < 180 ? { id, room: o.room, key: o.key, b: h.run.b } : "late";
  }
  join(v, by, pick) { this.begin({ id: v.id, room: v.room, key: v.key, seat: 1, host: 0, by, c: this.l.e.str(this.x.raid_card(pick)), k: this.four(pick), born: Date.now(), run: { t: 0, ph: "lobby", b: v.b }, from: 0 }); }
  back(r) {  // the app was closed in the middle of one
    if (!r || !int(r.id, 1, 4294967295) || !hex32(r.room) || !key64(r.key) || !card(r.c) || !cleanRun(r.run) || !(Date.now() - r.born < OLD)) { if (r) this.k.keep(null); return; }
    r.run = cleanRun(r.run); r.want = cleanRun(r.want); r.seat = int(r.seat, 0, SEATS) ? r.seat : 1; this.begin(r); if (r.run.ph === "fight") this.shown = r.run.h.length / 4;
  }
  // ---- where things stand ----
  get lobby() { return !!this.r && this.r.run.ph === "lobby"; }
  get fight() { return !!this.r && this.r.run.ph === "fight"; }
  get here() { return Object.values(this.seats).filter(o => !o.left && o.age < 180).sort((a, b) => a.s - b.s); }  // who's in the lobby
  get me() { return this.fight ? this.r.run.p.findIndex(m => m[0] === this.r.seat) : -1; }
  get left() { return Math.max(0, Math.ceil((this.pickAt + TURN - this.l.e.now()) / 1000)); }
  gone(s) { const o = this.seats[s]; return s !== this.r.seat && (!o || o.left || o.age > GONE); }
  picked(i) { const s = this.r.run.p[i][0], k = this.shown, o = s === this.r.seat ? this.r : this.seats[s]; return !!(o && o.mv && o.mv[0] === k) || this.r.run.h.length / 4 > k; }
  start() {
    const r = this.r; if (!r || !r.host || !this.lobby) return false;
    if (r.want) return true;  // once it may have been sent, it stays as it is
    const mine = [0, this.k.name() || "Me", r.c], ok = m => this.see({ d: 1, b: r.run.b, p: [mine, m], h: "" }, 0);
    const p = [mine, ...this.here.filter(o => o.s && o.age < 60).map(o => [o.s, o.n, o.c]).filter(ok).slice(0, PARTY - 1)];
    if (p.length < 2) return false;
    const a = p.map(m => m[0] === 0 ? r.k : this.seats[m[0]].k);
    this.r.want = { t: 0, ph: "fight", b: r.run.b, d: new DataView(this.rnd(4).buffer).getUint32(0), p, h: "", ...(a.every(four) ? { a } : {}) }; this.save(); this.at = 0; return true;  // (someone's app is from before attacks: Attack, Guard and Special for everyone)
  }
  move(m) { const v = this.view; if (!v || v.over || this.show || v.hp[this.me] <= 0 || (this.r.mv && this.r.mv[0] === this.shown)) return; if (v.sk ? !this.can(m) : m > 3 || (m === 3 && v.en[this.me] < 2)) return; this.r.mv = [this.shown, m]; this.save(); this.at = 0; }
  can(id) { const v = this.view, s = v.sk[this.me]; return id === 15 || (s.set.includes(id) && v.en[this.me] >= COST[id] && !(id === 9 && s.wind)); }
  leave() {  // tell them, even if it takes a few tries
    const r = this.r; if (!r) return;
    const o = this.mine(); o.left = 1; if (r.host && this.lobby) o.run = { ...r.run, ph: "off" };
    if (this.pushed > -1e9) this.out.push({ r: r.room, s: r.seat, k: r.key, o, n: 0 });
    this.end();
  }
  uncall() { for (const i in this.asks) this.x.raid_invite(+i, 0); this.asks = {}; }
  end() { this.uncall(); this.r = null; this.clear(); this.x.raid_on(0); this.k.keep(null); }
  mine() { const r = this.r, o = { v: 1, s: r.seat, n: this.k.name() || "Someone", c: r.c }; if (r.k) o.k = r.k; if (r.mv) o.mv = r.mv; if (r.from === r.seat) o.run = r.run; return o; }
  // The next line of the book, when it's mine to write: once everyone's picked, or time's up.
  next(now) {
    const r = this.r, k = r.run.h.length / 4, v = this.see(r.run, k); if (!v || v.over) return null;
    if (this.dueFor !== k) { this.dueFor = k; this.dueAt = now + TURN + 1500 + v.acts.length * SHOW; }
    let h = "", all = true; const soon = now > this.dueAt - TURN + 6000, asleep = i => soon && k > 1 && r.run.h[(k - 1) * 4 + i] === "0" && r.run.h[(k - 2) * 4 + i] === "0";  // missed two in a row: no long wait for them
    r.run.p.forEach((m, i) => { const o = m[0] === r.seat ? r : this.seats[m[0]], mv = o && o.mv && o.mv[0] === k ? o.mv[1] : 0; if (v.hp[i] > 0 && !mv && !this.gone(m[0]) && !asleep(i)) all = false; h += (v.hp[i] > 0 && (r.run.a || mv < 4) ? mv : 0).toString(16); });
    return all || now > this.dueAt ? { ...r.run, h: r.run.h + h.padEnd(4, "0") } : null;
  }
  // Called often; talks when it's time.
  async turn(now, friends) {
    if (this.busy || !this.l.ticket) return;
    const r = this.r;
    if (!r) {
      const q = this.out[0]; if (!q || now < this.at) return;
      this.busy = true; try { const t = await this.ask({ r: q.r, s: q.s, d: await this.seal(this.un(q.k), q.o) }); if (t || ++q.n > 5) this.out.shift(); this.at = now + 1500; } finally { this.busy = false; } return;
    }
    if (now < this.at) return;
    this.busy = true;
    try {
      let plan = r.want || null;
      if (!plan && this.fight && r.from === r.seat) { plan = this.next(now); if (plan) { r.want = plan; this.save(); } }  // (an answer can get lost: then the very same line goes again)
      const o = this.mine(); if (plan) o.run = plan;
      const say = JSON.stringify(o), push = say !== this.sent || now - this.pushed > 8000, q = { r: r.room, s: r.seat };
      if (push) q.d = await this.seal(this.un(r.key), o);
      const t = await this.ask(q);
      if (this.r !== r) return;
      now = this.l.e.now();
      if (t === "taken") { if (r.host || ++r.seat > SEATS) { this.end(); this.k.ended("full"); } else { this.sent = ""; this.save(); } this.at = now; return; }
      if (!t) { this.at = now + Math.min(4000, 700 * 2 ** this.bad++); return; }
      this.bad = 0; this.heard = now;
      if (push) { this.sent = say; this.pushed = now; if (plan) { r.run = plan; r.from = r.seat; r.want = null; this.save(); if (this.fight) this.uncall(); } }
      const seats = {};
      for (const [s, age, d] of t) if (int(s, 0, SEATS)) { const c = cleanSeat(await this.open(this.un(r.key), d), s); if (c) seats[s] = { ...c, age }; }
      if (this.r !== r) return;
      this.seats = seats;
      this.follow(now);
      if (this.r === r && r.host && this.lobby && friends) await this.call(now, friends);
      this.at = Math.max(this.at, this.l.e.now() + (this.lobby ? 2000 : this.view && this.view.over ? 4000 : 1400));
      if (this.r && this.r.mv && this.r.mv[0] === this.r.run.h?.length / 4 && !this.sent.includes('"mv":[' + this.r.mv.join())) this.at = 0;  // I picked while that was on its way
    } finally { this.busy = false; }
  }
  follow(now) {  // whose book counts: the one that was taken over last
    const r = this.r;
    for (const o of Object.values(this.seats)) if (o.run && o.s !== r.seat && (o.run.t > r.run.t || (o.run.t === r.run.t && (o.s < r.from || (o.s === r.from && (o.run.ph !== r.run.ph || (o.run.h || "").length > (r.run.h || "").length)))))) {
      if (r.run.ph === "fight" && (o.run.ph !== "fight" || o.run.d !== r.run.d)) continue;
      if (o.run.ph === "fight" && !this.see(o.run, 99)) continue;
      r.run = o.run; r.from = o.s; r.want = null; this.save();
    }
    const h = this.seats[0];
    if (r.run.ph === "off" || (this.lobby && !r.host && (!h || h.left || h.age > 180))) { this.end(); this.k.ended("off"); return; }
    if (this.lobby && r.host && Date.now() - r.born > LOBBY) { this.leave(); this.k.ended("long"); return; }
    if (this.fight && this.me < 0) { this.end(); this.k.ended("late"); return; }
    if (this.fight && r.from !== r.seat && !this.see(r.run, 99).over) {  // whoever ran it is gone? The next of us takes over.
      const s = this.seats[r.from], able = r.run.p.map(m => m[0]).filter(q => q !== r.from && !this.gone(q)), turn = able.indexOf(r.seat);
      if (!s || s.left ? turn === 0 : s.age > TAKE + 10 * turn) { r.want = null; r.run = { ...r.run, t: r.run.t + 1 }; r.from = r.seat; this.dueFor = -1; this.save(); this.at = 0; }
    }
  }
  async call(now, friends) {  // a note for every friend with the app
    for (const f of friends) {
      if (f.dev !== "phone" || this.asks[f.i] === 1) continue;
      const r = this.r, n = await this.note(f.i, r.id, false); if (!n) continue;
      const t = await this.ask({ r: n[0], s: 0, b: n[2], d: await this.seal(n[1], { v: 1, room: r.room, key: r.key }) });
      if (this.r !== r) return;
      if (t) { this.asks[f.i] = 1; this.x.raid_invite(f.i, r.id); }
    }
  }
  // Called every moment: which round is on the screen, and is it time for the next?
  tick(now) {
    if (!this.fight) return;
    const r = this.r, all = r.run.h.length / 4;
    if (this.shown < 0 || this.shown > all || (this.show && this.show.k >= all)) { this.shown = Math.max(0, Math.min(this.shown, all)); this.show = null; this.view = null; }
    if (!this.view) { this.view = this.see(r.run, this.shown); this.pickAt = now; if (!this.view) { this.end(); this.k.ended("off"); return; } }
    if (this.show) { if (now - this.show.at >= this.show.v.acts.length * SHOW + (this.show.v.over ? 1100 : 0)) { this.view = this.show.v; this.shown++; this.show = null; this.pickAt = now; } }
    else if (all > this.shown) { if (all - this.shown > 2) { this.shown = all - 1; this.view = this.see(r.run, this.shown); } this.show = { k: this.shown, at: now, v: this.see(r.run, this.shown + 1) }; }
    else if (this.view.over && !this.prize) { const what = this.x.raid_end(r.id, this.l.e.give(book(r.run))); this.prize = { what, xp: this.x.raid_xp(), won: this.view.won }; this.k.got(this.prize); }
  }
}
