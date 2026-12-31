// Plac Centralny (stan: czerwiec 2026): nawierzchnie, lustro wody, kandelabry, maszty, ławki kręgowe, byliny i budowa TR Warszawa.
// Geometria nawierzchni pochodzi z OSM (plac-centralny-dane.js), wzory są liczone w shaderze i zanikają z odległością.
import * as THREE from 'three';
import earcut from 'earcut';
import { NOISE } from '../../world/noise.js';
import { TEX, TEX_GLSL, texUniforms } from '../../world/textures.js';
import { MeshBuilder, polygon, ribbon } from '../../world/geometry.js';
import { inPolygon } from '../../geo/polygon.js';
import { PAVING, FOUNTAIN, SLABS } from './plac-centralny-dane.js';
import { CANDELABRA, RING_BENCHES, SITE, CRANES, TRIBUNE, TRYB, MASTS, COKOL, PODESTY, PODEST_H, podstawa } from '../muzeum-sztuki.js';
import { przesla, otwarte, GRUZ, DROGA, WYKOP, STROPY, GLEBIA, BARIERY, pu, pv, naBudowe } from '../budowa-tr.js';
import { budowaPrzeszkody } from './budowa-tr.js';
import { KSZTALT, SADZAWKA } from '../../data/kaluze.js';
import { STOPNIE, SPADEK, przyKoncu, wysokoscOsi } from '../../geo/stopnie-placu.js';
import { MEBLE, onPlac } from '../plac-meble.js';
import { Carver } from './rzezbiarz.js';
import { mat } from '../../world/przedmioty.js';
import { parkan, plansza, TLO, zaplecze, znakWykopu } from './budowa.js';

const ring = (f) => { const o = []; for (let i = 0; i < f.length; i += 2) o.push([f[i] / 10, f[i + 1] / 10]); return o; };
// Osie dawnych ulic Zielnej, Wielkiej i Złotej (OSM), z połową szerokości.
const STREETS = [[[184.2, -120.5], [204.4, -68.2], [212.6, -46.7], [216.4, -17.9], [221, -5]], [[121.3, -88.3], [130.2, -62.5], [147.9, -11.1], [156.1, 12.7]], [[254.8, -70.8], [209.4, -55.3], [173.1, -43], [141.2, -30.5], [113.2, -22.2], [76.9, -10.5], [56, -10]]];
// Pasy górnego placu, których nie obejmują obrysy z OSM (przy stopniach, przed schodami Pałacu i pod jego ścianami), w osiach trybuny: krata płyt jest na zdjęciach jednolita.
const GORNY = [[-50.8, 51.9, 57.9, 66], [-27, 24, 66, 92], [-50.8, -26, 90, 111], [24, 51.9, 90, 111]].map(([a, b, c, d]) => [[a, c], [b, c], [b, d], [a, d]]);
const HALF = [7.4, 6.6, 6.4], F = (v) => v.toFixed(2);
const streetGlsl = STREETS.map((s, i) => s.slice(1).map((p, k) => `d = min(d, seg(gp, vec2(${s[k].map(F)}), vec2(${p.map(F)})) - ${F(HALF[i])});`).join('\n')).join('\n');

const COMMON = `
  varying vec2 gp; uniform vec3 uSkyTop, uSkyLow; ${NOISE} ${TEX_GLSL}
  float gpw, mokro = 0.; float fade(float q){ return 1. - smoothstep(0.25, 0.9, gpw * q); }
  float seg(vec2 p, vec2 a, vec2 b){ vec2 e = b - a, w = p - a; return length(w - e * clamp(dot(w, e) / dot(e, e), 0., 1.)); }
  // Układ cegiełkowy: x = odcień płyty 0…1, y = fuga 0…1.
  vec2 bricks(vec2 p, vec2 size, float joint, float shift){ vec2 q = p / size; q.x += shift * floor(q.y); vec2 c = floor(q), f = abs(fract(q) - 0.5); vec2 e = (0.5 - f) * size;
    float w = gpw * 0.7; return vec2(nHash(c + 3.7), 1. - smoothstep(joint - w, joint + w, min(e.x, e.y))); }`;

export function groundMaterial(kind, body, uniforms) {
  const m = new THREE.MeshLambertMaterial({ depthWrite: false });
  m.customProgramCacheKey = () => `plac-${kind}`;
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, texUniforms); sh.uniforms.uSkyTop = uniforms.uSkyTop; sh.uniforms.uSkyLow = uniforms.uSkyLow;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 gp;').replace('#include <begin_vertex>', '#include <begin_vertex>\ngp = position.xz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\n${COMMON}${kind === 'wykop' ? `\nconst float LV[56] = float[56](${LEVELS.map(F).join(', ')});` : ''}`)
      .replace('#include <color_fragment>', `#include <color_fragment>\n{ gpw = max(length(dFdx(gp)), length(dFdy(gp))); vec2 lp = mat2(0.342, -0.9397, 0.9397, 0.342) * gp; vec3 col = vec3(0.4); float d = 1e3; ${body} diffuseColor.rgb = col; }`)
      .replace('#include <opaque_fragment>', kind === 'woda' ? `{ float wet = film(gp); vec3 VV = normalize(vec3(gp.x, 0., gp.y) - cameraPosition); float fr = 0.02 + 0.98 * pow(1. - clamp(-VV.y, 0., 1.), 5.);
        vec3 sky = mix(uSkyLow, uSkyTop, clamp(-VV.y * 1.6 + 0.05 * nVal(gp * 2.), 0., 1.)); outgoingLight = mix(outgoingLight, outgoingLight * 0.62 + sky * (0.01 + 0.35 * fr), wet); }\n#include <opaque_fragment>` : kind === 'ziemia' ? `if (mokro > 0.) { vec3 VV = normalize(vec3(gp.x, 0., gp.y) - cameraPosition); float fr = 0.03 + 0.97 * pow(1. - clamp(-VV.y, 0., 1.), 5.); outgoingLight = mix(outgoingLight, outgoingLight * 0.7 + mix(uSkyLow, uSkyTop, clamp(-VV.y * 1.6, 0., 1.)) * 0.85 * fr, mokro); }\n#include <opaque_fragment>` : '#include <opaque_fragment>');
  };
  return m;
}
// lp.x rośnie na południe, lp.y na zachód (jak u, v w modelach).
const GREEN_SLABS = (joint, wide = 0.62, long = 1.25) => `{ vec2 q = vec2(lp.y, lp.x); vec2 s = bricks(q, vec2(${F(long)}, ${F(wide)}), 0.012, 0.37); float row = abs(fract(q.y / ${F(wide)}) - 0.5) * ${F(wide)}; float gap = 1. - smoothstep(${joint} - gpw * 0.7, ${joint} + gpw * 0.7, ${F(wide / 2)} - row);
  col = vec3(0.195, 0.19, 0.185) * (0.74 + 0.55 * mix(0.5, s.x, fade(1.2))); col *= 1. - 0.35 * s.y * fade(4.); col = mix(col, vec3(0.13, 0.17, 0.06) * (0.7 + 0.7 * nVal(gp * 9.)), gap * fade(3.) + 0.12 * (1. - fade(3.))); }`;
