// Indoors: the rooms, what's in them, what the shop sells, and the book about the stones.
// Furniture: n its name, c its price, w and d how many tiles it covers, h how tall its picture is, a drawing on a grid of 16 to a tile.
// A room is two rows of wall, the floor, and a row at the bottom with the way out. The ones that are yours are 2 wider: they have side walls, with doors in them.
import { cupPic } from "./cup.js";
export const OWN = ["home", "den", "yard"], CAP = { home: 4, den: 8, yard: 10 };  // your rooms, and how many critters live in each
const wood = "#8a5a34", light = "#b08355", pale = "#d9b07c", deep = "#5f3d24", ink = "#33304f";
export const FURN = {
  bed: { n: "Bed", c: 40, w: 1, d: 2, h: 38, draw: p => { p(1, 0, 14, 8, wood); p(1, 0, 14, 2, light); p(1, 6, 14, 30, "#f0f0fa"); p(3, 8, 10, 6, "#ffffff"); p(3, 13, 10, 1, "#c9cbe0"); p(1, 16, 14, 19, "#3f8fc4"); p(1, 16, 14, 3, "#8fd0ee"); p(4, 22, 3, 3, "#6cb6ff"); p(10, 27, 3, 3, "#6cb6ff"); p(1, 35, 14, 3, wood); } },
  table: { n: "Table", c: 25, w: 2, d: 1, h: 20, draw: p => { p(1, 3, 30, 9, light); p(1, 3, 30, 2, pale); p(1, 11, 30, 2, deep); p(3, 13, 3, 7, wood); p(26, 13, 3, 7, wood); p(13, 1, 6, 5, "#f0f0fa"); p(19, 2, 2, 2, "#f0f0fa"); p(14, 2, 4, 1, "#a8703f"); } },
  stool: { n: "Stool", c: 8, w: 1, d: 1, h: 14, draw: p => { p(3, 3, 10, 4, "#d9553f"); p(3, 3, 10, 1, "#ff8a5c"); p(4, 7, 2, 7, wood); p(10, 7, 2, 7, wood); } },
  rug: { n: "Round rug", c: 20, w: 3, d: 2, h: 32, flat: 1, draw: p => { for (const [c, o] of [["#7a5bb0", 0], ["#facc48", 3], ["#7a5bb0", 5], ["#a990f5", 9]]) { p(8 + o, o, 32 - 2 * o, 32 - 2 * o, c); p(3 + o, 4 + o, 42 - 2 * o, 24 - 2 * o, c); p(o, 9 + o, 48 - 2 * o, Math.max(1, 14 - 2 * o), c); } } },
  mat: { n: "Critter cushion", c: 15, w: 1, d: 1, h: 15, flat: 1, draw: p => { p(2, 3, 12, 11, "#b8562f"); p(1, 5, 14, 7, "#b8562f"); p(3, 5, 10, 6, "#ff8a5c"); p(5, 6, 5, 2, "#ffc54a"); } },
  plant: { n: "Fern", c: 12, w: 1, d: 1, h: 26, draw: p => { p(4, 18, 8, 8, "#c4623a"); p(3, 17, 10, 2, "#e2703a"); p(7, 6, 2, 12, "#2d6b3c"); for (const [x, y, w] of [[2, 4, 5], [9, 3, 5], [1, 9, 6], [9, 8, 6], [3, 13, 4], [9, 13, 4], [6, 1, 4]]) { p(x, y, w, 3, "#418a48"); p(x + 1, y, w - 2, 1, "#79c95c"); } } },
  lamp: { n: "Paper lamp", c: 25, w: 1, d: 1, h: 30, glow: 1, draw: p => { p(3, 1, 10, 11, "#ffe9a0"); p(2, 3, 12, 7, "#ffe9a0"); p(3, 4, 10, 1, "#e8c46a"); p(3, 8, 10, 1, "#e8c46a"); p(7, 12, 2, 15, ink); p(4, 27, 8, 2, ink); } },
  shelf: { n: "Bookshelf", c: 30, w: 2, d: 1, h: 36, draw: p => { p(1, 0, 30, 36, wood); p(1, 0, 30, 2, light); for (const [y, s] of [[3, 0], [14, 1], [25, 2]]) { p(3, y, 26, 9, deep); ["#d9553f", "#3f8fc4", "#facc48", "#4f9152", "#7a5bb0", "#f0f0fa", "#f06ea0"].forEach((c, i) => { if ((i + s) % 5 !== 3) p(4 + i * 3 + (s ? 1 : 0), y + 1 + (i + s) % 3, 2, 8 - (i + s) % 3, c); }); } } },
  radio: { n: "Radio", c: 50, w: 1, d: 1, h: 22, draw: p => { p(2, 12, 12, 10, wood); p(3, 12, 10, 1, light); p(1, 4, 14, 9, "#d9553f"); p(1, 4, 14, 1, "#ff8a5c"); p(2, 6, 6, 5, ink); p(3, 7, 4, 1, "#8d91b8"); p(3, 9, 4, 1, "#8d91b8"); p(10, 6, 4, 2, "#ffe9a0"); p(10, 9, 2, 2, "#facc48"); p(12, 0, 1, 4, "#8d91b8"); } },
  tank: { n: "Fish tank", c: 60, w: 2, d: 1, h: 26, glow: 1, draw: p => { p(3, 18, 26, 8, wood); p(3, 18, 26, 1, light); p(2, 2, 28, 16, "#3f8fd0"); p(2, 2, 28, 2, "#9bd4ee"); p(2, 15, 28, 3, "#e8d4a0"); p(5, 9, 1, 7, "#44994a"); p(7, 11, 1, 5, "#79c95c"); p(24, 8, 1, 8, "#44994a"); p(11, 7, 5, 3, "#ff8a5c"); p(16, 6, 2, 5, "#ff8a5c"); p(12, 8, 1, 1, ink); p(19, 12, 4, 2, "#facc48"); } },
  snacks: { n: "Snack machine", c: 90, w: 1, d: 1, h: 34, glow: 1, draw: p => { p(1, 0, 14, 34, "#2fb0a5"); p(1, 0, 14, 4, "#8ff5dd"); p(3, 6, 10, 14, ink); [["#ffb03a", 4, 7], ["#ff5a3c", 8, 7], ["#8ff5dd", 4, 12], ["#ffe45c", 8, 12], ["#a8703f", 4, 17], ["#f3e3c8", 8, 17]].forEach(([c, x, y]) => p(x, y, 3, 3, c)); p(3, 24, 10, 5, "#1f3f52"); p(11, 21, 2, 2, "#facc48"); } },
  scope: { n: "Telescope", c: 80, w: 1, d: 1, h: 30, draw: p => { p(2, 6, 9, 5, "#7a5bb0"); p(9, 3, 5, 6, "#7a5bb0"); p(12, 1, 3, 7, "#facc48"); p(1, 9, 3, 3, "#c4a0ff"); p(7, 11, 2, 6, ink); p(4, 16, 2, 13, wood); p(10, 16, 2, 13, wood); p(7, 15, 2, 14, light); } },
  model: { n: "Little stone", c: 120, w: 1, d: 1, h: 24, glow: 1, draw: p => { p(2, 19, 12, 5, wood); p(2, 19, 12, 1, light); p(5, 3, 6, 16, "#7f83aa"); p(5, 3, 2, 16, "#969ac0"); p(4, 17, 8, 2, "#54587a"); for (const y of [6, 9, 12]) p(7, y, 2, 2, "#facc48"); } },
  ball: { n: "Ball", c: 10, w: 1, d: 1, h: 13, flat: 1, draw: p => { p(4, 1, 8, 11, "#d9553f"); p(3, 3, 10, 7, "#d9553f"); p(3, 5, 10, 3, "#f0f0fa"); p(5, 2, 3, 2, "#ff8a5c"); } },
  bowl: { n: "Snack bowl", c: 10, w: 1, d: 1, h: 11, flat: 1, draw: p => { p(2, 4, 12, 6, "#3f8fc4"); p(1, 3, 14, 3, "#6cb6ff"); p(3, 2, 10, 3, "#a8703f"); p(5, 1, 3, 2, "#c98a55"); p(9, 1, 2, 2, "#c98a55"); } },
  bench: { n: "Bench", c: 30, w: 2, d: 1, h: 20, draw: p => { p(1, 2, 30, 4, light); p(1, 2, 30, 1, pale); p(1, 8, 30, 4, light); p(1, 8, 30, 1, pale); p(3, 0, 2, 20, wood); p(27, 0, 2, 20, wood); } },
  star: { n: "A small star", c: 1, gift: 1, w: 1, d: 1, h: 24, glow: 1, draw: p => { p(3, 18, 10, 6, "#54587a"); p(2, 22, 12, 2, "#454968"); p(7, 1, 2, 15, "#ffe9a0"); p(1, 7, 14, 3, "#ffe9a0"); p(4, 4, 8, 9, "#fff3c4"); p(6, 5, 4, 7, "#ffffff"); } },
  cup: { n: "The Friends' Cup", c: 1, gift: 1, w: 1, d: 1, h: 26, glow: 1, draw: p => { p(2, 18, 12, 8, "#5f3d24"); p(2, 18, 12, 1, "#b08355"); p(5, 21, 6, 3, "#facc48"); cupPic(p, 0, 2); } },
  // (not for sale)
  mailbox: { n: "Mailbox", w: 1, d: 1, h: 26, draw: p => { p(7, 12, 3, 14, wood); p(2, 3, 13, 10, "#d9553f"); p(3, 2, 11, 1, "#d9553f"); p(2, 3, 13, 2, "#ff8a5c"); p(4, 7, 6, 3, "#7a2f2a"); p(4, 7, 6, 1, "#5f1f1a"); p(14, 0, 1, 6, "#8d91b8"); p(12, 0, 3, 3, "#facc48"); } },
  counter: { n: "Counter", w: 4, d: 1, h: 22, draw: p => { p(0, 4, 64, 18, wood); p(0, 2, 64, 5, pale); p(0, 7, 64, 1, deep); for (let x = 4; x < 62; x += 12) p(x, 10, 8, 9, light); p(48, 0, 9, 5, "#d9553f"); p(6, 0, 7, 3, "#ffd45c"); } },
  crates: { n: "Crates", w: 1, d: 1, h: 26, draw: p => { for (const y of [0, 13]) { p(1, y + 1, 14, 12, light); p(1, y + 1, 14, 2, pale); p(1, y + 11, 14, 2, deep); p(3, y + 5, 10, 1, wood); p(3, y + 8, 10, 1, wood); } } },
  stove: { n: "Stove", w: 2, d: 1, h: 30, glow: 1, draw: p => { p(1, 8, 30, 22, "#54587a"); p(1, 8, 30, 3, "#8d91b8"); p(5, 16, 12, 9, ink); p(7, 19, 8, 5, "#ff9a3c"); p(9, 20, 4, 3, "#ffe08a"); p(21, 15, 6, 2, "#8d91b8"); p(7, 1, 10, 7, "#d9553f"); p(5, 3, 2, 2, "#d9553f"); p(17, 3, 3, 1, "#d9553f"); p(10, 0, 4, 1, "#facc48"); } },
  book: { n: "The book of the stones", w: 2, d: 1, h: 22, draw: p => { p(6, 10, 20, 12, wood); p(6, 10, 20, 1, light); p(2, 3, 28, 8, "#7a2f2a"); p(3, 1, 12, 8, "#fff3c4"); p(17, 1, 12, 8, "#fff3c4"); p(15, 2, 2, 8, "#c9ad86"); for (const y of [3, 5, 7]) { p(5, y, 8, 1, "#a89878"); p(19, y, y === 7 ? 5 : 8, 1, "#a89878"); } } },
};
export const FORSALE = Object.keys(FURN).filter(k => FURN[k].c);  // (gift: yours to put down, but not in the shop)
const look = (skin, hair, coat, legs, style) => [skin, hair, coat, legs, style];
export const ROOMS = {
  home: { t: "Your place", w: 12, side: 1, wall: "#6a7fb8", trim: "#4d5f94", floor: ["#b98a5c", "#a87a4f"], furn: [], folk: [], exits: [[5, 10, "out"], [6, 10, "out"], [0, 6, "den", 10, 6, "left"], [11, 6, "yard", 1, 6, "right"]] },
  den: { t: "The critter room", w: 12, side: 1, wall: "#7fa86a", trim: "#5a8050", floor: ["#c9a06e", "#ba9160"], furn: [["mat", 2, 3], ["mat", 5, 2], ["mat", 8, 3], ["bowl", 3, 8], ["ball", 7, 7]], folk: [], exits: [[11, 6, "home", 1, 6, "right"]] },
  yard: { t: "The yard", w: 13, h: 14, side: 1, out: 1, furn: [["mailbox", 1, 4]], folk: [], exits: [[0, 6, "home", 10, 6, "left"]] },
  camp: { t: "A camp", w: 13, h: 14, side: 1, out: 1, furn: [["mailbox", 1, 4]], folk: [], exits: [[0, 6, "out"]] },  // a friend's yard, as they left it
  shop: { t: "The shop", wall: "#4f9a86", trim: "#33706a", floor: ["#c49a6a", "#b48a5c"], furn: [["shelf", 0, 2], ["shelf", 8, 2], ["counter", 3, 4], ["crates", 0, 5], ["crates", 9, 6], ["plant", 9, 9], ["lamp", 0, 9]],
    folk: [{ id: "nadia", name: "Nadia", x: 5, y: 3, d: "down", look: look("#c48a62", "#1f1a24", "#d9553f", "#33304f", 1) }] },
  nell: { t: "Nell's kitchen", wall: "#c98a72", trim: "#9f5e50", floor: ["#a8866a", "#98785e"], furn: [["stove", 1, 2], ["shelf", 6, 2], ["rug", 3, 6], ["table", 6, 5], ["stool", 8, 5], ["plant", 0, 9], ["mat", 1, 6]],
    folk: [{ id: "nell", name: "Nell", x: 3, y: 4, d: "down", look: look("#f0c8a0", "#d9d5cf", "#4f8a4a", "#4a3a33", 2) }] },
  hall: { t: "The reading room", wall: "#5d4f8a", trim: "#41376a", floor: ["#8d6a4a", "#7f5d40"], furn: [["shelf", 0, 2], ["shelf", 2, 2], ["shelf", 6, 2], ["shelf", 8, 2], ["book", 4, 4], ["lamp", 0, 6], ["lamp", 9, 6], ["table", 1, 8], ["stool", 3, 8]],
    folk: [{ id: "idris", name: "Idris", x: 7, y: 5, d: "left", look: look("#6b4530", "#15131c", "#3a3584", "#28304f", 3) }] },
};
export const DOORS = { 10: "home", 11: "shop", 12: "nell", 13: "hall" };
export const LOCKED = ["Locked. There's a light on, six floors up.", "Nobody answers. Something small runs across the floor inside.", "The door's been painted shut. The paint's new.", "A note says \"Back in five minutes\". It's very faded.", "The lift's stuck between two floors. You can hear it humming."];
export const PALSAYS = ["has claimed the warm spot, and isn't giving it back.", "brings you one of your own socks.", "was asleep. Was.", "leans on your leg with its whole weight.", "has been guarding the door. From what, it won't say.", "looks at you, then at the snack shelf, then at you.", "spins round twice and falls over.", "has a leaf. It wants you to see the leaf.", "hums the same three notes the stones do.", "pretends not to have missed you."];
export const NELLSAYS = ["Sit, sit. The kettle's always on. Your friend can have the bowl by the stove.", "I used to cook for forty when the ferry ran. Now I cook for whoever comes in. Come in more.", "There's a trick to feeding critters: let them think they stole it."];
// one page for each stone that's lit, and the last for whoever's been past the arch
export const PAGES = [
  "The first linkers weren't anybody special. A shepherd, a ferryman, a cook, two sisters who didn't speak, and a boy who was meant to be in school. Each had a critter that wouldn't leave. One winter they all sat down at the same fire, and the ground began to hum.",
  "They each took a stone home and set it at the end of their road. The ferryman's was the first to light. He wrote: \"I could see it from the middle of the lake, and I could feel it from there too, like somebody holding the other end of a rope.\"",
  "With all six lit, a link could cross any distance. You could stand in the Ember Hills and know your sister was laughing. People built the city on the strength of it. Nobody asked what else might be holding on to the rope.",
  "The arch wasn't built. It was found, in the trees, on the morning after the sixth stone lit. Things came through it at night, small and bright and curious. The linkers called them visitors, and put out bowls of milk. The visitors preferred the bowls.",
  "Then one visitor didn't come alone. The pages about that night are short, and in different handwriting. \"It isn't angry. It's lonely, and it's very big, and it's pulling.\" By morning, half the city's windows were out.",
  "The last six linkers let go of the rope. One at a time they put their own stones out, and sealed the arch from the Deep Wilds. The boy who should have been in school was the last to leave. He was an old man by then. He wrote: \"It'll be there when somebody's ready to be kind to it.\"",
  "The last page has been torn out, and not long ago: the edge is still white. Under it, pressed into the paper by a heavy hand, you can just make out a name that isn't in the rest of the book. \"Corvin.\"",
];
