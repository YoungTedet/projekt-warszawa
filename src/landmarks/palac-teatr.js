// Pochylnia i niskie stopnie przy wschodniej ścianie Teatru Dramatycznego, między małymi portykami pawilonu.
// Wymiary na oko z filmu na desce, położenie dobrane do wolnego miejsca przy ścianie. Jeden opis dla kolizji, deski (skate/rails.js) i rysunku (decor/palac-teatr.js); bez three.js.
import { FRAME } from './palac-kultury.js';

const RAD = Math.PI / 180, FC = Math.cos(FRAME.angle * RAD), FS = Math.sin(FRAME.angle * RAD);
const palac = (u, v) => [FRAME.x + u * FC - v * FS, FRAME.z + u * FS + v * FC], START = palac(98, -91.75);
// Osie: a wzdłuż najazdu (na północ, w stronę portyku głównego), b w prawo od jazdy (od ściany teatru ku jezdni). Początek w połowie dolnej krawędzi pochylni.
export const TEATR = {
  x: START[0], z: START[1], angle: FRAME.angle + 180, L: 6, W: 1.35, h: 0.52, // spadek 5°, na końcu pionowe czoło 0,52 m
  steps: 4, side: -3.95, // stopnie po 13 cm, głębokie na 1,5 m, od krawędzi pochylni do `side`
  rail: { b: 1.2, a0: 0.42, a1: 5.58, h: 0.9, posts: 9 },
  shrubs: { b: 1.76, runs: [[1.2, 2.7, 0.5], [2.78, 4.3, 0.62], [4.38, 5.7, 0.54]] },
  lamp: { a: -3.6, b: -3.3 }, notch: [-3, 10, -4.2], // wycięcie w trawniku: a od, a do, b
};
const A = TEATR.angle * RAD, C = Math.cos(A), S = Math.sin(A);
export const toWorld = (a, b) => [TEATR.x + a * C - b * S, TEATR.z + a * S + b * C];
export const toLocal = (x, z) => [(x - TEATR.x) * C + (z - TEATR.z) * S, (z - TEATR.z) * C - (x - TEATR.x) * S];
export const rampY = (a) => TEATR.h * Math.max(0, Math.min(1, a / TEATR.L));

export function teatrSolids() {
  const { L, W, h, steps, side, lamp } = TEATR, ring = (a0, a1, b0, b1) => [[[a0, b0], [a1, b0], [a1, b1], [a0, b1]].map(([a, b]) => toWorld(a, b))], out = [];
  out.push({ id: 'pochylnia', y0: 0, y1: h, rings: ring(0, L, -W, W), ramp: (x, z) => rampY(toLocal(x, z)[0]) });
  // y0 = 1 cm: krawędzie między stopniami i pochylnią nie są murkami do ślizgu (edges.js bierze tylko bryły od y = 0). Najwyższy stopień to podest, więc bez `stairs`.
  for (let i = 0; i < steps; i++) out.push({ id: 'stopnie teatru', y0: 0.01, y1: (h * (i + 1)) / steps, rings: ring((L * i) / steps, (L * (i + 1)) / steps, side, -W), ...(i < steps - 1 ? { stairs: true } : {}) });
  out.push({ id: 'latarnia teatru', y0: 0, y1: 3.6, rings: ring(lamp.a - 0.3, lamp.a + 0.3, lamp.b - 0.3, lamp.b + 0.3) });
  return out;
}
export const teatrRail = () => { const { b, a0, a1, h } = TEATR.rail; return [toWorld(a0, b), toWorld(a1, b), rampY(a0) + h, rampY(a1) + h]; };

// Trawnik pod ścianą dostaje wycięcie na stopnie (opaskę i krawężnik dołoży potem edgeLawns), a krzewy idą do żywopłotów kafla: stąd ich wygląd i kolizja.
export function furnishTeatr(city) {
  const { notch: [a0, a1, b0], shrubs } = TEATR, cm = (p) => p.map((v) => Math.round(v * 100)), [mx, mz] = toWorld(3, 0), T = city.tileSize;
  for (const t of Object.values(city.tiles)) for (const area of t.areas ?? []) if (area.k === 'grass') {
    const f = area.r[0]; for (let i = 0; i < f.length; i += 2) {
      const j = (i + 2) % f.length, p = toLocal(f[i] / 100, f[i + 1] / 100), q = toLocal(f[j] / 100, f[j + 1] / 100);
      if (Math.max(p[1], q[1]) > -0.3 || Math.min(p[1], q[1]) < -1.6 || Math.min(p[0], q[0]) > a0 || Math.max(p[0], q[0]) < a1) continue; // tylko krawędź trawnika biegnąca obok pochylni
      const edge = (a) => p[1] + ((q[1] - p[1]) * (a - p[0])) / (q[0] - p[0]), cut = [[a0, edge(a0)], [a0, b0], [a1, b0], [a1, edge(a1)]]; if (q[0] < p[0]) cut.reverse();
      f.splice(i + 2, 0, ...cut.flatMap(([a, b]) => cm(toWorld(a, b)))); break;
    }
  }
  const tile = city.tiles[`${Math.floor(mx / T)},${Math.floor(mz / T)}`]; if (tile) (tile.fences ??= []).push(...shrubs.runs.map(([p, q, h]) => ({ k: 'h', h: Math.round(h * 100), p: [...cm(toWorld(p, shrubs.b)), ...cm(toWorld(q, shrubs.b))] })));
  (city.solids ??= []).push(...teatrSolids());
}
