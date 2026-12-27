import * as THREE from 'three';
import { NOISE } from './noise.js';
import { GLASS, GLASS_GLSL, bindGlass, glassUniforms } from './glass.js';
import { TEX, TEX_GLSL, texOf, texUniforms } from './textures.js';

// Wybór materiału ściany: gałęzie tylko ustawiają liczby, a teksturę czyta raz texSkin(). str = siła jasności, hue = siła odcienia, rel = wypukłość.
const skin = (k, str, hue, rel, grid = false, scale = 1) => { const t = texOf(k, scale), f = (v) => Number(v).toFixed(3); return `{ kL = ${t.layer}; kM = ${t.m}; kS = vec3(${f(str)}, ${f(hue)}, ${f(rel)}); kA = ${t.a}; kB = ${t.b}; kG = ${grid}; }`; };
import { FOTO_GLSL, TOWAR_ATLAS, fotoUniforms } from './grafiki.js';
import { GRID, TOWARY } from '../data/grafiki.js';
import { NEW_LOOK } from '../look.js';
import { SASH_GLSL, VEIL_GLSL, BLANK, BRICKED } from './okna.js';
import { SLADY_GLSL } from './slady.js';
import { zamek } from '../obszar.js';

// Towar w lokalach bez witryny z shopfront.js: zdjęcia z drugiego atlasu (3,3 × 2,2 m), dobrane do rodzaju wnętrza. Zanim atlas dojdzie (uTowar = 0), widać ciemne regały.
const Y = GRID.SYLWETKI, G = GRID.TOWARY, duo = (a, b) => `vec2(${(a / TOWAR_ATLAS.w).toFixed(7)}, ${(b / TOWAR_ATLAS.h).toFixed(7)})`, pick = (names) => `float[4](${names.map((n) => `${Math.max(0, TOWARY.indexOf(`tw_${n}`))}.`).join(', ')})`;
const STOCK = `
  uniform sampler2D tTowarY, tTowarC; uniform float uTowar;
  vec3 stock(vec2 p, float id, float w){ vec3 dim = vec3(0.115, 0.105, 0.092) * (0.8 + 0.4 * smoothstep(0.06, 0.02, abs(fract(p.y / 0.44) - 0.5))); if (uTowar <= 0.) return dim;
    const vec2 c = ${duo(G.w, G.h)}, m = vec2(3.3, 2.2); float u = p.x / m.x, i = floor(u); u -= i; if (mod(i, 2.) > 0.5) u = 1. - u;
    vec2 o = ${duo(G.x, TOWAR_ATLAS.h - G.y - G.h)} + vec2(mod(id, ${G.cols}.), -floor(id / ${G.cols}.)) * ${duo(G.dx, G.dy)}; return mix(dim, fotoKolor(tTowarY, tTowarC, o + vec2(clamp(u, 0.004, 0.996), clamp(p.y / m.y, 0.004, 0.996)) * c, vec2(w, 0.) * c / m, vec2(0., w) * c / m) * 0.95, uTowar); }
  // Sylwetka ze zdjęcia, pole 0,8 × 1,82 m na zielonym tle; te same co w shopfront.js, numery 6–11 to manekiny. p.x od osi, p.y od podłogi, w = krycie.
  vec4 figure(vec2 p, float id, float w){ if (uTowar <= 0.) return vec4(0.); const vec2 c = ${duo(Y.w, Y.h)}, m = vec2(0.8, 1.82); vec2 st = p / m + vec2(0.5, 0.); if (st.x < 0.01 || st.x > 0.99 || st.y < 0.005 || st.y > 0.995) return vec4(0.);
    vec2 o = ${duo(Y.x, TOWAR_ATLAS.h - Y.y - Y.h)} + vec2(mod(id, ${Y.cols}.), -floor(id / ${Y.cols}.)) * ${duo(Y.dx, Y.dy)}; vec3 k = fotoKolor(tTowarY, tTowarC, o + st * c, vec2(w, 0.) * c / m, vec2(0., w) * c / m); float e = max(k.r, k.b); return vec4(k.r, min(k.g, e), k.b, uTowar * (1. - smoothstep(0.06, 0.30, k.g - e))); }
  const float RACK[4] = ${pick(['spozywczy', 'ksiazki', 'kosmetyki', 'drobiazgi'])}, WEAR[4] = ${pick(['odziez', 'kurtki', 'buty', 'torebki'])};`;

// Malowane zdobienia kamienic (sgraffito, płyciny, lizeny): osiem wariantów z ziarna domu, dwa ostatnie gładkie. Ten sam los liczy starowka.js (naroża).
const DEKOR = zamek ? `if (M.x < 3.3 && cell.y < floors - 0.5) { float typ = floor(fract(s * 61.7) * 8.), m2 = mid * (1. - win), fy = p.y > M.y * 0.5 ? p.y - M.y : p.y, bliski = 1. - smoothstep(0.02, 0.07, mw); bool pietro = cell.y > 0.5 || p.y > M.y * 0.5; vec3 jas = mix(light, vec3(0.62, 0.56, 0.45), 0.5), cie = wall * vec3(0.56, 0.50, 0.47);
          if (typ < 2. && pietro) { float u = mt.x / 0.36, g = (fract(u) - 0.5) * 0.36, v = fy + 0.10, sn = 0.072 * sin(u * 6.2832); // fryz między piętrami: rozetki albo plecionka
            float orn = typ < 1. ? max(max(thin(abs(length(vec2(g, v)) - 0.085), 0.017, mw), thin(length(vec2(g, v)), 0.036, mw)), thin(abs(v), 0.013, mw) * step(0.085, abs(g))) : max(thin(abs(v - sn), 0.017, mw), thin(abs(v + sn), 0.017, mw));
            wall = mix(wall, mix(cie, jas, mix(0.42, orn, bliski)), 0.85 * band(fy, -0.24, 0.05, dm.y) * m2); wall = mix(wall, jas, max(band(fy, -0.28, -0.24, dm.y), band(fy, 0.05, 0.09, dm.y)) * m2); }
          else if (typ > 1.5 && typ < 4. && cell.y > 0.5) { vec2 h = vec2((M.x - W) * 0.5 - 0.31, (y1 - y0) * 0.5 - 0.02), q = vec2(abs(abs(p.x) - M.x * 0.5), p.y - (y0 + y1) * 0.5), w2 = h - vec2(q.x, abs(q.y)); float e = min(w2.x, w2.y), pl = smoothstep(-0.5, 0.5, e / max(dm.x, dm.y)); // płyciny między oknami
            float ram = pl * (1. - smoothstep(0.035, 0.035 + mw, e)), romb = thin(abs(q.x / h.x + abs(q.y) / 0.42 - 0.72), 0.05, mw * 3.) * bliski; vec3 A = typ < 3. ? cie : jas, B = typ < 3. ? jas : cie; wall = mix(wall, A, 0.72 * pl * m2 * step(0.05, h.x)); wall = mix(wall, B, 0.8 * max(ram * (1. - smoothstep(0.03, 0.08, mw)), romb * pl) * m2 * step(0.05, h.x)); }
          else if (typ > 3.5 && typ < 5. && cell.y > 0.5) { float e = M.x * 0.5 - abs(p.x); wall = mix(wall, jas, 0.8 * (1. - smoothstep(0.15, 0.15 + dm.x, e)) * m2); wall *= 1. - 0.30 * band(e, 0.15, 0.19, dm.x) * m2; } // lizeny
          else if (typ > 4.5 && typ < 6. && cell.y > 0.5 && cell.y < 1.5) { vec2 q = fract(mt / 0.52) - 0.5; float d = abs(q.x) > abs(q.y) ? sign(q.x) * -0.10 : sign(q.y) * 0.20; wall *= 1. + d * m2 * (1. - smoothstep(0.05, 0.16, mw)); wall *= 1. - 0.3 * fine * m2 * smoothstep(0.47, 0.49, max(abs(q.x), abs(q.y))); } // bonie diamentowe na pierwszym piętrze
        }` : '';

// Dachówka Starego Miasta: zdjęcie rzędów w układzie połaci (P.y rośnie w dół dachu), na nim łaty nowszych i starszych dachówek, mech i zacieki.
const DACHOWKA = zamek ? (({ layer, m, a, b }) => `{ gdx = dFdx(P); gdy = dFdy(P); float on = texOn() * (1. - smoothstep(0.12, 0.40, w)); vec2 id = floor(P / vec2(0.216, 0.355)); vec4 t = on > 0. ? texUnpack(textureGrad(tMat, vec3(P * ${m} + vec2(0., s * 7.), ${layer}.), gdx * ${m}, gdy * ${m})) : vec4(1., 0., 0., 0.5);
        col *= mix(vec3(1.), max(0.2, t.x) * mix(vec3(1.), mix(${a}, ${b}, t.w), 0.45), on); gRel += vec2(t.y, -t.z) * 1.5 * on; col *= 1. + (nHash(id + s * 31.) - 0.5) * 0.30 * (1. - smoothstep(0.05, 0.22, w));
        vec2 lp = floor(P / vec2(2.6, 1.8)); float l = nHash(lp + s * 17.); col *= 1. + ((l > 0.86 ? 0.20 : l < 0.12 ? -0.20 : 0.) + (nHash(vec2(floor(P.y / 0.355), s * 9.)) - 0.5) * 0.10) * mid; col *= 0.74 + 0.52 * big; col *= 1. - 0.20 * smoothstep(0.5, 0.85, nVal(vec2(P.x * 1.9, P.y * 0.16 + s * 5.))) * mid;
        col = mix(col, vec3(0.085, 0.092, 0.050), smoothstep(0.60, 0.80, nFbm(P * 0.6 + s * 60.)) * 0.55 * (0.6 + 0.4 * t.x)); return col; }`)(texOf('dachowka-stara')) : '';

// Jeden materiał na wszystkie budynki. Okna i materiały powstają w shaderze z atrybutów wierzchołków:
// aWall: x numer przęsła, y numer kondygnacji, z styl (0 szkło, 1 tynk, 2 kamień, 3 handel, −1 gładka, −2 świeci), w ziarno budynku.
// aFace (tylko zwykła zabudowa; w siatkach landmarków go nie ma, więc karta podaje zera i działa ścieżka podstawowa):
//   ściany: x = strona (1 ulica, 2 podwórko, 3 ślepa) + 4·przęsło (0 okno, 1 zakryte lokalem, 2 witryna, 3 drzwi, 4 balkon),
//           y = epoka + 8·kondygnacje + 512·wykończenie (0 tynk, 1 cegła, 2 piaskowiec, 3 okładzina, 4 tynk w kolorze z OSM), z szerokość przęsła, w wysokość kondygnacji
//       + 4096, gdy rury spustowe tej ściany są siatką (PIPE_FLAG w okna.js)
//   dachy i drobiazgi: x = SURFACE + materiał (1–8 jak ROOF w data/facades.js, 9 cegła, 10 żaluzje, 11 gładkie), y kąt budynku
export const SURFACE = 32;

const HEAD = `
  varying vec2 vBay; flat varying vec2 vKind; varying vec3 vWPos; varying vec3 vWNor; flat varying vec4 vFace;
  uniform float uNight, uTime; uniform vec3 uSkyTop; uniform vec3 uSkyLow;
  ${NOISE}`;
