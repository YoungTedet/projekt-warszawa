// Budowa teatru na placu Centralnym od środka: cztery wejścia w parkanie i przeszkody do jazdy. Jeden opis dla kolizji, krawędzi do ślizgu, rysunku i testu; bez three.js.
// Układ (wymyślony, wszystko z placu budowy): osie jak w decor/plac-centralny.js, środek 151, −48, kąt 70: u rośnie na południe (do placu), v na zachód (do Pałacu).
// Części mają kształt z spoty-czesci.js (`wlasny`): x wzdłuż części, z w poprzek. Rysunek: decor/budowa-tr.js, funkcja o nazwie `co`.
import { SITE, hoarding, HOARD_H } from './muzeum-sztuki.js';
import { wlasny, rzad } from './spoty-czesci.js';
import { osie, obrysy, profil } from './spoty.js';

export const BUDOWA = { x: 151, z: -48, angle: 70 };
export const { w: naBudowe, l: zBudowy } = osie(BUDOWA);

// ---------- parkan i wejścia ----------
// Odcinek parkanu `i` podzielony na przęsła: a początek, d kierunek, M długość przęsła, n ile ich jest.
export const przesla = (i) => { const a = SITE[i], b = SITE[(i + 1) % SITE.length], kind = hoarding(i), L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(L / (kind === 'k' ? 2.5 : 2))); return { a, b, kind, H: HOARD_H[kind], L, n, M: L / n, d: [(b[0] - a[0]) / L, (b[1] - a[1]) / L] }; };
// Wejścia: odcinek parkanu i, otwarte przęsła od–do (bez `do`). Od Pałacu wjeżdżają ciężarówki, od placu odsunięto dwa przęsła, od Muzeum w miejscu panelu stoi rampa. `wolne` = metry prostej drogi za wejściem.
export const WEJSCIA = [{ id: 'brama', i: 2, od: 33, do: 36, wolne: 11 }, { id: 'przejscie', i: 22, od: 2, do: 4, wolne: 5.5 }, { id: 'rampa', i: 16, od: 27, do: 29, wolne: 8 }, { id: 'ulica', i: 10, od: 0, do: 3, wolne: 5, skos: true }]; // „ulica”: zdjęty narożny panel od strony obelisku, tędy wraca wyścig z brokułami (src/misje/wyscig)
export const otwarte = (i, k) => WEJSCIA.some((q) => q.i === i && k >= q.od && k < q.do);
// Stojące kawałki odcinka [od, do] w metrach od jego początku.
export const stojace = (i) => { const { n, M } = przesla(i), o = []; for (let k = 0; k < n; k++) if (!otwarte(i, k)) { const q = o.at(-1); if (q && Math.abs(q[1] - k * M) < 1e-6) q[1] = (k + 1) * M; else o.push([k * M, (k + 1) * M]); } return o; };
// Końce otworu w świecie i w osiach budowy.
export const otwor = (q) => { const { a, d, M } = przesla(q.i), p = (k) => [a[0] + d[0] * k * M, a[1] + d[1] * k * M]; return { a: p(q.od), b: p(q.do), szer: (q.do - q.od) * M }; };