const PAVE = `
  ${streetGlsl}
  float big = nFbm(gp * 0.13), pal = dot(gp - vec2(12.5, 5.7), vec2(-0.9397, 0.342)); // pal: odległość od osi Pałacu (ujemna ku Marszałkowskiej)
  float tex = texOn(); vec2 tp = vec2(lp.x + 1.2, pal), tx = dFdx(tp), ty = dFdy(tp);
  if (pal > -88.2) { // górny plac: sześć jasnych płyt 0,75 m między ciemnymi pasami 0,30 m, fugi na wprost (zdjęcia z 12.04.2026 w docs/referencje-plac-centralny.md)
    vec2 q = mod(tp, 4.8) - 0.30, n = floor(tp / 4.8); float w = gpw * 0.7, tone;
    vec2 on = smoothstep(vec2(-w), vec2(w), min(q, 4.5 - q)); float slab = on.x * on.y; // 0 = pas, 1 = pole z płytami
    vec2 c = floor(q / 0.75) + n * 7., e = (0.5 - abs(fract(q / 0.75) - 0.5)) * 0.75; float h = nHash(c + 3.7), h2 = nHash(c + 19.1), near = fade(1.6);
    col = vec3(0.475, 0.468, 0.452) * (1. + near * (0.20 * (h - 0.5))) * mix(vec3(1.), mix(vec3(0.95, 0.99, 1.05), vec3(1.06, 1., 0.90), h2), 0.75 * near); // szare i ciepłe płyty na przemian
    float grit = nVal(gp * 5.3), j = 1. - smoothstep(0.003 - w, 0.003 + w, min(e.x, e.y)), rim = 1. - smoothstep(0., 0.05 + 0.05 * grit, min(e.x, e.y));
    col *= (1. - 0.42 * j * fade(5.)) * (1. - 0.12 * rim * grit * fade(5.)) * (0.92 + 0.16 * big) * (1. - 0.10 * smoothstep(0.55, 0.75, nFbm(gp * 1.7)) * fade(2.));
    vec2 bq = q.x < 0. ? vec2(tp.y, q.x + 0.30) : vec2(tp.x, q.y + 0.30); float bl = (0.5 - abs(fract(bq.x / 0.6) - 0.5)) * 0.6; tone = nHash(vec2(floor(bq.x / 0.6), q.x < 0. ? 5. : 9.) + n);
    vec3 dark = vec3(0.150, 0.152, 0.155) * (0.88 + 0.24 * mix(0.5, tone, fade(2.))) * (1. - 0.4 * (1. - smoothstep(0.003 - w, 0.003 + w, bl)) * fade(5.));
    col = mix(dark, col, slab); if (tex > 0.) col *= mix(1., texCell(${TEX.granit}, tp, slab > 0.5 ? c : n, tx, ty).x, 0.60 * tex * (1. - smoothstep(0.006, 0.03, gpw)));
  } else if (pal > -91.2) { // pod stopniami (stopnie())
    float q = fract((pal + 91.2) / 0.6), w = gpw / 0.6; col = vec3(0.49, 0.485, 0.47) * mix(0.86, 1.12, smoothstep(0.1 - w, 0.1 + w, q)) * (0.95 + 0.1 * nVal(gp * 3.));
  } else if (d < 0.) { // jezdnie dawnych ulic: drobna kostka granitowa
    vec2 s = bricks(vec2(lp.y, lp.x), vec2(0.24, 0.13), 0.008, 0.5); col = vec3(0.475, 0.47, 0.455) * (0.78 + 0.44 * mix(0.5, s.x, fade(5.))) * (1. - 0.50 * s.y * fade(9.));
    col *= 0.90 + 0.2 * big; if (tex > 0.) col *= mix(1., texWide(${TEX.granit}, tp, tx, ty).x, 0.50 * tex * (1. - smoothstep(0.006, 0.03, gpw))); float w = gpw * 0.7; col = mix(col, vec3(0.55, 0.545, 0.53), 1. - smoothstep(0.32 - w, 0.32 + w, abs(d + 0.4)));
  } else { // pola między ulicami: płyty w kilku odcieniach szarości i różu
    vec2 s = bricks(vec2(lp.y, lp.x), vec2(1.05, 0.52), 0.007, 0.41); float t = mix(0.5, s.x, fade(1.4));
    col = mix(vec3(0.20, 0.196, 0.192), vec3(0.315, 0.308, 0.298), t); float pick = fract(s.x * 7.3), near = fade(1.4); col = mix(col, vec3(0.315, 0.262, 0.240), step(0.66, pick) * 0.8 * near); col = mix(col, vec3(0.115, 0.115, 0.118), step(pick, 0.16) * 0.85 * near); col = mix(col, vec3(0.245, 0.231, 0.223), 0.4 * (1. - near)); col *= (1. - 0.32 * s.y * fade(5.)) * (0.92 + 0.16 * big); if (tex > 0.) col *= mix(1., texWide(${TEX.granit}, tp, tx, ty).x, 0.60 * tex * (1. - smoothstep(0.006, 0.03, gpw)));
  }
  // Pole z płyt odzyskanych z placu Defilad, z trawą w fugach, na wschód od trybuny.
  { vec2 t = mat2(0.342, -0.9397, 0.9397, 0.342) * (gp - vec2(${F(TRIBUNE.x)}, ${F(TRIBUNE.z)})); if (abs(t.x + 3.) < 9.6 && abs(t.y + 24.) < 14.) { ${GREEN_SLABS('0.055', 1.2, 0.9)} col = mix(col * 1.5, vec3(0.30, 0.25, 0.23), 0.25); } }
  // Linia muru getta z 1940 r. (przebieg przybliżony).
  { float l = min(seg(gp, vec2(137.4, -68.6), vec2(161.8, -76.8)), seg(gp, vec2(161.8, -76.8), vec2(153., -103.))), w = gpw * 0.7; col = mix(col, vec3(0.10, 0.095, 0.09), (1. - smoothstep(0.2 - w, 0.2 + w, l)) * 0.85); }
  col *= 1. + (nHash(floor(gp * 55.)) - 0.5) * 0.10 * fade(55.); col *= 1. - 0.12 * smoothstep(0.62, 0.8, nFbm(gp * 0.7 + 5.));`;
