// Przejście podziemne pod Rondem Dmowskiego i pod Marszałkowską przy muzeum: układ, bez three.js.
// Osie korytarzy, biegi schodów i windy: OpenStreetMap (układ `layer=-1`), obrys zejść z murków w OSM. Szerokości korytarzy i układ lokali przybliżone ze zdjęć (docs/referencje-podziemia.md).
import { signedArea } from '../geo/polygon.js';

export const Y = -4, TOP = -1.2, MUZEUM = -3.6; // posadzka i sufit pod rondem; posadzka przejścia przy muzeum
const NAME = 'Przejście pod Rondem Dmowskiego';

// Łamana → wielokąt o stałej szerokości, narożniki ścięte na ukos.
export function strip(line, w, w2 = w) {
  const side = (s) => line.map((p, i) => {
    const d = (a, b) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / L, (b[1] - a[1]) / L]; };
    const u = i ? d(line[i - 1], p) : d(p, line[1]), v = i < line.length - 1 ? d(p, line[i + 1]) : u, k = 1 + u[0] * v[0] + u[1] * v[1], h = ((s > 0 ? w : w2) / 2) * s;
    return [p[0] + (-(u[1] + v[1]) / k) * h, p[1] + ((u[0] + v[0]) / k) * h];
  });
  return [...side(1), ...side(-1).reverse()];
}
const flat = (id, ring, more = {}) => ({ id, ring, y: Y, top: TOP, name: NAME, look: 'rondo', ...more });
// Bieg schodów: prostokąt od lo do hi, szerokość w.
export const flight = (id, lo, hi, w, y, y1, n, more = {}) => { const L = Math.hypot(hi[0] - lo[0], hi[1] - lo[1]), e = 0.12 / L, a = [lo[0] - (hi[0] - lo[0]) * e, lo[1] - (hi[1] - lo[1]) * e]; return { id, ring: strip([a, hi], w), y, ramp: { lo, hi, y1, n }, name: NAME, look: 'rondo', w, ...more }; };

// Wyjścia na ulicę: dół, góra, szerokość między murkami, liczba stopni, dokąd prowadzą. `h`: góra na peronie tramwajowym (0,22 m).
export const EXITS = [
  { id: 'tram-marszalkowska-n', to: 'tramwaj, kierunek Muranów', lo: [365.35, 178.0], hi: [365.2, 168.4], w: 4.0, n: 26, h: 0.22 },
  { id: 'rotunda-zachod', to: 'Rotunda, Pasaż Wiecha', lo: [414.45, 174.3], hi: [408.9, 167.25], w: 6.2, n: 25 },
  { id: 'rotunda-wschod', to: 'Domy Towarowe, al. Jerozolimskie', lo: [428.1, 175.6], hi: [436.7, 175.3], w: 4.7, n: 25 },
  { id: 'jerozolimskie-wschod', to: 'al. Jerozolimskie, Nowy Świat', lo: [443.1, 234.35], hi: [450.4, 229.3], w: 5.3, n: 23 },
  { id: 'novotel', to: 'Novotel, Marszałkowska', lo: [437.5, 245.0], hi: [437.8, 253.4], w: 5.6, n: 24 },
  { id: 'tram-marszalkowska-s', to: 'tramwaj, kierunek Mokotów', lo: [415.9, 253.5], hi: [416.8, 261.7], w: 3.9, n: 24, h: 0.22 },
  { id: 'marszalkowska-poludnie', to: 'Marszałkowska, Hoża', lo: [375.45, 268.9], hi: [378.8, 277.5], w: 5.4, n: 24 },
  { id: 'metropol', to: 'Hotel Metropol, al. Jerozolimskie', lo: [367.3, 262.85], hi: [358.4, 262.15], w: 5.3, n: 24 },
  { id: 'tram-jerozolimskie-w', to: 'tramwaj, kierunek Ochota', lo: [355.2, 242.95], hi: [346.1, 243.0], w: 3.7, n: 27, h: 0.22 },
];
// Zejście z przystanku „w stronę Pragi”: dwa krótkie biegi z korytarza na wspólny podest i jeden bieg w górę.
const MID = -2.72, E4 = { lo: [432.75, 196.45], hi: [438.0, 195.6] };
export const LANDING = [[428.9, 194.0], [432.6, 193.55], [433.25, 199.35], [429.65, 199.85]];

