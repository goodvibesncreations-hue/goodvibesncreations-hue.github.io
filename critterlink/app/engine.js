// The bridge to the game's core (game.wasm), its saves, and the server.
const enc = new TextEncoder(), dec = new TextDecoder();
const b64 = u8 => { let s = ""; for (let i = 0; i < u8.length; i += 8192) s += String.fromCharCode(...u8.subarray(i, i + 8192)); return btoa(s); };
const un64 = t => Uint8Array.from(atob(t), c => c.charCodeAt(0));
const hex = u8 => [...u8].map(x => x.toString(16).padStart(2, "0")).join("");

// Saves: one entry for each of the watch's flash entries. A write that fails is reported once.
export class Saves {
  constructor(store) { this.s = store; this.failed = false; this.touched = false; }
  get(k) { const t = this.s.getItem("cl." + k); return t === null ? null : un64(t); }
  put(k, u8) {
    try { if (u8.length) this.s.setItem("cl." + k, b64(u8)); else this.s.removeItem("cl." + k); this.failed = false; }
    catch (e) { this.failed = true; }
    if (k !== "pet" && k !== "look") this.touched = true;
  }
  all() { const o = {}; for (let i = 0; i < this.s.length; i++) { const k = this.s.key(i); if (k.startsWith("cl.")) o[k.slice(3)] = this.s.getItem(k); } return o; }
  replace(o) {
    const old = []; for (let i = 0; i < this.s.length; i++) if (this.s.key(i).startsWith("cl.")) old.push(this.s.key(i));
    old.forEach(k => this.s.removeItem(k));
    for (const k in o) this.s.setItem("cl." + k, o[k]);
  }
}

export class Engine {
  constructor(saves, { now = () => performance.now(), clock = localClock, random = u => crypto.getRandomValues(u) } = {}) { this.saves = saves; this.now = now; this.clock = clock; this.random = random; }
  async start(bytes) {
    const str = p => { const m = this.mem(); let e = p; while (m[e]) e++; return dec.decode(m.slice(p, e)); };
    const js = {
      kv_get: (k, to, most) => { const v = this.saves.get(str(k)); if (!v || v.length > most) return 0; this.mem().set(v, to); return v.length; },
      kv_put: (k, p, n) => this.saves.put(str(k), this.mem().slice(p, p + n)),
      now_ms: () => Math.floor(this.now()) >>> 0,
      clock_s: () => this.clock(),
      rnd: (p, n) => { const u = new Uint8Array(n); this.random(u); this.mem().set(u, p); },
    };
    this.x = (await WebAssembly.instantiate(bytes, { js })).instance.exports;
    if (this.x._initialize) this.x._initialize();
    this.str = str;
    this.x.boot();
    this.x.after_boot();
    this.id = hex(this.saves.get("id"));
    return this;
  }
  mem() { return new Uint8Array(this.x.memory.buffer); }
  give(t) { const u = enc.encode(t + "\0"), p = this.x.room(u.length); if (!p) return 0; this.mem().set(u, p); return p; }
  state() { return JSON.parse(this.str(this.x.state())); }
  json(f, ...a) { return JSON.parse(this.str(this.x[f](...a))); }
  picture(p) { return new Uint8ClampedArray(this.x.memory.buffer, p, 192 * 192 * 4); }
}

// Seconds since 2026-01-01 00:00 on the person's own clock (what the watch counts).
export function localClock(d = new Date()) {
  return Math.floor((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate(), d.getHours(), d.getMinutes(), d.getSeconds()) - Date.UTC(2026, 0, 1)) / 1000);
}

// ---- the server ----
export class Line {
  constructor(engine, server, ticket) { this.e = engine; this.server = server; this.ticket = ticket; this.at = 0; this.busy = false; this.bad = 0; this.state = "idle"; }
  async ask(what, body) { return fetch(this.server + "/app/" + what, { method: "POST", body, headers: { "content-type": "text/plain" } }); }
  async unlock(code) {  // "ok", "code", "wait", "net"
    try {
      const r = await this.ask("unlock", JSON.stringify({ id: this.e.id, code }));
      if (r.status === 401) return "code";
      if (r.status === 429) return "wait";
      if (!r.ok) return "net";
      this.ticket = (await r.text()).split("\n")[1];
      return "ok";
    } catch (e) { return "net"; }
  }
  // Called often; talks when it's time.
  async turn(now) {
    if (this.busy || !this.ticket || !this.server) return;
    if (!this.e.x.net_need()) { this.state = "idle"; return; }
    if (now < this.at && !(this.e.x.net_hurry() && !this.bad)) return;
    this.busy = true;
    let gap = -1;
    try {
      this.e.x.net_make(0);
      const body = this.e.str(this.e.x.text()), r = await this.ask("net", this.e.id + " " + this.ticket + "\n" + body), t = await r.text();
      if (r.status === 403) this.state = "locked";
      else if (r.ok) gap = this.e.x.net_take(this.e.give(t));
    } catch (e) {}
    this.bad = gap < 0 ? this.bad + 1 : 0;
    if (this.state !== "locked") this.state = this.bad > 1 ? "off" : this.bad ? this.state : "on";
    this.at = this.e.now() + (gap < 0 ? Math.min(60000, 2000 * 2 ** this.bad) : Math.max(gap, 400));
    this.busy = false;
  }
  leaving() {  // the app is going away: say so (friends see "offline" right away)
    if (!this.ticket || !this.server || this.busy || !this.e.x.net_need()) return;
    this.e.x.net_make(1);
    fetch(this.server + "/app/net", { method: "POST", keepalive: true, headers: { "content-type": "text/plain" }, body: this.e.id + " " + this.ticket + "\n" + this.e.str(this.e.x.text()) }).catch(() => {});
    this.at = 0;
  }
}