const WATER = `${GREEN_SLABS('0.02')} col *= 1.15; float wetness = film(gp); col *= 1. - 0.35 * smoothstep(0., 0.5, wetness);`;
// Ubita ziemia na budowie w osiach u, v: suche i wilgotne łaty, tłuczeń, koleiny ciężarówek i gąsienic z listy TROPY, błoto z kałużami i wałki piachu przy drodze z płyt.
const TROPY = [ // [rozstaw od osi, połowa śladu, krok bieżnika, punkty u, v]
  [0.98, 0.17, 0.16, [[-131.9, 34], [-130.3, 25], [-129.9, 6], [-129.8, -17], [-128.6, -22.4], [-125, -25.2], [-100, -25.4], [-84.5, -25.6]]], [0.98, 0.17, 0.16, [[-128, 41.6], [-119, 41.8], [-104, 40.8], [-88, 41]]],
  [0.86, 0.13, 0.12, [[-57.2, 38.5], [-53.6, 35], [-51.4, 30], [-51.2, 19], [-52.6, 14.6], [-55.8, 11], [-57.5, 6.5], [-57.7, -13], [-58.6, -18.5], [-61.5, -23]]], [0.86, 0.13, 0.12, [[-81.8, -34.6], [-79.6, -30.6], [-75, -27.8], [-63, -26.6], [-59, -23.2], [-57.7, -14]]], [0.86, 0.13, 0.12, [[-81.8, -34.6], [-83.6, -30], [-88.6, -26.8], [-95, -26.2], [-126, -26.4], [-141.5, -25.5]]],
  [1.22, 0.29, 0.21, [[-59.5, 44.5], [-64, 42.4], [-72, 41.4], [-93, 41.2]]], [1.22, 0.29, 0.21, [[-63.6, 35], [-63.4, 4], [-63.6, -22]]], [1.22, 0.29, 0.21, [[-128.6, 45], [-138.6, 42], [-142, 30], [-142.2, 12]]],
];
const KALUZE = [[-127.6, 42.9, 1.9, 0.85], [-136.6, 41.2, 1.6, 1.15], [-129.7, 28.6, 0.8, 2.3], [-137.4, 50.2, 1.4, 1.8], [-50.6, 27.4, 0.9, 1.9], [-63.2, 28.8, 1, 1.7], [-94.6, -25.9, 2.1, 0.8], [-129.4, -14.5, 0.75, 1.9], [-58.4, -17.6, 0.9, 1.3], [-76.8, -31.6, 1.4, 0.8]];
const EARTH = `vec2 bu = vec2(lp.x - 6.54, lp.y + 158.31), tx = dFdx(gp), ty = dFdy(gp), sl = vec2(0.); float tex = texOn(), w = gpw * 0.7, big = nFbm(gp * 0.065 + 2.), mid = nFbm(gp * 0.42 + 9.), fine = nFbm(gp * 2.6);
  float dry = smoothstep(0.34, 0.66, big * 0.6 + mid * 0.4), grit = smoothstep(0.52, 0.64, nFbm(gp * 0.21 + 31.) + 0.10 * (fine - 0.5)), wet = 0., rut = 0., lip = 0., bar = 0., d1; vec2 pu = bu + 0.7 * vec2(nVal(gp * 0.17) - 0.5, nVal(gp * 0.17 + 40.) - 0.5); float slad = 0.35 + 0.65 * smoothstep(0.24, 0.52, nVal(gp * 0.36 + 70.));
  ${TROPY.map(([r, hw, step, P]) => { const [x0, x1, y0, y1] = [0, 1].flatMap((i) => [Math.min(...P.map((q) => q[i])) - r - 1.2, Math.max(...P.map((q) => q[i])) + r + 1.2]); return `if (abs(pu.x - ${F((x0 + x1) / 2)}) < ${F((x1 - x0) / 2)} && abs(pu.y - ${F((y0 + y1) / 2)}) < ${F((y1 - y0) / 2)}) {\n  ${P.slice(1).map((b, k) => { const a = P[k], L = Math.hypot(b[0] - a[0], b[1] - a[1]), e = [(b[0] - a[0]) / L, (b[1] - a[1]) / L]; return `{ vec2 q = pu - vec2(${a.map(F)}), e = vec2(${e.map(F)}); float t = dot(q, e), n = e.x * q.y - e.y * q.x, k = abs(n) - ${F(r)}, on = smoothstep(-0.5, 0.2, t) * smoothstep(-0.5, 0.2, ${F(L)} - t); if (on > 0. && abs(k) < 0.7) { on *= slad; float g = (1. - smoothstep(${F(hw * 0.75)}, ${F(hw * 1.1)} + w, abs(k))) * on, h = (1. - smoothstep(0., 0.13 + w, abs(abs(k) - ${F(hw * 1.45)}))) * on * (1. - g); lip = max(lip, h); if (g > rut) { rut = g; bar = smoothstep(0.30, 0.42, abs(fract((t ${step > 0.2 ? '' : '+ abs(k) * 0.9'}) / ${F(step)}) - 0.5)) * fade(${F(1.2 / step)}); } sl += vec2(-e.y, e.x) * sign(n) * clamp(k / ${F(hw * 1.2)}, -1., 1.) * (g + h) * -0.42; } }`; }).join('\n  ')}\n  }`; }).join('\n  ')}
  col = mix(vec3(0.132, 0.092, 0.057), vec3(0.285, 0.216, 0.137), dry) * (0.70 + 0.34 * mid + 0.30 * fine); col = mix(col, vec3(0.235, 0.215, 0.185) * (0.75 + 0.5 * fine), grit * 0.80);
  // Wałki piachu przy krawędzi drogi z płyt.
  { vec2 a1 = abs(bu - vec2(${F((DROGA[0][0] + DROGA[0][1]) / 2)}, ${F((DROGA[0][2] + DROGA[0][3]) / 2)})) - vec2(${F((DROGA[0][1] - DROGA[0][0]) / 2)}, ${F((DROGA[0][3] - DROGA[0][2]) / 2)}), a2 = abs(bu - vec2(${F((DROGA[1][0] + DROGA[1][1]) / 2)}, ${F((DROGA[1][2] + DROGA[1][3]) / 2)})) - vec2(${F((DROGA[1][1] - DROGA[1][0]) / 2)}, ${F((DROGA[1][3] - DROGA[1][2]) / 2)});
    d1 = min(length(max(a1, 0.)), length(max(a2, 0.))); float ed = 0.34 + 0.55 * nVal(gp * 0.8) + 0.18 * fine, r = (1. - smoothstep(ed * 0.55, ed, d1)) * smoothstep(0.32, 0.56, nVal(gp * 0.31 + 7.) + 0.25 * mid); col = mix(col, vec3(0.385, 0.305, 0.196) * (0.72 + 0.42 * fine), r * 0.9); col *= 1. + 0.22 * r * sin(d1 / ed * 5.5); grit *= 1. - r; rut *= 1. - 0.6 * r; }
  // Kałuże: jedna duża przy bramie, reszta w koleinach.
  { float e = 9.; ${KALUZE.map(([u, v, a, b]) => `e = min(e, (length((bu - vec2(${F(u)}, ${F(v)})) / vec2(${F(a)}, ${F(b)})) - 1.) * ${F(Math.min(a, b))});`).join(' ')} e += (mid - 0.5) * 1.1 + (fine - 0.5) * 0.22; float bl = 1. - smoothstep(0., 0.95, e); col *= 1. - 0.45 * bl; grit *= 1. - bl; wet = 1. - smoothstep(-0.10, 0.02 + w, e); if (rut > 0.) wet = max(wet, rut * smoothstep(0.60, 0.68, nVal(bu * 0.22 + 60.) * 0.7 + mid * 0.3) * (1. - bar * 0.7)); }
  col *= 1. - rut * (0.34 + 0.26 * bar) * (1. - wet); col *= 1. + lip * 0.20 * (0.5 + fine); vec4 t7 = vec4(1., 0., 0., 0.5), tk = t7;
  if (tex > 0.) { t7 = texWide(${TEX.ziemia}, gp, tx, ty); if (grit > 0.02) tk = texWide(${TEX.tluczen}, gp, tx, ty); col *= mix(1., mix(t7.x, tk.x, grit), 0.95 * tex * (1. - wet)); }
  // Kamyki i grudki z bliska.
  { vec2 p = gp * 7.5, c = floor(p), f = fract(p) - 0.5 - (vec2(nHash(c + 2.), nHash(c + 8.)) - 0.5) * 0.5; float h = nHash(c + 5.), r = 0.05 + 0.17 * fract(h * 13.), o = 1. - smoothstep(r - 0.05, r + 0.03 + w * 7.5, length(f)); o *= step(mix(0.90, 0.66, grit), h) * fade(7.) * (1. - wet) * (1. - rut); col = mix(col, mix(col, vec3(0.215, 0.200, 0.176), 0.75) * (0.55 + 0.75 * fract(h * 31.)), o); sl += f * o * 1.1; }
  col = mix(col, vec3(0.060, 0.045, 0.030), wet * 0.9); mokro = wet; if (uTex > 1.5) { vec2 m = sl * fade(2.); vec2 g = mix(t7.yz * 1.1, tk.yz * 1.2, grit) * tex; kwBump = vec3(m.x * 0.342 - m.y * 0.9397 + g.x, 0., m.x * 0.9397 + m.y * 0.342 + g.y) * (1. - wet); }`;
// Płyty drogowe 3 × 1 m na budowie: szary, wytarty beton z kruszywem, wykruszone krawędzie i rogi, piach w szparach, po cztery otwory z uchwytami i ślady kół. Pasy wzdłuż u mają płyty w poprzek jazdy, pas przy bramie też.
const ROAD = `vec2 bu = vec2(lp.x - 6.54, lp.y + 158.31); vec2 q = bu.x < -130.4 ? vec2(bu.y, bu.x + 133.6) : vec2(bu.x, bu.y - 36.9), s = vec2(1., 3.2); vec2 c = floor(q / s), f = fract(q / s) * s, e = min(f, s - f); float w = gpw * 0.7, h = nHash(c + 5.), h2 = nHash(c + 12.), m = min(e.x, e.y), fine = nFbm(gp * 3.1), tex = texOn();
  vec2 tp = lp, tx = dFdx(tp), ty = dFdy(tp); col = mix(vec3(0.172, 0.164, 0.148), vec3(0.262, 0.250, 0.226), mix(0.5, h, fade(1.))) * (0.80 + 0.40 * nFbm(gp * 1.3 + h * 7.)); vec3 mud = mix(vec3(0.150, 0.108, 0.068), vec3(0.330, 0.255, 0.165), nVal(gp * 1.7) * 0.6 + fine * 0.4);
  if (tex > 0.) { vec4 t = texCell(h2 > 0.72 ? ${TEX.spekany} : ${TEX['beton-zacieki']}, tp, c, tx, ty); col *= mix(1., t.x, 0.85 * tex); if (uTex > 1.5) { vec2 g = t.yz * 0.9 * tex; kwBump = vec3(g.x * 0.342 - g.y * 0.9397, 0., g.x * 0.9397 + g.y * 0.342); } }
  col *= 1. - 0.30 * smoothstep(0.56, 0.72, nFbm(gp * 0.7 + 17.)); { vec2 a = fract(gp * 26.) - 0.5; float k = nHash(floor(gp * 26.) + 3.); col = mix(col, vec3(0.30, 0.28, 0.25) * (0.5 + k), step(0.80, k) * (1. - smoothstep(0.18, 0.36, length(a))) * 0.55 * fade(26.)); }
  float chip = 0.012 + 0.075 * pow(nVal(gp * 5. + h * 9.), 3.) + 0.02 * fine, cor = length(e) - 0.05 - 0.20 * step(0.55, nHash(c * 2. + floor(f / s * 2.) + 0.5)) * nHash(c + floor(f / s * 2.) * 7.); float gap = 1. - smoothstep(-w, 0.012 + w, min(m - chip, cor)); col *= 1. - 0.38 * (1. - smoothstep(0., 0.05, min(m - chip, cor))) * fade(5.);
  float dirt = smoothstep(0.40, 0.74, nFbm(gp * 0.55 + 3.) + 0.16 * (fine - 0.5)) * 0.62 + (1. - smoothstep(0.02, 0.30 * nVal(gp * 1.9) + 0.06, m)) * 0.55; col = mix(col, mud, clamp(dirt, 0., 0.85)); col = mix(col, mud * 0.80, gap); col = mix(col, vec3(0.045, 0.034, 0.024), (1. - smoothstep(0.004, 0.011 + w, m)) * step(0.45, nVal(gp * 2.3)) * fade(4.) * 0.85);
  vec2 o = abs(f - s * 0.5) - vec2(0.26, 1.02); float r = length(o); col = mix(col, vec3(0.045, 0.04, 0.035), (1. - smoothstep(0.045 - w, 0.045 + w, r)) * fade(6.)); col = mix(col, vec3(0.24, 0.13, 0.07), (1. - smoothstep(0.008, 0.014 + w, abs(o.x + o.y * 0.2))) * step(r, 0.045) * fade(10.));
  float t = min(abs(q.y - 0.78), abs(q.y - 2.42)); col = mix(col, mud * 0.62, (1. - smoothstep(0.16, 0.3, t + 0.12 * nVal(gp * 2.))) * (0.35 + 0.35 * step(0.5, fract(q.x * 6. + abs(q.y - 0.78) * 4.)) * fade(8.)));`;
