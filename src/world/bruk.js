// Bruk Starego Miasta: Rynek z kostki w rzędach i pasami z płyt, plac Zamkowy w wachlarze, uliczki w rzędach. Używa go tylko ?obszar=zamek (surface.js).
// Układ jest wymyślony na wzór prawdziwego: OSM podaje samą powierzchnię „sett”. Faktury: docs/tekstury.md.
import { texOf } from './textures.js';
const obrot = (st) => { const c = Math.cos((st * Math.PI) / 180), s = Math.sin((st * Math.PI) / 180); return `mat2(${c.toFixed(5)}, ${(-s).toFixed(5)}, ${s.toFixed(5)}, ${c.toFixed(5)})`; };
export const RYNEK = { x: -82, z: -282, kat: 48.5 }, PLAC = { kat: 3.4 }; // osie pierzei Rynku i zachodniej ściany Zamku
export const brukGlsl = () => { const R = texOf('bruk'), W = texOf('bruk-wachlarz'); return `
  const mat2 osRynku = ${obrot(RYNEK.kat)}, osPlacu = ${obrot(PLAC.kat)}, osUlic = ${obrot(18)};
  // Kostka z fotografii. Co kilka metrów inny wycinek, przesunięty o całe rzędy, więc rzędy biegną dalej, a powtórki nie widać.
  void kamienie(inout vec3 col, inout float k, vec2 q, mat2 os, bool wachlarz){
    float on = texOn() * (1. - smoothstep(0.12, 0.40, gpw)), brak = 1. - texOn(); if (brak > 0.) { vec2 b = bond(q, vec2(0.135, 0.105), 0.016, 7.); k *= mix(1., (1. + b.x * 0.55) * (1. - 0.45 * b.y), brak); } if (on <= 0.) return; // bez tekstur (najniższe ustawienia) kostka z samego wzoru
    float m = wachlarz ? ${W.m} : ${R.m}, rz = wachlarz ? 1. : 9., n = wachlarz ? 0. : nVal(q * 0.33 + 5.) * 6. + nVal(q * 1.7) * 0.35, i = floor(n), f = smoothstep(0.46, 0.54, n - i); vec2 dx = os * gdx * m, dy = os * gdy * m, u = q * m; float l = wachlarz ? ${W.layer}. : ${R.layer}.;
    vec2 a = vec2(nHash(vec2(i, 3.)), floor(nHash(vec2(i, 7.)) * rz) / rz), b = vec2(nHash(vec2(i + 1., 3.)), floor(nHash(vec2(i + 1., 7.)) * rz) / rz); if (wachlarz) a = b = vec2(0.);
    vec4 t = f < 1. ? textureGrad(tMat, vec3(u + a, l), dx, dy) : vec4(0.); if (f > 0.) t = mix(t, textureGrad(tMat, vec3(u + b, l), dx, dy), f); t = texUnpack(t);
    col *= mix(vec3(1.), wachlarz ? mix(${W.a}, ${W.b}, t.w * 0.5) : mix(${R.a}, ${R.b}, t.w), 0.75 * on); k *= mix(1., t.x, on); gSlope += (t.yz * os) * 1.25 * on; kGloss *= mix(1., 0.55 + 0.75 * t.x, on); }
  // Płyty granitowe 90 × 60 cm w pasach między kostką.
  void plytyKam(inout vec3 col, inout float k, vec2 q){ vec2 b = bond(q, vec2(0.90, 0.60), 0.014, 1.6), id = vec2(floor(q.x / 0.90 + 0.5 * mod(floor(q.y / 0.60), 2.)), floor(q.y / 0.60)); k *= 1.34 * (1. + b.x * 0.24) * (1. - 0.5 * b.y); col *= warm(b.x * 0.9); matCell(k, 1, q, id, 0.9, 1.); }
  void starowka(inout vec3 col, inout float k){
    vec2 r = osRynku * (gp - vec2(${RYNEK.x}., ${RYNEK.z}.)); float w = max(gpw, 1e-4), pas; vec2 q; mat2 os; bool fan = false;
    if (abs(r.x) < 56. && abs(r.y) < 47.) { // Rynek: krzyż z płyt, krąg wokół Syrenki i chodnik pod kamienicami
      float R = length(r), kraj = max(abs(r.x) - 40., abs(r.y) - 31.5); pas = min(min(abs(r.x), abs(r.y)) - 1.35, abs(R - 7.2) - 0.75); pas = R < 6.4 ? 1. : pas; pas = min(pas, abs(kraj) - 0.45); q = r; os = osRynku;
    } else if (gp.y > -78. && gp.x > -45.) { // plac Zamkowy: wachlarz w polach 11 × 11 m
      q = osPlacu * gp; os = osPlacu; vec2 g = abs(fract(q / 11. + 0.5) - 0.5) * 11.; pas = min(g.x, g.y) - 0.45; float R = length(gp); pas = min(pas, abs(R - 6.6) - 0.75); fan = true;
    } else { q = osUlic * gp; os = osUlic; pas = 1.; }
    float on = 1. - smoothstep(-w, w, pas); vec3 c0 = col; float k0 = k; col *= fan ? vec3(0.80, 0.78, 0.77) : vec3(0.84, 0.82, 0.79);
    if (on < 1.) kamienie(col, k, q, os, fan); if (on > 0.) { vec3 c = c0; float kk = k0; plytyKam(c, kk, q); col = mix(col * k, c * kk, on) ; k = 1.; }
    float d = nFbm(gp * 0.45 + 5.); col *= mix(vec3(1.05, 1., 0.93), vec3(0.94, 0.99, 1.05), nFbm(gp * 0.11 + 3.)); k *= 0.82 + 0.36 * nFbm(gp * 0.07); k *= 1. - 0.24 * smoothstep(0.48, 0.74, d); k *= 1. + 0.12 * smoothstep(0.62, 0.40, d);
    if (uTexIn > 0. && uTex > 0.) k *= mix(1., texWide(11, gp * 1.7 + 4., gdx * 1.7, gdy * 1.7).x, 0.55 * texOn()); // zacieki i plamy
    col = mix(col, col * vec3(0.72, 0.92, 0.50), smoothstep(0.60, 0.80, nFbm(gp * 0.8 + 40.)) * 0.45 * (1. - on)); // mech w fugach
    { vec3 lc; float l = litter(gp, 2.3, 0.10 * smoothstep(0.35, 0.65, nFbm(gp * 0.21 + 70.)), lc); col = mix(col * k, lc, l); k = 1.; }
  }`; };
