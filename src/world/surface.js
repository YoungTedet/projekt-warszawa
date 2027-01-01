import * as THREE from 'three';
import { NEW_LOOK } from '../look.js';
import { NOISE } from './noise.js';
import { zamek } from '../obszar.js';
import { worldUniforms } from './shared.js';
import { GRASS_TONE, GRASS_UNIFORMS } from './grass.js';
import { TEX_GLSL, texUniforms } from './textures.js';
import { brukGlsl } from './bruk.js';
import { JEZDNIE_GLSL } from '../landmarks/okolica-grzybowski.js';
import { PLAC_PR_JEZDNIA, PLAC_PR_PAVING } from '../landmarks/pas100.js';

// Faktury nawierzchni liczone z pozycji w świecie. Drobne wzory zanikają z odległością (fwidth), więc nie migoczą.
// Osie kostki i płyt idą zgodnie z siatką ulic wokół Pałacu (skręt ok. 19°).
const CITY = 'mat2(0.9455, 0.3256, -0.3256, 0.9455)';
const HELPERS = `
  // Prostokąty w układzie cegiełkowym: x ton elementu, y fuga (0…1). Oba zanikają z odległością.
  vec2 bond(vec2 q, vec2 size, float joint, float freq){ q /= size; q.x += 0.5 * mod(floor(q.y), 2.); vec2 c = floor(q), f = (0.5 - abs(fract(q) - 0.5)) * size;
    float w = max(gpw, 1e-4); return vec2(nHash(c) - 0.5, 1. - smoothstep(joint * 0.5, joint * 0.5 + w, min(f.x, f.y))) * fade(freq); }
  // Cienka linia szerokości 2w przy pikselu p liczonym w poprzek niej: z daleka blednie proporcjonalnie do pokrycia, więc nie znika nagle i nie migocze.
  float crk(float d, float w, float p){ p = max(p, 1e-4); return clamp((w + p * 0.5 - abs(d)) / p, 0., 1.) * min(1., 2. * w / p); }
  // Liście i drobne śmieci: jedna elipsa na część pól siatki. Zwraca krycie, a w c barwę.
  float litter(vec2 p, float freq, float share, out vec3 c){ vec2 q = p * freq, i = floor(q), f = fract(q) - 0.5 - (vec2(nHash(i + 5.), nHash(i + 9.)) - 0.5) * 0.5; float h = nHash(i + 31.), a = nHash(i + 13.) * 6.28, s = sin(a), o = cos(a); f = vec2(f.x * o + f.y * s, (f.y * o - f.x * s) * 2.1) / freq;
    c = h < 0.45 * share ? vec3(0.15, 0.105, 0.035) : h < 0.75 * share ? vec3(0.085, 0.105, 0.030) : vec3(0.22, 0.17, 0.07); return step(h, share) * (1. - smoothstep(0.024, 0.034, length(f))) * fade(13.); }
  // Niedopałki: biała bibułka i pomarańczowy filtr, 5 × 1 cm.
  float butt(vec2 p, float freq, float share, out vec3 c){ vec2 q = p * freq, i = floor(q), f = fract(q) - 0.5 - (vec2(nHash(i + 71.), nHash(i + 73.)) - 0.5) * 0.6; float a = nHash(i + 79.) * 6.28, s = sin(a), o = cos(a); f = vec2(f.x * o + f.y * s, f.y * o - f.x * s) / freq; c = f.x > 0.008 ? vec3(0.42, 0.20, 0.06) : vec3(0.60, 0.57, 0.50); return step(nHash(i + 83.), share) * step(abs(f.x), 0.026) * crk(f.y, 0.005, gpw) * fade(30.); }
  vec3 warm(float t){ return mix(vec3(0.94, 0.985, 1.05), vec3(1.07, 1.01, 0.93), clamp(t + 0.5, 0., 1.)); }
  // Faktura z plików (textures.js): mnoży jasność, dodaje nachylenie (gSlope, osie świata x i z) i zmienia połysk. str i rel: siła jasności i wypukłości.
  vec2 gSlope = vec2(0.);
  void mat(inout float k, vec4 t, float str, float rel){ float on = texOn(); k *= mix(1., t.x, str * on); gSlope += t.yz * rel * on; kGloss *= mix(1., clamp(1.6 - 1.2 * t.w, 0.3, 1.8), on); }
  void matWide(inout float k, int layer, float str, float rel){ if (uTexIn > 0. && uTex > 0. && gpw < 0.30) mat(k, texWide(layer, gp, gdx, gdy), str * (1. - smoothstep(0.15, 0.30, gpw)), rel); }
  // Element układu: q położenie w osiach siatki ulic, id numer elementu.
  void matCell(inout float k, int layer, vec2 q, vec2 id, float str, float rel){ if (uTexIn > 0. && uTex > 0. && gpw < 0.30) { vec4 t = texCell(layer, q, id, ${CITY} * gdx, ${CITY} * gdy); t.yz = t.yz * ${CITY}; mat(k, t, str * (1. - smoothstep(0.15, 0.30, gpw)), rel); } }`;
