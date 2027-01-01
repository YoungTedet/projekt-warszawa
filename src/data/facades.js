// Opis elewacji dopisywany do brył: która ściana patrzy na ulicę, epoka, liczba kondygnacji, adres i materiał dachu.
// f – litera na każdą krawędź obrysu (kolejno po pierścieniach): s ulica, y podwórko, b ściana ślepa przy sąsiedzie.
// e – epoka: 1 kamienica sprzed wojny, 2 socrealizm (MDM), 3 blok z lat 60. i 70., 4 nowa zabudowa, 5 biurowiec w kamieniu, 6 garaż lub budynek gospodarczy.
import { boxGrid } from '../geo/grid.js';
import { pietra } from './skan.js';

export const ERA = { NONE: 0, TENEMENT: 1, MDM: 2, BLOCK: 3, NEW: 4, OFFICE: 5, UTILITY: 6 };
export const ROOF = { FELT: 1, SHEET: 2, COPPER: 3, TILES: 4, GRAVEL: 5, GREEN: 6, GLASS: 7, SLAB: 8 };
const MATERIAL = [[/tar|felt|bitum/, ROOF.FELT], [/copper/, ROOF.COPPER], [/tile|slate/, ROOF.TILES], [/gravel/, ROOF.GRAVEL], [/grass|green/, ROOF.GREEN], [/glass|mirror/, ROOF.GLASS], [/concrete|stone|plaster/, ROOF.SLAB], [/metal|steel|alumin|zinc/, ROOF.SHEET]];
const num = (v) => { const n = parseFloat(v); return Number.isFinite(n) ? n : undefined; };
const frac = (s) => { let h = 7; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 99991; return h / 99991; };

