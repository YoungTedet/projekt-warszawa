// Wysokie trawy ozdobne w rabatach przy chodnikach: z bliska prawdziwe, wygięte źdźbła i wiechy, dalej karty namalowane z tych samych źdźbeł, więc przejście nie zmienia kształtu.
// Gdzie rosną, liczy src/data/rabaty.js (PLANTS[3]). Gotowych modeli takich traw na wolnej licencji nie znaleziono, dlatego kępa powstaje w kodzie.
import * as THREE from 'three';
import { followMesh, isBed, plantMaterial, naZmianeTrawy } from './grass.js';
import { mipmapy } from './flowers-atlas.js';
import { worldUniforms } from './shared.js';
import { PLANTS } from '../data/rabaty.js';

const FAR = 130, KAFEL = 256, POLE = 1.9; // zasięg kart, bok pola atlasu (px) i ile metrów pokazuje
// Gatunki: długość i odchylenie źdźbeł, opad pod ciężarem, barwy liniowe [nasada, czubek, suche źdźbło], udział suchych; wiechy: liczba, wysokość, długość, szerokość, barwa, zwis.
const G = [
  { n: 72, L: [0.62, 1.04], th: [0.10, 0.62], opad: 1.55, w: 0.012, r: 0.17, c: [[0.085, 0.135, 0.040], [0.200, 0.270, 0.080], [0.34, 0.26, 0.12]], suche: 0.12, w0: 9, wy: [0.86, 1.14], wl: 0.17, ws: 0.055, wc: [0.36, 0.29, 0.17], zwis: 0.55 },
  { n: 66, L: [0.72, 1.12], th: [0.08, 0.50], opad: 1.25, w: 0.013, r: 0.18, c: [[0.080, 0.120, 0.040], [0.205, 0.230, 0.085], [0.32, 0.23, 0.12]], suche: 0.16, w0: 13, wy: [1.12, 1.55], wl: 0.31, ws: 0.090, wc: [0.265, 0.165, 0.125], zwis: 0.48 },
  { n: 60, L: [0.66, 1.05], th: [0.04, 0.32], opad: 0.85, w: 0.010, r: 0.15, c: [[0.120, 0.115, 0.040], [0.345, 0.275, 0.115], [0.43, 0.33, 0.16]], suche: 0.45, w0: 18, wy: [1.05, 1.42], wl: 0.26, ws: 0.045, wc: [0.42, 0.32, 0.165], zwis: 0.16 },
  { n: 70, L: [0.22, 0.42], th: [0.10, 1.05], opad: 0.55, w: 0.009, r: 0.16, c: [[0.110, 0.145, 0.100], [0.300, 0.355, 0.280], [0.30, 0.28, 0.19]], suche: 0.06, w0: 7, wy: [0.42, 0.58], wl: 0.09, ws: 0.030, wc: [0.24, 0.20, 0.30], zwis: 0.1 },
];
const losy = (s) => () => { s = Math.imul(s ^ (s >>> 15), 1 | s); s = (s + Math.imul(s ^ (s >>> 7), 61 | s)) ^ s; return ((s ^ (s >>> 14)) >>> 0) / 4294967296; };
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t), S = 5; // S odcinków źdźbła
// Linia wygięta własnym ciężarem: kąt od pionu rośnie ku końcowi.
const luk = (x, z, a, th, opad, L, n) => { const P = [[x, 0, z]]; let [X, Y, Z] = [x, 0, z]; for (let i = 0; i < n; i++) { const q = th + opad * ((i + 0.5) / n) ** 1.7, d = L / n; X += Math.sin(q) * Math.cos(a) * d; Z += Math.sin(q) * Math.sin(a) * d; Y = Math.max(0.01, Y + Math.cos(q) * d); P.push([X, Y, Z]); } return P; };
// Jedna kępa: źdźbła i wiechy jako łamane z szerokością i barwą. Z tego samego opisu powstaje siatka i karta.
function kepa(k, ziarno) {
  const g = G[k], los = losy(ziarno * 7919 + k * 104729 + 13), ab = ([a, b]) => a + (b - a) * los(), zdzbla = [], wiechy = [];
  for (let i = 0; i < g.n; i++) {
    const a = i * 2.399 + los() * 0.8, r = g.r * Math.sqrt(los()), sucha = los() < g.suche, th = ab(g.th) * (0.55 + 0.45 * (r / g.r)), jas = 0.8 + 0.4 * los();
    zdzbla.push({ P: luk(Math.cos(a) * r, Math.sin(a) * r, a + (los() - 0.5) * 0.9, th, g.opad * (0.7 + 0.6 * los()), ab(g.L), S), w: g.w * (0.8 + 0.5 * los()), c: (t) => mix(g.c[0], sucha ? g.c[2] : g.c[1], Math.min(1, 0.15 + 1.1 * t)).map((v) => v * jas) });
  }
  for (let i = 0; i < g.w0; i++) { const a = i * 2.399 + 1.1 + los(), r = g.r * 0.7 * Math.sqrt(los()), jas = 0.82 + 0.36 * los(); wiechy.push({ P: luk(Math.cos(a) * r, Math.sin(a) * r, a, 0.03 + 0.17 * los(), g.zwis * (0.7 + 0.6 * los()), ab(g.wy), 7), l: g.wl * (0.8 + 0.4 * los()), s: g.ws * (0.85 + 0.3 * los()), c: g.wc.map((v) => v * jas), pole: los() < 0.5 ? 0 : 1 }); }
  return { zdzbla, wiechy };
}
const cien = (y, h) => 0.30 + 0.70 * Math.min(1, y / (h * 0.42)) ** 0.8; // w środku kępy przy ziemi jest ciemno

