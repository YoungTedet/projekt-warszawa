// Złota, Chmielna, Emilii Plater i Pasaż Wiecha: budynki, którym OSM daje dobry obrys, ale nie podział brył ani materiał.
// Relax, Zodiak, pawilon na Chmielnej, niski pawilon Złota 8A i Emilii Plater 36 z cofniętym piętrem. Źródła: docs/referencje-zlota-chmielna.md.
import { SKINS, MODE } from './skorki.js';
import { murPrzyRelaxie, restauracje } from './pasaz-wiecha.js';

const skin = (b, o) => { SKINS.push({ g: 'pasaż Wiecha', r: b.r, y0: b.y0, y1: b.y1, w: b.w, o }); return b; };
const smooth = (b, c, rc) => Object.assign(b, { s: -1, c, rc, rs: undefined, rh: undefined, e: undefined, f: undefined });

// Odsuwa obrys do środka o d metrów (narożniki ścięte pod kątem dwusiecznej).
function inset(r, d) {
  const P = []; for (let i = 0; i < r.length; i += 2) P.push([r[i], r[i + 1]]);
  const n = P.length, N = P.map((p, i) => { const q = P[(i + 1) % n], L = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1; return [(q[1] - p[1]) / L, -(q[0] - p[0]) / L]; });
  return P.flatMap((p, i) => { const a = N[(i + n - 1) % n], b = N[i], k = (d * 100) / Math.max(0.4, 1 + a[0] * b[0] + a[1] * b[1]); return [Math.round(p[0] - (a[0] + b[0]) * k), Math.round(p[1] - (a[1] + b[1]) * k)]; });
}

// Relax: cofnięte szklane przyziemie, pas okien i betonowa skrzynia, na której wisi wielki baner.
export const RELAX = { a: [360.27, -134.35], b: [337.8, -126.2], top: 11.2 };
const relax = {
  id: 'relax', name: 'Scena Relax', osm: ['w463022488'],
  build([b]) {
    const low = { ...b, y1: 440 }, mid = { ...b, id: 'relax/okna', sh: undefined, n: undefined, y0: 440, y1: 560 }, up = { ...b, id: 'relax/skrzynia', sh: undefined, n: undefined, y0: 560, y1: RELAX.top * 100 };
    smooth(low, 0x3b3d3e, 0x8a8884); smooth(mid, 0x4a4c4c, 0x8a8884); smooth(up, 0x9c988f, 0x77756f);
    skin(low, { mode: MODE.PANEL, panel: 0x4a4b4a, bay: 2, floor: 1.4, lo: 0, lobby: { h: 4.3, bay: 2.4, panel: 0x2b2d2e, wall: 0x6f5a48, fx: 0.03, head: 0.4 } });
    skin(mid, { mode: MODE.RIBBON, panel: 0x6e6c67, glass: 0x232a2e, bay: 1.2, floor: 1.2, lo: 0.12, hi: 0.9, fx: 0.04, base: 4.4 }); skin(up, { mode: MODE.PANEL, panel: 0x9c988f, bay: 3, floor: 1.88, lo: 0, base: 5.6, gap: 0 });
    return [low, mid, up];
  },
};
// Szklane pawilony: Zodiak i dawny Kiseki (dziś restauracja), oba z cienkim dachem; Złota 8A z ciemnymi witrynami.
const pavilion = (id, osm, roofC, o) => ({ id, name: '', osm: [osm], build([b]) { smooth(b, o.panel, roofC); skin(b, { ...o, lobby: { h: b.y1 / 100 - 0.55, bay: 2.1, wall: 0x8a7a63, fx: 0.028, head: 0.25, ...o.lobby, panel: o.frame } }); return [b]; } });
const PAV = { mode: MODE.PANEL, bay: 2.1, floor: 0.6, lo: 0, gap: 0 };
export const zodiak = pavilion('zodiak', 'w28823843', 0xb9bcb8, { ...PAV, panel: 0xe4e4df, frame: 0xb9beb9, lobby: { wall: 0xb0a58e } });
const kiseki = pavilion('kiseki', 'w903197450', 0x9aa59f, { ...PAV, panel: 0x7f958c, frame: 0x55706a, lobby: { wall: 0x7d6a4c } });
// Od pasażu dobudówka ma goły, brudny beton z drzwiami technicznymi, a witryny dopiero bliżej Złotej.
const zlota8a = { id: 'zlota-8a', name: '', osm: ['w902832273'], build([b]) { const [mur, lokal] = murPrzyRelaxie(b); smooth(mur, 0xb3b0a7, 0x6f706e); smooth(lokal, 0x3a3f3e, 0x6f706e); skin(lokal, { ...PAV, panel: 0x3a3f3e, lobby: { h: 3.3, bay: 2.1, wall: 0x8c8371, fx: 0.028, head: 0.25, panel: 0x23282a } }); return [mur, lokal]; } };

