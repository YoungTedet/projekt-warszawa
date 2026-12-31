// Ulice wokół placu Grzybowskiego: bloki przy Bagno, Atelier Residence, pawilony, donice i zatoki przy Twardej, kostka na jezdni i szyny po dawnym tramwaju.
// Obrysy i osie ulic z OpenStreetMap, wygląd ze zdjęć Tadeusza (docs/referencje-plac-grzybowski.md); rozstaw słupów, aut i donic jest przyjęty. Bez three.js; rysuje decor/okolica-grzybowski.js, a jezdnie world/surface.js.
import { skin, MODE } from './skorki.js';
import { GLASS } from '../world/glass-kinds.js';
import { os } from './palac-plac.js';
import { signedArea } from '../geo/polygon.js';

// Punktowce Bagno 3, 5 i 7: szerokie ściany to pasy zielonych parapetów i loggii, szczyty z jasnoszarych płyt z jednym rzędem małych okien.
const blok = (pas, szczyt) => (b) => {
  if (b.y1 - b.y0 < 900) return { s: -1, c: 0xc9cdb0, rc: 0x7f807c };
  skin(b, { mode: MODE.RIBBON, panel: pas, glass: 0x39434a, bay: 1.6, floor: 2.88, lo: 0.46, hi: 0.92, fx: 0.035, base: 2.9, edge: (L, x, z, i, l, nx) => (Math.abs(nx) > 0.7 ? null : { mode: MODE.PUNCH, panel: szczyt, glass: 0x3a4349, bay: 5.2, floor: 2.88, lo: 0.36, hi: 0.76, fx: 0.40, base: 2.9 }) });
  return { s: -1, c: szczyt, rc: 0x83847f };
};
export const OKOLICA = {
  w422648044: blok(0xa7b59a, 0xc6c8c3), w30621665: blok(0xa9ba8f, 0xcbccc6), w30621666: blok(0xa6b080, 0xc9c9c0),
  // Atelier Residence (Bagno 2): białe płyty, granatowe szkło, szklany parter za rzędem stalowych słupów; pomarańczowe pasy dokłada rysunek.
  r6947575: (b) => { skin(b, { lobby: { h: 6.4, bay: 3.4, panel: 0x2a3035, wall: 0x8f9a90, fx: 0.03, head: 0.5 }, mode: MODE.PUNCH, panel: 0xe6e7e6, glass: 0x24334a, kind: GLASS.OFFICE, bay: 3.4, floor: 3.35, lo: 0.10, hi: 0.86, fx: 0.13, base: 6.4 }); return { s: -1, c: 0xe6e7e6, rc: 0x8d8f8f }; },
};
export const ATELIER = { a: [-77.8, -433.4], b: [1.5, -456.9], d: 1.45, r: 0.36, h: 6.3, slupy: [6, 14, 22, 30, 38, 46, 54, 70, 78], y0: 6.4, floor: 3.35, bay: 3.4, top: 45.9 };
const wzdluz = ({ a, b, d }, t) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / L, uz = (b[1] - a[1]) / L; return [a[0] + ux * t - uz * d, a[1] + uz * t + ux * d]; };
export const SLUPY = ATELIER.slupy.map((t) => wzdluz(ATELIER, t));

