# Kadr — filmový fotolab v kapse

Mobilní fotoeditor ve stylu temné komory: filmové profily inspirované Fujifilmem, kinofilmem a klasickými negativy, světlo, barva, atmosféra a tři druhy masek (lineární přechod, radiální kruh, štětec). Všechno se počítá přímo v telefonu, fotky se nikam neposílají.

Aplikace je **PWA** (funguje v Safari na iPhonu, jde přidat na plochu a běží offline) a zároveň má připravený **Capacitor obal**, ze kterého lze na macOS / GitHub Actions sestavit `.ipa`.

> **Proč „Kadr“?** Kadr je jeden okamžik filmu — a taky kousek světa, který si z fotky odneseš. Jméno je krátké, české, vejde se pod ikonu na ploše a v exportu zní dobře: `Kadr_portret_velvia-50.jpg`.

## Co to umí

- **14 filmových profilů + „Bez filmu“** — Classic Chrome, Velvia 50, Provia 100F, Astia Soft, Eterna, Acros 100, Classic Neg, Nostalgic Neg, Reala Ace, Superia 400, Portra 400, Gold 200, CineStill 800T, Tri-X 400. Každý profil je vlastní 3D LUT (19³), ne jen filtr.
- **Síla filmu 0–100 %** — dá se míchat s původní fotkou.
- **Světlo** — expozice, kontrast, světla, stíny, bílé, černé.
- **Barva** — teplota, odstín (tint), živost, saturace.
- **Atmosféra** — zrno, vinětace, vyblednutí, halace (červená záře kolem světel).
- **Masky** — lineární přechod, radiální kruh a štětec. Každá maska má vlastní expozici, kontrast, teplotu, živost a saturaci. Masky se ovládají přímo na fotce (táhni konec přechodu, kruh, nebo maluj prstem) a kreslí se jen do místa, kam dosáhnou.
- **Ořez a orientace** — záložka **Ořez** přímo na fotce: rámeček s pravidly třetin (táhni uvnitř pro posun, za okraje a rohy pro velikost), 11 poměrů stran (volný, původní, 1:1, 4:5, 3:4, 2:3, 9:16, 5:4, 4:3, 3:2, 16:9), otočení o 90°, překlopení vodorovně i svisle a „Původní rámec“. Masky se při změně rámce přepočítají, takže zůstanou na stejném místě fotky.
- **Před / po** — podrž oko v horním panelu fotky.
- **Zpět / vpřed** (až 26 kroků) a **reset** celé úpravy.
- **Export s nastavením** — formát **JPEG / PNG / WebP** (WebP se schová, když ho telefon neumí), kvalita (nejvyšší / vysoká / menší soubor) a rozlišení (originál po ořezu, nebo 12 / 8 / 4 Mpx). **JPEG i PNG v původním rozlišení** jdou ven i nad limit plátna iPhonu (třeba 4000×8000): fotka se počítá po malých dlaždicích, JPEG kóduje vlastní kodér a PNG teče přes vestavěnou kompresi prohlížeče, takže nikdy nevznikne velké plátno. Funguje to i s lokálními Pro filtry. Během vyvolávání ukazuje panel průběh v procentech a obrazovka neusne. Na iPhonu přes nativní sdílení, jinak přes Web Share API, případně stažení souboru.
- **Sbalení menu** — šipka nad záložkami (nebo tažení po úchytu) schová spodní panel, takže fotka dostane celou obrazovku; klepnutím se menu vrátí.
- **Bez sítě a bez účtu** — service worker drží app shell v cache, fotky zůstávají v paměti zařízení.

## Pro režim (volitelné „mega“ úpravy)

Základ zůstává pořád stejný. Kdo chce víc, klepne v horním panelu na **Pro** a v menu přepne **Zapnout Pro režim**. Volba se pamatuje (`localStorage`), takže příště už je Pro rovnou zapnuté. Vypnutím se jen schovají profi nástroje — všechny dosavadní úpravy zůstanou.

Co Pro přidá:

- **Křivky** — editor tónové křivky pro RGB i zvlášť kanály R, G, B. Klepnutím do grafu přidáš bod, tažením ho posuneš, dvojklikem nebo vytažením mimo graf ho odebereš; „Srovnat“ vrátí kanál do rovné čáry. Křivka je monotónní kubický splajn a v pozadí je orientační histogram fotky. (Žádné „Auto“ křivky ani předvolby.)
- **Mix barev** — 8 barevných rozsahů (červená, oranžová, žlutá, zelená, tyrkysová, modrá, fialová, purpurová). Pro každý zvlášť odstín, sytost a jas. Tečka na vzorníku ukazuje, že je rozsah upravený.
- **Tónování** — zvlášť barva a jas pro stíny, středy a světla (odstín 0–360° s duhovým jezdcem), plus prolnutí a vyvážení zón.
- **Atmosféra v Pro** — navíc **Textura**, **Jasnost** (clarity) a **Odhaz** (dehaze) v rozsahu −100 až +100.
- **Detaily** — **Doostření** a **Odšumění** (0–100), počítají se až na výstupu.

