import { Engine, Saves, Line, Backup } from "./engine.js";
import { paint } from "./scene.js";
import { Sound } from "./sound.js";
import { World, person, dressed, thing, fits, furnPic, LANDS, LOOKS } from "./world.js";
import { FURN, FORSALE, ROOMS, OWN, CAP, LOCKED, PALSAYS, NELLSAYS, PAGES } from "./rooms.js";
import { ITEMS, BERRIES, OUTFITS, JOBS, CHEST } from "./jobs.js";
import { Camps, GIFTS, cleanCamp, hex } from "./camps.js";
import { Skills, shield, USES } from "./skills.js";
import { Games } from "./games.js";
import { VERA, TEO, PIM, LIMIT } from "./odds.js";
import { Odds } from "./club.js";
import "./balltable.js";
import { Tables, GAMES as TABLES, LOCALS } from "./tables.js";
import { Parlour } from "./parlour.js";
import { DUELS } from "./rules.js";
import { race } from "./cards.js";
import { Vale, ROMY, PRICE, petals } from "./rose.js";
import { Raids, SHOW } from "./raids.js";
import { Cup, MATCHES, SWEEP, points, endsAt } from "./cup.js";
import { fireworks, clock, FIZZ } from "./party.js";
import { Shore, PAGE8 } from "./shore.js";
import { Bell } from "./bell.js";
import { png } from "./png.js";
import { CORVIN, TEAM, CHAPTERS, AFTER, PAGE7, FISH, BOOT } from "./story.js";

const $ = id => document.getElementById(id), view = $("view"), over = $("over"), tabs = $("tabs");
const esc = t => String(t).replace(/[&<>"']/g, c => "&#" + c.charCodeAt(0) + ";");
const keep = { get: k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} } };
const EL = ["ember", "moss", "spark", "tide", "void"], STAGE = ["", "Baby", "Teen", "Adult"];
const calm = matchMedia("(prefers-reduced-motion: reduce)");
const apple = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
const installed = matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
let newer = false;
let vale = null, cup = null, shore = null, bell = null, raids = null, eng, x, saves, line, backup, S = null, tab = "world", world = null, talk = null, duel = null, seg = "team", friend = -1, picker = null, ask = null, note = "", lockSay = "", restoring = false, installer = null;

// ---- pictures for lists ----
const pics = new Map();
function pic(skin, stage, solid = 0) {
  const k = skin + "," + stage + "," + solid;
  if (!pics.has(k)) {
    // little ones are drawn at their picture's own size too, then trimmed to fit
    const d = new Uint8ClampedArray(eng.picture(x.draw(skin, stage, 0, 0, stage <= 1 ? 85 : stage === 2 ? 80 : 64, 0, 1, solid, -1)));
    let l = 191, r = 0, t = 191, b = 0;
    for (let i = 0; i < 192 * 192; i++) if (d[i * 4 + 3]) { const px = i % 192, py = i / 192 | 0; if (px < l) l = px; if (px > r) r = px; if (py < t) t = py; if (py > b) b = py; }
    pics.set(k, png(d, 192, l, t, r - l + 1, b - t + 1));
  }
  return pics.get(k);
}
const img = (c, solid) => `<img class="pic" alt="" src="${pic(c.skin, c.st, solid)}">`;
const kind = c => `Level ${c.lv} <span class="${EL[c.el]}">${EL[c.el]}</span>${c.sh ? ", shiny" : ""}`;
// Every kind has its name, and each one its own nickname: the one it came with, or yours for it.
const nick = c => (world && world.s.nick[c.d]) || c.nick || "", called = c => nick(c) ? `<span class="twin">“${esc(nick(c))}”</span>` : "";
const item = (c, act, i, more = "") => `<button class="item" data-act="${act}" data-i="${i}">${img(c)}<span class="grow"><b>${esc(c.n)}</b>${kind(c)}${more}${called(c)}</span></button>`;

// ---- pages ----
const meter = (t, v, c) => `<div class="meter"><span>${t}</span><div class="bar" style="--c:var(--${c})" role="meter" aria-label="${t}" aria-valuenow="${Math.round(v)}" aria-valuemin="0" aria-valuemax="100"><i style="width:${Math.max(0, Math.min(100, Math.round(v)))}%"></i></div></div>`;
const EVENT = ["", "Meteor shower tonight: space critters are about", "Christmas: rare critters are out in their hats", "New Year's Eve: Jubilion is out there until sunrise", "Valentine's Day: Rosalune is out there until midnight"];

function installPage() {
  return `<div class="head"><div><h1>Critterlink</h1><p>Keep it on your Home Screen</p></div></div>
  <div class="soil low"><p>On an iPhone or iPad, your critters are only safe in the app on your Home Screen. Safari clears pages it hasn't seen for a week.</p>
  <ol class="stack" style="margin:0;padding-left:22px"><li>Tap Share, at the bottom or top of Safari</li><li>Choose "Add to Home Screen"</li><li>Open Critterlink from there</li></ol>
  <button class="quiet" data-act="here">Just try it here</button></div>`;
}
function lockPage() {
  if (restoring) return `<div class="head"><div><h1>Bring back my critters</h1></div></div>
  <div class="soil low"><label for="backIn">Your 16-letter backup code</label><input id="backIn" autocapitalize="characters" autocomplete="off" spellcheck="false" placeholder="ABCD-EFGH-JKLM-NPQR" maxlength="24">
  <p class="small" role="status">${esc(lockSay) || "After this, play on this phone only. Two copies would get mixed up."}</p><button class="main" data-act="restore">Bring them back</button><button class="quiet" data-act="restoreOff">Back</button></div>`;
  return `<div class="head"><div><h1>Critterlink</h1><p>Almost there: it needs an unlock code</p></div></div>
  <div class="soil low"><div><p class="dim">This app's ID</p><p class="px" style="font-size:26px;user-select:all;-webkit-user-select:all;font-family:inherit;font-weight:700">${S.id}</p></div>
  <a class="btn" target="_blank" rel="noopener" href="../unlock.html?id=${S.id}">Ask for a code</a>
  <div class="row"><input id="codeIn" inputmode="numeric" autocomplete="one-time-code" maxlength="6" placeholder="6-digit code" aria-label="6-digit code" style="flex:2"><button class="main" data-act="unlock">Unlock</button></div>
  <p class="small" role="status">${esc(lockSay) || "It stays unlocked after that."}</p><button class="quiet" data-act="restoreOn">I have a backup code</button></div>`;
}
const CRACK = ["Tap the egg", "It's warm", "Something moved", "A crack", "Nearly there"];
function eggPage() {
  return `<div class="head"><div><h1>${CRACK[Math.min(4, Math.floor(S.taps / 2.5))]}</h1></div></div><button id="egg" data-act="egg" aria-label="Tap the egg" style="top:${at.ground - 190}px"></button>
  <div class="soil low"><label for="nameIn">Your name, for friends to see</label><div class="row"><input id="nameIn" maxlength="10" autocomplete="off" value="${esc(S.name)}" style="flex:2"><button data-act="name">Save</button></div></div>`;
}
function wildPage() {
  const c = S.lead, w = S.wild;
  {
    const m = w.match > 0 ? "You're strong against it." : w.match < 0 ? "It's strong against you." : "An even match.";
    return `<div class="head"><div class="side"><h2>${esc(c.n)}</h2><p>Level ${c.lv}</p></div><div class="side right"><h2>${esc(w.c.n)}</h2><p>Level ${w.c.lv}</p></div></div>
    <div class="soil low"><p class="tell">A wild ${w.c.sh ? "shiny " : ""}${esc(w.c.n)} (<span class="${EL[w.c.el]}">${EL[w.c.el]}</span>) was in the brush.${w.new ? " New to you!" : w.own ? " You have one already." : ""}<span class="small dim" style="font-weight:400">${m} Win, and you can ask it along.</span></p>
    <div class="row"><button data-act="wleave">Let it be</button>${S.team.length ? `<button data-act="wpick">Choose who</button>` : ""}<button class="main" data-act="wfight" data-i="-1">Battle</button></div></div>`;
  }
}
function homePage() {
  const c = S.lead;
  const mood = x.eating() ? "Munching" : S.food < 20 ? "Hungry" : S.joy < 20 ? "Bored" : S.mood > 0 ? "Happy" : S.night ? "Sleepy" : "Content";
  return `<div class="head"><div><h1>${esc(c.n)}</h1><p>${kind(c)}</p><p>“${esc(nick(c))}”</p><p>${mood}</p></div></div>
  <div class="soil"><div class="meters">${meter("Food", S.food, "green")}${meter("Joy", S.joy, "pink")}${meter("Level", 100 * S.xp / S.next, "gold")}</div>
  ${S.event ? `<p class="small">${EVENT[S.event]}</p>` : ""}
  <div class="row"><button data-act="feed"${S.food >= 100 ? " disabled" : ""}>Feed</button><button data-act="play">Play</button><button data-act="games">Games</button></div></div>`;
}
const MOVE = ["", "attacks", "guards", "uses its special"], EFFECT = ["It's burning hotter.", "Its bark hardens.", "It's crackling with charge.", "It feels better.", "The other one's gone dim."];
const lists = {}, skills = new Skills({ s: () => world.s, list: el => lists[el] ??= JSON.parse(eng.str(x.skill_list(el))), usual: lv => { const u = x.skill_usual(lv); return [0, 4, 8, 12].map(b => u >> b & 15).filter(Boolean); }, save: () => keepWorld() });
const DID = ["is burning hotter.", "covers everyone in bark.", "is crackling with charge.", "", "dims the boss."];
const nrg = n => n ? `${n} energy` : "Free", beats = (a, b) => a > 3 || b > 3 ? 0 : (a + 1) % 4 === b ? 1 : (b + 1) % 4 === a ? -1 : 0;
const state = q => [q[0] && "Burning", q[1] && "Weakened", q[2] && "Tough", q[3] > 0 ? "Fired up" : q[3] < 0 && "Dimmed", q[4] && "Charged"].filter(Boolean).join(", ");
function fightPage() {
  const f = S.fight, show = fx.hp || (f.step === 2 && startHp) || f.hp, en = fx.en || (f.step === 2 && startEn) || f.en, st1 = f.sk && f.step === 0 ? f.sk.st.map(state) : ["", ""], side = (c, k, cls) => `<div class="side ${cls}"><h2>${esc(c.n)}</h2><p>Level ${c.lv} <span class="${EL[c.el]}">${EL[c.el]}</span></p><div class="bar" style="--c:var(--${show[k] * 4 < f.max[k] ? "bad" : "green"})" role="meter" aria-label="${esc(c.n)}'s health" aria-valuenow="${show[k]}" aria-valuemin="0" aria-valuemax="${f.max[k]}"><i style="width:${Math.round(100 * show[k] / f.max[k])}%${cls ? ";margin-left:auto" : ""}"></i></div><div class="pips" aria-label="Energy ${en[k]} of 3">${[0, 1, 2].map(i => `<i${i < en[k] ? ' class="on"' : ""}></i>`).join("")}</div>${st1[k] ? `<p class="small state">${st1[k]}</p>` : ""}</div>`;
  let t, b;
  if (f.step === 3) {
    const n = esc(f.them.n), who = duel ? esc(duel.name) : "", j = { 0: "Your team and box are full, so it wandered off.", 1: `${n} joined your team!`, 2: `${n} went to your box.`, 3: `${n} is looking at you. Ask it along?`, 4: `${n} slipped back into the brush.` };
    t = f.lost ? `${esc(f.who)} has gone. Nobody won.` : f.npc ? (f.won ? `You beat ${who}!` : `${who} won this one.`) : f.won ? "You win!" : f.wild ? "It got away this time." : "Good fight. They won this one.";
    b = `<p>${f.lost ? "" : f.wild && !f.npc && f.won ? j[f.joined] + " " : ""}${f.xp ? "+" + f.xp + " XP" : ""}${f.ranked && !f.lost && f.rank ? `, rank ${f.rank < 0 ? "" : "+"}${f.rank}` : ""}</p>${f.joined === 3 && f.won && f.wild && !f.npc ? `<div class="row"><button data-act="keep" data-i="0">Let it go</button><button class="main" data-act="keep" data-i="1">Ask it along</button></div>` : `<button class="main" data-act="fclose">Done</button>`}`;
  } else {
    t = f.step === 2 ? (fx.turn === f.turn && fx.say) || "&nbsp;" : f.step === 1 ? `Waiting for ${esc(f.who)}` : `Round ${f.round}. Pick a move${f.wild ? "" : ", " + Math.max(0, f.left) + " s"}`;
    const d = f.step === 0 ? "" : " disabled";
    if (f.sk) b = `<div class="four">${f.sk.set.map((id, i) => { if (!id) return ""; const q = skills.one(f.me, id), m = q.pw ? beats(q.el, f.them.el) : 0, no = f.en[0] < q.cost || (id === 9 && f.sk.wind); return `<button class="el-${EL[q.el]}" data-act="move" data-i="${16 + id}"${d || (no ? " disabled" : "")}>${q.n}<span>${id === 9 && f.sk.wind ? "Used" : nrg(q.cost)}${m > 0 ? ", strong" : m < 0 ? ", weak" : ""}</span></button>`; }).join("")}</div><button class="guard" data-act="move" data-i="${16 + 15}"${d}>Guard<span>Blocks, and builds energy</span></button>`;
    else b = `<div class="row moves"><button data-act="move" data-i="1"${d}>Attack<span>A quick hit</span></button><button data-act="move" data-i="2"${d}>Guard<span>Half damage</span></button><button data-act="move" data-i="3"${d || (f.special ? "" : " disabled")}>Special<span>Uses 2 energy</span></button></div>`;
  }
  return `<div class="head">${side(f.me, 0, "")}${side(f.them, 1, "right")}</div><div class="soil low"><p class="tell" role="status">${t}</p>${b}</div>`;
}
const SKY = { rain: "Rain", snow: "Snow", fog: "Fog", ash: "Ash on the wind" };
function worldPage() {
  const n = [0, 1, 2, 3, 4, 5].filter(i => world.s.lit >> i & 1).length;
  return `<div class="head"><div><h2>${world.s.in ? ROOMS[world.s.in].t : world.s.far === 2 ? "The Other Shore" : S.place ? S.place.name : ""}</h2><p>${SKY[world.weather(landNow())] || ""}</p></div><div class="right"><p>${world.s.far ? "" : shore.c > 8 ? "All seven stones lit" : n === 6 ? "All six stones lit" : n + " of 6 stones lit"}</p><p>${coins(world.s.coins)}</p></div></div>`;
}
let dexSeen = "", dexHtml = "";
function crittersPage() {
  const n = S.team.length;
  let b = "";
  if (seg === "team") { const l = [S.lead, ...S.team]; b = l.map((c, i) => item(c, "critter", i ? "t" + (i - 1) : "lead", i ? "" : " (out with you)")).join("") + `<p class="dim small" style="margin-top:12px">${n < 5 ? "Critters live in the tall brush. Beat one and you can ask it along." : "Your team is full. New ones go to the box."}</p>`; }
  if (seg === "box") { const l = eng.json("box_json"); b = l.map((c, i) => item(c, "critter", "b" + i)).join("") || `<p style="padding:20px 0">Your box is empty. It fills up when your team is full, or when you put someone in it.</p>`; }
  if (seg === "dex") {
    const k = S.caught + "," + S.seen;
    if (k !== dexSeen) { dexSeen = k; dexHtml = eng.json("dex_json").map((e, i) => e ? `<div><img class="pic" alt="" src="${pic(i, 3, e.got ? 0 : 1)}"><br>${esc(e.n)}</div>` : `<div><span class="none">?</span></div>`).join(""); }
    b = `<p class="dim" style="margin-top:14px">${S.caught} caught and ${S.seen} met, out of ${S.all}</p><div class="dex">${dexHtml}</div>`;
  }
  return `<div class="page"><h1>Critters</h1><div class="seg" role="tablist">${[["team", "Team"], ["box", "Box" + (S.box ? " " + S.box : "")], ["dex", "Dex"]].map(([k, t]) => `<button role="tab" aria-selected="${seg === k}" data-act="seg" data-i="${k}">${t}</button>`).join("")}</div>${b}</div>`;
}
const lookPics = {}, lookPic = (i, fit) => lookPics[i + (fit || "")] ??= person(dressed(LOOKS[i], fit), "down", 0).toDataURL();
const ago = s => s < 90 ? "just now" : s < 5400 ? Math.round(s / 60) + " min ago" : s < 172800 ? Math.round(s / 3600) + " h ago" : Math.round(s / 86400) + " days ago";
const status = f => f.on ? `<span class="dot on"></span>Online` : `<span class="dot"></span>${f.heard ? "Last seen " + ago(f.ago / 1000) : "Not seen yet"}`;
const lineSay = () => line.state === "off" ? "Can't reach the internet right now." : line.state === "locked" ? "The server didn't accept this app. Unlock it again in More." : "";
function friendsPage() {
  const f = S.friends[friend];
  if (f) {
    const l = eng.json("chat_json", friend), can = f.on && f.can === 1 && !f.busy, when = t => new Date(Date.UTC(2026, 0, 1) + t * 1000).toLocaleString([], { weekday: "short", hour: "numeric", minute: "2-digit", timeZone: "UTC" });
    return `<div class="page talk"><button class="back" data-act="friend" data-i="-1">All friends</button><div class="row" style="align-items:center">${f.c ? img(f.c).replace('class="pic"', 'class="pic" style="flex:none"') : ""}<div><h1>${esc(f.n)}</h1><p>${status(f)}</p>${f.c ? `<p class="dim small">With ${esc(f.c.n)}, level ${f.c.lv}</p>` : ""}</div></div>
    ${f.raid && !LATE.has(f.raid) ? `<button class="main" data-act="raidjoin" data-i="${f.i}" style="margin-top:12px;width:100%">Join ${esc(f.n)}'s boss raid</button>` : ""}
    ${myMove(f) ? `<button class="main" data-act="mymove" style="margin-top:12px;width:100%">Your move at ${DUELS[myMove(f)[0]].n.toLowerCase()}</button>` : ""}
    ${callFrom(f) ? `<button class="main" data-act="sitdown" data-i="${f.i}" style="margin-top:12px;width:100%">Join ${esc(f.n)}'s table: ${TABLES[callFrom(f).g].toLowerCase().replace("texas hold'em", "poker")}</button>` : ""}
    <div class="row" style="margin-top:12px"><button class="main" data-act="battle"${can ? "" : " disabled"}>Battle</button>${f.mine ? `<button data-act="send"${can ? "" : " disabled"}>Send a critter</button>` : `<button data-act="trade"${can && S.team.length ? "" : " disabled"}>Trade or gift</button>`}</div>
    ${f.dev === "phone" ? `<button data-act="visit" style="margin-top:8px;width:100%"${line.ticket ? "" : " disabled"}>Visit ${f.mine ? "its" : "their"} camp</button>` : ""}
    ${f.mine ? `<p class="small" style="margin-top:8px">Your own ${f.dev}. You share one Dex, and critters can travel between you. <button class="quiet" data-act="own" data-i="0" style="padding:0;min-height:0;font-size:inherit">Not mine</button></p>` : f.dev !== "phone" && !S.friends.some(q => q.mine) ? `<button data-act="own" data-i="1" style="margin-top:8px;width:100%">This is my own ${f.heard ? f.dev : "watch or CYD"}</button>` : ""}
    ${f.busy ? `<p class="small" style="margin-top:8px">A trade is still finishing. It completes when you're both online.</p>` : !f.on ? `<p class="small dim" style="margin-top:8px">${f.mine ? f.dev === "CYD" ? "To send a critter, open Settings, then MORE, then ONLINE on the CYD." : "To send a critter, open Tools, then ONLINE on the watch." : "You can battle and trade when they're online too. Messages wait for them."}</p>` : ""}
    <div class="log">${l.map(m => `<p${m.me ? ' class="me"' : ""}>${esc(m.t)}<span>${m.wait ? "Sending" : when(m.at)}</span></p>`).join("")}</div><button class="quiet" data-act="unfriend" style="margin-top:14px">Remove this friend</button></div>`;
  }
  const h = S.code ? Math.max(1, Math.round(S.codeLeft / 3600)) : 0;
  return `<div class="page"><h1>Friends</h1>${lineSay() ? `<p style="margin-bottom:8px">${lineSay()}</p>` : ""}${S.friends.map(f => `<button class="item" data-act="friend" data-i="${f.i}">${f.c ? img(f.c) : ""}<span class="grow"><b>${esc(f.n)}</b>${status(f)}${f.mine ? ", your " + f.dev : ""}</span>${f.unread ? `<span class="count" aria-label="${f.unread} new messages">${f.unread}</span>` : ""}</button>`).join("") || `<p>Link up with someone who has the app, a watch or a CYD, then you can chat, battle and trade from anywhere.</p>`}
  ${S.friends.length && bell.can && !bell.on && !bell.no && !keep.get("clBellNo") ? `<h2>Don't miss them</h2>${bellSwitch()}<button class="quiet" data-act="bellhide" style="padding-left:0">No thanks</button>` : ""}
  ${callable().length ? `<h2>Boss raid</h2><p>Find a boss and fight it with up to three friends who have the phone app, wherever they are.</p><button data-act="raid" class="main" style="margin-top:8px;width:100%">Find a boss</button>` : ""}
  ${world ? `<h2>The Friends' Cup</h2><p>${cupLine()}</p><button data-act="cup" class="main" style="margin-top:8px;width:100%">${cup.in ? "See how it's going" : "Look at the cup"}</button>` : ""}
  <h2>Add a friend</h2>${S.code ? `<p>Give this code to one friend. It works once, for ${h} more ${h === 1 ? "hour" : "hours"}.</p><p class="code" style="margin:6px 0 10px">${S.code}</p><div class="row">${navigator.share ? `<button data-act="share">Send it</button>` : `<button data-act="copy" data-i="${S.code}">Copy it</button>`}<button data-act="newcode">Make a new one</button></div>` : `<button data-act="makecode" style="width:100%">Make a code for a friend</button>`}
  <form id="linkForm" style="margin-top:18px"><label for="linkIn">Or type a friend's code</label><div class="row" style="margin-top:6px"><input id="linkIn" autocapitalize="characters" autocomplete="off" spellcheck="false" maxlength="14" placeholder="BCD-FGH-JKL" style="flex:2"><button class="main">Link</button></div></form>
  <p class="small" role="status" style="margin-top:8px;min-height:22px">${esc(note)}</p>
  <p class="dim small">On a watch, codes are in Tools, then ONLINE, then LINK. On a CYD, they're in Settings, MORE, ONLINE, then LINK.</p>
  ${S.friends.some(f => f.mine) ? "" : `<h2>Your own watch or CYD</h2><p>Link it with a code, the same way as a friend, and say it's yours. Your critters can travel between the two, and you share one Dex.</p>`}</div>`;
}
function morePage() {
  const at = +keep.get("clBackupAt");
  return `<div class="page"><h1>More</h1>
  <label for="nameIn">Your name</label><div class="row" style="margin-top:6px"><input id="nameIn" maxlength="10" autocomplete="off" value="${esc(S.name)}" style="flex:2"><button data-act="name">Save</button></div>
  <h2>Backup code</h2><p>If you change or lose this phone, this code brings everything back. Write it down, and don't share it.</p>
  ${ask === "code" ? `<p class="code" style="margin:8px 0">${backup.code()}</p>` : ""}
  <div class="row" style="margin-top:8px">${ask === "code" ? `<button data-act="copy" data-i="${backup.code()}">Copy it</button>` : `<button data-act="showcode">Show my code</button>`}<button data-act="backup">Back up now</button></div>
  <p class="small dim" role="status" style="margin-top:8px">${note ? esc(note) : at ? "Last backup " + ago((Date.now() - at) / 1000) + ". It also happens by itself." : "Not backed up yet."}</p>
  <h2>Your look</h2><div class="looks">${LOOKS.map((l, i) => `<button data-act="wear" data-i="${i}" aria-pressed="${world.s.look === i}" aria-label="Look ${i + 1}"><img alt="" src="${lookPic(i)}"></button>`).join("")}</div>
  ${world.s.fits.length ? `<div class="looks fits">${[null, ...world.s.fits].map(f => `<button data-act="dress" data-i="${f || ""}" aria-pressed="${world.s.fit === f}"><img alt="" src="${lookPic(world.s.look, f)}">${f ? OUTFITS[f].n : "My own"}</button>`).join("")}</div>` : `<p class="small dim" style="margin-top:8px">Some of the people you help will give you clothes.</p>`}
  ${world ? betSwitch() : ""}
  <h2>Sound</h2>${[["clMusic", "Music", 2], ["clNoise", "Sounds", 2]].map(([k, t, d]) => `<div class="row" style="align-items:center;margin-top:8px" role="group" aria-label="${t}"><span style="flex:1.2">${t}</span>${["Off", "Low", "On"].map((n, i) => `<button data-act="loud" data-i="${k},${i}" class="${lvl(k, d) === i ? "main" : ""}" aria-pressed="${lvl(k, d) === i}" aria-label="${t} ${n}">${n}</button>`).join("")}</div>`).join("")}
  <p class="small dim" style="margin-top:8px">${apple ? "Hear nothing? Turn off silent mode on your iPhone, then turn the volume up." : "Hear nothing? Turn up your phone's media volume."}</p>
  <h2>Notifications</h2>${bellSwitch()}
  <h2>Record</h2><p>${S.wins} won and ${S.losses} lost against friends. ${S.tier[0] + S.tier.slice(1).toLowerCase()} rank, ${S.rank} points.</p>
  ${installer ? `<button class="main" data-act="install" style="margin-top:20px;width:100%">Add to Home Screen</button>` : ""}
  <p class="dim small" style="margin-top:28px">App ID ${S.id}<br>Version 26.12.29 (1b32)<br>Critterlink for watches and the CYD: <a href="../" target="_blank" rel="noopener" style="color:inherit">install page</a></p>
  <button class="quiet" data-act="restoreOn" style="padding-left:0">Bring back critters from a backup code</button></div>`;
}

// ---- things that come up over the page ----
const sheet = (t, b) => `<div><h2 id="overTitle">${t}</h2>${b}</div>`;
function overlay() {
  const w = S.with;
  if (picker) return sheet(picker.title, `<div>${picker.lead ? item(S.lead, "pick", -1) : ""}${S.team.map((c, i) => item(c, "pick", i)).join("")}</div><button class="quiet" data-act="unpick">Back</button>`);
  if (w && !S.fight) {
    const n = esc(w.n), no = t => `<button data-act="no">${t}</button>`;
    if (S.withMine && w.gift && w.stage !== 8) return sheet(w.maker ? `${esc(w.mine.n)} is on the way` : `${esc(w.theirs.n)} is coming over`, `<div class="swap"><div>${img(w.maker ? w.mine : w.theirs)}</div></div><p>${w.maker ? `To your ${S.friends[w.i].dev}. Keep it online.` : `From your ${S.friends[w.i].dev}.`}</p>${w.stage === 1 ? no("Stop") : ""}`);
    if (w.stage === 1) return sheet(w.gift ? `Offering ${n} a gift` : w.trade ? `Offering ${n} a trade` : `Asking ${n} to battle`, `<div class="swap"><div>${img(w.mine)}<br>${esc(w.mine.n)}</div></div><p>Waiting for their answer.</p>${no("Never mind")}`);
    if (w.stage === 2) return sheet(`${n} wants to battle`, `<div class="swap"><div>${img(w.theirs)}<br>${esc(w.theirs.n)}<br>${kind(w.theirs)}</div></div><button class="main" data-act="accept">Fight</button>${no("Not now")}`);
    if (w.stage === 3) return sheet("Getting ready", `<p>Waiting for ${n}.</p>${no("Leave")}`);
    if (w.stage === 4) return w.gift ? sheet(`${n} has a gift for you`, `<div class="swap"><div>${img(w.theirs)}<br>${esc(w.theirs.n)}<br>${kind(w.theirs)}</div></div><button class="main" data-act="yes">Keep it</button>${no("No thanks")}`)
      : sheet(`${n} offers you ${esc(w.theirs.n)}`, `<div class="swap"><div>${img(w.theirs)}<br>${kind(w.theirs)}</div></div><p>Who would you give for it?</p><div>${S.team.map((c, i) => item(c, "give", i)).join("")}</div>${no("No thanks")}`);
    if (w.stage === 5) return sheet(`Trade with ${n}?`, `<div class="swap"><div>You give<br>${img(w.mine)}<br>${esc(w.mine.n)}<br>${kind(w.mine)}</div><div>You get<br>${img(w.theirs)}<br>${esc(w.theirs.n)}<br>${kind(w.theirs)}</div></div><button class="main" data-act="yes">Trade</button>${no("Keep mine")}`);
    if (w.stage === 6) return sheet("Offer sent", `<p>Waiting for ${n} to agree.</p>${no("Cancel")}`);
    if (w.stage === 7) return sheet(w.gift ? "Passing it over" : "Swapping", `<p>One moment. If someone's signal drops, it finishes later by itself.</p>`);
    if (w.stage === 8) return sheet(esc(w.say[0]), `${w.ok && w.theirs && !(w.gift && w.maker) ? `<div class="swap"><div>${img(w.theirs)}</div></div>` : ""}${w.say[1] ? `<p>${esc(w.say[1])}</p>` : ""}${S.withMine && w.ok && w.gift && !w.maker && S.team.some(c => c.d === w.theirs.d) ? `<button class="main" data-act="takeout" data-i="${w.theirs.d}">Take it out with you</button><button data-act="yes">Later</button>` : `<button class="main" data-act="yes">OK</button>`}`);
  }
  if (S.askOwn !== undefined) return sheet(`Is ${esc(S.askName)} your own device?`, `<p>Then critters can travel between the two, and you share one Dex.</p><p class="small">It asks you the same thing about this phone.</p><button class="main" data-act="ownnew" data-i="1">Yes, it's mine</button><button data-act="ownnew" data-i="0">No, a friend's</button>`);
  if (S.link === 6) return sheet(`${esc(S.linkName)} typed your code`, `<p>Is that who you gave it to? You'll be able to chat, battle and trade.</p><button class="main" data-act="linkyes">Yes, link us</button><button data-act="linkno">No</button>`);
  if (S.link === 2) return sheet(`This is ${esc(S.linkName)}'s code`, `<p>Link with them? They get asked too.</p><button class="main" data-act="linkyes">Link</button><button data-act="linkno">Cancel</button>`);
  if (ask && ask.cup) return cupPage();
  if (ask && ask.atk) return attackPage();
  if (ask && ask.rose) return rosePage();
  if (ask && ask.bag) return bagPage();
  if (ask && ask.shop) return shopPage();
  if (ask && ask.log) return logPage();
  if (ask && ask.gift) return giftPage();
  if (ask && ask.mail) return mailPage();
  if (ask && ask.place) return placePage();
  if (talk) return sheet(talk.name, `${talk.pic ? `<div class="swap"><div>${talk.pic}</div></div>` : ""}<p class="said">${talk.say}</p>${talk.got ? gotRow(talk.got) : ""}${talk.map ? `<canvas class="chart" id="chart" role="img" aria-label="Map of the Reach"></canvas>` : ""}${(talk.map || talk.two) && talk.more ? `<div class="two">` : ""}${(talk.more || []).map(([t, , main], i) => `<button${main ? ` class="main"` : ""} data-act="talkmore" data-i="${i}">${t}</button>`).join("")}${(talk.map || talk.two) && talk.more ? "</div>" : ""}${talk.yes ? `<button class="main" data-act="talkyes">${talk.yes}</button><button data-act="talkno">${talk.no}</button>` : talk.only ? "" : `<button class="${talk.more?.length ? "quiet" : "main"}" data-act="talkno">${talk.no}</button>`}`);
  if (ask && ask.give !== undefined) { const c = S.team[ask.give]; return sheet(`Offer ${esc(c.n)}`, `<div class="swap"><div>${img(c)}<br>${kind(c)}</div></div><button class="main" data-act="offer" data-i="0">Trade for one of theirs</button><button data-act="offer" data-i="1">Give as a gift</button><button class="quiet" data-act="close">Back</button>`); }
  if (ask && ask.c && ask.nick) return sheet("A nickname", `<div class="swap"><div>${img(ask.c)}<br>${esc(ask.c.n)}</div></div><div><label for="nickIn">What do you call this one?</label><input id="nickIn" maxlength="14" autocomplete="off" autocapitalize="words" value="${esc(nick(ask.c))}" style="width:100%"></div><button class="main" data-act="nickset">Save</button><button class="quiet" data-act="nickback">Never mind</button>`);
  if (ask && ask.c) {
    const c = ask.c, k = ask.k, i = +k.slice(1), max = Math.max(c.hp || 0, c.atk || 0, c.def || 0, c.spd || 0, 60);
    let b = "";
    if (k[0] === "t") b = `<button class="main" data-act="lead" data-i="${i}">Take out with you</button><button data-act="tobox" data-i="${i}">Put in the box</button>`;
    if (k[0] === "b") b = `<div><p>Lives in ${lives(c.d) ? WHERE[lives(c.d)].toLowerCase() : "the box: your rooms are full"}</p><div class="row" style="margin-top:8px">${[["home", "House"], ["den", "Critter room"], ["yard", "Yard"]].map(([id, t]) => `<button data-act="livein" data-i="${id}" aria-pressed="${lives(c.d) === id}"${lives(c.d) === id ? " disabled" : ""}>${t}</button>`).join("")}</div></div>` + `<button class="main" data-act="toteam" data-i="${i}"${S.team.length >= 5 ? " disabled" : ""}>${S.team.length >= 5 ? "Your team is full" : "Bring to the team"}</button>${ask.sure ? `<button data-act="letgo" data-i="${i}">Yes, let ${esc(c.n)} go for good</button>` : `<button class="quiet" data-act="sure">Let it go</button>`}`;
    return sheet(esc(c.n), `<div class="swap"><div>${img(c)}<br>${STAGE[c.st] || "Adult"}, ${kind(c).toLowerCase()}<br>“${esc(nick(c))}” <button class="quiet" data-act="renick" style="padding:0 6px;min-height:36px">Change</button></div></div>${c.hp ? `<div class="meters">${meter("Health", 100 * c.hp / max, "green")}${meter("Attack", 100 * c.atk / max, "ember")}${meter("Guard", 100 * c.def / max, "tide")}${meter("Speed", 100 * c.spd / max, "gold")}</div>` : ""}${world && c.d && k !== "dex" ? `<div><h2>Attacks</h2><p>${skills.of(c).m.map(id => esc(skills.one(c, id).n)).join(", ")}</p><button data-act="attacks" data-i="${c.d}" style="margin-top:8px;width:100%">Choose its attacks</button></div>` : ""}${b}<button class="quiet" data-act="close">Close</button>`);
  }
  return "";
}

