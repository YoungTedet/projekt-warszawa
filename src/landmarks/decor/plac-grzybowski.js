// Plac Grzybowski z bliska: nawierzchnie, staw z kamiennym brzegiem i kładkami, stopnie, granitowe murki i kostki, drewniane ławy, donice, słupki, plansze.
// Miejsca i wymiary: ../plac-grzybowski.js, teren i obrys wody: geo/staw.js, wygląd: docs/referencje-plac-grzybowski.md. Kamienie przy wodzie liczymy w wysokościach bezwzględnych (`naGrunt`), bo teren pod nimi opada.
import * as THREE from 'three';
import earcut from 'earcut';
import { Carver } from './rzezbiarz.js';
import { blok, mieszaj, ZIEMIA } from './palac-plac.js';
import { groundMaterial } from './plac-centralny.js';
import { MeshBuilder, polygon } from '../../world/geometry.js';
import { matColor } from '../../world/przedmioty.js';
import { markGround } from '../../world/grass.js';
import { water } from '../../world/fountains.js';
import { dopasuj } from '../../world/na-terenie.js';
import { subtract } from '../../underground/render.js';
import { TEX } from '../../world/textures.js';
import { teren } from '../../obszar.js';
import { inPolygon, signedArea } from '../../geo/polygon.js';
import { DOLNY, DNO, LUSTRO, STAW, SCHODY, STOPNI, WZNOS, KLADKI, naSchodach } from '../../geo/staw.js';
import { KAT, PLYTA, DOLNA, RABATY, SKRZYNIE, DESKI, NA_MURKU, KOSTKI, DONICE, SLUPKI_PLACU, SLUPEK, SWIECACE, LAMPKA, KOSZE_PLACU, KOSZ, PLANSZE, ZWIR, BLOKI } from '../plac-grzybowski.js';
import { os } from '../palac-plac.js';

const F = (v) => v.toFixed(3), los = (i) => { const s = Math.sin(i * 12.9898 + 4.1) * 43758.5453; return s - Math.floor(s); };
const CIEMNY = [0.078, 0.080, 0.085], SZARY = [0.205, 0.205, 0.20], PLOWY = [0.36, 0.345, 0.315], JASNY = [0.45, 0.445, 0.425], WISNIA = [0.135, 0.040, 0.026], ORZECH = [0.125, 0.066, 0.040], SZARE_DREWNO = [0.235, 0.205, 0.175], SOSNA = [0.47, 0.285, 0.145];
const OSIE = `vec2 dp = gp - vec2(${F(SCHODY.x)}, ${F(SCHODY.z)}), q = vec2(dot(dp, vec2(${SCHODY.a.map(F)})), dot(dp, vec2(${SCHODY.b.map(F)}))), tx = dFdx(q), ty = dFdy(q); float tex = texOn(), big = nFbm(gp * 0.13), w = gpw * 0.7;`;
// Płyta: szare płyty 0,9 × 0,45 m, w poprzek i wzdłuż pasy z ciemnego bazaltu, porozrzucane ciemne prostokąty i wąskie odwodnienie wzdłuż stopni.
const PLYTY = `${OSIE} vec2 s = bricks(q.yx, vec2(0.9, 0.45), 0.004, 0.5); vec2 id = floor(q.yx / vec2(0.9, 0.45)); float t = mix(0.5, s.x, fade(1.4));
  vec2 g = abs(mod(q + vec2(3.2, 4.4), vec2(11.7, 9.9)) - vec2(5.85, 4.95)); float pas = 1. - smoothstep(0.42 - w, 0.42 + w, min(g.x, g.y));
  { vec2 c = floor(q / vec2(3.6, 2.7)), f = fract(q / vec2(3.6, 2.7)) * vec2(3.6, 2.7) - vec2(0.45, 0.9), r = vec2(0.9 + 0.45 * floor(nHash(c + 3.) * 2.), 0.9); vec2 e = min(f, r - f); pas = max(pas, step(0.80, nHash(c + 11.)) * smoothstep(-w, w, min(e.x, e.y))); }
  if (pas > 0.) { vec2 k = bricks(q, vec2(0.45, 0.225), 0.004, 0.5); s = mix(s, k, pas); }
  col = mix(vec3(0.300, 0.298, 0.292), vec3(0.395, 0.390, 0.378), t); col = mix(col, vec3(0.120, 0.121, 0.124) * (0.85 + 0.35 * t), pas); col *= 1. - 0.42 * s.y * fade(5.);
  float rynna = abs(q.y + 3.05); col = mix(col, vec3(0.30, 0.30, 0.295), 1. - smoothstep(0.13 - w, 0.13 + w, rynna)); col = mix(col, vec3(0.02), (1. - smoothstep(0.012, 0.018 + w, abs(rynna - 0.03))) * fade(8.));
  col *= 0.84 + 0.30 * big; col *= 1. - 0.22 * smoothstep(0.52, 0.72, nFbm(gp * 0.7 + 5.)); { vec2 a = gp * 4.; col *= 1. - 0.30 * step(0.93, nHash(floor(a))) * (1. - smoothstep(0.05, 0.09, length(fract(a) - 0.5))) * fade(16.); }
  if (tex > 0.) { vec4 r = texCell(${TEX.granit}, q, id, tx, ty); col *= mix(1., r.x, 0.75 * tex * (1. - smoothstep(0.006, 0.03, gpw))); }`;
