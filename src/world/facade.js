import * as THREE from 'three';
import { NOISE } from './noise.js';
import { worldUniforms } from './shared.js';

// Jeden materiał na wszystkie budynki. Okna i materiały powstają w shaderze z atrybutów wierzchołków:
// aWall: x numer przęsła, y numer kondygnacji, z styl (0 szkło, 1 tynk, 2 kamień, 3 handel, −1 gładka, −2 świeci), w ziarno budynku.
// aFace (tylko zwykła zabudowa; w siatkach landmarków go nie ma, więc karta podaje zera i działa ścieżka podstawowa):
//   ściany: x = strona (1 ulica, 2 podwórko, 3 ślepa) + 4·przęsło (0 okno, 1 zakryte lokalem, 2 witryna, 3 drzwi, 4 balkon),
//           y = epoka + 8·kondygnacje + 512·wykończenie (0 tynk, 1 cegła, 2 piaskowiec, 3 okładzina, 4 tynk w kolorze z OSM), z szerokość przęsła, w wysokość kondygnacji
//   dachy i drobiazgi: x = SURFACE + materiał (1–8 jak ROOF w data/facades.js, 9 cegła, 10 żaluzje, 11 gładkie), y kąt budynku
export const SURFACE = 32;

const COMMON = `
  varying vec2 vBay; flat varying vec2 vKind; varying vec3 vWPos; varying vec3 vWNor; flat varying vec4 vFace;
  uniform float uNight, uTime; uniform vec3 uSkyTop; uniform vec3 uSkyLow;
  ${NOISE}
  float h21(vec2 p){ p = fract(p * vec2(0.1031, 0.1173)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x * 7.13); }
  // Pas [a,b] w komórce, wygładzony do szerokości piksela.
  float band(float x, float a, float b, float w){ return smoothstep(a - w, a + w, x) - smoothstep(b - w, b + w, x); }
  // Prostokąt o środku c i połowach boków h, brzeg rozmyty na piksel.
  float rect(vec2 p, vec2 c, vec2 h, vec2 w){ vec2 d = (abs(p - c) - h) / w; return (1. - smoothstep(-0.5, 0.5, d.x)) * (1. - smoothstep(-0.5, 0.5, d.y)); }
  float gWin; float gLit; float gGlass; float gTilt; vec3 gLamp; vec3 gRoom; float gIn;

  vec3 bricks(vec3 c, vec2 mt, float mw, float s){
    vec2 q = mt / vec2(0.26, 0.075); q.x += 0.5 * mod(floor(q.y), 2.); vec2 bf = abs(fract(q) - 0.5); float fd = 1. - smoothstep(0.008, 0.035, mw);
    c *= 1. + (nVal(mt * 0.45 + s * 53.) - 0.5) * 0.30 + (nHash(floor(q)) - 0.5) * 0.36 * fd;
    return mix(c, vec3(0.36, 0.33, 0.29), max(step(0.44, bf.y), step(0.475, bf.x)) * 0.55 * fd);
  }
  // Barwa światła w oknie: żarówki i LED-y w różnych odcieniach, zasłony w kolorze, czasem telewizor.
  vec3 lampTone(float r, float office){
    if (office > 0.5) return r < 0.6 ? vec3(0.92, 0.95, 1.0) : r < 0.9 ? vec3(1.0, 0.88, 0.70) : vec3(0.80, 0.92, 1.0);
    return r < 0.34 ? vec3(1.0, 0.56, 0.22) : r < 0.60 ? vec3(1.0, 0.70, 0.38) : r < 0.76 ? vec3(0.98, 0.86, 0.66) : r < 0.84 ? vec3(0.82, 0.90, 1.0) : r < 0.90 ? vec3(1.0, 0.42, 0.20) : r < 0.94 ? vec3(0.72, 0.80, 0.40) : vec3(0.42, 0.56, 1.0);
  }
  // Światła gasną i zapalają się powoli, każde okno w swoim rytmie; telewizor migocze.
  float lampOn(float r, float share, float tone){
    float t = uTime / (70. + 90. * fract(r * 57.)) + r * 9., a = step(1. - share, fract(sin(floor(t) * 12.9 + r * 311.) * 437.5)), b = step(1. - share, fract(sin((floor(t) + 1.) * 12.9 + r * 311.) * 437.5));
    return mix(a, b, smoothstep(0.985, 1., fract(t))) * (tone > 0.94 ? 0.55 + 0.45 * nVal(vec2(uTime * 2.3, r * 97.)) : 1.);
  }

  // Barwy towaru i ubrań: beż, granat, bordo, oliwka, biel, brąz, szarość, musztarda.
  vec3 goods(float k){ k = floor(k * 8.); return k < 1. ? vec3(0.50, 0.42, 0.31) : k < 2. ? vec3(0.07, 0.10, 0.19) : k < 3. ? vec3(0.30, 0.07, 0.08) : k < 4. ? vec3(0.17, 0.19, 0.11) : k < 5. ? vec3(0.62, 0.60, 0.56) : k < 6. ? vec3(0.21, 0.13, 0.08) : k < 7. ? vec3(0.16, 0.16, 0.17) : vec3(0.46, 0.31, 0.09); }

  // Wnętrze za szybą bez geometrii: promień przecina sufit, podłogę i tylną ścianę pokoju. Położenie at (m wzdłuż ściany, m nad podłogą), fh wysokość kondygnacji, mw piksel w metrach.
  vec3 roomView(vec2 at, float fh, float s, bool shop, float lamp, float mw){
    vec3 V = normalize(vWPos - cameraPosition); vec2 T = vec2(-vWNor.z, vWNor.x); float vn = max(-dot(V, vWNor), 0.10), tx = dot(V.xz, T) / vn, ty = V.y / vn;
    float hc = fh - 0.35, zc = ty > 1e-3 ? max(hc - at.y, 0.) / ty : 1e3, zf = ty < -1e-3 ? at.y / -ty : 1e3, zb = shop ? 4.4 : 7.5, z = min(zb, min(zc, zf));
    vec2 h = at + vec2(tx, ty) * z; float unit = floor(at.x / 7.2), u1 = nHash(vec2(unit, s * 611. + 3.)), px = mw * (1. + z * 0.5), fd = 1. - smoothstep(0.06, 0.35, px); vec3 c, warm = shop ? mix(vec3(1., 0.86, 0.66), vec3(0.98, 0.97, 0.93), step(0.45, u1)) : vec3(1., 0.96, 0.88);
    if (zc <= zf && zc < zb) { vec2 g = vec2(fract(h.x / 1.8), fract(z / 2.4)); float L = shop ? rect(g, vec2(0.5), vec2(0.07, 0.05), vec2(px / 1.8, px / 2.4) + 0.01) * 2.2 : rect(g, vec2(0.5), vec2(0.13, 0.30), vec2(px / 1.8, px / 2.4) + 0.01);
      c = vec3(0.40) * (0.55 + 0.45 * lamp) + mix(shop ? 0.02 : 0.08, L, fd) * lamp * 1.5; }
    else if (zf < zb) c = shop ? vec3(0.30, 0.26, 0.21) * (0.9 + 0.2 * step(0.5, fract(h.x / 0.6 + step(0.5, fract(z / 0.6)) * 0.5))) : vec3(0.15, 0.16, 0.18);
    else if (shop && u1 > 0.62) { // regały z towarem w stonowanych barwach
      vec2 q = vec2(h.x / 0.21, h.y / 0.42), g = fract(q); float n = nHash(floor(q) + s * 91.), kin = nHash(vec2(floor(h.x / 1.3), floor(q.y)) + s * 53.), good = step(0.14, g.y) * step(g.y, 0.50 + 0.40 * mix(n, kin, 0.6)) * step(0.07, g.x) * step(0.08, n);
      vec3 hue = goods(fract(kin * 7. + step(0.75, n) * 0.31)) * (0.8 + 0.4 * n); c = mix(vec3(0.33, 0.31, 0.28), mix(vec3(0.20, 0.17, 0.14), hue, good), step(h.y, 2.2) * step(0.04, fract(h.x / 1.3)) * fd); }
    else if (shop && u1 > 0.28) { // wieszaki z ubraniami, nad nimi jasna ściana
      float q = h.x / 0.085, n = nHash(vec2(floor(q), s * 19.)), kin = nHash(vec2(floor(h.x / 0.9), s * 23.)), low = 0.55 + 0.35 * kin + 0.10 * n, rail = step(0.10, fract(h.x / 2.6)); c = vec3(0.44, 0.42, 0.39);
      vec3 hue = goods(fract(kin * 5. + step(0.8, n) * 0.4)) * (0.75 + 0.35 * n + 0.15 * sin(fract(q) * 6.28)); c = mix(c, vec3(0.16, 0.15, 0.14), rail * band(h.y, 1.66, 1.70, px) * fd); c = mix(c, hue, rail * step(low, h.y) * step(h.y, 1.62 - 0.05 * abs(fract(q) - 0.5)) * fd);
      vec2 po = vec2(fract(h.x / 2.6), h.y); c = mix(c, goods(kin) * 0.8 + 0.08, rect(po, vec2(0.55, 2.35), vec2(0.17, 0.38), vec2(px / 2.6, px) + 0.01) * step(0.5, u1) * fd); }
    else { float n = nHash(vec2(floor(h.x / 2.6), s * 77.)); vec2 g = vec2(fract(h.x / 2.6), h.y); c = vec3(0.40, 0.385, 0.36) * (0.75 + 0.3 * n); c = mix(c, mix(vec3(0.12, 0.13, 0.15), vec3(0.34, 0.25, 0.17), step(0.5, fract(n * 9.))), rect(g, vec2(0.5, shop ? 1.6 : 1.05), vec2(0.2, shop ? 0.6 : 1.05), vec2(px / 2.6, px) + 0.01) * step(0.4, n) * fd); }
    c *= warm * (0.45 + 0.75 * exp(-z * 0.16) * mix(0.5, 1., lamp));
    if (shop) { // manekiny na podeście metr za szybą
      vec2 m = at + vec2(tx, ty) * 0.9; float id = floor(m.x / 0.95), n = nHash(vec2(id, s * 37. + 1.)), x = abs((fract(m.x / 0.95) - 0.5) * 0.95 + (n - 0.5) * 0.25), y = m.y - 0.30, w = mw * 1.2 + 0.003, on = step(u1 > 0.62 ? 0.80 : 0.45, n) * fd;
      #define FIG(d_) (1. - smoothstep(-w, w, (d_)))
      vec3 top = goods(fract(n * 13.)), low = goods(fract(n * 31. + 0.2)) * 0.8, skin = vec3(0.50, 0.46, 0.41); float dress = step(0.6, fract(n * 47.));
      float torso = mix(mix(0.150, 0.118, smoothstep(0.86, 1.06, y)), 0.192, smoothstep(1.08, 1.36, y)) * (1. - 0.72 * smoothstep(1.37, 1.47, y)), arm = abs(x - 0.205 - 0.10 * (1.36 - y) * (0.6 + 0.8 * fract(n * 61.))) - 0.034;
      float legs = max(abs(x - 0.075) - mix(0.036, 0.068, smoothstep(0.05, 0.85, y)), max(-y, y - 0.90)), skirt = max(x - mix(0.25, 0.13, smoothstep(0.42, 0.98, y)), max(0.42 - y, y - 1.0));
      c = mix(c, dress > 0.5 ? skin : low, on * FIG(legs)); c = mix(c, skin, on * FIG(max(x - 0.042, max(1.42 - y, y - 1.58)))); c = mix(c, skin, on * FIG(length(vec2(x, (y - 1.65) * 0.74)) - 0.082));
      c = mix(c, fract(n * 71.) > 0.5 ? skin : top * 0.92, on * FIG(max(arm, max(0.82 - y, y - 1.37)))); c = mix(c, top * (0.92 + 0.12 * smoothstep(0.15, 0., x)), on * FIG(max(x - torso, max(0.84 - y, y - 1.47)))); if (dress > 0.5) c = mix(c, top * 0.95, on * FIG(skirt));
      c = mix(c, vec3(0.40, 0.38, 0.35) * (0.9 + 0.1 * step(0.28, m.y)), step(m.y, 0.30));
    }
    return c;
  }

  // Zwykła zabudowa: okna, detal i zabrudzenia zależnie od epoki i strony. Wszystko w metrach względem przęsła.
  vec3 cityWall(vec3 wall, vec2 mt){
    float kind = mod(vFace.x, 4.), gr = floor(vFace.x / 4. + 0.01), era = mod(vFace.y, 8.), fin = floor(vFace.y / 512. + 0.001), floors = floor(mod(vFace.y, 512.) / 8.), s = vKind.y;
    vec2 M = vFace.zw, dm = max(fwidth(vBay) * M, vec2(1e-3)); float mw = max(fwidth(mt.x), fwidth(mt.y)); dm = min(dm, vec2(3.));
    float fine = 1. - smoothstep(0.03, 0.11, mw), mid = 1. - smoothstep(0.30, 1.0, max(dm.x / M.x, dm.y / M.y) * 1.4), y = vWPos.y;
    bool yard = kind > 1.5 && kind < 2.5, blind = kind > 2.5, stairs = yard && gr > 2.5 && gr < 3.5, ground = vBay.y < (stairs ? 0.93 : 1.) && y < M.y + 0.4;
    vec2 vb = vBay; if (stairs && vb.y > 0.93) vb.y -= 0.5;   // okna klatki schodowej leżą na półpiętrach
    vec2 cell = floor(vb), f = vb - cell, p = vec2((f.x - 0.5) * M.x, f.y * M.y);
    float rnd = h21(cell + s * 917.), colr = h21(vec2(cell.x, 7.) + s * 331.), lum = dot(wall, vec3(0.3, 0.6, 0.1)), look = fract(s * 23.7);
    vec3 light = min(wall * 1.20 + 0.03, vec3(0.86)), dark = wall * 0.62;

    // --- wykończenie ściany ---
    if (fin > 0.5 && fin < 1.5) wall = bricks(wall, mt, mw, s);
    else if (fin > 1.5 && fin < 2.5) { // płyty piaskowca
      vec2 q = mt / vec2(0.92, 0.46); q.x += 0.5 * mod(floor(q.y), 2.); vec2 b = abs(fract(q) - 0.5); float fd = 1. - smoothstep(0.06, 0.30, mw), h = nHash(floor(q) + s * 7.);
      wall *= 1. + ((h - 0.5) * 0.20 * vec3(0.8, 1., 1.25) + (nFbm(mt * vec2(0.8, 3.)) - 0.5) * 0.10) * fd; wall *= 1. - 0.30 * max(smoothstep(0.475, 0.49, b.y), smoothstep(0.488, 0.494, b.x)) * fine;
      wall = mix(wall, wall * vec3(0.72, 0.70, 0.68), smoothstep(0.52, 0.80, nFbm(vec2(mt.x * 0.5, mt.y * 0.16) + s * 31.)) * 0.5);
    } else if (fin > 2.5 && fin < 3.5) {
      vec2 q = vec2(mt.x / 1.25, mt.y / 0.62), b = abs(fract(q) - 0.5); wall *= 1. + (nHash(floor(q)) - 0.5) * 0.07 * mid; wall *= 1. - 0.35 * max(smoothstep(0.482, 0.49, b.y), smoothstep(0.491, 0.496, b.x)) * fine;
    }
    else if (fin > 4.5) { // mansarda: blacha na rąbek
      float g = fract(mt.x / 0.52); wall *= 1. + (nHash(vec2(floor(mt.x / 0.52), floor(y / 1.6) + s * 9.)) - 0.5) * 0.14 * mid; wall *= 1. + fine * (0.45 * band(g, 0., 0.06, mw / 0.52) - 0.4 * band(g, 0.06, 0.13, mw / 0.52)); }
    float streak = nVal(vec2(mt.x * 1.9, mt.y * 0.09 + s * 40.)), rough = nFbm(mt * 0.42 + s * 91.); wall *= 0.90 + 0.20 * rough;
    if (kind > 1.5) {
      wall = mix(wall, vec3(lum) * vec3(1.02, 0.98, 0.91), fin > 3.5 ? 0.12 : 0.38) * (0.90 - 0.16 * smoothstep(0.45, 0.85, streak) - 0.10 * smoothstep(0.5, 0.75, rough));
      if (era < 2.5 && fin < 0.5) { // odpadnięty tynk odsłania cegłę, najczęściej przy ziemi
        float th = 0.845 - 0.20 * exp(-y / 0.9) - 0.04 * step(0.7, look), m = smoothstep(th, th + 0.012, rough + (nVal(mt * 5.) - 0.5) * 0.06);
        if (m > 0.) wall = mix(mix(wall, vec3(0.30, 0.29, 0.27), smoothstep(0., 0.6, m)), bricks(vec3(0.235, 0.135, 0.10), mt, mw, s) * mix(0.72, 1., smoothstep(th + 0.01, th + 0.05, rough)), smoothstep(0.5, 1., m));
      }
      wall *= mix(0.80, 1., smoothstep(0.0, 0.9, y + (streak - 0.5) * 0.7));  // wilgoć przy ziemi
    } else wall *= 0.97 - 0.09 * smoothstep(0.55, 0.9, streak);

    // --- otwór okienny ---
    float W = 1.16, S = 0.24, H = 0.80, rec = 0.24, top = step(floors - 1.5, cell.y);
    if (era < 1.5) { H -= 0.07 * top; }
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
    bool none = blind || fin > 4.5 || M.x < 1.0 || W < 0.5 || (ground && gr > 0.5 && gr < 1.5) || (yard && era < 5.5 && !door && !stairs && colr > 0.86) || (era > 5.5 && !door && colr > 0.45) || (stairs && !door && cell.y > floors - 1.5);
    float win = none ? 0. : rect(p, c, a, dm), area = none ? 0. : W * (y1 - y0) / (M.x * M.y);

    if (mid < 0.003) { // daleko: sama średnia, bez detalu, którego i tak nie widać
      float sh = era > 4.5 && era < 5.5 ? 0.42 : 0.36; gGlass = 0.60; gWin = area * 0.95; gLit = sh * 0.55 * gWin; gLamp = lampTone(fract(s * 41.3), step(4.5, era) * step(era, 5.5));
      return mix(wall, vec3(0.1315, 0.1385, 0.142), area);
    }

    // --- detal wokół okien ---
    if (kind < 1.5) {
      if (era < 1.5) {
        if (ground) { // boniowany parter
          vec2 q = vec2(mt.x / 1.15, (y - 0.5) / 0.40); q.x += 0.5 * mod(floor(q.y), 2.); vec2 g = fract(q); float on = step(0.5, y) * fine;
          wall *= 1. - 0.42 * on * max(1. - smoothstep(0.03, 0.09, g.y), (1. - smoothstep(0.010, 0.026, g.x))) + 0.14 * on * band(g.y, 0.90, 0.99, 0.02);
        } else if (!none && look > 0.28) {
          float m = mid * smoothstep(0.02, 0.0, win), rich = step(0.60, look), first = step(abs(cell.y - 1.), 0.1);
          float frame = rect(p, c, a + 0.17, dm); wall = mix(wall, light, frame * m); wall *= 1. - 0.25 * m * fine * (frame - rect(p, c, a + 0.14, dm));
          float cy = y1 + 0.30; wall = mix(wall, light * 1.03, rect(p, vec2(0., cy), vec2(a.x + 0.30, 0.075), dm) * m); wall *= 1. - 0.34 * m * rect(p, vec2(0., cy - 0.13), vec2(a.x + 0.24, 0.05), dm); // nadproże z cieniem
          if (rich > 0.5 && y1 + 0.85 < M.y + 0.12) { // naczółek trójkątny lub odcinkowy
            float w = a.x + 0.30, k = abs(p.x) / w, arch = fract(look * 7.) > 0.5 ? 1. - k : sqrt(max(0., 1. - k * k)), t = cy + 0.09 + 0.34 * arch, on = first * m * step(k, 1.);
            float body = smoothstep(0., dm.y, p.y - cy - 0.07) * (1. - smoothstep(0., dm.y, p.y - t)); wall = mix(wall, light, body * on); wall *= 1. - 0.24 * on * body * (1. - smoothstep(0.05, 0.05 + dm.y, t - p.y - 0.06) * 0.) * smoothstep(0.05, 0.07, t - p.y);
          }
          if (rich > 0.5) { float pn = rect(p, vec2(0., y0 * 0.5), vec2(a.x, y0 * 0.24), dm) * step(cell.y, 2.5) * m; wall *= 1. + 0.10 * pn; wall *= 1. - 0.22 * fine * (pn - rect(p, vec2(0., y0 * 0.5), vec2(a.x - 0.05, y0 * 0.24 - 0.05), dm) * step(cell.y, 2.5) * m); }
        }
        if (!ground && look > 0.45 && fin < 4.5 && cell.y < floors - 0.5) wall *= 1. + mid * (0.12 * band(p.y, 0.10, 0.20, dm.y) - 0.22 * band(p.y, 0.02, 0.09, dm.y)); // gzyms kordonowy
      } else if (era < 2.5 && !ground && !none) {
        float m = mid * smoothstep(0.02, 0., win), fr = rect(p, c, a + 0.15, dm); wall = mix(wall, mix(light, vec3(0.60, 0.53, 0.42), 0.35), fr * m); wall *= 1. - 0.28 * m * fine * (rect(p, c + vec2(0., -0.05), a + 0.19, dm) - fr);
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
    if (!none && !door && !shop) { // parapet blaszany lub kamienny, pod nim zaciek
      vec3 sill = era < 2.5 && kind < 1.5 ? light * 1.04 : vec3(0.17, 0.165, 0.16) * (fract(look * 9.) > 0.5 ? 1. : 2.6);
      float on = mid * step(0.1, S); wall *= 1. - on * (0.30 * rect(p, vec2(0., y0 - 0.13), vec2(a.x + 0.10, 0.05), dm) + (kind > 1.5 ? 0.22 : 0.12) * step(p.y, y0) * step(abs(p.x), a.x + 0.12) * exp((p.y - y0) * 1.7) * smoothstep(0.35, 0.8, streak));
      wall = mix(wall, sill, on * rect(p, vec2(0., y0 - 0.04), vec2(a.x + 0.10, 0.04), dm));
    }
    // Rury spustowe na granicach przęseł, skrzynki i kratki przy ziemi.
    if (era < 3.5 && M.x > 1. && fin < 4.5 && cell.y < floors - 0.5) {
      float id = floor(vBay.x + 0.5), hp = h21(vec2(id, 11.) + s * 71.), px = (vBay.x - id) * M.x; // przy szerszym odstępie rur mniej niż przęseł
      if (hp > (yard ? 0.80 : 0.94)) { float r = 0.062, pipe = 1. - smoothstep(r - dm.x * 0.5, r + dm.x * 0.5, abs(px)), q = clamp(px / r, -1., 1.), joint = step(fract(y / 2.1), 0.025);
        wall *= 1. - 0.30 * mid * band(px, r, r + 0.09, dm.x); wall = mix(wall, vec3(0.30, 0.31, 0.32) * (fract(hp * 77.) > 0.5 ? 1. : 0.55) * (0.62 + 0.55 * sqrt(max(0., 1. - q * q)) - 0.22 * q + 0.3 * joint), pipe * mid); }
    }
    if (yard && ground && colr > 0.66 && gr < 0.5 && M.x * 0.5 - 0.80 > (none ? -9. : a.x)) { // skrzynka elektryczna albo gazowa
      vec2 bc = vec2(M.x * 0.5 - 0.42, 1.15), bh = colr > 0.8 ? vec2(0.24, 0.32) : vec2(0.30, 0.42); float bx = rect(p, bc, bh, dm); vec3 k = colr > 0.8 ? vec3(0.42, 0.33, 0.07) : vec3(0.36, 0.37, 0.36);
      wall *= 1. - 0.35 * mid * rect(p, bc + vec2(0.03, -0.05), bh + 0.03, dm); wall = mix(wall, k * (1. - 0.35 * fine * (1. - rect(p, bc, bh - 0.025, dm))) * (1. - 0.4 * fine * rect(p, bc + vec2(0.14, 0.), vec2(0.018, 0.05), dm)), bx * mid);
    }
    if (kind > 1.5 && kind < 2.5 && !ground && !none && fract(rnd * 71.) > 0.955) { // klimatyzator pod oknem
      vec2 bc = vec2(0., 0.34), q = (p - bc - vec2(-0.12, 0.)) / 0.21; float bx = rect(p, bc, vec2(0.42, 0.29), dm); wall *= 1. - 0.4 * mid * rect(p, bc + vec2(0.05, -0.07), vec2(0.45, 0.3), dm);
      wall = mix(wall, vec3(0.62, 0.62, 0.59) * mix(1., dot(q, q) < 1. ? 0.45 + 0.2 * sin(dot(q, q) * 26.) : 1., fine), bx * mid);
    }
    if (win * mid <= 0.001 && mid > 0.999) return wall;

    // --- szyba w głębi ościeża: promień przesuwa się o grubość muru ---
    vec3 V = normalize(vWPos - cameraPosition); vec2 T = vec2(-vWNor.z, vWNor.x); float vn = max(-dot(V, vWNor), 0.12);
    vec2 sh = vec2(dot(V.xz, T), V.y) * rec / vn * mid, q = p + sh, lp = vec2(q.x + a.x, q.y - y0) / vec2(W, y1 - y0);
    float inside = rect(q, c, a, dm); vec3 reveal = wall * (q.y > y1 ? 0.42 : q.y < y0 ? 1.02 : 0.70);
    float share = era > 4.5 && era < 5.5 ? 0.42 : 0.36, tone = fract(rnd * 41.3), office = step(4.5, era) * step(era, 5.5), on;
    gTilt = (rnd - 0.5) * mid; gGlass = 0.60;
    if (door) {
      bool gate = era < 1.5 && !yard; vec3 paint = fract(s * 5.3) > 0.55 ? vec3(0.17, 0.085, 0.045) : fract(s * 5.3) > 0.25 ? vec3(0.055, 0.10, 0.075) : vec3(0.13, 0.13, 0.135); if (yard || era > 5.5) paint = mix(paint, vec3(0.20, 0.21, 0.20), 0.6);
      float split = gate ? 0.74 : yard ? 2. : 0.84, leaves = yard ? 1. : 2., lx = fract(lp.x * leaves), ly = clamp(lp.y / split, 0., 1.); vec2 lw = dm / vec2(W, y1 - y0);
      vec2 pn = vec2(lx, fract(ly * 3.)); float pan = band(pn.x, 0.16, 0.84, lw.x * leaves) * band(pn.y, 0.10, 0.88, lw.y * 3.);
      vec3 leaf = paint * (0.9 + 0.2 * nVal(vec2(q.x * 30., q.y * 1.5))) * (1. - 0.28 * pan) * (1. - 0.5 * fine * (1. - smoothstep(0.01, 0.03, abs(lx - (leaves > 1.5 ? 0. : -1.)))));
      float glassy = step(split, lp.y); if (!gate && ly > 0.36) glassy = max(glassy, pan * step(0.35, ly) * (yard ? step(0.66, ly) : 1.));
      float grille = gate ? max(step(0.90, fract(q.x / 0.16)), step(0.9, fract(length(q - vec2(0., split * (y1 - y0))) / 0.28))) * fine : 0.;
      vec3 pane = mix(leaf, mix(vec3(0.045, 0.05, 0.055), vec3(0.03), grille), glassy); pane = mix(pane, vec3(0.55, 0.50, 0.38), fine * rect(q, vec2(W * 0.06 + (leaves < 1.5 ? W * 0.32 : 0.), 1.05), vec2(0.02, 0.09), dm) );
      gGlass *= glassy * (1. - grille); gWin = win * inside * mid; gLit = glassy * 0.55 * gWin; gLamp = vec3(1., 0.78, 0.48); return mix(wall, mix(reveal, pane, inside), win * mid);
    }
    vec3 pane = mix(vec3(0.040, 0.050, 0.060), vec3(0.115, 0.125, 0.130), tone * 0.8) * (1. + office * 0.9 * smoothstep(0.55, 1., lp.y)); float clothLit = 0., ck = fract(rnd * 7.7), sway = sin(uTime * (0.5 + ck) + rnd * 40.) * step(0.72, fract(rnd * 19.)) * 0.035;
    if (shop) { pane = vec3(0.10); gRoom = roomView(vec2(vWPos.x * T.x + vWPos.z * T.y, q.y), M.y, s, true, 1., mw); gIn = fine; }
    else {
      vec3 cloth = ck < 0.62 ? vec3(0.52, 0.50, 0.46) : ck < 0.75 ? vec3(0.42, 0.30, 0.17) : ck < 0.86 ? vec3(0.20, 0.26, 0.30) : vec3(0.36, 0.16, 0.13);
      float fold = 0.86 + 0.14 * sin((lp.x + sway * lp.y) * W * 42. + 2. * sin(lp.y * 3. + rnd * 6.)) * fine;
      if (office > 0.5 || stairs) { float bl = step(0.45, ck) * (0.15 + 0.6 * fract(rnd * 23.1)); clothLit = step(1. - bl, lp.y) * (stairs ? 0. : 1.); cloth = vec3(0.46) * (0.9 + 0.1 * step(0.5, fract(lp.y * (y1 - y0) / 0.05))); fold = 1.; }
      else if (ck < 0.34) clothLit = 0.62;                                                        // firanka na całe okno
      else if (ck < 0.72) { float d = 0.24 + 0.16 * fract(rnd * 13.) + sway * (1.2 - lp.y); clothLit = max(smoothstep(d + 0.02, d, lp.x), smoothstep(1. - d - 0.02, 1. - d, lp.x)); } // zasłony po bokach
      else if (ck < 0.86) { clothLit = step(1. - 0.2 - 0.6 * fract(rnd * 23.1), lp.y); cloth = vec3(0.56, 0.53, 0.46); fold = 1.; } // roleta
      pane = mix(pane, cloth * fold * 0.62, clothLit * 0.88 * mid);
      if (ck > 0.86) pane = mix(pane, vec3(0.05, 0.10, 0.03), fine * step(lp.y, 0.16 + 0.16 * nVal(vec2(lp.x * 9., rnd * 50.))) * step(0.45, nVal(vec2(lp.x * 5., rnd * 70.)))); // rośliny na parapecie
    }
    // Rama i podział: kamienica – słupek i ślemię, MDM – trzy kwatery z nadświetlem, blok – asymetrycznie, nowe – dwie tafle.
    float fr = shop || office > 0.5 ? 0.045 : 0.075, ph = y1 - y0; vec2 e = vec2(a.x - abs(q.x), min(q.y - y0, y1 - q.y));
    float bar = max(1. - smoothstep(fr - dm.x * 0.5, fr + dm.x * 0.5, e.x), 1. - smoothstep(fr - dm.y * 0.5, fr + dm.y * 0.5, e.y));
    #define VBAR(at_, th_) bar = max(bar, 1. - smoothstep((th_) - dm.x * 0.5, (th_) + dm.x * 0.5, abs(q.x - (at_))));
    #define HBAR(at_, th_) bar = max(bar, 1. - smoothstep((th_) - dm.y * 0.5, (th_) + dm.y * 0.5, abs(q.y - (at_))));
    if (shop) { VBAR(0., 0.025) HBAR(y1 - 0.42, 0.025) }
    else if (stairs) { VBAR(0., 0.02) HBAR(y0 + ph * 0.5, 0.02) }
    else if (era < 1.5) { VBAR(0., 0.05) if (fract(rnd * 31.) > 0.18) { HBAR(y0 + ph * 0.70, 0.045) } }
    else if (era < 2.5) { float third = W / 6.; VBAR(third, 0.035) VBAR(-third, 0.035) HBAR(y0 + ph * 0.72, 0.035) }
    else if (era < 3.5) { VBAR(W * (look > 0.5 ? 0.17 : -0.17), 0.045) if (W > 2.1) { VBAR(W * (look > 0.5 ? -0.17 : 0.17), 0.03) } }
    else { VBAR(0., 0.03) if (office > 0.5) { HBAR(y0 + ph * 0.78, 0.022) } }
    vec3 frameCol = shop || era > 3.5 ? vec3(0.075, 0.08, 0.085) : fract(rnd * 31.) < 0.18 || fract(s * 11.9) > 0.40 ? vec3(0.68, 0.67, 0.64) : fract(s * 11.9) > 0.16 ? vec3(0.19, 0.105, 0.055) : vec3(0.42, 0.43, 0.41);
    if (ground && !shop && fract(rnd * 5.3) > 0.35 && era < 3.5) { float g = max(step(0.86, fract(q.x / 0.13)), step(0.95, fract((q.y - y0) / 0.55))) * fine; pane *= 1. - 0.75 * g; gGlass *= 1. - g; } // kraty na parterze
    bar *= mid; pane = mix(pane, frameCol, bar); gGlass *= 1. - bar;
    pane *= 1. - 0.45 * mid * max(smoothstep(0.80, 1.0, lp.y), smoothstep(0.16, 0., lp.x) * 0.7);  // cień nadproża i ościeża
    on = shop ? 1. : lampOn(rnd, share, tone); if (office > 0.5) on = max(on * 0.7, lampOn(h21(vec2(cell.y, floor(cell.x / 6.)) + s * 431.), 0.30, 0.)); if (stairs) on = 0.8 * step(0.35, fract(s * 77.));
    if (office > 0.5 && fine > 0.) { gRoom = roomView(vec2(vWPos.x * T.x + vWPos.z * T.y, q.y), M.y, s, false, on * 0.9 + 0.1, mw) * mix(0.30 + 0.35 * on, on * 0.9, uNight); gIn = fine * (1. - clothLit); }
    gIn *= win * inside * (1. - bar) * mid;
    gLamp = shop ? vec3(1., 0.84, 0.60) : lampTone(tone, office); if (clothLit > 0.3 && ck > 0.62 && office < 0.5) gLamp *= mix(vec3(1.), ck < 0.75 ? vec3(1., 0.72, 0.40) : ck < 0.86 ? vec3(1., 0.90, 0.72) : vec3(1., 0.45, 0.34), clothLit);
    float room = shop ? 0.6 : (0.34 + 0.66 * fract(rnd * 17.3)) * (0.62 + 0.38 * lp.y) * mix(1., 0.62, clothLit) * mix(0.75, 1.15, smoothstep(0.75, 0., length(lp - vec2(0.3 + 0.4 * tone, 0.75))));
    gWin = mix(area * 0.95, win * inside, mid); gLit = mix(share * 0.55, on * room * (1. - bar * 0.85), mid) * gWin * (1. - gIn); if (shop) gRoom *= mix(0.62, 0.95, uNight);
    vec3 seen = mix(reveal, pane, inside), avg = mix(wall, mix(vec3(0.085, 0.095, 0.10), vec3(0.24), 0.30), area);
    return mix(avg, mix(wall, seen, win), mid);
  }

  // Dachy, kominy i urządzenia: wzór leży wzdłuż osi budynku.
  vec3 surfaceTone(vec3 col){
    float m = floor(vFace.x - ${SURFACE}. + 0.5), s = vKind.y, cs = cos(vFace.y), sn = sin(vFace.y); vec2 P = vec2(vWPos.x * cs + vWPos.z * sn, -vWPos.x * sn + vWPos.z * cs);
    if (vWNor.y < 0.5) { vec2 mt = vec2(dot(vWPos.xz, vec2(-vWNor.z, vWNor.x)), vWPos.y); float w = max(fwidth(mt.x), fwidth(mt.y));
      if (m > 8.5 && m < 9.5) return bricks(col, mt, w, s);
      if (m > 9.5 && m < 10.5) return col * (1. - 0.45 * smoothstep(0.35, 0.75, fract(mt.y / 0.11)) * (1. - smoothstep(0.03, 0.10, w)));
      return col; }
    if (vWNor.y < 0.985) { vec2 d = normalize(vWNor.xz); P = vec2(dot(vWPos.xz, vec2(-d.y, d.x)), dot(vWPos.xz, d) / max(vWNor.y, 0.2)); }
    float w = max(fwidth(P.x), fwidth(P.y)), fine = 1. - smoothstep(0.04, 0.20, w), mid = 1. - smoothstep(0.3, 1.4, w), big = nFbm(P * 0.13 + s * 71.);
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
      vec2 k = P / vec2(0.24, 0.34), g = fract(k); col *= 1. + (nHash(floor(k)) - 0.5) * 0.34 * fine; col *= 1. - 0.42 * fine * smoothstep(0.80, 1., g.y); col *= 1. + 0.22 * fine * (sin(g.x * 6.2832) * 0.5); col *= 0.82 + 0.36 * big;
      col = mix(col, vec3(0.10, 0.10, 0.07), smoothstep(0.62, 0.8, nFbm(P * 0.5 + 9.)) * 0.45);
    } else if (m < 5.5) { // żwir z chodnikiem z płyt
      float gm = 1. - smoothstep(0.02, 0.12, w); col *= 1. + (nHash(floor(P / 0.055)) - 0.5) * 0.7 * gm + (nVal(P * 2.4) - 0.5) * 0.18 * mid; col *= 0.86 + 0.3 * big;
    } else if (m < 6.5) { // zielony dach: rozchodniki
      float n1 = nFbm(P * 1.3 + s * 17.), n2 = nVal(P * 5.); col = mix(vec3(0.085, 0.115, 0.035), vec3(0.17, 0.17, 0.06), smoothstep(0.35, 0.65, n1)); col = mix(col, vec3(0.23, 0.10, 0.07), smoothstep(0.62, 0.74, nFbm(P * 0.6 + 40.)) * 0.6); col *= 0.75 + 0.5 * n2 * mid + 0.12;
    } else if (m < 7.5) { vec2 g = abs(fract(P / vec2(1.1, 1.8)) - 0.5); float b = max(smoothstep(0.46, 0.47, g.x), smoothstep(0.475, 0.48, g.y)) * fine; col = mix(col * 0.5, vec3(0.42), b); gWin = 1. - b; gGlass = 0.95; gLamp = vec3(1., 0.86, 0.66); gLit = 0.35 * step(0.5, fract(s * 9.1)) * gWin; }
    else if (m < 8.5) { vec2 g = abs(fract(P / 2.4) - 0.5); col *= 1. + (nHash(floor(P / 2.4)) - 0.5) * 0.10 * mid; col *= 1. - 0.25 * fine * max(smoothstep(0.488, 0.494, g.x), smoothstep(0.488, 0.494, g.y)); col *= 0.80 + 0.36 * big; }
    return col;
  }

  // Odbicie w szybie: niebo z obłokami, dwa plany zabudowy i ulica; wysokość linii dachów zależy od piętra, z którego patrzymy.
  vec3 cityMirror(vec3 R){
    float flat2 = max(length(R.xz), 0.04), el = R.y / flat2, az = atan(R.z, R.x), day = 1. - uNight;
    vec3 c = mix(uSkyLow, uSkyTop, smoothstep(0., 0.6, R.y)) * mix(1., 0.75, uNight);
    if (R.y > 0.02 && day > 0.02) c = mix(c, vec3(dot(uSkyLow, vec3(0.34))) * 1.25, smoothstep(0.02, 0.22, R.y) * 0.55 * smoothstep(0.48, 0.74, nFbm(R.xz / (R.y + 0.25) * 1.4)) * day);
    for (int i = 0; i < 2; i++) {
      float D = i == 0 ? 190. : 42., a = az * (i == 0 ? 11. : 2.4) + (vWPos.x * R.z - vWPos.z * R.x) / flat2 / D * 0.9 + float(i) * 3.7, id = floor(a), h = nHash(vec2(id, 5. + float(i))), top = i == 0 ? 18. + 95. * h * h * h : 13. + 13. * h, line = (top - vWPos.y) / D, e = 0.012;
      float m = smoothstep(line + e, line - e, el); vec3 k = mix(vec3(0.34, 0.31, 0.27), vec3(0.22, 0.25, 0.28), nHash(vec2(id, 9.))) * dot(uSkyLow, vec3(0.4)) * (i == 0 ? 1.15 : 0.95);
      vec2 g = vec2(fract(a * (i == 0 ? 5. : 6.)), fract((el * D + vWPos.y) / 3.4)); float w = band(g.x, 0.3, 0.72, 0.12) * band(g.y, 0.28, 0.76, 0.12); k *= 1. - 0.30 * w; k += uNight * w * step(0.62, nHash(vec2(floor(a * 6.), floor((el * D + vWPos.y) / 3.4)))) * vec3(0.55, 0.38, 0.2);
      c = mix(c, i == 0 ? mix(k, uSkyLow * 0.8, 0.45) : k, m);
    }
    float gl = -vWPos.y / 30.; c = mix(c, uSkyLow * vec3(0.20, 0.22, 0.17) * (0.7 + 0.6 * nVal(vec2(az * 16., el * 5.))), smoothstep(gl + 0.05, gl - 0.10, el));
    return c;
  }`;

