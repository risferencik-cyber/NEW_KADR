// Test pro úprav: křivky, mix barev, tónování, lokální filtry. node scripts/test-pro.mjs
import { FILM_BY_ID } from '../public/js/presets.js';
import { buildFilmLut, renderImage, buildCurveLut, sampleCurve, COLOR_RANGES } from '../public/js/engine.js';

let failed = 0;
const check = (name, ok, detail = '') => {
  console.log(`${ok ? 'ok  ' : 'CHYBA'} ${name}${detail ? ' — ' + detail : ''}`);
  if (!ok) failed++;
};

const W = 160, H = 120;
const make = () => ({ width: W, height: H, data: new Uint8ClampedArray(W * H * 4) });

// Testovací obrázek: barevné pruhy (červená, oranžová, zelená, modrá, šedá) + gradient jasu
function makeBars() {
  const img = make();
  const cols = [[220, 40, 40], [240, 140, 40], [40, 190, 70], [40, 80, 220], [128, 128, 128], [20, 20, 24], [245, 245, 240]];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = (y * W + x) * 4;
    const c = cols[Math.floor(x / (W / cols.length)) % cols.length];
    img.data[i] = c[0]; img.data[i + 1] = c[1]; img.data[i + 2] = c[2]; img.data[i + 3] = 255;
  }
  return img;
}
const zero = { exposure: 0, contrast: 0, highlights: 0, shadows: 0, whites: 0, blacks: 0, temperature: 0, tint: 0, vibrance: 0, saturation: 0, grain: 0, vignette: 0, fade: 0, halation: 0, texture: 0, clarity: 0, dehaze: 0, sharpen: 0, denoise: 0 };
const none = FILM_BY_ID.none;
const render = (src, extra = {}, params = zero) => {
  const dst = make();
  renderImage(src, dst, { params, preset: none, strength: 0, lut: null, masks: [], width: W, height: H, ...extra });
  return dst;
};
const maxDiff = (a, b) => { let m = 0; for (let i = 0; i < a.data.length; i++) m = Math.max(m, Math.abs(a.data[i] - b.data[i])); return m; };
const avg = (img, x0, x1) => {
  let r = 0, g = 0, b = 0, n = 0;
  for (let y = 10; y < H - 10; y += 3) for (let x = x0; x < x1; x += 3) { const i = (y * W + x) * 4; r += img.data[i]; g += img.data[i + 1]; b += img.data[i + 2]; n++; }
  return [r / n, g / n, b / n];
};

const src = makeBars();
const base = render(src);

/* ---------- Křivky ---------- */
const ident = { rgb: [[0, 0], [1, 1]], r: [[0, 0], [1, 1]], g: [[0, 0], [1, 1]], b: [[0, 0], [1, 1]] };
check('křivky: identity vrací null', buildCurveLut(ident) === null);
const tbl = sampleCurve([[0, 0], [0.25, 0.16], [0.75, 0.84], [1, 1]]);
let monotone = true;
for (let i = 1; i < 256; i++) if (tbl[i] < tbl[i - 1] - 1e-6) monotone = false;
check('křivky: S-křivka je monotonní', monotone, `0.25→${tbl[64].toFixed(2)} 0.5→${tbl[128].toFixed(2)} 0.75→${tbl[191].toFixed(2)}`);
check('křivky: S-křivka ztmaví stíny a zesvětlí světla', tbl[64] < 0.2 && tbl[191] > 0.8);
const sCurve = { ...ident, rgb: [[0, 0], [0.25, 0.16], [0.75, 0.84], [1, 1]] };
const cOut = render(src, { curves: sCurve });
const cLut = buildCurveLut(sCurve);
check('křivky: render mění obraz', maxDiff(base, cOut) > 10, `max rozdíl ${maxDiff(base, cOut)}`);
check('křivky: LUT je kombinace RGB + kanálu', cLut.r[cLut.r.length - 1] === 255 && cLut.r[0] === 0);
const rCurve = { ...ident, r: [[0, 0], [0.5, 0.65], [1, 1]] };
const rOut = render(src, { curves: rCurve });
const gBar = avg(base, 48, 66), gBarR = avg(rOut, 48, 66);
check('křivky: jen R kanál zesvětlí červenou ve středech', gBarR[0] > gBar[0] + 10 && Math.abs(gBarR[1] - gBar[1]) < 1, `R ${gBar[0].toFixed(0)}→${gBarR[0].toFixed(0)}`);

