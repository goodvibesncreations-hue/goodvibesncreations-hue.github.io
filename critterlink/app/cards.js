// Cards, and what beats what. The suits are the four elements. A card is 0..51: its rank (0 a two, 12 an ace) and its suit.
export const rank = c => c % 13, suit = c => Math.floor(c / 13);
const NAMES = ["Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten", "Jack", "Queen", "King", "Ace"], SHORT = ["2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K", "A"], SUITS = ["ember", "moss", "spark", "tide"], MANY = r => NAMES[r].toLowerCase() + (r === 4 ? "es" : "s");
export const cardName = c => `${NAMES[rank(c)]} of ${SUITS[suit(c)]}`;
export const COLS = ["#c8372d", "#2f7d3c", "#9a6a00", "#2a62b8"];
const PIX = ["M3 0h2v1h1v2h1v3h-1v2h-4v-2h-1v-3h1v1h1z", "M6 0h2v3h-1v2h-1v1h-3v1h-1v1h-1v-2h1v-3h1v-1h1v-1h2z", "M4 0h3v1h-1v2h2v1h-1v1h-1v1h-1v1h-1v1h-2v-1h1v-2h-2v-2h1v-1h1v-2h1z", "M4 0h1v1h1v2h1v3h-1v1h-1v1h-2v-1h-1v-1h-1v-3h1v-2h1v-1h1z"];
export const suitPic = s => `<svg viewBox="0 0 8 8" aria-hidden="true" shape-rendering="crispEdges"><path fill="${COLS[s]}" d="${PIX[s]}"/></svg>`;
export const face = (c, more = "") => c === null || c === undefined || c < 0 ? `<span class="card back ${more}" role="img" aria-label="A card, face down"></span>` : `<span class="card ${more}" role="img" aria-label="${cardName(c)}" style="color:${COLS[suit(c)]}"><b>${SHORT[rank(c)]}</b>${suitPic(suit(c))}</span>`;
export const mulberry = a => () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
export const chance = () => crypto.getRandomValues(new Uint32Array(1))[0] / 4294967296;
export function deck(r = chance) { const d = [...Array(52).keys()]; for (let i = 51; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [d[i], d[j]] = [d[j], d[i]]; } return d; }
// ---- blackjack ----
export function total(h) { let n = 0, a = 0; for (const c of h) { const r = rank(c); n += r === 12 ? 11 : r > 8 ? 10 : r + 2; if (r === 12) a++; } while (n > 21 && a) { n -= 10; a--; } return { n, soft: a > 0 }; }
export const natural = h => h.length === 2 && total(h).n === 21;
export function dealer(h, d) { while (total(h).n < 17) h.push(d.pop()); return h; }  // (stands on every 17)
export function settle(h, dl, bet, split) {  // what comes back, the bet and all
  const a = total(h).n, b = total(dl).n, nat = natural(h) && !split, dn = natural(dl);
  if (a > 21) return 0; if (nat) return dn ? bet : bet + Math.ceil(bet * 1.5); if (dn) return 0;
  return b > 21 || a > b ? bet * 2 : a === b ? bet : 0;
}
// ---- poker: five to seven cards. The higher number wins. ----
export function strength(cs) {
  const by = Array(13).fill(0), su = [[], [], [], []]; for (const c of cs) { by[rank(c)]++; su[suit(c)].push(rank(c)); }
  const run = has => { for (let t = 12; t >= 3; t--) { let ok = true; for (let i = 0; i < 5 && ok; i++) ok = !!has(t - i < 0 ? 12 : t - i); if (ok && t - 4 >= -1) return t; } return -1; };
  const pack = (k, l) => l.concat(0, 0, 0, 0, 0).slice(0, 5).reduce((a, r) => a * 16 + r, k), fl = su.find(s => s.length > 4);
  if (fl) { const t = run(r => fl.includes(r)); if (t >= 0) return pack(8, [t]); }
  const g = [...by.keys()].filter(r => by[r]).sort((a, b) => by[b] - by[a] || b - a), rest = (n, ...no) => [...by.keys()].filter(r => by[r] && !no.includes(r)).sort((a, b) => b - a).slice(0, n);
  if (by[g[0]] === 4) return pack(7, [g[0], ...rest(1, g[0])]);
  if (by[g[0]] === 3 && g.length > 1 && by[g[1]] > 1) return pack(6, [g[0], g[1]]);
  if (fl) return pack(5, [...fl].sort((a, b) => b - a).slice(0, 5));
  const s = run(r => by[r]); if (s >= 0) return pack(4, [s]);
  if (by[g[0]] === 3) return pack(3, [g[0], ...rest(2, g[0])]);
  if (by[g[0]] === 2 && by[g[1]] === 2) return pack(2, [g[0], g[1], ...rest(1, g[0], g[1])]);
  return by[g[0]] === 2 ? pack(1, [g[0], ...rest(3, g[0])]) : pack(0, rest(5));
}
export function handName(v) {
  const k = Math.floor(v / 1048576), a = Math.floor(v / 65536) % 16, b = Math.floor(v / 4096) % 16;
  return ["high card, " + NAMES[a].toLowerCase(), "a pair of " + MANY(a), `two pairs, ${MANY(a)} and ${MANY(b)}`, "three " + MANY(a), `a straight to the ${NAMES[a].toLowerCase()}`, "a flush", `a full house, ${MANY(a)} over ${MANY(b)}`, "four " + MANY(a), a === 12 ? "a royal flush" : `a straight flush to the ${NAMES[a].toLowerCase()}`][k];
}
// ---- the races ----
export const LANES = 5, RUN = 9000;
// Everything about one race, from its number: who runs, what they pay, and where they are at any moment. pick(r): a critter
export function race(seed, pick, run) {  // run: another number for how it goes, so a table can show who runs before anybody knows
  let r = mulberry(seed); const w = Array.from({ length: LANES }, () => .35 + r() ** 1.6 * 2.2), all = w.reduce((a, b) => a + b, 0);
  const who = []; while (who.length < LANES) { const c = pick(r); if (!who.some(o => o.sp === c.sp)) who.push(c); }
  const pays = w.map(q => Math.max(1.2, Math.min(15, Math.floor(.94 * all / q * 10) / 10))), left = w.map((q, i) => i), order = [];  // (what a coin brings back)
  if (run !== undefined) r = mulberry(run);
  while (left.length) { let t = r() * left.reduce((a, i) => a + w[i], 0), k = 0; while (k < left.length - 1 && (t -= w[left[k]]) > 0) k++; order.push(left.splice(k, 1)[0]); }
  const time = []; let t = .86; for (const i of order) { time[i] = t; t += .012 + r() * .03; }
  const wob = Array.from({ length: LANES }, () => [r() * 6, r() * 6, .035 + r() * .05, .02 + r() * .04]);
  return { who, pays, order, odds: w.map(q => q / all), at: (i, u) => { const q = Math.min(1, u / time[i]), e = Math.sin(q * Math.PI); return q >= 1 ? 1 + Math.min(.22, (u - time[i]) * 1.1) : Math.max(0, q + e * (wob[i][2] * Math.sin(q * 7 + wob[i][0]) + wob[i][3] * Math.sin(q * 13 + wob[i][1]))); } };
}