// ---------- wykop ----------
// Siatka 8 × 7 pól stropów. Pola ze STROPY doszły już do poziomu ziemi: to gładkie płyty, po których się jeździ. Reszta to głębia, tylko narysowana (shader w decor/plac-centralny.js).
export const WYKOP = { u: [-127, -66], v: [-23, 31] };
export const STROPY = [[5, 0], [6, 0], [7, 0], [6, 1], [7, 1], [7, 2], [0, 5], [0, 6], [1, 6]];
export const pu = (i) => -127 + (61 * i) / 8, pv = (j) => -23 + (54 * j) / 7;
export const GLEBIA = [[0, 0], [5, 0], [5, 1], [6, 1], [6, 2], [7, 2], [7, 3], [8, 3], [8, 7], [2, 7], [2, 6], [1, 6], [1, 5], [0, 5]].map(([i, j]) => [pu(i), pv(j)]);
// Kładka po kratownicach od stropu na drugą stronę: x wzdłuż v, h pomost, z połowa szerokości, `belki` to stalowe krawędzie do ślizgu, `okno` = połowa przerwy w barierach.
export const KLADKA = { u: -85, v: (pv(1) + 31) / 2, h: 0.9, z: 1.7, belki: rzad(4, (i) => [[-9.5 + i * 11.6, 4.5]]), okno: 1.78 };
const KL = (31 - pv(1)) / 2, wsteki = (a, b) => (a[1] === b[1] && [pv(1), 31].includes(a[1]) && Math.min(a[0], b[0]) < KLADKA.u && Math.max(a[0], b[0]) > KLADKA.u ? [[a, [KLADKA.u + Math.sign(a[0] - b[0]) * KLADKA.okno, a[1]]], [[KLADKA.u + Math.sign(b[0] - a[0]) * KLADKA.okno, b[1]], b]] : [[a, b]]);
// Boki głębi z przerwą na kładkę: `n` w stronę pola, na którym się stoi, `strop` = za krawędzią jest płyta, więc zamiast bariery stoi niska attyka.
export const BRZEGI = GLEBIA.flatMap((a, i) => { const b = GLEBIA[(i + 1) % GLEBIA.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = [(b[1] - a[1]) / L, -(b[0] - a[0]) / L], strop = !((a[0] === b[0] && [-127, -66].includes(a[0])) || (a[1] === b[1] && [-23, 31].includes(a[1]))); return wsteki(a, b).map(([p, q]) => ({ a: p, b: q, n, strop })); });
export const ATTYKA = { w: 0.5, h: 0.45 };
// Attyki [a, b, strona]: w rogu jedna dochodzi do lica drugiej albo zachodzi za róg, więc bryły się nie nakładają i nie ma szczerb.
export const ATTYKI = BRZEGI.filter((q) => q.strop).map((q) => { const { a, b, n } = q, L = Math.hypot(b[0] - a[0], b[1] - a[1]), d = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], c = BRZEGI.find((o) => o.strop && o !== q && o.a[0] === b[0] && o.a[1] === b[1]), e = c ? Math.sign(d[0] * c.n[0] + d[1] * c.n[1]) * ATTYKA.w : 0; return [a, [b[0] + d[0] * e, b[1] + d[1] * e], n[0] * -d[1] + n[1] * d[0] > 0 ? 1 : -1]; });
// Żółte bariery od strony ziemi (0,7 m od krawędzi) i krótkie boki, które dochodzą do attyk i kładki.
export const BARIERY = BRZEGI.filter((q) => !q.strop).flatMap(({ a, b, n }) => { const P = (p) => [p[0] + n[0] * 0.7, p[1] + n[1] * 0.7], naRogu = (p) => [-127, -66].includes(p[0]) && [-23, 31].includes(p[1]), rog = (p) => { const D = [Math.sign(a[0] + b[0] - 2 * p[0]), Math.sign(a[1] + b[1] - 2 * p[1])]; return naRogu(p) ? [p[0] + n[0] * 0.7 - Math.abs(n[1]) * D[0] * 0.7, p[1] + n[1] * 0.7 - Math.abs(n[0]) * D[1] * 0.7] : P(p); }; return [[rog(a), rog(b)], ...[a, b].filter((p) => !naRogu(p)).map((p) => [P(p), p])]; });

// Droga z płyt: brama od Pałacu, pas wzdłuż wykopu, dojście od placu [u0, u1, v0, v1].
export const DROGA = [[-133.6, -130.4, 33.7, 56.2], [-130.4, -57, 36.9, 40.1]];

