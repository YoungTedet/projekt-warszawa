// Pomoc przy skoku nad całymi schodami: po czystym wybiciu tuż przed krawędzią dodaje brakującą prędkość albo zdejmuje nadmiar, i tylko tyle.
// Zakres dobrych prędkości wynika z próbnych lotów nad prawdziwą geometrią (długość, wysokość, nadproże), więc działa na każdych schodach. Bez DOM i three.js.
import { onStairs } from './stand.js';
export const roof = (world, x, y, z) => (y < -0.3 && world.under ? world.under.ceil(x, z, y) : Infinity); // wysokość stropu nad punktem; na dworze nieskończona
const DT = 1 / 60, SPREAD = 0.45, LEAST = 0.55, MOST = 0.62, ease = (t) => t * t * (3 - 2 * t); // przez tyle s prędkość narasta; LEAST: najmniejsza część potrzebnej prędkości, od której pomoc działa; MOST: do jakiej części pomoc zwalnia za szybki najazd, żeby nie uderzyć w nadproże ani ścianę za schodami
export const gain = (t) => ease(Math.min(1, t / SPREAD));

// Próbny lot z prędkością rosnącą od v0 do V: wysokość lądowania albo null (stopnie, ściana, nadproże, ten sam poziom).
function fly(world, s, V, T) {
  const [fx, fz] = s.fwd(); let { x, y, z, vy } = s;
  for (let t = DT; t < 1.7; t += DT) {
    vy -= T.gravity * DT; y += vy * DT; const v = s.v + (V - s.v) * gain(t); x += fx * v * DT; z += fz * v * DT;
    if (world.hits(x, z, y, T.radius, vy < 0 && y < -0.3 ? T.tuck : T.height, 0, T.step) || y + T.tuck > roof(world, x, y, z)) return null;
    const f = world.floor(x, z, y - vy * DT, 0.02); if (vy >= 0 || y > f) continue;
    if (s.popY - f < 0.6 || s.popY - f > T.maxDrop || onStairs(world, x, z, f)) return null;
    return [0.4, 0.8].some((d) => world.hits(x + fx * d, z + fz * d, f, T.radius, T.height, 0, T.step)) ? null : f; // miejsce na odjazd
  }
  return null;
}
// Skok zaczęty w tej chwili: { add, y } = dodatek prędkości i wysokość lądowania, albo null bez pomocy.
export function stairLeap(world, s, power, T) {
  const [reach, clean] = s.help.leap ?? [0, 1]; if (!world.stairs || power < clean || s.v < 2.5 || onStairs(world, s.x, s.z, s.popY)) return null;
  const [fx, fz] = s.fwd(); let near = false;
  for (let d = 0.05; d <= reach && !near; d += 0.1) { const x = s.x + fx * d, z = s.z + fz * d, f = world.floor(x, z, s.popY, 0.02); near = f < s.popY - 0.02 && onStairs(world, x, z, f); }
  if (!near) return null;
  const own = fly(world, s, s.v, T); if (own !== null && fly(world, s, s.v + 0.15, T) !== null) return { add: 0, y: own }; // lot na styk (odrobinę szybciej byłoby uderzenie) dostaje mały zapas niżej, bo prawdziwy skok różni się od próbnego o parę centymetrów
  for (let V = s.v - 0.1; V >= s.v * MOST; V -= 0.1) if (fly(world, s, V, T) !== null) { const W = V - 0.25, f = fly(world, s, W, T), U = f === null ? V : W; return { add: U - s.v, y: f ?? fly(world, s, V, T) }; } // za szybko: najmniejsze zwolnienie z małym zapasem
  if (own !== null) return { add: 0, y: own };
  let lo = 0, hi = 0, y = 0; for (let V = s.v + 0.1; V <= s.v / LEAST + 0.8; V += 0.1) { const f = fly(world, s, V, T); if (f !== null) { lo ||= V; hi = V; y = f; } else if (lo) break; }
  const V = Math.min((lo + hi) / 2, lo + 0.4); return lo && s.v >= V * LEAST ? { add: V - s.v, y } : null; // za wolny najazd: bez pomocy
}
