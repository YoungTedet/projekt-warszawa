// Wschodnia strona Marszałkowskiej i rondo Dmowskiego: Rotunda PKO, pawilon Cepelii oraz materiały Ściany Wschodniej.
// Wspólny układ: (0, 0), kąt 70°, więc u rośnie na południe wzdłuż ulicy, a v na zachód (fronty mają v ≈ −316).
import { createKit, STYLE } from './kit.js';
import { inPolygon } from '../geo/polygon.js';

export const STREET = { x: 0, z: 0, angle: 70 };
export const ROTUNDA = { u: 288.7, v: -356.4, r: 17.1, glass: 15.7, eave: 11.3, top: 14.2, hub: 5.5 };
const same = (b, o) => ({ ...b, w: undefined, id: `${o}/${b.id}` });

export const rotunda = {
  id: 'rotunda', name: 'Rotunda PKO', osm: ['w743253236'],
  build() {
    const k = createKit(this.id, this.name, STREET), { u, v, glass, eave, hub, top } = ROTUNDA;
    k.prism(k.ellipse(u, v, glass, glass, 48), 0, eave, { style: STYLE.GLASS, color: 0x9db5a8, roof: 0xb9bdbb });
    k.prism(k.ellipse(u, v, hub, hub, 24), eave, top - 0.5, { style: STYLE.BLANK, color: 0xd9dcdb, roof: 0xc4c8c7 });
    return k.solids;
  },
};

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
const stores = (b) => (b.y1 <= 550 ? { s: 0, c: 0x55605f, rc: 0x8b8f8c } : b.y0 >= 1750 ? { s: -1, c: 0x5f5a53, rc: 0x98968f } : { s: 0, c: 0xb4cfc8, rc: 0x9aa09d });
export const EAST = {
  w963063721: stores, w25911176: stores,
  w235884188: { s: 2, c: 0xd9dbd9, rc: 0x9c9e9c }, w235884187: { s: 2, c: 0xd9dbd9, rc: 0x9c9e9c }, // wieżowce mieszkalne; styl 2, bo ziarno stylu 1 daje im cegłę
  w25911058: (b) => (b.y1 === 9500 ? { s: 1, c: 0xeae9e2, y1: 10600 } : { c: 0x59605f, rc: 0x84867f }), // Novotel: 106 m, OSM zaniża
  w28759009: (b) => (b.y0 === 0 && b.y1 === 350 ? {} : { c: 0xc9c2b2 }), // Hotel Metropol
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