// ---- drawing pages: only what changed, and never under a finger ----
// ---- sound: which tune goes with what's on the screen ----
const LOUD = [0, .3, .65], lvl = (k, d) => { const v = keep.get(k); return v === null ? d : +v; };
const snd = new Sound({ music: LOUD[lvl("clMusic", 2)], noise: LOUD[lvl("clNoise", 2)] / .65 * .8 });
const TUNES = ["meadow", "lake", "ember", "woods", "city", "deep"];
let heard = { with: 0, unread: 0, link: 0 };
function tune(m) {
  if (m === "install" || m === "lock" || m === "egg" || !world) return "egg";
  if (m === "wild") return "battle";
  if (m === "raid") return raids.prize ? null : "keeper";
  if (m === "hall") return "deep";
  if (m === "fight") return S.fight.step === 3 ? null : duel && (duel.rival || duel.cup || duel.story && duel.id !== "stone") ? "rival" : duel && duel.story ? "keeper" : duel && duel.keeper !== undefined ? "keeper" : "battle";
  if (world.s.in) return OWN.includes(world.s.in) && world.s.home.tune || "village";
  if (world.s.far) return world.s.far === 2 ? "shore" : "far";
  return Math.hypot(world.s.x - 60, world.s.y - 50) < 11 ? S.event === 3 ? "party" : S.event === 4 || (vale && vale.c === 4) ? "slow" : "village" : TUNES[S.place ? S.place.biome : 0];
}
function listen(m) {  // after every look at the game
  snd.night = !!S.night;
  snd.rain(m === "world" && world && world.weather(landNow()) === "rain");
  if (!$("wipe")) snd.want = tune(m);
  const w = S.with ? S.with.stage : 0;
  if (w !== heard.with) { if (w === 2 || w === 4) snd.fx("meet"); if (w === 8) snd.fx(S.with.ok ? "join" : "no"); heard.with = w; }
  if (S.unread > heard.unread) snd.fx("msg");
  heard.unread = S.unread;
  if (S.link !== heard.link) { if (S.link === 6 || S.link === 2) snd.fx("msg"); heard.link = S.link; }
  for (const n of S.news) snd.fx(/evolved/.test(n) ? "evolve" : /is now level/.test(n) ? "level" : /Somewhere new|linked!|new find/.test(n) ? "join" : "");
}
setInterval(() => snd.beat(), 120);
for (const k of ["pointerdown", "pointerup", "keydown"]) document.addEventListener(k, () => snd.tap(), true);
const ICON = { world: "M3 5h6v2h6V5h6v14h-6v-2H9v2H3zM5 7v10h2V7zM11 9v6h2V9zM17 7v10h2V7z", home: "M4 11h2V9h2V7h2V5h4v2h2v2h2v2h2v9h-7v-6h-2v6H4z", critters: "M9 11h6v2h2v2h1v4h-3v1H9v-1H6v-4h1v-2h2zM4 9h3v4H4zM17 9h3v4h-3zM8 4h3v5H8zM13 4h3v5h-3z", friends: "M6 5h5v5H6zM14 7h4v4h-4zM4 12h9v7H4zM14 13h6v6h-6z", more: "M4 5h16v3H4zM4 11h16v3H4zM4 17h16v3H4z" };
let last = {}, held = false, holdTimer = 0;
function put(el, k, html) { if (last[k] === html) return false; last[k] = html; const f = el.contains(document.activeElement) ? document.activeElement : null, key = f && f.dataset.act ? `[data-act="${f.dataset.act}"]${f.dataset.i !== undefined ? `[data-i="${f.dataset.i}"]` : ""}` : null; el.innerHTML = html; if (key) el.querySelector(key)?.focus({ preventScroll: true }); return true; }
function mode() { return !S ? "" : apple && !installed && !keep.get("clHere") && S.egg && !S.taps ? "install" : restoring || !line.ticket ? "lock" : S.egg ? "egg" : S.fight ? "fight" : raids && raids.r ? (raids.fight ? "raid" : "hall") : S.wild ? "wild" : tab; }
let pageKey = "";
function render() {
  S = eng.state(); if (world && S.fight && skills.arm(S.fight, x)) S = eng.state();
  S.news.forEach(n => { const f = tab === "friends" && !S.fight && S.friends[friend]; if (!f || !n.startsWith(f.n + ": ")) toast(n); });
  if (saves.failed && !render.told) { render.told = true; toast("This phone couldn't save. Free up some space, or you may lose progress."); }
  if (friend >= 0 && !S.friends[friend]) friend = -1;
  if (world) { const on = S.friends.filter(f => f.on), k = on.map(f => f.i + (f.c ? "," + f.c.skin + f.c.st : "")).join(); if (k !== render.on) { render.on = k; world.setFriends(on.map(f => ({ friend: f.i, name: f.n, c: f.c }))); } }
  if (games && games.on && (S.fight || (raids && raids.r) || S.egg || mode() === "lock")) { if (odds && odds.on) odds.hide(); games.close(); }  // a friend's battle has begun
  const m = mode(), key = m + seg + friend;
  listen(m);
  if (m === "fight" && S.fight.step === 3 && !fx.done) { fx.done = true; if (!S.fight.lost) snd.fx(S.fight.won ? "win" : "lose"); }
  if (m !== "fight") fx.done = false;
  if (held) return;
  const typing = document.activeElement?.tagName === "INPUT" && view.contains(document.activeElement) && key === pageKey;
  view.className = ["install", "lock", "egg", "home", "fight", "raid", "wild", "world"].includes(m) ? "scene" : "";
  if (!typing) {
    const page = view.querySelector(".page"), top = key === pageKey && page ? page.scrollTop : 0, log = view.querySelector(".log"), low = !log || log.scrollHeight - log.scrollTop - log.clientHeight < 60 || key !== pageKey;
    if (put(view, "view", { install: installPage, lock: lockPage, egg: eggPage, home: homePage, wild: wildPage, world: worldPage, fight: fightPage, raid: raidPage, hall: hallPage, critters: crittersPage, friends: friendsPage, more: morePage }[m]())) {
      if (top && view.querySelector(".page")) view.querySelector(".page").scrollTop = top;
      const l = view.querySelector(".log"); if (l && low) l.scrollTop = l.scrollHeight;
    }
  }
  pageKey = key;
  if (m === "friends" && friend >= 0 && S.friends[friend].unread && !document.hidden) x.chat_read(friend);
  $("chatbar").hidden = !(m === "friends" && friend >= 0);
  $("deck").hidden = $("world").hidden = m !== "world";
  if (m !== "world") pad(null);
  const bar = ["world", "home", "critters", "friends", "more"].includes(m);
  tabs.hidden = !bar;
  tabs.style.background = m === "home" ? "none" : "";
  if (bar) put(tabs, "tabs", [["world", "World"], ["home", "Care"], ["critters", "Critters"], ["friends", "Friends"], ["more", "More"]].map(([k, t]) => `<button data-act="tab" data-i="${k}"${m === k ? ' aria-current="page"' : ""}><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" shape-rendering="crispEdges"><path d="${ICON[k]}"/></svg>${t}${k === "friends" && S.unread ? `<span class="count">${S.unread}</span>` : ""}</button>`).join(""));
  const o = m === "install" || m === "lock" || m === "egg" ? "" : overlay(), was = over.hidden;
  put(over, "over", o);
  over.hidden = !o;
  if (was && o) (over.querySelector(".main") || over.querySelector("button"))?.focus({ preventScroll: true });
  view.inert = tabs.inert = $("deck").inert = !!o;
  if (o) pad(null);
  if ($("chart") && !$("chart").dataset.done) { $("chart").dataset.done = 1; world.chart($("chart")); }
}
let toasts = [], toastOn = 0;
function toast(t) { toasts.push(t); if (!toastOn) nextToast(); }
function nextToast() { const t = toasts.shift(), el = $("toast"); clearTimeout(toastOn); if (!t) { toastOn = 0; el.className = ""; return; } el.textContent = t; el.className = "on"; toastOn = setTimeout(nextToast, toasts.length ? 1400 : 2600); }

// ---- New Year's Eve ----
let fizzSaid = 0, counted = 0, bangAt = 0;
const sparks = () => S.event !== 3 ? 0 : S.ny && S.min < 15 ? 5 : S.mid && S.mid < 60 ? 1 : S.min > 1050 || S.min < 360 ? 3 : 2;  // how many go up at once: hush before midnight, and then everything
function partyBeat() {
  let el = $("count"); const m = mode(), show = S.event === 3 && S.mid > 0 && !S.egg && m === "world" && !talk && !ask;
  if (!el) { el = document.createElement("div"); el.id = "count"; $("app").append(el); }
  if (show) el.style.top = $("world").clientHeight - 40 + "px";
  const last = show && S.mid <= 10, now2 = S.ny && S.min === 0 && S.event === 3 && counted && ["world", "home"].includes(m);  // (saw the last ten seconds, and stayed)
  el.hidden = !show && !now2; el.className = last || now2 ? "big" : ""; if (el.className) el.style.top = "";
  const txt = now2 ? String(S.ny) : last ? String(S.mid) : show ? `Midnight in ${clock(S.mid)}` : "";
  if (el.textContent !== txt) { el.textContent = txt; if (last) { snd.fx("tap"); counted = 1; } if (now2) snd.fx("win"); }
  if (S.ny && world && world.s.ny !== S.ny && !now2 && ["world", "home"].includes(m) && !talk && !ask && !picker && !S.with && !(games && games.on) && !(world.fish) && !$("wipe")) {
    world.s.ny = S.ny; const g = { honeycake: 3, ...(world.s.fits.includes("party") ? {} : { outfit: "party" }) }; gain(g); world.s.coins = Math.min(99999, world.s.coins + 50); keepWorld(); snd.fx("win");
    talk = { name: `Happy New Year ${S.ny}!`, say: "Everyone in the village sends their best. Fizz sends a hat, and 50 coins.", got: g, no: "Thank you" }; render();
  }
}