// Chodniki różnią się między ulicami (docs/referencje-film.md): granit 60 × 90 przy al. Jana Pawła II, Marszałkowskiej i Świętokrzyskiej,
// kostka „cegiełka” na rondzie ONZ, beżowe 50 × 50 przy Al. Jerozolimskich, jasne 60 × 60 pod Domami Centrum, a w głębi kwartału zwykły beton 50 × 50.
// Granice stref leżą na jezdniach i w bryłach. Układ (u, v): zgodny z siatką ulic, u rośnie na wschód, v na południe.
// Nowy wygląd (look.js): płyty jednej partii, bez wzorka na każdej, za to z kilkoma dużymi plamami; asfalt ciemny i chłodny, bez rozmytych smug.
// Zamieniamy dosłowne fragmenty wzorów; brak któregoś to błąd od razu przy wczytaniu, a nie cichy powrót starego wyglądu.
const calm = (text, swaps) => { if (NEW_LOOK) for (const [from, to] of swaps) { if (!text.includes(from)) throw new Error(`surface.js: brak fragmentu do nowego wyglądu: ${from.slice(0, 60)}`); text = text.replace(from, () => to); } return text; };
const CALM_SLABS = [
  ['(1. - lines * (0.75 + 0.6 * grit) * line) * (1. - 0.20 * halo)', '(1. - lines * (0.50 + 0.4 * grit) * line) * (1. - 0.10 * halo)'],
  ['mix(vec3(0.985, 1., 1.02), vec3(1.02, 1., 0.975), h); k *= 1. + ((h - 0.5) * vary + 0.13 * old) * near;', `mix(vec3(0.972, 1., 1.034), vec3(1.034, 1., 0.962), nHash(c + 11.)); { vec2 g = c + floor(vec2(nVal(c * 0.31), nVal(c * 0.31 + 9.)) * 3.); float lot = nHash(floor(g / vec2(5., 4.)) + 53.), far = fade(0.35); // partie płyt: kawałek po remoncie jaśniejszy, inny starszy i ciemniejszy
      k *= 1. + (lot > 0.86 ? 0.15 : lot < 0.16 ? -0.13 : 0.) * far; col *= lot > 0.86 ? vec3(1.012, 1., 0.98) : vec3(1.); } k *= 1. + ((h - 0.5) * vary * 0.85 + 0.10 * old) * near;`],
  ['(o > 0.92 ? 0.34 : o > 0.84 ? 0.16 : o < 0.07 ? -0.40 : o < 0.15 ? -0.20 : 0.)', '(o > 0.955 ? 0.20 : o < 0.05 ? -0.24 : 0.)'],
  ['c, 0.9, 1.); gSlope', 'c, 0.45, 0.7); gSlope'],
  ['k *= 0.84 + 0.32 * nFbm(gp * 0.16); k *= 1. - 0.32 * smoothstep(0.50, 0.72, d); k *= 1. - 0.16 * smoothstep(0.55, 0.75, nVal(gp * 3.1 + 17.)) * fade(3.1);',
   `k *= 0.93 + 0.14 * nFbm(gp * 0.16);
      { vec2 g = gp / 2.7, i = floor(g), o = (fract(g) - 0.5) * 2.7 - (vec2(nHash(i + 3.), nHash(i + 8.)) - 0.5) * 1.2; float hh = nHash(i + 21.), r = 0.22 + 0.5 * nHash(i + 15.); // wyraźna plama po rozlaniu: ciemniejszy brzeg, nierówny obrys
        float edge = length(o * vec2(1., 1.5)) / r + (nFbm(gp * 2.6) - 0.5) * 1.1; k *= 1. - step(0.62, hh) * (0.24 + 0.16 * nHash(i + 2.)) * (1. - smoothstep(0.72, 0.98, edge)) * fade(1.2); }`],
  ['k *= 1. - 0.30 * step(0.91, nHash(e))', 'k *= 1. - 0.24 * step(0.955, nHash(e))'],
  ['.x, 0.70 * texOn()); // zacieki', '.x, 0.30 * texOn()); // zacieki'],
];
const CALM_ASPHALT = [
  ['vec3(0.775, 0.825, 0.905);', 'vec3(0.875, 0.905, 0.965);'],
  ['k *= 0.88 + 0.24 * big; k *= 0.94 + 0.12 * mid;', 'k *= 0.94 + 0.12 * big; k *= 0.97 + 0.06 * mid;'],
  ['(nVal(gp * 17.) - 0.5) * 0.24 * fade(17.) + (nVal(gp * 6.7) - 0.5) * 0.15 * fade(6.7) + (nVal(gp * 2.4) - 0.5) * 0.10 * fade(2.4)', '(nVal(gp * 17.) - 0.5) * 0.10 * fade(17.)'],
  ['(rd.z > 0. ? 0.75 : 1.) * texOn())', '0.52 * texOn())'],
  // Ślady używania (grudzień 2026): smuga oleju i gumy środkiem pasa, postrzępiona wzdłuż jazdy, więc ostra, a nie rozmyta.
  ['k *= 1. + (0.24 * rut * (0.45 + run) - 0.31 * mid2 * (0.45 + 1.0 * nVal(vec2(q.x * 0.11, n * 9.1 + 4.)))) * across;',
   `float fine9 = fade(9.), comb = fine9 > 0. ? nVal(vec2(q.x * 0.16, q.y * 13.)) * 0.6 + nVal(vec2(q.x * 0.55, q.y * 31.)) * 0.4 : 0.5, thick = nVal(vec2(q.x * 0.11, n * 9.1 + 4.));
        k *= 1. + (0.13 * rut * (0.45 + run) - (0.13 + 0.40 * smoothstep(0.30, 0.72, mix(0.5, comb, fine9) * 0.55 + thick * 0.45)) * exp(-pow((v + (thick - 0.5) * 0.3) / 0.44, 2.))) * across;
        { // ślady hamowania: dwa pasy gumy w rozstawie kół, z odciskiem bieżnika, na końcu mocniejsze
          vec2 c = vec2(floor(q.x / 23.), n); float h = nHash(c + 91.3), a = 1. + 9. * nHash(c + 33.1), l = 3. + 8. * nHash(c + 47.9), t = (q.x - c.x * 23. - a) / l, y = v - (nHash(c + 13.7) - 0.5) * 0.9 - (h - 0.8) * 2.2 * t * t;
          if (h > 0.5 && t > 0. && t < 1.02 && abs(y) < 1.1) { float tyre = crk(abs(y) - 0.74, 0.085, pq.y + 0.12 * pq.x) * smoothstep(0., 0.55, t) * smoothstep(1.02, 0.97, t); k *= 1. - 0.62 * tyre * (0.55 + 0.45 * mix(0.5, nVal(vec2(q.x * 1.3, q.y * 60.)), fade(60.))) * (y > 0. ? 1. : 0.35 + 0.65 * nHash(c + 3.3)); } }`],
  ['k *= 1. - worn * (0.10 + 0.22 * mid2 *', 'k *= 1. - worn * (0.12 + 0.34 * mid2 *'],
  ['+ 0.16 * side * (0.6', '+ 0.27 * side * (0.6'],
  ['k *= 1. - 0.42 * worn * step(0.35,', 'k *= 1. - 0.55 * worn * step(0.30,'],
  // Popękana, starsza masa częściej, a obok dużych łat drobne: po studzienkach i dziurach, z inną ziarnistością i zalaną krawędzią.
  ['(rd.z > 0. ? -0.05 : rd.z < -0.5 ? -0.07 : 0.04)', '(rd.z > 0. ? -0.015 : rd.z < -0.5 ? -0.07 : 0.04)'],
  ['float on = step(lane ? 0.70 : 0.84, h), in_', 'float on = step(lane ? 0.62 : 0.84, h), in_'],
  ['{ // plamy oleju: krople', `if (lane) { // małe łaty: 0,4–1,3 m
        vec2 g = vec2(q.x / 8.3, n), c = floor(g); float h = nHash(c + 131.7), a = nHash(c + 57.1), b = nHash(c + 83.3); vec2 d = abs(vec2((fract(g.x) - 0.25 - 0.5 * a) * 8.3, v - (b - 0.5) * lw * 0.55)) - vec2(0.22 + 0.45 * b, 0.20 + 0.34 * a); if (h > 0.80 && max(d.x, d.y) < 0.08 + 2. * px) { float e = max(d.x, d.y) + (nVal(gp * 7.) - 0.5) * 0.05;
        float in_ = 1. - smoothstep(-px, px, e); k *= 1. + in_ * (h > 0.95 ? 0.20 : -0.30) * fade(0.9); k *= 1. + in_ * (nVal(gp * 29.) - 0.5) * 0.5 * fade(29.); k *= 1. - 0.45 * crk(e, 0.018, d.x > d.y ? pq.x : pq.y); }
      }
      if (lane && rd.z - abs(rd.y) < 1.65) { // kurz i piasek zmiecione kołami na skraj jezdni
        float d = rd.z - abs(rd.y), sand = smoothstep(1.15, 0.05, d + (nVal(gp * 1.3) - 0.5) * 0.9) * (0.35 + 0.65 * nVal(vec2(q.x * 0.13, 7.))); sand *= mix(0.5, smoothstep(0.25, 0.75, nVal(gp * 23.) * 0.6 + nVal(gp * 71.) * 0.4), fade(23.));
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.185, 0.165, 0.135), 0.55 * sand);
      }
      { // plamy oleju: krople`],
];
// Rynsztok: pas piachu ciągły zamiast kępek, w nim suche liście i śmieci; z daleka zostaje ich średnia barwa, więc nic nie znika skokiem.
const CALM_GUTTER = [
  ['min(0.05 + 0.50 * smoothstep(0.34, 0.74, heap) * (0.30 + 1.3 * edge), 0.70)', 'min(0.10 + 0.62 * smoothstep(0.26, 0.66, heap) * (0.35 + 1.2 * edge), 0.74)'],
  ['litter(gp, 8.0, 0.62 * smoothstep(0.42, 0.62, heap) * smoothstep(0.62, 0.10, rd.y), lc); diffuseColor.rgb = mix(diffuseColor.rgb, lc / max(k, 0.3), l); l = butt(gp, 3.1, 0.30, lc);',
   'litter(gp, 9.0, 0.80 * smoothstep(0.34, 0.58, heap) * smoothstep(0.70, 0.12, rd.y), lc); diffuseColor.rgb = mix(diffuseColor.rgb, lc * 1.7 / max(k, 0.3), l); float pile = 0.80 * smoothstep(0.34, 0.58, heap) * smoothstep(0.70, 0.12, rd.y); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.24, 0.185, 0.075), 0.45 * pile * (1. - fade(13.))); l = litter(gp + 37., 5.3, 0.6 * pile, lc); diffuseColor.rgb = mix(diffuseColor.rgb, lc * 1.5 / max(k, 0.3), l); l = butt(gp, 3.1, 0.42, lc);'],
];
// Torowisko: beton szary i przybrudzony, każda płyta inna; przy szynie rdza i smar, środkiem toru ciemny pas z kapiącego oleju, od spoin zacieki.
const CALM_TRACK = [
  ['k *= 1. + (nHash(id + 3.) - 0.5) * 0.24 * fade(0.5);', 'diffuseColor.rgb *= vec3(0.80, 0.815, 0.83); k *= 1. + (nHash(id + 3.) - 0.5) * 0.34 * fade(0.5);'],
  ['.x, 0.60 * texOn()); matWide(k, 2, 0.9, 1.);', '.x, 0.95 * texOn()); matWide(k, 2, 1., 1.2);'],
  ['float near = smoothstep(0.26, 0.05, abs(v - 0.7175)); diffuseColor.rgb *= mix(vec3(1.), vec3(0.66, 0.58, 0.51), near * (0.55 + 0.45 * nVal(gp * 1.7))); k *= 1. - 0.16 * smoothstep(0.5, 0.0, v) * nFbm(gp * vec2(1.1));',
   `float away = abs(v - 0.7175), smear = nVal(vec2(rd.x * 0.45, rd.y * 11.)) * 0.55 + nVal(vec2(rd.x * 2.3, rd.y * 5.)) * 0.45, reach = 0.10 + 0.34 * nVal(vec2(rd.x * 0.33, sign(rd.y) * 5. + side * 3.)) * (0.5 + smear);
    float rust = smoothstep(reach, reach * 0.25, away) * (0.55 + 0.45 * smear), oil = exp(-pow(rd.y / 0.36, 2.)) * smoothstep(0.25, 0.75, nVal(vec2(rd.x * 0.12, 3.)) * 0.5 + smear * 0.5);
    diffuseColor.rgb *= mix(vec3(1.), vec3(0.46, 0.345, 0.27), rust); k *= 1. - 0.42 * oil; k *= 1. - 0.30 * smoothstep(0.075, 0.06, away) * step(0.05, away);
    k *= 1. - 0.30 * smoothstep(0.30, 0.02, jt) * smoothstep(0.35, 0.75, nVal(vec2(rd.y * 6., id.x * 3.7)) ) * fade(3.); k *= 1. - 0.35 * smoothstep(1.02, 1.33, v) * smoothstep(0.30, 0.70, nVal(vec2(rd.x * 0.6, sign(rd.y) * 9.)) * 0.6 + nVal(gp * 5.) * 0.4);`],
  ['k *= 1. - 0.5 * max(joint, edge) * fade(1.5);', 'k *= 1. - 0.62 * max(joint, edge) * fade(1.5);'],
];
const PAVING = calm(`
  void paving(inout vec3 col, inout float k){
    vec2 q = ${CITY} * gp, size = vec2(0.50), c; float shift = 0., vary = 0.17, lines = 0.40; vec3 tone = vec3(0.90, 0.915, 0.93);
    ${zamek ? 'if (true) { size = vec2(0.60, 0.40); shift = 0.5; vary = 0.26; tone = vec3(0.93, 0.91, 0.87); } else' : PLAC_PR_PAVING} if (distance(gp, vec2(-535., -165.)) < 95.) { size = vec2(0.20, 0.10); shift = 0.5; vary = 0.30; lines = 0.42; tone = vec3(0.80, 0.80, 0.81); }
    else if (q.y > 265.) { shift = 0.5; tone = vec3(1.0, 0.965, 0.91); }
    else if (q.y < -262. || q.x > 235. && q.x < 312. || q.x < -396. && q.x > -470.) { size = vec2(0.90, 0.60); shift = 0.5; vary = 0.22; tone = vec3(0.86, 0.86, 0.865); }
    else if (q.x > 361.6 && q.x < 476. && q.y > -9.6 && q.y < 24.6) { // Złota: gładki beton o miękkiej linii, główny ciąg z podłużnych płyt, po bokach drobna szorstka płytka
      float b = abs(q.y + 0.9 + 0.7 * sin(q.x * 0.105)), m = abs(q.y - 14.75);
      if (b < 2.35) { size = vec2(3.60, 4.80); q.y += 2.4; vary = 0.10; tone = vec3(1.10, 1.08, 1.03); } else if (m < 2.85) { size = vec2(0.40, 1.20); shift = 0.; vary = 0.20; lines = 0.34; tone = vec3(1.06, 1.05, 1.02); } else { size = vec2(0.30, 0.20); shift = 0.5; vary = 0.24; tone = vec3(0.93, 0.92, 0.90); } }
    else if (q.x > 343.8 && q.x < 362.6 && q.y > -108. && q.y < 236. || q.x > 362. && q.x < 384. && q.y > 96. && q.y < 192.) { size = vec2(1.20, 0.60); shift = 0.; vary = 0.20; lines = 0.46; tone = vec3(0.86, 0.87, 0.89); } // Pasaż Wiecha: duże płyty jasnego granitu z ciągłą fugą wzdłuż pasażu
    else if (q.x > 311. && q.x < 380.) { size = vec2(0.60); tone = vec3(0.98, 0.98, 0.97); }
    q /= size; q.x += shift * mod(floor(q.y), 2.); c = floor(q); vec2 m0 = q * size, f = (0.5 - abs(fract(q) - 0.5)) * size;
    float w = max(gpw, 1e-4), near = fade(1.1 / size.y), h = nHash(c), old = step(0.955, nHash(c + 37.)) * near; // co dwudziesta płyta wymieniona, więc jaśniejsza
    col *= tone * mix(vec3(0.985, 1., 1.02), vec3(1.02, 1., 0.975), h); k *= 1. + ((h - 0.5) * vary + 0.13 * old) * near;
    if (size.x > 0.85) { float o = nHash(c + 71.3); k *= 1. + near * (o > 0.92 ? 0.34 : o > 0.84 ? 0.16 : o < 0.07 ? -0.40 : o < 0.15 ? -0.20 : 0.); } // płyty z innej dostawy, wymienione i zabrudzone olejem
    // Fuga ma nierówną szerokość i miejscami porasta mchem, a brud z niej wychodzi na brzegi płyt; co kilkudziesiąta płyta jest pęknięta.
    float grit = nVal(gp * 5.3), e = min(f.x, f.y), gap = 0.003 + 0.005 * grit, line = near * (1. - smoothstep(gap, gap + w, e)), halo = near * (1. - smoothstep(0., 0.030 + 0.060 * grit, e)) * grit;
    k *= (1. - lines * (0.75 + 0.6 * grit) * line) * (1. - 0.20 * halo); col *= mix(vec3(1.), vec3(0.93, 1., 0.80), min(1., line + 0.5 * halo) * smoothstep(0.55, 0.80, grit));
    if (h > (size.x > 0.85 ? 0.91 : 0.972) && near > 0.) { vec2 g = m0 - (c + 0.5) * size; float a = h * 900., x = dot(g, vec2(cos(a), sin(a))) + (nVal(gp * 11.) - 0.5) * 0.06 + (nVal(gp * 43.) - 0.5) * 0.012; float r = dot(g, vec2(-sin(a), cos(a))) + (nVal(gp * 9. + 5.) - 0.5) * 0.09; k *= 1. - 0.60 * near * max(crk(x, 0.0055, w), step(0., x) * crk(r, 0.0045, w)); k *= 1. - 0.10 * near * step(0., x) * step(0., r); }
    matCell(k, size.x > 0.85 ? 1 : 2, m0, c, 0.9, 1.); gSlope += (vec2(h, nHash(c + 5.)) - 0.5) * 0.030 * near * texOn();
    { float d = nFbm(gp * 0.8 + 5.); k *= 0.84 + 0.32 * nFbm(gp * 0.16); k *= 1. - 0.32 * smoothstep(0.50, 0.72, d); k *= 1. - 0.16 * smoothstep(0.55, 0.75, nVal(gp * 3.1 + 17.)) * fade(3.1); kGloss *= 1.25 - 0.7 * d; } k *= 1. + (nHash(floor(gp * 90.)) - 0.5) * 0.07 * fade(140.);
    { vec2 g = gp * 4., e = floor(g); k *= 1. - 0.30 * step(0.91, nHash(e)) * (1. - smoothstep(0.05, 0.09, length(fract(g) - 0.5))) * fade(16.); } // zaschnięte gumy
    if (uTexIn > 0. && uTex > 0.) k *= mix(1., texWide(11, gp * 2.7 + 9., gdx * 2.7, gdy * 2.7).x, 0.70 * texOn()); // zacieki i plamy: to samo zdjęcie co na jezdni, w mniejszej skali
    { vec3 lc; float l = litter(gp, 2.3, 0.075 * smoothstep(0.35, 0.65, nFbm(gp * 0.21 + 70.)), lc); col = mix(col * k, lc, l); k = 1.; }
  }`, CALM_SLABS);
