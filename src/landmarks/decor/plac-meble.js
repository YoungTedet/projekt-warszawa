// Siatki wyposażenia placu (dane i kolizje: ../plac-meble.js): fotele i leżaki jako instancje, reszta w jednej siatce. Znikają z daleka.
import * as THREE from 'three';
import { MEBLE, RURKI, onPlac } from '../plac-meble.js';
import { TRIBUNE, CANDELABRA } from '../muzeum-sztuki.js';
import { Carver } from './rzezbiarz.js';
import { mat } from '../../world/przedmioty.js';
import { FotoBuilder, fotoCrop } from '../../world/grafiki.js';
import { Zestaw, klocek, krazek, deska, walec, rura, M, X, Y, minus } from './druk-miasta.js';

const PIPE = mat('lakier', 0x3e4749), WOOD = [0x7d4a30, 0x885438, 0x70412a].map((k) => mat('drewno', k)), GRANITE = mat('granit', 0xb9b7b0), BLACK = mat('lakier', 0x17181a);

// Wystawa „Miasto na opak”: zdjęcia z atlasu reklam bez nagłówków (nazwa, środek kadru od góry); podpisy w tej samej kolejności ma druk-miasta.js.
const OBRAZY = [['hi_obrot', 0.62], ['hi_cyklista', 0.57], ['hi_zaluski', 0.6], ['hi_maraton', 0.62], ['hi_laznia', 0.6], ['hi_obiady', 0.61], ['hi_kilinski', 0.6], ['hi_kolumna', 0.62], ['hi_saski', 0.59], ['hi_mokotow', 0.62], ['hi_hala', 0.62], ['hi_kawa', 0.56]];

// Fotel: rurowa rama ze skośnymi nogami i podłokietnikami, siedzisko i oparcie z listew. Przód w stronę +u.
function chair() {
  const c = new Carver();
  for (const s of [-0.31, 0.31]) {
    const P = [[0.36, 0.02, s * 1.12], [0.27, 0.62, s], [-0.12, 0.66, s], [-0.3, 0.83, s * 0.9], [-0.18, 0.44, s * 0.92], [-0.36, 0.02, s * 1.12]];
    for (const [a, b] of [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5]]) c.bar(P[a], P[b], 0.036, PIPE); c.bar([0.31, 0.38, s], [-0.2, 0.36, s * 0.95], 0.03, PIPE);
    for (const q of [P[0], P[5]]) c.box(q[0] - 0.05, q[0] + 0.05, q[2] - 0.04, q[2] + 0.04, 0, 0.02, PIPE);
  }
  for (let i = 0; i < 6; i++) { const x = 0.3 - i * 0.088, y = 0.405 - i * 0.008; c.box(x - 0.038, x + 0.038, -0.28, 0.28, y, y + 0.028, WOOD[i % 3], { bottom: true }); }
  for (let i = 0; i < 8; i++) { const v = -0.255 + i * 0.073, C = WOOD[(i + 1) % 3], a = [-0.2, 0.47], b = [-0.32, 0.86], w = 0.031; for (const [o, k] of [[0.014, 1], [-0.014, -1]]) c.face([[a[0] + o, a[1], v - w], [a[0] + o, a[1], v + w], [b[0] + o, b[1], v + w], [b[0] + o, b[1], v - w]], C, [k, 0.2 * k, 0]); c.box(b[0] - 0.014, b[0] + 0.014, v - w, v + w, b[1] - 0.005, b[1] + 0.005, C); }
  return c.mb.build();
}
// Leżak: krzyżak z drewna i płótno w pasy (barwę mnoży kolor instancji).
function deckchair() {
  const c = new Carver(), W = mat('drewno', 0xc79f6a), S = [[-0.42, 0.98], [-0.3, 0.72], [-0.14, 0.46], [0.04, 0.3], [0.24, 0.27], [0.46, 0.36]];
  for (const s of [-0.29, 0.29]) { c.bar([-0.46, 1.04, s], [0.5, 0.02, s], 0.04, W); c.bar([0.52, 0.4, s * 0.9], [-0.42, 0.02, s * 0.9], 0.04, W); c.bar([-0.22, 0.62, s * 1.08], [-0.55, 0.05, s * 1.08], 0.03, W); }
  c.bar([-0.45, 1.02, -0.3], [-0.45, 1.02, 0.3], 0.035, W); c.bar([0.5, 0.39, -0.28], [0.5, 0.39, 0.28], 0.035, W); c.bar([-0.55, 0.05, -0.3], [-0.55, 0.05, 0.3], 0.03, W); c.bar([0.48, 0.03, -0.3], [0.48, 0.03, 0.3], 0.03, W);
  for (let i = 0; i < S.length - 1; i++) for (let j = 0; j < 5; j++) { const v0 = -0.23 + j * 0.092, q = [[S[i][0], S[i][1], v0], [S[i][0], S[i][1], v0 + 0.092], [S[i + 1][0], S[i + 1][1], v0 + 0.092], [S[i + 1][0], S[i + 1][1], v0]], C = j % 2 ? 0xffffff : 0xf2f2ee; c.face(q, C, [0.3, 1, 0]); c.face(q.map((p) => [p[0], p[1] - 0.006, p[2]]), C, [-0.3, -1, 0]); }
  return c.mb.build();
}

