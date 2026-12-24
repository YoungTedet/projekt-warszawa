// InterContinental, 164 m. Wycięty jest dolny narożnik północno-wschodni (od Emilii Plater, w stronę WFC), wsparty na jednej płaskiej nodze:
// pod 71. metrem ściana biegnie po przekątnej od narożnika SE. Sprawdzone na zdjęciach z PKiN i Emilii Plater z 2022–2026.
import { createKit, STYLE } from './kit.js';
import { skin, MODE } from './skorki.js';
import { GLASS as KIND } from '../world/glass-kinds.js';

export default {
  id: 'intercontinental',
  name: 'InterContinental',
  osm: ['w30611691'],
  build() {
    // u rośnie na południe wzdłuż Emilii Plater, v na zachód. Ściana od ulicy to v = V0.
    const k = createKit(this.id, this.name, { x: -233, z: -58, angle: 71 });
    const wall = { style: STYLE.BLANK, color: 0xb9c6be, roof: 0x9a9d9d }, U0 = -26.4, U1 = 15.4, V0 = -15.2, V1 = 27.4, GLASS = 0x2b3b40;
    const room = { mode: MODE.PUNCH, panel: 0xbfcbc3, glass: GLASS, kind: KIND.INTERCONTI, bay: 2.9, floor: 3.15, lo: 0.30, hi: 0.74, fx: 0.16 }, louvre = { mode: MODE.RIBBON, panel: 0xaab4ad, glass: 0x4d4a45, bay: 0.8, floor: 4, lo: 0.2, hi: 0.72, fx: 0.12, base: 71 };
    const shaft = [[U1, V0], [U1, V1], [U0, V1], [U0, V0 + 0.41 * (V1 - V0)]];
    // Podium: szklany front od ulicy, kamienne boki.
    skin(k.box(U0, U1, V0, V1, 0, 23, { ...wall, color: 0xb0b8b3 }), { mode: MODE.PANEL, panel: 0xb6beb8, glass: 0x2e4a4d, bay: 1.8, floor: 1.2, lo: 0, lobby: { h: 6.6, bay: 3.2, panel: 0x9aa39e, wall: 0xb79a72, fx: 0.03, head: 0.7 }, edge: (L, x, z) => (x > -228 && Math.abs(z + 68.5) < 14 ? { mode: MODE.CURTAIN, panel: 0xa6b2ad, bay: 1.8, floor: 4.4, lo: 0.12, hi: 0.95, fx: 0.03 } : null) });
    skin(k.prism(shaft, 23, 71, wall), { ...room, edge: (L) => (L > 43 ? { mode: MODE.PANEL, panel: 0x7f8985, bay: 2.9, floor: 3.15, lo: 0 } : null) });
    skin(k.box(U0, U0 + 8, V0, V0 + 3.4, 23, 71, wall), { ...room, bay: 3.2 });
    skin(k.box(U0, U1, V0, V1, 71, 75, wall), louvre);
    skin(k.box(U0, U1, V0, V1, 75, 141, wall), room);
    skin(k.box(U0, U1, V0, V1, 141, 154, wall), { mode: MODE.RIBBON, panel: 0xb4c0ba, glass: 0x324a55, kind: KIND.INTERCONTI, bay: 1.45, floor: 6.5, lo: 0.28, hi: 0.86, fx: 0.05, base: 141 });
    k.box(U0 + 6, U1 - 12, V0 + 8, V1 - 5, 154, 157.5, { ...wall, color: 0x9a9f9c });
    // Stalowe ostrze na krawędzi SE: idzie przez całą wysokość i kończy się płetwą wzdłuż przekątnej.
    k.box(U1 - 0.25, U1 + 0.35, V0 - 0.35, V0 + 0.25, 0, 165, { style: STYLE.BLANK, color: 0x7d8787 });
    const a = Math.atan2(0.41 * (V1 - V0), U0 - U1), c = Math.cos(a), s = Math.sin(a), P = (d, o) => [U1 + c * d - s * o, V0 + s * d + c * o];
    k.prism([P(0.4, -0.25), P(15, -0.25), P(15, 0.25), P(0.4, 0.25)], 154, 163, { style: STYLE.BLANK, color: 0x8f9896 });
    return k.solids;
  },
};
