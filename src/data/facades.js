// Opis elewacji dopisywany do brył: która ściana patrzy na ulicę, epoka, liczba kondygnacji, adres i materiał dachu.
// f – litera na każdą krawędź obrysu (kolejno po pierścieniach): s ulica, y podwórko, b ściana ślepa przy sąsiedzie.
// e – epoka: 1 kamienica sprzed wojny, 2 socrealizm (MDM), 3 blok z lat 60. i 70., 4 nowa zabudowa, 5 biurowiec w kamieniu, 6 garaż lub budynek gospodarczy.
import { boxGrid } from '../geo/grid.js';

export const ERA = { NONE: 0, TENEMENT: 1, MDM: 2, BLOCK: 3, NEW: 4, OFFICE: 5, UTILITY: 6 };
export const ROOF = { FELT: 1, SHEET: 2, COPPER: 3, TILES: 4, GRAVEL: 5, GREEN: 6, GLASS: 7, SLAB: 8 };
const MATERIAL = [[/tar|felt|bitum/, ROOF.FELT], [/copper/, ROOF.COPPER], [/tile|slate/, ROOF.TILES], [/gravel/, ROOF.GRAVEL], [/grass|green/, ROOF.GREEN], [/glass|mirror/, ROOF.GLASS], [/concrete|stone|plaster/, ROOF.SLAB], [/metal|steel|alumin|zinc/, ROOF.SHEET]];
const num = (v) => { const n = parseFloat(v); return Number.isFinite(n) ? n : undefined; };
const frac = (s) => { let h = 7; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 99991; return h / 99991; };

// Poprawki ze zdjęć dla budynków przy kwartale Pałacu, których tagi mylą: styl, epoka, mansarda (m), kolor tylko tam, gdzie OSM go nie podaje.
const KNOWN = {
  w28252464: { s: 1, e: 1, m: 1, c: 0xcfc3a4, over: 1 },            // Hotel Polonia Palace: tynkowana kamienica z mansardą, z wysokości wychodził biurowiec
  r1630491: { e: 1, c: 0xd3d2cb, rm: 3 },       // Al. Jerozolimskie 49: jasnoszary tynk, zielony dach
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
    const known = KNOWN[s.group]; if (known) { if (known.s !== undefined) b.s = known.s; if (known.m && s.top > 31) b.m = 1; if (known.c !== undefined && (known.over ? b.c !== undefined && s.top > 18 : b.c === undefined)) b.c = known.c; if (known.rm) b.rm ??= known.rm; }
    if (b.s !== 1 && b.s !== 2) continue;
    let f = '', shared = 0, all = 0;
    for (const r of s.rings) r.forEach((p, i) => {
      const q = r[(i + 1) % r.length], dx = q[0] - p[0], dz = q[1] - p[1], L = Math.hypot(dx, dz) || 1, nx = dz / L, nz = -dx / L; all += L;
      const at = (k, o) => [p[0] + dx * k + nx * o, p[1] + dz * k + nz * o];
      const next = [0.2, 0.5, 0.8].filter((k) => { const o = solidAt(...at(k, 0.6), s); return o && o.group !== s.group && o.base < s.base + 3 && o.top > s.base + (s.top - s.base) * 0.5; }).length;
      const c = next > 1 ? 'b' : (L < 1.2 ? [0.5] : [0.25, 0.5, 0.75]).some((k) => sees(...at(k, 0.5), nx, nz)) ? 's' : 'y';
      if (c === 'b') shared += L; stat[c]++; f += c;
    });
    b.f = f;
    const lv = num(s.t['building:levels']) ?? num(t['building:levels']), lo = num(s.t['building:min_level']) ?? 0, lh = (s.top - s.base - (s.roofH || 0)) / Math.max(1, Math.round((lv ?? 0) - lo));
    if (lv && lh > 2.6 && lh < 5.2) b.fl = Math.max(1, Math.round(lv - lo));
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
