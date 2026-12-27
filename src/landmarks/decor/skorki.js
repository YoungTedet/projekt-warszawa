// Siatki i shader skórek elewacji (dane: ../skorki.js) oraz wspólne szkło landmarków. Jedna siatka na budynek, jeden materiał.
import * as THREE from 'three';
import { NEW_LOOK } from '../../look.js';
import { NOISE } from '../../world/noise.js';
import { GLASS, GLASS_GLSL, bindGlass, glassUniforms } from '../../world/glass.js';
import { SKINS, MODE } from '../skorki.js';
import { TEX, TEX_GLSL, texUniforms } from '../../world/textures.js';
import { hallSpots } from '../../world/light.js';
import { relief, dress, DEEP_AT } from './glebia.js';

let shared;
// Faktura z plików: pole tex w skórce to numer warstwy (TEX w textures.js), spakowany w aGlass.w od 2^20 w górę; 0 = gładko (blacha, szkło).
// Atrybuty: color = rama lub płyta, aGlass = (barwa szkła, rodzaj + 16·przęsło·20 + 4096·kondygnacja·20), aSkin = (u, v, tryb, ziarno), aSpec = (lo, hi, fx, gap).
export function skinMaterial() {
  if (shared) return shared;
  const m = shared = bindGlass(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, shadowSide: THREE.DoubleSide }));
  m.onBeforeCompile = (sh) => {
    glassUniforms(sh); Object.assign(sh.uniforms, texUniforms);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>
      attribute vec4 aGlass, aSkin, aSpec; varying vec3 vP, vN; varying vec2 vUv2; flat varying vec2 vKind; flat varying vec4 vGlass, vSpec;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
      vGlass = aGlass; vP = position; vN = normal; vUv2 = aSkin.xy; vKind = aSkin.zw; vSpec = aSpec;`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vP, vN; varying vec2 vUv2; flat varying vec2 vKind; flat varying vec4 vGlass, vSpec;
      uniform float uNight; uniform vec3 uSkyTop, uSkyLow;
      ${NOISE}
      ${TEX_GLSL}
      float h21(vec2 p){ p = fract(p * vec2(0.1031, 0.1173)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x * 7.13); }
      float band(float x, float a, float b, float w){ return smoothstep(a - w, a + w, x) - smoothstep(b - w, b + w, x); }
      float line(float x, float h, float w){ float d = abs(x - floor(x + 0.5)); return clamp((h + w - d) / (2. * w), 0., 1.) * min(1., h / w * 1.6); }
      // Brud: zacieki pod oknem (mocniejsze przy jego bokach) i nierówne zszarzenie. x, y: metry na ścianie, dn: metry poniżej okna, in01: położenie w oknie 0…1.
      float grime(float x, float y, float dn, float in01, float seed, float px) {
        float k = nVal(vec2(x * 5.5, y * 0.35 + seed * 31.)), fine = nVal(vec2(x * 17., y * 0.8 + seed * 7.)), run = 0.35 + 1.1 * nVal(vec2(x * 1.9, seed * 13.)), e = exp(-pow(min(in01, 1. - in01) * 9., 2.));
        float s = smoothstep(0.40, 0.85, mix(k, fine, 0.35 * (1. - smoothstep(0.02, 0.10, px))) + 0.30 * e) * exp(-max(dn, 0.) / run) * step(0., dn) * step(-0.02, in01) * step(in01, 1.02);
        return 1. - 0.34 * s - 0.10 * smoothstep(0.45, 0.8, nFbm(vec2(x * 0.7, y * 0.22) + seed * 5.));
      }
      float gGlassy, gLitUp, gIn, gRnd, gDet; vec2 gCell; vec3 gTilt, gRoom, gLamp;
      // Hol za szkłem: promień wzroku trafia w podłogę, sufit albo ścianę tylną; po drodze mija okrągłe słupy. q = (metry wzdłuż ściany, metry od ziemi).
      // Linie światła na suficie holu; s: rozmycie. Ta sama funkcja daje ich odbicie w polerowanej posadzce i ścianie.
      float hallLamp(vec2 a, float s2) { vec2 gf = abs(fract(a / vec2(3.6, 3.)) - 0.5); return (1. - smoothstep(0.045, 0.045 + s2, gf.y)) * (1. - smoothstep(0.36, 0.36 + s2, gf.x)) * (0.045 / (0.045 + s2 * 0.5) + 0.1); }
      vec3 hall(vec2 q, vec3 d, float H, vec3 wall, float seed, float px, float shine) {
        float D = 7.5 + 3. * fract(seed * 7.1), tb = D / max(d.z, 0.02), ty = d.y > 0. ? (H - q.y) / max(d.y, 1e-3) : q.y / max(-d.y, 1e-3), t = min(tb, ty);
        vec3 p = vec3(q, 0.) + d * t; float soft = 0.02 + px * 1.5; vec3 c;
        if (tb < ty) { // ściana tylna: płyty, ciemniejsze wejścia do wind, jasna recepcja
          float k = p.x / 13. + seed * 3., i = floor(k), f = fract(k); c = wall * (0.72 + 0.3 * h21(vec2(floor(p.x / 1.6), floor(p.y / 1.5)) + seed));
          c *= 1. - 0.25 * band(fract(p.x / 1.6), 0., 0.02, soft * 0.4);
          float lift = band(f, 0.12, 0.42, 0.01) * step(p.y, 2.7) * step(h21(vec2(i, seed)), 0.6); c = mix(c, vec3(0.16, 0.15, 0.14) * (1. + 1.5 * band(fract(f * 10.), 0.1, 0.9, 0.05)), lift);
          float desk = band(f, 0.55, 0.88, 0.01) * step(0.5, h21(vec2(i, seed + 4.))); c = mix(c, vec3(0.85, 0.62, 0.38), desk * band(p.y, 0., 1.15, 0.03)); c += vec3(0.5, 0.36, 0.2) * desk * exp(-pow((p.y - 2.6) / 0.9, 2.)) * 0.6;
          c *= 0.42 + 0.5 * smoothstep(0., H, p.y);
          if (shine > 1.5 && d.y > 0.02) { float z = D - d.z * (H - p.y) / d.y; if (z > 0.) c += vec3(1.7, 1.55, 1.3) * hallLamp(vec2(p.x + d.x * (H - p.y) / d.y + (h21(floor(p.xy / 1.6) + seed) - 0.5) * 0.25, z), 0.16) * (0.05 + 0.5 * pow(1. - d.z, 5.)) * (1. - lift) * (1. - desk); }
        } else if (d.y > 0.) { // sufit z liniami światła
          c = vec3(0.34, 0.335, 0.32); float s2 = 0.03 + min(0.3, px * t * 0.8);
          c += vec3(1.7, 1.55, 1.3) * hallLamp(p.xz, s2);
        } else { vec2 g = p.xz / 1.2; c = vec3(0.40, 0.38, 0.35) * (0.86 + 0.22 * h21(floor(g) + seed)); c += vec3(0.55, 0.5, 0.42) * exp(-pow((fract(p.x / 2.4) - 0.5) * 3., 2.)) * 0.22; c *= 0.75 + 0.6 * exp(-p.z * 0.5);
          if (shine > 1.5) { // polerowany kamień: promień odbija się od płyty w sufit albo w ścianę tylną (tam widać smugę opraw), każda płyta leży odrobinę inaczej
            float tm = H / max(-d.y, 1e-3), F = 0.16 + 0.70 * pow(1. + d.y, 4.); vec2 e = p.xz + d.xz * tm + (vec2(h21(floor(g) + seed + 3.), h21(floor(g) + seed + 8.)) - 0.5) * 0.35; vec2 j = abs(fract(g) - 0.5); float joint = 1. - smoothstep(0.485 - min(0.1, px * t), 0.5, max(j.x, j.y));
            vec3 up = e.y < D ? vec3(0.30, 0.295, 0.28) + vec3(1.7, 1.55, 1.3) * hallLamp(e, 0.10 + min(0.3, px * (t + tm))) : wall * 0.75 + vec3(1.7, 1.55, 1.3) * hallLamp(vec2(e.x, 1.5), 0.12) * 0.9; c = c * mix(0.82, 1. - 0.35 * F, joint) + up * F * joint; } }
        float tc = 2.6 / max(d.z, 0.05); if (tc < t) { float cx = (q.x + d.x * tc) / 7.2 + fract(seed * 5.) , cf = (fract(cx) - 0.5) * 7.2, w = 0.42; float on = 1. - smoothstep(w, w + soft, abs(cf)); c = mix(c, vec3(0.40, 0.39, 0.37) * (0.35 + 0.65 * sqrt(max(0., 1. - cf * cf / (w * w)))), on); }
        return c;
      }`)
      .replace('#include <lights_pars_begin>', `#include <lights_pars_begin>\n${GLASS_GLSL}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      float mode = floor(vKind.x + 0.5), seed = vKind.y;
      vec2 uv = vUv2, cell = floor(uv), f = uv - cell, fw = fwidth(uv), w = clamp(fw * 0.75, vec2(0.0004), vec2(0.25));
      float det = 1. - smoothstep(0.35, 0.95, max(fw.x, fw.y)), detY = 1. - smoothstep(0.35, 0.95, fw.y);
      vec3 panel = diffuseColor.rgb, pane = vGlass.rgb * 0.45; float win = 0., rnd = 0.5, area = 0.5; gTilt = gRoom = vec3(0.); gLitUp = gIn = 0.; gCell = f; gLamp = mix(vec3(1.0, 0.62, 0.30), vec3(0.95, 0.86, 0.70), step(0.45, fract(seed * 13.7)));
      int gk = int(mod(vGlass.w, 16.) + 0.5); vec2 M = vec2(mod(floor(vGlass.w / 16.), 256.), mod(floor(vGlass.w / 4096.), 256.)) / 20.; float kindOf = GK_B[gk].y, up0 = 0., up1 = 1.; // przęsło i kondygnacja w metrach, rodzaj wnętrza
      float lo = vSpec.x, hi = vSpec.y, fx = vSpec.z, gap = vSpec.w;
      ${NEW_LOOK ? `{ // ściana nie jest z jednej farby: duże nierówności tonu, smugi po deszczu, płyty z różnych partii, przy ziemi kurz i rozbryzg z chodnika
        float along = vP.x * 0.83 + vP.z, big = nFbm(vec2(along, vP.y) * vec2(0.22, 0.10) + seed * 7.), run = nVal(vec2(along * 1.3, vP.y * 0.045 + seed * 19.)); panel *= (0.78 + 0.40 * big) * (1. - 0.16 * smoothstep(0.52, 0.88, run)) * (0.95 + 0.10 * mix(0.5, h21(cell + seed * 71.), det));
        panel *= mix(vec3(0.66, 0.64, 0.61), vec3(1.), smoothstep(-0.05, 1.05, vP.y + (big - 0.5) * 1.3)); }` : 'panel *= 0.90 + 0.18 * nFbm(vec2(vP.x + vP.z, vP.y) * vec2(0.3, 0.12));'}
      int layer = int(floor(vGlass.w / 1048576.) + 0.5); vec2 mt = vec2(uv.x * M.x, -vP.y), tdx = dFdx(mt), tdy = dFdy(mt); float tw = max(fw.x * M.x, fw.y * M.y), tOn = texOn() * (1. - smoothstep(0.12, 0.25, tw)); // metry wzdłuż ściany i w dół
      if (layer > 0 && tOn > 0. && mode != 0. && mode != 9.) { float tm = TEX_M[layer]; bool lany = layer == ${TEX['beton-lany']}; // beton lany ma w obrazie szwy szalunku, więc nie wolno go przesuwać losowo
        vec4 t = lany ? texUnpack(textureGrad(tMat, vec3(mt * tm, float(layer)), tdx * tm, tdy * tm)) : texWide(layer, mt, tdx, tdy); panel *= mix(1., t.x, tOn * 0.9);
        vec3 tn = normalize(vN); vec2 rel = vec2(t.y, -t.z) * tOn * 1.1; if (uTex > 1.5) kwBump = vec3(-tn.z * rel.x, rel.y, tn.x * rel.x); }
      if (mode > 7.5) mode = gap > 0.5 ? 9. : 8.;
      if ((mode > 7.5 && mode < 8.5) || (mode > 0.5 && mode < 2.5)) panel *= mix(1., grime(uv.x * M.x, vP.y, (f.y < lo ? lo - f.y : lo + 1. - f.y) * M.y, lo < 0.12 || (mode > 0.5 && mode < 1.5) ? 0.5 : (f.x - fx) / max(1. - 2. * fx, 0.05), seed, max(fw.x * M.x, fw.y * M.y)), det);
      if (mode > 7.5) { if (mode < 8.5 && lo > 0.12) panel *= 1. - 0.16 * max(line(uv.x, 0.006, w.x), line(uv.y, 0.006, w.y)) * det; } // wysunięta część ściany (glebia.js): sam mur, bez szyb
      else if (mode < 0.5) { // szkło kurtynowe
        rnd = h21(cell + seed * 917.); area = (hi - lo) * (1. - 2. * fx);
        win = mix(mix(area, band(f.y, lo, hi, w.y) * (1. - 2. * fx), detY), band(f.x, fx, 1. - fx, w.x) * band(f.y, lo, hi, w.y), det); up0 = lo; up1 = hi;
        if (gap > 0.) win *= 1. - line(f.y - gap, fx * 0.7 * M.x / M.y, w.y) * det; // poprzeczka w połowie kondygnacji
      } else if (mode < 1.5) { // wstęgi okien z pojedynczymi pełnymi polami
        rnd = h21(cell + seed * 917.); float full = step(rnd, gap); area = (hi - lo) * (1. - gap);
        win = mix(mix(area, band(f.y, lo, hi, w.y) * (1. - gap), detY), band(f.y, lo, hi, w.y) * band(f.x, fx, 1. - fx, w.x) * (1. - full), det); up0 = lo; up1 = hi;
        if ((1. - hi + lo) * M.y > 2.2) { // wysoki pełny pas nad oknami: arkusze blachy 2 przęsła × 1,1 m, różne tonem, z zaciekami od góry
          float ym = (f.y < lo ? f.y + 1. : f.y) * M.y, my = max(fw.y * M.y, 1e-3), dp = 1. - smoothstep(0.15, 0.6, my); vec2 pc = vec2(floor(uv.x * 0.5), floor(ym / 1.1)); float t = h21(pc + seed * 57.), st = nVal(vec2(vP.x + vP.z, seed * 9.) * vec2(1.7, 1.));
          panel *= mix(1., 0.80 + 0.40 * t, dp * det) * (1. - 0.55 * line(ym / 1.1, 0.010, my / 1.1) * dp) * (1. - 0.24 * smoothstep(0.45, 0.85, st) * smoothstep(hi, 1., f.y)); }
        panel *= 1. - 0.18 * line(uv.x * 0.5, 0.012, w.x) * det - 0.16 * max(band(f.y, lo - 0.05, lo, w.y), band(f.y, hi, hi + 0.04, w.y)) * detY;
      } else if (mode < 2.5) { // pojedyncze okna w płytach
        rnd = h21(cell + seed * 917.); area = (hi - lo) * (1. - 2. * fx);
        float mid = 1. - band(f.x, 0.485, 0.515, w.x);
        win = mix(area, band(f.x, fx, 1. - fx, w.x) * band(f.y, lo, hi, w.y) * mid, det); up0 = lo; up1 = hi; gCell.x = (f.x - fx) / max(1. - 2. * fx, 0.05);
        panel *= 1. - 0.16 * max(line(uv.x, 0.012, w.x), line(uv.y, 0.014, w.y)) * det;
      } else if (mode < 3.5) { // Złota 44, żagiel: poziome pasy, okna zmieniają wysokość co kilka pól
        float seg = floor(uv.x * 0.45 + h21(vec2(cell.y, seed)) * 9.), k = h21(vec2(seg, cell.y) + seed * 77.);
        float a = k < 0.33 ? 0.12 : k < 0.66 ? 0.30 : 0.42, b = a + (k < 0.5 ? 0.42 : 0.36); rnd = h21(cell + seed * 917.);
        win = mix(0.40, band(f.y, a, b, w.y), detY); up0 = a; up1 = b; win *= mix(1., 1. - line(uv.x, 0.03, w.x), det);
        panel *= 1. - 0.10 * line(uv.y * 2., 0.012, w.y * 2.) * detY;
      } else if (mode < 4.5) { // Złota 44, trzon: pionowe pasy o skokowo zmiennej długości
        float run = floor(uv.y / 5. + h21(vec2(cell.x, seed)) * 7.), k = h21(vec2(cell.x * 1.7, run) + seed * 31.); rnd = h21(cell + seed * 917.);
        win = mix(0.55, step(0.45, k), 1. - smoothstep(0.5, 1.1, fw.x)); win *= mix(1., 1. - max(line(uv.y, 0.035, w.y), line(uv.x, 0.03, w.x)), det);
        panel *= 1. - 0.10 * line(uv.y, 0.012, w.y) * detY;
      } else if (mode < 5.5) { // płyty kamienne lub blaszane, u dołu witryny do wysokości lo metrów
        float row = floor(uv.y); vec2 q = vec2(uv.x + 0.5 * mod(row, 2.) * gap, uv.y); rnd = h21(floor(q) + seed * 917.);
        panel *= mix(1., (0.90 + 0.20 * rnd) * (1. - 0.30 * max(line(q.x, 0.010, w.x), line(q.y, 0.018, w.y))), det);
        if (vP.y < lo) { float s = uv.x * 0.42, sw = max(fwidth(s) * 0.75, 0.0005); rnd = h21(vec2(floor(s), 5.) + seed * 91.);
          win = band(vP.y, 0.28, lo - 0.45, fwidth(vP.y)) * mix(0.9, 1. - line(s, 0.028, sw), 1. - smoothstep(0.3, 0.9, sw)); panel = mix(vec3(0.10, 0.105, 0.11), panel * 0.55, step(lo - 0.45, vP.y)); }
      } else if (mode > 6.5) { // hol w przyziemiu: lo = wysokość pasa, hi = przęsło w metrach, fx = pół ramy, gap = nadproże w metrach
        float H = lo, y = uv.y, my = max(fw.y * 0.75, 0.002), mx = w.x, u = uv.x * hi; vec3 Nw = normalize(vN), Tw = vec3(-Nw.z, 0., Nw.x), D3 = normalize(vP - cameraPosition);
        float post = 1. - band(f.x, fx, 1. - fx, mx), rail = max(1. - smoothstep(0.035, 0.035 + my, abs(y - 2.55)), 1. - smoothstep(0.03, 0.03 + my, abs(y - 0.12))), half2 = 1. - smoothstep(0.012, 0.012 + mx, abs(f.x - 0.5)) ;
        win = (1. - post) * (1. - max(rail, half2 * 0.8)) * step(y, H - gap);
        gRoom = hall(vec2(u, max(y, 0.)), vec3(dot(D3, Tw), D3.y, max(0.02, -dot(D3, Nw))), H - gap * 0.5, vGlass.rgb, seed, fw.x * hi, uGlass) * mix(0.05 + ${NEW_LOOK ? '0.15' : '0.30'} * dot(uSkyLow, vec3(0.30, 0.55, 0.15)), 0.62, uNight); gIn = 1.;
        panel = mix(panel, vec3(0.06, 0.065, 0.07), max(rail, half2 * 0.8) * (1. - post) * step(y, H - gap)); panel *= 1. - 0.25 * (1. - smoothstep(0., 0.05 + my, abs(y - (H - gap)))) ;
        pane = vec3(0.02); rnd = h21(cell + seed * 91.);
      } else { // siatka trójkątów dachu Złotych Tarasów (współrzędne w metrach powierzchni rozwiniętej)
        vec2 t = vec2(uv.x - uv.y * 0.57735, uv.y * 1.1547) / 2.15, tc = floor(t), tf = t - tc; float up = step(1., tf.x + tf.y);
        vec2 tw = clamp(fwidth(t) * 0.75, vec2(0.0004), vec2(0.4)); float sw = clamp(fwidth(t.x + t.y) * 0.75, 0.0004, 0.4), fade = 1. - smoothstep(0.25, 0.8, max(sw, max(tw.x, tw.y)));
        float net = max(max(line(t.x, 0.022, tw.x), line(t.y, 0.022, tw.y)), line(t.x + t.y, 0.022, sw));
        rnd = h21(tc * 1.31 + up * 17.); win = 1. - net * mix(0.45, 1., fade) * 0.92; det = fade;
        // węzły z jasnymi okuciami
        vec2 near = abs(t - floor(t + 0.5)); panel = mix(panel, vec3(0.62), (1. - smoothstep(0.035, 0.05 + tw.x, length(near))) * fade);
        gTilt = (vec3(rnd, h21(tc + up * 5. + 9.), h21(tc * 2.3 + up)) - 0.5) * 0.075 * mix(0.35, 1., fade); gCell = vec2(0.5);
        pane *= 1.2 + 2. * nFbm(vP.xz * 0.045); gLitUp = (0.10 + 0.16 * nFbm(vP.xz * 0.05 + 3.)) * mix(1.5, 0.55, smoothstep(2., 24., vP.y)) * mix(1., 0.90 + 0.20 * rnd, fade); gLamp = vec3(1.0, 0.74, 0.44); // światło pasażu prześwieca równo, bez plam
      }
      gRnd = rnd; gDet = det;
      if (mode < 4.5) { // pokoje za szybą: biura po kilka przęseł, mieszkania i pokoje hotelowe szerokie na 3–5 m
        bool office = kindOf > 0.5 && kindOf < 1.5; float n = max(1., floor((office ? 7.2 : kindOf > 1.5 ? 3.4 : 4.6) / M.x + 0.5)), ux = floor(uv.x / n), mw = max(fw.x * M.x, fw.y * M.y), near = 1. - smoothstep(0.10, 0.24, mw), seeY = 1. - smoothstep(0.5, 1., fw.y);
        gCell.y = clamp((f.y - up0) / max(up1 - up0, 0.05), 0., 1.);
        vec2 li = gLights(office ? cell : vec2(ux, cell.y), seed, kindOf); gLamp = gLampTone(li.y, kindOf); vec3 dayLamp = vec3(office ? 0.16 : 0.), lamp = gLamp * li.x * mix(dayLamp, vec3(1.), min(1., uNight * 1.6));
        float ck = fract(rnd * 7.7), down = 0.12 + 0.7 * fract(rnd * 23.1), veil = office ? step(0.74, ck) * step(1. - down, gCell.y) : ck < 0.30 ? 1. - smoothstep(down * 0.5, down * 0.5 + 0.05, abs(f.x - step(0.5, fract(rnd * 3.)))) : step(0.80, ck) * step(1. - down, gCell.y);
        vec3 cloth = office ? vec3(0.40, 0.41, 0.41) : vec3(0.50, 0.48, 0.44) * (0.75 + 0.4 * fract(rnd * 11.)) * (0.88 + 0.12 * sin(f.x * M.x * 40.) * (1. - smoothstep(0.02, 0.06, mw))); veil *= 0.85 * det;
        vec3 tint = mix(vec3(1.), vGlass.rgb / max(max(vGlass.r, vGlass.g), max(vGlass.b, 0.01)), 0.55); pane = mix(pane, cloth * tint * (office ? 0.26 : 0.50), veil); // zasłonę widać przez barwioną szybę
        gRoom = gDark() * mix(gRoomMean(kindOf, gLamp * 0.13 * mix(dayLamp, vec3(1.), uNight), 0.5), gRoomMean(kindOf, lamp, gCell.y), det); // światło pokoi widziane z daleka; w dzień szyba zostaje ciemna
        if (near > 0. && win > 0.) { vec3 Nr = normalize(vN), Dr = normalize(vP - cameraPosition); if (dot(Nr, Dr) > 0.) Nr = -Nr; vec3 Tr = normalize(vec3(-Nr.z, 0., Nr.x));
          gRoom = mix(gRoom, gRoomView(vec2((uv.x - ux * n) * M.x, f.y * M.y), vec2(M.x * n, max(M.y - 0.35, 2.5)), vec3(dot(Dr, Tr), Dr.y, max(-dot(Dr, Nr), 0.05)), kindOf, vec2(ux, cell.y) + seed * 443., lamp, mw), near); }
        gRoom *= tint; gIn = 1. - veil; gLitUp = veil * li.x * 0.55;
      } else if (mode < 5.5) { gLitUp = 0.55 * step(0.12, rnd) * (0.35 + 0.65 * fract(rnd * 17.3)); } // witryny w cokole
      diffuseColor.rgb = mix(panel, pane, win); gGlassy = win; kwBump *= 1. - win;`)
      .replace('#include <opaque_fragment>', `
      vec3 V = normalize(vP - cameraPosition), N = normalize(vN); if (dot(N, V) > 0.) N = -N; float pa = length(fwidth(V)) * 0.7;
      outgoingLight = mix(outgoingLight, gRoom, gIn * gGlassy) + gLitUp * gGlassy * uNight * gLamp * 0.85;
      if (gGlassy > 0.004) { vec2 on = vec2(dot(vP.xz, vec2(-N.z, N.x)), vP.y); // metry na ścianie
        outgoingLight = gReflect(outgoingLight, vP, N, normalize(gBend(N, gCell, on, gRnd, GK_B[gk].x, gDet, 1. - smoothstep(0.05, 0.25, fwidth(on.x) + fwidth(on.y))) + gTilt), gGlassy, GK_A[gk], pa, kwLit, gDet); }
      else if (mode > 6.5 && mode < 7.5 && uGlass > 1.5 && gDet > 0.) outgoingLight = gReflect(outgoingLight, vP, N, normalize(N + vec3(h21(floor(vP.xz / 0.6)) - 0.5, 0., h21(vec2(floor(vP.y / 0.9), seed)) - 0.5) * 0.02), 0.55 * gDet, vec4(1., 1., 1., 0.05), pa + 0.03, kwLit, 0.); // polerowany kamień słupów i nadproży przy wejściu
      #include <opaque_fragment>`);
  };
  return m;
}

