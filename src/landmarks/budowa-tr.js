// Budowa teatru na placu Centralnym od środka: trzy wejścia w parkanie i przeszkody do jazdy. Jeden opis dla kolizji, krawędzi do ślizgu, rysunku i testu; bez three.js.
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
export const WEJSCIA = [{ id: 'brama', i: 2, od: 33, do: 36, wolne: 11 }, { id: 'przejscie', i: 22, od: 2, do: 4, wolne: 5.5 }, { id: 'rampa', i: 16, od: 27, do: 29, wolne: 8 }];
export const otwarte = (i, k) => WEJSCIA.some((q) => q.i === i && k >= q.od && k < q.do);
// Stojące kawałki odcinka [od, do] w metrach od jego początku.
export const stojace = (i) => { const { n, M } = przesla(i), o = []; for (let k = 0; k < n; k++) if (!otwarte(i, k)) { const q = o.at(-1); if (q && Math.abs(q[1] - k * M) < 1e-6) q[1] = (k + 1) * M; else o.push([k * M, (k + 1) * M]); } return o; };
// Końce otworu w świecie i w osiach budowy.
export const otwor = (q) => { const { a, d, M } = przesla(q.i), p = (k) => [a[0] + d[0] * k * M, a[1] + d[1] * k * M]; return { a: p(q.od), b: p(q.do), szer: (q.do - q.od) * M }; };

// ---------- wykop ----------
export const WYKOP = { u: [-127, -66], v: [-23, 31] };

// Droga z płyt: brama od Pałacu, pas wzdłuż wykopu, dojście od placu [u0, u1, v0, v1].
export const DROGA = [[-133.6, -130.4, 33.7, 56.2], [-130.4, -57, 36.9, 40.1]];

// ---------- przeszkody ----------
// Powierzchnia z profilu [[x, wysokość], …] o połowie szerokości `z`: najazdy, podjazdy i płyty, po których się jedzie.
const tor = (p, z, o = {}) => ({ u0: p[0][0], u1: p.at(-1)[0], v0: -z, v1: z, h: Math.max(...p.map((q) => q[1])), f: (x) => profil(p, x), profil: p, ...o });
export const P = { // wymiary wspólne z rysunkiem
  plyty: { L: 2.5, W: 1.5, g: 0.15, n: 2, najazd: 2 }, plyty3: { L: 3, W: 1.5, g: 0.15, n: 3, najazd: 2.6 }, heb: { L: 4.5, w: 0.15, h: 0.45 }, rury: { L: 1.25, n: 4, r: 0.26, h: 0.52 },
  szalunek: { p: [[-4.3, 0], [-1.5, 0.8], [1.5, 0.8], [4.3, 0]], z: 1.8 }, prety: { L: 4, w: 0.35, h: 0.3 },
  wjazd: { p: [[-3.9, 0], [-3, 0.15], [3, 0.15], [3.9, 0]], z: 1.6 }, rampa: { p: [[-5, 0], [-1.6, 0.7], [1.2, 0.7], [4.6, 0]], z: 1.6 },
};
const stos = (co, u, v, rot, q, konce = [-1, 1]) => { const h = q.g * q.n, b = q.L + q.najazd, z = q.W - 0.3; return wlasny(co, u, v, rot, { q, konce, bryly: [[-q.L, q.L, -q.W, q.W, h]], pola: konce.map((k) => tor(k < 0 ? [[-b, 0], [-q.L, h]] : [[q.L, h], [b, 0]], z)) }); };
export const PRZESZKODY = [
  // Od placu do bramy przy Pałacu.
  stos('stosPlyt', -54.1, 24, 90, P.plyty),
  wlasny('belkaHeb', -70.5, 34.5, 0, { bryly: [[-P.heb.L, P.heb.L, -P.heb.w, P.heb.w, P.heb.h]] }),
  wlasny('szalunekPodest', -75.3, 44, 0, { pola: [tor(P.szalunek.p, P.szalunek.z)], linie: [-1, 1].map((s) => [[-1.5, s * P.szalunek.z, 0.8], [1.5, s * P.szalunek.z, 0.8]]) }),
  wlasny('ruryBetonowe', -93, 34.5, 0, { bryly: [[-5, 5, -0.2, 0.2, P.rury.h - 0.02]], linie: [[[-5, 0, P.rury.h], [5, 0, P.rury.h]]] }),
  wlasny('prety', -89.5, 47.6, 0, { bryly: [[-P.prety.L, P.prety.L, -P.prety.w, P.prety.w, P.prety.h]] }),
  stos('stosPlyt', -112, 34.5, 0, P.plyty3, [1]),
  wlasny('prety', -61.4, 23.4, 90, { bryly: [[-P.prety.L, P.prety.L, -P.prety.w, P.prety.w, P.prety.h]] }),
  // Wejścia.
  wlasny('wjazd', -131.75, 47.3, 90, { pola: [tor(P.wjazd.p, P.wjazd.z)] }),
  wlasny('rampaWejscia', -81.78, -39.6, 90, { pola: [tor(P.rampa.p, P.rampa.z)] }),
];

