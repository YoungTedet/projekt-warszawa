// Spoty z grudnia 2026, partia e. Opis, bryły i krawędzie; rysunek własnych przedmiotów: ../decor/spoty40/e.js. Bez three.js.
import { model, pacholki, plyta, rzad, wlasny } from '../spoty-czesci.js';

const brzegi = (u, v, h, a = null, b = null) => [[[-u, -v, h], [u, -v, h], a], [[-u, v, h], [u, v, h], b]].map(([p, q, gra]) => (gra ? [p, q, gra] : [p, q]));
// Ośmiokąt foremny o promieniu R do narożnika złożony z czterech obróconych prostokątów (kolizje znają tylko prostokąty). Rysuje go pierwsza część, reszta jest ukryta; boki daje osobno jako linie.
const osmiokat = (co, u, v, R, h) => rzad(4, (i) => wlasny(co, u, v, i * 45, { ukryty: i > 0, bryly: [[-0.9239 * R, 0.9239 * R, -0.3827 * R, 0.3827 * R, h]], linie: [-1, 1].map((k) => [[k * 0.9239 * R, -0.3827 * R, h], [k * 0.9239 * R, 0.3827 * R, h]]) }));

// Fortepian: trzy wyjęte klawiatury na długim wózku (u = pół długości, v = pół szerokości), podest z kocem w tej samej linii. Fortepian stoi na wózku o wysokości `wozek`.
export const FORTEPIAN = { klawisze: { u: 1.95, v: 0.27, h: 0.46 }, podest: { u: 1.2, v: 0.5, h: 0.26 }, wozek: 0.13 };
const F = FORTEPIAN;
// Dzwon: belka do ślizgu kończy się przy dzwonie. `dzwon`: skala modelu, podniesienie i miejsce względem środka spotu; `kozly` = pół rozstawu nóg pod belką.
export const DZWON = { belka: { u: 2.2, w: 0.09, h: 0.46 }, skrzynia: { u: 1.5, v: 0.4, h: 0.42 }, dzwon: { u: 1.95, v: 0.3, k: 1.3, y: 0.12 }, kozly: 0.72 };
const Z = DZWON;
// Karuzela: ośmiokątna platforma (R do narożnika) i maszt na trzech kozłach.
export const KARUZELA = { R: 1.75, h: 0.3, maszt: { u: 2.2, h: 0.42, r: 0.05 }, korona: 0.62 };
const K = KARUZELA;
// Rożek: wafel leży na boku, wierzch opada od h0 przy szerokim końcu (promień r0) do h1 przy czubku (r1); lada leży na plecach.
export const ROZEK = { wafel: { u: 1.55, h0: 0.62, h1: 0.44, r0: 0.31, r1: 0.05 }, lada: { u: 1.6, v: 0.26, h: 0.46 } };
const R = ROZEK, wierzchR = (t) => R.wafel.h0 + (R.wafel.h1 - R.wafel.h0) * t;

