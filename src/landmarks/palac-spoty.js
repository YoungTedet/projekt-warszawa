// Ostatnie spoty wokół Pałacu: ośmiokątna donica przy stopniach portyku od wschodu (słupki z łańcuchem, betonowe stopy), dwie granitowe ławy przy pawilonie PKP Śródmieście,
// betonowe bariery przy płocie budowy TR i pochyła ciemna płyta z tyłu zejścia do metra Świętokrzyska. Jeden opis dla kolizji, deski i rysunku (decor/palac-spoty.js); bez three.js.
// Kształty i wymiary z filmów na oko, dokładne miejsca wybrane przez nas: docs/referencje-palac.md.
import { FRAME, FLOOR } from './palac-kultury.js';
import { SHEDS } from './metro-centrum.js';
import { TEATR, toWorld as teatr } from './palac-teatr.js';
import { TARASY, HUBBA, toWorld as zachod } from './palac-zachod.js';
import { MUREK } from './palac-plac.js';

const RAD = Math.PI / 180;
export const os = (x, z, angle) => { const a = angle * RAD, c = Math.cos(a), s = Math.sin(a); return { x, z, angle, a, w: (u, v) => [x + u * c - v * s, z + u * s + v * c], l: (X, Z) => [(X - x) * c + (Z - z) * s, (Z - z) * c - (X - x) * s] }; };
const P = os(FRAME.x, FRAME.z, FRAME.angle); // osie Pałacu: u na południe wzdłuż skrzydła, v ujemne od ściany ku jezdni

// Donica: ośmiokąt o promieniu r, ściana gr, ziemia na wysokości `ziemia`. Stopnie obok to portyk Pałacu (podest 1 m), więc skacze się z niego obok donicy.
export const DONICA = { ...os(...P.w(118.9, -94.7), FRAME.angle + 22.5), r: 1.12, h: 0.7, gr: 0.17, ziemia: 0.6 };
export const donicaRing = (r) => Array.from({ length: 8 }, (_, i) => [Math.cos((i * Math.PI) / 4) * r, Math.sin((i * Math.PI) / 4) * r]);
// Słupki biało-czerwone z łańcuchem przy krawężniku: [u od, u do, liczba]; przerwa naprzeciw stopni zostaje na lądowanie i przejście.
export const SLUPKI = { v: -97.7, h: 0.98, r: 0.045, rzedy: [[118.6, 129.2, 6], [97.4, 106.2, 5]] };
export const slupki = () => SLUPKI.rzedy.map(([a, b, n]) => Array.from({ length: n }, (_, i) => P.w(a + ((b - a) * i) / (n - 1), SLUPKI.v)));
// Betonowe stopy (ścięte ostrosłupy) i bloki pod płotem po drugiej stronie jezdni: [u, v, obrót w stopniach].
export const STOPY = { a: 0.34, b: 0.2, h: 0.46, lista: [[121, -110.1, 4], [122.15, -110.35, -9], [123.2, -110, 12], [124.4, -110.3, 2]].map(([u, v, k]) => os(...P.w(u, v), FRAME.angle + k)) };
export const BLOKI = { L: 0.85, W: 0.3, h: 0.45, lista: [[127, -110.2, 1], [128.9, -110.15, -2]].map(([u, v, k]) => os(...P.w(u, v), FRAME.angle + k)) };

// Ławy w jednej linii wzdłuż pawilonu: z jednej można przejechać na drugą.
export const LAWY = { L: 1.8, W: 0.35, h: 0.42, blat: 0.12, wciecie: 0.07, lista: [os(80.4, 270.4, FRAME.angle), os(83.75, 279.6, FRAME.angle)] };

// Bariery: profil [pół szerokości, wysokość]; u wzdłuż płotu na południe, v od płotu w stronę Pałacu.
const TR = os(57.1, -157.2, 71.35);
export const BARIERY = { L: 1, h: 0.78, profil: [[0.29, 0], [0.29, 0.075], [0.165, 0.29], [0.115, 0.745], [0.09, 0.78]], lista: [[37, 0.85, 0], [39.04, 0.86, 0.6], [45.6, 1.3, 90]].map(([u, v, k]) => os(...TR.w(u, v), TR.angle + k)) };