const SLAB = 'paving(diffuseColor.rgb, k);';
// Opaska z drobnej kostki granitowej między krawężnikiem a płytami. rd = [wzdłuż, w poprzek].
const BAND = 'vec2 b = bond(rd.xy, vec2(0.105, 0.1125), 0.014, 7.); diffuseColor.rgb *= vec3(0.66, 0.665, 0.68) * warm(b.x * 0.8); k *= (1. + b.x * 0.36) * (1. - 0.42 * b.y) * (0.86 + 0.28 * nFbm(gp * 0.4)); matWide(k, 1, 0.8, 1.);';
const SETT = zamek ? 'starowka(diffuseColor.rgb, k);' : `
    vec2 q = ${CITY} * gp; vec2 b = bond(q, vec2(0.21, 0.12), 0.010, 6.);
    k *= 1. + b.x * 0.42; diffuseColor.rgb *= warm(b.x * 1.3); k *= 1. - 0.45 * b.y; matCell(k, 1, q, floor(q / vec2(0.21, 0.12)), 0.8, 1.);
    k *= 0.86 + 0.28 * nFbm(gp * 0.12); k *= 0.93 + 0.14 * nVal(gp * 1.7); k *= 1. + (nHash(floor(gp * 80.)) - 0.5) * 0.12 * fade(80.);`;