// Parterowe przybudówki bloków od strony ulicy: betonowy okap, zielony tynk i ceglane pole z zielonymi oknami. [obrys od ulicy: a → b, ściana z cegły?]
export const PAWILONY = [
  { r: [[-111, -410.9], [-102.7, -413.6], [-102.2, -412.1], [-101.4, -409.9], [-105.3, -408.6], [-105.8, -410], [-110.8, -408.3], [-111.5, -410.6]], a: [-111, -410.9], b: [-102.7, -413.6], cegla: true },
  { r: [[-55.2, -427], [-47.8, -429.4], [-47.5, -428.4], [-46.5, -425.5], [-50.2, -424.3], [-50.7, -425.8], [-55.7, -424.1], [-56.5, -426.6]], a: [-55.2, -427], b: [-47.8, -429.4], cegla: false },
];
// Donice z rdzewiejącej stali na narożniku Emilii Plater i Twardej, w jednym rzędzie wzdłuż Twardej.
export const DONICE_TWARDA = { a: 0.62, h: 0.86, lista: [0, 1, 2].map((i) => os(-279.2 + i * 2.35, -362.6 - i * 1.12, -25.5)) };
// Auta w zatokach przy Twardej, skośnie do jezdni: środki miejsc co 2,9 m wzdłuż osi zatoki z OSM.
const ZATOKA = [[-279.9, -370], [-272, -372.6], [-263.3, -376.6], [-255.4, -381.2], [-247.9, -387.1], [-240.5, -394.4]];
export function autaTwarda() {
  const o = []; let od = 1.2, i = 0; for (let k = 1; k < ZATOKA.length; k++) { const [ax, az] = ZATOKA[k - 1], [bx, bz] = ZATOKA[k], L = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / L, uz = (bz - az) / L; let t = od; for (; t < L; t += 2.95, i++) if (i % 8 !== 5) o.push([ax + ux * t, az + uz * t, Math.atan2(uz, ux) + (i % 5 === 2 ? 1.05 - Math.PI : 1.05)]); od = t - L; }
  return o;
}
// Nawierzchnia jezdni według osi z OSM: kostka na Bagno i na placu przy arkadach, płytki w zatoce, szyny w jezdni placu. [punkty, pół szerokości]
export const KOSTKA_JEZDNI = [
  { p: [[-131, -410.6], [-119, -416], [-101, -421], [-81, -427], [-70, -430], [-21, -444], [9, -453], [27, -460]], w: 4.6, kolor: [0.082, 0.083, 0.086], plyta: [0.24, 0.12] },
  { p: [[-133, -410], [-138, -416], [-144, -431], [-147, -438.5]], w: 4.4, kolor: [0.175, 0.176, 0.180], plyta: [0.42, 0.20] },
  { p: ZATOKA.map(([x, z]) => [x, z]), w: 2.75, kolor: [0.150, 0.146, 0.140], plyta: [0.30, 0.20] },
];
export const SZYNY = { p: [[-232, -424], [-227, -431], [-225, -435], [-213, -471], [-203, -501], [-202, -504], [-196, -530], [-191, -554], [-186, -580], [-182, -605]], od: -1.9 };

const cm = (v) => Math.round(v * 100);
export function okolicaGrzybowski(city) {
  const T = city.tileSize, kafel = (x, z) => city.tiles[`${Math.floor(x / T)},${Math.floor(z / T)}`], solids = (city.solids ??= []); if (!kafel(-280, -370) || !kafel(-80, -430)) return;
  for (const [x, z] of SLUPY) { const r = ATELIER.r; solids.push({ id: 'słup Atelier Residence', y0: 0, y1: ATELIER.h, rings: [[[x - r, z - r], [x + r, z - r], [x + r, z + r], [x - r, z + r]]] }); }
  for (const o of DONICE_TWARDA.lista) { const a = DONICE_TWARDA.a, r = [[-a, -a], [a, -a], [a, a], [-a, a]].map(([u, v]) => o.w(u, v)); solids.push({ id: 'donica przy Twardej', y0: 0, y1: DONICE_TWARDA.h, rings: [signedArea(r) > 0 ? r : r.reverse()] }); }
  for (const [x, z, a] of autaTwarda()) kafel(x, z).cars.push(cm(x), cm(z), Math.round(a * 1000));
}

