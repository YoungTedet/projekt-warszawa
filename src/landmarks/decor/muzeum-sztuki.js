// Muzeum Sztuki Nowoczesnej: okładzina z białego betonu z fugami, podziały szyb, świetliki na dachu i drzwi techniczne w podcieniach.
import * as THREE from 'three';
import { NEW_LOOK } from '../../look.js';
import { NOISE } from '../../world/noise.js';
import { TEX, TEX_GLSL, texUniforms } from '../../world/textures.js';
import { MeshBuilder } from '../../world/geometry.js';
import { MSN, Y, NOTCH, FIELD, PORTAL, STRIPS, SHELL } from '../muzeum-sztuki.js';
import { Carver } from './rzezbiarz.js';
import { mat } from '../../world/przedmioty.js';
import { Zestaw, deska } from './druk-miasta.js';
import { dwojeDrzwi } from './drzwi.js';

// Gładki biały beton lany w szalunku: ledwo widoczne styki arkuszy, otwory po ściągach, delikatne chmury i cień pod okapem.
function whiteConcrete() {
  const m = new THREE.MeshLambertMaterial();
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, texUniforms);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 wP, wN;').replace('#include <begin_vertex>', '#include <begin_vertex>\nwP = position; wN = normal;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 wP, wN; ${NOISE} ${TEX_GLSL}
      float seam(float x, float h, float w){ float d = abs(x - floor(x + 0.5)); return clamp((h + w - d) / (2. * w), 0., 1.) * min(1., h / w * 1.6); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      { vec3 n = normalize(wN); vec3 c = ${NEW_LOOK ? 'vec3(0.70, 0.688, 0.655)' : 'vec3(0.925, 0.922, 0.91)'};
        if (abs(n.y) < 0.5) {
          vec2 q = vec2(dot(wP.xz, vec2(-n.z, n.x)), wP.y), g = q / 1.355 + vec2(0.5, 0.58), w = max(fwidth(g) * 0.75, vec2(0.0006)); float px = max(fwidth(q.x), fwidth(q.y)), near = 1. - smoothstep(0.012, 0.05, px), mid = 1. - smoothstep(${NEW_LOOK ? '0.14, 0.55' : '0.06, 0.3'}, px);
          c *= 1. - ${NEW_LOOK ? '0.30' : '0.15'} * max(seam(g.x, 0.0040, w.x), seam(g.y, 0.0050, w.y)) * mid;             // styki arkuszy, w tych samych miejscach co w teksturze (bok 2,71 m = 2 arkusze)
          c *= 1. + (nHash(floor(g / vec2(4., 1.))) - 0.5) * ${NEW_LOOK ? '0.10' : '0.060'} * mid + (nHash(floor(g) + 41.) - 0.5) * ${NEW_LOOK ? '0.11' : '0.070'} * mid;                                                   // odcień kolejnych zalewek
          vec2 tp = vec2(q.x, -q.y), dx = dFdx(tp), dy = dFdy(tp); float on = texOn() * (1. - smoothstep(0.12, 0.25, px)), tm = TEX_M[${TEX['beton-lany']}]; // beton z odciskiem szalunku, otwory po ściągach są w obrazie
          if (on > 0.) { vec4 t = texUnpack(textureGrad(tMat, vec3(tp * tm, ${TEX['beton-lany']}.), dx * tm, dy * tm)); c *= mix(1., 1. + (t.x - 1.) * 1.6, on); if (uTex > 1.5) kwBump = vec3(-n.z * t.y, -t.z, n.x * t.y) * on; }
          float under = wP.y > 13.2 ? 26. - wP.y : 12.4 - wP.y, st = smoothstep(0.50, 0.85, nVal(vec2(q.x * 2.3, q.y * 0.10)) * 0.7 + 0.3 * nVal(vec2(q.x * 9., q.y * 0.3))); // zacieki spod attyki i dolnej krawędzi, coraz słabsze ku dołowi
          c *= 1. + (0.022 - vec3(0.20, 0.205, 0.225) * st * exp(-max(under, 0.) / 3.2)) * (0.4 + 0.6 * mid); c *= 1. + 0.16 * (nFbm(q * vec2(0.09, 0.14) + 7.) - 0.5);
          c *= 0.985 + 0.022 * nFbm(q * vec2(0.22, 0.13)) + 0.010 * nVal(q * vec2(3., 0.16)) * near; c *= 1. + (nHash(floor(q * 90.)) - 0.5) * 0.035 * near;
          c *= mix(0.93, 1., smoothstep(0., 0.5, wP.y));                                                      // przybrudzenie przy ziemi
        } else if (n.y < 0.) c *= 1.08 * (0.97 + 0.05 * nFbm(wP.xz * 0.3)); else c *= 0.9 + 0.12 * nFbm(wP.xz * 0.25);
        diffuseColor.rgb = c; }`);
  };
  return m;
}

// Ściany, spody i wierzchy brył odsunięte o 2,5 cm od siatki budynku.
function cladding() {
  const mb = new MeshBuilder(), w = new THREE.Color(1, 1, 1), OFF = 0.025;
  for (const b of SHELL) {
    const r = []; for (let i = 0; i < b.r[0].length; i += 2) r.push([b.r[0][i] / 100, b.r[0][i + 1] / 100]);
    const n = r.length, N = r.map((p, i) => { const q = r[(i + 1) % n], L = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1; return [(q[1] - p[1]) / L, -(q[0] - p[0]) / L]; });
    const o = r.map((p, i) => { const a = N[(i + n - 1) % n], c = N[i], k = OFF / Math.max(0.35, 1 + a[0] * c[0] + a[1] * c[1]); return [p[0] + (a[0] + c[0]) * k, p[1] + (a[1] + c[1]) * k]; }), y0 = b.y0 / 100, y1 = b.y1 / 100;
    for (let i = 0; i < n; i++) {
      const p = o[i], q = o[(i + 1) % n]; if (Math.hypot(q[0] - p[0], q[1] - p[1]) < 0.03) continue;
      const v = [[p, y0], [p, y1], [q, y1], [q, y0]].map(([a, y]) => mb.vert(a[0], y, a[1], N[i][0], 0, N[i][1], w)); mb.tri(v[0], v[1], v[2]); mb.tri(v[0], v[2], v[3]);
    }
  }
  // Spód dolnej bryły nad przyziemiem i spód górnej bryły w szczelinie.
  const C = new Carver(MSN), flat = (h, v, y) => { const q = [[-h, -v], [h, -v], [h, v], [-h, v]].map(([a, c]) => { const [x, z] = C.world(a, c); return mb.vert(x, y, z, 0, -1, 0, w); }); mb.tri(q[0], q[1], q[2]); mb.tri(q[0], q[2], q[3]); };
  flat(MSN.h, MSN.w, Y.under - 0.02); flat(MSN.h, MSN.w, Y.up - 0.02);
  const m = new THREE.Mesh(mb.build(), whiteConcrete()); m.name = 'beton muzeum'; m.receiveShadow = true; return m;
}

export function muzeumSztuki({ facadeMaterial }) {
  const c = new Carver(MSN), { h, w } = MSN, LINE = 0xa9a9a3, MET = 0x54483a, drzwi = new Zestaw(), drzwi0 = new Zestaw(), BRAZ = mat('lakier', 0x40382f), BRAZ2 = mat('lakier', 0x54483a);
  const SIDES = { S: [h, 1], N: [-h, -1], W: [w, 1], E: [-w, -1] };
  const line = (d, t, y0, y1) => c.panel(d, SIDES[d][0], t - 0.02, t + 0.02, y0, y1, LINE, null, 0.036);
  const holes = [...Object.entries(NOTCH), ...Object.entries(FIELD), ['westPortal', PORTAL]], inside = (d, t, y) => holes.some(([k, q]) => k.startsWith({ S: 'south', W: 'west', E: 'east' }[d] ?? '?') && t > q.t[0] - 0.05 && t < q.t[1] + 0.05 && y > q.y[0] - 0.1 && y < q.y[1] + 0.1);
  // Pionowe spoiny pól betonu, z pominięciem wnęk.
  for (const [d, ts] of [['S', [-13.5, 8.4]], ['N', [-6, 7]], ['W', [-46.5, -27, 34.4, 50.9]], ['E', [-41, -24, 14, 33]]]) for (const t of ts) for (const [a, b] of [[Y.under, Y.low], [Y.up, Y.top]]) for (let y = a; y < b - 0.4; y += 1.1) if (!inside(d, t, y + 0.5)) line(d, t, y, Math.min(b, y + 1.1));
  // Szprosy z ciemnej stali i ościeżnice okien; przęseł tyle, ile widać na zdjęciach.
  const BAYS = { southUp: 3, southLow: 2, westUp: 7, westLow: 5, westSmall: 1, eastUp: 5, eastLow: 4, eastMid: 4, eastEnd: 1 };
  for (const [key, q] of Object.entries(NOTCH)) {
    const d = { s: 'S', w: 'W', e: 'E' }[key[0]], n = BAYS[key], [p, s] = SIDES[d], at = p - s * (q.d - 0.25) + s * 0.05, B = (t0, t1, y0, y1, e = 0.07) => (d === 'S' ? c.box(at - 0.1, at + e, t0, t1, y0, y1, MET) : c.box(t0, t1, at - s * 0.1, at + s * e, y0, y1, MET));
    for (let i = 0; i <= n; i++) { const t = q.t[0] + 0.04 + ((q.t[1] - q.t[0] - 0.08) * i) / n; B(t - 0.035, t + 0.035, q.y[0], q.y[1]); }
    B(q.t[0], q.t[1], q.y[0], q.y[0] + 0.07); B(q.t[0], q.t[1], q.y[1] - 0.07, q.y[1]);
  }
  // Słupki szklanego pasa w szczelinie.
  for (const [d, list] of Object.entries(STRIPS)) for (const [a, b] of list) { const s = SIDES[d][1], p = s * (w - 1), n = Math.round((b - a) / 3.5); for (let i = 0; i <= n; i++) { const t = a + ((b - a) * i) / n; c.box(t - 0.04, t + 0.04, p, p + s * 0.12, Y.low, Y.up, MET); } }
  // Napis MUZEUM w płaskim reliefie nad wejściem głównym; litery z prostych pasków, bez znaku graficznego muzeum.
  {
    const G = { M: [1, [[0, 0, 0, 1], [0, 1, 0.5, 0.2], [0.5, 0.2, 1, 1], [1, 1, 1, 0]]], U: [0.8, [[0, 1, 0, 0], [0, 0, 0.8, 0], [0.8, 0, 0.8, 1]]], Z: [0.8, [[0, 1, 0.8, 1], [0.8, 1, 0, 0], [0, 0, 0.8, 0]]], E: [0.7, [[0, 0, 0, 1], [0, 1, 0.7, 1], [0, 0.5, 0.58, 0.5], [0, 0, 0.7, 0]]] }, H = 1.25, gap = 0.42, text = 'MUZEUM';
    let t = (PORTAL.t[0] + PORTAL.t[1]) / 2 - ([...text].reduce((q, ch) => q + G[ch][0] * H + gap, -gap)) / 2; const p = w - PORTAL.d;
    for (const ch of text) { for (const [a, b, e, f] of G[ch][1]) c.bar([t + a * H, 7.4 + b * H, p], [t + e * H, 7.4 + f * H, p], 0.2, 0xcfcfca); t += G[ch][0] * H + gap; }
  }
  // Świetliki i niska attyka.
  for (const [a, b, u, v] of [[-22, -14, -6, 2], [-4, 6, 1, 8], [18, 25, -2, 5]]) { c.box(a, b, u, v, Y.top, Y.top + 0.5, 0xdadad5); c.face([[a + 0.4, Y.top + 0.53, u + 0.4], [b - 0.4, Y.top + 0.53, u + 0.4], [b - 0.4, Y.top + 0.53, v - 0.4], [a + 0.4, Y.top + 0.53, v - 0.4]], 0x59666c, [0, 1, 0]); }
  // Drzwi techniczne w białych ścianach podcienia, brązowione jak na zdjęciach.
  for (const [d, t] of [['E', -30], ['E', 20.5], ['E', -8], ['W', -30], ['W', -5]]) { // z daleka zostaje prosta wersja
    const s = d === 'E' ? -1 : 1, [x, z] = c.world(t, s * 14.6), kat = MSN.angle + (s > 0 ? 0 : 180); drzwi.dodaj(x, z, kat, (G, q) => dwojeDrzwi(G, q, { O: BRAZ, K: BRAZ2, napis: 'dostawy' })); drzwi0.dodaj(x, z, kat, (G) => G.push(deska(1.9, 2.45, 0.07, 0, 1.225, 0.035, BRAZ)));
  }
  // Wejście główne w portalu od strony placu: wiatrołap z dwiema parami drzwi, pochwyty i wycieraczka.
  { const [a, b] = [17.6, 23.7], p = 14.35, D = 0x231f1b; c.box(a, b, p - 0.3, p + 0.35, 2.5, 2.72, D, { bottom: true }); for (let i = 0; i <= 4; i++) { const t = a + ((b - a) * i) / 4; c.box(t - 0.06, t + 0.06, p + 0.2, p + 0.32, 0, 2.5, D); if (i % 2) for (const s of [-0.13, 0.13]) c.bar([t + s, 0.75, p + 0.4], [t + s, 1.75, p + 0.4], 0.035, 0xb9b3a6); } c.box(a + 0.2, b - 0.2, p + 0.6, p + 2.4, 0.005, 0.02, 0x2b2c2d); }
  return [cladding(), c.mesh(facadeMaterial, { cast: false }), ...drzwi.siatki('drzwi muzeum', 60, 60, drzwi0)];
}
