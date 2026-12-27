// Wysokości dachów ze skanu lotniczego GUGiK (scripts/budynki/wysokosci-gugik.json, opis: docs/geoportal-wysokosci.md). Czyste funkcje, bez I/O.
// Kolejność źródeł: KNOWN z `h` (facades.js), `height` z OSM zgodne ze skanem do 2 m, skan, a na końcu liczba pięter i domysł. Różnic do 1,5 m nie ruszamy.
export const ZGODA = 2, PROG = 1.5, PIETRO = [2.7, 4.5];

const num = (v) => { const n = parseFloat(v); return Number.isFinite(n) ? n : undefined; };

// Podmienia s.top (i s.base brył stojących na zmienionym dachu); s.przed = wysokość z OSM, bo od niej zależy styl elewacji. `stale(grupa)` = wysokość sprawdzona na zdjęciach.
export function zeSkanu(solids, { wys, pomin }, stale) {
  // Wysokość z pięter kończy się na okapie: `calosc` dolicza dach spadzisty tak samo jak normalize.js.
  const spad = (s) => /^(gabled|hipped|mansard|round|pitched)$/.test(s.t['roof:shape'] ?? '') && s.rings.length === 1, calosc = (s) => s.top + (spad(s) && s.source === 'levels' ? num(s.t['roof:height']) ?? Math.min(5, Math.sqrt(s.area) * 0.5, (s.top - s.base) * 0.6) : 0);
  const zmiany = []; for (const s of solids) if (s.source === 'levels') s.zPieter = calosc(s);
  // Słup lub cokół, na którym stoi wyższa część, zostaje: podniesiony wszedłby w jej ścianę.
  const nosi = (s) => solids.some((o) => o !== s && o.group === s.group && o.base > 0 && Math.abs(o.base - s.top) < 0.35 && o.has(s.pt[0], s.pt[1]));
  for (const s of solids) {
    const w = wys[s.id]; if (!w || s.canopy || pomin[s.group] || stale(s.group) || nosi(s)) continue;
    const [okap, dach] = Array.isArray(w) ? w.map((v) => v / 100) : [w / 100, w / 100], bylo = calosc(s);
    if (Math.abs(bylo - dach) <= (s.source === 'height' ? ZGODA : PROG) || dach < s.base + 1.5) continue;
    zmiany.push({ s, bylo: s.top, zrodlo: s.source }); if (s.source !== 'default') s.przed = s.top; s.top = dach; s.source = 'skan'; if (Array.isArray(w)) s.okap = okap;
  }
  // Części za małe na pomiar (wieżyczka klatki, łącznik) dostają wysokość piętra taką jak zmierzone części tego samego budynku, inaczej w elewacji zostałby wyłom.
  const pietro = new Map(); for (const s of solids) if (wys[s.id] !== undefined && !s.canopy && s.zPieter && s.base < 6) { if (!pietro.has(s.group)) pietro.set(s.group, []); pietro.get(s.group).push([].concat(wys[s.id]).at(-1) / 100 / s.zPieter); }
  for (const s of solids) {
    const k = pietro.get(s.group)?.sort((a, b) => a - b); if (!k || wys[s.id] !== undefined || s.source !== 'levels' || s.canopy || pomin[s.group] || stale(s.group) || nosi(s)) continue;
    const m = k[k.length >> 1], top = s.zPieter * m; if (Math.abs(top - s.zPieter) <= PROG || top < s.base + 1.5) continue;
    if (spad(s)) s.okap = Math.max(s.base + 1, s.top * m); zmiany.push({ s, bylo: s.top, zrodlo: 'levels', zGrupy: true }); s.przed = s.top; s.top = top; s.source = 'skan';
  }
  // Bryła stojąca na zmienionym dachu idzie razem z nim; niezmierzona i niska (do 8 m) zachowuje swoją grubość.
  const fala = [...zmiany]; for (const { s, bylo } of fala) for (const o of solids) if (o !== s && o.group === s.group && o.base > 0 && Math.abs(o.base - bylo) < 0.35 && s.has(o.pt[0], o.pt[1])) {
    if (wys[o.id] === undefined && o.top - o.base < 8 || o.top <= s.top + 0.5) { fala.push({ s: o, bylo: o.top }); o.top += s.top - bylo; }
    o.base = s.top;
  }
  return zmiany;
}
// Kondygnacje z OSM dopasowane do zmierzonej wysokości: piętro ma od 2,7 do 4,5 m.
export const pietra = (n, H) => Math.max(1, Math.min(Math.max(n, Math.ceil(H / PIETRO[1])), Math.floor(H / PIETRO[0])));
