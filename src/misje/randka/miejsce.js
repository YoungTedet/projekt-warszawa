// Miejsca misji „Randka w ciemno” na placu Centralnym: dwie prawdziwe ławki naprzeciwko siebie, 7 m od siebie. Bez three.js, wspólne dla gry, map, ludzi na ławkach i testu.
const { cos, sin, atan2, hypot, PI } = Math;
// x, z: ławka z danych miasta, a: w którą stronę patrzy siedzący (cos, sin).
export const PARA = { x: 194.71, z: -20.56, a: 0.62 + PI / 2 }, OSKAR = { x: 190.43, z: -14.84, a: 3.76 + PI / 2 };
// Miejsce na ławce: u wzdłuż ławki (w prawo dla siedzącego), v przed ławkę.
export const naLawce = (L, u, v = 0) => [L.x + cos(L.a) * v - sin(L.a) * u, L.z + sin(L.a) * v + cos(L.a) * u];
export const ON = { u: -0.4, v: -0.04 }, ONA = { u: 0.42, v: -0.04 }, SKRET = 0.42; // Gracjan i Paula siedzą lekko obróceni do siebie (rad)
export const GRACJAN = { x: 185.6, z: -21.4 }; // tu stoi i zaczepia
export const STAJE = naLawce(OSKAR, 0.2, 0.95), PRZYCHODZI = naLawce(OSKAR, 0.1, 2.3), CZEKA = naLawce(PARA, 1.2, 1.3); // po randce: Oskar wstaje, Gracjan przed nim, Paula z tyłu
export const startRandki = () => { const x = GRACJAN.x - 6, z = GRACJAN.z - 9; return [x, z, (atan2(GRACJAN.x - x, z - GRACJAN.z) * 180) / PI, 0]; }; // [x, z, kierunek, pochylenie]
export const BRYLA_G = [[-0.27, -0.27], [0.27, -0.27], [0.27, 0.27], [-0.27, 0.27]].map(([a, b]) => [GRACJAN.x + a, GRACJAN.z + b]);
export const lawkaRandki = (x, z) => [PARA, OSKAR].some((L) => hypot(x - L.x, z - L.z) < 2.1); // nikt inny tam nie siada, bo zasłoniłby parę