// Ścieżki przy wodzie: jasna nawierzchnia mineralna z drobnym kruszywem i kilkoma pęknięciami.
const MINERAL = `${OSIE} float f = nFbm(gp * 1.7), k = nHash(floor(gp * 85.)), k2 = nHash(floor(gp * 34.) + 7.); col = mix(vec3(0.335, 0.305, 0.258), vec3(0.420, 0.388, 0.335), big * 0.6 + f * 0.4);
  col *= 1. + (k - 0.5) * 0.34 * fade(85.) + (k2 - 0.5) * 0.20 * fade(34.); col *= 1. - 0.20 * smoothstep(0.5, 0.75, nFbm(gp * 0.5 + 9.));
  float p = abs(nVal(gp * 0.33 + 3.) + 0.22 * nVal(gp * 2.1) - 0.60); col *= 1. - 0.45 * (1. - smoothstep(0.0015, 0.005 + w * 0.5, p)) * step(0.55, nVal(gp * 0.12 + 40.)) * fade(3.);
  if (tex > 0.) col *= mix(1., texWide(${TEX.tluczen}, gp * 2.2, tx * 2.2, ty * 2.2).x, 0.35 * tex);`;
const ZWIROWE = `vec2 tx = dFdx(gp), ty = dFdy(gp); vec2 a = gp * 13., c = floor(a), f = fract(a) - 0.5 - (vec2(nHash(c), nHash(c + 9.)) - 0.5) * 0.4; float h = nHash(c + 3.), o = 1. - smoothstep(0.24, 0.42, length(f)); col = mix(vec3(0.13, 0.115, 0.095), mix(vec3(0.33, 0.29, 0.23), vec3(0.56, 0.51, 0.43), h), mix(0.75, o, fade(10.))); col *= 0.8 + 0.4 * nFbm(gp * 2.); if (texOn() > 0.) col *= mix(1., texWide(${TEX.tluczen}, gp, tx, ty).x, 0.5 * texOn());`;

