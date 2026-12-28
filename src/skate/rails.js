// Pochyłe poręcze i balustrady przy schodach: te same linie, które rysują render.js i metro-build.js (podziemia) oraz decor/{patelnia,dworzec-hala}.js. Bez three.js.
// Krawędź: { ax, az, y } na dole, { bx, bz, y2 } na górze. Te, które wiszą tuż przy ścianie, odsiewa cityEdges(): nie ma tam miejsca na ciało.
import { underground, hasUnderground } from '../underground/plan.js';
import { STAIRS, DEPTH, toWorld } from '../landmarks/patelnia.js';
import { PORECZ } from '../data/props.js';
import { BANKS, RUNS } from '../underground/metro-plan.js';
import { ENTRANCES } from '../underground/swieto-plan.js';
import { P } from '../underground/metro-frame.js';
import { STAIRS as HALL_STAIRS, LIFT, DECK, HALL, toWorld as hallWorld } from '../landmarks/dworzec-hala.js';
import { spotRail, SPOT } from '../landmarks/spot-murek.js';
import { spotyRails } from '../landmarks/spoty.js';
import { teatrRail, TEATR } from '../landmarks/palac-teatr.js';
import { trybRail, TRIBUNE } from '../landmarks/muzeum-sztuki.js';
import { FLIGHTS, HALF, PIT } from '../underground/dworzec-plan.js';
import { PORECZE, GLEB } from '../landmarks/tarasy-plac.js';

// wall: po której stronie poręczy jest ściana (+1 = po prawej, patrząc od a do b, −1 = po lewej, brak = wolna z obu stron)
const line = (place, a, b, y, y2, wall = 0) => ({ place, ax: a[0], az: a[1], bx: b[0], bz: b[1], y, y2, rail: true, stair: true, ...(wall ? { wall } : {}) });
const beside = (a, b, o) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, x = (-(b[1] - a[1]) / L) * o, z = ((b[0] - a[0]) / L) * o; return [[a[0] + x, a[1] + z], [b[0] + x, b[1] + z]]; };

export function stairRails(city) {
  const out = [], B = city.bounds;
  if (hasUnderground(B)) {
    for (const p of underground().pieces) if (p.ramp?.n && p.w && (p.look === 'rondo' || p.look === 'srod')) { const { lo, hi, y1 } = p.ramp, h = p.w / 2; for (const o of p.w > 5.8 ? [-h + PORECZ, 0, h - PORECZ] : [-h + PORECZ, h - PORECZ]) out.push(line(p.look === 'srod' ? 'Dworzec Śródmieście' : 'przejście pod Rondem', ...beside(lo, hi, o), p.y + 0.92, y1 + 0.92, Math.sign(o))); }
    for (const s of STAIRS) if (s.n) { const h = s.w / 2 + 0.12; for (const q of s.w > 5.5 ? [-h + 0.12 + PORECZ, 0, h - 0.12 - PORECZ] : [-h + 0.12 + PORECZ, h - 0.12 - PORECZ]) { const [a, b] = beside(s.lo, s.hi, q); out.push(line('patelnia', toWorld(...a), toWorld(...b), -DEPTH + 0.94, 0.94, Math.sign(q))); } }
    for (const r of RUNS) if (r.n) for (const k of [-1, 1]) out.push(line('metro, schody', ...beside(r.a, r.b, k * (r.w / 2 - PORECZ)), r.y0 + 0.96, r.y1 + 0.96, k));
    for (const e of ENTRANCES) for (const r of e.runs) if (r.n) for (const k of e.w > 4 ? [-1, 0, 1] : [-1, 1]) out.push(line('metro Świętokrzyska, schody', ...beside(r.a, r.b, k * (r.w / 2 - PORECZ)), r.y0 + 0.96, r.y1 + 0.96, k));
    if (B.minX < -210) for (const [a, b] of PORECZE) out.push(line('plac przy Złotych Tarasach', a, b, -GLEB + 0.92, 0.92));
    for (const b of BANKS) for (const [p, q] of b.gaps) out.push(line('metro, schody ruchome', P(b.s0, (p + q) / 2), P(b.s1, (p + q) / 2), b.y0 + 0.97, b.y1 + 0.97));
  }
  if (HALL.x > B.minX && HALL.x < B.maxX && HALL.z > B.minZ && HALL.z < B.maxZ) {
    const put = (a, b, y, y2) => out.push(line('hala Dworca', hallWorld(...a), hallWorld(...b), y, y2)), g = LIFT.lanes;
    for (const v of [g[0][0] - 0.12, (g[0][1] + g[1][0]) / 2, (g[1][1] + g[2][0]) / 2, g[2][1] + 0.12]) { put([LIFT.a - 1.4, v], [LIFT.a, v], 1, 1); put([LIFT.a, v], [LIFT.b, v], 1, DECK + 1); put([LIFT.b, v], [LIFT.b + 1.4, v], DECK + 1, DECK + 1); }
    // Zejście z hali do galerii: dwa biegi i spocznik; pośrodku poręcz podwójna.
    for (const v of [PIT.v - PIT.w / 2 + 0.08, PIT.v - 0.28, PIT.v + 0.28, PIT.v + PIT.w / 2 - 0.08]) { for (const f of FLIGHTS) if (f.n) put([f.lo, v], [f.hi, v], f.y0 + 0.92, f.y1 + 0.92); put([HALF.u1, v], [HALF.u0, v], HALF.y + 0.92, HALF.y + 0.92); }
    for (const t of HALL_STAIRS) { for (const u of [t.u0, t.u1]) put([u, t.va * t.s], [u, t.vb * t.s], 1.06, t.mid + 1.06); for (const v of [t.vb, t.vc + 0.06]) put([t.u1, v * t.s], [t.u2, v * t.s], t.mid + 1.06, DECK + 1.06); }
  }
  if (TRIBUNE.x > B.minX && TRIBUNE.x < B.maxX && TRIBUNE.z > B.minZ && TRIBUNE.z < B.maxZ) { const R = trybRail(); for (let i = 1; i < R.length; i++) out.push(line('trybuna honorowa', R[i - 1], R[i], R[i - 1][2], R[i][2])); }
  if (SPOT.x > B.minX && SPOT.x < B.maxX && SPOT.z > B.minZ && SPOT.z < B.maxZ) { const [a, b, y] = spotRail(); out.push(line('murek przy Marszałkowskiej', a, b, y, y)); }
  if (TEATR.x > B.minX && TEATR.x < B.maxX && TEATR.z > B.minZ && TEATR.z < B.maxZ) out.push({ ...line('pochylnia przy teatrze', ...teatrRail()), high: true }); // wskakuje się z pochylni albo z chodnika, więc z pomocą jak przy murkach do pasa
  for (const [place, a, b, y, y2] of spotyRails(B)) out.push(line(place, a, b, y, y2));
  for (const s of city.solids ?? []) if (s.id === 'poręcz') { const [a, b, c, d] = s.rings[0], m = (p, q) => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]; out.push(line('stopnie placu Centralnego', m(a, b), m(c, d), s.y1, s.y1)); }
  return out;
}
