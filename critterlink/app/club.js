// The Long Odds with company: the tables (tables.js) and the games for two (parlour.js), as they look on the screen.
// These are more pages for the arcade (odds.js).
import { Odds, track, turnWheel } from "./odds.js";
import { face, total, natural, race, strength, handName, settle } from "./cards.js";
import { GAMES as TABLES, BUY } from "./tables.js";
import { DUELS, think, red, spotName, spun } from "./rules.js";
import { parts, piece, ponder, square, NAMES } from "./chess.js";
const esc = t => String(t).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]), CHIPS = [1, 5, 10, 25];
const WHY = { shut: "The table's closed.", quiet: "The dealer's phone has gone quiet, so the table's closed.", net: "You've lost touch with the table.", full: "That table's full.", old: "Your last table's closed.", "": "" };
Object.assign(Odds.prototype, {
  // ---- sitting down ----
  poker() {
    this.show(TABLES.poker, `<p>Two cards each, and five on the table for everybody. Best five of the seven wins the pot.</p><p class="small">You change ${BUY} coins for chips when you sit down, and change what's left back when you go. The blinds are 1 and 2.</p><p class="say" role="status">${this.shut}</p>`, `${this.mates("poker")}<button class="main" data-o="solo">Play the locals</button>`);
  },
  solo() { if (this.k.off()) return; const T = this.k.tables(); if (this.shut || this.k.coins() < 2) { this.k.fx("no"); this.say(this.shut || "You need a couple of coins to sit down."); return; } T.open("poker"); if (!T.chips()) { T.end(""); return; } T.locals(true); this.open("table"); },
  host(g) { const T = this.k.tables(); if (T.r || this.k.off()) return; if (g === "poker" && (this.shut || this.k.coins() < 2)) { this.k.fx("no"); this.say(this.shut || "You need a couple of coins to sit down."); return; } T.open(g); T.r.live = 1; if (g === "poker" && !T.chips()) { T.end(""); return; } this.asked = {}; this.open("call"); },
  sit(i) { this.k.sit(+i); },
  call() {  // who shall we call?
    const T = this.k.tables(), l = this.k.friends(), here = new Set(T.here.map(q => q.n)); if (!T.r) { this.hide(); return; }
    this.show(TABLES[T.g], `<h2>Call some friends</h2><p class="small">They can come from anywhere, and join while you're playing.</p><div class="list">${l.map((f, i) => { const on = here.has(f.n), c = (this.asked ||= {})[f.key]; return `<button class="item" data-o="ring:${i}"${on || c ? " disabled" : ""}><span class="grow"><b>${esc(f.n)}</b></span><span class="small">${on ? "Here" : c ? "Called" : "Call"}</span></button>`; }).join("")}</div>`, `<button class="main" data-o="play1" style="flex:1">To the table</button>`);
  },
  ring(i) { const f = this.k.friends()[i], T = this.k.tables(); if (!f || !T.r) return; T.r.live = 1; T.at = 0; T.save(); this.asked[f.key] = 1; this.k.call(f.key, T.r); const y = this.$(".list").scrollTop; this.call(); this.$(".list").scrollTop = y; },
  play1() { this.open("table"); },
  more() { this.open("call"); },
  fill() { this.k.tables().locals(true); },
  away() { const T = this.k.tables(); if (T.r) T.leave(); else this.hide(); },
  goodbye(why, n) { this.tb = {}; if (this.page === "table" || this.page === "call") this.hide(); const t = `${WHY[why] || ""}${n ? ` ${n} coins back in your purse.` : ""}`.trim(); if (t) this.k.toast(t); },
  table() { this.tb = { bets: [] }; this.table1(true); },
  // Something's happened at the table.
  news(was) { if (!this.on) return; if (this.page === "call") { this.call(); return; } if (this.page === "table") this.table1(false, was); },
  pulse() {  // every moment: how long there is left
    if (!this.on || this.page !== "table") return; const T = this.k.tables(), e = this.$(".clock"), run = T.run; if (!e || !run) return; const n = T.g === "poker" ? (run.ph === "play" ? T.left : 0) : run.ph === "play" ? T.left : run.go ? Math.max(0, T.left - 5) : 0, t = n && n < 16 ? `${n} s` : ""; if (e.textContent !== t) e.textContent = t;
  },
  strip(l, cur) { return `<div class="seats">${l.map(q => `<div class="seat${q.s === cur ? " on" : ""}${q.out ? " out" : ""}"><img alt="" src="${this.k.pic(q.c[0], q.c[1])}"><b>${esc(q.n)}</b><span class="small">${q.t || "&nbsp;"}</span>${q.h || ""}</div>`).join("")}</div>`; },
  table1(force, was) {
    const T = this.k.tables(), run = T.run; if (!T.r) { this.hide(); return; }
    if (this.anim && run && this.anim === run.r + run.ph) return;  // (let it finish)
    if (!run) { this.show(TABLES[T.g], `<p>Pulling up a chair at ${esc(T.r.by)}'s table.</p>`, ""); return; }
    if (this.anim) { this.anim = null; cancelAnimationFrame(this.raf); }
    const v = this["t_" + run.g](T, run), fill = T.host && run.g === "poker" && run.p.length < 4 && !run.p.some(q => q[6] & 2), more = `<span>${fill ? `<button class="quiet" data-o="fill">Add some locals</button>` : ""}${this.k.mates() && T.host ? `<button class="quiet" data-o="more">Call a friend</button>` : ""}</span>`, bad = T.bad > 2 ? `<p class="small">Trying to reach the others.</p>` : "";
    const h = JSON.stringify(v) + bad + this.k.coins(); if (!force && h === this.drawn) return; this.drawn = h; const y = this.$(".play")?.scrollTop || 0;
    this.show(TABLES[run.g], v[0] + bad + (v[2] ? "" : `<div class="row tail"><p class="clock"></p>${more}</div>`), v[1]); this.$(".play").scrollTop = y; this.pulse(); if (v[2]) this[v[2]](T, run);
    if (run.g === "poker") { const mine = run.ph === "play" && run.cur === T.r.seat; if (mine && this.rang !== run.k) { this.rang = run.k; this.k.fx("join"); } if (run.ph === "done" && this.rangD !== run.r) { this.rangD = run.r; const me = T.mine(); this.k.fx(me && me[10] > 0 ? "win" : "pick"); } }
    void was;
  },
  // ---- poker ----
  t_poker(T, run) {
    const me = T.mine(), seat = T.r.seat, i = run.p.findIndex(q => q[0] === seat), l = i < 0 ? run.p : [...run.p.slice(i + 1), ...run.p.slice(0, i)], done = run.ph === "done", pot = run.p.reduce((a, q) => a + q[5], 0), live = q => (q[6] & 8) && !(q[6] & 1);
    const tile = q => ({ s: q[0], n: q[1], c: q[2], out: (q[6] & 1) && run.ph !== "wait", t: `${q[3]} chips`, h: `<div class="mini">${q[11] ? q[11].map(c => face(c, "xs")).join("") : live(q) ? face(-1, "xs") + face(-1, "xs") : ""}</div><span class="small did">${done && q[10] ? `<b>Wins ${q[10]}</b>` : q[4] ? `${esc(q[9])}<em>${q[4]}</em>` : esc(q[9]) || "&nbsp;"}</span>` });
    const hole = T.hole && T.hole.r === run.r && run.ph !== "wait" ? T.hole.h : null, all = hole ? [...hole, ...run.b] : [], hint = !hole || !me || (me[6] & 1) ? "" : all.length > 4 ? handName(strength(all)) : hole[0] % 13 === hole[1] % 13 ? "a pair" : "";
    const cur = run.p.find(q => q[0] === run.cur), wins = run.p.filter(q => q[10]), msg = done ? wins.map(q => `${q[0] === seat ? "You win" : `${esc(q[1])} wins`} ${q[10]}${q[9] && q[11] ? ` with ${esc(q[9])}` : ""}`).join(". ") + "." : run.ph === "wait" ? run.p.filter(q => q[3]).length < 2 ? "Waiting for somebody to play against." : "Dealing." : cur ? cur[0] === seat ? T.waiting() ? "&nbsp;" : "Your turn." : `${esc(cur[1])} is thinking.` : "&nbsp;";
    const body = `${this.strip(l.map(tile), run.cur)}<div class="board">${[0, 1, 2, 3, 4].map(k => k < run.b.length ? face(run.b[k], "md") : `<span class="card md none"></span>`).join("")}</div><p class="say" role="status"><b class="pot">${pot && !done ? `Pot ${pot}` : ""}</b> ${msg}</p><div class="mine${run.cur === seat ? " on" : ""}"><div class="row">${hole ? hole.map(c => face(c, me && me[6] & 1 ? "gone" : "")).join("") : `<span class="card none"></span><span class="card none"></span>`}</div><div><b>${me ? me[3] : 0} chips</b><p class="small">${hint ? `Your best: ${hint}.` : me && me[9] && run.ph !== "wait" ? esc(me[9]) : "&nbsp;"}</p>${me && me[4] ? `<p class="small">${me[4]} in front of you</p>` : ""}</div></div>`;
    let foot = "";
    if (me && !me[3] && run.ph !== "play" || (me && !me[3] && !live(me))) foot = this.shut ? `<p class="say">${this.shut}</p>` : `<button class="main" data-o="rebuy" style="flex:1"${this.k.coins() < 2 ? " disabled" : ""}>${this.k.coins() < 2 ? "You're out of coins" : `${Math.min(BUY, this.k.coins(), Math.max(2, this.spare))} more chips`}</button>`;
    else if (me && me[6] & 4) foot = `<button class="main" data-o="back2" style="flex:1">I'm back</button>`;
    else if (me && run.cur === seat && !T.waiting()) {
      const need = Math.min(run.to - me[4], me[3]), top = me[4] + me[3], least = Math.min(top, run.to + run.mr), can = top > run.to && run.p.some(q => q !== me && live(q) && q[3] > 0);
      if (this.tb.up === run.k && can) { const h = run.to + Math.max(run.mr, Math.floor(pot / 2)), f = run.to + Math.max(run.mr, pot), l = [["Least", least], ["Half pot", Math.min(top, h)], ["Pot", Math.min(top, f)], ["All in", top]].filter((q, i, a) => a.findIndex(o => o[1] === q[1]) === i || i === 3).filter((q, i, a) => i === a.length - 1 || q[1] !== top); foot = l.map(([n, v]) => `<button data-o="do:r${v}">${n}<br><span class="small">${v}</span></button>`).join("") + `<button class="quiet" data-o="up:0">Back</button>`; }
      else foot = `<button data-o="do:f">Fold</button><button class="main" data-o="do:c">${need ? me[3] <= need ? `All in, ${need}` : `Call ${need}` : "Check"}</button>${can ? `<button data-o="up:${run.k}">${run.to ? "Raise" : "Bet"}</button>` : ""}`;
    }
    return [body, foot || `<p class="say">&nbsp;</p>`];
  },
  up(k) { this.tb.up = +k; this.table1(true); },
  do(v) { const T = this.k.tables(); this.tb.up = 0; T.move(v[0], +v.slice(1) || 0); },
  rebuy() { const T = this.k.tables(); if (this.day.lost >= 200 || !T.chips()) this.k.fx("no"); this.table1(true); },
  back2() { this.k.tables().again(); },
  // ---- the house's games ----
  others(T, run, f) { const said = new Map(run.p.map(q => [q[0], q])); return T.here.filter(q => !q.me).map(q => ({ ...q, out: q.away, t: q.away ? "Away" : f(said.get(q.s), q) })); },
  betting(T, run) { const r = T.r, mine = r.bt && r.bt[0] === run.r; return { mine, wait: mine && T.here.some(q => !q.me && !(q.bt && q.bt[0] === run.r)) }; },
  foot1(mine, ok, label) { return mine ? `<p class="say">&nbsp;</p>` : `<button data-o="pass">Sit out</button><button class="main" data-o="stakes"${ok ? "" : " disabled"}>${label}</button>`; },
  pass() { this.k.tables().bet(0); this.table1(true); },
  stakes() { const T = this.k.tables(), g = T.g, v = g === "wheel" ? this.tb.bets : g === "races" ? [this.tb.pick, this.bet.race] : this.bet.bj; if (T.bet(v)) this.tb.last = v; else this.k.fx("no"); this.table1(true); },
  said(q, run) { return q.bt && q.bt[0] === run.r ? q.bt[1] ? "Ready" : "Sitting out" : "Betting"; },
  t_wheel(T, run) {
    if (run.ph === "show") return [`<canvas class="field" width="640" height="640" aria-label="The wheel"></canvas><p class="say big2" role="status">&nbsp;</p><div class="outcome"></div>`, `<p class="say">${(T.r.pend || T.res?.r === run.r) && T.mine() ? T.mine()[3].map(([k, c]) => `${c} on ${spotName(k)}`).join(", ") : "&nbsp;"}</p>`, "a_wheel"];
    const b = this.betting(T, run), bets = b.mine ? T.r.bt[1] || [] : this.tb.bets, n = bets.reduce((a, q) => a + q[1], 0);
    return [`${this.strip(this.others(T, run, (p, q) => this.said(q, run)))}${run.old.length ? `<p class="olds">${run.old.map(q => `<span class="${q ? red(q) ? "red" : "black" : "zero"}">${q}</span>`).join("")}</p>` : ""}${this.felt(bets, b.mine)}<p class="say" role="status">${this.shut || (b.mine ? b.wait ? "Waiting for the others." : "No more bets." : n ? `${n} coins down` : "Tap where you want your chips.")}</p>${b.mine ? "" : this.chips("wheel", CHIPS)}`, `${!b.mine && n ? `<button data-o="wipe">Clear</button>` : ""}${this.foot1(b.mine, n, n ? `Bet ${n}` : "Bet")}`];
  },
  a_wheel(T, run) { this.anim = run.r + run.ph; this.st = {}; turnWheel(this, run.res, () => { this.say(`<b>${run.res}${run.res ? red(run.res) ? ", red" : ", black" : ""}</b>`); this.told(T, run, q => spun(q[3], run.res), q => q[3].reduce((a, b) => a + b[1], 0)); this.tb.bets = []; }); },
  told(T, run, got, cost) {  // who won what
    this.purse(); const seat = T.r?.seat, me = run.p.find(q => q[0] === seat), w = me ? got(me) - cost(me) : 0; this.k.fx(!me ? "pick" : w > 0 ? "win" : w === 0 ? "join" : "miss");
    this.$(".outcome").innerHTML = run.p.map(q => { const d = got(q) - cost(q); return `<p class="${q[0] === seat ? "me" : ""}"><span>${q[0] === seat ? "You" : esc(q[1])}</span><b>${d > 0 ? `+${d}` : d}</b></p>`; }).join("");
  },
  t_races(T, run) {
    if (run.ph === "show") return [`<canvas class="field" width="640" height="640"></canvas><p class="say" role="status">&nbsp;</p><div class="outcome"></div>`, `<p class="say">&nbsp;</p>`, "a_races"];
    const R = this.field(run), b = this.betting(T, run), pick = b.mine ? (T.r.bt[1] || [-1])[0] : this.tb.pick ?? -1;
    return [`${this.strip(this.others(T, run, (p, q) => this.said(q, run)))}<div class="list">${R.who.map((c, i) => `<button class="item" data-o="pick:${i}" aria-pressed="${pick === i}"${b.mine ? " disabled" : ""}><img alt="" src="${this.k.pic(c.skin, 3)}"><span class="grow"><b>${c.n}</b></span><span class="pay">${R.pays[i]}</span></button>`).join("")}</div><p class="say" role="status">${this.shut || (b.mine ? b.wait ? "Waiting for the others." : "They're off in a moment." : "Pick who comes first.")}</p>${b.mine ? "" : this.chips("race", [5, 10, 25, 50])}`, this.foot1(b.mine, pick >= 0, pick >= 0 ? `Bet ${this.bet.race}` : "Pick one")];
  },
  field(run) { const k = run.seed + "." + run.res; if (this.fieldK !== k) { this.fieldK = k; this.fieldR = race(run.seed, r => this.k.critter(r), run.res); } return this.fieldR; },
  pick(i) { const y = this.$(".play").scrollTop; this.tb.pick = +i; this.table1(true); this.$(".play").scrollTop = y; },
  a_races(T, run) { this.anim = run.r + run.ph; const R = this.field(run), me = T.mine(); this.st = {}; track(this, R, me ? me[3][0] : -1, () => { this.say(`<b>${R.who[R.order[0]].n} wins it!</b>`); this.told(T, run, q => q[3][0] === R.order[0] ? Math.floor(q[3][1] * R.pays[q[3][0]]) : 0, q => q[3][1]); this.tb.pick = undefined; }); },
  t_bj21(T, run) {
    const seat = T.r.seat, me = T.mine();
    if (run.ph === "bet") { const b = this.betting(T, run); return [`${this.strip(this.others(T, run, (p, q) => this.said(q, run)))}<p>Your bet</p>${b.mine ? `<p class="big2"><b>${T.r.bt[1] ? `${T.r.bt[1]} coins` : "Sitting this one out"}</b></p>` : this.chips("bj", [5, 10, 25, 50])}<p class="say" role="status">${this.shut || (b.mine && b.wait ? "Waiting for the others." : "&nbsp;")}</p>`, this.foot1(b.mine, this.k.coins() >= this.bet.bj, `Bet ${this.bet.bj}`)]; }
    const show = run.ph === "show", won = q => settle(q[4], run.dl, q[3] * q[7]) - q[3] * q[7], res = q => { const w = won(q); return natural(q[4]) && w > 0 ? `Blackjack! +${w}` : w > 0 ? `+${w}` : w ? `${w}` : "A push"; }, n = h => total(h).n + (total(h).n > 21 ? ", over" : "");
    const rest = run.p.filter(q => q[0] !== seat).map(q => ({ s: q[0], n: q[1], c: q[2], t: show ? `<b>${res(q)}</b>` : `${n(q[4])}${q[5] ? "" : ", playing"}`, h: `<div class="mini">${q[4].map(c => face(c, "xs")).join("")}</div>` }));
    if (show && this.rangD !== run.r) { this.rangD = run.r; this.k.fx(!me ? "pick" : won(me) > 0 ? "win" : won(me) ? "miss" : "join"); }
    const go = me && !show && !me[5] && !T.waiting(), can = go && me[4].length === 2 && this.k.coins() >= me[3];
    return [`<div class="hand"><p>Dealer <b>${show ? n(run.dl) : total([run.dl[0]]).n}</b></p><div class="row">${run.dl.map(c => face(c)).join("")}</div></div>${this.strip(rest)}${me ? `<div class="hand${go ? " on" : ""}"><p>You, ${me[3] * me[7]} coins <b>${n(me[4])}</b></p><div class="row">${me[4].map(c => face(c)).join("")}</div></div>` : ""}<p class="say big2" role="status">${show ? me ? `<b>${res(me)}</b>` : "&nbsp;" : go ? "" : run.p.some(q => !q[5]) && me ? "Waiting for the others." : "&nbsp;"}</p>`, go ? `<button class="main" data-o="do:h">Hit</button><button class="main" data-o="do:s">Stand</button>${can ? `<button data-o="do:d">Double</button>` : ""}` : `<p class="say">&nbsp;</p>`];
  },
  // ---- games for two, a move at a time ----
  duels() {
    const P = this.k.parlour(), l = [{ key: "vera", n: "Vera" }, ...this.k.friends()], row = (k, f) => { const v = P.view(f.key, k), t = !v ? "Play" : v.over ? v.won ? "You won" : v.tie ? "A draw" : `${f.key === "vera" ? "Vera" : "They"} won` : v.mine ? "Your move" : "Waiting"; return `<button class="item slim" data-o="duel:${k}.${f.key}"><span class="grow"><b>${esc(f.n)}</b></span><span class="${v && v.mine ? "hot" : "small"}">${t}</span></button>`; };
    this.show(GAMES2, `<p class="small">A move at a time, whenever suits you both. No betting here: your first win each day against somebody is worth 10 coins.</p><div class="list">${["c4", "rv", ...(l.some(f => P.view(f.key, "ch") && !P.view(f.key, "ch").over) ? ["ch"] : [])].map(k => `<h2>${DUELS[k].n}</h2>${l.filter(f => k !== "ch" || P.view(f.key, k)).map(f => row(k, f)).join("")}`).join("")}</div>`, `<button data-o="close" style="flex:1">Done</button>`);
  },
  // ---- chess, at your own table ----
  chess() {
    const P = this.k.parlour(), pet = P.view("pet", "ch"), two = P.view("two", "ch"), on = v => v && !v.over && v.q.m, me = esc(this.k.pet()), st = v => !v ? "Play" : v.over ? v.won ? "You won" : v.tie ? "A draw" : "They won" : v.mine ? "Your move" : "Waiting", row = (t, k, s, hot) => `<button class="item slim" data-o="duel:ch.${k}"><span class="grow"><b>${t}</b></span><span class="${hot ? "hot" : "small"}">${s}</span></button>`;
    this.show("Chess", `<div class="list">${on(pet) ? `<h2>Against your critter</h2>${row(esc(pet.q.nm), "pet", "Carry on", 1)}<button class="quiet" data-o="drop1">Start again instead</button>` : `<h2>Play ${me}</h2><p class="small">It's been watching you set up the pieces. How hard should it try?</p><div class="three">${LEVELS.map((n, i) => `<button data-o="level:${i + 1}"><b>${n}</b></button>`).join("")}</div>`}
      <h2>Play somebody next to you</h2>${row("Two of us, on this phone", "two", on(two) ? "Carry on" : "Play", on(two))}
      <h2>Play a friend</h2>${this.k.friends().map(f => { const v = P.view(f.key, "ch"); return row(esc(f.n), f.key, st(v), v && v.mine); }).join("") || `<p class="small">Add a friend who has the phone game, and you can play from anywhere, a move at a time.</p>`}</div>`, `<button data-o="close" style="flex:1">Done</button>`);
  },
  drop1() { const f = this.k.parlour().all.pet; if (f) delete f.ch; this.k.save(); this.chess(); },
  level(n) { const P = this.k.parlour(), was = P.duel("pet", "ch"); this.kind = "ch"; this.foe = "pet"; this.sel = -1; this.ups = null; this.page = "board"; P.begin("pet", "ch", was && was.c ? 0 : 1, { lv: +n, nm: this.k.pet() }); this.board(); this.vera(); },  // (you take turns to be white)
  chessBoard(P, v) {
    const g = v.g, two = this.foe === "two", who = esc(this.foeName()), flip = !two && v.me === 1, mv = v.mine ? DUELS.ch.moves(g) : [], sel = this.sel ?? -1, to = new Set(mv.filter(m => m >> 6 === sel).map(m => parts(g, m).to)), col = ["White", "Black"], fell = t => g.lost.filter(q => (q > 0) === !!t).sort((a, b) => Math.abs(b) - Math.abs(a)).map(piece).join("");
    const sq = Array.from({ length: 64 }, (_, j) => { const i = flip ? 63 - j : j, p = g.b[i], own = p && (p > 0) === !v.me; return `<button data-o="sq:${i}" aria-label="${square(i)}${p ? `, ${p > 0 ? "white" : "black"} ${NAMES[Math.abs(p)]}` : ""}" class="${(i + (i >> 3)) % 2 ? "dk" : "lt"}${i === g.last || i === g.from ? " was" : ""}${i === sel ? " sel" : ""}${to.has(i) ? p ? " take" : " can" : ""}${g.chk && p === (g.t ? -6 : 6) ? " chk" : ""}"${v.mine && (own || to.has(i) || sel >= 0) ? "" : " disabled"}>${p ? piece(p) : ""}</button>`; }).join("");
    const why = { stale: "Nobody can move, so it's a draw.", again: "The same position three times. It's a draw.", fifty: "Fifty moves with nothing taken. It's a draw.", bare: "Nobody's got enough left to win. It's a draw.", long: "That's a very long game. Call it a draw." }[g.why];
    const say = v.over ? g.quit ? two ? `${col[1 - g.win]} gave up. ${col[g.win]} wins.` : v.won ? `${who} gave up. You win!` : `You gave up. ${who} wins.` : why || (two ? `<b>Checkmate. ${col[g.win]} wins!</b>` : v.won ? "<b>Checkmate. You win!</b>" : `Checkmate. ${who} wins.`) : this.ups ? "What should the pawn become?" : two ? `${col[g.t]} to move${g.chk ? ", and in check" : ""}.` : v.mine ? g.chk ? "<b>You're in check.</b> Your move." : "Your move." : this.foe === "pet" ? `${who}'s thinking.` : P.bad ? "No signal. It'll be sent when there is." : `Waiting for ${who}. You can go, and come back later.`;
    const line = (t, n) => `<p class="fell"><b>${n}</b><span class="small">${two ? "" : col[t]}</span><span>${fell(t)}</span></p>`, me = two ? 0 : v.me;
    this.show("Chess", `${line(1 - me, two ? "Black" : who)}<div class="grid ch">${sq}</div>${line(me, two ? "White" : "You")}<p class="say big2" role="status">${say}</p>`, this.ups ? this.ups.map(m => `<button data-o="become:${m}">${piece((g.t ? -1 : 1) * parts(g, m).up)}<span class="small">${NAMES[parts(g, m).up]}</span></button>`).join("") : `<button data-o="open:chess">Other games</button>${P.canStart(this.foe, "ch") ? `<button class="main" data-o="rematch">New game</button>` : v.mine && v.q.m ? `<button data-o="quit">${this.sure ? "Really give up?" : "Give up"}</button>` : ""}`);
  },
  sq(i) {
    i = +i; this.sure = 0; this.ups = null; const v = this.k.parlour().view(this.foe, "ch"); if (!v || !v.mine) return; const l = DUELS.ch.moves(v.g).filter(m => m >> 6 === this.sel && parts(v.g, m).to === i), p = v.g.b[i];
    if (l.length > 1) { this.ups = l.sort((a, b) => parts(v.g, b).up - parts(v.g, a).up); this.board(); return; } if (l.length) { this.made(l[0]); return; } this.sel = p && (p > 0) === !v.me && i !== this.sel ? i : -1; this.board();
  },
  become(m) { this.made(+m); },
  made(m) { const had = this.k.parlour().view(this.foe, "ch").g.lost.length, v = this.k.parlour().play(this.foe, "ch", m); this.sel = -1; this.ups = null; if (!v) { this.k.fx("no"); this.board(); return; } this.k.fx(v.g.lost.length > had ? "hit" : "pick"); this.board(); if (v.over) this.k.fx(this.foe === "two" || v.won ? "win" : "miss"); else this.vera(); },
  duel(v) { [this.kind, this.foe] = v.split("."); this.sel = -1; this.ups = null; this.sure = 0; const P = this.k.parlour(); this.page = "board"; if (!P.view(this.foe, this.kind)) P.begin(this.foe, this.kind); this.board(); this.vera(); },
  foeName() { return this.foe === "vera" ? "Vera" : this.foe === "pet" ? this.k.parlour().duel("pet", "ch")?.nm || "Your critter" : this.k.friends().find(f => f.key === this.foe)?.n || "They"; },
  board() {
    const P = this.k.parlour(), k = this.kind, D = DUELS[k], v = P.view(this.foe, k), g = v.g, who = esc(this.foeName()), mv = v.mine ? D.moves(g) : [], big = new Set(g.line || []), n = k === "rv" ? D.count(g) : null; if (v.over) this.prize(v); if (k === "ch") { this.chessBoard(P, v); return; }
    const cells = g.b.map((c, i) => { const ok = k === "c4" ? mv.includes(i % 7) : mv.includes(i), name = k === "c4" ? `Column ${i % 7 + 1}` : `Row ${(i >> 3) + 1}, ${i % 8 + 1}`; return `<button data-o="cell:${k === "c4" ? i % 7 : i}" aria-label="${name}${c < 0 ? "" : c === v.me ? ", yours" : `, ${who}'s`}" class="${k === "rv" && ok ? "can" : ""}${i === g.last ? " last" : ""}${big.has(i) ? " won" : ""}"${ok ? "" : " disabled"}${k === "c4" && i > 6 ? ` tabindex="-1"` : ""}>${c < 0 ? "" : `<i class="${c === v.me ? "m" : "t"}"></i>`}</button>`; }).join("");
    const say = v.over ? g.quit ? v.won ? `${who} gave up. You win!` : `You gave up. ${who} wins.` : v.tie ? "It's a draw." : v.won ? "<b>You win!</b>" : `${who} wins.` : v.mine ? g.pass ? `${who} can't go. Your move again.` : "Your move." : this.foe === "vera" ? "Vera's thinking." : g.pass ? `You can't go, so it's ${who}'s move again.` : P.bad ? "No signal. It'll be sent when there is." : `Waiting for ${who}. You can go, and come back later.`;
    this.show(D.n, `<div class="sides"><span><i class="m"></i>You${n ? ` <b>${n[v.me]}</b>` : ""}</span><span><i class="t"></i>${who}${n ? ` <b>${n[1 - v.me]}</b>` : ""}</span></div><div class="grid ${k}">${cells}</div><p class="say big2" role="status">${say}</p>`, `<button data-o="open:duels">The others</button>${P.canStart(this.foe, k) ? `<button class="main" data-o="rematch">New game</button>` : v.mine && v.q.m ? `<button data-o="quit">${this.sure ? "Really give up?" : "Give up"}</button>` : ""}`);
  },
  rematch() { const q = this.k.parlour().duel(this.foe, this.kind); this.sel = -1; if (this.foe === "pet") { this.level(q.lv || 2); return; } this.k.parlour().begin(this.foe, this.kind); this.board(); this.vera(); },
  quit() { if (!this.sure) { this.sure = 1; this.board(); return; } this.sure = 0; this.k.parlour().play(this.foe, this.kind, "!"); this.board(); },
  cell(i) { this.sure = 0; const v = this.k.parlour().play(this.foe, this.kind, +i); if (!v) { this.k.fx("no"); return; } this.k.fx("pick"); this.board(); if (v.over) this.k.fx(v.won ? "win" : "miss"); else this.vera(); },
  vera() {
    const foe = this.foe; if (foe !== "vera" && foe !== "pet") return; const P = this.k.parlour(), v = P.view(foe, this.kind); if (!v || v.over || v.mine) return; clearTimeout(this.timer);
    this.timer = setTimeout(() => { if (this.page !== "board" || this.foe !== foe) return; const q = P.duel(foe, this.kind), w = P.view(foe, this.kind); if (!w || w.over || w.mine) return; q.m += DUELS[this.kind].code(this.kind === "ch" ? ponder(w.g, q.lv || 2) : think(this.kind, w.g)); q.at = P.k.now(); this.k.save(); const z = P.view(foe, this.kind); this.board(); this.k.fx(z.over ? z.won ? "win" : "miss" : "tap"); this.vera(); }, 700);
  },
  prize(v) { if (v.q.paid || this.foe === "two") return; v.q.paid = 1; const d = this.day, w = d.beat && d.beat.d === this.k.today() ? d.beat : d.beat = { d: this.k.today(), l: [] }; if (v.won && v.q.m.length > 4 && !w.l.includes(this.foe)) { w.l.push(this.foe); this.k.win(10); this.k.toast("10 coins for winning"); } this.k.save(); },
  moved(f, k) { if (!this.on) return false; if (this.page === "board" && this.foe === f.key && this.kind === k) { this.sure = 0; this.board(); const v = this.k.parlour().view(f.key, k); this.k.fx(v.over ? v.won ? "win" : "miss" : "join"); return true; } if (this.page === "duels" || this.page === "chess") { this[this.page](); return true; } return false; },
});
const GAMES2 = "Games for two", LEVELS = ["Easy", "Medium", "Hard"];
export { Odds };