const SMUGI = zamek ? 9 : 3; // mapa lamp okolic Zamku jest gęstsza, więc trzy próbki rozpadałyby się na osobne plamy
// Tło miasta: te same płyty co chodnik (ścieżki łączą się z nim bez szwu), a przy Pałacu pola granitu w ramach z kostki.
const BASE = zamek ? `if (gp.x > -300. && gp.x < 66. && gp.y > -470. && gp.y < 45. && !(gp.x > 40. && gp.y > -150. && gp.y < -10.)) { starowka(diffuseColor.rgb, k); } else { ${SLAB} }` : `
    float court = ${zamek ? '0.' : '1. - smoothstep(215., 235., distance(gp, vec2(40., 10.)))'}; vec3 tint0 = diffuseColor.rgb, walk = vec3(0.); float k0 = k;
    if (court < 1.) { ${SLAB} walk = diffuseColor.rgb * k; diffuseColor.rgb = tint0; k = k0; }
    if (court > 0.) {
    vec2 q = ${CITY} * gp, cell = vec2(3.2, 2.5), m = mod(q, cell); float w = max(gpw, 1e-4);
    float band = 1. - smoothstep(-w, w, min(m.x, m.y) - 0.42); band = mix(0.27, band, fade(0.55));
    vec2 slab = bond(m - 0.42, vec2(1.39, 1.04), 0.012, 1.6), set = bond(q, vec2(0.10, 0.10), 0.014, 9.);
    vec2 part = floor((m - 0.42) / vec2(1.39, 1.04)) + floor(q / cell) * 2.; float lot = nHash(floor(part / vec2(3., 3.)) + 19.), fresh = step(0.94, nHash(part + 7.)); // partie płyt z różnych dostaw i pojedyncze wymienione
    vec3 a = vec3(0.70, 0.70, 0.705) * mix(vec3(0.975, 1., 1.03), vec3(1.035, 1., 0.96), nHash(part + 3.)) * (1. + slab.x * 0.34 + (lot - 0.5) * 0.26 * fade(0.3) + 0.24 * fresh * fade(0.8)) * (1. - 0.4 * slab.y), c = vec3(1.12, 1.09, 1.03) * (1. + set.x * 0.30) * (1. - 0.42 * set.y);
    diffuseColor.rgb *= mix(a, c, band); matCell(k, 1, q, floor(q / cell), 0.9, 1.);
    k *= 0.89 + 0.22 * nFbm(gp * 0.13); k *= 1. + (nHash(floor(gp * 80.)) - 0.5) * 0.11 * fade(80.); k *= 1. - 0.24 * smoothstep(0.54, 0.76, nFbm(gp * 0.8 + 5.)); if (uTexIn > 0. && uTex > 0.) k *= mix(1., texWide(11, gp * 1.9 + 4., gdx * 1.9, gdy * 1.9).x, 0.35 * texOn()); }
    diffuseColor.rgb = mix(walk, diffuseColor.rgb * k, court); k = 1.;`;
// Kamień: obrzeża, opornik. rd.x = metry wzdłuż.
const EDGE = `float j = abs(fract(rd.x) - 0.5) * 2., w = max(gpw, 1e-4); k *= 1. + (nHash(vec2(floor(rd.x), 3.)) - 0.5) * 0.20 * fade(1.); k *= 1. - 0.5 * smoothstep(0.988 - w * 2., 0.992, j) * fade(3.); k *= 0.90 + 0.20 * nFbm(gp * 0.9); matWide(k, 1, 0.9, 1.);`;
// Peron: rd = [wzdłuż, odległość od krawędzi przy torze, druga krawędź, 6]. Ciemny opornik, jasne płyty, żółty pas z wypustkami, dalej granit.
const PLATFORM = `float w = max(gpw, 1e-4), d = min(rd.y, rd.z); vec2 q = vec2(rd.x, d);
      if (d < 0.16) { diffuseColor.rgb *= vec3(0.36, 0.36, 0.37); k *= 1. - 0.5 * smoothstep(0.985 - w * 2., 0.99, abs(fract(rd.x) - 0.5) * 2.) * fade(3.); }
      else if (d < 0.66) { vec2 b = bond(q - vec2(0., 0.16), vec2(0.50, 0.50), 0.010, 2.4); k *= (1.16 + b.x * 0.10) * (1. - 0.4 * b.y); }
      else if (d < 1.06) { vec2 f = (fract((q - vec2(0., 0.66)) / 0.0667) - 0.5) * 2.; float dome = 1. - smoothstep(0.62, 0.72, length(f)), lit = dot(f, vec2(-0.5, -0.62)), j = (0.5 - abs(fract(rd.x / 0.4) - 0.5)) * 0.4;
        diffuseColor.rgb = vec3(0.60, 0.335, 0.045) * (0.90 + 0.20 * nHash(vec2(floor(rd.x / 0.4), 7.))) * (0.80 + 0.35 * nFbm(gp * 1.1)) * mix(1., mix(0.86, 1.06 + 0.42 * lit, dome), fade(17.)) * (1. - 0.4 * (1. - smoothstep(0.003, 0.003 + w, j)) * fade(4.)); }
      else { vec2 b = bond(q - vec2(0., 1.06), vec2(0.80, 0.40), 0.008, 2.2); k *= (1. + b.x * 0.16) * (1. - 0.42 * b.y); diffuseColor.rgb *= warm(b.x * 0.7); }
      matWide(k, 1, 0.8, 1.); k *= 0.90 + 0.20 * nFbm(gp * 0.5); k *= 1. + (nVal(gp * 120.) - 0.5) * 0.18 * fade(90.); k *= 1. - 0.24 * step(0.95, nHash(floor(gp * 5.))) * (1. - smoothstep(0.10, 0.16, length(fract(gp * 5.) - 0.5))) * fade(20.);`;
const GRASS = `
    if (diffuseColor.g > diffuseColor.r * 1.15) {
      float wild = grassWild(gp); diffuseColor.rgb *= grassTone(gp, wild);
      vec2 q = ${CITY} * gp; k *= 1. + 0.05 * smoothstep(-0.3, 0.3, sin(q.x * 3.6)) * (1. - wild) * fade(0.9); // pasy koszenia
      float plain = 1. - 0.65 * texOn(), blade = nVal(gp * vec2(46., 37.)), fine = nVal(gp * 11.); k *= 1. + (fine - 0.5) * 0.42 * plain * fade(11.); k *= 1. + (blade - 0.5) * 0.85 * plain * fade(42.); // z teksturą źdźbła rysuje zdjęcie, a szum tylko je rozmywał
      vec2 c = floor(gp * 3.3), f = fract(gp * 3.3) - 0.5 - (vec2(nHash(c + 5.), nHash(c + 9.)) - 0.5) * 0.7; float dot_ = 1. - smoothstep(0.026, 0.05, length(f)); // stokrotki i mlecze
      float bloom = step(0.80, nHash(c)) * smoothstep(0.50, 0.66, nFbm(gp * 0.12 + 50.)) * dot_ * fade(14.);
      diffuseColor.rgb = mix(diffuseColor.rgb, nHash(c + 2.) > 0.3 ? vec3(0.80, 0.80, 0.74) : vec3(0.78, 0.60, 0.06), bloom);
      if (uTexIn > 0. && uTex > 0. && gpw < 0.30) { vec4 t = texWide(6, gp, gdx, gdy); float g = (1. - smoothstep(0.15, 0.30, gpw)); mat(k, vec4(mix(t.x, t.x * t.x * 0.92, 0.6 * (1. - smoothstep(0.006, 0.025, gpw))), t.yzw), mix(1., 0.6, smoothstep(0.008, 0.05, gpw)) * g, 1.1); diffuseColor.rgb *= mix(vec3(1.), mix(vec3(1.16, 0.98, 0.86), vec3(0.93, 1.03, 0.94), t.w), 0.8 * g * texOn()); }
    } else { matWide(k, 7, 1., 1.2); k *= 0.88 + 0.24 * nFbm(gp * 0.6); k *= 1. + (nHash(floor(gp * 60.)) - 0.5) * 0.2 * fade(60.); }`;