// ---------- przeszkody ----------
// Powierzchnia z profilu [[x, wysokość], …] o połowie szerokości `z`: najazdy, podjazdy i płyty, po których się jedzie.
const tor = (p, z, o = {}) => ({ u0: p[0][0], u1: p.at(-1)[0], v0: -z, v1: z, h: Math.max(...p.map((q) => q[1])), f: (x) => profil(p, x), profil: p, ...o });
export const P = { // wymiary wspólne z rysunkiem
  plyty: { L: 2.5, W: 1.5, g: 0.15, n: 2, najazd: 2 }, plyty3: { L: 3, W: 1.5, g: 0.15, n: 3, najazd: 2.6 }, heb: { L: 4.5, w: 0.15, h: 0.45 }, rury: { L: 1.25, n: 4, r: 0.26, h: 0.52 },
  szalunek: { p: [[-4.3, 0], [-1.5, 0.8], [1.5, 0.8], [4.3, 0]], z: 1.8 }, prety: { L: 4, w: 0.35, h: 0.3 },
  kladka: { p: [[-KL - 4.9, 0], [-KL - 0.4, 0.9], [KL + 0.5, 0.9], [KL + 5, 0]] }, zero: { h: 0.5, h2: 0.32 }, rusztowanie: { p: [[-5.6, 0], [-2.6, 0.85], [2.6, 0.85], [5.6, 0]], z: 1.15, r: 1.35 },
  palety: { L: 1.8, W: 0.8, h: 0.45, najazd: 1.8 }, przyczepka: { L: 1.7, W: 0.9, h: 0.55, tyl: 2.2 }, mulda: { L: 1.7, W: 0.95, h: 0.7, najazd: 2.6 }, nasyp: { p: [[-4.8, 0], [-1.4, 0.95], [1.4, 0.95], [4.8, 0]], z: 3.5, bok: 0.75, s: 1.25 },
  kregi: { L: 2.7, h: 0.62, r: 0.5 }, dzwigar: { L: 4.5, w: 0.16, h: 0.42 }, ruraStal: { L: 4, r: 0.17 }, bank: { p: [[0, 0], [2.6, 1.1]], z: 1.2 }, schody: { L: 3.6, W: 1.3, h: 1.08, najazd: 4.2, n: 6, s: 0.34, por: [[-0.9, 1.53], [-0.1, 1.53], [2.5, 0.5]] }, // por: poręcz [x, wysokość]: płaski początek i skos; tu gra się w S.K.A.T.E. (src/misje/skejt)
  wjazd: { p: [[-3.9, 0], [-3, 0.15], [3, 0.15], [3.9, 0]], z: 1.6 }, rampa: { p: [[-5, 0], [-1.6, 0.7], [1.2, 0.7], [4.6, 0]], z: 1.6 },
};
const stos = (co, u, v, rot, q, konce = [-1, 1]) => { const h = q.g * q.n, b = q.L + q.najazd, z = q.W - 0.3; return wlasny(co, u, v, rot, { q, konce, bryly: [[-q.L, q.L, -q.W, q.W, h]], pola: konce.map((k) => tor(k < 0 ? [[-b, 0], [-q.L, h]] : [[q.L, h], [b, 0]], z)) }); };
// Palety ze sklejką; `k` to koniec z podjazdem.
const prefabrykat = (u, v, rot) => wlasny('lawka', u, v, rot, { bryly: [[-2.5, 2.5, -0.25, 0.25, 0.42]] }), belka = (u, v, rot) => wlasny('belkaHeb', u, v, rot, { bryly: [[-P.heb.L, P.heb.L, -P.heb.w, P.heb.w, P.heb.h]] }), prety = (u, v, rot) => wlasny('prety', u, v, rot, { bryly: [[-P.prety.L, P.prety.L, -P.prety.w, P.prety.w, P.prety.h]] });
const kregi = (u, v, rot) => wlasny('kregi', u, v, rot, { bryly: [[-P.kregi.L, P.kregi.L, -0.15, 0.15, P.kregi.h], ...[-2, 0, 2].map((x) => [x - 0.44, x + 0.44, -0.44, 0.44, 0.5])] });
const palety = (u, v, rot, k) => { const q = P.palety; return wlasny('palety', u, v, rot, { k, bryly: [[-q.L, q.L, -q.W, q.W, q.h]], pola: [tor(k < 0 ? [[-q.L - q.najazd, 0], [-q.L, q.h]] : [[q.L, q.h], [q.L + q.najazd, 0]], q.W - 0.05)] }); };
export const PRZESZKODY = [
  // Od placu do bramy przy Pałacu.
  stos('stosPlyt', -54.1, 24, 90, P.plyty),
  belka(-70.5, 34.5, 0),
  wlasny('szalunekPodest', -75.3, 44, 0, { pola: [tor(P.szalunek.p, P.szalunek.z)], linie: [-1, 1].map((s) => [[-1.5, s * P.szalunek.z, 0.8], [1.5, s * P.szalunek.z, 0.8]]) }),
  wlasny('ruryBetonowe', -93, 34.5, 0, { bryly: [[-5, 5, -0.2, 0.2, P.rury.h - 0.02]], linie: [[[-5, 0, P.rury.h], [5, 0, P.rury.h]]] }),
  prety(-89.5, 47.6, 0),
  stos('stosPlyt', -112, 34.5, 0, P.plyty3, [1]),
  wlasny('dzwigar', -112, 43.4, 0, { bryly: [[-P.dzwigar.L, P.dzwigar.L, -P.dzwigar.w, P.dzwigar.w, P.dzwigar.h]] }), prefabrykat(-57.6, 29, 90), wlasny('paczka', -80.4, 34.4, 0, { bryly: [[-1.25, 1.25, -0.62, 0.62, 0.4]] }),
  prety(-61.4, 23.4, 90),
  // Od bramy z powrotem do placu: prefabrykowane schody i palety przed szalunkiem.
  wlasny('schodyPrefab', -96, 43.4, 0, { bryly: [[-P.schody.L, 0, -P.schody.W, P.schody.W, P.schody.h], ...rzad(P.schody.n - 1, (i) => [[i * P.schody.s, (i + 1) * P.schody.s, -P.schody.W, P.schody.W, P.schody.h * (1 - (i + 1) / P.schody.n), 0, true]])], pola: [tor([[-P.schody.L - P.schody.najazd, 0], [-P.schody.L, P.schody.h]], 1.2)], linie: [-1, 1].flatMap((s) => [0, 1].map((i) => [P.schody.por[i], P.schody.por[i + 1]].map(([x, y]) => [x, s * 1.2, y]))) }),
  palety(-85.2, 43.4, 0, -1),
  // Od Muzeum wzdłuż parkanu na północ: ścianka stanu zero, rusztowanie, palety, przyczepka, nasyp, kręgi z belką, drugie palety.
  wlasny('sciankaZero', -99, -36.5, 0, { bryly: [[-6, 6, -0.15, 0.15, P.zero.h], [6, 10.5, -0.15, 0.15, P.zero.h2], [-6.3, -6, -0.15, 2.6, 1.3]] }),
  wlasny('rusztowanie', -103, -29, 0, { bryly: [[-2.6, 2.6, -1.13, -1.05, P.rusztowanie.r, 0.85]], pola: [tor(P.rusztowanie.p, P.rusztowanie.z)], linie: [[[2.6, -1.09, P.rusztowanie.r], [5.3, -1.09, 0.5]], [[-2.6, 1.13, 0.85], [2.6, 1.13, 0.85]]] }),
  palety(-115, -36, 180, -1),
  wlasny('przyczepka', -122, -29.5, 0, { bryly: [[-P.przyczepka.L, P.przyczepka.L, -P.przyczepka.W, P.przyczepka.W, P.przyczepka.h], [-3, -1.7, -0.08, 0.08, 0.5]], pola: [tor([[P.przyczepka.L, P.przyczepka.h], [P.przyczepka.L + P.przyczepka.tyl, 0]], 0.85)] }),
  wlasny('nasyp', -135, -19.5, 90, { pola: [{ u0: -4.8, u1: 4.8, v0: -P.nasyp.z, v1: P.nasyp.z, h: 0.95, f: (x, z) => Math.max(0, Math.min(profil(P.nasyp.p, x), (P.nasyp.z - Math.abs(z)) * P.nasyp.bok)) }] }),
  kregi(-139.8, -8, 90),
  palety(-139.8, -0.6, 90, -1), prety(-131.5, -36.6, 0), belka(-74.2, -37.3, 0), prefabrykat(-133.4, 27.5, 90),
  // Od placu wzdłuż parkanu do spotu przy Muzeum: skos pod żurawiem, dźwigar, mulda, rura, palety.
  wlasny('bank', -58.4, 19.15, -90, { pola: [tor(P.bank.p, P.bank.z)] }),
  wlasny('dzwigar', -54.6, 3.6, 90, { bryly: [[-P.dzwigar.L, P.dzwigar.L, -P.dzwigar.w, P.dzwigar.w, P.dzwigar.h]] }),
  wlasny('mulda', -60.8, -2.4, 90, { bryly: [[-P.mulda.L, P.mulda.L, -P.mulda.W, P.mulda.W, P.mulda.h]], pola: [-1, 1].map((k) => tor(k < 0 ? [[-P.mulda.L - P.mulda.najazd, 0], [-P.mulda.L, P.mulda.h]] : [[P.mulda.L, P.mulda.h], [P.mulda.L + P.mulda.najazd, 0]], 0.9)) }),
  wlasny('ruraStal', -61.6, -14, 90, { bryly: [[-4, 4, -0.12, 0.12, 0.34]] }),
  palety(-55, -12.4, 90, 1), belka(-51.1, -7, 90), kregi(-51, -18.4, 90),
  // Stropy: attyki przy krawędzi wykopu, cokoły, paczka sklejki i ławka z betonu.
  ...ATTYKI.map(([a, b, k]) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]) / 2; return wlasny('attyka', (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI, { L, k, bryly: [k > 0 ? [-L, L, 0, ATTYKA.w, ATTYKA.h] : [-L, L, -ATTYKA.w, 0, ATTYKA.h]] }); }),
  wlasny('cokol', -122.6, 27.3, 0, { bryly: [[-1.2, 1.2, -1.2, 1.2, 0.35]] }), wlasny('cokol', -69.6, -3.6, 0, { bryly: [[-1.2, 1.2, -1.2, 1.2, 0.35]] }),
  wlasny('paczka', -72, -18.2, 0, { bryly: [[-1.25, 1.25, -0.62, 0.62, 0.4]] }), prefabrykat(-71.6, -11.4, 0),
  // Kładka nad wykopem.
  wlasny('kladka', KLADKA.u, KLADKA.v, 90, { bryly: KLADKA.belki.flatMap(([v, l]) => [-1, 1].map((s) => [v - KLADKA.v - l, v - KLADKA.v + l, s > 0 ? 1 : -1.3, s > 0 ? 1.3 : -1, 1.2, 0.9])), pola: [tor(P.kladka.p, KLADKA.z)] }),
  // Wejścia.
  wlasny('wjazd', -131.75, 47.3, 90, { pola: [tor(P.wjazd.p, P.wjazd.z)] }),
  wlasny('rampaWejscia', -81.78, -39.6, 90, { pola: [tor(P.rampa.p, P.rampa.z)] }),
];

