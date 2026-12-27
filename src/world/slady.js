// Ślady używania na ścianach (GLSL dla cityWall w facade.js): co zostało po zburzonych sąsiadach, dawnych szyldach, zamalowanych bazgrołach i kablach.
// Wzory są wymyślone i powtarzalne: zależą od ziarna budynku i miejsca na ścianie. Nowe budynki (epoka od 4) zostają czyste. Wszystko zanika z odległością.
// Wymaga NOISE, thin() z okna.js i bricks() z facade.js.
export const SLADY_GLSL = `
  /* Prostokąt o środku c i połowach h, brzeg rozmyty na piksel w. */
  float slab2(vec2 p, vec2 c, vec2 h, float w){ vec2 d = abs(p - c) - h; return smoothstep(w, -w, max(d.x, d.y)); }

  /* Ściana ślepa starego domu. H wysokość ściany. */
  vec3 gable(vec3 c, vec2 mt, float H, float s, float era, float fin, float mw){
    if (era > 3.5 || fin > 4.5) return c; float mid = 1. - smoothstep(0.12, 0.50, mw), fine = 1. - smoothstep(0.02, 0.07, mw), y = mt.y, w = mw * 0.7 + 0.004, lum = dot(c, vec3(0.3, 0.6, 0.1)); if (mid <= 0.) return c; bool old = era < 2.5;
    float r = fract(s * 83.1), wob = nVal(mt * vec2(1.3, 1.7) + s * 11.) - 0.5, x = mt.x + s * 40.;
    if (old && r > 0.22) { /* obrys zburzonego sąsiada: linia dachu, stropy, gniazda po belkach i farba pokoi */
      float wide = 13. + 7. * fract(s * 19.7), k = x / wide, id = floor(k), f = fract(k), h = nHash(vec2(id, s * 77.)), fh = 3.25, top = min(H * 0.86, fh * (1. + floor(1. + 2.6 * fract(h * 9.)))), ridge = top + (h > 0.62 ? 2.6 * (1. - abs(f - 0.5) * 2.) : 1.5 * f) + wob * 0.10;
      float on = step(0.30, h), inX = min(f, 1. - f) * wide - 0.25 + wob * 0.12, under = on * smoothstep(-w, w, min(inX, ridge - y));
      if (on > 0.) {
        vec2 room = vec2(f * wide / (3.4 + 1.4 * fract(h * 31.)), y / fh); float n = nHash(floor(room) + id * 7. + s * 5.), below = step(y, top); vec3 paint = n < 0.22 ? vec3(0.90, 0.99, 0.88) : n < 0.42 ? vec3(1.07, 0.95, 0.89) : n < 0.52 ? vec3(0.91, 0.97, 1.04) : n < 0.72 ? vec3(1.07, 1.01, 0.86) : vec3(1.04);
        c = mix(c, c * mix(vec3(1.05), paint, below * smoothstep(0.25, 0.62, nFbm(mt * 0.9 + n * 30.))) * (0.90 + 0.18 * n), under * mid);
        float beam = abs(fract(room.y + 0.04) - 0.04) * fh, sock = slab2(vec2((fract(x / 0.92) - 0.5) * 0.92, beam), vec2(0.), vec2(0.075, 0.09), w); c *= 1. - under * below * mid * step(0.8, y) * (0.20 * smoothstep(0.17, 0.11, beam + wob * 0.05) + 0.42 * fine * sock * step(0.35, nHash(vec2(floor(x / 0.92), floor(room.y + 0.5)))));
        float rib = fract(room.x), wallL = min(rib, 1. - rib) * (3.4 + 1.4 * fract(h * 31.)); c = mix(c, c * 1.12, under * below * mid * smoothstep(0.10 + w, 0.10 - w, wallL) * 0.8);
        float tar = max(smoothstep(0.10 + w, 0.10 - w, abs(ridge - y)) * step(-0.05, inX), smoothstep(0.05 + w, 0.05 - w, abs(inX)) * step(y, ridge) * 0.6) * on; c = mix(c, vec3(0.055, 0.052, 0.050), 0.62 * tar * mid * (0.55 + 0.45 * nVal(mt * 6.))); } }
    if (old) { /* przewody kominowe: pionowe pasy, u góry okopcone */
      float k = x / 6.3, f = (fract(k) - 0.5) * 6.3, h = nHash(vec2(floor(k), s * 31.)), half_ = 0.35 + 0.5 * fract(h * 17.), band_ = step(0.55, h) * smoothstep(half_ + w, half_ - w, abs(f + wob * 0.12)), up = max(H - y, 0.);
      c *= 1. - mid * band_ * (0.09 + 0.40 * exp(-up / 1.9) * smoothstep(0.2, 0.7, nVal(vec2(mt.x * 3., mt.y * 0.7)))); }
    { vec2 g = vec2(x / 4.7, y / 3.25), i = floor(g), q = (fract(g) - 0.5) * vec2(4.7, 3.25); float h = nHash(i + s * 19.); vec2 o = vec2((fract(h * 13.) - 0.5) * 2.2, 0.25);
      if (h > 0.80 && i.y > 0.5 && y < H - 1.6 && fine > 0.) { /* kratka wentylacyjna albo lufcik, pod nim zaciek */
        bool lufcik = h > 0.93; vec2 hs = lufcik ? vec2(0.24, 0.36) : vec2(0.085, 0.115); float hole = slab2(q, o, hs, w), rim = slab2(q, o, hs + (lufcik ? 0.07 : 0.03), w); vec2 d = q - o; c *= 1. - 0.30 * mid * step(d.y, -hs.y) * exp((d.y + hs.y) * 1.5) * smoothstep(hs.x + 0.05, 0., abs(d.x)) * nVal(vec2(mt.x * 14., mt.y * 0.6));
        c = mix(c, vec3(lum) * (lufcik ? 1.25 : 0.8), rim * mid * 0.8); float bars = lufcik ? max(smoothstep(0.018 + w, 0.018 - w, abs(d.x)), smoothstep(0.03 + w, 0.03 - w, min(hs.x - abs(d.x), hs.y - abs(d.y)))) : step(0.5, fract(d.y / 0.038)) * fine; c = mix(c, mix(vec3(0.018, 0.020, 0.022), lufcik ? vec3(0.30, 0.27, 0.22) : vec3(0.20, 0.19, 0.175), bars), hole * mid); }
      if (old && h < 0.12 && i.y > 0.5 && y < H - 1. && fine > 0.) { vec2 d = vec2(q.x - (fract(h * 91.) - 0.5) * 3., (fract(g.y + 0.04) - 0.08) * 3.25); float plate = max(smoothstep(0.15 + w, 0.15 - w, length(d)), 0.); c = mix(c, vec3(0.085, 0.062, 0.050) * (0.7 + 0.8 * smoothstep(0.03 + w, 0.03, length(d))), plate * fine); c = mix(c, c * vec3(0.80, 0.62, 0.48), 0.5 * fine * step(d.y, -0.1) * smoothstep(0.10, 0.02, abs(d.x)) * exp((d.y + 0.1) * 1.4)); } /* kotwa ściągu z rdzą */
    }
    if (r > 0.55 && H > 9.) { /* wyblakła reklama malowana na tynku: sama plama barwy, ramka i rytm nieczytelnych liter */
      float k = x / 23., f = (fract(k) - 0.5) * 23., h = nHash(vec2(floor(k), s * 3.)); vec2 q = vec2(f, y - H * (0.50 + 0.12 * h)), hs = vec2(3.6 + 1.5 * h, 1.5 + 0.7 * fract(h * 7.)); float in_ = slab2(q, vec2(0.), hs, w) * step(0.35, h), worn = smoothstep(0.30, 0.62, nFbm(mt * 1.1 + s * 71.)) * (0.7 + 0.3 * nVal(mt * 13.)); vec3 pa = h < 0.6 ? vec3(0.62, 0.47, 0.33) : h < 0.8 ? vec3(0.40, 0.48, 0.55) : vec3(0.50, 0.55, 0.42);
      float row = slab2(vec2(fract(q.x / 0.78) - 0.5, q.y - hs.y * 0.22), vec2(0.), vec2(0.36 - 0.14 * nHash(vec2(floor(q.x / 0.78), 2.)), 0.42), w) + slab2(vec2(fract(q.x / 0.34) - 0.5, q.y + hs.y * 0.55), vec2(0.), vec2(0.33, 0.13), w); c = mix(c, mix(c * pa * 1.55, vec3(lum) * 1.12, clamp(row, 0., 1.) * step(abs(q.x), hs.x - 0.5) * 0.8), in_ * worn * mid * 0.62); }
    { float k = x / 17., f = (fract(k) - 0.5) * 17. - 6., wire = smoothstep(0.009 + w, 0.009, abs(f)), clip = smoothstep(0.03 + w, 0.03, abs(f)) * step(abs(fract(y / 1.2) - 0.5) * 1.2, 0.03); c = mix(c, vec3(0.10, 0.10, 0.105), min(1., 0.012 / w) * max(wire, clip) * mid * 0.85); } /* zwód piorunochronu */
    return c;
  }

  /* Ściany z oknami: zamalowane bazgroły, kable z puszkami, ślad po szyldzie. busy: przęsło zajęte przez lokal, bramę albo drzwi. */
  vec3 marks(vec3 c, vec2 mt, float H, float fh, float s, float era, float fin, float kind, bool busy, float mw){
    if (era > 3.5 || fin > 4.5 || mt.y > fh + 0.8) return c; float mid = 1. - smoothstep(0.08, 0.35, mw), fine = 1. - smoothstep(0.015, 0.05, mw), y = mt.y, w = mw * 0.7 + 0.003, x = mt.x + s * 40.; if (mid <= 0.) return c; bool plaster = fin < 0.5 || fin > 3.5; float lum = dot(c, vec3(0.3, 0.6, 0.1)), yard = step(1.5, kind);
    if (plaster && y < 2.5) { /* wałek w trochę innym odcieniu: tak znikają bazgroły na każdej ulicy */
      float k = x / 3.7, i = floor(k), h = nHash(vec2(i, s * 57.)); if (h > mix(0.66, 0.50, yard)) { float h2 = fract(h * 37.); vec2 q = vec2((fract(k) - 0.5) * 3.7 + (h2 - 0.5) * 0.8, y - 1.05 - 0.45 * fract(h * 71.)), hs = vec2(0.55 + 0.75 * h2, 0.32 + 0.38 * fract(h * 113.)); float edge = (nVal(vec2(floor(q.y / 0.19) * 3.7, i)) - 0.5) * 0.30 + (nVal(mt * vec2(3., 17.)) - 0.5) * 0.05, a = smoothstep(w, -w, max(abs(q.x) - hs.x + edge * step(abs(q.y), hs.y), abs(q.y) - hs.y + 0.10 * (nVal(vec2(q.x * 2.3, i)) - 0.5)));
        vec3 tone = fract(h * 211.) < 0.45 ? vec3(lum) * vec3(1.10, 1.08, 1.03) : fract(h * 211.) < 0.75 ? c * vec3(1.16, 1.12, 1.04) : c * vec3(0.84, 0.85, 0.86); c = mix(c, tone * (0.97 + 0.06 * nVal(mt * vec2(2., 26.))), a * mid * 0.72); } }
    if (fract(s * 71.9) > mix(0.78, 0.35, yard)) { float th = 0.009, yk = fh - 0.24, sag = 0.010 * sin(x * 5.1) * fine; if (y > yk - 0.2) { /* wiązka kabli pod gzymsem, na podwórkach częsta, od ulicy rzadka */
      float d = abs(y - yk - sag), line_ = smoothstep(th + w, th, d) + 0.7 * smoothstep(0.005 + w, 0.005, abs(y - yk + 0.028 + sag * 1.4)), clip = step(abs(fract(x / 0.62) - 0.5) * 0.62, 0.008) * step(d, 0.022); c = mix(c, vec3(0.075, 0.073, 0.072), min(1., 0.012 / w) * clamp(line_ + clip, 0., 1.) * mid * 0.75); c *= 1. - 0.14 * fine * smoothstep(0.03, 0.0, abs(y - yk + 0.06)); } }
    if (!busy) { float k = x / 5.9, h = nHash(vec2(floor(k), s * 23.)), f = (fract(k) - 0.5) * 5.9 + (h - 0.5) * 3.;
      if (h > 0.55 && y < fh - 0.24) { float pipe = y < 2.3 ? 0.017 : 0.008, d = abs(f); c *= 1. - 0.25 * fine * smoothstep(0.05, 0.01, abs(f - 0.03)); c = mix(c, y < 2.3 ? vec3(0.30, 0.30, 0.29) * (0.7 + 0.5 * smoothstep(-pipe, pipe, -f)) : vec3(0.05), min(1., 0.014 / w) * smoothstep(pipe + w, pipe, d) * mid); float bx = slab2(vec2(f, y), vec2(0., 2.42), vec2(0.075, 0.095), w); c *= 1. - 0.3 * fine * slab2(vec2(f - 0.02, y), vec2(0., 2.40), vec2(0.085, 0.105), w); c = mix(c, vec3(0.42, 0.42, 0.40) * (1. - 0.4 * smoothstep(0.012, 0.006, abs(length(vec2(f, y - 2.42)) - 0.03))), bx * mid); } /* przyłącze: rurka, puszka, kabel w górę */
      else if (h < 0.16 && plaster && y > 1.2 && y < 2.9) { vec2 hs = vec2(0.38, 0.27) * (0.8 + 2. * h), q = vec2(f, y - 2.05), e = abs(q) - hs; float in_ = smoothstep(w, -w, max(e.x, e.y)), hole = smoothstep(0.012 + w, 0.012, length(abs(q) - hs + 0.05)); c = mix(c, c * 1.17, in_ * mid * 0.8); c = mix(c, vec3(0.05), hole * fine); c = mix(c, c * vec3(0.78, 0.62, 0.50), 0.6 * fine * smoothstep(0.022, 0.006, abs(abs(q.x) - hs.x + 0.05)) * step(q.y, hs.y - 0.05) * exp((q.y - hs.y) * 2.2) ); } /* jaśniejszy prostokąt po tablicy, otwory po kołkach i rdza */
    }
    return c;
  }`;
