// Okna i drzwi z głębią (GLSL dla cityWall w facade.js). Okno to wgłębienie, więc wszystko, co w nim widać, da się policzyć dokładnie z promienia wzroku:
// ościeże, lico i bok ramy, szyba, zasłona za szybą, krata przed oknem. Nie potrzeba do tego otworów w siatce ani podmiany modeli, dlatego przejście z daleka jest niewidoczne.
// To, co wystaje przed ścianę (parapety, rury, kinkiety), robią siatki z detal.js i przyziemie.js.

// Los wspólny dla shadera i siatek. h21 mnoży błąd zaokrąglenia do pełnego zakresu, więc JavaScript nie umie go powtórzyć; ten zmienia się łagodnie. k numer przęsła, s ziarno budynku.
import { zamek } from '../obszar.js';
export const LOT_GLSL = 'float lot(float k, float s){ float v = fract(k * 0.61803 + s * 61.7); return fract(v * (v + 7.31) * 5.77); }';
const fr = (v) => v - Math.floor(v);
export const lot = (k, seed) => { const v = fr(k * 0.61803 + Math.fround(seed) * 61.7); return fr(v * (v + 7.31) * 5.77); };
export const BLANK = 0.86, BRICKED = 0.93; // przęsło podwórka bez okien, gdy lot(numer + 300) > BLANK; powyżej BRICKED widać ślad zamurowanych okien i zostały ich parapety
export const PIPE_FLAG = 4096; // dodatek do aFace.y: rury spustowe tej ściany to prawdziwe siatki (przyziemie.js), więc shader ich nie maluje

const SZPROSY = zamek ? 'b = max(b, 0.8 * max(thin(abs(abs(q.x) - W * 0.25), 0.013, dm.x), thin(abs(mod(q.y - y0 - ph * 0.70, ph * 0.235) - ph * 0.1175), 0.013, dm.y)));' : ''; // drobne szyby Starego Miasta
export const SASH_GLSL = `
  ${LOT_GLSL}
  float thin(float d, float th, float w){ return 1. - smoothstep(th - w * 0.5, th + w * 0.5, d); }
  /* Rama i podział okna: kamienica – słupek i ślemię, MDM – trzy kwatery z nadświetlem, blok – asymetrycznie, nowe – dwie tafle. kindOf: 0 mieszkanie, 1 biuro, 2 klatka, 3 lokal. */
  float sash(vec2 q, vec2 a, float y0, float y1, float fr, float kindOf, float era, float look, float rnd, vec2 dm){
    float W = a.x * 2., ph = y1 - y0, b = max(thin(a.x - abs(q.x), fr, dm.x), thin(min(q.y - y0, y1 - q.y), fr, dm.y));
    if (kindOf > 2.5) return max(b, max(thin(abs(q.x), 0.025, dm.x), thin(abs(q.y - y1 + 0.42), 0.025, dm.y)));
    if (kindOf > 1.5) return max(b, max(thin(abs(q.x), 0.02, dm.x), thin(abs(q.y - y0 - ph * 0.5), 0.02, dm.y)));
    if (era < 1.5) { ${SZPROSY} b = max(b, thin(abs(q.x), 0.05, dm.x)); if (fract(rnd * 31.) > 0.18) b = max(b, thin(abs(q.y - y0 - ph * 0.70), 0.045, dm.y)); return b; }
    if (era < 2.5) return max(b, max(thin(abs(abs(q.x) - W / 6.), 0.035, dm.x), thin(abs(q.y - y0 - ph * 0.72), 0.035, dm.y)));
    if (era < 3.5) { float k = look > 0.5 ? 0.17 : -0.17; b = max(b, thin(abs(q.x - W * k), 0.045, dm.x)); if (W > 2.1) b = max(b, thin(abs(q.x + W * k), 0.03, dm.x)); return b; }
    b = max(b, thin(abs(q.x), 0.03, dm.x)); if (kindOf > 0.5) b = max(b, thin(abs(q.y - y0 - ph * 0.78), 0.022, dm.y)); return b;
  }
  /* Ślady wieku, tylko w szczegółach i zanikające z odległością: smugi z końców parapetu, zacieki spod gzymsu, nierówny rozbryzg przy cokole, łaty tynku od ulicy. */
  /* p i a: położenie w przęśle i połowy otworu, up: metry poniżej najbliższego gzymsu nad tym miejscem (duża liczba = brak gzymsu). */
  vec3 aged(vec3 c, vec2 mt, vec2 p, vec2 a, float y0, float up, vec2 cell, float s, float mw, bool window, bool plaster, bool street){
    float on = 1. - smoothstep(0.05, 0.16, mw); if (on <= 0.) return c;
    if (window && p.y < y0 + 0.01) { float dn = y0 - p.y, h = fract(lot(cell.x * 2. + step(0., p.x), s) + cell.y * 0.37), u = (abs(p.x) - a.x - 0.03) / 0.05, col = nVal(vec2(mt.x * 12., cell.y * 3.7 + s * 31.));
      float run = max(exp(-u * u) * step(0.3, h), 0.5 * smoothstep(0.55, 0.85, col) * step(abs(p.x), a.x + 0.06)) * exp(-dn / (0.2 + 0.9 * h)) * smoothstep(0.04, 0.12, dn); c = mix(c, c * vec3(0.66, 0.64, 0.61), run * on); }
    if (up < 2.) c *= 1. - 0.20 * on * smoothstep(0.45, 0.85, nVal(vec2(mt.x * 4.1, mt.y * 0.2 + s * 17.))) * exp(-up / 0.55);
    if (mt.y < 2.2) { float line = 0.35 + 0.95 * nVal(vec2(mt.x * 0.9, s * 83.)); c = mix(c, c * vec3(0.84, 0.82, 0.78), on * smoothstep(line + 0.25, line - 0.25, mt.y)); }
    if (plaster && street) { vec2 q = mt / vec2(3.1, 1.9) + s * 29., f = abs(fract(q) - 0.5); float h = nHash(floor(q)), k = 0.14 + 0.24 * fract(h * 37.);
      c *= 1. + on * step(0.88, h) * (1. - smoothstep(k, k + 0.015, max(f.x, f.y + (nVal(mt * 2.3) - 0.5) * 0.10))) * mix(-0.10, 0.09, fract(h * 91.)); }
    return c;
  }`;

