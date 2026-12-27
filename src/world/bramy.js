// Wnętrza otwartych bram (data/bramy.js): ściany z lamperią i zaciekami, strop z belkami albo sklepienie, latarnia, skrzynki na listy, gabloty, odboje.
// Układ przejść z OSM, wystrój ze zdjęć bram Chmielnej 26 i 30 uogólniony na pozostałe, więc w szczegółach wymyślony.
import * as THREE from 'three';
import { Carver } from '../landmarks/decor/rzezbiarz.js';
import { Wall } from '../landmarks/decor/sciana.js';
import { GATES } from '../data/bramy.js';
import { worldUniforms } from './shared.js';
import { matColor } from './przedmioty.js';

const range = (n) => Array.from({ length: n }, (_, i) => i), IRON = matColor('zeliwo', 0x1d1f21), STEEL = matColor('ocynk', 0x8b9092);
const shade = (c, k) => [16, 8, 0].reduce((s, b) => s | (Math.min(255, Math.round(((c >> b) & 255) * k)) << b), 0);

function gate(C, G) {
  const [A, B] = G.ends, [x0, z0, x1, z1] = G.line, D = Math.hypot(x1 - x0, z1 - z0), dx = (x1 - x0) / D, dz = (z1 - z0) / D, off = ([x, z]) => -(x - x0) * dz + (z - z0) * dx;
  const pair = (E) => (off(E.p) < off(E.q) ? [E.p, E.q] : [E.q, E.p]), [a0, a1] = pair(A), [b0, b1] = pair(B), mid = [(a0[0] + b1[0]) / 2, (a0[1] + b1[1]) / 2];
  const inner = (a, b) => { const w = new Wall(C, a, b, 1); if ((mid[0] - a[0]) * w.nu + (mid[1] - a[1]) * w.nv < 0) { w.nu *= -1; w.nv *= -1; } return w; };
  const outer = (a, b) => { const w = inner(a, b); w.nu *= -1; w.nv *= -1; return w; };
  const W = [inner(a0, b0), inner(a1, b1)], hw = G.w / 2, rise = G.arch * hw, spring = G.h - rise, vault = G.look === 'łuk', arcY = (o) => spring + rise * Math.sqrt(Math.max(0, 1 - (o / hw) ** 2)), top = vault ? spring : G.h, dirt = shade(G.wall, 0.62);
  C.as = 'tynk';
  for (const [k, w] of W.entries()) {
    const L = w.L; w.quad(0, L, 0.95, top, 0, G.wall); w.quad(0, L, 0, 0.95, 0.012, G.dado); w.quad(0, L, 0, 0.16, 0.03, dirt); w.quad(0, L, 0.93, 0.97, 0.02, shade(G.dado, 0.7));
    C.bar(w.at(0.4, G.h - 0.35, 0.05), w.at(L - 0.4, G.h - 0.42, 0.05), 0.05, STEEL); C.bar(w.at(L * 0.86, 0, 0.06), w.at(L * 0.86, G.h - 0.4, 0.06), 0.07, matColor('lakier', shade(G.wall, 0.75)));
  }
  const at = (s, o, y) => [x0 + dx * s - dz * o, y, z0 + dz * s + dx * o], along = (p) => (p[0] - x0) * dx + (p[1] - z0) * dz, s0 = Math.min(along(a0), along(a1)), s1 = Math.max(along(b0), along(b1)), roof = (o0, o1, y, y2, c) => C.face([[a0[0] + (a1[0] - a0[0]) * o0, y, a0[1] + (a1[1] - a0[1]) * o0], [a0[0] + (a1[0] - a0[0]) * o1, y2, a0[1] + (a1[1] - a0[1]) * o1], [b0[0] + (b1[0] - b0[0]) * o1, y2, b0[1] + (b1[1] - b0[1]) * o1], [b0[0] + (b1[0] - b0[0]) * o0, y, b0[1] + (b1[1] - b0[1]) * o0]], c, [0, -1, 0]);
  if (vault) for (const i of range(12)) { const p = (k) => -hw + (G.w * k) / 12; roof(i / 12, (i + 1) / 12, arcY(p(i)), arcY(p(i + 1)), shade(G.wall, 0.95)); } else roof(0, 1, G.h, G.h, shade(G.wall, 0.9));
  // Belki stropu w poprzek przejścia; w bramie z nr 30 ciemne drewno, gdzie indziej otynkowane.
  const n = Math.max(3, Math.round((s1 - s0) / (G.look === 'belki' ? 1.25 : 2.6))), beam = G.look === 'belki' ? matColor('drewno', 0x33261c) : shade(G.wall, 0.84);
  if (!vault) for (const i of range(n)) { const s = s0 + ((s1 - s0) * (i + 0.5)) / n, h = 0.2; for (const [q, r] of [[-0.09, -1], [0.09, 1]]) C.face([at(s + q, -hw, G.h - h), at(s + q, hw, G.h - h), at(s + q, hw, G.h), at(s + q, -hw, G.h)], beam, [dx * r, 0, dz * r]); C.face([at(s - 0.09, -hw, G.h - h), at(s + 0.09, -hw, G.h - h), at(s + 0.09, hw, G.h - h), at(s - 0.09, hw, G.h - h)], beam, [0, -1, 0]); }
  // Posadzka: płyty, wytarty pas środkiem i korytka ściekowe.
  const floor = (o0, o1, y, c) => C.face([[...[a0[0] + (a1[0] - a0[0]) * o0, y, a0[1] + (a1[1] - a0[1]) * o0]], [a0[0] + (a1[0] - a0[0]) * o1, y, a0[1] + (a1[1] - a0[1]) * o1], [b0[0] + (b1[0] - b0[0]) * o1, y, b0[1] + (b1[1] - b0[1]) * o1], [b0[0] + (b1[0] - b0[0]) * o0, y, b0[1] + (b1[1] - b0[1]) * o0]], c, [0, 1, 0]);
  C.as = 'beton'; floor(0, 1, 0.01, 0x86817a); floor(0.28, 0.72, 0.014, 0x98938b); floor(0.06, 0.12, 0.016, 0x5c5954); floor(0.88, 0.94, 0.016, 0x5c5954); for (const i of range(Math.round((s1 - s0) / 0.8))) { const s = s0 + 0.4 + i * 0.8; C.face([at(s - 0.012, -hw, 0.018), at(s + 0.012, -hw, 0.018), at(s + 0.012, hw, 0.018), at(s - 0.012, hw, 0.018)], 0x6a665f, [0, 1, 0]); }
  C.as = 'tynk';
  // Oba wyloty: obramienie, łuk wypełniony nad prześwitem i odboje przy narożnikach.
  for (const [k, [p, q]] of [[a0, a1], [b0, b1]].entries()) {
    const O = outer(p, q), I = inner(p, q), l = O.L, m = l / 2, c = k ? shade(G.wall, 0.95) : G.trim;
    if (rise > 0.05) for (const i of range(12)) { const t0 = (l * i) / 12, t1 = (l * (i + 1)) / 12, y0 = arcY(((t0 - m) * G.w) / l), y1 = arcY(((t1 - m) * G.w) / l); for (const [S, d] of [[O, 0.03], [I, 0.32]]) S.poly([[t0, y0], [t1, y1], [t1, G.h + 0.01], [t0, G.h + 0.01]], d, S === O ? c : G.wall); C.face([O.at(t0, y0, 0.03), O.at(t1, y1, 0.03), O.at(t1, y1, -0.32), O.at(t0, y0, -0.32)], G.wall, [0, -1, 0]); }
    O.block(-0.28, 0, 0, G.h + 0.02, 0, 0.09, c); O.block(l, l + 0.28, 0, G.h + 0.02, 0, 0.09, c); O.block(-0.36, l + 0.36, G.h + 0.02, G.h + 0.3, 0, k ? 0.1 : 0.16, c); if (!k && rise) O.block(m - 0.16, m + 0.16, G.h - 0.1, G.h + 0.42, 0, 0.22, shade(c, 1.12));
    if (G.look !== 'płaska') for (const t of [0.13, l - 0.13]) { const [u, , v] = O.at(t, 0, k ? -0.1 : 0.12); C.lathe(u, v, [[0.17, 0], [0.16, 0.34], [0.1, 0.52], [0.01, 0.58]], 8, matColor('granit', 0x8a867e)); }
    if (!k && G.look !== 'płaska') for (const t of [-0.55, l + 0.55]) { C.bar(O.at(t, 2.75, 0), O.at(t, 2.75, 0.34), 0.035, IRON); const [u, , v] = O.at(t, 0, 0.34); lantern(C, u, v, 2.62); }
  }
  // Skrzydła kraty odchylone na ściany i ażurowa krata w łuku nad wejściem.
  if (G.look === 'krata' || G.look === 'łuk') {
    for (const w of W) { const d = 0.1, l = G.w / 2 - 0.12; for (const y of [0.12, 1.15, 2.3]) C.bar(w.at(0.35, y, d), w.at(0.35 + l, y, d), 0.045, IRON); for (const i of range(10)) C.bar(w.at(0.35 + (l * i) / 9, 0.12, d), w.at(0.35 + (l * i) / 9, 2.42, d), 0.022, IRON); w.quad(0.35, 0.35 + l, 0.12, 1.15, d - 0.01, matColor('zeliwo', 0x26292b)); }
    const O = outer(a0, a1), l = O.L; C.bar(O.at(0, 2.5, -0.2), O.at(l, 2.5, -0.2), 0.06, IRON); for (const i of range(9)) { const a = (Math.PI * (i + 0.5)) / 9, x = Math.cos(a) * hw * 0.93; C.bar(O.at(l / 2 + Math.cos(a) * 0.25, 2.5 + Math.sin(a) * 0.12, -0.2), O.at(l / 2 + x, Math.min(arcY(x), 2.5 + Math.sin(a) * 1.4), -0.2), 0.022, IRON); }
  }
  C.as = 'lakier'; const L = W[0].L, u0 = L * 0.44;
  if (G.boxes) { const cols = G.boxes / 4, w = 0.3; W[0].block(u0, u0 + cols * w + 0.08, 0.72, 1.98, 0, 0.17, 0x6e7577); for (const i of range(cols)) for (const j of range(4)) { const t = u0 + 0.06 + i * w, y = 0.77 + j * 0.3; W[0].quad(t, t + w - 0.04, y, y + 0.26, 0.178, (i * 5 + j * 3) % 7 ? 0xa3a9aa : 0x8d8f86); W[0].quad(t + 0.04, t + w - 0.08, y + 0.18, y + 0.2, 0.184, 0x1b1d1e); if ((i * 3 + j) % 5 === 0) W[0].quad(t + 0.05, t + 0.17, y + 0.04, y + 0.14, 0.183, matColor('papier', 0xd9d4c4)); } }
  for (const i of range(G.cases)) { const t = L * (0.2 + 0.42 * i); W[1].block(t, t + 1.25, 0.95, 2.25, 0, 0.1, 0x1f3a31); W[1].quad(t + 0.07, t + 1.18, 1.02, 2.18, 0.104, matColor('papier', 0xd8d3c3)); for (const [a, b, w, h, c] of [[0.13, 1.5, 0.42, 0.58, 0x8f3d2e], [0.62, 1.62, 0.44, 0.46, 0x35566b], [0.13, 1.08, 0.3, 0.36, 0xc79a45], [0.5, 1.1, 0.56, 0.44, 0xf1ede2]]) W[1].quad(t + a, t + a + w, b, b + h, 0.108, matColor('papier', c)); }
  W[1].block(L * 0.76, L * 0.76 + 0.62, 0.45, 1.35, 0, 0.2, 0xb99a3c); W[1].quad(L * 0.76 + 0.24, L * 0.76 + 0.4, 0.95, 1.1, 0.205, 0x1c1c1c); C.bar(W[1].at(L * 0.76 + 0.3, 1.35, 0.1), W[1].at(L * 0.76 + 0.3, 2.6, 0.1), 0.05, 0xb99a3c); W[1].block(L * 0.66, L * 0.66 + 0.5, 1.2, 1.9, 0, 0.12, STEEL); // gaz i rozdzielnia
  for (const f of L > 13 ? [0.28, 0.72] : [0.5]) { const s = s0 + (s1 - s0) * f, [u, , v] = at(s, 0, 0); if (G.look === 'płaska') { C.box(u - 0.3, u + 0.3, v - 0.3, v + 0.3, G.h - 0.12, G.h, 0x6b7073); glowDown(C, u, v, 0.25, G.h - 0.13); } else { C.bar([u, G.h, v], [u, G.h - 0.5, v], 0.025, IRON); lantern(C, u, v, G.h - 1.0); } }
}
const g = [0, 0, -2, 0.4], glowDown = (C, u, v, r, y) => C.glow.face([[u - r, y, v - r], [u + r, y, v - r], [u + r, y, v + r], [u - r, y, v + r]], 0xffe9c0, [0, -1, 0], [g, g, g, g]);
function lantern(C, u, v, y) { // czworokątna latarnia: świecące szybki, słupki i daszek
  for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const p = (s, r, h) => (a ? [u + a * r, h, v + s * r] : [u + s * r, h, v + b * r]); C.glow.face([p(-1, 0.09, y), p(1, 0.09, y), p(1, 0.13, y + 0.34), p(-1, 0.13, y + 0.34)], 0xffe2ae, [a, 0, b], [g, g, g, g]); }
  for (const a of [-1, 1]) for (const b of [-1, 1]) C.bar([u + a * 0.092, y, v + b * 0.092], [u + a * 0.133, y + 0.34, v + b * 0.133], 0.018, IRON);
  C.taper(u, v, 0.18, 0.03, y + 0.34, y + 0.52, IRON); C.box(u - 0.1, u + 0.1, v - 0.1, v + 0.1, y - 0.03, y, IRON, { bottom: true });
}

