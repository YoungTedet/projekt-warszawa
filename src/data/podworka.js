// Podwórka w środku kwartału (między al. Jana Pawła II, Pańską, Emilii Plater i Złotą): wyposażenie, którego nie ma w OSM.
// Rozmieszczenie jest wymyślone, ale prawdopodobne; co ma oparcie w OSM lub zdjęciach, opisuje docs/referencje-podworka.md.
// Bez three.js: z tych samych danych korzystają siatki (world/podworka.js), kolizje i testery.
import { PROP } from './props.js';

const BOXES = [[-560, -330, -190, 330], [320, -260, 610, 110], [-30, -600, 70, -440]]; // kwartał z zachodnią Złotą i Chmielną, Pasaż Wiecha ze wschodnią Chmielną, Zielna
// Obszar, w którym budynki dostają drobiazgi z bliska (world/drobiazgi.js).
export const inQuarter = (x, z) => BOXES.some((b) => x > b[0] && x < b[2] && z > b[1] && z < b[3]);
export const hasYards = (b) => b.minX < -400 && b.maxX > -300 && b.minZ < -140 && b.maxZ > 90;

export const A = -19.31; // kierunek Śliskiej i Pańskiej w stopniach: u na wschód wzdłuż ulicy, v na południe
// [rodzaj, x, z, kąt, opcje]. Wymiary i kolizje w SIZE; model w world/podworka.js w tym samym układzie (u, v).
export const ITEMS = [
  // podwórko między Pańską 7 a Pańską 5
  ['wiata', -374.4, -116.6, -29], ['trzepak', -376.2, -98, 70.7], ['stol', -363.2, -107.2, 10], ['stol', -360.2, -104.9, 55], ['tablica', -357.2, -117.0, A],
  ['pojemnik', -378.3, -112.6, 70.7, { c: 2 }], ['kubel', -377.0, -109.9, 160], ['kubel', -376.8, -109.2, 152],
  // podwórko między Pańską 5 a Pańską 3: plac zabaw stoi w miejscu z OSM (w968156979)
  ['hustawka', -324.3, -139.0, A], ['wieza', -322.6, -133.6, A], ['piaskownica', -319.8, -130.6, A], ['bujak', -323.6, -129.0, 40, { c: 0 }], ['bujak', -324.3, -130.5, -10, { c: 1 }],
  ['wiata', -306.2, -86.4, A], ['trzepak', -326.6, -110.5, 70.7], ['tablica', -300.4, -100.6, 70.7],
  // ogrodzony plac zabaw za Pańską 7 (OSM w1148665938)
  ['wieza', -402.6, -79.6, 70.7], ['piaskownica', -398.4, -78.2, A], ['bujak', -400.6, -74.2, 20, { c: 1 }], ['bujak', -402.2, -72.6, 80, { c: 2 }], ['bujak', -400.8, -70.4, 130, { c: 0 }],
  // parkingi przy Śliskiej: budka, wjazdy i alejki z OSM; szlabany, garaż i kontener wymyślone
  ['budka', -351.1, -6.7, A], ['szlaban', -350.2, -9.4, A], ['szlaban', -337.9, -11.2, A], ['garaz', -353.2, -38.4, 70.7], ['pojemnik', -343.6, -34.2, A, { c: 0 }], ['pojemnik', -341.9, -34.8, A, { c: 1 }], ['paleta', -321.6, -22.6, A], ['kubel', -340.5, -35.3, 165], ['kubel', -339.8, -35.5, 158],
  // pasaż na tyłach Siennej: stacja transformatorowa ze zdjęcia, przypory szczytów z OSM (barrier=wall)
  ['trafo', -379.6, 81.2, A], ['zapora', -381.6, 84.6, 62], ['zapora', -376.2, 84.6, -8], ['pacholek', -380.6, 86.0, 20], ['pacholek', -378.6, 86.2, 70], ['pacholek', -377.2, 85.6, 45], ['przypora', -326.7, 59.0, A, { h: 12 }], ['przypora', -320.2, 57.1, A, { h: 12 }], ['przypora', -347.9, 65.8, A, { h: 13 }], ['przypora', -356.6, 68.9, A, { h: 13 }],
  // detale frontów (bez kolizji): wykusz i łuk Siennej 45, portal dawnej Kasy Chorych, wejście do przychodni
  ['okienka', -395.5, 53.4, 71.08], ['luk', -387.3, 26.5, -19.95], ['portal', -359.5, -148.4, -20], ['przychodnia', -306.55, -31.95, 70.7],
];
export const SIZE = { wiata: [6, 2.7, 2.5], pojemnik: [1.36, 1.05, 1.35], stol: [0.8, 0.8, 0.76], tablica: [1.3, 0.12, 1.9], wieza: [1.5, 1.5, 3], bujak: [0.7, 0.4, 0.85], garaz: [5.4, 3, 2.3], trafo: [6, 2.2, 2.5], paleta: [1.25, 0.85, 0.6], kubel: [0.5, 0.46, 1.05], zapora: [1.2, 0.5, 1.13], pacholek: [0.34, 0.34, 0.45] };