// Do testu (scripts/budowa-test.mjs), w osiach budowy. Przejazd: skąd, dokąd, prędkość, wysokość co najmniej i mniej niż. Wskok: początek, koniec, wysokość, strona najazdu (1 = na prawo), wysokość, z której się skacze.
export const PRZEJAZDY = [
  ['stos płyt od placu', [-54.1, 15.5], [-54.1, 32], 4.5, 0.3, 0.9], ['szalunek w stronę bramy', [-68.5, 44], [-82.5, 44], 5, 0.8, 1.5], ['szalunek w stronę placu', [-82.5, 44], [-68, 44], 5, 0.8, 1.5],
  ['trzy warstwy płyt', [-103, 34.5], [-118, 34.5], 5, 0.45, 1.1], ['prefabrykowane schody i palety', [-106.5, 43.4], [-80.5, 43.4], 5, 1.05, 1.8], ['rusztowanie w stronę parkanu', [-93, -29], [-112.5, -29], 5, 0.85, 1.5], ['rusztowanie z powrotem', [-113, -29], [-92, -29], 5, 0.85, 1.5],
  ['przyczepka', [-112.5, -29.5], [-127.8, -29.5], 5, 0.55, 1.2], ['nasyp ziemi', [-135, -11.6], [-135, -25.6], 4.5, 0.95, 1.6], ['mulda w stronę Muzeum', [-60.8, 6.5], [-60.8, -9.4], 5, 0.7, 1.3], ['palety przy placu', [-55, -5.5], [-55, -18.6], 5, 0.45, 1],
  ['kładka do placu', [-85, 41], [-85, -23.5], 5.5, 0.9, 1.2], ['kładka z powrotem', [-85, -23.5], [-85, 41], 5.5, 0.9, 1.2], ['strop przy placu', [-60, -20], [-80, -20], 5, 0, 0.1], ['strop przy bramie', [-131, 20], [-121.8, 20], 5, 0, 0.1], ['droga wzdłuż wykopu', [-62, 38.8], [-128, 38.8], 5, 0, 0.1], ['z drogi w bramę', [-131.75, 38], [-131.75, 58], 5, 0.15, 0.5],
];
export const PROBY = [
  ['belka HEB', [-75, 34.5], [-66, 34.5], 0.45, 1], ['krawędź szalunku', [-76.8, 42.2], [-73.8, 42.2], 0.8, -1], ['rury betonowe', [-98, 34.5], [-88, 34.5], 0.52, 1], ['pręty przy bramie', [-93.5, 47.3], [-85.5, 47.3], 0.3, -1],
  ['stos trzech płyt', [-115, 36], [-109, 36], 0.45, 1], ['pręty przy placu', [-61, 19.4], [-61, 27.4], 0.3, -1], ['stos płyt od placu', [-55.6, 21.5], [-55.6, 26.5], 0.3, 1],
  ['ścianka stanu zero', [-105, -36.35], [-93, -36.35], 0.5, 1], ['dźwigar przy szalunku', [-116.5, 43.24], [-107.5, 43.24], 0.42, -1], ['belka przy rampie', [-78.7, -37.15], [-69.7, -37.15], 0.45, 1], ['pręty przy Muzeum', [-135.5, -36.25], [-127.5, -36.25], 0.3, 1], ['prefabrykat przy cegłach', [-57.35, 26.5], [-57.35, 31.5], 0.42, -1],
  ['rura stalowa', [-61.48, -18], [-61.48, -10], 0.34, -1], ['dźwigar przy placu', [-54.76, -0.9], [-54.76, 8.1], 0.42, 1], ['belka przy parkanie', [-51.25, -11.5], [-51.25, -2.5], 0.45, 1], ['kręgi przy parkanie', [-51.15, -21.1], [-51.15, -15.7], 0.62, 1], ['kręgi od północy', [-139.65, -10.7], [-139.65, -5.3], 0.62, -1],
  ['prefabrykat na stropie', [-74.1, -11.65], [-69.1, -11.65], 0.42, -1], ['prefabrykat przy wykopie', [-133.15, 25], [-133.15, 30], 0.42, -1], ['attyka na stropie', [-73.1, -8.07], [-81.3, -8.07], 0.45, 1], ['belka na kładce', [-84, -14], [-84, -5], 1.2, 1, 0.9],
];

