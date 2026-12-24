// Wschodnia strona Marszałkowskiej i rondo Dmowskiego: Rotunda PKO, pawilon Cepelii oraz materiały Ściany Wschodniej.
// Wspólny układ: (0, 0), kąt 70°, więc u rośnie na południe wzdłuż ulicy, a v na zachód (fronty mają v ≈ −316).
import { createKit, STYLE } from './kit.js';
import { inPolygon } from '../geo/polygon.js';
import { skin, MODE } from './skorki.js';
import { GLASS } from '../world/glass-kinds.js';
import { TEX } from './faktury.js';
import { PLANSZE, BOK } from '../data/domy-centrum.js';

export const STREET = { x: 0, z: 0, angle: 70 };
export const ROTUNDA = { u: 288.7, v: -356.4, r: 17.1, glass: 15.7, eave: 11.9, top: 13.9, hub: 5.5, core: 4.6, teeth: 28 };
const same = (b, o) => ({ ...b, w: undefined, id: `${o}/${b.id}` });

export const rotunda = {
  id: 'rotunda', name: 'Rotunda PKO', osm: ['w743253236'],
  build() {
    // Szkło jest przezroczyste (decor/rondo.js), więc bryłami są tylko posadzka i drewniany trzon. Ściana walca: rotundaWall() w kolizjach.
    const k = createKit(this.id, this.name, STREET), { u, v, glass, core, eave, hub, top } = ROTUNDA;
    k.prism(k.ellipse(u, v, glass, glass, 56), 0, 0.12, { style: STYLE.BLANK, color: 0xbdb9b0, roof: 0xb9b4a8 });
    k.prism(k.ellipse(u, v, core, core, 24), 0.12, eave - 0.4, { style: STYLE.BLANK, color: 0xb08c64, roof: 0x8f8b83 });
    k.prism(k.ellipse(u, v, hub, hub, 24), eave, top - 0.5, { style: STYLE.BLANK, color: 0xd9dcdb, roof: 0xc4c8c7 });
    return k.solids;
  },
};

// Kolizja szklanego walca Rotundy (bez siatki, bo szybę rysuje decor).
export const rotundaWall = () => { const { u, v, glass, eave } = ROTUNDA, k = createKit('rotunda', '', STREET); k.prism(k.ellipse(u, v, glass, glass, 32), 0, eave); const f = k.solids[0].r[0], ring = []; for (let i = 0; i < f.length; i += 2) ring.push([f[i] / 100, f[i + 1] / 100]); return { id: 'rotunda', rings: [ring], y0: 0, y1: eave }; };

export const cepelia = {
  id: 'cepelia', name: 'Pawilon Cepelii', osm: ['w28252466'],
  build(osm) {
    const k = createKit(this.id, this.name, STREET), white = { style: STYLE.BLANK, color: 0xf0f0ec, roof: 0xd4d4cf }, R = (e) => k.rect(414.35 + e, 447.4 - e, -260.2 + e, -242.85 - e);
    for (const b of osm.filter((b) => b.y0 === 0)) k.raw(same(b, 'cepelia'), { color: 0x4f5a5c, roof: 0xd4d4cf });
    k.prism(R(0), 3.5, 4.5, white); k.prism(R(0.25), 4.5, 7, { style: STYLE.GLASS, color: 0x7d9296, roof: 0xd4d4cf }); k.prism(R(0), 7, 8.1, white);
    return k.solids;
  },
};

