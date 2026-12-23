// Muzeum Sztuki Nowoczesnej: dylatacje białego betonu, podziały szyb, świetliki na dachu, wnętrza wejść.
import { MSN, Y, NOTCH } from '../muzeum-sztuki.js';
import { Carver } from './rzezbiarz.js';

export function muzeumSztuki({ facadeMaterial }) {
  const c = new Carver(MSN), { h, w } = MSN, LINE = 0xb4b4ae, MET = 0xc9cbca;
  const SIDES = { S: [h, 1], N: [-h, -1], W: [w, 1], E: [-w, -1] };
  const line = (d, t, y0, y1) => c.panel(d, SIDES[d][0], t - 0.025, t + 0.025, y0, y1, LINE, null, 0.012);
  const inside = (d, t, y) => Object.entries(NOTCH).some(([k, q]) => k.startsWith({ S: 'south', W: 'west', E: 'east' }[d] ?? '?') && t > q.t[0] - 0.05 && t < q.t[1] + 0.05 && y > q.y[0] - 0.1 && y < q.y[1] + 0.1);
  // Pionowe spoiny pól betonu, z pominięciem wnęk.
  for (const [d, ts] of [['S', [-15.6, 5.2]], ['N', [-6, 7]], ['W', [-40, -20, 16, 34]], ['E', [-41, -24, 12, 33]]]) for (const t of ts) for (const [a, b] of [[Y.under, Y.low], [Y.up, Y.top]]) for (let y = a; y < b - 0.4; y += 1.1) if (!inside(d, t, y + 0.5)) line(d, t, y, Math.min(b, y + 1.1));
  // Szprosy: jasne słupki w dużych oknach.
  const bars = (q, d, depth, n) => { const [p, s] = SIDES[d], at = p - s * depth + s * 0.06; for (let i = 0; i <= n; i++) { const t = q.t[0] + 0.05 + ((q.t[1] - q.t[0] - 0.1) * i) / n; d === 'S' ? c.box(at - 0.1, at + 0.12, t - 0.05, t + 0.05, q.y[0], q.y[1], MET) : c.box(t - 0.05, t + 0.05, at - 0.1, at + 0.12, q.y[0], q.y[1], MET); } };
  bars(NOTCH.southUp, 'S', 1.05, 3); bars(NOTCH.southLow, 'S', 0.65, 2); bars(NOTCH.westUp, 'W', 1.55, 5); bars(NOTCH.westLow, 'W', 1.35, 4); bars(NOTCH.eastUp, 'E', 4.75, 5); bars(NOTCH.eastLow, 'E', 2.75, 4); bars(NOTCH.eastMid, 'E', 1.55, 4);
  // Świetliki i niska attyka.
  for (const [a, b, u, v] of [[-22, -14, -6, 2], [-4, 6, 1, 8], [18, 25, -2, 5]]) { c.box(a, b, u, v, Y.top, Y.top + 0.5, 0xdadad5); c.face([[a + 0.4, Y.top + 0.53, u + 0.4], [b - 0.4, Y.top + 0.53, u + 0.4], [b - 0.4, Y.top + 0.53, v - 0.4], [a + 0.4, Y.top + 0.53, v - 0.4]], 0x59666c, [0, 1, 0]); }
  return [c.mesh(facadeMaterial, { cast: false })];
}