// Płyta za pawilonem: u w stronę pawilonu, 0 = jego tylna ściana. Na górze wąska półka, dalej szkło.
const S0 = SHEDS[0]; // zejście od strony parku
export const SKOS = { ...os(S0.x + S0.ux * S0.L, S0.z + S0.uz * S0.L, Math.atan2(-S0.uz, -S0.ux) / RAD), L: 2.9, polka: 0.32, W: S0.w / 2 + 0.16, h: 0.98 };
export const skosY = (u) => SKOS.h * Math.max(0, Math.min(1, (u + SKOS.L) / (SKOS.L - SKOS.polka)));

const prost = (o, u0, u1, v0, v1) => [o.w(u0, v0), o.w(u1, v0), o.w(u1, v1), o.w(u0, v1)], b = (id, h, ring, o = {}) => ({ id, y0: 0, y1: h, rings: [ring], ...o });
export function spotyPalacuSolids() {
  const out = [b('plac: donica', DONICA.h, donicaRing(DONICA.r).map((q) => DONICA.w(...q)))];
  for (const rzad of slupki()) rzad.forEach((q, i) => { const o = os(...q, FRAME.angle); out.push(b('słupek z łańcuchem', SLUPKI.h, prost(o, -0.06, 0.06, -0.06, 0.06))); if (i) { const p = rzad[i - 1], m = os((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, FRAME.angle), L = Math.hypot(q[0] - p[0], q[1] - p[1]) / 2; out.push(b('łańcuch', 0.72, prost(m, -L, L, -0.03, 0.03))); } });
  for (const o of STOPY.lista) out.push(b('stopa betonowa', STOPY.h, prost(o, -STOPY.b - 0.04, STOPY.b + 0.04, -STOPY.b - 0.04, STOPY.b + 0.04)));
  for (const o of BLOKI.lista) out.push(b('plac: blok', BLOKI.h, prost(o, -BLOKI.L, BLOKI.L, -BLOKI.W, BLOKI.W)));
  for (const o of LAWY.lista) out.push(b('ława przy PKP', LAWY.h, prost(o, -LAWY.L, LAWY.L, -LAWY.W, LAWY.W)));
  for (const o of BARIERY.lista) out.push(b('bariera betonowa', BARIERY.h, prost(o, -BARIERY.L, BARIERY.L, -0.13, 0.13)));
  out.push(b('skos przy metrze', SKOS.h, prost(SKOS, -SKOS.L, 0, -SKOS.W, SKOS.W), { ramp: (x, z) => skosY(SKOS.l(x, z)[0]) }), b('szkło metra', 2.2, prost(SKOS, 0.02, 0.2, -SKOS.W, SKOS.W)));
  return out;
}
// Miejsca na mapie w telefonie, także dla spotów z palac-zachod.js, palac-teatr.js, palac-plac.js i zjazdu: skate = [x, z, kierunek jazdy, wysokość].
export const PRZY_PALACU = [
  { id: 'zjazd', name: 'Zjazd przy iglicy', opis: 'Osiem metrów w dół po łuku, aż do tunelu', skate: [46.4, -201, Math.atan2(-8, -2.4), 0] },
  { id: 'teatr', name: 'Rampa przy Teatrze Dramatycznym', opis: 'Gładka pochylnia z poręczą i niskie szerokie stopnie', skate: [...teatr(-6.5, 0), TEATR.angle * RAD, 0] },
  { id: 'portyk', name: 'Stopnie przy donicy', opis: 'Skok z portyku nad stopniami, obok ośmiokątnej donicy', skate: [...P.w(109.5, -87.4), FRAME.angle * RAD, FLOOR.small] },
  { id: 'hubba', name: 'Kamienne skosy przy kolumnadzie', opis: 'Ślizg w dół po bocznym murku stopni', skate: [...zachod(HUBBA.u, 86.6), (FRAME.angle + 90) * RAD, FLOOR.small] },
  { id: 'tarasy', name: 'Tarasy od Emilii Plater', opis: 'Sześć szerokich tarasów między betonowymi ścianami', skate: [...zachod(TARASY.u, 86.6), (FRAME.angle + 90) * RAD, FLOOR.small] },
  { id: 'murek-plac', name: 'Długi murek przed Pałacem', opis: 'Dwadzieścia metrów granitu na skraju trawnika', skate: [...MUREK.w(MUREK.u0 - 4.5, 1.3), MUREK.a, 0] },
  { id: 'lawa-pkp', name: 'Ławy przy PKP Śródmieście', opis: 'Dwie granitowe ławy w jednej linii', skate: [...LAWY.lista[0].w(-8, 0.9), LAWY.lista[0].a, 0] },
  { id: 'bariery-tr', name: 'Bariery przy budowie TR', opis: 'Betonowe bariery do ślizgu i jedna do przeskoczenia', skate: [...TR.w(28, 1.7), TR.a, 0] },
  { id: 'skos-metra', name: 'Skos przy metrze Świętokrzyska', opis: 'Gładka ciemna płyta z tyłu szklanego pawilonu', skate: [...SKOS.w(-9.5, 0), SKOS.a, 0] },
];
// Miejsca na przedmiot, rozbieg i zeskok, z których schodzą meble, latarnie i auta: [osie, u0, u1, v0, v1].
const STREFY = [[P, 107.5, 120.6, -98.2, -92.3], [P, 120.2, 130.2, -111.2, -109], [LAWY.lista[0], -6, 15, -1.6, 1.6], [TR, 28, 52, 0.2, 2.6], [SKOS, -7, 0, -SKOS.W - 0.3, SKOS.W + 0.3]];
const wolne = (x, z) => STREFY.some(([o, a, c, d, e]) => { const [u, v] = o.l(x, z); return u > a && u < c && v > d && v < e; });

// Po furnishTeatr(), przed settle(). Krzew w donicy to krótki żywopłot kafla, więc wygląda jak reszta zieleni.
export function furnishSpotyPalacu(city) {
  const B = city.bounds, T = city.tileSize; if (!(B.minX < 50 && B.maxX > 180 && B.minZ < -345 && B.maxZ > 290)) return;
  for (const t of Object.values(city.tiles)) {
    if (t.props?.length) { const o = []; for (let i = 0; i < t.props.length; i += 5) if (!wolne(t.props[i + 1] / 100, t.props[i + 2] / 100)) o.push(...t.props.slice(i, i + 5)); if (o.length < t.props.length) t.props = o; }
    for (const k of ['cars', 'parkLamps', 'lamps']) if (t[k]?.length) { const o = []; for (let i = 0; i < t[k].length; i += 3) if (!wolne(t[k][i] / 100, t[k][i + 1] / 100)) o.push(t[k][i], t[k][i + 1], t[k][i + 2]); if (o.length < t[k].length) t[k] = o; }
  }
  const [x, z] = [DONICA.x, DONICA.z], k = city.tiles[`${Math.floor(x / T)},${Math.floor(z / T)}`], cm = (u, v) => P.w(118.9 + u, -94.7 + v).map((q) => Math.round(q * 100)); if (k) (k.fences ??= []).push({ k: 'h', h: 118, p: [...cm(-0.52, 0), ...cm(0.52, 0)] });
  (city.solids ??= []).push(...spotyPalacuSolids());
  const A = []; for (let u = -SKOS.L + 0.3; u < 0; u += 0.7) for (let v = -SKOS.W + 0.3; v < SKOS.W; v += 0.7) A.push([...SKOS.w(u, v), 0.5]); A.push([DONICA.x, DONICA.z, DONICA.r + 0.5]); for (const o of [...LAWY.lista, ...BARIERY.lista]) for (const u of [-0.9, 0, 0.9]) A.push([...o.w(u, 0), 0.6]);
  (city.omijaj ??= []).push(...A); // po płycie i przez donicę nikt nie chodzi, także z wózkiem
}