// Domy Towarowe Centrum: ciemny przeszklony parter, mleczne szkło pięter, ciemna żaluzjowa nadbudowa.
// Piętra: szklana ściana z cienkimi listwami (decor/glebia.js); za planszami reklam głębi nie ma, bo by je przebiła.
const HUNG = (x, z) => { const a = STREET.angle * Math.PI / 180, u = x * Math.cos(a) + z * Math.sin(a), v = -x * Math.sin(a) + z * Math.cos(a); return (v > -317 && PLANSZE.some((p) => u > p[3] - 0.1 && u < p[4] + 0.1)) || (u > 231 && BOK.some((p) => v > p[3] - 0.1 && v < p[4] + 0.1)); };
const STORE = { mode: MODE.CURTAIN, kind: GLASS.RONDO, panel: 0x7f8b8f, glass: 0x6fa8a0, bay: 3, floor: 2.88, base: 5.65, lo: 0.013, hi: 0.987, fx: 0.012, deep: 0.10, band: 0.07, clear: HUNG }; // zdjęcia z 2025–2026: cztery rzędy prawie kwadratowych, zielonkawych tafli i cienkie stalowe podziały
const stores = (b) => { if (b.y0 === 550) skin(b, STORE); return b.y1 <= 550 ? { s: 0, c: 0x55605f, rc: 0x8b8f8c } : b.y0 >= 1750 ? { s: -1, c: 0x5f5a53, rc: 0x98968f } : { s: 0, c: 0xb4cfc8, rc: 0x9aa09d }; };
// Skórki elewacji (wzór w shaderze, docs/referencje-wschod.md). Wieżowce Ściany Wschodniej: poziome pasy okien i balkonów w jasnych płytach.
const TOWER = { mode: MODE.RIBBON, panel: 0xc9cccb, glass: 0x434e55, bay: 1.55, floor: 2.92, lo: 0.36, hi: 0.8, fx: 0.05, gap: 0.24, from: 7, tex: TEX.beton, deep: 0.13, band: 0.34, frame: 0x6d7375, sill: 0xa9adac, fh: 26 };
const tower = (b) => { if (b.y1 - b.y0 > 5000) skin(b, { ...TOWER, edge: (L, x, z, i, l) => (l < 7 ? { mode: MODE.PANEL, bay: 1.4, floor: 1.46, lo: 0 } : null) }); return { s: 2, c: 0xd9dbd9, rc: 0x9c9e9c }; };
// Novotel: białe płyty z siatką fug, małe okna, ślepe szczyty; niski cokół ze szkła i brązowej blachy (gzyms: decor/rondo.js).
const novotel = (b) => {
  if (b.y1 === 9500) { b.y1 = 10600; skin(b, { mode: MODE.PUNCH, panel: 0xe6e5df, glass: 0x2b3339, bay: 3.5, floor: 3.27, lo: 0.34, hi: 0.7, fx: 0.29, base: 4.5, tex: TEX.lany, deep: 0.28, fh: 45, frame: 0x3a3f42, sill: 0xb9bcba, edge: (L, x, z, i, l) => (l < 30 ? { mode: MODE.PANEL, bay: 1.75, floor: 1.635, lo: 0 } : null) }); return { s: -1, c: 0xe6e5df, rc: 0x8d8f8e }; }
  if (b.y0 === 0) skin(b, { mode: MODE.PANEL, panel: 0x6d6459, bay: 2.4, floor: 1.2, lo: 0, lobby: { h: 3.2, bay: 2.4, panel: 0x574d42, wall: 0x93795a, fx: 0.02, head: 0.18 } });
  return b.y1 > 460 ? { s: -1, c: 0x77736c, rc: 0x6e6d69 } : { s: -1, c: 0x6d6459, rc: 0x5e5f5f };
};
// Metropol: głęboka krata z jasnego betonu od Marszałkowskiej, beżowe szczyty, w parterze szkło.
const metropol = (b) => {
  if (b.y0 === 0 && b.y1 === 350) skin(b, { mode: MODE.PANEL, panel: 0x4d4b47, bay: 3.2, floor: 1.2, lo: 0, lobby: { h: 3.4, bay: 3.2, panel: 0x43423f, wall: 0x9c8468, fx: 0.025, head: 0.35 } });
  if (b.y0 === 350) skin(b, { mode: MODE.PUNCH, panel: 0xd3ccbf, glass: 0x363f45, bay: 3.3, floor: 3.44, lo: 0.14, hi: 0.86, fx: 0.24, base: 3.5, tex: TEX.beton, deep: 0.26, frame: 0xc9c8c2, sill: 0x9a948a, edge: (L, x, z, i, l) => (l < 19 ? { mode: MODE.PANEL, panel: 0xbfa994, bay: 1.2, floor: 0.6, lo: 0 } : null) });
  return b.y0 === 0 && b.y1 === 350 ? { s: -1 } : { c: 0xd0c9bc, s: b.y0 >= 350 ? -1 : 1 };
};
// Marszałkowska 124: różowy granit, zielona stolarka, u góry wysokie okna między pilastrami, niżej dwa wysunięte pasy.
const GRANITE = 0x7b625a, FRAME = 0x2b463d;
const marsz124 = (b) => {
  const rose = b.c === 0x694d4f, H = b.y1 - b.y0;
  if (b.y0 === 0 && H > 200 && b.r[0].length > 60) { skin(b, { mode: MODE.PANEL, panel: GRANITE, tex: TEX.granit, bay: 1.2, floor: 0.75, lo: 0, lobby: { h: 3, bay: 2.6, panel: FRAME, wall: 0xa08a70, fx: 0.03, head: 0.2 } }); return { s: -1, c: GRANITE, rc: 0x77716c }; }
  if (rose && H > 300) skin(b, { mode: MODE.PANEL, panel: GRANITE, tex: TEX.granit, bay: 1.2, floor: 0.75, lo: 0, edge: (L, x, z, i, l) => (l > 25 && H < 1200 ? { mode: MODE.RIBBON, bay: 1.6, floor: H < 700 ? 3.2 : 5, base: b.y0 / 100, lo: 0.3, hi: 0.86, fx: 0.035, glass: 0x33504a, deep: 0.14, band: 0.3, frame: 0x2f5a48, sill: 0x6b5750 } : null) });
  else if (H > 1500) skin(b, { mode: MODE.CURTAIN, panel: b.y0 === 1300 ? 0x70574e : FRAME, glass: 0x3a5450, bay: b.y0 === 1300 ? 3.15 : 1.5, floor: 1.75, lo: 0.035, hi: 0.965, fx: b.y0 === 1300 ? 0.14 : 0.04, base: b.y0 / 100 });
  return rose ? { s: -1, c: GRANITE, rc: 0x77716c } : { s: 0, c: 0x66736e, rc: 0x7f817e };
};
// Centrum Marszałkowska: zielonkawe szkło z gęstymi pionowymi żyletkami, u dołu lokale z OSM.
const sezam = (b) => { if (b.y0 >= 600 && b.y1 - b.y0 > 400) skin(b, { mode: MODE.CURTAIN, panel: 0x7f9a93, glass: 0x1f3f3d, bay: 0.95, floor: 3.8, lo: 0.05, hi: 0.95, fx: 0.085, base: 6.4, deep: 0.32, band: 0.16 }); return b.y0 >= 600 ? { c: 0x3f5d58, rc: 0x8b8f8d } : { rc: 0x8b8f8d }; };
const widok = (b) => { if (b.y1 >= 5700) { skin(b, { mode: MODE.CURTAIN, panel: 0xc3cacb, glass: 0x39525e, bay: 1.5, floor: 3.65, lo: 0.09, hi: 0.95, fx: 0.06, lobby: { h: 7, bay: 3, panel: 0xa9b1b3, wall: 0xa5937a, fx: 0.03, head: 0.5 } }); return { c: 0x8fa3a8 }; } return {}; };