export function createFacadeMaterial() {
  const m = new THREE.MeshLambertMaterial({ vertexColors: true });
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, worldUniforms);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', `#include <common>
        attribute vec4 aWall, aFace; varying vec2 vBay; flat varying vec2 vKind; varying vec3 vWPos; varying vec3 vWNor; flat varying vec4 vFace;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vBay = aWall.xy; vKind = aWall.zw; vWPos = position; vWNor = normal; vFace = aFace;`)
      // Ściana niemal równoległa do promieni słońca zajmuje w mapie cieni po kilka metrów na teksel i zacienia sama siebie w schodki.
      // Odsunięcie w stronę słońca rośnie z nachyleniem, więc schodki znikają, a cienie na wprost zostają na miejscu.
      .replace('#include <shadowmap_vertex>', `#include <shadowmap_vertex>
        #if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
        for (int i = 0; i < NUM_DIR_LIGHT_SHADOWS; i++) { mat4 S = directionalShadowMatrix[i]; vec3 L = vec3(S[0].z, S[1].z, S[2].z), X = vec3(S[0].x, S[1].x, S[2].x); L = normalize(L); float c = dot(normal, L); if (c < 0.) L = -L; c = abs(c);
          float texel = 1. / (length(X) * directionalLightShadows[i].shadowMapSize.x); vDirectionalShadowCoord[i] += S * vec4(L * min(texel * 1.9 * sqrt(1. - c * c) / max(c, 0.06), 9. * texel), 0.); }
        #endif`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>\n#define KW_WALL\n${COMMON}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        gWin = 0.; gLit = 0.; gGlass = 0.; gTilt = 0.; gRoom = vec3(0.); gIn = 0.; gLamp = mix(vec3(1.0, 0.56, 0.22), vec3(0.95, 0.82, 0.62), step(0.6, fract(vKind.y * 13.7)));
        float style = floor(vKind.x + 0.5);
        // Zacieki i nierówności tynku; przy ziemi ściana ciemnieje.
        vec2 wp = vec2(vWPos.x + vWPos.z, vWPos.y), mt = vec2(dot(vWPos.xz, vec2(-vWNor.z, vWNor.x)), vWPos.y);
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
          float rnd = h21(cell + vKind.y * 917.);
          float tone = mix(0.5, rnd, detail);
          gGlass = style < 0.5 ? 1. : 0.55;
          vec3 wall = diffuseColor.rgb;
          float mw = max(fwidth(mt.x), fwidth(mt.y));
          if (style > 1.5 && style < 2.5) {
            vec2 q = mt / (vWPos.y < 4.2 ? vec2(1.1, 0.52) : vec2(1.5, 0.75)); q.x += 0.5 * mod(floor(q.y), 2.); vec2 bf = abs(fract(q) - 0.5); float fd = 1. - smoothstep(0.02, 0.10, mw);
            wall *= 1. + (nHash(floor(q)) - 0.5) * 0.10 * fd; wall *= 1. - (vWPos.y < 4.2 ? 0.34 : 0.16) * max(smoothstep(0.465, 0.485, bf.y), smoothstep(0.48, 0.49, bf.x)) * fd;
          }
          if (style > 0.5 && style < 1.5) wall *= mix(1., 0.94, band(f.y, 0., 0.05, w.y) * detail);        // gzyms między piętrami
          if (style > 1.5 && style < 2.5) wall *= mix(1., 1.07, band(f.x, 0.86, 1.14, w.x) * detail);       // lizeny
          if (vWPos.y < 4.0 && style > 0.5) wall *= 0.88;
          vec2 lp = (f - r.xz) / (r.yw - r.xz);                                  // położenie w oknie 0…1
          if (style > 0.5) {
            float sill = band(f.y, r.z - 0.07, r.z - 0.01, w.y) * band(f.x, r.x - 0.05, r.y + 0.05, w.x);
            wall *= 1. + 0.16 * sill * detail;                                    // parapet
            wall *= 1. - 0.22 * band(f.y, r.z - 0.13, r.z - 0.07, w.y) * band(f.x, r.x - 0.05, r.y + 0.05, w.x) * detail;
          }
          vec3 pane = style < 0.5 ? diffuseColor.rgb * (0.50 + 0.10 * tone) : mix(vec3(0.075, 0.095, 0.115), vec3(0.17, 0.19, 0.20), tone);
          if (style < 0.5) { // biurowiec: żaluzje opuszczone do różnej wysokości, w głębi pas sufitu
            float bl = step(0.62, fract(rnd * 7.7)) * (0.15 + 0.55 * fract(rnd * 23.1)); pane = mix(pane, diffuseColor.rgb * 0.45 + 0.13, step(1. - bl, lp.y) * 0.5 * detail * win); pane *= 1. - 0.25 * detail * smoothstep(0.10, 0., lp.y);
          }
          if (style > 0.5 && win > 0.) {
            // Zasłony i rolety w części okien, rama i szczeblina, cień ościeża u góry i z boku.
            float blind = step(0.55, fract(rnd * 7.7)) * (0.25 + 0.6 * fract(rnd * 23.1));
            if (style < 2.5) pane = mix(pane, vec3(0.50, 0.48, 0.44) * (0.7 + 0.3 * tone), step(1. - blind, lp.y) * 0.75 * detail);
            vec2 fr = vec2(0.055, 0.045) * (style > 2.5 ? 0.45 : 1.); vec2 lw = w / (r.yw - r.xz);
            float frame = 1. - band(lp.x, fr.x, 1. - fr.x, lw.x) * band(lp.y, fr.y, 1. - fr.y, lw.y);
            frame = max(frame, band(lp.x, 0.5 - fr.x * 0.5, 0.5 + fr.x * 0.5, lw.x));
            vec3 frameCol = style > 2.5 ? vec3(0.10, 0.11, 0.12) : fract(vKind.y * 11.9) > 0.35 ? vec3(0.72, 0.71, 0.68) : vec3(0.24, 0.17, 0.12);
            pane = mix(pane, frameCol, frame * detail);
            pane *= 1. - 0.55 * detail * max(smoothstep(0.86, 0.95, lp.y), 1. - smoothstep(0.03, 0.10, lp.x));
            gGlass *= 1. - frame * detail;
          }
          gTilt = (rnd - 0.5) * detail;
          diffuseColor.rgb = mix(style < 0.5 ? wall * 0.72 : wall, pane, gWin);
          // Nocą świeci część okien; w biurowcach częściej całe fragmenty pięter.
          float floorOn = h21(vec2(cell.y, floor(cell.x / 7.)) + vKind.y * 431.);
          float on = style < 0.5 ? step(0.60, floorOn * 0.7 + rnd * 0.3) : step(style > 2.5 ? 0.52 : 0.66, rnd);
          if (style < 0.5 || vFace.x > 0.5) gLamp = mix(gLamp, lampTone(style < 0.5 ? fract(floorOn * 17.) : tone, step(style, 0.5)), detail);
          if ((style < 0.5 || style > 2.5) && abs(vWNor.y) < 0.3) { // za szkłem widać wnętrze: przy ziemi lokale i hole, wyżej sufity biur
            bool shop = cell.y < 0.5 && vWPos.y < 5.5; float fw = max(fwidth(vBay.y), 1e-5), fh = clamp(fwidth(vWPos.y) / fw, 2.6, 6.), nearF = 1. - smoothstep(0.035, 0.13, mw), lamp = shop ? 1. : on;
            if (nearF > 0. && win > 0.) { float up = shop ? vWPos.y : f.y * fh; gRoom = roomView(vec2(mt.x, up), shop ? max(fh, 3.6) : fh, vKind.y, shop, lamp * 0.9 + 0.1, mw) * (shop ? mix(0.62, 0.95, uNight) : mix(0.30 + 0.35 * on, on * 0.9, uNight));
              float bl = style < 0.5 && !shop ? step(0.62, fract(rnd * 7.7)) * (0.15 + 0.55 * fract(rnd * 23.1)) : 0.; gIn = gWin * nearF * gGlass / (style < 0.5 ? 1. : 0.55) * (1. - step(1. - bl, lp.y)) * (shop ? 1. : 0.85); if (shop) gGlass *= mix(1., 0.6, nearF); }
          }
          gLit = (1. - gIn) * mix(0.22, on * (0.30 + 0.70 * fract(rnd * 17.3)) * mix(0.6, 1., f.y), detail) * gWin;
        } else if (style < -1.5) { gLit = 1.; }`)
      .replace('#include <opaque_fragment>', `
        outgoingLight = mix(outgoingLight, gRoom, gIn);
        if (gWin * gGlass > 0.004) {
          vec3 V = normalize(vWPos - cameraPosition), N = normalize(vWNor), R = reflect(V, normalize(N + vec3(gTilt, gTilt * 0.7, -gTilt) * 0.05)); // szyby nigdy nie są idealnie równe
          float fres = 0.10 + 0.90 * pow(1. - clamp(dot(-V, N), 0., 1.), 4.);
          outgoingLight = mix(outgoingLight, cityMirror(R), gWin * gGlass * clamp(fres + (gGlass > 0.9 ? 0.26 : 0.05), 0., 0.88));
          #if NUM_DIR_LIGHTS > 0
            float flare = max(dot(R, kwSunDir.xyz), 0.); outgoingLight += directionalLights[0].color * kwLit * gWin * gGlass * fres * (pow(flare, 900.) * 9. + pow(flare, 60.) * 0.5); // słońce odbite w szybach
          #endif
        }
        outgoingLight += gLit * uNight * gLamp * 0.95;
        #include <opaque_fragment>`);
  };
  return m;
}
