// Miejsca misji „Randka w ciemno”: śniadaniownia „Baked” przy Żurawiej 32/34 (prawdziwy Baken stoi pod 6/12, czyli już poza mapą). Bez three.js, wspólne dla gry, budynku, map, ludzi i testu.
// Osie lokalu: u w prawo dla patrzącego na witrynę, v od ściany na ulicę, środek witryny w (0, 0).
const { cos, sin, atan2, hypot, PI } = Math;
export const BAKED = { x: 536.117, z: 394.015, n: [0.3509, 0.9364], bryla: 'w30258334', lokal: [534.61, 394.58] }; // lokal: sklep z OSM, którego miejsce zajmuje Baked
export const zeBaked = (u, v) => [BAKED.x + BAKED.n[1] * u + BAKED.n[0] * v, BAKED.z - BAKED.n[0] * u + BAKED.n[1] * v];
export const naBaked = (x, z) => { const dx = x - BAKED.x, dz = z - BAKED.z; return [dx * BAKED.n[1] - dz * BAKED.n[0], dx * BAKED.n[0] + dz * BAKED.n[1]]; };
export const KU = atan2(-BAKED.n[0], BAKED.n[1]); // kierunek +u; +v to KU + PI / 2
export const kat = (a) => KU + a; // kąt w osiach lokalu (0 = +u, PI/2 = na ulicę) → kąt w świecie
export const FRONT = { u: 4.2, h: 3.42, drzwi: -2.75, gleb: 5.4, sufit: 3.2 }; // pół szerokości, wysokość, środek drzwi, głębokość i wysokość wnętrza

export const R_STOLU = 0.36, H_STOLU = 0.745;
// Stoliki ogródka i krzesła: [u, v, kąt siedzącego]. `r` od środka stolika do bioder.
const przy = ([u, v], a, r = 0.64) => ({ u: u - cos(a) * r, v: v - sin(a) * r, a });
export const T1 = [2.35, 1.42], T2 = [4.45, 0.72], T3 = [6.45, 1.55], T4 = [8.75, 1.15];
export const ONA = przy(T1, 0.36), ON = przy(T1, -1.72, 0.66), OSKAR = przy(T3, PI + 0.06, 0.66); // Łucja patrzy prawie na Oskara, Gracjan siedzi do niego bokiem
export const PUSTE = [przy(T2, 0.12)], GOSCIE = [przy(T4, 0.95), przy(T4, -2.2)];
export const STOLIKI = [T1, T2, T3, T4], KRZESLA = [ONA, ON, OSKAR, ...PUSTE, ...GOSCIE];
export const DONICE = [[1.35, 3.2, 0], [3.0, 3.2, 0], [4.65, 3.2, 0], [6.3, 3.2, 0], [7.95, 3.2, 0], [9.75, 2.35, PI / 2], [9.75, 0.95, PI / 2]]; // [u, v, obrót]; 1,25 m każda
export const TABLICA = [-1.15, 1.25]; // potykacz z menu
export const KOLEJKA = [[-3.35, 0.85, 0.05, 'phone'], [-4.05, 1.0, 0.2, 'listen'], [-4.72, 0.75, -0.1, 'talk'], [-5.5, 0.95, 0.1, 'wait'], [-6.2, 0.8, -0.05, 'crossed']]; // [u, v, kierunek, ruch]
export const OBSLUGA = [[0.55, -3.75, 1.45, 'barista'], [2.6, -3.75, 1.7, 'barista']]; // za ladą
// Trasy: Gracjan nadchodzi ulicą, Łucja chodzi do toalety, kelner wychodzi z drzwi. Punkty (u, v), ostatni to miejsce przy stoliku.
export const DRZWI = [FRONT.drzwi, -0.9], PRZED = [FRONT.drzwi + 0.1, 1.15], ALEJKA = 2.62;
export const TRASY = {
  gracjan: [[-9.5, 3.4], [-3.2, 2.9], [0.6, ALEJKA], [ON.u - 0.35, ON.v + 0.32]],
  doWc: [[1.35, 1.35], [0.2, 1.75], [-1.2, 2.05], PRZED, DRZWI],
  kelnerPara: [DRZWI, PRZED, [0.4, ALEJKA - 0.2], [1.5, 2.45]],
  kelnerOskar: [DRZWI, PRZED, [0.4, ALEJKA], [4.6, ALEJKA], [6.05, 2.42]],
  magda: [DRZWI, PRZED, [-1.2, 2.1], [0.2, 2.3], [1.35, 2.35]],
};
export const POZEGNANIE = { on: [-0.2, 2.92, -1.3], ona: [-0.32, 2.2, 1.3] }; // przed lokalem, gdy się żegnają; bokiem do Oskara
export const STAJE = [6.9, 2.45], WYCHODZI = [10.6, 4.0]; // Oskar wstaje od stolika; po misji stoi na chodniku
export const WEJSCIE = [5.7, 3.9]; // tu gracz zagaduje: przy ogródku, od strony ulicy
export const punkt = ([u, v]) => zeBaked(u, v);
export const startRandki = () => { const [x, z] = zeBaked(12.5, 4.4), [a, b] = zeBaked(5.5, 1.5); return [x, z, (atan2(a - x, z - b) * 180) / PI, 0]; }; // [x, z, kierunek, pochylenie]
export const przyBaked = (x, z) => { const [u, v] = naBaked(x, z); return u > -7 && u < 10.6 && v > -6 && v < 3.8; };
export const daleko = (x, z) => hypot(x - BAKED.x, z - BAKED.z);
