// Plac Grzybowski: staw niżej niż płyta, kamienne stopnie, granitowe kostki, drewniane ławy, donice i słupki. Wygląd ze zdjęć Tadeusza (docs/referencje-plac-grzybowski.md),
// położenie wody, murków, ławek, koszy i drzew z OpenStreetMap; kostki, donice, słupki świetlne i tablice OSM nie zna, więc stoją „na oko” według zdjęć. Bez three.js; rysuje decor/plac-grzybowski.js, teren liczy geo/staw.js.
import { inPolygon, signedArea } from '../geo/polygon.js';
import { STAW, SCHODY, KLADKI, naSchodach, wSchodach, doBrzegu, wStawie, LUSTRO, DNO } from '../geo/staw.js';
import { PROP } from '../data/props.js';
import { os } from './palac-plac.js';

export const KAT = (Math.atan2(SCHODY.a[1], SCHODY.a[0]) * 180) / Math.PI; // kierunek alei i stopni; u rośnie na północ, v do stawu
const cm = (v) => Math.round(v * 100), punkty = (f) => { const o = []; for (let i = 0; i < f.length; i += 2) o.push([f[i] / 100, f[i + 1] / 100]); return o; };
const prost = (o, a, b) => { const r = [[-a, -b], [a, -b], [a, b], [-a, b]].map(([u, v]) => o.w(u, v)); return signedArea(r) > 0 ? r : r.reverse(); };
export const OBSZAR_PLACU = [[-217.5, -420.5], [-200, -420], [-157, -437.4], [-143, -441], [-137, -446], [-133.5, -454], [-134, -459], [-146.5, -488], [-157.4, -508.5], [-172.4, -539.5], [-181.5, -555.5], [-189, -540], [-191, -508], [-209, -455]]; // sam plac, bez jezdni i kościoła
export const naPlacu = (x, z) => inPolygon(x, z, [OBSZAR_PLACU]);

// Płyta górna i ścieżki przy wodzie (przed odjęciem rabat i stawu).
export const PLYTA = [[-183.2, -553.5], [-180.6, -553.2], [-172.7, -539], [-157.9, -508], [-150, -491.2], [-147.6, -486.6], [-138.7, -466.3], [-135, -458.3], [-134.2, -454], [-135.3, -449], [-138.6, -444.8], [-143, -442.7], [-154.3, -438.2], [-160.5, -436.4], [-172.5, -466], naSchodach(SCHODY.a0, 0), naSchodach(SCHODY.a1, 0), [-181.6, -487.7], [-190, -506.8], [-188.4, -527], [-186.4, -541]];
export const DOLNA = [naSchodach(SCHODY.a0, 0), naSchodach(SCHODY.a1, 0), [-181.6, -487.7], [-184, -482], [-200, -474], [-200, -441], [-196, -434], [-188, -431.5], [-172, -433.5], [-172.2, -446], [-172.5, -466]];
export const RABATY = []; // obrysy zieleni na placu

// Wysokie trawy i byliny przy stawie, strzyżone krzewy między drzewami alei: środek obrysu z OSM jak w data/rabaty.js.
export function rabataGrzybowska(x, z, pole) { if (!naPlacu(x, z) && !(x < -190 && x > -218 && z > -442 && z < -420)) return null; return pole > 220 ? 'staw' : 'krzewy'; }

