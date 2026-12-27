// Złota od Marszałkowskiej do Zgody jako ogród bez samochodów (docs/referencje-filmy.md, „plac Linearny”). Obrysy trawników, murków i drzew są z OSM; jezdnie z OSM zamieniamy na dwa ciągi piesze.
// Położenie głazów, lamp, lin, ławek i kostek jest przyjęte według filmów. Bez three.js; rysuje decor/zlota.js, nawierzchnię PAVING w world/surface.js, rośliny data/rabaty.js.
import { GLAZ, os } from './palac-plac.js';
import { PROP } from '../data/props.js';
import { distToSegment, inPolygon, signedArea } from '../geo/polygon.js';

// Osie ulicy: u na wschód wzdłuż Złotej, v na południe. Ciąg z betonu leży na v = 0, główny ciąg z płyt na v = 15, ściany na v = −9 i 24.
export const OGROD = os(345.7, -119.3, -19);
const DLUGOSC = 110, N = [-11, 26]; // wschodni kraj: krawężnik Zgody i Jasnej
export const wOgrodzie = (x, z, zapas = 0) => { const [u, v] = OGROD.l(x, z); return u > -4 - zapas && u < DLUGOSC && v > N[0] && v < N[1]; };
const cm = (v) => Math.round(v * 100), punkty = (f) => { const o = []; for (let i = 0; i < f.length; i += 2) o.push([f[i] / 100, f[i + 1] / 100]); return o; };

// Rabata w ogrodzie: środek obrysu → mieszanka roślin albo null (duży trawnik z głazami i mgłą zostaje trawnikiem).
export function rabataOgrodu(x, z, pole) {
  if (!wOgrodzie(x, z)) return null; const [u, v] = OGROD.l(x, z); if (pole > 200) return null;
  if (v > 1.5 && v < 13.5) return 'laka'; // między ciągami: szałwia, srebrne liście i trawy
  return ['niska', 'krzewy', 'laka', 'niska', 'laka'][Math.floor(Math.abs(u) / 8.5) % 5];
}

// Mgła: lustro wody z OSM na środku dużego trawnika to ciemna płyta między głazami, a z cienkich słupków leci drobna mgła.
export const MGLA = { x: 389.7, z: -126.3, h: 0.5, dysze: [[-2.3, -0.5], [0.4, 0.7], [2.4, -0.2]].map(([a, b]) => OGROD.w(43.9 + a, 7.7 + b)) };
// Jasne głazy wokół mgły: [u, v, obrót, skala, wysokość, ziarno].
export const GLAZY_ZLOTA = [[49.9, 9, 60, 1.35, 0.82, 5], [46.9, 11.2, 5, 1.1, 0.6, 12], [42.6, 11.5, 170, 1.5, 0.74, 19], [38.5, 9.7, 110, 0.95, 0.55, 23], [37.2, 7, 85, 1.55, 0.9, 31], [39.6, 4.9, 30, 0.9, 0.5, 37], [43.4, 3.9, 175, 1.3, 0.66, 43], [47.2, 4.5, 150, 1.6, 0.86, 47], [50.1, 6.1, 95, 0.85, 0.48, 53]]
  .map(([u, v, a, s, h, ziarno]) => ({ ...os(...OGROD.w(u, v), a - 19), h, ziarno, ring: GLAZ.ring.map(([p, q]) => [p * s, q * s]) }));
// Płaskie kamienie w trawie, którymi dochodzi się do mgły: [x, z, promień, obrót].
export const STAPNIE = [[41.6, 2.5], [41.3, 3.2], [40.9, 3.95], [44.6, 12.5], [44.9, 11.8], [44.7, 11.05], [45.1, 10.4]].map(([u, v], i) => [...OGROD.w(u, v), 0.3 + 0.05 * ((i * 7) % 3), i * 1.7]);
// Długie ławki: drewniane siedzisko na białym cokole. Białe kostki do siedzenia stoją w rzędzie przy Zgodzie.
export const LAWY_ZLOTA = { L: 1.7, W: 0.26, h: 0.45, lista: [[62.5, -3.1, 0], [67, -3.1, 0], [24, 18.6, 0], [101.6, 3.6, 90]].map(([u, v, a]) => os(...OGROD.w(u, v), a - 19)) };
export const KOSTKI = { a: 0.23, h: 0.45, lista: [0, 1, 2, 3, 4].map((i) => os(...OGROD.w(105.6, 5.4 + i * 1.05), -19 + [2, -3, 1, 4, -2][i])) };
// Liczone razem z miastem, bo zależą od drzew, trawników i murków: słupy lamp, paliki z liną (rzędy punktów), maty na pniach, opaska z polnych kamieni.
export const LAMPY = [], LINY = [], PNIE = [], KAMIENIE = [];
export const LAMPA = { h: 6.1, r: 0.055 }, PALIK = { h: 0.46, r: 0.03 };
const OPASKA = [431.7, -141.1]; // wielokątna rabata przy Zgodzie: jej brzeg układają polne kamienie