Pro úpravy vstupují do stejné historie (zpět/vpřed), resetu i exportu jako zbytek. Křivky, mix barev a tónování jdou dohromady s filmovým profilem i maskami.

## Ovládání

1. **Vyber fotku** — ikona galerie vlevo nahoře. Bez vybrané fotky se zobrazuje procedurálně generovaná „Ukázková scéna“ (označená chipem „Ukázka“).
2. **Film** — pás pod fotkou; listuje se tahem. První karta je „Bez filmu“. Sílu doladíš jezdcem.
3. **Ořez** — poměr stran, otočení, překlopení a rámeček na fotce. Klepnutím na **Hotovo** (nebo odchodem na jinou záložku) se ořez potvrdí a fotka se překreslí s ostatními úpravami.
4. **Světlo / Barva / Atmosféra** — záložky ve spodním panelu.
5. **Masky** — vyber tvar (přechod, kruh, štětec), vytvoř ho a uprav na fotce i jezdci. U štětce přepínáš malování / gumu a velikost; „Hotovo“ tah uzavře.
6. **Sbalení menu** — šipka (nebo tažení) na úchytu nad záložkami schová spodní panel a ukáže celou fotku; klepnutí navíc menu zase vrátí.
7. **Uložit fotku** — zobrazí náhled, náhled výsledku a nastavení (formát, kvalita, rozlišení); pak sdílení nebo stažení.
8. **Pro** (nepovinné) — tlačítko v horním panelu vedle resetu. V menu se zapíná Pro režim; po zapnutí se v liště záložek objeví Křivky, Mix barev, Tónování a Detaily (lišta se pak posouvá do strany) a v Atmosféře tři jezdce navíc.

## Instalace na iPhone jako PWA (nejrychlejší cesta, bez podpisu)

1. Otevři adresu aplikace v **Safari** na iPhonu.
2. Klepni na **Sdílet** → **Přidat na plochu** → **Přidat**.
3. Spusť Kadr z plochy — otevře se na celou obrazovku bez adresního řádku a po prvním načtení funguje i offline.

## Instalace přes iLoader (nepodepsaná IPA)

iLoader (`https://github.com/nab138/iloader`) umí nainstalovat jen `.ipa`, kterou podepíše tvým Apple ID (zdarma certifikát platí 7 dní, pak je potřeba obnovit). V tomto cloudu nejde IPA sestavit, protože chybí macOS a Xcode. Připravil jsem ale hotový obal i workflow, který IPA sestaví na GitHubu:

1. Nahraj tento projekt do svého repozitáře na GitHubu (větev `main`).
2. Na GitHubu otevři **Actions** → **Build unsigned iOS IPA** → **Run workflow**.
3. Po doběhnutí (cca 5–10 min) stáhni u daného běhu artefakt **`Kadr-unsigned-ipa`** a rozbal ho — uvnitř je `Kadr-unsigned.ipa`.
4. V iLoaderu zvol **Import IPA** (nebo přes dokumenty / Sdílení) a vyber `Kadr-unsigned.ipa`. iLoader ho podepíše tvým Apple ID a nainstaluje.

Co workflow dělá: nainstaluje Capacitor 8, přidá `ios/` (Swift Package Manager), sesynchronizuje webové soubory a pluginy, doplní do `Info.plist` české texty oprávnění (fotoaparát, knihovna fotek) a sestaví nepodepsaný archiv `xcodebuild archive` → `Payload/App.app` → `Kadr-unsigned.ipa`.

> **Poznámka k ověření:** Workflow je připravený, ale v prostředí Freecode Cloud nešel spustit (chybí macOS runner), takže jeho první běh je potřeba zkontrolovat na GitHubu. Stejně tak nativní větev (Capacitor Camera / Filesystem / Share) není v Capacitoru otestovaná — bez pluginů aplikace spadne zpět na `<input type="file">`, Web Share API a stažení souboru. Projekt je potřeba nahrát na GitHub jako celek, včetně skryté složky `.github/workflows/`.

Workflow se spustí i při pushi tagu `v*` (např. `git tag v1.0.0 && git push --tags`).

## Omezení

