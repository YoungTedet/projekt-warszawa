// Dworzec Centralny: hala i skrzydła z OSM w ciemnoszarej okładzinie, wielki wygięty dach w decor/dworzec-centralny.js.
// Układ lokalny: u wzdłuż hali na wschód (±66), v w poprzek na południe (±43), środek w (−193; 331,9).
import { createKit, STYLE } from './kit.js';
import { skin, MODE } from './skorki.js';

export const HALL = { x: -193, z: 331.9, c: 0.952, s: -0.307, U: 66, V: 43, PV: 21 };
export const toWorld = (u, v) => [HALL.x + u * HALL.c - v * HALL.s, HALL.z + u * HALL.s + v * HALL.c];
export const toLocal = (x, z) => { const a = x - HALL.x, b = z - HALL.z; return [a * HALL.c + b * HALL.s, -a * HALL.s + b * HALL.c]; };
// Spód dachu: łuk nad środkiem, najniżej na linii filarów, dalej szybko w górę ku okapowi.
export const soffit = (v) => { const a = Math.abs(v); if (a <= HALL.PV) return 14.1 - 2.2 * (a / HALL.PV) ** 2; const t = Math.min(1, (a - HALL.PV) / (HALL.V - HALL.PV)); return 11.9 + 2.9 * Math.sin((t * Math.PI) / 2) ** 0.85; };
export const roofTop = (v) => 17.1 + 1.5 * (Math.abs(v) / HALL.V) ** 2;
export const PLATFORMS = []; // długie wiaty pętli autobusowej (obrysy OSM), rysowane w decor

const DARK = { mode: MODE.RIBBON, panel: 0x959b9d, glass: 0x4c6470, bay: 1.7, floor: 4.1, lo: 0.34, hi: 0.76, fx: 0.05, gap: 0.03, base: 3.3 };
export default {
  id: 'w367491792', name: 'Warszawa Centralna', osm: ['w367491792', 'w239993879', 'w239993880'],
  build(old) {
    const k = createKit(this.id, this.name, { x: HALL.x, z: HALL.z, angle: (Math.atan2(HALL.s, HALL.c) * 180) / Math.PI });
    const mid = (b) => { const r = b.r[0], n = r.length / 2; let x = 0, z = 0; for (let i = 0; i < r.length; i += 2) { x += r[i] / 100 / n; z += r[i + 1] / 100 / n; } return toLocal(x, z); };
    for (const b of old) {
      if (b.g !== this.id) { const r = b.r[0], q = []; for (let i = 0; i < 8; i += 2) q.push([r[i] / 100, r[i + 1] / 100]); PLATFORMS.push(q); continue; }
      if (b.k) continue; // połać dachu z OSM
      const [, v] = mid(b), o = { ...b };
      if (b.c === 0xc0c0c0) Object.assign(o, { s: STYLE.BLANK, c: 0xa9aaa6, rc: 0xa9aaa6, w: undefined, y1: Math.round(soffit(v) * 100) + 20 }); // filary do spodu dachu
      else if (b.y0 === 330 && b.y1 === 1500) skin(Object.assign(o, { s: 0, c: 0x4c5559, rc: 0x7b7f80, y1: 1400, w: undefined }), { mode: MODE.CURTAIN, panel: 0x3a4249, glass: 0x2f4c62, bay: 2.1, floor: 2.13, lo: 0.05, hi: 0.96, fx: 0.035, base: 3.3 });
      else if (b.y0 === 330) skin(Object.assign(o, { s: STYLE.BLANK, c: 0x63696c, rc: 0x6e7274 }), DARK);
      else if (b.y0 === 1150) skin(Object.assign(o, { s: STYLE.BLANK, c: 0x565c5f, rc: 0x6e7274, y1: 1290, w: undefined }), { ...DARK, mode: MODE.PANEL, floor: 0.6, lo: 0 });
      else o.c = 0x6f7577;
      k.solids.push(o);
    }
    // Przyziemie cofnięte pod piętrem: oszklone lokale między przejściami do hali (ciągi piesze z OSM zostają wolne).
    for (const [u0, u1] of [[-55, -36], [-30, -15], [16, 31], [37, 58]]) for (const [v0, v1] of [[-19, -4], [4.5, 19]])
      skin(k.box(u0, u1, v0, v1, 0, 3.3, { style: STYLE.BLANK, color: 0x4b5053 }), { mode: MODE.PANEL, panel: 0x5b6164, bay: 2, floor: 1.1, lo: 0, lobby: { h: 3.3, bay: 2.5, panel: 0x4b5053, wall: 0xc2b498, fx: 0.025, head: 0.42 } });
    return k.solids;
  },
};
