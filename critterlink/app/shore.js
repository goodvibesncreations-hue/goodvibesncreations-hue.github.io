// The Other Shore: what comes after Corvin's story. Who's there, what they say, and what happens next.
// How far you've got is kept in world.s.sh: c the chapter, n a step inside it, b battles won in the last one.
// A scene is a list of [who, what they say, choices]: a choice is [what you do, what comes of it].
const P = (skin, hair, coat, legs, style) => [skin, hair, coat, legs, style];
export const HESTER = { id: "hester", name: "Hester", look: P("#f0c8a0", "#f0f0fa", "#7a4a5a", "#33304f", 2) };
export const AGNES = { id: "agnes", name: "Agnes", look: P("#f0c8a0", "#d9d5cf", "#7a5638", "#4a3a33", 1) };
export const ANSEL = { id: "ansel", name: "Ansel", look: P("#e2a987", "#8a4a2a", "#3f6f8a", "#2c3040", 0) };
export const SCENES = {
  ask: [["Corvin", "I've been going over it. The wave. My grandmother used to wave like that when you'd driven off without your hat."],
    ["Corvin", "It wasn't saying goodbye. It was pointing at something behind us."],
    ["Corvin", "So I went back last night, to look where it was looking. There's a boat on the far side of the field, with nobody in it, and a rope tied to both ends. Come and see. I'd rather not do this one alone. I'm told that's progress."]],
  boat: [["Corvin", "There. Across the water. That's a light. Somebody's got a light on."],
    ["Corvin", "Nobody lives out here. The book's very clear about it. Nobody was left."],
    ["Corvin", "You go. I'll hold the rope at this end. No, I mean it. I've got quite good at holding on."]],
  tuesday: [["Ansel", "Oh, thank goodness. Are you from the electric company?"],
    ["Ansel", "The lights went, the whole street at once. Then every window came in, and I went out to see, and there was an arch in the trees and people running the wrong way through it. I helped an old lady over the step. And then I was here. That was Tuesday.", [["\"What day is it now?\"", "Still Tuesday, I think. It's a long one."], ["\"Which Tuesday?\"", "He laughs. \"Good one.\" He waits for you to laugh too."]]],
    ["Ansel", "I'm Ansel. I do the wiring for the city. I can get these street lamps going, but the glass in them is cracked, and it's a funny sort of glass. It falls out of the sky here, in bits. Find me three and I'll give you a whole street."]],
  lamps: [["Ansel", "That's them. Hold the ladder, would you? Not that rung. That rung's decorative."],
    ["", "He goes along the road, one lamp at a time, humming. Behind him, one at a time, they come on."],
    ["Ansel", "Look at that. A whole street, and only three of us on it."],
    ["Ansel", "The other two? Sisters. One at each end, as far apart as the road goes. They've each asked me to pass on a message, and I keep saying I forgot. Would you? Start with Hester, at the left end. Mind the sloth."]],
  hester1: [["Hester", "If she sent you, you can turn round. If she didn't, you can still turn round."], ["Hester", "Hm. You're stubborn. So's mine. Let's find out whose is worse."]],
  hester1won: [["Hester", "All right. You can come as far as the gate."], ["Hester", "You tell Agnes she can have the coat. That's all. She'll know."]],
  agnes1: [["Agnes", "You've been up the other end. You've got her look on you. What did she say?", [["Say it the way Hester did", "Agnes goes very still. \"All this,\" she says, \"and she opens with the coat.\""], ["Say it a bit more kindly", "\"That's not how she said it.\" She nearly smiles. \"You're kind. Don't be. I know what she sounds like.\""]]],
    ["Agnes", "It was our mother's. Brown wool, horn buttons. When she got ill, I went to the city, and Hester stayed. I sent money. And I took the coat."],
    ["Agnes", "It smelled of her for one winter. Then it didn't, and I put it in a drawer, and after that I couldn't open the drawer."],
    ["Agnes", "I ought to give you something to take back. Battle me while I find the words. I think better when I'm losing."]],
  agnes1won: [["Agnes", "There. Tell her..."], ["Agnes", "Tell her I got the letters."]],
  hester2: [["Hester", "The letters."], ["", "She sits down on the step."],
    ["Hester", "I wrote on the first of every month, for eleven years. What the river was doing. What Mother had said that day. Later on, what she hadn't. I never got one back. I decided she must have moved."],
    ["Hester", "That night, with everybody running, I saw her across the square, in that coat. She went through the arch to get away from me. I went through after her. And then neither of us could think of a thing to say."],
    ["Hester", "You go and ask her. If she got them, you ask her why."]],
  agnes2: [["", "Agnes doesn't answer. She goes indoors, and comes back with a biscuit tin."],
    ["Agnes", "A hundred and thirty-two. I've read them so often they've gone soft. And I wrote back. To every one. They're in here too. I never had a stamp.", [["Wait", "\"That's not true,\" she says, after a while. \"I had stamps.\""], ["\"You could tell her that.\"", "\"I could,\" says Agnes. \"I had stamps, you know. I had a whole book of stamps.\""]]],
    ["Agnes", "What do you say to somebody who did the thing you should have done? I've had the words for years. It's the walk I couldn't manage."],
    ["Agnes", "It's ninety steps. I've counted. Would you go in front?"]],
  bench: [["", "They're on the bench, with the tin between them. Neither of them is talking, but it's a different kind of not talking."],
    ["Hester", "She's got dreadful handwriting. I'm only up to March."],
    ["Agnes", "Ansel says you lit the stones. Then you've read the book. What does it say about us?", [["\"That you didn't speak.\"", "Hester snorts. \"Well. It's accurate.\""], ["\"That nobody was left.\"", "They look at each other. \"Does it,\" says Agnes."]]],
    ["Hester", "Six of us, and six stones. When it started to pull, we had a plan: put them out, one by one, and shut the arch. Ours should have been dark by midnight. We just weren't there to do it."],
    ["Hester", "So the boy did it for us. He'll have gone up our road in the dark, and seen the door open and the kettle on. And he'll have known what he was shutting, and who was behind it."],
    ["", "Behind you, a ladder falls over."],
    ["Ansel", "What do you mean, there's a book? That was Tuesday.", [["Tell him: sixty years", "You say it. It doesn't get any smaller for being said."], ["\"It's been a while.\"", "\"How long's a while?\" So you tell him. There isn't a way to say it that makes it smaller."]]],
    ["", "He puts the ladder back up, very carefully, as if that were the thing that was broken."],
    ["Ansel", "I'm getting married in the spring. She cooks on the ferry. Nell. She'll think I..."],
    ["Ansel", "She'll be eighty-four."],
    ["Ansel", "No. Don't tell her anything. Yes. No. Here."],
    ["", "He writes for a long time, on the back of a wiring diagram, and folds it very small."]],
  nell: [["Nell", "What's this? That's Ansel's hand. He never could write small."],
    ["", "She reads it standing up. Then she turns off the stove, which you've never seen her do, and reads it again sitting down."],
    ["Nell", "I looked for two years. Then I stopped looking, and started cooking. Then I married Piet, who was a good man, and snored. I had thirty-one years of that, and I'd have taken more."],
    ["Nell", "I'm not going to say I waited. I'm not going to say I never laid a place at Christmas, either.", [["\"He's still twenty-five.\"", "\"Of course he is,\" says Nell. \"With those ears.\""], ["Say nothing", "\"He'll be just the same, won't he,\" says Nell. \"With those ears.\""]]],
    ["Nell", "You tell him this. I'm old. I've been happy. I'm not cross. And supper's at seven, and he's to wash his hands."]],
  reply: [["", "He reads it twice. At the end he laughs, the way you do when you've been holding your breath."],
    ["Ansel", "Piet. Piet Vos? He owed me money."],
    ["Ansel", "I want to go. I want to meet her. Is that mad? I've known her all my life, and I've never met her."],
    ["", "The four of you go down to the boat. With you in it, it moves. With anybody else in it, it doesn't."],
    ["Agnes", "It goes to whoever's holding the other end. There's somebody holding yours. Nobody's holding ours."],
    ["Agnes", "There's a stone up on the hill. A seventh. It was here before any of us. It's what the other six were tied to."]],
  hill: [["Corvin", "I let go of the boat. Don't worry, I tied it first. I saw the lamps come on from the other side, and I couldn't sit still."],
    ["Corvin", "I've met them. Hester asked who my people were, so I told her. She said, \"The boy with the wet shoes.\" She knew his name. I hadn't heard anybody say his name in years."],
    ["Corvin", "He always said he was sorry about the sisters. I thought that was some other story. I thought he was old and he'd got muddled. He told me every time I saw him, and I never once asked him which sisters."],
    ["Corvin", "It was never pulling anybody in. It had found three of ours on the wrong side, and it was trying to hand them back. And we thought it was teeth, and we cut the rope."],
    ["Corvin", "This is the other knot. It's been out for sixty years, and it's held on anyway. I think it's very tired. I think it'll want to be sure of you."]],
  touch: [["", "The stone's cold. Then it isn't. Somewhere above you, something enormous turns round to look."]],
  stars: [["", "It puts the star down in front of the stone, and backs away, and looks at you to see if that was right."],
    ["", "The seventh stone lights."],
    ["", "All along the shore the windows come on, even in the houses where nobody lives. Overhead the whole sky leans in, very slowly, like somebody trying not to wake you."],
    ["Corvin", "Hello."],
    ["Corvin", "It's all right. You can put it down now. We've got this end."]],
  jetty: [["Hester", "I'm going home. I want to see if anybody's watered my beans."],
    ["Agnes", "I'm stopping here. Somebody should be in when the next one washes up. I've run out on one house already. I'd like to keep this one."],
    ["Hester", "First of the month, then."], ["Agnes", "Sooner. I've got stamps."],
    ["Ansel", "Do I look all right?", [["\"Your ears are fine.\"", "\"What's wrong with my ears?\""], ["\"You look nervous.\"", "\"I've washed my hands,\" says Ansel. \"Twice.\""]]],
    ["", "This time, with all of you in it, the boat goes."]],
  supper: [["", "You don't go in with him. You can see it through the window. He's standing on the mat with his cap in both hands, and she's looking at his ears."],
    ["", "Then she laughs. She gets up, and pulls out the other chair."],
    ["Nell", "You're late."],
    ["Corvin", "I'm going to go and tell my grandfather. It's a nice spot, there's a bench. And after that I'm going to have breakfast. Do you want breakfast?"]],
};
export const LOSE = { hester: "Come back when you've slept. I would, if I could remember how.", agnes: "I was winning? That's no help at all. Again, please.",
  stone: "It lets go the moment you stumble. Then it waits. It's got very good at waiting." };
