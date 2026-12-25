// Siatki reklamowe na ścianach zwykłych domów; spis w data/grafiki.js (SIATKI), bez kolizji.
import { Carver } from './rzezbiarz.js';
import { FotoBuilder, fotoUv, fotoOn, LOOK } from '../../world/grafiki.js';
import { CELLS, SIATKI } from '../../data/grafiki.js';

export function siatki({ propMaterial }) {
  const P = new FotoBuilder(), out = [];
  for (const [ad, x0, z0, x1, z1, y0, h, d = 0.26] of SIATKI) {
    const L = Math.hypot(x1 - x0, z1 - z0), c = new Carver({ x: x0, z: z0, angle: (Math.atan2(z1 - z0, x1 - x0) * 180) / Math.PI, as: 'lakier' }), [, , aw, ah] = CELLS[ad], w = (h * aw) / ah, a = (L - w) / 2, b = a + w, y1 = y0 + h;
    c.box(a - 0.1, b + 0.1, -d, 0.02, y0 - 0.1, y1 + 0.1, 0x4a4e50, { bottom: true });
    for (let i = 0; i < 4; i++) { const u = a + (w * (i + 0.5)) / 4; c.box(u - 0.03, u + 0.03, -d - 0.84, -d + 0.06, y1 + 0.22, y1 + 0.27, 0x3a3c3d); c.box(u - 0.2, u + 0.2, -d - 0.94, -d - 0.79, y1 + 0.16, y1 + 0.27, 0x3a3c3d, { bottom: true }); } // naświetlacze
    // Widz stoi na zewnątrz, więc lewy brzeg obrazu wypada przy końcu ściany.
    P.quad([[b, y0], [a, y0], [a, y1], [b, y1]].map(([u, y]) => { const [x, z] = c.world(u, -d - 0.015); return [x, y, z]; }), [c.s, 0, -c.c], fotoOn(fotoUv(ad), LOOK.SIATKA, x0, z0), 0.35);
    const m = c.mesh(propMaterial); m.userData.lod = { at: 420, near: m.geometry, far: null }; out.push(m);
  }
  return [...out, P.mesh('siatki reklamowe', 900)];
}