// Poprawki ze zdjęć dla budynków przy kwartale Pałacu, których tagi mylą: styl (s), epoka (e), mansarda (m), kolor (c, tylko gdy OSM go nie podaje; over: 1 zastępuje),
// materiał dachu (rm, gdy brak w OSM; roof: [materiał, kolor] zastępuje), wysokość w metrach (h) i kondygnacje (fl) najwyższej bryły,
// flat – płaski dach zamiast spadzistego z OSM, blind – numery ślepych ścian obrysu, x – wygląd przepisany do bryły: cy kolor od podwórka, cb kolor ścian ślepych, sd ziarno wzoru okien, bal balkony (0 brak, 1 na każdej ścianie), bc kolor płyt balkonów.
// Źródła zdjęć: docs/referencje-podworka.md, docs/referencje-zlota-chmielna.md i docs/referencje-obwod.md.
const KNOWN = {
  w28252464: { s: 1, e: 1, m: 1, c: 0xcfc3a4, over: 1 },            // Hotel Polonia Palace: tynkowana kamienica z mansardą, z wysokości wychodził biurowiec
  r1630491: { e: 1, c: 0xd3d2cb, rm: 3 },       // Al. Jerozolimskie 49: jasnoszary tynk, zielony dach
  r71497: { e: 1, c: 0x7f7263, h: 21, fl: 6, m: 1, roof: [2, 0x98a4ad], blind: [14, 15, 20], x: { cy: 0xd6c9a8, cb: 0xc3d3d6, bal: 0 } }, // Sienna 45: brunatny tynk, wykusze (landmarks/kwartal.js), bladoniebieska ściana od al. Jana Pawła II, dach z szarej blachy
  w30621657: { e: 1, c: 0x9a9079, h: 19.8, fl: 6, roof: [1, 0x4d5b49], blind: [21], x: { cy: 0xd8cdb0, cb: 0xd5caae } }, // Sienna 43A: przyziemie z okładziny, zielona papa, szczyt bez okien
  w321008760: { e: 1, c: 0x9a9079, h: 19.8, fl: 6, roof: [1, 0x4d5b49], blind: [3], x: { cy: 0xd8cdb0, cb: 0xd5caae } }, // Sienna 43
  r71498: { e: 1, c: 0xbfb294, h: 19.8, fl: 6, roof: [3, 0x5fa893], blind: [28, 37], x: { cy: 0xd8cdb0, cb: 0xd5caae } }, // Sienna 41: jasnozielona blacha miedziana
  w30621991: { e: 1, c: 0xaea58f, over: 2, roof: [3, 0x74876a], x: { bal: 0 } }, // Mariańska 1, dawna Kasa Chorych: szarobeżowy tynk, dach z patyną, bez balkonów
  w1149290745: { h: 2.8, fl: 1, e: 6, c: 0xc9c8c2 }, // budka przy parkingu na Śliskiej: bez wysokości w OSM wychodziła wieża 9 m
  w30612854: { x: { sd: 0.21857, bal: 1, bc: 0xa98a55 } }, // Pańska 3: kremowy tynk, ochrowe balkony
  w30612859: { c: 0xccd5da, over: 2, x: { sd: 0.0498, bal: 1, bc: 0x9fc0d8 } }, // Pańska 5: bladoniebieski tynk, błękitne balkony
  w30612860: { c: 0xdbdbd6, over: 2, x: { sd: 0.14219, bal: 1, bc: 0xe6e6e2 } }, // Pańska 7: biały tynk i białe balkony
  w30612855: { c: 0xcbc2b2, x: { sd: 0.31857, bal: 0 } }, // Śliska 3: beżowe płyty bez balkonów
  w30612858: { c: 0xe2e1cd, x: { sd: 0.40338, bal: 0 } }, // Śliska 10: kremowy punktowiec bez balkonów
  // Złota, Chmielna, Emilii Plater i Zielna (źródła: docs/referencje-zlota-chmielna.md). Przy dachu spadzistym h obejmuje też dach, bo z samych pięter wychodziły budynki o piętro za niskie.
  w98345836: { e: 3, c: 0xc9c3b2, over: 2, x: { bal: 0 } }, // Emilii Plater 36: szarobeżowy tynk bez balkonów; cofnięte piętro w landmarks/srodmiescie.js
  w165488678: { c: 0xd9dbd8, over: 2 }, // Igrek: jasnoszare płyty
  w28481900: { e: 3, c: 0xe2dfd4, over: 2, x: { bal: 1, bc: 0xcfcabb } }, // Zielna 45: biały blok z balkonami
  w308389693: { e: 3, c: 0xe3dcc0, over: 2, x: { bal: 0 } }, // Chmielna 98: kremowa płyta na dwukondygnacyjnym pawilonie
  w140367198: { c: 0xcfbfb4, over: 2, x: { bal: 1, bc: 0x8a9488 } }, // Złota 62: różowobeżowy tynk, szarozielone balkony
  w308634671: { c: 0xe2d6ae, over: 2, x: { bal: 1, bc: 0xc9a468 } }, // Złota 60: kremowożółty, ochrowe loggie
  w140256893: { c: 0xe6e1d2, over: 2, x: { bal: 1, bc: 0xb8a27e } }, // Złota 61: kremowy, beżowobrązowe loggie
  w140256895: { c: 0xddd8cb, over: 2, x: { bal: 0 } }, // Złota 63A: złamana biel, siatka okien
  w308389690: { e: 1, c: 0xcdbf9f, over: 2, h: 20.6 }, // Złota 65: beżowa kamienica
  w308389691: { e: 1, c: 0x8f8676, over: 2, h: 21.4, x: { bal: 1 } }, // Złota 65A: ciemna, z wieloma balkonami
  w1021649061: { s: 1, e: 2, c: 0xe0dccf, over: 2, x: { bal: 0 } }, // Złota 58: szkoła w bielonym tynku
  w30609769: { c: 0xd9d3bd, over: 2, x: { bal: 1, bc: 0xd2cdb8 } }, // Złota 11: kremowy blok z balkonami
  w30302703: { c: 0xdedac8, over: 2, x: { bal: 0, cb: 0xcdb27c } }, // Złota 6: kremowy, ochrowe szczyty
  w903924226: { s: 2, e: 2, c: 0xc3bfb3, over: 2 }, w29021444: { s: 2, e: 2, c: 0xc6c3b8, over: 2, h: 26, fl: 7, x: { bal: 0 } }, // Złota 9 i 7: jasnoszary wapień, 7 pięter
  w29021435: { c: 0xd6c9a8, over: 2, x: { bal: 1, bc: 0xa98866 } }, // Chmielna 34: kremowy blok, brązowe balkony
  w29021436: { e: 1, c: 0x8b6a55, over: 2, h: 28, fl: 7, x: { bal: 1 } }, // Chmielna 32: brunatna okładzina
  w29021451: { e: 1, c: 0xe2e0d8, over: 2, h: 20.8, fl: 4, roof: [2, 0x7d8589], x: { cy: 0xd9d2bd, bal: 1 } }, // Chmielna 30: biała neorenesansowa kamienica, balkony
  w29021449: { s: 1, e: 1, c: 0x94796a, over: 2, h: 22, fl: 5, roof: [2, 0x868c8e], x: { cy: 0xd3c7a6, bal: 0 } }, // Chmielna 28: brązowofioletowy tynk
  w29021434: { e: 1, c: 0xdcd3bd, over: 2, h: 24.6, fl: 6, x: { cy: 0xe0d3a4 } }, // Chmielna 26: kremowy front, żółtawe podwórko
  w29021440: { e: 1, c: 0xd9cfb4, over: 2, h: 19, fl: 4, x: { cy: 0xe0d3a4 } }, // Chmielna 24
  w709565799: { s: 2, e: 1, c: 0xcdb27f, over: 2, h: 25, fl: 6 }, // Dom pod Orłami (Jasna 1): żółtawy piaskowiec, zaokrąglony narożnik
  // Pas dołożony w styczniu 2027 (źródła: docs/referencje-pas-100.md).
  w28095157: { e: 1, m: 1, c: 0xd8d3c4, over: 2, roof: [2, 0x87919a], x: { cy: 0xd2c7a4, bal: 1 } }, // Szpitalna 8, kamienica Wedla: jasnoszary tynk, mansarda z blachy
  w907159625: { e: 1, c: 0x9a6a52, over: 2, x: { cy: 0x9a6a52, cb: 0xbfb093, bal: 0 } }, // Szpitalna 6A, oficyna: goła cegła
  r12276245: { e: 1, c: 0xdccbbb, over: 2, x: { bal: 1 } }, // Szpitalna 5: różowokremowa z białym detalem
  w30804324: { e: 3, c: 0xb9b6ae, over: 2, x: { bal: 1, bc: 0xdcdcd6 } }, // Szpitalna 1: szary blok z białymi balkonami
  w28095151: { e: 1, c: 0xd3b677, over: 2, x: { bal: 1 } }, w28095162: { e: 1, c: 0xe3d7a2, over: 2, x: { bal: 0 } }, // Chmielna 20 i 18: ochrowa i kremowożółta
  w163430765: { s: 2, e: 1, c: 0xb5b1a6, over: 2, x: { bal: 0 } }, // Chmielna 19: szary kamień
  w28823849: { s: 1, e: 1, c: 0xb39f80, over: 2, x: { bal: 1 } }, // Widok 10: neorenesansowa, piaskowa
  w341809531: { s: 1, e: 1, c: 0xe6e8e7, over: 2, fl: 10, x: { bal: 1, bc: 0x5f8f78 } }, // Widok 8: biała, zielone balustrady
  r3934392: { e: 1, c: 0xe3dabd, over: 2, x: { bal: 1, bc: 0xe3dabd } }, // Nowogrodzka 18: kremowa z wykuszami
  r1899148: { e: 1, c: 0xaea597, over: 2, x: { cy: 0xb9b0a0, bal: 1 } }, // Złota 83, kamienica Krongolda: szarobeżowa, po remoncie w 2022 r.
  w140258406: { e: 3, c: 0xcfcdc5, over: 2, x: { bal: 1, bc: 0x8f9290 } }, // Złota 81: jasnoszary blok
  w256281522: { e: 1, c: 0xe7e7e5, over: 2, x: { bal: 1 } }, // Żelazna 31: biała
  w221756770: { e: 3, c: 0xbab7ae, over: 2, x: { bal: 0 } }, // Kredytowa 6: szare płyty bez balkonów
  w307269328: { s: 1, e: 2, c: 0xa8a293, over: 2, x: { bal: 0 } }, // Dowcip 4: szary tynk
  w603532839: { e: 2, c: 0xdccb9c, over: 2, x: { bal: 0 } }, // Warecka 8, osiedle Kubusia Puchatka: żółtawy tynk, boniowane przyziemie
  w27568853: { e: 1, c: 0xdcc383, over: 2, x: { cy: 0xd6cbb0, bal: 1 } }, // Bracka 22: długa żółta kamienica z jasnym parterem
  w98345927: { e: 1, m: 1, c: 0xe8dfc6, over: 2, fl: 3, roof: [2, 0x99a0a3], x: { bal: 1 } }, // Zielna 49, pałac Janaszów: kremowy, mansarda z blachy
  w98345809: { e: 3, c: 0xcdbb9f, over: 2, x: { bal: 1, bc: 0xbfae94 } }, w98345936: { e: 3, c: 0xcdbb9f, over: 2, x: { bal: 1, bc: 0xbfae94 } }, // Królewska 43 i 45: piaskowe bloki
  w148757285: { e: 3, c: 0xc9c4ba, over: 2, x: { bal: 0 } }, // Grzybowska 2: jasnoszary kamień
  r3262190: { e: 1, c: 0xd8a56c, over: 2, fl: 3, x: { bal: 0 } }, // plac Dąbrowskiego 6, ambasada Włoch: pomarańczowy neorenesans
  r14329051: { s: 2, e: 2, c: 0xcdb896, over: 2, x: { bal: 0 } }, // Ministerstwo Finansów: różowawy piaskowiec
  w256281971: { e: 1, c: 0x8d7059, over: 2, x: { cy: 0x95806a, bal: 1 } }, w256281972: { e: 1, c: 0x9a8570, over: 2, x: { bal: 1 } }, // Chmielna 126 i 128: brunatna, niewyremontowana
  w140258410: { e: 1, c: 0xb8a27e, over: 2, x: { bal: 1 } }, // Żelazna 22: stary żółtawy tynk
  w105250339: { e: 1, m: 1, c: 0xd9d7cf, over: 2, roof: [2, 0x4b5356], x: { bal: 1 } }, // Sienna 72: jasna stylizowana kamienica, ciemna mansarda z lukarnami
  w50228686: { s: 2, e: 2, c: 0x9d9a92, over: 2, x: { bal: 0 } }, w50228683: { s: 2, e: 2, c: 0xa09d95, over: 2, x: { bal: 0 } }, // Mazowiecka 10 i 11: szare, boniowane przyziemie
  w961569033: { s: 2, e: 2, c: 0xbab29f, over: 2, x: { bal: 0 } }, // plac Starynkiewicza 5, Wodociągi: szarożółty kamień
  w961569024: { s: 2, e: 2, c: 0xb4ad9c, over: 2, x: { bal: 1, bc: 0xb4ad9c } }, w961569025: { s: 2, e: 2, c: 0xb0a88f, over: 2, x: { bal: 0 } }, w961569027: { s: 2, e: 2, c: 0xb0a47f, over: 2, x: { bal: 0 } }, // Al. Jerozolimskie 105 i 107 oraz plac Starynkiewicza 7/9
  w961451275: { s: 1, e: 2, c: 0xe5dcbd, over: 2, x: { bal: 1, bc: 0xe5dcbd } }, w961451282: { s: 1, e: 2, c: 0xdedbd0, over: 2, x: { bal: 0 } }, // Lindleya 14A i 14: kremowa i biała
  w961448762: { s: 2, e: 2, c: 0xd3c6a6, over: 2, x: { bal: 0 } }, // Chałubińskiego 5, Collegium Anatomicum: piaskowy kamień
  w215764963: { e: 2, c: 0x676460, over: 2, x: { bal: 0 } }, // Skorupki 6, skłot „Przychodnia”: ciemnoszary
  r11030523: { e: 1, c: 0xddd2b7, over: 2, x: { bal: 1 } }, w30258363: { e: 3, c: 0xc9cbca, over: 2, x: { bal: 1, bc: 0xaab0b2 } }, w145219538: { s: 1, e: 2, c: 0xdbd7cb, over: 2, x: { bal: 1, bc: 0xdbd7cb } }, w145219540: { e: 1, c: 0xd2d1cb, over: 2, x: { bal: 1 } }, // Hoża 27, 29/31, 35 i 37
  r4674327: { s: 1, e: 1, c: 0xe2d9d3, over: 2, x: { bal: 1, bc: 0xe2d9d3 } }, r4674326: { s: 1, e: 1, c: 0xe3ddd0, over: 2, x: { bal: 1 } }, w30258340: { e: 3, c: 0xc0b18e, over: 2, x: { bal: 1, bc: 0xc0b18e } }, // Hoża 39, 41 (secesyjna z okrągłym narożnikiem) i 40
  w198763510: { e: 2, c: 0x8e5a46, over: 2, x: { cy: 0x8e5a46, cb: 0x8e5a46, bal: 0 } }, // Hoża 51: ceglana hala w podwórzu
  r4674325: { s: 1, e: 1, c: 0xe7e7e3, over: 2, x: { bal: 1, bc: 0xe7e7e3 } }, r4674359: { e: 1, c: 0xdbd5c6, over: 2, x: { bal: 1 } }, // Poznańska 15 i 14
  r13742931: { e: 1, c: 0xbd915f, over: 2, x: { bal: 1 } }, // Marszałkowska 72: żółta cegła i jasne obramienia
  r1630543: { e: 1, c: 0xd9ccb0, over: 2, x: { bal: 1 } }, w118255012: { s: 1, e: 2, c: 0xd6d9db, over: 2, x: { bal: 0 } }, w118254743: { e: 2, c: 0x9c9582, over: 2, x: { bal: 0 } }, // Emilii Plater 25, 20 i 21
  w118254994: { s: 1, e: 2, c: 0xe4e2da, over: 2, x: { bal: 1, bc: 0xc8c8c2 } }, w997565035: { e: 1, c: 0xdfae5a, over: 2, x: { bal: 1 } }, // Wspólna 73: biała, 71: pomarańczowożółta
  w1026395507: { s: 1, e: 1, c: 0xe6e8e8, over: 2, x: { bal: 1 } }, w30241282: { s: 2, e: 2, c: 0xc9bea4, over: 2, x: { bal: 0 } }, w30241285: { s: 2, e: 2, c: 0xc9bea4, over: 2, x: { bal: 0 } }, // Wspólna 35 i gmach Ministerstwa Rolnictwa
  w168987584: { e: 2, c: 0xc3a18f, over: 2, x: { bal: 1, bc: 0xb09080 } }, // Szpitalna 4: różowawy tynk, ciemny dół
  // Plac Grzybowski (źródła: docs/referencje-plac-grzybowski.md).
  w98345876: { e: 3, c: 0xbdb09c, over: 2, x: { bal: 0 } }, // Twarda 1: szarobeżowy tynk w jaśniejszych ramach, białe okna, bez balkonów
  // Ulice okalające kwartał (źródła: docs/referencje-obwod.md). Ozdoby, wykusze, szczyty i wieżyczki dodaje landmarks/decor/obwod.js.
  r1630490: { e: 1, c: 0xe3e1d9, over: 2, x: { cy: 0xd2cbb8, bal: 1 } }, w983726371: { e: 1, c: 0xe3e1d9, over: 2 }, w983726372: { e: 1, c: 0xe3e1d9, over: 2 }, // Al. Jerozolimskie 47: biała kamienica Rakmana
  w1027411715: { e: 1, c: 0x77736d, over: 2, h: 19.6, fl: 5, roof: [4, 0x8a4a3a], x: { cy: 0xb8a98c, bal: 0 } }, // 51, kamienica Hoserów: ciemnoszary kamień, czerwona dachówka
  w28513067: { e: 1, c: 0xe2e0d8, over: 2, h: 21.6, fl: 6, x: { bal: 1 } }, // 53: biała, klasycyzująca
  w44190667: { s: 1, e: 1, c: 0xcfa95f, over: 2, h: 17.6, fl: 4, x: { cy: 0xcdb88c, bal: 1 } }, // 55: ugrowa, dwie wieżyczki
  w44190665: { e: 1, c: 0x7b6d62, over: 2, h: 21.4, fl: 6, x: { cy: 0xa99a86, bal: 1 } }, // 57: ciemna, spłowiała
  w44190669: { e: 1, c: 0xdcccb8, over: 2, h: 15.6, fl: 4, x: { cy: 0xc9bca4, bal: 0 } }, // 59: różowokremowa, niska
  w28010955: { s: 1, e: 1, c: 0xcdbd9f, over: 2, h: 22, fl: 6, flat: 1, x: { bal: 1 } }, // 61, pasaż Lipińskiego: beżowa, płaski dach zamiast dwuspadowego
  w28010954: { e: 1, c: 0xc9c8c3, over: 2, h: 20.8, fl: 5, m: 1, roof: [2, 0x6d7578], x: { cy: 0xc3b99f, bal: 1 } }, // 63: jasnoszara, mansarda
  r74396: { e: 1, c: 0xe2d3a4, over: 2, h: 19.4, fl: 5, x: { bal: 1 } }, w240067840: { e: 1, c: 0xd2c19c, over: 2 }, // 85, kamienica Szelechowa, i 83
  w28486884: { e: 2, c: 0xe4e2db, over: 2, x: { bal: 0 } }, // 87: biała
  w28126643: { e: 2, c: 0xe5dcc6, over: 2, x: { bal: 1 } }, w341809521: { e: 2, c: 0xe1d8c3, over: 2 }, w295812265: { e: 2, c: 0xd9d3c4, over: 2 }, w28128492: { e: 1, c: 0xd8cdb4, over: 2 }, w27584339: { e: 2, c: 0xcfc8b8, over: 2 }, // 42, Widok 19, 33, 31, 29
  w148466613: { e: 2, c: 0xe4e1d8, over: 2, x: { bal: 1, bc: 0xe0dcd0 } }, w28486695: { e: 2, c: 0xe2ded2, over: 2, x: { bal: 1 } }, w32676817: { e: 2, c: 0xe3e0d6, over: 2, x: { bal: 0 } }, // Marszałkowska 140, 138 i 136: jasny socrealizm
  w338542425: { e: 3, c: 0xd8c5b2, over: 2, x: { bal: 1, bc: 0xc9b29c } }, w118254285: { e: 2, c: 0xd9ccb0, over: 2, x: { bal: 1 } }, w118255131: { e: 2, c: 0xd5c8ae, over: 2, x: { bal: 1 } }, w30241271: { c: 0xd3c4a8, over: 2, x: { bal: 1, bc: 0xc7b592 } }, // Marszałkowska 84/92, 87, 85, Wspólna 41
  w28619383: { s: 2, e: 5, c: 0xb6b0a3, over: 2, h: 21, fl: 6, x: { bal: 0 } }, w28619382: { s: 2, e: 2, c: 0xbcb6a8, over: 2, x: { bal: 0 } }, w28067206: { e: 5, c: 0x86594a, over: 2, x: { bal: 0 } }, w30831997: { s: 2, e: 5, c: 0xb4b1a9, over: 2, x: { bal: 0 } }, // Świętokrzyska 20, 18, 16 i 14
  w29090521: { s: 2, e: 2, c: 0xd9cfba, over: 2, x: { bal: 0 } }, w697649360: { s: 2, e: 5, c: 0xa7a49b, over: 2, x: { bal: 0 } }, // Poczta Główna: jasny kamień; Jasna 14/16
  w141331346: { c: 0x9c9f88, over: 2, x: { cb: 0xe2e2dc, bal: 0 } }, // al. Jana Pawła II 18: oliwkowoszary blok, białe szczyty
};

