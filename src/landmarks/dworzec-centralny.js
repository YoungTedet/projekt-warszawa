// Dworzec Centralny: skrzydła z OSM w grafitowej okładzinie, pusta w środku szklana hala (plan: dworzec-hala.js) i wielki wygięty dach (decor/dworzec-centralny.js).
import { createKit, STYLE } from './kit.js';
import { skin, MODE } from './skorki.js';
import { HALL, BLOCKS, toLocal, soffit } from './dworzec-hala.js';
export { HALL, toWorld, toLocal, soffit, roofTop, furnishDworzec, taxiRank } from './dworzec-hala.js';

export const PLATFORMS = []; // długie wiaty pętli autobusowej (obrysy OSM), rysowane w decor

const DARK = { mode: MODE.RIBBON, panel: 0x777d7f, glass: 0x5f86a0, bay: 1.35, floor: 8.2, lo: 0.09, hi: 0.47, fx: 0.05, gap: 0.03, base: 3.3 };
const SHOP = { mode: MODE.PANEL, panel: 0x6c7274, bay: 2, floor: 1.1, lo: 0, lobby: { h: 3.3, bay: 2.5, panel: 0x3f4548, wall: 0xc2b498, fx: 0.025, head: 0.42 } };
const LID = 14.3; // strop ukryty w grubości dachu: domyka halę od góry i opiera się na skrajnych filarach
export default {
  id: 'w367491792', name: 'Warszawa Centralna', osm: ['w367491792', 'w239993879', 'w239993880'],
  build(old) {
    const k = createKit(this.id, this.name, HALL);
    const mid = (b) => { const r = b.r[0], n = r.length / 2; let x = 0, z = 0; for (let i = 0; i < r.length; i += 2) { x += r[i] / 100 / n; z += r[i + 1] / 100 / n; } return toLocal(x, z); };
    for (const b of old) {
      if (b.g !== this.id) { const r = b.r[0], q = []; for (let i = 0; i < 8; i += 2) q.push([r[i] / 100, r[i + 1] / 100]); PLATFORMS.push(q); continue; }
      if (b.k || b.y1 === 330) continue; // połać dachu, wiatrołapy i windy z OSM: rysuje je decor
      const [u, v] = mid(b), o = { ...b };
      if (b.c === 0xc0c0c0) Object.assign(o, { s: STYLE.BLANK, c: 0xa9aaa6, rc: 0xa9aaa6, w: undefined, y1: Math.abs(u) < 60 ? LID * 100 : Math.round(soffit(v) * 100) + 20 }); // filary
      else if (b.y0 === 330 && b.y1 === 1500) continue; // hala: wnętrze zamiast pełnej bryły
      else if (b.y0 === 330) skin(Object.assign(o, { s: STYLE.BLANK, c: 0x53595c, rc: 0x6e7274, w: undefined, zadaszona: true }), DARK); // pod wielkim dachem: bez klimatyzatorów, które z hali wisiałyby w powietrzu
      else if (b.y0 === 1150) skin(Object.assign(o, { s: STYLE.BLANK, c: 0x3b4145, rc: 0x6e7274, y1: 1290, w: undefined }), { mode: MODE.CURTAIN, panel: 0x9ea3a4, glass: 0x2f4c62, bay: 1.25, floor: 1.4, base: 11.5, lo: 0.05, hi: 0.97, fx: 0.04 });
      else o.c = 0x6f7577;
      k.solids.push(o);
    }
    for (const r of BLOCKS) skin(k.prism(r, 0, 3.3, { style: STYLE.BLANK, color: 0x4b5053, roof: 0x4b5053 }), SHOP);
    k.box(-56.6, 57, -21.95, 21.95, LID, 16, { style: STYLE.BLANK, color: 0x6c7276, roof: 0x6c7276 });
    return k.solids;
  },
};