// Chwasty pod murami i na styku nawierzchni: odcinki x0, z0, x1, z1, odstęp kęp.
export const WEEDS = [[-388.1, 74.8, -381.6, 72.6], [-364.2, 66.5, -358.1, 64.4], [-355.8, 69.2, -348.6, 66.6, 0.4], [-326.0, 59.2, -323.4, 58.2, 0.4], [-319.4, 57.3, -315.6, 56.0], [-305.2, 52.4, -298.2, 50.1], [-382.4, 83.6, -376.8, 81.6, 0.45], [-382.2, 80.9, -377.2, 79.2, 0.45], [-404.6, 34.4, -389.2, 74.8, 0.8],
  [-355.6, -43.2, -354.0, -38.6, 0.4], [-351.4, -44.6, -347.8, -34.8, 0.6], [-372.9, -26.4, -363.6, 0.2, 0.9], [-333.6, -44.0, -327.2, -26.0, 0.8], [-410.6, -80.6, -402.6, -59.4, 0.8]];
// Nadruk na przedmiocie z ITEMS: miejsce w jego osiach (u, v); obrót 0 = przodem do +v, 180 = do −v, −90 = do +u, 90 = do −u.
const karta = (cell, [x, z, a], u, v, obrot, y, w, h) => { const r = (a * Math.PI) / 180, c = Math.cos(r), s = Math.sin(r); return [cell, x + u * c - v * s, z + u * s + v * c, a + obrot, y, w, h, 0]; };
const ktory = (k) => ITEMS.filter((q) => q[0] === k).map((q) => q.slice(1, 4));
// Nadruki: [komórka atlasu, x, z, kąt, wysokość środka, szerokość, wysokość, odsunięcie od ściany].
export const PRINTS = [
  ['mural', -385.05, 73.35, A, 9.3, 6.2, 15.4],
  ['volt', -379.45, 82.28, A, 1.9, 0.26, 0.26, 0.05], ['stacja', -378.775, 82.044, A, 1.72, 0.34, 0.45, 0.065], ['numer', -351.738, -36.041, A, 1.5, 0.34, 0.386], ['wjazd', -352.889, -35.637, A, 1.42, 0.95, 0.2375], ['volt', -377.55, 81.62, A, 1.9, 0.26, 0.26, 0.05],
  ['board', -357.2, -117.0, A, 1.36, 1.16, 0.8, 0.045], ['board', -300.4, -100.6, 70.7, 1.36, 1.16, 0.8, -0.045], ['clinic', -306.55, -31.95, 70.7, 3.2, 2.9, 0.47, -0.05],
  ...ktory('budka').flatMap((b) => [karta('wnetrze', b, 0.25, 1.1815, 0, 1.5, 1.16, 0.86), karta('wnetrze', b, 0.25, -1.1815, 180, 1.5, 1.16, 0.86), karta('wnetrze', b, 1.1665, 0, -90, 1.5, 1.26, 0.86), karta('ochrona', b, -1.1695, 0.3, 90, 1.66, 0.34, 0.173), karta('cennik', b, 1.1465, -0.9, -90, 1.55, 0.36, 0.508), karta('parking', b, 1.2815, 0, -90, 2.7, 1.68, 0.18)]),
  ...ktory('szlaban').map((b) => karta('bilet', b, 0.75, 0.1765, 0, 1.26, 0.14, 0.175)),
  ...ktory('portal').flatMap((b) => [karta('sien', b, 0, 0.074, 0, 1.71, 1.76, 1.17), karta('domofon', b, 1.3, 0.3265, 0, 1.45, 0.15, 0.321), karta('adres', b, -1.3, 0.3105, 0, 1.5, 0.4, 0.286)]),
  ...ktory('przychodnia').flatMap((b) => [karta('hol', b, 0, -0.0815, 180, 1.2, 2.12, 2.25), karta('godziny', b, 1.5, -0.0715, 180, 1.5, 0.44, 0.62)]),
];