// gWin pokrycie szkłem, gGlass ubytek na ramy, gKind rodzaj szkła (GLASS), gRnd i gCell los i położenie w tafli, gRoom i gIn wnętrze, gLit i gLamp świecące zasłony.
const COMMON = `
  float h21(vec2 p){ p = fract(p * vec2(0.1031, 0.1173)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x * 7.13); }
  // Pas [a,b] w komórce, wygładzony do szerokości piksela.
  float band(float x, float a, float b, float w){ return smoothstep(a - w, a + w, x) - smoothstep(b - w, b + w, x); }
  // Prostokąt o środku c i połowach boków h, brzeg rozmyty na piksel.
  float rect(vec2 p, vec2 c, vec2 h, vec2 w){ vec2 d = (abs(p - c) - h) / w; return (1. - smoothstep(-0.5, 0.5, d.x)) * (1. - smoothstep(-0.5, 0.5, d.y)); }
  float gWin, gLit, gGlass, gKind, gRnd, gDet, gIn, gTilt; vec2 gCell; vec3 gLamp, gRoom;

  // Słońce na rzeźbie ściany: gSun to udział światła bezpośredniego, gLs przesunięcie cienia na metr wysunięcia. relief() daje cień prostokątnego występu o głębokości d.
  // gAmb to to samo dla światła rozproszonego: niebo świeci z góry, więc pod gzymsem i we wnęce jest ciemniej także w cieniu i w nocy (eaves).
  float gSun, gAmb; vec2 gLs;
  float reliefBy(vec2 L, vec2 p, vec2 c, vec2 h, float d, float soft){ vec2 D = L * d; D += vec2(D.x < 0. ? -1e-4 : 1e-4); vec2 a = (c - h - p) / D, b = (c + h - p) / D, lo = min(a, b), hi = max(a, b); return smoothstep(0., soft, (min(min(hi.x, hi.y), 1.) - max(max(lo.x, lo.y), 0.)) * length(D)); }
  float relief(vec2 p, vec2 c, vec2 h, float d, float soft){ return reliefBy(gLs, p, c, h, d, soft); }
  float eaves(vec2 p, vec2 c, vec2 h, float d){ return reliefBy(vec2(0., 1.5), p, c, h, d, 1.2 * d); }

  // Okno landmarku we wnęce o głębokości d: lp położenie w oknie 0…1, m wymiary w metrach. Zwraca słońce i ustawia gAmb.
  float nook(vec2 lp, vec2 m, float d, vec2 w){ vec2 q = lp + gLs * d / m, e = max(vec2(0.5 - abs(lp.x - 0.5), 1. - lp.y) * m, 0.); gAmb = (1. - 0.50 * exp(-e.y / (d * 1.5))) * (1. - 0.28 * exp(-e.x / (d * 0.8))); w = min(w + 0.01, 0.2); return band(q.x, 0., 1., w.x) * band(q.y, 0., 1., w.y); }

  // Faktura z plików: gRel to nachylenie wzdłuż ściany i w górę, gdx i gdy pochodne położenia na ścianie.
  vec2 gRel, gdx, gdy;
  bool texNear(float mw){ return uTexIn > 0. && uTex > 0. && mw < 0.25; }
  void texAdd(inout vec3 c, vec4 t, float mw, float str, float rel){ float on = texOn() * (1. - smoothstep(0.12, 0.25, mw)); c *= mix(1., t.x, str * on); gRel += vec2(t.y, -t.z) * rel * on; }
  void texWall(inout vec3 c, int layer, vec2 at, float mw, float str, float rel){ if (texNear(mw)) texAdd(c, texWide(layer, vec2(at.x, -at.y), gdx, gdy), mw, str, rel); }
  void texBlock(inout vec3 c, int layer, vec2 at, vec2 id, float mw, float str, float rel){ if (texNear(mw)) texAdd(c, texCell(layer, vec2(at.x, -at.y), id, gdx, gdy), mw, str, rel); }
  // Materiał z własnym odcieniem (sciany-barwy.js), wybrany przez skin(). kG: układ płyt lub cegieł, którego nie wolno przesuwać.
  int kL; float kM; vec3 kS, kA, kB; bool kG;
  void texSkin(inout vec3 c, vec2 at, float mw){
    if (kL < 0 || !texNear(mw)) return; vec2 q = vec2(at.x, -at.y); float on = texOn() * (1. - smoothstep(0.12, 0.25, mw)); vec4 t = kG ? texUnpack(textureGrad(tMat, vec3(q * kM, float(kL)), gdx * kM, gdy * kM)) : texWideM(kL, kM, q, gdx, gdy);
    c *= mix(vec3(1.), max(0.15, mix(1., t.x, kS.x)) * mix(vec3(1.), mix(kA, kB, t.w), kS.y), on); gRel += vec2(t.y, -t.z) * kS.z * on; }
  vec3 bricks(vec3 c, vec2 mt, float mw, float s){
    float pick = fract(s * 71.3); if (texNear(mw) && pick > 0.30) { c *= 1. + (nVal(mt * 0.45 + s * 53.) - 0.5) * 0.24; if (dot(c, vec3(0.3, 0.6, 0.1)) < 0.10) ${skin('klinkier-ciemny', 0.75, 0.6, 1.6, true)} else if (pick > 0.66) ${skin('cegla-czerwona', 0.75, 0.45, 0.9, true)} else ${skin('cegla-stara', 1.35, 0.6, 1.6, true)} texSkin(c, mt, mw); return c; }
    if (texNear(mw)) { // cegła z tekstury ma własny układ, więc wzór z kodu ustępuje jej w całości
      float m = TEX_M[5], on = texOn() * (1. - smoothstep(0.12, 0.25, mw)); vec4 t = texUnpack(textureGrad(tMat, vec3(vec2(mt.x, -mt.y) * m, 5.), gdx * m, gdy * m)); gRel += vec2(t.y, -t.z) * 1.3 * on;
      c *= 1. + (nVal(mt * 0.45 + s * 53.) - 0.5) * 0.30; return mix(c * 0.93, mix(vec3(0.36, 0.33, 0.29) * (0.5 + 0.5 * t.x), c * t.x, t.w), on);
    }
    vec2 q = mt / vec2(0.26, 0.075); q.x += 0.5 * mod(floor(q.y), 2.); vec2 bf = abs(fract(q) - 0.5); float fd = 1. - smoothstep(0.008, 0.035, mw);
    c *= 1. + (nVal(mt * 0.45 + s * 53.) - 0.5) * 0.30 + (nHash(floor(q)) - 0.5) * 0.36 * fd;
    return mix(c, vec3(0.36, 0.33, 0.29), max(step(0.44, bf.y), step(0.475, bf.x)) * 0.55 * fd);
  }
  // Światła gasną i zapalają się powoli, każde okno w swoim rytmie; telewizor migocze.
  float lampOn(float r, float share, float tone){
    float t = uTime / (70. + 90. * fract(r * 57.)) + r * 9., a = step(1. - share, fract(sin(floor(t) * 12.9 + r * 311.) * 437.5)), b = step(1. - share, fract(sin((floor(t) + 1.) * 12.9 + r * 311.) * 437.5));
    return mix(a, b, smoothstep(0.985, 1., fract(t))) * (tone > 0.94 ? 0.55 + 0.45 * nVal(vec2(uTime * 2.3, r * 97.)) : 1.);
  }

  // Barwy towaru i ubrań: beż, granat, bordo, oliwka, biel, brąz, szarość, musztarda.
  vec3 goods(float k){ k = floor(k * 8.); return k < 1. ? vec3(0.50, 0.42, 0.31) : k < 2. ? vec3(0.07, 0.10, 0.19) : k < 3. ? vec3(0.30, 0.07, 0.08) : k < 4. ? vec3(0.17, 0.19, 0.11) : k < 5. ? vec3(0.62, 0.60, 0.56) : k < 6. ? vec3(0.21, 0.13, 0.08) : k < 7. ? vec3(0.16, 0.16, 0.17) : vec3(0.46, 0.31, 0.09); }

  ${NEW_LOOK ? `// Lokal za witryną z głębią: podest z wierzchem i manekinami (obrazy z atlasu), niski regał z towarem, za nimi ściana z towarem. Położenie at (m wzdłuż ściany, m nad podłogą), fh wysokość kondygnacji, mw piksel w metrach.
  // Każdy piksel czyta najwyżej jeden towar i jedną sylwetkę: osobne odczyty dla każdej warstwy kosztowały 1–2 ms na wszystkich ścianach.
  vec3 shopView(vec2 at, float fh, float s, float mw){
    vec3 V = normalize(vWPos - cameraPosition); vec2 T = vec2(-vWNor.z, vWNor.x); float vn = max(-dot(V, vWNor), 0.10), hc = fh - 0.35; vec2 D = vec2(dot(V.xz, T), V.y) / vn;
    float zc = D.y > 1e-3 ? max(hc - at.y, 0.) / D.y : 1e3, zf = D.y < -1e-3 ? at.y / -D.y : 1e3, z = min(4.4, min(zc, zf)), unit = floor(at.x / 7.2), u1 = nHash(vec2(unit, s * 611. + 3.)), px = mw * (1. + z * 0.5), fd = 1. - smoothstep(0.06, 0.35, px);
    vec2 h = at + D * z; vec3 warm = mix(vec3(1., 0.86, 0.66), vec3(0.98, 0.97, 0.93), step(0.45, u1)), c = vec3(0.44, 0.42, 0.39); bool wear = u1 <= 0.62; float k = nHash(vec2(unit, s * 173. + 9.)) * 3.99, far = 0.45 + 0.75 * exp(-z * 0.16); vec3 sp = vec3(h, 0.);
    if (z == zc) { vec2 g = vec2(fract(h.x / 1.8), fract(z / 2.4)); c = vec3(0.40) + mix(0.02, rect(g, vec2(0.5), vec2(0.07, 0.05), vec2(px / 1.8, px / 2.4) + 0.01) * 2.2, fd) * 1.5; }
    else if (z == zf) c = vec3(0.30, 0.26, 0.21) * (0.9 + 0.2 * step(0.5, fract(h.x / 0.6 + step(0.5, fract(z / 0.6)) * 0.5)));
    else if (u1 > 0.28 && h.y < 2.2) sp.z = 0.75 + 0.25 * smoothstep(0., 0.10, 2.2 - h.y);
    vec2 e = at + D * 0.45; float zp = D.y < -1e-3 ? (at.y - 0.28) / -D.y : 1e3, d = wear ? 0.8 + 0.5 * fract(u1 * 23.) : 0.65, u = (at.x + D.x * d) / 1.15, id = floor(u), n = nHash(vec2(id, s * 37. + 1.)), mid0 = (id + 0.5 + (n - 0.5) * 0.2) * 1.15;
    if (e.y < 0.28) { c = vec3(0.34, 0.32, 0.29) * (0.55 + 1.2 * max(e.y, 0.)); sp.z = 0.; far = 1.; }
    else if (zp < min(2.3, z)) { vec2 q = vec2(at.x + D.x * zp - mid0, zp - d); c = vec3(0.46, 0.44, 0.40) * (1. - (wear ? 0.55 * step(0.2, n) * exp(-dot(q, q) * 14.) : 0.)); sp.z = 0.; far = 1.05; }
    if (!wear && n > 0.20) { // niski regał tuż za szybą
      vec2 m = at + D * 0.65; float hi = 0.95 + 0.35 * n; if (m.y < hi && m.y > 0.28 && abs(m.x - mid0) < 0.5) { far = 1.05; if (m.y > hi - 0.03 || abs(m.x - mid0) > 0.48) { c = vec3(0.27, 0.25, 0.23); sp.z = 0.; } else sp = vec3(m.x + n * 5., (m.y - 0.28) * 1.2, 0.75 + 0.35 * smoothstep(0.2, hi, m.y)); }
      else { float zt = D.y < -1e-3 ? (at.y - hi) / -D.y : 1e3; if (zt > 0.65 && zt < 1.1 && abs(at.x + D.x * zt - mid0) < 0.5) { c = vec3(0.42, 0.38, 0.32); sp.z = 0.; far = 1.05; } } }
    if (sp.z > 0.) c = stock(sp.xy, wear ? WEAR[int(k)] : RACK[int(k)], px) * sp.z;
    c *= warm * far;
    if (wear && n > 0.20 && d < z) { vec2 m = at + D * d; vec4 v = figure(vec2(m.x - mid0, m.y - 0.28), 6. + floor(fract(n * 13.) * 6.), mw * (1. + d * 0.5)); c = mix(c, v.rgb * warm * (1.12 - 0.15 * d), v.w * fd); }
    return c;
  }` : `// Lokal za witryną: sufit z punktami światła, regały albo wieszaki, manekiny. Położenie at (m wzdłuż ściany, m nad podłogą), fh wysokość kondygnacji, mw piksel w metrach. Pokoje i biura liczy glass.js.
  vec3 shopView(vec2 at, float fh, float s, float mw){
    vec3 V = normalize(vWPos - cameraPosition); vec2 T = vec2(-vWNor.z, vWNor.x); float vn = max(-dot(V, vWNor), 0.10), tx = dot(V.xz, T) / vn, ty = V.y / vn;
    float hc = fh - 0.35, zc = ty > 1e-3 ? max(hc - at.y, 0.) / ty : 1e3, zf = ty < -1e-3 ? at.y / -ty : 1e3, zb = 4.4, z = min(zb, min(zc, zf));
    vec2 h = at + vec2(tx, ty) * z; float unit = floor(at.x / 7.2), u1 = nHash(vec2(unit, s * 611. + 3.)), px = mw * (1. + z * 0.5), fd = 1. - smoothstep(0.06, 0.35, px); vec3 c, warm = mix(vec3(1., 0.86, 0.66), vec3(0.98, 0.97, 0.93), step(0.45, u1));
    if (zc <= zf && zc < zb) { vec2 g = vec2(fract(h.x / 1.8), fract(z / 2.4)); float L = rect(g, vec2(0.5), vec2(0.07, 0.05), vec2(px / 1.8, px / 2.4) + 0.01) * 2.2; c = vec3(0.40) + mix(0.02, L, fd) * 1.5; }
    else if (zf < zb) c = vec3(0.30, 0.26, 0.21) * (0.9 + 0.2 * step(0.5, fract(h.x / 0.6 + step(0.5, fract(z / 0.6)) * 0.5)));
    else if (u1 > 0.28 && h.y < 2.2) { int k = int(nHash(vec2(unit, s * 173. + 9.)) * 3.99); c = stock(h, u1 > 0.62 ? RACK[k] : WEAR[k], px) * (0.75 + 0.25 * smoothstep(0., 0.10, 2.2 - h.y)); }
    else if (u1 > 0.62) { // regały z towarem w stonowanych barwach
      vec2 q = vec2(h.x / 0.21, h.y / 0.42), g = fract(q); float n = nHash(floor(q) + s * 91.), kin = nHash(vec2(floor(h.x / 1.3), floor(q.y)) + s * 53.), good = step(0.14, g.y) * step(g.y, 0.50 + 0.40 * mix(n, kin, 0.6)) * step(0.07, g.x) * step(0.08, n);
      vec3 hue = goods(fract(kin * 7. + step(0.75, n) * 0.31)) * (0.8 + 0.4 * n); c = mix(vec3(0.33, 0.31, 0.28), mix(vec3(0.20, 0.17, 0.14), hue, good), step(h.y, 2.2) * step(0.04, fract(h.x / 1.3)) * fd); }
    else if (u1 > 0.28) { // wieszaki z ubraniami, nad nimi jasna ściana
      float q = h.x / 0.085, n = nHash(vec2(floor(q), s * 19.)), kin = nHash(vec2(floor(h.x / 0.9), s * 23.)), low = 0.55 + 0.35 * kin + 0.10 * n, rail = step(0.10, fract(h.x / 2.6)); c = vec3(0.44, 0.42, 0.39);
      vec3 hue = goods(fract(kin * 5. + step(0.8, n) * 0.4)) * (0.75 + 0.35 * n + 0.15 * sin(fract(q) * 6.28)); c = mix(c, vec3(0.16, 0.15, 0.14), rail * band(h.y, 1.66, 1.70, px) * fd); c = mix(c, hue, rail * step(low, h.y) * step(h.y, 1.62 - 0.05 * abs(fract(q) - 0.5)) * fd);
      vec2 po = vec2(fract(h.x / 2.6), h.y); c = mix(c, goods(kin) * 0.8 + 0.08, rect(po, vec2(0.55, 2.35), vec2(0.17, 0.38), vec2(px / 2.6, px) + 0.01) * step(0.5, u1) * fd); }
    else { float n = nHash(vec2(floor(h.x / 2.6), s * 77.)); vec2 g = vec2(fract(h.x / 2.6), h.y); c = vec3(0.40, 0.385, 0.36) * (0.75 + 0.3 * n); c = mix(c, mix(vec3(0.12, 0.13, 0.15), vec3(0.34, 0.25, 0.17), step(0.5, fract(n * 9.))), rect(g, vec2(0.5, 1.6), vec2(0.2, 0.6), vec2(px / 2.6, px) + 0.01) * step(0.4, n) * fd); }
    c *= warm * (0.45 + 0.75 * exp(-z * 0.16));
    { // manekiny na podeście metr za szybą
      vec2 m = at + vec2(tx, ty) * 0.9; float id = floor(m.x / 0.95), n = nHash(vec2(id, s * 37. + 1.)), x = abs((fract(m.x / 0.95) - 0.5) * 0.95 + (n - 0.5) * 0.25), y = m.y - 0.30, w = mw * 1.2 + 0.003, on = step(u1 > 0.62 ? 0.80 : 0.45, n) * fd;
      #define FIG(d_) (1. - smoothstep(-w, w, (d_)))
      vec3 top = goods(fract(n * 13.)), low = goods(fract(n * 31. + 0.2)) * 0.8; top = mix(vec3(dot(top, vec3(0.33))), top, 0.45) * (0.72 + 0.4 * smoothstep(0.16, 0., x)); low = mix(vec3(dot(low, vec3(0.33))), low, 0.35) * 0.75; // ubrania stonowane i zaokrąglone cieniem
      vec3 skin = vec3(0.50, 0.46, 0.41); float dress = step(0.6, fract(n * 47.));
      float torso = mix(mix(0.150, 0.118, smoothstep(0.86, 1.06, y)), 0.192, smoothstep(1.08, 1.36, y)) * (1. - 0.72 * smoothstep(1.37, 1.47, y)), arm = abs(x - 0.205 - 0.10 * (1.36 - y) * (0.6 + 0.8 * fract(n * 61.))) - 0.034;
      float legs = max(abs(x - 0.075) - mix(0.036, 0.068, smoothstep(0.05, 0.85, y)), max(-y, y - 0.90)), skirt = max(x - mix(0.25, 0.13, smoothstep(0.42, 0.98, y)), max(0.42 - y, y - 1.0));
      c = mix(c, dress > 0.5 ? skin : low, on * FIG(legs)); c = mix(c, skin, on * FIG(max(x - 0.042, max(1.42 - y, y - 1.58)))); c = mix(c, skin, on * FIG(length(vec2(x, (y - 1.65) * 0.74)) - 0.082));
      c = mix(c, fract(n * 71.) > 0.5 ? skin : top * 0.92, on * FIG(max(arm, max(0.82 - y, y - 1.37)))); c = mix(c, top * (0.92 + 0.12 * smoothstep(0.15, 0., x)), on * FIG(max(x - torso, max(0.84 - y, y - 1.47)))); if (dress > 0.5) c = mix(c, top * 0.95, on * FIG(skirt));
      c = mix(c, vec3(0.40, 0.38, 0.35) * (0.9 + 0.1 * step(0.28, m.y)), step(m.y, 0.30));
    }
    return c;
  }`}

  ${SASH_GLSL}
  ${VEIL_GLSL}
  ${SLADY_GLSL}

  // Zwykła zabudowa: okna, detal i zabrudzenia zależnie od epoki i strony. Wszystko w metrach względem przęsła.
  vec3 cityWall(vec3 wall, vec2 mt){
    float kind = mod(vFace.x, 4.), gr = floor(vFace.x / 4. + 0.01), era = mod(vFace.y, 8.), fin = floor(mod(vFace.y, 4096.) / 512. + 0.001), floors = floor(mod(vFace.y, 512.) / 8.), s = vKind.y;
    vec2 M = vFace.zw, dm = max(fwidth(vBay) * M, vec2(1e-3)); float mw = max(fwidth(mt.x), fwidth(mt.y)); dm = min(dm, vec2(3.));
    float fine = 1. - smoothstep(0.03, 0.11, mw), mid = 1. - smoothstep(0.30, 1.0, max(dm.x / M.x, dm.y / M.y) * 1.4), y = vWPos.y;
    float extra = step(1.5, uTex), deep = extra * (1. - smoothstep(0.045, 0.075, mw)); // extra: ustawienia wysokie i ultra, niższe zostają przy tańszych oknach; deep: okna z pełną głębią, do ok. 40 m
    bool yard = kind > 1.5 && kind < 2.5, blind = kind > 2.5, stairs = yard && gr > 2.5 && gr < 3.5, ground = vBay.y < (stairs ? 0.93 : 1.) && y < M.y + 0.4;
    vec2 vb = vBay; if (stairs && vb.y > 0.93) vb.y -= 0.5;   // okna klatki schodowej leżą na półpiętrach
    vec2 cell = floor(vb), f = vb - cell, p = vec2((f.x - 0.5) * M.x, f.y * M.y);
    float rnd = h21(cell + s * 917.), colr = h21(vec2(cell.x, 7.) + s * 331.), lum = dot(wall, vec3(0.3, 0.6, 0.1)), look = fract(s * 23.7);
    vec3 light = min(wall * 1.20 + 0.03, vec3(0.86)), dark = wall * 0.62;

    // --- otwór okienny ---
    float W = 1.16, S = 0.24, H = 0.80, rec = 0.24, top = step(floors - 1.5, cell.y);
    if (era < 1.5) { ${zamek ? 'S = 0.19; H = 0.82 - 0.10 * top; if (M.x > 3.3) { W = 1.7; S = 0.22; H -= 0.06; }' : 'H -= 0.07 * top;'} }
    else if (era < 2.5) { W = 1.44; S = 0.25; H = 0.77; rec = 0.26; }
    else if (era < 3.5) { W = M.x * mix(0.56, 0.74, step(0.4, look)); S = 0.29; H = 0.80; rec = 0.09; }
    else if (era < 4.5) { W = M.x * mix(0.46, 0.66, step(0.4, colr)); S = colr > 0.62 ? 0.05 : 0.28; H = 0.82; rec = 0.16; }
    else if (era < 5.5) { W = M.x * 0.74; S = 0.20; H = 0.86; rec = 0.20; }
    else { W = 0.95; S = 0.50; H = 0.78; rec = 0.08; }
    if (yard && era < 2.5) { W = 1.06; S = 0.27; H = 0.77; rec = 0.15; }
    if (gr > 3.5 && !ground) S = 0.035;                        // balkon: okno do podłogi
    if (stairs && cell.y > 0.5 - step(0.93, vBay.y)) { W = 0.95; S = 0.44; H = 0.84; }
    bool shop = ground && gr > 1.5 && gr < 2.5, door = ground && gr > 2.5 && gr < 3.5;
    if (ground && !shop) S = max(S, 0.31);
    if (shop) { W = M.x - 0.42; S = 0.14; H = 0.82; rec = 0.12; }
    float dw = yard || era > 5.5 ? 1.15 : era < 1.5 ? 2.2 : 1.7;
    if (door) { W = dw; S = -0.2; H = min(0.86, (era < 1.5 && !yard ? 3.0 : 2.45) / M.y); rec = era < 1.5 ? 0.35 : 0.16; }
    W = min(W, M.x - 0.36); vec2 a = vec2(W * 0.5, (H - S) * M.y * 0.5), c = vec2(0., (H + S) * M.y * 0.5); float y0 = S * M.y, y1 = H * M.y;
    if (cell.y > floors - 0.5) { S = 0.09; H = 0.90; W = M.x - 0.40; rec = 0.10; a = vec2(W * 0.5, (H - S) * M.y * 0.5); c = vec2(0., (H + S) * M.y * 0.5); y0 = S * M.y; y1 = H * M.y; } // okno lukarny
    float st = door && extra > 0.5 ? (era < 1.5 && !yard ? 0.04 : 0.14) : 0.; if (st > 0.) { y0 = st; a.y = (y1 - y0) * 0.5; c.y = (y1 + y0) * 0.5; } if (st > 0.1) rec = 0.38; // próg: drzwi zaczynają się nad stopniem; stopień leży w niszy, w licu ściany, bo nie ma kolizji
    ${NEW_LOOK ? 'if (!shop && !door && cell.y < floors - 0.5) rec = max(rec * 1.3, 0.17);' : ''}
    float spare = yard && era < 5.5 && !door && !stairs ? lot(cell.x + 300., s) : 0.; // pusty pion okien na podwórku; ten sam los zna przyziemie.js
    bool none = blind || fin > 4.5 || M.x < 1.0 || W < 0.5 || (ground && gr > 0.5 && gr < 1.5) || spare > ${BLANK} || (era > 5.5 && !door && colr > 0.45) || (stairs && !door && cell.y > floors - 1.5);
    float win = none ? 0. : rect(p, c, a, dm), area = none ? 0. : W * (y1 - y0) / (M.x * M.y);
    vec3 V = normalize(vWPos - cameraPosition); vec2 T = vec2(-vWNor.z, vWNor.x); float vn = max(-dot(V, vWNor), mix(0.12, 0.05, deep)); vec2 D = vec2(dot(V.xz, T), V.y) / vn * mid; // promień przesuwa się o grubość muru
    bool pane_ = win > 0.999 && mid > 0.999 && rect(p + D * rec, c, a, dm) > 0.999; // sama szyba: tynku, cegły i detalu tu nie widać, więc ich nie liczymy (ok. jednej piątej ściany)
    float rough = 0.5, streak = 0.5; if (!pane_) {
      // --- wykończenie ściany ---
      float mat = fract(s * 57.31); bool bloc = era > 2.5 && era < 3.5;
      kL = -1; vec2 at = mt + s * 37.;
      if (fin < 0.5 && era < 2.5 && kind > 1.5) { // podwórka i ściany ślepe starych domów: każdy dom ma własny stopień zniszczenia
        if (mat < 0.32) ${skin('tynk-odpryski', 1, 0.9, 1.6)} else if (mat < 0.58) ${skin('tynk-do-cegly', 0.65, 0.8, 0.9)} else if (mat < 0.82) ${skin('tynk-zacieki', 1.1, 1, 1.4)} else ${skin('tynk-stary', 1, 0, 1.4, false, 0.5)}
      } else if (fin < 0.5 || abs(fin - 4.) < 0.5) {
        if (bloc && kind < 1.5 && mat > 0.72 && ground) { ${skin('plytki-biale', 0.9, 0.7, 1.2, true)} at = mt; } // kafelki na parterach bloków
        else if (bloc && mat < 0.36) ${skin('beton-plukany', 0.42, 0.5, 1.2)} else if (bloc && mat < 0.72) { ${skin('beton-plyty', 1.3, 1, 1.6, true)} at = mt; }
        else if (!bloc && mat < 0.55) ${skin('tynk-drobny', 1.5, 1, 1.5)} else if (bloc) ${skin('beton', NEW_LOOK ? 1.2 : 0.8, 0, NEW_LOOK ? 2 : 1.4)} else ${skin('tynk', NEW_LOOK ? 1.6 : 1, 0, NEW_LOOK ? 2 : 1.4)}
      }
      texSkin(wall, at, mw);
      if (fin > 0.5 && fin < 1.5) wall = bricks(wall, mt, mw, s);
      else if (fin > 1.5 && fin < 2.5) { // płyty piaskowca
        vec2 q = mt / vec2(0.92, 0.46); q.x += 0.5 * mod(floor(q.y), 2.); vec2 b = abs(fract(q) - 0.5); float fd = 1. - smoothstep(0.06, 0.30, mw), h = nHash(floor(q) + s * 7.);
        wall *= 1. + ((h - 0.5) * 0.20 * vec3(0.8, 1., 1.25) + (nFbm(mt * vec2(0.8, 3.)) - 0.5) * 0.10) * fd; wall *= 1. - 0.30 * max(smoothstep(0.475, 0.49, b.y), smoothstep(0.488, 0.494, b.x)) * fine; texBlock(wall, ${TEX.kamien}, mt, floor(q), mw, 0.35, 1.2);
        wall = mix(wall, wall * vec3(0.72, 0.70, 0.68), smoothstep(0.52, 0.80, nFbm(vec2(mt.x * 0.5, mt.y * 0.16) + s * 31.)) * 0.5);
      } else if (fin > 2.5 && fin < 3.5) {
        vec2 q = vec2(mt.x / 1.25, mt.y / 0.62), b = abs(fract(q) - 0.5); wall *= 1. + (nHash(floor(q)) - 0.5) * 0.07 * mid; wall *= 1. - 0.35 * max(smoothstep(0.482, 0.49, b.y), smoothstep(0.491, 0.496, b.x)) * fine; texBlock(wall, ${TEX.granit}, mt, floor(q), mw, 0.6, 0.8);
      }
      else if (fin > 4.5) { // mansarda: blacha na rąbek
        float g = fract(mt.x / 0.52); wall *= 1. + (nHash(vec2(floor(mt.x / 0.52), floor(y / 1.6) + s * 9.)) - 0.5) * 0.14 * mid; wall *= 1. + fine * (0.45 * band(g, 0., 0.06, mw / 0.52) - 0.4 * band(g, 0.06, 0.13, mw / 0.52)); }
      rough = nFbm(mt * 0.42 + s * 91.); streak = nVal(vec2(mt.x * 1.9 + 1.4 * rough, mt.y * 0.09 + s * 40.)); if (kind > 1.5) streak = mix(streak, nVal(vec2(mt.x * 0.63 + rough, mt.y * 0.05 + s * 9.)), 0.45) * (0.62 + 0.70 * nVal(mt * vec2(0.23, 0.17) + s * 3.)); wall *= ${NEW_LOOK ? '0.76 + 0.46 * rough' : '0.90 + 0.20 * rough'};
      if (kind > 1.5) {
        wall = mix(wall, vec3(lum) * vec3(1.075, 0.965, 0.875), fin > 3.5 ? 0.12 : 0.58) * (0.90 - 0.16 * smoothstep(0.45, 0.85, streak) - 0.10 * smoothstep(0.5, 0.75, rough));
        if (era < 2.5 && fin < 0.5) { // odpadnięty tynk odsłania cegłę, najczęściej przy ziemi
          float th = 0.735 - 0.13 * exp(-y / 1.1) - 0.05 * step(0.6, look), m = smoothstep(th, th + 0.012, rough + (nVal(mt * 5.) - 0.5) * 0.06);
          if (m > 0.) wall = mix(mix(wall, vec3(0.30, 0.29, 0.27), smoothstep(0., 0.6, m)), bricks(vec3(0.235, 0.135, 0.10), mt, mw, s) * mix(0.72, 1., smoothstep(th + 0.01, th + 0.05, rough)), smoothstep(0.5, 1., m));
        }
        if (era < 3.5 && (fin < 0.5 || abs(fin - 4.) < 0.5)) { // podwórko i ściana ślepa: łaty po naprawach, rysy, zielony nalot przy ziemi
          float flake = nFbm(mt * vec2(1.7, 1.25) + s * 57.) + (streak - 0.5) * 0.10 + ((nVal(mt * 8.3) - 0.5) * 0.085 + (nVal(mt * 21.) - 0.5) * 0.05) * mid, peel = smoothstep(0.605, 0.615 + mw * 0.1, flake) * (1. - 0.6 * smoothstep(3., 9., y)) * mix(0.15, 1., step(0.45, fract(s * 43.7))); // farba odchodzi płatami: jaśniejszy tynk z cieniem na górnej krawędzi
          wall = mix(wall, vec3(lum) * vec3(1.20, 1.09, 0.95), 0.45 * peel * mid); wall *= 1. - 0.20 * fine * step(0.45, fract(s * 43.7)) * band(flake, 0.592, 0.608, 0.005 + mw * 0.1);
          vec2 q = mt / vec2(2.7, 1.7) + s * 13., e = abs(fract(q) - 0.5); float h = nHash(floor(q)), k = 0.16 + 0.26 * fract(h * 37.), patchy = step(0.80, h) * (1. - smoothstep(k, k + 0.02, max(e.x, e.y + (streak - 0.5) * 0.12)));
          wall *= 1. + patchy * mix(-0.20, 0.20, fract(h * 91.)) * mid; wall = mix(wall, vec3(dot(wall, vec3(0.333))), 0.5 * patchy);
          wall *= 1. - 0.17 * fine * step(nHash(floor(q * 0.5) + 5.), 0.22) * (1. - smoothstep(0.003, 0.006 + mw * 0.12, abs(rough - 0.47)));
          wall = mix(wall, vec3(lum) * vec3(0.62, 0.72, 0.42), 0.42 * smoothstep(1.5, 0.05, y + (rough - 0.5) * 2.6) * smoothstep(0.35, 0.8, streak + 0.15));
        }
        if (y < 2.4) { float tide = y - 0.50 - 0.75 * nVal(vec2(mt.x * 0.55, s * 61.)) - 0.55 * (nFbm(mt * 1.7 + s * 5.) - 0.5) - 0.16 * (nVal(mt * 9.) - 0.5) * mid; wall *= mix(vec3(0.62, 0.605, 0.58), vec3(1.), smoothstep(-0.55, 0.10, tide)); // wilgoć podchodzi od ziemi
        if (era < 3.5) wall += vec3(0.050, 0.048, 0.045) * mid * exp(-tide * tide / 0.012) * smoothstep(0.42, 0.7, nVal(mt * 3.1)); } // biały wykwit soli na granicy zawilgocenia
      } else { // od ulicy: przygaszona biel tynku, zacieki spod dachu, kurz i rozbryzg nad chodnikiem
        wall = mix(wall, wall * vec3(0.80, 0.785, 0.745), smoothstep(0.40, 0.75, lum)); wall *= 0.97 - 0.12 * smoothstep(0.50, 0.9, streak);
        if (floors * M.y - y < 7.) { float drip = smoothstep(0.35, 0.80, nVal(vec2(mt.x * 3.3, mt.y * 0.12 + s * 23.))); wall *= 1. - 0.24 * drip * exp(-max(0., floors * M.y - y) / 1.6); }
        wall *= mix(vec3(0.74, 0.72, 0.69), vec3(1.), smoothstep(0., 0.75, y + (rough - 0.5) * 0.9));
      }
      if (extra > 0.5) wall = blind ? gable(wall, mt, floors * M.y, s, era, fin, mw) : marks(wall, mt, floors * M.y, M.y, s, era, fin, kind, ground && gr > 0.5 && gr < 3.5, mw); /* slady.js */
      if (spare > ${BRICKED} && extra > 0.5 && era < 3.5 && fin < 4.5 && !(ground && gr > 0.5) && cell.y < floors - 0.5) { // zamurowane okno: płytka wnęka z innego tynku albo z gołej cegły
        float br = rect(p, c, a, dm), lip = br - rect(p, c + vec2(0., -0.045), a - vec2(0.03, 0.045), dm); wall = mix(wall, fract(rnd * 13.7) < 0.3 ? bricks(vec3(0.235, 0.135, 0.10), mt, mw, s) : wall * mix(vec3(0.86, 0.85, 0.83), vec3(1.10, 1.09, 1.07), step(0.5, fract(rnd * 29.))), br * mid * 0.85); wall *= 1. - 0.42 * lip * fine; }
      if (extra > 0.5) { // każdy dom ma trochę inny odcień; ślady wieku widać dopiero z bliska
        wall *= mix(vec3(1.025, 1., 0.965), vec3(0.975, 1., 1.03), fract(s * 17.7)) * (0.965 + 0.07 * fract(s * 29.3)); if (st > 0.) wall = mix(wall, vec3(0.30, 0.285, 0.26), rect(p, vec2(0., st * 0.5), vec2(a.x, st * 0.5), dm));
        float belt = kind < 1.5 && era < 1.5 && look > 0.45 && cell.y < floors - 1.5 ? (p.y < 0.10 ? (ground ? 9. : 0.10 - p.y) : M.y + 0.10 - p.y) : 9.; wall = aged(wall, mt, p, a, y0, belt, cell, s, mw, !none && !shop && !door, fin < 0.5 || abs(fin - 4.) < 0.5, kind < 1.5 && era < 3.5);
      }
    }
    if (mid < 0.003) { // daleko: sama średnia, bez detalu, którego i tak nie widać
      float sh = era > 4.5 && era < 5.5 ? 0.42 : 0.36; gWin = area * 0.92; gRnd = 0.5; gLit = sh * 0.50 * gWin; gLamp = vec3(1.0, 0.76, 0.50);
      return mix(wall, vec3(0.1315, 0.1385, 0.142), area);
    }

    // --- detal wokół okien ---
    float soft = max(dm.x, dm.y) + 0.012, shade = 0., dusk = 0.;
    if (!pane_ && kind < 1.5) {
      if (era < 1.5) {
        if (ground) { // boniowany parter
          vec2 q = vec2(mt.x / 1.15, (y - 0.5) / 0.40); q.x += 0.5 * mod(floor(q.y), 2.); vec2 g = fract(q); float on = step(0.5, y) * fine;
          wall *= 1. - 0.42 * on * max(1. - smoothstep(0.03, 0.09, g.y), (1. - smoothstep(0.010, 0.026, g.x))) + 0.14 * on * band(g.y, 0.90, 0.99, 0.02);
        } else if (!none && look > ${zamek ? '-1.' : '0.28'}) {
          float m = mid * smoothstep(0.02, 0.0, win), rich = step(0.60, look), first = step(abs(cell.y - 1.), 0.1);
          float frame = rect(p, c, a + 0.17, dm); wall = mix(wall, light, frame * m); shade = max(shade, relief(p, c, a + 0.17, 0.05, soft) * (1. - frame)); wall *= 1. - 0.25 * m * fine * (frame - rect(p, c, a + 0.14, dm));
          float cy = y1 + 0.30; dusk = eaves(p, vec2(0., cy), vec2(a.x + 0.30, 0.075), 0.26); shade = max(shade, relief(p, vec2(0., cy), vec2(a.x + 0.30, 0.075), 0.20, soft) * (1. - rect(p, vec2(0., cy), vec2(a.x + 0.30, 0.075), dm))); wall = mix(wall, light * 1.03, rect(p, vec2(0., cy), vec2(a.x + 0.30, 0.075), dm) * m); wall *= 1. - 0.34 * m * rect(p, vec2(0., cy - 0.13), vec2(a.x + 0.24, 0.05), dm) * 0.6; // nadproże z cieniem
          if (rich > 0.5 && y1 + 0.85 < M.y + 0.12) { // naczółek trójkątny lub odcinkowy
            float w = a.x + 0.30, k = abs(p.x) / w, arch = fract(look * 7.) > 0.5 ? 1. - k : sqrt(max(0., 1. - k * k)), t = cy + 0.09 + 0.34 * arch, on = first * m * step(k, 1.);
            float body = smoothstep(0., dm.y, p.y - cy - 0.07) * (1. - smoothstep(0., dm.y, p.y - t)); wall = mix(wall, light, body * on); wall *= 1. - 0.24 * on * body * (1. - smoothstep(0.05, 0.05 + dm.y, t - p.y - 0.06) * 0.) * smoothstep(0.05, 0.07, t - p.y);
          }
          if (rich > 0.5) { float pn = rect(p, vec2(0., y0 * 0.5), vec2(a.x, y0 * 0.24), dm) * step(cell.y, 2.5) * m; wall *= 1. + 0.10 * pn; wall *= 1. - 0.22 * fine * (pn - rect(p, vec2(0., y0 * 0.5), vec2(a.x - 0.05, y0 * 0.24 - 0.05), dm) * step(cell.y, 2.5) * m); }
        }
        ${DEKOR}
        if (look > 0.45 && fin < 4.5 && cell.y < floors - 0.5) wall *= 1. - 0.20 * mid * smoothstep(0.35, 0.8, streak) * exp(-(p.y < 0.10 ? 0.10 - p.y : 0.10 + M.y - p.y) / 0.5);
        if (look > 0.45 && fin < 4.5 && cell.y < floors - 0.5) { dusk = max(dusk, max(eaves(p, vec2(0., 0.15 + M.y), vec2(50., 0.05), 0.20) * step(cell.y, floors - 2.5), ground ? 0. : eaves(p, vec2(0., 0.15), vec2(50., 0.05), 0.20))); shade = max(shade, max(relief(p, vec2(0., 0.15 + M.y), vec2(50., 0.05), 0.12, soft) * step(cell.y, floors - 2.5), ground ? 0. : relief(p, vec2(0., 0.15), vec2(50., 0.05), 0.12, soft) * (1. - band(p.y, 0.10, 0.20, dm.y)))); }
        if (!ground && look > 0.45 && fin < 4.5 && cell.y < floors - 0.5) wall *= 1. + mid * (0.12 * band(p.y, 0.10, 0.20, dm.y) - 0.22 * band(p.y, 0.02, 0.09, dm.y)); // gzyms kordonowy
      } else if (era < 2.5 && !ground && !none) {
        float m = mid * smoothstep(0.02, 0., win), fr = rect(p, c, a + 0.15, dm); wall = mix(wall, mix(light, vec3(0.60, 0.53, 0.42), 0.35), fr * m); shade = max(shade, relief(p, c, a + 0.15, 0.08, soft) * (1. - fr)); wall *= 1. - 0.28 * m * fine * (rect(p, c + vec2(0., -0.05), a + 0.19, dm) - fr);
        if (look > 0.5) { float e = M.x * 0.5 - abs(p.x); wall *= 1. + mid * (0.09 * (1. - smoothstep(0.18, 0.18 + dm.x, e)) - 0.26 * band(e, 0.18, 0.23, dm.x)); } // lizeny między oknami
      } else if (era > 2.5 && era < 3.5) {
        float pan = fract(look * 5.3); vec3 tint = pan < 0.3 ? vec3(0.30, 0.33, 0.34) : pan < 0.5 ? vec3(0.42, 0.27, 0.16) : pan < 0.65 ? vec3(0.22, 0.33, 0.38) : pan < 0.8 ? vec3(0.50, 0.44, 0.26) : wall * 0.82;
        if (!ground && !none) wall = mix(wall, tint * (0.92 + 0.16 * colr), band(p.y, y0, y1, dm.y) * 0.85 * mid);  // pas międzyokienny
        wall *= 1. - 0.38 * fine * max(1. - smoothstep(0.012, 0.03, p.y), 1. - smoothstep(0.012, 0.03, M.x * 0.5 - abs(p.x)));
      } else if (era > 3.5 && era < 4.5) {
        vec3 clad = fract(look * 3.1) > 0.5 ? vec3(0.30, 0.17, 0.09) : vec3(0.20, 0.21, 0.22); float strip = step(0.62, h21(vec2(cell.x, 3.) + s)) * step(0.5, cell.y);
        float bd = fract(mt.x / 0.14); wall = mix(wall, clad * (0.85 + 0.3 * nVal(vec2(floor(mt.x / 0.14) * 3.1, mt.y * 0.8))) * (1. - 0.45 * fine * step(0.93, bd)), strip * mid * band(p.y, y0, y1, dm.y));
        wall *= 1. - 0.30 * mid * band(p.y, 0., 0.05, dm.y);
      } else if (era > 4.5 && era < 5.5) wall *= 1. - 0.34 * mid * max(1. - smoothstep(0.02, 0.02 + dm.y, p.y), 1. - smoothstep(0.015, 0.015 + dm.x, M.x * 0.5 - abs(p.x)));
    }
    vec3 sill = era < 2.5 && kind < 1.5 ? light * 1.04 : vec3(0.17, 0.165, 0.16) * (fract(look * 9.) > 0.5 ? 1. : 2.6);
    if (!pane_ && !none && !door && !shop) { // parapet blaszany lub kamienny, pod nim zaciek
      float on = mid * step(0.1, S); wall *= 1. - on * (0.30 * rect(p, vec2(0., y0 - 0.13), vec2(a.x + 0.10, 0.05), dm) + (kind > 1.5 ? 0.22 : 0.12) * step(p.y, y0) * step(abs(p.x), a.x + 0.12) * exp((p.y - y0) * 1.7) * smoothstep(0.35, 0.8, streak));
      float sl = rect(p, vec2(0., y0 - 0.04), vec2(a.x + 0.10, 0.04), dm); wall = mix(wall, sill, on * sl); dusk = max(dusk, eaves(p, vec2(0., y0 - 0.04), vec2(a.x + 0.10, 0.04), 0.16) * step(0.1, S)); shade = max(shade, relief(p, vec2(0., y0 - 0.04), vec2(a.x + 0.10, 0.04), 0.09, soft) * (1. - sl) * step(0.1, S));
    }
    // Rury spustowe na granicach przęseł, skrzynki i kratki przy ziemi.
    if (!pane_ && era < 3.5 && M.x > 1. && fin < 4.5 && cell.y < floors - 0.5) {
      float id = floor(vBay.x + 0.5), hp = h21(vec2(id, 11.) + s * 71.), px = (vBay.x - id) * M.x; // przy szerszym odstępie rur mniej niż przęseł
      if (hp > (yard ? 0.80 : 0.94) && !(vFace.y > 4095.5 && extra > 0.5)) { // malowana tylko tam, gdzie nie ma prawdziwej
        float r = 0.062, pipe = 1. - smoothstep(r - dm.x * 0.5, r + dm.x * 0.5, abs(px)), q = clamp(px / r, -1., 1.), joint = step(fract(y / 2.1), 0.025);
        wall *= 1. - 0.30 * mid * band(px, r, r + 0.09, dm.x); wall = mix(wall, vec3(0.30, 0.31, 0.32) * (fract(hp * 77.) > 0.5 ? 1. : 0.55) * (0.62 + 0.55 * sqrt(max(0., 1. - q * q)) - 0.22 * q + 0.3 * joint), pipe * mid); }
    }
    if (!pane_ && yard && ground && colr > 0.66 && gr < 0.5 && M.x * 0.5 - 0.80 > (none ? -9. : a.x)) { // skrzynka elektryczna albo gazowa
      vec2 bc = vec2(M.x * 0.5 - 0.42, 1.15), bh = colr > 0.8 ? vec2(0.24, 0.32) : vec2(0.30, 0.42); float bx = rect(p, bc, bh, dm); vec3 k = colr > 0.8 ? vec3(0.42, 0.33, 0.07) : vec3(0.36, 0.37, 0.36);
      wall *= 1. - 0.35 * mid * rect(p, bc + vec2(0.03, -0.05), bh + 0.03, dm); wall = mix(wall, k * (1. - 0.35 * fine * (1. - rect(p, bc, bh - 0.025, dm))) * (1. - 0.4 * fine * rect(p, bc + vec2(0.14, 0.), vec2(0.018, 0.05), dm)), bx * mid);
    }
    if (!pane_ && kind > 1.5 && kind < 2.5 && !ground && !none && fract(rnd * 71.) > 0.955) { // klimatyzator pod oknem
      vec2 bc = vec2(0., 0.34), q = (p - bc - vec2(-0.12, 0.)) / 0.21; float bx = rect(p, bc, vec2(0.42, 0.29), dm); wall *= 1. - 0.4 * mid * rect(p, bc + vec2(0.05, -0.07), vec2(0.45, 0.3), dm);
      wall = mix(wall, vec3(0.62, 0.62, 0.59) * mix(1., dot(q, q) < 1. ? 0.45 + 0.2 * sin(dot(q, q) * 26.) : 1., fine), bx * mid);
    }
    ${NEW_LOOK ? `// W cieniu też widać kształt: gzymsy, ramy i parapety zasłaniają część nieba, przy krawędzi otworu i pod okapem jest ciemniej, a nad gzymsem jaśniej.
    float rim = none ? 0. : rect(p, c - vec2(0., 0.05), a + 0.20, dm + 0.20) * (1. - win), crown = exp(-max(0., floors * M.y - y) / 1.1) * step(kind, 2.5);
    gSun = 1. - shade * mid; gAmb = (1. - 0.60 * dusk * mid) * (1. - 0.34 * shade * mid) * (1. - 0.26 * rim * mid) * (1. - 0.38 * crown) * (1. + clamp(gRel.y * 0.95, -0.36, 0.36) * (1. - win));` : 'gSun = 1. - shade * mid; gAmb = (1. - 0.42 * dusk * mid) * (1. + clamp(gRel.y * 0.55, -0.22, 0.22) * (1. - win));'}
    if (win * mid <= 0.001 && mid > 0.999) return wall;

    // --- szyba w głębi ościeża: promień przesuwa się o grubość muru ---
    vec2 sh = D * rec, q = p + sh, lp = vec2(q.x + a.x, q.y - y0) / vec2(W, y1 - y0);
    float inside = rect(q, c, a, dm); vec3 reveal = wall * (q.y > y1 ? 0.42 : q.y < y0 ? 1.02 : 0.70);
    float sunWall = gSun, sunRim = 0.;
    { // słońce wpada przez otwór: kreśli skośny cień na szybie, świeci na parapet i na jedno ościeże
      vec2 far = (sign(sh + 1e-5) * a + c - p) / (sh + sign(sh + 1e-5) * 1e-4); float t = clamp(min(far.x, far.y), 0., 1.); vec2 hit = p + sh * t; bool side = far.x < far.y;
      float open_ = rect(q + gLs * rec, c, a, dm + 0.02), rim = rect(hit + gLs * rec * t, c, a, dm + 0.02) * (side ? (gLs.x * sh.x < 0. ? min(abs(gLs.x), 1.5) : 0.) : sh.y < 0. ? min(gLs.y, 1.5) : 0.);
      gSun = mix(gSun, mix(rim, open_, inside), win * mid); sunRim = rim;
      if (deep > 0.) { vec3 niche = side ? wall * 0.80 : sh.y < 0. ? (door ? vec3(0.36, 0.34, 0.31) : sill * 1.15) : wall * 0.50; reveal = mix(reveal, niche * (1. - 0.32 * t * t), deep); } // w głębi ościeża ciemniej, dół to blacha parapetu albo próg
      vec2 in_ = max(vec2(a.x - abs(q.x), y1 - q.y), 0.); gAmb = mix(gAmb, inside * (1. - 0.52 * exp(-in_.y / (rec * 1.5))) * (1. - 0.30 * exp(-in_.x / (rec * 0.8))) + 1. - inside, win * mid); }
    float share = era > 4.5 && era < 5.5 ? 0.42 : 0.36, tone = fract(rnd * 41.3), office = step(4.5, era) * step(era, 5.5), on;
    gRnd = rnd; gDet = mid; gCell = lp; if (office > 0.5) gKind = ${GLASS.OFFICE}.;
    if (door) {
      bool gate = era < 1.5 && !yard; vec3 paint = fract(s * 5.3) > 0.55 ? vec3(0.17, 0.085, 0.045) : fract(s * 5.3) > 0.25 ? vec3(0.055, 0.10, 0.075) : vec3(0.13, 0.13, 0.135); if (yard || era > 5.5) paint = mix(paint, vec3(0.20, 0.21, 0.20), 0.6);
      float split = gate ? 0.74 : yard ? 2. : 0.84, leaves = yard ? 1. : 2., lx = fract(lp.x * leaves), ly = clamp(lp.y / split, 0., 1.); vec2 lw = dm / vec2(W, y1 - y0);
      if (texNear(mw) && era < 3.5 && fract(s * 91.7) < 0.75) { // drzwi z modelu: nic nie ważą, bo to płaskie zdjęcie z wypukłością w zagłębieniu wnęki
        vec2 dv = vec2(clamp(lp.x, 0.006, 0.994), 1. - clamp((y0 + lp.y * (y1 - y0)) / y1, 0.006, 0.994)) * 0.5, sc = vec2(W * 2., y1 * 2.); dv += gate ? vec2(0.) : yard ? vec2(0.5, 0.) : era < 2.5 ? vec2(0., 0.5) : vec2(0.5);
        vec4 t = texUnpack(textureGrad(tMat, vec3(dv, ${TEX.drzwi}.), gdx / sc, gdy / sc));
        float k = fract(s * 17.9); vec3 oil = k < 0.3 ? vec3(0.24, 0.11, 0.045) : k < 0.55 ? vec3(0.05, 0.115, 0.08) : k < 0.75 ? vec3(0.16, 0.035, 0.03) : k < 0.88 ? vec3(0.06, 0.09, 0.15) : vec3(0.11, 0.065, 0.04); if (yard) oil = mix(oil, vec3(0.17, 0.18, 0.18), 0.35);
        float pane2 = yard ? 0. : 1. - smoothstep(0.12, 0.26, t.w); vec3 frame = fract(s * 29.3) < 0.55 ? vec3(0.50, 0.47, 0.41) : oil * 1.25; vec3 leaf2 = mix(mix(oil, frame, smoothstep(0.48, 0.62, t.w)), vec3(0.14, 0.10, 0.07), smoothstep(0.78, 0.92, t.w)) * mix(1., t.x, 0.9);
        leaf2 = mix(paint, leaf2, texOn()); pane2 *= texOn(); gRel = mix(gRel, vec2(t.y, -t.z) * 1.6 * texOn(), inside); gGlass *= pane2; gWin = win * inside * mid * pane2; gLit = 0.55 * gWin; gLamp = vec3(1., 0.78, 0.48);
        return mix(wall, mix(reveal, mix(leaf2, vec3(0.045, 0.05, 0.055), pane2), inside), win * mid); }
      vec2 pn = vec2(lx, fract(ly * 3.)); float pan = band(pn.x, 0.16, 0.84, lw.x * leaves) * band(pn.y, 0.10, 0.88, lw.y * 3.);
      vec3 leaf = paint * (0.9 + 0.2 * nVal(vec2(q.x * 30., q.y * 1.5))) * (1. - 0.28 * pan) * (1. - 0.5 * deep * fine * (pan - band(pn.x, 0.16, 0.84, lw.x * leaves) * band(fract((ly + 0.012) * 3.), 0.10, 0.88, lw.y * 3.))) * (1. - 0.45 * deep * (thin(a.x - abs(q.x), 0.012, dm.x) + thin(y1 - q.y, 0.012, dm.y))) * (1. - 0.5 * fine * (1. - smoothstep(0.01, 0.03, abs(lx - (leaves > 1.5 ? 0. : -1.)))));
      float glassy = step(split, lp.y); if (!gate && ly > 0.36) glassy = max(glassy, pan * step(0.35, ly) * (yard ? step(0.66, ly) : 1.));
      float grille = gate ? max(step(0.90, fract(q.x / 0.16)), step(0.9, fract(length(q - vec2(0., split * (y1 - y0))) / 0.28))) * fine : 0.;
      vec3 pane = mix(leaf, mix(vec3(0.045, 0.05, 0.055), vec3(0.03), grille), glassy); pane = mix(pane, vec3(0.55, 0.50, 0.38), fine * rect(q, vec2(W * 0.06 + (leaves < 1.5 ? W * 0.32 : 0.), 1.05), vec2(0.02, 0.09), dm) );
      gGlass *= glassy * (1. - grille); gWin = win * inside * mid; gLit = glassy * 0.55 * gWin; gLamp = vec3(1., 0.78, 0.48); return mix(wall, mix(reveal, pane, inside), win * mid);
    }
    float kindOf = shop ? 3. : stairs ? 2. : office, fr = shop || office > 0.5 ? 0.045 : 0.075, ph = y1 - y0, fd = shop || office > 0.5 ? 0.035 : 0.06, zc = rec + (office > 0.5 ? 0.05 : 0.11); vec2 lc = lp, qC = p + D * zc; if (deep > 0.) lc = mix(lp, vec2(qC.x + a.x, qC.y - y0) / vec2(W, ph), deep); // zasłona wisi za szybą, więc przesuwa się względem ramy
    vec4 thing = vec4(0.); vec3 clothCol = vec3(1.), pane = vec3(0.022, 0.024, 0.025); float clothLit = 0., ajar = 0., skrz = 0., ck = fract(rnd * 7.7), sway = sin(uTime * (0.5 + ck) + rnd * 40.) * step(0.72, fract(rnd * 19.)) * 0.035;
    if (shop) { pane = vec3(0.10); gRoom = shopView(vec2(vWPos.x * T.x + vWPos.z * T.y, q.y), M.y, s, mw); gIn = fine; }
    else {
      vec4 v = stairs ? vec4(0.) : veil(clamp(lc, 0., 1.), vec2(W, ph), rnd, office > 0.5 ? h21(vec2(floor(cell.x / 3.), cell.y) + s * 271.) : home(cell, s), office, mw, sway); clothLit = v.a; clothCol = v.rgb; /* zasłona, roleta, żaluzja albo nic: okna.js */
      pane = mix(pane, v.rgb * ${NEW_LOOK ? 'mix(0.72, 1.05, fract(rnd * 29.7))' : '0.62'}, v.a * mid);
      if (extra > 0.5 && !stairs && office < 0.5 && gr < 3.5 && fine > 0. && fract(rnd * 43.3) < 0.46) { thing = sillThings(vec2(lp.x * W, lp.y * ph), W, rnd, mw, fr); pane = mix(pane, thing.rgb, thing.a); } /* doniczki, lampy, książki na parapecie */
      if (extra > 0.5 && fract(rnd * 53.1) > 0.93 && !stairs && !ground && office < 0.5 && era < 4.5) { /* okno uchylone: szczelina u góry i klin z boku, a skrzydło odchylone do środka odbija wyższe niebo */
        float xs = era < 2.5 && era > 1.5 ? W / 6. : era > 2.5 && era < 3.5 ? W * (look > 0.5 ? 0.17 : -0.17) : 0., top2 = era < 1.5 && fract(rnd * 31.) > 0.18 ? y0 + ph * 0.70 : era > 1.5 && era < 2.5 ? y0 + ph * 0.72 : y1, u = clamp((q.y - y0) / (top2 - y0), 0., 1.), in_ = step(xs, q.x) * step(q.y, top2);
        float ex = min(q.x - xs, a.x - q.x), ey = top2 - q.y, gx = 0.030 * u, wx = dm.x * 0.5, wy = dm.y * 0.5, lx = fr * 0.6; // ościeżnica zostaje na miejscu, za nią ciemna szczelina, a dalej rama odchylonego skrzydła
        ajar = in_ * mid * step(0.03, u) * max(smoothstep(lx - wx, lx + wx, ex) * smoothstep(lx + gx + wx, lx + gx - wx, ex) * step(lx, ey), smoothstep(lx - wy, lx + wy, ey) * smoothstep(lx + 0.075 + wy, lx + 0.075 - wy, ey) * step(lx, ex));
        skrz = in_ * mid * (1. - ajar) * step(lx, min(ex, ey)) * max(smoothstep(lx + gx + 0.052 + wx, lx + gx + 0.052 - wx, ex), smoothstep(lx + 0.127 + wy, lx + 0.127 - wy, ey)); gTilt = 0.16 * in_ * (1. - ajar) * mid; }
    }
    // Rama i podział: sash() w okna.js.
    float bar = sash(q, a, y0, y1, fr, kindOf, era, look, rnd, dm);
    vec3 frameCol = shop || era > 3.5 ? vec3(0.075, 0.08, 0.085) : fract(rnd * 31.) < 0.18 || fract(s * 11.9) > 0.40 ? vec3(0.68, 0.67, 0.64) : fract(s * 11.9) > 0.16 ? vec3(0.19, 0.105, 0.055) : vec3(0.42, 0.43, 0.41);
    if (ground && !shop && fract(rnd * 5.3) > 0.35 && era < 3.5) { float g = max(step(0.86, fract(q.x / 0.13)), step(0.95, fract((q.y - y0) / 0.55))) * fine * (1. - deep); pane *= 1. - 0.75 * g; gGlass *= 1. - g; } // kraty na parterze
    bar *= mid; float grate = 0.;
    if (deep > 0.) { // stolarka ma grubość: lico ramy fd przed szybą, za nim jej bok; przylga między ościeżnicą a skrzydłem; słońce osobno na licu, boku i zasłonie
      vec2 qF = p + D * (rec - fd); float bF = sash(qF, a, y0, y1, fr, kindOf, era, look, rnd, dm), inF = rect(qF, c, a, dm), wood = max(bF, max(bar, 1. - inside)), open0 = rect(q + gLs * rec, c, a, dm + 0.02);
      float gap = thin(abs(min(a.x - abs(qF.x), min(qF.y - y0, y1 - qF.y)) - fr * 0.55), 0.004, dm.x) * fine;
      frameCol = mix(frameCol, mix(frameCol * (abs(D.x) > abs(D.y) ? 0.56 : D.y < 0. ? 0.80 : 0.42), frameCol * (1. - 0.45 * gap), bF), deep);
      float behind = mix(open0, rect(qC + gLs * zc, c, a, dm + 0.03) * (1. - 0.85 * sash(qC + gLs * (zc - rec), a, y0, y1, fr, kindOf, era, look, rnd, dm + 0.02)), clothLit), onF = rect(qF + gLs * (rec - fd), c, a, dm + 0.02);
      gSun = mix(gSun, mix(sunWall, mix(sunRim, mix(behind, mix(0.45 * open0, onF, bF), wood), inF), win), deep);
      bar = mix(bar, wood, deep); inside = mix(inside, inF, deep);
      if (ground && !shop && fract(rnd * 5.3) > 0.35 && era < 3.5) { vec2 qK = p + D * min(rec * 0.35, 0.07); grate = max(thin(abs(fract(qK.x / 0.13 - 0.43) - 0.5) * 0.13, 0.009, dm.x), thin(abs(fract((qK.y - y0) / 0.55 - 0.475) - 0.5) * 0.55, 0.013, dm.y)) * rect(qK, c, a, dm) * deep; } // krata przed oknem
    }
    bar = max(bar, skrz); pane = mix(pane, frameCol, bar); gGlass *= 1. - bar; if (ajar > 0.) { pane = mix(pane, vec3(0.018), ajar); gGlass *= 1. - ajar; bar = max(bar, ajar); }
    if (extra > 0.5 && ground && !shop && !stairs && office < 0.5 && era < 3.5 && (yard || era > 2.5) && fract(rnd * 5.3) <= 0.35 && fract(rnd * 3.7) > 0.45) { // roleta zewnętrzna zamiast kraty
      vec2 qR = p + D * (rec - (fd + 0.03) * deep); float dn = 0.12 + 0.75 * fract(rnd * 61.3), slat = fract(qR.y / 0.045), rol = smoothstep(-0.5, 0.5, (qR.y - y1 + dn * ph) / dm.y) * rect(qR, c, a, dm) * mid;
      pane = mix(pane, (fract(s * 47.3) > 0.5 ? vec3(0.46, 0.45, 0.42) : vec3(0.24, 0.17, 0.11)) * (1. - fine * (0.35 * step(0.86, slat) + 0.12 * slat)), rol); bar = max(bar, rol); inside = max(inside, rol); gGlass *= 1. - rol; }
    on = shop ? 1. : lampOn(rnd, share, tone); if (office > 0.5) on = max(on * 0.7, lampOn(h21(vec2(cell.y, floor(cell.x / 6.)) + s * 431.), 0.30, 0.)); if (stairs) on = 0.8 * step(0.35, fract(s * 77.));
    gLamp = shop ? vec3(1., 0.84, 0.60) : gLampTone(tone, office);
    if (!shop) { // pokój za szybą: w mieszkaniu jeden na okno, w biurze jeden na trzy przęsła
      vec3 lamp = gLamp * on * (0.35 + 0.65 * fract(rnd * 17.3)) * mix(0.16 * office, 1., min(1., uNight * 1.6)); float n = office > 0.5 ? 3. : 1., ux = floor(cell.x / n), near = 1. - smoothstep(0.09, 0.22, mw); gRoom = gRoomMean(office, lamp, lp.y);
      if (near > 0. && win * inside > 0. && !stairs && bar < 0.98 && clothLit < 0.92 && thing.a < 0.98) gRoom = mix(gRoom, gRoomView(vec2(q.x + M.x * (cell.x - ux * n + 0.5), q.y), vec2(M.x * n, M.y - 0.3), vec3(dot(V.xz, T), V.y, max(-dot(V, vWNor), 0.05)), office, vec2(ux, cell.y) + s * 443., lamp, mw), near);
      gIn = (1. - clothLit * 0.94) * (1. - thing.a); }
    gIn *= win * inside * (1. - bar) * mid;
    if (clothLit > 0.3) gLamp *= mix(vec3(1.), clothCol / max(max(clothCol.r, clothCol.g), max(clothCol.b, 0.1)), clothLit * 0.75); /* światło przez materiał bierze jego barwę */
    float room = shop ? 0.6 : (0.34 + 0.66 * fract(rnd * 17.3)) * (0.62 + 0.38 * lp.y) * mix(1., shop ? 0.62 : 0.22 + 0.60 * gThru, clothLit) * mix(0.75, 1.15, smoothstep(0.75, 0., length(lp - vec2(0.3 + 0.4 * tone, 0.75))));
    gWin = mix(area * 0.95, win * inside, mid); gLit = mix(share * 0.55, on * room * (1. - bar * 0.85), mid) * gWin * (1. - gIn) * (1. - thing.a); if (thing.a > 0. && gGlow > 0.) { gLit = max(gLit, gGlow * gWin * 0.9); gLamp = mix(gLamp, vec3(1., 0.72, 0.38), gGlow); } if (shop) gRoom *= mix(${NEW_LOOK ? '0.24' : '0.62'}, 0.95, uNight);
    ${NEW_LOOK ? 'reveal *= 0.80;' : ''} vec3 seen = mix(reveal, pane, inside); if (grate > 0.) { seen = mix(seen, vec3(0.045, 0.046, 0.05), grate); gGlass *= 1. - grate; gIn *= 1. - grate; gLit *= 1. - grate; }
    vec3 avg = mix(wall, mix(vec3(0.085, 0.095, 0.10), vec3(0.24), 0.30), area);
    return mix(avg, mix(wall, seen, win), mid);
  }

  // Dachy, kominy i urządzenia: wzór leży wzdłuż osi budynku.
  vec3 surfaceTone(vec3 col){
    float m = floor(vFace.x - ${SURFACE}. + 0.5), s = vKind.y, cs = cos(vFace.y), sn = sin(vFace.y); vec2 P = vec2(vWPos.x * cs + vWPos.z * sn, -vWPos.x * sn + vWPos.z * cs);
    if (vWNor.y < 0.5) { vec2 mt = vec2(dot(vWPos.xz, vec2(-vWNor.z, vWNor.x)), vWPos.y); float w = max(fwidth(mt.x), fwidth(mt.y));
      if (m > 8.5 && m < 9.5) return bricks(col, mt, w, s);
      if (m > 12.5) { ${skin('tynk-drobny', 1.5, 1, 1.6)} vec2 at = mt + s * 37.; texSkin(col, at, w); float zac = nVal(vec2(mt.x * 1.7, mt.y * 0.12 + s * 40.)); return col * (0.76 + 0.40 * nFbm(mt * 0.42 + s * 91.)) * (1. - 0.16 * smoothstep(0.45, 0.85, zac)); } // tynk: szczyty i lukarny
      if (m > 11.5) { // granit: ciosy 1,2 × 0,6 m, przy ziemi ciemniejsze od wilgoci
        float row = floor(mt.y / 0.6 + 0.02), k = mt.x / 1.2 + 0.5 * mod(row, 2.), near = 1. - smoothstep(0.012, 0.05, w); vec2 id = vec2(floor(k), row); texBlock(col, ${TEX.granit}, mt, id, w, 1.2, 1.4);
        col *= 1. + (nHash(id + 4.) - 0.5) * 0.16 * (1. - smoothstep(0.2, 0.9, w)); col *= 1. - 0.42 * near * (1. - smoothstep(0.005, 0.005 + w, min(abs(fract(k + 0.5) - 0.5) * 1.2, abs(fract(mt.y / 0.6 + 0.52) - 0.5) * 0.6))); return col * (0.84 + 0.32 * nFbm(mt * vec2(0.5, 1.1))); }
      if (m > 9.5 && m < 10.5) return col * (1. - 0.45 * smoothstep(0.35, 0.75, fract(mt.y / 0.11)) * (1. - smoothstep(0.03, 0.10, w)));
      return col; }
    if (vWNor.y < 0.985) { vec2 d = normalize(vWNor.xz); P = vec2(dot(vWPos.xz, vec2(-d.y, d.x)), dot(vWPos.xz, d) / max(vWNor.y, 0.2)); }
    float w = max(fwidth(P.x), fwidth(P.y)), fine = 1. - smoothstep(0.04, 0.20, w), mid = 1. - smoothstep(0.3, 1.4, w), big = nFbm(P * 0.13 + s * 71.);
    if (texNear(w)) { int l = m < 1.5 || m > 4.5 && m < 5.5 ? ${TEX.papa} : m > 5.5 && m < 6.5 ? ${TEX.trawa} : m > 7.5 && m < 8.5 ? ${TEX.beton} : -1; if (l >= 0) texWall(col, l, vec2(P.x, -P.y), w, 0.7, 1.2); }
    if (m < 1.5 || m > 4.5 && m < 5.5 || m > 7.5 && m < 8.5) { // płaski dach z daleka: zastoiny wody, zacieki i większe naprawy; wzory po kilka metrów, więc zostają widoczne z lotu
      float far = 1. - smoothstep(1.6, 5., w), run = far > 0. ? nVal(P * vec2(0.42, 0.05) + s * 19.) : 0.5; // tylko jeden tani szum: dachy zajmują z lotu pół ekranu
      col *= mix(1., 0.70 + 0.60 * big, far); col = mix(col, col * vec3(0.60, 0.58, 0.55), smoothstep(0.58, 0.85, run) * 0.6 * far);
      vec2 pc = floor(P / vec2(11., 7.)), pl = fract(P / vec2(11., 7.)) * vec2(11., 7.) - 1.; float ph = nHash(pc + s * 23.); if (ph > 0.74) col *= mix(1., ph > 0.87 ? 1.26 : 0.72, band(pl.x, 0., 3. + ph * 5., w) * band(pl.y, 0., 2.4 + fract(ph * 9.) * 2.6, w) * far);
    }
    if (m > 11.5) { // granit: płyty 1,2 × 0,6 m z fugą i przetarciami na środku przejścia
      float row = floor(P.y / 0.6), kx = P.x / 1.2 + 0.37 * mod(row, 3.); vec2 id = vec2(floor(kx), row), e = vec2(0.5 - abs(fract(kx) - 0.5), 0.5 - abs(fract(P.y / 0.6) - 0.5)) * vec2(1.2, 0.6); texBlock(col, ${TEX.granit}, vec2(P.x, -P.y), id, w, 1.1, 1.2);
      col *= 1. + (nHash(id + 9.) - 0.5) * 0.20 * (1. - smoothstep(0.25, 1., w)); col *= 1. - 0.45 * (1. - smoothstep(0.015, 0.06, w)) * (1. - smoothstep(0.004, 0.004 + w, min(e.x, e.y))); return col * (0.86 + 0.28 * big) * (0.93 + 0.14 * nVal(P * 2.3)); }
    if (m < 1.5) { // papa: pasy metrowej szerokości, zakłady, łaty i ślady po kałużach
      float row = floor(P.y), off = nHash(vec2(row, s * 50.)) * 7.; vec2 roll = vec2(floor((P.x + off) / 7.5), row); float fy = fract(P.y), fx = fract((P.x + off) / 7.5) * 7.5;
      col *= 1. + (nHash(roll + s * 9.) - 0.5) * 0.24 * mid; col *= 1. - 0.32 * fine * max(1. - smoothstep(0.015, 0.05, fy), 1. - smoothstep(0.015, 0.05, fx)); col *= 1. + 0.16 * mid * band(fy, 0.05, 0.16, w);
      vec2 lc = floor(P / 4.3); if (nHash(lc + s * 13.) > 0.86) { vec2 l = fract(P / 4.3) * 4.3 - 0.8; vec2 sz = vec2(1.2) + nHash(lc + 3.) * 1.6; col = mix(col, col * (nHash(lc + 5.) > 0.5 ? 0.62 : 1.38), band(l.x, 0., sz.x, w) * band(l.y, 0., sz.y * 0.7, w) * 0.8); }
      col = mix(col, col * 1.32 + 0.012, smoothstep(0.56, 0.66, big) * (1. - smoothstep(0.66, 0.80, big)) * 0.7); col *= 0.86 + 0.28 * big;
    } else if (m < 3.5) { // blacha na rąbek
      float k = P.x / 0.58, g = fract(k), id = floor(k), sm = floor(P.y / 2.1 + 0.5 * mod(id, 2.)); col *= 1. + (nHash(vec2(id, sm) + s * 5.) - 0.5) * 0.16 * mid;
      col *= 1. + fine * (0.30 * band(g, 0.0, 0.05, w) - 0.36 * band(g, 0.05, 0.11, w)); col *= 1. - 0.18 * fine * step(fract(P.y / 2.1 + 0.5 * mod(id, 2.)), 0.015);
      if (m < 2.5) col = mix(col, col * vec3(1.05, 0.72, 0.52), smoothstep(0.60, 0.82, big) * 0.55); else col = mix(col, vec3(0.17, 0.13, 0.10), smoothstep(0.62, 0.80, big) * 0.6);
      col *= 0.90 + 0.2 * nVal(P * vec2(0.9, 0.14));
    } else if (m < 4.5) { // dachówka
      ${zamek ? DACHOWKA : ''}
      vec2 k = P / vec2(0.24, 0.34), g = fract(k); col *= 1. + (nHash(floor(k)) - 0.5) * 0.34 * fine; col *= 1. - 0.42 * fine * smoothstep(0.80, 1., g.y); col *= 1. + 0.22 * fine * (sin(g.x * 6.2832) * 0.5); col *= 0.82 + 0.36 * big;
      col = mix(col, vec3(0.10, 0.10, 0.07), smoothstep(0.62, 0.8, nFbm(P * 0.5 + 9.)) * 0.45);
    } else if (m < 5.5) { // żwir z chodnikiem z płyt
      float gm = 1. - smoothstep(0.02, 0.12, w); col *= 1. + (nHash(floor(P / 0.055)) - 0.5) * 0.7 * gm + (nVal(P * 2.4) - 0.5) * 0.18 * mid; col *= 0.86 + 0.3 * big;
    } else if (m < 6.5) { // zielony dach: rozchodniki
      float n1 = nFbm(P * 1.3 + s * 17.), n2 = nVal(P * 5.); col = mix(vec3(0.085, 0.115, 0.035), vec3(0.17, 0.17, 0.06), smoothstep(0.35, 0.65, n1)); col = mix(col, vec3(0.23, 0.10, 0.07), smoothstep(0.62, 0.74, nFbm(P * 0.6 + 40.)) * 0.6); col *= 0.75 + 0.5 * n2 * mid + 0.12;
    } else if (m < 7.5) { vec2 g = abs(fract(P / vec2(1.1, 1.8)) - 0.5); float b = max(smoothstep(0.46, 0.47, g.x), smoothstep(0.475, 0.48, g.y)) * fine; col = mix(col * 0.5, vec3(0.42), b); gWin = 1. - b; gLamp = vec3(1., 0.86, 0.66); gLit = 0.35 * step(0.5, fract(s * 9.1)) * gWin; }
    else if (m < 8.5) { vec2 g = abs(fract(P / 2.4) - 0.5); col *= 1. + (nHash(floor(P / 2.4)) - 0.5) * 0.10 * mid; col *= 1. - 0.25 * fine * max(smoothstep(0.488, 0.494, g.x), smoothstep(0.488, 0.494, g.y)); col *= 0.80 + 0.36 * big; }
    return col;
  }`;

