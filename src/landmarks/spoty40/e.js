// Spoty z grudnia 2026, partia e. Opis, bryły i krawędzie; rysunek własnych przedmiotów: ../decor/spoty40/e.js. Bez three.js.
import { model, pacholki, plyta, rzad, wlasny, klocek } from '../spoty-czesci.js';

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

// Bank: drzwi skarbca (promień r, rampa ma pół długości l i pół szerokości w) opierają się o rząd skrytek na wysokości h; obok szyna.
export const SEJF = { h: 0.46, drzwi: { r: 0.96, l: 0.92, w: 0.5 }, skrytki: { u: 1.6, v: 0.3 }, szyna: { u: 2.2, h: 0.38 }, skarbiec: 0.6 };
const S = SEJF;
// Wanny: rura prysznicowa na rantach (k = skala modelu), garb z odwróconej wanny i dwóch blatów, palety z płytkami. garbW: wierzch garbu.
export const WANNY = { k: 0.9, co: 1.56, rura: { u: 2.42, v: -0.34, h: 0.612, r: 0.022 }, garb: { u: 1.9, w: 0.33, h: 0.43, plask: 0.5 }, palety: { u: 1.23, v: 0.4, h: 0.36 } };
const B = WANNY; export const garbW = (u) => { const { h, plask, u: U } = B.garb, a = Math.abs(u), c = 0.3, s = h / (U - plask - c / 2), x = U - a, d = U - plask - c; return x < d ? s * Math.max(0, x) : x < d + c ? s * (x - (x - d) ** 2 / (2 * c)) : h; };
// Ule: dwa stopnie z desek na skrzynkach (h1, h2) i drabina leżąca na dwóch ulach.
export const ULE = { h1: 0.25, h2: 0.49, nizszy: 1, wyzszy: 1.65, v: 0.26, drabina: { u: 1.95, v: 0.21, h: 0.34 } };
const O = ULE;
// Czasza: paraboloida o promieniu R i głębokości D, pochylona o `kat`; najniższy brzeg leży na ziemi. punkt(a, b): a wzdłuż spadku, b w poprzek → [u, y, v]. czaszaW: wysokość nad ziemią w (u, v).
export const ANTENA = { R: 1.5, D: 0.35, kat: 0.384, jazda: { u0: -1.1, u1: 1.235, v: 0.7 }, maszt: { u: 2.3, h: 0.42 }, plyty: { u: 1.2, v: 0.5, h: 0.24 } };
const A = ANTENA, sA = Math.sin(A.kat), cA = Math.cos(A.kat), dolA = (a, b) => -A.D * (1 - (a * a + b * b) / (A.R * A.R));
export const punktA = (a, b, g = 0) => { const w = dolA(a, b) - g; return [a * cA - w * sA, A.R * sA + 0.008 + a * sA + w * cA, b]; };
export const czaszaW = (u, v) => { let a = u; for (let i = 0; i < 7; i++) a = (u + dolA(a, v) * sA) / cA; return Math.max(0, punktA(a, v)[1]); };

