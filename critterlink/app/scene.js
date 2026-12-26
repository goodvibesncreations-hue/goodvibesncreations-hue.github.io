// The place your critter lives in, painted in big pixels: one of six landscapes,
// lit by the time of day. Under the grass is the soil, which holds the controls.
const hx = c => [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];
const mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));
const css = c => "rgb(" + c.join() + ")";
const SKY = [  // minute, top, bottom, light on things, how strong that light's tint is
  [0, "#10122b", "#2a2f63", "#1b2050", .62], [290, "#14163a", "#3a3a78", "#232860", .56], [370, "#4b4c93", "#f3a58d", "#c0708c", .28],
  [470, "#58a5dd", "#c2e6ee", "#ffffff", 0], [1010, "#4f9ad8", "#cbe6e2", "#ffffff", 0], [1090, "#5a5aa8", "#f7b071", "#e8814e", .22],
  [1150, "#34295f", "#e0705a", "#7a3f6e", .42], [1240, "#10122b", "#2a2f63", "#1b2050", .62], [1440, "#10122b", "#2a2f63", "#1b2050", .62]];
// far hills, near hills, grass, soil
const LAND = [["#7fb3a5", "#5b9a62", "#6fb552", "#5a3f33"], ["#7f9fbf", "#5f8f86", "#7fae62", "#4c4436"], ["#a8716b", "#8a4a42", "#a5623f", "#4b2a2b"],
  ["#5d8f86", "#33664f", "#4f8a4a", "#423427"], ["#7b86b0", "#4d5685", "#7a9a66", "#3f3a45"], ["#7a6fae", "#4a4485", "#4f9a86", "#332c4c"]];
export function light(min) {
  let k = 0;
  while (k < SKY.length - 2 && SKY[k + 1][0] <= min) k++;
  const a = SKY[k], b = SKY[k + 1], t = (min - a[0]) / (b[0] - a[0]);
  return { top: mix(hx(a[1]), hx(b[1]), t), low: mix(hx(a[2]), hx(b[2]), t), tint: mix(hx(a[3]), hx(b[3]), t), k: a[4] + (b[4] - a[4]) * t };
}
export const soil = (biome, min) => { const l = light(min); return css(mix(mix(hx(LAND[biome][3]), hx("#1b1f3b"), .42), l.tint, l.k * .5)); };