// Niskie płotki wokół trawników i ogrodzenie placu zabaw (z przerwą na wejście): [wysokość w m, x, z, x, z…]
const FENCES = [
  [0.5, -385.4, -120.7, -355.2, -131.3], [0.5, -363.4, -58.4, -333.6, -68.8], [0.5, -314.6, -74.6, -289.6, -83.4],
  [0.95, -323.6, -126.4, -328.4, -140.4, -320.6, -143.0, -316.2, -129.6, -317.6, -128.9],
];
const HEDGES = [[1.1, -409.2, -91.6, -412.4, -100.8]];
const BENCHES = [[-326.4, -135.4, 70.7], [-317.9, -134.9, 70.7], [-368.8, -111.8, -29], [-309.6, -110.4, 70.7], [-396.2, -82.6, -19.3]], BINS = [[-326.9, -137.2], [-310.6, -113], [-366.7, -113.1]];
const TREES = [[-391.4, -66.4], [-388.6, -57.6], [-396.4, -53.4], [-394.6, -60.5]]; // drzewa ze zdjęcia z 2025 r., położenie przybliżone

const cm = (v) => Math.round(v * 100);
// Dopisuje do kafli to, co umie już reszta miasta: płotki, żywopłot, ławki, kosze i drzewa.
export function furnishYards(city) {
  if (!hasYards(city.bounds)) return;
  const T = city.tileSize, tile = (x, z) => city.tiles[`${Math.floor(x / T)},${Math.floor(z / T)}`];
  const line = (k, [h, ...p]) => (tile(p[0], p[1]).fences ??= []).push({ k, h: cm(h), p: p.map(cm) });
  FENCES.forEach((f) => line('f', f)); HEDGES.forEach((f) => line('h', f));
  for (const [x, z, a] of BENCHES) (tile(x, z).props ??= []).push(PROP.BENCH, cm(x), cm(z), Math.round((a * Math.PI / 180) * 1000), 180);
  for (const [x, z] of BINS) (tile(x, z).props ??= []).push(PROP.BIN, cm(x), cm(z), 0, 42);
  for (const [x, z] of TREES) tile(x, z).trees.push(cm(x), cm(z));
}

// Bryły kolizyjne wyposażenia; te same wymiary co w modelach.
export function yardSolids(city) {
  if (!hasYards(city.bounds)) return [];
  const out = [];
  for (const [kind, x, z, deg] of ITEMS) {
    const r = (deg * Math.PI) / 180, c = Math.cos(r), s = Math.sin(r);
    const put = (u, v, w, d, y1, y0 = 0) => out.push({ id: `podwórko: ${kind}`, y0, y1, rings: [[[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => { const U = u + (i * w) / 2, V = v + (j * d) / 2; return [x + U * c - V * s, z + U * s + V * c]; })] });
    const q = SIZE[kind];
    if (kind === 'wieza') { put(0, 0, q[0], q[1], q[2]); put(1.75, 0, 2, 0.6, 1.1); }
    else if (kind === 'stol') { put(0, 0, q[0], q[1], q[2]); for (const [u, v] of [[0.75, 0], [-0.75, 0], [0, 0.75], [0, -0.75]]) put(u, v, 0.36, 0.36, 0.46); }
    else if (q) put(0, 0, ...q);
    else if (kind === 'trzepak') put(0, 0, 2.3, 0.14, 1.9);
    else if (kind === 'hustawka') { put(-1.75, 0, 0.14, 1.9, 2.2); put(1.75, 0, 0.14, 1.9, 2.2); }
    else if (kind === 'piaskownica') for (const k of [-1, 1]) { put(0, k * 1.3, 2.9, 0.3, 0.45); put(k * 1.3, 0, 0.3, 2.3, 0.45); }
    else if (kind === 'szlaban') put(0, 0, 0.36, 0.36, 1.05);
    else if (kind === 'przypora') put(0, 0.75, 1, 1.5, 4);
  }
  return out;
}