// ---- backups: sealed here with a code only this person has ----
const LETTERS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";  // no 0 O 1 I
export const codeOf = (id, secret) => {  // 4 bytes of the ID and 6 secret ones: 16 letters
  const u = [...id.slice(2), ...secret]; let v = 0n, t = "";
  for (const b of u) v = v << 8n | BigInt(b);
  for (let i = 15; i >= 0; i--) t += LETTERS[Number(v >> BigInt(i * 5) & 31n)];
  return t.match(/..../g).join("-");
};
export const readCode = t => {
  t = t.toUpperCase().replace(/[^A-Z0-9]/g, "").replace(/0/g, "O").replace(/1/g, "I");
  if (t.length !== 16) return null;
  let v = 0n;
  for (const c of t) { const k = LETTERS.indexOf(c); if (k < 0) return null; v = v << 5n | BigInt(k); }
  const u = []; for (let i = 9; i >= 0; i--) u.push(Number(v >> BigInt(i * 8) & 255n));
  return { id: Uint8Array.from([0xCA, 0x11, ...u.slice(0, 4)]), secret: Uint8Array.from(u.slice(4)) };
};
async function keys(id, secret) {
  const k = await crypto.subtle.importKey("raw", secret, "PBKDF2", false, ["deriveBits"]);
  const b = new Uint8Array(await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: enc.encode("critterlink-save-1|" + hex(id)), iterations: 200000 }, k, 512));
  return { proof: hex(b.slice(32)), box: await crypto.subtle.importKey("raw", b.slice(0, 32), "AES-GCM", false, ["encrypt", "decrypt"]) };
}
export class Backup {
  constructor(line, saves) { this.l = line; this.s = saves; this.at = 0; this.k = null; this.busy = false; }
  code() {
    let q = this.s.get("bsec");
    if (!q) { q = crypto.getRandomValues(new Uint8Array(6)); this.s.put("bsec", q); }
    return codeOf(this.s.get("id"), q);
  }
  async save() {
    if (this.busy || !this.l.ticket) return false;
    this.busy = true;
    let ok = false;
    try {
      this.code();
      if (!this.k) this.k = await keys(this.s.get("id"), this.s.get("bsec"));
      const iv = crypto.getRandomValues(new Uint8Array(12));
      this.s.touched = false;
      const sealed = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv }, this.k.box, enc.encode(JSON.stringify(this.s.all())))), all = new Uint8Array(12 + sealed.length);
      all.set(iv); all.set(sealed, 12);
      const r = await this.l.ask("save", this.l.e.id + " " + this.l.ticket + "\n" + JSON.stringify({ proof: this.k.proof, data: b64(all) }));
      ok = r.ok;
      if (ok) { this.at = Date.now(); try { this.s.s.setItem("clBackupAt", String(this.at)); } catch (e) {} }
    } catch (e) {}
    if (!ok) this.s.touched = true;
    this.busy = false;
    return ok;
  }
  async restore(text) {  // "ok", "code", "none", "wait", "net"
    const c = readCode(text);
    if (!c) return "code";
    try {
      const k = await keys(c.id, c.secret), r = await this.l.ask("restore", JSON.stringify({ id: hex(c.id), proof: k.proof }));
      if (r.status === 404) return "none";
      if (r.status === 429) return "wait";
      if (!r.ok) return "net";
      const all = un64((await r.text()).split("\n")[2]);
      this.s.replace(JSON.parse(dec.decode(await crypto.subtle.decrypt({ name: "AES-GCM", iv: all.slice(0, 12) }, k.box, all.slice(12)))));
      return "ok";
    } catch (e) { return "net"; }
  }
}

// ---- where the phone is: only a scrambled number for the square you're in ever gets saved ----
export async function cellOf(lat, lon, salt) {
  const la = Math.floor(lat / 0.0028), step = 0.0028 / Math.max(0.2, Math.cos((la + 0.5) * 0.0028 * Math.PI / 180)), lo = Math.floor(lon / step);
  const h = new Uint8Array(await crypto.subtle.digest("SHA-256", enc.encode(b64(salt) + "|" + la + "|" + lo)));
  return { cell: ((h[0] << 24 | h[1] << 16 | h[2] << 8 | h[3]) >>> 0), lat: (la + 0.5) * 0.0028, lon: (lo + 0.5) * step };
}
export const metres = (a, b) => { const k = 111320, x = (a.lon - b.lon) * k * Math.cos(a.lat * Math.PI / 180), y = (a.lat - b.lat) * k; return Math.hypot(x, y); };