export function paint(c, biome, min, ground) {  // ground: the row where the grass starts
  const W = c.width, H = c.height, g = c.getContext("2d"), l = light(min), lit = x => css(mix(hx(x), l.tint, l.k));
  let s = biome * 7919 + 17;
  const R = () => (s = Math.imul(s ^ s >>> 15, 2246822519) + 0x9E3779B9 | 0, ((s ^ s >>> 13) >>> 0) / 4294967296);
  const box = (x, y, w, h, col) => { g.fillStyle = col; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
  const night = l.k > .5;
  // sky, in bands with a checkerboard between them
  const N = 9;
  for (let y = 0; y < ground; y++) {
    const t = y / ground * (N - 1), b = Math.floor(t), f = t - b;
    box(0, y, W, 1, css(mix(l.top, l.low, b / (N - 1))));
    if (f > .6) { g.fillStyle = css(mix(l.top, l.low, (b + 1) / (N - 1))); for (let x = y % 2; x < W; x += f > .82 ? 2 : 4) g.fillRect(x, y, 1, 1); }
  }
  const stars = [];
  if (l.k > .4) for (let i = 0; i < 46; i++) { const x = Math.floor(R() * W), y = Math.floor(R() * ground * .44); box(x, y, 1, 1, i % 5 ? "rgba(240,240,250,.55)" : "#f0f0fa"); if (!(i % 5)) stars.push([x, y]); }
  // sun or moon, going across
  const day = min >= 340 && min < 1190, p = day ? (min - 340) / 850 : ((min + 1440 - 1190) % 1440) / 590, sx = W * (.1 + .8 * p), sy = ground * (.62 - .42 * Math.sin(Math.PI * p));
  const disc = (x, y, r, col) => { for (let j = -r; j <= r; j++) { const w = Math.floor(Math.sqrt(r * r + r * .8 - j * j)); if (w >= 0) box(x - w, y + j, 2 * w + 1, 1, col); } };
  disc(sx, sy, day ? 6 : 5, day ? (l.k > .1 ? "#ffd9a0" : "#fff3c4") : "#e9e6f7");
  if (!day) disc(sx + 3, sy - 1, 4, css(mix(l.top, l.low, Math.max(0, sy / ground))));
  const cloud = (x, y, w) => { const col = css(mix(l.low, night ? l.top : [255, 255, 255], .5)); box(x, y, w, 2, col); box(x + w * .2, y - 2, w * .5, 2, col); box(x + w * .4, y - 3, w * .2, 1, col); };
  if (biome !== 5) for (let i = 0; i < 3; i++) cloud(R() * W * .9, ground * (.27 + R() * .24), 10 + R() * 14);
  // two rows of hills
  const [far, near, grass, dirt] = LAND[biome];
  const hills = (base, amp, col, rough, peak) => {
    const a = R() * 9, b = R() * 9, top = [];
    for (let x = 0; x < W; x++) {
      const v = peak ? Math.max(0, 1 - Math.abs(((x + a * 11) % 46) - 23) / 21) : .5 + .5 * Math.sin(x / rough + a) * .7 + .15 * Math.sin(x / (rough * .37) + b);
      top[x] = Math.round(base - amp * v);
      box(x, top[x], 1, ground - top[x] + 2, col);
    }
    return top;
  };
  const haze = css(mix(mix(hx(far), l.tint, l.k), l.low, .35));
  if (biome === 4) {  // a skyline
    for (let row = 0; row < 2; row++) for (let x = -3; x < W;) {
      const w = 7 + Math.floor(R() * 8), h = ground * (row ? .16 + R() * .2 : .3 + R() * .26), y = ground - h, col = row ? lit(near) : haze;
      box(x, y, w - 1, h + 2, col);
      if (R() > .6) box(x + w / 2, y - 5, 1, 5, col);
      if (row || night) for (let yy = y + 3; yy < ground - 3; yy += 4) for (let xx = x + 2; xx < x + w - 3; xx += 3) if (R() > .55) box(xx, yy, 1, 2, l.k > .2 ? "#facc48" : lit("#a9b4dd"));
      x += w + (row ? Math.floor(R() * 5) : 0);
    }
    const y = ground - 26; for (const px of [W * .06, W * .94]) { box(px, y, 1, 27, lit("#2f3357")); box(px - 3, y + 2, 7, 1, lit("#2f3357")); }
    for (let x = Math.floor(W * .06); x < W * .94; x++) box(x, y + 3 + 5 * Math.sin(Math.PI * (x - W * .06) / (W * .88)), 1, 1, lit("#2f3357"));
  } else if (biome === 1) {  // a lake
    hills(ground * .72, ground * .17, haze, 13, true);
    const y0 = Math.round(ground * .72);
    for (let y = y0; y < ground; y++) box(0, y, W, 1, css(mix(mix(l.low, hx("#3f8fc4"), .55), l.tint, l.k * .5)));
    for (let i = 0; i < 26; i++) { const y = y0 + 1 + Math.floor(R() * (ground - y0 - 2)); box(R() * W, y, 2 + R() * 7, 1, "rgba(255,255,255," + (night ? .13 : .32) + ")"); }
    for (let y = y0 + 1; y < ground; y += 2) box(sx - 2 - R() * 3, y, 4 + R() * 4, 1, day ? "rgba(255,240,190,.6)" : "rgba(233,230,247,.45)");
    for (let i = 0; i < 9; i++) { const x = i % 2 ? W - 2 - R() * 14 : 1 + R() * 12, h = 7 + R() * 9; box(x, ground - h, 1, h + 1, lit("#3f6b4a")); if (i % 3) box(x, ground - h - 2, 1, 4, lit("#7a4f35")); }
  } else {
    hills(ground * (biome === 2 ? .86 : .82), ground * (biome === 2 ? .36 : .14), haze, 15, biome === 2);
    if (biome === 2) { const a = hills(ground * .97, ground * .2, lit(near), 11, false); for (let i = 0; i < 9; i++) { const x = Math.floor(R() * W); let y = a[x] + 2; for (let k = 0; k < 7 && y < ground; k++) box(x + (k >> 1) % 2, y++, 1, 1, l.k > .3 ? "#ff9a3c" : "#e2703a"); } }
    if (biome === 0) { hills(ground * .96, ground * .13, lit(near), 17, false);
      const tx = Math.floor(W * .84), ty = Math.round(ground * .84); box(tx, ty, 3, ground - ty + 1, lit("#6b4a36")); disc(tx + 1, ty - 4, 8, lit("#4f9152")); disc(tx - 3, ty - 6, 4, lit("#62a85c")); }
    if (biome === 3 || biome === 5) for (let row = 0; row < 2; row++) for (let x = -2 + row * 4; x < W; x += 8 + Math.floor(R() * 6)) {
      const col = row ? lit(near) : css(mix(mix(hx(near), hx(far), .55), l.tint, l.k)), h = ground * (row ? .3 + R() * .16 : .42 + R() * .16);
      if (row && x > W * .24 && x < W * .72) continue;  // a clearing
      if (biome === 3) { for (let y = 0; y < h; y++) { const w = Math.floor((y % 9 + y * .25) * .62); box(x - w, ground - h + y, 2 * w + 1, 1, col); } }
      else { box(x, ground - h, 2, h + 1, col); const r = 6 + Math.floor(R() * 4); for (let j = 0; j < r; j++) { const w = Math.floor(Math.sqrt(r * r - (r - j) * (r - j))) + 1; box(x + 1 - w, ground - h - r * .5 + j, 2 * w, 1, col); }
        for (let k = 0; k < 3; k++) box(x - r + 2 + R() * r * 1.6, ground - h + r * .2, 1, 1, row ? "#7ff0d0" : "#b39cf0"); }
    }
  }
  // the ground
  const ed = [];
  for (let x = 0; x < W; x++) { ed[x] = ground + (R() > .7 ? -1 : 0); box(x, ed[x], 1, 17, lit(grass)); }
  g.fillStyle = css(mix(mix(hx(grass), [255, 255, 255], .18), l.tint, l.k)); for (let i = 0; i < W * .9; i++) g.fillRect(Math.floor(R() * W), ground + 1 + Math.floor(R() * 12), 2, 1);
  g.fillStyle = css(mix(mix(hx(grass), hx("#1b1f3b"), .25), l.tint, l.k)); for (let i = 0; i < W * .7; i++) g.fillRect(Math.floor(R() * W), ground + 3 + Math.floor(R() * 13), 2, 1);
  if (biome === 0 || biome === 1) for (let i = 0; i < 9; i++) { const x = R() * W, y = ground + 2 + R() * 12, c2 = ["#fff3c4", "#f06ea0", "#facc48"][i % 3]; box(x, y, 1, 1, lit(c2)); box(x, y + 1, 1, 1, lit("#3f7a42")); }
  if (biome === 2) for (let i = 0; i < 7; i++) box(R() * W, ground + 2 + R() * 11, 2 + R() * 3, 2, lit("#6a4038"));
  if (biome === 5) for (let i = 0; i < 12; i++) box(R() * W, ground + 1 + R() * 12, 1, 1, "#7ff0d0");
  const deep = soil(biome, min), sc = deep.match(/\d+/g).map(Number);
  for (let x = 0; x < W; x++) { const y = ground + 15 + Math.floor(2 * Math.abs(Math.sin(x * .55)) + R() * 1.6); box(x, y, 1, H - y, deep); box(x, y, 1, 1, css(mix(sc, [0, 0, 0], .3))); }
  for (let i = 0; i < 26; i++) box(R() * W, ground + 22 + R() * (H - ground - 22), 2 + R() * 3, 1 + R() * 2, css(mix(sc, R() > .5 ? [255, 255, 255] : [0, 0, 0], .07)));
  return { stars: stars.filter(([x, y]) => Math.hypot(x - sx, y - sy) > 10), soil: deep };
}