/* ---------- Mix barev ---------- */
const mixZero = Object.fromEntries(COLOR_RANGES.map((c) => [c.id, { h: 0, s: 0, l: 0 }]));
check('mix: nulový mix je identita', maxDiff(base, render(src, { colorMix: mixZero })) === 0);
const mixBlue = { ...mixZero, blue: { h: 0, s: -100, l: 0 } };
const blueOff = render(src, { colorMix: mixBlue });
const b0 = avg(base, 72, 90), b1 = avg(blueOff, 72, 90);
const satOf = ([r, g, b]) => Math.max(r, g, b) - Math.min(r, g, b);
check('mix: modrá −100 sytost odbarví modrý pruh', satOf(b1) < satOf(b0) - 40, `sytost ${satOf(b0).toFixed(0)}→${satOf(b1).toFixed(0)}`);
const redKeep0 = avg(base, 0, 20), redKeep1 = avg(blueOff, 0, 20);
check('mix: ostatní barvy zůstanou', Math.abs(satOf(redKeep0) - satOf(redKeep1)) < 3);
const mixLum = { ...mixZero, green: { h: 0, s: 0, l: 100 } };
const g0 = avg(base, 48, 66), g1 = avg(render(src, { colorMix: mixLum }), 48, 66);
check('mix: zelená +100 jas zesvětlí zelený pruh', g1[1] > g0[1] + 15, `G ${g0[1].toFixed(0)}→${g1[1].toFixed(0)}`);
const mixHue = { ...mixZero, red: { h: 100, s: 0, l: 0 } };
const h0 = avg(base, 0, 20), h1 = avg(render(src, { colorMix: mixHue }), 0, 20);
check('mix: posun odstínu červené změní barvu', Math.abs(h1[1] - h0[1]) > 15 || Math.abs(h1[2] - h0[2]) > 15, `G ${h0[1].toFixed(0)}→${h1[1].toFixed(0)}`);

/* ---------- Tónování ---------- */
const gradeZero = { shadows: { h: 200, s: 0, l: 0 }, midtones: { h: 30, s: 0, l: 0 }, highlights: { h: 45, s: 0, l: 0 }, blending: 50, balance: 0 };
check('tónování: nulové je identita', maxDiff(base, render(src, { grading: gradeZero })) === 0);
const gradeBlue = { ...gradeZero, shadows: { h: 240, s: 80, l: 0 } };
const gb = render(src, { grading: gradeBlue });
const dark0 = avg(base, 117, 135), dark1 = avg(gb, 117, 135);
check('tónování: modré stíny zmodrají tmavé pixely', (dark1[2] - dark1[0]) > (dark0[2] - dark0[0]) + 15, `B−R ${(dark0[2] - dark0[0]).toFixed(0)}→${(dark1[2] - dark1[0]).toFixed(0)}`);
const light0 = avg(base, 140, 158), light1 = avg(gb, 140, 158);
check('tónování: světla zůstanou nedotčená', maxDiff({ data: new Uint8ClampedArray([light0[0] - light1[0], light0[1] - light1[1], light0[2] - light1[2]]) }, { data: new Uint8ClampedArray([0, 0, 0]) }) < 4);
const gradeWarm = { ...gradeZero, highlights: { h: 40, s: 80, l: 0 } };
const gw = render(src, { grading: gradeWarm });
const hl0 = avg(base, 140, 158), hl1 = avg(gw, 140, 158);
check('tónování: teplá světla ohřejí bílé pixely', (hl1[0] - hl1[2]) > (hl0[0] - hl0[2]) + 15, `R−B ${(hl0[0] - hl0[2]).toFixed(0)}→${(hl1[0] - hl1[2]).toFixed(0)}`);
const gradeLum = { ...gradeZero, midtones: { h: 30, s: 0, l: 100 } };
check('tónování: jas středů zesvětlí obraz', avg(render(src, { grading: gradeLum }), 0, W)[0] > avg(base, 0, W)[0] + 5);

/* ---------- Lokální filtry ---------- */
const tex = render(src, {}, { ...zero, texture: 60 });
const cla = render(src, {}, { ...zero, clarity: 60 });
const dhi = render(src, {}, { ...zero, dehaze: 60 });
const dlo = render(src, {}, { ...zero, dehaze: -60 });
const shp = render(src, {}, { ...zero, sharpen: 70 });
const den = render(src, {}, { ...zero, denoise: 80 });
check('textura: mění obraz', maxDiff(base, tex) > 0, `max rozdíl ${maxDiff(base, tex)}`);
check('jasnost: mění obraz', maxDiff(base, cla) > 0, `max rozdíl ${maxDiff(base, cla)}`);
check('odhaz +: zvýší kontrast (tmavé ztmaví)', avg(dhi, 117, 135)[0] < avg(base, 117, 135)[0] - 2);
check('odhaz −: přidá závoj (tmavé zesvětlá)', avg(dlo, 117, 135)[0] > avg(base, 117, 135)[0] + 10);
check('doostření: mění obraz', maxDiff(base, shp) > 0, `max rozdíl ${maxDiff(base, shp)}`);
check('odšumění: mění obraz', maxDiff(base, den) > 0, `max rozdíl ${maxDiff(base, den)}`);

/* ---------- Výkon ---------- */
const t0 = performance.now();
render(src, { curves: sCurve, colorMix: mixLum, grading: gradeBlue }, { ...zero, texture: 30, clarity: 30, dehaze: 20, sharpen: 40, denoise: 30 });
const ms = performance.now() - t0;
check('vše zapnuté najednou projde', true, `${ms.toFixed(1)} ms na ${W}×${H}`);
const lut = buildFilmLut(FILM_BY_ID.velvia, 1);
const t1 = performance.now();
render(src, { lut, curves: sCurve, colorMix: mixHue, grading: gradeWarm }, { ...zero, exposure: 15, contrast: 10, texture: 30, clarity: 30, dehaze: 20, sharpen: 40, denoise: 30 });
console.log(`kompletní řetěz s filmem: ${(performance.now() - t1).toFixed(1)} ms na ${W}×${H}`);

console.log(failed ? `CHYBY: ${failed}` : 'Vše prošlo.');
process.exit(failed ? 1 : 0);