export const PARTIA = [
  { id: 'fortepian', nr: 56, name: 'Fortepian pod Filharmonią', opis: 'Ślizg po klawiszach na wózku gra dźwięki, za nimi niski podest na manual', x: 384.4, z: -292.2, angle: 66, start: [-7.9, -0.25], parts: [
    wlasny('klawiaturyNaWozku', -2.4, -0.85, 0, { bryly: [[-F.klawisze.u, F.klawisze.u, -F.klawisze.v, F.klawisze.v, F.klawisze.h]], linie: brzegi(F.klawisze.u, F.klawisze.v, F.klawisze.h, 'klawisze', 'klawisze') }),
    wlasny('podestZKocem', 3.1, -0.85, 0, { bryly: [[-F.podest.u, F.podest.u, -F.podest.v, F.podest.v, F.podest.h]], linie: brzegi(F.podest.u, F.podest.v, F.podest.h) }),
    ...['fortepian', 'klawiatura'].map((k) => model(k, -0.9, 1, 180, { y: F.wozek })), wlasny('wozekPodFortepian', -0.9, 1, 180),
    wlasny('pulpity', 1.5, 1.15, 0, { bryly: [[-0.5, 0.45, -0.2, 0.2, 1.1]] }), wlasny('potykaczFortepian', 3.6, 1.1, -20, { bryly: [[-0.3, 0.3, -0.25, 0.25, 0.95]] }), wlasny('taboret', -2.75, 1, 0, { bryly: [[-0.2, 0.2, -0.32, 0.32, 0.5]] }),
    klocek(-19.6, -16.6, -1.15, -0.6, 0.44, 'szafa')] }, // skrzynia po fortepianie przed klawiszami: linia „Koncert na dwie krawędzie”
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
  { id: 'sejf', nr: 80, name: 'Sejf na rolkach', opis: 'Najazd po drzwiach skarbca na rząd skrytek, obok szyna do toczenia', x: 422.9, z: 560.5, angle: 336, parts: [
    wlasny('drzwiSkarbca', -3.12, 0, 0, { pola: [{ u0: -S.drzwi.l, u1: S.drzwi.l, v0: -S.drzwi.w, v1: S.drzwi.w, h: S.h + 0.01, f: (u) => (S.h * (u + S.drzwi.l)) / (2 * S.drzwi.l) }] }),
    wlasny('rzadSkrytek', -0.6, 0, 0, { bryly: [[-S.skrytki.u, S.skrytki.u, -S.skrytki.v, S.skrytki.v, S.h]], linie: brzegi(S.skrytki.u, S.skrytki.v, S.h) }),
    wlasny('szynaNaRolkach', 0.3, -1.6, 0, { bryly: [[-S.szyna.u, S.szyna.u, -0.05, 0.05, S.szyna.h - 0.01]], linie: [[[-S.szyna.u, 0, S.szyna.h], [S.szyna.u, 0, S.szyna.h]]] }),
    model('skarbiec', 2.4, 2.05, 180, { k: S.skarbiec, y: 0.07 }), wlasny('rolkiPodSkarbcem', 2.4, 2.05, 180), wlasny('zlotoNaPalecie', -1.3, 2.15, 6, { bryly: [[-0.6, 0.6, -0.4, 0.4, 0.5]] }), wlasny('workiBanku', -3, 2.1, 0, { bryly: [[-0.45, 0.45, -0.3, 0.3, 0.45]] }), wlasny('potykaczBank', -4.2, 2.45, 20, { bryly: [[-0.3, 0.3, -0.25, 0.25, 0.95]] })] },
  { id: 'wanny', nr: 79, name: 'Wanny z hotelu', opis: 'Rura prysznicowa na rantach wanien, garb z odwróconej wanny i palety z płytkami', x: 310.8, z: 414.1, angle: 312, start: [-7.4, -1.15], parts: [
    ...rzad(3, (i) => model('wanna', -1.2 + (i - 1) * B.co, 1.05, i === 1 ? 180 : 0, { k: B.k })),
    wlasny('ruraPrysznicowa', -1.2, 1.05 + B.rura.v, 0, { bryly: [[-B.rura.u, B.rura.u, -0.03, 0.03, B.rura.h - 0.01, 0.5]], linie: [[[-B.rura.u, 0, B.rura.h], [B.rura.u, 0, B.rura.h]]] }), wlasny('kapielKaczki', -1.2, 1.05, 0),
    wlasny('odwroconaWanna', -2, -1.15, 0, { pola: [{ u0: -B.garb.u, u1: B.garb.u, v0: -B.garb.w, v1: B.garb.w, h: B.garb.h + 0.01, f: garbW }] }),
    wlasny('paletyZPlytkami', 3.1, -1.15, 0, { bryly: [[-B.palety.u, B.palety.u, -B.palety.v, B.palety.v, B.palety.h]], linie: brzegi(B.palety.u, B.palety.v, B.palety.h) }),
    wlasny('potykaczWanny', 3.2, 1.6, -28, { bryly: [[-0.3, 0.3, -0.25, 0.25, 0.95]] }), ...pacholki([-4.3, -1.9], [4.7, -1.9])] },
  { id: 'ule', nr: 71, name: 'Ule z dachu', opis: 'Dwa stopnie z desek na kolorowych ulach i ślizg po drabinie', x: -597.4, z: 75.7, angle: 24, start: [-7, 0.5], parts: [
    wlasny('nizszyStopien', -2.05, 0.5, 0, { bryly: [[-O.nizszy, O.nizszy, -O.v, O.v, O.h1]], linie: brzegi(O.nizszy, O.v, O.h1) }), wlasny('wyzszyStopien', 0.62, 0.5, 0, { bryly: [[-O.wyzszy, O.wyzszy, -O.v, O.v, O.h2]], linie: brzegi(O.wyzszy, O.v, O.h2) }),
    wlasny('drabinaNaUlach', -0.2, -1.6, 0, { bryly: [[-O.drabina.u, O.drabina.u, -O.drabina.v, O.drabina.v, O.drabina.h]], linie: brzegi(O.drabina.u, O.drabina.v, O.drabina.h) }),
    model('ul', -1.9, 2.35, 80), model('ul', -0.4, 2.5, 100), model('ul', 1.2, 2.35, 86), wlasny('malowaneUle', 2.55, 2.4, 0, { bryly: [[-0.3, 0.3, -0.27, 0.27, 0.95]] }), wlasny('stoiskoZMiodem', -3.3, 2.3, 0, { bryly: [[-0.35, 0.35, -0.25, 0.25, 0.42]] }), wlasny('potykaczUle', 4, 2.1, -22, { bryly: [[-0.3, 0.3, -0.25, 0.25, 0.95]] })] },
  { id: 'antena', nr: 55, name: 'Antena z dachu', opis: 'Czasza satelitarna jako mini miska, leżący maszt jako długa rurka i płyty balastowe', x: 528.5, z: -403, angle: 72, start: [-7.1, 0.8], parts: [
    wlasny('wielkaCzasza', 3, 0.8, 0, { pola: [{ u0: A.jazda.u0, u1: A.jazda.u1, v0: -A.jazda.v, v1: A.jazda.v, h: czaszaW(A.jazda.u1, A.jazda.v) + 0.01, f: czaszaW }], bryly: [...[-1, 1].map((k) => [-0.35, 1, k * 0.95 - 0.23, k * 0.95 + 0.23, 0.42])] }),
    wlasny('lezacyMaszt', -1, -1.4, 0, { bryly: [[-A.maszt.u, A.maszt.u, -0.05, 0.05, A.maszt.h - 0.01], [-A.maszt.u, A.maszt.u, -0.19, 0.19, 0.12]], linie: [[[-A.maszt.u, 0, A.maszt.h], [A.maszt.u, 0, A.maszt.h]]] }),
    wlasny('plytyBalastowe', -2.2, 0.8, 0, { bryly: [[-A.plyty.u, A.plyty.u, -A.plyty.v, A.plyty.v, A.plyty.h]], linie: brzegi(A.plyty.u, A.plyty.v, A.plyty.h) }),
    model('antena', -0.4, 2.3, 200), wlasny('szafkaAnteny', 0.9, 2.3, 0, { bryly: [[-0.35, 0.35, -0.25, 0.25, 0.8]] }), wlasny('potykaczAntena', -4.2, 1.75, 24, { bryly: [[-0.3, 0.3, -0.25, 0.25, 0.95]] })] },
];