const PATTERN = {
  asphalt: calm(`
    float worn = clamp(vColor.b / max(vColor.r, 1e-3) - 1., 0., 1.); if (worn > 0.) diffuseColor.b = diffuseColor.r * 0.965; // zużycie przed światłami (roadRibbon w ground.js)
    if (diffuseColor.r < diffuseColor.b * 1.6) diffuseColor.rgb *= rd.w < -0.5 ? vec3(0.61, 0.66, 0.72) : vec3(0.775, 0.825, 0.905); // bez czerwonych dróg rowerowych. // Marszałkowska na zdjęciu z 2024 r.: chłodna, ciemna szarość (92, 100, 105); barwa wierzchołka musi zostać ciepła, bo niesie zużycie
    float big = nFbm(gp * 0.09), mid = nFbm(gp * 0.7);
    k *= 0.88 + 0.24 * big; k *= 0.94 + 0.12 * mid;
    k *= 1. + (nVal(gp * 150.) - 0.5) * 0.24 * fade(150.) + (nVal(gp * 61.) - 0.5) * 0.15 * fade(90.) + (nVal(gp * 17.) - 0.5) * 0.24 * fade(17.) + (nVal(gp * 6.7) - 0.5) * 0.15 * fade(6.7) + (nVal(gp * 2.4) - 0.5) * 0.10 * fade(2.4); // grube ziarno i plamki widoczne z wysokości oczu
    diffuseColor.rgb *= warm(big - 0.6); 
    if (uTexIn > 0. && uTex > 0.) { float t = texWide(11, gp, gdx, gdy).x; k *= mix(1., t, (rd.z > 0. ? 0.75 : 1.) * texOn()); } // zdjęcie z góry, bok 30 m: ślady opon, plamy i pęknięcia; mipmapy same je wygładzają z daleka
    { // starsza masa: grubsze kruszywo i prawdziwe spękania, płatami; na parkingach i alejkach częściej niż na jezdni
      float old = smoothstep(0.50, 0.54, nVal(gp * 0.043 + 3.) * 0.75 + nVal(gp * 0.19) * 0.25 + (rd.z > 0. ? -0.05 : rd.z < -0.5 ? -0.07 : 0.04)); if (old < 1.) matWide(k, 0, 1.2 * (1. - old), 1.25 * (1. - old)); if (old > 0.) { matWide(k, 10, mix(0.88, 0.6, smoothstep(0.008, 0.04, gpw)) * old, 1.3 * old); k *= 1. + 0.07 * old; } }
    if (rd.w < -0.5) { // droga rowerowa: szczelina przy obrzeżu, a wzdłuż niej piach i liście
      float d = -rd.w - abs(rd.y) + (nVal(gp * 9.) - 0.5) * 0.012, w = max(gpw, 1e-4), dirt = smoothstep(0.34, 0.02, d) * smoothstep(0.30, 0.65, nFbm(gp * vec2(1.7) + 5.));
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.150, 0.130, 0.100), 0.55 * dirt * fade(2.)); k *= 1. - 0.62 * (1. - smoothstep(0.014, 0.022 + w, d)) * fade(7.);
    }
    // rd: metry wzdłuż ulicy, w poprzek od osi, pół szerokości (0 = parking, −1 = sama faktura), szerokość pasa.
    if (rd.z > -0.5) {
      bool lane = rd.z > 0.; float lw = lane ? rd.w : 2.6; vec2 q = lane ? vec2(rd.x, rd.y + rd.z) : ${CITY} * gp + 700.;
      float n = floor(q.y / lw), v = (fract(q.y / lw) - 0.5) * lw, near = fade(7.), px = max(gpw, 1e-4); vec2 pq = lane ? fwidth(rd.xy) : fwidth(q);
      if (lane) { // koleiny wygładzone kołami i ciemniejszy środek pasa
        float rut = exp(-pow((abs(v) - 0.80) / 0.27, 2.)), mid2 = exp(-pow(v / 0.42, 2.)); float run = nVal(vec2(q.x * 0.055, n * 5.3)); float across = 1. - smoothstep(0.35, 1.1, fwidth(rd.y)); k *= 1. + (0.24 * rut * (0.45 + run) - 0.31 * mid2 * (0.45 + 1.0 * nVal(vec2(q.x * 0.11, n * 9.1 + 4.)))) * across; /* zanikanie według szerokości piksela w poprzek ulicy: wzdłuż wzór zmienia się wolno */ k *= 1. + (nHash(vec2(floor(q.x / 83. + n * 0.37), n + 31.)) - 0.5) * 0.22 * across;
        if (worn > 0.) { // koleiny z polerowanego kruszywa, smuga oleju środkiem pasa i krople tam, gdzie auta stoją w kolejce
          float side = exp(-pow((abs(v) - 0.80) / 0.13, 2.)); k *= 1. - worn * (0.10 + 0.22 * mid2 * (0.55 + 0.9 * nVal(vec2(q.x * 0.35, n * 7.))) + 0.16 * side * (0.6 + 0.8 * nVal(vec2(q.x * 0.9, n * 3. + v)))) * fade(0.5);
          vec2 g = vec2(q.x / 0.8, n), c = floor(g), f = vec2(fract(g.x) * 0.8 - 0.4, v) - (vec2(nHash(c + 71.), nHash(c + 73.)) - 0.5) * vec2(0.4, 0.8); float r = 0.03 + 0.13 * nHash(c + 77.) * nHash(c + 79.) * 2.; k *= 1. - 0.42 * worn * step(0.35, nHash(c + 75.)) * (1. - smoothstep(0.55, 1.05, length(f) / r + (nVal(gp * 21.) - 0.5) * 0.6)) * fade(4.);
        }
      }
      { // łaty po wykopach: prostokąty równoległe do krawężnika, obwiedzione zalewą
        vec2 c = vec2(floor(q.x / 21.), n); float h = nHash(c + 3.7), a = nHash(c + 11.3), b = nHash(c + 23.9);
        vec2 d = abs(vec2(q.x - (c.x + 0.3 + 0.4 * a) * 21., v - (b - 0.5) * 0.7)) - vec2(0.7 + 2.6 * b * b, lw * (0.20 + 0.20 * a)); float e = max(d.x, d.y);
        float on = step(lane ? 0.70 : 0.84, h), in_ = on * (1. - smoothstep(-px, px, e)); k *= 1. + in_ * (h > 0.90 ? 0.16 : -0.26) * fade(0.25);
        k *= 1. - 0.50 * on * crk(e, 0.020, d.x > d.y ? pq.x : pq.y);
      }
      if (lane) {
        // Szew technologiczny na styku pasów układania masy: prosty, miejscami zalany.
        float w = q.y - lw * floor(q.y / lw + 0.5) - 0.17 - (nVal(vec2(q.x * 0.7, n)) - 0.5) * 0.025, on = step(0.30, nHash(vec2(floor(q.x / 37.), n + 2.)));
        k *= 1. - on * (0.40 * crk(w, 0.008, pq.y) + 0.26 * crk(w, 0.040, pq.y) * step(0.45, nHash(vec2(floor(q.x / 11.), n))));
      }
      { // spękanie poprzeczne zalane masą bitumiczną: jedna linia przez pas albo całą jezdnię
        float c = floor(q.x / 16.), h = nHash(vec2(c, 5.1)), l = nHash(vec2(c, 17.7)); float x = q.x - (c + 0.2 + 0.6 * l) * 16. - (nVal(vec2(q.y * 0.55, c * 5.3)) - 0.5) * 0.42 - (nVal(vec2(q.y * 4.5, c * 3.1)) - 0.5) * 0.05;
        float on = step(0.56, h) * (l < 0.4 || n == floor(l * 9.) - 3. ? 1. : 0.); k *= 1. - 0.58 * on * crk(x, 0.012 + 0.016 * nVal(q * 5.), pq.x);
      }
      { // pęknięcie wzdłuż ulicy zalane smołą: długa, kręta linia z odnogą
        vec2 c = vec2(floor(q.x / 27.), n); float h = nHash(c + 51.7), t = q.x - c.x * 27., a = 1. + 9. * nHash(c + 7.9), b = a + 7. + 10. * nHash(c + 63.1);
        float y = v - (nHash(c + 17.3) - 0.5) * lw * 0.62 - (nVal(vec2(q.x * 0.31, h * 90.)) - 0.5) * 0.95 - (nVal(vec2(q.x * 1.9, h * 50.)) - 0.5) * 0.20 - (nVal(vec2(q.x * 7., h * 30.)) - 0.5) * 0.04;
        float on = step(0.42, h) * smoothstep(a, a + 0.5, t) * smoothstep(b, b - 0.5, t), tar = on * crk(y, 0.009 + 0.017 * nVal(vec2(q.x * 2.3, h * 70.)), pq.y + 0.25 * pq.x); // piksel wzdłuż ulicy też się liczy, bo linia biegnie skosem
        float m = t - mix(a, b, 0.55) - (y - 0.2) * 0.8 - (nVal(vec2(v * 3.1, h * 40.)) - 0.5) * 0.35; tar = max(tar, on * step(0.62, h) * step(0., y) * smoothstep(1.3, 0.9, y) * crk(m, 0.014, pq.x + 0.8 * pq.y)); k *= 1. - 0.62 * tar; kGloss *= 1. + 0.5 * tar;
      }
      { // plamy oleju: krople w środku pasa, większe na miejscach postoju
        vec2 g = lane ? vec2(q.x / 1.9, n) : q / 2.6, c = floor(g), f = lane ? vec2(fract(g.x) * 1.9, v) : (fract(g) - 0.5) * 2.6; float h = nHash(c + 41.3), r = 0.05 + 0.20 * nHash(c + 5.5);
        vec2 o = f - (lane ? vec2(0.95, 0.) : vec2(0.)) - (vec2(nHash(c + 1.1), nHash(c + 2.2)) - 0.5) * 0.7; float e = length(o) / r + (nVal(gp * 13.) - 0.5) * 0.7;
        k *= 1. - 0.34 * step(lane ? 0.84 : 0.74, h) * (1. - smoothstep(0.1, 1.15, e)) * fade(3.);
      }
    }`, CALM_ASPHALT),
  // Chodniki: układ i kolor płyt zależą od ulicy (PAVING).
  slab: SLAB,
  // Ścieżki: 0 jak tło, 1 płyty (przez trawnik), 5 obrzeże.
  walk: `if (rd.w > 4.5) { ${EDGE} } else if (rd.w > 0.5) { ${SLAB} } else { ${BASE} }`,
  // Place: prostokątna kostka granitowa 21 × 12 cm o mocno zróżnicowanych odcieniach.
  sett: SETT,
  base: BASE,
  grass: GRASS,
  soil: `float leafy = 1. - fade(2.2); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.115, 0.150, 0.055), leafy * 0.85); // z daleka widać rośliny, nie ziemię
    k *= 0.75 + 0.5 * nFbm(gp * 1.3); k *= 1. + (nVal(gp * 24.) - 0.5) * 0.9 * fade(24.); matWide(k, 7, 0.9, 1.);`,
  stone: `matWide(k, 1, 0.9, 1.); k *= 0.90 + 0.2 * nFbm(gp * 0.5); k *= 1. + (nVal(gp * 90.) - 0.5) * 0.24 * fade(90.);`,
  // Ściek przy krawężniku z dwóch rzędów kostki i ciemna spoina; zbierają się w nim piach i liście.
  // rd = [wzdłuż, odległość od kamienia, −1, 0 ściek z kostki, 1 piach wychodzący na asfalt]. Brud zbiera się przy samym kamieniu, kępami.
  gutter: calm(`float heap = nFbm(vec2(gp * 0.55 + 21.)), edge = nVal(gp * 6.3) * 0.6 + nVal(gp * 21.) * 0.4, reach = min(0.05 + 0.50 * smoothstep(0.34, 0.74, heap) * (0.30 + 1.3 * edge), 0.70), dirt = smoothstep(0.04, -0.16, rd.y - reach); vec3 lc;
    if (rd.w > 0.5 && dirt < 0.15 + 0.75 * mix(0.5, nVal(gp * 60.), fade(90.))) discard;
    vec2 b = bond(gp, vec2(0.14, 0.14), 0.016, 7.); if (rd.w < 0.5) { k *= (1. + b.x * 0.35) * (1. - 0.4 * b.y) * (0.76 + 0.30 * nFbm(gp * 0.7)); k *= 1. - 0.35 * smoothstep(0.10, 0., rd.y); } else { diffuseColor.rgb = vec3(0.100, 0.096, 0.088); }
    { vec3 soil = mix(vec3(0.070, 0.061, 0.049), vec3(0.200, 0.172, 0.130), smoothstep(0.35, 0.70, nVal(gp * 4.1 + 9.) * 0.7 + 0.3 * edge)); soil *= 1. + (nVal(gp * 90.) - 0.5) * 0.5 * fade(120.) + (nVal(gp * 31.) - 0.5) * 0.5 * fade(31.); diffuseColor.rgb = mix(diffuseColor.rgb, soil, dirt * (rd.w > 0.5 ? 0.70 : 0.72 - 0.35 * b.y)); }
    { float l = litter(gp, 8.0, 0.62 * smoothstep(0.42, 0.62, heap) * smoothstep(0.62, 0.10, rd.y), lc); diffuseColor.rgb = mix(diffuseColor.rgb, lc / max(k, 0.3), l); l = butt(gp, 3.1, 0.30, lc); diffuseColor.rgb = mix(diffuseColor.rgb, lc / max(k, 0.3), l); }`, CALM_GUTTER),
  // Torowisko: płyty betonowe (wąskie po bokach, szerokie między szynami), zalewane spoiny, rdza i brud przy szynach.
  track: calm(`if (rd.w > 1.5) { // torowisko zielone: rozchodnik między betonowymi obrzeżami, przy szynach wkładki
      float v = abs(rd.y), w = max(gpw, 1e-4), rail = 1. - smoothstep(0.13, 0.13 + w, abs(v - 0.7175)), rim = smoothstep(rd.z - 0.10 - w, rd.z - 0.10, v), big = nFbm(gp * 0.35), fine = nVal(gp * 13.), leaf = nVal(gp * 47.);
      diffuseColor.rgb = mix(diffuseColor.rgb * mix(0.72, 1.25, big), vec3(0.20, 0.105, 0.055), smoothstep(0.52, 0.78, nFbm(gp * 0.9 + 9.)) * 0.5) * (1. + (fine - 0.5) * 0.6 * fade(13.)) * (1. + (leaf - 0.5) * 0.9 * fade(42.)); matWide(k, 6, 0.75, 0.8);
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.055, 0.054, 0.052), rail); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.30, 0.29, 0.27) * (0.85 + 0.3 * fine), rim); } else { float v = abs(rd.y), w = max(gpw, 1e-4), side = step(0.7175, v), len = 3.0 - 1.5 * side, s = rd.x / len + side * step(0., rd.y) * 0.5; vec2 id = vec2(floor(s), side * (1. + step(0., rd.y)));
    float jt = (0.5 - abs(fract(s) - 0.5)) * len, joint = 1. - smoothstep(0.008, 0.008 + w * 1.5, jt), edge = 1. - smoothstep(0.012, 0.012 + w * 1.5, abs(v - 1.335));
    k *= 1. + (nHash(id + 3.) - 0.5) * 0.24 * fade(0.5); k *= 0.88 + 0.24 * nFbm(gp * 0.8); k *= 1. + (nVal(gp * 70.) - 0.5) * 0.22 * fade(70.); k *= 1. - 0.5 * max(joint, edge) * fade(1.5); if (uTexIn > 0. && uTex > 0.) k *= mix(1., texWide(11, gp * 2.1 + 3., gdx * 2.1, gdy * 2.1).x, 0.60 * texOn()); matWide(k, 2, 0.9, 1.);
    float near = smoothstep(0.26, 0.05, abs(v - 0.7175)); diffuseColor.rgb *= mix(vec3(1.), vec3(0.66, 0.58, 0.51), near * (0.55 + 0.45 * nVal(gp * 1.7))); k *= 1. - 0.16 * smoothstep(0.5, 0.0, v) * nFbm(gp * vec2(1.1));
    vec2 lift = vec2(abs(jt - 0.35), abs(v - 0.42)); k *= 1. - 0.6 * (1. - side) * (1. - smoothstep(0.022, 0.03, length(lift))) * fade(14.); }`, CALM_TRACK),
  // Szyna rowkowa: masa zalewowa, wytarta główka, rowek po stronie środka toru. rd.w = strona.
  rail: `float v = -rd.y * sign(rd.w), w = max(gpw, 1e-4) * 0.7; float head = smoothstep(-0.040 - w, -0.040 + w, v) * smoothstep(0.022 + w, 0.022 - w, v), groove = smoothstep(0.022 - w, 0.022 + w, v) * smoothstep(0.052 + w, 0.052 - w, v), lip = smoothstep(0.052 - w, 0.052 + w, v) * smoothstep(0.066 + w, 0.066 - w, v);
    kGloss = head; diffuseColor.rgb = vec3(0.045, 0.044, 0.043) + head * vec3(0.40, 0.405, 0.41) * (0.85 + 0.3 * nVal(vec2(rd.x * 0.7, 4.))) + lip * vec3(0.17, 0.15, 0.13) - groove * 0.03;`,
  // Krawężnik i pas za nim: rd.w wybiera nawierzchnię chodnika (jak GROUND w streetscape.js), 5 to kamień.
  kerb: `vec2 kp = gp + vec2(0.11, -0.09) * rd.y, kx = dFdx(kp), ky = dFdy(kp); // na boku kamienia faktura idzie też w górę, inaczej zostają pionowe smugi
    if (rd.w > 6.5) { ${BAND} } else if (rd.w > 5.5) { ${PLATFORM} } else if (rd.w > 4.5) {
      float j = abs(fract(rd.x) - 0.5) * 2., w = max(gpw, 1e-4); k *= 1. + (nHash(vec2(floor(rd.x), 3.)) - 0.5) * 0.20 * fade(1.); k *= 1. - 0.5 * smoothstep(0.988 - w * 2., 0.992, j) * fade(3.);
      k *= 1. + (nVal(kp * 120.) - 0.5) * 0.30 * fade(90.); k *= 0.90 + 0.20 * nFbm(gp * 0.9); k *= 1. + (nHash(vec2(floor(rd.x), 11.)) - 0.5) * 0.18 * fade(1.); k *= rd.y < 0.5 ? (0.68 - 0.42 * smoothstep(0.34, 0., rd.y)) * (1. - 0.40 * smoothstep(0.52, 0.70, nVal(vec2(rd.x * 1.7, rd.y * 5.)))) : 1.10 - 0.16 * smoothstep(0.55, 0.8, nVal(gp * 2.7)); // u dołu ślady opon i brud
      if (uTexIn > 0. && uTex > 0. && gpw < 0.30) mat(k, texWide(1, kp, kx, ky), 0.8 * (1. - smoothstep(0.15, 0.30, gpw)), 1.);
    } else if (rd.w > 3.5) { k *= 1. + (nVal(gp * 110.) - 0.5) * 0.34 * fade(110.); }
    else if (rd.w > 2.5) { ${GRASS} } else if (rd.w > 1.5) { ${SETT} } else if (rd.w > 0.5) { ${SLAB} } else { ${BASE} }`,
  // Żeliwo i pasy dotykowe: rd = położenie w elemencie (m), rodzaj (COVER; 4 pas dotykowy), los.
  iron: `
    float w = max(gpw, 1e-4), near = fade(14.); vec2 q = rd.xy; vec3 iron = vec3(0.135, 0.125, 0.118) * (0.8 + 0.5 * nVal(gp * 9.));
    #define LN(d, h) (1. - smoothstep(h, h + w, abs(d)))
    if (rd.z > 8.5) { // ścieżka prowadząca: płyty 30 cm z ośmioma podłużnymi prążkami na 60 cm
      float r = abs(fract(q.y / 0.075) - 0.5) * 2., up = 1. - smoothstep(0.52, 0.52 + w * 27. + 0.12, r), jo = (0.5 - abs(fract(q.x / 0.30) - 0.5)) * 0.30;
      diffuseColor.rgb = vec3(0.335, 0.318, 0.292) * (0.86 + 0.24 * nHash(floor(vec2(q.x / 0.30, 0.)) + floor(gp * 0.6))) * (0.82 + 0.34 * nFbm(gp * 1.3));
      diffuseColor.rgb *= mix(0.90, mix(0.66, 1.10, up), fade(13.)); diffuseColor.rgb *= 1. - 0.35 * (1. - smoothstep(0.003, 0.003 + w, jo)) * fade(4.);
    }
    else if (rd.z < 0.5) { // kratka ściekowa w żeliwnej ramie
      vec2 e = vec2(0.25, 0.17) - abs(q); float bars = smoothstep(0.30, 0.30 + w * 24., abs(fract(q.x * 20.) - 0.5) * 2.); float mid = LN(q.y, 0.014);
      diffuseColor.rgb = iron * mix(1.25, mix(mix(0.10, 1.35, bars), 1.35, mid), step(0.035, min(e.x, e.y)) * mix(0.6, 1., near));
    } else if (rd.z < 1.5) {
      float r = length(q); vec2 g = fract(mat2(0.707, 0.707, -0.707, 0.707) * q * 19.) - 0.5; float rib = smoothstep(0.30, 0.22, max(abs(g.x), abs(g.y)));
      diffuseColor.rgb = r > 0.325 ? vec3(0.30, 0.295, 0.29) * (0.9 + 0.2 * nVal(gp * 40.)) : iron * mix(1.05, 0.75 + 0.75 * rib, near * step(r, 0.27)) * (1. - 0.75 * LN(r - 0.315, 0.007)) * (1. - 0.4 * LN(r - 0.275, 0.004) * near);
      diffuseColor.rgb *= 1. - 0.7 * near * (1. - smoothstep(0.018, 0.024, length(vec2(abs(q.x) - 0.20, q.y))));
      if (r > 0.37) { if (rd.w < 0.5) discard; // kwadratowa łata asfaltu wokół włazu, obwiedziona smołą (nie na pasach i strzałkach)
        float e = max(abs(q.x), abs(q.y)); vec2 pe = fwidth(q); diffuseColor.rgb = vec3(0.060, 0.062, 0.066) * (0.80 + 0.40 * nFbm(gp * 1.7)); k *= 1. + (nVal(gp * 61.) - 0.5) * 0.30 * fade(61.) + (nVal(gp * 17.) - 0.5) * 0.24 * fade(17.); matWide(k, 0, 1.4, 1.6);
        k *= 1. - 0.55 * max(crk(e - 0.725, 0.022, max(pe.x, pe.y)), crk(r - 0.385, 0.014, max(pe.x, pe.y))); kGloss = 0.25; }
    } else if (rd.z < 2.5) { // studnia teletechniczna: dwie betonowe pokrywy w stalowej ramie
      vec2 e = vec2(0.60, 0.30) - abs(q); float frame = 1. - step(0.022, min(min(e.x, e.y), abs(q.x))); diffuseColor.rgb = mix(vec3(0.36, 0.35, 0.33) * (0.85 + 0.3 * nVal(gp * 26.) * near + 0.15 * nFbm(gp * 2.)), iron * 1.9, frame);
      diffuseColor.rgb *= 1. - 0.6 * near * (1. - smoothstep(0.016, 0.022, length(vec2(abs(abs(q.x) - 0.30) - 0.2, q.y))));
    } else if (rd.z < 3.5) { float r = length(q); if (r > 0.10) discard; diffuseColor.rgb = r > 0.082 ? vec3(0.32) : iron * (1.1 - 0.5 * LN(q.y, 0.006) * near); }
    else if (rd.z > 5.5) { if (abs(abs(q.y) - 0.7175) < 0.085) discard; float bars = smoothstep(0.25, 0.25 + w * 40., abs(fract(q.y * 22.) - 0.5) * 2.), e = min(0.15 - abs(q.x), 1.30 - abs(q.y)); diffuseColor.rgb = iron * mix(1.5, mix(0.12, 1.4, mix(0.6, bars, near)), step(0.03, e)); } // odwodnienie liniowe w poprzek toru
    else if (rd.z > 4.5) { vec2 e = vec2(0.475, 0.31) - abs(q), g = fract(q * 13.) - 0.5; float rib = smoothstep(0.32, 0.2, max(abs(g.x), abs(g.y))); diffuseColor.rgb = iron * mix(1.9, 0.9 + 0.6 * rib * near, step(0.03, min(e.x, e.y))) * (1. - 0.6 * LN(q.x, 0.006) * near); } // skrzynka napędu zwrotnicy
    else { // żółte płyty ostrzegawcze 40 × 40 cm z wypustkami
      vec2 t = q / 0.40, f = (fract(q / 0.0667) - 0.5) * 2.; float d = length(f), dome = 1. - smoothstep(0.62, 0.72, d), lit = dot(f, vec2(-0.5, -0.62)); vec2 c = floor(t + 0.001), jo = (0.5 - abs(fract(t) - 0.5)) * 0.40;
      diffuseColor.rgb = mix(vec3(0.60, 0.335, 0.045), vec3(0.40, 0.355, 0.285), rd.w) * (0.88 + 0.24 * nHash(c + floor(gp * 0.1))) * (0.80 + 0.35 * nFbm(gp * 1.1));
      diffuseColor.rgb *= mix(1., mix(0.86, 1.06 + 0.42 * lit, dome), fade(17.)); diffuseColor.rgb *= 1. - 0.45 * (1. - smoothstep(0.003, 0.003 + w, min(jo.x, jo.y))) * fade(4.);
    }`,
  // Farba: starta do asfaltu płatami i w drobne ubytki, przybrudzona. Z daleka zostaje średnia barwa.
  // rd (tylko zebra i linie zatrzymania) = [0, w poprzek jezdni od osi, pół jezdni, szerokość pasa]: w śladach kół farba jest starta i czarna od gumy.
  paint: `float wide = nFbm(gp * 0.9 + 3.), tr = 0.; if (rd.z > 1.) { float v = abs((fract((rd.y + rd.z) / rd.w) - 0.5) * rd.w); tr = smoothstep(0.50, 0.12, abs(v - 0.80)) * (0.55 + 0.9 * nFbm(gp * 0.55 + 60.)); }
    float t = 0.42 * mix(0.5, nVal(gp * 43.), fade(43.)) + 0.40 * mix(0.5, nVal(gp * 15.), fade(15.)) + 0.55 * wide + 0.13 * tr, soft = 0.05 + 0.16 * (1. - fade(15.)), bare = smoothstep(0.70 - soft, 0.70 + soft, t);
    { vec2 g = gp + (vec2(nVal(gp * 11.), nVal(gp * 11. + 47.)) - 0.5) * 0.10; float a = abs(nVal(g * 5.3 + 7.) - 0.5) / 8., b = abs(nVal(g * 9.7 + 31.) - 0.5) / 15.; bare = max(bare, 0.90 * max(crk(a, 0.0045, gpw), 0.7 * crk(b, 0.0028, gpw)) * smoothstep(0.30, 0.55, wide + 0.15 * tr)); } // siatka pęknięć farby
    if (bare > 0.85 && gpw < 0.03) discard; // farba starta do końca: widać prawdziwą nawierzchnię pod spodem
    k *= 0.86 + 0.16 * wide - 0.16 * nVal(gp * 6.) * fade(6.); k *= 1. - 0.30 * min(tr, 1.); diffuseColor.rgb = mix(diffuseColor.rgb * k, vec3(0.070, 0.073, 0.078) * (0.8 + 0.4 * mix(0.5, nVal(gp * 61.), fade(61.))), bare * 0.92); k = 1.;`,
  water: `diffuseColor.rgb = mix(diffuseColor.rgb, uSkyTop, 0.35 + 0.25 * nFbm(gp * vec2(1.3, 2.1))); k *= 0.92 + 0.16 * nVal(gp * 3.);`,
};

