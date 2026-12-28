// Gdzie stoi gra w trzy kubki: wolny środek Patelni między ścieżkami, zgromadzeniem i pawilonem metra. Bez three.js, wspólne dla gry, map i testu.
import { toWorld, DEPTH } from '../../landmarks/patelnia.js';
const { cos, sin, atan2, PI } = Math, [X, Z] = toWorld(3.4, 26.4);
export const DNO = -DEPTH, BLAT = 0.86; // m: poziom placu i wysokość blatu nad nim
export const STOLIK = { x: X, z: Z, a: 0.62 }; // a: dokąd patrzy Waldek (cos, sin); za jego plecami Oskar widzi Pałac
export const zeStolika = (f, r) => [X + f * cos(STOLIK.a) - r * sin(STOLIK.a), Z + f * sin(STOLIK.a) + r * cos(STOLIK.a)]; // f w stronę Oskara, r w lewo od Oskara
export const OSKAR = [0.92, 0], DESKA = [1.7, 0.75];
const naStol = (f, r) => atan2(-r, -f) + STOLIK.a;
const os = (id, f, r, ang = naStol(f, r)) => ({ id, f, r, ang, p: zeStolika(f, r) });
export const LUDZIE = [os('waldek', -0.56, 0, STOLIK.a), os('sylwek', 0.62, -1.02), os('basia', 0.72, 0.98), os('widz1', -0.5, 1.45), os('widz2', -0.45, -1.4), os('widz3', 0.2, 1.75)];
const kwadrat = (f, r, a, b) => [[-a, -b], [a, -b], [a, b], [-a, b]].map(([p, q]) => zeStolika(f + p, r + q));
export const BRYLY = [{ id: 'stolik do gry w kubki', h: BLAT, r: kwadrat(0, 0, 0.23, 0.37) }, ...LUDZIE.map((o) => ({ id: `kubki: ${o.id}`, h: 1.8, r: kwadrat(o.f, o.r, 0.22, 0.22) }))];
// [x, z, kierunek, pochylenie, y]: początek dla ?misja=kubki, menu i Map.
export const startKubkow = () => { const [x, z] = zeStolika(5.2, 1.2); return [x, z, (atan2(X - x, z - Z) * 180) / PI, -3, DNO]; };