// Windy z chodnika i peronów (szyby jako bryły; kabina nie jeździ): obrys, wysokość budki nad ulicą bierze dane OSM.
export const LIFTS = [
  { id: 'tram-marszalkowska-n', c: [368.75, 178.65], a: 2, d: [0, 1] }, { id: 'rotunda', c: [416.6, 171.1], a: 52, d: [0.3, 0.95] }, { id: 'tram-jerozolimskie-e', c: [428.0, 197.55], a: -7, d: [-1, 0.1] }, { id: 'tram-marszalkowska-s', c: [412.3, 254.75], a: -8, d: [-0.3, -0.95] },
  { id: 'novotel', c: [441.4, 245.75], a: 0, d: [0, -1] }, { id: 'metropol', c: [368.5, 267.4], a: 4, d: [1, 0] }, { id: 'tram-jerozolimskie-w', c: [355.8, 239.7], a: -5, d: [1, 0] },
];
const quad = ([x, z], a, u, v) => { const t = (a * Math.PI) / 180, c = Math.cos(t), s = Math.sin(t); return [[-u, -v], [u, -v], [u, v], [-u, v]].map(([p, q]) => [x + p * c - q * s, z + p * s + q * c]); };
export const liftBox = (l) => quad(l.c, l.a, 0.95, 1.0);

// Wyspy z lokalami pośrodku szerokich ramion i słupy.
export const ISLANDS = [
  { id: 'wyspa-w1', line: [[358.1, 196.5], [358.2, 206.5]], w: 2.6 }, { id: 'wyspa-w2', line: [[358.6, 211], [359.6, 221.5]], w: 2.6 },
  { id: 'wyspa-e1', line: [[427.0, 204.6], [428.9, 218.4]], w: 2.4 },
];
export const COLUMNS = [ // okrągłe słupy reklamowe na skrzyżowaniach i kwadratowe słupy z granitu
  { c: [360.6, 185.6], r: 0.55 }, { c: [421.6, 189.6], r: 0.55 }, { c: [434.4, 234.0], r: 0.55 }, { c: [375.7, 263.5], r: 0.5 },
  ...[[428.0, 223.6], [433.4, 223.2], [364.4, 235.5]].map((c) => ({ c, s: 0.35 })),
];

export const BINS = [[351.35, 173.9], [371.9, 182.4], [406.0, 181.2], [416.75, 178.55], [437.6, 226.4], [367.8, 252.6], [386.5, 257.1], [377.3, 266.0]]; // kosze przy ścianach

// Osie ruchu pieszych (z OSM; w szerokich ramionach omijają wyspy). Końce przy ulicy trafiają w wierzchołki chodników.
export const LOW = [
  [[347.5, 175.6], [359.6, 183.0], [363.8, 185.4], [372.4, 186.0], [400, 185.1], [420.9, 184.3]],
  [[359.6, 183.0], [355.0, 193.2], [355.0, 206.8], [356.0, 219.4], [358.0, 230.0], [361.2, 233.4]], [[363.8, 185.4], [361.4, 194.0], [361.4, 206.9], [362.6, 218.9], [363.8, 229.5], [361.2, 233.4]],
  [[361.2, 233.4], [362.5, 239.3], [363.3, 242.6], [366.5, 247.0], [369.0, 249.5], [375.9, 253.5], [386.2, 253.8], [391.4, 252.2], [409.1, 245.6], [412.5, 244.3], [427.9, 238.5], [430.7, 235.5]],
  [[420.9, 184.3], [423.6, 203], [426.0, 220.8], [430.9, 229.0], [430.7, 235.5]], [[420.9, 184.3], [429.6, 184.0], [430.45, 191.7], [430.8, 194.7], [431.1, 196.7], [431.45, 199.6], [431.75, 202.0], [433.6, 219.9], [430.9, 229.0]],
  [[431.1, 196.7], [432.8, 196.4], [436.6, 195.8]], [[420.9, 184.3], [421.1, 176.4], [416.0, 176.5], [414.4, 174.3], [408.9, 167.2]], [[421.1, 176.4], [428.1, 176.0], [436.7, 175.8]],
  [[430.7, 235.5], [437.2, 238.5], [443.2, 234.4], [450.4, 229.3]], [[437.2, 238.5], [437.5, 245.0], [437.8, 252.9]], [[412.5, 244.3], [415.9, 253.5], [416.7, 261.6]],
  [[375.9, 253.5], [373.3, 263.3], [367.2, 262.8], [359.5, 262.0]], [[373.3, 263.3], [375.5, 268.9], [378.4, 276.5]], [[363.3, 242.6], [355.2, 242.9], [346.6, 243.0]], [[363.8, 185.4], [365.3, 178.1], [365.2, 168.4]],
  [[306.1, -66.0], [307.8, -61.2], [309.4, -56.4]], [[307.8, -61.2], [271.2, -47.7]], [[267.3, -58.4], [271.2, -47.7], [275.1, -37.0]], [[271.2, -47.7], [268.4, -46.7], [265.2, -44.2]],
];

