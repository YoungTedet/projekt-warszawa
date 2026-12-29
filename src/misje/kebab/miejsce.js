// Miejsca misji „Kebab o trzeciej w nocy”: buda Kebab Lessi na osi Pałacu (landmarks/lessi.js). Bez three.js, wspólne dla gry, map i testu.
// Osie budy: u wzdłuż okna na wschód, v od Pałacu do Alej. Oskar stoi w środku i patrzy przez okno na v dodatnie, więc prawą rękę ma od strony małych u.
import { FRAME } from '../../landmarks/lessi.js';
const A = (FRAME.angle * Math.PI) / 180, C = Math.cos(A), S = Math.sin(A);
export const zBudy = (u, v) => [FRAME.x + u * C - v * S, FRAME.z + u * S + v * C];
export const naBude = (x, z) => [(x - FRAME.x) * C + (z - FRAME.z) * S, -(x - FRAME.x) * S + (z - FRAME.z) * C];
export const kat = (du, dv) => Math.atan2(du * S + dv * C, du * C - dv * S); // kierunek w osiach budy → kąt postaci
export const DO_OKNA = kat(0, -1), OD_OKNA = kat(0, 1);
export const SZEF = [0.42, 3.72], ROZMOWA = [0.62, 5.05], DESKA = [-0.5, 5.3];
export const KOLEJKA = [[2.1, 3.68], [1.05, 5.0], [0.35, 5.95]]; // pierwszy przy oknie, następni z boku, żeby nie stali mu za plecami na widoku
export const WEJSCIE = [[-3.6, 6.9], [1.0, 6.5]], ODEJSCIE = [[3.35, 4.75], [4.6, 5.9], [9.2, 6.3]]; // przyjście i odejście zaczynają się i kończą tam, gdzie z okna nic nie widać
export const PRZY_BUDZIE = 9; // m: w takim promieniu na czas zmiany znikają zwykli goście budy
export const start = () => { const [x, z] = zBudy(0.9, 9.5), [a, b] = zBudy(...SZEF); return [x, z, (Math.atan2(a - x, z - b) * 180) / Math.PI, 0]; }; // [x, z, kierunek, pochylenie] dla ?misja=kebab, menu i Map
