// Generátor PNG ikon bez závislostí: node scripts/make-icons.mjs
// Kreslí v normalizovaných souřadnicích (0..1) s hladkými hranami a zapisuje RGBA PNG.
import zlib from 'node:zlib';
import fs from 'node:fs';
import path from 'node:path';

const OUT = path.resolve('public/icons');
const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
const mix = (a, b, t) => a + (b - a) * t;
const hex = (h) => [parseInt(h.slice(1, 3), 16) / 255, parseInt(h.slice(3, 5), 16) / 255, parseInt(h.slice(5, 7), 16) / 255];
const m = (v) => v * 0.3048; // lokální jednotky filmu

function roundRectSD(px, py, cx, cy, hw, hh, r) {
  const qx = Math.abs(px - cx) - (hw - r);
  const qy = Math.abs(py - cy) - (hh - r);
  return Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - r;
}

function renderIcon(size, { maskable = false } = {}) {
  const buf = Buffer.alloc(size * size * 4);
  const aa = 1 / size;
  const covRect = (px, py, cx, cy, hw, hh, r) => clamp01(0.5 - roundRectSD(px, py, cx, cy, hw, hh, r) / aa);
  const covCircle = (px, py, cx, cy, r) => clamp01(0.5 - (Math.hypot(px - cx, py - cy) - r) / aa);

  const cTopL = hex('#302d4a'), cMid = hex('#121219'), cBotR = hex('#2b1726');
  const cAmber = hex('#ffb45c'), cCream = hex('#fff2dc'), cAmberDeep = hex('#ff9648');
  const cFilmTop = hex('#2f2f66'), cFilmMid = hex('#965f98'), cFilmBot = hex('#ffb45c');
  const scale = maskable ? 0.8 : 1.0;
  const rot = (-7 * Math.PI) / 180, cos = Math.cos(rot), sin = Math.sin(rot);
  const fcx = 0.5, fcy = maskable ? 0.515 : 0.535, fw = 0.59, fh = 0.47;
  const border = 0.036;

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const px = (x + 0.5) / size, py = (y + 0.5) / size;
      // pozadí
      let t = clamp01((px + py) / 2);
      let bg = t < 0.5 ? cTopL.map((v, i) => mix(v, cMid[i], t * 2)) : cMid.map((v, i) => mix(v, cBotR[i], (t - 0.5) * 2));
      let r = bg[0], g = bg[1], b = bg[2];

      // jemné zrno
      const n = (Math.sin((x * 12.9898 + y * 78.233) * 1.7) * 43758.5453) % 1;
      r += n * 0.012; g += n * 0.012; b += n * 0.012;

      // obsah — kvůli maskable zmenšený kolem středu
      const qx = (px - 0.5) / scale + 0.5;
      const qy = (py - 0.5) / scale + 0.5;

      // slunce za rámem
      const sx = 0.655, sy = 0.405;
      const ds = Math.hypot(qx - sx, qy - sy);
      const glow = Math.pow(clamp01(1 - ds / 0.62), 2.6);
      const halo = Math.pow(clamp01(1 - ds / 0.36), 3.2);
      r = mix(r, 1.0, glow * 0.55 + halo * 0.22);
      g = mix(g, 0.58, glow * 0.42 + halo * 0.34);
      b = mix(b, 0.35, glow * 0.2 + halo * 0.08);

      // lokální souřadnice filmu
      let dx = qx - fcx, dy = qy - fcy;
      const u = dx * cos + dy * sin, v = -dx * sin + dy * cos;

      // jemný stín pod rámem
      const shadowD = Math.hypot((u - 0.008) / 0.36, (v - 0.024) / 0.3);
      const shadow = clamp01(1 - shadowD) * 0.32;
      r *= 1 - shadow; g *= 1 - shadow; b *= 1 - shadow;

      // vnější rám
      const cOuter = covRect(u, v, 0, 0, fw / 2, fh / 2, 0.072);
      if (cOuter > 0) {
        const ft = clamp01(v / fh + 0.5);
        const fc = [mix(cCream[0], cAmberDeep[0], ft), mix(cCream[1], cAmberDeep[1], ft), mix(cCream[2], cAmberDeep[2], ft)];
        r = mix(r, fc[0], cOuter); g = mix(g, fc[1], cOuter); b = mix(b, fc[2], cOuter);
      }
      // vnitřní film
      const ihw = fw / 2 - border, ihh = fh / 2 - border;
      const cInner = covRect(u, v, 0, 0, ihw, ihh, 0.038);
      if (cInner > 0) {
        const tt = clamp01((v + ihh) / (2 * ihh));
        let fc;
        if (tt < 0.5) fc = cFilmTop.map((val, i) => mix(val, cFilmMid[i], tt * 2));
        else fc = cFilmMid.map((val, i) => mix(val, cFilmBot[i], (tt - 0.5) * 2));
        let fr = fc[0], fg = fc[1], fb = fc[2];
        // slunce ve filmu
        const fsx = 0.07, fsy = -0.065;
        const fd = Math.hypot(u - fsx, v - fsy);
        if (fd < 0.14) {
          const fglow = Math.pow(clamp01(1 - fd / 0.14), 2.2);
          fr = mix(fr, 1.0, fglow * 0.8); fg = mix(fg, 0.72, fglow * 0.55); fb = mix(fb, 0.42, fglow * 0.25);
        }
        const disc = covCircle(u, v, fsx, fsy, 0.046);
        fr = mix(fr, 1.0, disc); fg = mix(fg, 0.88, disc); fb = mix(fb, 0.66, disc);
        // vzdálené hory
        const farY = 0.012 + 0.028 * Math.sin(u * 15 + 0.6) + 0.016 * Math.sin(u * 31 + 1.2);
        if (v > farY) { fr = mix(fr, 0.31, 0.88); fg = mix(fg, 0.2, 0.88); fb = mix(fb, 0.39, 0.88); }
        // blízké hory
        const nearY = 0.064 + 0.024 * Math.sin(u * 19 + 2.1) + 0.012 * Math.sin(u * 39);
        if (v > nearY) { fr = mix(fr, 0.045, 0.96); fg = mix(fg, 0.055, 0.96); fb = mix(fb, 0.12, 0.96); }
        // zlatý lem na horizontu
        if (v > nearY && v < nearY + 0.007) { fr = mix(fr, 1.0, 0.4); fg = mix(fg, 0.68, 0.4); fb = mix(fb, 0.36, 0.4); }
        // spodní odlesk
        if (v > 0.105) { fr = mix(fr, 0.04, clamp01((v - 0.105) * 7) * 0.72); fg = mix(fg, 0.05, clamp01((v - 0.105) * 7) * 0.72); fb = mix(fb, 0.11, clamp01((v - 0.105) * 7) * 0.72); }
        r = mix(r, fr, cInner); g = mix(g, fg, cInner); b = mix(b, fb, cInner);
      }

      // filmové perforace v horním a dolním okraji rámu
      if (cOuter > 0) {
        const bandTop = Math.abs(v + (fh / 2 - border / 2)) < border * 0.29;
        const bandBot = Math.abs(v - (fh / 2 - border / 2)) < border * 0.29;
        if (bandTop || bandBot) {
          const k = Math.round((u + 0.228) / 0.0652);
          if (k >= 0 && k <= 7) {
            const hu = -0.228 + k * 0.0652;
            const hole = covRect(u, v, hu, bandTop ? -(fh / 2 - border / 2) : (fh / 2 - border / 2), 0.0185, border * 0.19, 0.005);
            if (hole > 0) { r = mix(r, 0.085, hole); g = mix(g, 0.07, hole); b = mix(b, 0.095, hole); }
          }
        }
      }

      const o = (y * size + x) * 4;
      buf[o] = Math.round(clamp01(r) * 255);
      buf[o + 1] = Math.round(clamp01(g) * 255);
      buf[o + 2] = Math.round(clamp01(b) * 255);
      buf[o + 3] = 255;
    }
  }
  return buf;
}

