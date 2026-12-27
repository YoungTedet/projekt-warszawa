// Remont Sali Kongresowej z bliska: rząd kontenerów na parkingu od Emilii Plater oraz płot z planszami i materiały przy tarasie.
// Miejsca i wymiary: landmarks/kongresowa.js. Kontenery składa ten sam kod co przy budowie teatru (budowa.js), nadruki są w druk-miasta.js.
import * as THREE from 'three';
import { paint, turned } from '../../world/parts.js';
import { mat } from '../../world/przedmioty.js';
import { FRAME, HOARDING } from '../palac-kultury.js';
import { BLOK, RZAD, PLAC } from '../kongresowa.js';
import { Zestaw, klocek, deska, krazek, rura, M, X, Y, Z, minus } from './druk-miasta.js';
import { los, tablica, wycinek, falista, magazyn, kontener, prosty, galeria, prostaGaleria, skos, paleta, ZOLTY, BLACHA } from './budowa.js';

const { PI } = Math, C = Math.cos((FRAME.angle * PI) / 180), D = Math.sin((FRAME.angle * PI) / 180), swiat = (u, v) => [FRAME.x + u * C - v * D, FRAME.z + u * D + v * C];
const LAS = mat('lakier', '#1d4f3c'), ZIELEN = mat('lakier', '#2c6a50'), BIEL = mat('lakier', '#d9dad6'), NIEBO = mat('lakier', '#1f5fa8'), KREM = mat('lakier', '#d8d1bb'), KREM2 = mat('lakier', '#b3ab93'), STARY = mat('lakier', '#c4b68b'), STARY2 = mat('lakier', '#998c66'), RDZAWY = mat('lakier', '#7c4427'), RDZAWY2 = mat('lakier', '#5e321d'), RDZA = mat('rdza', '#6b3d27');
const BETON = mat('beton', '#a39d92'), DREWNO = mat('drewno', '#b58a52'), SKLEJKA = mat('sklejka', '#b8935f'), GIPS = mat('tynk', '#ece8dd'), TURKUS = mat('plastik', '#177e89'), TURKUS2 = mat('plastik', '#11636c'), MLECZNY = mat('plastik', '#dfe5e1'), PLOTNO = mat('plotno', '#d9d6ca'), POMARANCZ = mat('plastik', '#b5561f'), SZARY = mat('plastik', '#7b8083');

// ---------- kontenery ----------
const FRONTY = {
  '0,0': { okna: [[1.3, 1.42, 1.5, 0.95, { krata: true, zaluzja: 0.4 }]], drzwi: [[-1.3, {}]], znak: [0.05, 1.5, 'pracownia'] },
  '0,1': { okna: [[-1.55, 1.42, 1.3, 0.95, { krata: true, roleta: 0.3 }]], drzwi: [[0.95, { szyba: false, c: NIEBO }]], znak: [0.05, 1.5, 'susza'], kratka: [2.2, 2.05] },
  '1,0': { okna: [[1.0, 1.42, 1.9, 0.95, { zaluzja: 0.6 }]], drzwi: [[-1.0, {}]], znak: [-1.95, 1.5, 'narada'] },
  '1,1': { okna: [[-1.0, 1.42, 1.6, 0.95, { roleta: 0.2 }]], drzwi: [[1.6, {}]], klima: [0.45, 1.95] },
};
const TYLY = {
  '0,0': { okna: [[1.4, 1.86, 0.66, 0.42, { krata: true }]], klima: [-1.6, 1.5] }, '0,1': { okna: [[-1.4, 1.86, 0.66, 0.42, { krata: true }]], kratka: [1.7, 2.0] },
  '1,0': { okna: [[-1.3, 1.45, 1.3, 0.9, { zaluzja: 0.5 }]] }, '1,1': { okna: [[1.2, 1.45, 1.3, 0.9, { roleta: 0.45 }]] },
};
const rdzawe = (d, l, w, h, sila) => { for (const [s, r] of [[1, X], [-1, minus(X)]]) for (let i = 0; i < sila; i++) d.add([s * ((i + 0.5) / sila - 0.5) * (l - 0.4) + (los(i * 7 + sila + s) - 0.5) * 0.4, h - 0.13 - 0.45, s * (w / 2 - 0.097)], r, Y, 1.0 + los(i + sila) * 0.7, 0.95, 'zacieki'); for (const s of [-1, 1]) d.add([s * (l / 2 - 0.097), h - 0.6, 0.2 * s], [0, 0, -s], Y, 1.5, 0.95, 'zacieki'); };

