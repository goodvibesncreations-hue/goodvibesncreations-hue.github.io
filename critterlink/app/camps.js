// Friends' camps: a sealed copy of your yard for each friend with the app, and gifts left at each other's mailboxes.
// The server only keeps it: the boxes' names and the seals come from what the two of you share (camp_key in core.cpp).
import { ITEMS, OUTFITS } from "./jobs.js";
const enc = new TextEncoder(), dec = new TextDecoder();
export const b64 = u8 => btoa(String.fromCharCode(...u8)), un64 = t => Uint8Array.from(atob(t), c => c.charCodeAt(0));
export const hex = u8 => [...u8].map(x => x.toString(16).padStart(2, "0")).join("");
export const sha = async (raw, what) => { const w = enc.encode(what), u = new Uint8Array(32 + w.length); u.set(raw); u.set(w, 32); return new Uint8Array(await crypto.subtle.digest("SHA-256", u)); };
export const text = (v, n) => typeof v === "string" ? v.replace(/[\x00-\x1f\x7f]/g, " ").trim().slice(0, n) : "", int = (v, lo, hi) => Number.isInteger(v) && v >= lo && v <= hi;
export const GIFTS = 3;  // to one friend in a day
// What a friend sent is only ever these things, whatever they sent.
export function cleanCamp(c, looks) {
  if (!c || c.v !== 1) return null;
  const list = (l, n, f) => (Array.isArray(l) ? l.slice(0, n) : []).map(f).filter(Boolean);
  return { sign: text(c.sign, 60), look: int(c.look, 0, looks - 1) ? c.look : 0, fit: typeof c.fit === "string" && Object.hasOwn(OUTFITS, c.fit) ? c.fit : null,
    pals: list(c.pals, 10, p => p && int(p.skin, 0, 65535) && int(p.st, 1, 3) ? { n: text(p.n, 18) || "Somebody", skin: p.skin, st: p.st } : null),
    yard: list(c.yard, 40, q => Array.isArray(q) && typeof q[0] === "string" && int(q[1], 0, 20) && int(q[2], 0, 20) ? [q[0], q[1], q[2]] : null) };
}
export function cleanGift(g) {
  if (!g || !int(g.id, 1, 2 ** 48)) return null;
  const real = typeof g.k === "string" && Object.hasOwn(ITEMS, g.k) && !ITEMS[g.k].job;
  return { id: g.id, k: real ? g.k : null, c: real && int(g.c, 1, 5) ? g.c : 1, note: text(g.note, 60) };
}
export class Camps {
  // look(): what my camp's like now.  keep(): save.  came(list): somebody's been
  constructor(line, hooks) { this.l = line; this.k = hooks; this.acks = {}; this.last = ""; this.pushed = -1e9; this.asked = -1e9; this.busy = false; }
  raw(i, theirs) { const p = this.l.e.x.camp_key(i, theirs ? 1 : 0); return p ? this.l.e.mem().slice(p, p + 32) : null; }
  async key(raw) {
    const seal = await sha(raw, "seal");
    return { box: hex((await sha(raw, "camp")).slice(0, 16)), gift: hex((await sha(raw, "gift")).slice(0, 16)), k: await crypto.subtle.importKey("raw", seal, "AES-GCM", false, ["encrypt", "decrypt"]) };
  }
  async seal(k, o) { const iv = crypto.getRandomValues(new Uint8Array(12)), s = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv }, k, enc.encode(JSON.stringify(o)))), all = new Uint8Array(12 + s.length); all.set(iv); all.set(s, 12); return b64(all); }
  async open(k, t) { try { const u = un64(t); return JSON.parse(dec.decode(await crypto.subtle.decrypt({ name: "AES-GCM", iv: u.slice(0, 12) }, k, u.slice(12)))); } catch (e) { return null; } }
  async ask(q) {
    try { const r = await this.l.ask("camp", this.l.e.id + " " + this.l.ticket + "\n" + JSON.stringify(q)); if (!r.ok) return null; const t = await r.text(); return t.startsWith("OK\n") && t.endsWith("E\n") ? t.split("\n") : null; } catch (e) { return null; }
  }
  // the friends with the app, as they are this moment
  friends(list) { return list.filter(f => f.dev === "phone").map(f => ({ i: f.i, n: f.n, mine: this.raw(f.i, false), theirs: this.raw(f.i, true) })).filter(f => f.mine && f.theirs); }
  async visit(i) {  // their camp, "none", or "net"
    const raw = this.raw(i, true); if (!raw || !this.l.ticket) return "net";
    const k = await this.key(raw), t = await this.ask({ r: k.box }); if (!t) return "net";
    const c = t.find(q => q.startsWith("C ")); return (c && await this.open(k.k, c.split(" ")[2])) || "none";
  }
  async leave(raw, g) { const k = await this.key(raw); return [k.gift, await this.seal(k.k, g)]; }  // a gift, ready to go
  async farewell(raw) { return (await this.key(raw)).box; }
  // Now and then: put my camp up if it's changed, leave what's waiting, look in my mailboxes.
  async turn(now, list, C) {
    if (this.busy || !this.l.ticket) return;
    const fr = this.friends(list), mine = JSON.stringify([this.k.look(), fr.map(f => hex(f.mine).slice(0, 8))]);
    const push = mine !== this.last && now - this.pushed > 300000 && fr.length, out = C.out.slice(0, 6), look = fr.length && (now - this.asked > 300000 || (Object.keys(this.acks).length && now - this.asked > 20000));
    if (!push && !look && !C.drop.length && !(out.length && now - (this.tried || -1e9) > 5000)) return;
    this.busy = true; this.tried = now;
    try {
      const q = {}, keys = await Promise.all(fr.map(async f => ({ f, a: await this.key(f.mine), b: await this.key(f.theirs) }))), gone = C.drop.slice(0, 24);
      if (gone.length) q.w = gone.map(b => [b, ""]);
      else if (push) q.w = await Promise.all(keys.map(async x => [x.a.box, await this.seal(x.a.k, this.k.look())]));
      if (out.length) q.g = out.map(o => o.d);
      const unsure = out.filter(o => o.sent); for (const o of out) o.sent = 1; if (out.length) this.k.keep();  // (from here on, it may be there)
      if (look) { q.m = keys.map(x => x.b.gift); q.a = q.m.map(b => this.acks[b] || 0); this.asked = now; }
      const t = await this.ask(q);
      if (t) {
        if (gone.length) C.drop = C.drop.filter(b => !gone.includes(b)); else if (push) { this.last = mine; this.pushed = now; }
        const G = t.find(l => l.startsWith("G "));
        if (out.length && G) { C.out = C.out.filter(o => !out.includes(o)); out.forEach((o, i) => { if (G[2 + i] === "1") return; if (unsure.includes(o)) C.out.push(o); else if (o.k) this.k.back(o); }); }  // no room: it comes back, unless an earlier try might have got through
        if (look) this.acks = {};
        const came = [];
        for (const l of t) if (l.startsWith("M ")) {
          const [, i, n, , d] = l.split(" "), x = keys[+i]; if (!x) continue;
          this.acks[x.b.gift] = Math.max(this.acks[x.b.gift] || 0, +n);
          const g = cleanGift(await this.open(x.b.k, d)); if (!g || C.ids.includes(g.id)) continue;  // (one that came twice counts once)
          C.ids = [...C.ids, g.id].slice(-80); came.push({ ...g, by: x.f.n });
        }
        this.k.keep(); if (came.length) this.k.came(came); else if (out.length || gone.length) this.k.keep();
      }
    } finally { this.busy = false; }
  }
}
