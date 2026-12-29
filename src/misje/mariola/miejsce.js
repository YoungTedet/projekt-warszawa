// Miejsca misji „Człowiek-Ściana” przy hotelu Mariola (Centrum LIM). Bez three.js, wspólne dla gry, map i testu.
const { hypot, atan2, PI } = Math;
// Ściana wieży od Alej Jerozolimskich: E wzdłuż elewacji na wschód, N na zewnątrz (na północ).
const A = [-101.17, 445.19], C = [-72.84, 435.42], L = hypot(C[0] - A[0], C[1] - A[1]), E = [(C[0] - A[0]) / L, (C[1] - A[1]) / L];
export const N = [E[1], -E[0]], PRAWO = [-E[0], -E[1]]; // PRAWO: w prawo dla kogoś, kto patrzy na ścianę
export const O = [(A[0] + C[0]) / 2, (A[1] + C[1]) / 2], WYSTAJE = 3.3, Y0 = 21.2; // m: wykusz z pokojami (głębokość GLEB w sciana.js) stoi przed elewacją, taras techniczny na szóstym piętrze
// Punkt ściany: u w prawo, v w górę od tarasu, d przed szybą → świat.
export const naScianie = (u, v, d = 0) => [O[0] + PRAWO[0] * u + N[0] * (WYSTAJE + d), Y0 + v, O[1] + PRAWO[1] * u + N[1] * (WYSTAJE + d)];
export const DO_SCIANY = atan2(-N[1], -N[0]); // kąt postaci patrzącej na ścianę
// Przed wejściem: f metrów od drzwi w stronę ulicy, r w prawo dla patrzącego na hotel.
export const DRZWI = [-88, 429.46], WEJSCIE_N = [-0.33, -0.944];
export const zWejscia = (f, r) => [DRZWI[0] + WEJSCIE_N[0] * f - WEJSCIE_N[1] * -r, DRZWI[1] + WEJSCIE_N[1] * f + WEJSCIE_N[0] * -r].map((v) => v);
export const przodem = (a, b) => atan2(b[1] - a[1], b[0] - a[0]); // kąt postaci z a do b
export const yaw = (a, b) => ((atan2(b[0] - a[0], a[1] - b[1]) * 180) / PI + 360) % 360; // kompas
// ---------- ustawienie misji ----------
// Przed wejściem: [f, r]. Kryjówki BTN-a są w ochrona.js; przy filarach stoi filar, przy pozostałych wózek bagażowy.
export const BTN_CZEKA = [17, -6.4], ROZMOWA_B = [18.6, -5.2], ZENON = [11, 0], ROZMOWA_Z = [13.2, 0], ZASLONY = [11.4, 3.8, -4], F_ZASLONY = 7.35, F_BIEG = 8.1, F_KRYJE = 6.25, WYJSCIE = [9.6, -2.4];
export const DRZWI_G = zWejscia(8.6, 2.6); // tu podpowiedź „wejdź”: przed drzwiami, poza podcieniem
export const LORNETKA = [-113.1, 364.7]; // chodnik po drugiej stronie Alej, stąd widać całą ścianę
export const DACH_Y = 140; const wgl = (d, bok = 0) => [O[0] - N[0] * d + PRAWO[0] * bok, O[1] - N[1] * d + PRAWO[1] * bok];
export const DACH = { btn: wgl(0.55, 0.2), oskar: wgl(2.3, -0.5), wrona: wgl(9.5, 1.6), wejscie: wgl(6.5, -1) };
export const FINAL = { oskar: [18.6, -0.8], btn: [15.3, -1.8], W: [14.9, -0.5], Z: [14.2, 1.2], R: [14.9, 2.6], J: [14.1, -3.7], G: [16.2, 3.4], H: [16.4, -4.2] }, RADIOWOZ = [10, 5.7]; // półkole otwarte w stronę Oskara
export const startMariola = () => { const [x, z] = zWejscia(21.5, -3.4), b = zWejscia(...BTN_CZEKA); return [x, z, yaw([x, z], b), -2]; };