// Żwir rabat: drobne, szaroniebieskie kamyki w dwóch wielkościach (komórki z najbliższym ziarnem), miejscami ciemniejszy od wilgoci.
const ZWIR = `col = vec3(0.330, 0.340, 0.345); float cien = 1.;
  for (int i = 0; i < 2; i++) { float sk = i == 0 ? 34. : 61.; vec2 q = gp * sk + float(i) * 7.3, c = floor(q), f = fract(q); float best = 9., h = 0.;
    for (int a = -1; a <= 1; a++) for (int b = -1; b <= 1; b++) { vec2 g = vec2(float(a), float(b)); float r = nHash(c + g + 3.1); float e = length(g + vec2(r, nHash(c + g + 17.7)) - f) + 0.25 * fract(r * 7.7); if (e < best) { best = e; h = fract(r * 13.7); } }
    float on = fade(sk * 0.8) * (i == 0 ? 0.75 : 0.45); col = mix(col, mix(vec3(0.235, 0.245, 0.255), vec3(0.470, 0.475, 0.470), h), on * 0.8); cien *= 1. - on * 0.5 * smoothstep(0.45, 0.95, best); }
  col *= cien * (0.86 + 0.28 * nFbm(gp * 1.1));`;
// Wykop pod teatr: ziemia nie zasłania, więc widok w dół liczymy promieniem w siatce pól o różnej głębokości (stropy, płyta fundamentowa).
// Dwa miesiące przed końcem robót podziemnych: narożniki dochodzą do poziomu terenu, środek jest jeszcze na dnie. Układ pól umowny.
// Strop na poziomie ziemi: zatarty beton, nacięte dylatacje, kredowe osie, plamy wilgoci i zmieciony piach przy brzegu.
const PLYTY_STROPU = `vec2 bu = vec2(lp.x + 120.46, lp.y + 181.31), g = vec2(3.8125, 3.8571), f = fract(bu / g), e = min(f, 1. - f) * g; float w = gpw * 0.7, m = min(e.x, e.y), n = nFbm(gp * 0.35);
  col = mix(vec3(0.232, 0.224, 0.208), vec3(0.318, 0.309, 0.288), n) * (0.94 + 0.12 * nHash(floor(bu / g))); col *= 1. + 0.10 * (nVal(gp * vec2(9., 2.) + 4. * nVal(gp * 0.8)) - 0.5) * fade(9.) + 0.14 * (nVal(gp * 60.) - 0.5) * fade(60.);
  col = mix(col, col * 0.62, smoothstep(0.56, 0.7, nFbm(gp * 0.42 + 11.)) * 0.75); col = mix(col, vec3(0.13, 0.12, 0.11), (1. - smoothstep(0.003, 0.006 + w, m)) * fade(5.));
  vec2 o = abs(fract(bu / (g * 2.)) - 0.5) * g * 2.; col = mix(col, vec3(0.12, 0.24, 0.46), (1. - smoothstep(0.004, 0.008 + w, min(o.x, o.y))) * 0.6 * step(0.35, nVal(gp * 6.)) * fade(5.)); col = mix(col, vec3(0.30, 0.235, 0.16), smoothstep(0.55, 0.8, nFbm(gp * 1.1 + 5.)) * 0.45);
  float tex = texOn(); vec2 tx = dFdx(lp), ty = dFdy(lp); if (tex > 0.) { vec4 t = texCell(${TEX['beton-lany']}, lp, floor(bu / g), tx, ty); col *= mix(1., t.x, 0.85 * tex); if (uTex > 1.5) { vec2 k = t.yz * 0.7 * tex; kwBump = vec3(k.x * 0.342 - k.y * 0.9397, 0., k.x * 0.9397 + k.y * 0.342); } }`;
const PITBOX = { ...WYKOP, n: [8, 7] };
const LEVELS = [9, 9, 6, 6, 4, 0.01, 0.01, 0.01, 9, 9, 9, 6, 4, 4, 0.01, 0.01, 9, 9, 9, 9, 6, 4, 4, 0.01, 6, 9, 9, 9, 9, 6, 4, 4, 4, 6, 9, 9, 9, 9, 6, 4, 0.01, 4, 6, 9, 9, 9, 9, 6, 0.01, 0.01, 4, 6, 6, 9, 9, 9];
const PIT = `
  vec2 lo = vec2(${F(PITBOX.u[0])}, ${F(PITBOX.v[0])}), cs = vec2(${F((PITBOX.u[1] - PITBOX.u[0]) / PITBOX.n[0])}, ${F((PITBOX.v[1] - PITBOX.v[0]) / PITBOX.n[1])});
  vec2 o = mat2(0.342, -0.9397, 0.9397, 0.342) * (gp - vec2(${F(TRIBUNE.x - 0.6)}, ${F(TRIBUNE.z + 0.2)})) - lo; vec3 r3 = vec3(gp.x, 0., gp.y) - cameraPosition;
  vec2 rl = mat2(0.342, -0.9397, 0.9397, 0.342) * r3.xz / max(0.02, -r3.y); rl += sign(rl) * 1e-4; vec2 cell = clamp(floor(o / cs), vec2(0.), vec2(7., 6.)); float s = 0., kind = 0., D = 9.; vec2 ax = vec2(0.);
  for (int i = 0; i < 15; i++) {
    if (cell.x < 0. || cell.y < 0. || cell.x > 7. || cell.y > 6.) { kind = 2.; break; }
    D = LV[int(cell.y) * 8 + int(cell.x)]; if (s >= D) { kind = 1.; break; }
    vec2 t = ((cell + step(0., rl)) * cs - o) / rl; float n = min(t.x, t.y); if (n >= D) { s = D; kind = 0.; break; }
    s = max(s, n); ax = t.x < t.y ? vec2(1., 0.) : vec2(0., 1.); cell += ax * sign(rl); }
  vec3 h = vec3(o + rl * s, -s); float px = gpw * (1. + s / max(0.5, cameraPosition.y)); vec2 f2 = fract(h.xy / cs); float along = dot(h.xy, ax.yx), vis = 1. - smoothstep(0.05, 0.5, px);
  if (kind < 0.5) { // stropy: beton, zbrojenie albo żółte deskowanie, słupy z wystającymi prętami
    float type = nHash(cell + 4.); col = vec3(0.42, 0.41, 0.39) * (0.8 + 0.35 * nFbm(h.xy * 0.4)); vec2 mesh = abs(fract(h.xy / 0.4) - 0.5) * 0.4;
    if (type > 0.68) col = mix(col, vec3(0.24, 0.13, 0.08), mix(0.35, 1. - smoothstep(0.02, 0.03 + px, 0.2 - max(mesh.x, mesh.y)), vis)); else if (type > 0.42) { col = vec3(0.50, 0.34, 0.15) * (0.75 + 0.35 * nHash(floor(h.xy / vec2(2.5, 0.5)))); }
    vec2 c4 = abs(f2 - 0.5) * cs; float col4 = max(abs(c4.x - cs.x * 0.5), abs(c4.y - cs.y * 0.5)); col = mix(col, vec3(0.22, 0.11, 0.07), 1. - smoothstep(0.3, 0.34 + px, col4)); col = mix(col, vec3(0.62, 0.42, 0.07), (1. - smoothstep(0.08, 0.1 + px, min(min(f2.x, 1. - f2.x) * cs.x, min(f2.y, 1. - f2.y) * cs.y))) * step(D, 6.5));
    col *= mix(1., 0.55, D / 9.) * (0.72 + 0.28 * smoothstep(0., 2.2, min(min(f2.x, 1. - f2.x) * cs.x, min(f2.y, 1. - f2.y) * cs.y)));
    if (texOn() > 0. && kind < 0.5) col *= mix(1., texAt(type > 0.42 && type <= 0.68 ? ${TEX.tynk} : ${TEX['beton-zacieki']}, h.xy, vec2(nHash(cell)), vec2(px, 0.), vec2(0., px)).x, 0.9 * texOn());
  } else if (kind < 1.5) { // czoła stropów i ściany w szalunku: żółte płyty, czerwone zastrzały
    float q = abs(fract(along / 1.35) - 0.5) * 1.35; col = mix(vec3(0.46, 0.44, 0.40), vec3(0.52, 0.36, 0.13), step(0.45, nHash(vec2(floor(along / 5.4), cell.x + cell.y * 3.)))); col *= 1. - 0.45 * (1. - smoothstep(0.03, 0.05 + px, 0.675 - q));
    col = mix(col, vec3(0.48, 0.06, 0.04), (1. - smoothstep(0.05, 0.08 + px, abs(abs(fract(along / 2.7 + s * 0.12) - 0.5) * 2.7 - 0.9))) * step(0.3, nHash(cell + 9.)) * vis); col = mix(col, vec3(0.60, 0.59, 0.56), 1. - smoothstep(0.28, 0.34, s - D)); col *= mix(0.85, 0.4, s / 9.);
  } else { // ściany szczelinowe, oczep i stalowe rozpory
    float q = abs(fract(along / 5.2) - 0.5) * 5.2; col = vec3(0.47, 0.45, 0.41) * (0.75 + 0.35 * nFbm(vec2(along * 0.5, s * 0.8))); col *= 1. - 0.4 * (1. - smoothstep(0.04, 0.08 + px, 2.6 - q));
    col = mix(col, vec3(0.32, 0.12, 0.08), 1. - smoothstep(0.22, 0.28 + px, abs(s - 3.2))); col = mix(col, vec3(0.62, 0.61, 0.58), step(s, 0.9)); col *= mix(0.8, 0.45, s / 9.);
  }`;