const instanced = (g, mat, list, name, at) => {
  const m = new THREE.InstancedMesh(g, mat, list.length), o = new THREE.Object3D(); list.forEach(([x, z, a], i) => { o.position.set(x, 0, z); o.rotation.set(0, -a, 0); o.updateMatrix(); m.setMatrixAt(i, o.matrix); });
  m.name = name; m.castShadow = m.receiveShadow = true; m.computeBoundingSphere(); m.userData.lod = { at, near: g, far: null }; return m;
};

// Płyta na cokole kandelabru: odlewana ramka na śrubach, a w niej ośmiolistna rozeta albo klapa do przewodów z tabliczką.
const ZELIWO = mat('zeliwo', 0x3a3f41), CIEMNE = mat('zeliwo', 0x1c1f20);
function plyta(G, d, klapa) {
  const z = 0.645, y = 0.96; for (const k of [-1, 1]) G.push(klocek(0.78, 0.045, 0.02, 0, y + k * 0.3, z + 0.008, ZELIWO, 0.006, 1), klocek(0.045, 0.557, 0.02, k * 0.3675, y, z + 0.008, ZELIWO, 0.006, 1)); for (const a of [-1, 1]) for (const b of [-1, 1]) G.push(krazek(0.013, 0.01, a * 0.3675, y + b * 0.3, z + 0.02, CIEMNE, 'z', 6));
  if (klapa) {
    G.push(klocek(0.44, 0.44, 0.016, 0, y, z + 0.007, ZELIWO, 0.005, 1), deska(0.36, 0.36, 0.004, 0, y, z + 0.016, CIEMNE)); for (const b of [-0.13, 0.13]) G.push(krazek(0.012, 0.09, -0.225, y + b, z + 0.012, ZELIWO, 'y', 8));
    G.push(krazek(0.022, 0.012, 0.135, y - 0.02, z + 0.022, M.jasna, 'z', 12), deska(0.007, 0.018, 0.002, 0.135, y - 0.02, z + 0.029, M.szpara), deska(0.15, 0.1, 0.004, -0.04, y + 0.08, z + 0.02, mat('stal', 0xb08c46))); d.add([-0.04, y + 0.08, z + 0.0226], X, Y, 0.138, 0.092, 'lampa');
  } else {
    G.push(krazek(0.215, 0.008, 0, y, z + 0.004, ZELIWO, 'z', 24), krazek(0.19, 0.003, 0, y, z + 0.0095, CIEMNE, 'z', 24), krazek(0.04, 0.026, 0, y, z + 0.013, ZELIWO, 'z', 14), krazek(0.02, 0.007, 0, y, z + 0.029, ZELIWO, 'z', 10));
    for (let i = 0; i < 8; i++) { const a = (i / 8) * 2 * Math.PI; G.push(klocek(0.05, 0.118, 0.022, 0, 0.108, 0, ZELIWO, 0.01, 1).rotateZ(a).translate(0, y, z + 0.011), deska(0.006, 0.09, 0.004, 0, 0.108, 0.0115, CIEMNE).rotateZ(a).translate(0, y, z + 0.011)); } // płatki z żyłką
    for (const a of [-1, 1]) for (const b of [-1, 1]) G.push(deska(0.07, 0.07, 0.014, 0, 0, 0, ZELIWO).rotateZ(Math.PI / 4).translate(a * 0.28, y + b * 0.21, z + 0.006));
  }
  d.add([0, y - 0.2, z + 0.0008], X, Y, 0.68, 0.2, 'brud');
}