// Co wisi i stoi w oknie. Wspólne dla zwykłej zabudowy (facade.js) i skórek wieżowców (decor/skorki.js), więc wymaga tylko NOISE i h21.
// Sąsiednie okna jednego mieszkania albo biura mają ten sam los `t` (gust), a każde okno własny `r` (jak wysoko podciągnięte), dlatego wzór się nie powtarza, a ściana nie jest też zupełnym chaosem.
export const VEIL_GLSL = `
  /* Los mieszkania: grupy po 2–4 okna, na każdym piętrze przesunięte. */
  float home(vec2 cell, float s){ float n = 2. + floor(2.9 * fract(s * 63.7)), o = floor(h21(vec2(cell.y, s * 51.)) * n); return h21(vec2(floor((cell.x + o) / n), cell.y + 3.) + s * 613.); }
  vec3 fabric(float k){ k = floor(k * 11.); return k < 4. ? vec3(0.72, 0.70, 0.64) : k < 5. ? vec3(0.50, 0.42, 0.29) : k < 6. ? vec3(0.27, 0.28, 0.30) : k < 6.5 ? vec3(0.13, 0.18, 0.28) : k < 7. ? vec3(0.14, 0.23, 0.16) : k < 8. ? vec3(0.38, 0.11, 0.09) : k < 9. ? vec3(0.52, 0.34, 0.11) : k < 10. ? vec3(0.42, 0.30, 0.32) : vec3(0.10, 0.09, 0.09); }
  /* p: położenie w otworze 0…1 (od lewego dołu), m: wymiary otworu, px: piksel w metrach, sway: wychylenie firanki. Wynik: barwa i krycie; gThru: jaka część światła z pokoju przechodzi przez materiał. */
  float gThru;
  vec4 veil(vec2 p, vec2 m, float r, float t, float office, float px, float sway){
    float r2 = fract(r * 23.1), r3 = fract(r * 57.7), t2 = fract(t * 31.3), t3 = fract(t * 87.1), k = fract(t * 7.7), sy = px / m.y + 0.003, sx = px / m.x + 0.003, near = 1. - smoothstep(0.012, 0.045, px); vec2 q = p * m;
    float side = smoothstep(0., 0.02 + sx, min(p.x, 1. - p.x) - 0.012); gThru = 0.30; vec3 c = vec3(0.6); float a = 0.;
    if (office > 0.5) { /* biuro: cały pokój ma jeden rodzaj osłon i podobną wysokość, a pojedyncze okna odstają */
      if (t > 0.70) return vec4(0.);
      float down = r3 > 0.82 ? r2 : r3 < 0.22 ? 0. : clamp(0.18 + 0.75 * t2 + (r2 - 0.5) * 0.10, 0., 1.), on = smoothstep(1. - down - sy, 1. - down + sy, p.y) * step(0.01, down); c = mix(vec3(0.44, 0.45, 0.45), t3 < 0.3 ? vec3(0.52, 0.48, 0.41) : t3 < 0.55 ? vec3(0.24, 0.25, 0.27) : vec3(0.50, 0.50, 0.49), 0.8);
      if (k < 0.60) { float s = fract(q.y / 0.034), slat = mix(0.80, 0.62 + 0.55 * s, near); a = on * mix(0.72, 0.42 + 0.55 * smoothstep(0.10, 0.30, s), near); c *= slat * (1. - 0.35 * near * smoothstep(0.012, 0.004, abs(abs(p.x - 0.5) - 0.30) * m.x)); } /* żaluzja z listewek */
      else if (k < 0.86) { a = on * 0.90; c *= 0.94 + 0.06 * nVal(q * vec2(3., 1.)); } /* roleta z siatki */
      else { float s = fract(q.x / 0.11), open_ = 0.25 + 0.6 * r2; a = 0.85 * mix(1. - open_ * 0.6, step(open_, s), near) * step(0.35, t2 + r3); c *= mix(0.9, 0.65 + 0.5 * s, near); } /* pasy pionowe */
      a *= side; c *= 1. - 0.4 * smoothstep(0.90, 1., p.y); return vec4(c, a); }
    float fold = sin((p.x + sway * p.y) * m.x * 46. + 2. * sin(p.y * 3. + r * 6.)), cover, pleat = 0.84 + 0.22 * fold * near;
    if (k < 0.40) { /* firanka: na całe okno, część kończy się falbaną nad parapetem; co trzecia z zasłonami po bokach */
      float hem = t3 < 0.45 ? 0.30 + 0.28 * t2 : 0., edge = hem + 0.012 * abs(sin(q.x * 11.)) * near, lace = near * step(p.y, edge + 0.10) * step(0.55, fract(q.x / 0.05 + 0.5 * floor(fract(q.y / 0.05) * 2.))); c = mix(vec3(0.82, 0.82, 0.79), vec3(0.74, 0.68, 0.54), step(0.7, t2)) * pleat;
      a = 0.68 * smoothstep(edge - sy, edge + sy, p.y) * (1. + 0.35 * lace); gThru = 0.75; }
    if (k > 0.24 && k < 0.50) { /* zasłony: każda strona odsunięta inaczej, czasem jedna zaciągnięta */
      vec2 w = 0.10 + 0.20 * vec2(r2, fract(r2 * 7.3)); if (r3 > 0.80) w.x = 0.46 + 0.12 * r2; float d = max(smoothstep(w.x + 0.015 + sx, w.x, p.x + sway * (1.2 - p.y)), smoothstep(w.y + 0.015 + sx, w.y, 1. - p.x + sway * (1.2 - p.y))); c = mix(c, fabric(t2) * (0.72 + 0.42 * fold * near), d); a = mix(a, 0.94, d); gThru = mix(gThru, 0.18, d); }
    else if (k >= 0.50 && k < 0.61) { float down = r3 < 0.25 ? 0.10 : 0.12 + 0.80 * r2, e = p.y - 1. + down; a = 0.95 * smoothstep(-sy, sy, e) * side; c = fabric(t2) * (1. - 0.45 * near * (1. - smoothstep(0.018, 0.022, e * m.y))) * (1. - 0.12 * p.y); } /* roleta z listwą u dołu */
    else if (k >= 0.61 && k < 0.68) { float down = 0.35 + 0.65 * r2, s = fract(q.y / 0.13 + r3); a = smoothstep(-sy, sy, p.y - 1. + down) * side * mix(0.66, mix(0.38, 0.94, step(0.5, s)), near); c = mix(vec3(0.70, 0.68, 0.62), vec3(0.28, 0.28, 0.29), step(0.66, t2)); } /* roleta dzień-noc w pasy */
    else if (k >= 0.68 && k < 0.76) { float down = r3 < 0.4 ? 1. : 0.3 + 0.7 * r2, s = fract(q.y / 0.028); a = smoothstep(-sy, sy, p.y - 1. + down) * side * mix(0.70, 0.40 + 0.58 * smoothstep(0.12, 0.35, s), near); c = mix(vec3(0.72, 0.71, 0.67), vec3(0.30, 0.17, 0.08), step(0.72, t2)) * mix(0.85, 0.65 + 0.5 * s, near); } /* żaluzja, też drewniana */
    else if (k >= 0.76 && k < 0.81) { float lo = 0.30 * r2, hi = lo + 0.35 + 0.35 * r3, s = fract(q.y / 0.04); a = 0.92 * smoothstep(lo - sy, lo + sy, p.y) * smoothstep(hi + sy, hi - sy, p.y) * side; c = fabric(t2) * mix(1., 0.80 + 0.4 * abs(s - 0.5), near); } /* plisa zawieszona w połowie okna */
    else if (k >= 0.81 && k < 0.88) { float hi = 0.42 + 0.10 * t2, v = 0.86 + 0.02 * abs(sin(q.x * 14.)) * near; cover = max(smoothstep(hi + sy, hi - sy, p.y), smoothstep(v - sy, v + sy, p.y)); a = 0.86 * cover; c = mix(vec3(0.78, 0.77, 0.72), fabric(t3), step(0.6, t2) * 0.7 * step(0.5, fract(q.x / 0.09))) * pleat; gThru = 0.5; } /* zazdrostka i lambrekin w kuchni */
    c *= 1. - 0.35 * smoothstep(0.88, 1., p.y); return vec4(c, a); }

  /* Parapet od środka: doniczki, sansewieria, lampa, wazon, książki; q w metrach od lewego dołu otworu. gGlow: świecący klosz. */
  float gGlow;
  vec4 sillThings(vec2 q, float W, float r, float px, float h0){
    gGlow = 0.; if (q.y > 0.62 || px > 0.045) return vec4(0.); float n = floor(W / 0.36), i = floor(q.x / W * n), h = h21(vec2(i + 1., r * 91.)), g = fract(h * 13.7), z = fract(h * 47.9); if (h < 0.42) return vec4(0.);
    float x = (fract(q.x / W * n) - 0.5) * W / n + (z - 0.5) * 0.10, y = q.y - h0, w = px * 0.8 + 0.004; vec3 c = vec3(0.); float a = 0.;
    if (g < 0.68) { float ph = 0.09 + 0.05 * z, pw = 0.055 + 0.03 * z + 0.018 * y / ph; a = smoothstep(pw + w, pw - w, abs(x)) * step(y, ph); c = z < 0.4 ? vec3(0.33, 0.13, 0.06) : z < 0.6 ? vec3(0.55, 0.54, 0.51) : z < 0.8 ? vec3(0.09, 0.16, 0.25) : vec3(0.05); c *= 0.7 + 0.5 * smoothstep(-pw, pw, x);
      float yy = y - ph, f = 0.; if (yy > -0.01) { vec2 v = vec2(x, yy); float nn = nVal(v * 47. + h * 90.), n2 = nVal(v * 21. + h * 30.);
        if (g < 0.36) { float hh = 0.16 + 0.22 * z; f = smoothstep(0.02, -0.02, length((v - vec2(0., hh * 0.45)) / vec2(0.62, 0.55 * hh / 0.17)) * 1. - 0.155 - 0.09 * (nn - 0.5) - 0.12 * (n2 - 0.5)); } /* krzak */
        else if (g < 0.54) { float hh = 0.22 + 0.25 * z, u = x / (0.012 + 0.10 * yy / hh + 0.02) * 1.6, l = fract(u + 0.5) - 0.5; f = smoothstep(0.42, 0.30, abs(l) + 0.30 * yy / hh) * step(abs(u), 2.5) * step(yy, hh * (1. - 0.12 * abs(floor(u + 0.5)))); } /* sansewieria */
        else { f = max(smoothstep(0.008 + w, 0.004, abs(x - 0.03 * sin(yy * 9.))) * step(yy, 0.36), smoothstep(0.55, 0.62, nn) * smoothstep(0.09, 0.06, length(v - vec2(0.03, 0.30)))); } /* storczyk */
        vec3 leaf = mix(vec3(0.030, 0.065, 0.020), vec3(0.10, 0.19, 0.055), nn); if (g >= 0.54 && yy > 0.22) leaf = z < 0.5 ? vec3(0.55, 0.16, 0.34) : vec3(0.60, 0.58, 0.54); c = mix(c, leaf, f * step(0., yy)); a = max(a * step(yy, 0.), f); } }
    else if (g < 0.80) { float sh = smoothstep(0.09 + w, 0.09 - w, abs(x) + 0.35 * (y - 0.32)) * step(0.22, y) * step(y, 0.40), leg = smoothstep(0.012 + w, 0.012 - w, abs(x)) * step(y, 0.23) + smoothstep(0.05 + w, 0.05 - w, abs(x)) * step(y, 0.025); a = max(sh, min(leg, 1.)); c = mix(vec3(0.10, 0.08, 0.06), vec3(0.55, 0.47, 0.34), sh); gGlow = sh * step(0.35, fract(h * 91.)); } /* lampka */
    else if (g < 0.92) { float b = floor((x + 0.14) / 0.035), bh = 0.17 + 0.07 * h21(vec2(b, h)); a = step(abs(x), 0.14) * step(y, bh); c = fabric(h21(vec2(b, h * 7.))) * (0.7 + 0.4 * smoothstep(0., 0.25, fract((x + 0.14) / 0.035))); } /* książki */
    else { float vw = 0.035 + 0.03 * sin(clamp(y / 0.22, 0., 1.) * 3.1416); a = smoothstep(vw + w, vw - w, abs(x)) * step(y, 0.24); c = vec3(0.10, 0.17, 0.22) * (0.7 + smoothstep(-vw, vw, x)); } /* wazon */
    return vec4(c, a * step(0., y) * (1. - smoothstep(0.025, 0.045, px))); }`;
