// What's in your bag, what you can wear, and the jobs people have for you.
import { FISH, BOOT } from "./story.js";
export const ITEMS = {
  sunberry: { n: "Sunberry", p: "Sunberries", land: 0, loves: 1, d: "Sweet and warm. Moss critters love them." },
  reedroot: { n: "Reed root", p: "Reed roots", land: 1, loves: 3, d: "Crunchy, a bit salty. Tide critters love them." },
  firepepper: { n: "Fire pepper", p: "Fire peppers", land: 2, loves: 0, d: "Hot enough to steam. Ember critters love them." },
  pinenut: { n: "Pine nut", p: "Pine nuts", land: 3, loves: 1, d: "Takes patience to open. Moss critters love them." },
  wirecorn: { n: "Wire corn", p: "Wire corn", land: 4, loves: 2, d: "Grows round old cables, and tingles. Spark critters love it." },
  glowcap: { n: "Glowcap", p: "Glowcaps", land: 5, loves: -1, d: "Tastes like the dark. Critters of every element love them." },
  honeycake: { n: "Honey cake", p: "Honey cakes", d: "Whoever fights hits harder in your next 3 battles out here." },
  plank: { n: "Ferry plank", p: "Ferry planks", job: true, d: "From Jonah's ferry." },
  lavaglass: { n: "Lava glass", p: "Lava glass", job: true, d: "Still warm. For Otto." },
  lantern: { n: "Saoirse's lantern", p: "Lanterns", job: true, d: "Dented, but it works." },
  parcel: { n: "Dev's parcel", p: "Parcels", job: true, d: "For Yuki, in the Deep Wilds. It rattles." },
  locket: { n: "Star locket", p: "Star lockets", job: true, d: "It's older than the arch looks." },
  starglass: { n: "Star glass", p: "Star glass", job: true, d: "Cold, and very slightly lit. For Ansel's lamps." }, letter: { n: "Ansel's letter", p: "Letters", job: true, d: "On the back of a wiring diagram. For Nell." },
  reply: { n: "Nell's answer", p: "Answers", job: true, d: "For Ansel. It smells of gravy." }, post: { n: "Hester's letter", p: "Letters", job: true, d: "For Agnes, on the Other Shore." },
  rose: { n: "Rose", p: "Roses", keep: 1, d: "From Romy's cart. Send it to somebody, on Valentine's Day or any other." }, card: { n: "Card with no name", p: "Cards", job: true, d: "It was in Romy's flower cart. It smells of rain." },
  ...FISH, boot: BOOT,
};
export const BERRIES = ["sunberry", "reedroot", "firepepper", "pinenut", "wirecorn", "glowcap"];
// coat, trousers, style: 5 a hood, 6 a straw hat, 7 a lamp helmet, 8 a captain's cap, 9 headphones, 10 a party hat
export const OUTFITS = {
  birder: { n: "Birdwatcher", w: ["#8a9a5b", "#4a3a33", 6] }, captain: { n: "Ferry captain", w: ["#f0f0fa", "#28304f", 8] }, miner: { n: "Lava miner", w: ["#e0a030", "#3a2529", 7] },
  radio: { n: "Night radio", w: ["#d14f8a", "#33304f", 9] }, lamp: { n: "Lamplighter", w: ["#2fb0a5", "#1f3f52", 5] }, grey: { n: "Grey coat", w: ["#5a5f78", "#28304f", 0] }, stars: { n: "Star cloak", w: ["#3a3584", "#1f1a24", 5, 1] },
  party: { n: "Party hat", w: ["#4a3aa8", "#1f2547", 10, 1] }, evening: { n: "Evening coat", w: ["#8e1f3f", "#1f1a24", 0] } };
