// Okna i drzwi z głębią (GLSL dla cityWall w facade.js). Okno to wgłębienie, więc wszystko, co w nim widać, da się policzyć dokładnie z promienia wzroku:
// ościeże, lico i bok ramy, szyba, zasłona za szybą, krata przed oknem. Nie potrzeba do tego otworów w siatce ani podmiany modeli, dlatego przejście z daleka jest niewidoczne.
// To, co wystaje przed ścianę (parapety, rury, stopnie), robią siatki z detal.js i przyziemie.js.

// Los wspólny dla shadera i siatek. h21 mnoży błąd zaokrąglenia do pełnego zakresu, więc JavaScript nie umie go powtórzyć; ten zmienia się łagodnie. k numer przęsła, s ziarno budynku.
export const LOT_GLSL = 'float lot(float k, float s){ float v = fract(k * 0.61803 + s * 61.7); return fract(v * (v + 7.31) * 5.77); }';
const fr = (v) => v - Math.floor(v);
export const lot = (k, seed) => { const v = fr(k * 0.61803 + Math.fround(seed) * 61.7); return fr(v * (v + 7.31) * 5.77); };
export const PIPE_FLAG = 4096; // dodatek do aFace.y: rury spustowe tej ściany mają z bliska siatkę (przyziemie.js), a los bierze się z lot()
export const PIPE = { street: 0.94, yard: 0.80, r: 0.062, off: 0.085, tone: 500 }; // progi losu, promień, odsunięcie osi od ściany, przesunięcie losu barwy

export const SASH_GLSL = `
  ${LOT_GLSL}
  float thin(float d, float th, float w){ return 1. - smoothstep(th - w * 0.5, th + w * 0.5, d); }
  // Rama i podział okna: kamienica – słupek i ślemię, MDM – trzy kwatery z nadświetlem, blok – asymetrycznie, nowe – dwie tafle. kindOf: 0 mieszkanie, 1 biuro, 2 klatka, 3 lokal.
  float sash(vec2 q, vec2 a, float y0, float y1, float fr, float kindOf, float era, float look, float rnd, vec2 dm){
    float W = a.x * 2., ph = y1 - y0, b = max(thin(a.x - abs(q.x), fr, dm.x), thin(min(q.y - y0, y1 - q.y), fr, dm.y));
    if (kindOf > 2.5) return max(b, max(thin(abs(q.x), 0.025, dm.x), thin(abs(q.y - y1 + 0.42), 0.025, dm.y)));
    if (kindOf > 1.5) return max(b, max(thin(abs(q.x), 0.02, dm.x), thin(abs(q.y - y0 - ph * 0.5), 0.02, dm.y)));
    if (era < 1.5) { b = max(b, thin(abs(q.x), 0.05, dm.x)); if (fract(rnd * 31.) > 0.18) b = max(b, thin(abs(q.y - y0 - ph * 0.70), 0.045, dm.y)); return b; }
    if (era < 2.5) return max(b, max(thin(abs(abs(q.x) - W / 6.), 0.035, dm.x), thin(abs(q.y - y0 - ph * 0.72), 0.035, dm.y)));
    if (era < 3.5) { float k = look > 0.5 ? 0.17 : -0.17; b = max(b, thin(abs(q.x - W * k), 0.045, dm.x)); if (W > 2.1) b = max(b, thin(abs(q.x + W * k), 0.03, dm.x)); return b; }
    b = max(b, thin(abs(q.x), 0.03, dm.x)); if (kindOf > 0.5) b = max(b, thin(abs(q.y - y0 - ph * 0.78), 0.022, dm.y)); return b;
  }
  // Ślady wieku, tylko w szczegółach i zanikające z odległością: smugi z końców parapetu, zacieki spod gzymsu, nierówny rozbryzg przy cokole, łaty tynku od ulicy.
  // p i a: położenie w przęśle i połowy otworu, up: metry poniżej najbliższego gzymsu nad tym miejscem (duża liczba = brak gzymsu).
  vec3 aged(vec3 c, vec2 mt, vec2 p, vec2 a, float y0, float up, vec2 cell, float s, float mw, bool window, bool plaster, bool street){
    float on = 1. - smoothstep(0.06, 0.28, mw); if (on <= 0.) return c;
    if (window && p.y < y0 + 0.01) { float dn = y0 - p.y, h = fract(lot(cell.x * 2. + step(0., p.x), s) + cell.y * 0.37), u = (abs(p.x) - a.x - 0.03) / 0.05, col = nVal(vec2(mt.x * 12., cell.y * 3.7 + s * 31.));
      float run = max(exp(-u * u) * step(0.3, h), 0.5 * smoothstep(0.55, 0.85, col) * step(abs(p.x), a.x + 0.06)) * exp(-dn / (0.2 + 0.9 * h)) * smoothstep(0.04, 0.12, dn); c = mix(c, c * vec3(0.66, 0.64, 0.61), run * on); }
    if (up < 2.) c *= 1. - 0.20 * on * smoothstep(0.45, 0.85, nVal(vec2(mt.x * 4.1, mt.y * 0.2 + s * 17.))) * exp(-up / 0.55);
    if (mt.y < 2.2) { float line = 0.35 + 0.95 * nVal(vec2(mt.x * 0.9, s * 83.)); c = mix(c, c * vec3(0.84, 0.82, 0.78), on * smoothstep(line + 0.25, line - 0.25, mt.y)); }
    if (plaster && street) { vec2 q = mt / vec2(3.1, 1.9) + s * 29., f = abs(fract(q) - 0.5); float h = nHash(floor(q)), k = 0.14 + 0.24 * fract(h * 37.);
      c *= 1. + on * step(0.88, h) * (1. - smoothstep(k, k + 0.015, max(f.x, f.y + (nVal(mt * 2.3) - 0.5) * 0.10))) * mix(-0.10, 0.09, fract(h * 91.)); }
    return c;
  }`;
