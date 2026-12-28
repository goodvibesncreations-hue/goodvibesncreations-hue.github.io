// The band and the noises: four voices and a drum, like an old handheld. Nothing here is a recording.
import { SONGS, chord, bars } from "./songs.js";
const hz = m => 440 * 2 ** ((m - 69) / 12);

export class Sound {
  // music and noise: 0 to 1. Ctx: an AudioContext, or an offline one in tests.
  constructor({ music = .6, noise = .8 } = {}) { this.level = { music, noise }; this.c = null; this.want = null; this.now = null; this.night = false; }
  open(ctx) {  // only a tap may start sound on a phone
    const c = this.c = ctx || new (window.AudioContext || window.webkitAudioContext)();
    const press = c.createDynamicsCompressor(); press.threshold.value = -14; press.ratio.value = 6; press.connect(c.destination);
    this.music = c.createGain(); this.music.gain.value = this.level.music * .75;
    const soft = c.createBiquadFilter(); soft.type = "lowpass"; soft.frequency.value = 7000; this.music.connect(soft); soft.connect(press);
    this.noise = c.createGain(); this.noise.gain.value = this.level.noise * .7; this.noise.connect(press);
    this.echo = c.createDelay(1); this.echo.delayTime.value = .38; const back = c.createGain(); back.gain.value = .35; const wet = c.createGain(); wet.gain.value = .32;
    this.echo.connect(back); back.connect(this.echo); this.echo.connect(wet); wet.connect(this.music);
    const pulse = d => { const n = 24, re = new Float32Array(n), im = new Float32Array(n); for (let k = 1; k < n; k++) { re[k] = Math.sin(2 * Math.PI * k * d) / (k * Math.PI); im[k] = (1 - Math.cos(2 * Math.PI * k * d)) / (k * Math.PI); } return c.createPeriodicWave(re, im); };
    this.wave = { p12: pulse(.125), p25: pulse(.25), p50: pulse(.5) };
    this.hiss = c.createBuffer(1, c.sampleRate, c.sampleRate); const d = this.hiss.getChannelData(0); let s = 1; for (let i = 0; i < d.length; i++) { s = Math.imul(s, 48271) % 2147483647; d[i] = (s & 0xffff) / 32768 - 1; }
  }
  tap() {  // every tap: start, or start again after a call or a trip to another app
    if (!this.c) { try { this.open(); } catch (e) { return; } }
    if (this.c.state !== "running" && !this.away) this.c.resume().catch(() => {});
  }
  hush(away) { this.away = away; if (this.c && this.c.state !== "closed") (away ? this.c.suspend() : this.c.resume()).catch(() => {}); }
  set(k, v) { this.level[k] = v; if (this.c) this[k].gain.setTargetAtTime(v * (k === "music" ? .75 : .7), this.c.currentTime, .05); }
  // one note. f: pitch, or [from, to]. shape: attack, how long, fade.
  note(to, wave, f, t, len, vol, { a = .006, r = .06, wob = 0 } = {}) {
    const c = this.c, o = c.createOscillator(), g = c.createGain();
    if (this.wave[wave]) o.setPeriodicWave(this.wave[wave]); else o.type = { tri: "triangle", sine: "sine", saw: "sawtooth" }[wave];
    if (Array.isArray(f)) { o.frequency.setValueAtTime(f[0], t); o.frequency.exponentialRampToValueAtTime(f[1], t + len); } else o.frequency.setValueAtTime(f, t);
    if (wob && len > .35) { const l = c.createOscillator(), d = c.createGain(); l.frequency.value = 5.2; d.gain.setValueAtTime(0, t); d.gain.linearRampToValueAtTime(f * .006, t + .3); l.connect(d); d.connect(o.frequency); l.start(t); l.stop(t + len + r); }
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + a); g.gain.setTargetAtTime(vol * .7, t + a, .12); g.gain.setTargetAtTime(0, t + Math.max(a, len - r * .5), r / 3);
    o.connect(g); g.connect(to); o.start(t); o.stop(t + len + r + .05);
    o.onended = () => g.disconnect();
  }
  shh(to, t, len, vol, f, type = "highpass", f2) {
    const c = this.c, b = c.createBufferSource(), q = c.createBiquadFilter(), g = c.createGain();
    b.buffer = this.hiss; b.loop = true; q.type = type; q.Q.value = type === "bandpass" ? 1.4 : .7; q.frequency.setValueAtTime(f, t); if (f2) q.frequency.exponentialRampToValueAtTime(f2, t + len);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0008, t + len);
    b.connect(q); q.connect(g); g.connect(to); b.start(t, (t * 7.3) % .5); b.stop(t + len + .02); b.onended = () => g.disconnect();
  }
  rain(on) {  // under everything else, while it lasts
    if (!this.c || !!this.wet === !!on) return;
    const c = this.c, t = c.currentTime;
    if (!on) { const w = this.wet; this.wet = null; w.g.gain.setTargetAtTime(0, t, .4); w.b.stop(t + 2.5); return; }
    const b = c.createBufferSource(), q = c.createBiquadFilter(), g = c.createGain();
    b.buffer = this.hiss; b.loop = true; q.type = "bandpass"; q.frequency.value = 1500; q.Q.value = .35; g.gain.setValueAtTime(0, t); g.gain.setTargetAtTime(.05, t, .8);
    b.connect(q); q.connect(g); g.connect(this.noise); b.start(t); this.wet = { b, g };
  }
  // ---- music ----
  play(name) {  // null: quiet
    this.want = name;
    if (!this.c || this.now?.name === name) return;
    const c = this.c, t = c.currentTime;
    if (this.now) { const g = this.now.bus; g.gain.cancelScheduledValues(t); g.gain.setTargetAtTime(0, t, .14); setTimeout(() => g.disconnect(), 1500); this.now = null; }
    if (!name) return;
    const song = SONGS[name], bus = c.createGain(); bus.gain.value = 1; bus.connect(this.music); if (song.echo) bus.connect(this.echo);
    this.now = { name, song, bus, bar: 0, at: t + (name === "battle" || name === "keeper" ? .12 : .45), notes: song.bars ??= bars(song), ch: song.chs ??= song.ch.split(" ").map(chord) };
  }
  beat() {  // often: writes down the next bar a little before it's due
    if (!this.c) return;
    if (this.c.state !== "running" && !this.offline) return;
    if ((this.now?.name ?? null) !== this.want) this.play(this.want);
    const n = this.now;
    if (!n) return;
    const e = 30 / n.song.bpm;
    if (n.at < this.c.currentTime) n.at = this.c.currentTime + .05;  // (the phone was busy)
    while (n.at < this.c.currentTime + Math.max(.7, 0)) { this.bar(n, n.at, e); n.at += 8 * e; n.bar++; }
  }
  bar(n, t, e) {
    const { song: s, bus } = n, k = n.bar % 16, round = Math.floor(n.bar / 16), c = n.ch[k], lone = this.night && s.drums < 2, r = c[0];
    // the tune: twice, then once around with the arpeggio alone in the first half
    const rest = round % 3 === 2 && k < 8 && s.drums !== 2, sing = s.lead === "sine" ? .3 : s.lead === "tri" ? .34 : .15;
    if (!rest) for (const q of n.notes[k]) if (q.n) {
      this.note(bus, lone && s.lead !== "sine" ? "tri" : s.lead, hz(q.n), t + q.at * e, q.len * e * .92, (lone && s.lead[0] === "p" ? .3 : sing) * (q.at % 4 ? .85 : 1), { r: .09, wob: 1 });
      if (round % 3 === 1 && q.len > 1) { let h = q.n - 3; while (!c.some(x => (x - h) % 12 === 0)) h--; this.note(bus, "tri", hz(h), t + q.at * e, q.len * e * .85, .13, { r: .09 }); }  // a second voice below, in the chord
    }
    // what's underneath
    const up = [...c, c[0] + 12];
    if (s.arp === "pluck") for (let i = 0; i < 8; i++) this.note(bus, "p50", hz(up[[0, 2, 1, 2, 3, 2, 1, 2][i] % up.length] + 12), t + i * e, .09, lone ? .03 : .045, { r: .12 });
    if (s.arp === "roll") for (let i = 0; i < 8; i++) this.note(bus, "sine", hz(up[i < up.length ? i : 2 * up.length - 2 - i < 0 ? 0 : (2 * up.length - 2 - i)] + 12), t + i * e, e * 1.6, .1, { a: .02, r: .4 });
    if (s.arp === "pulse") for (let i = 0; i < 16; i++) this.note(bus, "p25", hz(up[i % 4 % up.length] + 12), t + i * e / 2, .05, .032, { r: .05 });
    const low = (x, at, len, v, r2) => { this.note(bus, "tri", hz(x - 12), at, len, v, { r: r2 }); this.note(bus, "p50", hz(x), at, len * .9, v * .11, { r: r2 }); };  // (a phone's speaker can't do the low one: the octave above says where it is)
    if (s.bass === "soft") for (const [i, x, l] of [[0, r, 3], [4, c[2], 3]]) low(x, t + i * e, l * e, .3, .15);
    if (s.bass === "walk") for (const [i, x] of [[0, r], [2, r], [3, c[2]], [4, r + 12], [6, c[2]], [7, c[1]]]) low(x, t + i * e, e * .8, .32, .06);
    if (s.bass === "drive") for (let i = 0; i < 8; i++) low(r + (i % 4 === 3 ? 12 : 0), t + i * e, e * .62, .36, .04);
    // drums: 1 easy, 2 hard, 3 a shaker
    const kick = (i, v = .42) => this.note(bus, "sine", [130, 42], t + i * e, .11, v, { r: .04 }), snare = (i, v = .13) => this.shh(bus, t + i * e, .13, v, 1500, "bandpass"), hat = (i, v = .035) => this.shh(bus, t + i * e, .035, v, 7000);
    if (lone) return;
    if (s.drums === 1) { kick(0); kick(5, .3); snare(2, .08); snare(6, .1); for (let i = 1; i < 8; i += 2) hat(i); }
    if (s.drums === 2) { kick(0); kick(3, .34); kick(4); snare(2); snare(6); if (k % 8 === 7) { snare(7, .1); snare(7.5, .12); } for (let i = 0; i < 8; i++) hat(i, i % 2 ? .045 : .03); }
    if (s.drums === 3) for (const i of [0, 3, 4, 6]) hat(i, i % 4 ? .018 : .03);
  }
  // ---- noises ----
  fx(name, x = 0) {
    if (!this.c || !this.level.noise || (this.c.state !== "running" && !this.offline)) return;
    const loud = { tap: 4, no: 3.5, step: 22, brush: 5.5, rustle: 5, talk: 3.5, meet: 3, attack: 16, hit: 2.8, strong: 1.7, weak: 3, miss: 11, guard: 4, special: 3, faint: 3, lose: 1.7, join: 2.4, level: 2.8, evolve: 3, stone: .5, rocket: 3, bang: 1.6, gate: 1.8, msg: 2.2, eat: 9, play: 3, egg: 3, hatch: 2.6, pick: 5, chest: 2.6, found: 2.4, door: 5, coin: 3, cast: 5, plop: 4, bite: 3, reel: 5 }[name] || 1;
    const o = this.c.createGain(); o.gain.value = loud; o.connect(this.noise); if (!this.offline) setTimeout(() => o.disconnect(), 5000);
    const t = this.c.currentTime + .005, run = (w, notes, d, v, l = d * .9) => notes.forEach((n, i) => n && this.note(o, w, hz(n), t + i * d, l, v, { r: .05 }));
    const N = {
      tap: () => this.note(o, "p25", 880, t, .03, .09), no: () => run("p50", [52, 47], .09, .12),
      step: () => this.shh(o, t, .035, .035, x ? 500 : 420, "bandpass"), brush: () => this.shh(o, t, .11, .09, 2600, "bandpass", 5200),
      rustle: () => { for (const i of [0, .09, .2]) this.shh(o, t + i, .07, .05, 3600, "bandpass"); },
      talk: () => { for (let i = 0; i < 5; i++) this.note(o, "p50", hz(62 + (x * 7 + i * 5) % 9 + x % 5), t + i * .055, .035, .07); },
      meet: () => { for (let i = 0; i < 9; i++) this.note(o, "p25", hz(57 + i * 3 + (i % 2) * 6), t + i * .045, .04, .13); },
      attack: () => this.shh(o, t, .16, .16, 900, "bandpass", 3800),
      hit: () => { this.shh(o, t, .16, .34, 1200, "lowpass", 260); this.note(o, "p50", [210, 60], t, .12, .2); },
      strong: () => { this.shh(o, t, .3, .45, 2400, "lowpass", 200); this.note(o, "p50", [320, 45], t, .24, .26); this.note(o, "saw", [660, 90], t + .03, .2, .1); },
      weak: () => { this.shh(o, t, .08, .18, 700, "lowpass"); this.note(o, "tri", [150, 90], t, .08, .2); }, miss: () => this.shh(o, t, .2, .1, 5000, "bandpass", 900),
      guard: () => run("p12", [76, 83], .05, .13), special: () => { for (let i = 0; i < 10; i++) this.note(o, "p12", hz([57, 60, 64, 69][x % 4] + [0, 4, 7, 12, 16][i % 5]), t + i * .032, .05, .1); },
      faint: () => this.note(o, "p50", [440, 70], t, .55, .16, { r: .15 }),
      win: () => { run("p25", [67, 72, 76, 79, 0, 76, 79], .11, .17, .1); this.note(o, "p25", hz(84), t + .77, .5, .17, { r: .2 }); this.note(o, "tri", hz(60), t + .77, .5, .25, { r: .2 }); this.note(o, "tri", hz(76), t + .77, .5, .16, { r: .2 }); },
      lose: () => run("tri", [67, 65, 63, 60], .2, .26, .19), join: () => run("p25", [72, 76, 79, 84, 88], .075, .15), level: () => run("p12", [69, 73, 76, 81], .07, .14),
      evolve: () => { for (let i = 0; i < 24; i++) this.note(o, "p25", hz(60 + [0, 4, 7, 12, 7, 4][i % 6] + Math.floor(i / 6) * 2), t + i * .13, .12, .12); },
      stone: () => { run("sine", [64, 71, 76, 80, 83, 88], .16, .28, .7); run("tri", [40, 0, 47], .3, .3, 1.2); }, gate: () => this.note(o, "sine", [90, 720], t, 1.1, .3, { r: .4 }),
      msg: () => run("sine", [79, 84], .09, .22), eat: () => { for (const i of [0, .16, .32]) this.shh(o, t + i, .06, .2, 900, "bandpass", 500); }, play: () => run("p25", [76, 79, 83, 79, 88], .07, .12),
      cast: () => { this.shh(o, t, .22, .12, 1400, "bandpass", 4200); }, plop: () => { this.note(o, "sine", [420, 160], t, .09, .2); this.shh(o, t + .02, .12, .06, 1800, "bandpass"); },
      bite: () => { this.shh(o, t, .14, .16, 1300, "bandpass"); run("p25", [84, 91, 84, 91], .06, .13); }, reel: () => this.note(o, "p12", hz(72 + x), t, .03, .07),
      door: () => { this.shh(o, t, .07, .16, 500, "lowpass"); this.note(o, "tri", [160, 90], t + .02, .1, .16); this.shh(o, t + .22, .05, .12, 380, "lowpass"); }, coin: () => { this.note(o, "p25", hz(83), t, .05, .11); this.note(o, "p25", hz(88), t + .06, .22, .11, { r: .1 }); },
      pick: () => { this.shh(o, t, .05, .09, 3000, "bandpass"); run("p25", [79, 86], .06, .07); }, chest: () => { this.note(o, "p50", [110, 180], t, .2, .1); run("p25", [0, 0, 0, 72, 76, 79, 84], .07, .14); }, found: () => run("p12", [84, 91, 96], .08, .13),
      rocket: () => { this.shh(o, t, .5, .08, 1800, "bandpass", 5200); this.note(o, "sine", [500, 1900], t, .5, .05); }, bang: () => { this.shh(o, t, .7, .3 * (x || 1), 700, "lowpass", 90); this.note(o, "sine", [110, 38], t, .3, .3 * (x || 1)); if (x > .5) for (let i = 0; i < 9; i++) this.shh(o, t + .25 + i * .06 + Math.random() * .04, .03, .05 * x, 5200, "bandpass"); },
      egg: () => { this.shh(o, t, .03, .25, 2600, "bandpass"); this.note(o, "tri", hz(60 + x), t, .05, .2); }, hatch: () => { this.shh(o, t, .25, .3, 3200, "bandpass", 700); run("p25", [0, 67, 71, 74, 79, 83, 86], .09, .15); },
    };
    N[name]?.();
  }
}
