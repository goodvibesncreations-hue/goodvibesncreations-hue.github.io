// Tables at The Long Odds with friends, from anywhere: poker, blackjack, roulette and the races.
// It works like a boss raid (raids.js): a room on the server, a seat for everybody, all of it sealed with the room's key.
// Whoever opened the table deals. The others say what they do, and the dealer's phone says how things stand.
// Coins stay on each player's own phone: a bet's paid there, and paid out there, by what the dealer's phone shows.
// In poker you change coins for chips when you sit down, and back when you go.
import { sha, hex, b64, un64, text } from "./camps.js";
import { Raids } from "./raids.js";
import { deck, total, natural, dealer, settle, strength, handName, chance } from "./cards.js";
import { spotOk, spun } from "./rules.js";
const int = (v, lo, hi) => Number.isInteger(v) && v >= lo && v <= hi, enc = new TextEncoder(), dec = new TextDecoder();
export const GAMES = { poker: "Texas Hold'em", bj21: "Blackjack", wheel: "Roulette", races: "The races" };
export const SEATS = 6, BUY = 50, BLIND = 1, THINK = 25000, GONE = 25, SHOWN = { wheel: 13500, races: 17500, bj21: 7500, poker: 6500 };
const CLOSE = 90, OLD = 7200000, MOST = 200, rnd = n => Math.floor(chance() * n);
export const LOCALS = [["Nadia", 0], ["Idris", 1], ["Romy", 2], ["Marlo", 3], ["Nell", 4]];

