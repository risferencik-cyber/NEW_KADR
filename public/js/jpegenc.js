// Kadr — malý baseline JPEG kodér (4:4:4) bez závislostí.
// Umí kódovat po pruzích (8 řádků = 1 MCU řada), takže zvládne i fotky nad limitem plátna na iOS.
// Používá se v prohlížeči (public/js/jpegenc.js) i v Node testech.

const ZIGZAG = new Int32Array([
  0, 1, 8, 16, 9, 2, 3, 10,
  17, 24, 32, 25, 18, 11, 4, 5,
  12, 19, 26, 33, 40, 48, 41, 34,
  27, 20, 13, 6, 7, 14, 21, 28,
  35, 42, 49, 56, 57, 50, 43, 36,
  29, 22, 15, 23, 30, 37, 44, 51,
  58, 59, 52, 45, 38, 31, 39, 46,
  53, 60, 61, 54, 47, 55, 62, 63,
]);

// Standardní kvantizační tabulky (Annex K) v přirozeném pořadí 8×8.
const STD_LUM_NAT = [
  16, 11, 10, 16, 24, 40, 51, 61,
  12, 12, 14, 19, 26, 58, 60, 55,
  14, 13, 16, 24, 40, 57, 69, 56,
  14, 17, 22, 29, 51, 87, 80, 62,
  18, 22, 37, 56, 68, 109, 103, 77,
  24, 35, 55, 64, 81, 104, 113, 92,
  49, 64, 78, 87, 103, 121, 120, 101,
  72, 92, 95, 98, 112, 100, 103, 99,
];
const STD_CHR_NAT = [
  17, 18, 24, 47, 99, 99, 99, 99,
  18, 21, 26, 66, 99, 99, 99, 99,
  24, 26, 56, 99, 99, 99, 99, 99,
  47, 66, 99, 99, 99, 99, 99, 99,
  99, 99, 99, 99, 99, 99, 99, 99,
  99, 99, 99, 99, 99, 99, 99, 99,
  99, 99, 99, 99, 99, 99, 99, 99,
  99, 99, 99, 99, 99, 99, 99, 99,
];