// Do testu (scripts/budowa-test.mjs), w osiach budowy. Przejazd: skąd, dokąd, prędkość, wysokość co najmniej i mniej niż. Wskok: początek, koniec, wysokość, strona najazdu (1 = na prawo).
export const PRZEJAZDY = [
  ['stos płyt od placu', [-54.1, 15.5], [-54.1, 32], 4.5, 0.3, 0.9], ['szalunek w stronę bramy', [-68.5, 44], [-82.5, 44], 5, 0.8, 1.5], ['szalunek w stronę placu', [-82.5, 44], [-68, 44], 5, 0.8, 1.5],
  ['trzy warstwy płyt', [-103, 34.5], [-118, 34.5], 5, 0.45, 1.1], ['droga wzdłuż wykopu', [-62, 38.8], [-128, 38.8], 5, 0, 0.1], ['z drogi w bramę', [-131.75, 38], [-131.75, 58], 5, 0.15, 0.5],
];
export const PROBY = [
  ['belka HEB', [-75, 34.5], [-66, 34.5], 0.45, 1], ['krawędź szalunku', [-76.8, 42.2], [-73.8, 42.2], 0.8, -1], ['rury betonowe', [-98, 34.5], [-88, 34.5], 0.52, 1], ['pręty przy bramie', [-93.5, 47.3], [-85.5, 47.3], 0.3, -1],
  ['stos trzech płyt', [-115, 36], [-109, 36], 0.45, 1], ['pręty przy placu', [-61, 19.4], [-61, 27.4], 0.3, -1], ['stos płyt od placu', [-55.6, 21.5], [-55.6, 26.5], 0.3, 1],
];

// ---------- rzeczy, które tylko stoją: co, u, v, obrót, [bryły] ----------
const kostka = (a, b, h, y0 = 0) => [-a, a, -b, b, h, y0];
export const GRUZ = [[-104.5, 49.4, 5.4, 2.3, 1.5, true], [-99.9, 49.8, 2.6, 1.5, 1, false], [-111.2, 49.6, 5, 2.2, 1.4, true], [-60, -6, 5.4, 2.3, 1.5, false]]; // kontenery na gruz: u, v, długość, szerokość, wysokość, czy pełny
export const CEGLY = rzad(3, (i) => [[-59.7 + i * 1.25, 33]]), BLOCZKI = rzad(8, (i) => [[-135 + (i % 4) * 1.4, -8.6 + (i >> 2) * 1.15]]);
export const RZECZY = [
  wlasny('koparka', -58.6, 46.4, 158, { bryly: [[-2.45, 1.95, -1.4, 1.4, 2.8], [6.5, 8.05, -0.62, 0.52, 1.8], [5.9, 7, -0.25, 0.15, 5, 2]] }),
  wlasny('magazyn', -138, 20, 0, { bryly: [kostka(3, 1.2, 2.6)] }), wlasny('biuro', -122, 45.4, 0, { bryly: [kostka(3.03, 1.23, 2.55), [-0.5, 0.7, 1.2, 1.8, 0.2]] }),
  ...GRUZ.map(([u, v, l, s, h]) => wlasny('gruz', u, v, 0, { bryly: [kostka(l / 2, s / 2 + 0.07, h)] })),
  ...CEGLY.map(([u, v]) => wlasny('cegly', u, v, 0, { bryly: [kostka(0.6, 0.45, 0.83)] })), ...BLOCZKI.map(([u, v], i) => wlasny('bloczki', u, v, 0, { bryly: [kostka(0.6, 0.42, i % 3 ? 1.32 : 1.08)] })),
  wlasny('deski', -134, 0, 0, { bryly: [kostka(2.4, 0.78, 0.95)] }),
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
  // Wykop: bariera do pasa, a tuż za nią niewidzialna ściana, bo z przeszkody dałoby się przeskoczyć na dno, które jest tylko narysowane.
  const { u: [u0, u1], v: [v0, v1] } = WYKOP, okolo = (o, h, g, id) => { const R = [[u0 - o, v0 - o], [u1 + o, v0 - o], [u1 + o, v1 + o], [u0 - o, v1 + o]].map(([u, v]) => naBudowe(u, v)); R.forEach((p, i) => sciana(id, p, R[(i + 1) % 4], h, g)); };
  okolo(0.7, 1.12, 0.04, 'ogrodzenie wykopu'); okolo(0.25, 4, 0.05, 'krawędź wykopu');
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