// ---------- rzeczy, które tylko stoją: co, u, v, obrót, [bryły] ----------
const kostka = (a, b, h, y0 = 0) => [-a, a, -b, b, h, y0];
export const GRUZ = [[-104.5, 49.4, 5.4, 2.3, 1.5, true], [-99.9, 49.8, 2.6, 1.5, 1, false], [-111.2, 49.6, 5, 2.2, 1.4, true], [-56.5, -24.2, 5.4, 2.3, 1.5, false]]; // kontenery na gruz: u, v, długość, szerokość, wysokość, czy pełny
// Szalunki słupów i pęki prętów na stropach, z dala od linii przejazdu; worki z piaskiem i bębny z kablem.
export const SLUPY = [[-80.4, -21.9], [-74, -21.9], [-67.4, -21.9], [-67.2, -7.6], [-125.8, 16.9]], STARTERY = [[-77.2, -21.9], [-67.2, -14.8], [-114.4, 29.6]];
export const WORKI = [[-129.6, -31], [-129.7, -32.2], [-130.8, -31.4], [-142, -13.4], [-142.1, -14.6]], BEBNY = [[-110.3, -33.3, 0], [-108.5, -33.1, 12]];
export const CEGLY = rzad(3, (i) => [[-59.7 + i * 1.25, 34.3]]), BLOCZKI = rzad(8, (i) => [[-136 + (i % 4) * 1.25, -8.6 + (i >> 2) * 1.15]]);
export const RZECZY = [
  wlasny('koparka', -58.6, 46.4, 158, { bryly: [[-2.45, 1.95, -1.4, 1.4, 2.8], [6.5, 8.05, -0.62, 0.52, 1.8], [5.9, 7, -0.25, 0.15, 5, 2]] }),
  wlasny('magazyn', -138, 20, 0, { bryly: [kostka(3, 1.2, 2.6)] }), wlasny('biuro', -122, 45.4, 0, { bryly: [kostka(3.03, 1.23, 2.55), [-0.5, 0.7, 1.2, 1.8, 0.2]] }),
  ...GRUZ.map(([u, v, l, s, h]) => wlasny('gruz', u, v, 0, { bryly: [kostka(l / 2, s / 2 + 0.07, h)] })),
  ...CEGLY.map(([u, v]) => wlasny('cegly', u, v, 0, { bryly: [kostka(0.6, 0.45, 0.83)] })), ...BLOCZKI.map(([u, v], i) => wlasny('bloczki', u, v, 0, { bryly: [kostka(0.6, 0.42, i % 3 ? 1.32 : 1.08)] })),
  wlasny('deski', -134, 0, 0, { bryly: [kostka(2.4, 0.78, 0.95)] }),
  ...SLUPY.map(([u, v]) => wlasny('szalunekSlupa', u, v, 0, { bryly: [kostka(0.4, 0.4, 2.6)] })), ...STARTERY.map(([u, v]) => wlasny('startery', u, v, 0, { bryly: [kostka(0.3, 0.3, 1.6)] })),
  wlasny('zsyp', -56.5, -21.2, 0, { bryly: [kostka(1.25, 0.65, 4.2)] }), ...WORKI.map(([u, v], i) => wlasny('bigbag', u, v, i * 41, { bryly: [kostka(0.46, 0.46, 1.16)] })), ...BEBNY.map(([u, v, rot]) => wlasny('beben', u, v, rot, { bryly: [kostka(0.62, 0.42, 1.24)] })),
  ...[[KLADKA.v - KL - 4.6, 1], [KLADKA.v + KL + 4.6, -1]].map(([v, k]) => wlasny('znakKladki', KLADKA.u + k * 2.55, v, k > 0 ? 180 : 0, { bryly: [kostka(0.62, 0.05, 2.2)] })),
  // Gotowe modele: beczki i opony przy koparce, zapory za bramą, drabina na stropie, rozdzielnia przy żurawiu. `pietra` = wysokości sztuk stojących jedna na drugiej.
  ...[[-69.6, 49.7], [-68.9, 50.2], [-68.8, 49.4]].map(([u, v], i) => wlasny('beczka', u, v, i * 67, { bryly: [kostka(0.27, 0.27, 0.93)] })), wlasny('opona', -71.5, 49.9, 15, { pietra: [0, 0.172, 0.344], bryly: [kostka(0.26, 0.26, 0.52)] }), wlasny('opona', -72.2, 49.5, 70, { bryly: [kostka(0.26, 0.26, 0.17)] }),
  ...[[-127.2, 49.6, 0], [-125.4, 49.65, 2], [-123.6, 49.5, -4]].map(([u, v, rot]) => wlasny('zapora', u, v, rot, { bryly: [kostka(0.78, 0.2, 1.11)] })), wlasny('drabina', -78.8, -22.1, 25, { bryly: [kostka(0.42, 0.25, 1.33)] }), wlasny('rozdzielnia', -55.8, 17.3, -90, { bryly: [kostka(0.34, 0.12, 1.55)] }),
  ...[[118, -98.5], [92, -168]].map((p) => wlasny('fundament', ...zBudowy(...p), 0, {})),
  // Skrzydła i słupy bramy, słupy pozostałych wejść, dwa odsunięte przęsła ustawione jak lejek i pachołki.
  ...WEJSCIA.map((q) => { const { a, b, szer } = otwor(q), [u, v] = zBudowy((a[0] + b[0]) / 2, (a[1] + b[1]) / 2), [s, t] = zBudowy(...a), l = szer / 2 - (q.id === 'przejscie' ? 0.02 : 0.05), brama = q.id === 'brama'; return wlasny('slupy', u, v, (Math.atan2(v - t, u - s) * 180) / Math.PI, { bryly: [-1, 1].flatMap((k) => { const x = k * (brama ? 2.9 : l); return [[x - 0.06, x + 0.06, -0.06, 0.06, 2.5], ...(brama ? [[x - 0.04, x + 0.04, 0.1, 2.95, 2.05]] : [])]; }) }); }),
  ...[-1, 1].map((k) => { const { a, b } = otwor(WEJSCIA[1]), p = zBudowy(...(k < 0 ? a : b)), q = zBudowy(...a), r = zBudowy(...b), kat = Math.atan2(r[1] - q[1], r[0] - q[0]) + Math.PI / 2 - k * 0.24, L = 1.16; return wlasny('odsuniete', p[0] + Math.cos(kat) * (L + 0.15), p[1] + Math.sin(kat) * (L + 0.15), (kat * 180) / Math.PI, { L, lico: k, bryly: [[-L, L, -0.06, 0.06, 2.3]] }); }),
  ...[[-46.9, 11.1], [-47.9, 17.2], [-128.4, 53.0], [-135.2, 52.9], [-84.1, -42.6], [-79.4, -42.6], [-51.6, 19.2], [-85.2, 46.4], [-71.2, 33.6]].map(([u, v], i) => wlasny('pacholek', u, v, i * 37)),
];

