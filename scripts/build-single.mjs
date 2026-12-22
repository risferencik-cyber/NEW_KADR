// Sestaví celý Kadr do jediného souboru public/Kadr.html (CSS, JS, moduly i SVG ikony v sobě).
// Hodí se pro rychlé otevření dvojklikem, poslání AirDropem nebo uložení do Souborů.
// node scripts/build-single.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const pub = join(root, 'public');
const read = (p) => readFileSync(join(pub, p), 'utf8');

// Pořadí modulů: závislosti první.
const MODULES = ['js/presets.js', 'js/demo.js', 'js/engine.js', 'js/jpegenc.js', 'js/pngenc.js', 'app.js'];

function bundleModule(file) {
  let src = read(file);
  // Importy mezi moduly jsou po spojení zbytečné.
  src = src.replace(/^\s*import\s[\s\S]*?from\s*['"][^'"]+['"];?\s*$/gm, '');
  // export { a, b }; (jednořádkově i vícero řádků)
  src = src.replace(/^\s*export\s*\{[^}]*\}\s*;?\s*$/gm, '');
  // export const / let / function / class
  src = src.replace(/^export\s+(?=(const|let|var|function|class)\b)/gm, '');
  if (/\bimport\s|\bexport\s/.test(src)) {
    throw new Error(`V ${file} zůstal import/export, který se nepodařilo odstranit.`);
  }
  return `/* ---------- ${file} ---------- */\n${src.trim()}\n`;
}

const js = `(() => {\n'use strict';\n${MODULES.map(bundleModule).join('\n')}\n})();\n`;
const css = read('styles.css');
let html = read('index.html');

// Připojení na externí soubory nahradíme obsahem.
html = html
  .replace(/^\s*<link\s+rel="manifest"[^>]*>\s*$/gm, '')
  .replace(/^\s*<link\s+rel="apple-touch-icon"[^>]*>\s*$/gm, '')
  .replace(/^\s*<link\s+rel="icon"[^>]*>\s*$/gm, '')
  .replace(/^\s*<link\s+rel="stylesheet"\s+href="styles\.css"[^>]*>\s*$/m, `<style>\n${css}\n</style>`)
  .replace(/^\s*<script\s+type="module"\s+src="app\.js"\s*><\/script>\s*$/m, `<script>\n${js.replace(/<\/script/gi, '<\\/script')}\n</script>`);

// Odkazy relativní na externí soubory už v jednom souboru nemají co dělat.
if (/href="(styles\.css|app\.js|manifest\.webmanifest|icons\/)/.test(html) || /src="app\.js"/.test(html)) {
  throw new Error('V HTML zůstal odkaz na externí soubor.');
}

const banner = `<!--\n  Kadr — filmový fotolab v kapse (verze 1.1)\n  Jediný soubor: celá aplikace včetně stylů, skriptů a ikon.\n  Funguje offline, fotky se nikam neposílají. Vytvořeno z veřejných zdrojů projektu.\n-->\n`;
html = html.replace(/^<!doctype html>\s*/i, (m) => m + banner);

writeFileSync(join(pub, 'Kadr.html'), html);
const kb = (Buffer.byteLength(html) / 1024).toFixed(0);
console.log(`public/Kadr.html — ${kb} kB (JS ${(Buffer.byteLength(js) / 1024).toFixed(0)} kB, CSS ${(Buffer.byteLength(css) / 1024).toFixed(0)} kB)`);
