// Corvin, and what he's got against you. One chapter at a time: when it starts, where he stands, how many he sends out, what's said.
export const CORVIN = { id: "corvin", name: "Corvin", look: ["#e2a987", "#6b6f85", "#5a5f78", "#28304f", 0] };
export const TEAM = [[3, 911], [2, 404], [0, 77]];  // his three: element and which one of it. The same ones every time
export const CHAPTERS = [
  { lit: 1, near: [56, 54], n: 1, pay: 30, plus: 0, cue: "Somebody in a grey coat is standing by the village fire. He's watching the road you came in on.",
    hi: "So you're the one who lit it. I saw it from the ridge. Corvin. Don't look so pleased with yourself. Do you even know what those stones are holding?",
    win: "Hm. Good link. Better than mine was, at your stage. Light the rest if you have to. But slowly. I need time.", lose: "I thought so. Go home, feed your critter, and leave the stones to people who've read the book." },
  { lit: 3, near: [24, 63], n: 2, pay: 50, plus: 1, cue: "Down at the Lakeside, near the stone, there's a grey coat among the reeds.",
    hi: "Three. I did ask you to go slowly. My grandfather was the last one out of the Deep Wilds, did the book tell you that? The boy who was meant to be in school. He put his stone out with his own hands, and he was sorry about it for sixty years.",
    next: "That's one. I've been walking with the next one since I was nineteen.", win: "You fight like you're enjoying it. I'd forgotten people do that. There's a page missing from Idris's book. You'll notice, sooner or later. Don't ask me about it yet.", lose: "You're quick. You're not careful. It'll need you to be careful." },
  { lit: 5, near: [70, 50], n: 2, pay: 70, plus: 1, cue: "There's somebody at the arch, with one hand flat against the stone.",
    hi: "One more and this opens. I've stood here every night for a year. It pulls, you know. Not hard. Like a child on your sleeve. Yes, I tore the page out. It says how to find the one on the other side. I was going to go through first, and alone, so if it went wrong it'd only go wrong for me.",
    next: "Still standing. All right.", win: "You'd have done the same for me, wouldn't you? That's very annoying. Fine. Light the last one. I'll see you on the other side.", lose: "Then I go alone. Unless you'd like to try again. I'd quite like you to try again." },
  { lit: 6, far: 1, near: [17, 23], n: 3, pay: 150, plus: 2, cue: "The arch is open. The grey coat isn't beside it any more.",
    hi: "Look up. No, further. That isn't sky. It's been holding its end of the rope for sixty years, because nobody told it we'd let go. Somebody has to stay here and tell it. I won't let it be you. Not unless you can beat all three of us.",
    next: "Again. It's watching. I think it likes you.", win: "You'd stay, too. I can see it. Then neither of us stays. We go home, we light the fire, and we leave the door open.<br><br>Wait. Look. It's leaving. No. It's waving.", lose: "I'm not angry. I just need you to go home. Please." },
];
export const AFTER = { near: [63, 56], n: 3, pay: 25, plus: 2, hi: ["Idris hugged me. I wasn't ready.", "I sat out last night with the fire lit. Something sat out there with me. It didn't say much. It was nice.", "Nell keeps feeding me. I think I'm a project.", "I slept eight hours. I'd forgotten it was that many."], next: "One down. They've got better, haven't they?", win: "Same time tomorrow? I've started looking forward to it.", lose: "Ha! Sorry. No, I'm not sorry." };
export const PAGE7 = "\"It has never wanted anything but company. If you're reading this, light the fire, sit where it can see you, and don't be the first to let go.\" The torn edge has been mended with a strip of grey cloth. Underneath, in new ink, there are two names. One is Corvin. The other one's yours.";

// Fish. at: which land's water (9: your own pond). w: how often. size: inches, small to big. c: coins. hard: 0 to 3. night: only in the dark
const F = (n, p, at, w, size, c, hard, d, look, more) => ({ n, p, fish: 1, at, w, size, c, hard, d, look, ...more });
export const FISH = {
  buttercup: F("Buttercup minnow", "Buttercup minnows", 0, 10, [2, 5], 4, 0, "Yellow all over, and proud of it.", ["#facc48", "#e2a03a", 0]),
  whisker: F("Mudwhisker", "Mudwhiskers", 0, 5, [8, 20], 8, 1, "It looks like it's about to give you advice.", ["#8a6a4a", "#5f4230", 1]),
  silverslip: F("Silverslip", "Silverslips", 1, 10, [3, 8], 4, 0, "You've caught it. Have you caught it? You've caught it.", ["#d5dcec", "#8d91b8", 0]),
  bream: F("Blue bream", "Blue bream", 1, 7, [7, 16], 8, 1, "Marta counts these as birds. Don't ask.", ["#4a9ad4", "#2f6ea8", 2]),
  perch: F("Lantern perch", "Lantern perch", 1, 6, [6, 13], 16, 1, "Comes up after dark, with its own light on.", ["#3a4a78", "#ffd45c", 2], { night: 1 }),
  pike: F("Ferry pike", "Ferry pike", 1, 3, [20, 44], 22, 2, "Used to race the ferry. Used to win.", ["#6d9a5a", "#3a6b3c", 1]),
  captain: F("The Old Captain", "Old Captains", 1, .8, [48, 71], 80, 3, "Three hooks in its lip, none of them yours. Until now.", ["#7a5bb0", "#facc48", 1]),
  trout: F("Pine trout", "Pine trout", 3, 9, [7, 18], 8, 1, "Smells of trees. Nobody knows why.", ["#8a9a5b", "#d9553f", 1]),
  carp: F("Moss carp", "Moss carp", 3, 5, [12, 30], 15, 1, "There's a small plant growing on it.", ["#4f9152", "#2d6b3c", 2]),
  eel: F("Glass eel", "Glass eels", 5, 8, [10, 32], 16, 2, "You can read through it.", ["#bff5ea", "#5fe0c4", 1]),
  ray: F("Moon ray", "Moon rays", 5, 3, [18, 38], 34, 3, "It doesn't swim so much as change its mind.", ["#c4a0ff", "#8a6ad0", 3]),
  blenny: F("Lost blenny", "Lost blennies", 6, 9, [3, 9], 14, 1, "It seems relieved to have been found.", ["#c4a0ff", "#7a5bb0", 1]),
  lamprey: F("Lamplight ray", "Lamplight rays", 6, 3, [16, 40], 40, 3, "Follows the street lamps up and down the shore.", ["#ffe9a0", "#e2a03a", 3]),
  goldie: F("Pond goldie", "Pond goldies", 9, 10, [2, 6], 3, 0, "Lives in your pond. Pays no rent.", ["#ff8a5c", "#d9553f", 0]),
};
export const BOOT = { n: "Old boot", p: "Old boots", fish: 1, at: -1, w: 0, size: [9, 12], c: 1, hard: 0, d: "A left one. They're always left ones.", look: ["#6b4a36", "#4a3a33", 4] };