const flatMesh = (polys, material, order) => {
  const mb = new MeshBuilder(), white = new THREE.Color(1, 1, 1);
  for (const rings of polys) polygon(mb, earcut, rings, 0, white, []);
  const m = new THREE.Mesh(mb.build(), material); m.renderOrder = order; m.receiveShadow = true;
  return m;
};

// Stopnie i podesty latarni. Karta dodaje do każdego wierzchołka wysokość gruntu, więc równa płaszczyzna ma tu wierzchołki o y liczonym od gruntu pod nimi, a ściany są dzielone tam, gdzie grunt się załamuje.
function stopnie(K) {
  const q = new Carver({ ...TRIBUNE, as: 'granit' }), { n, h, d, v0, v1, u0, u1, pelne: [p0, p1] } = STOPNIE, los = (i) => { const s = Math.sin(i * 12.9898) * 43758.5453; return s - Math.floor(s); }; q.mb = K.mb;
  const szary = (i, k = 1) => [0.50, 0.495, 0.48].map((c) => c * k * (0.9 + 0.2 * los(i)));
  let nr = 0; for (let i = 0; i < n; i++) { // tylko powierzchnia i czoło; tył chowa się pod następnym stopniem
    const a = v0 + i * d, b = a + d + (i < n - 1 ? 0.02 : 0), Y = (u, v) => (h * (i + 1) - SPADEK) * przyKoncu(u) - wysokoscOsi(u, Math.min(v, v1)) + 0.006;
    for (let u = u0; u < u1 - 0.01;) { let e = Math.min(u1, u + 1.6 + 1.1 * los(++nr)); for (const p of [p0, p1]) if (u < p - 0.01 && e > p) e = p; if (u1 - e < 0.5) e = u1; const s = 0.0015, c = szary(nr), f = szary(nr, 0.72), jas = szary(nr, 1.16), L = u + s, R = e - s, z = Math.min(0.05, d);
      q.face([[L, Y(L, a), a], [R, Y(R, a), a], [R, Y(R, a + z), a + z], [L, Y(L, a + z), a + z]], jas, [0, 1, 0]); q.face([[L, Y(L, a + z), a + z], [R, Y(R, a + z), a + z], [R, Y(R, b), b], [L, Y(L, b), b]], c, [0, 1, 0]); q.face([[L, 0, a], [R, 0, a], [R, Y(R, a), a], [L, Y(L, a), a]], f, [0, 0, -1]); u = e; } }
  PODESTY.forEach(([a, b, c, e], k) => { const Y = (v) => PODEST_H - wysokoscOsi((a + b) / 2, v), vs = [c, (c + v1) / 2, v1, e], S = szary(k * 7 + 1, 1.12), B = szary(k * 7 + 2, 1.02), m = (a + b) / 2, w = 0.0015;
    for (let i = 0; i < 3; i++) for (const [x, y] of [[a, m], [m, b]]) q.face([[x + w, Y(vs[i]), vs[i] + w], [y - w, Y(vs[i]), vs[i] + w], [y - w, Y(vs[i + 1]), vs[i + 1] - w], [x + w, Y(vs[i + 1]), vs[i + 1] - w]], szary(k * 9 + i * 2 + (x === a), 1.12), [0, 1, 0]);
    for (const [f, g] of [[c, v1], [v1, e]]) q.face([[a, Y(f) - 0.01, f], [b, Y(f) - 0.01, f], [b, Y(g) - 0.01, g], [a, Y(g) - 0.01, g]], [0.16, 0.158, 0.15], [0, 1, 0]); // fugi
    for (let i = 0; i < 3; i++) for (const [x, s] of [[a, -1], [b, 1]]) q.face([[x, 0, vs[i] + w], [x, 0, vs[i + 1] - w], [x, Y(vs[i + 1]), vs[i + 1] - w], [x, Y(vs[i]), vs[i] + w]], i % 2 ? S : B, [s, 0, 0]);
    for (const [v, s] of [[c, -1], [e, 1]]) for (const [x, y] of [[a, m], [m, b]]) q.face([[x + w, 0, v], [y - w, 0, v], [y - w, Y(v), v], [x + w, Y(v), v]], x === a ? S : B, [0, 0, s]); });
}