// Kod shadera asfaltu (world/surface.js): zamienia masę na kostkę tam, gdzie leży naprawdę, i zostawia szyny. Prostokąt otaczający odcina resztę miasta.
const F = (v) => v.toFixed(3), ramka = (p, m) => { const x = p.map((q) => q[0]), z = p.map((q) => q[1]); return `gp.x > ${F(Math.min(...x) - m)} && gp.x < ${F(Math.max(...x) + m)} && gp.y > ${F(Math.min(...z) - m)} && gp.y < ${F(Math.max(...z) + m)}`; };
export const JEZDNIE_GLSL = `
  if (gp.x > -290. && gp.x < 35. && gp.y < -360. && gp.y > -612.) { float px = max(gpw, 1e-4);
${KOSTKA_JEZDNI.map((o) => `    if (${ramka(o.p, o.w)}) { float d = 99.; vec2 q = vec2(0.), a, u, r; float s, l;
${o.p.slice(1).map((b, i) => { const a = o.p[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]); return `      a = gp - vec2(${F(a[0])}, ${F(a[1])}); u = vec2(${F((b[0] - a[0]) / L)}, ${F((b[1] - a[1]) / L)}); s = dot(a, u); l = dot(a, vec2(-u.y, u.x)); r = vec2(s - clamp(s, 0., ${F(L)}), l); if (length(r) < d) { d = length(r); q = vec2(s, l); }`; }).join('\n')}
      if (d < ${F(o.w)}) { vec2 b = bond(q.yx, vec2(${F(o.plyta[0])}, ${F(o.plyta[1])}), 0.006, 4.); float big = nFbm(gp * 0.23), v = 0.80 + 0.40 * big; v *= 1. + b.x * 0.34 * fade(4.); v *= 1. - 0.50 * b.y * fade(5.); v *= 1. - 0.25 * smoothstep(0.52, 0.74, nFbm(gp * 0.9 + 4.)); v *= 1. + (nHash(floor(gp * 80.)) - 0.5) * 0.14 * fade(80.);
        diffuseColor.rgb = vec3(${o.kolor.map(F).join(', ')}) * v; k = 1.; matCell(k, 1, q.yx, floor(q.yx / vec2(${F(o.plyta[0])}, ${F(o.plyta[1])})), 0.7, 1.); } }`).join('\n')}
    if (${ramka(SZYNY.p, 4)}) { float d = 99., e = 99., a1 = 0.; vec2 a, u; float s, l, r;
${SZYNY.p.slice(1).map((b, i) => { const a = SZYNY.p[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]); return `      a = gp - vec2(${F(a[0])}, ${F(a[1])}); u = vec2(${F((b[0] - a[0]) / L)}, ${F((b[1] - a[1]) / L)}); s = dot(a, u); l = dot(a, vec2(-u.y, u.x)); r = length(vec2(s - clamp(s, 0., ${F(L)}), l)); if (r < e) { e = r; d = l; a1 = s; }`; }).join('\n')}
      if (e < 5.) { float v = abs(abs(d - ${F(SZYNY.od)}) - 0.7175) + (nVal(gp * 3.) - 0.5) * 0.012, tor = 1. - smoothstep(0.85, 1.25, abs(d - ${F(SZYNY.od)})), sz = 1. - smoothstep(0.030, 0.034 + px, v), row = (1. - smoothstep(0.010, 0.014 + px, abs(v - 0.050))), brud = 1. - smoothstep(0.05, 0.22, v + (nVal(gp * 7.) - 0.5) * 0.12), lata = step(0.80, nHash(vec2(floor(a1 / 9.), 3.7)));
        k *= 1. + 0.10 * tor * (nVal(gp * 1.3) - 0.3); k *= 1. - 0.42 * brud * fade(4.); k *= 1. - 0.65 * row * fade(9.) * (1. - lata);
        vec3 stal = mix(vec3(0.115, 0.080, 0.058), vec3(0.200, 0.195, 0.190), smoothstep(0.35, 0.7, nVal(vec2(a1 * 0.8, 2.)))); float m = sz * (1. - lata) * min(1., 0.06 / px); diffuseColor.rgb = mix(diffuseColor.rgb, stal, m); k = mix(k, 1., m); } }
  }`;