// need: bring these. count: do this many times in that land. to: hand it to this person. drop: these turn up in that land (6: past the arch) once you've said yes.
export const JOBS = {
  ines: { t: "Pie for one, maybe two", need: { sunberry: 5 }, ask: "I promised myself a pie this weekend. That was also two years ago. Five sunberries would do it. They grow on the bushes, off the road.",
    hint: "Five sunberries, from the bushes in the Meadow.", done: "Perfect ones, too. Here, I made cakes with the honey first. Take them before I eat all three.", after: "The pie was terrible. I'm making another.", give: { honeycake: 3, xp: 40 } },
  cal: { t: "Practice makes a team", count: ["keep", 0, 2], ask: "You want to get good? Get company. Ask two critters along from the Meadow. The brush is right there.",
    hint: "Ask along two critters you've beaten in the Meadow.", done: "Look at you, a proper crowd. Snacks for everyone.", after: "How's the crowd? Mine ate my lunch.", give: { sunberry: 6, honeycake: 1, xp: 40 } },
  marta: { t: "Critters, counted", count: ["meet", 1, 5], ask: "My logbook has a gap: Lakeside critters. Meet five for me and tell me what they looked like. You don't have to win.",
    hint: "Meet five wild critters at the Lakeside.", done: "Five, with descriptions. You've got the eye. This hat's my spare. You'll need it for the glare.", after: "I've started a page just for yours.", give: { outfit: "birder", reedroot: 4, xp: 50 } },
  jonah: { t: "A ferry, in pieces", need: { plank: 3 }, drop: ["plank", 1, 3], ask: "Ferry didn't just stop. It came apart. Three planks washed up around the Lakeside somewhere. Find those and I can do the rest.",
    hint: "Three ferry planks, washed up around the Lakeside. They sparkle a bit.", done: "That's all three! Give me a minute. No, less. I've had this planned for years. There, she floats. Here's a whistle, and the captain's cap. Blow it wherever you are and I'll come and get you. Don't ask how I manage inland.", after: "Just whistle. It's on your map.", give: { outfit: "captain", xp: 60 }, ferry: true },
  rhea: { t: "Soup that fights back", need: { firepepper: 4, pinenut: 2 }, ask: "I'm making soup that would've got me fired from the office. Four fire peppers from up here, and two pine nuts from the Woods to calm it down.",
    hint: "Four fire peppers from the Ember Hills and two pine nuts from the Woods.", done: "Oh, that's angry. That's perfect. Take these cakes, you'll want something sweet after a spoonful.", after: "Soup's still going. It might be alive.", give: { honeycake: 4, xp: 60 } },
  otto: { t: "What the cracks say", need: { lavaglass: 3 }, drop: ["lavaglass", 2, 3], ask: "The cracks leave glass behind when they move. Three pieces, from three places, and I can prove they're letters. Don't step in anything orange.",
    hint: "Three pieces of lava glass, around the Ember Hills.", done: "Look, hold them together! It says... \"six\". Six what? Well, never mind, it's a word! Have my spare helmet. You've earned a lamp.", after: "Six. It has to be the stones. Hasn't it?", give: { outfit: "miner", firepepper: 4, xp: 60 } },
  saoirse: { t: "One lost lantern", need: { lantern: 1 }, drop: ["lantern", 3, 1], ask: "I told you I get lost on purpose. My lantern got lost by accident. It's in these woods somewhere, still lit, I hope.",
    hint: "Saoirse's lantern is somewhere in the Woods. Look away from the paths.", done: "There it is! And there you are. Funny how looking for one thing finds you a few others. Take some of these.", after: "I put a string on it. We'll see how long that lasts.", give: { pinenut: 6, honeycake: 2, xp: 50 } },
  dev: { t: "Post for a sister", to: ["yuki", "parcel"], ask: "You're heading everywhere, aren't you? My sister Yuki's in the Deep Wilds. Could you take her this? She won't say thanks. Tell me if she does.",
    hint: "Take Dev's parcel to Yuki, in the Deep Wilds.", hand: "From Dev? He sent me the lamp glass! I've been asking for a year. Tell him... no, he'll be unbearable. All right. Tell him thanks.", done: "She said thanks? Out loud? With words? I need to sit down. Here, these are worth it.", after: "Out loud, though. You're sure?", give: { honeycake: 3, xp: 70 } },
  luz: { t: "Dead air", count: ["beat", 4, 4], ask: "My signal keeps cutting out, and I know why: something's nesting in the aerials. Out-battle four of them round here and they'll move along.",
    hint: "Win against four wild critters in Static City.", done: "Hear that? That's nothing. Beautiful, clean nothing! I'm back on the air. These are my lucky headphones. Second luckiest.", after: "Tonight's request goes out to you. It's always the slow one.", give: { outfit: "radio", xp: 60 } },
  hugo: { t: "Rent in corn", need: { wirecorn: 5 }, ask: "I've got a garden on the roof and nobody to impress with it. Five wire corn and I can plant the whole edge. Grab them by the leaves, or you'll know about it.",
    hint: "Five wire corn, from the bushes in Static City.", done: "All five, and both your eyebrows. Impressive. Take some cakes for the road.", after: "It hums at night. The corn, not me. Well, both.", give: { honeycake: 3, xp: 50 } },
  yuki: { t: "People who glow", need: { glowcap: 5 }, ask: "I'm making lamps, so nobody has to walk this road in the dark again. I need five glowcaps. They like the damp spots.",
    hint: "Five glowcaps, from around the Deep Wilds.", done: "Now watch. See? You're glowing. I made you a coat with the scraps. It's not really scraps. I planned it.", after: "Three lamps up. The rest of forever to go.", give: { outfit: "lamp", glowcap: 3, xp: 70 } },
  amos: { t: "What she dropped", need: { locket: 1 }, drop: ["locket", 6, 1], ask: "When my grandmother came back through the arch, she'd lost her locket. She laughed about it. I never did. If you ever get through there, would you look?",
    hint: "The star locket is past the arch, in the Far Field. The arch opens when all six stones are lit.", done: "She said it'd come home with somebody who'd met the stars. So. You'd better have her cloak, too. She'd have liked it out walking.", after: "I opened it. It's a picture of the arch, with the lights on.", give: { outfit: "stars", honeycake: 5, xp: 120 } },
};
// chests: three in each land, opened once
export const CHEST = (land, i) => i === 0 ? { honeycake: 2 } : i === 1 ? { [BERRIES[(land + 2) % 6]]: 5, honeycake: 1 } : { [BERRIES[(land + 4) % 6]]: 4, honeycake: 2, xp: 30 };
