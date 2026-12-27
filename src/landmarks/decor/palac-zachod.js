// Wygląd zachodniej strony Pałacu z ../palac-zachod.js: płyty granitu ze spoinami, lany beton i starte krawędzie. Dwie siatki: z bliska pełna, z daleka same bryły.
import { Carver } from './rzezbiarz.js';
import { FRAME } from '../palac-kultury.js';
import { TARASY, tarasY } from '../palac-zachod.js';

const SPOINA = 0x4a4741, SZARY = [0x8d8a84, 0x96928b, 0x85827c, 0x9b978f, 0x8a8781], BETON = [0xa19e96, 0x9a978f, 0xa7a49b, 0x959289];
const los = (i) => { const q = Math.sin(i * 12.9898 + 4.1) * 43758.5453; return q - Math.floor(q); }, z = (P, i) => P[Math.floor(los(i) * P.length)];

function rysuj(blisko) {
  const c = new Carver({ ...FRAME, as: 'granit' }); let nr = 1;
  // Blok z płyt: ciemne wnętrze i kamienie rozdzielone spoiną 8 mm; `nos` = starty brzeg od strony najazdu (oś i znak).
  const plyty = (u0, u1, v0, v1, y0, y1, P, du = 1.5, dv = 1.2, nos = null) => {
    if (!blisko) { c.box(u0, u1, v0, v1, y0, y1, P[0]); return; }
    c.box(u0 + 0.012, u1 - 0.012, v0 + 0.012, v1 - 0.012, y0, y1 - 0.012, SPOINA); const nu = Math.max(1, Math.round((u1 - u0) / du)), nv = Math.max(1, Math.round((v1 - v0) / dv)), g = 0.004;
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = u0 + ((u1 - u0) * i) / nu, b = u0 + ((u1 - u0) * (i + 1)) / nu, d = v0 + ((v1 - v0) * j) / nv, e = v0 + ((v1 - v0) * (j + 1)) / nv; c.box(a + (i ? g : 0), b - (i < nu - 1 ? g : 0), d + (j ? g : 0), e - (j < nv - 1 ? g : 0), y0, y1, z(P, nr++)); }
    if (nos === 'v') for (let i = 0; i < nu; i++) { const a = u0 + ((u1 - u0) * i) / nu, b = u0 + ((u1 - u0) * (i + 1)) / nu; if (los(nr++) > 0.3) c.box(a + g, b - g, v1 - 0.05, v1 + 0.003, y1 - 0.05, y1 + 0.002, los(nr) > 0.5 ? 0x6b6761 : 0xb2aea6); }
  };
  // Ściana z lanego betonu: płyty szalunku co 1,5 m, ciemny, zawilgocony dół, jaśniejsza czapka i otwory po ściągach.
  const beton = (u0, u1, v0, v1, h) => {
    c.as = 'lany'; if (!blisko) { c.box(u0, u1, v0, v1, 0, h, BETON[0]); c.as = 'granit'; return; }
    c.box(u0 + 0.01, u1 - 0.01, v0 + 0.01, v1 - 0.01, 0, h - 0.01, 0x5d5a54); const n = Math.max(1, Math.round((v1 - v0) / 1.5)), g = 0.005;
    for (let i = 0; i < n; i++) { const a = v0 + ((v1 - v0) * i) / n + (i ? g : 0), b = v0 + ((v1 - v0) * (i + 1)) / n - (i < n - 1 ? g : 0), k = z(BETON, nr++), m = 0.22 + 0.14 * los(nr++); c.box(u0, u1, a, b, 0, m, 0x77736a); c.box(u0, u1, a, b, m, h - 0.12, k); c.box(u0, u1, a, b, h - 0.115, h, z([0xb1aea5, 0x8b887f, 0xa7a39a], nr++));
      for (const [u, s] of [[u0, -1], [u1, 1]]) for (const q of [0.25, 0.75]) for (const y of [0.55, 1.5]) if (y < h - 0.2) { const v = a + (b - a) * q; c.face([[u + s * 0.003, y - 0.02, v - 0.02], [u + s * 0.003, y - 0.02, v + 0.02], [u + s * 0.003, y + 0.02, v + 0.02], [u + s * 0.003, y + 0.02, v - 0.02]], 0x3b3934, [s, 0, 0]); } }
    c.as = 'granit';
  };

  { const T = TARASY; for (let i = 1; i <= T.n; i++) plyty(T.u - T.w, T.u + T.w, T.v + (i - 1) * T.d, T.v + i * T.d, 0, tarasY(i), SZARY, 1.5, 1.2, 'v');
    for (const s of [-1, 1]) { const a = T.u + s * T.w, b = a + s * T.wall; beton(Math.min(a, b), Math.max(a, b), T.v, T.v + T.n * T.d, T.h); } }
  return c;
}

export function palacZachod({ propMaterial }) {
  const m = rysuj(true).mesh(propMaterial); m.name = 'zachód Pałacu'; m.userData.lod = { at: 130, near: m.geometry, far: rysuj(false).mb.build() }; return [m];
}