function blok(S, F, kat) {
  const K = BLOK, [x0, z0] = swiat(K.u, K.v), a = (kat * PI) / 180, na = (x) => [x0 + x * Math.cos(a), z0 + x * Math.sin(a)];
  for (let f = 0; f < 2; f++) for (let i = 0; i < K.n; i++) {
    const x = ((K.n - 1) / 2 - i) * K.krok, y = f * K.pietro, k = `${f},${i}`;
    kontener((obrot, fn) => S.dodaj(...na(x), kat + obrot, fn, y), K, { front: FRONTY[k], tyl: TYLY[k], f, z: [i * 4 + f + 3, i * 6 + f + 1], prawy: i === 0 && (f ? { okna: [[0, 1.45, 0.9, 0.9, { zaluzja: 0.3, slupek: false }]] } : { znak: [0, 1.5, 'teren', 0.75, 0.494] }), lewy: i === K.n - 1 && (f ? { klima: [0.3, 1.5] } : { kratka: [0.6, 2.05] }) });
    F.dodaj(...na(x), kat, (G) => prosty(G, K, 0, 0, FRONTY[k], TYLY[k], mat('lakier', '#c3c7c5')), y);
  }
  S.dodaj(x0, z0, kat, (G, d) => galeria(G, d, K)); F.dodaj(x0, z0, kat, (G) => prostaGaleria(G, K));
  // Baner firmy na tylnej ścianie piętra, naciągnięty linką przez oczka; widać go z ulicy.
  const w = 3.5, h = 1.64, y = K.pietro + 1.36, zb = K.w / 2 - 0.02;
  S.dodaj(x0, z0, kat + 180, (G, d) => { G.push(klocek(w + 0.04, h + 0.04, 0.012, 0, y, zb, PLOTNO, 0.004, 1)); d.add([0, y, zb + 0.0075], X, Y, w, h, 'konserwacja'); for (const s of [-1, 1]) for (let i = 0; i < 5; i++) { const x = (i / 4 - 0.5) * (w - 0.12); G.push(rura([[x, y + s * (h / 2 - 0.03), zb + 0.012], [x + (i % 2 ? 0.05 : -0.05), y + s * (h / 2 + 0.13), zb - 0.05]], 0.006, M.czarny, 0, 5)); } for (const q of [-1, 1]) d.add([q * 2.2, y - 0.4, K.w / 2 - 0.093], X, Y, 0.9, 0.9, 'zacieki'); });
  F.dodaj(x0, z0, kat + 180, (G) => G.push(deska(w, h, 0.03, 0, y, zb, LAS)));
}

