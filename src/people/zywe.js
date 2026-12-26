// Żywa twarz i bezwładność włosów oraz ubrań dla zestawów z setka.js: mruganie, ruch oczu, włosy i brzegi ubrań dochodzące za ciałem z opóźnieniem.
// Stan liczy procesor raz na klatkę dla osób bliżej niż ZYWE metrów, a rusza wierzchołkami shader setki (`wepnijZycie`). Jedenastka ma własne powieki i oczy w warszawa.js.

export const ZYWE = 16; // m
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)), r = Math.random;
// Obrazy oczu w setce; oko patrzy w środek obrazu, a jego przód jest rozłożony równo: 1 m = ok. 33 jednostki UV. Sprawdza scripts/zywe-test.mjs.
export const OCZY = [1, 7, 12, 18, 23, 27, 32, 37], POWIEKA = [0.829, 0.548]; // POWIEKA: miejsce górnej powieki w obrazie skóry MakeHuman, wspólne dla wszystkich głów
const KROK_OKA = 0.4; // o tyle UV przesuwa się źrenica przy obrocie o sin = 1

// Oczy wyprzedzają głowę: idą od razu do celu (`gaze` zapisuje go w a.patrzy), a głowa dogania je wolniej. Do tego drobne skoki wzroku i mruganie, częstsze przy dużej zmianie kierunku.
function oczy(a, S, dt, t) {
  if (t > S.skok) { S.skok = t + 0.35 + r() * r() * 3; const d = r() < 0.25 ? 0.2 : 0.07; S.dx = (r() - 0.5) * 2 * d; S.dy = (r() - 0.5) * d; }
  const cel = a.patrzy, x = clamp((cel ? cel[0] - (a.turn ?? 0) : 0) + S.dx, -0.5, 0.5), y = clamp((cel ? cel[1] - (a.nod ?? 0) : 0) + S.dy, -0.28, 0.32), k = 1 - Math.exp(-dt * 28);
  if (Math.abs(x - S.x) > 0.28 && t - S.t0 > 1 && r() < 0.4) S.t0 = t; S.x += (x - S.x) * k; S.y += (y - S.y) * k;
  if (t > S.mrug) { S.t0 = t; S.mrug = t + (r() < 0.14 ? 0.32 : 1.6 + r() * 4.6); } const q = t - S.t0, b = q < 0 ? 0 : q < 0.07 ? q / 0.07 : q < 0.11 ? 1 : q < 0.27 ? 1 - (q - 0.11) / 0.16 : 0;
  S.b = Math.max(b, S.opada + 0.3 * Math.max(0, a.smile ?? 0) + clamp(S.y, 0, 0.3) * 1.1); // uśmiech mruży oczy, a przy patrzeniu w dół powieka schodzi razem ze wzrokiem
}
// Sprężyny: do przodu i w bok w metrach, `y` = o ile radianów włosy zostają za obrotem głowy.
function bezwlad(a, S, dt, t) {
  const v = a.speed ?? 0, kier = a.ang - (a.turn ?? 0), h = clamp(dt, 0.001, 0.05), acc = clamp((v - S.v) / h, -7, 7), obrot = clamp(wrap(kier - S.kier) / h, -5, 5); S.v = v; S.kier = kier; S.acc += (acc - S.acc) * Math.min(1, h * 12);
  const f = (a.f ?? 0) * Math.PI * 2, m = Math.min(1.8, v / 1.3), wiatr = 0.004 * Math.sin(t * 1.3 + S.los) + 0.003 * Math.sin(t * 3.1 + S.los * 3), do_x = -Math.min(0.045, 0.006 * v + 0.0035 * v * v) - Math.abs(wiatr), do_z = Math.sin(f) * 0.011 * m + wiatr;
  S.vw += (-95 * (S.w - do_x) - 6.5 * S.vw - S.acc * 0.35) * h; S.w = clamp(S.w + S.vw * h, -0.07, 0.05); S.vz += (-95 * (S.z - do_z) - 7 * S.vz) * h; S.z = clamp(S.z + S.vz * h, -0.05, 0.05);
  S.vo += (-70 * S.o - 7.5 * S.vo - obrot * 9) * h; S.o = clamp(S.o + S.vo * h, -0.45, 0.45); S.u = Math.cos(f * 2) * 0.006 * m;
}
// Wpisuje stan osoby do dwóch wierszy tablicy tKto: oczy i bezwładność.
export function zywe(tabO, tabW, i, a, dt, t) {
  const o = i * 4; if (!(a.d < ZYWE)) { tabO.fill(0, o, o + 4); tabW.fill(0, o, o + 4); a.zywy = null; return; }
  const S = (a.zywy ??= { x: 0, y: 0, dx: 0, dy: 0, skok: 0, t0: -9, mrug: t + r() * 4, b: 0, opada: 0.02 + 0.16 * r() * r(), los: r() * 50, v: a.speed ?? 0, kier: a.ang - (a.turn ?? 0), acc: 0, w: 0, vw: 0, z: 0, vz: 0, o: 0, vo: 0, u: 0 });
  oczy(a, S, dt, t); bezwlad(a, S, dt, t); const k = clamp((ZYWE - a.d) / 3, 0, 1);
  tabO[o] = S.b; tabO[o + 1] = Math.sin(S.x) * KROK_OKA; tabO[o + 2] = Math.sin(S.y) * KROK_OKA; tabO[o + 3] = 1; tabW[o] = S.w * k; tabW[o + 1] = S.z * k; tabW[o + 2] = S.u * k; tabW[o + 3] = S.o * k;
}