export function createFacadeMaterial() {
  const m = bindGlass(new THREE.MeshLambertMaterial({ vertexColors: true }));
  m.onBeforeCompile = (sh) => {
    glassUniforms(sh); Object.assign(sh.uniforms, texUniforms, fotoUniforms);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', `#include <common>
        attribute vec4 aWall, aFace; varying vec2 vBay; flat varying vec2 vKind; varying vec3 vWPos; varying vec3 vWNor; flat varying vec4 vFace;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vBay = aWall.xy; vKind = aWall.zw; vWPos = position; vWNor = normal; vFace = aFace;`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>\n#define KW_WALL\n${HEAD}\n${TEX_GLSL}`)
      .replace('#include <lights_pars_begin>', `#include <lights_pars_begin>\n${GLASS_GLSL}\n${FOTO_GLSL}\n${STOCK}\n${COMMON}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        gWin = gLit = gIn = gKind = gDet = gTilt = 0.; gThru = 0.3; gGlow = 0.; gSun = gAmb = 1.; gLs = vec2(0.); if (kwSunDir.w < 0.5 && abs(vWNor.y) < 0.3) { float ln = dot(kwSunDir.xyz, vWNor); if (ln > 0.03) { gLs = vec2(dot(kwSunDir.xz, vec2(-vWNor.z, vWNor.x)), kwSunDir.y) / ln; gLs *= min(1., 4. / length(gLs)); } } gGlass = 1.; gRnd = 0.5; gCell = vec2(0.5); gRoom = vec3(0.); gLamp = mix(vec3(1.0, 0.56, 0.22), vec3(0.95, 0.82, 0.62), step(0.6, fract(vKind.y * 13.7)));
        float style = floor(vKind.x + 0.5);
        // Zacieki i nierówności tynku; przy ziemi ściana ciemnieje.
        vec2 wp = vec2(vWPos.x + vWPos.z, vWPos.y), mt = vec2(dot(vWPos.xz, vec2(-vWNor.z, vWNor.x)), vWPos.y); gRel = vec2(0.); bool flat_ = vWNor.y > 0.5; vec2 tp = flat_ ? vWPos.xz : vec2(mt.x, -mt.y); gdx = dFdx(tp); gdy = dFdy(tp);
        if (vFace.x < 0.5) diffuseColor.rgb *= 0.86 + 0.20 * nFbm(wp * vec2(0.35, 0.12)) + 0.06 * nVal(wp * vec2(2.2, 0.10)); // zwykła zabudowa ma własne zacieki w cityWall
        else diffuseColor.rgb *= 0.99;
        if (vWNor.y < 0.5) diffuseColor.rgb *= mix(0.72, 1., smoothstep(0., 5., vWPos.y));
        else if (vFace.x < ${SURFACE - 0.5}) diffuseColor.rgb *= 0.80 + 0.34 * nFbm(vWPos.xz * 0.35);
        if (vFace.x > ${SURFACE - 0.5}) diffuseColor.rgb = surfaceTone(diffuseColor.rgb);
        else if (vFace.x > 0.5 && style > 0.5) diffuseColor.rgb = cityWall(diffuseColor.rgb, mt);
        else if (style > -0.5) {
          vec2 cell = floor(vBay), f = vBay - cell, w = max(fwidth(vBay) * 0.75, vec2(0.0005));
          vec4 r = style < 0.5 ? vec4(0.05, 0.95, 0.20, 0.97) : style < 1.5 ? vec4(0.27, 0.73, 0.30, 0.78)
                 : style < 2.5 ? vec4(0.30, 0.70, 0.20, 0.84) : vec4(0.06, 0.94, 0.16, 0.80);
          float area = (r.y - r.x) * (r.w - r.z);
          float detail = 1. - smoothstep(0.35, 0.9, max(w.x, w.y));    // z daleka wzór przechodzi w średnią
          float win = band(f.x, r.x, r.y, min(w.x, 0.2)) * band(f.y, r.z, r.w, min(w.y, 0.2));
          gWin = mix(area, win, detail);
          float rnd = h21(cell + vKind.y * 917.), tone = mix(0.5, rnd, detail), mw = max(fwidth(mt.x), fwidth(mt.y)); bool sheer = style < 0.5;
          vec3 wall = diffuseColor.rgb;
          if (style > 1.5 && style < 2.5) {
            vec2 q = mt / (vWPos.y < 4.2 ? vec2(1.1, 0.52) : vec2(1.5, 0.75)); q.x += 0.5 * mod(floor(q.y), 2.); vec2 bf = abs(fract(q) - 0.5); float fd = 1. - smoothstep(0.02, 0.10, mw);
            wall *= 1. + (nHash(floor(q)) - 0.5) * 0.10 * fd; wall *= 1. - (vWPos.y < 4.2 ? 0.34 : 0.16) * max(smoothstep(0.465, 0.485, bf.y), smoothstep(0.48, 0.49, bf.x)) * fd;
            texBlock(wall, ${TEX.kamien}, mt, floor(q), mw, 0.35, 1.2);
          } else if (!sheer) texWall(wall, ${TEX.tynk}, mt, mw, 0.9, 1.2);
          if (style > 0.5 && style < 1.5) wall *= mix(1., 0.94, band(f.y, 0., 0.05, w.y) * detail);        // gzyms między piętrami
          if (style > 1.5 && style < 2.5) wall *= mix(1., 1.07, band(f.x, 0.86, 1.14, w.x) * detail);       // lizeny
          if (vWPos.y < 4.0 && style > 0.5) wall *= 0.88;
          vec2 lp = (f - r.xz) / (r.yw - r.xz);                                  // położenie w oknie 0…1
          if (style > 0.5) {
            float sill = band(f.y, r.z - 0.07, r.z - 0.01, w.y) * band(f.x, r.x - 0.05, r.y + 0.05, w.x);
            wall *= 1. + 0.16 * sill * detail;                                    // parapet
            wall *= 1. - 0.22 * band(f.y, r.z - 0.13, r.z - 0.07, w.y) * band(f.x, r.x - 0.05, r.y + 0.05, w.x) * detail;
          }
          vec2 dv = max(fwidth(vBay), vec2(1e-5)), M = clamp(vec2(fwidth(mt.x), fwidth(mt.y)) / dv, vec2(1.2, 2.5), vec2(7., 6.5)); // metry na przęsło i kondygnację
          float office = sheer || style > 2.5 ? 1. : 0., cover = 0., frame = 0.; vec2 li = gLights(cell, vKind.y, office); vec3 lt = gLampTone(li.y, office), pane = sheer ? diffuseColor.rgb * 0.10 : vec3(0.022, 0.024, 0.025), cloth;
          bool shop = office > 0.5 && cell.y < 0.5 && vWPos.y < 5.5;
          if (win > 0. && !shop) { // żaluzje, rolety i zasłony w części okien
            vec4 v = veil(clamp(lp, 0., 1.), M * (r.yw - r.xz), rnd, office > 0.5 ? h21(vec2(floor(cell.x / 4.), cell.y) + vKind.y * 271.) : home(cell, vKind.y), office, mw, 0.); cloth = v.rgb; cover = v.a;
            pane = mix(pane, cloth * 0.62, cover * 0.85 * detail);
          }
          if (!sheer && win > 0.) { // rama i szczeblina, cień ościeża u góry i z boku
            vec2 fr = vec2(0.055, 0.045) * (style > 2.5 ? 0.45 : 1.), lw = w / (r.yw - r.xz);
            frame = 1. - band(lp.x, fr.x, 1. - fr.x, lw.x) * band(lp.y, fr.y, 1. - fr.y, lw.y); frame = max(frame, band(lp.x, 0.5 - fr.x * 0.5, 0.5 + fr.x * 0.5, lw.x)) * detail;
            pane = mix(pane, style > 2.5 ? vec3(0.10, 0.11, 0.12) : fract(vKind.y * 11.9) > 0.35 ? vec3(0.72, 0.71, 0.68) : vec3(0.24, 0.17, 0.12), frame);
            gGlass = 1. - frame;
            gSun = mix(1., nook(lp, M * (r.yw - r.xz), 0.20, lw), win * detail); gAmb = mix(1., gAmb, win * detail); // wnęka 20 cm
          }
          #ifdef KW_NOOK
            if (sheer && win > 0.) { // stolarka: ciemna rama i ślemię, szkło we wnęce
              vec2 sz = M * (r.yw - r.xz), q = min(lp, 1. - lp) * sz, pw = w * M; frame = max(1. - smoothstep(0.065 - pw.x, 0.065 + pw.x, q.x) * smoothstep(0.065 - pw.y, 0.065 + pw.y, q.y), 1. - smoothstep(0.03 - pw.y, 0.03 + pw.y, abs(lp.y - 0.70) * sz.y)) * detail;
              pane = mix(pane, vec3(0.085, 0.07, 0.055), frame); gGlass = 1. - frame;
              gSun = mix(1., nook(lp, M * (r.yw - r.xz), KW_NOOK, w / (r.yw - r.xz)), win * detail); gAmb = mix(1., gAmb, win * detail); }
          #endif
          gRnd = rnd; gDet = detail; gCell = lp; gKind = sheer ? ${GLASS.OFFICE}. : ${GLASS.WINDOW}.; float curtain = cover * 0.85 * detail;
          diffuseColor.rgb = mix(sheer ? wall * 0.72 : wall, pane, gWin); gLamp = lt;
          if (abs(vWNor.y) < 0.3) { // za szkłem widać wnętrze: przy ziemi lokale i hole, wyżej biura albo pokoje
            vec3 lamp = lt * li.x * mix(0.16 * office, 1., min(1., uNight * 1.6)); float near = 1. - smoothstep(shop ? 0.035 : 0.10, shop ? 0.13 : 0.24, mw); gRoom = shop ? vec3(0.30, 0.26, 0.20) : mix(gRoomMean(office, lt * 0.16 * mix(0.2 * office, 1., uNight), 0.5), gRoomMean(office, lamp, lp.y), detail);
            if (near > 0. && win > 0.) {
              if (shop) gRoom = mix(gRoom, shopView(vec2(mt.x, vWPos.y), max(M.y, 3.6), vKind.y, mw), near); else {
                vec3 Vr = normalize(vWPos - cameraPosition); float n = office > 0.5 ? 4. : 1., ux = floor(cell.x / n);
                gRoom = mix(gRoom, gRoomView(vec2((vBay.x - ux * n) * M.x, f.y * M.y), vec2(M.x * n, M.y - 0.35), vec3(dot(Vr.xz, vec2(-vWNor.z, vWNor.x)), Vr.y, max(-dot(Vr, vWNor), 0.05)), office, vec2(ux, cell.y) + vKind.y * 443., lamp, mw), near); }
            }
            if (shop) gRoom *= mix(${NEW_LOOK ? '0.22' : '0.55'}, 0.90, uNight); else if (sheer) gRoom *= mix(vec3(1.), wall / max(max(wall.r, wall.g), max(wall.b, 0.05)), 0.5);
            gIn = gWin * (1. - frame) * (1. - curtain);
          }
          gLit = (1. - frame) * curtain * li.x * 0.6 * gWin;
        } else if (style < -1.5) { gLit = 1.; }
        else if (abs(vWNor.y) < 0.3) texWall(diffuseColor.rgb, ${TEX.tynk}, mt, max(fwidth(mt.x), fwidth(mt.y)), 0.7, 1.);
        if (uTex > 1.5 && dot(gRel, gRel) > 0.) { gRel *= 1. - gWin; if (!flat_) kwBump = vec3(-vWNor.z * gRel.x, gRel.y, vWNor.x * gRel.x); else { float ca = cos(vFace.y), sa = sin(vFace.y); kwBump = vec3(gRel.x * ca + gRel.y * sa, 0., gRel.x * sa - gRel.y * ca); } }`)
      .replace('#include <lights_fragment_begin>', THREE.ShaderChunk.lights_fragment_begin.replace('kwLit = kwSun(kwN);', 'kwLit = kwSun(kwN) * gSun;').replace('= kwAmbient(kwP, kwN)', '= kwAmbient(kwP, kwN) * gAmb'))
      .replace('#include <opaque_fragment>', `
        vec3 kwEye = normalize(vWPos - cameraPosition); float pa = length(fwidth(kwEye)) * 0.7; // kąt piksela
        outgoingLight = mix(outgoingLight, gRoom, gIn) + gLit * uNight * gLamp * 0.80;
        if (gWin * gGlass > 0.004) { int gk = int(gKind + 0.5); vec3 N = normalize(vWNor);
          outgoingLight = gReflect(outgoingLight, vWPos, N, normalize(gBend(N, gCell, mt, gRnd, GK_B[gk].x, gDet, 1. - smoothstep(0.05, 0.25, fwidth(mt.x) + fwidth(mt.y))) + vec3(0., gTilt, 0.)), gWin * gGlass * mix(1., gAmb, 0.75), GK_A[gk], pa, kwLit, gDet); }
        #include <opaque_fragment>`);
  };
  return m;
}