// ---- a boss raid with friends ----
const raidLook = { key: "", v: null };
function hallView() {  // the boss for this party, and everyone in it
  const r = raids.r, p = [[r.seat, S.name || "You", r.c], ...raids.here.filter(o => o.s !== r.seat).map(o => [o.s, o.n, o.c])], key = JSON.stringify([r.run.b, p]);
  if (key === raidLook.key) return raidLook.v;
  const one = m => raids.see({ d: 1, b: r.run.b, p: [m], h: "" }, 0), who = p.map(m => ({ s: m[0], n: m[1], raw: m, v: one(m) })).filter(m => m.v).sort((a, b) => a.s - b.s).slice(0, 4);
  raidLook.key = key; const all = who.length && raids.see({ d: 1, b: r.run.b, p: who.map(m => m.raw), h: "" }, 0);
  return raidLook.v = { boss: all ? all.boss : null, who: who.map(m => ({ s: m.s, n: m.n, c: m.v.party[0] })) };
}
const callable = () => S.friends.filter(f => f.dev === "phone");
function hallPage() {
  const r = raids.r, v = hallView(), b = v.boss, off = raids.bad > 2, inn = new Set(v.who.map(m => m.n)), rest = r.host ? callable().filter(f => !inn.has(f.n)) : [];
  if (!b) return `<div class="page"><h1>Boss raid</h1><p>One moment.</p><button data-act="raidleave" style="margin-top:14px">Leave</button></div>`;
  return `<div class="page hall"><div class="boss"><img alt="" src="${pic(b.skin, 3)}"><div><h1>${esc(b.n)}</h1><p>Level ${b.lv} boss, <span class="${EL[b.el]}">${EL[b.el]}</span></p><p class="small dim">Beat it together and everyone gets one of its kind, and XP.</p></div></div>
  <h2>In the party</h2>${v.who.map(m => `<div class="item">${img(m.c)}<span class="grow"><b>${m.s === r.seat ? "You" : esc(m.n)}</b>${esc(m.c.n)}, level ${m.c.lv}</span></div>`).join("")}
  <p role="status" style="margin-top:10px">${off ? "Can't reach the internet right now. Still trying." : r.host ? r.want ? "Here we go." : v.who.length < 2 ? "Waiting for a friend to join." : v.who.length < 4 ? "Ready when you are. There's room for more." : "That's a full party." : `Waiting for ${esc(r.by || "your friend")} to start.`}</p>
  ${r.host ? `<button class="main" data-act="raidgo" style="margin-top:10px;width:100%"${v.who.length < 2 || r.want ? " disabled" : ""}>Fight the boss</button>` : ""}
  ${rest.length ? `<h2>Called</h2>${rest.map(f => `<p>${esc(f.n)}: ${f.on ? "asked to join" : "not in the app right now"}</p>`).join("")}${navigator.share ? `<button data-act="raidtext" style="margin-top:10px;width:100%">Text them</button>` : `<p class="small dim">Let them know, and they'll be asked as soon as they open the app.</p>`}` : ""}
  <button class="quiet" data-act="raidleave" style="margin-top:14px">${r.host ? "Call it off" : "Leave"}</button></div>`;
}
const rx = { k: -1, i: 0, cue: "", hp: null, say: "", end: false };
function raidPage() {
  const v = raids.show ? raids.show.v : raids.view, p = raids.prize;
  if (!v) return "";
  const n = v.party.length, hp = rx.hp && raids.show ? rx.hp : raids.view.hp, max = v.max, me = raids.me, busy = !!raids.show, mine = raids.picked(me), en = raids.view.en, run = raids.r.run;
  const bar = (i, cls = "") => `<div class="bar ${cls}" style="--c:var(--${hp[i] * 4 < max[i] ? "bad" : "green"})" role="meter" aria-label="${esc(i === n ? v.boss.n : run.p[i][1])}'s health" aria-valuenow="${hp[i]}" aria-valuemin="0" aria-valuemax="${max[i]}"><i style="width:${Math.round(100 * hp[i] / max[i])}%"></i></div>`;
  const pips = i => `<div class="pips" aria-label="Energy ${en[i]} of 3">${[0, 1, 2].map(q => `<i${q < en[i] ? ' class="on"' : ""}></i>`).join("")}</div>`;
  const party = `<div class="party">${v.party.map((c, i) => `<div class="${hp[i] <= 0 ? "out" : ""}${i === me ? " me" : ""}"><b>${i === me ? "You" : esc(run.p[i][1])}</b>${bar(i)}<span>${hp[i] <= 0 ? "Out" : p || busy ? "&nbsp;" : i !== me && raids.gone(run.p[i][0]) ? "Away" : raids.picked(i) ? "Ready" : "Picking"}</span></div>`).join("")}</div>`;
  let t, b;
  if (p) {
    const what = { 3: `One of its kind joined your team!`, 4: `One of its kind is in your box.`, 5: "Your team and box were full, so yours wandered off.", 1: "" }[p.what] || "";
    t = p.won ? `You beat ${esc(v.boss.n)}!` : `${esc(v.boss.n)} won this time.`;
    b = `<p>${what} ${p.xp ? `+${p.xp} XP.` : ""}</p><button class="main" data-act="raiddone">Done</button>`;
  } else {
    const out = raids.view.hp[me] <= 0, stomp = (raids.view.round + 1) % 4 === 0, wait = run.p.filter((m, i) => raids.view.hp[i] > 0 && !raids.picked(i) && !raids.gone(m[0])).map(m => esc(m[1]));
    t = busy ? rx.say || "" : out ? "You're out. The others are still fighting." : mine ? wait.length ? `Waiting for ${wait.slice(0, 2).join(" and ")}` : "Here it comes" : `${stomp ? "It's about to stomp on everyone!" : `Round ${raids.view.round + 1}. Pick a move`} ${raids.left} s`;
    const d = busy || mine || out ? " disabled" : "";
    if (raids.view.sk) { const s = raids.view.sk[me], c = raids.view.party[me]; b = `<div class="four">${s.set.map(id => { if (!id) return ""; const q = skills.one(c, id), m = q.pw ? beats(q.el, v.boss.el) : 0, on = raids.r.mv && raids.r.mv[0] === raids.shown && raids.r.mv[1] === id; return `<button class="el-${EL[q.el]}${on && mine ? " picked" : ""}" data-act="rmove" data-i="${id}"${d || (raids.can(id) ? "" : " disabled")}>${q.n}<span>${id === 9 && s.wind ? "Used" : nrg(q.cost)}${m > 0 ? ", strong" : m < 0 ? ", weak" : ""}</span></button>`; }).join("")}</div><button class="guard" data-act="rmove" data-i="15"${d}>Guard<span>Blocks, and builds energy</span></button>`; }
    else b = `<div class="row moves"><button data-act="rmove" data-i="1"${d}>Attack<span>A quick hit</span></button><button data-act="rmove" data-i="2"${d}>Guard<span>Half damage</span></button><button data-act="rmove" data-i="3"${d || (en[me] < 2 ? " disabled" : "")}>Special<span>Uses 2 energy</span></button></div>`;
  }
  const bs = !busy && !p && raids.view.st, on = bs ? [bs.burn && "Burning", bs.soft && "Weakened", bs.weak && "Dimmed", bs.tough && "Your side's in bark"].filter(Boolean).join(", ") : "";
  return `<div class="head bosshead"><div class="wide"><div class="row"><h2>${esc(v.boss.n)}</h2>${p ? "" : `<button class="quiet" data-act="raidleave">Leave</button>`}</div><p>Level ${v.boss.lv} boss <span class="${EL[v.boss.el]}">${EL[v.boss.el]}</span></p>${bar(n)}${pips(n)}${on ? `<p class="small state">${on}</p>` : ""}</div></div><div class="soil low${raids.view.sk ? " tight" : ""}">${party}<div class="tellrow"><p class="tell" role="status">${raids.bad > 2 ? "Reconnecting" : t}</p>${p ? "" : pips(me)}</div>${b}</div>`;
}
const SPOT = [[.13, 14], [.34, 6], [.05, -20], [.27, -26]];
function raidDraw(t, by) {
  raids.tick(eng.now());
  if (!raids.view) return;
  const show = raids.show, v = show ? show.v : raids.view, was = raids.view, n = v.party.length, W = stage.width, dtAll = show ? eng.now() - show.at : 0;
  let a = null, dt = 0, end = false;
  if (show) {
    if (rx.k !== show.k) { rx.k = show.k; rx.cue = ""; rx.say = ""; }
    const i = Math.floor(dtAll / SHOW); dt = dtAll % SHOW;
    if (i < v.acts.length) a = v.acts[i]; else end = true;
    const hp = [...was.hp], landed = a && dt > 330, upto = i + (landed ? 1 : 0);  // everyone's health, as far as we've got
    v.acts.slice(0, upto).forEach(q => { if (q.hp) q.hp.forEach((h, k) => { hp[k] = h; }); else if (q.to < 0) for (let k = 0; k < n; k++) hp[k] = v.hp[k]; else if (q.m !== 2) hp[q.to] = Math.max(0, hp[q.to] - q.dmg); });
    rx.hp = end ? v.hp : hp;
    const cue = show.k + "," + i + (landed ? "b" : "a");
    if (cue !== rx.cue) {
      rx.cue = cue;
      if (a) {
        const c = a.by === n ? v.boss : v.party[a.by], who = a.by === n ? (v.party.some(q => q.n === v.boss.n) ? "The boss" : esc(v.boss.n)) : a.by === raids.me ? esc(c.n) : `${esc(raids.r.run.p[a.by][1])}'s ${esc(c.n)}`, at1 = a.to >= 0 && a.to < n ? (a.to === raids.me ? " at you" : ` at ${esc(raids.r.run.p[a.to][1])}`) : "";
        if (v.sk && (a.id || a.m === 6)) {  // somebody's attack (the boss's own are below)
          const to = a.to >= 0 && a.to < n ? v.party[a.to] : null, them = to && a.to !== a.by ? (a.to === raids.me ? `your ${esc(to.n)}` : `${esc(raids.r.run.p[a.to][1])}'s ${esc(to.n)}`) : "";
          const hurt = ` ${a.dmg} damage${a.f & 2 ? ", a perfect hit" : ""}${a.f & 4 ? ", super strong" : a.f & 8 ? ", not very strong" : ""}.`, heal = a.heal ? ` +${a.heal} health${them ? " for " + them : ""}.` : "";
          if (!landed) snd.fx(a.m === 6 ? "strong" : a.m === 2 || a.m === 5 ? "guard" : a.m === 3 ? "special" : "attack", a.m === 6 ? 0 : a.el);
          else if (a.m !== 2) snd.fx(a.f & 1 ? "miss" : a.m === 5 || a.m === 3 || a.f & 4 ? "strong" : a.f & 8 ? "weak" : "hit");
          rx.say = a.m === 6 ? `The boss is still burning.${landed ? hurt : ""}` : a.m === 2 ? `${who} guards.` : `${who} uses ${skills.one(c, a.id).n}.${!landed ? "" : a.f & 1 ? " It missed!" : a.m === 5 ? heal || (a.id === 9 || c.el === 3 ? " Everyone's at full health." : ` It ${DID[c.el]}`) : hurt + heal}`;
        } else if (!landed) { snd.fx(a.m === 2 ? "guard" : a.m === 3 ? "special" : "attack", c.el); rx.say = a.m === 4 ? `${who} stomps on everyone!` : a.m === 2 ? `${who} guards.` : `${who} ${a.m === 3 ? "goes all out" : "strikes"}${at1}.`; }
        else if (a.m !== 2) { snd.fx(a.f & 1 ? "miss" : a.f & 16 ? "guard" : a.m >= 3 || a.f & 4 ? "strong" : a.f & 8 ? "weak" : "hit"); rx.say += a.f & 1 ? " It missed!" : ` ${a.dmg} damage${a.f & 2 ? ", a perfect hit" : ""}${a.f & 4 ? ", super strong" : a.f & 8 ? ", not very strong" : ""}${a.f & 16 ? ", blocked" : ""}.`; }
      } else if (end && v.over) snd.fx("faint");
      render();
    }
  } else { if (rx.k >= 0 && rx.k !== raids.shown - 1) rx.k = -1; rx.hp = null; }
  const hp = show ? rx.hp : was.hp;
  const one = (c, k, cx, y, size, dir) => {
    let pose = 1, pt = t + k * 900, burst = -1; const mineNow = a && a.by === k, hit = a && dt > 330 && a.m !== 2 && a.m !== 5 && (a.to === k || (a.to < 0 && k < n && was.hp[k] > 0));
    if (mineNow && a.m !== 2 && a.m !== 5 && a.m !== 6) { pose = 4; pt = Math.min(dt, 639); }
    if (hit) { const u = dt - 330; if (a.f & 1) { if (u < 460) { pose = 6; pt = u; } } else if (u < 520) { pose = 5; pt = u; if (a.m === 3 || a.m === 6) burst = a.el ?? (a.by === n ? v.boss : v.party[a.by]).el; } }
    if (a && a.m === 5 && dt < 760 && (a.to === n ? k === a.by : a.to === k || (a.to < 0 && k < n && hp[k] > 0))) burst = v.party[a.by].el;
    if (hp[k] <= 0 && !hit) { pose = 7; pt = rx["down" + k] ? t - rx["down" + k] : (rx["down" + k] = t, 0); if (pt > 2600) return; } else if (hp[k] > 0) rx["down" + k] = 0;
    if (calm.matches && pose === 1) pt = 1500;
    put1(x.draw(c.skin, k === n ? 3 : c.st, pose, pt, size, 0, dir, 0, burst), cx, y);
    if (show && k < n && hp[k] > 0 && v.acts.some((q, i) => q.m === 2 && q.by === k && (i < Math.floor(dtAll / SHOW) || q === a))) { const g = stage.getContext("2d", SOFT); g.save(); g.translate(cx, y); g.scale(.64, .64); shield(g, 0, 0, t, hit && (a.f & 16 || a.to < 0) ? (dt - 330) / 500 : -1, calm.matches); g.restore(); }
  };
  const far = Math.max(-30, 60 - by);  // (little room above the ground: nobody's head goes off the top)
  one(v.boss, n, W * .71, by + 2, Math.max(88, Math.min(136, by - 46)), -1);  // (on a short screen it stays below its own health)
  [2, 3, 1, 0].forEach(k => { if (k < n) one(v.party[k], k, W * SPOT[k][0] + 12, by + Math.max(SPOT[k][1], far), 60, 1); });
}
const PRIZE = 12, ASIDE = new Set(), LATE = new Set(); let peeking = false;
const canRaid = () => { const c = callable(), w = x.raid_rest(); return !c.length ? "A raid takes at least one friend who has the phone app too." : line.state === "off" ? "You need the internet for a raid." : w ? `The next boss turns up in ${w > 60 ? Math.ceil(w / 60) + " minutes" : "a minute"}.` : ""; };
function findBoss() {
  const no = canRaid(); if (no) { say("Boss raid", no); return; }
  if (!x.raid_free() || raids.r) return;
  const go = i => { raids.find(i); talk = null; snd.fx("meet"); };
  if (S.team.length) pickOne("Who fights the boss?", true, go); else go(-1);
}
async function answerCall(i) {  // a friend's found one: look, and ask
  const f = S.friends[i], id = f && f.raid; if (!id || peeking || raids.r) return;
  peeking = true; let v; try { v = await raids.peek(i, id); } finally { peeking = false; }
  if (v === null) { setTimeout(() => ASIDE.delete(id), 4000); return; }
  if (v === "late") { LATE.add(id); return; }
  if (raids.r || !x.raid_free() || talk || ask || picker || S.with) { ASIDE.delete(id); return; }
  const b = raids.see({ d: 1, b: v.b, p: [[0, "", eng.str(x.raid_card(-1))]], h: "" }, 0); if (!b) return;
  const join = k => { raids.join(v, f.n, k); ASIDE.add(id); snd.fx("tap"); };
  snd.fx("meet"); talk = { name: `${esc(f.n)} found a boss!`, pic: img(b.boss), say: `${esc(b.boss.n)}, ${kind(b.boss).toLowerCase()}. Go and fight it together?`, no: "Not now", more: [["Join in", () => { if (S.team.length) pickOne("Who fights the boss?", true, join); else join(-1); }, 1]] };
  render();
}
function raidCalls() {
  if (!raids || raids.r || peeking || talk || ask || picker || S.with || S.fight || S.wild || S.egg || S.link || document.hidden || !line.ticket || (games && games.on) || (world && world.fish)) return;
  const f = S.friends.find(f => f.raid && !ASIDE.has(f.raid) && !LATE.has(f.raid)); if (f) { ASIDE.add(f.raid); answerCall(f.i); }
}
// ---- buzzing for friends while the app's closed ----
const bellSwitch = () => bell.on ? `<p>This phone buzzes when a friend writes, leaves a gift, calls you to a raid or a table, makes a move, or beats you in the cup, and when the cup is decided.</p><div class="row" style="margin-top:8px"><button data-act="belltest">Try it</button><button data-act="belloff">Turn off</button></div>`
  : bell.no ? `<p>Your phone is blocking them. Allow notifications for Critterlink in your phone's settings, then come back.</p>`
  : !bell.can ? `<p>${apple && !installed ? "Add Critterlink to your Home Screen and open it from there to get notifications." : "This browser can't show notifications."}</p>`
  : `<p>Buzz when a friend writes, leaves a gift, calls you to a raid or a table, makes a move, or beats you in the cup, even with the app closed.</p><button data-act="bellon" class="main" style="margin-top:8px;width:100%"${bell.busy ? " disabled" : ""}>${bell.busy ? "One moment" : "Turn on notifications"}</button>`;