// Bufor wierzchołków skórki. quad(): cztery narożniki [x, y, z] w kolejności lewy dół, lewa góra, prawa góra, prawy dół (patrząc z zewnątrz).
export class SkinMesh {
  constructor() { this.p = []; this.n = []; this.c = []; this.g = []; this.s = []; this.k = []; this.i = []; }
  vert(p, n, u, v, o) { this.p.push(...p); this.n.push(...n); this.c.push(o.pc.r, o.pc.g, o.pc.b); this.g.push(o.gc.r, o.gc.g, o.gc.b, (o.kind ?? KIND[o.mode] ?? GLASS.OFFICE) + 16 * Math.min(255, Math.round((o.bay ?? 1.5) * 20)) + 4096 * Math.min(255, Math.round((o.floor ?? 3.4) * 20)) + 1048576 * (o.tex ?? 0)); this.s.push(u, v, o.mode, o.seed ?? 0); this.k.push(o.lo ?? 0.1, o.hi ?? 0.95, o.fx ?? 0.03, o.gap ?? 0); return this.p.length / 3 - 1; }
  tri(a, b, c) { this.i.push(a, b, c); }
  build(mat, name) {
    const g = new THREE.BufferGeometry(), F = THREE.Float32BufferAttribute;
    g.setAttribute('position', new F(this.p, 3)); g.setAttribute('normal', new F(this.n, 3)); g.setAttribute('color', new F(this.c, 3));
    g.setAttribute('aGlass', new F(this.g, 4)); g.setAttribute('aSkin', new F(this.s, 4)); g.setAttribute('aSpec', new F(this.k, 4)); g.setIndex(this.i); g.computeBoundingSphere();
    const m = new THREE.Mesh(g, mat); m.name = name; m.receiveShadow = true;
    m.renderOrder = -0.5; // przed zwykłymi ścianami: zasłonięta przez skórkę bryła odpada wtedy na teście głębi
    return m;
  }
}
const KIND = { [MODE.PUNCH]: GLASS.WINDOW, [MODE.SAIL]: GLASS.ZLOTA44, [MODE.STRIPES]: GLASS.ZLOTA44, [MODE.DIAGRID]: GLASS.TARASY }; // gdy skórka nie podaje rodzaju szkła
export const look = (o) => ({ ...o, pc: new THREE.Color(o.panel), gc: new THREE.Color(o.glass ?? 0x304050) });