// Ławy z ciemnoczerwonego drewna (OSM: ławki bez oparcia) i ławki z desek przy wodzie: [x, z, obrót względem alei].
export const SKRZYNIE = { L: 1.2, W: 0.32, h: 0.48, lista: [[-149, -470.1], [-152.4, -477.8], [-153.6, -462.2], [-155.4, -484.6], [-157.7, -472], [-159.2, -493.3], [-161.9, -482.2], [-163.5, -486.4], [-159.9, -446.1], [-162.7, -452.7], [-166.2, -461.4], [-178.7, -491], [-180.5, -495.3], [-182.3, -499.6]].map(([x, z]) => os(x, z, KAT)) };
// Siedziska z desek: z oparciem (o: 1) albo bez; kąt to kierunek, w którym patrzy siedzący, w stopniach zgodnie z zegarem od północy.
export const DESKI = [[-173.9, -445.8, 285, 1], [-190.8, -469.9, 95, 1], [-192.1, -473.1, 115, 1], [-194.3, -468.4, 90, 1], [-194.7, -455.5, 85, 1], [-195.3, -471.8, 100, 1], [-196, -463.8, 85, 1], [-194.7, -470.2, 95, 0], [-176.8, -459, 292, 0], [-176.3, -457.4, 280, 0], [-175.8, -455.8, 292, 0]].map(([x, z, k, o]) => ({ ...os(x, z, k), oparcie: !!o, L: 0.86, W: 0.3, h: 0.44 }));
// Deski wpuszczone w granitowe murki (OSM: ławki na murkach).
export const NA_MURKU = [[-156.2, -445.7], [-158.3, -451.2], [-163, -501.4], [-164.4, -466.1], [-166.1, -508.8], [-168.8, -498.9], [-170.6, -519], [-172.1, -522.6], [-172.7, -508.5], [-174.2, -493.8], [-174.9, -513.8], [-176.4, -499.5], [-176.7, -518.6], [-178.5, -505.1], [-181.7, -531], [-182.5, -515.5], [-184.5, -521.2]];
// Ciemne granitowe kostki: [x, z, pół długości, pół szerokości, wysokość, obrót].
export const KOSTKI = [
  [-150.9, -483.7, 0.42, 0.4, 0.62, 4], [-152.3, -482.3, 0.85, 0.32, 0.4, 0], [-151.2, -481.2, 0.4, 0.38, 0.42, 0], [-153.4, -480.6, 0.7, 0.34, 0.6, 0], [-149.4, -481.9, 0.42, 0.42, 0.72, 12], [-154.1, -482.6, 0.62, 0.3, 0.3, 90], [-150.5, -479.2, 0.55, 0.36, 0.45, 0], [-147.7, -479.6, 0.4, 0.38, 0.56, -8],
  [-172.3, -475.3, 0.85, 0.36, 0.62, 0], [-173.2, -473.6, 0.8, 0.3, 0.4, 0], [-171.3, -473.3, 0.5, 0.42, 0.72, 6], [-170.4, -475, 0.45, 0.4, 0.5, 0], [-171.1, -476.7, 0.8, 0.28, 0.28, 0], [-169.6, -476.5, 0.42, 0.42, 0.66, -10], [-172.4, -471.6, 0.6, 0.32, 0.45, 90],
].map(([x, z, L, W, h, k]) => ({ ...os(x, z, KAT + k), L, W, h }));
// Drewniane donice przy jezdni (zdjęcia z maja 2026) i ciemne kwadratowe słupki między płytą a ulicą.
export const DONICE = { a: 0.6, h: 0.98, lista: [0, 1, 2, 3, 4].map((i) => { const k = i / 4; return os(-151.6 - 4.6 * k, -491.9 - 9.2 * k, 63.4); }) };
export const SLUPKI_PLACU = [], SLUPEK = { a: 0.055, h: 0.92 };
export const SWIECACE = [[-179.2, -457.6], [-177.4, -463.4], [-178.6, -448.2], [-191.6, -452.6], [-194.2, -460.4], [-193.4, -474.6], [-186.6, -480.8], [-191.8, -444], [-179.6, -441.6]], LAMPKA = { r: 0.075, h: 0.95 };
export const KOSZE_PLACU = [[-156.8, -437.9], [-194.4, -452.3], [-177.9, -454.2], [-191.4, -476.2]], KOSZ = { a: 0.2, h: 0.82 };
// Wystawa przy stojakach: plansze łamane w zygzak.
export const PLANSZE = { L: 0.62, h: 2.05, lista: [0, 1, 2, 3, 4, 5].map((i) => { const o = os(-149.4, -452.2, KAT), [x, z] = o.w(i * 1.28, 0); return os(x, z, KAT + (i % 2 ? 24 : -24)); }) };
export const ZWIR = []; // żwirowe koła pod drzewami na płycie
// Jasne, łupane bloki na południowym końcu stopni i ciemne przy północnym: [a, b, pół długości wzdłuż b, pół szerokości, wysokość nad gruntem].
export const BLOKI = [[-9.2, 0.6, 1.0, 0.36, 0.42], [-9.3, 2.5, 0.8, 0.4, 0.5], [-9.1, 4.2, 0.75, 0.33, 0.44], [8.8, 0.9, 0.85, 0.32, 0.4], [8.75, 2.7, 0.8, 0.34, 0.46]].map(([a, b, L, W, h], i) => ({ ...os(...naSchodach(a, b), KAT + 90 + [2, -3, 4, -2, 3][i]), L, W, h, jasny: i < 3 }));