const plaska = (polys, body, nazwa, order, uniforms, eps = 0.008) => { const mb = new MeshBuilder(), bialy = new THREE.Color(1, 1, 1); for (const r of polys) polygon(mb, earcut, [r], 0, bialy, []); const m = new THREE.Mesh(dopasuj(mb.build(), eps), groundMaterial(nazwa, body, uniforms)); m.renderOrder = order; m.receiveShadow = true; m.name = `plac Grzybowski: ${nazwa}`; m.geometry.computeBoundingSphere(); m.userData.lod = { at: 420, near: m.geometry, far: null }; return m; };
// Wysokość bezwzględna → nad gruntem; to, co wpada w ziemię, zostaje na jej powierzchni (ujemne y oznacza podziemie).
const naGrunt = (q) => { for (let i = 0; i < q.p.length; i += 3) q.p[i + 1] = Math.max(0, q.p[i + 1] - teren.y(q.p[i], q.p[i + 2])); };

function murki(q, city) { // granitowe murki z wpuszczonym drewnem
  const C = matColor('granit', ...CIEMNY), D = matColor('granit', ...mieszaj(CIEMNY, ZIEMIA, 0.5)), G = matColor('granit', ...CIEMNY.map((v) => v * 1.5));
  for (const t of Object.values(city.tiles)) for (const f of t.fences ?? []) if (f.g) {
    let p = []; for (let i = 0; i < f.p.length; i += 2) { const a = [f.p[i] / 100, f.p[i + 1] / 100], l = p.at(-1); if (!l || Math.hypot(a[0] - l[0], a[1] - l[1]) > 0.05) p.push(a); }
    const kolo = Math.hypot(p[0][0] - p.at(-1)[0], p[0][1] - p.at(-1)[1]) < 0.06, h = f.h / 100; if (kolo) p.pop(); if (p.length < 2) continue;
    if (!kolo) { const l = p.map((a, i) => { const b = p[Math.max(0, i - 1)], c = p[Math.min(p.length - 1, i + 1)], L = Math.hypot(c[0] - b[0], c[1] - b[1]) || 1; return [-(c[1] - b[1]) / L, (c[0] - b[0]) / L]; }); p = [...p.map((a, i) => [a[0] + l[i][0] * 0.02, a[1] + l[i][1] * 0.02]), ...p.map((a, i) => [a[0] - l[i][0] * 0.02, a[1] - l[i][1] * 0.02]).reverse()]; }
    if (signedArea(p) < 0) p.reverse(); const n = p.length, N = p.map((a, i) => { const b = p[(i + n - 1) % n], c = p[(i + 1) % n], u = (s, e) => { const L = Math.hypot(e[0] - s[0], e[1] - s[1]) || 1; return [(e[1] - s[1]) / L, -(e[0] - s[0]) / L]; }, A = u(b, a), B = u(a, c), k = 1 / Math.max(0.35, 1 + A[0] * B[0] + A[1] * B[1]); return [(A[0] + B[0]) * k, (A[1] + B[1]) * k]; }), at = (i, o) => [p[i][0] + N[i][0] * o, p[i][1] + N[i][1] * o];
    polygon(q, earcut, [p.map((_, i) => at(i, 0.115))], h, G, [0, 0, -1, 0.31]);
    p.forEach((_, i) => { const j = (i + 1) % n, a = at(i, 0.125), b = at(j, 0.125), a2 = at(i, 0.115), b2 = at(j, 0.115), L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = (b[1] - a[1]) / L, nz = -(b[0] - a[0]) / L;
      for (const [A, B, y0, y1, c0, c1, ny] of [[a, b, 0, 0.16, D, C, 0], [a, b, 0.16, h - 0.01, C, C, 0], [a2, b2, h - 0.01, h, C, G, 0.7]]) { const [P, Q] = ny ? [a, b] : [A, B], v = [q.vert(P[0], y0, P[1], nx, ny, nz, c0, 0, 0, -1, 0.31), q.vert(Q[0], y0, Q[1], nx, ny, nz, c0, 0, 0, -1, 0.31), q.vert(B[0], y1, B[1], nx, ny, nz, c1, 0, 0, -1, 0.31), q.vert(A[0], y1, A[1], nx, ny, nz, c1, 0, 0, -1, 0.31)]; q.tri(v[0], v[2], v[1]); q.tri(v[0], v[3], v[2]); } });
    for (const [x, z] of NA_MURKU) { // najbliższy długi bok w zasięgu metra
      let naj = 1, B = null; p.forEach((a, i) => { const b = p[(i + 1) % n], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 2.4) return; const ux = (b[0] - a[0]) / L, uz = (b[1] - a[1]) / L, t = Math.max(1.05, Math.min(L - 1.05, (x - a[0]) * ux + (z - a[1]) * uz)), d = Math.hypot(a[0] + ux * t - x, a[1] + uz * t - z); if (d < naj) { naj = d; B = { x: a[0] + ux * t, z: a[1] + uz * t, k: Math.atan2(uz, ux) }; } }); if (!B) continue;
      const c = new Carver({ x: B.x, z: B.z, angle: (B.k * 180) / Math.PI }); c.mb = q; for (let i = 0; i < 5; i++) c.box(-0.98, 0.98, -0.11 + i * 0.105, -0.018 + i * 0.105, h - 0.01, h + 0.032, matColor('drewno', ...ORZECH.map((v) => v * (1.2 + 0.5 * los(i + x))))); c.box(-0.98, 0.98, -0.155, -0.122, h - 0.13, h + 0.03, matColor('drewno', ...ORZECH.map((v) => v * 1.35)));
    }
  }
}
function brzeg(q) { // kamienny brzeg: każdy odcinek obrysu to czoło płyty sięgającej od wody w głąb ścieżki
  const n = STAW.length, r = signedArea(STAW) > 0 ? STAW : [...STAW].reverse(), c = new Carver();
  r.forEach((a, i) => { const b = r[(i + 1) % n], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 0.04) return; const ux = (b[0] - a[0]) / L, uz = (b[1] - a[1]) / L, nx = uz, nz = -ux, h = los(i * 3), m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; let d = 0.72 + 0.5 * h;
    for (let s = 0.1; s < d; s += 0.08) if (inPolygon(m[0] + nx * s, m[1] + nz * s, [r])) d = s - 0.09; if (d < 0.1) d = 0.1; const y = DOLNY + 0.018 + 0.03 * los(i * 7 + 1), K = matColor('granit', ...mieszaj(SZARY, CIEMNY, 0.25 + 0.5 * los(i * 5)).map((v) => v * (0.85 + 0.4 * h))), M = matColor('granit', ...CIEMNY.map((v) => v * 0.5)), e = 0.004, p = (s, t, Y) => [a[0] + ux * s + nx * t, Y, a[1] + uz * s + nz * t];
    c.mb = q; const s0 = -(L > 0.3 ? 0.10 : 0), s1 = L - s0; c.face([p(s0, -0.03, y), p(s1, -0.03, y), p(s1, d, y), p(s0, d, y)], K, [0, 1, 0]); c.face([p(s0, -0.03, y), p(s1, -0.03, y), p(s1, -0.03, y - 0.07), p(s0, -0.03, y - 0.07)], K, [-nx, 0, -nz]); c.face([p(0, -0.028, y - 0.07), p(L, -0.028, y - 0.07), p(L, -0.028, DNO), p(0, -0.028, DNO)], M, [-nx, 0, -nz]);
    c.face([p(s0, d, y), p(s1, d, y), p(s1, d, DOLNY), p(s0, d, DOLNY)], K, [nx, 0, nz]); for (const [s, k] of [[s0 + e, -1], [s1 - e, 1]]) c.face([p(s, -0.03, y), p(s, d, y), p(s, d, DOLNY), p(s, -0.03, DOLNY)], K, [ux * k, 0, uz * k]); });
}
function stopnie(q) { // belki kamienne różnej długości; każda wystaje nad podstopnicę, więc zakrywa pochyły kawałek terenu
  const { a0, a1, stopien: S } = SCHODY, o = os(SCHODY.x, SCHODY.z, KAT); // u na północ, v od wody (naSchodach: b = −v albo v)
  const znak = Math.sign(o.l(...naSchodach(0, 1))[1]); let k = 0;
  for (let i = 0; i <= STOPNI; i++) { let a = a0; while (a < a1 - 0.05) { const l = Math.min(a1 - a, 1.1 + 1.5 * los(++k)), e = a1 - a - l < 0.5 ? a1 : a + l, wys = 0.09 * (los(k * 3) - 0.35), b0 = i ? (i - 1) * S + 0.20 : -0.62, b1 = (i < STOPNI ? i * S + 0.26 : (i - 1) * S + 0.92) + wys, y = -WZNOS * i + 0.012 + 0.012 * los(k * 9), v = [b0 * znak, b1 * znak].sort((x, w) => x - w);
    const kol = mieszaj(PLOWY, SZARY, Math.min(1, i * 0.17 + 0.35 * los(k * 5))).map((c) => c * (0.86 + 0.28 * los(k * 2))); blok(q, o, [a + 0.006, e - 0.006, v[0], v[1], y - 0.17, y], 'granit', kol, { r: 0.008, oczko: 0.7, u: [a, e] }); a = e; } }
  // Kilka belek leży luźno na stopniach i wchodzi nad wodę, jak na zdjęciu z sierpnia 2021.
  for (const [a, i, l] of [[-6.6, 4, 1.9], [-4.4, 5, 2.4], [-1.2, 4, 1.6], [0.8, 5, 2.1], [3.7, 3, 1.8], [5.9, 5, 2.2], [-7.7, 2, 1.7]]) { const b = i * S - 0.18, y = -WZNOS * i + 0.17, v = [b * znak, (b + 0.42) * znak].sort((x, w) => x - w); blok(q, o, [a, a + l, v[0], v[1], y - 0.2, y], 'granit', mieszaj(SZARY, CIEMNY, 0.4 * los(i + a)), { r: 0.01, oczko: 0.7 }); }
}
function kladki(q) {
  const D = (i) => matColor('drewno', ...SZARE_DREWNO.map((v) => v * (0.62 + 0.42 * los(i)))), c = new Carver(); c.mb = q;
  KLADKI.forEach((K, k) => { const n = 13, y = DOLNY + 0.045, p = (s, t, Y) => { const [x, z] = K.at(s, t); return [x, Y, z]; };
    for (let i = 0; i < n; i++) { const t = (j, e) => [-K.w0 + (2 * K.w0 * (j + e)) / n, -K.w1 + (2 * K.w1 * (j + e)) / n], [a, b] = t(i, 0.06), [a2, b2] = t(i, 0.94), C = D(i + k * 20); for (let m = 0; m < 2; m++) { const s0 = m ? K.L * (i % 2 ? 0.42 : 0.58) + 0.004 : 0, s1 = m ? K.L : K.L * (i % 2 ? 0.42 : 0.58), f = (s, u, v) => u + ((v - u) * s) / K.L; c.face([p(s0, f(s0, a, b), y), p(s1, f(s1, a, b), y), p(s1, f(s1, a2, b2), y), p(s0, f(s0, a2, b2), y)], C, [0, 1, 0]); }
      for (const [s, z] of [[0, -1], [K.L, 1]]) c.face([p(s, s ? b : a, y), p(s, s ? b2 : a2, y), p(s, s ? b2 : a2, DOLNY), p(s, s ? b : a, DOLNY)], C, [K.u[0] * z, 0, K.u[1] * z]); }
    c.face([p(0, -K.w0, y - 0.03), p(K.L, -K.w1, y - 0.03), p(K.L, K.w1, y - 0.03), p(0, K.w0, y - 0.03)], matColor('drewno', 0.012, 0.010, 0.008), [0, 1, 0]); // cień w szczelinach
    for (const z of [-1, 1]) c.face([p(0, z * K.w0, y), p(K.L, z * K.w1, y), p(K.L, z * K.w1, DNO), p(0, z * K.w0, DNO)], matColor('drewno', ...SZARE_DREWNO.map((v) => v * 0.45)), [-K.u[1] * z, 0, K.u[0] * z]); });
}
function meble(q) {
  const rz = (o) => { const c = new Carver(o); c.mb = q; return c; }, dr = (k, i) => matColor('drewno', ...k.map((v) => v * (0.78 + 0.5 * los(i)))), czarny = matColor('lakier', 0.022, 0.023, 0.026);
  SKRZYNIE.lista.forEach((o, n) => { const c = rz(o), { L, W, h } = SKRZYNIE, m = 0.012, kon = L - 0.42; c.box(-L + 0.04, L - 0.04, -W + 0.04, W - 0.04, 0, h - 0.05, czarny); // skrzynia z desek na ciemnej ramie, jeden koniec z granitu
    for (let i = 0; i < 4; i++) { const y = 0.03 + i * 0.112; for (const s of [-1, 1]) c.box(-L, kon, s * W, s * (W - 0.035), y, y + 0.1, dr(WISNIA, n * 9 + i + s)); c.box(-L, -L + 0.035, -W + 0.036, W - 0.036, y, y + 0.1, dr(WISNIA, n * 7 + i)); }
    for (let i = 0; i < 6; i++) { const v = -W + (i * 2 * W) / 6 + m / 2; c.box(-L, kon, v, v + (2 * W) / 6 - m, h - 0.045, h, dr(WISNIA, n * 5 + i), { top: dr(WISNIA.map((x) => x * 1.35), n * 3 + i) }); } blok(q, o, [kon + 0.01, L, -W, W, 0, h], 'granit', CIEMNY, { r: 0.01 }); });
  DESKI.forEach((o, n) => { const c = rz(o), { L, W, h } = o; // u = kierunek patrzenia
    if (!o.oparcie) { for (let i = 0; i < 6; i++) { const u = -W + i * 0.1; c.box(u, u + 0.085, -L, L, h - 0.05, h, dr(ORZECH, n * 9 + i)); } for (const v of [-L + 0.16, L - 0.16]) c.box(-W + 0.03, W - 0.03, v - 0.05, v + 0.05, 0, h - 0.05, dr(ORZECH, n + v)); c.box(-W + 0.01, W - 0.02, -L + 0.02, L - 0.02, h - 0.13, h - 0.05, dr(ORZECH, n)); return; }
    for (let i = 0; i < 6; i++) { const u = -W + 0.02 + i * 0.1; c.box(u, u + 0.085, -L, L, h - 0.05, h, dr(ORZECH, n * 9 + i)); } for (let i = 0; i < 5; i++) { const y = h + 0.03 + i * 0.1, u = -W - 0.02 - i * 0.028; c.face([[u, y, -L], [u, y, L], [u - 0.025, y + 0.086, L], [u - 0.025, y + 0.086, -L]], dr(ORZECH, n * 7 + i), [1, 0.3, 0]); c.face([[u - 0.04, y, -L], [u - 0.04, y, L], [u - 0.065, y + 0.086, L], [u - 0.065, y + 0.086, -L]], dr(ORZECH, n * 7 + i), [-1, -0.3, 0]); c.face([[u - 0.025, y + 0.086, -L], [u - 0.025, y + 0.086, L], [u - 0.065, y + 0.086, L], [u - 0.065, y + 0.086, -L]], dr(ORZECH, n + i), [0, 1, 0]); }
    for (const v of [-L + 0.14, 0, L - 0.14]) { c.box(-W, W - 0.04, v - 0.04, v + 0.04, 0, h - 0.05, dr(ORZECH, n + v)); c.bar([-W - 0.05, h - 0.06, v], [-W - 0.2, h + 0.52, v], 0.05, czarny); } });
  KOSTKI.forEach((o, i) => blok(q, o, [-o.L, o.L, -o.W, o.W, 0, o.h], 'granit', CIEMNY.map((v) => v * (1 + 0.5 * los(i))), { r: 0.012, slizg: o.L > 0.7 ? ['v0', 'v1'] : [] }));
  BLOKI.forEach((o, i) => blok(q, o, [-o.L, o.L, -o.W, o.W, 0, o.h], 'granit', o.jasny ? JASNY : SZARY, { r: 0.03 + 0.02 * los(i) }));
  DONICE.lista.forEach((o, n) => { const c = rz(o), { a, h } = DONICE; c.box(-a + 0.04, a - 0.04, -a + 0.04, a - 0.04, 0, 0.07, czarny); for (let i = 0; i < 8; i++) { const y = 0.07 + (i * (h - 0.07)) / 8, y1 = y + (h - 0.07) / 8 - 0.008; for (const s of [-1, 1]) { c.box(-a, a, s * a, s * (a - 0.045), y, y1, dr(SOSNA, n * 11 + i)); c.box(s * a, s * (a - 0.045), -a + 0.046, a - 0.046, y, y1, dr(SOSNA, n * 13 + i + 4)); } } for (const s of [-1, 1]) for (const t of [-1, 1]) c.box(s * (a + 0.012), s * (a - 0.05), t * (a + 0.012), t * (a - 0.05), 0.05, h + 0.004, dr(SOSNA.map((v) => v * 0.8), n + s + 2 * t)); c.box(-a + 0.05, a - 0.05, -a + 0.05, a - 0.05, 0.4, h - 0.1, matColor('granit', ...ZIEMIA)); });
  for (const [x, z] of SLUPKI_PLACU) { const c = rz({ x, z, angle: 65 }), { a, h } = SLUPEK; c.box(-a, a, -a, a, 0, h, matColor('lakier', 0.045, 0.047, 0.052)); c.box(-a - 0.03, a + 0.03, -a - 0.03, a + 0.03, 0, 0.012, matColor('stal', 0.2)); }
  for (const [x, z] of SWIECACE) { const c = rz({ x, z }), { r, h } = LAMPKA, G = matColor('lakier', 0.07, 0.075, 0.082); c.lathe(0, 0, [[r, 0], [r, h - 0.2]], 14, G); c.lathe(0, 0, [[r * 0.94, h - 0.2], [r * 0.94, h - 0.035]], 14, matColor('plastik', 0.62, 0.62, 0.58)); c.lathe(0, 0, [[r * 1.04, h - 0.035], [r * 1.04, h - 0.008], [r * 0.95, h], [0, h]], 14, G); }
  for (const [x, z] of KOSZE_PLACU) { const c = rz({ x, z, angle: KAT }), { a, h } = KOSZ, S = matColor('stal', 0.42, 0.42, 0.41); c.box(-a, a, -a, a, 0.05, h - 0.12, S); c.box(-a + 0.03, a - 0.03, -a + 0.03, a - 0.03, 0, 0.05, czarny); c.box(-a + 0.05, a - 0.05, -a + 0.05, a - 0.05, h - 0.12, h - 0.03, matColor('plastik', 0.008)); c.box(-a, a, -a, a, h - 0.03, h, S); for (const s of [-1, 1]) for (const t of [-1, 1]) c.box(s * a, s * (a - 0.03), t * a, t * (a - 0.03), h - 0.12, h - 0.03, S); }
  PLANSZE.lista.forEach((o, n) => { const c = rz(o), { L, h } = PLANSZE, B = matColor('plastik', 0.66, 0.66, 0.64); c.box(-L, L, -0.03, 0.03, 0.04, h, B); c.box(-L, L, -0.05, 0.05, 0, 0.04, czarny); // zmyślone, prawie abstrakcyjne odbitki: pas nieba, dachy i ulica
    for (const s of [-1, 1]) { const v = s * 0.032, T = (u0, u1, y0, y1, k) => c.face([[u0, y0, v], [u1, y0, v], [u1, y1, v], [u0, y1, v]], matColor('plastik', ...k), [0, 0, s]), g = 0.22 + 0.2 * los(n + s); T(-L + 0.09, L - 0.09, 0.86, h - 0.12, [g * 1.5, g * 1.5, g * 1.45]); } 
    for (const s of [-1, 1]) for (let i = 0; i < 6; i++) { const w = (2 * L - 0.18) / 6, u = -L + 0.09 + i * w, y = 1.0 + 0.62 * los(n * 7 + i + s * 3), k = 0.05 + 0.16 * los(n * 5 + i * 3), v = s * 0.034; c.face([[u, 0.86, v], [u + w, 0.86, v], [u + w, y, v], [u, y, v]], matColor('plastik', k, k, k * 0.95), [0, 0, s]); } for (const s of [-1, 1]) for (let i = 0; i < 5; i++) { const y = 0.7 - i * 0.06, v = s * 0.034; c.face([[-L + 0.09, y, v], [(0.35 + 0.5 * los(i + n)) * L, y, v], [(0.35 + 0.5 * los(i + n)) * L, y + 0.022, v], [-L + 0.09, y + 0.022, v]], matColor('plastik', 0.12), [0, 0, s]); } });
}

