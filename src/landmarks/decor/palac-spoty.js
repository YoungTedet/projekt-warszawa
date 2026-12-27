// Rysunek czterech spotów z ../palac-spoty.js: donica z ziemią i słupkami, ławy, bariery i pochyła płyta przy metrze. Jedna siatka; barwę (brud, wosk, rysy) niosą wierzchołki, a fakturę dokłada propMaterial.
import { Carver } from './rzezbiarz.js';
import { MeshBuilder } from '../../world/geometry.js';
import { mat } from '../../world/przedmioty.js';
import { markGround } from '../../world/grass.js';
import { pole, blok, mieszaj, krok, ZIEMIA, WOSK, MECH } from './palac-plac.js';
import { szum } from '../palac-plac.js';
import { DONICA, donicaRing, SLUPKI, slupki, STOPY, BLOKI, LAWY, BARIERY, SKOS, skosY, spotyPalacuSolids } from '../palac-spoty.js';

const JASNY = [0.50, 0.485, 0.45], BETON = [0.43, 0.418, 0.39], CIEMNY = [0.075, 0.074, 0.076], CZERWONY = 0xc3202a, BIALY = 0xe9e7e0;
// Beton: plamy, zacieki od góry, ziemia przy dole i mech w cieniu.
const beton = (o, h, kol = BETON, mech = 0.25) => (u, y, v) => { const [x, z] = o.w(u, v), p = szum(x * 1.7, y * 1.9, z * 1.7), d = szum(x * 7, y * 7, z * 7), zac = krok(0.55, 0.8, szum(x * 6, y * 0.5, z * 6)) * krok(0, h, y); let c = kol.map((k) => k * (0.78 + 0.3 * p + 0.14 * d) * (1 - 0.28 * zac)); c = mieszaj(c, MECH, mech * krok(0.55, 0.8, p) * krok(0.35 * h, 0, y)); return mieszaj(c, ZIEMIA, 0.6 * krok(0.18 * (0.5 + p), 0, y)); };
const wosk = (c, k) => mieszaj(c, WOSK, Math.min(0.85, k));