// Standardní Huffmanovy tabulky (Annex K): [počty kódů délek 1..16], [symboly].
const DC_LUM_BITS = [0, 1, 5, 1, 1, 1, 1, 1, 1, 0, 0, 0, 0, 0, 0, 0];
const DC_LUM_VALS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];
const DC_CHR_BITS = [0, 3, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0, 0, 0, 0, 0];
const DC_CHR_VALS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];
const AC_LUM_BITS = [0, 2, 1, 3, 3, 2, 4, 3, 5, 5, 4, 4, 0, 0, 1, 125];
const AC_LUM_VALS = [
  0x01, 0x02, 0x03, 0x00, 0x04, 0x11, 0x05, 0x12, 0x21, 0x31, 0x41, 0x06, 0x13, 0x51, 0x61, 0x07,
  0x22, 0x71, 0x14, 0x32, 0x81, 0x91, 0xa1, 0x08, 0x23, 0x42, 0xb1, 0xc1, 0x15, 0x52, 0xd1, 0xf0,
  0x24, 0x33, 0x62, 0x72, 0x82, 0x09, 0x0a, 0x16, 0x17, 0x18, 0x19, 0x1a, 0x25, 0x26, 0x27, 0x28,
  0x29, 0x2a, 0x34, 0x35, 0x36, 0x37, 0x38, 0x39, 0x3a, 0x43, 0x44, 0x45, 0x46, 0x47, 0x48, 0x49,
  0x4a, 0x53, 0x54, 0x55, 0x56, 0x57, 0x58, 0x59, 0x5a, 0x63, 0x64, 0x65, 0x66, 0x67, 0x68, 0x69,
  0x6a, 0x73, 0x74, 0x75, 0x76, 0x77, 0x78, 0x79, 0x7a, 0x83, 0x84, 0x85, 0x86, 0x87, 0x88, 0x89,
  0x8a, 0x92, 0x93, 0x94, 0x95, 0x96, 0x97, 0x98, 0x99, 0x9a, 0xa2, 0xa3, 0xa4, 0xa5, 0xa6, 0xa7,
  0xa8, 0xa9, 0xaa, 0xb2, 0xb3, 0xb4, 0xb5, 0xb6, 0xb7, 0xb8, 0xb9, 0xba, 0xc2, 0xc3, 0xc4, 0xc5,
  0xc6, 0xc7, 0xc8, 0xc9, 0xca, 0xd2, 0xd3, 0xd4, 0xd5, 0xd6, 0xd7, 0xd8, 0xd9, 0xda, 0xe1, 0xe2,
  0xe3, 0xe4, 0xe5, 0xe6, 0xe7, 0xe8, 0xe9, 0xea, 0xf1, 0xf2, 0xf3, 0xf4, 0xf5, 0xf6, 0xf7, 0xf8,
  0xf9, 0xfa,
];
const AC_CHR_BITS = [0, 2, 1, 2, 4, 4, 3, 4, 7, 5, 4, 4, 0, 1, 2, 119];
const AC_CHR_VALS = [
  0x00, 0x01, 0x02, 0x03, 0x11, 0x04, 0x05, 0x21, 0x31, 0x06, 0x12, 0x41, 0x51, 0x07, 0x61, 0x71,
  0x13, 0x22, 0x32, 0x81, 0x08, 0x14, 0x42, 0x91, 0xa1, 0xb1, 0xc1, 0x09, 0x23, 0x33, 0x52, 0xf0,
  0x15, 0x62, 0x72, 0xd1, 0x0a, 0x16, 0x24, 0x34, 0xe1, 0x25, 0xf1, 0x17, 0x18, 0x19, 0x1a, 0x26,
  0x27, 0x28, 0x29, 0x2a, 0x35, 0x36, 0x37, 0x38, 0x39, 0x3a, 0x43, 0x44, 0x45, 0x46, 0x47, 0x48,
  0x49, 0x4a, 0x53, 0x54, 0x55, 0x56, 0x57, 0x58, 0x59, 0x5a, 0x63, 0x64, 0x65, 0x66, 0x67, 0x68,
  0x69, 0x6a, 0x73, 0x74, 0x75, 0x76, 0x77, 0x78, 0x79, 0x7a, 0x82, 0x83, 0x84, 0x85, 0x86, 0x87,
  0x88, 0x89, 0x8a, 0x92, 0x93, 0x94, 0x95, 0x96, 0x97, 0x98, 0x99, 0x9a, 0xa2, 0xa3, 0xa4, 0xa5,
  0xa6, 0xa7, 0xa8, 0xa9, 0xaa, 0xb2, 0xb3, 0xb4, 0xb5, 0xb6, 0xb7, 0xb8, 0xb9, 0xba, 0xc2, 0xc3,
  0xc4, 0xc5, 0xc6, 0xc7, 0xc8, 0xc9, 0xca, 0xd2, 0xd3, 0xd4, 0xd5, 0xd6, 0xd7, 0xd8, 0xd9, 0xda,
  0xe2, 0xe3, 0xe4, 0xe5, 0xe6, 0xe7, 0xe8, 0xe9, 0xea, 0xf2, 0xf3, 0xf4, 0xf5, 0xf6, 0xf7, 0xf8,
  0xf9, 0xfa,
];

function buildHuff(bits, vals) {
  // kód (bitově posunutý doleva do 16 bitů) a délka pro každý symbol
  const code = new Uint16Array(256), size = new Uint8Array(256);
  let c = 0, k = 0;
  for (let len = 1; len <= 16; len++) {
    for (let i = 0; i < bits[len - 1]; i++) {
      code[vals[k]] = c; size[vals[k]] = len; k++; c++;
    }
    c <<= 1;
  }
  return { code, size };
}

const DC_LUM = buildHuff(DC_LUM_BITS, DC_LUM_VALS);
const DC_CHR = buildHuff(DC_CHR_BITS, DC_CHR_VALS);
const AC_LUM = buildHuff(AC_LUM_BITS, AC_LUM_VALS);
const AC_CHR = buildHuff(AC_CHR_BITS, AC_CHR_VALS);

// Předpočítaná 1D DCT matice: C[k][n] = a(k) * cos((2n+1) k π / 16)
const DCT = new Float64Array(64);
{
  for (let k = 0; k < 8; k++) {
    const a = k === 0 ? Math.SQRT1_2 : 1;
    for (let n = 0; n < 8; n++) DCT[k * 8 + n] = 0.5 * a * Math.cos(((2 * n + 1) * k * Math.PI) / 16);
  }
}

function buildQuantTable(base, quality) {
  const q = Math.max(1, Math.min(100, quality));
  const scale = q < 50 ? 5000 / q : 200 - q * 2;
  const zig = new Uint8Array(64);
  for (let i = 0; i < 64; i++) {
    let v = Math.floor((base[ZIGZAG[i]] * scale + 50) / 100);
    if (v < 1) v = 1; else if (v > 255) v = 255;
    zig[i] = v;
  }
  return zig;
}

const u16 = (v) => [(v >> 8) & 255, v & 255];