export const znanaWysokosc = (g) => KNOWN[g]?.h !== undefined; // wysokość ze zdjęć jest ważniejsza niż skan

// solids: bryły z normalize.js; out: Map id → bryła w city.json; roads: {line, width, minor}; walks: {line, width} nazwane ciągi piesze.
export function describeFacades({ solids, out, ownerTags, roads, walks }) {
  const ground = solids.filter((s) => !s.canopy), near = boxGrid(ground, (o) => o.bb, 6);
  const segs = [];
  for (const [list, reach] of [[roads.filter((r) => !r.minor), 26], [walks, 11]]) for (const { line, width } of list) for (let i = 1; i < line.length; i++) segs.push({ a: line[i - 1], b: line[i], w: width / 2, reach });
  const segGrid = boxGrid(segs, (s) => [Math.min(s.a[0], s.b[0]), Math.min(s.a[1], s.b[1]), Math.max(s.a[0], s.b[0]), Math.max(s.a[1], s.b[1])], 36);
  const solidAt = (x, z, skip) => near.at(x, z).find((o) => o !== skip && x > o.bb[0] && x < o.bb[2] && z > o.bb[1] && z < o.bb[3] && o.has(x, z));
  const sees = (x, z, nx, nz) => segGrid.at(x, z).some((s) => {
    const dx = s.b[0] - s.a[0], dz = s.b[1] - s.a[1], t = Math.max(0, Math.min(1, ((x - s.a[0]) * dx + (z - s.a[1]) * dz) / (dx * dx + dz * dz || 1)));
    const qx = s.a[0] + dx * t - x, qz = s.a[1] + dz * t - z, D = Math.hypot(qx, qz);
    if (D - s.w > s.reach || (qx * nx + qz * nz) < 0.55 * D) return false;
    for (let k = 1.2; k < D; k += 1.2) { const o = solidAt(x + (qx * k) / D, z + (qz * k) / D); if (o && o.base < 3 && o.top > 4) return false; }
    return true;
  });
  const stat = { s: 0, y: 0, b: 0, era: [0, 0, 0, 0, 0, 0, 0], address: 0 };
  for (const s of solids) {
    const b = out.get(s.id), t = { ...ownerTags.get(s.group), ...s.t }; if (!b || s.canopy) continue;
    const rm = MATERIAL.find(([re]) => re.test(s.t['roof:material'] ?? '')); if (rm) b.rm = rm[1];
    const known = KNOWN[s.group]; if (known) { if (known.s !== undefined) b.s = known.s; if (known.m && (known.h || s.top > 31)) b.m = 1; if (known.c !== undefined && (known.over === 2 || (known.over ? b.c !== undefined && s.top > 18 : b.c === undefined))) b.c = known.c; if (known.rm) b.rm ??= known.rm; if (known.roof) [b.rm, b.rc] = known.roof; if (known.h) b.y1 = Math.round(known.h * 100); if (known.x) b.x = known.x; if (known.flat) { delete b.rs; delete b.rh; } }
    if (b.s !== 1 && b.s !== 2) continue;
    let f = '', shared = 0, all = 0;
    for (const r of s.rings) r.forEach((p, i) => {
      const q = r[(i + 1) % r.length], dx = q[0] - p[0], dz = q[1] - p[1], L = Math.hypot(dx, dz) || 1, nx = dz / L, nz = -dx / L; all += L;
      const at = (k, o) => [p[0] + dx * k + nx * o, p[1] + dz * k + nz * o];
      const next = [0.2, 0.5, 0.8].filter((k) => { const o = solidAt(...at(k, 0.6), s); return o && o.group !== s.group && o.base < s.base + 3 && o.top > s.base + (s.top - s.base) * 0.5; }).length;
      const c = next > 1 ? 'b' : (L < 1.2 ? [0.5] : [0.25, 0.5, 0.75]).some((k) => sees(...at(k, 0.5), nx, nz)) ? 's' : 'y';
      if (c === 'b') shared += L; stat[c]++; f += c;
    });
    if (known?.blind) f = [...f].map((c, i) => (known.blind.includes(i) ? 'b' : c)).join('');
    b.f = f;
    const lv = num(s.t['building:levels']) ?? num(t['building:levels']), lo = num(s.t['building:min_level']) ?? 0, lh = (s.top - s.base - (s.roofH || 0)) / Math.max(1, Math.round((lv ?? 0) - lo));
    if (lv && s.source === 'skan') b.fl = pietra(Math.round(lv - lo), s.top - s.base - (s.roofH || 0)); else if (lv && lh > 2.6 && lh < 5.2) b.fl = Math.max(1, Math.round(lv - lo)); if (known?.fl) b.fl = known.fl;
    const year = num((t.start_date ?? '').replace(/^[~A-Za-z ]+/, '')), levels = lv ?? (s.top / 3.3), street = t['addr:street'] ?? '', [x, z] = s.pt, h = frac(s.group);
    const kind = t.building, old = z > 300 || x > 345, joined = shared / all > 0.1 || s.rings.length > 1;
    if (known?.e && s.top >= 5.5) b.e = known.e;
    else if (/church|synagogue|chapel|transportation|train_station/.test(kind)) b.e = 0;
    else if (/service|garage|shed|kiosk|guardhouse|outbuilding|wall|container|farm/.test(kind) || s.top < 5.5) b.e = 6;
    else if (year) b.e = year < 1945 ? 1 : year < 1958 ? 2 : year < 1986 ? 3 : b.s === 2 ? 5 : 4;
    else if (/Krucza|Dąbrowskiego|Świętokrzyska|Mazowiecka/.test(street) && levels < 10 || (/Marszałkowska/.test(street) && z > 300 && levels < 10)) b.e = 2;
    else if (levels >= 8.5) b.e = b.s === 2 ? 5 : 3;
    else if (b.s === 2) b.e = kind === 'office' || kind === 'commercial' ? (joined && old && h < 0.6 ? 1 : 5) : 2;
    else if (joined || old) b.e = /Złota|Zgoda|Sienna|Śliska|Pańska|Bagno/.test(street) && !old && levels > 6 ? 3 : 1;
    else b.e = h < 0.2 ? 4 : 3;
    stat.era[b.e]++;
    if (t['addr:housenumber'] && street && /s/.test(f)) { b.ad = `${street}|${t['addr:housenumber'].split(/[;,]/)[0].trim()}`; stat.address++; }
  }
  return stat;
}