export default function placMeble({ propMaterial }) {
  const out = [], c = new Carver(), { chairs, deck, taps, pillars, rurki, bowls, rails, cubes, frames, table } = MEBLE;
  if (chairs.length) out.push(instanced(chair(), propMaterial, chairs, 'fotele placu', 90));
  if (deck.length) { const m = instanced(deckchair(), propMaterial, deck, 'leżaki', 110), T = [0x4fae6a, 0xf0efe9, 0x5b93c9].map((k) => new THREE.Color(k)); deck.forEach((d, i) => m.setColorAt(i, T[d[3]])); out.push(m); }
  for (const [x, z] of taps) { // poidełko: zielona karbowana misa na stalowej nodze
    c.lathe(x, z, [[0.24, 0], [0.24, 0.05], [0.12, 0.07], [0.085, 0.1], [0.085, 0.66]], 16, mat('stal', 0xa9adae)); c.lathe(x, z, [[0.1, 0.62], [0.17, 0.65], [0.2, 0.7], [0.2, 0.92], [0.17, 0.95], [0.155, 0.95], [0.12, 0.9], [0, 0.89]], 24, mat('lakier', 0x4f8378));
    for (let i = 0; i < 18; i++) { const a = (i / 18) * 6.2832; c.bar([x + Math.cos(a) * 0.202, 0.7, z + Math.sin(a) * 0.202], [x + Math.cos(a) * 0.202, 0.92, z + Math.sin(a) * 0.202], 0.024, mat('lakier', 0x5d9388)); }
    c.bar([x + 0.1, 0.9, z], [x + 0.09, 1.0, z], 0.035, mat('stal', 0xc4c8c9)); c.bar([x + 0.09, 1.0, z], [x + 0.03, 1.02, z], 0.03, mat('stal', 0xc4c8c9));
  }
  const S = new Zestaw();
  pillars.forEach(([x, z, a], i) => S.dodaj(x, z, a, (G, d) => { // granitowy słup z czterech bloków; z jednej strony plan dawnych ulic, z drugiej ich historia
    const hs = [0.02, 0.78, 1.56, 2.34, 3.1], N = i % 3; G.push(deska(0.4, 3.05, 0.4, 0, 1.525, 0, mat('granit', 0x8f8d87)));
    for (let k = 0; k < 4; k++) G.push(klocek(0.54, hs[k + 1] - hs[k] - 0.07, 0.54, 0, (hs[k] + hs[k + 1] + 0.01) / 2, 0, k % 2 ? GRANITE : mat('granit', 0xc3c1ba), 0.014, 2));
    for (const s of [-1, 1]) { const w = s > 0 ? X : minus(X); G.push(klocek(0.45, 0.65, 0.012, 0, 1.94, s * 0.276, M.stal, 0.004, 1)); d.add([0, 1.94, s * 0.2825], w, Y, 0.436, 0.636, s > 0 ? `plan${N}` : `opis${N}`); for (const u of [-0.2, 0.2]) for (const v of [-0.3, 0.3]) G.push(krazek(0.011, 0.006, u, 1.94 + v, s * 0.282, M.jasna, s > 0 ? 'z' : '-z', 8)); d.add([0, 0.42, s * 0.2703], w, Y, 0.52, 0.72, 'brud'); }
  }));
  if (pillars.length) S.dodaj(TRIBUNE.x, TRIBUNE.z, TRIBUNE.angle, (G, d) => { // stalowa tablica z historią trybuny na czole południowego muru, na czterech dystansach
    G.push(klocek(0.78, 1.02, 0.014, 12.51, 1.55, 5.653, M.stal, 0.004, 1)); d.add([12.51, 1.55, 5.6605], X, Y, 0.74, 1, 'trybuna'); for (const u of [-0.35, 0.35]) for (const v of [-0.47, 0.47]) G.push(krazek(0.016, 0.03, 12.51 + u, 1.55 + v, 5.635, M.jasna, 'z', 10));
  });
  const R = new Zestaw(), STAL = mat('ocynk', 0xa7acae); // niska rurka z jednego kawałka: na końcach zagięta w ziemię, po drodze na słupkach z kołnierzem
  for (const { p, slupki } of rurki) R.dodaj(0, 0, 0, (G) => {
    const { h, r } = RURKI, P = p.map(([x, z]) => [x, h, z]), k = P.at(-1); G.push(rura([[P[0][0], 0, P[0][2]], ...P, [k[0], 0, k[2]]], r, STAL, 0.07, 12));
    for (const [x, z] of slupki) G.push(rura([[x, 0, z], [x, h - r * 0.6, z]], r * 0.72, STAL, 0, 10)); for (const [x, z] of [...slupki, p[0], p.at(-1)]) G.push(krazek(0.055, 0.012, x, 0.001, z, STAL, 'y', 14));
  });
  if (table) { // stół z jasnych belek na czarnych klockach, po obu stronach ławy
    const C = new Carver(TRIBUNE), { u: [a, b], v, n } = table, L = (b - a) / n, OAK = [0xc79a5f, 0xbf9156, 0xcfa469].map((k) => mat('drewno', k)), IRON = mat('lany', 0x1f2122); C.mb = c.mb;
    for (let i = 0; i < n; i++) {
      const u0 = a + i * L + 0.015, u1 = a + (i + 1) * L - 0.015;
      for (let k = 0; k < 4; k++) C.box(u0, u1, v - 0.4 + k * 0.203, v - 0.4 + k * 0.203 + 0.19, 0.69, 0.76, OAK[(i + k) % 3], { bottom: true });
      for (const s of [-1, 1]) for (let k = 0; k < 2; k++) C.box(u0, u1, v + s * 0.86 - 0.18 + k * 0.185, v + s * 0.86 - 0.18 + k * 0.185 + 0.172, 0.4, 0.46, OAK[(i + k + 1) % 3], { bottom: true });
    }
    for (let i = 0; i <= n; i++) { const u = a + Math.min((b - a) - 0.25, Math.max(0.25, i * L)); C.box(u - 0.16, u + 0.16, v - 0.3, v + 0.3, 0, 0.69, IRON); for (const s of [-1, 1]) C.box(u - 0.14, u + 0.14, v + s * 0.86 - 0.15, v + s * 0.86 + 0.15, 0, 0.4, IRON); C.box(u - 0.05, u + 0.05, v - 0.8, v + 0.8, 0.06, 0.14, IRON); }
  }
  for (const [x, z] of bowls) { // płytkie betonowe misy
    c.lathe(x, z, [[0.24, 0], [0.26, 0.06], [0.52, 0.24], [0.66, 0.4], [0.68, 0.44], [0.62, 0.44], [0.58, 0.38], [0, 0.4]], 24, mat('lany', 0xb1aca1)); c.lathe(x, z, [[0.58, 0.39], [0.3, 0.43], [0, 0.44]], 14, mat('beton', 0x43382b));
    for (let i = 0; i < 44; i++) { // kępki wąskich liści i kilka kwiatów
      const a = i * 2.4, r = 0.078 * Math.sqrt(i + 1), px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r, h = 0.13 + ((i * 37) % 11) * 0.013, C = i % 7 ? [0x47602c, 0x5b7436, 0x3c5327][i % 3] : 0x9a5a86;
      for (let k = 0; k < 3; k++) { const t = a + k * 2.1, tip = [px + Math.cos(t) * 0.1, 0.42 + h, pz + Math.sin(t) * 0.1], w = [-Math.sin(t) * 0.03, Math.cos(t) * 0.03]; for (const q of [1, -1]) c.face([[px + w[0], 0.42, pz + w[1]], [px - w[0], 0.42, pz - w[1]], tip], C, [Math.cos(t) * -q * 0.5, q, Math.sin(t) * -q * 0.5]); }
    }
  }
  { // poręcze przy stopniach: rząd czarnych słupków z pochwytem
    const C = new Carver(TRIBUNE), K = mat('lakier', 0x24272a); C.mb = c.mb; for (const u of rails) { for (let i = 0; i < 7; i++) C.bar([u, 0, 57.8 + i * 0.42], [u, 0.93, 57.8 + i * 0.42], 0.055, K); C.bar([u, 0.95, 57.62], [u, 0.95, 60.5], 0.075, K); }
  }
  // Żółte siedziska: odlew z zaokrągloną krawędzią na cofniętym cokole, styk dwóch połówek formy, przetarte naroża i napis z szablonu.
  cubes.forEach(([x, z, a], i) => S.dodaj(x, z, a, (G, d) => {
    const Z = mat('lany', 0xe3b410), Z2 = mat('lany', 0xb58d0c), J = mat('beton', 0xcfc6a8); G.push(klocek(0.74, 0.06, 1.8, 0, 0.03, 0, M.czarny, 0.008, 1), klocek(0.84, 0.4, 1.9, 0, 0.24, 0, Z, 0.045, 4)); for (const s of [-1, 1]) G.push(deska(0.002, 0.3, 0.008, s * 0.4205, 0.24, 0, Z2)); G.push(deska(0.74, 0.0015, 0.008, 0, 0.4405, 0, Z2));
    for (const s of [-1, 1]) for (const t of [-1, 1]) if ((i * 3 + s + t * 2) % 3) G.push(klocek(0.1, 0.05, 0.16, s * 0.377, 0.4, t * 0.86, J, 0.044, 3)); // przetarcia do betonu
    for (const [c, r, w] of [[[0.4212, 0.2, 0], minus([0, 0, 1]), 1.8], [[-0.4212, 0.2, 0], [0, 0, 1], 1.8], [[0, 0.2, 0.9512], X, 0.76], [[0, 0.2, -0.9512], minus(X), 0.76]]) d.add(c, r, Y, w, 0.3, 'brud'); const s = i % 2 ? 1 : -1; d.add([s * 0.4215, 0.27, 0.36 * s], s > 0 ? minus([0, 0, 1]) : [0, 0, 1], Y, 0.86, 0.198, 'siedz'); d.add([0.05, 0.4412, 0.3], [0, 0, 1], X, 1.0, 0.5, 'rysy');
  }));
  // Plenerowa wystawa: czarne ramy na okrągłych stopach, na każdej stronie zdjęcie i podpis.
  const foto = new FotoBuilder();
  frames.forEach(([x, z, a], i) => S.dodaj(x, z, a, (G, d) => {
    const t = (a * Math.PI) / 180, q = Math.cos(t), k = Math.sin(t), P = (u, y, v) => [x + u * q - v * k, y, z + u * k + v * q];
    for (const u of [-0.62, 0.62]) { G.push(walec([[0.27, 0], [0.27, 0.055], [0.255, 0.07], [0.05, 0.085], [0, 0.085]], u, 0, BLACK, 24), klocek(0.045, 2.04, 0.045, u, 1.08, 0, BLACK, 0.008, 1), klocek(0.09, 0.09, 0.012, u, 0.12, 0.03, BLACK, 0.003, 1)); for (const y of [1.34, 1.92]) G.push(klocek(0.05, 0.05, 0.03, u - Math.sign(u) * 0.035, y, 0, M.ocynk, 0.006, 1)); }
    for (const y of [1.18, 2.08]) G.push(klocek(1.21, 0.035, 0.035, 0, y, 0, BLACK, 0.007, 1)); G.push(klocek(1.16, 0.82, 0.014, 0, 1.63, 0, mat('papier', 0xe8e6e0), 0.002, 1));
    for (const s of [1, -1]) { const n = (i + (s > 0 ? 0 : 5)) % OBRAZY.length, [nazwa, fy] = OBRAZY[n], m = -0.125 * s, v = 0.0085 * s, w = 0.43 * s; foto.quad([P(m - w, 1.286, v), P(m + w, 1.286, v), P(m + w, 1.974, v), P(m - w, 1.974, v)], [-k * s, 0, q * s], fotoCrop(nazwa, 1.25, fy)); d.add([0.44 * s, 1.7705, 0.0072 * s], s > 0 ? X : minus(X), Y, 0.24, 0.407, `podpis${n}`); d.add([0, 1.3, 0.0092 * s], s > 0 ? X : minus(X), Y, 1.15, 0.16, 'brud'); }
  }));
  if (c.mb.count) { const m = c.mesh(propMaterial); m.name = 'wyposażenie placu'; m.boundingSphere = m.geometry.boundingSphere; m.userData.lod = { at: 95, near: m.geometry, far: null }; out.push(m); }
  const cokoly = new Zestaw(); for (const [x, z] of CANDELABRA) for (let i = 0; i < 4; i++) cokoly.dodaj(x, z, 70 + i * 90, (G, d) => plyta(G, d, i === 1));
  if (frames.length) out.push(foto.mesh('wystawa', 95)); out.push(...S.siatki('tablice placu', 95), ...R.siatki('rurki przy trawniku', 220)); out.push(...cokoly.siatki('cokoły kandelabrów', 45)); return out;
}