export function placGrzybowski({ propMaterial, worldUniforms, city }) {
  if (!city?.staw || !teren.siatka) return [];
  const out = [], prawo = (r) => (signedArea(r) > 0 ? r : [...r].reverse());
  out.push(plaska(subtract(prawo(PLYTA), RABATY.map(prawo)), PLYTY, 'płyta', -45.9, worldUniforms), plaska(subtract(prawo(DOLNA), [...RABATY.map(prawo), prawo(STAW)]), MINERAL, 'ścieżki', -45.88, worldUniforms));
  if (ZWIR.length) out.push(plaska(ZWIR.map(([x, z], i) => Array.from({ length: 14 }, (_, k) => { const a = (k / 14) * Math.PI * 2, r = 0.95 + 0.18 * los(i * 14 + k); return [x + Math.cos(a) * r, z + Math.sin(a) * r]; })), ZWIROWE, 'żwir', -45.8, worldUniforms));
  { // tafla: obrys stawu bez kładek, na stałej wysokości
    const mb = new MeshBuilder(), b = new THREE.Color(1, 1, 1); for (const r of subtract(prawo(STAW), KLADKI.map((k) => prawo(k.ring)))) polygon(mb, earcut, [r], LUSTRO - DNO, b, []); const g = mb.build(); g.deleteAttribute('color'); g.setAttribute('aPool', new THREE.Float32BufferAttribute(Array.from({ length: g.attributes.position.count * 4 }, (_, i) => [-184.6, -471.2, 1000, 0][i % 4]), 4));
    const m = new THREE.Mesh(g, water); m.receiveShadow = true; m.name = 'plac Grzybowski: woda'; g.computeBoundingSphere(); m.userData.lod = { at: 420, near: g, far: null }; out.push(m);
  }
  const q = new MeshBuilder(true), k = new MeshBuilder(true); brzeg(k); stopnie(k); kladki(k); naGrunt(k); murki(q, city); meble(q);
  for (const [mb, nazwa, at] of [[k, 'kamienie i kładki', 260], [q, 'meble', 220]]) { const c = new Carver(); c.mb = mb; const m = c.mesh(propMaterial); m.name = `plac Grzybowski: ${nazwa}`; m.boundingSphere = m.geometry.boundingSphere; m.userData.lod = { at, near: m.geometry, far: null }; out.push(m); }
  const pod = [...KOSTKI.map((o) => [o, o.L, o.W]), ...SKRZYNIE.lista.map((o) => [o, SKRZYNIE.L, SKRZYNIE.W]), ...DESKI.map((o) => [o, o.W, o.L])].map(([o, a, b]) => [[-a, -b], [a, -b], [a, b], [-a, b]].map(([u, v]) => o.w(u, v))); markGround({ grass: [], lines: [], beds: [], cover: [...pod, STAW].map((r) => [r]) });
  return out;
}
