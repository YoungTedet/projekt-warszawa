// Kamień, okna, drzwi i napis pawilonów stacji Warszawa Śródmieście. Miejsca otworów i szyby z jasnym wnętrzem: ../srodmiescie-pkp.js.
import * as THREE from 'three';
import { Carver } from './rzezbiarz.js';
import { Wall } from './sciana.js';
import { szyldy } from './szyldy.js';
import { PAWILONY, OKNO } from '../srodmiescie-pkp.js';
import { mat } from '../../world/przedmioty.js';
import { hallSpots } from '../../world/light.js';

const KAMIEN = 0xd2c7ae, JASNY = 0xdbd1ba, COKOL = 0x77736b, CZARNY = mat('lakier', 0x17191a), STAL = mat('stal', 0xa9adae), TABLICA = mat('lakier', 0x20304f), BIALY = mat('lakier', 0xeceae2), KLOSZ = new THREE.Color(3.1, 2.75, 2.1);
const POLKOLUMNY = [-12, -7.2, -2.4, 2.4, 7.2, 12], H = 7, LICO = 4.33; // osie z obrysu OSM

// Krata okna: pręty przed szybą, nx × ny kwater. Wysokości pierwszej i ostatniej belki to krawędzie otworu.
function krata(w, t, sz, y0, y1, nx, ny, d) {
  const l = t - sz / 2, r = t + sz / 2, R = 0.06; w.block(l, l + R, y0, y1, d, d + 0.07, CZARNY); w.block(r - R, r, y0, y1, d, d + 0.07, CZARNY); w.block(l, r, y0, y0 + R, d, d + 0.07, CZARNY); w.block(l, r, y1 - R, y1, d, d + 0.07, CZARNY);
  for (let i = 1; i < nx; i++) w.block(l + (sz * i) / nx - 0.02, l + (sz * i) / nx + 0.02, y0, y1, d, d + 0.05, CZARNY);
  for (let i = 1; i < ny; i++) { const y = y0 + ((y1 - y0) * i) / ny; w.block(l, r, y - 0.02, y + 0.02, d, d + 0.05, CZARNY); }
}
function rama(w, t, sz, y0, y1, d) { // kamienna opaska z parapetem
  const l = t - sz / 2, r = t + sz / 2, B = 0.2; w.block(l - B, l, y0, y1, 0, d, JASNY); w.block(r, r + B, y0, y1, 0, d, JASNY); w.block(l - B, r + B, y1, y1 + B, 0, d, JASNY); if (y0 > 0.1) w.block(l - B - 0.05, r + B + 0.05, y0 - 0.12, y0, 0, d + 0.06, JASNY);
}
// Dwuskrzydłowe drzwi: ciemne ramy, cokół z blachy i pionowe uchwyty. Szyba jest wspólna z oknem nad nimi.
function drzwi(w, t, sz, d) {
  const l = t - sz / 2, r = t + sz / 2; for (const [a, b] of [[l, t], [t, r]]) { w.block(a, a + 0.09, 0, 2.5, d, d + 0.09, CZARNY); w.block(b - 0.09, b, 0, 2.5, d, d + 0.09, CZARNY); w.block(a, b, 0, 0.24, d, d + 0.08, CZARNY); w.block(a, b, 2.4, 2.52, d, d + 0.09, CZARNY); }
  for (const s of [-1, 1]) { w.block(t + s * 0.17 - 0.018, t + s * 0.17 + 0.018, 0.85, 1.75, d + 0.13, d + 0.165, STAL); for (const y of [0.95, 1.65]) w.block(t + s * 0.17 - 0.012, t + s * 0.17 + 0.012, y - 0.012, y + 0.012, d + 0.05, d + 0.14, STAL); }
}
function lampa(w, lm, C, t, y, d) { // ramię i mleczny klosz nad tabliczką
  w.block(t - 0.07, t + 0.07, y - 0.07, y + 0.07, 0, 0.05, CZARNY); w.block(t - 0.02, t + 0.02, y - 0.02, y + 0.02, 0.04, d, CZARNY); const [u, , v] = w.at(t, 0, d);
  lm.lathe(u, v, [[0.02, y - 0.2], [0.1, y - 0.17], [0.13, y - 0.07], [0.1, y + 0.03], [0.03, y + 0.06]], 10, KLOSZ); C.lathe(u, v, [[0.05, y + 0.05], [0.05, y + 0.1], [0.01, y + 0.12]], 8, CZARNY);
}

