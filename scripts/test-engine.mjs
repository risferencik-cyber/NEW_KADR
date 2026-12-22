// Rychlý bezbrowserový test výpočetního jádra: node scripts/test-engine.mjs
import { FILM_PRESETS, FILM_BY_ID } from '../public/js/presets.js';
import { buildFilmLut, renderImage, maskWeight } from '../public/js/engine.js';

const W = 240, H = 180;
const make = () => ({ width: W, height: H, data: new Uint8ClampedArray(W * H * 4) });
const src = make();
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
  const i = (y * W + x) * 4;
  src.data[i] = x * 255 / (W - 1);
  src.data[i + 1] = y * 255 / (H - 1);
  src.data[i + 2] = (x + y) * 255 / (W + H - 2);
  src.data[i + 3] = 255;
}
const dst = make();
const params = { exposure: 20, contrast: 15, highlights: -30, shadows: 25, whites: 10, blacks: -10, temperature: 15, tint: -5, vibrance: 20, saturation: 5, grain: 20, vignette: 20, fade: 10, halation: 10 };
const masks = [
  { type: 'radial', geom: { cx: 0.5, cy: 0.5, rx: 0.25, ry: 0.3, feather: 60 }, adjust: { exposure: 30, contrast: 10, temperature: 20, saturation: 15 } },
  { type: 'linear', geom: { ax: 0.5, ay: 0.8, bx: 0.5, by: 0.3 }, adjust: { exposure: -20, saturation: -10 } },
];

let failed = 0;
const t0 = performance.now();
for (const preset of FILM_PRESETS) {
  const lut = buildFilmLut(preset, 1);
  renderImage(src, dst, { params, preset, strength: 100, lut, masks, width: W, height: H });
  let sum = 0, min = 255, max = 0, bad = 0;
  for (let i = 0; i < dst.data.length; i += 4) {
    for (let c = 0; c < 4; c++) {
      const v = dst.data[i + c];
      if (!Number.isFinite(v) || v < 0 || v > 255) bad++;
    }
    const r = dst.data[i], g = dst.data[i + 1], b = dst.data[i + 2];
    sum += r; min = Math.min(min, r); max = Math.max(max, r);
  }
  if (bad > 0) failed++;
  console.log(preset.id.padEnd(16), 'avgR', (sum / (W * H)).toFixed(1), 'min', String(min).padStart(3), 'max', String(max).padStart(3), bad ? `CHYBY ${bad}` : 'ok');
}
// Černobílé profily: bez dalších barevných úprav mají být kanály téměř shodné (jen jemné tónování).
const zeroParams = { exposure: 0, contrast: 0, highlights: 0, shadows: 0, whites: 0, blacks: 0, temperature: 0, tint: 0, vibrance: 0, saturation: 0, fade: 0, grain: 0, vignette: 0, halation: 0 };
for (const preset of FILM_PRESETS.filter((p) => p.transform?.bw)) {
  renderImage(src, dst, { params: zeroParams, preset, strength: 100, lut: buildFilmLut(preset, 1), masks: [], width: W, height: H });
  let maxDiff = 0;
  for (let i = 0; i < dst.data.length; i += 4) {
    const r = dst.data[i], g = dst.data[i + 1], b = dst.data[i + 2];
    maxDiff = Math.max(maxDiff, Math.abs(r - g), Math.abs(g - b), Math.abs(r - b));
  }
  console.log('černobílý', preset.id.padEnd(12), 'max rozdíl kanálů', maxDiff, maxDiff <= 12 ? 'ok' : 'CHYBA');
  if (maxDiff > 12) failed++;
}

// Síla 0 musí vrátit identitu (bez zrna/vinětace)
renderImage(src, dst, { params: { ...params, grain: 0, vignette: 0, halation: 0, fade: 0, exposure: 0, contrast: 0, highlights: 0, shadows: 0, whites: 0, blacks: 0, temperature: 0, tint: 0, vibrance: 0, saturation: 0 }, preset: FILM_BY_ID.velvia, strength: 0, lut: null, masks: [], width: W, height: H });
let identity = true;
for (let i = 0; i < src.data.length; i++) if (src.data[i] !== dst.data[i]) { identity = false; break; }
console.log('identita při síle 0:', identity ? 'ok' : 'CHYBA');
if (!identity) failed++;

// Váhy masek
const wEnd = maskWeight({ type: 'linear', geom: { ax: 0.5, ay: 0.8, bx: 0.5, by: 0.3 } }, 0.5, 0.2);
const wStart = maskWeight({ type: 'linear', geom: { ax: 0.5, ay: 0.8, bx: 0.5, by: 0.3 } }, 0.5, 0.9);
const wCenter = maskWeight({ type: 'radial', geom: { cx: 0.5, cy: 0.5, rx: 0.25, ry: 0.3, feather: 50 } }, 0.5, 0.5);
const wOutside = maskWeight({ type: 'radial', geom: { cx: 0.5, cy: 0.5, rx: 0.25, ry: 0.3, feather: 50 } }, 0.95, 0.95);
console.log('masky: lineární konec', wEnd.toFixed(2), 'začátek', wStart.toFixed(2), 'střed kruhu', wCenter.toFixed(2), 'mimo kruh', wOutside.toFixed(2));
if (!(wEnd > 0.95 && wStart < 0.05 && wCenter > 0.99 && wOutside < 0.01)) failed++;

console.log(`Celkem ${FILM_PRESETS.length} profilů za ${(performance.now() - t0).toFixed(1)} ms, chyby: ${failed}`);
process.exit(failed ? 1 : 0);