export const PARTIA = [
  { id: 'fortepian', nr: 56, name: 'Fortepian pod Filharmonią', opis: 'Ślizg po klawiszach na wózku gra dźwięki, za nimi niski podest na manual', x: 384.4, z: -292.2, angle: 66, start: [-7.9, -0.25], parts: [
    wlasny('klawiaturyNaWozku', -2.4, -0.85, 0, { bryly: [[-F.klawisze.u, F.klawisze.u, -F.klawisze.v, F.klawisze.v, F.klawisze.h]], linie: brzegi(F.klawisze.u, F.klawisze.v, F.klawisze.h, 'klawisze', 'klawisze') }),
    wlasny('podestZKocem', 3.1, -0.85, 0, { bryly: [[-F.podest.u, F.podest.u, -F.podest.v, F.podest.v, F.podest.h]], linie: brzegi(F.podest.u, F.podest.v, F.podest.h) }),
    ...['fortepian', 'klawiatura'].map((k) => model(k, -0.9, 1, 180, { y: F.wozek })), wlasny('wozekPodFortepian', -0.9, 1, 180),
    wlasny('pulpity', 1.5, 1.15, 0, { bryly: [[-0.5, 0.45, -0.2, 0.2, 1.1]] }), wlasny('potykaczFortepian', 3.6, 1.1, -20, { bryly: [[-0.3, 0.3, -0.25, 0.25, 0.95]] }), wlasny('taboret', -2.75, 1, 0, { bryly: [[-0.2, 0.2, -0.32, 0.32, 0.5]] })] },
  { id: 'dzwon', nr: 78, name: 'Dzwon', opis: 'Ślizg po dębowej belce kończy się uderzeniem w dzwon, obok skrzynia na niski ślizg', x: 156.6, z: 554.6, angle: 162, start: [-7, -0.15], parts: [
    wlasny('belkaDzwonu', -0.3, -0.62, 0, { bryly: [[-Z.belka.u, Z.belka.u, -Z.belka.w, Z.belka.w, Z.belka.h - 0.01]], linie: [[[-Z.belka.u, 0, Z.belka.h], [Z.belka.u, 0, Z.belka.h], 'dzwon']] }),
    ...['dzwon', 'dzwon_belka'].map((k) => model(k, Z.dzwon.u, Z.dzwon.v, 0, { k: Z.dzwon.k, y: Z.dzwon.y })),
    wlasny('kozlyDzwonu', Z.dzwon.u, Z.dzwon.v, 0, { bryly: [-1, 1].map((k) => [k * Z.kozly - 0.06, k * Z.kozly + 0.06, -0.3, 0.3, 1.4]) }),
    wlasny('skrzyniaPoDzwonie', -1.5, 1.15, 0, { bryly: [[-Z.skrzynia.u, Z.skrzynia.u, -Z.skrzynia.v, Z.skrzynia.v, Z.skrzynia.h]], linie: brzegi(Z.skrzynia.u, Z.skrzynia.v, Z.skrzynia.h) }),
    wlasny('potykaczDzwon', 3.5, 0.5, -70, { bryly: [[-0.3, 0.3, -0.25, 0.25, 0.95]] }), plyta(2.45, 6.1, -1.22, -0.05)] },
  { id: 'karuzela', nr: 47, name: 'Karuzela w częściach', opis: 'Manual i ślizg po brzegu platformy, obok długi maszt jako rurka', x: -226.2, z: -499, angle: 30, parts: [
    ...osmiokat('platformaKaruzeli', 0, 0.3, K.R, K.h),
    wlasny('masztKaruzeli', 0, -2.15, 0, { bryly: [[-K.maszt.u, K.maszt.u, -0.04, 0.04, K.maszt.h - 0.01]], linie: [[[-K.maszt.u, 0, K.maszt.h], [K.maszt.u, 0, K.maszt.h]]] }),
    ...[[-2.7, 2.35, 12], [2.55, 2.4, 172]].flatMap(([u, v, r]) => { const a = (r * Math.PI) / 180; return [model('konik', u, v, r, { y: 0.04 }), wlasny('stopaKonika', u + Math.cos(a) * 0.14, v + Math.sin(a) * 0.14, r)]; }), model('konik', 4.3, 2.2, 40, { lezy: true, bryla: false }), wlasny('koronaKaruzeli', 0.1, 2.75, 0, { bryly: [[-0.45, 0.45, -0.45, 0.45, 0.7]] }), wlasny('potykaczKaruzela', -4.4, 2.1, 25, { bryly: [[-0.3, 0.3, -0.25, 0.25, 0.95]] }), ...pacholki([-3.4, -2.6], [3.4, -2.6])] },
  { id: 'rozek', nr: 59, name: 'Wielki rożek', opis: 'Ślizg w dół po waflu trzymetrowego rożka i po przewróconej ladzie lodziarni', x: 470.9, z: -163.5, angle: 168, parts: [
    wlasny('wielkiWafel', -0.5, -1.05, 0, { bryly: rzad(3, (i) => [[-R.wafel.u + (i * 2 * R.wafel.u) / 3, -R.wafel.u + ((i + 1) * 2 * R.wafel.u) / 3, -0.17 + i * 0.04, 0.17 - i * 0.04, wierzchR((i + 1) / 3) - 0.015]]), linie: [[[-R.wafel.u, 0, R.wafel.h0], [R.wafel.u, 0, R.wafel.h1]]] }),
    wlasny('spadnieteLody', -2.55, -1.62, 14, { bryly: [[-0.42, 0.3, -0.36, 0.36, 0.72]] }),
    wlasny('ladaLodziarni', 0.2, 0.95, 0, { bryly: [[-R.lada.u, R.lada.u, -R.lada.v, R.lada.v, R.lada.h]], linie: brzegi(R.lada.u, R.lada.v, R.lada.h) }),
    ...[[-0.6, 1.78, 30], [0.3, 1.75, 130]].flatMap(([u, v, r]) => [model('rozek', u, v, r, { k: 0.62, y: 0.015 }), wlasny('stojakRozka', u, v, r)]), wlasny('potykaczLody', -3.1, 1.6, 18, { bryly: [[-0.3, 0.3, -0.25, 0.25, 0.95]] }), wlasny('potykaczSmaki', 3.3, 1.7, -24, { bryly: [[-0.3, 0.3, -0.25, 0.25, 0.95]] })] },
];
