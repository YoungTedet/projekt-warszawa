// Powiększenie mapy bez ruszania tego, co już stoi. `stare` = miasto zbudowane w granicach `AREA.rdzen` z samych dawnych danych, `nowe` = to samo w pełnych granicach.
// Rozmieszczenie mebli, aut, latarni i nazw lokali zależy od kolejności losowania, więc większa mapa przesunęłaby je w całym mieście, a z nimi spoty, misje i graffiti.
// Dlatego rzeczy losowane wewnątrz rdzenia bierzemy ze starego miasta, a wszystko, co wynika wprost z OSM (drogi, trawniki, krawężniki), z nowego.
import { boxGrid } from '../geo/grid.js';

// Listy, w których każda rzecz to `n` liczb, a jej miejsce stoi pod `o` i `o + 1`.
const PUNKTY = { lamps: [3, 0, 1.5], parkLamps: [3, 0, 1.5], cars: [3, 0, 4.8], props: [5, 1, 1.2], covers: [4, 1, 0.6], tact: [4, 0, 1], guide: [4, 0, 0.4], signs: [4, 0, 1.2], plates: [6, 0, 1.2] };

export function scal(stare, nowe, bb) { // bb = granice rdzenia w metrach
  const B = Object.fromEntries(Object.entries(bb).map(([k, v]) => [k, v * 100])), w = (x, z) => x > B.minX && x < B.maxX && z > B.minZ && z < B.maxZ, T = nowe.tiles, raport = {};
  // nazwy lokali i ulic: stare numery zostają, nowe dochodzą na końcu
  const numer = (lista, obca, klucz) => { const m = new Map(lista.map((v, i) => [klucz(v), i])); return obca.map((v) => { const k = klucz(v); if (!m.has(k)) { m.set(k, lista.length); lista.push(v); } return m.get(k); }); };
  const names = structuredClone(stare.names), streets = [...stare.streets], nrN = numer(names, nowe.names, (v) => v[0]), nrU = numer(streets, nowe.streets, (v) => v);
  const pusty = (k) => (T[k] ??= Object.fromEntries(Object.keys(Object.values(T)[0]).map((q) => [q, []])));
  // budynki: dawny wpis, a przy samej granicy nowy opis ścian (za nią pojawiły się ulice i sąsiedzi) z dawnymi lokalami
  const S = new Map(Object.values(stare.tiles).flatMap((t) => t.buildings.map((b) => [b.id, b]))); let zostaje = 0, granica = 0;
  for (const t of Object.values(T)) t.buildings = t.buildings.map((n) => {
    const s = S.get(n.id), sh = []; for (let i = 0; i < (n.sh?.length ?? 0); i += 4) if (!s || !w(n.sh[i], n.sh[i + 1])) sh.push(...n.sh.slice(i, i + 3), nrN[n.sh[i + 3]]);
    const r = n.r[0], srodek = r.every((v, i) => (i % 2 ? v > B.minZ + 4000 && v < B.maxZ - 4000 : v > B.minX + 4000 && v < B.maxX - 4000));
    if (s && srodek) { zostaje++; return s; } const o = { ...n }; if (s) granica++;
    const razem = [...(s?.sh ?? []), ...sh]; if (razem.length) o.sh = razem; else delete o.sh; if (s?.row) o.row = s.row; return o;
  });
  // rzeczy rozstawiane
  for (const [k, [n, o, r]] of Object.entries(PUNKTY)) {
    const mam = []; let dawne = 0, doszlo = 0;
    for (const t of Object.values(stare.tiles)) for (let i = 0; i < (t[k]?.length ?? 0); i += n) if (w(t[k][i + o], t[k][i + o + 1])) mam.push([t[k][i + o], t[k][i + o + 1]]);
    const blisko = boxGrid(mam, (p) => [p[0] / 100, p[1] / 100, p[0] / 100, p[1] / 100], 6);
    for (const key of new Set([...Object.keys(stare.tiles), ...Object.keys(T)])) {
      const a = stare.tiles[key]?.[k] ?? [], b = T[key]?.[k] ?? [], out = [];
      for (let i = 0; i < a.length; i += n) if (w(a[i + o], a[i + o + 1])) { out.push(...a.slice(i, i + n)); dawne++; }
      for (let i = 0; i < b.length; i += n) { const x = b[i + o], z = b[i + o + 1]; if (w(x, z) || blisko.at(x / 100, z / 100).some((p) => Math.hypot(p[0] - x, p[1] - z) < r * 100)) continue; const q = b.slice(i, i + n); if (k === 'plates') for (const j of [3, 5]) q[j] = nrU[q[j]] ?? q[j]; out.push(...q); doszlo++; }
      if (out.length || T[key]) pusty(key)[k] = out;
    }
    raport[k] = [dawne, doszlo];
  }
  const signals = [...stare.signals.filter((s) => w(s[0], s[1])), ...nowe.signals.filter((s) => !w(s[0], s[1]))];
  raport.budynki = { bezZmian: zostaje, przyGranicy: granica }; raport.signals = signals.length;
  return { city: { ...nowe, skate: stare.skate, names, streets, signals }, raport };
}
