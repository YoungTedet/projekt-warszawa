// Ilmet (al. Jana Pawła II 15). OSM ma jeden obrys całego zespołu i jedną wysokość, więc niskie skrzydła urosły do 100 m.
// Naprawdę wieża stoi tylko przy rondzie, a reszta ma 5–6 pięter. Budynek czeka na rozbiórkę; na zdjęciu z 23.09.2026 stoi w całości.
import { createKit, STYLE } from './kit.js';
import { skin, MODE } from './skorki.js';

export default {
  id: 'w140367961', name: 'Ilmet', osm: ['w140367961'],
  build([o]) {
    const k = createKit(this.id, this.name, { x: 0, z: 0, angle: 0 }), stone = { style: STYLE.BLANK, color: 0xbfb5a2, roof: 0x77746d };
    const BASE = { h: 5, bay: 4.4, panel: 0xaa9f8c, wall: 0x968a78, fx: 0.10, head: 0.8 };
    const low = { ...o, id: `${this.id}/skrzydla`, y1: 2050, s: STYLE.BLANK, c: stone.color, rc: stone.roof, w: undefined };
    skin(low, { mode: MODE.PUNCH, panel: 0xbfb5a2, glass: 0x2b353b, bay: 2.9, floor: 3.4, lo: 0.26, hi: 0.78, fx: 0.2, lobby: BASE }); k.solids.push(low);
    // Wieża: zaokrąglona od ronda, ceglane pasy i ciągi okien; narożnik od strony Śliskiej z jasnego kamienia.
    const e = 0.12, tower = [[-549.4, -63.2], [-547.4, -66], [-544.6, -68], [-541.4, -68.7 + e], [-537.5, -69.1 + e], [-534.2, -67.8 + e], [-528.5, -63.1 + e], [-521.2, -55 + e], [-514, -46.8], [-512.4, -44.9], [-524.5, -40.6], [-535, -36.9], [-547.5, -32.6], [-554.5, -52.5]];
    const RED = { mode: MODE.RIBBON, panel: 0x8a4a38, glass: 0x27343b, bay: 1.5, floor: 3.7, lo: 0.42, hi: 0.86, fx: 0.05, gap: 0.03 };
    skin(k.prism(tower, 20.5, 82, { style: STYLE.BLANK, color: 0x8a4a38, roof: 0x6e6b66 }), { ...RED, base: 20.5 });
    skin(k.prism([[-549.5, -31.2], [-556, -49.8], [-550.6, -51.7], [-544.1, -33.1]], 20.5, 88, { ...stone, color: 0xc2ae90 }), { mode: MODE.PUNCH, panel: 0xc2ae90, glass: 0x2b353b, bay: 2.1, floor: 3.7, lo: 0.36, hi: 0.68, fx: 0.27, base: 20.5 });
    skin(k.prism([[-545, -60], [-537, -63], [-522, -46], [-540, -40.5]], 82, 92, { ...stone, color: 0x9a958a }), { mode: MODE.PANEL, panel: 0x9a958a, bay: 2.4, floor: 1.2, lo: 0 });
    return k.solids;
  },
};
