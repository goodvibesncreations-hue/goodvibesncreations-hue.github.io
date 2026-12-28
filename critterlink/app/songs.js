// The Reach's music, written for this game. A bar is 8 eighths: "note length, note length"; - is a rest.
// a and b: sixteen bars, each part eight. ch: a chord a bar. The band (sound.js) works out the rest.
export const SONGS = {
  village: { bpm: 92, lead: "tri", arp: "pluck", bass: "soft", drums: 0, ch: "C Em F G Am F Dm G F G Em Am F G C C",
    m: "E5 3,D5 1,C5 2,G4 2|B4 3,C5 1,D5 2,G4 2|A4 2,C5 2,F5 3,E5 1|D5 6,- 2|E5 3,D5 1,C5 2,A4 2|C5 3,D5 1,C5 2,A4 2|D5 2,F5 2,A4 2,D5 2|G4 2,B4 2,D5 4|A5 3,G5 1,F5 2,C5 2|G5 3,F5 1,D5 2,B4 2|G5 2,E5 2,B4 2,E5 2|C5 2,E5 2,A5 4|A5 2,F5 2,C5 2,F5 2|G5 2,D5 2,B4 2,D5 2|E5 2,D5 2,C5 4|G4 1,C5 1,E5 1,G5 1,C6 3,- 1" },
  meadow: { bpm: 116, lead: "p25", arp: "pluck", bass: "walk", drums: 1, ch: "G D Em C G D C D Em C G D Em C D G",
    m: "D5 2,G5 2,B5 2,A5 1,G5 1|A5 3,F#5 1,D5 4|G5 2,E5 2,B4 2,E5 2|E5 1,F#5 1,G5 2,C5 4|D5 2,G5 2,B5 2,D6 2|A5 3,B5 1,A5 2,F#5 2|G5 2,E5 2,C5 1,D5 1,E5 2|F#5 2,A5 2,D5 4|B5 3,A5 1,G5 2,E5 2|G5 3,E5 1,C5 4|B4 1,D5 1,G5 2,B5 2,G5 2|A5 4,F#5 2,D5 2|B5 3,A5 1,G5 2,E5 2|E5 2,G5 2,C6 2,B5 1,A5 1|A5 2,F#5 2,D5 2,F#5 2|G5 6,- 2" },
  lake: { bpm: 80, lead: "tri", arp: "roll", bass: "soft", drums: 0, echo: 1, ch: "Dmaj7 Gmaj7 Dmaj7 Gmaj7 Bm7 G A D G A F#m Bm G Em A D",
    m: "F#5 4,A5 4|B5 3,A5 1,D5 4|F#5 4,C#5 2,D5 2|B4 6,- 2|D5 3,F#5 1,A5 4|G5 3,F#5 1,D5 4|E5 3,C#5 1,A4 4|D5 6,- 2|B5 4,D5 2,G5 2|A5 4,C#5 2,E5 2|A5 3,F#5 1,C#5 4|D5 2,F#5 2,B5 4|B5 3,A5 1,G5 2,D5 2|G5 3,F#5 1,E5 4|C#5 2,E5 2,A5 2,G5 2|F#5 6,- 2" },
  ember: { bpm: 124, lead: "p25", arp: "pulse", bass: "drive", drums: 2, ch: "Am Am F G Am Am F E Dm Am E Am F G E E",
    m: "A4 1,C5 1,E5 2,A5 2,G5 1,E5 1|C5 3,B4 1,A4 4|A4 1,C5 1,F5 2,A5 2,C5 2|D5 3,B4 1,G4 4|A4 1,C5 1,E5 2,A5 2,B5 1,C6 1|A5 2,E5 2,C5 4|F5 2,A5 2,C6 2,A5 2|G#5 4,B5 2,E5 2|F5 2,A5 2,D6 2,A5 2|C6 3,B5 1,A5 2,E5 2|B5 2,G#5 2,E5 2,G#5 2|A5 4,E5 4|C6 2,A5 2,F5 2,A5 2|B5 2,G5 2,D5 2,G5 2|E5 1,F5 1,G#5 2,B5 2,G#5 2|E5 6,- 2" },
  woods: { bpm: 84, lead: "tri", arp: "pluck", bass: "soft", drums: 3, echo: 1, ch: "Em A Em A G D A Em C G D Em C G Bm Em",
    m: "E5 2,G5 1,A5 1,B5 4|C#5 2,E5 2,A4 4|G5 2,F#5 1,E5 1,B4 4|C#5 3,B4 1,A4 4|B4 2,D5 2,G5 4|F#5 3,E5 1,D5 4|E5 2,C#5 2,A4 2,C#5 2|E5 6,- 2|G5 4,E5 2,C5 2|D5 4,B4 2,G4 2|A4 2,D5 2,F#5 2,A5 2|G5 3,F#5 1,E5 4|E5 2,G5 2,C6 2,B5 2|B5 3,G5 1,D5 4|F#5 2,D5 2,B4 2,F#5 2|E5 6,- 2" },
  city: { bpm: 100, lead: "p12", arp: "pulse", bass: "walk", drums: 1, ch: "Cm7 Abmaj7 Ebmaj7 Bb Cm7 Abmaj7 Fm7 G7 Abmaj7 Bb Gm Cm Abmaj7 Bb G7 G7",
    m: "Eb5 3,D5 1,C5 1,- 1,G4 2|C5 3,Eb5 1,G5 4|Bb4 1,Eb5 1,G5 2,Eb5 1,F5 1,D5 2|F5 3,D5 1,Bb4 4|Eb5 3,D5 1,C5 1,- 1,G5 2|Ab5 2,G5 2,Eb5 4|F5 1,Ab5 1,C6 2,Ab5 2,F5 2|G5 2,F5 2,D5 2,B4 2|C6 4,Ab5 2,Eb5 2|D6 3,C6 1,Bb5 4|Bb5 2,G5 2,D5 2,G5 2|Eb5 3,D5 1,C5 4|C5 2,Eb5 2,Ab5 2,C6 2|Bb5 3,Ab5 1,F5 4|G5 2,B5 2,D6 2,B5 2|G5 6,- 2" },
  deep: { bpm: 68, lead: "sine", arp: "roll", bass: "soft", drums: 0, echo: 1, ch: "Bm Gmaj7 Em F# Bm G A F#m Em Bm G F# Em Bm G F#",
    m: "F#5 6,D5 2|B4 4,F#5 4|G5 4,E5 2,B4 2|A#4 6,- 2|F#5 3,G5 1,F#5 2,B5 2|B5 3,A5 1,G5 4|E5 4,C#5 4|A4 2,C#5 2,F#5 4|B5 4,G5 4|F#5 4,D5 4|D5 2,G5 2,B5 4|A#5 4,F#5 4|G5 2,F#5 2,E5 4|D5 2,C#5 2,B4 4|B4 2,D5 2,G5 4|F#5 6,- 2" },
  far: { bpm: 60, lead: "sine", arp: "roll", bass: "soft", drums: 0, echo: 1, ch: "Abmaj7 Bb Abmaj7 Bb Fm7 Cm7 Dbmaj7 Eb Dbmaj7 Eb Cm Fm Dbmaj7 Eb Abmaj7 Abmaj7",
    m: "Eb5 4,C6 4|D6 3,C6 1,Bb5 4|G5 4,Eb5 4|F5 6,- 2|Ab5 3,G5 1,C5 4|Eb5 3,D5 1,G5 4|F5 2,Ab5 2,C6 4|Bb5 6,- 2|C6 4,Ab5 4|Bb5 4,G5 4|G5 2,Eb5 2,C5 4|F5 2,C5 2,Ab4 4|Ab4 2,Db5 2,F5 4|G5 3,F5 1,Eb5 4|Eb5 2,Ab5 2,C6 4|Eb5 6,- 2" },
  shore: { bpm: 74, lead: "tri", arp: "roll", bass: "soft", drums: 0, echo: 1, ch: "F C Dm Bb F C Bb C Dm Am Bb F Gm C F F",
    m: "A4 3,C5 1,F5 4|E5 3,D5 1,C5 4|D5 2,F5 2,A5 4|G5 2,F5 2,D5 4|C5 2,F5 2,A5 3,G5 1|G5 4,E5 4|F5 3,D5 1,Bb4 4|C5 2,D5 2,E5 4|F5 3,A5 1,D6 4|C6 3,A5 1,E5 4|D5 2,F5 2,Bb5 3,A5 1|A5 4,F5 4|G5 3,F5 1,D5 4|E5 2,G5 2,C5 4|A4 2,C5 2,F5 4|F5 6,- 2" },
  slow: { bpm: 72, lead: "tri", arp: "pluck", bass: "soft", drums: 3, echo: 1, ch: "Fmaj7 Dm Gm C Fmaj7 Am Bb C Dm Am Bb F Gm C F F",
    m: "C5 3,A4 1,E5 4|D5 2,F5 2,A5 4|Bb5 3,A5 1,G5 4|E5 2,G5 2,C5 4|A5 3,G5 1,E5 4|C6 3,B5 1,A5 4|D5 2,F5 2,Bb5 2,A5 2|G5 6,- 2|A5 3,F5 1,D5 4|E5 2,C5 2,A5 4|F5 2,D5 2,Bb4 4|C5 3,F5 1,A5 4|Bb5 2,A5 2,G5 2,D5 2|E5 3,G5 1,C6 4|A5 4,C5 2,F5 2|F5 6,- 2" },
  party: { bpm: 126, lead: "p25", arp: "pluck", bass: "walk", drums: 2, ch: "C G Am F C G F G Am Em F C Dm G C G",
    m: "E5 1,G5 1,C6 2,C6 1,B5 1,G5 2|D5 1,G5 1,B5 2,B5 1,A5 1,G5 2|C5 1,E5 1,A5 2,A5 1,G5 1,E5 2|F5 2,A5 2,C6 3,A5 1|G5 1,C6 1,E6 2,E6 1,D6 1,C6 2|B5 2,D6 2,G5 4|A5 1,A5 1,C6 2,A5 1,F5 1,A5 2|G5 1,A5 1,B5 2,D6 4|C6 3,B5 1,A5 2,E5 2|B5 3,A5 1,G5 2,E5 2|A5 2,C6 2,F5 2,A5 2|G5 3,E5 1,C5 4|D5 1,F5 1,A5 2,D6 2,C6 2|B5 1,D6 1,G5 2,B5 2,D6 2|C6 2,E6 2,G5 2,E6 2|D6 2,B5 2,G5 4" },
  battle: { bpm: 150, lead: "p25", arp: "pulse", bass: "drive", drums: 2, ch: "Am F G Am Am F G E Dm G C F Dm E Am E",
    m: "A5 1,A5 1,C6 1,A5 1,E5 2,G5 2|F5 1,F5 1,A5 1,F5 1,C5 2,F5 2|G5 1,G5 1,B5 1,G5 1,D5 2,G5 2|A5 3,G5 1,E5 4|A5 1,A5 1,C6 1,A5 1,E6 2,C6 2|A5 1,C6 1,F5 2,A5 4|B5 1,D6 1,G5 2,B5 4|G#5 2,B5 2,E6 4|D6 3,C6 1,A5 2,F5 2|B5 3,A5 1,G5 2,D5 2|C6 3,B5 1,G5 2,E5 2|A5 4,C5 2,F5 2|F5 1,A5 1,D6 2,F5 1,A5 1,D6 2|E5 1,G#5 1,B5 2,E5 1,G#5 1,B5 2|A5 2,C6 2,E6 2,C6 2|B5 2,G#5 2,E5 4" },
  keeper: { bpm: 160, lead: "p12", arp: "pulse", bass: "drive", drums: 2, ch: "Dm Dm Bb C Dm Gm A A Bb C Dm Dm Gm A Dm A",
    m: "D5 1,F5 1,A5 1,D6 1,A5 2,F5 2|D5 1,E5 1,F5 1,G5 1,A5 2,D5 2|D5 1,F5 1,Bb5 1,D6 1,Bb5 2,F5 2|E5 1,G5 1,C6 1,E6 1,C6 2,G5 2|F6 3,E6 1,D6 2,A5 2|Bb5 3,A5 1,G5 2,D5 2|C#6 2,A5 2,E5 2,A5 2|E6 4,C#6 4|D6 4,Bb5 2,F5 2|E6 4,C6 2,G5 2|F6 2,E6 2,D6 2,A5 2|D6 6,- 2|G5 1,Bb5 1,D6 2,Bb5 2,G5 2|A5 1,C#6 1,E6 2,C#6 2,A5 2|D6 2,A5 2,F5 2,A5 2|E5 2,A5 2,C#6 4" },
  rival: { bpm: 138, lead: "p12", arp: "pulse", bass: "drive", drums: 2, ch: "Cm Cm Ab Bb Cm Fm G G Ab Bb Eb Cm Fm G Cm G",
    m: "C5 3,Eb5 1,G5 4|Eb5 3,D5 1,C5 4|C5 2,Eb5 2,Ab5 4|F5 3,Eb5 1,D5 4|G5 3,F5 1,Eb5 2,C5 2|Ab5 3,G5 1,F5 2,C5 2|B4 2,D5 2,G5 4|D5 2,F5 2,B4 4|Ab5 2,C6 2,Eb6 4|D6 3,C6 1,Bb5 4|G5 2,Bb5 2,Eb6 4|C6 3,Bb5 1,G5 4|F5 1,Ab5 1,C6 2,Ab5 2,F5 2|G5 1,B5 1,D6 2,B5 2,G5 2|Eb6 2,C6 2,G5 2,Eb5 2|D5 2,G5 2,B5 4" },
};
SONGS.egg = { ...SONGS.village, bpm: 74, lead: "sine", echo: 1 };
const STEP = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
export const midi = n => { const m = /^([A-G])([#b]?)(\d)$/.exec(n); return 12 * (+m[3] + 1) + STEP[m[1]] + (m[2] === "#" ? 1 : m[2] === "b" ? -1 : 0); };
export function chord(c) {  // the notes of a chord, from its root in the third octave
  const m = /^([A-G][#b]?)(.*)$/.exec(c), r = midi(m[1] + "3"), q = m[2];
  return [r, r + (q[0] === "m" && !q.startsWith("maj") ? 3 : 4), r + 7, ...(q === "maj7" ? [r + 11] : q.endsWith("7") ? [r + 10] : [])];
}
export const bars = s => s.m.split("|").map(b => { let at = 0; return b.split(",").map(t => { const [n, l] = t.split(" "), o = { at, len: +l, n: n === "-" ? null : midi(n) }; at += +l; return o; }); });