// Tabliczki z numerem domu przy wlotach od ulicy. signs.js wiesza je przy drzwiach, a brama z otwartym przejściem drzwi nie ma.
function plates() {
  const list = GATES.filter((G) => G.ends && G.ad); if (!list.length || typeof document === 'undefined') return null;
  const W = 224, H = 168, c = document.createElement('canvas'); c.width = W * list.length; c.height = H; const x = c.getContext('2d'), p = [], n = [], uv = []; x.textAlign = 'center'; x.textBaseline = 'middle';
  list.forEach((G, i) => {
    const [street, no] = G.ad.split('|'), X = W * i, put = (t, y, font) => { x.font = `${font} "Helvetica Neue", Arial, sans-serif`; const w = x.measureText(t).width, k = Math.min(1, (W - 26) / w); x.save(); x.translate(X + W / 2, y); x.scale(k, 1); x.fillText(t, 0, 0); x.restore(); };
    x.fillStyle = '#16305f'; x.fillRect(X, 0, W, H); x.fillStyle = '#a3171c'; x.fillRect(X, H * 0.83, W, H * 0.17); x.fillStyle = '#f2f2ee'; put(street, 26, '600 28px'); put(no, 88, '700 92px'); put('Śródmieście', H * 0.92, '500 20px');
    const [[ax, az], [bx, bz]] = [G.ends[0].p, G.ends[0].q], [lx, lz, mx, mz] = G.line, L = Math.hypot(bx - ax, bz - az); let nx = -(bz - az) / L, nz = (bx - ax) / L; if (nx * (mx - lx) + nz * (mz - lz) > 0) { nx = -nx; nz = -nz; } // na zewnątrz, na ulicę
    const rx = nz, rz = -nx, cx = (ax + bx) / 2 + rx * (L / 2 + 0.62) + nx * 0.05, cz = (az + bz) / 2 + rz * (L / 2 + 0.62) + nz * 0.05, q = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
    for (const k of [0, 1, 2, 0, 2, 3]) { const [u, v] = q[k]; p.push(cx + rx * u * 0.25, 2.2 + v * 0.1875, cz + rz * u * 0.25); n.push(nx, 0, nz); uv.push((i + (u + 1) / 2) / list.length, (v + 1) / 2); }
  });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; const m = new THREE.MeshLambertMaterial({ map: t });
  m.onBeforeCompile = (sh) => { sh.uniforms.uLamps = worldUniforms.uLamps; sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uLamps;').replace('#include <opaque_fragment>', 'outgoingLight += diffuseColor.rgb * uLamps * 0.35;\n#include <opaque_fragment>'); };
  const g = new THREE.BufferGeometry(); for (const [k, d, s] of [['position', p, 3], ['normal', n, 3], ['uv', uv, 2]]) g.setAttribute(k, new THREE.Float32BufferAttribute(d, s)); g.computeBoundingSphere();
  const mesh = new THREE.Mesh(g, m); mesh.name = 'numery bram'; mesh.receiveShadow = true; return mesh;
}

export default function bramy({ facadeMaterial, propMaterial }) {
  const out = [], tab = plates(); if (tab) out.push(tab);
  for (const [name, on] of [['Chmielna', (G) => G.line[0] > 0], ['Emilii Plater', (G) => G.line[0] < 0]]) {
    const list = GATES.filter((G) => G.ends && on(G)); if (!list.length) continue;
    const C = new Carver(); C.glow = new Carver(); for (const G of list) gate(C, G); // świecące szybki idą osobno, bo zapala je materiał elewacji
    for (const [K, material, part] of [[C, propMaterial, ''], [C.glow, facadeMaterial, ' lampy']]) { if (!K.mb.count) continue; const m = K.mesh(material); m.name = `bramy ${name}${part}`; m.boundingSphere = m.geometry.boundingSphere; m.userData.lod = { at: 95, near: m.geometry, far: null }; out.push(m); }
  }
  return out;
}