- **Žádné RAW** — načítají se běžné obrázky (JPEG, HEIC podle podpory prohlížeče, PNG, WebP). HEIC v Safari na iPhonu funguje, v desktopovém Chromiu nemusí.
- **Žádné AI předmětové masky** — masky jsou jen geometrické (přechod, kruh) a ruční štětec; neumí rozpoznat oblohu ani člověka.
- **Export a limit plátna na iOS** — Safari na iPhonu zvládne na jedno plátno jen zhruba 16,7 Mpx a starší systémy navíc max 4096 px na stranu. Proto **JPEG i PNG v plném rozlišení** (třeba 4000×8000) jdou ven po dlaždicích: každá dlaždice je nejvýš 1024 px široká a 32 řádků vysoká a skládá se do obyčejného pole, ne na plátno. PNG dlaždicově zvládne Safari 16.4+ (starší systém ho zmenší na ~12 Mpx a panel to napíše). **WebP** vlastní kodér nemá, takže jde přes jedno plátno a nad ~12 Mpx se zmenší. Když by export i tak narazil na paměť telefonu, aplikace to zkusí znovu jako JPEG v menším rozlišení (nejdřív ~12 Mpx, pak ~4,5 Mpx) a napíše to hláškou. Chování na skutečném iPhonu (hlavně čas u 32Mpx fotek a chování sdílení velkého souboru) je potřeba ověřit na zařízení.
- **Velké fotky z iPhonu** — náhled se počítá v pracovním rozlišení (zhruba do 1,5 Mpx), při tažení jezdce se kreslí rychlý náhled a po usazení se dopočítá plný. Plné rozlišení se použije jen při exportu. Původní soubor se nemění.
- **Filmové profily jsou inspirace**, ne oficiální Fujifilm / Kodak LUTy; názvy slouží k orientaci v charakteru obrazu.
- **Film se neukládá do souboru** — export je vždy „zapečený“ JPEG / PNG / WebP, úpravy zůstávají jen v paměti relace (po zavření aplikace zmizí; historii nelze obnovit). Pamatuje se jen přepínač Pro režimu a nastavení exportu (formát, kvalita, rozlišení).
- **Pro je jen volitelná nadstavba** — křivky nemají „Auto“, mix barev a tónování jsou bez předvoleb a bez AI. Lokální filtry (textura, jasnost, odšumění, doostření) počítají okolí pixelů, takže náhled s nimi může být na starším iPhonu o něco pomalejší; export pak trvá déle úměrně rozlišení.
- **Křivky a Pro nástroje jsou inspirované Lightroomem**, nejde o kopii jeho algoritmů ani rozhraní.

## Struktura projektu

```
public/                 statické assety PWA (tohle se servíruje a balí do IPA)
  index.html            kompletní rozhraní + SVG ikony
  Kadr.html             celá aplikace v jediném souboru (generuje scripts/build-single.mjs), funguje i offline bez serveru
  styles.css            vizuál (tmavá komora, jantarový akcent, glass panely, responzivita)
  app.js                logika UI, načítání fotek, historie, masky, štětec, Pro režim (křivky, mix, tónování), export, PWA
  js/engine.js          výpočetní jádro: 3D LUT, globální úpravy, křivky, mix barev, tónování, lokální filtry, masky, zrno, vinětace, halace; umí dlaždice (x0/y0/fullWidth/fullHeight) pro export po pruzích
  js/jpegenc.js         vlastní baseline JPEG kodér (4:4:4) pro dlaždicový výstup plného rozlišení
  js/pngenc.js          proudový PNG kodér (RGB, CompressionStream) pro velké PNG bez velkého plátna
  js/presets.js         14 filmových profilů + none
  js/demo.js            procedurální ukázková scenérie 1080×1350
  sw.js                 service worker (network-first + cache fallback)
  manifest.webmanifest  PWA manifest (standalone, čeština, ikony)
  icons/                vygenerované PNG + SVG ikony
scripts/
  test-engine.mjs       Node test jádra (profily, černobílá, identita, masky)
  test-pro.mjs          Node test Pro úprav (křivky, mix barev, tónování, lokální filtry, výkon)
  jpeg-encoder.js       zdrojový JPEG kodér (do public/js/jpegenc.js se kopíruje)
  build-single.mjs      sestaví celý Kadr do jediného souboru public/Kadr.html
  make-icons.mjs        generátor PNG ikon bez závislostí
.github/workflows/
  ios-unsigned.yml      macOS build nepodepsané IPA + artefakt
capacitor.config.json   appId cz.kadr.app, webDir public
wrangler.jsonc          hosting statických assetů Workera
```

## Vývoj

```bash
node scripts/test-engine.mjs     # test výpočetního jádra (bez prohlížeče)
node scripts/test-pro.mjs        # test Pro úprav (křivky, mix barev, tónování, lokální filtry)
node scripts/make-icons.mjs      # znovu vygeneruje ikony do public/icons
node scripts/build-single.mjs    # sestaví public/Kadr.html — celou appku v jednom souboru (CSS, JS, ikony v sobě)
npm install                      # jen pro Capacitor (nativní obal)
npm run ios:add                  # přidá ios/ (jen na macOS / v CI)
npm run ios:sync                 # synchronizuje web do ios/
```

Lokálně stačí `public/` servírovat libovolným statickým serverem (např. `npx serve public`) a otevřít v prohlížeči; pro service worker a Web Share je potřeba `https://` nebo `localhost`.