// ---------- wiecha: pole atlasu z włosków; kolumny to gatunki, w każdej dwie odmiany, ostatnia kolumna pełna (źdźbła) ----------
const srgb = (v) => 255 * (v <= 0.0031308 ? 12.92 * v : 1.055 * Math.min(1, v) ** (1 / 2.4) - 0.055), css = (c) => `rgb(${c.map((v) => Math.round(srgb(Math.max(0, v)))).join(',')})`;
const plotno = (w, h) => [0, 1].map(() => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c.getContext('2d', { willReadFrequently: true }); });
function wloski(k, wzor, kreska, w, h, od, gest = 1) { // włoski wiechy wzdłuż osi: od(t) → [x, y, kierunek]; w, h w pikselach
  const los = losy(k * 31 + wzor * 977 + 5), n = [210, 170, 240, 120][k] * gest; for (let i = 0; i < n; i++) { const t = los(), [x, y, a] = od(t), sz = w * (k === 1 ? Math.sin(Math.PI * Math.min(1, 0.16 + t * 0.9)) ** 0.7 : Math.sin(Math.PI * (0.06 + 0.88 * t)) ** 0.55), s = los() < 0.5 ? -1 : 1, q = [0.62, 0.42, 0.26, 0.5][k] * (0.6 + 0.8 * los()), l = (sz * 0.5 * (k === 1 ? 0.25 + 0.95 * los() : 0.45 + 0.75 * los())) / Math.sin(q); kreska(x, y, a + s * q, l, 0.72 + 0.55 * los()); }
}
let wiecha; function teksturaWiech() {
  if (wiecha) return wiecha; const W = 256, H = 256, [kol, alfa] = plotno(W, H); kol.fillStyle = '#a4a4a4'; kol.fillRect(0, 0, W, H); alfa.lineCap = kol.lineCap = 'round';
  for (let k = 0; k < 4; k++) for (let v = 0; v < 2; v++) { const x0 = (k * 2 + v) * 28 + 14; wloski(k, v, (x, y, a, l, j) => { const b = Math.round(120 + 170 * (j - 0.7)); for (const [c, s] of [[kol, `rgb(${b},${b},${b})`], [alfa, '#fff']]) { c.strokeStyle = s; c.lineWidth = k === 1 ? 1.15 : 1.5; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + Math.cos(a) * l * 0.6, y - Math.sin(a) * l * 0.6, x + Math.cos(a) * l * 1.02, y - Math.sin(a) * l * 0.82); c.stroke(); } }, 24, H, (t) => [x0, H - 6 - t * (H - 26), Math.PI / 2]); }
  kol.fillStyle = alfa.fillStyle = '#fff'; kol.fillRect(226, 0, 30, H); alfa.fillRect(226, 0, 30, H);
  const p = kol.getImageData(0, 0, W, H).data, a = alfa.getImageData(0, 0, W, H).data; for (let i = 3; i < p.length; i += 4) p[i] = a[i];
  wiecha = new THREE.DataTexture(odwroc(p, W, H), W, H); wiecha.generateMipmaps = true; wiecha.minFilter = THREE.LinearMipmapLinearFilter; wiecha.magFilter = THREE.LinearFilter; wiecha.anisotropy = 4; wiecha.needsUpdate = true; return wiecha;
}
const odwroc = (p, W, H) => { const o = new Uint8Array(p.length); for (let y = 0; y < H; y++) o.set(p.subarray((H - 1 - y) * W * 4, (H - y) * W * 4), y * W * 4); return o; }; // płótno liczy wiersze od góry, tekstura od dołu

