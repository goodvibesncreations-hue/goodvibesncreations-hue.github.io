// The Long Odds: the arcade in the village. Coins only: the ones you find and win out here, never real money.
// Cards, slots and races are bets, and can be switched off with a code. The cabinets cost a few coins and pay for skill.
import { deck, total, natural, dealer, settle, face, chance, race, LANES, RUN } from "./cards.js";
import { thing, furnPic } from "./world.js";
import { BERRIES } from "./jobs.js";
export const LIMIT = 200;  // lose this much in a day, and Vera sends you home
export const BETTING = ["bj", "slots", "race"];
export const REEL = [5, 4, 4, 4, 3, 3, 3, 3, 3, 2, 2, 2, 2, 2, 2, 1, 1, 1, 1, 1];  // how often each comes up: 5 is the star
export const PAYS = { 5: 200, 4: 100, 3: 40, 2: 18, 1: 10, 0: 8 };
REEL.length = 0; [1, 2, 3, 4, 5, 5].forEach((n, i) => { for (let k = 0; k < n; k++) REEL.push(5 - i); });
export function line(a) {  // what three symbols pay, for each coin
  if (a[0] === a[1] && a[1] === a[2]) return PAYS[a[0]];
  const s = a.filter(q => q === 5).length; return s === 2 ? 15 : s === 1 ? 1 : 0;
}
export const VERA = ["The house always wins, darling. But the house is me, and I've a soft spot.", "The slots pay back about ninety-three in every hundred, over a long night. Nobody's had a night that long.", "Pinball's the only honest work in here.", "I had a system once. Now I've got a building."];
const rnd = n => Math.floor(chance() * n);
// ---- pinball: a table 200 by 300, a ball, two flippers ----
export class Pin {
  constructor(hit = () => {}) {
    this.hit = hit; this.score = 0; this.balls = 3; this.l = this.r = 0; this.al = this.ar = .45; this.lit = [0, 0, 0]; this.over = false; this.t = 0;
    this.walls = [[8, 64, 8, 232], [8, 64, 22, 34], [22, 34, 50, 14], [50, 14, 92, 7], [92, 7, 138, 9], [138, 9, 172, 24], [172, 24, 192, 52], [192, 52, 192, 300], [176, 74, 176, 300], [8, 232, 58, 262], [176, 232, 126, 262], [176, 74, 178, 71]];
    this.bump = [[58, 92, 13], [122, 86, 13], [90, 134, 13]]; this.sling = [[30, 186, 48, 220], [154, 186, 136, 220]]; this.star = [[14, 110], [14, 136], [14, 162]]; this.flash = {}; this.rack();
  }
  rack() { this.t0 = this.t; this.b = { x: 184, y: 286, vx: 0, vy: 0 }; this.lane = true; this.still = 0; }
  launch(p = 1) { if (this.lane && this.b.y > 270 && !this.over) { this.b.vy = -(500 + 120 * p); this.hit("rocket"); } }
  get ready() { return this.lane && this.b.y > 280 && Math.abs(this.b.vy) < 20 && !this.over; }
  add(n, k) { this.score += n; this.flash[k] = this.t; }
  step(ms) {
    for (let left = Math.min(ms, 60) / 1000; left > 0 && !this.over; left -= 1 / 600) this.tick(1 / 600);
  }
  tick(dt) {
    const b = this.b; this.t += dt * 1000;
    for (const [a, on, w] of [["al", this.l, "wl"], ["ar", this.r, "wr"]]) { const to = on ? -.5 : .45, d = to - this[a], m = 15 * dt; this[w] = Math.abs(d) < m ? 0 : Math.sign(d) * 15; this[a] = Math.abs(d) < m ? to : this[a] + Math.sign(d) * m; }
    b.vy += (400 + Math.min(1200, (this.t - this.t0) / 150)) * dt;  // (it tips a little more the longer you last)
    b.x += b.vx * dt; b.y += b.vy * dt;
    if (this.lane && b.y > 286) { b.y = 286; if (b.vy > 0) b.vy = 0; }
    if (this.lane && b.x < 170) this.lane = false;
    const R = 5, off = (nx, ny, deep, e, sx = 0, sy = 0) => { b.x += nx * deep; b.y += ny * deep; const v = (b.vx - sx) * nx + (b.vy - sy) * ny; if (v < 0) { b.vx -= (1 + e) * v * nx; b.vy -= (1 + e) * v * ny; } return -v; };
    const seg = ([x0, y0, x1, y1], e, r = 0) => { const dx = x1 - x0, dy = y1 - y0, u = Math.max(0, Math.min(1, ((b.x - x0) * dx + (b.y - y0) * dy) / (dx * dx + dy * dy))), px = x0 + u * dx, py = y0 + u * dy, d = Math.hypot(b.x - px, b.y - py); return d < R + r && d > 0 ? { nx: (b.x - px) / d, ny: (b.y - py) / d, deep: R + r - d, e, px, py } : null; };
    for (const w of this.walls) { const c = seg(w, .45); if (c) off(c.nx, c.ny, c.deep, c.e); }
    if (!this.lane) { const c = seg([172, 24, 178, 72], .5); if (c) off(-Math.abs(c.nx), c.ny, c.deep, .5); }  // the way back in's shut
    this.bump.forEach(([x, y, r], i) => { const d = Math.hypot(b.x - x, b.y - y); if (d < r + R && d > 0) { const nx = (b.x - x) / d, ny = (b.y - y) / d; off(nx, ny, r + R - d, .8); const v = b.vx * nx + b.vy * ny; if (v < 210) { b.vx += (210 - v) * nx; b.vy += (210 - v) * ny; } this.add(10, "b" + i); this.hit("hit"); } });
    this.sling.forEach((s, i) => { const c = seg(s, .6, 3); if (c) { const v = off(c.nx, c.ny, c.deep, .6); if (v > 40) { b.vx += c.nx * 120; b.vy += c.ny * 120; this.add(5, "s" + i); this.hit("tap"); } } });
    this.star.forEach(([x, y], i) => { if (!this.lit[i] && Math.hypot(b.x - x, b.y - y) < R + 6) { this.lit[i] = 1; this.add(25, "t" + i); this.hit("pick"); if (this.lit.every(Boolean)) { this.add(200, "all"); this.lit = [0, 0, 0]; this.hit("found"); } } });
    for (const [x, a, w, m] of [[58, this.al, this.wl, 1], [126, this.ar, this.wr, -1]]) { const c = seg([x, 262, x + m * Math.cos(a) * 26.5, 262 + Math.sin(a) * 26.5], .35, 3); if (c) off(c.nx, c.ny, c.deep, .35, -w * m * (c.py - 262) * m, w * m * (c.px - x) * m * m); }
    const v = Math.hypot(b.vx, b.vy); if (v > 680) { b.vx *= 680 / v; b.vy *= 680 / v; }
    if (this.lane || Math.hypot(b.x - (this.sx ?? 0), b.y - (this.sy ?? 0)) > 14) { this.sx = b.x; this.sy = b.y; this.still = 0; } else if ((this.still += dt) > 4) { b.vx += (chance() - .5) * 200; b.vy -= 240; this.still = 0; }  // (it can be held, but not for ever)
    if (b.y > 312 || b.x < -9 || b.x > 209 || b.y < -9) { this.balls--; this.hit("miss"); if (this.balls > 0) this.rack(); else this.over = true; }
  }
}
export const pinCoins = s => Math.min(20, Math.floor(s / 250));
const GAMES = {
  bj: "Blackjack", slots: "Slots", race: "The races", pin: "Pinball", claw: "The claw",
};
export class Odds {
  // k: coins(), pay(n) a bet or a price: false if you can't. win(n), s() what's saved, save(), fx, toast, pic(skin, st), critter(r) somebody to race, item(k), plush(), calm(), off() are bets switched off?, today()
  constructor(root, k) {
    this.r = root; this.k = k; this.page = ""; this.bet = { bj: 5, slots: 1, race: 5 };
    root.addEventListener("click", e => { const b = e.target.closest("[data-o]"); if (!b || b.disabled) return; const [a, v] = b.dataset.o.split(":"); if (!["spin", "drop", "deal"].includes(a)) k.fx("tap"); this[a](v); });
  }
  get on() { return !!this.page && !this.r.hidden; }
  get day() { const s = this.k.s(), d = this.k.today(); if (!s.odds || s.odds.d !== d) s.odds = { ...(s.odds || {}), d, lost: 0 }; return s.odds; }
  get done() { return this.day.lost >= LIMIT; }
  close() { this.stop(); this.page = ""; this.r.hidden = true; this.r.innerHTML = ""; this.k.closed(); }
  stop() { cancelAnimationFrame(this.raf); clearTimeout(this.timer); this.st?.off?.(); this.st = null; }
  $(q) { return this.r.querySelector(q); }
  show(title, body, foot) { this.r.innerHTML = `<header><button class="back" data-o="close">Leave</button><h1 id="gTitle">${title}</h1><span class="purse">${this.k.coins()} coins</span></header><div class="play">${body}</div><footer>${foot}</footer>`; }
  purse() { const e = this.$(".purse"); if (e) e.textContent = this.k.coins() + " coins"; }
  say(t) { const e = this.$(".say"); if (e) e.innerHTML = t; }
  open(g) {
    this.stop(); this.r.hidden = false; this.page = g;
    if (BETTING.includes(g) && this.k.off()) { this.show(GAMES[g], `<p>Betting games are switched off on this phone. You can change that in More, with the code.</p>`, `<button class="main" data-o="close" style="flex:1">OK</button>`); return; }
    this[g]();
  }
  // Coins on the table. The day's losses are what went in, less what came back.
  stake(n) { if (this.k.coins() < n) { this.k.fx("no"); this.say("You haven't got that many coins."); return false; } if (this.done) { this.k.fx("no"); this.say(`Vera's put a cover on it. "That's enough for one night. Come back tomorrow."`); return false; } this.k.pay(n); this.day.lost += n; this.k.save(); this.purse(); return true; }
  back(n) { if (n) { this.k.win(n); this.day.lost -= n; } this.k.save(); this.purse(); }
  chips(g, l) { return `<div class="chips" role="group" aria-label="Your bet">${l.map(n => `<button data-o="put:${n}" aria-pressed="${this.bet[g] === n}"${this.k.coins() < n ? " disabled" : ""}>${n}</button>`).join("")}</div>`; }
  put(n) { this.bet[this.page] = +n; this[this.page](); }
  // ---- blackjack ----
  bj() {
    const h = this.day.bj; this.st = {};
    if (h) { this.table(); return; }  // (a hand that was left on the table)
    this.show(GAMES.bj, `<p class="small">Get closer to 21 than the dealer without going over. The dealer stops at 17. A blackjack pays 3 for 2.</p><p>Your bet</p>${this.chips("bj", [5, 10, 25, 50])}<p class="say" role="status">${this.done ? `Vera's put a cover on it. "That's enough for one night. Come back tomorrow."` : ""}</p>`, `<button class="main" data-o="deal" style="flex:1">Deal</button>`);
  }
  deal() {
    const n = this.bet.bj; if (this.day.bj || !this.stake(n)) return; const d = deck();
    this.day.bj = { d, dl: [d.pop(), d.pop()], h: [[d.pop(), d.pop()]], b: [n], i: 0 }; this.k.fx("tap"); this.k.save();
    const h = this.day.bj; if (natural(h.h[0]) || natural(h.dl)) this.ends(); else this.table();
  }
  table(msg = "", over = false) {
    const h = this.day.bj || this.was, me = h.h[h.i] || [], t = total(me), can = this.k.coins() >= h.b[h.i] && me.length === 2, two = can && h.h.length === 1 && h.d.length && total([me[0]]).n === total([me[1]]).n;
    const hand = (l, name, on, n) => `<div class="hand${on ? " on" : ""}"><p>${name} <b>${n}</b></p><div class="row">${l.map(c => face(c)).join("")}</div></div>`;
    this.show(GAMES.bj, `${hand(over ? h.dl : [h.dl[0], -1], "Dealer", 0, over ? total(h.dl).n : total([h.dl[0]]).n)}${h.h.map((q, i) => hand(q, h.h.length > 1 ? `Hand ${i + 1}, ${h.b[i]} coins` : `You, ${h.b[i]} coins`, !over && i === h.i, total(q).n + (total(q).n > 21 ? ", over" : total(q).soft && total(q).n < 21 ? ", soft" : ""))).join("")}<p class="say" role="status">${msg}</p>`,
      over ? `<button data-o="again">Change bet</button><button class="main" data-o="deal">Deal again</button>` : `<button class="main" data-o="hit">Hit</button><button class="main" data-o="stand">Stand</button>${can ? `<button data-o="double">Double</button>` : ""}${two ? `<button data-o="split">Split</button>` : ""}`);
    void t;
  }
  again() { this.bj(); }
  hit() { const h = this.day.bj; if (!h) return; h.h[h.i].push(h.d.pop()); this.k.save(); if (total(h.h[h.i]).n >= 21) this.next(); else this.table(); }
  stand() { if (this.day.bj) this.next(); }
  double() { const h = this.day.bj; if (!h || h.h[h.i].length !== 2 || !this.stake(h.b[h.i])) return; h.b[h.i] *= 2; h.h[h.i].push(h.d.pop()); this.k.save(); this.next(); }
  split() { const h = this.day.bj; if (!h || h.h.length > 1 || !this.stake(h.b[0])) return; const [a, b] = h.h[0]; h.h = [[a, h.d.pop()], [b, h.d.pop()]]; h.b = [h.b[0], h.b[0]]; this.k.save(); if (total(h.h[0]).n === 21) this.next(); else this.table(); }
  next() { const h = this.day.bj; h.i++; this.k.save(); if (h.i < h.h.length && total(h.h[h.i]).n === 21) { this.next(); return; } if (h.i < h.h.length) this.table(); else this.ends(); }
  ends() {
    const h = this.day.bj; if (h.h.some(q => total(q).n <= 21) && !(h.h.length === 1 && natural(h.h[0]))) dealer(h.dl, h.d);
    const got = h.h.map((q, i) => settle(q, h.dl, h.b[i], h.h.length > 1)), all = got.reduce((a, b) => a + b, 0), in1 = h.b.reduce((a, b) => a + b, 0); h.i = 9; this.was = h; delete this.day.bj; this.back(all);
    this.k.fx(all > in1 ? "win" : all === in1 ? "join" : "miss");
    this.table(all > in1 ? `<b>${natural(h.h[0]) && h.h.length === 1 ? "Blackjack! " : ""}You win ${all - in1} coins.</b>` : all === in1 ? "A push. You get your bet back." : all ? `You're down ${in1 - all} coins.` : `The dealer takes it. ${in1} coins.`, true);
  }
  // ---- slots ----
  slots() {
    const pics = this.k.symbols(); this.st = { a: this.st?.a || [5, 3, 5].map(() => rnd(6)) };
    this.show(GAMES.slots, `<div class="reels">${this.st.a.map((q, i) => `<div class="reel" data-n="${i}"><img alt="" src="${pics[q]}"></div>`).join("")}</div><p class="say big2" role="status">${this.done ? `Vera's put a cover on it. "That's enough for one night. Come back tomorrow."` : "&nbsp;"}</p>${this.chips("slots", [1, 2, 5, 10])}
      <div class="pays">${[5, 4, 3, 2, 1, 0].map(q => `<span><img alt="" src="${pics[q]}"> x3 pays ${PAYS[q]}</span>`).join("")}<span><img alt="" src="${pics[5]}"> x2 pays 15</span><span><img alt="" src="${pics[5]}"> x1, bet back</span></div>`, `<button class="main" data-o="spin" style="flex:1">Spin</button>`);
  }
  spin() {
    const s = this.st, n = this.bet.slots; if (!s || s.go || !this.stake(n)) return; s.go = 1; const pics = this.k.symbols(), a = [0, 1, 2].map(() => REEL[rnd(REEL.length)]), won = line(a) * n; s.a = a;
    this.back(won); this.$(".purse").textContent = this.k.coins() - won + " coins";  // (settled now, whatever happens to the reels)
    this.$("footer .main").disabled = true; for (const b of this.r.querySelectorAll(".chips button")) b.disabled = true; this.say("&nbsp;"); this.k.fx("reel"); const t0 = performance.now(), im = [...this.r.querySelectorAll(".reel img")], stop = this.k.calm() ? [50, 100, 150] : [650, 1100, 1650], set = [0, 0, 0];
    const go = () => {
      if (this.st !== s) return; const t = performance.now() - t0;
      im.forEach((e, i) => { if (set[i]) return; if (t >= stop[i]) { set[i] = 1; e.src = pics[a[i]]; e.parentNode.className = "reel set"; this.k.fx("tap"); } else { e.src = pics[(Math.floor(t / 70) * (i + 2) + i) % 6]; } });
      if (!set[2]) { this.raf = requestAnimationFrame(go); return; }
      s.go = 0; this.purse(); this.slotsDone(won, n);
    }; this.raf = requestAnimationFrame(go);
  }
  slotsDone(won, n) { const m = won / n; this.k.fx(m >= 8 ? "win" : m > 1 ? "join" : m ? "pick" : "miss"); this.slots2(won > n ? `<b>${m >= 100 ? "The big one! " : ""}You win ${won} coins!</b>` : won ? "A star. You get your bet back." : "Nothing this time."); }
  slots2(t) { const c = this.k.coins(); this.say(t); this.$("footer .main").disabled = false; for (const b of this.r.querySelectorAll(".chips button")) b.disabled = c < +b.dataset.o.split(":")[1]; }
  // ---- the races ----
  race() {
    if (!this.st?.race) this.st = { seed: Math.floor(chance() * 4294967296), pick: -1 };
    const s = this.st; s.race ??= race(s.seed, r => this.k.critter(r)); const R = s.race;
    this.show(GAMES.race, `<p class="small">Pick who comes first. The number is what each coin brings back.</p><div class="list">${R.who.map((c, i) => `<button class="item" data-o="back1:${i}" aria-pressed="${s.pick === i}"><img alt="" src="${this.k.pic(c.skin, 3)}"><span class="grow"><b>${c.n}</b></span><span class="pay">${R.pays[i]}</span></button>`).join("")}</div>${this.chips("race", [5, 10, 25, 50])}<p class="say" role="status">${this.done ? `Vera's put a cover on it. "That's enough for one night. Come back tomorrow."` : ""}</p>`, `<button class="main" data-o="off1" style="flex:1"${s.pick < 0 ? " disabled" : ""}>${s.pick < 0 ? "Pick one" : `${this.bet.race} on ${R.who[s.pick].n}`}</button>`);
  }
  back1(i) { const y = this.$(".play").scrollTop; this.st.pick = +i; this.race(); this.$(".play").scrollTop = y; }
  off1() {
    const s = this.st, n = this.bet.race; if (!s || s.pick < 0 || !this.stake(n)) return; const R = s.race, won = R.order[0] === s.pick ? Math.floor(n * R.pays[s.pick]) : 0; this.back(won);
    this.show(GAMES.race, `<canvas class="field" width="640" height="640"></canvas>`, `<p class="say" role="status">${n} coins on ${R.who[s.pick].n}</p>`); this.$(".purse").textContent = this.k.coins() - won + " coins";
    const run = { race: R, over: 1 }; this.st = run; track(this, R, s.pick, () => { this.purse(); this.k.fx(won ? "win" : "miss"); this.$("footer").innerHTML = `<p class="say" role="status"><b>${R.who[R.order[0]].n} wins it!</b><br>${won ? `You get ${won} coins.` : `${R.who[s.pick].n} came ${["", "second", "third", "fourth", "last"][R.order.indexOf(s.pick)]}.`}</p><button class="main" data-o="race1">Next race</button>`; });
  }
  race1() { this.stop(); this.race(); }
  // ---- pinball ----
  pin() {
    const s = this.st = { p: null }, best = this.day.pin || 0;
    this.show(GAMES.pin, `<canvas class="field" width="400" height="600" aria-label="Pinball"></canvas>`, `<p class="say" role="status">${best ? `Best: ${best}. ` : ""}5 coins for three balls. Tap left or right for the flippers.</p><button class="main" data-o="ball">Play</button>`);
    this.fit(200, 300); s.demo = new Pin(); drawPin(this.$("canvas").getContext("2d"), s.demo);
  }
  fit(w, h) { const c = this.$("canvas"); c.style.aspectRatio = `${w}/${h}`; c.style.maxWidth = `calc((100dvh - 210px) * ${w / h})`; c.getContext("2d").setTransform(c.width / w, 0, 0, c.height / h, 0, 0); return c; }
  price(n) { if (this.k.coins() < n) { this.k.fx("no"); this.say(`It costs ${n} coins.`); return false; } this.k.pay(n); this.k.save(); this.purse(); return true; }
  ball() {
    if (this.st.p || !this.price(5)) return; let last = 0; const s = this.st, p = s.p = new Pin(n => { const t = performance.now(); if (t - last > 45) { last = t; this.k.fx(n); } }), pad = this.$(".play"), g = this.$("canvas").getContext("2d");
    this.$("footer").innerHTML = `<p class="say" role="status">Tap to launch</p>`; const held = {};
    const put = () => { const v = Object.values(held); p.l = v.includes("l") ? 1 : 0; p.r = v.includes("r") ? 1 : 0; }, down = (id, side) => { held[id] = side; if (p.ready) p.launch(.55 + .45 * chance()); else this.k.fx("tap"); put(); }, up = id => { delete held[id]; put(); };
    const on = [["pointerdown", e => { e.preventDefault(); const r = pad.getBoundingClientRect(); down(e.pointerId, e.clientX < r.left + r.width / 2 ? "l" : "r"); }], ["pointerup", e => up(e.pointerId)], ["pointercancel", e => up(e.pointerId)], ["pointerleave", e => up(e.pointerId)]]; for (const [n, f] of on) pad.addEventListener(n, f);
    const key = e => { const k = { ArrowLeft: "l", ArrowRight: "r", " ": "l" }[e.key]; if (!k || e.repeat) return; e.preventDefault(); if (e.type === "keydown") down(e.key, k); else up(e.key); }; for (const n of ["keydown", "keyup"]) addEventListener(n, key); s.off = () => { for (const n of ["keydown", "keyup"]) removeEventListener(n, key); };
    let was = 0, shown = ""; const go = t => {
      if (this.st !== s) return; if (was && !document.hidden) p.step(t - was); was = t; drawPin(g, p);
      const txt = `${p.score} points. ${p.balls === 1 ? "Last ball" : `${p.balls} balls`}${p.ready ? ". Tap to launch" : ""}`; if (txt !== shown) this.say(shown = txt);
      if (!p.over) { this.raf = requestAnimationFrame(go); return; }
      const c = pinCoins(p.score), best = p.score > (this.day.pin || 0); if (best) this.day.pin = p.score; if (c) this.k.win(c); this.k.save(); s.off(); s.off = null; s.p = null; this.k.fx(c > 5 ? "win" : "join"); this.purse();
      this.$("footer").innerHTML = `<p class="say" role="status"><b>${p.score} points${best ? ", your best" : ""}.</b> ${c ? `That's ${c} coins.` : "No coins this time."}</p><button class="main" data-o="ball">Again</button>`;
    }; this.raf = requestAnimationFrame(go);
  }
  // ---- the claw ----
  claw() {
    const s = this.st = { l: [], x: 0, q: "wait", y: 0, t: 0 }; const w = ["plush", "honeycake", "honeycake", ...Array.from({ length: 5 }, () => BERRIES[rnd(6)])]; for (let i = 7; i > 0; i--) { const j = rnd(i + 1); [w[i], w[j]] = [w[j], w[i]]; }
    s.l = w.map((k, i) => ({ k, x: 22 + i * 22.3 + (chance() - .5) * 6 }));
    this.show(GAMES.claw, `<canvas class="field" width="400" height="480" aria-label="The claw machine"></canvas>`, `<p class="say" role="status">5 coins a go. Small prizes are easy to grab. The plush isn't.</p><button class="main" data-o="drop">Play</button>`); this.fit(200, 240);
    const g = this.$("canvas").getContext("2d"); let was = 0; const go = t => { if (this.st !== s) return; const dt = was && !document.hidden ? Math.min(60, t - was) : 0; was = t; this.clawStep(s, dt); drawClaw(g, s); this.raf = requestAnimationFrame(go); }; this.raf = requestAnimationFrame(go);
  }
  drop() {
    const s = this.st, b = this.$("footer .main"); if (!s) return;
    if (s.q === "wait") { if (!this.price(5)) return; s.q = "swing"; s.t = 0; b.textContent = "Drop"; this.say("Drop it right over the one you want."); this.k.fx("reel"); }
    else if (s.q === "swing") { s.q = "down"; b.disabled = true; this.k.fx("tap"); const o = [...s.l].sort((a, b) => Math.abs(a.x - s.x) - Math.abs(b.x - s.x))[0]; s.got = o && Math.abs(o.x - s.x) <= { plush: 2.6, honeycake: 5 }[o.k] ? o : o && !["plush", "honeycake"].includes(o.k) && Math.abs(o.x - s.x) <= 8 ? o : null; }
  }
  clawStep(s, ms) {
    s.t += ms; if (s.q === "swing") s.x = 100 + 80 * Math.sin(s.t / 640); else if (s.q === "wait") s.x += (100 - s.x) * Math.min(1, ms / 200);
    if (s.q === "down") { s.y += ms * .12; if (s.y >= 126) { s.y = 126; s.q = "up"; if (s.got) { s.l = s.l.filter(o => o !== s.got); this.k.fx("pick"); } else this.k.fx("miss"); } }
    else if (s.q === "up") { s.y -= ms * .09; if (s.y <= 0) { s.y = 0; s.q = "wait"; const b = this.$("footer .main"), o = s.got; s.got = null; b.disabled = false; b.textContent = "Again"; if (o) { this.k.fx("found"); this.say(`<b>${this.k.prize(o.k)}</b>`); } else this.say("It came up empty. So close."); if (!s.l.length) this.claw(); } }
  }
}
// ---- drawing ----
export function track(o, R, mine, end) {  // o: whoever has a canvas, a raf and an st
  const c = o.$("canvas"), g = c.getContext("2d"), s = o.st, ims = R.who.map(q => { const im = new Image(); im.src = o.k.pic(q.skin, 3); return im; }), W = 320, H = 320, lane = 54, top = 34; c.style.aspectRatio = "1"; c.style.maxWidth = "calc(100dvh - 210px)"; g.setTransform(2, 0, 0, 2, 0, 0); g.imageSmoothingEnabled = false;
  const calm = o.k.calm(); let t0 = 0, step = 0; const go = t => {
    if (o.st !== s) return; t0 ||= t; const u = Math.max(0, (t - t0 - 900) / RUN) * (calm ? 3 : 1), lead = Math.max(...R.who.map((q, i) => R.at(i, u))), cam = Math.max(0, Math.min(1.12 - .62, lead - .4)), X = p => 14 + (p - cam) / .62 * (W - 60);
    g.fillStyle = "#3d7a46"; g.fillRect(0, 0, W, H); g.fillStyle = "#28304f"; g.fillRect(0, 0, W, top - 8); for (let i = 0; i < 40; i++) { const x = ((i * 29 - cam * 900) % 1160 + 1160) % 1160 - 20; g.fillStyle = ["#e2a987", "#8a5a3c", "#f0c8a0", "#6b4530"][i % 4]; g.fillRect(x, 12 + (i % 3) * 3 + (u > .5 && !calm ? Math.round(Math.abs(Math.sin(t / 120 + i)) * -3) : 0), 6, 6); g.fillStyle = ["#d9553f", "#6cb6ff", "#facc48"][i % 3]; g.fillRect(x - 1, 18 + (i % 3) * 3, 8, 8); }
    for (let i = 0; i < LANES; i++) { g.fillStyle = i === mine ? "#d9b07c" : i % 2 ? "#b98a5c" : "#c4996a"; g.fillRect(0, top + i * lane, W, lane - 2); for (let k = 0; k < 14; k++) { g.fillStyle = "rgba(90,60,36,.25)"; g.fillRect(((k * 47 + i * 19 - cam * (W - 60) / .62) % 640 + 640) % 640 - 10, top + i * lane + 12 + (k * 13) % 34, 5, 2); } }
    for (const [p, a] of [[0, 1], [1, 2]]) for (let k = 0; k < LANES * lane / 6; k++) for (let j = 0; j < a; j++) { g.fillStyle = (k + j) % 2 && a > 1 ? "#28304f" : "#fff"; g.fillRect(X(p) + 34 + j * 6, top + k * 6, a > 1 ? 6 : 2, 6); }
    R.who.forEach((q, i) => { const im = ims[i], p = R.at(i, u), y = top + i * lane + lane - 5, hop = u > 0 && u < 1.1 && !calm ? Math.abs(Math.sin(t / 85 + i)) * 5 : 0; g.fillStyle = "rgba(16,18,43,.3)"; g.fillRect(X(p) - 2, y - 2, 36, 4); if (im.width) { const z = 46 / Math.max(im.width, im.height); g.drawImage(im, Math.round(X(p) + 16 - im.width * z / 2), Math.round(y - im.height * z - hop), im.width * z, im.height * z); } if (i === mine) { g.fillStyle = "#facc48"; g.fillRect(X(p) + 13, y - 54 - hop, 6, 4); g.fillRect(X(p) + 15, y - 50 - hop, 2, 2); } });
    if (u > 0 && u < 1 && Math.floor(t / 230) !== step) { step = Math.floor(t / 230); o.k.fx("step"); }
    if (u >= 1.08) { end(); return; } o.raf = requestAnimationFrame(go);
  }; o.raf = requestAnimationFrame(go);
}
function drawPin(g, p) {
  g.fillStyle = "#28304f"; g.fillRect(0, 0, 200, 300); g.fillStyle = "#1f2547"; g.beginPath(); g.moveTo(8, 300); g.lineTo(8, 64); g.lineTo(22, 34); g.lineTo(50, 14); g.lineTo(92, 7); g.lineTo(138, 9); g.lineTo(172, 24); g.lineTo(192, 52); g.lineTo(192, 300); g.fill();
  for (let i = 0; i < 34; i++) { g.fillStyle = i % 5 ? "#3a4078" : "#8d91b8"; g.fillRect(14 + i * 53 % 156, 24 + i * 37 % 200, 2, 2); }
  g.lineCap = "round"; g.lineWidth = 3; g.strokeStyle = "#8d91b8"; for (const [a, b, c, d] of p.walls) { g.beginPath(); g.moveTo(a, b); g.lineTo(c, d); g.stroke(); }
  const on = k => p.t - (p.flash[k] ?? -1e9) < 130; p.bump.forEach(([x, y, r], i) => { const o = on("b" + i); g.fillStyle = o ? "#fff" : ["#ff5a7a", "#6cd0ff", "#facc48"][i]; g.beginPath(); g.arc(x, y, r + (o ? 1 : 0), 0, 7); g.fill(); g.fillStyle = "#28304f"; g.beginPath(); g.arc(x, y, r - 4, 0, 7); g.fill(); g.fillStyle = o ? "#fff" : ["#ff5a7a", "#6cd0ff", "#facc48"][i]; g.beginPath(); g.arc(x, y, 4, 0, 7); g.fill(); });
  g.lineWidth = 6; p.sling.forEach(([a, b, c, d], i) => { g.strokeStyle = on("s" + i) ? "#fff" : "#b07aff"; g.beginPath(); g.moveTo(a, b); g.lineTo(c, d); g.stroke(); });
  p.star.forEach(([x, y], i) => { g.fillStyle = p.lit[i] || on("all") ? "#facc48" : "#5a5f86"; g.fillRect(x - 2, y - 6, 4, 12); g.fillRect(x - 6, y - 2, 12, 4); });
  g.lineWidth = 7; g.strokeStyle = "#ff8a5c"; for (const [x, a, m] of [[58, p.al, 1], [126, p.ar, -1]]) { g.beginPath(); g.moveTo(x, 262); g.lineTo(x + m * Math.cos(a) * 26.5, 262 + Math.sin(a) * 26.5); g.stroke(); }
  g.fillStyle = "#54587a"; g.fillRect(181, 293, 7, 7);
  if (!p.over) { g.fillStyle = "#f0f0fa"; g.beginPath(); g.arc(p.b.x, p.b.y, 5, 0, 7); g.fill(); g.fillStyle = "#8d91b8"; g.fillRect(p.b.x, p.b.y + 1, 3, 2); }
}
function drawClaw(g, s) {
  g.imageSmoothingEnabled = false; g.fillStyle = "#28304f"; g.fillRect(0, 0, 200, 240); g.fillStyle = "#3a5a8a"; g.fillRect(8, 8, 184, 210); g.fillStyle = "rgba(255,255,255,.07)"; for (let i = 0; i < 4; i++) g.fillRect(20 + i * 46, 8, 10, 210);
  g.fillStyle = "#8d91b8"; g.fillRect(8, 14, 184, 4); g.fillStyle = "#7a2f4f"; g.fillRect(8, 200, 184, 18); g.fillStyle = "#d9557f"; g.fillRect(8, 200, 184, 3);
  const pic = (o, x, y) => { const im = o.k === "plush" ? furnPic("plush") : thing(o.k), z = o.k === "plush" ? 1 : 1.1; g.drawImage(im, Math.round(x - im.width * z / 2), Math.round(y - im.height * z), im.width * z, im.height * z); };
  for (const o of s.l) pic(o, o.x, 203);
  const x = s.x, y = 34 + s.y, open = s.q === "down" || s.q === "swing" || s.q === "wait" ? 9 : 5; g.fillStyle = "#c9cde8"; g.fillRect(x - 1, 16, 2, y - 16); g.fillStyle = "#facc48"; g.fillRect(x - 6, y - 4, 12, 7); g.strokeStyle = "#c9cde8"; g.lineWidth = 3; for (const m of [-1, 1]) { g.beginPath(); g.moveTo(x + m * 4, y + 3); g.lineTo(x + m * open, y + 12); g.lineTo(x + m * (open - 4), y + 21); g.stroke(); }
  if (s.q === "up" && s.got) pic(s.got, x, y + 40);
  if (s.q === "swing") { g.fillStyle = "rgba(250,204,72,.35)"; g.fillRect(x - 1, y + 24, 2, 200 - y - 24); }
}
