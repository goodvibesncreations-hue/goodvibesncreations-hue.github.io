// The mini-games, with the watch's rules (src/games.inc), so the scores on the leaderboard mean the same thing. And the leaderboard.
import { thing } from "./world.js";
import { BERRIES } from "./jobs.js";
const GAMES = {
  quick: { n: "Quick tap", d: "Wait for the jump, then tap", food: 1, low: 1, best: v => v + " ms" },
  snacks: { n: "Snack catch", d: "Catch what falls. Pays in food", food: 0, best: v => v + " caught" },
  tries: { n: "Memory", d: "Six pairs, as few tries as you can", food: 3, low: 1, best: v => v + " tries" },
  maze: { n: "Maze", d: "Roll the snack home", food: 2, best: v => v + (v === 1 ? " maze" : " mazes") },
};
export const LISTS = [["L", "Level", v => v], ["C", "Caught", v => v], ["R", "Rank", v => v], ["Q", "Quick tap", v => v + " ms"], ["N", "Snacks", v => v], ["M", "Memory", v => v + (v === 1 ? " try" : " tries")], ["Z", "Mazes", v => v], ["S", "Steps", v => v.toLocaleString()]];
export function readBoard(t) {  // "L 1 0 12 SAM": the Level list, 1st, not me, 12, SAM
  if (!t.startsWith("OK\n")) return null;
  const r = {}; for (const [k] of LISTS) r[k] = [];
  for (const l of t.split("\n").slice(1)) { const m = /^([A-Z]) (\d+) ([01]) (\d+) (.+)$/.exec(l); if (m && r[m[1]]) r[m[1]].push({ at: +m[2], me: m[3] === "1", v: +m[4], n: m[5].slice(0, 10) }); }
  return r;
}
const rnd = n => Math.floor(Math.random() * n);
export class Games {
  // k: x (the core), S(), pic(skin, stage), esc, fx(name, n), best (what's kept), keep(), reward(xp, why), feed(n), calm(), board(what) -> text or null
  constructor(root, k) {
    this.r = root; this.k = k; this.page = ""; this.t = 0; this.list = "L";
    root.addEventListener("click", e => { const b = e.target.closest("[data-g]"); if (!b || b.disabled) return; const [a, v] = b.dataset.g.split(":"); if (!["card", "start"].includes(a)) k.fx("tap"); this[a](v); });
  }
  get on() { return !this.r.hidden; }
  open() { this.r.hidden = false; this.menu(); }
  close() { this.stop(); this.r.hidden = true; this.r.innerHTML = ""; this.page = ""; }
  stop() { cancelAnimationFrame(this.raf); clearTimeout(this.timer); this.st = null; }
  show(title, body, foot, back = "menu") { this.r.innerHTML = `<header><button class="back" data-g="${back}">${back === "close" ? "Done" : "Back"}</button><h1 id="gTitle">${title}</h1></header><div class="play">${body}</div><footer>${foot}</footer>`; }
  $(q) { return this.r.querySelector(q); }
  me() { const c = this.k.S().lead; return `<img alt="" class="who" src="${this.k.pic(c.skin, c.st)}">`; }
  menu() {
    this.stop(); this.page = "menu"; const b = this.k.best, food = this.k.S().food, left = this.k.x.game_left();
    this.show("Games", `<div class="list">${Object.entries(GAMES).map(([g, G]) => `<button class="item" data-g="${g}"${food < G.food + 8 && G.food ? " disabled" : ""}><span class="grow"><b>${G.n}</b>${G.d}<br><span class="dim">${b[g] ? "Best: " + G.best(b[g]) : "Not played yet"}</span></span></button>`).join("")}</div>
      <p class="small dim">${food < 9 ? "Too hungry to play. Give your critter something to eat first, or play Snack catch." : `The games cost a little food, and pay XP: ${left} more today.`}</p>`, `<button class="main" data-g="board" style="flex:1">Leaderboard</button>`, "close");
  }
  pay(g) { if (this.k.x.game_pay(GAMES[g].food)) return true; this.k.fx("no"); this.menu(); return false; }
  done(g, v, xp, why) {  // a finished game: keep the best, and pay
    const was = this.k.best[g], better = v && (!was || (GAMES[g].low ? v < was : v > was));
    if (better) { this.k.best[g] = v; this.k.keep(); }
    const paid = this.k.reward(xp); this.k.fx(better ? "win" : "join");
    return `<b>${better && was && g !== "maze" ? "New best! " : ""}${why}</b><br>${paid ? `+${paid} XP` : "No more game XP today"}${better || !was ? "" : `. Best: ${GAMES[g].best(was)}`}`;
  }
  say(t) { const e = this.$(".say"); if (e) e.innerHTML = t; }
  // ---- quick tap ----
  quick() {
    this.stop(); this.page = "quick";
    this.show("Quick tap", `<div class="tapme" role="button" tabindex="0" aria-label="Tap here">${this.me()}<p class="big">Tap Start, then wait</p><p class="say" role="status"></p></div>`, `<button class="main" data-g="start:quick" style="flex:1">Start</button>`);
    const pad = this.$(".tapme"); pad.addEventListener("pointerdown", e => { e.preventDefault(); this.quickTap(e.timeStamp); }); pad.addEventListener("keydown", e => { if ((e.key === " " || e.key === "Enter") && !e.repeat) { e.preventDefault(); this.quickTap(e.timeStamp); } });
  }
  start(g) { this["start_" + g](); }
  start_quick() {
    if (this.st && this.st.q !== "done") return;
    if (!this.pay("quick")) return;
    const s = this.st = { q: "wait" }, big = this.$(".big"), pad = this.$(".tapme"); pad.className = "tapme"; big.textContent = "Wait for it"; this.say(""); this.$("footer .main").disabled = true;
    this.timer = setTimeout(() => {
      s.q = "go"; big.textContent = "Now!"; pad.className = "tapme now";
      this.raf = requestAnimationFrame(() => { this.raf = requestAnimationFrame(() => { s.at = performance.now(); this.k.fx("bite"); }); });  // (counts from when it can be seen)
    }, 1500 + rnd(2500));
  }
  quickTap(t) {
    const s = this.st; if (!s || s.q === "done") return;
    clearTimeout(this.timer); const big = this.$(".big"), b = this.$("footer .main"); this.$(".tapme").className = "tapme"; b.disabled = false; b.textContent = "Again";
    const ms = s.q === "go" && s.at ? Math.max(1, Math.round(t - s.at)) : 0; s.q = "done";
    if (!ms) { big.textContent = "Too soon!"; this.k.fx("miss"); return; }
    big.textContent = ms + " ms";  // under a tenth of a second is a lucky guess
    this.say(this.done("quick", ms >= 100 && ms < 9999 ? ms : 0, ms < 300 ? 8 : ms < 450 ? 5 : ms < 700 ? 3 : 1, ms < 300 ? "Lightning!" : ms < 450 ? "Fast!" : "Got it."));
  }
  // ---- memory ----
  tries() {
    this.stop(); if (!this.pay("tries")) return; this.page = "tries";
    const all = [], n = this.k.S().all; while (all.length < 6) { const sp = rnd(n); if (this.k.x.home_of(sp) < 18 && !all.includes(sp)) all.push(sp); }
    const c = [...all, ...all]; for (let i = 11; i > 0; i--) { const j = rnd(i + 1); [c[i], c[j]] = [c[j], c[i]]; }
    this.st = { c, up: [], got: 0, moves: 0 };
    this.show("Memory", `<div class="cards">${c.map((sp, i) => `<button data-g="card:${i}" aria-label="Card ${i + 1}, face down"><span>?</span><img alt="" src="${this.k.pic(sp, 2)}"></button>`).join("")}</div>`, `<p class="say" role="status">Tries: 0</p>`);
  }
  card(i) {
    const s = this.st, el = this.r.querySelectorAll(".cards button"); if (!s || s.wait || el[i].className) return;
    el[i].className = "up"; el[i].setAttribute("aria-label", `Card ${+i + 1}, picture ${[...new Set(s.c)].indexOf(s.c[i]) + 1}`); this.k.fx("tap"); s.up.push(+i); if (s.up.length < 2) return;
    s.moves++; const [a, b] = s.up; s.up = []; this.say("Tries: " + s.moves);
    if (s.c[a] !== s.c[b]) { s.wait = true; this.timer = setTimeout(() => { s.wait = false; for (const q of [a, b]) { el[q].className = ""; el[q].setAttribute("aria-label", `Card ${q + 1}, face down`); } }, 800); return; }
    el[a].className = el[b].className = "up got"; this.k.fx("hit"); if (++s.got < 6) return;
    const m = s.moves, t = this.done("tries", Math.min(99, m), m <= 8 ? 15 : m <= 11 ? 10 : m <= 15 ? 6 : 3, m <= 8 ? "Perfect memory!" : `All found in ${m} tries.`);
    this.$("footer").innerHTML = `<p class="say" role="status">${t}</p><button class="main" data-g="tries">Again</button>`;
  }
  // ---- a canvas that fills the page, w by h in the game's own pixels ----
  field(title, w, h, foot, move) {
    this.show(title, `<canvas class="field" width="${w * 2}" height="${h * 2}" aria-label="${title}"></canvas>`, foot);
    const c = this.$("canvas"), g = c.getContext("2d"), at = e => { const r = c.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * w, (e.clientY - r.top) / r.height * h]; };
    c.style.aspectRatio = `${w}/${h}`; c.style.maxWidth = `calc((100dvh - 210px) * ${w / h})`; g.setTransform(2, 0, 0, 2, 0, 0); g.imageSmoothingEnabled = false;
    const pad = this.$(".play"); for (const [n, on] of [["pointerdown", 1], ["pointermove", 2], ["pointerup", 0], ["pointercancel", 0]]) pad.addEventListener(n, e => { if (on === 1) { e.preventDefault(); try { pad.setPointerCapture(e.pointerId); } catch (q) {} } move(on, ...at(e)); });
    const im = new Image(), S = this.k.S().lead; im.src = this.k.pic(S.skin, S.st); return { g, im };
  }
  loop(step) {  // step(ms, now) until it says true
    const s = this.st; let last = 0; const go = t => { if (this.st !== s) return; if (last && !document.hidden && step(Math.min(80, t - last), t)) return; last = t; this.raf = requestAnimationFrame(go); }; this.raf = requestAnimationFrame(go);
  }
  // ---- snack catch ----
  snacks() {
    this.stop(); this.page = "snacks"; const W = 320, H = 268, s = this.st = { x: 160, to: null, got: 0, miss: 0, l: [], next: 1000, t: 0, acc: 0, key: 0 };
    const { g, im } = this.field("Snack catch", W, H, `<p class="say" role="status">Slide your finger to move</p>`, (on, x) => { if (on === 1 || (on === 2 && s.to !== null)) s.to = Math.max(24, Math.min(296, x)); else if (!on) s.to = null; });
    const berry = BERRIES.map(thing), k = this.k;
    s.key = e => { if (["ArrowLeft", "ArrowRight"].includes(e.key)) { e.preventDefault(); s.to = e.type === "keyup" ? null : e.key === "ArrowLeft" ? 24 : 296; } }; for (const n of ["keydown", "keyup"]) { addEventListener(n, s.key); }
    s.off = () => { for (const n of ["keydown", "keyup"]) removeEventListener(n, s.key); };
    this.loop(ms => {
      s.acc += ms; let hop = 0;
      while (s.acc >= 28 && s.miss < 3) {  // the watch's own steps
        s.acc -= 28; s.t += 28;
        if (s.to !== null) s.x += (s.to - s.x) / 2;
        if (s.t >= s.next) { if (s.l.length < 3) s.l.push({ x: 20 + rnd(280), y: 11, v: (4 + Math.floor(s.got / 5) + rnd(3)) * 1.6, b: rnd(6) }); s.next = s.t + 700 + rnd(700) - (s.got > 20 ? 300 : s.got * 15); }
        s.l = s.l.filter(q => { q.y += q.v; if (q.y >= H - 56 && q.y <= H - 10 && Math.abs(q.x - s.x) < 36) { s.got++; s.hop = s.t; k.fx("pick"); return false; } if (q.y > H - 8) { s.miss++; k.fx("miss"); return false; } return true; });
        this.say(`Caught ${s.got}. Missed ${s.miss} of 3`);
      }
      g.fillStyle = "#28304f"; g.fillRect(0, 0, W, H); g.fillStyle = "#4f9152"; g.fillRect(0, H - 14, W, 14); g.fillStyle = "#79c95c"; g.fillRect(0, H - 14, W, 3);
      if (s.hop && s.t - s.hop < 240) hop = Math.sin((s.t - s.hop) / 240 * Math.PI) * 8;
      if (im.width) { const z = 66 / Math.max(im.width, im.height); g.drawImage(im, Math.round(s.x - im.width * z / 2), Math.round(H - 8 - im.height * z - hop), im.width * z, im.height * z); }
      for (const q of s.l) g.drawImage(berry[q.b], Math.round(q.x - 14), Math.round(q.y - 14), 28, 28);
      if (s.miss < 3) return false;
      s.off(); this.endSnacks(s); return true;
    });
  }
  endSnacks(s) { if (s.got) this.k.feed(s.got * 2); this.$("footer").innerHTML = `<p class="say" role="status">${s.got ? this.done("snacks", Math.min(999, s.got), s.got >> 1, `${s.got} caught.`) : "<b>None this time.</b>"}</p><button class="main" data-g="snacks">Again</button>`; }
  // ---- the maze ----
  maze() {
    this.stop(); if (!this.pay("maze")) return; this.page = "maze"; const x = this.k.x, W = 304, H = 268, lv = (this.k.best.maze || 0) + 1, cols = Math.min(9, 5 + ((lv - 1) >> 1)), rows = x.maze_make(cols, W, H, rnd(2 ** 31)), z = x.maze_size(), X = (W - cols * z) / 2, Y = (H - rows * z) / 2, s = this.st = { f: null, t: 0 };
    const { g, im } = this.field(`Maze ${lv}`, W, H, `<p class="say" role="status">Hold your finger where the snack should roll</p>`, (on, a, b) => { if (on === 1 || (on === 2 && s.f)) s.f = [a - X, b - Y]; else if (!on) s.f = null; });
    s.key = e => { const d = { ArrowLeft: [-90, 0], ArrowRight: [90, 0], ArrowUp: [0, -90], ArrowDown: [0, 90] }[e.key]; if (d) { e.preventDefault(); s.d = e.type === "keyup" ? null : d; } }; for (const n of ["keydown", "keyup"]) addEventListener(n, s.key);
    s.off = () => { for (const n of ["keydown", "keyup"]) removeEventListener(n, s.key); };
    const open = []; for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) open.push(x.maze_open(c, r)); const berry = thing("sunberry");
    this.loop(ms => {
      s.t += ms; const bx = x.maze_x(), by = x.maze_y(), p = s.f || (s.d && [bx + s.d[0], by + s.d[1]]), home = x.maze_step(p ? (p[0] - bx) * 5 : 0, p ? (p[1] - by) * 5 : 0, ms / 1000);
      g.fillStyle = "#1b1f3b"; g.fillRect(0, 0, W, H); g.fillStyle = "#28304f"; g.fillRect(X, Y, cols * z, rows * z); g.fillStyle = "#3a5a4a"; g.fillRect(X + (cols - 1) * z, Y + (rows - 1) * z, z, z);
      if (im.width) { const q = z * .92 / Math.max(im.width, im.height); g.drawImage(im, X + (cols - .5) * z - im.width * q / 2, Y + rows * z - 2 - im.height * q, im.width * q, im.height * q); }
      g.fillStyle = "#facc48"; for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) { const o = open[r * cols + c], l = X + c * z, t = Y + r * z; if (!(o & 1)) g.fillRect(l - 1, t - 1, z + 3, 3); if (!(o & 8)) g.fillRect(l - 1, t - 1, 3, z + 3); if (!(o & 2)) g.fillRect(l + z - 1, t - 1, 3, z + 3); if (!(o & 4)) g.fillRect(l - 1, t + z - 1, z + 3, 3); }
      const d = z * .54 + 4; g.drawImage(berry, X + x.maze_x() - d / 2, Y + x.maze_y() - d / 2, d, d);
      if (!home) return false;
      s.off(); this.$("footer").innerHTML = `<p class="say" role="status">${this.done("maze", Math.min(250, lv), Math.min(60, 2 + lv), `Home in ${(s.t / 1000).toFixed(1)} seconds.`)}</p><button class="main" data-g="maze">Next</button>`; return true;
    });
  }
  // ---- the leaderboard ----
  async board(what) {
    this.stop(); this.page = "board"; const S = this.k.S(), on = this.k.best.on, mine = {};
    if (what === "join") { this.k.best.on = 1; this.k.keep(); return this.board(); }
    if (what === "off") { this.show("Leaderboard", `<p>Taking you off</p>`, ""); const t = await this.k.board({ del: true }); if (this.page !== "board") return; if (t) { this.k.best.on = 0; this.k.keep(); } else { this.show("Leaderboard", `<p>That didn't work, so you're still on it. Check your internet and try again.</p>`, `<button class="main" data-g="board" style="flex:1">Back to the leaderboard</button>`); return; } return this.board(); }
    this.show("Leaderboard", `<p role="status">Having a look</p>`, "");
    const t = await this.k.board(on ? "send" : { look: true }); if (this.page !== "board") return;
    this.b = t && readBoard(t); if (!this.b) { this.show("Leaderboard", `<p>${t && t.includes("jump") ? "Your scores went up very fast, so the leaderboard wants a rest. Try again in an hour or two." : "Couldn't get there. Check your internet."}</p>`, `<button class="main" data-g="board" style="flex:1">Try again</button>`); return; }
    this.lists();
  }
  pick(k) { this.list = k; this.lists(); }
  lists() {
    const L = LISTS.find(l => l[0] === this.list), rows = this.b[this.list], on = this.k.best.on, e = this.k.esc;
    this.show("Leaderboard", `<div class="chips" role="group" aria-label="Lists">${LISTS.map(([k, n]) => `<button data-g="pick:${k}" aria-pressed="${k === this.list}">${n}</button>`).join("")}</div>
      <ol class="rank">${rows.map(r => `<li${r.me ? ' class="me"' : ""}><i>${r.at}</i><b>${e(r.n)}${r.me ? " (you)" : ""}</b><span>${L[2](r.v)}</span></li>`).join("") || `<li><b>Nobody yet</b></li>`}</ol>${this.list === "S" ? `<p class="small dim">Steps come from watches, and start again every Sunday.</p>` : ""}
      ${on ? "" : `<p class="small">You're not on it yet. Anyone can see the leaderboard, so use a nickname: it would say <b>${e(this.k.S().name)}</b>. You can change that in More.</p>`}`,
      on ? `<button class="quiet" data-g="board:off" style="flex:1">Take me off</button>` : `<button class="main" data-g="board:join" style="flex:1">Put me on it</button>`);
  }
}
const stop0 = Games.prototype.stop; Games.prototype.stop = function () { this.st?.off?.(); stop0.call(this); };