function donica(q) {
  const D = DONICA, R = donicaRing(D.r), I = donicaRing(D.r - D.gr), f = 0.02, B = beton(D, D.h, JASNY), n8 = (i) => { const t = ((i + 0.5) * Math.PI) / 4; return [Math.cos(t), Math.sin(t)]; }, m = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], cofnij = (k) => donicaRing(D.r - k);
  const G = cofnij(f), J = donicaRing(D.r - D.gr + 0.012);
  for (let i = 0; i < 8; i++) {
    const k = (i + 1) % 8, [nx, nv] = n8(i), pas = (y) => krok(0.045, 0.06, Math.abs(y - 0.13)); // rowek nad cokołem
    pole(q, D, (s, t) => { const y = (D.h - f) * t, g = 0.014 * (1 - pas(y)), [u, v] = m(R[i], R[k], s); return [u - nx * g, y, v - nv * g]; }, [nx, 0, nv], 6, 14, 'beton', (u, y, v) => wosk(B(u, y, v).map((c) => c * (0.72 + 0.28 * pas(y))), krok(D.h - 0.1, D.h, y) * szum(u * 3, 2, v * 3) * 0.8));
    pole(q, D, (s, t) => { const [a, b] = [m(R[i], R[k], s), m(G[i], G[k], s)], [u, v] = m(a, b, t); return [u, D.h - f + f * t, v]; }, [nx * 0.7, 0.7, nv * 0.7], 6, 1, 'beton', (u, y, v) => wosk(B(u, D.h, v), 0.35 + 0.45 * szum(u * 4, 5, v * 4)));
    pole(q, D, (s, t) => { const [u, v] = m(m(G[i], G[k], s), m(J[i], J[k], s), t); return [u, D.h, v]; }, [0, 1, 0], 6, 2, 'beton', (u, y, v) => B(u, D.h, v).map((c) => c * 1.06));
    pole(q, D, (s, t) => { const [u, v] = m(I[i], I[k], s); return [u, D.ziemia - 0.02 + (D.h - D.ziemia + 0.02) * t, v]; }, [-nx, 0, -nv], 3, 1, 'beton', (u, y, v) => B(u, 0.3, v).map((c) => c * 0.7));
    pole(q, D, (s, t) => { const [u, v] = m([0, 0], m(I[i], I[k], s), t); return [u, D.ziemia + 0.05 * (1 - t * t) + 0.02 * szum(u * 9, 1, v * 9), v]; }, [0, 1, 0], 4, 5, 'beton', (u, y, v) => ZIEMIA.map((c) => c * (0.7 + 0.9 * szum(u * 8, 3, v * 8))));
  }
}
// Słupki w biało-czerwone pasy, z główką i stopą na kołki, oraz plastikowy łańcuch z ogniw na przemian.
function plotek(q) {
  const { h, r } = SLUPKI, cz = mat('lakier', CZERWONY), bi = mat('lakier', BIALY), st = mat('ocynk', 0x8f9496);
  for (const rzad of slupki()) rzad.forEach((p, i) => {
    const c = new Carver({ x: p[0], z: p[1], angle: 70 }); c.mb = q; c.lathe(0, 0, [[0.105, 0], [0.105, 0.012], [r + 0.012, 0.016], [r + 0.008, 0.045], [r, 0.05]], 16, st); for (let k = 0; k < 4; k++) { const a = (k * Math.PI) / 2 + 0.78, u = Math.cos(a) * 0.08, v = Math.sin(a) * 0.08; c.lathe(u, v, [[0.011, 0.012], [0.011, 0.024], [0, 0.026]], 6, st); }
    const n = 5, H = h - 0.06; for (let k = 0; k < n; k++) c.lathe(0, 0, [[r, 0.05 + ((H - 0.05) * k) / n], [r, 0.05 + ((H - 0.05) * (k + 1)) / n]], 16, k % 2 ? bi : cz); c.lathe(0, 0, [[r + 0.006, H], [r + 0.008, H + 0.02], [r * 0.9, H + 0.045], [r * 0.45, h], [0, h + 0.002]], 16, cz);
    if (!i) return; const a = rzad[i - 1], L = Math.hypot(p[0] - a[0], p[1] - a[1]), y0 = h - 0.13, zwis = 0.17, m = Math.round(L / 0.052), at = (t) => [a[0] + (p[0] - a[0]) * t, y0 - 4 * zwis * t * (1 - t), a[1] + (p[1] - a[1]) * t], g = new Carver(); g.mb = q; const nx = -(p[1] - a[1]) / L, nz = (p[0] - a[0]) / L;
    for (let k = 1; k < m - 1; k++) { const A = at((k - 0.12) / m), Z = at((k + 1.12) / m), kol = Math.floor(k / 4) % 2 ? bi : cz, s = 0.011; for (const w of [-s, s]) { const d = k % 2 ? [nx * w, 0, nz * w] : [0, w, 0]; g.bar(A.map((e, j) => e + d[j]), Z.map((e, j) => e + d[j]), 0.0085, kol); } }
  });
}
function stopy(q) {
  for (const o of STOPY.lista) { const { a, b, h } = STOPY, B = beton(o, h, BETON, 0.5), k = (a - b) / Math.hypot(a - b, h), n = h / Math.hypot(a - b, h);
    for (const [x, z] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) pole(q, o, (s, t) => { const R = a + (b - a) * t, e = (s * 2 - 1) * R; return x ? [x * R, h * t, e] : [e, h * t, z * R]; }, [x * n, k, z * n], 5, 7, 'beton', B);
    pole(q, o, (s, t) => [(s * 2 - 1) * b, h, (t * 2 - 1) * b], [0, 1, 0], 4, 4, 'beton', (u, y, v) => B(u, h, v).map((c) => c * 1.08)); const c = new Carver(o); c.mb = q; c.box(-0.06, 0.06, -0.06, 0.06, h - 0.001, h + 0.002, mat('beton', 0x1b1a18)); for (const [u, v] of [[-0.13, -0.13], [0.13, 0.13], [-0.13, 0.13], [0.13, -0.13]]) c.lathe(u, v, [[0.009, h], [0.009, h + 0.07], [0, h + 0.072]], 6, mat('rdza', 0x6b4630)); }
}
function bloki(q) {
  const { L, W, h } = BLOKI; for (const o of BLOKI.lista) { blok(q, o, [-L, L, -W, W, 0, h], 'beton', BETON.map((c) => c * 0.92), { slizg: ['v0', 'v1'], r: 0.018, oczko: 0.24 }); const c = new Carver(o); c.mb = q; c.as = 'rdza'; for (const u of [-0.5, 0.5]) for (const [a, b] of [[[u - 0.05, h - 0.01, 0], [u - 0.04, h + 0.035, 0]], [[u - 0.04, h + 0.035, 0], [u + 0.04, h + 0.035, 0]], [[u + 0.04, h + 0.035, 0], [u + 0.05, h - 0.01, 0]]]) c.bar(a, b, 0.012, 0x6b4630); }
}
function lawy(q) {
  const { L, W, h, blat, wciecie: w } = LAWY, y = h - blat; for (const o of LAWY.lista) { blok(q, o, [-L + w, L - w, -W + w, W - w, 0, y], 'granit', CIEMNY.map((c) => c * 2.1), { r: 0.002, oczko: 0.4 });
    for (const [a, b] of [[-L, -0.003], [0.003, L]]) blok(q, o, [a, b, -W, W, y, h], 'granit', JASNY.map((c) => c * 0.86), { slizg: ['v0', 'v1'], spod: true, u: [-L, L], oczko: 0.24 }); }
}
function bariery(q) {
  const { L, h, profil } = BARIERY; for (const [nr, o] of BARIERY.lista.entries()) {
    const B0 = beton(o, h, BETON, 0.2), wys = (u, y) => 0.012 * szum(u * 9 + nr * 5, y * 9, 1), wyk = (y) => { for (let i = 1; i < profil.length; i++) if (y <= profil[i][1]) { const [a, c] = profil[i - 1], [b, d] = profil[i]; return a + ((b - a) * (y - c)) / Math.max(1e-6, d - c); } return profil.at(-1)[0]; };
    const B = (u, y, v) => wosk(B0(u, y, v), krok(h - 0.12, h, y) * (0.25 + 0.65 * szum(u * 4 + nr, 7, 1)) + 0.55 * krok(0.68, 0.8, szum(u * 2.2 + nr * 3, y * 9, 4))); // czarne rysy po deskach u góry i smugi na boku
    for (const s of [-1, 1]) { for (let i = 1; i < profil.length; i++) { const [a, c] = profil[i - 1], [b, d] = profil[i], l = Math.hypot(b - a, d - c), n = [0, (a - b) / l, (s * (d - c)) / l]; pole(q, o, (e, t) => { const u = (e * 2 - 1) * L, y = c + (d - c) * t; return [u, y, s * (a + (b - a) * t - (i < 4 ? wys(u, y) : 0))]; }, n, 12, i === 3 ? 7 : i === 2 ? 3 : 1, 'beton', B); }
      pole(q, o, (e, t) => { const y = h * t; return [s * L, y, (e * 2 - 1) * wyk(y)]; }, [s, 0, 0], 4, 10, 'beton', (u, y, v) => B0(u, y, v).map((c) => c * 0.85)); }
    const w = profil.at(-1)[0]; pole(q, o, (e, t) => [(e * 2 - 1) * L, h, (t * 2 - 1) * w], [0, 1, 0], 12, 2, 'beton', (u, y, v) => wosk(B0(u, h, v), 0.3 + 0.4 * szum(u * 5, 3, nr)));
    const c = new Carver(o); c.mb = q; for (const u of [-0.55, 0.55]) for (const s of [-1, 1]) c.box(u - 0.16, u + 0.16, s * 0.24, s * 0.293, 0.001, 0.055, mat('beton', 0x141312)); for (const s of [-1, 1]) { c.box(s * L - s * 0.006, s * L + s * 0.012, -0.03, 0.03, 0.18, 0.62, mat('rdza', 0x5d4334)); } // otwory pod widły i zaczepy na końcach
  }
}
function skos(q) {
  const { L, W, h, polka } = SKOS, l = L - polka, n = 5, m = 3, al = Math.atan2(h, l), N = [-Math.sin(al), Math.cos(al), 0], s = 0.004, D = 2 * W / n;
  const kol = (u, y, v) => { const [x, z] = SKOS.w(u, v), i = Math.floor((v + W) / D), j = Math.floor(((u + L) / l) * m), t = 0.88 + 0.26 * szum(i * 3.3 + 1, j * 5.1, 2), p = szum(x * 9, y * 9, z * 9), slad = krok(0.60, 0.82, szum(v * 5, 1, u * 0.55)) * krok(-L, -L + 0.5, u); let c = CIEMNY.map((k) => k * t * (0.8 + 0.5 * p)); c = mieszaj(c, [0.34, 0.335, 0.32], 0.5 * slad + 0.3 * krok(0.74, 0.8, szum(v * 26, 3, u * 0.9))); return mieszaj(c, ZIEMIA, 0.5 * krok(-L + 0.35, -L, u)); }; // jaśniejsze smugi po kółkach biegną w górę płyty
  pole(q, SKOS, (a, b) => { const u = -L + l * a; return [u, Math.max(0.001, skosY(u) - 0.007), (b * 2 - 1) * W]; }, N, 4, 4, 'lany', () => [0.02, 0.02, 0.02]); // spoiny
  for (let i = 0; i < n; i++) { const v0 = -W + i * D + (i ? s : 0), v1 = -W + (i + 1) * D - (i < n - 1 ? s : 0); for (let j = 0; j < m; j++) { const u0 = -L + (l * j) / m + (j ? s : 0), u1 = -L + (l * (j + 1)) / m - s; pole(q, SKOS, (a, b) => { const u = u0 + (u1 - u0) * a; return [u, skosY(u) + 0.002, v0 + (v1 - v0) * b]; }, N, 6, 7, 'granit', kol); }
    pole(q, SKOS, (a, b) => [-polka + s + (polka - s) * a, h + 0.002, v0 + (v1 - v0) * b], [0, 1, 0], 2, 6, 'granit', kol); }
  for (const k of [-1, 1]) { pole(q, SKOS, (a, b) => { const u = -L + l * a; return [u, (skosY(u) + 0.002) * b, k * W]; }, [0, 0, k], 10, 4, 'granit', (u, y, v) => mieszaj(CIEMNY.map((c) => c * (0.8 + 0.5 * szum(u * 6, y * 6, k))), ZIEMIA, 0.6 * krok(0.14, 0, y))); pole(q, SKOS, (a, b) => [-polka + polka * a, (h + 0.002) * b, k * W], [0, 0, k], 2, 4, 'granit', (u, y) => mieszaj(CIEMNY, ZIEMIA, 0.6 * krok(0.14, 0, y))); }
  const c = new Carver(SKOS); c.mb = q; const st = mat('stal', 0x8f9496); c.box(-polka - 0.02, -polka + 0.03, -W, W, h - 0.02, h + 0.006, st); // stalowy kątownik na załamaniu
}
export function palacSpoty({ propMaterial }) {
  const siatka = (f, nazwa, at) => { const m = new MeshBuilder(true); f(m); const c = new Carver(); c.mb = m; const o = c.mesh(propMaterial); o.name = nazwa; o.boundingSphere = o.geometry.boundingSphere; o.userData.lod = { at, near: o.geometry, far: null }; return o; };
  markGround({ grass: [], lines: [], beds: [], cover: spotyPalacuSolids().filter((s) => s.y1 < 1.2 && s.id !== 'łańcuch').map((s) => [s.rings[0]]) });
  return [siatka((m) => { donica(m); stopy(m); bloki(m); }, 'donica przy portyku', 150), siatka(plotek, 'słupki z łańcuchem', 90), siatka(lawy, 'ławy przy PKP', 150), siatka(bariery, 'bariery przy TR', 150), siatka(skos, 'skos przy metrze', 170)];
}