// ---- PNG encoder ----
const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; }
  return t;
})();
function crc32(buf) { let c = 0xFFFFFFFF; for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xFF] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; }
function chunk(type, data) {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length, 0);
  const td = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(td), 0);
  return Buffer.concat([len, td, crc]);
}
function encodePng(rgba, size) {
  const raw = Buffer.alloc((size * 4 + 1) * size);
  for (let y = 0; y < size; y++) {
    raw[y * (size * 4 + 1)] = 0;
    rgba.copy(raw, y * (size * 4 + 1) + 1, y * size * 4, (y + 1) * size * 4);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0); ihdr.writeUInt32BE(size, 4); ihdr[8] = 8; ihdr[9] = 6; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', ihdr),
    chunk('IDAT', zlib.deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

fs.mkdirSync(OUT, { recursive: true });
const jobs = [
  ['icon-192.png', 192, { maskable: false }],
  ['icon-512.png', 512, { maskable: false }],
  ['apple-touch-icon.png', 180, { maskable: false }],
  ['icon-maskable-512.png', 512, { maskable: true }],
];
for (const [name, size, opts] of jobs) {
  const rgba = renderIcon(size, opts);
  fs.writeFileSync(path.join(OUT, name), encodePng(rgba, size));
  console.log('napsáno', name, size);
}
