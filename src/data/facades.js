// Opis elewacji dopisywany do brył: która ściana patrzy na ulicę, epoka, liczba kondygnacji, adres i materiał dachu.
// f – litera na każdą krawędź obrysu (kolejno po pierścieniach): s ulica, y podwórko, b ściana ślepa przy sąsiedzie.
// e – epoka: 1 kamienica sprzed wojny, 2 socrealizm (MDM), 3 blok z lat 60. i 70., 4 nowa zabudowa, 5 biurowiec w kamieniu, 6 garaż lub budynek gospodarczy.
import { boxGrid } from '../geo/grid.js';

export const ERA = { NONE: 0, TENEMENT: 1, MDM: 2, BLOCK: 3, NEW: 4, OFFICE: 5, UTILITY: 6 };
export const ROOF = { FELT: 1, SHEET: 2, COPPER: 3, TILES: 4, GRAVEL: 5, GREEN: 6, GLASS: 7, SLAB: 8 };
const MATERIAL = [[/tar|felt|bitum/, ROOF.FELT], [/copper/, ROOF.COPPER], [/tile|slate/, ROOF.TILES], [/gravel/, ROOF.GRAVEL], [/grass|green/, ROOF.GREEN], [/glass|mirror/, ROOF.GLASS], [/concrete|stone|plaster/, ROOF.SLAB], [/metal|steel|alumin|zinc/, ROOF.SHEET]];
const num = (v) => { const n = parseFloat(v); return Number.isFinite(n) ? n : undefined; };
const frac = (s) => { let h = 7; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 99991; return h / 99991; };

// Poprawki ze zdjęć dla budynków przy kwartale Pałacu, których tagi mylą: styl (s), epoka (e), mansarda (m), kolor (c, tylko gdy OSM go nie podaje; over: 1 zastępuje),
// materiał dachu (rm, gdy brak w OSM; roof: [materiał, kolor] zastępuje), wysokość w metrach (h) i kondygnacje (fl) najwyższej bryły,
// blind – numery ślepych ścian obrysu, x – wygląd przepisany do bryły: cy kolor od podwórka, cb kolor ścian ślepych, sd ziarno wzoru okien, bal balkony (0 brak, 1 na każdej ścianie), bc kolor płyt balkonów.
// Źródła zdjęć: docs/referencje-podworka.md i docs/referencje-zlota-chmielna.md.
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
};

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
    const known = KNOWN[s.group]; if (known) { if (known.s !== undefined) b.s = known.s; if (known.m && (known.h || s.top > 31)) b.m = 1; if (known.c !== undefined && (known.over === 2 || (known.over ? b.c !== undefined && s.top > 18 : b.c === undefined))) b.c = known.c; if (known.rm) b.rm ??= known.rm; if (known.roof) [b.rm, b.rc] = known.roof; if (known.h) b.y1 = Math.round(known.h * 100); if (known.x) b.x = known.x; }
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
    if (lv && lh > 2.6 && lh < 5.2) b.fl = Math.max(1, Math.round(lv - lo)); if (known?.fl) b.fl = known.fl;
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