export const HOLDER = [{ sp: 97, say: "The ground hums. That was a question. Here comes another." }, { sp: 102, say: "The last one comes down quietly, and sits. The book calls it the Star Eater. It's got a star in its mouth. It's carrying it the way a cat carries a kitten." }, { sp: 103 }];
// What to do next, for the bag.
export const HINT = ["Corvin's by the village fire. He's got something on his mind.", "There's a boat at the south edge of the Far Field, past the arch.", "Cross the water. Somebody's at the end of the jetty.", "Find three bits of star glass on the Other Shore, for Ansel.",
  ["Hester's at the left end of the road.", "Take Hester's message to Agnes, at the right end of the road.", "Take Agnes's message back to Hester.", "Ask Agnes about the letters."], "The sisters are on the bench together. Go and see them.", "Take Ansel's letter to Nell, in her kitchen in the village.", "Take Nell's answer back to Ansel.",
  "Go up the hill on the Other Shore, to the seventh stone.", "Everybody's waiting by the boat."];
export const PAGE8 = "In Idris's handwriting, very neat: \"A correction. Not everybody got home. Three people didn't, and nobody wrote it down, and one man carried it until he died. They're home now, or wherever they'd rather be. And it wasn't pulling. It was handing them back.\"";
const LATER = {
  hester: ["The beans didn't make it. I've put in new ones. You have to keep putting in new ones.", "I sat with Corvin a while. He wanted to know everything. What he ate, if he could swim. I'd forgotten how much I'd remembered.", "I've told Maro his fire's too small. He's thinking about it.", "It's a funny thing, having somebody to be cross with again. It's lovely."],
  agnes: ["Something small washed up this morning, with no idea where it was. I gave it soup. It's asleep in the drawer. Yes, that drawer.", "I leave the lamps on. It likes them. You can feel it settle.", "Ninety steps. I still walk it every evening. It's only a walk now.", "I'm wearing the coat. It smells of soup."],
  ansel: ["I'm doing the wiring in the reading room. Idris keeps lending me books about things I missed.", "She's told me about Piet. All of it. He sounds like a good man. He still owes me money.", "I had the fish. She does it just the same. I had to go and stand outside for a minute.", "I'm lodging over the shop. Nell says I need friends my own age. She's right, she usually is."] };
