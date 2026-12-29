// How pool, mini golf and dominoes look on the screen. More pages for the arcade (odds.js), like the ones in club.js.
// The rules and the sums are in balls.js and tiles.js.
import { Odds } from "./odds.js";
import { POOL, GOLF, HOLES, R, POCKETS, BALL, CUP, LIMIT, way, toWay, find, gateAt, film } from "./balls.js";
import { TILES, TO } from "./tiles.js";
import { DUELS, codes, replay } from "./rules.js";
const esc = t => String(t).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
Object.assign(Odds.prototype, {
  names(v, one = "Player 1", other = "Player 2") { const who = esc(this.foeName()); return this.foe === "two" ? [one, other] : v.me ? [who, "You"] : ["You", who]; },
  // ---- every shot's rolled out on this phone, theirs too ----
  // The game as far as I've been shown it. If there's more, this is the next shot.
  upTo(k, v) {
    const l = codes(k, v.q.m).filter(c => c !== "!"), at = n => replay(k, l.slice(0, n).join(""));
    if (this.shown == null || this.shown > l.length) { let n = l.length; if (this.foe !== "two" && (v.mine || v.over)) while (n > 0 && l.length - n < 16 && at(n - 1).t !== v.me) n--; this.shown = n; }
    if (this.shown >= l.length) return null;
    const g = at(this.shown), x = DUELS[k].read(l[this.shown]), m = film(), o = DUELS[k].play(g, x, m); return { g, x, m, o };
  },
  // Shows a shot, then comes back to the board. paint(where things are, how many steps of the sum in)
  reel(q, paint, rest) {
    this.rolling = 1; const S = this.st = {}, F = q.m.f, calm = this.k.calm(), t0 = performance.now(); let n = 0;
    const marks = [...q.m.hits.map(([s, w]) => [s, w > 60 ? "hit" : "tap"]), ...q.m.drops.map(([s]) => [s, "plop"])].sort((a, b) => a[0] - b[0]);
    const end = () => {
      S.end = 1; paint(F[F.length - 1], F.length * 4);
      this.timer = setTimeout(() => { if (this.st !== S || this.page !== "board") return; this.rolling = 0; this.shown++; this.board(); if (!this.rolling) this.after(); }, calm ? 150 : rest);
    };
    const go = () => {
      if (this.st !== S) return; const s = Math.max(0, performance.now() - t0) * .24, i = Math.floor(s / 4); let any = ""; while (n < marks.length && marks[n][0] <= s) any = marks[n++][1]; if (any) this.k.fx(any);
      if (calm || i >= F.length || S.skip) { end(); return; } paint(F[i], s); this.raf = requestAnimationFrame(go);
    };
    this.$("canvas").onpointerdown = () => { S.skip = 1; }; this.k.fx(this.kind === "po" ? "hit" : "tap"); this.raf = requestAnimationFrame(go);
  },
  shoot(x) { const v = this.k.parlour().play(this.foe, this.kind, x); this.sure = 0; if (!v) { this.k.fx("no"); this.board(); return; } this.board(); if (!this.rolling) this.after(); },
  // ---- pool ----
  po(P, v) {
    const q = this.upTo("po", v), g = q ? q.g : v.g, me = this.foe === "two" ? 0 : v.me, nm = this.names(v), over = !q && v.over, go = !q && v.mine, are = t => nm[t] === "You" ? "are" : "is"; this.balls ??= ballArt();
    const side = t => { const a = POOL.after(g, t); return `<div class="${!over && g.t === t ? "on" : ""}"><span>${nm[t]}</span><span class="small">${a < 0 ? "Open" : a === 8 ? "On the black" : `${POOL.left(g, t)} ${a ? "striped" : "plain"}`}</span></div>`; };
    const did = g.black && (g.black === "won" ? g.win : 1 - g.win), black = over && g.black && !g.quit ? `${nm[did]} potted the black${{ won: "", early: " too soon", foul: " on a foul" }[g.black]}. ` : "", foul = { in: "The white went in. ", none: "Nothing was hit. ", wrong: "That hit the wrong ball first. " }[g.foul] || "";
    const say = q ? "&nbsp;" : over ? black + this.line(v, nm) : (foul || (g.new ? `${nm[g.t]} ${are(g.t)} on the ${g.g[g.t] ? "striped" : "plain"} ones. ` : "")) + this.line(v, nm, go && g.hand ? " Drag the white where you like." : "");
    this.show("Pool", `<div class="score slim">${side(me)}${side(1 - me)}</div><canvas class="table" width="708" height="1308" aria-label="The pool table"></canvas><p class="say" role="status">${say}</p>`,
      go ? `<div class="shot"><button data-o="turn1:-1" aria-label="Aim a little left">&#9664;&#xFE0E;</button><div class="power" role="slider" aria-label="How hard. Drag along, and let go to shoot" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"><i></i><span>Drag to shoot</span></div><button data-o="turn1:1" aria-label="Aim a little right">&#9654;&#xFE0E;</button></div><div class="pair">${this.foot2(v)}</div>` : this.foot2(v));
    const c = this.$("canvas"), x = c.getContext("2d"), base = this.cloth ??= poolTable(), circle = (a, b, r) => { x.beginPath(); x.arc(a, b, r, 0, 7); };
    const paint = b => {
      x.setTransform(1, 0, 0, 1, 0, 0); x.drawImage(base, 0, 0); x.setTransform(6, 0, 0, 6, 54, 54); x.fillStyle = "rgba(0,0,0,.28)"; for (const p of b) if (p) { circle(p[0] + .8, p[1] + 1.1, R); x.fill(); }
      b.forEach((p, i) => { if (p) x.drawImage(this.balls[i], p[0] - R, p[1] - R, 2 * R, 2 * R); });
    };
    if (q) { const b0 = g.b.slice(); b0[0] = POOL.white(g, q.x); paint(b0); this.reel(q, paint, q.o.over ? 700 : 350); return; } if (!go) { paint(g.b); return; }
    if (!g.hand) this.spot1 = null; else if (!this.spot1) { const [h, k] = POOL.near(50, 150); this.spot1 = [h, k]; for (let i = 0; i < 4096 && !POOL.open(g, ...this.spot1); i++) this.spot1 = [(h + i) % 64, 40 + (i >> 6) % 24]; }
    const S = this.st = { p: 0 }, white = () => g.hand ? POOL.put(...this.spot1) : g.b[0], want = POOL.after(g), mine = i => want < 0 ? i !== 8 : want === 8 ? i === 8 : i !== 8 && (i > 8 ? 1 : 0) === want;
    if (this.aimN !== g.n || this.aim == null) { this.aimN = g.n; this.aim = 512; const [a, b] = white(); let near = 1e9; if (g.n) g.b.forEach((p, i) => { if (!p || !i || !mine(i)) return; const d = (p[0] - a) ** 2 + (p[1] - b) ** 2; if (d < near) { near = d; this.aim = toWay(p[0] - a, p[1] - b); } }); }
    const show = S.show = () => {
      const b = g.b.slice(); b[0] = white(); paint(b); const [px, py] = b[0], [dx, dy] = way(this.aim); let d = 400, hit = 0;
      if (dx) d = Math.min(d, Math.max(0, ((dx > 0 ? 100 - R : R) - px) / dx)); if (dy) d = Math.min(d, Math.max(0, ((dy > 0 ? 200 - R : R) - py) / dy));
      b.forEach((p, i) => { if (!i || !p) return; const a = p[0] - px, e = p[1] - py, u = a * dx + e * dy, off = a * a + e * e - u * u; if (u <= 0 || off >= 4 * R * R) return; const l = u - Math.sqrt(4 * R * R - off); if (l < d) { d = l; hit = i; } });
      const ex = px + dx * d, ey = py + dy * d; x.lineCap = "round"; x.lineWidth = .7; x.strokeStyle = "rgba(255,255,255,.9)"; x.setLineDash([2.5, 2.2]); x.beginPath(); x.moveTo(px + dx * R, py + dy * R); x.lineTo(ex, ey); x.stroke(); x.setLineDash([]); circle(ex, ey, R); x.stroke();
      if (hit) { const [a, e] = b[hit], l = Math.sqrt((a - ex) ** 2 + (e - ey) ** 2) || 1; x.lineWidth = 1; x.strokeStyle = "#facc48"; x.beginPath(); x.moveTo(a, e); x.lineTo(a + (a - ex) / l * 16, e + (e - ey) / l * 16); x.stroke(); }
      const k = R + 2 + S.p * 16; for (const [f, w] of [["#28304f", 2.6], ["#d9b07c", 1.6]]) { x.lineWidth = w; x.strokeStyle = f; x.beginPath(); x.moveTo(px - dx * k, py - dy * k); x.lineTo(px - dx * (k + 62), py - dy * (k + 62)); x.stroke(); }
      if (g.hand) { x.lineWidth = .8; x.strokeStyle = "#facc48"; circle(px, py, R + 2.4); x.stroke(); }
    }; show();
    const spot = e => { const z = c.getBoundingClientRect(), k = 118 / z.width; return [(e.clientX - z.left) * k - 9, (e.clientY - z.top) * k - 9]; };
    const drag = e => { const [a, b] = spot(e), [px, py] = white(); if (S.move) { const n = POOL.near(a, b); if (POOL.open(g, ...n)) this.spot1 = n; } else if ((a - px) ** 2 + (b - py) ** 2 > 9) this.aim = toWay(a - px, b - py); show(); };
    c.onpointerdown = e => { e.preventDefault(); c.setPointerCapture(e.pointerId); const [a, b] = spot(e), [px, py] = white(); S.on = 1; S.move = g.hand && (a - px) ** 2 + (b - py) ** 2 < 144; drag(e); }; c.onpointermove = e => { if (S.on) drag(e); }; c.onpointerup = c.onpointercancel = () => { S.on = 0; };
    this.lever(p => { S.p = p; show(); }, p => this.shoot(POOL.shot(this.aim, Math.min(63, Math.floor(p * 64)), ...(g.hand ? this.spot1 : []))));
  },
  lever(set, fire) {  // drag along for how hard, and let go to shoot. Slide it back to change your mind
    const e = this.$(".power"), i = e.querySelector("i"); let on = 0, p = 0, x0 = 0; const to = q => { p = Math.max(0, Math.min(1, q)); i.style.width = p * 100 + "%"; e.setAttribute("aria-valuenow", Math.round(p * 100)); set(p); };
    e.onpointerdown = q => { q.preventDefault(); e.setPointerCapture(q.pointerId); on = 1; x0 = q.clientX; to(0); }; e.onpointermove = q => { if (on) to((q.clientX - x0) / (e.clientWidth * .6)); };
    e.onpointerup = () => { if (!on) return; on = 0; if (p > .05) fire(p); else to(0); }; e.onpointercancel = () => { on = 0; to(0); };
  },
  turn1(d) { this.aim = (this.aim + 3 * d + 4096) % 4096; this.st.show?.(); },
  // ---- mini golf ----
  go(P, v) {
    const q = this.upTo("go", v), g = q ? q.g : v.g, me = this.foe === "two" ? 0 : v.me, nm = this.names(v), over = !q && v.over, mine = !q && v.mine, H = HOLES[g.hole], n = GOLF.count(g), side = t => `<div class="${!over && g.t === t ? "on" : ""}"><span>${nm[t]}</span><b>${n[t] + (g.t === t && !over ? g.st : 0)}</b></div>`;
    const d = !q && g.done, res = d ? `${nm[d[0]]}: ${d[3] ? d[2] === 1 ? "a hole in one!" : `in for ${d[2]}.` : `picked up after ${LIMIT}.`} ` : "";
    this.show("Mini golf", `<div class="score">${side(me)}${side(1 - me)}</div><p class="hole">${over ? "That's all six" : `Hole ${g.hole + 1} of ${HOLES.length}: ${H.n}, par ${H.par}`}</p><canvas class="green" width="600" height="960" aria-label="The hole"></canvas><p class="say" role="status">${q ? "&nbsp;" : res + (g.wet ? "Splash! That's an extra stroke. " : "") + this.line(v, nm, mine && !g.n ? " Drag back from the ball, and let go." : "")}</p>`, this.foot2(v));
    const c = this.$("canvas"), x = c.getContext("2d"), base = (this.greens ??= {})[g.hole] ??= green(H), [ox, oy] = find(H, "O"); let drop = 0; const circle = (a, b, r, f) => { x.fillStyle = f; x.beginPath(); x.arc(a, b, r, 0, 7); x.fill(); };
    const paint = (p, t, aim) => {
      x.setTransform(1, 0, 0, 1, 0, 0); x.drawImage(base, 0, 0); x.setTransform(6, 0, 0, 6, 0, 0);
      if (H.gate) { const [a, b, w] = gateAt(H, t); x.fillStyle = "#28304f"; x.fillRect(a - .6, b - 2.4, w + 1.2, 4.8); x.fillStyle = "#e2476a"; x.fillRect(a, b - 1.8, w, 3.6); x.fillStyle = "#fff"; for (let i = 0; i < w - 1; i += 6) x.fillRect(a + i, b - 1.8, Math.min(3, w - i), 3.6); }
      if (aim) aim(); if (p) { const r = BALL * (drop ? .7 : 1); circle(p[0] + .7, p[1] + .9, r, "rgba(0,0,0,.3)"); circle(p[0], p[1], r, "#fff"); x.lineWidth = .6; x.strokeStyle = g.t ? "#e2476a" : "#b98a1f"; x.stroke(); }
      x.fillStyle = "#28304f"; x.fillRect(ox - .5, oy - 17, 1, 17); x.fillStyle = "#e2476a"; x.beginPath(); x.moveTo(ox + .5, oy - 17); x.lineTo(ox + 9, oy - 14); x.lineTo(ox + .5, oy - 11); x.fill();
    };
    if (q) { const t0 = GOLF.when(H, GOLF.parts(q.x).c), o = q.o; this.reel(q, (p, s) => { if (this.st.end && !drop) { drop = o.done && o.done[3] ? 1 : 0; if (drop) this.k.fx("found"); if (o.wet) this.k.fx("plop"); } paint(p, t0 + s / 240); }, o.done ? 1000 : 250); return; }
    if (over) { paint(null, 0); return; }
    const S = this.st = { p: 0 }, T0 = performance.now(), sec = () => (performance.now() - T0) / 1000, arrow = () => { const [dx, dy] = way(S.a), l = 8 + S.p * 34; for (const [f, w] of [["#28304f", 3], [S.p > .75 ? "#ff5a3c" : S.p > .4 ? "#facc48" : "#8ff5a8", 1.8]]) { x.strokeStyle = f; x.lineWidth = w; x.lineCap = "round"; x.beginPath(); x.moveTo(g.at[0] + dx * 4, g.at[1] + dy * 4); x.lineTo(g.at[0] + dx * l, g.at[1] + dy * l); x.stroke(); } };
    const show = () => paint(g.at, sec(), S.p ? arrow : null), loop = () => { if (this.st !== S || !c.isConnected) return; show(); this.raf = requestAnimationFrame(loop); }; if (H.gate) loop(); else show(); if (!mine) return;
    const pos = e => { const z = c.getBoundingClientRect(), k = 100 / z.width; return [(e.clientX - z.left) * k, (e.clientY - z.top) * k]; };
    c.onpointerdown = e => { e.preventDefault(); c.setPointerCapture(e.pointerId); S.from = pos(e); };
    c.onpointermove = e => { if (!S.from) return; const [a, b] = pos(e), dx = S.from[0] - a, dy = S.from[1] - b, l = Math.sqrt(dx * dx + dy * dy); S.p = l < 4 ? 0 : Math.min(1, (l - 4) / 52); if (S.p) S.a = toWay(dx, dy); if (!H.gate) show(); };
    c.onpointerup = () => { const p = S.p; S.from = null; S.p = 0; if (!p) { if (!H.gate) show(); this.say("Drag back from the ball, further for harder, and let go."); return; } const u = H.gate ? sec() / H.gate[4] : 0; this.shoot(GOLF.shot(S.a, Math.min(63, Math.floor(p * 64)), Math.floor((u - Math.floor(u)) * 64) % 64)); };
    c.onpointercancel = () => { S.from = null; S.p = 0; if (!H.gate) show(); };
  },
  // ---- dominoes ----
  dm(P, v) {
    const g = v.g, two = this.foe === "two", me = v.me, nm = this.names(v), first = two ? 0 : me, r = g.res, have = (t, a, b) => nm[t] === "You" ? a : b, side = t => `<div class="${!v.over && g.t === t ? "on" : ""}"><span>${nm[t]}</span><b>${g.sc[t]}</b></div>`, score = `<div class="score">${side(first)}${side(1 - first)}</div>`;
    if (two && !v.over && !g.deal && this.who !== g.t) { this.show("Dominoes", `${score}<p class="say big2" role="status">Pass the phone to <b>${nm[g.t]}</b>.</p><p class="small last">No peeking at each other's tiles.</p>`, `<button class="main" data-o="mine1" style="flex:1">I'm ${nm[g.t]}</button>`); return; }
    const s = this.sel ?? -1, mv = v.mine && !g.deal ? g.l : [], hand = g.deal ? [] : g.h[me], them = 1 - me, sum = r && g.deal ? (r.w < 0 ? "Nobody could go, and it's a tie. " : `${r.stuck ? "Nobody could go. " : ""}${nm[r.w]} ${have(r.w, "win", "wins")} the round, for ${r.n} point${r.n === 1 ? "" : "s"}. `) : "";
    const drew = g.deal ? "" : [me, them].filter(t => g.drew[t] && !(two && t !== me)).map(t => `${nm[t]} drew ${g.drew[t]}. `).join("") + (g.miss ? `${nm[1 - g.t]} couldn't go. ` : "");
    this.show("Dominoes", `${score}${g.deal && !r ? `<p>Match the number at either end. First to run out wins the round, and gets a point for every spot the other one's left with. First to ${TO} wins.</p>` : `<canvas class="chain" aria-label="${g.e ? `The line, with ${g.e[0]} at one end and ${g.e[1]} at the other` : "The table, with nothing on it yet"}"></canvas>`}
      ${g.deal ? "" : `<p class="small last">${nm[them]} ${have(them, "have", "has")} ${g.h[them].length} left. ${g.bone.length} to draw from.</p><div class="tiles">${hand.map(i => `<button data-o="tile:${i}" aria-label="${TILES[i].join(" and ")}" aria-pressed="${s === i}"${mv.some(m => m >> 1 === i) ? "" : " disabled"}>${bone(i)}</button>`).join("")}</div>`}<p class="say big2" role="status">${sum}${drew}${this.line(v, nm, s >= 0 ? " Which end?" : v.mine && g.deal ? " Deal the tiles." : "")}</p>`,
    !v.over && v.mine && g.deal ? `<button data-o="open:dominoes">Other games</button><button class="main" data-o="deal1">Deal</button>` : s >= 0 ? `<button class="main" data-o="end1:0">By the ${g.e[0]}</button><button class="main" data-o="end1:1">By the ${g.e[1]}</button>` : this.foot2(v));
    const c = this.$(".chain"); if (c) chain(c, g);
  },
  mine1() { this.who = this.k.parlour().view(this.foe, "dm").g.t; this.board(); },
  deal1() { this.who = this.k.parlour().view(this.foe, "dm").g.t; this.k.fx("pick"); this.shoot(Math.floor(Math.random() * 4096)); },
  tile(i) { const l = this.k.parlour().view(this.foe, "dm").g.l.filter(m => m >> 1 === +i); this.sure = 0; if (l.length > 1) { this.sel = this.sel === +i ? -1 : +i; this.board(); return; } this.sel = -1; this.k.fx("pick"); this.shoot(l[0]); },
  end1(e) { const i = this.sel; this.sel = -1; this.k.fx("pick"); this.shoot(i * 2 + +e); },
});
// ---- drawing ----
const INK = ["#fffdf5", "#facc48", "#2a62b8", "#e2476a", "#7a4fb0", "#ff8a3c", "#2f8a4a", "#8a3a2a", "#1b1f3b"], TINT = ["", "#2a62b8", "#2f7d3c", "#c8372d", "#7a4fb0", "#9a6a00", "#28304f"], DOTS = [[], [4], [2, 6], [2, 4, 6], [0, 2, 6, 8], [0, 2, 4, 6, 8], [0, 2, 3, 5, 6, 8]];
const sheet = (w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return [c, c.getContext("2d")]; };
function ballArt() {  // the sixteen balls
  return Array.from({ length: 16 }, (_, i) => {
    const [c, x] = sheet(48, 48), col = INK[i > 8 ? i - 8 : i], disc = (r, f, a = 24, b = 24) => { x.fillStyle = f; x.beginPath(); x.arc(a, b, r, 0, 7); x.fill(); }; disc(24, "#15182f"); disc(22, i > 8 ? "#fffdf5" : col);
    if (i > 8) { x.save(); x.beginPath(); x.arc(24, 24, 22, 0, 7); x.clip(); x.fillStyle = col; x.fillRect(0, 11, 48, 26); x.restore(); }
    if (i) { disc(12, "#fffdf5"); x.fillStyle = "#15182f"; x.font = `700 ${i > 9 ? 16 : 20}px Atkinson, sans-serif`; x.textAlign = "center"; x.textBaseline = "middle"; x.fillText(i, 24, 25); } else disc(5, "#c9cde8", 24, 24); return c;
  });
}
function poolTable() {
  const [c, x] = sheet(708, 1308), box = (a, b, w, h, f) => { x.fillStyle = f; x.fillRect(a, b, w, h); }, disc = (a, b, r, f) => { x.fillStyle = f; x.beginPath(); x.arc(a, b, r, 0, 7); x.fill(); }; x.scale(6, 6);
  box(0, 0, 118, 218, "#28304f"); box(1, 1, 116, 216, "#6b4028"); box(2, 2, 114, 1.4, "#a06a40"); box(6.4, 6.4, 105.2, 205.2, "#1f5a3c"); box(9, 9, 100, 200, "#2f8a5a"); box(9, 158.7, 100, .5, "rgba(255,255,255,.35)"); disc(59, 159, 1, "rgba(255,255,255,.5)"); disc(59, 59, 1, "rgba(255,255,255,.5)");
  for (const [a, b, r] of POCKETS) disc(a + 9, b + 9, r + .6, "#15182f"); for (const y of [25, 50, 75, 125, 150, 175]) for (const a of [3.2, 113.4]) box(a, y + 8.4, 1.4, 1.4, "#f0dcb4"); for (const a of [25, 50, 75]) for (const y of [3.2, 213.4]) box(a + 8.4, y, 1.4, 1.4, "#f0dcb4"); return c;
}
function green(H) {
  const [c, x] = sheet(600, 960), box = (a, b, w, h, f) => { x.fillStyle = f; x.fillRect(a, b, w, h); }; x.scale(6, 6); box(0, 0, 100, 160, "#1f4a34");
  for (let b = 0; b < 16; b++) for (let a = 0; a < 10; a++) {
    const k = H.m[b][a], X = a * 10, Y = b * 10; if (k === "#") { if ((a * 7 + b * 13) % 5 === 0) box(X + 3, Y + 3, 3, 3, "#2f6a48"); continue; }
    box(X, Y, 10, 10, k === "~" ? "#3f8fd0" : k === ":" ? "#ecd49a" : (a + b) % 2 ? "#5fae5c" : "#58a556"); if (k === "~") box(X + 2 + b % 2 * 3, Y + 4, 4, 1, "#8fd0ee"); if (k === ":") for (const [p, q] of [[2, 2], [6, 4], [3, 7], [8, 8]]) box(X + p, Y + q, 1, 1, "#cfae6c"); if (k === "T") box(X, Y + 1, 10, 8, "#3d7a46");
    if ("<>^v".includes(k)) { x.save(); x.translate(X + 5, Y + 5); x.rotate({ v: 0, "<": 1, "^": 2, ">": 3 }[k] * Math.PI / 2); x.strokeStyle = "rgba(255,255,255,.6)"; x.lineWidth = 1.2; x.beginPath(); x.moveTo(-2.5, -1); x.lineTo(0, 1.8); x.lineTo(2.5, -1); x.stroke(); x.restore(); }
    if (k >= "1" && k <= "4") { x.fillStyle = "#1f4a34"; x.beginPath(); [[X, Y], [X + 10, Y], [X, Y + 10], [X + 10, Y + 10]].forEach((p, i) => { if (i !== 4 - k) x.lineTo(...p); }); x.closePath(); x.fill(); }
  }
  x.lineCap = "round"; for (const [w, f, o] of [[3.4, "#28304f", 0], [2.2, "#8a5a34", 0], [.7, "#d9b07c", -.4]]) { x.strokeStyle = f; x.lineWidth = w; for (const [a, b, d, e] of H.s) { x.beginPath(); x.moveTo(a, b + o); x.lineTo(d, e + o); x.stroke(); } }
  const [ox, oy] = find(H, "O"); for (const [r, f, o] of [[CUP, "#28304f", 0], [CUP - .8, "#15131c", .5]]) { x.fillStyle = f; x.beginPath(); x.arc(ox, oy + o, r, 0, 7); x.fill(); } return c;
}
const bone = i => `<svg viewBox="0 0 26 50" aria-hidden="true"><rect x="1" y="1" width="24" height="48" rx="4" fill="#fffaf0" stroke="#28304f" stroke-width="2"/><path d="M5 25h16" stroke="#28304f" stroke-width="1.6"/>${TILES[i].map((n, k) => DOTS[n].map(q => `<circle cx="${6.5 + q % 3 * 6.5}" cy="${6.3 + Math.floor(q / 3) * 6.2 + k * 25}" r="2.4" fill="${TINT[n]}"/>`).join("")).join("")}</svg>`;
function chain(c, g) {  // the line, from the first one down: one arm goes right and round, the other left. A square is half a tile
  const out = [], two = ([i, t]) => t ? [TILES[i][1], TILES[i][0]] : TILES[i], arm = (l, flip) => {  // l: [the inside number, the outside one, the tile]
    let x = 2, y = 0, d = 1; for (const [a, b, i] of l) { let p; if (d > 0 ? x + 2 <= 6 : x - 2 >= -3) { p = d > 0 ? [[x, y], [x + 1, y]] : [[x - 1, y], [x - 2, y]]; x += 2 * d; } else { const X = d > 0 ? x : x - 1; p = [[X, y], [X, y + 1]]; y += 2; d = -d; x = d > 0 ? X : X + 1; } if (flip) p = p.map(([a, b]) => [1 - a, -b]); out.push({ p, n: [a, b], i }); }
  };
  if (g.row.length) { const q = g.row[g.first]; out.push({ p: [[0, 0], [1, 0]], n: two(q), i: q[0] }); arm(g.row.slice(g.first + 1).map(q => [...two(q), q[0]]), false); arm(g.row.slice(0, g.first).reverse().map(q => { const [a, b] = two(q); return [b, a, q[0]]; }), true); }
  const ys = out.flatMap(o => o.p.map(q => q[1])), lo = Math.min(-1, ...ys), hi = Math.max(1, ...ys), U = 56, w = 13, h = hi - lo + 1.4; c.width = w * U; c.height = h * U; c.style.aspectRatio = `${w}/${h}`; const x = c.getContext("2d"); x.scale(U, U); x.translate(5.5, .2 - lo);
  for (const o of out) {
    const X = Math.min(o.p[0][0], o.p[1][0]), Y = Math.min(o.p[0][1], o.p[1][1]), W = o.p[0][0] === o.p[1][0] ? 1 : 2, H = 3 - W; x.fillStyle = "#28304f"; x.fillRect(X + .01, Y + .01, W - .02, H - .02); x.fillStyle = o.i === g.last ? "#ffe89a" : "#fffaf0"; x.fillRect(X + .06, Y + .06, W - .12, H - .12); x.fillStyle = "#28304f"; if (W > 1) x.fillRect(X + .98, Y + .18, .05, .64); else x.fillRect(X + .18, Y + .98, .64, .05);
    o.p.forEach(([a, b], k) => { x.fillStyle = TINT[o.n[k]]; for (const q of DOTS[o.n[k]]) { let u = q % 3, z = Math.floor(q / 3); if (W > 1) [u, z] = [z, u]; x.beginPath(); x.arc(a + .25 + u * .25, b + .25 + z * .25, .09, 0, 7); x.fill(); } });
  }
}