const pts = (f) => { const o = []; for (let i = 0; i < f.length; i += 2) o.push([f[i] / 100, f[i + 1] / 100]); return o; };
const OFF = 0.06;

export default function skorki() {
  const mat = skinMaterial(), meshes = new Map(), spot = new Map(), deep = new Map(), wall = new SkinMesh();
  for (const s of SKINS) { // sąsiednie budynki trafiają do jednej siatki (pole 260 m), więc wywołań jest mniej niż budynków
    if (!spot.has(s.g)) spot.set(s.g, `${Math.floor(s.r[0][0] / 26000)},${Math.floor(s.r[0][1] / 26000)}`);
    const key = spot.get(s.g); if (!meshes.has(key)) meshes.set(key, new SkinMesh());
    const mb = meshes.get(key), base = dress(look({ seed: 0.37, ...s.o }));
    s.r.map(pts).forEach((r, ri) => {
      const n = r.length, N = r.map((p, i) => { const q = r[(i + 1) % n], L = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1; return [(q[1] - p[1]) / L, -(q[0] - p[0]) / L, L]; });
      const bend = (i) => N[(i + n - 1) % n][0] * N[i][0] + N[(i + n - 1) % n][1] * N[i][1];
      const out = r.map((p, i) => { const a = N[(i + n - 1) % n], b = N[i], k = OFF * Math.min(3, 1 / Math.max(0.3, 1 + bend(i))); return [p[0] + (a[0] + b[0]) * k, p[1] + (a[1] + b[1]) * k]; });
      let start = 0; while (start < n - 1 && bend(start) > 0.9) start++;
      let u = 0;
      for (let k = 0; k < n;) { // odcinki bez ostrych narożników dostają całkowitą liczbę pól
        let e = k + 1, L = N[(start + k) % n][2]; while (e < n && bend((start + e) % n) > 0.9) L += N[(start + e++) % n][2];
        const bays = Math.max(1, Math.round(L / (s.o.bay ?? 1.5))); let c = 0; u = Math.ceil(u) + 3;
        const u0 = u;
        for (; k < e; k++) {
          const i = (start + k) % n, j = (i + 1) % n, l = N[i][2], ov = s.o.edge?.(l, (r[i][0] + r[j][0]) / 2, (r[i][1] + r[j][1]) / 2, i, L, N[i][0], N[i][1]), o = ov ? dress(look({ ...base, ...ov })) : base;
          const ua = u0 + (c / L) * bays, ub = u0 + ((c += l) / L) * bays, fl = o.floor ?? 3.6, b0 = o.base ?? 0, scale = ov?.bay ? (s.o.bay ?? 1.5) / ov.bay : 1;
          u = Math.max(u, ub);
          if (l < 0.05) continue;
          const smooth = (t) => (bend(t) > 0.9 ? [(N[(t + n - 1) % n][0] + N[t][0]) / 2, 0, (N[(t + n - 1) % n][1] + N[t][1]) / 2] : null), na = smooth(i) ?? [N[i][0], 0, N[i][1]], nb = smooth(j) ?? [N[i][0], 0, N[i][1]];
          const iv = s.w?.[`${ri}:${i}`] ?? [s.y0, s.y1];
          const hall = o.lobby && s.y0 < 60 ? look({ seed: base.seed, mode: MODE.LOBBY, panel: o.lobby.panel ?? o.panel, glass: o.lobby.wall ?? 0x8f8676, lo: o.lobby.h, hi: L / Math.max(1, Math.round(L / (o.lobby.bay ?? 3))), fx: o.lobby.fx ?? 0.022, gap: o.lobby.head ?? 0.35 }) : null, from = s.o.from ?? -1;
          const spans = []; for (let q = 0; q < iv.length; q += 2) { const a = Math.max(from, iv[q] / 100), b = Math.min(iv[q + 1], s.y1) / 100; if (hall && a < hall.lo) { spans.push([a, Math.min(b, hall.lo), hall]); if (b > hall.lo) spans.push([hall.lo, b, null]); } else spans.push([a, b, null]); }
          for (const [a, b, H] of spans) {
            if (b - a < 0.02) continue;
            const A = out[i], B = out[j], n = H ? L / H.hi : 0, v = (P, y, nn, uu) => (H ? mb.vert([P[0], y, P[1]], nn, ((uu - u0) / bays) * n, y, H) : mb.vert([P[0], y, P[1]], nn, uu * scale, (y - b0) / fl, o));
            const a0 = v(A, a, na, ua), a1 = v(A, b, na, ua), b1 = v(B, b, nb, ub), c0 = v(B, a, nb, ub);
            mb.tri(a0, a1, b1); mb.tri(a0, b1, c0);
            if (!H && o.deep && o.mode < 2.5 && b - a > 0.6) { // blisko gracza prawdziwe filary, ościeża i ramy
              const isDeep = (q) => { const m = N[q], g = s.o.edge?.(m[2], 0, 0, q, m[2], m[0], m[1]); return m[2] > 0.5 && ({ ...s.o, ...g }).deep && ({ ...s.o, ...g }).mode < 2.5; };
              const conv = (q, other) => { const p = N[(q + r.length - 1) % r.length], c = N[q]; return !!isDeep(other) && bend(q) < 0.5 && p[0] * c[1] - p[1] * c[0] > 0; };
              { const k = -0.35, q = [[A, a], [A, b], [B, b], [B, a]].map(([p, y]) => wall.vert([p[0] + N[i][0] * k, y, p[1] + N[i][1] * k], [N[i][0], 0, N[i][1]], 0, 0, o)); wall.tri(q[0], q[1], q[2]); wall.tri(q[0], q[2], q[3]); }
              if (!deep.has(s.g)) deep.set(s.g, new SkinMesh()); relief(deep.get(s.g), { A, B, n: N[i], l: Math.hypot(B[0] - A[0], B[1] - A[1]), ua: ua * scale, ub: ub * scale, a, b, b0, fl, c0: conv(i, (i + r.length - 1) % r.length), c1: conv(j, j) }, o);
            }
            if (H && b - a > 2.2) for (let t = 2; t < l - 0.5; t += 4) hallSpots.push(A[0] + ((B[0] - A[0]) * t) / l, A[1] + ((B[1] - A[1]) * t) / l, N[i][0], N[i][1]); // nocą hol świeci na chodnik
          }
        }
      }
    });
  }
  const near = [...deep].filter(([, mb]) => mb.i.length).map(([g, mb]) => { const m = mb.build(mat, `głębia ${g}`); m.castShadow = true; m.userData.lod = { at: DEEP_AT, near: m.geometry, far: null }; return m; });
  // Bryła miasta nie ma spodu, a głębi nie ma w dalekiej mapie cieni, więc słońce przechodziłoby przez piętro do podcienia. Zatrzymuje je ściana tuż za szybą, widoczna tylko dla cieni (warstwa 1).
  if (wall.i.length) { const m = wall.build(new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), 'cień ścian głębokich'); m.castShadow = true; m.layers.set(1); near.push(m); }
  return [...[...meshes].map(([g, mb]) => mb.build(mat, `skórki ${g}`)), ...near];
}
export { MODE };