const prost = (o, a, b) => { const r = [[-a, -b], [a, -b], [a, b], [-a, b]].map(([u, v]) => o.w(u, v)); return signedArea(r) > 0 ? r : r.reverse(); };

// Przed settle(): z ulicy schodzą jezdnie, krawężniki, włazy, słupki i latarnie, a dochodzą dwa ciągi piesze i wyposażenie.
export function ogrodZlota(city) {
  for (const l of [LAMPY, LINY, PNIE, KAMIENIE]) l.length = 0; const B = city.bounds; if (!(B.minX < 300 && B.maxX > 470 && B.minZ < -170 && B.maxZ > -80)) return;
  const tiles = Object.values(city.tiles), w = (x, z) => { const [u, v] = OGROD.l(x, z); return u > -6 && u < 112.4 && v > -5.1 && v < 17.95 || u > -6 && u < 100 && v >= 17.9 && v < N[1]; }, srodek = (f) => punkty(f).reduce((s, p, i, l) => [s[0] + p[0] / l.length, s[1] + p[1] / l.length], [0, 0]);
  const wytnij = (list, n, i0 = 0) => { if (!list?.length) return list; const o = []; for (let i = 0; i < list.length; i += n) if (!w(list[i + i0] / 100, list[i + i0 + 1] / 100)) o.push(...list.slice(i, i + n)); return o; };
  for (const t of tiles) {
    const zostaje = []; for (const r of t.roads) {
      const p = punkty(r.p), l = p.map(([x, z]) => OGROD.l(x, z)); if (!(l.every(([u, v]) => u > -4 && u < 114.6 && v > -6 && v < N[1]) && l.some(([u]) => u < 105))) { zostaje.push(r); continue; }
      // Jedna linia z OSM okrąża ogród, więc dzielimy ją na ciąg północny (beton), południowy (płyty) i łączniki.
      let run = null, rodzaj = 0; for (let i = 1; i < p.length; i++) { const v = (l[i - 1][1] + l[i][1]) / 2, wzdluz = Math.abs(l[i][0] - l[i - 1][0]) > Math.abs(l[i][1] - l[i - 1][1]), k = !wzdluz ? 400 : v < 7 ? 380 : 560; if (k !== rodzaj) { run = { k: 'f', w: k, p: [cm(p[i - 1][0]), cm(p[i - 1][1])] }; t.paths.push(run); rodzaj = k; } run.p.push(cm(p[i][0]), cm(p[i][1])); }
    }
    if (zostaje.length < t.roads.length) t.roads = zostaje;
    t.kerbs = (t.kerbs ?? []).flatMap((f) => { let X = 0, Z = 0, run = [], any = false; const out = [], zamknij = () => { if (run.length > 1) out.push(zapis(f[0], run)); run = []; }; for (let i = 1; i < f.length; i += 4) { X += f[i]; Z += f[i + 1]; if (w(X / 100, Z / 100)) { any = true; zamknij(); } else run.push([X, Z, f[i + 2], f[i + 3]]); } if (!any) return [f]; zamknij(); return out; });
    t.fills = wytnij(t.fills, 6); t.covers = wytnij(t.covers, 4, 1); t.zebra = wytnij(t.zebra, 3); t.lamps = wytnij(t.lamps, 3); t.parkLamps = wytnij(t.parkLamps, 3); if (t.fillers) t.fillers = t.fillers.filter((f) => !w(...srodek(f)));
    if (t.props?.length) { const o = []; for (let i = 0; i < t.props.length; i += 5) if (t.props[i] !== PROP.BOLLARD || !wOgrodzie(t.props[i + 1] / 100, t.props[i + 2] / 100, 6)) o.push(...t.props.slice(i, i + 5)); t.props = o; }
  }
  // Zgoda i Jasna dostają prosty krawężnik, wtopiony na wysokości obu ciągów, a przed nim rząd słupków.
  const T = city.tileSize, kafel = (x, z) => city.tiles[`${Math.floor(x / T)},${Math.floor(z / T)}`], kraj = [[110.5, -5.2], [110.75, -2.6], [110.9, -2], [111.2, 2], [111.2, 3], [110.75, 5], [110.5, 7], [110.5, 12.2], [110.6, 13], [110.7, 17], [111, 17.6], [111.7, 18.4]];
  const e = kafel(...OGROD.w(108, 8)); e.kerbs.push(zapis(0, kraj.map(([u, v]) => { const [x, z] = OGROD.w(u, v); return [cm(x), cm(z), Math.abs(v) < 2.3 || Math.abs(v - 15) < 2.2 ? 2 : 10, 0]; }))); (e.fillers ??= []).push([...kraj, [113.5, 18.4], [113.5, -5.2]].flatMap(([u, v]) => OGROD.w(u, v).map(cm)));
  for (let v = -3.6; v < 18.6; v += 1.55) { const [x, z] = OGROD.w(109.6, v); (kafel(x, z).props ??= []).push(PROP.BOLLARD, cm(x), cm(z), 0, 0); }

  // Co stoi w ogrodzie: drzewa, meble, murki i trawniki w osiach ulicy.
  const drzewa = [], rzeczy = [], murki = [], trawniki = [], alejki = [];
  for (const t of tiles) {
    for (let i = 0; i < t.trees.length; i += 2) if (wOgrodzie(t.trees[i] / 100, t.trees[i + 1] / 100)) drzewa.push([t.trees[i] / 100, t.trees[i + 1] / 100]);
    for (let i = 0; i < (t.props?.length ?? 0); i += 5) if (wOgrodzie(t.props[i + 1] / 100, t.props[i + 2] / 100)) rzeczy.push([t.props[i + 1] / 100, t.props[i + 2] / 100]);
    for (const f of t.fences ?? []) { const p = punkty(f.p); if (p.some((q) => wOgrodzie(...q))) murki.push(p); }
    for (const a of t.areas) if (a.k === 'grass' && wOgrodzie(...srodek(a.r[0]))) trawniki.push(punkty(a.r[0]));
    for (const a of t.paths) if (a.k === 'f') { const p = punkty(a.p); if (p.some((q) => wOgrodzie(...q))) alejki.push([p, a.w / 200]); }
  }
  const doLinii = (x, z, L) => { let d = 1e9; for (let i = 1; i < L.length; i++) d = Math.min(d, distToSegment(x, z, ...L[i - 1], ...L[i])); return d; }, sciezka = (x, z, m) => alejki.some(([p, h]) => doLinii(x, z, p) < h + m), zielen = (x, z) => trawniki.some((r) => inPolygon(x, z, [r]));
  const luz = (x, z, r) => drzewa.every((q) => Math.hypot(q[0] - x, q[1] - z) > r) && rzeczy.every((q) => Math.hypot(q[0] - x, q[1] - z) > r) && murki.every((L) => doLinii(x, z, L) > 0.5) && !zielen(x, z);
  PNIE.push(...drzewa);
  for (const [v, od] of [[-2.9, 5], [18.6, 15]]) for (let u = od; u < 108; u += 21) for (const d of [0, 1.2, -1.2, 2.4, -2.4, 3.6]) { const [x, z] = OGROD.w(u + d, v); if (!luz(x, z, 1.3) || [...LAWY_ZLOTA.lista].some((o) => Math.hypot(o.x - x, o.z - z) < 2.4) || sciezka(x, z, 0.3)) continue; LAMPY.push([x, z]); break; }
  // Lina na palikach wzdłuż obu ciągów, tam, gdzie zaczyna się zieleń; przerwa przy dojściu do mgły, murkach i alejkach.
  for (const v of [2.75, 11.95]) { let rzad = []; const koniec = () => { if (rzad.length > 1) LINY.push(rzad); rzad = []; }; for (let u = 1; u < 108; u += 0.25) { const [x, z] = OGROD.w(u, v), ok = zielen(x, z) && murki.every((L) => doLinii(x, z, L) > 0.55) && !sciezka(x, z, 0.12) && !(Math.abs(u - (v < 5 ? 41.4 : 44.7)) < 0.8) && drzewa.every((q) => Math.hypot(q[0] - x, q[1] - z) > 0.4); if (!ok) { koniec(); continue; } const o = rzad.at(-1); if (!o || Math.hypot(o[0] - x, o[1] - z) >= 2.2) rzad.push([x, z]); } koniec(); }
  // Polne kamienie na brzegu dużej rabaty przy Zgodzie: co ok. 0,3 m, różnej wielkości.
  const opaska = trawniki.reduce((a, r) => { const s = srodek(r.flat().map((q) => q * 100)), d = Math.hypot(s[0] - OPASKA[0], s[1] - OPASKA[1]); return d < a[0] ? [d, r] : a; }, [4, null])[1];
  if (opaska) { let k = 0; const bryly = []; opaska.forEach((p, i) => { const q = opaska[(i + 1) % opaska.length], L = Math.hypot(q[0] - p[0], q[1] - p[1]); if (L < 0.05) return; const ux = (q[0] - p[0]) / L, uz = (q[1] - p[1]) / L; for (let s = 0.05; s < L; ) { const los = Math.abs(Math.sin(++k * 12.9898) * 43758.5453) % 1, r = 0.13 + 0.09 * los, x = p[0] + ux * (s + r) - uz * 0.17, z = p[1] + uz * (s + r) + ux * 0.17; s += r * 1.86; if (murki.every((m) => doLinii(x, z, m) > 0.42) && !sciezka(x, z, 0.05)) { KAMIENIE.push([x, z, r, k]); bryly.push([x, z, r]); } } }); (city.solids ??= []).push(...bryly.map(([x, z, r]) => ({ id: 'płot z polnych kamieni', y0: 0, y1: r * 1.15, rings: [prost(os(x, z, 0), r * 0.8, r * 0.8)] }))); }
  const s = (city.solids ??= []);
  s.push(...GLAZY_ZLOTA.map((g) => ({ id: 'głaz w rabacie', y0: 0, y1: g.h * 0.94, rings: [g.ring.map(([u, v]) => g.w(u * 0.9, v * 0.9))] })), ...LAWY_ZLOTA.lista.map((o) => ({ id: 'ława na Złotej', y0: 0, y1: LAWY_ZLOTA.h, rings: [prost(o, LAWY_ZLOTA.L, LAWY_ZLOTA.W)] })), ...KOSTKI.lista.map((o) => ({ id: 'plac: blok', y0: 0, y1: KOSTKI.h, rings: [prost(o, KOSTKI.a, KOSTKI.a)] })));
  s.push(...LAMPY.map(([x, z]) => ({ id: 'latarnia', y0: 0, y1: LAMPA.h, rings: [prost(os(x, z, 0), 0.09, 0.09)] })), ...MGLA.dysze.map(([x, z]) => ({ id: 'dysza mgły', y0: 0, y1: MGLA.h, rings: [prost(os(x, z, 0), 0.05, 0.05)] })));
  for (const rzad of LINY) for (let i = 1; i < rzad.length; i++) { const [a, b] = [rzad[i - 1], rzad[i]], o = os((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI); s.push({ id: 'płot z liny', y0: 0, y1: 0.44, rings: [prost(o, Math.hypot(b[0] - a[0], b[1] - a[1]) / 2 + 0.03, 0.03)] }); }
  (city.omijaj ??= []).push(...LAWY_ZLOTA.lista.flatMap((o) => [-1.2, 0, 1.2].map((u) => [...o.w(u, 0), 0.55])), ...KOSTKI.lista.map((o) => [o.x, o.z, 0.5]), ...LAMPY.map(([x, z]) => [x, z, 0.35]));
}
function zapis(typ, L) { let px = 0, pz = 0; return [typ, ...L.flatMap(([x, z, h, k]) => { const o = [x - px, z - pz, h, k]; px = x; pz = z; return o; })]; }