// ---- poker: the dealer's side. g is all there is to know, and can be put away and taken out again. ----
//   p: {s seat, n name, c picture, st chips, bet this street, all this hand, f folded, k has had a say, h cards, out sitting out, bot, buy chips bought, s0 chips when the hand began, say, w won}
export class Poker {
  constructor(g) { this.g = g || { g: "poker", ph: "wait", hand: 0, k: 0, p: [], b: [], d: -1, cur: -1, to: 0, mr: 2, at: 0, note: "" }; }
  who(s) { return this.g.p.find(q => q.s === s); }
  keep(l, c = this.c, d = this.d) { const g = this.g; g.p = l; g.cur = c ? l.indexOf(c) : -1; g.d = l.indexOf(d); }  // (the same people, wherever they are in the list now)
  sit(s, n, c, bot = 0) { if (!this.who(s) && this.g.p.length < SEATS) { this.c = this.g.p[this.g.cur]; this.d = this.g.p[this.g.d]; this.g.p.push({ s, n, c, st: 0, bet: 0, all: 0, f: 1, k: 0, h: null, out: 0, bot, buy: 0, s0: 0, say: "", w: 0 }); this.keep(this.g.p.sort((a, b) => a.s - b.s)); return true; } return false; }
  buy(s, all) { const q = this.who(s); if (!q || all <= q.buy || (this.live(q) && this.g.ph === "play")) return false; q.st += all - q.buy; q.buy = all; q.s0 = q.st; q.out = 0; return true; }
  live(q) { return !!q.h && !q.f; }
  up(s) {  // they've left: out of this hand, and the chair's free after it
    const q = this.who(s); if (!q) return; if (this.g.ph === "play" && this.live(q)) { q.gone = 1; q.out = 1; if (this.g.p[this.g.cur] === q) this.act(s, "f"); else { q.f = 1; q.say = "Left"; if (this.g.p.filter(o => this.live(o)).length < 2) this.finish(); } } else if (this.g.ph !== "play") this.keep(this.g.p.filter(o => o !== q), null, this.g.p[this.g.d]); else q.gone = 1;
    this.g.k++;
  }
  ready() { return this.g.p.filter(q => q.st > 0 && !q.out && !q.gone); }
  next(i, ok) { const p = this.g.p; for (let j = 1; j <= p.length; j++) { const k = (i + j) % p.length; if (ok(p[k])) return k; } return -1; }
  deal(cards) {
    const g = this.g, was = g.p[g.d]?.s ?? -1; g.p = g.p.filter(q => !q.gone); const inn = this.ready(); if (inn.length < 2) { g.ph = "wait"; return false; }
    g.hand++; g.k++; g.ph = "play"; g.deck = cards || deck(); g.b = []; g.to = 2 * BLIND; g.mr = 2 * BLIND; g.note = ""; g.show = 0;
    for (const q of g.p) { const on = inn.includes(q); Object.assign(q, { bet: 0, all: 0, f: on ? 0 : 1, k: 0, h: on ? [g.deck.pop(), g.deck.pop()] : null, s0: q.st, say: "", w: 0 }); }
    let d = g.p.findIndex(q => q.s === was); if (d < 0) d = g.p.length - 1; const on = q => this.live(q); g.d = this.next(d, on);
    const sb = inn.length === 2 ? g.d : this.next(g.d, on), bb = this.next(sb, on); this.pay(g.p[sb], BLIND); this.pay(g.p[bb], 2 * BLIND); g.p[sb].say = "Small blind"; g.p[bb].say = "Big blind";
    g.cur = bb; this.go(); return true;
  }
  pay(q, n) { n = Math.min(n, q.st); q.st -= n; q.bet += n; q.all += n; return n; }
  get pot() { return this.g.p.reduce((a, q) => a + q.all, 0); }
  can(q) { return this.live(q) && q.st > 0; }
  // f fold, c check or call, r raise the bet to this much (all of it, if they've less)
  act(s, what, to = 0) {
    const g = this.g, q = g.p[g.cur]; if (g.ph !== "play" || !q || q.s !== s) return false;
    if (what === "f") { q.f = 1; q.say = "Folds"; }
    else if (what === "c") { const n = this.pay(q, g.to - q.bet); q.say = !n ? "Checks" : q.st ? `Calls ${n}` : "All in"; }
    else if (what === "r") {
      const top = q.bet + q.st; to = Math.min(Math.floor(to), top); if (!(to > g.to) || (to < g.to + g.mr && to !== top)) return false;
      if (!this.g.p.some(o => o !== q && this.can(o))) return false; g.mr = Math.max(g.mr, to - g.to); const first = g.to === 0; this.pay(q, to - q.bet); g.to = to; for (const o of g.p) if (o !== q) o.k = 0; q.say = !q.st ? "All in" : first ? `Bets ${to}` : `Raises to ${to}`;
    } else return false;
    q.k = 1; g.k++; this.go(); return true;
  }
  go() {  // whose turn now? Nobody's: the next cards, or the end
    const g = this.g; if (g.p.filter(q => this.live(q)).length < 2) { this.finish(); return; }
    const waits = q => this.can(q) && (!q.k || q.bet < g.to), some = g.p.filter(q => this.can(q));
    const i = this.next(g.cur, waits); if (i >= 0 && !(some.length === 1 && g.p[i].bet >= g.to)) { g.cur = i; return; }
    for (const q of g.p) { q.bet = 0; q.k = 0; } g.to = 0; g.mr = 2 * BLIND;
    if (g.b.length === 5) { this.finish(); return; }
    for (let n = g.b.length ? 1 : 3; n; n--) g.b.push(g.deck.pop());
    if (some.length < 2) { this.g.show = 1; this.go(); return; }
    g.cur = g.d; g.cur = this.next(g.d, q => this.can(q));
  }
  finish() {  // who gets what: a pot for each size of stake
    const g = this.g, l = g.p.filter(q => this.live(q)), all = l.length > 1; let left = g.p.map(q => q.all);
    if (all) { while (g.b.length < 5) g.b.push(g.deck.pop()); for (const q of l) q.v = strength([...q.h, ...g.b]); }
    while (left.some(n => n > 0)) {
      const inn = g.p.filter((q, i) => left[i] > 0 && this.live(q)), step = Math.min(...(inn.length ? inn.map(q => left[g.p.indexOf(q)]) : left.filter(n => n > 0))); let pot = 0;
      left = left.map(n => { const m = Math.min(n, step); pot += m; return n - m; });
      const best = all && inn.length ? Math.max(...inn.map(q => q.v)) : 0, win = inn.length ? (all ? inn.filter(q => q.v === best) : inn) : l, each = Math.floor(pot / win.length); let odd = pot - each * win.length;
      const o = [...win].sort((a, b) => (g.p.indexOf(a) - g.d - 1 + g.p.length * 2) % g.p.length - (g.p.indexOf(b) - g.d - 1 + g.p.length * 2) % g.p.length); for (const q of o) { q.w += each + (odd-- > 0 ? 1 : 0); }
    }
    for (const q of g.p) { q.st += q.w; if (this.live(q)) q.say = all ? handName(q.v) : ""; q.bet = 0; }
    g.show = all ? 1 : 0; g.ph = "done"; g.cur = -1; g.to = 0; g.k++; for (const q of g.p) delete q.v;
  }
  // The least and the most a raise can be to, or null
  raise(q) { const g = this.g, top = q.bet + q.st; return top > g.to && g.p.some(o => o !== q && this.can(o)) ? [Math.min(top, g.to + g.mr), top] : null; }
  bot(q, r = chance) {  // what one of the locals does: a guess at how often they'd win from here
    const g = this.g, others = g.p.filter(o => o !== q && this.live(o)).length, seen = new Set([...q.h, ...g.b]), rest = [...Array(52).keys()].filter(c => !seen.has(c)); let win = 0; const N = 90;
    for (let t = 0; t < N; t++) { const d = rest.slice(), take = () => { const i = Math.floor(r() * d.length), c = d[i]; d[i] = d[d.length - 1]; d.pop(); return c; }, b = [...g.b]; while (b.length < 5) b.push(take()); const me = strength([...q.h, ...b]); let ok = 1; for (let i = 0; i < others && ok; i++) { const v = strength([take(), take(), ...b]); if (v > me) ok = 0; else if (v === me) ok = .5; } win += ok; }
    const p = win / N, call = Math.min(q.st, g.to - q.bet), pot = this.pot, need = call / (pot + call || 1), nerve = .04 + (q.s % 3) * .05, lim = this.raise(q), fair = 1 / (others + 1);
    if (lim && (p > fair * 1.55 || (p > .62) || r() < nerve * .6) && r() < .72) { const to = g.to + Math.max(g.mr, Math.round(pot * (.35 + r() * .5))); return ["r", Math.max(lim[0], Math.min(p > .8 ? lim[1] : Math.max(lim[0], Math.floor(q.bet + q.st * .5)), to))]; }
    return !call || p + nerve > need * 1.12 ? ["c"] : ["f"];
  }
  run() { const g = this.g; return { g: "poker", ph: g.ph, r: g.hand, k: g.k, b: g.b, d: g.p[g.d]?.s ?? -1, cur: g.p[g.cur]?.s ?? -1, to: g.to, mr: g.mr, p: g.p.map(q => [q.s, q.n, q.c, q.st, q.bet, q.all, (q.f ? 1 : 0) | (q.bot ? 2 : 0) | (q.out ? 4 : 0) | (q.h ? 8 : 0), q.s0, q.buy, q.say, q.w, g.show && this.live(q) ? q.h : 0]) }; }
}
// ---- the house's games: everybody bets, then it's played, then round again ----
export class House {
  constructor(kind, g) { this.g = g || { g: kind, ph: "bet", r: 1, p: [], seed: this.big(), res: 0, due: 0, dl: [], d: [], old: null }; }
  big() { return Math.floor(chance() * 4294967296); }
  static ok(kind, v) {  // can this be a bet? How much it comes to, or 0
    if (kind === "bj21") return int(v, 1, MOST) ? v : 0;
    if (kind === "races") return Array.isArray(v) && int(v[0], 0, 4) && int(v[1], 1, MOST) ? v[1] : 0;
    if (!Array.isArray(v) || !v.length || v.length > 12 || !v.every(b => Array.isArray(b) && spotOk(b[0]) && int(b[1], 1, MOST))) return 0; const n = v.reduce((a, b) => a + b[1], 0); return n <= MOST ? n : 0;
  }
  // l: who's here, [{s, n, c, bt: [round, bet or 0]}]. True if anything's changed
  step(now, l) {
    const g = this.g;
    if (g.ph === "bet") {
      const said = l.filter(o => o.bt && o.bt[0] === g.r), bets = said.filter(o => o.bt[1] && House.ok(g.g, o.bt[1]));
      if (!bets.length) { g.due = 0; return false; } const was = g.due; g.due ||= now + 20000;
      if (said.length < l.length && now < g.due) return !was;
      g.p = bets.map(o => ({ s: o.s, n: o.n, c: o.c, bt: o.bt[1], h: [], dn: 0, m: 0, x: 1 })); g.ph = "show"; g.due = now + SHOWN[g.g];
      if (g.g === "wheel") { g.res = rnd(37); g.old = [g.res, ...(g.old || [])].slice(0, 8); } if (g.g === "races") g.res = this.big();
      if (g.g === "bj21") { g.d = deck(); g.dl = [g.d.pop(), g.d.pop()]; for (const q of g.p) { q.h = [g.d.pop(), g.d.pop()]; if (natural(q.h)) q.dn = 1; } g.ph = "play"; g.due = now + THINK; if (natural(g.dl)) for (const q of g.p) q.dn = 1; this.end(now); }
      return true;
    }
    if (g.ph === "play") {
      let any = false; for (const o of l) { const q = g.p.find(q => q.s === o.s), m = o.mv; if (!q || q.dn || !m || m[0] !== g.r || m[1] !== q.m) continue; this.hit(q, m[2]); g.due = now + THINK; any = true; }
      for (const q of g.p) if (!q.dn && (now > g.due || !l.some(o => o.s === q.s))) { q.dn = 1; any = true; }
      if (any) this.end(now); return any;
    }
    if (now < g.due) return false; g.ph = "bet"; g.r++; g.p = []; g.due = 0; g.dl = []; g.d = []; if (g.g === "races") { g.seed = this.big(); g.res = 0; } return true;
  }
  hit(q, what) { const g = this.g; q.m++; if (what === "s") q.dn = 1; else { if (what === "d" && q.h.length === 2) { q.x = 2; q.dn = 1; } q.h.push(g.d.pop()); if (total(q.h).n > 20) q.dn = 1; } }
  end(now) { const g = this.g; if (!g.p.every(q => q.dn)) return; if (g.p.some(q => total(q.h).n <= 21 && !natural(q.h))) dealer(g.dl, g.d); g.ph = "show"; g.due = now + SHOWN.bj21; }
  run() { const g = this.g, o = { g: g.g, ph: g.ph, r: g.r, p: g.p.map(q => g.g === "bj21" ? [q.s, q.n, q.c, q.bt, q.h, q.dn, q.m, q.x] : [q.s, q.n, q.c, q.bt]) }; if (g.g === "races") { o.seed = g.seed; o.res = g.res; } if (g.g === "wheel") { o.res = g.res; o.old = g.old || []; } if (g.g === "bj21") o.dl = g.ph === "play" ? [g.dl[0], -1] : g.dl; if (g.ph === "bet" && g.due) o.go = 1; return o; }
}
// ---- what the others wrote is only ever these things, whatever they wrote ----
const face2 = c => Array.isArray(c) && int(c[0], 0, 65535) && int(c[1], 0, 9) ? [c[0], c[1]] : [0, 1], cards = (l, n, lo = 0) => Array.isArray(l) && l.length <= n && l.every(c => int(c, lo, 51)), BIG = 100000;
export function cleanRun(q) {
  if (!q || typeof q.g !== "string" || !Object.hasOwn(GAMES, q.g) || !int(q.r, 0, 1e6) || !Array.isArray(q.p) || q.p.length > 12) return null; const nm = v => text(v, 10) || "Someone";
  if (q.g === "poker") {
    if (!["wait", "play", "done"].includes(q.ph) || !int(q.k, 0, 1e7) || !cards(q.b, 5) || !int(q.d, -1, 20) || !int(q.cur, -1, 20) || !int(q.to, 0, BIG) || !int(q.mr, 0, BIG)) return null;
    const p = q.p.map(a => Array.isArray(a) && int(a[0], 0, 20) && [3, 4, 5, 7, 8, 10].every(i => int(a[i], 0, BIG)) && int(a[6], 0, 15) && (a[11] === 0 || (cards(a[11], 2) && a[11].length === 2)) ? [a[0], nm(a[1]), face2(a[2]), a[3], a[4], a[5], a[6], a[7], a[8], text(a[9], 40), a[10], a[11]] : null);
    return p.includes(null) ? null : { g: q.g, ph: q.ph, r: q.r, k: q.k, b: q.b, d: q.d, cur: q.cur, to: q.to, mr: q.mr, p };
  }
  if (!["bet", "play", "show"].includes(q.ph)) return null;
  const p = q.p.map(a => Array.isArray(a) && int(a[0], 0, SEATS) && House.ok(q.g, a[3]) && (q.g !== "bj21" || (cards(a[4], 22) && int(a[5], 0, 1) && int(a[6], 0, 30) && int(a[7], 1, 2))) ? [a[0], nm(a[1]), face2(a[2]), ...a.slice(3, q.g === "bj21" ? 8 : 4)] : null); if (p.includes(null)) return null;
  const o = { g: q.g, ph: q.ph, r: q.r, p, go: q.go === 1 ? 1 : 0 };
  if (q.g === "races") { if (!int(q.seed, 0, 4294967295) || !int(q.res, 0, 4294967295)) return null; o.seed = q.seed; o.res = q.res; }
  if (q.g === "wheel") { if (!int(q.res, 0, 36) || !Array.isArray(q.old) || q.old.length > 8 || !q.old.every(n => int(n, 0, 36))) return null; o.res = q.res; o.old = q.old; }
  if (q.g === "bj21") { if (!cards(q.dl, 22, -1)) return null; o.dl = q.dl; } return o;
}
export function cleanSeat(o, s) {
  if (!o || o.v !== 1 || o.s !== s) return null; const m = o.mv;
  return { s, n: text(o.n, 10) || "Someone", c: face2(o.c), left: o.left === 1 ? 1 : 0, buy: int(o.buy, 0, BIG) ? o.buy : 0, pk: typeof o.pk === "string" && /^[A-Za-z0-9+/=]{80,100}$/.test(o.pk) ? o.pk : "",
    bt: Array.isArray(o.bt) && int(o.bt[0], 0, 1e6) ? [o.bt[0], o.bt[1]] : null, mv: Array.isArray(m) && int(m[0], 0, 1e7) ? [m[0], m[1], m[2]] : null, run: s === 0 ? cleanRun(o.run) : null, pv: o.pv && typeof o.pv === "object" ? o.pv : {} };
}
export class Tables {
  // k: name(), face() my picture [skin, stage], keep(o) save it, pay(n) from my purse (false: can't), win(n) into it, ended(why, coins), changed(), uncall()
  constructor(line, k) { this.l = line; this.k = k; this.r = null; this.out = []; this.busy = false; this.at = 0; this.clear(); }
  clear() { this.seats = {}; this.sent = ""; this.pushed = -1e9; this.bad = 0; this.heard = 0; this.run = null; this.last = ""; this.hole = null; this.since = 0; this.box = {}; this.keys = {}; }
  save() { this.k.keep(this.r); }
  get host() { return !!this.r && this.r.seat === 0; }
  get g() { return this.r && this.r.g; }
  rnd(n) { return crypto.getRandomValues(new Uint8Array(n)); }
  // r: {id, room, key, seat, g the game, by whose table, born, live am I talking to the server?, buy coins I've changed for chips, pend a bet that's out, mv, bt, jwk, h the dealer's book}
  open(g) { this.clear(); this.r = { id: hex(this.rnd(4)), room: hex(this.rnd(16)), key: hex(this.rnd(32)), seat: 0, g, by: "", born: Date.now(), live: 0, buy: 0, loc: 0, h: null }; this.make(); this.sitMe(); this.look(); this.save(); }
  make() { this.D = this.r.g === "poker" ? new Poker(this.r.h) : new House(this.r.g, this.r.h); this.r.h = this.D.g; }
  sitMe() { if (this.r.g === "poker") this.D.sit(0, this.k.name() || "You", this.k.face()); }
  join(call, by) { this.clear(); this.r = { id: call.id, room: call.room, key: call.key, seat: 1, g: call.g, by, born: Date.now(), live: 1, buy: 0 }; this.at = 0; this.since = this.l.e.now(); this.save(); }
  back(r) {  // the app was closed at a table
    if (!r) return; const good = typeof r.room === "string" && /^[0-9a-f]{32}$/.test(r.room) && /^[0-9a-f]{64}$/.test(r.key) && Object.hasOwn(GAMES, r.g) && int(r.seat, 0, SEATS);
    this.clear(); this.r = r; if (good && Date.now() - (r.t || r.born) < OLD) { if (this.host) { this.make(); if (this.D.g.due) this.D.g.due = this.l.e.now() + 6000; this.look(); } else { this.run = cleanRun(r.run); this.since = this.l.e.now(); } return; }
    this.run = cleanRun(r.run); this.end("old");
  }
  // ---- my coins ----
  mine(run = this.run) { return run && run.p.find(q => q[0] === this.r.seat); }
  worth(mid) { const r = this.r; if (r.g !== "poker") return !r.pend || (!mid && this.run && this.run.ph === "play" && this.run.r === r.pend.r && this.mine()) ? 0 : r.pend.n; const q = this.mine(); return q ? (mid && this.run.ph === "play" ? q[7] : q[3]) + Math.max(0, r.buy - q[8]) : r.buy; }
  chips() { const n = Math.min(BUY, this.k.purse()); if (n < 2 * BLIND || !this.k.pay(n)) return false; this.r.buy += n; if (this.host) { this.D.buy(0, this.r.buy); this.look(); } this.save(); this.at = 0; return true; }
  bet(v) {  // on this round: 0 sits it out
    const r = this.r, run = this.run; if (!run || run.ph !== "bet" || (r.bt && r.bt[0] === run.r) || r.pend) return false; const n = v ? House.ok(r.g, v) : 0; if (v && (!n || !this.k.pay(n))) return false;
    r.bt = [run.r, v || 0]; if (n) r.pend = { r: run.r, n, v }; this.save(); this.at = 0; this.k.changed(); return true;
  }
  settle() {  // the dealer's phone says how it went
    const r = this.r, q = r.pend, run = this.run; if (!q || !run || (run.r === q.r && run.ph !== "show")) return; if (run.r < q.r) return;
    const me = run.r === q.r && this.mine(); let got = q.n;  // (it didn't count, or I missed it: the bet comes back)
    if (me) { if (r.g === "wheel") got = spun(q.v, run.res); if (r.g === "races") got = this.k.raced(run.seed, run.res, q.v); if (r.g === "bj21") got = settle(me[4], run.dl, q.v * me[7]) + (q.n - q.v * me[7]); }
    this.res = { r: q.r, in: q.n, got, me: !!me }; r.pend = null; this.k.win(got); this.save();
  }
  // ---- what I do ----
  move(what, to) {
    const r = this.r, run = this.run, me = this.mine(); if (!me) return false;
    if (r.g === "poker") { if (run.ph !== "play" || run.cur !== r.seat || (r.mv && r.mv[0] === run.k)) return false; r.mv = [run.k, what, to || 0];}
    else if (r.g === "bj21") { if (run.ph !== "play" || me[5] || (r.mv && r.mv[0] === run.r && r.mv[1] === me[6])) return false; if (what === "d") { if (me[4].length !== 2 || !r.pend || !this.k.pay(r.pend.v)) return false; r.pend.n += r.pend.v; } r.mv = [run.r, me[6], what]; }
    this.save(); this.at = 0; if (this.host) this.tick(this.l.e.now()); this.k.changed(); return true;
  }
  again() { const r = this.r; if (this.host) { const q = this.D.who(0); if (q) q.out = 0; this.look(); } else { r.inn = (r.inn || 0) + 1; r.mv = [r.inn, "in"]; this.save(); this.at = 0; } this.k.changed(); }
  waiting() { const r = this.r, run = this.run, me = this.mine(); return !!(r.mv && run && (r.g === "poker" ? r.mv[0] === run.k && r.mv[1] !== "in" : me && r.mv[0] === run.r && r.mv[1] === me[6])); }
  locals(on) { const r = this.r, D = this.D; r.loc = on ? 1 : 0; if (on) { const free = LOCALS.map((q, i) => i).filter(i => !D.who(10 + i)); while (D.g.p.length < 4 && free.length) { const i = free.splice(rnd(free.length), 1)[0]; D.sit(10 + i, LOCALS[i][0], this.k.local(i), 1); D.buy(10 + i, BUY); } } else for (const q of [...D.g.p]) if (q.bot) D.up(q.s); this.look(); }
  // ---- leaving ----
  leave(why = "") {
    const r = this.r; if (!r) return; const o = this.say(); o.left = 1;
    if (r.live && this.pushed > -1e9) this.out.push({ r: r.room, s: r.seat, k: r.key, o, n: 0 }); this.end(why, false);
  }
  end(why, mid = true) { const n = this.r ? this.worth(mid) : 0; this.r = null; this.D = null; this.k.keep(null); this.k.uncall(); if (n) this.k.win(n); this.clear(); this.k.ended(why, n); }
  // ---- the dealer's phone: moves things along ----
  tick(now) {
    if (!this.r || !this.host || !this.D) return; const D = this.D, g = D.g, here = Object.values(this.seats).filter(o => o.s && !o.left && o.age < GONE); let any = false;
    if (this.r.g !== "poker") { const me = { s: 0, n: this.k.name() || "Someone", c: this.k.face(), bt: this.r.bt, mv: this.r.mv }; if (D.step(now, [me, ...here])) this.look(); return; }
    for (const o of here) { if (!D.who(o.s)) { if (g.p.length >= SEATS && g.ph !== "play") { const b = g.p.find(q => q.bot); if (b) D.up(b.s); } if (D.sit(o.s, o.n, o.c)) any = true; } if (o.buy && D.buy(o.s, o.buy)) any = true; const q = D.who(o.s); if (q && q.out && !q.gone && o.mv && o.mv[1] === "in" && q.inn !== o.mv[0]) { q.inn = o.mv[0]; q.out = 0; any = true; } }
    for (const q of [...g.p]) if (q.s && !q.bot && !q.gone && (this.heard || !this.r.live)) { const o = this.seats[q.s]; if (!o || o.left || o.age > CLOSE) { D.up(q.s); any = true; } }
    if (g.ph !== "play") for (const q of [...g.p]) if (q.bot && q.st < 1) { D.up(q.s); any = true; }
    const q = g.p[g.cur];
    if (g.ph === "play" && q) {
      if (this.turnK !== g.k) { this.turnK = g.k; this.due = now + (q.bot ? 900 + rnd(900) : THINK + (q.s ? 3000 : 0)); }
      const m = q.s === 0 ? this.r.mv : this.seats[q.s]?.mv; if (!q.bot && m && m[0] === g.k && D.act(q.s, m[1], int(m[2], 0, BIG) ? m[2] : 0)) { q.slow = 0; any = true; }
      else if (now > this.due) { if (q.bot) { const [a, to] = D.bot(q); if (!D.act(q.s, a, to)) D.act(q.s, "c"); } else { D.act(q.s, g.to > q.bet ? "f" : "c"); q.slow = (q.slow || 0) + 1; if (q.slow > 1) { q.out = 1; q.slow = 0; } } any = true; }
    } else { if (this.restK !== g.k) { this.restK = g.k; this.due = now + (g.ph === "done" ? SHOWN.poker + (g.show ? 2500 : 0) : 1500); } if (now > this.due && D.ready().length > 1 && D.deal()) any = true; }
    if (any) this.look();
  }
  look() { const q = this.r.g === "poker" && this.D.who(0); this.hole = q && q.h ? { r: this.D.g.hand, h: q.h } : null; this.take(this.D.run()); if (!this.r) return; this.save(); this.at = 0; }
  take(run) {  // how things stand now
    const s = JSON.stringify(run); if (s === this.last) return; const was = this.run; this.last = s; this.run = run; this.r.run = run; this.r.t = Date.now(); if (!was || was.ph !== run.ph || was.r !== run.r || was.k !== run.k || was.go !== run.go) this.since = this.l.e.now(); this.settle(); this.k.changed(was);
  }
  // ---- talking ----
  say() { const r = this.r, o = { v: 1, s: r.seat, n: this.k.name() || "Someone", c: this.k.face() }; if (this.pk) o.pk = this.pk; if (r.buy) o.buy = r.buy; if (r.mv) o.mv = r.mv; if (r.bt) o.bt = r.bt; if (this.host) { o.run = this.run; if (r.g === "poker") o.pv = this.box; } return o; }
  async pair() {  // a pair of keys for this seat, so nobody else at the table can read its cards
    if (this.me) return; const E = { name: "ECDH", namedCurve: "P-256" }, r = this.r; if (!r.jwk) { const k = await crypto.subtle.generateKey(E, true, ["deriveBits"]); r.jwk = await crypto.subtle.exportKey("jwk", k.privateKey); this.save(); }
    this.me = await crypto.subtle.importKey("jwk", r.jwk, E, false, ["deriveBits"]); const p = { kty: "EC", crv: "P-256", x: r.jwk.x, y: r.jwk.y }; this.pk = b64(new Uint8Array(await crypto.subtle.exportKey("raw", await crypto.subtle.importKey("jwk", p, E, true, []))));
  }
  async shared(pk) { return this.keys[pk] ??= await sha(new Uint8Array(await crypto.subtle.deriveBits({ name: "ECDH", public: await crypto.subtle.importKey("raw", un64(pk), { name: "ECDH", namedCurve: "P-256" }, false, []) }, this.me, 256)), "cards"); }
  async wrap() {  // each player's cards, sealed for them
    const g = this.D.g, b = {}; if (g.ph === "wait") { this.box = {}; return; } for (const q of g.p) if (q.h && q.s && !q.bot) { const o = this.seats[q.s], had = this.box[q.s]; if (had && had[0] === g.hand) { b[q.s] = had; continue; } if (o && o.pk) try { b[q.s] = [g.hand, await this.seal(await this.shared(o.pk), q.h)]; } catch (e) {} } this.box = b;
  }
  async unwrap(h) { const v = h.pv[this.r.seat]; if (this.r.g !== "poker" || !Array.isArray(v) || (this.hole && this.hole.r === v[0]) || !h.pk || typeof v[1] !== "string") return; const c = await this.open2(await this.shared(h.pk), v[1]); if (cards(c, 2) && c.length === 2) { this.hole = { r: v[0], h: c }; this.k.changed(); } }
  async turn(now) {
    if (this.busy || !this.l.ticket) return; const r = this.r;
    if (this.out.length && now > (this.outAt || 0)) { const q = this.out[0]; this.busy = true; this.outAt = now + 1500; try { const t = await this.ask({ r: q.r, s: q.s, d: await this.seal(this.un(q.k), q.o) }); if (t || ++q.n > 5) this.out.shift(); } finally { this.busy = false; } return; }
    if (!r || !r.live || now < this.at) return; this.busy = true;
    try {
      if (r.g === "poker") { await this.pair(); if (this.host) { let n; do { n = this.D.g.hand; await this.wrap(); if (this.r !== r) return; } while (n !== this.D.g.hand); } if (this.r !== r) return; }
      const o = this.say(), s = JSON.stringify(o), push = s !== this.sent || now - this.pushed > 8000, q = { r: r.room, s: r.seat }; if (push) q.d = await this.seal(this.un(r.key), o);
      const t = await this.ask(q); if (this.r !== r) return; now = this.l.e.now();
      if (t === "taken") { if (this.host || ++r.seat >= SEATS) { this.end("full"); return; } this.sent = ""; this.save(); this.at = now; return; }
      if (!t) { this.at = now + Math.min(4000, 700 * 2 ** this.bad++); if (this.bad === 3) this.k.changed(); if (!this.host && now - (this.heard || this.since) > CLOSE * 2000) this.end("net"); return; }
      const sick = this.bad > 2; this.bad = 0; this.heard = now; if (push) { this.sent = s; this.pushed = now; }
      const seats = {}; for (const [i, age, d] of t) if (int(i, 0, SEATS)) { const c = cleanSeat(await this.open2(this.un(r.key), d), i); if (c) seats[i] = { ...c, age }; } if (this.r !== r) return;
      const names = l => Object.values(l).filter(o => !o.left && o.age < GONE).map(o => o.s + o.n).join(), moved = names(seats) !== names(this.seats) || sick; this.seats = seats;
      if (this.host) this.tick(now); else {
        const h = seats[0]; if (h && h.left && h.run && h.run.g === r.g) { this.take(h.run); if (this.r !== r) return; } if (!h || h.left || h.age > CLOSE) { this.end(h && !h.left ? "quiet" : "shut"); return; }  // (how it stood when they closed it)
        if (h.run && h.run.g === r.g) { await this.unwrap(h); if (this.r !== r) return; this.take(h.run); }
      }
      if (this.r !== r) return; if (moved) this.k.changed(); const fresh = JSON.stringify(this.say()) !== s; this.at = fresh ? 0 : Math.max(this.at, now + (this.alone ? 3000 : 1400));
    } finally { this.busy = false; }
  }
  get alone() { return !Object.values(this.seats).some(o => o.s !== this.r.seat && !o.left && o.age < CLOSE); }
  get here() { const r = this.r; return !r ? [] : [{ s: r.seat, n: "You", c: this.k.face(), me: 1 }, ...Object.values(this.seats).filter(o => o.s !== r.seat && !o.left && o.age < CLOSE).map(o => ({ s: o.s, n: o.n, c: o.c, away: o.age > GONE, bt: o.bt }))]; }
  get left() { return Math.max(0, Math.ceil((this.since + THINK - this.l.e.now()) / 1000)); }
}
for (const [a, b] of [["seal", "seal"], ["open2", "open"], ["lock", "lock"], ["ask", "ask"], ["un", "un"]]) Tables.prototype[a] = Raids.prototype[b];
void enc; void dec;
