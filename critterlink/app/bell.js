// Notifications: this phone buzzes for messages, gifts and raid calls while the app's closed.
// The server learns which boxes are mine and where to ring, never whose they are: that list stays on the phone, for sw.js.
import { sha, hex } from "./camps.js";
const b64u = b => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const un64u = s => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), c => c.charCodeAt(0));
export const NAMES = "cl-bell";  // a cache of its own, that sw.js can read
export const ringBox = async raw => hex((await sha(raw, "ring")).slice(0, 16));
export const cupBox = async raw => hex((await sha(raw, "cupbell")).slice(0, 16));
export const callBox = async raw => hex((await sha(raw, "tablebell")).slice(0, 16)), moveBox = async raw => hex((await sha(raw, "movebell")).slice(0, 16));  // (parlour.js)
export class Bell {
  // keep: {get, set}.  raw(i, theirs): what I share with a friend (camps.js)
  constructor(line, keep, raw) { this.l = line; this.keep = keep; this.raw = raw; this.last = ""; this.at = -1e9; this.busy = false; this.say = ""; }
  week() { return -1; }  // the cup's week, if I'm in it with somebody (app.js)
  get can() { return typeof Notification !== "undefined" && "serviceWorker" in navigator && "PushManager" in window; }
  get on() { return this.can && this.keep.get("clBell") === "1" && Notification.permission === "granted"; }
  get no() { return this.can && Notification.permission === "denied"; }
  async ask(q, more = {}) { try { const r = await fetch(this.l.server + "/app/bell", { method: "POST", headers: { "content-type": "text/plain" }, body: this.l.e.id + " " + this.l.ticket + "\n" + JSON.stringify(q), ...more }); return r.ok ? (await r.text()).split("\n") : null; } catch (e) { return null; } }
  async boxes(friends) {  // everything that could be for me, and whose it is
    const b = [], names = {}, put = (box, kind, f) => { b.push([box, kind]); names[box.slice(0, 12)] = { n: f.n, k: kind }; };
    for (const f of friends) {
      const p = this.l.e.x.mail_box(f.i); if (!p) continue;
      put(hex(this.l.e.mem().slice(p, p + 16)), "m", f);
      const raw = f.dev === "phone" && this.raw(f.i, true); if (!raw) continue;
      put(hex((await sha(raw, "gift")).slice(0, 16)), "g", f); put(await ringBox(raw), "r", f); put(await cupBox(raw), "c", f); put(await callBox(raw), "a", f); put(await moveBox(raw), "d", f);
    }
    const w = this.week(); if (w >= 0) b.push([hex((await sha(new TextEncoder().encode(this.l.e.id), "cupweek" + w)).slice(0, 16)), "w" + w]);  // in the cup: ring when it's decided
    return { b, names };
  }
  async who(box, friends) { for (const f of friends) if (box && (await this.boxes([f])).b.some(x => x[0].startsWith(box))) return f.i; return -1; }  // which friend a notification was about
  async sign(friends, fresh) {  // sign up, or again if anything's changed
    const reg = await navigator.serviceWorker.ready; let sub = await reg.pushManager.getSubscription();
    if (!sub || fresh) {
      const k = await this.ask({}); if (!k) return false;
      const key = un64u(k[1]), had = sub && sub.options && sub.options.applicationServerKey;
      if (sub && had && b64u(had) !== k[1]) { await sub.unsubscribe(); sub = null; }
      sub = sub || await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key });
    }
    const { b, names } = await this.boxes(friends);
    const c = await caches.open(NAMES); await c.put("names", new Response(JSON.stringify(names)));
    const q = { ep: sub.endpoint, p: b64u(sub.getKey("p256dh")), a: b64u(sub.getKey("auth")), b };
    if (!await this.ask(q)) return false;
    this.last = JSON.stringify(q); return true;
  }
  async turnOn(friends) {  // "on", "no" (they said no), or "net"
    this.busy = true;
    try {
      if (await Notification.requestPermission() !== "granted") return "no";
      if (!await this.sign(friends, true)) return "net";
      this.keep.set("clBell", "1"); this.at = Date.now(); return "on";
    } catch (e) { return "net"; } finally { this.busy = false; }
  }
  async turnOff() {
    this.keep.set("clBell", "0"); this.busy = true;
    try { await this.ask({ off: 1 }); const s = await (await navigator.serviceWorker.ready).pushManager.getSubscription(); if (s) await s.unsubscribe(); await caches.delete(NAMES); } catch (e) {} finally { this.busy = false; }
  }
  async test() { const r = await this.ask({ test: 1 }); return !!r && /^20[0-9]$/.test(r[1]); }
  // Now and then: a new friend, or a phone that gave this app a new address? Tell the server.
  async turn(friends) {
    const who = friends.map(f => f.i + f.n + f.dev).join() + this.week(); if (!this.on || this.busy || !this.l.ticket || !this.l.server || (who === this.who && Date.now() - this.at < 43200000) || Date.now() - this.at < 15000) return;
    this.busy = true; this.at = Date.now(); try { if (await this.sign(friends, false)) this.who = who; } catch (e) {} finally { this.busy = false; }
  }
  away() { if (this.on && this.l.ticket) this.ask({ away: 1 }, { keepalive: true }); }  // I've put it down: ring from now on
  async clear() { if (this.on) try { for (const n of await (await navigator.serviceWorker.ready).getNotifications()) n.close(); } catch (e) {} }
}