const POST = ["\"Dear Aggie. The beans are up.\" Agnes reads that line twice.", "Agnes reads it, laughs, and won't tell you which bit.", "\"She's underlined 'dreadful'. She's never underlined a word in her life.\"", "It's four pages about the river. Agnes reads you all of it.", "\"She's asked if I'm eating.\" Agnes looks at the soup. \"I'm going to say yes.\"", "It's only one line today. She puts it in the tin with the others, on top."];

export class Shore {
  // k: s() what's saved, talk(t), close(), gain(g), earn(n), save(), fx(n), fight(species, plus, tune), go(far, x, y), jump(x, y), toast(t), daily(k, f), today(), say(name, text), map(n), shine(), home(): the way to Nell's door
  constructor(k) { this.k = k; }
  get open() { return this.k.s().cv >= 4; }
  get c() { return this.open ? this.k.s().sh?.c ?? 0 : -1; }
  get n() { return this.k.s().sh?.n || 0; }
  to(c, n = 0) { this.k.s().sh = { c, n, b: 0 }; this.k.save(); }
  hint() { const c = this.c, h = HINT[c]; return c < 0 || c > 9 ? "" : Array.isArray(h) ? h[this.n] : c === 3 && this.glass() >= 3 ? "Take the star glass to Ansel, by his workshop." : h; }
  // How many levels above yours they are: fewer every time you lose, so nobody's ever stuck.
  fight(sp, plus, id) { this.k.fight(sp, plus - Math.min(5, this.k.s().sh.m || 0), { id }); }
  glass() { return this.k.s().bag.starglass || 0; }
  // one bit after another, and then what follows. Closed halfway, it starts again next time: nothing's changed until the end.
  play(list, then, last = "Go on") {
    const step = i => {
      if (i >= list.length) { then?.(); return; }
      const [who, text, pick] = list[i], next = () => step(i + 1), end = i === list.length - 1;
      this.k.talk({ name: who || "", say: text, only: 1, more: pick ? pick.map(([t, r]) => [t, () => this.k.talk({ name: who || "", say: r, only: 1, more: [[end ? last : "Go on", next, 1]] })]) : [[end ? last : "Go on", next, 1]] });
    };
    step(0);
  }
  // who's where. far: 0 the Reach, 1 the Far Field, 2 here. room: indoors
  cast(far, room) {
    const c = this.c, at = (p, x, y, d = "down", more) => ({ ...p, x, y, d, story: 1, ...more });
    if (room) return room === "nell" && c > 9 ? [at(ANSEL, 8, 5, "left")] : [];
    if (far === 2) {
      if (c === 9) return [at(HESTER, 20, 29, "right"), at(ANSEL, 20, 27, "right"), at(AGNES, 23, 28, "left")];
      const l = [];
      if (c === 2) l.push(at(ANSEL, 23, 29, "left")); else if (c > 2 && c < 9) l.push(at(ANSEL, 14, 19));
      if (c > 4 && c < 9) l.push(at(HESTER, 23, 19), at(AGNES, 24, 19)); else if (c < 5) l.push(at(HESTER, 11, 19), at(AGNES, 32, 19)); else if (c > 9) l.push(at(AGNES, 32, 19));
      return l;
    }
    return !far && c > 9 ? [at(HESTER, 0, 0, "down", { near: [55, 54] })] : [];
  }
  corvin() { const c = this.c; return c === 0 ? { near: [63, 56] } : c > 0 && c < 8 ? { far: 1, boat: 1 } : c === 8 ? { far: 2, near: [24, 10] } : c === 9 ? { far: 2, near: [25, 26] } : null; }
  mark(p) {
    const c = this.c, n = this.n, s = this.k.s(), on = "#ff7a70";
    if (p.id === "corvin") return c < 2 || (c === 8 && !n) ? on : null;
    if (p.id === "ansel") return c === 2 || (c === 3 && this.glass() >= 3) || (c === 7) ? on : null;
    if (c === 4) return (p.id === "hester" ? n === 0 || n === 2 : n === 1 || n === 3) ? on : null;
    if (c === 5 || c === 9) return on;
    if (c > 9 && p.id === "hester") return s.got.post !== this.k.today() ? "#6cd8ff" : null;
    return c > 9 && p.id === "agnes" && s.bag.post ? "#6cd8ff" : null;
  }
  letter() { return this.c === 6 && this.k.s().bag.letter; }  // for Nell
  nell() { this.play(SCENES.nell, () => { const b = this.k.s().bag; delete b.letter; b.reply = 1; this.to(7); this.k.fx("found"); this.k.toast("Nell's answer is in your bag"); }); }
  meet(p) {
    const c = this.c, n = this.n, k = this.k, s = k.s(), day = k.today();
    if (p.id === "corvin") {
      if (c === 0) this.play(SCENES.ask, () => { this.to(1); k.toast("Through the arch, and south to the water"); }, "I'll come");
      else if (c === 1) this.board();
      else if (c === 8 && !n) this.play(SCENES.hill, () => this.to(8, 1));
      else if (c === 8) k.say("Corvin", "Go on. I'm right here. I'm not going anywhere, which is new for me.");
      else if (c === 9) this.leave();
      else k.say("Corvin", c < 4 ? "Still holding. My arms are fine. Tell me there's soup over there." : "The lamps are on! I saw them! I waved. I felt a bit silly. I'm still holding.");
      return;
    }
    if (c === 9) { this.leave(); return; }
    if (p.id === "ansel") {
      if (c === 2) this.play(SCENES.tuesday, () => { this.to(3); k.toast("Three bits of star glass: they glitter"); });
      else if (c === 3 && this.glass() >= 3) this.play(SCENES.lamps, () => { delete s.bag.starglass; this.to(4); k.earn(40); k.fx("stone"); });
      else if (c === 3) k.say("Ansel", `Three bits of glass. They glitter, you can't miss them. Well, I did. You've got ${this.glass()}.`);
      else if (c === 7) this.play(SCENES.reply, () => { delete s.bag.reply; this.to(8); });
      else if (c > 9) k.say("Ansel", LATER.ansel[day % 4]);
      else k.say("Ansel", c < 5 ? "Left end, Hester. Right end, Agnes. Middle, me, with my head in a fuse box." : c === 6 ? "Have you given it to her? Don't tell me. Tell me." : c === 8 ? "Up the hill. I'd come, but somebody ought to watch the ladder." : "Isn't it nice? They're sharing the bench.");
      return;
    }
    const h = p.id === "hester";
    if (c === 4) {
      if (h && n === 0) { this.play(SCENES.hester1, () => this.fight(87, 0, "hester"), "Battle"); return; }
      if (!h && n === 1) { this.play(SCENES.agnes1, () => this.fight(94, 0, "agnes"), "Battle"); return; }
      if (h && n === 2) { this.play(SCENES.hester2, () => this.to(4, 3)); return; }
      if (!h && n === 3) { this.play(SCENES.agnes2, () => { k.fade(() => { this.to(5); k.go(2, 24, 21, "up"); }); }, "Go in front"); return; }
      k.say(p.name, h ? "Well? She's at the other end. She's always at the other end." : n < 1 ? "If you've come about the lamps, he's in the middle. If you've come about my sister, I'm out." : "Go on, then. Before I change my mind. I'm very good at that.");
      return;
    }
    if (c === 5) { this.play(SCENES.bench, () => { s.bag.letter = 1; this.to(6); k.fx("found"); k.toast("Ansel's letter is in your bag"); }); return; }
    if (c > 9) {
      if (h && s.got.post !== day) { s.got.post = day; s.bag.post = 1; k.save(); k.fx("found"); k.say("Hester", "There's a letter for Agnes. There's always a letter now. I'd take it myself, but then what would I write about?"); return; }
      if (!h && s.bag.post) { delete s.bag.post; const g = { glowcap: 2, honeycake: 1 }; k.gain(g); k.earn(20); k.talk({ name: "Agnes", say: POST[day % POST.length], got: g, no: "See you tomorrow" }); return; }
      k.say(p.name, LATER[p.id][day % 4]); return;
    }
    k.say(p.name, c < 4 ? (h ? "It's dark, I'm busy, and I don't know you." : "Not now. I'm not at home. I know you can see me.") : h ? "Shh. I'm on October. There's a goat." : "She keeps reading bits out. I wrote them. I know how they end.");
  }
  board() { const k = this.k; if (this.c === 1) this.play(SCENES.boat, () => k.fade(() => { this.to(2); k.go(2); }, "gate"), "Get in the boat"); else k.talk({ name: "The boat", say: "It bumps gently against the bank, as if it's been listening for you.", yes: "Cross the water", no: "Not now", go: () => k.fade(() => k.go(2), "gate") }); }
  back() { const k = this.k; if (this.c === 9) { this.leave(); return; } k.talk({ name: "The boat", say: this.c > 9 ? "There's soup in a flask, and a note: \"For the way.\"" : "The rope goes off into the dark, and it's tight. Somebody's holding the other end.", no: "Stay", more: [[this.c > 9 ? "Back to the Far Field" : "Go back over", () => k.fade(() => k.go(1), "gate"), 1], ...(this.c > 9 ? [["All the way home", () => k.fade(() => k.go(0), "gate")]] : [])] }); }
  stone() {
    const k = this.k, c = this.c, b = this.k.s().sh?.b || 0;
    if (c > 8) { k.say("The seventh stone", "It's warm. Put your hand on it, and after a moment, very lightly, something holds on."); return; }
    if (c < 8 || !this.n) { k.say("The seventh stone", c < 8 ? "It's cold and dark, with seven dots carved into it in a ring. It's older than the other six." : "Corvin's looking at you as if he's got something to say first."); return; }
    this.play(b ? [["", b === 1 ? "It's still here. It turns round again, and hums the same question." : "It's still sitting where you left it, with the star in its mouth."]] : SCENES.touch, () => this.fight(HOLDER[b].sp, b ? -1 : 0, "stone"), "Hold on");
  }
  after(p, won) {  // a battle's over
    const k = this.k, s = k.s();
    s.sh.m = won ? 0 : (s.sh.m || 0) + 1; k.save();
    if (!won) { k.say(p.id === "stone" ? "" : p.id === "hester" ? "Hester" : "Agnes", LOSE[p.id]); return; }
    if (p.id === "hester") { this.play(SCENES.hester1won, () => { this.to(4, 1); k.earn(20); }); return; }
    if (p.id === "agnes") { this.play(SCENES.agnes1won, () => { this.to(4, 2); k.earn(20); }); return; }
    const b = s.sh.b;
    if (b < 2) { s.sh.b = b + 1; k.save(); k.talk({ name: "", say: HOLDER[b].say, yes: "Hold on", no: "Give me a minute", go: () => this.fight(HOLDER[b + 1].sp, -1, "stone") }); return; }
    this.play(SCENES.stars.slice(0, 1), () => {
      this.to(9); k.prize({ star: 1, honeycake: 5, xp: 200 }); k.earn(300); k.fx("stone"); k.shine();  // (yours from here on, whatever happens to the rest)
      k.later(() => this.play(SCENES.stars.slice(1), () => k.talk({ name: "A small star", say: "It nudges the star over to you with its nose. It's for you. You can put it in your house.", got: { honeycake: 5, xp: 200 }, no: "Thank you" })), 3000);
    });
  }
  leave() { const k = this.k; this.play(SCENES.jetty, () => k.fade(() => { this.to(10); k.jump(...k.home()); setTimeout(() => this.play(SCENES.supper, () => k.fx("win"), "Breakfast sounds good"), 900); }, "gate"), "Home"); }
  // things lying on the ground, and what the doors say
  lost(n) { const s = this.k.s(); return this.c === 3 && !(s.sh.f || []).includes(n) ? "starglass" : null; }
  found(n) { const s = this.k.s(); (s.sh.f ??= []).push(n); this.k.gain({ starglass: 1 }); this.k.fx("found"); this.k.toast(`Star glass! That's ${this.glass()} of 3.`); }
  door(kind) { const c = this.c; return kind === 20 ? (c > 9 ? "Hester's house. There's a note for you on the door: \"Gone home. Help yourself to the jam.\"" : "Hester's house. The curtains are shut, and one of them's just moved.") : kind === 21 ? "Agnes's house. There's a coat on a hook by the door. Brown wool, horn buttons." : kind === 22 ? "Ansel's workshop. There's a calendar on the wall. It says Tuesday." : c > 8 ? "Nobody lives here yet. The light's on, though." : "An empty house. The bed's been made, for whoever comes."; }
}