// Połysk: [odbicie nieba pod małym kątem, siła odblasku słońca i lamp, wykładnik, ziarno]. Szorstki asfalt lśni dopiero pod niskie słońce,
// a wytarta główka szyny (kGloss) jest prawie lustrem.
const GLOSS = { asphalt: [0.13, 0.55, 22, 0.10, 0.32], gutter: [0.10, 0.4, 20, 0.10], slab: [0.15, 0.56, 23, 0.07, 0.21], walk: [0.163, 0.59, 24, 0.07, 0.21], sett: [0.20, 0.75, 27, 0.08, 0.21], base: [0.175, 0.625, 25, 0.07, 0.21], stone: [0.12, 0.4, 22, 0.08], track: [0.10, 0.35, 20, 0.10, 0.25], paint: [0.14, 0.6, 26, 0.05, 0.32], iron: [0.40, 1.4, 40, 0.10], rail: [0.75, 5, 160, 0.03, 0.5], water: [0.95, 9, 300, 0.05] };
// Wysokie słońce nie daje na szorstkiej nawierzchni widocznego odblasku, więc wtedy zostaje samo odbicie nieba (reszta kosztowałaby pół milisekundy).
const gloss = ([sky, sun, power, grain, wet = 0.16]) => `
  { vec3 V = normalize(cameraPosition - kwP), N = kwN; float g = kGloss, nv = clamp(dot(V, kwN), 0., 1.), q = 1. - nv, F = 0.03 + 0.97 * q * q * q * q * q; bool low = ${power > 100 ? 'true' : 'kwSunDir.y < 0.5 && kwSunDir.w < 0.5'}, lamp = kwSunDir.w > 0. && kwLampLight.r > 0.05;
    if (low || lamp) { float gr = fade(190.); if (gr > 0.02) N = normalize(N + vec3(nVal(gp * 130.) - 0.5, 0., nVal(gp * 130. + 31.) - 0.5) * ${grain.toFixed(3)} * gr); }
    vec3 Ns = kwN.y > 0.7 ? normalize(vec3(N.x * 0.15, 1., N.z * 0.15)) : N; // odblaski latarni i niskiego słońca: prawie sama płaszczyzna, bo pełna faktura dawała iskrzenie w ruchu
    vec3 air = mix(uSkyLow, uSkyTop, smoothstep(0.05, 0.6, 2. * dot(V, N) * N.y - V.y)) * mix(0.35, 1., kwSky) * 0.75;
    outgoingLight = mix(outgoingLight, air, clamp(F * ${sky.toFixed(2)} * g, 0., 0.9));
    #if NUM_DIR_LIGHTS > 0
      if (low && kwLit > 0.) { vec3 L = kwSunDir.xyz, H = normalize(L + V); float fh = 0.04 + 0.96 * pow(1. - clamp(dot(L, H), 0., 1.), 5.); outgoingLight += directionalLights[0].color * kwLit * smoothstep(0., 0.08, dot(kwN, L)) * fh * pow(clamp(dot(normalize(N + Ns), H), 0., 1.), ${power.toFixed(1)}) * ${sun.toFixed(2)} * g; }
    #endif
    if (lamp) { vec3 H2 = normalize(kwLampDir + V); float f2 = 0.04 + 0.96 * pow(1. - clamp(dot(V, H2), 0., 1.), 5.); outgoingLight += kwLampLight * f2 * pow(clamp(dot(normalize(N + Ns), H2), 0., 1.), ${(power * 0.5).toFixed(1)}) * ${(sun * 2.4).toFixed(2)} * g; }
    if (kwSunDir.w > 0.5) { // smugi latarni na jezdni: natężenie z mapy lamp w miejscu, do którego trafia promień odbity
      vec3 R = reflect(-V, normalize(Ns + vec3(nVal(gp * 5.) - 0.5, 0., nVal(gp * 5. + 31.) - 0.5) * 0.010 * fade(5.))); vec2 to = normalize(R.xz + 1e-4) * min(7.5 * length(R.xz) / max(R.y, 0.05), 90.), c = (kwP.xz - kwBox.xy) * kwBox.zw; float e = 0., wys = 0.;
      for (int i = 0; i < ${SMUGI}; i++) { vec2 uv = c + to * (0.62 + ${(1.14 / SMUGI).toFixed(3)} * float(i)) * kwBox.zw; vec4 l = textureLod(kwLamp, uv, 0.); float s = l.x * kwEdge(uv); s = min(s * 0.24, 1.); wys += s * s * s * l.w / max(l.x, 1e-4); e += s * s * s${zamek ? ` * ${(3 / SMUGI).toFixed(3)}` : ''}; }
      wys /= max(e, 1e-4)${zamek ? ` / ${(3 / SMUGI).toFixed(3)}` : ''}; if (e > 0.01) e *= smoothstep(9., 3., textureLod(kwOpen, c + to * 0.5 * kwBox.zw, 0.).w); e *= q * q * q * ${wet.toFixed(2)} * g; outgoingLight += kwTon(wys) * e / (1. + 5. * e); } /* miękki sufit: sucha jezdnia lśni, ale nie lustrzy jak kałuża */
  }
  #include <opaque_fragment>`;

