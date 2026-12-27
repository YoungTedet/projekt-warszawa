// Szklane skrzydła nad zejściami do stacji Świętokrzyska, windy metra i żaluzje czerpni (dane: landmarks/metro-centrum.js).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Carver } from './rzezbiarz.js';
import { Glass } from './szklo.js';
import { szyba } from '../../world/tworzywo.js';
import { SHEDS, LIFTS, VENTS } from '../metro-centrum.js';
import { mat } from '../../world/przedmioty.js';
import { Zestaw, klocek, deska, krazek, rura, M, X, Y } from './druk-miasta.js';
import { wejscieWindy, kabina } from './winda.js';

const GRANITE = mat('granit', 0x2c2b2c), SPINE = mat('lakier', 0x6d655b), RED = mat('lakier', 0xc3172b), YELLOW = mat('lakier', 0xf2b61c), STEEL = mat('stal', 0x8f9496), DARK = mat('lakier', 0x24272a), STONE = mat('granit', 0x8b8984), TINT = szyba({ color: 0xcdbb00, opacity: 0.72 });
const SKRZYDLA = szyba({ color: 0x8fbfc0, opacity: 0.24 });
// Okrągły znak metra: żółta tarcza z czerwoną obwódką i literą M, z obu stron. Leży w płaszczyźnie (v, y).
function znak(C, u, y) {
  const n = 28, P = (r, i) => [Math.cos((i / n) * 2 * Math.PI) * r, Math.sin((i / n) * 2 * Math.PI) * r], R = 0.47, M = [[[-0.27, -0.2], [-0.14, 0.21]], [[-0.14, 0.21], [0, -0.1]], [[0, -0.1], [0.14, 0.21]], [[0.14, 0.21], [0.27, -0.2]]];
  for (const k of [-1, 1]) {
    const q = (d, pts, c) => { const a = pts.map(([v, h]) => [u + k * d, y + h, v * -k]); C.face(a, c, [k, 0, 0]); };
    for (let i = 0; i < n; i++) { q(0.05, [[0, 0], P(R, i), P(R, i + 1)], RED); q(0.056, [[0, 0], P(R * 0.9, i), P(R * 0.9, i + 1)], YELLOW); }
    for (const [a, b] of M) { const w = 0.055; q(0.062, [[a[0] - w, a[1]], [b[0] - w, b[1]], [b[0] + w, b[1]], [a[0] + w, a[1]]], RED); }
  }
  for (let i = 0; i < n; i++) { const a = P(R, i), b = P(R, i + 1); C.face([[u - 0.05, y + a[1], a[0]], [u - 0.05, y + b[1], b[0]], [u + 0.05, y + b[1], b[0]], [u + 0.05, y + a[1], a[0]]], RED, [0, a[1] + b[1], a[0] + b[0]]); }
}
// Drzwi techniczne czerpni: ościeżnica, dwa zawiasy, żaluzja, klamka z zamkiem i tabliczki.
function drzwiCzerpni(G, d) {
  const O = mat('lakier', 0x59604f), K = mat('lakier', 0x6d7468); for (const s of [-1, 1]) G.push(klocek(0.07, 2.16, 0.07, s * 0.535, 1.08, 0.03, O, 0.01, 1)); G.push(klocek(1.14, 0.07, 0.07, 0, 2.185, 0.03, O, 0.01, 1), klocek(0.99, 2.1, 0.03, 0, 1.08, 0.035, K, 0.008, 1), klocek(1.1, 0.03, 0.12, 0, 0.015, 0.05, M.ocynk, 0.006, 1));
  for (let i = 0; i < 9; i++) G.push(deska(0.6, 0.035, 0.022, 0, 0.32 + i * 0.05, 0.056, O)); for (const y of [0.35, 1.8]) G.push(rura([[-0.51, y - 0.06, 0.06], [-0.51, y + 0.06, 0.06]], 0.014, M.stal, 0, 8));
  G.push(klocek(0.045, 0.2, 0.014, 0.41, 1.08, 0.056, M.stal, 0.005, 1), rura([[0.41, 1.12, 0.06], [0.41, 1.12, 0.11], [0.28, 1.12, 0.11]], 0.01, M.stal, 0.02, 8), krazek(0.014, 0.012, 0.41, 1.03, 0.062, M.jasna, 'z', 10)); d.add([0, 1.6, 0.0505], X, Y, 0.56, 0.175, 'wstep'); d.add([0, 0.42, 0.0508], X, Y, 0.97, 0.7, 'brud'); d.add([0.02, 1.15, 0.0508], X, Y, 0.9, 0.3, 'rysy');
}
export default function metroCentrum({ propMaterial, lampMaterial }) {
  if (!LIFTS.length) return [];
  const list = [], glow = [], tinted = new Glass(), wing = new Glass(), clear = new Glass(), LIGHT = new THREE.Color(3, 2.9, 2.6);
  for (const g of SHEDS) { // przekrój w kształcie litery M: pochylone ściany, dwa szczyty i dolina pośrodku; szkło opada ku tyłowi (film i5hZqPJ1_Lg, 2:45–4:15)
    const angle = (Math.atan2(g.uz, g.ux) * 180) / Math.PI, at = { x: g.x, z: g.z, angle }, C = new Carver(at), h = g.w / 2 + 0.05, L = g.L, N = Math.max(3, Math.round(L / 1.9)), BASE = 1.05;
    const W = (u, y, v) => { const [x, z] = C.world(u, v); return [x, y, z]; }, at0 = (u) => 1 - Math.max(0, u) / L;
    const foot = (u, k) => [u, BASE, k * h], peak = (u, k) => [u - 0.9 * at0(u), 2.5 + (g.h - 2.5) * at0(u), k * h * 0.72], dale = (u) => [u + 0.35 * at0(u), 2.15 + (g.h * 0.68 - 2.15) * at0(u), 0];
    for (const k of [-1, 1]) {
      C.box(0, L, k * h - 0.11, k * h + 0.11, 0, BASE, GRANITE); C.box(0, L, k * h - 0.14, k * h + 0.14, BASE - 0.05, BASE, STEEL);
      { const n = 14, Q = (i) => { const f = (i / n) * Math.PI / 2; return [-0.98 * Math.sin(f), BASE * Math.cos(f)]; }, v0 = k * h - 0.16, v1 = k * h + 0.16; // zaokrąglony kamienny policzek przy zejściu
        for (let i = 0; i < n; i++) { const [a, ya] = Q(i), [b, yb] = Q(i + 1), f = ((i + 0.5) / n) * Math.PI / 2; C.face([[a, ya, v0], [b, yb, v0], [b, yb, v1], [a, ya, v1]], STONE, [-Math.sin(f), Math.cos(f), 0]); for (const [v, o] of [[v0, -1], [v1, 1]]) C.face([[0, 0, v], [a, ya, v], [b, yb, v]], STONE, [0, 0, o]); } }
      for (let i = 0; i <= N; i++) { const u = (L * i) / N, r = i % N ? 0.07 : 0.13; C.bar(foot(u, k), peak(u, k), r, STEEL); C.bar(peak(u, k), dale(u), r, STEEL); if (i < N) { const q = (L * (i + 1)) / N; C.bar(foot(u, k), peak(q, k), 0.05, STEEL); C.bar(peak(u, k), dale(q), 0.05, STEEL); } }
      C.bar(peak(0, k), peak(L, k), 0.11, STEEL); const mid = (u) => foot(u, k).map((c, i) => (c + peak(u, k)[i]) / 2); C.bar(mid(0), mid(L), 0.05, STEEL);
      const f = (a) => W(...a), up = (a) => W(a[0], a[1] + 0.07, a[2]), out = (a) => W(a[0], a[1], a[2] + k * 0.07);
      wing.face(out(foot(0, k)), out(foot(L, k)), out(peak(L, k)), out(peak(0, k))); wing.face(up(peak(0, k)), up(peak(L, k)), up(dale(L)), up(dale(0)));
      wing.face(f(foot(L, k)), f([L, BASE, 0]), f(dale(L)), f(peak(L, k)));
    }
    C.box(L - 0.2, L, -h, h, 0, BASE, GRANITE);
    const back = [L - 0.3, BASE, 0], S = [0, 1, 2, 3, 4, 5, 6].map((i) => { const t = i / 6, d = dale(L * (1 - t)); return [d[0], back[1] + (d[1] - 0.12 - back[1]) * Math.min(1, 0.25 + t * 1.1) , 0]; }); C.bar(back, S[0], 0.3, SPINE); for (let i = 0; i < 6; i++) C.bar(S[i], S[i + 1], 0.3 - i * 0.015, SPINE); // gięty dźwigar pod doliną
    znak(C, dale(0)[0] - 0.3, dale(0)[1] + 0.1);
    const lamp = new Carver(at); for (let u = 1.2; u < L - 1; u += 2.2) lamp.box(u, u + 1.1, -0.05, 0.05, dale(u + 1.1)[1] - 0.44, dale(u + 1.1)[1] - 0.4, LIGHT, { bottom: true });
    glow.push(lamp.mb.build()); list.push(C.mb.build());
  }
  const S = new Zestaw(), przod = (q, k, u, fn) => { const a = q.a + (k > 0 ? 0 : Math.PI); S.dodaj(q.x + Math.cos(a) * u, q.z + Math.sin(a) * u, (a * 180) / Math.PI - 90, fn); }; // przód w stronę k·u
  for (const q of LIFTS) { // szyb ze szkła, w środku kabina na parterze; drzwi od węższej strony
    const at = { x: q.x, z: q.z, angle: (q.a * 180) / Math.PI }, C = new Carver(at), u = q.w / 2 - 0.08, v = q.d / 2 - 0.08, H = q.h ?? 3.15, W = (a, y, b) => { const [x, z] = C.world(a, b); return [x, y, z]; }, G = q.tint ? tinted : clear;
    if (!q.real) { for (const b of [-1, 1]) C.box(-u - 0.08, u + 0.08, Math.min(b * (v - 0.08), b * (v + 0.08)), Math.max(b * (v - 0.08), b * (v + 0.08)), 0, 0.12, STONE); C.box(-u - 0.08, -u + 0.08, -v, v, 0, 0.12, STONE); } C.box(-u - 0.12, u + 0.12, -v - 0.12, v + 0.12, H, H + 0.16, DARK, { bottom: true });
    for (const a of [-u, u]) for (const b of [-v, v]) C.bar([a, 0.1, b], [a, H, b], 0.09, STEEL);
    if (q.real) { // prawdziwa winda: kabinę i drzwi rysuje stacja, tu jest szklana obudowa z przejściem
      const [c, s] = q.real.F.along(0), k = (Math.cos(q.a) * c + Math.sin(q.a) * s) * (q.real.stops.at(-1).door === 's1' ? 1 : -1) > 0 ? 1 : -1;
      for (const b of [-v, v]) { G.face(W(-u, 0.05, b), W(u, 0.05, b), W(u, H, b), W(-u, H, b)); for (const y of [0.06, 1.05, 2.25]) C.bar([-u, y, b], [u, y, b], 0.05, STEEL); }
      G.face(W(-k * u, 0.05, -v), W(-k * u, 0.05, v), W(-k * u, H, v), W(-k * u, H, -v)); C.bar([-k * u, 1.05, -v], [-k * u, 1.05, v], 0.05, STEEL);
      for (const b of [-1, 1]) C.box(k * u - 0.04, k * u + 0.04, Math.min(b * 0.62, b * v), Math.max(b * 0.62, b * v), 0, H, 0x6f7376); C.box(k * u - 0.04, k * u + 0.04, -0.62, 0.62, 2.22, H, DARK);
      przod(q, k, u + 0.04, (G, d) => wejscieWindy(G, d, { w: 0.62, h: 2.2, odstep: 0.17, tablica: H > 3 ? 2.72 : 2.6, skrzydla: false, rama: false }));
      const lamp = new Carver(at); lamp.box(-0.3, 0.3, -0.2, 0.2, H - 0.03, H - 0.01, LIGHT, { bottom: true }); glow.push(lamp.mb.build()); list.push(C.mb.build()); continue;
    }
    for (const y of [1.05, 2.25]) { for (const b of [-v, v]) C.bar([-u, y, b], [u, y, b], 0.05, STEEL); C.bar([-u, y, -v], [-u, y, v], 0.05, STEEL); }
    for (const b of [-v, v]) G.face(W(-u, 0.12, b), W(u, 0.12, b), W(u, H, b), W(-u, H, b)); G.face(W(-u, 0.12, -v), W(-u, 0.12, v), W(-u, H, v), W(-u, H, -v));
    const s = Math.min(0.55, v - 0.15); for (const k of [-1, 1]) C.box(u - 0.04, u + 0.04, k * s, k * v, 0.12, H, 0x6f7376); C.box(u - 0.04, u + 0.04, -s, s, 2.15, H, DARK);
    C.box(u - 0.04, u + 0.04, -s, s, 0, 0.02, STEEL); przod(q, 1, u + 0.04, (G, d) => wejscieWindy(G, d, { w: s, h: 2.13, odstep: Math.min(0.2, (v - s) / 2 + 0.03), tablica: 2.72 })); S.dodaj(q.x, q.z, (q.a * 180) / Math.PI - 90, (G, d) => kabina(G, d, 2 * v - 0.36, 2 * u - 0.4));
    const lamp = new Carver(at); lamp.box(-0.3, 0.3, -0.2, 0.2, 2.27, 2.29, LIGHT, { bottom: true }); glow.push(lamp.mb.build()); list.push(C.mb.build());
  }
  for (const q of VENTS) { // żaluzje na wszystkich ścianach i drzwi techniczne
    const C = new Carver({ x: q.x, z: q.z, angle: (q.a * 180) / Math.PI });
    for (const [dir, plane, half] of [['S', q.w / 2, q.d / 2], ['N', -q.w / 2, q.d / 2], ['W', q.d / 2, q.w / 2], ['E', -q.d / 2, q.w / 2]]) {
      const t = half - 0.45; if (t < 0.3) continue; C.panel(dir, plane, -t, t, q.h - 2.1, q.h - 0.4, 0x3c403d, undefined, 0.02);
      for (let y = q.h - 2.0; y < q.h - 0.45; y += 0.2) C.panel(dir, plane, -t, t, y, y + 0.11, 0x8c9484, undefined, 0.06);
    }
    list.push(C.mb.build()); S.dodaj(...C.world(0, q.d / 2), (q.a * 180) / Math.PI, drzwiCzerpni);
  }
  const m = new THREE.Mesh(mergeGeometries(list), propMaterial); m.castShadow = m.receiveShadow = true; m.name = 'metro Świętokrzyska'; m.geometry.computeBoundingSphere();
  const roof = tinted.mesh('żółte szkło metra'); roof.material = TINT; const skrzydla = wing.mesh('szkło skrzydeł metra'); skrzydla.material = SKRZYDLA;
  const out = [m, new THREE.Mesh(mergeGeometries(glow), lampMaterial), roof, skrzydla, ...S.siatki('windy metra', 90)]; if (clear.p.length) out.push(clear.mesh('szkło wind')); return out;
}