/**
 * Vytvoří JPEG kodér pro obrázek width×height.
 * Ruční cesta: enc.writeHeader(); pro každý pruh (násobek 8 řádků, max 64)
 * enc.prepareBand(rgbaPruhu) a pro každý blok v pruhu enc.encodeBlockAt(x0, y0);
 * na konci enc.finish() → Uint8Array. Nebo enc.encodeAll(nextBand) najednou.
 */
export function createJpegEncoder(width, height, quality = 92) {
  const W = width, H = height, mcuW = (W + 7) >> 3, mcuH = (H + 7) >> 3;
  // kvantizační tabulky v pořadí zigzag (v tom se také posílají v DQT)
  const qLum = buildQuantTable(STD_LUM_NAT, quality);
  const qChr = buildQuantTable(STD_CHR_NAT, quality);

  let out = new Uint8Array(1 << 16);
  let len = 0;
  const ensure = (n) => {
    if (len + n <= out.length) return;
    let cap = out.length * 2;
    while (cap < len + n) cap *= 2;
    const nb = new Uint8Array(cap); nb.set(out.subarray(0, len)); out = nb;
  };
  const putByte = (b) => { ensure(1); out[len++] = b & 255; };
  const putWord = (v) => { ensure(2); out[len++] = (v >> 8) & 255; out[len++] = v & 255; };
  const putBytes = (arr) => { ensure(arr.length); out.set(arr, len); len += arr.length; };

  let bitBuf = 0, bitCnt = 0;
  const putBits = (code, size) => {
    bitBuf = (bitBuf << size) | (code & ((1 << size) - 1));
    bitCnt += size;
    while (bitCnt >= 8) {
      bitCnt -= 8;
      const b = (bitBuf >> bitCnt) & 255;
      ensure(2); out[len++] = b;
      if (b === 255) out[len++] = 0; // byte stuffing
    }
    bitBuf &= (1 << bitCnt) - 1;
  };

  const writeHeader = () => {
    putWord(0xFFD8); // SOI
    // APP0 JFIF
    putWord(0xFFE0); putWord(16);
    putBytes([0x4A, 0x46, 0x49, 0x46, 0x00, 1, 1, 0]); putWord(1); putWord(1); putBytes([0, 0]);
    // DQT luminace
    putWord(0xFFDB); putWord(67); putByte(0); putBytes(qLum);
    // DQT chrominance
    putWord(0xFFDB); putWord(67); putByte(1); putBytes(qChr);
    // SOF0 (baseline, 3 komponenty 4:4:4)
    putWord(0xFFC0); putWord(17); putByte(8); putWord(H); putWord(W); putByte(3);
    putBytes([1, 0x11, 0, 2, 0x11, 1, 3, 0x11, 1]);
    // DHT
    const dht = (cls, id, bits, vals) => {
      putWord(0xFFC4); putWord(2 + 1 + 16 + vals.length); putByte((cls << 4) | id);
      putBytes(bits); putBytes(vals);
    };
    dht(0, 0, DC_LUM_BITS, DC_LUM_VALS);
    dht(1, 0, AC_LUM_BITS, AC_LUM_VALS);
    dht(0, 1, DC_CHR_BITS, DC_CHR_VALS);
    dht(1, 1, AC_CHR_BITS, AC_CHR_VALS);
    // SOS
    putWord(0xFFDA); putWord(12); putByte(3);
    putBytes([1, 0x00, 2, 0x11, 3, 0x11]);
    putBytes([0, 63, 0]);
  };

  // pracovní bloky
  const block = new Float64Array(64), tmp = new Float64Array(64), coef = new Int32Array(64);
  const zz = new Int32Array(64);
  const lastDC = [0, 0, 0];

  // Forward DCT 8×8 (separabilní) — vstupní vzorky v block, výstup v coef (kvantované, zigzag)
  function fdctQuant(off, qt) {
    // řádky
    for (let y = 0; y < 8; y++) {
      const r = y * 8;
      for (let k = 0; k < 8; k++) {
        let s = 0;
        const d = k * 8;
        for (let n = 0; n < 8; n++) s += block[r + n] * DCT[d + n];
        tmp[r + k] = s;
      }
    }
    // sloupce
    for (let x = 0; x < 8; x++) {
      for (let k = 0; k < 8; k++) {
        let s = 0;
        const d = k * 8;
        for (let n = 0; n < 8; n++) s += tmp[n * 8 + x] * DCT[d + n];
        zz[k * 8 + x] = s;
      }
    }
    for (let i = 0; i < 64; i++) {
      const v = zz[ZIGZAG[i]] / qt[i];
      coef[i] = v >= 0 ? (v + 0.5) | 0 : -((-v + 0.5) | 0);
    }
  }

  function encodeBlock(ci) {
    const qt = ci === 0 ? qLum : qChr;
    fdctQuant(0, qt);
    const dct = ci === 0 ? DC_LUM : DC_CHR, act = ci === 0 ? AC_LUM : AC_CHR;
    // DC
    const diff = coef[0] - lastDC[ci];
    lastDC[ci] = coef[0];
    let v = diff < 0 ? -diff : diff, cat = 0;
    while (v) { cat++; v >>= 1; }
    putBits(dct.code[cat], dct.size[cat]);
    if (cat) {
      const bits = diff < 0 ? diff + (1 << cat) - 1 : diff;
      putBits(bits, cat);
    }
    // AC
    let run = 0;
    for (let i = 1; i < 64; i++) {
      const c = coef[i];
      if (c === 0) { run++; continue; }
      while (run > 15) { putBits(act.code[0xF0], act.size[0xF0]); run -= 16; }
      let a = c < 0 ? -c : c, sz = 0;
      while (a) { sz++; a >>= 1; }
      const sym = (run << 4) | sz;
      putBits(act.code[sym], act.size[sym]);
      const bits = c < 0 ? c + (1 << sz) - 1 : c;
      putBits(bits, sz);
      run = 0;
    }
    if (run > 0) putBits(act.code[0x00], act.size[0x00]);
  }

  /**
   * Zakóduje pruh o výšce bandRows (nejlépe 8 nebo 16 řádků), který začíná na řádku startY.
   * data: RGBA (Uint8Array/Uint8ClampedArray) o rozměrech bandW × bandH, bandW = W.
   */
  let ycc = new Uint8Array(W * 64 * 3);
  let bandH = 0;
  /** Připraví YCbCr vzorky pro další pruh (data = RGBA pruhu šířky W). */
  function prepareBand(data) {
    const rows = Math.round(data.length / 4 / W);
    bandH = rows;
    if (ycc.length < W * rows * 3) ycc = new Uint8Array(W * rows * 3);
    const n = W * rows;
    for (let i = 0, j = 0, k = 0; i < n; i++, j += 4, k += 3) {
      const r = data[j], g = data[j + 1], b = data[j + 2];
      const y = 0.299 * r + 0.587 * g + 0.114 * b + 0.5;
      const cb = -0.168736 * r - 0.331264 * g + 0.5 * b + 128.5;
      const cr = 0.5 * r - 0.418688 * g - 0.081312 * b + 128.5;
      ycc[k] = y < 0 ? 0 : y > 255 ? 255 : y;
      ycc[k + 1] = cb < 0 ? 0 : cb > 255 ? 255 : cb;
      ycc[k + 2] = cr < 0 ? 0 : cr > 255 ? 255 : cr;
    }
  }

  /** Zakóduje jeden 8×8 blok na pozici (x0, y0) v rámci pruhu. */
  function encodeBlockAt(x0, y0) {
    const xxMax = W - 1, yyMax = bandH - 1;
    for (let c = 0; c < 3; c++) {
      for (let yy = 0; yy < 8; yy++) {
        let y = y0 + yy;
        if (y > yyMax) y = yyMax;
        const row = y * W;
        for (let xx = 0; xx < 8; xx++) {
          let x = x0 + xx;
          if (x > xxMax) x = xxMax;
          block[yy * 8 + xx] = ycc[(row + x) * 3 + c] - 128;
        }
      }
      encodeBlock(c);
    }
  }

  function finish() {
    if (bitCnt > 0) putBits((1 << (8 - bitCnt)) - 1, 8 - bitCnt);
    putWord(0xFFD9); // EOI
    return out.slice(0, len);
  }

  /**
   * Zakóduje celý obrázek po pruzích. Volá předané funkce:
   * nextBand(y, rows) → vrací RGBA data pruhu (rows řádků, šířka W), nebo null na konci.
   */
  function encodeAll(nextBand) {
    writeHeader();
    for (let y = 0; y < H; y += 32) {
      const rows = Math.min(32, H - y);
      const data = nextBand(y, rows);
      if (!data) throw new Error('chybí data pruhu');
      prepareBand(data);
      for (let y0 = 0; y0 < rows; y0 += 8) {
        for (let x0 = 0; x0 < W; x0 += 8) encodeBlockAt(x0, y0);
      }
    }
    return finish();
  }

  return { width: W, height: H, writeHeader, prepareBand, encodeBlockAt, finish, encodeAll, byteLength: () => len };
}