const kawiarnia = pavilion('kawiarnia-relax', 'w337427056', 0x6f706e, { ...PAV, panel: 0x2b2d2e, frame: 0x1f2224, lobby: { wall: 0xa58a63 } });
// Kremowy blok przy pasażu: w parterze restauracje za szkłem, nad jedną z nich przeszklone piętro.
const LOKALE = { ...PAV, panel: 0x34383a }, bar = { bay: 2.1, wall: 0x7a5a40, fx: 0.028, head: 0.25, panel: 0x1d2123 };
const zlota11 = { id: 'zlota-11', name: '', osm: ['w30609769'], build(osm) { const niski = osm.find((b) => b.id === 'w1548923484'); if (!niski) return osm; const pietro = smooth(restauracje(niski), 0x34383a, 0x6f706e); skin(smooth(niski, 0x34383a, 0x6f706e), { ...LOKALE, lobby: { ...bar, h: 2.65 } }); skin(pietro, { mode: MODE.CURTAIN, panel: 0x1f2325, glass: 0x3b4648, bay: 2.1, floor: 3.4, base: 3.2, lo: 0.05, hi: 0.9, fx: 0.02 }); return [...osm, pietro]; } };

// Emilii Plater 36: pięć pięter bez balkonów i cofnięte szóste z rzędem małych okien.
const plater36 = {
  id: 'plater-36', name: '', osm: ['w98345836'],
  build(osm) {
    const out = []; for (const b of osm) { const gate = b.id === 'w983125346'; Object.assign(b, { y1: 1720, fl: 5, w: gate ? { '0:0': [] } : { '0:11': [] } }); out.push(b, { ...b, id: `${b.id}/attyka`, r: [inset(b.r[0], gate ? 1.1 : 1.2)], y0: 1720, y1: 2010, fl: 1, w: undefined, sh: undefined, ad: undefined }); }
    return out;
  },
};
export const SRODMIESCIE = [relax, zodiak, kiseki, zlota8a, kawiarnia, zlota11, plater36];

// Białe maszty na osi Pasażu Wiecha (na zdjęciach stoją w jednym rzędzie co kilkanaście metrów; dokładny rozstaw przybliżony).
const AXIS = [[409.5, 101], [391, 50], [379, 17], [365, -21.5], [339, -94], [329, -121], [306, -183]], SKIP = [[-4, 24], [-119, -92]];
export const MASTS = (() => {
  const out = []; let rest = 6;
  for (let i = 1; i < AXIS.length; i++) { const [a, b] = [AXIS[i - 1], AXIS[i]], L = Math.hypot(b[0] - a[0], b[1] - a[1]); let t = rest; for (; t < L; t += 17) { const x = a[0] + ((b[0] - a[0]) * t) / L, z = a[1] + ((b[1] - a[1]) * t) / L; if (!SKIP.some(([p, q]) => z > p && z < q)) out.push([x, z, Math.atan2(b[1] - a[1], b[0] - a[0])]); } rest = t - L; }
  return out;
})();
export const mastSolids = () => MASTS.map(([x, z]) => ({ id: 'maszt pasażu', rings: [[[x - 0.22, z - 0.22], [x + 0.22, z - 0.22], [x + 0.22, z + 0.22], [x - 0.22, z + 0.22]]], y0: 0, y1: 12.4 }));
