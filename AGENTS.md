# Project notes

freecode reads this file before every change. Add anything it should always remember about this project.

## Kadr — co si pamatovat

- Vanilla JS PWA bez frameworku, statické assety Workera v `public/` (`wrangler.jsonc`). Žádné build kroky pro web.
- Komunikace s uživatelem i UI česky, hovorově.
- Výpočty jen lokálně (Canvas 2D / ImageData) — žádný upload fotek, žádné AI služby.
- Filmový pás pod fotkou patří jen do záložky Film; v ostatních záložkách je skrytý.
- Pro režim je volitelný (`#btnPro` → `#proMenu` → `#btnProToggle`, `#app[data-pro="true"]`, `localStorage['kadr-pro']`). Prvky jen pro Pro mají třídu `.pro-only`. Základ musí jít zapnout/vypnout bez ztráty úprav.
- Po každé změně assetů zvýšit `VERSION` v `public/sw.js` (aktuálně `kadr-v1.3.0`) a přidat nové soubory do `SHELL`.
- `public/js/jpegenc.js` je identická kopie `scripts/jpeg-encoder.js` (baseline JPEG kodér pro dlaždicový výstup plného rozlišení) — po úpravě kodéru obojí synchronizovat. `public/js/pngenc.js` je proudový PNG kodér (RGB 8bit, `CompressionStream('deflate')`, iOS Safari 16.4+).
- Export: `exportPlan()` vybírá cestu: `jpeg-tiles` (JPEG nad `TILE_MIN_PIXELS` = 4 Mpx), `png-tiles` (PNG nad 4 Mpx, když je `state.pngStream`), jinak `canvas`. Dlaždice = sloupec max `TILE_W` 1024 px, pruh `BAND_ROWS` 32 řádků; s lokálními Pro filtry (textura, jasnost, odšumění, doostření) se počítá s přesahem `LOCAL_FILTER_HALO` (52 px, export z `engine.js`) a do pruhu se opisuje jen střed. Engine `renderImage` proto bere `x0, y0, fullWidth, fullHeight` (masky, vinětace, zrno vůči celku) a poloměry clarity/texture počítá z celé fotky, ne z dlaždice; brush maska po dílcích přes `maskW, maskH, vx, vy, vw, vh`. Dlaždicový výstup musí dát stejný výsledek jako celofotkový.
- Plátno na iOS: starší systémy max 4096 px na stranu a vždy max ~16,7 Mpx; proto `CANVAS_SAFE_PIXELS = 12_000_000` (jedno plátno pod limitem) a velké výstupy jen dlaždicově. WebP dlaždicově nejde (vlastní encoder nemáme) → canvas cesta se stropem ~12 Mpx. Náhled v exportním sheetu (`sheetArt`) se nesmí nastavovat na blob velkého výstupu (iOS by ho celý dekódoval) — nechává se malý `refreshSheetThumb`.
- `build-single.mjs` odmítne jakýkoli výskyt slov „import “ / „export “ v komentářích nebo řetězcích balených modulů (regex na zbylé importy) — v komentářích v `public/js/*.js` a `public/app.js` psát místo toho „výstup“ apod.
- Horní lišta: import, tiše wordmark `#brandMark` („Kadr“; tečka se objeví jen když `.is-edited`), vpravo reset / Pro / uložení. Žádný „doc-title“ se „Ukázková scéna“ (tu nese chip `#demoBadge` na fotce).
- Okno `state.crop/rotate/flipH/flipV` = rámec fotky; po každé změně rámce se staví pracovní buffer znovu (`rebuildWorkFromOrigin`) a masky se remapují (`remapMasksOnFrameChange`). Snapshoty historie rámec obsahují.
- `check_preview` na `/` začíná vždy s rozbaleným menu (stav se neukládá), takže klik na `#btnDeckToggle` jako první akce menu sbalí.
- Po změně `index.html`, `styles.css`, `app.js` nebo `js/*.js` znovu sestavit jednosouborovou verzi: `node scripts/build-single.mjs` (vytvoří `public/Kadr.html`, celá appka v jednom souboru).
- Testy: `node scripts/test-engine.mjs` a `node scripts/test-pro.mjs` (Node, bez prohlížeče; `ImageData` v Node neexistuje, engine bere `{ data, width, height }`).
- Nativní podepsanou IPA nejde v tomto prostředí sestavit (chybí macOS/Xcode); k dispozici je jen neověřený GitHub Actions workflow `.github/workflows/ios-unsigned.yml` na nepodepsanou IPA pro iLoader.