export function placGrzybowski(city) {
  for (const l of [RABATY, SLUPKI_PLACU, ZWIR]) l.length = 0; const T = city.tileSize, A = city.tiles[`${Math.floor(-180 / T)},${Math.floor(-460 / T)}`], B = city.tiles[`${Math.floor(-205 / T)},${Math.floor(-430 / T)}`]; if (!A || !B) return;
  const solids = (city.solids ??= []), srodek = (r) => r.reduce((s, p) => [s[0] + p[0] / r.length, s[1] + p[1] / r.length], [0, 0]);
  const wode = A.areas.findIndex((a) => a.k === 'water' && a.r[0].length > 200 && doBrzegu(a.r[0][0] / 100, a.r[0][1] / 100) < 0.1); if (wode < 0) return; A.areas.splice(wode, 1); city.staw = { ring: STAW };
  for (const t of [A, B]) {
    for (const a of t.areas) if (a.k === 'grass') { const r = punkty(a.r[0]); if (rabataGrzybowska(...srodek(r), 1)) RABATY.push(r); }
    for (const f of t.fences ?? []) if (f.k === 'w') { const p = punkty(f.p); if (rabataGrzybowska(...srodek(p), 1)) f.g = 1; } // ciemny granit rysuje decor
    if (t.props) { const o = []; for (let i = 0; i < t.props.length; i += 5) { const [k, X, Z] = t.props.slice(i, i + 3), x = X / 100, z = Z / 100, tu = naPlacu(x, z) || (x > -218 && x < -133 && z < -436 && z > -508 && k === PROP.BENCH && x > -200);
      if (tu && (k === PROP.BENCH || k === PROP.BIN)) continue; if (k === PROP.BOLLARD && x > -159.5 && x < -133.5 && z < -441.5 && z > -508 && naPlacu(x - 1.2, z - 0.3)) { SLUPKI_PLACU.push([x, z]); continue; } o.push(...t.props.slice(i, i + 5)); } t.props = o; }
    for (let i = 0; i < t.trees.length; i += 2) { const x = t.trees[i] / 100, z = t.trees[i + 1] / 100; if (naPlacu(x, z) && !RABATY.some((r) => inPolygon(x, z, [r])) && inPolygon(x, z, [PLYTA])) ZWIR.push([x, z]); }
  }
  for (const [x, z] of ZWIR) for (const l of [KOSTKI, SKRZYNIE.lista]) for (const o of l) { const d = Math.hypot(o.x - x, o.z - z); if (d < 0.6) console.warn('plac Grzybowski: przedmiot w drzewie', x, z); }
  const b = (id, r, y1) => solids.push({ id, y0: 0, y1, rings: [r] });
  for (const o of SKRZYNIE.lista) b('ława placu Grzybowskiego', prost(o, SKRZYNIE.L, SKRZYNIE.W), SKRZYNIE.h);
  for (const o of DESKI) b('ława z desek', prost(o, o.W, o.L), o.oparcie ? 0.85 : o.h);
  for (const o of KOSTKI) b('kostka placu Grzybowskiego', prost(o, o.L, o.W), o.h);
  for (const o of BLOKI) b('blok przy stopniach', prost(o, o.L, o.W), o.h);
  for (const o of DONICE.lista) b('donica placu Grzybowskiego', prost(o, DONICE.a, DONICE.a), DONICE.h);
  for (const [x, z] of SLUPKI_PLACU) b('słupek placu', prost(os(x, z, 65), SLUPEK.a, SLUPEK.a), SLUPEK.h);
  for (const [x, z] of SWIECACE) b('słupek placu', prost(os(x, z, 0), LAMPKA.r, LAMPKA.r), LAMPKA.h);
  for (const [x, z] of KOSZE_PLACU) b('kosz placu', prost(os(x, z, KAT), KOSZ.a, KOSZ.a), KOSZ.h);
  for (const o of PLANSZE.lista) b('plansza wystawy', prost(o, PLANSZE.L, 0.05), PLANSZE.h);
}
// Głębokość wody pod punktem (0 = sucho): zwalnia deskę i chlapie jak w kałuży.
export const wodaStawu = (x, z) => (wStawie(x, z) ? LUSTRO - DNO : 0);
export { wSchodach, KLADKI, STAW };