// ---------- siatka z bliska ----------
function siatka(k, ziarno) {
  const K = kepa(k, ziarno), p = [], n = [], uv = [], c = [], ix = [], h = Math.max(...K.zdzbla.flatMap((q) => q.P.map((v) => v[1])));
  const v = (x, y, z, N, U, V, C) => { const L = Math.hypot(...N) || 1; p.push(x, y, z); n.push(...N.map((q) => q / L)); uv.push(U, V); c.push(...C); return p.length / 3 - 1; };
  const wstega = (P, s, C, U) => { let A = null; const m = P.length - 1; P.forEach(([x, y, z], i) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(m, i + 1)], dx = b[0] - a[0], dz = b[2] - a[2], l = Math.hypot(dx, dz) || 1, ox = -dz / l, oz = dx / l, w = s(i / m) / 2, t = i / m, k0 = C(t).map((q) => q * cien(y, h)), N = [dx * -0.35 / l, 0.9, dz * -0.35 / l], uL = U(0, t), uR = U(1, t);
    const q = [v(x - ox * w, y, z - oz * w, [N[0] - ox * 0.45, N[1], N[2] - oz * 0.45], ...uL, k0), v(x + ox * w, y, z + oz * w, [N[0] + ox * 0.45, N[1], N[2] + oz * 0.45], ...uR, k0)]; if (A) ix.push(A[0], A[1], q[1], A[0], q[1], q[0]); A = q; }); };
  const pelne = () => [0.945, 0.5]; for (const q of K.zdzbla) wstega(q.P, (t) => q.w * (1 - 0.92 * t ** 1.8), q.c, pelne);
  for (const q of K.wiechy) { const L = q.P.length - 1; wstega(q.P.filter((_, i) => i % 2 || i === 0 || i === L), () => 0.0055, (t) => mix(G[k].c[1], q.c, t), pelne);
    // Wiecha: dwie skrzyżowane wstęgi wzdłuż końca łodygi, wystają nad nią o ósmą część długości.
    const A = q.P.at(-1), B = q.P.at(-3), d = Math.hypot(A[0] - B[0], A[1] - B[1], A[2] - B[2]), f = [0, 1, 2].map((i) => (A[i] - B[i]) / d), u0 = ((k * 2 + q.pole) * 28 + 1) / 256, u1 = u0 + 26 / 256, o = [f[2], 0, -f[0]], lo = Math.hypot(...o) || 1; if (lo < 0.02) o[0] = 1; const O = o.map((e) => e / (lo < 0.02 ? 1 : lo)), R = [f[1] * O[2] - f[2] * O[1], f[2] * O[0] - f[0] * O[2], f[0] * O[1] - f[1] * O[0]];
    for (const D of [O, R]) { let z = null; for (let i = 0; i <= 3; i++) { const t = i / 3, s = (t - 0.88) * q.l, ugiecie = -0.10 * q.l * Math.max(0, t - 0.3) ** 2 * (G[k].zwis * 3), C = [0, 1, 2].map((e) => A[e] + f[e] * s + (e === 1 ? ugiecie : 0)), w = q.s / 2 * 1.15, k0 = q.c.map((e) => e * 1.14), e = [v(C[0] - D[0] * w, C[1] - D[1] * w, C[2] - D[2] * w, [-D[0] * 0.5, 1, -D[2] * 0.5], u0, t, k0), v(C[0] + D[0] * w, C[1] + D[1] * w, C[2] + D[2] * w, [D[0] * 0.5, 1, D[2] * 0.5], u1, t, k0)]; if (z) ix.push(z[0], z[1], e[1], z[0], e[1], e[0]); z = e; } } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setIndex(ix); return g;
}