// Murki przy rabatach i placach: beton z fakturą, zacieki spod czapy, wilgotny i omszały dół. Płoty z tej samej siatki poznaje po ciemnym kolorze i zostawia.
export const wallMaterial = new THREE.MeshLambertMaterial({ vertexColors: true });
wallMaterial.customProgramCacheKey = () => 'surface-murek';
wallMaterial.onBeforeCompile = (sh) => {
  Object.assign(sh.uniforms, texUniforms);
  sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 mP, mN;').replace('#include <begin_vertex>', '#include <begin_vertex>\nmP = position; mN = normal;');
  sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 mP, mN; ${NOISE} ${TEX_GLSL}`)
    .replace('#include <color_fragment>', `#include <color_fragment>
      { bool top = mN.y > 0.5; vec3 t = top ? vec3(1., 0., 0.) : vec3(-mN.z, 0., mN.x); vec2 p = top ? mP.xz : vec2(dot(mP, t), mP.y), dx = dFdx(p), dy = dFdy(p); float px = max(length(dx), length(dy));
        if (vColor.r > 0.10) { float k = 0.84 + 0.32 * nFbm(p * 1.3 + 7.), near = 1. - smoothstep(0.02, 0.10, px), moss = 0.;
          if (uTexIn > 0. && uTex > 0.) { vec4 m = texWide(2, p, dx * 1.6, dy * 1.6); k *= mix(1., m.x, 0.50 * texOn()); if (uTex > 1.5) { vec2 s = m.yz * 0.30 * near; kwBump = t * s.x + (top ? vec3(0., 0., 1.) : vec3(0., 1., 0.)) * s.y; } }
          if (top) { moss = 0.35 * smoothstep(0.52, 0.72, nFbm(p * 2.3 + 40.)); k *= 1. - 0.22 * smoothstep(0.45, 0.7, nFbm(p * 0.8 + 3.)); }
          else { float run = nVal(vec2(p.x * 7., p.y * 0.5)) * 0.6 + nVal(vec2(p.x * 19., p.y * 0.9)) * 0.4; k *= 1. - 0.30 * smoothstep(0.48, 0.80, run) * near; k *= 0.70 + 0.30 * smoothstep(0.02, 0.24 + 0.16 * nVal(p.xx * 1.7), p.y); moss = 0.6 * smoothstep(0.26, 0.03, p.y) * smoothstep(0.40, 0.66, nFbm(p * 1.9 + 11.)); }
          diffuseColor.rgb = mix(diffuseColor.rgb * k, vec3(0.075, 0.085, 0.040), moss); } }`);
};

export function surfaceMaterial(kind, params = {}) {
  const m = new THREE.MeshLambertMaterial({ vertexColors: true, depthWrite: false, ...params });
  m.customProgramCacheKey = () => `surface-${kind}`;
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, texUniforms); sh.uniforms.uSkyTop = worldUniforms.uSkyTop; if (kind === 'grass' || kind === 'kerb') Object.assign(sh.uniforms, GRASS_UNIFORMS); sh.uniforms.uSkyLow = worldUniforms.uSkyLow;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aRoad; varying vec4 rd; varying vec2 gp;').replace('#include <begin_vertex>', '#include <begin_vertex>\ngp = position.xz; rd = aRoad;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>\nvarying vec4 rd; varying vec2 gp; uniform vec3 uSkyTop, uSkyLow; float kGloss = 1.; ${NOISE} ${TEX_GLSL}
        float gpw; vec2 gdx, gdy; float fade(float freq){ return 1. - smoothstep(0.25, 0.9, gpw * freq); } ${kind === 'grass' || kind === 'kerb' ? GRASS_TONE : ''} ${HELPERS} ${PATTERN[kind].includes('paving(') ? PAVING : ''} ${PATTERN[kind].includes('starowka(') ? brukGlsl() : ''}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        { gdx = dFdx(gp); gdy = dFdy(gp); gpw = max(length(gdx), length(gdy)); float k = 1.; ${PATTERN[kind]} ${kind === 'asphalt' && !zamek ? JEZDNIE_GLSL + PLAC_PR_JEZDNIA : ''} diffuseColor.rgb *= k; if (uTex > 1.5) kwBump = vec3(gSlope.x, 0., gSlope.y); }`);
    if (GLOSS[kind]) sh.fragmentShader = sh.fragmentShader.replace('#include <opaque_fragment>', gloss(GLOSS[kind]));
  };
  return m;
}
