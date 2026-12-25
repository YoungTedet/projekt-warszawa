// Przychodnia (Śliska 5): białe szczyty bez okien z bliska. Płyty z prawdziwymi spoinami, cokół, blacha na attyce, rury spustowe, kratki i skrzynka.
// Podział płyt jest ten sam co w skórce PLAIN (landmarks/kwartal.js), więc z daleka zostaje jej wzór. Osprzęt jest wymyślony, wystaje najwyżej 12 cm i nie ma kolizji.
import { Carver } from './rzezbiarz.js';
import { Wall } from './sciana.js';
import { NEW_LOOK } from '../../look.js';

const X = -318, Z = -15.9, A = (-19.3 * Math.PI) / 180, at = (u, v) => [X + u * Math.cos(A) - v * Math.sin(A), Z + u * Math.sin(A) + v * Math.cos(A)];
const ENDS = [[[0.03, 0], [16, 0], 13.4, 1], [[16, -38.3], [0.03, -38.3], 13.4, 0], [[-21.55, -38.33], [-21.55, -27.08], 7, 0]]; // szczyt od Siennej, tylny i zachodni niższego skrzydła
const STONE = 0x74726d, ZINC = 0x7f8588, STEEL = 0x55595b, HOLE = 0x101112, tone = (k) => { const h = Math.abs(Math.sin(k * 127.1) * 43758.5) % 1, v = Math.round(214 + h * 16); return (v << 16) | ((v - 1) << 8) | (v - 7); };

export default function przychodnia({ facadeMaterial }) {
  if (!NEW_LOOK) return [];
  const C = new Carver();
  ENDS.forEach(([a, b, H, street], e) => {
    const F = new Wall(C, at(...a), at(...b), -1), n = Math.max(1, Math.round(F.L / 3.2)), w = F.L / n, G = 0.014, plaster = (t, y) => [0.02, 0.5, 1, 0.31]; // styl tynku bez okien
    for (let r = 0; r * 1.6 < H - 0.3; r++) for (let i = 0; i < n; i++) { const t0 = i * w + G, t1 = (i + 1) * w - G, y0 = Math.max(0.55, r * 1.6 + G), y1 = Math.min(H - 0.16, (r + 1) * 1.6 - G), c = tone(e * 91 + r * 17 + i); if (y1 - y0 < 0.1) continue; F.block(t0, t1, y0, y1, 0.05, 0.088, c); F.quad(t0, t1, y0, y1, 0.09, c, [0, 1, 2, 3].map(plaster)); }
    F.block(-0.1, F.L + 0.1, 0, 0.5, 0, 0.115, STONE); F.block(-0.1, F.L + 0.1, 0.5, 0.55, 0, 0.12, ZINC); F.block(-0.12, F.L + 0.12, H - 0.16, H + 0.03, 0, 0.12, ZINC);
    for (const t of [0.35, F.L - 0.35]) { F.block(t - 0.05, t + 0.05, 0.2, H - 0.16, 0.085, 0.12, ZINC); for (let y = 1.5; y < H - 1; y += 2.4) F.block(t - 0.075, t + 0.075, y, y + 0.04, 0.085, 0.12, STEEL); }
    const grille = (t, y, W, h) => { F.quad(t - W / 2, t + W / 2, y, y + h, 0.093, HOLE); for (const [p, q, r, s] of [[t - W / 2 - 0.03, t + W / 2 + 0.03, y + h, y + h + 0.03], [t - W / 2 - 0.03, t + W / 2 + 0.03, y - 0.03, y], [t - W / 2 - 0.03, t - W / 2, y, y + h], [t + W / 2, t + W / 2 + 0.03, y, y + h]]) F.block(p, q, r, s, 0.085, 0.118, ZINC); for (let k = 0; k < 5; k++) F.block(t - W / 2, t + W / 2, y + (h * (k + 0.35)) / 5, y + (h * (k + 0.7)) / 5, 0.093, 0.11, STEEL); };
    for (let i = 0; i < n; i += 2) grille((i + 0.5) * w, 2.25, 0.55, 0.32); if (H > 10) for (const i of [1, 3]) grille((i + 0.5) * w, 10.3, 0.4, 0.4);
    if (street) { F.block(F.L - 2.6, F.L - 1.95, 0.75, 1.65, 0.085, 0.115, 0x9a9c98); F.quad(F.L - 2.57, F.L - 1.98, 0.78, 1.62, 0.118, 0xaaaca7); F.quad(F.L - 2.05, F.L - 2.02, 1.12, 1.24, 0.12, STEEL); F.block(4.1, 4.3, 1.9, 2.1, 0.085, 0.095, 0xb02a22); } // skrzynka i tabliczka hydrantu
  });
  const m = C.mesh(facadeMaterial, { cast: false }); m.name = 'przychodnia drobne'; m.boundingSphere = m.geometry.boundingSphere; m.userData.lod = { at: 140, near: m.geometry, far: null }; return [m];
}
