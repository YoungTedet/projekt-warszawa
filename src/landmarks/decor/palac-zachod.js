// Wygląd zachodniej strony Pałacu z ../palac-zachod.js: płyty granitu ze spoinami, lany beton i starte krawędzie. Dwie siatki: z bliska pełna, z daleka same bryły.
import { Carver } from './rzezbiarz.js';
import { FRAME } from '../palac-kultury.js';
import { TARASY, tarasY, HUBBA, hubbaTop, hubbaY, SKARPA, PLATFORMA, BALUSTRADA } from '../palac-zachod.js';

const SPOINA = 0x4a4741, SZARY = [0x8d8a84, 0x96928b, 0x85827c, 0x9b978f, 0x8a8781], JASNY = [0xc4beb0, 0xcac4b7, 0xbdb7a9, 0xc7c0b1, 0xb8b2a5], BETON = [0xa19e96, 0x9a978f, 0xa7a49b, 0x959289];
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
  { const H = HUBBA; for (let i = 1; i <= H.n; i++) plyty(H.u - H.w, H.u + H.w, H.v + (i - 1) * H.d, H.v + i * H.d, 0, hubbaTop(i), JASNY, 1.7, 1, 'v');
    for (const s of [-1, 1]) { // gładki skos z dwóch bloków; krawędzie ciemne od wosku
      const a = H.u + s * H.w, b = a + s * H.gr, u0 = Math.min(a, b), u1 = Math.max(a, b), m = (H.v0 + H.v1) / 2, n = [0, H.v1 - H.v0, H.top - H.end];
      for (const [p, q, k] of [[H.v0, m - 0.004, 0], [m + 0.004, H.v1, 1]]) { const col = [0xc9c2b3, 0xc0b9aa][k], Y = hubbaY; c.face([[u0, Y(p), p], [u1, Y(p), p], [u1, Y(q), q], [u0, Y(q), q]], col, n); for (const [u, w] of [[u0, -1], [u1, 1]]) c.face([[u, 0, p], [u, 0, q], [u, Y(q), q], [u, Y(p), p]], col, [w, 0, 0]);
        if (blisko) for (const [u, w] of [[u0, 1], [u1, -1]]) c.face([[u, Y(p) + 0.003, p], [u + w * 0.045, Y(p) + 0.003, p], [u + w * 0.045, Y(q) + 0.003, q], [u, Y(q) + 0.003, q]], 0x77716a, n); }
      c.face([[u0, 0, H.v1], [u1, 0, H.v1], [u1, H.end, H.v1], [u0, H.end, H.v1]], 0xb4ad9f, [0, 0, 1]); if (blisko) c.box(u0 + 0.01, u1 - 0.01, m - 0.01, m + 0.01, 0, hubbaY(m) - 0.012, SPOINA);
    } }
  { const K = SKARPA, N = PLATFORMA; // jasny granit; lico skarpy z dwóch rzędów bloków
    plyty(K.u0, K.u1, K.v0, K.v1, 0, K.h * 0.52, JASNY, 1.4, 4); plyty(K.u0, K.u1, K.v0, K.v1, K.h * 0.52, K.h - 0.12, JASNY, 1.1, 4); plyty(K.u0 - 0.03, K.u1, K.v0, K.v1 + 0.04, K.h - 0.12, K.h, JASNY, 1.1, 1, 'v'); plyty(K.u0, K.u0 + K.murek, K.v0 - 0.1, K.v1, K.h, K.h + K.murek, JASNY, 1, 1.4);
    plyty(N.u0, N.u1, N.v0, N.v1, 0, N.h, JASNY, 1.6, 1.1, 'v'); }
  { const B = BALUSTRADA, y = B.h, t = y + B.H, KAM = 0xcdc5b4, w = B.gr / 2, mv = B.v1 - w, mu = B.u0 + w;
    plyty(B.u0, B.u1, B.v0, B.v1, 0, y - 0.1, JASNY, 1.3, 4); plyty(B.u0 - 0.03, B.u1, B.v0, B.v1 + 0.03, y - 0.1, y, JASNY, 1.3, 1, 'v'); for (let i = 1; i <= B.n; i++) plyty(B.u1 + (i - 1) * B.d, B.u1 + i * B.d, B.v0, B.v1, 0, y * (1 - i / (B.n + 1)), JASNY, 1, 1.5);
    // Cokół, poręcz z profilem i słupki co ok. 4 m; między nimi tralki toczone.
    const bieg = (a, b, wzdluzU) => { const pas = (y0, y1, g) => (wzdluzU ? c.box(a, b, mv - g, mv + g, y0, y1, KAM, { bottom: y0 > y }) : c.box(mu - g, mu + g, a, b, y0, y1, KAM, { bottom: y0 > y })); pas(y, y + 0.14, w); pas(t - 0.17, t - 0.12, w - 0.05); pas(t - 0.12, t, w);
      const m = Math.max(1, Math.round((b - a) / 4)), P = (s, g, y0, y1) => (wzdluzU ? c.box(s - g, s + g, mv - g, mv + g, y0, y1, 0xd4ccbb) : c.box(mu - g, mu + g, s - g, s + g, y0, y1, 0xd4ccbb));
      for (let k = 0; k <= m; k++) { const s = a + ((b - a) * k) / m, e = Math.min(b - w, Math.max(a + w, s)); P(e, w + 0.012, y, t + 0.02); }
      if (!blisko) { if (wzdluzU) c.box(a, b, mv - 0.05, mv + 0.05, y, t, 0x9c9587); else c.box(mu - 0.05, mu + 0.05, a, b, y, t, 0x9c9587); return; }
      for (let k = 0; k < m; k++) { const p = a + ((b - a) * k) / m + 0.3, q = a + ((b - a) * (k + 1)) / m - 0.3, n = Math.max(1, Math.round((q - p) / 0.27)), h = t - 0.17 - (y + 0.14); for (let i = 0; i <= n; i++) { const s = p + ((q - p) * i) / n; c.lathe(...(wzdluzU ? [s, mv] : [mu, s]), [[0.085, 0], [0.085, 0.08], [0.05, 0.13], [0.092, 0.33], [0.082, 0.46], [0.042, 0.74], [0.06, 0.84], [0.085, 0.92], [0.085, 1]].map(([r, k2]) => [r, y + 0.14 + k2 * h]), 10, k % 2 ? 0xd0c8b7 : KAM); } } };
    bieg(B.u0, B.koniec, true); bieg(B.v0, B.v1 - B.gr, false);
    // Ślimacznica: poręcz opływa zwój o średnicy wysokości balustrady, a wstęga zwija się do środka.
    const R = B.H / 2, cu = B.koniec + B.slimak - R, cy = y + R, ile = blisko ? 34 : 14, pr = (k) => { const a = Math.PI / 2 - k * Math.PI * 2 * 1.6, r = R - (R - 0.1) * k; return [cu + Math.cos(a) * r, cy + Math.sin(a) * r, Math.cos(a), Math.sin(a)]; }, G = 0.1, z0 = B.v1 - B.gr, z1 = B.v1;
    c.box(B.koniec - 0.02, cu, z0, z1, t - 0.12, t, KAM, { bottom: true });
    for (let i = 0; i < ile; i++) { const [a, b, na, nb] = pr(i / ile), [d, e, nd, ne] = pr((i + 1) / ile), A = [a - na * G, b - nb * G], E = [d - nd * G, e - ne * G], n = [na + nd, nb + ne, 0]; c.face([[a, b, z0], [d, e, z0], [d, e, z1], [a, b, z1]], KAM, n); c.face([[...A, z0], [...E, z0], [...E, z1], [...A, z1]], 0xb9b1a1, [-n[0], -n[1], 0]); for (const [v, s] of [[z0, -1], [z1, 1]]) c.face([[a, b, v], [d, e, v], [...E, v], [...A, v]], 0xd4ccbb, [0, 0, s]); }
    { const n = blisko ? 20 : 10, kolo = (r, v, s, col) => c.face(Array.from({ length: n }, (_, i) => [cu + Math.cos((i / n) * 6.2832) * r, cy + Math.sin((i / n) * 6.2832) * r, v]), col, [0, 0, s]); for (const [v, s] of [[z0 + 0.05, -1], [z1 - 0.05, 1]]) kolo(R - 0.04, v, s, 0xa59d8d); for (const [v, s] of [[z0 - 0.01, -1], [z1 + 0.01, 1]]) kolo(0.1, v, s, 0xd4ccbb); } // zagłębione tło zwoju i oko
  }
  return c;
}

export function palacZachod({ propMaterial }) {
  const m = rysuj(true).mesh(propMaterial); m.name = 'zachód Pałacu'; m.userData.lod = { at: 130, near: m.geometry, far: rysuj(false).mb.build() }; return [m];
}
