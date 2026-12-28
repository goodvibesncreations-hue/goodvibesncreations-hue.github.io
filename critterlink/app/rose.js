// Valentine's Day in the Reach (events.h says when): rose lanterns, petals on the wind, Romy's flower cart,
// roses to send to friends, and a card somebody forgot to sign.
import { FOLK } from "./folk.js";
export const ROMY = { id: "romy", name: "Romy", x: 58, y: 48, d: "down", look: ["#c48a62", "#b8562f", "#8e1f3f", "#28304f", 2] };
export const FREE = 3, PRICE = 10;  // roses she gives you on the day, and what the next ones cost
const COL = ["#ce244c", "#f6607c", "#ffb0b0", "#96163c"], PINK = ["#ff6f91", "#ffd0d8", "#d92d50", "#facc48"];
// Petals, over everything. n: how many
export function petals(g, w, h, t, calm, n = Math.round(w * h / 6500)) {
  if (calm) t = 0;
  for (let i = 0; i < n; i++) {
    const a = (Math.imul(i + 3, 2654435761) >>> 0) / 4294967296, b = (Math.imul(i + 7, 1597334677) >>> 0) / 4294967296, turn = Math.sin(t / (520 + a * 500) + i * 2.1);
    const y = Math.round(((b * h * 5 + t * (.026 + a * .03)) % (h + 12) - 6) / 2) * 2, x = Math.round(((a * w * 7 + t * .012 + 22 * Math.sin(t / 1300 + i)) % (w + 12) - 6) / 2) * 2, c = COL[i & 3];
    g.fillStyle = c; if (Math.abs(turn) > .55) g.fillRect(x, y, 6, 2); else { g.fillRect(x, y, 4, 4); g.fillRect(x + (turn > 0 ? 4 : -2), y + 2, 2, 2); }
  }
}
// The square: lanterns on strings, and the cart (one step wide, by its foot)
export function deck(g, cx, cy, T, t, calm, up, glow) {
  const post = [[52, 47.6], [60, 46.4], [68, 47.6], [54, 53.4], [60, 54.4], [66, 53.4]], lines = [[0, 1], [1, 2], [3, 4], [4, 5]];
  for (const [x, y] of post) up.push([y * T + 2, () => { const X = Math.round(x * T - cx), Y = Math.round(y * T - cy); g.fillStyle = "#4a3a33"; g.fillRect(X - 2, Y - 62, 4, 62); for (let i = 0; i < 6; i++) { g.fillStyle = "#3d7a46"; g.fillRect(X - 4 + (i & 1) * 4, Y - 8 - i * 9, 4, 4); if (i % 2) { g.fillStyle = COL[i >> 1]; g.fillRect(X - 6 + (i & 2) * 3, Y - 12 - i * 9, 6, 6); g.fillStyle = "#ffd0d8"; g.fillRect(X - 4 + (i & 2) * 3, Y - 12 - i * 9, 2, 2); } } }]);
  lines.forEach(([p, q], l) => {
    const [x0, y0] = post[p], [x1, y1] = post[q], at = u => [(x0 + (x1 - x0) * u) * T, (y0 + (y1 - y0) * u) * T - 60 + 26 * 4 * u * (1 - u) + (calm ? 0 : 1.5 * Math.sin(t / 1100 + u * 5 + l))];
    for (let i = 1; i < 8; i += 2) { const [X, Y] = at(i / 8); glow.push([X, Y + 12, 42, ["255,130,150", "255,190,150"][(i >> 1) + l & 1], .14]); }
    up.push([1e6 + l, () => {
      g.fillStyle = "#28304f"; for (let i = 0; i <= 64; i++) { const [X, Y] = at(i / 64); g.fillRect(Math.round((X - cx) / 2) * 2, Math.round((Y - cy) / 2) * 2, 4, 2); }
      for (let i = 1; i < 8; i++) {  // paper hearts and round ones, in turn
        const [X, Y] = at(i / 8), a = Math.round((X - cx) / 2) * 2, b = Math.round((Y - cy) / 2) * 2, c = PINK[(i + l) % 4]; g.fillStyle = "#28304f"; g.fillRect(a - 2, b + 2, 4, 2); g.fillStyle = c;
        if (i % 2) { g.fillRect(a - 8, b + 4, 6, 6); g.fillRect(a + 2, b + 4, 6, 6); g.fillRect(a - 8, b + 6, 16, 4); g.fillRect(a - 6, b + 10, 12, 2); g.fillRect(a - 4, b + 12, 8, 2); g.fillRect(a - 2, b + 14, 4, 2); g.fillStyle = "rgba(255,255,255,.55)"; g.fillRect(a - 6, b + 6, 2, 2); }
        else { g.fillRect(a - 6, b + 4, 12, 12); g.fillRect(a - 4, b + 16, 8, 2); g.fillStyle = "rgba(255,255,255,.55)"; g.fillRect(a - 4, b + 6, 2, 8); }
      }
    }]);
  });
}
export function cart(g, X, Y) {
  const p = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(X + x * 2, Y + y * 2, w * 2, h * 2); }, rose = (x, y, c) => { p(x, y, 4, 4, c); p(x + 1, y + 1, 2, 1, "#ffd0d8"); p(x + 1, y + 4, 1, 3, "#3d7a46"); };
  p(0, -14, 1, 24, "#6b4a36"); p(17, -14, 1, 24, "#6b4a36"); p(-2, -18, 22, 6, "#28304f"); for (let i = 0; i < 5; i++) { p(-1 + i * 4, -17, 4, 4, i % 2 ? "#fff0e4" : "#ce244c"); p(i * 4, -13, 2, 1, i % 2 ? "#fff0e4" : "#ce244c"); }
  p(1, -3, 7, 8, "#2d6b3c"); p(10, -3, 7, 8, "#2d6b3c"); [[0, -5], [4, -7], [8, -5], [12, -7], [14, -4]].forEach(([x, y], i) => rose(x, y, COL[i % 4])); rose(2, -1, "#f6607c"); rose(11, -1, "#fff0e4");
  p(-1, 3, 20, 8, "#28304f"); p(0, 4, 18, 6, "#a8703f"); p(0, 4, 18, 1, "#d9b07c"); p(0, 7, 18, 1, "#7a5638"); for (const x of [2, 11]) { p(x, 9, 5, 5, "#28304f"); p(x + 1, 10, 3, 3, "#8d91b8"); p(x + 2, 11, 1, 1, "#28304f"); }
}
// ---- the card nobody signed ----
export const CARD = "Yours is the only window lit on my walk home. I've started taking the long way round, so it lasts.";
const LUZ = FOLK.find(p => p.id === "luz"), HUGO = FOLK.find(p => p.id === "hugo");
export const SAID = {
  romy: ["Roses, free to a good home. Finding the home's up to you. Three to start with. Send them to somebody, or don't, and feel a bit silly about it all year.", "Red's the classic. Pink's for when you'd like to deny it later.", "Fourteen years I've had this cart. I've seen four weddings start here, and one very quiet argument."],
  found: [["Romy", "That? It was in the cart this morning, tucked in behind the good ones. There's no name on it. There's no name for who it's for, either."], ["The card", CARD],
    ["Romy", "Now, I can deliver to a door. I can't deliver to a window. Find me whose it is, would you? Ask Maro. He's up all night with that fire."]],
  maro: [["Maro", "A window that's lit all night? Not in this village. We're asleep by ten, and proud of it."],
    ["Maro", "But when the wind's right, I can pick up one thing on the old set after midnight. Slow songs, and somebody saying what time it is. That's out in Static City. That's Luz."]],
  luz: [["Luz", "\"The only window lit.\" Well, that's me. I leave the lamp on so the mast won't feel alone. That's what I tell people. There aren't any people."],
    ["Luz", "The long way round. So somebody's been out there. Somebody's been walking past and listening, and I've been telling them the weather."],
    ["Luz", "I'm keeping this. Find out who still walks home in this city, will you? There can't be many of us left. And don't say anything clever to them. Just find out."]],
  hugo: [["Hugo", "What card?"], ["Hugo", "All right. That card. I didn't give it to anyone. I put it in a cart full of flowers and hoped it'd get rained on. That was the whole plan. I was happy with the plan."],
    ["Hugo", "I came to this city for the rent. I stayed for a voice saying it's ten past two and there's nobody on the roads. There was, though. It was me."],
    ["Hugo", "What would I even say to her? I know every song she likes, and I don't know if she takes sugar.", [["Say that", "That's a terrible line. That's the best one I've got, isn't it?"], ["Ask her to dance", "Dance! I've got the knees of a much older building."]]],
    ["Hugo", "There's music at the fire in the village. If somebody were to hear about it on the radio... She reads out whatever you send in. I've never sent anything in. Give me a minute."]],
  dance: [["Luz", "Somebody rang in. My first caller in four years. He said, \"This is Hugo, there's a dance in the village, and I take two sugars.\" Then he hung up."], ["Hugo", "I panicked."],
    ["Luz", "The station's playing itself tonight. I left the lamp on, though. Somebody might be walking home."], ["Hugo", "Nobody's walking home. I checked."],
    ["Romy", "I saw all that from here, and I'm not crying, it's the pollen. This vase was meant for the cart. Take it. And the coat, it's been waiting for someone to go out in it."]],
  after: { luz: ["He still takes the long way round, every night. He says it's for his knees.", "I read the card out on air once. No name. He walked into a lamp post."], hugo: ["She doesn't take sugar. I made it wrong for months, and she never said a word.", "I send in a request every night now. She pretends it's from a stranger."] },
};
// c: 0 nothing yet, 1 I've got the card (ask Maro), 2 Luz, 3 whoever wrote it, 4 they're at the fire, 5 done
export class Vale {
  // k: s() what's saved, on() is it the day, year(), play(list, then, last), talk(t), say(name, text), prize(), item(k, n), fx(name), save(), send(), buy()
  constructor(k) { this.k = k; this.i = 0; }
  get v() { return this.k.s().vd ??= { c: 0, y: 0, r: 0 }; }
  get c() { return (this.k.s().vd || { c: 0 }).c; }
  get dance() { return this.c === 4 || (this.c === 5 && this.k.on()); }  // (they'll wait for you, whatever the date)
  cast(far, room) { return !far && !room && this.dance ? [{ ...LUZ, x: 58, y: 51, d: "right", vale: 1, sway: 1 }, { ...HUGO, x: 59, y: 51, d: "left", vale: 1, sway: 1 }] : []; }
  mark(p) { const c = this.c; return (p.id === "maro" && c === 1) || (p.id === "luz" && c === 2) || (p.id === "hugo" && c === 3) || (p.vale && c === 4) || (p.id === "romy" && !c) ? "#ff8fa8" : p.vale || p.id === "romy" ? null : undefined; }
  hint() { return ["", "Romy found a card in her flower cart with no name on it. Ask Maro, by the village fire, whose window's lit all night.", "Maro says the light's in Static City. Show Luz the card.", "Luz wants to know who still walks home through Static City. There can't be many.", "There's music by the village fire. Go and see.", ""][this.c]; }
  to(c) { this.v.c = c; this.k.save(); }
  // Somebody's been spoken to. True if it was about this.
  meet(p) {
    const k = this.k, v = this.v, c = this.c;
    if (p.id === "romy") {
      const more = [["Send a rose", () => k.send(), 1], [`Buy a rose, ${PRICE} coins`, () => k.buy()]]; if (!c) more.push(["What's that card?", () => k.play(SAID.found, () => { k.item("card", 1); this.to(1); k.fx("found"); }, "I'll find out")]);
      const y = k.year(), first = v.y !== y; if (first) { v.y = y; k.item("rose", FREE); k.save(); k.fx("chest"); }
      k.talk({ name: "Romy", say: first ? SAID.romy[0] : SAID.romy[1 + this.i++ % 2], got: first ? { rose: FREE } : null, no: "Bye", more }); return true;
    }
    if (p.id === "maro" && c === 1) { k.play(SAID.maro, () => { this.to(2); k.fx("join"); }, "Static City, then"); return true; }
    if (p.id === "luz" && c === 2) { k.play(SAID.luz, () => { k.item("card", -1); this.to(3); k.fx("join"); }, "I'll ask around"); return true; }
    if (p.id === "hugo" && c === 3) { k.play(SAID.hugo, () => { this.to(4); k.fx("join"); }, "Take two"); return true; }
    if (p.vale && c === 4) { k.play(SAID.dance, () => { this.to(5); k.prize(); }); return true; }
    if (p.vale) { k.say(p.name, SAID.after[p.id][this.i++ % 2]); return true; }
    return false;
  }
}