function pawilon(P, C, lm) {
  for (const side of [1, -1]) {
    const w = new Wall(C, side > 0 ? [LICO, -21.3] : [-LICO, 21.3], side > 0 ? [LICO, 21.3] : [-LICO, -21.3], 1), T = (v) => side * v + 21.3; // t biegnie wzdłuż ściany, d liczone od lica półkolumn
    for (const v of POLKOLUMNY) { // baza i głowica; trzon jest częścią bryły
      const t = T(v); w.block(t - 0.78, t + 0.78, 0, 0.5, -0.25, 0.1, COKOL); w.block(t - 0.72, t + 0.72, 0.5, 0.62, -0.25, 0.06, JASNY); w.block(t - 0.74, t + 0.74, 5.95, 6.07, -0.25, 0.07, JASNY); w.block(t - 0.8, t + 0.8, 6.07, 6.3, -0.25, 0.13, JASNY);
    }
    for (const s of [-1, 1]) { const a = T(s * 12.78), b = T(s * 21.3); w.block(Math.min(a, b), Math.max(a, b), 0, 0.5, -0.2, 0.07, COKOL); }
    for (const o of P.otwory) if (o.side === side) {
      const q = new Wall(C, side > 0 ? [o.p, -21.3] : [-o.p, 21.3], side > 0 ? [o.p, 21.3] : [-o.p, -21.3], 1), t = T(o.v), d = 0.07, okno = o.typ === 'okno', szer = o.typ === 'wejscie';
      if (okno) { krata(q, t, o.w, OKNO.y0, OKNO.y1, 3, 7, d); q.block(t - 1.7, t + 1.7, 0, 0.5, -0.05, 0.02 + (o.plaskie ? 0.05 : 0.2), COKOL); rama(q, t, o.w, OKNO.y0, OKNO.y1, o.plaskie ? 0.2 : 0.24); continue; }
      krata(q, t, o.w, 3.02, OKNO.y1, szer ? 6 : 3, 4, d); rama(q, t, o.w, 0, OKNO.y1, 0.24); q.block(t - o.w / 2, t + o.w / 2, 2.52, 3.02, d, d + 0.1, TABLICA); q.block(t - 0.62, t + 0.62, 2.64, 2.9, d + 0.1, d + 0.115, BIALY);
      if (szer) { drzwi(q, t - 0.95, 1.6, d); drzwi(q, t + 0.95, 1.6, d); q.block(t - 0.16, t + 0.16, 0, 2.52, d, d + 0.1, CZARNY); lampa(q, lm, C, t - 0.95, 3.35, 0.55); lampa(q, lm, C, t + 0.95, 3.35, 0.55); } else { drzwi(q, t, o.w, d); lampa(q, lm, C, t, 3.35, 0.5); }
    }
  }
  for (const [s, p] of [[-1, P.konce.polnoc], [1, P.konce.poludnie]]) {
    const w = new Wall(C, s > 0 ? [4.3, 21.28 ] : [-4.3, -21.28], s > 0 ? [-4.3, 21.28] : [4.3, -21.28], 1);
    if (p) { const q = new Wall(C, s > 0 ? [4.3, p] : [-4.3, -p], s > 0 ? [-4.3, p] : [4.3, -p], 1); krata(q, 4.3, 3.2, OKNO.y0, OKNO.y1, 5, 7, 0.07); rama(q, 4.3, 3.2, OKNO.y0, OKNO.y1, 0.24); w.block(-0.05, 8.65, 0, 0.5, -0.4, 0.07, COKOL); }
    for (const t of [2.1, 6.5]) { w.block(t - 0.32, t + 0.32, p ? 0.5 : 3.4, 5.95, -0.05, 0.1, KAMIEN); w.block(t - 0.4, t + 0.4, 5.95, 6.3, -0.05, 0.16, JASNY); }
  }
  // Belkowanie dookoła: architraw, fryz, gzyms i obróbka attyki.
  const pas = (e, y0, y1, c) => { const a = 4.36 + e, b = 21.3 + e; C.box(-a, a, -b, b, y0, y1, c, { bottom: true }); }; pas(0.12, 6.3, 6.42, JASNY); pas(0.05, 6.42, 6.6, KAMIEN); pas(0.2, 6.6, 6.7, JASNY); pas(0.36, 6.7, 6.84, JASNY);
  for (const [a, b, c, d] of [[-4.44, -4.08, -21.38, 21.38], [4.08, 4.44, -21.38, 21.38], [-4.08, 4.08, -21.38, -21.02], [-4.08, 4.08, 21.02, 21.38]]) C.box(a, b, c, d, H - 0.02, H + 0.05, mat('blacha', 0x8d918f));
}

const NAPIS = { przod: ['WARSZAWA ŚRÓDMIEŚCIE', '#f3f3ee', '700', 14], bok: ['WARSZAWA ŚRÓDMIEŚCIE', '#8e9090', '700', 14] };
export function pkp({ propMaterial, lampMaterial, worldUniforms }) {
  const out = [], z = szyldy(worldUniforms, { rows: NAPIS, width: 2048 }), W = 11.5;
  const stone = new Carver({ as: 'lany' }), lm = new Carver();
  for (const P of PAWILONY) {
    const C = new Carver({ ...P, as: 'lany' }), L = new Carver(P); C.mb = stone.mb; L.mb = lm.mb; pawilon(P, C, L);
    for (const o of P.otwory) { const [x, z] = C.world(o.side * o.p, o.v), [a, b] = C.world(o.side * (o.p + 1), o.v); hallSpots.push(x, z, a - x, b - z); } // nocą światło z okien kładzie się na chodniku
    for (const s of [1, -1]) { // litery na krawędzi dachu, na dwóch szynach z podporami
      const u = s * 4.16, y = H + 0.62; for (let k = 2; k >= 0; k--) z.flat(P, k ? 'bok' : 'przod', { u: u - s * k * 0.035, v: 0, y, w: W, dir: s > 0 ? 'S' : 'N' });
      for (const h of [0.34, 0.86]) C.bar([u - s * 0.12, H + h, -W / 2], [u - s * 0.12, H + h, W / 2], 0.045, CZARNY); for (let v = -5; v <= 5; v += 2.5) { C.bar([u - s * 0.12, H, v], [u - s * 0.12, H + 0.88, v], 0.045, CZARNY); C.bar([u - s * 0.12, H + 0.8, v], [u - s * 0.75, H, v], 0.04, CZARNY); }
    }
  }
  const a = stone.mesh(propMaterial), b = lm.mesh(lampMaterial, { cast: false }), n = z.mesh(); a.name = 'pawilony PKP'; b.name = 'lampy pawilonów PKP'; n.name = 'napisy PKP Śródmieście';
  for (const [m, at] of [[a, 420], [b, 260]]) { m.boundingSphere = m.geometry.boundingSphere; m.userData.lod = { at, near: m.geometry, far: null }; }
  out.push(a, b, n); return out;
}