const MASKA = [0, 1].map((k) => OCZY.reduce((m, w) => (w >> 5 === k ? m | (1 << (w & 31)) : m), 0) >>> 0);
// `wiersz` = pierwszy z dwóch wierszy w tKto. Piąty kolor zestawu w tBarwy: x = numer obrazu skóry, y = czy dół jest spódnicą.
export function wepnijZycie(vert, wiersz) {
  const a = 'vec3 postac(vec3 p, vec3 n){', b = 'float s = sin(iA.w), c = cos(iA.w); pN'; if (!vert.includes(a) || !vert.includes(b)) throw new Error('żywe: zmienił się shader setki');
  return vert.replace(a, `varying vec4 vOko;\n  ${a} vOko = vec4(0.);`).replace(b, `{ int slot = int(aMeta.w + .5), ob = int(aMeta.x + .5) - 1; vec4 zest = texelFetch(tBarwy, ivec2(4, int(kto.x + .5)), 0); float h = position.y * 2.;
      if (slot == 2 && ob >= 0 && ob < 64 && ((ob < 32 ? ${MASKA[0]}u : ${MASKA[1]}u) >> uint(ob & 31) & 1u) == 1u) { vec4 o = texelFetch(tKto, ivec2(k, ${wiersz}), 0); if (o.w > .5) vOko = vec4(mix(.315, .655, min(1., o.x)), o.yz, zest.x + 1.); }
      float w = slot == 3 ? smoothstep(1.68, 1.38, h) : slot == 0 ? .55 * smoothstep(1.02, .72, h) : slot == 1 ? zest.y * smoothstep(.98, .42, h) : 0.;
      if (w > .001 && kto.x >= 0.) { vec4 l = texelFetch(tKto, ivec2(k, ${wiersz + 1}), 0); if (slot == 3 && l.w != 0.) { float q = -l.w * w, cy = cos(q), sy = sin(q); p.xz = vec2(p.x * cy + p.z * sy, p.z * cy - p.x * sy); }
        // Tkanina i włosy odchodzą od ciała tylko po stronie, w którą je niesie, więc nic nie wchodzi w skórę.
        // Kitka i pasma odstające od głowy wiszą swobodnie: kołyszą się całe i mocniej.
        float luz = slot == 3 ? smoothstep(.12, .18, length(position.xz) * 2.) : 0.; vec2 g = l.xy * w * (1. + 1.1 * luz); float len = length(g); if (len > 1e-5) p.xz += g * mix(smoothstep(-.35, .6, dot(g / len, normalize(n.xz + vec2(1e-4)))), 1., luz); p.y += l.z * w; } }
    ${b}`);
}
export const OKO_GLSL = `varying vec4 vOko;`;
// Wstawka do koloru: `t` to już pobrany kolor oka, `gx`, `gy` pochodne UV.
export const OKO_KOLOR = `if (vOko.w > .5) { float q = vTk.y, e = vOko.x, m = clamp(abs(gx.y) + abs(gy.y), .004, .08); vec3 skora = textureLod(tSetka, vec3(${POWIEKA.map((v) => v.toFixed(3)).join(', ')}, vOko.w - 1.), 1.).rgb; float pow_ = smoothstep(e + m, e - m, q), rzesy = smoothstep(.045 + m, .0, abs(q - e + .015));
    t.rgb *= mix(.42, 1., smoothstep(e - .01, e + .17, q)) * mix(.75, 1., smoothstep(.70, .60, q)); t.rgb = mix(t.rgb, skora * mix(.80, .58, smoothstep(e - .22, e, q)), pow_); t.rgb *= 1. - .72 * rzesy; }`;
// Obraz skóry głowy każdego zestawu: najczęstszy obraz w części `head`, który nie jest okiem.
export function skoraGlowy(info, meta, idx, z) {
  const c = z.czesci.find((q) => q.startsWith('head')); if (!c) return -1; const [o, k] = info.czesci[c][2] ?? info.czesci[c][0], ile = new Map(); for (let i = o; i < o + k; i += 3) { const w = meta[idx[i] * 4] - 1; if (w >= 0 && !OCZY.includes(w)) ile.set(w, (ile.get(w) ?? 0) + 1); }
  let best = -1, n = 0; for (const [w, q] of ile) if (q > n) { n = q; best = w; } return best;
}