export const budowaCzesci = () => [...PRZESZKODY, ...RZECZY];

// ---------- kolizje i krawędzie ----------
const KAT = Math.PI / 180;
export function budowaSolids() {
  const out = [], sciana = (id, a, b, h, g) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = [((b[1] - a[1]) / L) * g, (-(b[0] - a[0]) / L) * g]; out.push({ id, y0: 0, y1: h, rings: [[[a[0] + n[0], a[1] + n[1]], [b[0] + n[0], b[1] + n[1]], [b[0] - n[0], b[1] - n[1]], [a[0] - n[0], a[1] - n[1]]]] }); };
  SITE.forEach((_, i) => { const { a, d, H } = przesla(i); for (const [m, k] of stojace(i)) sciana('ogrodzenie budowy', [a[0] + d[0] * m, a[1] + d[1] * m], [a[0] + d[0] * k, a[1] + d[1] * k], H, 0.09); });
  SITE.forEach((_, i) => { const { a, d, M, n, kind } = przesla(i); if (kind === 'k') for (let k = 0; k < n; k++) if (!otwarte(i, k) && !otwarte(i, k - 1)) { const N = [-d[1], d[0]], p = (m, q) => [a[0] + d[0] * (k * M + m) + N[0] * q, a[1] + d[1] * (k * M + m) + N[1] * q]; out.push({ id: 'mebel budowy', y0: 0, y1: 0.32, rings: [[p(-0.21, 0.81), p(0.21, 0.81), p(0.21, 1.43), p(-0.21, 1.43)]] }); } }); // betonowe stopy zastrzałów parkanu
  // Wykop: bariera do pasa albo attyka, a tuż za nią niewidzialna ściana, bo z przeszkody dałoby się przeskoczyć na dno, które jest tylko narysowane. Wysokość liczy się od miejsca, z którego da się wspiąć: 1,45 m chwytu i 0,35 m kroku (player/wspinaczka.js).
  const w2 = (p) => naBudowe(...p), K = KLADKA; for (const [a, b] of BARIERY) sciana('ogrodzenie wykopu', w2(a), w2(b), 2.4, 0.05);
  for (const { a, b, n, strop } of BRZEGI) { const o = strop ? -0.13 : 0.25, L = Math.hypot(b[0] - a[0], b[1] - a[1]), d = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], e = strop ? 0.13 : 0.25, P = (p, k) => w2([p[0] + n[0] * o + d[0] * k * e, p[1] + n[1] * o + d[1] * k * e]); sciana('krawędź wykopu', P(a, -1), P(b, 1), 2.4, 0.05); }
  for (const [a, b, h] of [[[-127.7, 7.5], [-127.7, 15.4], 3.4], ...[-1, 1].flatMap((s) => [31.7, pv(1) + 0.13].map((v) => [[K.u + s * K.okno, v], [K.u + s * (K.okno + 3.6), v], 2.95]))]) sciana('krawędź wykopu', w2(a), w2(b), h, 0.05); // wyżej przy fundamencie żurawia i podjazdach kładki
  for (const s of [-1, 1]) sciana('krawędź wykopu', w2([K.u + s * K.okno, pv(1) - 0.3]), w2([K.u + s * K.okno, 31.7]), 3.1, 0.04);
  for (const [id, lista] of [['budowa', PRZESZKODY], ['mebel budowy', RZECZY]]) for (const part of lista) for (const o of obrysy({ parts: [part] })) out.push({ id, y0: o.y0 ?? 0, y1: o.h, rings: [o.q.map(([u, v]) => naBudowe(u, v))], ...(o.pole ? { ramp: (x, z) => o.pole(...zBudowy(x, z)) } : o.stopien ? { stairs: true } : {}) });
  return out;
}
const naCzesci = (p) => { const c = Math.cos(p.rot * KAT), s = Math.sin(p.rot * KAT); return (x, z) => naBudowe(p.u + x * c - z * s, p.v + x * s + z * c); };
export const budowaKrawedzie = () => PRZESZKODY.flatMap((p) => p.linie.map(([a, b]) => { const f = naCzesci(p), q = f(a[0], a[1]), r = f(b[0], b[1]); return { place: 'budowa teatru', ax: q[0], az: q[1], bx: r[0], bz: r[1], y: p.y + a[2], y2: p.y + b[2], rail: true, stair: true }; }));

// Teren budowy omijają piesi: gęsto przy wejściach i rampie od Muzeum, rzadziej w środku.
export function budowaOmijaj() {
  const out = []; for (const q of WEJSCIA) { const { a, b, szer } = otwor(q), n = Math.ceil(szer / 1.2); for (let i = 0; i <= n; i++) out.push([a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n, 0.9]); }
  for (let v = -44.4; v < -40; v += 1) for (const u of [-82.7, -80.8]) out.push([...naBudowe(u, v), 0.95]);
  for (let u = -134; u < -50; u += 4) for (let v = -36; v < 49; v += 4) out.push([...naBudowe(u, v), 2.6]); return out;
}