export function przejscie() {
  const pieces = [
    flat('polnoc', strip([[345.4, 174.6], [359.6, 182.9], [364.6, 185.3], [372.4, 185.9], [420.9, 184.3], [424, 184.2]], 8)),
    flat('zachod', strip([[361.5, 185.5], [358.1, 194], [358.2, 207], [359.2, 219], [360.9, 229.6]], 11.6)),
    flat('zachod-dol', strip([[360.7, 228.4], [362.7, 239.4], [366.4, 246.6], [369, 249.4], [375.9, 253.2], [380, 254], [386.2, 253.8], [391.4, 252.2], [409.1, 245.6], [427.9, 238.5], [433.5, 236.4]], 7.6)),
    flat('wschod', [[417.4, 180.6], [433.0, 180.2], [435.2, 200.4], [438.2, 224], [438, 233], [426.4, 236], [424.4, 221], [419.2, 188]]),
    flat('rotunda', [[411.75, 176.35], [417.05, 172.25], [428.25, 173.15], [428.25, 177.95], [424.9, 178.6], [425, 187], [417.2, 187], [416.4, 179.2]]),
    flat('novotel', [[429, 230.5], [437, 231], [441.55, 232.0], [444.8, 236.7], [442.7, 240.4], [442.7, 246.4], [440.42, 246.4], [440.4, 245.15], [434.55, 245.35], [432.8, 241.6], [428, 241]]),
    flat('tram-s', strip([[411.4, 241.8], [415.95, 253.7]], 4.4)), flat('tram-s-winda', strip([[408.6, 244.2], [412.6, 255.6]], 2.6)),
    flat('metropol', strip([[376.2, 252], [373.7, 262]], 6.4)), flat('metropol-hall', [[367.45, 260.1], [376.8, 259.6], [378.1, 267.95], [372.9, 270.0], [371.5, 268.8], [367.2, 268.7], [367.05, 265.6]]),
    flat('tram-w', strip([[355.0, 242.95], [364, 242.7]], 3.9)), flat('tram-w-winda', strip([[354.6, 239.75], [363, 239.3]], 2.5)),
    flat('tram-n', [[363.25, 177.85], [370.0, 177.6], [370.6, 181], [371.5, 186.5], [361, 186.5]]),
    // Zejście tramwajowe w stronę Pragi: podest i bieg pod gołym niebem, krótkie biegi pod stropem.
    { id: 'tram-e-podest', ring: LANDING, y: MID, base: Y, sky: true, name: NAME, look: 'rondo' },
    flight('tram-e', E4.lo, E4.hi, 3.8, MID, 0.22, 18, { sky: true, base: Y }),
    { ...flight('tram-e-n', [430.45, 191.7], [430.75, 194.0], 3.4, Y, MID, 8, { top: -0.5, base: Y }) }, { ...flight('tram-e-s', [431.75, 202.0], [431.45, 199.6], 3.4, Y, MID, 8, { top: -0.5, base: Y }) },
    ...EXITS.map((e) => flight(e.id, e.lo, e.hi, e.w, Y, e.h ?? 0, e.n, { sky: true, to: e.to })),
    // Pod Marszałkowską przy Muzeum Sztuki Nowoczesnej; zejścia z ulicy i schody do hali metra opisuje plan stacji.
    ...[['muzeum', [[309.6, -61.9], [268.6, -46.8], [265.1, -44.1]], 6.6], ['muzeum-e', [[309.5, -56.25], [306.05, -66.15]], 4.4], ['muzeum-w', [[275.15, -36.85], [267.2, -58.6]], 4.3]].map(([id, line, w]) => ({ id, ring: strip(line, w), y: MUZEUM, top: MUZEUM + 2.75, name: 'Przejście pod Marszałkowską', look: 'muzeum' })),
  ];
  const solids = [], full = (id, ring, y0 = Y - 0.2, y1 = TOP + 0.2) => solids.push({ id, rings: [signedArea(ring) > 0 ? ring : [...ring].reverse()], y0, y1 });
  for (const l of LIFTS) full('winda', liftBox(l), Y - 0.2, -0.1);
  for (const s of ISLANDS) full('lokale', strip(s.line, s.w));
  for (const s of COLUMNS) full('słup', s.r ? Array.from({ length: 10 }, (_, k) => [s.c[0] + Math.cos(k * 0.628) * s.r, s.c[1] + Math.sin(k * 0.628) * s.r]) : quad(s.c, -8, s.s, s.s));
  for (const c of BINS) full('kosz', quad(c, 0, 0.17, 0.17), Y - 0.2, Y + 0.85);
  return { pieces, solids, lamps: [] };
}