let cameFrom = (/^#(?:.*&)?from=([mgrtcwad][0-9a-f]{0,12})$/.exec(location.hash) || [])[1] || "";
async function goFrom() {  // a notification was tapped: there we go
  const q = cameFrom; if (!q || !S || S.egg || !line.ticket || S.fight || (raids && raids.r)) return;
  if (q[0] === "c" || q[0] === "w") {  // news from the cup: the table, or who won
    if (!cup || talk || ask) return; cameFrom = ""; tab = "world"; cup.asked = -1e12;
    if (q[0] === "c" && cup.c.w === cup.week) ask = { cup: 1 }; cup.turn(2); render(); return;
  }
  cameFrom = ""; const i = await bell.who(q.slice(1), S.friends);
  if (i < 0 || talk || ask) return;
  if (q[0] === "m") { tab = "friends"; friend = i; } else if (q[0] === "d") { tab = "world"; if (parlour) parlour.asked = -1e12; openMove(S.friends[i]); } else if (q[0] === "a") { const c = callFrom(S.friends[i]); if (c) { ASIDE.add(c.id); sitDown(i); } else { parlour.asked = -1e12; tab = "world"; } } else if (q[0] === "r") { if (S.friends[i].raid) ASIDE.delete(S.friends[i].raid); tab = "friends"; friend = i; } else tab = "world";
  render();
}
function startBell() {
  bell = new Bell(line, keep, (i, t) => { const p = x.camp_key(i, t ? 1 : 0); return p ? eng.mem().slice(p, p + 32) : null; });
  bell.week = () => cup && cup.in && cup.c.w === cup.week && cup.rivals().length ? cup.c.w : -1;
  if ("serviceWorker" in navigator) navigator.serviceWorker.addEventListener("message", e => { if (e.data && typeof e.data.from === "string") { cameFrom = e.data.from; goFrom(); } });
  if (cameFrom) history.replaceState(null, "", location.href.replace(/[#&]from=\w*/, ""));
  bell.clear();
}
function startRaids() {
  raids = new Raids(line, { name: () => S.name, pack: i => { const c = goes(i); skills.bring(c, x); return x.skills_pack(c.lv) >>> 0; }, keep: o => { if (o) keep.set("clRaid", JSON.stringify(o)); else try { localStorage.removeItem("clRaid"); } catch (e) {} },
    ended: w => { talk = null; say("Boss raid", { off: "The raid was called off.", late: "The raid started without you.", full: "The party's already full.", long: "Nobody came in time, and the boss wandered off." }[w]); render(); },
    got: p => { S = eng.state(); snd.fx(p.won ? "win" : "lose"); if (p.won && p.xp && world) earn(PRIZE); if (raids.view.sk && p.what !== 1 && raids.me >= 0) { const u = {}, h = raids.r.run.h; for (let i = raids.me; i < h.length; i += 4) { const id = parseInt(h[i], 16); if (id && id < 11) u[id] = (u[id] || 0) + 1; } for (const [n, r] of skills.practise(raids.view.party[raids.me], u)) toast(`${n} is now rank ${r}`); } render(); } });
  try { raids.back(JSON.parse(keep.get("clRaid"))); } catch (e) {}
}

// ---- the landscape and who's standing in it ----
const scene = $("scene"), stage = $("stage");
const SOFT = { willReadFrequently: true };  // drawn by the processor, there and then, and not put off
// iPhones may copy a canvas later than they're asked to: with one canvas for everybody, the second critter's picture
// was already in it by the time the first one was copied. So they take turns with eight, and nobody's is reused within a frame.
const actors = [0, 1, 2, 3, 4, 5, 6, 7].map(() => { const c = document.createElement("canvas"); c.width = c.height = 192; return c; }); let turn4 = 0;
const safeBottom = () => tabs.hidden ? parseFloat(getComputedStyle(tabs).paddingBottom) || 0 : 0;
const at = { lay: "", W: 0, H: 0, ground: 0, key: "", stars: [] };
const layKey = m => m + restoring + (m === "raid" && raids.view && raids.view.sk ? 1 : 0);
function layout() {
  const r = $("app").getBoundingClientRect();
  const probe = tabs.hidden ? 60 : tabs.offsetHeight || 60;
  at.W = r.width; at.H = r.height;
  const m = mode(), low = { install: 306, lock: restoring ? 290 : 322, egg: 190, fight: S.fight && S.fight.sk ? (S.fight.sk.set[2] ? 288 : 224) : 190, raid: raids && raids.view && raids.view.sk ? (raids.view.sk[raids.me]?.set[2] ? 340 : 282) : 246, wild: 190 }[m];  // how much soil the controls need
  at.lay = layKey(m);
  at.ground = Math.round((r.height - (low ? low + safeBottom() : probe + 176) - 68) / 4) * 4;
  scene.width = Math.ceil(r.width / 4); scene.height = Math.ceil(r.height / 4);
  stage.width = Math.ceil(r.width / 2); stage.height = Math.ceil(r.height / 2);
  at.key = "";
  const d = $("deck").offsetHeight || (r.height <= 700 ? 172 : 196), wh = r.height - (tabs.offsetHeight || 60 + safeBottom()) - d, dpr = devicePixelRatio || 1, k = Math.max(1, Math.round(r.width * dpr / 325)), c = $("world");  // whole screen dots to every dot of art
  c.width = Math.ceil(r.width * dpr / k); c.height = Math.ceil(wh * dpr / k); c.style.width = c.width * k / dpr + "px"; c.style.height = c.height * k / dpr + "px";
}
const fx = { turn: -1, acts: null, i: 0, from: 0, hp: null, say: "" };
function put1(p, cx, bottom) {  // the creature the core just drew, standing here (in stage pixels)
  const actor = actors[turn4 = (turn4 + 1) % 8];
  actor.getContext("2d", SOFT).putImageData(new ImageData(new Uint8ClampedArray(eng.picture(p)), 192, 192), 0, 0);
  stage.getContext("2d", SOFT).drawImage(actor, Math.round(cx - 96), Math.round(bottom - 176));
}
const ACT = 1250;
function fightDraw(t, by) {
  const f = S.fight, g = stage.getContext("2d", SOFT);
  if (f.turn !== fx.turn) { fx.turn = f.turn; if (f.step === 2) { fx.acts = f.acts; fx.i = 0; fx.from = t; fx.say = ""; } else fx.acts = null; }
  let a = null, dt = 0, end = false;
  if (fx.acts) {
    dt = t - fx.from; fx.i = Math.floor(dt / ACT); dt %= ACT;
    if (fx.i < fx.acts.length) a = fx.acts[fx.i]; else { end = true; if (!f.over || t - fx.from > ACT * fx.acts.length + 1100) { fx.acts = null; fx.hp = fx.en = null; x.shown(); render(); return; } }
  }
  const before = fx.i > 0 && fx.acts ? fx.acts[Math.min(fx.i, fx.acts.length) - 1].hp : null;
  if (fx.acts) {
    const landed = a && dt > 330, cue = fx.turn + "," + fx.i + (landed ? "b" : "a");
    if (a && cue !== fx.cue) {
      fx.cue = cue;
      const el = (a.by ? f.them : f.me).el;
      if (!landed && a.by === 0 && f.sk && a.m !== 6 && a.m !== 2) skills.use(a.id);
      if (a.m === 2 || a.m === 5) { if (!landed) snd.fx(a.m === 2 ? "guard" : a.heal ? "eat" : "special", el); }
      else if (a.m === 6) { if (landed) snd.fx("weak"); }
      else if (!landed) snd.fx(a.m === 3 ? "special" : "attack", el);
      else snd.fx(a.f & 1 ? "miss" : a.f & 16 ? "guard" : a.f & 4 || a.m === 3 ? "strong" : a.f & 8 ? "weak" : "hit");
    }
    if (!fx.acts.length && fx.cue !== fx.turn) { fx.cue = fx.turn; snd.fx("guard"); }
    if (end && f.over && fx.cue !== "end" + fx.turn) { fx.cue = "end" + fx.turn; snd.fx("faint"); }
    fx.hp = landed ? a.hp : before || startHp;
    if (f.sk) fx.en = landed ? a.en : fx.i > 0 && fx.acts.length ? fx.acts[Math.min(fx.i, fx.acts.length) - 1].en : startEn;
    if (a && (f.sk || a.m === 2)) {
      const c = a.by ? f.them : f.me, o = a.by ? f.me : f.them, nm = q => (f.me.n !== f.them.n ? "" : q === f.them ? "The other " : "Your ") + esc(q.n), hit = `${a.dmg} damage${a.f & 2 ? ", a perfect hit" : ""}${a.f & 4 ? ", super strong" : a.f & 8 ? ", not very strong" : ""}${a.f & 16 ? ", blocked" : ""}.`;
      fx.say = a.m === 6 ? `${nm(o)} is still burning.${landed ? ` ${a.dmg} damage.` : ""}` : a.m === 2 ? `${nm(c)} guards.` : `${nm(c)} uses ${skills.one(c, a.id).n}.${!landed ? "" : a.f & 1 ? " It missed!" : a.m === 5 ? ` ${a.heal ? `+${a.heal} health.` : a.id === 9 || c.el === 3 ? "It's at full health already." : EFFECT[c.el]}` : ` ${hit}${a.heal ? ` +${a.heal} health.` : ""}`}`;
    } else if (a) {
      const who = a.by ? f.them : f.me, d = a.f & 1 ? " It missed!" : ` ${a.dmg}${a.f & 2 ? ", a perfect hit" : ""}${a.f & 4 ? ", super strong" : a.f & 8 ? ", not very strong" : ""}${a.f & 16 ? ", blocked" : ""}.`;
      fx.say = (f.me.n !== f.them.n ? "" : a.by ? "The other " : "Your ") + esc(who.n) + " " + MOVE[a.m] + "." + (landed ? d : "");
    } else fx.say = fx.acts.length ? fx.say : "You both guard.";
  } else { fx.hp = fx.en = null; if (f.step !== 2) { startHp = f.hp; startEn = f.en; } }
  const lost = f.over || f.step === 3 ? (f.hp[0] <= 0 ? 0 : f.hp[1] <= 0 ? 1 : -1) : -1;
  [f.me, f.them].forEach((c, k) => {
    const dir = k ? -1 : 1; let pose = 1, pt = t + k * 900, burst = -1;
    if (a && a.by === k && a.m === 5) { if (dt > 200 && dt < 890) burst = a.el, pt = dt - 200; }
    else if (a && a.by === k && a.m !== 2 && a.m !== 6) { pose = 4; pt = Math.min(dt, 639); }
    if (a && a.by !== k && a.m !== 2 && a.m !== 5 && dt > 330) { const u = dt - 330, big = a.m === 3 || a.m === 6; if (a.f & 1) { if (u < 460) { pose = 6; pt = u; } } else if (u < (big ? 690 : 520)) { pose = 5; pt = u; if (big) burst = a.el ?? (k ? f.me : f.them).el; } }
    if (lost === k && (end || f.step === 3)) { pose = 7; pt = end ? t - fx.from - ACT * fx.acts.length : 5000; }
    if (calm.matches && pose === 1) { pose = 1; pt = 1500; }
    put1(x.draw(c.skin, c.st, pose, pt, 96, 0, dir, 0, burst), stage.width * (k ? .74 : .26), by + (k ? 1 : 8));
    if (fx.acts && fx.acts.some((q, i) => q.m === 2 && q.by === k && (i < fx.i || (i === fx.i && dt > 120))) && !(lost === k && end)) shield(g, stage.width * (k ? .74 : .26), by + (k ? 1 : 8), t, a && a.by !== k && a.f & 16 && dt > 330 ? (dt - 330) / 500 : -1, calm.matches);
  });
}
let startHp = null, startEn = null;
let drawn = 0;
function frame(t) {
  requestAnimationFrame(frame);
  if (!S || document.hidden) return;
  const m = mode(), on = ["install", "lock", "egg", "home", "fight", "raid", "wild"].includes(m);
  if (m === "world" && world && at.W) {
    if (at.lay !== layKey(m)) { layout(); render(); }
    if (!talk && !S.with && !$("wipe") && over.hidden) world.tick(t); else world.last = t;
    if (t - drawn < 24) return;
    drawn = t;
    world.draw(t, +(debug.get("min") || S.min), { calm: calm.matches, pet: walker, partner });
    let w; const a = world.facing(), b = $("actBtn"); w = a ? { folk: "Talk", friend: "Talk", stone: "Look", sign: "Read", gate: "Look", fire: "Warm up", crate: "Light one", cart: "Look", cup: "Look", boat: "Board", bench: "Look", bush: a.q && ripe(a.q) ? "Pick" : "Look", chest: a.q && world.s.got[a.q.id] ? "Look" : "Open", door: a.id ? "Go in" : "Knock", pal: "Say hi", furn: a.q && FURN[a.q[0]]?.play ? "Play" : a.q && a.q[0] === "book" ? "Read" : a.q && OWN.includes(world.s.in) && ["bed", "radio", "snacks", "scope"].includes(a.q[0]) ? "Use" : "Look", floor: "Place", water: "Fish" }[a.kind] : "";
    if (world.fish) w = { wait: "Wait", bite: "Pull!", reel: "Hold" }[world.fish.phase];
    $("runBtn").setAttribute("aria-pressed", world.s.run ? "true" : "false");
    if (b.dataset.w !== w) { b.dataset.w = w; b.textContent = w || "Look"; b.className = w ? "on" : ""; b.disabled = !w; }
    return;
  }
  stage.style.visibility = scene.style.visibility = on ? "" : "hidden";
  if (!on || t - drawn < (calm.matches && m !== "fight" && m !== "raid" ? 500 : 45)) return;
  drawn = t;
  if (at.lay !== layKey(m)) { layout(); render(); if (mode() !== m) return; }  // (something ended just then)
  const biome = S.place ? S.place.biome : 0, min = S.place && S.place.zone === 18 ? 30 : +(debug.get("min") || S.min), bi = +(debug.get("biome") || biome), key = [bi, Math.floor(min / 10), at.W, at.H].join();
  if (key !== at.key) {
    const p = paint(scene, bi, min, at.ground / 4);
    at.key = key; at.stars = p.stars;
    document.documentElement.style.setProperty("--soil", p.soil);
  }
  const g = stage.getContext("2d", SOFT), W = stage.width, by = at.ground / 2 + 14;
  g.clearRect(0, 0, W, stage.height);
  if (!calm.matches) at.stars.forEach(([sx, sy], i) => { if (Math.floor(t / 700 + i * 1.7) % 5 === 0) { g.fillStyle = "#fff"; g.fillRect(sx * 2 - 2, sy * 2, 6, 2); g.fillRect(sx * 2, sy * 2 - 2, 2, 6); } });
  if (S.event === 1 && !calm.matches) for (let i = 0; i < 2; i++) { const u = (t / 1600 + i * .5) % 1, k = Math.floor(t / 1600 + i * .5); if (u < .4) { const sx = (k * 73 + i * 40) % W + 40 - u * 160, sy = 10 + (k * 31) % 50 + u * 110; for (let j = 0; j < 8; j++) { g.fillStyle = `rgba(255,236,170,${.9 - j * .11})`; g.fillRect(Math.round(sx + j * 3), Math.round(sy - j * 2), 2, 2); } } }
  if (S.event === 2 && !calm.matches) { g.fillStyle = "rgba(255,255,255,.85)"; for (let i = 0; i < 26; i++) { const sy = (t / (45 + i % 5 * 9) + i * 37) % (at.ground / 2 + 10); g.fillRect(Math.round((i * 53 + 8 * Math.sin(t / 900 + i)) % W), Math.round(sy), 2, 2); } }
  if (S.event === 4) petals(g, W, at.ground / 2 + 10, t, calm.matches, 16);
  if (S.event === 3 && m !== "install" && m !== "lock") fireworks(g, W, at.ground / 2, t, sparks(), calm.matches);
  if (m === "install" || m === "lock" || m === "egg") { const w = wobble && t - wobble < 420 ? Math.round(5 * Math.sin((t - wobble) / 38) * (1 - (t - wobble) / 420)) : 0; put1(x.draw_egg(S.dna, S.taps, w), W / 2, by + 6); return; }
  if (m === "fight") { fightDraw(t, by); return; }
  if (m === "raid") { raidDraw(t, by); return; }
  const c = S.lead, w = S.wild;
  if (m === "wild") { put1(x.draw(c.skin, c.st, 1, calm.matches ? 1500 : t, 96, 0, 1, 0, -1), W * .26, by + 8); put1(x.draw(w.c.skin, w.c.st, 1, calm.matches ? 1500 : t + 900, 96, 0, -1, 0, -1), W * .74, by + 1); return; }
  const ev = x.evolving(), eat = x.eating();
  let pose = 1, pt = calm.matches ? 1500 : t, mood = S.mood;
  if (ev) { pose = 8; pt = ev % 10000 - 1; mood = Math.floor(ev / 10000) || 1; }
  else if (eat) { pose = 3; pt = eat - 1; }
  else if (hop && t - hop < 1600) mood = 1;
  else if (S.night && t - touched > 30000) pose = 2;
  put1(x.draw(c.skin, c.st, pose, pt, 128, mood, 1, 0, -1), W / 2, by + 6);
}
let wobble = 0, hop = 0, touched = 0;
const debug = new URLSearchParams(location.hostname === "localhost" ? location.hash.slice(1) : "");  // for tests only
if (location.hostname === "localhost") window.test = { get cup() { return cup; }, get world() { return world; }, get games() { return games; }, get raids() { return raids; }, get tables() { return tables; }, get parlour() { return parlour; }, get odds() { return odds; },  get bell() { return bell; }, get S() { return S; }, pad, get x() { return x; }, snd, put: (x1, y1) => { world.s.x = x1; world.s.y = y1; world.settle(); world.look(); } };

// ---- out in the world ----
const walkPic = document.createElement("canvas"); walkPic.width = walkPic.height = 192;
function walker(g, cx, bottom, moving) {  // the one that's out with you, a step behind
  const c = S.lead, t = performance.now(), hop2 = moving && !calm.matches ? Math.abs(Math.sin(t / 95)) * 5 : 0;
  walkPic.getContext("2d", SOFT).putImageData(new ImageData(new Uint8ClampedArray(eng.picture(x.draw(c.skin, c.st, 0, calm.matches || moving ? 0 : t, 64, 0, 1, 0, -1))), 192, 192), 0, 0);
  g.drawImage(walkPic, 64, 92, 64, 84, Math.round(cx - 32), Math.round(bottom - 84 - hop2), 64, 84);
}
const seenPics = new Map();
function partner(g, p, cx, bottom) {  // a friend's critter, by the fire with them
  if (!p.c) return;
  const k = p.c.skin + "," + p.c.st;
  let im = seenPics.get(k);
  if (!im) { im = new Image(); im.src = pic(p.c.skin, p.c.st); seenPics.set(k, im); }
  if (im.complete && im.width) g.drawImage(im, Math.round(cx - im.width / 2), Math.round(bottom - im.height));
}
const today = () => Math.floor(Date.UTC(new Date().getFullYear(), new Date().getMonth(), new Date().getDate()) / 86400000);
const keepWorld = () => saves.put("world", new TextEncoder().encode(JSON.stringify(world.s)));
const say = (name, text, yes, no, go) => { talk = { name, say: text, yes, no: no || "OK", go }; };
function startWorld() {
  if (world) return;
  let old = null;
  try { const u = saves.get("world"); if (u) old = JSON.parse(new TextDecoder().decode(u)); } catch (e) {}
  const grew = old && old.home && !old.home.live;  // (looked at first: the world brings it up to date)
  startShore();
  world = new World($("world"), { party: () => sparks(), rose: () => S.event === 4, cast: (far, room) => [...shore.cast(far, room), ...(vale ? vale.cast(far, room) : [])], boat: () => shore.c > 0, lamps: () => shore.c > 8 ? 2 : shore.c > 3 ? 1 : 0, bang: (n, v) => { const now = performance.now(); if (now - bangAt < 260 && v < 1) return; bangAt = now; snd.fx("bang", v); },
    save: keepWorld,
    zone: z => x.arrive(z),
    guest, rod: () => world && world.s.rod, fishSay, fishEnd,
    ripe, lost, found, mark, pals, spare: () => spare().length > 0,
    out: e => { snd.fx("door"); wipe(() => e[2] === "out" ? world.leave() : world.enter(...e.slice(2))); },
    meet: () => { snd.fx("meet"); snd.want = "battle"; wipe(() => { if (x.meet()) tally("meet"); }); },
    step: t => snd.fx(t === 2 ? "brush" : "step", t === 1),
    rustle: () => snd.fx("rustle"),
  }, old);
  world.callPals();
  world.look();
  startCamps(); startCup(); startVale(); startClub();
  const late = old && !old.home ? 20 + 20 * Object.values(world.s.jobs).filter(j => j.done).length + 25 * [0, 1, 2, 3, 4, 5].filter(i => world.s.lit >> i & 1).length : 0;
  if (late) world.s.coins += late;
  if (!old) world.s.coins = 20;
  if (late && old.bag) say("The Reach", `The houses in the village have their doors open. The one with the red roof is yours. The critters in your box have moved into the room on the left, and there's a yard on the right.<br><br>There's a shop across the way, under the striped awning. For everything you've done so far, here are <b>${late} coins</b>.`, "", "Go and look");
  if (old && old.bag && old.cv === undefined && !grew && old.home) say("The Reach", `${world.s.lit ? CHAPTERS[0].cue + " He's been asking about you." : "Word is, somebody in a grey coat is waiting to see who lights the first stone."}<br><br>And Nadia's got fishing rods in. They work on any water that isn't on fire.`, "", "Good to know");
  if (old && old.cv !== undefined && !old.camp) say("Your yard", "Friends with the app can visit your yard now, even when you're not around, and you can visit theirs from their page in Friends.<br><br>There's a mailbox out there: it's got your sign, your guest book, and anything they leave you.", "", "Lovely");
  if (grew) say("Your place", "Your house got bigger. There are doors in the side walls now: the critters have a room of their own on the left, and there's a yard on the right.<br><br>Tap a critter to choose where it lives. If one's in your way, just keep walking and it'll step aside.", "", "Good");
  if (old && !old.bag) say("The Reach", `There's more out here than you left. The bushes off the road have berries on them, and somebody's hidden chests well away from it.<br><br>People with a blue mark over their heads could use a hand. Run, Bag and Map are beside the pad.<br><br>And the house with the red roof in the village is yours.`, "", "Go and look");
  if (!old) { keepWorld(); say("The Reach", `${S.lead.lv < 2 && !S.team.length ? `${esc(S.lead.n)} climbs out of the egg and onto your boot, as if you'd both agreed on this already.` : `${esc(S.lead.n)} has been restless for days. Now you know why: there's a whole country out here.`}<br><br>You're at a campfire where six roads meet. The old man beside it looks like he's been expecting you.`, "", "Look around"); }
}
// ---- indoors ----
const icons = {};
const coins = n => `${n} ${n === 1 ? "coin" : "coins"}`;
function earn(n) { world.s.coins = Math.min(99999, world.s.coins + n); snd.fx("coin"); toast("+" + coins(n)); }
// Who lives where: wherever you said, or else the critter room, then the yard. Any more than that stay asleep in the box.
const WHERE = { home: "The house", den: "The critter room", yard: "The yard" };
function living() {
  const box = eng.json("box_json"), live = world.s.home.live, r = { home: [], den: [], yard: [] };
  for (const c of box) if (r[live[c.d]] && r[live[c.d]].length < CAP[live[c.d]]) r[live[c.d]].push(c);
  for (const c of box) if (!live[c.d]) { if (r.den.length < CAP.den) r.den.push(c); else if (r.yard.length < CAP.yard) r.yard.push(c); }
  return r;
}
const pals = id => living()[id];
const lives = d => OWN.find(id => living()[id].some(c => c.d === d));
function moveIn(c, id) {
  if (living()[id].length >= CAP[id]) { toast(`${WHERE[id]} is full: ${CAP[id]} is the most.`); return; }
  const live = world.s.home.live, box = eng.json("box_json").map(q => q.d); for (const d in live) if (!box.includes(+d)) delete live[d];  // (the ones that have moved on)
  live[c.d] = id; keepWorld(); snd.fx("door"); toast(`${c.n} lives in ${WHERE[id].toLowerCase()} now`);
  if (world.s.in && world.room.own) { if (world.s.in !== id) world.pals = world.pals.filter(q => q.d !== c.d); else if (!world.pals.some(q => q.d === c.d)) world.callPals(); }
}
const rooms3 = c => { const now1 = lives(c.d); return OWN.filter(id => id !== now1).map(id => [`Live in ${WHERE[id].toLowerCase()}`, () => moveIn(c, id)]); };
function meetPal(p) {
  p.joy = performance.now() + 1400; p.next = p.joy + 1500; snd.fx("play");
  const go = () => { const i = eng.json("box_json").findIndex(c => c.d === p.d); if (i >= 0 && x.to_team(i)) { world.pals = world.pals.filter(q => q !== p); toast(`${p.n} is on your team now`); } else toast("There's no room for that right now"); };
  talk = { name: esc(p.n), say: `“${esc(nick(p))}”, ${kind(p).toLowerCase()}.<br>${esc(p.n)} ${PALSAYS[Math.floor(Math.random() * PALSAYS.length)]}`, no: "See you later", more: [...(S.team.length < 5 ? [["Come along with me", go, 1]] : []), ...rooms3(p)] };
}
const putIn = id => world.s.home[id === "home" ? "put" : id], owned = k => (world.s.home.own[k] || 0), set = k => OWN.reduce((n, id) => n + putIn(id).filter(q => q[0] === k).length, 0), spare = () => FORSALE.filter(k => owned(k) > set(k));
const furnImg = k => `<img class="wide" alt="" src="${icons["f" + k] ??= furnPic(k).toDataURL()}">`;
function placePage() {
  return sheet("Put something here", `${spare().map(k => { const n = owned(k) - set(k); return `<div class="thing">${furnImg(k)}<span><b>${FURN[k].n}${n > 1 ? " x" + n : ""}</b></span><button data-act="place" data-i="${k}">Place</button></div>`; }).join("")}<button class="quiet" data-act="close">Not now</button>`);
}
const daily = (k, f) => { if (world.s.got[k] === today()) return false; world.s.got[k] = today(); keepWorld(); f(); return true; };
const TUNENAMES = [["village", "By the fire"], ["meadow", "Meadow"], ["lake", "Lakeside"], ["ember", "Ember Hills"], ["woods", "Woods"], ["city", "Static City"], ["deep", "Deep Wilds"], ["far", "Far Field"], ["shore", "The Other Shore"]];
function useThing(q) {
  const [k] = q, F = FURN[k], home = OWN.includes(world.s.in), lead = esc(S.lead.n), more = [];
  let t = "";
  if (k === "bed") { t = home ? `Yours. ${lead} has already picked a side.` : "Somebody's bed. Best not."; if (home) more.push(["Have a nap", () => { snd.fx("no"); wipe(() => { const y = daily("nap", () => { x.snack(0, 30); }); say("Good morning", y ? `You wake up with ${lead} asleep across your feet. You both feel better.` : "You've already had a nap today. You just lie there, listening to the fire outside."); }); }, 1]); }
  if (k === "table") t = "Solid. One leg's a bit short, so there's a folded map under it.";
  if (k === "stool") t = "It spins, if nobody's looking.";
  if (k === "rug") t = `${lead} walks round the edge of it, twice, before stepping on.`;
  if (k === "mat") t = "It's got fur on it. Several colours of fur.";
  if (k === "ball") t = `You roll it. ${lead} brings it back, eventually, to somebody else.`;
  if (k === "bowl") t = "Empty. It was full a minute ago. Nobody saw anything.";
  if (k === "bench") t = "A good place to sit and do nothing on purpose.";
  if (F.play && F.c) { const [p, a, b] = { chess: ["Play chess", `The pieces are set out. ${lead} has already sat down on one side.`, "Their chess table. The pieces are all set out."], checkers: ["Play checkers", `Gold at one end, pink at the other. ${lead} is guarding the pink ones.`, "Their checkers table. Somebody's left a game half done."], mancala: ["Play mancala", `Six cups a side, four seeds in each. ${lead} has only eaten one.`, "Their mancala board. The seeds are warm from the sun."], dominoes: ["Play dominoes", `The tiles are face down in a neat heap. ${lead} has sat on two of them.`, "Their dominoes. Somebody's stood them all in a row."], golf: ["Play mini golf", `Six holes, if you squint. ${lead} is standing in the sand.`, "Their mini golf. Mind the windmill."], pool: ["Play pool", `The balls are racked. ${lead} is under the table, waiting for one to drop.`, "Their pool table. The chalk's been used on everything but the cues."], darts: ["Play darts", `A dartboard, with a few holes in the wood round it. ${lead} is standing behind you, which is wise.`, "Their dartboard. Most of the holes are near the middle."] }[k]; t = home ? a : b; more.push([p, () => openOdds(k), 1]); }
  if (k === "plant") t = "It's doing well. Better than the last one.";
  if (k === "lamp") t = "Warm light, the kind that makes a room feel later than it is.";
  if (k === "shelf") t = "Mostly field guides. One's called \"Birds With Opinions\", by Marta.";
  if (k === "tank") t = "Two fish. They've never agreed on anything.";
  if (k === "model") t = "A tiny stone, carved like the big ones. It hums, but only when you've stopped listening.";
  if (k === "crates") t = "\"This way up\", it says, upside down.";
  if (k === "stove") t = "Something's bubbling. It smells of pepper and patience.";
  if (k === "star") t = "It was carried a very long way, very gently, and put down in front of you. It's warm.";
  if (k === "cup") { const w = cup.c.won, n = w.length; t = `"The Friends' Cup"${n ? `, and underneath, in smaller letters: ${w.slice(-6).map(q => new Date(endsAt(q) - 864e5).toLocaleDateString([], { month: "short", day: "numeric", year: "numeric" })).join("; ")}` : ""}. ${n > 1 ? `Won ${n} times. ` : ""}${lead} can see itself in it, and approves.`; }
  if (k === "vase") { const n = vale.v.r; t = n ? `${n === 1 ? "One rose somebody sent you" : `${n} roses people have sent you`}, and they still haven't dropped a petal. ${lead} has tried one.` : `Romy's roses. They still haven't dropped a petal. ${lead} has tried one.`; }
  if (k === "scope") t = shore.c > 8 && S.night ? "Seven stars in a ring now. The last one's closer than it used to be." : S.event === 1 ? "The sky's full of streaks tonight. Something's coming down, and it's waving." : S.night ? "Six stars in a ring, and a seventh, a little way off, on its own." : "It's daytime. You can see Marta, counting something. She's looking back at you.";
  if (k === "radio") { t = "Luz's station comes in clearly. She takes requests."; if (home) more.push(...TUNENAMES.map(([id, n]) => [n, () => { world.s.home.tune = id; keepWorld(); toast(`"This one's for the red roof in the village."`); }, (world.s.home.tune || "village") === id])); }
  if (k === "snacks") { t = "It hums, clunks, and thinks about it."; if (home) more.push(["Press the button", () => { let b, n; if (daily("snacks", () => { b = BERRIES[Math.floor(Math.random() * 6)]; n = 2 + Math.floor(Math.random() * 2); gain({ [b]: n }); })) { snd.fx("chest"); talk = { name: F.n, say: "Clunk.", got: { [b]: n }, no: "Thank you, machine" }; } else say(F.n, "\"Sold out until tomorrow\", says the little light."); }, 1]); }
  if (k === "mailbox") { if (world.s.in === "camp") theirMail(); else ask = { mail: 1 }; return; }
  if (k === "book") { ask = null; readBook(0); return; }
  const mine = home && putIn(world.s.in), same = o => o[0] === q[0] && o[1] === q[1] && o[2] === q[2];
  if (home && mine.some(same)) more.push(["Pick it up", () => { mine.splice(mine.findIndex(same), 1); world.furnish(); keepWorld(); snd.fx("pick"); toast("Face an empty bit of floor to put it down again"); }]);
  talk = { name: F.n, say: t, no: "Leave it", more, two: k === "radio" };
}
function readBook(i) {
  const has = j => j < 6 ? world.s.lit >> j & 1 : world.s.seen.includes(18), n = PAGES.length + (shore.c > 9 ? 1 : 0), text = i === 7 ? PAGE8 : i === 6 && world.s.cv >= 4 ? PAGE7 : PAGES[i];
  const more = []; if (i < n - 1) more.push(["Next page", () => readBook(i + 1), 1]); if (i) more.push(["Back a page", () => readBook(i - 1)]);
  talk = { name: `Page ${i + 1} of ${n}`, say: has(i) ? text : i < 6 ? `The ink's too faint to read. There's a small drawing of the ${LANDS[i]} stone in the corner, unlit.` : "The last page is stuck down. Somebody's drawn an arch on the back of it.", no: "Close the book", more };
}
const NELLNOW = ["He eats like a man who hasn't eaten since Tuesday. Which he says is right.", "We're not courting, if that's what you're asking. I'm eighty-four. We're finishing a conversation.", "He fixed the light over the stove. It's flickered since the year I met Piet."];
function indoors(p) {
  if (p.friend !== undefined) { tab = "friends"; friend = p.friend; return; }
  if (p.id === "nadia") { talk = { name: p.name, say: world.s.got.nadia ? "Back again? Good. I dusted things." : "Mind the crates. Everything here's either useful or lovely, and I price them the same way: by guessing.", no: "Just looking", more: [["Buy", () => { ask = { shop: "buy" }; }, 1], ["Sell berries and fish", () => { ask = { shop: "sell" }; }]] }; world.s.got.nadia = 1; return; }
  if (p.id === "vera") { meetVera(); return; }
  if (p.id === "teo" || p.id === "pim") { say(p.name, (p.id === "teo" ? TEO : PIM)[veraSaid++ % 4]); return; }
  if (p.id === "nell" && shore.letter()) { shore.nell(); return; }
  if (p.id === "nell") { if (shore.c > 9 && world.s.got.nell === today()) { say(p.name, NELLNOW[today() % NELLNOW.length]); return; } if (daily("nell", () => { x.snack(30, 20); gain({ honeycake: 1 }); })) { snd.fx("eat"); talk = { name: p.name, say: NELLSAYS[today() % NELLSAYS.length], got: { honeycake: 1 }, no: "Thanks, Nell" }; } else say(p.name, `You've had yours today. ${esc(S.lead.n)} can lick the spoon.`); return; }
  const lit = [0, 1, 2, 3, 4, 5].filter(i => world.s.lit >> i & 1).length;
  say(p.name, world.s.cv >= 4 ? "He brought it back. He stood in that doorway for ten minutes first, I watched him through the glass. Read the last page. Then go and sit by the fire a while." : lit === 0 ? "That's the linkers' own book, but the ink went out with the stones. I've been reading blank pages for eleven years. You get used to it." : world.s.seen.includes(18) ? "The last page is gone. Somebody was in here with it, and I was asleep in that chair. Corvin. I don't know the name. I'd like to." : lit === 6 ? "All six, and the ink's as black as the day it dried. There's still one page stuck down. I think it's waiting for you to go through the arch." : `Every time you light a stone, a page comes back. ${lit === 1 ? "One" : lit} so far. I cried on it a bit, sorry about the smudge.`);
}
const rodPic = () => `<img class="wide" alt="" src="data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" shape-rendering="crispEdges"><path fill="#8a5a34" d="M2 12h2v2H2zM4 10h2v2H4zM6 8h2v2H6zM8 6h2v2H8zM10 4h2v2h-2z"/><path fill="#b08355" d="M12 2h2v2h-2z"/><path fill="#f0f0fa" d="M13 4h1v6h-1z"/><path fill="#d9553f" d="M12 10h3v2h-3z"/></svg>`)}">`;
function shopPage() {
  const s = world.s, tab = ask.shop, row = (im, n, d, b) => `<div class="thing">${im}<span><b>${n}</b><span class="small dim">${d}</span></span>${b}</div>`;
  const buy = (k, c, more = "") => `<button data-act="buy" data-i="${k}"${s.coins < c || more ? " disabled" : ""}>${more || c}</button>`;
  const b = tab === "buy" ? row(icon("honeycake"), "Honey cake", `You have ${s.bag.honeycake || 0}`, buy("honeycake", 12)) + (s.rod ? "" : row(rodPic(), "Fishing rod", "For any water that isn't on fire", buy("rod", 30))) + FORSALE.filter(k => !FURN[k].gift).map(k => row(furnImg(k), FURN[k].n, owned(k) ? `You have ${owned(k)}` : FURN[k].play ? "For your house or yard. Play your critter, or a friend" : "For your house", buy(k, FURN[k].c, owned(k) >= 4 ? "Enough" : ""))).join("")
    : [...Object.keys(FISH), "boot", ...BERRIES].filter(k => s.bag[k]).map(k => row(icon(k), `${ITEMS[k].n}${s.bag[k] > 1 ? " x" + s.bag[k] : ""}`, ITEMS[k].c === 1 ? "1 coin, and she's being kind" : `${ITEMS[k].c || 2} coins each`, `<button data-act="sell" data-i="${k}">Sell 1</button>`)).join("") || `<p>You haven't got any berries or fish. The bushes fill up again every day.</p>`;
  return sheet("Nadia's shop", `<p>You have <b>${coins(s.coins)}</b>.</p>${b}<button class="main" data-act="close">Done</button>`);
}

// ---- what's in the bag, and what people need ----
const landNow = () => world.s.far ? 6 : Math.max(0, Math.floor(world.zone / 3));
const nice = (id, n) => `${n} ${(n === 1 ? ITEMS[id].n : ITEMS[id].p).toLowerCase()}`;
const icon = id => `<img alt="" src="${icons[id] ??= thing(id).toDataURL()}">`;
const gotRow = g => `<div class="got">${Object.entries(g).map(([k, n]) => k === "xp" ? `<span>+${n} XP</span>` : k === "outfit" ? `<span><img alt="" style="width:auto" src="${lookPic(world.s.look, n)}">${OUTFITS[n].n} outfit</span>` : `<span>${icon(k)}${nice(k, n)}</span>`).join("")}</div>${g.outfit ? `<p class="small dim">Put it on in More, under Your look.</p>` : ""}`;
function gain(g) {
  const s = world.s;
  for (const [k, n] of Object.entries(g)) if (k === "xp") x.reward(n); else if (k === "outfit") { if (!s.fits.includes(n)) s.fits.push(n); } else s.bag[k] = Math.min(99, (s.bag[k] || 0) + n);
  keepWorld();
}
const ripe = q => world.s.got[q.id] !== today();
function pickBush(q) {
  const id = BERRIES[q.land];
  if (!ripe(q)) { say(ITEMS[id].n + " bush", "You've had all of these. There'll be more tomorrow."); return; }
  const n = 1 + (q.x + q.y + today()) % 2;
  world.s.got[q.id] = today(); gain({ [id]: n }); snd.fx("pick"); toast(`${n > 1 ? n + " " : ""}${n > 1 ? ITEMS[id].p.toLowerCase() : ITEMS[id].n}. You have ${world.s.bag[id]}.`);
}
function openChest(q) {
  if (world.s.got[q.id]) { say("A chest", "Empty now. It smells of cedar."); return; }
  const g = CHEST(q.land, q.i);
  world.s.got[q.id] = today(); gain(g); snd.fx("chest");
  talk = { name: "A chest", say: "Somebody hid this well. Not well enough.", got: g, no: "Take it all" };
}
const job = id => world.s.jobs[id];
function lost(land, n) { if (land === 7) return shore.lost(n); for (const id in JOBS) { const d = JOBS[id].drop, j = job(id); if (d && d[1] === land && n < d[2] && j && j.on && !j.f.includes(n)) return d[0]; } return null; }
function found(q) {
  if (q.item === "starglass") { shore.found(q.n); return; }
  for (const id in JOBS) { const d = JOBS[id].drop, j = job(id); if (d && d[0] === q.item && j && j.on && !j.f.includes(q.n)) { j.f.push(q.n); gain({ [q.item]: 1 }); snd.fx("found"); toast(ITEMS[q.item].n + (d[2] > 1 ? `! That's ${j.f.length} of ${d[2]}.` : "! Take it back to " + nameOf(id) + ".")); return; } }
}
const nameOf = id => world.maps[0].folk.find(p => p.id === id).name;
function ready(id) { const J = JOBS[id], j = job(id); return !!(j && j.on) && (J.need ? Object.entries(J.need).every(([k, n]) => (world.s.bag[k] || 0) >= n) : J.count ? j.c >= J.count[2] : !!j.h); }
function howFar(id) { const J = JOBS[id], j = job(id); if (J.drop && J.drop[2] === 1) return world.s.bag[J.drop[0]] ? "Found" : "Not found yet"; return J.need ? Object.entries(J.need).map(([k, n]) => `${Math.min(n, world.s.bag[k] || 0)} of ${nice(k, n)}`).join(", ") : J.count ? `${Math.min(j.c, J.count[2])} of ${J.count[2]}` : j.h ? "Delivered" : "Not delivered yet"; }
function tally(what) { for (const id in JOBS) { const c = JOBS[id].count, j = job(id); if (c && j && j.on && c[0] === what && c[1] === landNow() && j.c < c[2]) { j.c++; keepWorld(); toast(j.c < c[2] ? `For ${nameOf(id)}: ${j.c} of ${c[2]}` : `That's all of them. Go and tell ${nameOf(id)}.`); } } }
// the mark over somebody's head: blue if there's a job to start or finish, gold if they'll battle
function mark(p) {
  const v = vale && vale.mark(p); if (v !== undefined) return v; if (p.id === "maro") return null;
  if (p.story || (p.id === "corvin" && shore.corvin())) return shore.mark(p);
  if (p.rival) return p.ch < 4 ? "#ff7a70" : world.s.beat.corvin !== today() ? "#facc48" : null;
  if (p.keeper !== undefined) return world.s.lit >> p.keeper & 1 ? null : "#facc48";
  if (!job(p.id) || ready(p.id) || (p.id === "yuki" && world.s.bag.parcel && job("dev")?.on)) return "#6cd8ff";
  return world.s.beat[p.id] !== today() ? "#facc48" : null;
}
function chatWith(p) {
  const J = JOBS[p.id], j = job(p.id), s = world.s, fresh = s.beat[p.id] !== today(), battle = fresh ? [["Battle", () => fightWith(p)]] : [];
  if (p.id === "yuki" && s.bag.parcel && job("dev")?.on) { delete s.bag.parcel; job("dev").h = 1; keepWorld(); snd.fx("found"); say(p.name, JOBS.dev.hand); return; }
  if (!j) { talk = { name: p.name, say: fresh ? p.hi : p.win, no: "Bye", more: [["Need a hand with anything?", () => { talk = { name: p.name, say: J.ask, yes: "I'll do it", no: "Maybe later", go: () => takeJob(p) }; }, 1], ...battle] }; return; }
  if (ready(p.id)) {
    if (J.need) for (const [k, n] of Object.entries(J.need)) if (!(s.bag[k] -= n)) delete s.bag[k];
    s.jobs[p.id] = { done: today() }; gain(J.give); earn(25); snd.fx("win");
    talk = { name: p.name, say: J.done, got: J.give, no: "Thank you" };
    return;
  }
  talk = { name: p.name, say: j.on ? `${J.hint}<br><b>${howFar(p.id)}</b>` : J.after, no: "Bye", more: battle.map(b => [b[0], b[1], 1]) };
}
function takeJob(p) {
  world.s.jobs[p.id] = { on: 1, c: 0, f: [] };
  if (p.id === "dev") world.s.bag.parcel = 1;
  keepWorld(); snd.fx("join"); toast("It's written down in your bag.");
}
function bagPage() {
  const s = world.s, on = Object.keys(JOBS).filter(id => job(id)?.on), c = S.lead, full = S.food >= 95 && S.joy >= 95, n = Object.values(s.jobs).filter(j => j.done).length;
  const rows = Object.keys(ITEMS).filter(id => s.bag[id]).map(id => { const I = ITEMS[id]; return `<div class="thing">${icon(id)}<span><b>${I.n}${s.bag[id] > 1 ? " x" + s.bag[id] : ""}</b><span class="small dim">${I.d}</span></span>${I.job || I.keep || id === "boot" ? "" : `<button data-act="give2" data-i="${id}"${(id === "honeycake" ? S.boost >= 3 : full) ? " disabled" : ""} aria-label="Give ${esc(c.n)} a ${I.n.toLowerCase()}">Give</button>`}</div>`; }).join("");
  return sheet("Your bag", `${S.boost ? `<p class="small">Honey cake: ${S.boost} more ${S.boost === 1 ? "battle" : "battles"} hitting harder.</p>` : ""}${rows || `<p>Nothing yet. There are berry bushes off the roads in every land.</p>`}${rows && full ? `<p class="small dim">${esc(c.n)} is too full for berries right now.</p>` : ""}
  ${shore.hint() ? `<h2>The story</h2><p>${shore.hint()}</p>` : ""}
  ${vale.hint() ? `<h2>The card with no name</h2><p>${vale.hint()}</p>` : ""}
  ${on.length ? `<h2>Jobs</h2>${on.map(id => `<div><b>${JOBS[id].t}</b> <span class="small dim">for ${nameOf(id)}, ${LANDS[world.maps[0].folk.find(p => p.id === id).at[0]]}</span><p class="small">${ready(id) ? `Done. Go back to ${nameOf(id)}.` : JOBS[id].hint + " " + howFar(id) + "."}</p></div>`).join("")}` : `<p class="small dim">${n === 12 ? "Everyone's sorted. For now." : "No jobs on. Look for people with a blue mark."}</p>`}
  ${s.rod ? `<button data-act="log">Fish log</button>` : ""}<button class="main" data-act="close">Close</button>`);
}
function ferry(to) {  // -1 the village, or a stone that's lit
  const m = world.maps[0];
  let at = [60, 53];
  if (to >= 0) { const st = m.stones.find(q => q.land === to); let best = 99; for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) { const X = st.x + dx, Y = st.y + dy, k = Y * m.w + X, d = Math.abs(dx) + Math.abs(dy) + (dy < 0 ? 3 : 0); if (m.reach[k] && (m.t[k] === 1 || m.t[k] === 0) && !m.folk.some(f => f.x === X && f.y === Y) && d < best) { best = d; at = [X, Y]; } } }
  snd.fx("gate"); wipe(() => world.jump(at[0], at[1]));
}
function wipe(then) {
  const el = document.createElement("div"); el.id = "wipe"; el.innerHTML = "<i></i>".repeat(8);
  [...el.children].forEach((b, i) => { b.style.top = i * 12.5 + "%"; });
  $("app").append(el);
  setTimeout(() => { then(); render(); el.remove(); }, calm.matches ? 60 : 460);
}
function fightWith(p) {
  const n = [0, 1, 2, 3, 4, 5].filter(i => world.s.lit >> i & 1).length, kept = p.keeper !== undefined;
  let seed = 7; for (const c of p.id) seed = Math.imul(seed, 31) + c.charCodeAt(0) | 0;
  const go = i => { snd.fx("meet"); snd.want = kept ? "keeper" : "battle"; wipe(() => { if (x.duel(i, seed >>> 0, kept ? 1 + (n >> 1) : p.at[1] > .6 ? 1 : 0)) duel = p; }); };
  if (S.team.length) pickOne("Who goes?", true, go); else go(-1);
}
function meetSomeone(a) {
  snd.fx("talk", a.f ? a.f.name.charCodeAt(0) + a.f.name.length : 3);
  world.want = null;
  if (a.kind === "door" && a.b.kind >= 20) { say("The door", shore.door(a.b.kind)); return; }
  if (a.kind === "stone" && a.land === 6) { shore.stone(); return; }
  if (a.kind === "door") { if (!a.id) { say("The door", LOCKED[a.b.s % LOCKED.length]); return; } snd.fx("door"); wipe(() => world.enter(a.id)); return; }
  if (a.kind === "pal") { if (world.s.in === "camp") meetTheirs(a.p); else meetPal(a.p); return; }
  if (a.kind === "water") { castAt(a); return; }
  if (a.kind === "floor") { ask = { place: a }; return; }
  if (a.kind === "furn" && FURN[a.q[0]].play && !FURN[a.q[0]].c) { snd.fx("tap"); openOdds(FURN[a.q[0]].play); return; }
  if (a.kind === "furn") { useThing(a.q); return; }
  if (a.kind === "folk" && a.f.story) { shore.meet(a.f); return; }
  if (a.kind === "boat") { if (world.s.far === 2) shore.back(); else shore.board(); return; }
  if (a.kind === "bench") { say("A bench", shore.c > 4 && shore.c < 9 ? "Taken." : "The slats are worn in two places, one at each end. Lately there's a third, in the middle."); return; }
  if (a.kind === "folk" && world.s.in) { indoors(a.f); return; }
  if (a.kind === "bush") { pickBush(a.q); return; }
  if (a.kind === "chest") { openChest(a.q); return; }
  if (a.kind === "friend") { tab = "friends"; friend = a.f.friend; return; }
  if (a.kind === "sign") { say("A signpost", `This road goes to the ${LANDS[a.land]}.`); return; }
  if (a.kind === "fire") { say("The campfire", `${esc(S.lead.n)} stretches out and stares into it. Friends who are online gather here.`, "Call a boss raid", "Leave it", () => findBoss()); return; }
  if (a.kind === "cup") { ask = { cup: 1 }; cup.turn(2); return; }
  if (a.kind === "cart") { say("Romy's cart", "Red, pink, white, and one bucket marked \"brave\"."); return; }
  if (a.kind === "crate") { snd.fx("rocket"); world.light(performance.now()); return; }
  if (a.kind === "stone") { say(`The ${LANDS[a.land]} stone`, world.s.lit >> a.land & 1 ? "It's warm, and it hums very quietly." : "It's cold and dark, with a ring and three dots carved into it. The keeper beside it is watching you."); return; }
  if (a.kind === "gate") {
    const n = [0, 1, 2, 3, 4, 5].filter(i => world.s.lit >> i & 1).length;
    if (world.s.far) say("The arch", "You can see the village fire through it.", "Go back", "Stay", () => { snd.fx("gate"); wipe(() => world.go(0)); });
    else if (n === 6) say("The arch", "There are stars inside it, and none of them are yours.", "Step through", "Not yet", () => { snd.fx("gate"); wipe(() => world.go(1)); });
    else say("The arch", `Dark stone, with six small hollows along the top. ${n ? n + (n === 1 ? " is" : " are") + " glowing." : "All of them are dark."}`);
    return;
  }
  const p = a.f;
  if (vale.meet(p)) return;
  if (p.id === "fizz") { const l = FIZZ[S.ny ? "after" : "before"]; say("Fizz", l[fizzSaid++ % l.length]); return; }
  if (p.rival) { meetCorvin(p); return; }
  if (p.say) { say(p.name, p.say([0, 1, 2, 3, 4, 5].filter(i => world.s.lit >> i & 1).length)); return; }
  if (p.keeper !== undefined && world.s.lit >> p.keeper & 1 && world.s.beat[p.id] === today()) { say(p.name, p.win); return; }
  if (p.keeper === undefined) { chatWith(p); return; }
  say(p.name, world.s.lit >> p.keeper & 1 ? "Back again? The stone's lit, but I could use the exercise." : p.hi, "Battle", "Not now", () => fightWith(p));
}
function afterDuel(won) {
  const p = duel; duel = null;
  if (p.cup) { cupAfter(won); return; }
  if (p.story) { shore.after(p, won); return; }
  if (p.rival) { afterCorvin(p, won); return; }
  if (won) {
    world.s.beat[p.id] = today();
    const first = p.keeper !== undefined && !(world.s.lit >> p.keeper & 1); earn(first ? 50 : p.keeper !== undefined ? 15 : 10);
    if (first) { world.s.lit |= 1 << p.keeper; setTimeout(() => snd.fx("stone"), 250); toast(`The ${LANDS[p.keeper]} stone is lit!`); }
    keepWorld();
  }
  const c = won && p.keeper !== undefined && CHAPTERS[world.s.cv], n = [0, 1, 2, 3, 4, 5].filter(i => world.s.lit >> i & 1).length;
  say(p.name, (won ? p.win : p.lose) + (c && c.lit === n ? `<br><br><i>${c.cue}</i>` : ""));
}
// ---- Corvin ----
function guest() {
  if (!world) return null;
  const at = shore.corvin(); if (at) return { ...CORVIN, ...at, story: 1, hi: 1 };
  const ch = world.s.cv, c = CHAPTERS[ch], n = [0, 1, 2, 3, 4, 5].filter(i => world.s.lit >> i & 1).length;
  if (c && n < c.lit) return null;
  return { ...CORVIN, ...(c || AFTER), rival: 1, ch, hi: 1 };
}
// ---- the Other Shore ----
function startShore() {
  shore = new Shore({ s: () => world.s, talk: t => { talk = t; render(); }, say: (n, t) => { say(n, t); render(); }, gain, earn, save: keepWorld, fx: n => snd.fx(n), toast, today, later: (f, ms) => setTimeout(f, calm.matches ? 300 : ms), shine: () => { world.shine = performance.now(); },
    go: (far, a, b, d) => world.go(far, a, b, d), jump: (a, b) => world.jump(a, b), fade: (f, fx) => { if (fx) snd.fx(fx); wipe(f); },
    home: () => { const b = world.maps[0].builds.find(b => b.kind === 12); return [b.x + 1, b.y + b.h]; },
    prize: g => { const { star, ...rest } = g; world.s.home.own.star = Math.max(1, owned("star")); gain(rest); },
    fight: (sp, plus, d) => { const go = i => { snd.fx("meet"); snd.want = d.id === "stone" ? "keeper" : "rival"; wipe(() => { if (x.boss(i, sp, plus)) duel = { ...d, story: 1 }; }); }; if (S.team.length) pickOne("Who goes?", true, go); else go(-1); } });
}
function meetCorvin(p) {
  const c = CHAPTERS[p.ch], late = !c && world.s.beat.corvin === today();
  if (late) { say("Corvin", AFTER.win); return; }
  const i = world.s.cvi;  // (the ones you've beaten stay beaten)
  say("Corvin", i ? "Back again? Good. We hadn't finished." : c ? c.hi : AFTER.hi[today() % AFTER.hi.length], i ? `Battle ${i + 1} of ${p.n}` : ["", "Battle", "Battle both", "Battle all three"][p.n], "Not yet", () => corvinFight(p, i));
}
function corvinFight(p, i) {
  const [el, seed] = TEAM[p.n === 3 ? 2 - i : i];  // (his oldest friend goes last)
  const go = pick => { snd.fx("meet"); snd.want = "rival"; wipe(() => { if (x.rival(pick, el, seed, p.plus - Math.min(5, 2 * (world.s.cvm || 0)))) duel = { ...p, i }; }); };
  if (S.team.length) pickOne(p.n > 1 ? `Battle ${i + 1} of ${p.n}. Who goes?` : "Who goes?", true, go); else go(-1);
}
function afterCorvin(p, won) {
  const s = world.s, c = CHAPTERS[p.ch];
  s.cvm = won ? 0 : (s.cvm || 0) + 1;  // (each loss makes the next try two levels easier: he always matches yours, so training alone can't fix a bad match-up)
  if (!won) { keepWorld(); say("Corvin", p.lose); return; }
  if (p.i + 1 < p.n) { s.cvi = p.i + 1; keepWorld(); talk = { name: "Corvin", say: p.next, yes: "Next one", no: "Give me a minute", go: () => corvinFight(p, p.i + 1) }; return; }
  s.beat.corvin = today(); s.cvi = 0;
  if (c) { s.cv = p.ch + 1; if (p.ch === 3) { gain({ outfit: "grey", honeycake: 5, xp: 150 }); setTimeout(() => snd.fx("stone"), 300); } }
  earn(p.pay); keepWorld();
  talk = { name: "Corvin", say: p.win, no: p.ch === 3 ? "Stay a little longer" : "See you", more: p.ch === 3 ? [["Go home together", () => { snd.fx("gate"); wipe(() => world.go(0)); }, 1]] : [], got: p.ch === 3 ? { outfit: "grey", honeycake: 5, xp: 150 } : null };
}
// ---- friends' camps ----
let camps = null, came = [];
const myCamp = () => ({ v: 1, sign: world.s.camp.sign, look: world.s.look, fit: world.s.fit, pals: living().yard.map(c => ({ n: c.n, skin: c.skin, st: c.st })), yard: putIn("yard").slice(0, 40) });
async function visitCamp(i) {
  const f = S.friends[i]; if (!f || visitCamp.on) return;
  visitCamp.on = true; toast(`Walking over to ${f.n}'s`);
  const r = await camps.visit(i), now1 = S.friends[i]; visitCamp.on = false;
  if (tab !== "friends" || friend !== i || !now1 || now1.n !== f.n || S.fight || S.with) return;  // (off doing something else by now)
  if (r === "net") { toast("Couldn't get there. Check your internet."); return; }
  const c = r === "none" ? null : cleanCamp(r, LOOKS.length);
  if (!c) { say(esc(f.n), `${esc(f.n)} hasn't got a camp yet. It'll be there once they've opened the newest version of the app.`); return; }
  snd.fx("door"); tab = "world"; friend = -1; ask = null;
  wipe(() => {
    world.camp = { ...c, i, n: f.n }; ROOMS.camp.t = esc(f.n) + "'s camp";
    ROOMS.camp.folk = now1.on ? [{ id: "friend", friend: i, name: f.n, x: 6, y: 8, d: "down", look: dressed(LOOKS[c.look], c.fit) }] : [];
    world.enter("camp", 1, 6, "right"); const t = world.s.camp, k = f.n + i;
    if (t.gave[k]?.[0] !== today()) { t.gave[k] = [today(), 0]; post(null, ""); }  // sign the guest book, once a day
  });
}
async function post(k, note1, c = world.camp) {  // leave something at the mailbox of the camp I'm in, or just word that I came
  const C = world.s.camp, raw = camps.raw(c.i, false); if (!raw || S.friends[c.i]?.n !== c.n) return false;
  const g = { id: Math.floor(Math.random() * 2 ** 47) + 1, k, c: 1, note: note1 };
  const o = { k, to: c.n, d: await camps.leave(raw, g) }; C.out.push(o); keepWorld(); camps.tried = undefined; return true;
}
function meetTheirs(p) { p.joy = performance.now() + 1400; p.next = p.joy + 1500; snd.fx("play"); say(esc(p.n), `${esc(world.camp.n)}'s ${esc(p.n)} ${PALSAYS[Math.floor(Math.random() * PALSAYS.length)]}`); }
function theirMail() {
  const c = world.camp, left = GIFTS - (world.s.camp.gave[c.n + c.i]?.[1] || 0);
  talk = { name: esc(c.n) + "'s mailbox", say: c.sign ? `The sign says: "${esc(c.sign)}"` : "There's no sign on it yet. The flag's up, though.", no: "Leave it", more: left > 0 ? [["Leave a gift", () => { ask = { gift: 1 }; }, 1]] : [] };
  if (left <= 0) talk.say += "<br><br>You've left plenty today. Come back tomorrow.";
}
function giftPage() {
  const s = world.s, c = world.camp, rows = Object.keys(ITEMS).filter(k => s.bag[k] && !ITEMS[k].job).map(k => `<div class="thing">${icon(k)}<span><b>${ITEMS[k].n}${s.bag[k] > 1 ? " x" + s.bag[k] : ""}</b></span><button data-act="leave1" data-i="${k}">Leave one</button></div>`).join("");
  return sheet(`For ${esc(c.n)}`, `${rows ? `<div><label for="giftNote">A note to go with it, if you like</label><input id="giftNote" maxlength="60" autocomplete="off" style="width:100%"></div>${rows}` : `<p>Your bag's empty. Berries, honey cakes and fish all make good gifts.</p>`}<button class="quiet" data-act="close">Not now</button>`);
}
function mailPage() {
  const C = world.s.camp, when = d => { const n = today() - d; return n <= 0 ? "Today" : n === 1 ? "Yesterday" : n + " days ago"; };
  return sheet("Your mailbox", `<p class="small">Friends with the app can visit your yard, even when you're not around. They see your critters out here, your furniture, and this sign.</p>
  <div><label for="signIn">What your sign says</label><div class="row"><input id="signIn" maxlength="60" autocomplete="off" value="${esc(C.sign)}" style="flex:2"><button data-act="sign">Save</button></div></div>
  <h2>Guest book</h2>${C.book.map(([d, n, k, c, t]) => `<div class="thing">${k && ITEMS[k] ? icon(k) : ""}<span><b>${esc(n)}</b><span class="small dim">${when(d)}. ${k && ITEMS[k] ? "Left " + nice(k, c) + "." : "Stopped by."}${t ? ` "${esc(t)}"` : ""}</span></span></div>`).join("") || `<p class="small dim">Nobody's been yet.</p>`}
  <button class="main" data-act="close">Close</button>`);
}
function visitors() {  // tell me who's been, when there's a quiet moment
  if (!came.length || (raids && raids.r) || talk || ask || S.wild || mode() !== "world" || world.fish) return;
  const got = {}; for (const g of came) if (g.k) got[g.k] = (got[g.k] || 0) + g.c;
  snd.fx("chest"); talk = { name: "At your mailbox", say: came.slice(0, 6).map(g => g.k ? `<b>${esc(g.by)}</b> came by and left ${nice(g.k, g.c)}.${g.note ? ` "${esc(g.note)}"` : ""}` : `<b>${esc(g.by)}</b> stopped by to see your yard.`).join("<br>") + (came.length > 6 ? `<br>And ${came.length - 6} more: it's all in the guest book.` : ""), got: Object.keys(got).length ? got : null, no: "How nice" };
  came = []; delete world.s.camp.news; keepWorld(); render();
}
function startCamps() {
  camps = new Camps(line, { look: myCamp, keep: keepWorld,
    back: o => { world.s.bag[o.k] = (world.s.bag[o.k] || 0) + 1; toast(`${o.to}'s mailbox is full. You've got your ${ITEMS[o.k].n.toLowerCase()} back.`); },
    came: l => { const C = world.s.camp; for (const g of l) { if (g.k === "rose") vale.v.r += g.c; if (g.k) world.s.bag[g.k] = Math.min(99, (world.s.bag[g.k] || 0) + g.c); C.book = [[today(), g.by, g.k, g.c, g.note], ...C.book].slice(0, 20); } came.push(...l); C.news = came.slice(-20); keepWorld(); } });
  came = (Array.isArray(world.s.camp.news) ? world.s.camp.news : []).filter(g => g && typeof g.by === "string" && (!g.k || ITEMS[g.k]));  // (what came just before the app was closed)
}
// ---- attacks: choosing four, and learning new ones ----
const everyone = () => [S.lead, ...S.team, ...eng.json("box_json")];
function attackPage() {
  const c = everyone().find(q => q.d === ask.atk); if (!c) return "";
  const e = skills.of(c), l = skills.list(c), row = q => { const on = e.m.includes(q.id), open = q.lv <= c.lv, n = e.u[q.id] || 0, r = skills.rank(c, q.id);
    return `<button class="item atk" data-act="atk1" data-i="${q.id}" aria-pressed="${on}"${open ? "" : " disabled"}><span class="grow"><b>${q.n}</b>${q.t}<br><span class="small dim">${open ? `<span class="${EL[q.el]}">${q.id === 1 || q.id === 3 || q.id === 6 || q.id === 9 ? "plain" : EL[q.el]}</span>${q.pw ? `, power ${q.pw * 10}` : ""}, ${nrg(q.cost).toLowerCase()}.<br>Rank ${r}${r < 5 ? `, next in ${USES[r] - n} uses` : ", the best there is"}` : `Learns it at level ${q.lv}`}</span></span><span class="tick">${on ? "In" : ""}</span></button>`; };
  return sheet(`${esc(c.n)}'s attacks`, `<p>Pick up to four to take into battle. Guard's always there too. An attack gets stronger the more it's used.</p><div>${l.map(row).join("")}</div><p class="small dim">You bring your own attacks to battles with friends and to boss raids. If somebody there hasn't got the update yet, it's Attack, Guard and Special. In the cup everyone brings the same kind of set.</p><button class="main" data-act="close">Done</button>`);
}
const learned = [];
function learnBeat() {
  if (window.test && window.test.mute) return;  // (tests that are about something else)
  if (!world || S.egg || S.fight || S.with) return; learned.push(...skills.news([S.lead, ...S.team])); if (Object.keys(world.s.sk || {}).length >= 90) skills.prune(everyone());
  if (talk || ask || picker || S.wild || S.link || (raids && raids.r) || (games && games.on) || world.fish || !over.hidden || $("wipe") || !["world", "home", "critters"].includes(mode())) return;
  if (!world.s.got.sk) { world.s.got.sk = 1; keepWorld(); if (S.lead.lv >= 4) { learned.length = 0; const c = S.lead; talk = { name: "New: attacks to choose", pic: img(c), say: `${esc(c.n)} now has its own attacks, and learns more as it levels up. It takes four into a battle: ${skills.of(c).m.map(id => skills.one(c, id).n).join(", ")}.`, no: "OK", more: [["See and choose", () => { ask = { atk: c.d }; }, 1]] }; render(); return; } }
  const q = learned.shift(); if (!q) return; const c = everyone().find(o => o.d === q.d); if (!c) return; const a = skills.one(c, q.id), nm = esc(c.n); snd.fx("found");
  if (q.room) talk = { name: `${nm} learned ${a.n}!`, pic: img(c), say: `${a.t}. ${nrg(a.cost)}.`, no: "Nice" };
  else talk = { name: `${nm} can learn ${a.n}`, pic: img(c), say: `${a.t}. ${a.pw ? `Power ${a.pw * 10}, ` : ""}${nrg(a.cost).toLowerCase()}. It already has four. Which one should make room?`, no: "Keep the four it has", more: skills.of(c).m.map(id => [skills.one(c, id).n, () => { skills.swap(c.d, id, q.id); toast(`${c.n} has ${a.n} ready`); }]) };
  render();
}
// ---- Valentine's Day ----
function startVale() {
  vale = new Vale({ s: () => world.s, on: () => S.event === 4, year: () => new Date().getFullYear(), play: (l, then, last) => shore.play(l, then, last), talk: t => { talk = t; }, say, save: keepWorld, fx: n => snd.fx(n),
    item: (k, n) => { const b = world.s.bag; if (n < 0) delete b[k]; else b[k] = Math.min(99, (b[k] || 0) + n); keepWorld(); }, send: () => { ask = { rose: 1 }; },
    buy: () => { const s = world.s; if (s.coins < PRICE) { say("Romy", "Bit short? Berries sell, over at Nadia's. Love's free. Roses aren't."); return; } s.coins -= PRICE; gain({ rose: 1 }); snd.fx("coin"); vale.meet(ROMY); },
    prize: () => { const g = { honeycake: 3, outfit: "evening", xp: 150 }; world.s.home.own.vase = Math.max(1, owned("vase")); gain(g); earn(100); snd.fx("win"); talk = { name: "Romy's vase", pic: furnImg("vase"), say: "It's yours, roses and all. You can put it in your house.", got: g, no: "Thank you" }; } });
}
const rosesLeft = f => GIFTS - (world.s.camp.gave[f.n + f.i]?.[0] === today() ? world.s.camp.gave[f.n + f.i][1] : 0);
function rosePage() {
  const n = world.s.bag.rose || 0, l = S.friends.filter(f => f.dev === "phone");
  return sheet("Send a rose", `<p>You have ${n ? nice("rose", n) : "no roses left"}.${n || S.event !== 4 ? "" : ` Romy has more, for ${PRICE} coins each.`} It goes straight to your friend's mailbox, with your name on it.</p>
  ${l.length && n ? `<div><label for="giftNote">What the card says, if you want one</label><input id="giftNote" maxlength="60" autocomplete="off" style="width:100%"></div>` : ""}
  ${l.map(f => `<div class="thing"><span><b>${esc(f.n)}</b></span><button data-act="sendrose" data-i="${f.i}"${n && rosesLeft(f) > 0 ? "" : " disabled"}>${rosesLeft(f) > 0 ? "Send" : "That's plenty today"}</button></div>`).join("") || `<p>Roses go to friends with the phone app. You can add one on the Friends page.</p>`}<button class="quiet" data-act="close">Done</button>`);
}
// ---- the Friends' Cup ----
function startCup() {
  const seen = new Map(), look = (d, sp) => { const k = d + "," + sp; if (!seen.has(k)) seen.set(k, JSON.parse(eng.str(x.cup_look(d, sp)))); return seen.get(k); };
  cup = new Cup({ s: () => world.s, now: () => Date.now(), camps: () => camps, save: keepWorld, toast, look, one: (seed, el) => JSON.parse(eng.str(x.cup_one(seed, el))),
    friends: () => camps ? camps.friends(S.friends).map(f => ({ ...f, key: hex(f.theirs).slice(0, 10) })) : [],
    prize: r => { world.s.cup.res = r; keepWorld(); } });
  cup.mend();
}
const place = n => ["", "1st", "2nd", "3rd"][n] || n + "th", pts = n => `${n} ${n === 1 ? "point" : "points"}`, cupEnd = () => new Date(endsAt(cup.c.w) - 6e4).toLocaleString([], { weekday: "long", hour: "numeric", minute: "2-digit" });
function cupLine() {
  if (cup.c.w < cup.week) return "Last week's points are being counted.";
  const n = cup.rivals().length, who = n ? cup.rivals().slice(0, 3).map(f => esc(f.n)).join(", ") + (n > 3 ? ` and ${n - 3} more` : "") + (n === 1 ? " is" : " are") + " in this week. " : "";
  return cup.in ? `${who}You have ${pts(cup.score)}, with ${cup.left || "no"} ${cup.left === 1 ? "match" : "matches"} left.` : `${who}Pick three critters and see who's best by Saturday night. You don't have to be on at the same time.`;
}
const three = l => `<div class="swap three">${l.map(c => `<div>${img(c)}<br>${esc(c.n)}<br><span class="${EL[c.el]}">${EL[c.el]}</span></div>`).join("")}</div>`;
function cupPage() {
  const c = cup.c, back = `<button class="quiet" data-act="close">Close</button>`;
  if (c.w < cup.week) return sheet("The Friends' Cup", `<p>${cup.state === "bad" || !line.ticket ? "Last week's points can't be counted without the internet. Try again when you're connected." : "Counting last week's points."}</p>${back}`);
  if (!cup.in) {
    const l = [S.lead, ...S.team], p = ask.pick ??= [], most = Math.min(3, l.length);
    return sheet("The Friends' Cup", `<p>Pick ${most === 1 ? "your critter" : most === 2 ? "your two critters" : "three critters"} for this week. In the cup they're all the same level, so what matters is who you send against whom.</p>
    <div>${l.map((q, i) => `<button class="item" data-act="cuppick" data-i="${i}" aria-pressed="${p.includes(i)}">${img(q)}<span class="grow"><b>${esc(q.n)}</b><span class="${EL[q.el]}">${EL[q.el]}</span></span><span class="tick">${p.includes(i) ? "In" : ""}</span></button>`).join("")}</div>
    ${l.length < 3 ? `<p class="small">With three critters you'd have more to choose from. You can catch some first.</p>` : ""}<p class="small dim">They stay your three until ${cupEnd()}. You can still use them for everything else.</p>
    <button class="main" data-act="cupin"${p.length === most ? "" : " disabled"}>Enter the cup</button>${back}`);
  }
  const m = ask.cup !== 1 && cup.match(ask.cup);
  if (m && !Cup.done(m)) {
    const foe = cup.foe(m), mine = cup.mine(), left = [...m.t.keys()].slice(m.b.length).map(i => cup.k.look(...m.t[i])), nth = m.b.length + 1;
    return sheet(`${esc(m.n)}, battle ${nth} of 3`, `<div class="swap"><div>${img(foe)}<br>${esc(foe.n)}<br><span class="${EL[foe.el]}">${EL[foe.el]}</span></div></div>${left.length > 1 ? `<p class="small">After that: ${left.slice(1).map(q => `${esc(q.n)} (<span class="${EL[q.el]}">${EL[q.el]}</span>)`).join(", then ")}.</p>` : ""}
    <p>Who do you send? Each of yours goes once.</p><div>${cup.free(m).map(i => `<button class="item" data-act="cupgo" data-i="${i}">${img(mine[i])}<span class="grow"><b>${esc(mine[i].n)}</b><span class="${EL[mine[i].el]}">${EL[mine[i].el]}</span></span></button>`).join("")}</div><button class="quiet" data-act="cupback">Back to the table</button>`);
  }
  const on = cup.playing, riv = cup.rivals(), row = (key, n, sub) => {
    const had = cup.match(key), b = had && Cup.done(had) ? `<span class="small" style="flex:none">${pts(points(had))}</span>` : `<button data-act="cupopen" data-i="${key}"${(on && on !== had) || (!had && !cup.left) ? " disabled" : ""}${had ? ` class="main"` : ""}>${had ? "Carry on" : "Play"}</button>`;
    return `<div class="thing"><span><b>${n}</b><span class="small dim">${sub}</span></span>${b}</div>`;
  };
  const names = t => t.map(q => EL[cup.k.look(...q).el]).join(", ");
  return sheet("The Friends' Cup", `<p>${cup.left ? `${cup.left} of ${MATCHES} matches left, until ${cupEnd()}.` : `All ${MATCHES} played. The cup's decided on ${cupEnd()}.`} A point for every battle you win, and ${SWEEP} more if you win all three.</p>
  <ol class="rank">${cup.table().map(r => `<li${r.me ? ` class="me"` : ""}><i>${r.p}</i><span class="grow">${r.me ? "You" : esc(r.n)}<span class="small dim">${r.m} of ${MATCHES} played</span></span><b>${r.s}</b></li>`).join("")}</ol>
  ${riv.length ? `<h2>Friends</h2>${riv.map(f => row(f.key, esc(f.n), names(f.c.t) + (f.c.you && f.c.you[0] === c.w ? `. Against yours they won ${f.c.you[1]} of 3` : ""))).join("")}` : `<p class="small">${cup.state === "bad" ? "Can't reach the internet right now." : S.friends.some(f => f.dev === "phone") ? "No friends in it yet this week. They'll turn up here when they enter." : "Friends with the phone app turn up here when they enter."}</p>`}
  <h2>Villagers</h2><p class="small dim">They fill in when there aren't enough friends. They don't compete for the cup.</p>${cup.villagers().map(v => row(v.key, v.n, names(v.t))).join("")}
  <h2>Your three</h2>${three(cup.mine())}${back}`);
}
function cupAfter(won) {
  const m = cup.end(won); cup.turn(true); if (!m) { ask = { cup: 1 }; return; }
  if (!Cup.done(m)) { ask = { cup: m.k }; return; }
  const n = m.b.filter(r => r === 1).length; if (n > 1) snd.fx("found");
  talk = { name: `${esc(m.n)}: ${n} to ${3 - n}`, say: n === 3 ? `All three! That's 3 points, and ${SWEEP} more for the clean sweep.` : n === 2 ? "You took it. 2 points." : n === 1 ? `${esc(m.n)}'s three took it, but you got a point.` : `${esc(m.n)}'s three won all of them. It happens.`, no: "Back to the table", go2: () => { ask = { cup: 1 }; } };
}
function cupResult() {  // last week's, once, when there's a quiet moment
  const r = world.s.cup && world.s.cup.res; if (!r || talk || ask || picker || S.fight || S.wild || S.with || S.link || (raids && raids.r) || world.fish || !["world", "home", "friends"].includes(mode()) || !over.hidden || $("wipe")) return;
  delete world.s.cup.res; const pay = r.s * 5 + (r.won ? 150 : 0); if (pay) earn(pay);
  if (r.won) { world.s.home.own.cup = Math.max(1, owned("cup")); gain({ honeycake: 3 }); setTimeout(() => snd.fx("stone"), 300); } keepWorld();
  const again = r.won && cup.c.won.length > 1;
  talk = { name: r.won ? r.tie ? "You share the cup!" : "You won the cup!" : "Last week's cup", pic: r.won ? furnImg("cup") : "", say: `<span class="small">${r.l.map(q => `${place(q.p)}: ${q.me ? "<b>You</b>" : esc(q.n)}, ${pts(q.s)}`).join("<br>")}</span><br><br>${r.won ? again ? "There's a new date engraved on it." : "It's yours to keep. You can put it in your house." : r.of > 1 ? `${esc(r.l.filter(q => q.p === 1).map(q => q.n).join(" and "))} won it. A new one's started.` : `Nobody ${r.l[0].m ? "else " : ""}played, so there was no cup to win. A new one's started.`}`, got: r.won ? { honeycake: 3 } : null, no: r.won ? "Thank you" : "OK" };
  render();
}
function cupBeat() {
  if (!cup || document.hidden || S.fight || S.egg) return;
  cup.turn(!!(ask && ask.cup)); cupResult();
  if (!world.s.got.cup && !(shore && shore.c === 0 && !world.s.got.shore) && S.friends.some(f => f.dev === "phone") && mode() === "world" && !talk && !ask && !picker && !S.with && over.hidden && !world.s.in && !world.s.far && !$("wipe")) { world.s.got.cup = 1; keepWorld(); say("The village", "Somebody's put a table out by the fire, with a gold cup on it. A card says: \"For whoever's best by Saturday night. Friends only.\""); render(); }
}
// ---- the games, and the leaderboard ----
let odds = null, games = null, sentAt = 0, sentWhat = "", sentBack = null;
async function board(what) {
  const b = world.s.best, me = S.lead, line1 = what === "send" ? { name: S.name, creature: me.n, sp: me.sp, level: me.lv, caught: S.caught, rank: Math.min(9999, S.rank), steps: 0, week: 0, quick: b.quick || 0, snacks: b.snacks || 0, tries: b.tries || 0, maze: b.maze || 0 } : what;
  const body = JSON.stringify(line1); if (body === sentWhat && sentBack && Date.now() - sentAt < 60000) return sentBack;  // (just had it)
  try { const r = await line.ask("score", line.e.id + " " + line.ticket + "\n" + body), t = await r.text(); if (!r.ok) return t.includes("jump") ? t : null; sentWhat = body; sentAt = Date.now(); sentBack = t; return t; } catch (e) { return null; }
}
function openGames() { needGames(); games.open(); }
// ---- The Long Odds ----
let veraSaid = 0, tables = null, parlour = null; const reelPics = {};
const PICS = { rows: BERRIES, hold: ["buttercup", "whisker", "silverslip", "bream", "perch", "captain"], pot: ["sunberry", "honeycake", "lantern", "locket", "lavaglass", "starglass"] };
const FACES = [[12, 3], [33, 3], [58, 3], [71, 3], [20, 3]];  // who the locals bring along
function needOdds() {
  needGames(); odds ??= new Odds($("arcade"), { coins: () => world.s.coins, pay: n => { world.s.coins -= n; }, win: n => { world.s.coins = Math.min(99999, world.s.coins + n); }, s: () => world.s, save: keepWorld, fx: n => snd.fx(n), toast, pic, calm: () => calm.matches, today, off: () => !!world.s.nobets, closed: () => render(),
    symbols: m => PICS[m] ? reelPics[m] ??= PICS[m].map(k => thing(k).toDataURL()) : reelPics.a ??= [...[2, 24, 47, 61, 88].map(sp => pic(sp, 3)), furnPic("star").toDataURL()], critter: runner,
    tables: () => tables, parlour: () => parlour, hush: () => { toasts.length = 0; nextToast(); }, pet: () => S.lead.n, friends: () => clubFriends(), mates: () => clubFriends().length > 0 && !!line.ticket, call: (key, t) => parlour.call(key, t),
    prize: k => { if (k !== "plush") { gain({ [k]: 1 }); return k === "honeycake" ? "You got a honey cake!" : `You got ${/^[AEIOU]/.test(ITEMS[k].n) ? "an" : "a"} ${ITEMS[k].n.toLowerCase()}.`; } if (owned("plush") >= 4) { world.s.coins = Math.min(99999, world.s.coins + 25); keepWorld(); return "Another plush! You've got four, so Vera swaps it for 25 coins."; } world.s.home.own.plush = owned("plush") + 1; keepWorld(); return "The plush! You can put it in your house."; } });
}
const runner = r => JSON.parse(eng.str(x.cup_one(Math.floor(r() * 4294967296) >>> 0, Math.floor(r() * 4))));
const clubFriends = () => camps && S ? camps.friends(S.friends).map(f => ({ ...f, key: hex(f.theirs).slice(0, 10) })) : [];
const callFrom = f => { if (!parlour || !world || world.s.nobets || (tables && tables.r)) return null; const o = clubFriends().find(q => q.i === f.i), c = o && parlour.calls[o.key]; return c && !LATE.has(c.id) ? c : null; };
const myMove = f => { const o = parlour && clubFriends().find(q => q.i === f.i); if (!o) return null; for (const k in DUELS) { const v = parlour.view(o.key, k); if (v && v.mine && v.q.m) return [k, o.key]; } return null; };
function openMove(f) { const m = f && myMove(f); openOdds("duels"); if (m && odds.page === "duels") odds.duel(m.join(".")); }
function startClub() {
  needOdds();
  parlour = new Parlour({ s: () => world.s, now: () => Date.now(), camps: () => camps, friends: clubFriends, save: keepWorld, changed: () => { if (odds.on && odds.browsing) odds[odds.page](); render(); }, called: () => {},
    moved: (f, k, v) => { if (!odds.moved(f, k) && (v.over || v.mine)) toast(v.over ? v.won ? `${f.n} gave up. You win!` : `Your game with ${f.n} is over` : `${f.n} has made a move at ${DUELS[k].n.toLowerCase()}. It's your turn`); } });
  tables = new Tables(line, { name: () => S.name, face: () => [S.lead.skin, S.lead.st], local: i => FACES[i], keep: o => { if (o) keep.set("clTable", JSON.stringify(o)); else try { localStorage.removeItem("clTable"); } catch (e) {} },
    pay: n => odds.stake(n), win: n => odds.back(n), purse: () => Math.min(world.s.coins, Math.max(0, odds.spare)), raced: (seed, run, v) => { const R = race(seed, runner, run); return R.order[0] === v[0] ? Math.floor(v[1] * R.pays[v[0]]) : 0; },
    ended: (why, n) => odds.goodbye(why, n), changed: was => odds.news(was), uncall: () => parlour.uncall() });
  try { tables.back(JSON.parse(keep.get("clTable"))); } catch (e) { console.warn(e); }
}
async function sitDown(i, ask1) {  // a friend's called me to a table: is it still there?
  const f = S.friends[i], c = f && callFrom(f); if (!c || peeking || !line.ticket) return; peeking = true; let t; try { t = await tables.ask({ r: c.room, s: 0 }); } finally { peeking = false; }
  if (!Array.isArray(t)) { ASIDE.delete(c.id); if (!ask1) toast("Can't reach the table just now"); return; }
  if (!t[0] || t[0][1] > 60) { LATE.add(c.id); if (!ask1) toast("That table's closed"); render(); return; }
  if (tables.r || S.fight || (raids && raids.r) || talk || ask || picker) { ASIDE.delete(c.id); return; }
  const go = () => { if (c.g === "poker" && (odds.done || world.s.coins < 2)) { toast(odds.done ? "You've reached today's limit" : "You need a couple of coins to sit down"); return; } tables.join(c, f.n); if (c.g === "poker") tables.chips(); talk = null; openOdds("table"); };
  if (!ask1) { go(); return; }
  snd.fx("meet"); talk = { name: `${esc(f.n)}'s at The Long Odds`, say: `There's a chair for you at the ${{ poker: "poker", bj21: "blackjack", wheel: "roulette", races: "races" }[c.g]}${c.g === "races" ? "" : " table"}. Come and play?`, no: "Not now", more: [["Sit down", go, 1]] }; render();
}
function clubBeat() {
  tables.tick(eng.now()); tables.turn(eng.now()); odds.pulse(); const away = document.hidden; if (!away) parlour.turn(odds.on && (odds.page === "board" || odds.browsing) ? 2 : ["odds", "cards", "reels"].includes(world.s.in) ? 1 : 0);
  if (tables.r && !odds.on && !talk && !ask && !S.fight && !S.with && !S.wild && !(raids && raids.r) && !S.link && !S.egg && line.ticket && over.hidden && mode() !== "lock" && !(games && games.on)) openOdds("table");  // (back after a battle, or after the app was closed)
  if (away || tables.r || peeking || talk || ask || picker || S.with || S.fight || S.wild || S.egg || S.link || !line.ticket || (raids && raids.r) || (odds.on && (odds.st?.p || odds.anim)) || world.fish || (games && games.on && !odds.on)) return;
  const f = S.friends.find(f => { const c = callFrom(f); return c && !ASIDE.has(c.id); }); if (f) { ASIDE.add(callFrom(f).id); sitDown(f.i, true); }
}
function openOdds(g) {
  needGames(); if (!line.ticket || S.fight) return;
  needOdds(); odds.open(g);
}
function meetVera() {
  const s = world.s, broke = s.coins < 10 && !(s.odds && s.odds.bj) && s.got.vera2 !== today(), first = !s.got.vera; s.got.vera = 1;
  if (broke) { s.got.vera2 = today(); s.coins += 20; keepWorld(); snd.fx("coin"); say("Vera", "Cleaned out? Happens to the best of them. Here's twenty, on the house. Once a day, mind. Then try the pinball, where it's up to you."); return; }
  keepWorld(); say("Vera", first ? `Welcome to The Long Odds. It's coins only in here, the sort you find under bushes. Roulette and the races are out here, cards are through the left door, and slots through the right. If you've got friends, call them over. Lose ${LIMIT} in a day and I'll send you home myself.` : VERA[veraSaid++ % VERA.length]);
}
function betSwitch() {
  const s = world.s; return `<h2>Betting games</h2><p>${s.nobets ? "Cards, slots, roulette and races are off on this phone. The other games still work." : "Cards, slots, roulette and races at The Long Odds use the game's own coins, never real money. You can switch them off with a code."}</p>
  <div class="row" style="margin-top:8px"><input id="betCode" inputmode="numeric" maxlength="4" autocomplete="off" aria-label="Four-digit code" placeholder="${s.nobets ? "The code" : "Pick a 4-digit code"}" style="flex:1.4"><button data-act="bets">${s.nobets ? "Turn on" : "Turn off"}</button></div>`;
}
function needGames() {
  games ??= new Games($("arcade"), { x, S: () => S, pic, esc, fx: (n, k) => snd.fx(n, k), keep: keepWorld, get best() { return world.s.best; }, reward: xp => x.game_reward(xp), feed: n => x.game_feed(n), board });
}
// ---- fishing ----
let hooked = 0;  // when the line last came out: the tap that ends it isn't a tap on whatever's behind
function castAt(q) {
  const all = Object.entries(FISH).filter(([, f]) => f.at === q.land && (!f.night || S.night)), sum = all.reduce((n, [, f]) => n + f.w, 0);
  let r = Math.random() * sum, id = "boot", f = BOOT;
  const odd = Math.random();
  if (all.length && odd > .06) for (const [k, v] of all) { id = k; f = v; if ((r -= v.w) < 0) break; }
  if (q.land !== 9 && odd > .92) id = "wild";
  const [a, b] = f.size, size = Math.round((a + (b - a) * Math.pow(Math.random(), 1.6)) * 2) / 2, wet = world.weather(landNow()) === "rain";
  snd.fx("cast"); setTimeout(() => snd.fx("plop"), 380);
  world.cast(q, { id, size, hard: id === "wild" ? 1 : f.hard, a: Math.random() * 6, wait: (wet ? 1500 : 2200) + Math.random() * (wet ? 2600 : 4600), from: q }, performance.now());
}
function fishSay(what, n) {
  if (what === "dip") snd.fx("plop");
  if (what === "bite") { snd.fx("bite"); try { navigator.vibrate?.(120); } catch (e) {} if (!keep.get("clFished")) toast("Now! Pull!"); }
  if (what === "reel" && !keep.get("clFished")) toast("Hold to go up, let go to drop. Stay in the green.");
  if (what === "click") snd.fx("reel", n);
}
function fishEnd(how, f) {
  hooked = performance.now();
  if (how === "left") return;
  if (how === "early") { toast("You wound it in. Wait for the float to go under."); return; }
  if (how === "slow") { snd.fx("no"); toast("It got the bait and you got nothing."); return; }
  if (how === "lost") { snd.fx("no"); toast("It slipped off."); return; }
  keep.set("clFished", "1");
  if (f.id === "wild") { snd.fx("meet"); snd.want = "battle"; toast("That's not a fish."); wipe(() => { if (x.meet()) tally("meet"); }); return; }
  const I = ITEMS[f.id], s = world.s, l = s.log[f.id], fresh = !l, big = l && f.size > l[1];
  s.log[f.id] = [(l ? l[0] : 0) + 1, Math.max(f.size, l ? l[1] : 0)]; gain({ [f.id]: 1 }); snd.fx(fresh ? "win" : "join");
  const n = Object.keys(s.log).filter(k => FISH[k]).length;
  talk = { name: I.n, pic: bigIcon(f.id), say: `${f.size} inches. ${I.d}${f.id === "boot" ? "" : fresh ? `<br><b>New in your fish log: ${n} of ${Object.keys(FISH).length}.</b>` : big ? "<br><b>Your biggest yet!</b>" : ""}`, no: "Keep it",
    more: [["Cast again", () => castAt(f.from), 1], ...(f.id === "boot" ? [] : [["Let it go", () => { if (s.bag[f.id] && !--s.bag[f.id]) delete s.bag[f.id]; keepWorld(); x.snack(0, 4); snd.fx("plop"); toast(`${S.lead.n} waves at it`); }]])] };
}
const bigIcon = id => icon(id).replace("<img ", `<img style="width:108px;height:108px;image-rendering:pixelated" `);
function logPage() {
  const s = world.s, place = { 0: "Meadow", 1: "Lakeside", 3: "Woods", 5: "Deep Wilds", 9: "Your pond" };
  return sheet("Fish log", `<p class="small">${Object.keys(s.log).filter(k => FISH[k]).length} of ${Object.keys(FISH).length} kinds.</p>${Object.entries(FISH).map(([k, f]) => { const l = s.log[k]; return `<div class="thing"${l ? "" : ` style="opacity:.75"`}>${l ? icon(k) : icon(k).replace("<img ", `<img style="filter:brightness(0) opacity(.5)" `)}<span><b>${l ? f.n : "?"}</b><span class="small dim">${place[f.at]}${f.night ? ", after dark" : ""}${l ? `. Caught ${l[0]}, biggest ${l[1]} in.` : ""}</span></span></div>`; }).join("")}<button class="main" data-act="close">Close</button>`);
}
for (const [k, on] of [["pointerdown", true], ["pointerup", false], ["pointercancel", false], ["pointerleave", false]]) $("actBtn").addEventListener(k, e => { if (world && world.fish) { if (on) try { $("actBtn").setPointerCapture(e.pointerId); } catch (q) {} world.pull(on); } });
addEventListener("blur", () => world && world.fish && world.pull(false));
// the pad: hold a side, or slide from one to another
let padOn = null;
function pad(d) { if (world) world.want = d; if (d === padOn) return; padOn = d; $("pad").querySelectorAll("i").forEach(i => i.classList.toggle("on", i.className[0] === (d || "-")[0])); }
const padAt = e => { const r = $("pad").getBoundingClientRect(), dx = e.clientX - r.left - r.width / 2, dy = e.clientY - r.top - r.height / 2; pad(Math.hypot(dx, dy) < 14 ? null : Math.abs(dx) > Math.abs(dy) ? dx < 0 ? "left" : "right" : dy < 0 ? "up" : "down"); };
$("pad").addEventListener("pointerdown", e => { e.preventDefault(); $("pad").setPointerCapture(e.pointerId); padAt(e); });
$("pad").addEventListener("pointermove", e => { if ($("pad").hasPointerCapture(e.pointerId)) padAt(e); });
for (const k of ["pointerup", "pointercancel", "lostpointercapture"]) $("pad").addEventListener(k, () => pad(null));
for (const k of ["touchstart", "contextmenu"]) $("deck").addEventListener(k, e => { if (e.target.closest("#pad") || k === "contextmenu") e.preventDefault(); }, { passive: false });
const KEY = { ArrowUp: "up", ArrowDown: "down", ArrowLeft: "left", ArrowRight: "right", w: "up", s: "down", a: "left", d: "right" };
document.addEventListener("keydown", e => { if (!S || mode() !== "world" || !over.hidden || e.metaKey || e.ctrlKey) return; if (KEY[e.key]) { e.preventDefault(); pad(KEY[e.key]); } if ((e.key === " " || e.key === "e") && world.fish) { e.preventDefault(); if (!e.repeat) world.pull(true); return; } if ((e.key === " " || e.key === "e") && document.activeElement?.tagName !== "BUTTON") { e.preventDefault(); $("actBtn").click(); } });
document.addEventListener("keyup", e => { if ((e.key === " " || e.key === "e") && world && world.fish) world.pull(false); if (KEY[e.key] && padOn === KEY[e.key]) pad(null); });
addEventListener("blur", () => pad(null));

// ---- what buttons do ----
const now = () => { const q = eng.state(); q.news.forEach(toast); return q; };  // (asking for the news takes it, so pass it on)
const pickOne = (title, lead, go) => { picker = { title, lead, go }; };
const LINKSAY = { 1: "Looking for that code", 4: "No such code. Check the letters, or ask for a new one.", 5: "That code has been used, or it's too old." };
const val = id => $(id)?.value.trim() || "";
const goes = i => i < 0 ? S.lead : S.team[i];
const acts = {
  loud(v) { const [k, i] = v.split(","); keep.set(k, i); snd.set(k === "clMusic" ? "music" : "noise", k === "clMusic" ? LOUD[+i] : LOUD[+i] / .65 * .8); if (k === "clNoise") snd.fx("join"); },
  here() { keep.set("clHere", "1"); },
  restoreOn() { restoring = true; lockSay = ""; }, restoreOff() { restoring = false; lockSay = ""; },
  async unlock() {
    const c = val("codeIn").replace(/\D/g, "");
    if (c.length !== 6) { lockSay = "The code has 6 digits."; return; }
    lockSay = "Checking";
    render();
    const r = await line.unlock(c);
    lockSay = { ok: "", code: "That isn't this app's code. Check the ID you sent.", wait: "Too many wrong tries. Wait an hour.", net: "Couldn't reach the server. Try again in a minute." }[r];
    if (r === "ok") { saves.s.setItem("cl.ticket", btoa(line.ticket)); toast("Unlocked!"); }
  },
  async restore() {
    lockSay = "Looking for your backup"; const t = val("backIn");
    render();
    const r = await backup.restore(t);
    if (r === "ok") { gone = true; location.reload(); return; }
    lockSay = { code: "The code has 16 letters and numbers.", none: "No backup matches that code.", wait: "Too many wrong tries. Wait an hour.", net: "Couldn't reach the server. Try again in a minute." }[r];
  },
  egg() { snd.fx("egg", S.taps); wobble = performance.now(); navigator.vibrate?.(20); if (x.egg_tap()) { hop = performance.now(); x.set_name(eng.give(val("nameIn") || S.name)); S = eng.state(); snd.fx("hatch"); toast(`${S.lead.n} hatched!`); tab = "world"; startWorld(); } },
  name() { const n = val("nameIn"); if (n) { x.set_name(eng.give(n)); toast("Name saved"); document.activeElement?.blur(); } },
  tab(i) { tab = i; friend = -1; note = ""; ask = null; }, seg(i) { seg = i; },
  feed() { if (x.feed()) snd.fx("eat"); else toast(`${S.lead.n} is full`); },
  play() { if (x.play()) { hop = performance.now(); snd.fx("play"); } else if (S.food < 5) toast(`${S.lead.n} is too hungry to play`); },
  look() { if (world.fish || performance.now() - hooked < 500) return; const a = world.facing(); if (a) meetSomeone(a); },
  map() { talk = { name: "The Reach", say: world.s.far ? "You're somewhere that isn't on it." : "White is you, orange is the campfire. Lit stones are gold. Places you haven't been are dark.", map: true, no: "Close" };
    if (job("jonah")?.done && !world.s.far) { talk.say = "White is you, orange is the campfire, gold is a lit stone. Whistle for Jonah to go to:"; talk.more = [["The village", () => ferry(-1)], ...LANDS.map((n, i) => [n, () => ferry(i), 0, i]).filter(q => world.s.lit >> q[3] & 1)]; } },
  talkmore(i) { const f = talk.more[+i][1]; talk = null; f(); },
  games() { openGames(); }, visit() { visitCamp(friend); },
  unfriend() {
    const f = S.friends[friend], i = friend; say(`Remove ${esc(f.n)}?`, "You won't be able to chat, battle, trade or visit each other. To be friends again, you'd link up with a new code.", "Remove", "Keep them", async () => {
      const raw = camps && f.dev === "phone" ? camps.raw(i, false) : null, box = raw && await camps.farewell(raw);
      if (S.friends[i]?.n !== f.n || !x.unfriend(i)) { toast("A trade or battle with them is still finishing"); return; }
      if (box) { world.s.camp.drop.push(box, await cup.keys(raw)); keepWorld(); } friend = -1; toast(`${f.n} is off your list`); render();
    });
  },
  leave1(k) { const s = world.s, c = world.camp, v = s.camp.gave[c.n + c.i] || [today(), 0], n = val("giftNote"); if (!s.bag[k] || v[1] >= GIFTS) return; if (!--s.bag[k]) delete s.bag[k]; s.camp.gave[c.n + c.i] = [today(), v[1] + 1]; ask = null; snd.fx("join"); toast(`${ITEMS[k].n} left for ${c.n}`); post(k, n).then(ok => { if (!ok) { s.bag[k] = (s.bag[k] || 0) + 1; keepWorld(); } }); },
  sendrose(i) {
    const f = S.friends.find(q => q.i === +i), s = world.s; if (!f || !s.bag.rose || rosesLeft(f) <= 0) return;
    const n = val("giftNote"), k = f.n + f.i; if (!--s.bag.rose) delete s.bag.rose; s.camp.gave[k] = [today(), GIFTS - rosesLeft(f) + 1]; keepWorld(); snd.fx("join"); toast(`A rose is on its way to ${f.n}`);
    post("rose", n, { i: f.i, n: f.n }).then(ok => { if (!ok) { gain({ rose: 1 }); toast("That didn't go. You've got your rose back."); } });
  },
  bets() {
    const v = val("betCode"), s = world.s; if (!/^\d{4}$/.test(v)) { toast("The code is four numbers"); return; }
    if (s.nobets && s.nobets !== v) { snd.fx("no"); toast("That's not the code"); return; }
    if (s.nobets) delete s.nobets; else { s.nobets = v; if (tables && tables.r) tables.leave(); } keepWorld(); toast(s.nobets ? "Betting games are off. Remember the code" : "Betting games are on");
  },
  sign() { world.s.camp.sign = val("signIn"); keepWorld(); toast("Your sign's up"); },
  cup() { ask = { cup: 1 }; cup.turn(2); }, cupback() { ask = { cup: 1 }; },
  cuppick(i) { const p = ask.pick, k = p.indexOf(+i); if (k >= 0) p.splice(k, 1); else { if (p.length >= Math.min(3, S.team.length + 1)) p.shift(); p.push(+i); } },
  cupin() { const l = [S.lead, ...S.team]; if (cup.enter(ask.pick.map(i => l[i]))) { snd.fx("join"); toast("You're in the cup"); cup.turn(2); } ask = { cup: 1 }; },
  cupopen(k) { const m = cup.open(k); if (m) ask = { cup: k }; },
  cupgo(i) {
    const m = cup.match(ask.cup), q = m && !Cup.done(m) && cup.c.t[+i]; if (!q || $("wipe")) return;
    snd.fx("meet"); snd.want = "rival"; ask = null;
    wipe(() => { const o = m.t[m.b.length % m.t.length]; if (x.cup_fight(q[0], q[1], o[0], o[1])) { cup.begin(m, +i); duel = { cup: 1, name: m.n }; } else { toast("Finish what you're doing first"); ask = { cup: m.k }; } });
  },
  attacks(d) { ask = { atk: +d }; }, atk1(id) { const c = everyone().find(q => q.d === ask.atk), no = c && skills.toggle(c, +id); if (no) { snd.fx("no"); toast(no); } },
  bag() { ask = { bag: 1 }; }, log() { ask = { log: 1 }; },
  livein(id) { moveIn(ask.c, id); },
  buy(k) { const s = world.s, c = k === "honeycake" ? 12 : k === "rod" ? 30 : FURN[k].c; if (s.coins < c) return; s.coins -= c; if (k === "honeycake") s.bag[k] = (s.bag[k] || 0) + 1; else if (k === "rod") s.rod = 1; else s.home.own[k] = owned(k) + 1; keepWorld(); snd.fx("coin"); toast(k === "honeycake" ? "A honey cake, still warm" : k === "rod" ? "A fishing rod! Face some water and tap Fish." : `${FURN[k].n}: at your place now`); },
  sell(k) { const s = world.s; if (!s.bag[k]) return; if (!--s.bag[k]) delete s.bag[k]; s.coins += ITEMS[k].c || 2; keepWorld(); snd.fx("coin"); },
  place(k) { const a = ask.place, F = FURN[k]; ask = null; for (let j = 0; j < F.d; j++) for (let i = 0; i < F.w; i++) { const X = a.x - i, Y = a.y - j; if (!fits(world.room, k, X, Y)) continue; const cover = (x1, y1) => !F.flat && x1 >= X && y1 >= Y && x1 < X + F.w && y1 < Y + F.d; if (cover(world.s.x, world.s.y)) continue; putIn(world.s.in).push([k, X, Y]); world.furnish(); world.pals = world.pals.filter(p => !cover(p.x, p.y)); keepWorld(); snd.fx("door"); return; } toast("It doesn't fit there. Try a bit more room."); }, run() { world.s.run = world.s.run ? 0 : 1; keepWorld(); }, dress(f) { world.s.fit = f || null; keepWorld(); },
  give2(id) { const s = world.s, I = ITEMS[id]; if (!s.bag[id]) return; if (id === "honeycake") { x.treat(); toast("Next 3 battles out here, the hits land harder"); } else { const love = I.fish || I.loves < 0 || I.loves === S.lead.el; if (!x.snack(I.fish ? 25 : 12, love ? 15 : 6)) return; toast(love ? `${S.lead.n} loves it!` : `${S.lead.n} eats it up`); } snd.fx("eat"); if (!--s.bag[id]) delete s.bag[id]; keepWorld(); },
  talkyes() { const t = talk; talk = null; t.go(); }, talkno() { const t = talk; talk = null; if (t && t.go2) t.go2(); },
  keep(i) { x.keep(+i); snd.fx(+i ? "join" : "tap"); if (+i && [1, 2].includes(now().fight?.joined)) tally("keep"); }, wear(i) { world.s.look = +i; keepWorld(); },
  wfight(i) { x.wild_fight(+i); }, wpick() { pickOne("Who goes?", true, i => x.wild_fight(i)); }, wleave() { x.wild_leave(); },
  move(i) { snd.fx("tap"); x.move(+i); }, fclose() { const f = S.fight; for (const [n, r] of skills.end(f)) toast(`${n} is now rank ${r}`); x.fight_close(); if (f.wild && !f.npc && f.won) { tally("beat"); earn(3 + (f.them.lv >> 2)); } if (f.npc && duel) afterDuel(!!f.won); else duel = null; },
  renick() { ask.nick = 1; }, nickback() { ask.nick = 0; },
  nickset() { const s = world && world.s, c = ask.c, v = val("nickIn").replace(/[\u0000-\u001f]/g, "").slice(0, 14).trim(); if (!s) return; const all = [S.lead, ...S.team, ...eng.json("box_json")].map(q => String(q.d)); for (const d of Object.keys(s.nick)) if (!all.includes(d)) delete s.nick[d]; if (v && v !== c.nick) s.nick[c.d] = v; else delete s.nick[c.d]; keepWorld(); ask.nick = 0; },
  critter(k) { const c = k === "lead" ? S.lead : k[0] === "t" ? S.team[+k.slice(1)] : eng.json("box_json")[+k.slice(1)]; ask = { k, c }; },
  close() { ask = null; }, sure() { ask.sure = true; },
  lead(i) { x.lead(+i); ask = null; toast(`${now().lead.n} is out with you now`); }, tobox(i) { if (S.box >= 60) toast("Your box is full"); x.to_box(+i); ask = null; }, toteam(i) { x.to_team(+i); ask = null; }, letgo(i) { x.let_go(+i); ask = null; },
  friend(i) { friend = +i; note = ""; },
  async bellon() { const r = await bell.turnOn(S.friends); toast(r === "on" ? "Notifications are on" : r === "no" ? "Your phone said no to notifications" : "That didn't work. Check your internet and try again."); render(); },
  async belloff() { await bell.turnOff(); toast("Notifications are off"); render(); }, async belltest() { toast(await bell.test() ? "Sent. It should buzz in a moment." : "It couldn't be sent. Turn them off and on again."); },
  bellhide() { keep.set("clBellNo", "1"); },
  raid() { findBoss(); }, raidjoin(i) { answerCall(+i); }, sitdown(i) { sitDown(+i); }, mymove() { openMove(S.friends[friend]); }, raidgo() { if (!raids.start()) toast("Wait for a friend to join"); else snd.fx("special"); }, rmove(i) { snd.fx("tap"); raids.move(+i); }, raiddone() { raids.end(); },
  raidleave() { if (raids.lobby) { raids.leave(); return; } talk = { name: "Leave the raid?", say: "The others go on without you, and you don't get a prize.", no: "Stay", more: [["Leave", () => raids.leave()]] }; },
  raidtext() { navigator.share({ text: `I found a boss in Critterlink! Open the app and join me: ${location.href.split("#")[0]}` }).catch(() => {}); },
  battle() { pickOne("Who goes?", true, i => { skills.bring(goes(i), x); if (!x.ask_battle(friend, i)) toast("Not right now"); }); },
  trade() { pickOne("Who would you give?", false, i => { ask = { give: i }; }); },
  pick(i) { const p = picker; picker = null; p.go(+i); },
  unpick() { picker = null; }, offer(g) { const r = x.ask_trade(friend, ask.give, +g); ask = null; if (r === 2) toast("Another trade is still finishing"); if (r === 3) toast("Your team and box are full"); },
  own(i) { x.own_set(friend, +i); toast(+i ? "Now say the same over there: tap MY PHONE" : "Just a friend now"); }, ownnew(i) { x.own_set(S.askOwn, +i); },
  send() { if (!S.team.length) { toast("One has to stay with you. Catch another first."); return; } pickOne(`Who goes to your ${S.friends[friend].dev}?`, true, i => { if (x.send_own(friend, i) === 2) toast("Another trip is still finishing"); }); },
  takeout(d) { x.answer(1, -1); const i = S.team.findIndex(c => c.d === +d); if (i >= 0) { x.lead(i); toast(`${now().lead.n} is out with you now`); } },
  yes() { x.answer(1, -1); }, no() { x.answer(0, 0); }, give(i) { x.answer(1, +i); }, accept() { pickOne("Who goes?", true, i => { skills.bring(goes(i), x); x.answer(1, i); }); },
  makecode() { x.code_make(0); }, newcode() { x.code_make(1); toast("New code made. The old one stops working."); },
  share() { navigator.share({ text: `Link with me on Critterlink! My code is ${S.code} (works once, today). App: ${location.href.split("#")[0]}` }).catch(() => {}); },
  async copy(t) { try { await navigator.clipboard.writeText(t); toast("Copied"); } catch (e) { toast("Couldn't copy. Press and hold the code instead."); } },
  linkyes() { x.code_answer(1); note = ""; }, linkno() { x.code_answer(0); note = ""; },
  showcode() { ask = "code"; }, async backup() { note = "Backing up"; render(); note = await backup.save() ? "Backed up." : "Couldn't back up. Check your internet."; },
  async install() { installer.prompt(); installer = null; },
};
document.addEventListener("click", async e => {
  const b = e.target.closest("[data-act]");
  if (!b || b.disabled) return;
  held = false;
  touched = performance.now();
  if (!["egg", "feed", "play", "look", "talkyes", "loud", "move", "keep", "unlock", "give2", "talkmore", "buy", "sell", "place"].includes(b.dataset.act)) snd.fx("tap");
  await acts[b.dataset.act](b.dataset.i);
  render();
});
document.addEventListener("pointerdown", () => { held = true; clearTimeout(holdTimer); holdTimer = setTimeout(() => { held = false; }, 1500); }, true);
for (const k of ["pointerup", "pointercancel"]) document.addEventListener(k, () => { clearTimeout(holdTimer); holdTimer = setTimeout(() => { held = false; }, 60); }, true);
document.addEventListener("keydown", e => { if (e.key === "Escape" && !over.hidden) { over.querySelector("[data-act=close],[data-act=unpick]")?.click(); } });
document.addEventListener("submit", e => {
  e.preventDefault();
  if (e.target.id === "chatbar") { const t = val("chatText"); if (t) { x.chat_say(friend, eng.give(t.replace(/[\u2018\u2019]/g, "'").replace(/[\u201c\u201d]/g, '"'))); $("chatText").value = ""; } }
  if (e.target.id === "linkForm") { const r = x.code_type(eng.give(val("linkIn"))); note = r === 0 ? "A code has 9 letters, like BCD-FGH-JKL." : r === 2 ? "That's your own code." : LINKSAY[1]; document.activeElement?.blur(); }
  render();
});

// ---- coming and going ----
let gone = false, savedAt = Date.now();
function beat() {
  if (gone) return;
  x.tick();
  line.turn(eng.now());
  render();
  if (bell && !document.hidden) { bell.turn(S.friends); if (cameFrom) goFrom(); }
  if (world) partyBeat();
  if (shore && shore.c === 0 && !world.s.got.shore && mode() === "world" && !talk && !ask && !picker && !S.with && over.hidden && !world.s.in && !world.s.far && !$("wipe")) { world.s.got.shore = 1; keepWorld(); say("The village", "Corvin's by the fire, walking up and down. He's got something on his mind, and he keeps looking round for you."); render(); }
  if (world) { cupBeat(); learnBeat(); }
  if (tables && world && !S.egg) clubBeat();
  if (raids) { raids.tick(eng.now()); raids.turn(eng.now(), S.friends); raidCalls(); }
  if (camps && world && !document.hidden) { camps.turn(eng.now(), S.friends, world.s.camp); visitors(); }
  if (newer && !(raids && raids.r) && !(tables && tables.r) && !talk && !ask && !picker && !S.fight && !S.with && !S.wild && !S.link && !(games && games.on) && !(world && world.fish) && !S.egg) { newer = false; talk = { name: "There's a new version", say: "It's ready to go. Your critters stay just as they are.", no: "Later", more: [["Open it now", () => { x.tick(); if (world) keepWorld(); location.reload(); }, 1]] }; render(); }
  if (S.link === 4 || S.link === 5) { note = LINKSAY[S.link]; toast(note); }
  if (!S.link && note === LINKSAY[1]) note = "";
  if (line.state === "locked" && line.ticket) { line.ticket = ""; line.state = "idle"; saves.s.removeItem("cl.ticket"); lockSay = "Please unlock the app again."; }
  if (!S.egg && line.ticket && (Date.now() - savedAt > (saves.touched ? 120000 : 1800000))) { savedAt = Date.now(); backup.save(); }
}
async function main() {
  saves = new Saves(localStorage);
  const t0 = Date.now() - 1000;
  eng = await new Engine(saves, { now: () => Date.now() - t0 }).start(await (await fetch("game.wasm")).arrayBuffer());
  x = eng.x;
  const had = saves.get("ticket");
  line = new Line(eng, keep.get("clServer") || "", had ? new TextDecoder().decode(had) : "");
  backup = new Backup(line, saves);
  fetch("../board.txt", { cache: "no-cache" }).then(r => r.ok ? r.text() : "").then(t => { t = t.trim(); if (/^https:\/\//.test(t) || debug.get("server")) { line.server = debug.get("server") || t; keep.set("clServer", line.server); } }).catch(() => {});
  S = eng.state();
  if (!S.egg) startWorld();
  startBell();
  startRaids();
  layout(); render(); layout();
  addEventListener("resize", () => { if (document.activeElement?.tagName !== "INPUT") layout(); });
  setInterval(beat, 250);
  requestAnimationFrame(frame);
  document.addEventListener("visibilitychange", () => {
    if (gone) return;
    snd.hush(document.hidden);
    if (document.hidden) { x.tick(); if (!line.leaving()) bell.away(); if (saves.touched && !S.egg && Date.now() - savedAt > 60000) { savedAt = Date.now(); backup.save(); } if (world) keepWorld(); } else bell.clear();
  });
  navigator.storage?.persist?.();
}
addEventListener("beforeinstallprompt", e => { e.preventDefault(); installer = e; });
if ("serviceWorker" in navigator && !debug.get("nosw")) {
  let had = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.register("sw.js").then(r => { let at = Date.now(); document.addEventListener("visibilitychange", () => { if (!document.hidden && Date.now() - at > 1800000) { at = Date.now(); r.update().catch(() => {}); } }); }).catch(() => {});
  navigator.serviceWorker.addEventListener("controllerchange", () => { if (had) newer = true; had = true; });  // a new version is in: offer it when there's a quiet moment
}
const stuck = (t, m) => { view.className = ""; view.innerHTML = `<div class="page" style="bottom:0"><h1>${t}</h1><p>${m}</p></div>`; };
// One copy at a time: two would each think they have your critters.
const go = () => main().catch(e => { console.error(e); stuck("Critterlink couldn't start", "Close it and open it again. If your browser is in private mode, use a normal window, because the game has to save."); });
const claim = left => navigator.locks.request("critterlink", { ifAvailable: true }, l => { if (!l && left) { setTimeout(claim, 500, left - 1); return; } if (!l) { stuck("Already open", "Critterlink is open in another tab or window. Use that one, or close it and reload this page."); return; } go(); return new Promise(() => {}); });
if (navigator.locks) claim(4); else go();  // (a page that's just closing lets go in a moment)