// ---------- karty: 4 gatunki × 2 kępy, widok z boku namalowany z tych samych linii ----------
let karty; function atlasKart() {
  if (karty) return karty; const W = KAFEL * 4, H = KAFEL * 2, [kol, alfa] = plotno(W, H), m = KAFEL / POLE;
  for (let k = 0; k < 4; k++) for (let v = 0; v < 2; v++) {
    const K = kepa(k, v + 1), x0 = k * KAFEL, y0 = v * KAFEL, h = Math.max(...K.zdzbla.flatMap((q) => q.P.map((e) => e[1]))), X = (x) => x0 + KAFEL / 2 + x * m, Y = (y) => y0 + KAFEL - 2 - y * m;
    for (const c of [kol, alfa]) { c.save(); c.beginPath(); c.rect(x0 + 1, y0 + 1, KAFEL - 2, KAFEL - 2); c.clip(); c.lineCap = 'round'; } kol.fillStyle = css(mix(G[k].c[0], G[k].c[1], 0.6)); kol.fillRect(x0, y0, KAFEL, KAFEL);
    const kreska = (a, b, w, c) => { for (const [q, s] of [[kol, css(c)], [alfa, '#fff']]) { q.strokeStyle = s; q.lineWidth = Math.max(1.15, w); q.beginPath(); q.moveTo(X(a[0]), Y(a[1])); q.lineTo(X(b[0]), Y(b[1])); q.stroke(); } };
    const L = [...K.zdzbla.map((q) => ({ z: q.P[3][2], q })), ...K.wiechy.map((q) => ({ z: q.P[5][2] + 0.02, q, w: 1 }))].sort((a, b) => a.z - b.z);
    for (const { q, w, z } of L) { const tyl = 0.72 + 0.28 * Math.min(1, Math.max(0, (z + 0.35) / 0.6)); // dalsze źdźbła są w cieniu bliższych
      for (let i = 1; i < q.P.length; i++) { const t = (i - 0.5) / (q.P.length - 1); kreska(q.P[i - 1], q.P[i], w ? 1.35 : q.w * m * (1 - 0.92 * t ** 1.8), (w ? mix(G[k].c[1], q.c, t) : q.c(t)).map((e) => e * cien((q.P[i][1] + q.P[i - 1][1]) / 2, h) * tyl)); }
      if (w) { const A = q.P.at(-1), B = q.P.at(-3), a = Math.atan2(A[1] - B[1], A[0] - B[0]); wloski(k, i32(z), (x, y, r, l, j) => { for (const [c, s] of [[kol, css(q.c.map((e) => e * j * 1.1))], [alfa, '#fff']]) { c.strokeStyle = s; c.lineWidth = 1.05; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(r) * l, y - Math.sin(r) * l); c.stroke(); } }, q.s * m, 0, (t) => { const s = (t - 0.88) * q.l; return [X(A[0] + Math.cos(a) * s), Y(A[1] + Math.sin(a) * s), a]; }, 0.45); } }
    for (const c of [kol, alfa]) c.restore();
  }
  const p = kol.getImageData(0, 0, W, H).data, a = alfa.getImageData(0, 0, W, H).data; for (let i = 3; i < p.length; i += 4) p[i] = a[i];
  const mips = mipmapy(odwroc(p, W, H), W, H, 4, 2); karty = new THREE.DataTexture(mips[0].data, W, H); karty.mipmaps = mips; karty.generateMipmaps = false; karty.colorSpace = THREE.SRGBColorSpace; karty.minFilter = THREE.LinearMipmapLinearFilter; karty.magFilter = THREE.LinearFilter; karty.anisotropy = 4; karty.needsUpdate = true; return karty;
}
const i32 = (z) => Math.floor(Math.abs(z) * 97) % 7;