// ---------- rzeczy z rzędu i z placu; front w +z ----------
const RZECZ = {
  magazyn(G, d, i, a, b, h) { const l = a * 2, w = b * 2; magazyn(G, d, l, w, h, RDZAWY, RDZAWY, RDZAWY2, 'sklad'); G.push(klocek(1.1, 0.62, 0.006, -0.9, 0.62, b - 0.077, mat('lakier', '#8a6a55'), 0.002, 1)); for (const s of [-1, 1]) for (let q = 0; q < 4; q++) d.add([(q - 1.5) * 1.45, h - 0.7, s * (b - 0.0775)], s > 0 ? X : minus(X), Y, 1.3, 1.1, 'zacieki'); d.add([-a + 0.074, h - 0.7, 0], Z, Y, 2.0, 1.1, 'zacieki'); },
  toaleta(G, d, i) {
    G.push(klocek(1.12, 0.13, 1.12, 0, 0.1, 0, M.czarny, 0.02, 1)); for (const s of [-1, 1]) G.push(klocek(0.14, 0.07, 1.14, s * 0.36, 0.035, 0, M.czarny, 0.01, 1));
    for (const x of [-1, 1]) { for (const z of [-1, 1]) G.push(klocek(0.09, 1.95, 0.09, x * 0.5, 1.13, z * 0.5, TURKUS2, 0.02, 2)); G.push(deska(0.03, 1.86, 0.94, x * 0.5, 1.1, 0, TURKUS)); for (let q = 0; q < 5; q++) G.push(klocek(0.03, 1.4, 0.07, x * 0.515, 0.98, -0.34 + q * 0.17, TURKUS, 0.01, 1)); for (let q = 0; q < 3; q++) G.push(deska(0.012, 0.022, 0.6, x * 0.518, 1.86 + q * 0.055, 0, M.szpara)); }
    G.push(deska(0.94, 1.86, 0.03, 0, 1.1, -0.5, TURKUS)); for (let q = 0; q < 5; q++) G.push(klocek(0.07, 1.4, 0.03, -0.34 + q * 0.17, 0.98, -0.515, TURKUS, 0.01, 1));
    // Drzwi w ramie, zawiasy, klamka i wskaźnik „wolne”.
    G.push(klocek(0.92, 0.09, 0.08, 0, 2.05, 0.5, TURKUS2, 0.015, 1), klocek(0.78, 1.8, 0.045, 0, 1.09, 0.515, MLECZNY, 0.015, 1)); for (const y of [0.42, 0.84]) G.push(klocek(0.6, 0.32, 0.02, 0, y, 0.538, MLECZNY, 0.008, 1)); for (const y of [0.4, 1.1, 1.8]) G.push(rura([[-0.41, y - 0.07, 0.54], [-0.41, y + 0.07, 0.54]], 0.014, M.stal, 0, 8));
    G.push(klocek(0.06, 0.18, 0.03, 0.31, 1.13, 0.55, M.czarny, 0.01, 1), krazek(0.032, 0.012, 0.31, 1.3, 0.538, mat('plastik', i % 2 ? '#c1121c' : '#2f9a4a'), 'z', 14)); d.add([-0.02, 1.52, 0.5385], X, Y, 0.48, 0.36, 'tojka'); d.add([0, 0.36, 0.5492], X, Y, 0.6, 0.4, 'brud');
    // Mleczny dach w kopertę i kominek wentylacji.
    G.push(klocek(1.16, 0.05, 1.16, 0, 2.12, 0, TURKUS2, 0.015, 1), paint(new THREE.CylinderGeometry(0.34, 0.79, 0.19, 4, 1).rotateY(PI / 4).translate(0, 2.235, 0), ...MLECZNY)); G.push(rura([[-0.4, 0.3, -0.56], [-0.4, 2.42, -0.56]], 0.045, SZARY, 0, 12), krazek(0.075, 0.05, -0.4, 2.42, -0.56, SZARY, 'y', 14)); d.add([0, 0.5, -0.531], minus(X), Y, 0.9, 0.6, 'brud');
  },
  // Paletopojemnik 1000 l: butla w stalowej klatce, zakrętka i zawór.
  zbiornik(G, d, i) {
    for (const z of [-0.42, 0, 0.42]) G.push(klocek(1.18, 0.05, 0.1, 0, 0.025, z, M.ocynk, 0.008, 1)); for (const x of [-0.52, 0, 0.52]) for (const z of [-0.42, 0, 0.42]) G.push(klocek(0.12, 0.08, 0.1, x, 0.09, z, M.czarny, 0.01, 1)); G.push(klocek(1.2, 0.03, 1.0, 0, 0.145, 0, M.ocynk, 0.006, 1));
    const woda = 0.42 + 0.24 * (i % 2); G.push(klocek(1.13, 0.94, 0.93, 0, 0.64, 0, MLECZNY, 0.07, 3), klocek(1.134, woda, 0.934, 0, 0.18 + woda / 2, 0, mat('plastik', '#a9bcbb'), 0.06, 2), krazek(0.115, 0.05, 0, 1.11, 0, M.czarny, 'y', 20)); for (let q = 0; q < 6; q++) G.push(klocek(0.03, 0.02, 0.03, Math.sin(q) * 0.09, 1.165, Math.cos(q) * 0.09, M.czarny, 0.005, 1));
    for (const y of [0.17, 0.4, 0.64, 0.88, 1.1]) { for (const s of [-1, 1]) G.push(deska(1.18, 0.022, 0.018, 0, y, s * 0.49, M.ocynk), deska(0.018, 0.022, 0.98, s * 0.59, y, 0, M.ocynk)); } for (const s of [-1, 1]) { for (let q = 0; q < 7; q++) G.push(deska(0.02, 0.96, 0.018, -0.57 + q * 0.19, 0.64, s * 0.498, M.ocynk)); for (let q = 0; q < 5; q++) G.push(deska(0.018, 0.96, 0.02, s * 0.598, 0.64, -0.4 + q * 0.2, M.ocynk)); }
    G.push(rura([[0, 0.24, 0.44], [0, 0.24, 0.6]], 0.035, M.czarny, 0, 10), krazek(0.05, 0.03, 0, 0.24, 0.58, M.czarny, 'z', 14), klocek(0.03, 0.12, 0.02, 0, 0.32, 0.56, mat('plastik', '#c1121c'), 0.006, 1), klocek(0.52, 0.2, 0.006, 0.02, 0.78, 0.511, M.jasna, 0.002, 1)); d.add([0.02, 0.78, 0.5145], X, Y, 0.5, 0.175, 'woda'); d.add([0, 0.36, 0.512], X, Y, 1.0, 0.36, 'brud');
    if (i % 2) G.push(rura([[0, 0.24, 0.6], [0.05, 0.06, 0.78], [0.55, 0.03, 0.95], [1.3, 0.03, 0.8], [2.4, 0.03, 0.98]], 0.018, mat('guma', '#2c6a50'), 0.12, 8));
  },
  rozdzielnica(G, d) {
    for (const s of [-1, 1]) G.push(klocek(0.05, 0.66, 0.05, s * 0.38, 0.33, 0, M.ciemny, 0.006, 1), klocek(0.08, 0.04, 0.44, s * 0.38, 0.02, 0, M.ciemny, 0.008, 1)); G.push(klocek(0.88, 0.92, 0.34, 0, 1.1, 0, ZOLTY, 0.018, 1), klocek(0.96, 0.04, 0.46, 0, 1.585, 0.02, ZOLTY, 0.01, 1), klocek(0.5, 0.8, 0.02, -0.15, 1.12, 0.178, ZOLTY, 0.008, 1), klocek(0.04, 0.1, 0.02, 0.06, 1.12, 0.195, M.czarny, 0.006, 1));
    d.add([-0.16, 1.2, 0.1885], X, Y, 0.26, 0.314, 'rozdzielnica'); d.add([-0.15, 0.86, 0.1886], X, Y, 0.48, 0.3, 'brud'); [['#c1121c', 1.42], ['#c1121c', 1.22], ['#0a4d9e', 1.02], ['#0a4d9e', 0.82]].forEach(([c, y], q) => { G.push(krazek(0.055, 0.06, 0.29, y, 0.17, mat('plastik', c), 'z', 14), klocek(0.1, 0.02, 0.05, 0.29, y + 0.06, 0.2, mat('plastik', c), 0.006, 1)); if (q !== 1) G.push(rura([[0.29, y, 0.23], [0.29, y - 0.05, 0.33], [0.33 + q * 0.03, 0.1, 0.32], [q ? -1.2 - q * 0.6 : 0.76, 0.025, q ? -0.28 - q * 0.02 : 0.1]], 0.014, M.czarny, 0.05, 7)); });
  },
  // Kobyłki z blatem i świeżo odlane rozety, listki i tralka, które schną przed pracownią.
  stol(G) {
    for (const s of [-1, 1]) { for (const z of [-1, 1]) skos(G, [s * 0.72 - 0.14, 0.02], [s * 0.72, 0.74], 0.05, 0.04, z * 0.24, DREWNO), skos(G, [s * 0.72 + 0.14, 0.02], [s * 0.72, 0.74], 0.05, 0.04, z * 0.24, DREWNO); G.push(klocek(0.07, 0.06, 0.62, s * 0.72, 0.735, 0, DREWNO, 0.008, 1)); } G.push(klocek(1.8, 0.03, 0.7, 0, 0.78, 0, SKLEJKA, 0.005, 1));
    [[-0.62, 0.02, 0.2], [-0.16, -0.12, 0.16], [0.2, 0.12, 0.13]].forEach(([x, z, r], n) => { G.push(krazek(r, 0.035, x, 0.795, z, GIPS, 'y', 24), krazek(r * 0.3, 0.075, x, 0.8, z, GIPS, 'y', 12)); const m = 8 + n; for (let q = 0; q < m; q++) { const t = (q / m) * 2 * PI; G.push(paint(new THREE.IcosahedronGeometry(1, 1).scale(r * 0.34, 0.022, r * 0.17).rotateY(-t).translate(x + Math.cos(t) * r * 0.62, 0.832, z + Math.sin(t) * r * 0.62), ...GIPS)); } });
    G.push(paint(turned([[0.07, 0], [0.07, 0.03], [0.045, 0.05], [0.075, 0.14], [0.085, 0.2], [0.05, 0.3], [0.032, 0.36], [0.05, 0.4], [0.065, 0.43], [0.065, 0.46], [0, 0.46]], 18).translate(0.62, 0.795, 0.02), ...GIPS), klocek(0.16, 0.14, 0.16, 0.42, 0.865, -0.18, mat('plastik', '#d8d4c8'), 0.03, 2));
  },
  // Płyty piaskowca na przekładkach, spięte taśmą.
  plyty(G, d, i) { paleta(G, i, 0, 0, 0, [0, 0, 0], DREWNO); for (let q = 0; q < 6; q++) { const x = (los(i * 5 + q) - 0.5) * 0.03, y = 0.165 + q * 0.075; G.push(klocek(1.12, 0.05, 0.74, x, y, (los(i * 9 + q) - 0.5) * 0.03, mat('kamien', ['#cdbd9b', '#c4b390', '#d3c5a6'][q % 3]), 0.005, 1)); if (q < 5) for (const u of [-0.38, 0.38]) G.push(deska(0.05, 0.025, 0.72, u, y + 0.0375, 0, DREWNO)); } for (const u of [-0.3, 0.3]) { for (const s of [-1, 1]) G.push(deska(0.016, 0.44, 0.004, u, 0.345, s * 0.392, M.czarny)); G.push(deska(0.016, 0.004, 0.78, u, 0.568, 0, M.czarny)); } },
  worki(G, d, i) {
    paleta(G, i, 0, 0, 0, [0, 0, 0], DREWNO); for (let y = 0; y < 5; y++) for (let q = 0; q < 4; q++) { const n = i * 31 + y * 7 + q; if (y === 4 && q === 1 + (i % 2)) continue; const x = (q % 2 ? 0.29 : -0.29) + (los(n) - 0.5) * 0.04, z = (q > 1 ? 0.195 : -0.195) + (los(n + 3) - 0.5) * 0.03, t = (los(n + 5) - 0.5) * 0.12, h = 0.18 + y * 0.108; G.push(paint(klocek(0.6, 0.125, 0.41, 0, 0, 0, mat('papier', '#d9d1bc'), 0.05, 2).rotateY(t).translate(x, h, z), ...mat('papier', ['#d9d1bc', '#d2c9b2', '#e0d9c6'][n % 3]))); const c = Math.cos(t), s = Math.sin(t); if (y === 4 || (y === 3 && q === 1 + (i % 2))) d.add([x, h + 0.0635, z], [0, 0, 1], [c, 0, -s], 0.3, 0.42, 'worek'); if (q > 1) d.add([x, h, z + 0.2065], X, Y, 0.4, 0.05, [1852, 2052, 124, 34]); }
  },
  cegly(G, d, i) { paleta(G, i, 4, 5, 5, [0.28, 0.14, 0.17], mat('cegla', '#8f4a33')); },
  // Worek na piasek: wybrzuszona płachta z fałdami, pasy przechodzą w uchwyty, wierzch otwarty.
  bigbag(G, d, i) {
    paleta(G, i, 0, 0, 0, [0, 0, 0], DREWNO); const n = 48, m = 12, P = [], I = [], kw = (t, k) => { const c = Math.cos(t), s = Math.sin(t), e = 0.36; return [Math.sign(c) * Math.abs(c) ** e * k, Math.sign(s) * Math.abs(s) ** e * k]; };
    for (let y = 0; y <= m; y++) for (let q = 0; q <= n; q++) { const v = y / m, t = (q / n) * 2 * PI, [x, z] = kw(t, 0.4 + 0.075 * Math.sin(Math.min(1, v * 1.12) * PI * 0.86 + 0.35) + (los(((q % n) * 7 + i) % 97) - 0.5) * 0.03 * (0.4 + v)); P.push(x, 0.14 + v * 0.86 + (v === 1 ? (los((q % n) * 3 + 5) - 0.5) * 0.05 : 0), z); }
    for (let y = 0; y < m; y++) for (let q = 0; q < n; q++) { const a = y * (n + 1) + q, b = a + n + 1; I.push(a, b, a + 1, a + 1, b, b + 1); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); G.push(paint(g, ...PLOTNO));
    const S = [0.03, 1.04, -0.02], J = []; for (let q = 0; q <= n; q++) { const o = ((m - 1) * (n + 1) + q) * 3; S.push(P[o] * 0.994, P[o + 1], P[o + 2] * 0.994); if (q) J.push(0, q + 1, q); } const p = new THREE.BufferGeometry(); p.setAttribute('position', new THREE.Float32BufferAttribute(S, 3)); p.setIndex(J); p.computeVertexNormals(); G.push(paint(p, ...mat('tynk', '#b9a47c')));
    for (const s of [-1, 1]) for (const t of [-1, 1]) { const b = (y, k = 0.492) => [s * 0.27, y, t * k]; G.push(rura([b(0.16, 0.45), b(0.5), b(0.95, 0.475), [s * 0.29, 1.12, t * 0.43], [s * 0.36, 1.18, t * 0.38], [s * 0.42, 1.1, t * 0.31], [s * 0.482, 0.95, t * 0.27], [s * 0.492, 0.5, t * 0.27], [s * 0.45, 0.16, t * 0.27]], 0.013, NIEBO, 0.04, 6)); }
    for (const [r, x, z] of [[X, 0, 0.497], [minus(X), 0, -0.497]]) { d.add([x, 0.58, z], r, Y, 0.38, 0.46, 'worek'); }
  },
  // Rury kanalizacyjne na podkładach, z kołkami po bokach; ciemne wloty.
  rury(G, d, i) {
    for (const x of [-1.0, 0, 1.0]) { G.push(klocek(0.09, 0.08, 0.98, x, 0.04, 0, DREWNO, 0.008, 1)); for (const s of [-1, 1]) G.push(klocek(0.06, 0.56, 0.05, x, 0.34, s * 0.46, DREWNO, 0.006, 1)); }
    [[5, 0.085, POMARANCZ], [4, 0.085, POMARANCZ], [5, 0.055, SZARY]].reduce((y, [n, r, c], w) => { for (let q = 0; q < n; q++) { const z = (q - (n - 1) / 2) * r * 2.04, o = (los(i * 13 + w * 5 + q) - 0.5) * 0.14, L = 1.42; G.push(rura([[-L + o, y + r, z], [L + o, y + r, z]], r, c, 0, 14)); for (const s of [-1, 1]) G.push(krazek(r * 0.84, 0.003, s * L + o, y + r, z, M.szpara, s > 0 ? 'x' : '-x', 14)); if (r > 0.06) G.push(rura([[L + o - 0.16, y + r, z], [L + o - 0.004, y + r, z]], r * 1.09, c, 0, 14)); } return y + r * 1.76; }, 0.08);
    for (const x of [-0.55, 0.6]) { G.push(deska(0.02, 0.006, 0.7, x, 0.505, 0, M.czarny)); }
  },
  // Bęben z kablem na klinach, oś wzdłuż x.
  beben(G, d) {
    const r = 0.6, y = r + 0.01; for (const s of [-1, 1]) { G.push(krazek(r, 0.05, s * 0.33, y, 0, DREWNO, s > 0 ? 'x' : '-x', 30)); for (let q = -3; q <= 3; q++) { const R = r - 0.012, z0 = Math.max(-R, q * 0.17 - 0.08), z1 = Math.min(R, q * 0.17 + 0.08), luk = [0, 1, 2, 3, 4].map((k) => { const z = z0 + ((z1 - z0) * k) / 4; return [z, Math.sqrt(Math.max(0, R * R - z * z))]; }); G.push(wycinek([...luk.map(([z, h]) => [z, -h]), ...luk.reverse()], 0.014, 0, DREWNO, 0.002).rotateY(PI / 2).translate(s * 0.386, y, 0)); } G.push(klocek(0.02, 0.94, 0.12, s * 0.396, y, 0, DREWNO, 0.004, 1), krazek(0.045, 0.02, s * 0.4, y, 0, M.szpara, s > 0 ? 'x' : '-x', 12)); for (let q = 0; q < 6; q++) G.push(krazek(0.02, 0.014, s * 0.392, y + Math.sin(q * 1.047) * 0.27, Math.cos(q * 1.047) * 0.27, M.stal, s > 0 ? 'x' : '-x', 6)); }
    for (let q = 0; q < 11; q++) G.push(paint(new THREE.TorusGeometry(0.42 + (q % 2) * 0.012, 0.031, 6, 26).rotateY(PI / 2).translate(-0.3 + q * 0.06, y, 0), ...M.guma)); G.push(rura([[0.2, y - 0.02, 0.45], [0.22, 0.3, 0.56], [0.26, 0.04, 0.72], [0.8, 0.035, 0.9]], 0.03, M.guma, 0.1, 8)); for (const s of [-1, 1]) for (const x of [-0.34, 0.34]) G.push(wycinek([[0, 0], [0.2, 0], [0, 0.13]], 0.08, 0, DREWNO, 0.004).rotateY(s > 0 ? -PI / 2 : PI / 2).translate(x, 0, s * 0.2));
  },
  // Mulda: skośne czoła, żebra, czopy do łańcuchów i stos gruzu.
  mulda(G, d, i) {
    const c = mat('lakier', '#b07a22'), c2 = mat('lakier', '#8f6119'), B = [[-1.15, 0.12], [1.15, 0.12], [2.08, 1.02], [2.08, 1.42], [-2.08, 1.42], [-2.08, 1.02]], b = 0.93, L = Math.hypot(0.93, 0.9);
    for (const s of [-1, 1]) { G.push(wycinek(B, 0.05, s * b, c, 0.008)); for (const x of [-0.95, 0, 0.95]) G.push(klocek(0.09, 1.24, 0.06, x, 0.78, s * (b + 0.035), c2, 0.012, 1)); G.push(klocek(4.24, 0.09, 0.1, 0, 1.43, s * (b + 0.005), c2, 0.015, 1), klocek(2.3, 0.08, 0.1, 0, 0.13, s * (b - 0.02), c2, 0.012, 1)); for (const x of [-1.5, 1.5]) G.push(krazek(0.13, 0.03, x, 1.16, s * (b + 0.02), c2, s > 0 ? 'z' : '-z', 16), krazek(0.05, 0.13, x, 1.16, s * (b + 0.03), M.stal, s > 0 ? 'z' : '-z', 14), krazek(0.075, 0.025, x, 1.16, s * (b + 0.14) * 0.985, M.stal, s > 0 ? 'z' : '-z', 14));
      skos(G, s > 0 ? [1.15, 0.12] : [-2.08, 1.02], s > 0 ? [2.08, 1.02] : [-1.15, 0.12], 0.05, b * 2, 0, c); G.push(deska(0.05, 0.4, b * 2, s * 2.08, 1.22, 0, c), klocek(0.1, 0.09, b * 2 + 0.1, s * 2.09, 1.43, 0, c2, 0.015, 1)); for (const z of [-0.5, 0.5]) G.push(klocek(0.05, 0.36, 0.08, s * 2.12, 1.2, z, c2, 0.01, 1)); }
    G.push(deska(2.3, 0.05, b * 2, 0, 0.13, 0, c), deska(3.9, 0.04, b * 2 - 0.06, 0, 1.12, 0, mat('tynk', '#8d8474')), deska(2.3, 0.1, 0.12, 0, 0.05, 0.6, DREWNO), deska(2.3, 0.1, 0.12, 0, 0.05, -0.6, DREWNO));
    // Gruz: kawałki tynku, betonu i cegieł, wyżej pośrodku; dwie łaty i kawałek listwy.
    const K = [mat('tynk', '#cfc7b4'), mat('beton', '#99938a'), mat('cegla', '#8f4a33'), mat('tynk', '#b9ae97'), mat('kamien', '#c9b996')]; for (let q = 0; q < 95; q++) { const x = (los(q * 3 + i) - 0.5) * 3.7, z = (los(q * 5 + i + 9) - 0.5) * 1.62, gora = Math.max(0, 1 - (x / 2) ** 2) * Math.max(0, 1 - (z / 1) ** 2), r = 0.07 + los(q + 40) * 0.14, g = q % 4 === 2 ? new THREE.BoxGeometry(0.25, 0.065, 0.12) : new THREE.IcosahedronGeometry(r, 0).scale(1, 0.62 + los(q + 60) * 0.3, 0.75 + los(q + 70) * 0.4); G.push(paint(g.rotateX((los(q + 11) - 0.5) * 1.6).rotateY(los(q + 21) * 6).rotateZ((los(q + 31) - 0.5) * 1.2).translate(x, 1.17 + gora * 0.34 * los(q + 80), z), ...K[q % 5])); }
    G.push(rura([[-1.4, 1.2, 0.3], [0.5, 1.62, -0.35]], 0.03, DREWNO, 0, 4), rura([[1.5, 1.2, -0.5], [0.2, 1.55, 0.5]], 0.012, M.stal, 0, 6));
    for (const s of [-1, 1]) { const r = s > 0 ? X : minus(X), z = s * (b + 0.0262); d.add([s * -0.47, 0.98, z], r, Y, 0.84, 0.245, 'gruz'); d.add([s * 0.48, 1.1, z], r, Y, 0.84, 0.5, 'zacieki'); d.add([0, 0.4, z], r, Y, 2.2, 0.5, 'brud'); d.add([s * 0.48, 0.62, z + s * 0.0002], r, Y, 0.84, 0.3, 'rysy'); }
  },
};
// Prostsze wersje na dalszy plan: jedna lub dwie płyty na przedmiot.
const DALEKO = {
  magazyn: (G, a, b, h) => prosty(G, { l: a * 2, w: b * 2, h }, 0, 0, null, null, RDZAWY, RDZAWY), sztukateria: (G) => prosty(G, BLOK, 0, 0, FRONT_S, TYL_S, ZIELEN, KREM), socjalny: (G) => prosty(G, BLOK, 0, 0, FRONT_J, TYL_J, RDZAWY, STARY),
  toaleta: (G) => G.push(deska(1.06, 2.0, 1.06, 0, 1.12, 0, TURKUS), deska(0.78, 1.8, 0.03, 0, 1.09, 0.54, MLECZNY), deska(0.9, 0.16, 0.9, 0, 2.2, 0, MLECZNY)), zbiornik: (G) => G.push(deska(1.15, 0.98, 0.95, 0, 0.64, 0, MLECZNY), deska(1.18, 0.15, 0.98, 0, 0.08, 0, M.czarny)), rozdzielnica: (G) => G.push(deska(0.9, 1.0, 0.36, 0, 1.1, 0, ZOLTY)),
  stol: (G) => G.push(deska(1.8, 0.04, 0.7, 0, 0.78, 0, SKLEJKA), deska(1.4, 0.06, 0.4, -0.1, 0.82, 0, GIPS)), plyty: (G) => G.push(deska(1.12, 0.44, 0.74, 0, 0.35, 0, mat('kamien', '#c9b996'))), worki: (G) => G.push(deska(1.16, 0.54, 0.78, 0, 0.42, 0, mat('papier', '#d9d1bc'))), cegly: (G) => G.push(deska(1.1, 0.68, 0.84, 0, 0.47, 0, mat('cegla', '#8f4a33'))), bigbag: (G) => G.push(deska(0.94, 0.88, 0.94, 0, 0.56, 0, PLOTNO)),
  rury: (G) => G.push(deska(2.84, 0.3, 0.8, 0, 0.23, 0, POMARANCZ), deska(2.84, 0.1, 0.55, 0, 0.43, 0, SZARY)), beben: (G) => { for (const s of [-1, 1]) G.push(krazek(0.6, 0.05, s * 0.33, 0.61, 0, DREWNO, s > 0 ? 'x' : '-x', 14)); G.push(krazek(0.44, 0.66, -0.33, 0.61, 0, M.guma, 'x', 12)); },
  mulda: (G) => G.push(wycinek([[-1.15, 0.12], [1.15, 0.12], [2.08, 1.02], [2.08, 1.46], [-2.08, 1.46], [-2.08, 1.02]], 1.92, 0, mat('lakier', '#b07a22'), 0), deska(2.6, 0.2, 1.2, 0, 1.5, 0, mat('tynk', '#a89f8c'))),
};
// Pracownia sztukaterii: kremowa blacha, zielone ramy. Socjalny: stary, zardzewiały, jedno okno zabite sklejką.
const O = (o) => ({ c: ZIELEN, ...o }), FRONT_S = { rama: ZIELEN, okna: [[-1.9, 1.42, 1.1, 0.95, O({ zaluzja: 0.3 })], [1.95, 1.42, 1.1, 0.95, O({})]], drzwi: [[0, { c: ZIELEN }]], znak: [-0.92, 2.13, 'sztukateria', 0.72, 0.221] }, TYL_S = { okna: [[-1.5, 1.45, 1.3, 0.9, O({ roleta: 0.35 })]], znak: [1.5, 1.38, 'remont', 1.3, 1.198] };
const FRONT_J = { rama: RDZAWY, okna: [[-1.25, 1.42, 1.6, 0.95, { c: BIEL, roleta: 0.65 }]], drzwi: [[1.35, { c: STARY2 }]], znak: [0.42, 1.5, 'jadalnia'], kratka: [2.4, 2.05] }, TYL_J = { okna: [[1.5, 1.86, 0.66, 0.42, { c: BIEL, krata: true }]], klima: [0.1, 1.6] };
const SAM = {
  sztukateria: (w) => kontener(w, BLOK, { R: ZIELEN, c: KREM, c2: KREM2, front: FRONT_S, tyl: TYL_S, lewy: { klima: [0.2, 1.5] }, prawy: { znak: [0, 1.5, 'kask', 1.1, 0.375], kratka: [0.7, 2.1] }, z: [2, 9] }),
  socjalny: (w) => { kontener(w, BLOK, { R: RDZAWY, c: STARY, c2: STARY2, dach: RDZA, front: FRONT_J, tyl: TYL_J, lewy: { kratka: [0.5, 2.05] }, prawy: { okna: [[0, 1.45, 0.9, 0.9, { c: BIEL, zaluzja: 0.9, slupek: false }]] }, z: [5, 8] }); w(0, (G, d) => rdzawe(d, 6, 2.4, 2.56, 4)); w(180, (G, d) => { G.push(klocek(1.5, 1.1, 0.02, -1.5, 1.42, 1.115, SKLEJKA, 0.004, 1), klocek(1.6, 0.1, 0.025, -1.48, 1.15, 1.135, DREWNO, 0.004, 1)); for (const x of [-2.18, -1.5, -0.82]) for (const y of [0.92, 1.92]) G.push(krazek(0.012, 0.006, x, y, 1.125, M.stal, 'z', 6)); d.add([-1.5, 1.3, 1.1262], X, Y, 1.4, 0.8, 'zacieki'); }); },
};