export const EAST = {
  w963063721: stores, w25911176: stores, w235884188: tower, w235884187: tower, w32129912: (b) => { skin(b, { ...TOWER, from: 6 }); return { s: 3, c: 0xc4c6c4, rc: 0x9c9e9c }; },
  w25911058: novotel, w28759009: metropol, w28486696: marsz124, w579369105: sezam, w774857072: widok,
};

// Rabaty na rondzie: kwiaty w obwódce z niskiego żywopłotu na czterech skrawkach zieleni z OSM. Układ przybliżony według zdjęć.
// Dopisujemy je do danych, więc rośliny, żywopłoty i kolizje robi reszta miasta. Pierwszy punkt obrysu wybiera rodzaj rabaty (flowers.js).
const RONDO = { x: 391.5, z: 219.3, r0: 20.4, r1: 22.8 };
export function plantRondo(city) {
  const T = city.tileSize, { x, z, r0, r1 } = RONDO, ring = (f) => { const o = []; for (let i = 0; i < f.length; i += 2) o.push([f[i] / 100, f[i + 1] / 100]); return o; };
  const near = Object.values(city.tiles).flatMap((t) => t.areas.filter((a) => a.k === 'grass').map((a) => a.r.map(ring))).filter((r) => r[0].some((p) => Math.hypot(p[0] - x, p[1] - z) < 27));
  const lamps = Object.values(city.tiles).flatMap((t) => [...(t.lamps ?? [])].flatMap((v, i, l) => (i % 3 ? [] : [[v / 100, l[i + 1] / 100]]))), at = (r, a) => [x + Math.cos(a) * r, z + Math.sin(a) * r], N = 180, hash = (a, b) => { const s = Math.sin(a * 91.7 + b * 47.3) * 43758.5453; return s - Math.floor(s); };
  const ok = Array.from({ length: N }, (_, k) => { const a = (k / N) * Math.PI * 2; return near.some((g) => [r0 - 0.9, (r0 + r1) / 2, r1 + 0.7].every((r) => inPolygon(...at(r, a), g))) && !lamps.some((l) => Math.hypot(l[0] - at(21.6, a)[0], l[1] - at(21.6, a)[1]) < 1.9); });
  const start = ok.indexOf(false); if (start < 0) return;
  for (let k = 1, run = []; k <= N; k++) {
    const i = (start + k) % N; if (ok[i] && k < N) { run.push((i / N) * Math.PI * 2); continue; }
    if (run.length > 7) {
      const a = run.slice(1, -1), out = [...a.map((q) => at(r1, q)), ...[...a].reverse().map((q) => at(r0, q))], cm = (p) => p.flatMap((q) => q.map((v) => Math.round(v * 100)));
      let j = out.findIndex((p) => { const [u, v] = p.map((q) => Math.round(q * 100) / 100); return hash(Math.round(u), Math.round(v)) < 0.17; }); if (j < 0) j = 0;
      const t = city.tiles[`${Math.floor(out[0][0] / T)},${Math.floor(out[0][1] / T)}`]; if (!t) { run = []; continue; }
      t.areas.push({ k: 'grass', r: [cm([...out.slice(j), ...out.slice(0, j)])] });
      (t.fences ??= []).push({ k: 'h', h: 45, p: cm(a.map((q) => at(r1 + 0.35, q))) }, { k: 'h', h: 45, p: cm(a.map((q) => at(r0 - 0.35, q))) });
    }
    run = [];
  }
}