export function placCentralny({ propMaterial, lampMaterial, worldUniforms }) {
  const out = [], G = new Carver({ as: 'lakier' }), L = new Carver(), K = new Carver({ as: 'granit' });
  // --- nawierzchnie: nad ścieżkami z OSM, pod drogą rowerową i wodą ---
  out.push(flatMesh([...PAVING.map((p) => p.map(ring)), ...GORNY.map((q) => [q.map((p) => onPlac(...p))])], groundMaterial('posadzka', PAVE, worldUniforms), -45.9));
  out.push(flatMesh(SLABS.map((r) => [ring(r)]), groundMaterial('plyty', `${GREEN_SLABS('0.022')} col *= 1.2;`, worldUniforms), -45.8));
  const fr = ring(FOUNTAIN);
  const water = groundMaterial('woda', WATER, worldUniforms), wc = water.onBeforeCompile;
  // Mokre płyty wokół lustra wody; samą taflę z odbiciami kładzie world/kaluze.js (SADZAWKA), stąd ten sam kształt.
  water.onBeforeCompile = (sh) => { wc(sh); sh.fragmentShader = sh.fragmentShader.replace('void main() {', `${KSZTALT} float film(vec2 p){ vec2 e = p - vec2(${F(SADZAWKA.x)}, ${F(SADZAWKA.z)}), u = vec2(e.x * ${F(Math.cos(SADZAWKA.a))} + e.y * ${F(Math.sin(SADZAWKA.a))}, -e.x * ${F(Math.sin(SADZAWKA.a))} + e.y * ${F(Math.cos(SADZAWKA.a))}) / vec2(${F(SADZAWKA.L)}, ${F(SADZAWKA.W)}); float g = (kBrzeg(atan(u.y, u.x), ${F(SADZAWKA.s)}) - length(u)) * ${F(SADZAWKA.W)} + (nFbm(p * 0.8) - 0.5) * 1.2; return smoothstep(-0.75, -0.05, g); }\nvoid main() {`); };
  out.push(flatMesh([[fr]], water, -38.5));
  // Rabaty górnego placu: żwir w stalowym obrzeżu; rośliny ustawia data/rabaty.js.
  const zwir = groundMaterial('żwir', ZWIR, worldUniforms), zwirWDonicy = groundMaterial('żwir', ZWIR, worldUniforms); zwirWDonicy.depthWrite = true; out.push(flatMesh([[[[-13.98, -4.7], [-12.9, -4.7], [-12.9, 5.75], [-13.98, 5.75]].map((p) => onPlac(...p))]], zwir, -45.75)); // pas z pnączami przy północnym murze trybuny
  if (MEBLE.beds.length) {
    out.push(flatMesh(MEBLE.beds, zwir, -45.75));
    const rim = new MeshBuilder(), white = new THREE.Color(1, 1, 1); for (const r of MEBLE.beds.flat()) ribbon(rim, [...r, r[0]], 0.06, white);
    const m = new THREE.Mesh(rim.build(), groundMaterial('obrzeże', `col = vec3(0.115, 0.118, 0.120) * (0.86 + 0.28 * nVal(gp * 1.1)) * (1. + 0.3 * (nVal(gp * 70.) - 0.5) * fade(70.));`, worldUniforms)); m.renderOrder = -45.74; m.receiveShadow = true; out.push(m);
  }
  // --- budowa TR: ziemia, droga z płyt, wykop, parkan, żurawie ---
  out.push(flatMesh([[SITE]], groundMaterial('ziemia', EARTH, worldUniforms), -45.7));
  out.push(flatMesh(DROGA.map(([u0, u1, v0, v1]) => [[naBudowe(u0, v0), naBudowe(u1, v0), naBudowe(u1, v1), naBudowe(u0, v1)]]), groundMaterial('droga z płyt', ROAD, worldUniforms), -45.65));
  const T = new Carver({ ...TRIBUNE, x: 151, z: -48 });
  out.push(flatMesh([[GLEBIA.map((p) => naBudowe(...p))]], groundMaterial('wykop', PIT, worldUniforms), -45.6));
  out.push(flatMesh(STROPY.map(([i, j]) => [[[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]].map(([a, b]) => naBudowe(pu(a), pv(b)))]), groundMaterial('strop', PLYTY_STROPU, worldUniforms), -45.6)); // pola, które doszły do ziemi: płyty do jazdy
  let nr = 0, seed = 41; const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  SITE.forEach((a, i) => { // trzy rodzaje ogrodzenia: barwne panele od placu, niska czarna płyta od Pałacu, niebieska blacha od północy; plansze, listwy i znaki: budowa.js
    const { kind, H, n, d, M } = przesla(i), N = [d[1], -d[0]];
    for (let k = 0; k < n; k++) if (otwarte(i, k)) nr += kind === 'k'; else {
      const P = (m, y, o) => [a[0] + d[0] * (k * M + m) + N[0] * o, y, a[1] + d[1] * (k * M + m) + N[1] * o], base = kind === 'k' ? TLO[plansza(nr++)] ?? TLO[0] : kind === 'c' ? 0x17181a : 0x1f4a94;
      for (const s of [1, -1]) {
        const o = [N[0] * s, 0, N[1] * s], e = s * 0.07, quad = (m0, m1, y0, y1, c, k2 = 0) => G.face([P(m0, y0, e + s * k2), P(m1, y0, e + s * k2), P(m1, y1, e + s * k2), P(m0, y1, e + s * k2)], c, o);
        quad(0, M, 0.05, H, kind === 'k' && s < 0 ? 0x8d9094 : base);
        if (kind === 'n') { for (let r = 0; r < 5; r++) quad(r * M / 5 + 0.05, r * M / 5 + 0.17, 0.12, H - 0.08, 0x2b5cad, 0.012); quad(0, M, H - 0.1, H, 0x9aa0a6, 0.014); }
        if (kind === 'c') quad(M - 0.03, M, 0.05, H, 0x2c2d30, 0.004);
      }
      G.face([P(0, H, 0.08), P(M, H, 0.08), P(M, H, -0.08), P(0, H, -0.08)], kind === 'c' ? 0x2c2d30 : 0xb9bcc0, [0, 1, 0]);
      if (kind !== 'c') { const p = P(0, 0, -0.14); G.box(p[0] - 0.05, p[0] + 0.05, p[2] - 0.05, p[2] + 0.05, 0, H - 0.1, mat('ocynk', 0x777b80)); }
    }
  });
  out.push(...parkan(), ...budowaPrzeszkody());
  for (const cr of CRANES) {
    const c = new Carver({ x: cr.x, z: cr.z, angle: cr.yaw, as: 'lakier' }), R = 0xc3202a, w = 0.95, S = 2.3, n = Math.round(cr.h / S), top = 1.4 + n * S; c.mb = G.mb;
    const cor = [[-w, -w], [w, -w], [w, w], [-w, w]];
    cor.forEach(([u, v]) => c.bar([u, 1.3, v], [u, top, v], 0.2, R));
    for (let i = 0; i <= n; i++) cor.forEach((p, k) => { const q = cor[(k + 1) % 4], y = 1.4 + i * S; c.bar([p[0], y, p[1]], [q[0], y, q[1]], 0.09, R); if (i < n) c.bar(i % 2 ? [p[0], y, p[1]] : [q[0], y, q[1]], i % 2 ? [q[0], y + S, q[1]] : [p[0], y + S, p[1]], 0.09, R); });
    c.box(-1.4, 1.4, -1.4, 1.4, top, top + 0.7, 0x9a1a22); c.box(1.1, 2.9, 0.8, 2.3, top - 0.4, top + 1.9, 0xd8dadb); c.box(1.6, 2.95, 0.75, 2.35, top + 0.5, top + 1.6, 0x2b3238);
    const y0 = top + 1, jn = Math.round(cr.jib / 2); // wysięgnik o przekroju trójkątnym
    for (const v of [-0.7, 0.7]) c.bar([-13, y0, v], [cr.jib, y0, v], 0.15, R); c.bar([1, y0 + 1.3, 0], [cr.jib, y0 + 1.3, 0], 0.14, R);
    for (let i = 0; i < jn; i++) { const u = 1 + i * 2; for (const v of [-0.7, 0.7]) { c.bar([u, y0, v], [u + 1, y0 + 1.3, 0], 0.07, R); c.bar([u + 1, y0 + 1.3, 0], [u + 2, y0, v], 0.07, R); } c.bar([u, y0, -0.7], [u, y0, 0.7], 0.07, R); }
    for (const v of [-0.6, 0.6]) c.bar([0, top + 0.7, v], [0, top + 8, 0], 0.16, R);
    for (const v of [-0.35, 0.35]) { c.bar([0, top + 8, v * 0.3], [cr.jib * 0.62, y0 + 1.3, v * 0.3], 0.05, 0x55585c); c.bar([0, top + 8, v], [-11.5, y0, v], 0.05, 0x55585c); }
    c.box(-13, -10, -0.65, 0.65, y0 - 1.9, y0 + 0.5, 0xa8a69f); c.box(-9.6, -7.6, -0.7, 0.7, y0, y0 + 1.1, 0x6d7175);
    const hk = cr.jib * 0.55; c.box(hk - 0.6, hk + 0.6, -0.5, 0.5, y0 - 0.4, y0 - 0.1, 0x55585c); for (const v of [-0.15, 0.15]) c.bar([hk, y0 - 0.3, v], [hk, 13, v], 0.035, 0x3a3d40); c.box(hk - 0.25, hk + 0.25, -0.2, 0.2, 12.2, 13, 0xd7b021);
    { // białe tablice z numerem żurawia na dwóch ścianach masztu i stos betonowych bloków balastu
      const no = cr === CRANES[0] ? [[-0.28, 0.32, 0.05, 0.5], [0.05, 0.5, 0.28, 0.3], [0.28, 0.3, -0.3, -0.5], [-0.3, -0.5, 0.32, -0.5]] : [[-0.2, 0.25, 0.05, 0.5], [0.05, 0.5, 0.05, -0.5]], y0 = cr.h * 0.62;
      for (const s of [-1, 1]) { c.box(s * (w + 0.06), s * (w + 0.12), -0.85, 0.85, y0 - 0.85, y0 + 0.85, 0xecece8); c.box(-0.85, 0.85, s * (w + 0.06), s * (w + 0.12), y0 - 0.85, y0 + 0.85, 0xecece8); for (const [p, q, r, t] of no) { c.bar([s * (w + 0.13), y0 + q, -s * p], [s * (w + 0.13), y0 + t, -s * r], 0.17, 0x16181a); c.bar([s * p, y0 + q, s * (w + 0.13)], [s * r, y0 + t, s * (w + 0.13)], 0.17, 0x16181a); } }
      for (let k = 0; k < 3; k++) for (const s of [-1, 1]) (k % 2 ? c.box(s * 1.05, s * 2.45, -2.4, 2.4, 1.4 + k * 0.62, 2 + k * 0.62, mat('beton', 0xa39d92)) : c.box(-2.4, 2.4, s * 1.05, s * 2.45, 1.4 + k * 0.62, 2 + k * 0.62, mat('beton', 0x9b958a)));
    }
  }
  // Sprzęt i materiały wokół wykopu; osobna siatka, bo z daleka znika.
  const B = new Carver({ ...TRIBUNE, x: 151, z: -48, as: 'lakier' });
  const znaki = [];
  {
    const YL = 0xe2b21c, WOOD = mat('drewno', 0xb58a52), SKIP = 0x1d4a86;
    const rail = (a, b) => { // żółta siatkowa bariera z tabliczkami
      const L = Math.hypot(b[0] - a[0], b[1] - a[1]), d = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], p = (t, y) => [a[0] + d[0] * t, y, a[1] + d[1] * t]; for (const y of [0.12, 0.6, 1.12]) B.bar(p(0, y), p(L, y), 0.035, YL);
      for (let t = 0; t <= L; t += 0.62) B.bar(p(t, 0.1), p(t, 1.12), 0.022, YL); for (let t = 2.4; t < L - 1; t += 5) for (const s of [-1, 1]) znaki.push([...B.world(a[0] + d[0] * t, a[1] + d[1] * t), 70 + (Math.atan2(d[1], d[0]) * 180) / Math.PI + (s > 0 ? 0 : 180)]);
    };
    for (const q of BARIERY) rail(...q);
    // Kratowa rozpora nad wykopem; druga niesie kładkę i jest w budowa-tr.js.
    for (const u of [pu(3)]) { for (const s of [-0.45, 0.45]) for (const y of [0.25, 1.15]) B.bar([u + s, y, PITBOX.v[0]], [u + s, y, PITBOX.v[1]], 0.11, mat('rdza', 0x5e4a3f)); for (let v = PITBOX.v[0], i = 0; v < PITBOX.v[1] - 2.9; v += 3, i++) for (const s of [-0.45, 0.45]) { B.bar([u + s, 0.25, v], [u + s, 1.15, v + 1.5], 0.06, 0x5e4a3f); B.bar([u + s, 1.15, v + 1.5], [u + s, 0.25, v + 3], 0.06, 0x5e4a3f); } }
    const skip = (u, v, l, w, h, load) => { // otwarty kontener na gruz o skośnych końcach
      const e = 0.6; for (const s of [-1, 1]) { B.face([[u - l / 2 + e, 0.12, v + s * w / 2], [u + l / 2 - e, 0.12, v + s * w / 2], [u + l / 2, h, v + s * w / 2], [u - l / 2, h, v + s * w / 2]], SKIP, [0, 0, s]); B.face([[u + s * (l / 2 - e), 0.12, v - w / 2], [u + s * (l / 2 - e), 0.12, v + w / 2], [u + s * l / 2, h, v + w / 2], [u + s * l / 2, h, v - w / 2]], SKIP, [s, -0.3, 0]); B.box(u - l / 2, u + l / 2, v + s * (w / 2 + 0.05), v + s * (w / 2 - 0.05), h - 0.1, h, 0x2f62a5); for (let k = -1; k <= 1; k++) B.box(u + k * l * 0.27 - 0.05, u + k * l * 0.27 + 0.05, v + s * w / 2, v + s * (w / 2 + 0.07), 0.2, h - 0.1, 0x173d70); }
      B.box(u - l / 2 + 0.42, u + l / 2 - 0.42, v - w / 2 + 0.05, v + w / 2 - 0.05, h - (load ? 0.4 : 0.6), h - (load ? 0.15 : 0.55), load ? mat('beton', 0x7c705f) : 0x15294a); if (load) for (let k = 0; k < 16; k++) { const a = u + (rand() - 0.5) * (l - 1.6), b = v + (rand() - 0.5) * (w - 0.7), r = rand() * 3; B.bar([a - Math.cos(r) * 0.8, h - 0.05 + rand() * 0.3, b - Math.sin(r) * 0.4], [a + Math.cos(r) * 0.8, h + rand() * 0.4, b + Math.sin(r) * 0.4], 0.1, k % 3 ? WOOD : 0xc2a070); }
    };
    for (const q of GRUZ) skip(...q);
    const { S, gotowe } = zaplecze(T); for (const [x, z, k] of znaki) znakWykopu(S, x, z, k); out.push(...gotowe()); // kontenery, koparka, szalunki, palety i ostrzeżenia przy wykopie
  }

  stopnie(K);
  // --- kandelabry (pięć kloszy; relief i klapę na płytach cokołu dokłada plac-meble.js) i wysokie maszty z pięcioma oprawami ---
  const HOT = [3, 2.9, 2.6], IRON = [0.09, 0.10, 0.10], GRAPH = [0.13, 0.145, 0.15];
  CANDELABRA.forEach(([x, z], nr) => { // według zdjęć z 2026 r.: zwężający się cokół, kolumna z pierścieniem w połowie, głowica z wolutami, cztery ramiona i piąta latarnia wyżej
    const y0 = podstawa(nr), y = y0 + COKOL.h, q = new Carver({ x, z, angle: 70, as: 'granit' }), S = 0xb4b2ab, S2 = 0xbdbbb4; q.mb = K.mb;
    q.taper(0, 0, COKOL.dol, COKOL.gora, y0, y - 0.12, S); q.box(-COKOL.gora, COKOL.gora, -COKOL.gora, COKOL.gora, y - 0.12, y, S2);
    q.lathe(0, 0, [[0.58, y], [0.6, y + 0.05], [0.58, y + 0.12], [0.5, y + 0.16], [0.52, y + 0.22], [0.49, y + 0.28], [0.42, y + 0.36], [0.4, y + 1.62], [0.43, y + 1.65], [0.43, y + 1.86], [0.39, y + 1.89], [0.345, y + 3.3], [0.38, y + 3.33], [0.38, y + 3.4], [0.35, y + 3.43], [0.37, y + 3.65], [0.47, y + 3.93]], 24, S);
    for (let k = 0; k < 24; k++) { const a = (k / 24) * 6.2832; q.bar([Math.cos(a) * 0.425, y + 1.69, Math.sin(a) * 0.425], [Math.cos(a) * 0.425, y + 1.82, Math.sin(a) * 0.425], 0.045, S2); }
    for (const a of [-1, 1]) for (const b of [-1, 1]) { const w = 0.36; for (const [dx, dz] of [[1, 0], [0, 1]]) for (let k = 0; k < 9; k++) { const P = (j) => { const t = j * 0.85, r = 0.13 * (1 - j / 11); return [a * w + dx * -a * Math.cos(t) * r * 0.9 + dz * a * 0.12, y + 3.76 + Math.sin(t) * r, b * w + dz * -b * Math.cos(t) * r * 0.9 + dx * b * 0.12]; }; q.bar(P(k), P(k + 1), 0.05, S2); } } // woluty na czterech narożach
    q.box(-0.52, 0.52, -0.52, 0.52, y + 3.93, y + 4.05, S2, { bottom: true });
    const t = y + 4.05; L.lathe(x, z, [[0.24, t], [0.22, t + 0.06], [0.1, t + 0.1], [0.09, t + 0.18], [0.17, t + 0.26], [0.18, t + 0.32], [0.08, t + 0.4], [0.075, t + 0.5], [0.13, t + 0.58], [0.13, t + 0.86], [0.07, t + 0.94], [0.06, t + 1.3]], 12, IRON);
    const klosz = (u, v, h) => { L.lathe(u, v, [[0, h - 0.2], [0.035, h - 0.15], [0.05, h - 0.08], [0.13, h - 0.03], [0.15, h + 0.02], [0.11, h + 0.05]], 10, IRON); L.lathe(u, v, [[0.11, h + 0.04], [0.15, h + 0.2], [0.2, h + 0.42], [0.225, h + 0.58], [0.215, h + 0.7], [0.15, h + 0.82], [0.09, h + 0.86]], 14, HOT); L.lathe(u, v, [[0.1, h + 0.85], [0.07, h + 0.9], [0.03, h + 0.93], [0.045, h + 0.98], [0.015, h + 1.05], [0, h + 1.1]], 8, IRON); };
    for (let i = 0; i < 4; i++) { const a = i * 1.5708 + 1.2217, A = (r, h) => [x + Math.cos(a) * r, t + h, z + Math.sin(a) * r], P = [A(0.08, 0.66), A(0.28, 0.5), A(0.5, 0.46), A(0.68, 0.56), A(0.78, 0.72)]; for (let k = 0; k < 4; k++) L.bar(P[k], P[k + 1], 0.075 - k * 0.006, IRON); L.bar(A(0.78, 0.56), A(0.78, 0.44), 0.05, IRON); klosz(...[A(0.78, 0)].flatMap((p) => [p[0], p[2]]), t + 0.78); }
    klosz(x, z, t + 1.36);
  });
  for (const [x, z] of MASTS) {
    L.lathe(x, z, [[0.16, 0], [0.16, 0.7], [0.1, 0.75], [0.075, 9.6], [0, 9.7]], 10, GRAPH);
    L.lathe(x, z, [[0.1, 6.3], [0.36, 6.33], [0.36, 6.55], [0.1, 6.58]], 12, GRAPH);
    for (let i = 0; i < 5; i++) { const a = (i / 5) * 6.2832 + 0.35, u = x + Math.cos(a) * 0.62, v = z + Math.sin(a) * 0.62; L.bar([x, 9.35, z], [u, 9.5, v], 0.06, GRAPH); L.lathe(u, v, [[0.1, 9.62], [0.17, 9.55], [0.17, 9.3]], 10, GRAPH); L.lathe(u, v, [[0.155, 9.3], [0.15, 9.02], [0, 9.0]], 10, HOT); }
  }

  // --- ławki kręgowe z listew wokół drzew, żwir w środku ---
  for (const [x, z] of RING_BENCHES) {
    const n = 40; for (let i = 0; i < n; i++) {
      const a0 = (i / n) * 6.2832 + 0.012, a1 = ((i + 1) / n) * 6.2832 - 0.012, P = (r, a, y) => [x + Math.cos(a) * r, y, z + Math.sin(a) * r], c = [0.40 + rand() * 0.08, 0.20 + rand() * 0.04, 0.10], m = (a0 + a1) / 2, o = [Math.cos(m), 0, Math.sin(m)];
      for (const [r0, r1] of [[1.18, 1.46], [1.49, 1.78]]) G.face([P(r0, a0, 0.47), P(r0, a1, 0.47), P(r1, a1, 0.47), P(r1, a0, 0.47)], c, [0, 1, 0]);
      G.face([P(1.78, a0, 0.42), P(1.78, a1, 0.42), P(1.78, a1, 0.47), P(1.78, a0, 0.47)], c, o); G.face([P(1.18, a0, 0.42), P(1.18, a1, 0.42), P(1.18, a1, 0.47), P(1.18, a0, 0.47)], c, o.map((v) => -v));
      if (i % 4 === 0) G.bar(P(1.2, a0, 0.42), P(1.76, a0, 0.42), 0.05, 0x3a3f42);
    }
  }
  { // Okładzina trybuny z odzyskanych ciosów granitu: każdy blok ma własny odcień, fugi to ciemniejszy rdzeń bryły.
    const q = new Carver({ ...TRIBUNE, as: 'granit' }), J = 0.012, tone = () => { const g = 0.50 + rand() * 0.17; return [g, g * (0.985 + rand() * 0.01), g * (0.94 + rand() * 0.03)]; }; q.mb = G.mb;
    const course = (y0, y1, at, o, len) => { for (let t = -rand() * 0.7; t < 1 - 1e-6;) { const w = (0.75 + rand() * 0.75) / len, a = Math.max(0, t) + J / len, b = Math.min(1, t + w) - J / len; if (b - a > 0.02 / len) q.face([at(a, y0 + J), at(b, y0 + J), at(b, y1 - J), at(a, y1 - J)], tone(), o); t += w; } };
    const mix = (a, b, t) => a + (b - a) * t, e = 0.02;
    const U = (y) => mix(12.95, 12.4, Math.min(1, y / 2.5)), V = (y) => mix(-4.72, -4.45, Math.min(1, y / 2.5)) - e;
    for (let i = 0; i < 4; i++) { // ściana frontowa i skośne końce, cztery warstwy
      const Yc = [i * 0.625, i * 0.625 + 0.625];
      course(...Yc, (t, y) => [mix(-U(y), U(y), t), y, V(y)], [0, 0.1, -1], 25); for (const s of [-1, 1]) course(...Yc, (t, y) => [s * (U(y) + e), y, mix(V(y), -3.4, t)], [s, 0.1, 0], 1.3);
      if (i < 3) for (const s of [-1, 1]) { const top = Math.min(2.2, Yc[1]); course(Yc[0], top, (t, y) => [s * (12.95 + e), y, mix(-4, 5.6, t)], [s, 0, 0], 9.6); course(Yc[0], top, (t, y) => [s * (12.5 + 0.45 * (2 * t - 1)), y, 5.6 + e], [0, 0, 1], 0.9); }
    }
    course(2.5, 3.1, (t, y) => { const k = (y - 2.5) / 0.6; return [mix(-12.1, 12.1, t) * mix(1, 0.992, k), y, mix(-4.3, -4.22, k) - e]; }, [0, 0.1, -1], 24);
    q.box(-12.15, 12.15, -4.36, -3.36, 3.1, 3.24, 0xb7b5ad, { bottom: true }); for (const s of [-1, 1]) q.box(s * 12.1, s * 12.5, -4.5, -3.4, 2.5, 2.56, 0xb7b5ad);
    // Mury boczne: skos od niskiego cokołu przy schodach do korony, gzyms i dwa równoległe pasy.
    const PR = [[5.6, 2.2], [4.4, 2.2], [1, 3.02], [-3.9, 3.12]];
    for (const s of [-1, 1]) {
      const o = s * (12.95 + e), n = s * 12.03; for (const [x, k] of [[o, s], [n, -s]]) { q.face([[x, 2.2, 4.4], [x, 2.2, -3.9], [x, 3.12, -3.9], [x, 3.02, 1]], [0.57, 0.56, 0.54], [k, 0, 0]); }
      for (let i = 0; i < 3; i++) { const [v0, y0] = PR[i], [v1, y1] = PR[i + 1]; q.face([[n - s * 0.05, y0 + 0.13, v0 + (i ? 0 : 0.06)], [o + s * 0.05, y0 + 0.13, v0 + (i ? 0 : 0.06)], [o + s * 0.05, y1 + 0.13, v1], [n - s * 0.05, y1 + 0.13, v1]], 0xb7b5ad, [0, 1, 0]); for (const [x, k] of [[o + s * 0.05, s], [n - s * 0.05, -s]]) q.face([[x, y0, v0 + (i ? 0 : 0.06)], [x, y1, v1], [x, y1 + 0.13, v1], [x, y0 + 0.13, v0 + (i ? 0 : 0.06)]], 0xaeaca4, [k, 0, 0]); for (const d of [0.42, 0.62]) q.bar([o, y0 - d, v0], [o, y1 - d, v1], 0.045, 0xb3b1a9); }
      q.box(n - s * 0.05, o + s * 0.05, 5.62, 5.68, 2.2, 2.33, 0xaeaca4);
    }
    // Rurowe poręcze przy schodach (jeden bieg wzdłuż środkowej donicy, drugi przy południowej).
    for (const u of [2.36, 8.84]) { const L = [[5.3, TRYB.h0], [3.1, TRYB.h1], [1.5, TRYB.h1], [-0.1, TRYB.h2], [-0.6, TRYB.h2]]; for (let i = 0; i < L.length - 1; i++) { q.bar([u, L[i][1] + 0.9, L[i][0]], [u, L[i + 1][1] + 0.9, L[i + 1][0]], 0.045, 0x3a3f42); q.bar([u, L[i][1], L[i][0]], [u, L[i][1] + 0.9, L[i][0]], 0.04, 0x3a3f42); } }
    // Stalowa rurka pośrodku obu biegów, niżej niż poręcze: do ślizgu (TRYB.rail).
    { const { u, h, at } = TRYB.rail, S = 0xb9bcbd; for (let i = 0; i < at.length; i++) { const [v, k] = at[i], y = TRYB[k]; if (i) q.bar([u, TRYB[at[i - 1][1]] + h, at[i - 1][0]], [u, y + h, v], 0.034, S); q.bar([u, y - 0.02, v], [u, y + h, v], 0.028, S); q.box(u - 0.07, u + 0.07, v - 0.07, v + 0.07, y, y + 0.012, S); } }
    // Jaśniejsze, gładko szlifowane krawędzie stopni i obrzeża donic.
    { const { h0, h1, h2 } = TRYB, d = (h1 - h0) / 5, N = 0x8b8b90, edge = (a, b, v, y) => q.box(a, b, v - 0.05, v + 0.004, y - 0.03, y + 0.004, N);
      for (let i = 0; i < 5; i++) { edge(2.2, 9, 5.1 - i * 0.4, h0 + (i + 1) * d); edge(2.2, 9, 1.5 - i * 0.32, h1 + (i + 1) * d); edge(-7.5, -5.4, 5.6 - i * 0.34, h0 + (i + 1) * d); edge(-7.5, -5.4, 3.9 - i * 0.58, h1 + (i + 1) * d); }
      for (let i = 0; i < 3; i++) edge(3.6, 9.4 - i * 0.02, 9.6 - i * 0.45, ((i + 1) * h0) / 3); }
    for (const [a, b, v0, v1, y] of TRYB.beds) { const R = 0x727278, m = 0.28; q.box(a, b, v0, v0 + m, y, y + 0.05, R); q.box(a, b, v1 - m, v1, y, y + 0.05, R); q.box(a, a + m, v0 + m, v1 - m, y, y + 0.05, R); q.box(b - m, b, v0 + m, v1 - m, y, y + 0.05, R); q.box(a + m, b - m, v0 + m, v1 - m, y, y + 0.02, 0x4a4036); }
    out.push(...TRYB.beds.map(([a, b, v0, v1, y]) => { const m = flatMesh([[[[a + 0.28, v0 + 0.28], [b - 0.28, v0 + 0.28], [b - 0.28, v1 - 0.28], [a + 0.28, v1 - 0.28]].map((p) => onPlac(...p))]], zwirWDonicy, 0); m.position.y = y + 0.026; return m; }));
    // Szklone wejście do magazynku w północnym murze: czarne ramy i cztery mleczne tafle.
    { const X = -12.985, RAMA = mat('lakier', 0x17191b), TAFLA = mat('lakier', 0xaeb5b3), v = [-3.1, -2.1, -1.1, -0.1, 0.9]; q.box(X - 0.03, X + 0.05, v[0], v[4], 0.3, 1.62, RAMA); for (let i = 0; i < 4; i++) q.box(X - 0.036, X, v[i] + 0.055, v[i + 1] - 0.055, 0.36, 1.56, TAFLA); for (const p of v) q.box(X - 0.06, X, p - 0.03, p + 0.03, 0.3, 1.62, RAMA); for (const y of [0.3, 1.57]) q.box(X - 0.06, X, v[0], v[4], y, y + 0.05, RAMA); q.bar([X - 0.08, 0.85, v[1] + 0.12], [X - 0.08, 1.1, v[1] + 0.12], 0.025, 0x8b9092); }
  }

  const yard = B.mesh(propMaterial); yard.name = 'plac budowy'; yard.userData.lod = { at: 170, near: yard.geometry, far: null }; yard.boundingSphere = yard.geometry.boundingSphere;
  out.push(yard, G.mesh(propMaterial), K.mesh(propMaterial), L.mesh(lampMaterial));
  return out;
}
