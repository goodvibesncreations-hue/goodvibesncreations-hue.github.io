// A picture straight from its pixels to a PNG, with no canvas in between. Some iPhones hand a canvas over late:
// with one canvas for every picture in a list, a critter could come out looking like the one before it.
const CRC = new Uint32Array(256).map((_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xEDB88320 ^ (n >>> 1) : n >>> 1; return n; });
const chunk = (type, data) => {
  const u = new Uint8Array(12 + data.length), v = new DataView(u.buffer); v.setUint32(0, data.length);
  for (let i = 0; i < 4; i++) u[4 + i] = type.charCodeAt(i);
  u.set(data, 8); let c = 0xFFFFFFFF; for (let i = 4; i < 8 + data.length; i++) c = CRC[(c ^ u[i]) & 255] ^ (c >>> 8);
  v.setUint32(8 + data.length, (c ^ 0xFFFFFFFF) >>> 0); return u;
};
// d: RGBA, W across; the piece from l, t, w by h
export function png(d, W, l, t, w, h) {
  const px = new Uint32Array(d.buffer, d.byteOffset, d.byteLength >> 2), pal = new Map(), few = [], raw = [];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let c = px[(t + y) * W + l + x]; if (!(d[((t + y) * W + l + x) * 4 + 3])) c = 0; if (!pal.has(c)) pal.set(c, pal.size); few.push(pal.get(c)); }
  const small = pal.size <= 256, line = 1 + (small ? w : w * 4), data = new Uint8Array(line * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (small) data[y * line + 1 + x] = few[y * w + x]; else data.set(d.subarray(((t + y) * W + l + x) * 4, ((t + y) * W + l + x) * 4 + 4), y * line + 1 + x * 4);
  // zlib, stored as it is: blocks of up to 65535
  const n = Math.max(1, Math.ceil(data.length / 65535)), z = new Uint8Array(2 + n * 5 + data.length + 4); z[0] = 0x78; z[1] = 1; let o = 2;
  for (let i = 0; i < n; i++) { const p = data.subarray(i * 65535, (i + 1) * 65535); z[o] = i === n - 1 ? 1 : 0; z[o + 1] = p.length & 255; z[o + 2] = p.length >> 8; z[o + 3] = ~p.length & 255; z[o + 4] = (~p.length >> 8) & 255; z.set(p, o + 5); o += 5 + p.length; }
  let a = 1, b = 0; for (const q of data) { a = (a + q) % 65521; b = (b + a) % 65521; }
  new DataView(z.buffer).setUint32(o, ((b << 16) | a) >>> 0);
  const head = new Uint8Array(13), hv = new DataView(head.buffer); hv.setUint32(0, w); hv.setUint32(4, h); head[8] = 8; head[9] = small ? 3 : 6;
  raw.push(new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]), chunk("IHDR", head));
  if (small) { const P = new Uint8Array(pal.size * 3), A = new Uint8Array(pal.size); let i = 0; for (const c of pal.keys()) { P[i * 3] = c & 255; P[i * 3 + 1] = (c >> 8) & 255; P[i * 3 + 2] = (c >> 16) & 255; A[i++] = c >>> 24; } raw.push(chunk("PLTE", P), chunk("tRNS", A)); }
  raw.push(chunk("IDAT", z), chunk("IEND", new Uint8Array(0)));
  let s = ""; for (const u of raw) for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode(...u.subarray(i, i + 8192));
  return "data:image/png;base64," + btoa(s);
}