// Wiatr rośnie z wysokością, a gracz odchyla źdźbła od siebie. Wektor świata wraca do osi kępy, bo obrót nakłada dopiero plantMaterial.
const RUCH = `{ float wy = transformed.y * transformed.y / 1.3; vec2 wd = vec2(0.8, 0.5) * (0.030 + 0.050 * sin(uTime * 1.25 + iPos.x * 0.33 + iPos.y * 0.21) + 0.020 * sin(uTime * 3.3 + iPos.x * 1.9 + iVar.y * 6.3)) * wy;
  vec2 od = iPos.xy - uGracz.xz; float bl = length(od); wd += od / max(bl, 0.05) * smoothstep(0.95, 0.25, bl) * step(uGracz.y, 1.2) * 0.42 * min(1., transformed.y * 1.6); transformed.y *= 1. - 0.28 * smoothstep(0.95, 0.2, bl) * step(uGracz.y, 1.2);
  transformed.xz += vec2(ca * wd.x + sa * wd.y, -sa * wd.x + ca * wd.y); }`;
const zGraczem = (m) => { const f = m.onBeforeCompile; m.onBeforeCompile = (sh, r) => { f(sh, r); sh.uniforms.uGracz = worldUniforms.uGracz; sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform vec3 uGracz;'); }; return m; };

export function wysokaTrawa() {
  const R = { v: 10 }, L = PLANTS[3]; // zasięg prawdziwych źdźbeł; zależy od opcji „Trawa”
  const wpisz = (czy) => (x, z, a, b, cap) => { let n = 0; for (let i = 0; i < L.length && n < cap; i += 6) { const d = (L[i] - x) ** 2 + (L[i + 1] - z) ** 2; if (!czy(d, L[i + 2]) || !isBed(L[i], L[i + 1])) continue; const o = n++ * 4, q = L[i + 3]; a[o] = L[i]; a[o + 1] = L[i + 1]; a[o + 2] = q * 6.283; a[o + 3] = L[i + 4]; b[o] = L[i + 2]; b[o + 1] = (q * 13.7) % 1; b[o + 2] = R.v; b[o + 3] = 0; } return n; };
  const blisko = G.map((_, k) => { const m = zGraczem(plantMaterial(`wysokie${k}`, { map: teksturaWiech(), sway: 0, fade: [400, 401], size: `${RUCH} transformed *= 1. - smoothstep(iVar.z - 1.3, iVar.z, distance(iPos.xy, cameraPosition.xz));`, color: 'diffuseColor.rgb = vColor.rgb * (0.55 + 0.6 * lf.r) * (0.90 + 0.22 * vI.y);' })); m.vertexColors = true; const s = followMesh(siatka(k, 1), m, { cap: 700, step: 1, maxY: 14, fill: wpisz((d, g) => g === k && d < (R.v + 1) ** 2) }); s.name = `wysoka trawa ${k}`; return s; });
  const p = [], n = [], uv = [], ix = []; for (const a of [0, Math.PI / 2]) { const c = Math.cos(a) * POLE / 2, s = Math.sin(a) * POLE / 2, f = p.length / 3; for (const [i, j] of [[-1, 0], [1, 0], [1, 1], [-1, 1]]) { p.push(c * i, j * POLE, s * i); n.push(c * i * 0.35, 1, s * i * 0.35); uv.push((i + 1) / 2, j); } ix.push(f, f + 1, f + 2, f, f + 2, f + 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix);
  const m = zGraczem(plantMaterial('wysokie-karty', { map: atlasKart(), sway: 0, fade: [FAR - 28, FAR - 4], color: 'diffuseColor.rgb = lf.rgb * (0.90 + 0.22 * vI.y);',
    size: `tUv = vec2((iVar.x + 0.004 + 0.992 * uv.x) / 4., (step(0.5, iVar.y) + 0.004 + 0.992 * uv.y) / 2.); ${RUCH} transformed *= smoothstep(iVar.z - 2.2, iVar.z - 0.9, distance(iPos.xy, cameraPosition.xz));` }));
  const daleko = followMesh(g, m, { cap: 6000, step: 2, maxY: 90, fill: wpisz((d) => d < FAR * FAR && d > Math.max(0, R.v - 4.5) ** 2) }); daleko.name = 'wysoka trawa karty';
  naZmianeTrawy((k) => { R.v = k >= 1.5 ? 12 : k >= 1 ? 9 : k > 0 ? 5 : 0; for (const s of [...blisko, daleko]) s.redo(); });
  return [...blisko, daleko];
}