// ---------- płot: blacha w ramach z rur na betonowych stopach, plansze od zewnątrz ----------
const PLANSZE = ['konserwacja', '', 'cisza', 'teren', '', 'remont', 'konserwacja', 'cisza', '', 'kask'], TLO = { konserwacja: LAS, cisza: mat('lakier', '#141418') }, MIARA = { konserwacja: [2.16, 1.0125], cisza: [2.16, 1.409], teren: [0.95, 0.626], remont: [1.25, 1.152], kask: [1.1, 0.375] };
function plot(S, F) {
  let j = 0; for (let i = 1; i < HOARDING.length; i++) {
    const [a, b] = [HOARDING[i - 1], HOARDING[i]], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(L / 2.4)), l = L / n, kat = FRAME.angle + (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / PI;
    for (let k = 0; k < n; k++, j++) {
      const t = (k + 0.5) / n, [x, z] = swiat(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t), p = PLANSZE[j % PLANSZE.length], c = TLO[p] ?? BLACHA, q = j;
      S.dodaj(x, z, kat, (G, d) => {
        G.push(falista(l - 0.1, 0.05, 0.16, 2.06, c, 0.2, 0.016)); for (const y of [0.13, 2.1]) G.push(rura([[-l / 2 + 0.03, y, 0], [l / 2 - 0.03, y, 0]], 0.022, M.ocynk, 0, 8)); for (const s of [-1, 1]) G.push(rura([[s * (l / 2 - 0.03), 0.06, 0], [s * (l / 2 - 0.03), 2.16, 0]], 0.022, M.ocynk, 0, 8));
        G.push(klocek(0.24, 0.14, 0.68, -l / 2, 0.07, 0, BETON, 0.025, 1)); for (const y of [0.55, 1.65]) G.push(klocek(0.13, 0.05, 0.062, -l / 2, y, 0, M.ocynk, 0.008, 1), krazek(0.012, 0.014, -l / 2, y, 0.031, M.stal, 'z', 6));
        if (p) { const [w, h] = MIARA[p]; if (w > 2) { G.push(klocek(w + 0.02, h + 0.02, 0.008, 0, 1.18, 0.032, c, 0.003, 1)); d.add([0, 1.18, 0.0365], X, Y, w, h, p); } else tablica(G, d, 0, 1.42, w, h, p, 0.026); } d.add([0, 0.45, 0.0268], X, Y, l - 0.2, 0.55, 'brud'); if (los(q + 2) > 0.45) d.add([(los(q + 4) - 0.5) * 1.1, 1.72, p && MIARA[p][0] > 2 ? 0.0368 : 0.0269], X, Y, 1.0, 0.62, 'zacieki'); d.add([0, 0.5, -0.0268], minus(X), Y, l - 0.2, 0.6, 'brud');
        if (q % 4 === 0) G.push(klocek(0.09, 0.12, 0.07, -l / 2, 2.21, 0, M.czarny, 0.012, 1), krazek(0.045, 0.07, -l / 2, 2.27, 0, mat('plastik', '#d98a1a'), 'y', 12));
      });
      F.dodaj(x, z, kat, (G) => G.push(deska(l - 0.06, 1.94, 0.05, 0, 1.12, 0, c), deska(0.24, 0.14, 0.6, -l / 2, 0.07, 0, BETON)));
    }
  }
}

export default function kongresowa() {
  if (typeof document === 'undefined') return [];
  const zbior = (lista, S, F) => lista.forEach(([rodzaj, u, v, kat, a, b, h], i) => { const [x, z] = swiat(u, v), K = FRAME.angle + kat; if (SAM[rodzaj]) SAM[rodzaj]((obrot, fn) => S.dodaj(x, z, K + obrot, fn)); else S.dodaj(x, z, K, (G, d) => RZECZ[rodzaj](G, d, i, a, b, h)); F.dodaj(x, z, K, (G) => DALEKO[rodzaj](G, a, b, h)); });
  const R = new Zestaw(), r = new Zestaw(), Q = new Zestaw(), q = new Zestaw(); blok(R, r, FRAME.angle + 180); zbior(RZAD, R, r); plot(Q, q); zbior(PLAC, Q, q);
  return [...R.siatki('kontenery Kongresowej', 90, 110, r), ...Q.siatki('plac Kongresowej', 70, 90, q)];
}
