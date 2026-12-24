// Granice ciała jeźdźca: ile skręca się pas, klatka i szyja oraz którędy idzie łokieć. Bez three.js.
// Siatka człowieka łączy kości prosto (dwie kości z wagą), więc za duży skręt w jednym stawie rozciąga szyję i zapada rękaw, a łokieć z drugiej strony tułowia przebija koszulkę.
import { ry, app, add, cross, euler, J } from '../people/rig.js';

export const LIMIT = { spine: 0.46, chest: 0.52, hips: 0.55, twist: 0.92, tilt: 0.66 }; // rad: skręt pasa, klatki, dodatkowy skręt bioder, skręt i przechył głowy względem klatki
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mm = (A, B) => B.map((c) => app(A, c)), T = (M) => [0, 1, 2].map((i) => [M[0][i], M[1][i], M[2][i]]), sub = (a, b) => a.map((v, i) => v - b[i]), unit = (v) => { const n = Math.hypot(...v) || 1; return v.map((q) => q / n); };
const soft = (x, L) => { const a = L * 0.7, m = Math.abs(x); return m <= a ? x : Math.sign(x) * (a + (L - a) * Math.tanh((m - a) / (L - a))); }; // pod granicą bez zmian, dalej łagodny opór zamiast zatrzymania
const angles = (R) => [Math.atan2(-R[0][2], R[0][0]), -Math.asin(clamp(R[0][1], -1, 1)), Math.atan2(-R[2][1], R[1][1])]; // odwrotność euler()
const about = (u, a) => { const c = Math.cos(a), s = Math.sin(a), k = 1 - c, [x, y, z] = u; return [[c + x * x * k, y * x * k + z * s, z * x * k - y * s], [x * y * k - z * s, c + y * y * k, z * y * k + x * s], [x * z * k + y * s, y * z * k - x * s, c + z * z * k]]; };

// Zwraca pozę z rozłożonym skrętem: czego nie zmieszczą pas i klatka, to przejmują biodra.
export function limitTorso(P) {
  const spine = [...P.spine], chest = [...P.chest], pelvis = [...P.pelvis], y0 = spine[0] + chest[0]; spine[0] = soft(spine[0], LIMIT.spine); chest[0] = soft(chest[0], LIMIT.chest); pelvis[0] += soft(y0 - spine[0] - chest[0], LIMIT.hips);
  const Rp = euler(pelvis), Rs = mm(Rp, euler(spine)), Rc = mm(Rs, euler(chest)), jS = add(P.hip, app(Rp, [0, J.spineY - J.hipY, 0])), jC = add(jS, app(Rs, [0, J.chestY - J.spineY, 0]));
  // Głowa: względem klatki osobno przechył i skręt.
  const rel = P.headAbs ? mm(T(Rc), euler(P.headAbs)) : euler(P.head), up = rel[1], tilt = Math.acos(clamp(up[1], -1, 1)), h = Math.hypot(up[2], up[0]), ax = h > 1e-6 ? [up[2] / h, 0, -up[0] / h] : [1, 0, 0], tw = mm(T(about(ax, tilt)), rel), turn = Math.atan2(-tw[0][2], tw[0][0]);
  return { ...P, head: undefined, pelvis, spine, chest, headAbs: angles(mm(Rc, mm(about(ax, soft(tilt, LIMIT.tilt)), ry(soft(turn, LIMIT.twist))))), Rc, jC, Rs, jS };
}

// Tułów jako dwa eliptyczne walce, klatka i pas, każdy w układzie swojej kości, razem z grubością ręki: poniżej 1 punkt jest w środku.
const A1 = J.shoulderY - J.elbowY, A2 = J.elbowY - J.wristY, GAP = 0.06, oval = (q, r) => Math.hypot((q[0] + 0.004) / (0.121 + r), q[2] / (0.182 + r));
const elbow = (s, h, pole) => { const d = sub(h, s), n0 = Math.hypot(...d) || 1, L = clamp(n0, 0.06, (A1 + A2) * 0.9995), u = d.map((v) => v / n0), k = pole.reduce((a, v, i) => a + v * u[i], 0), p = pole.map((v, i) => v - u[i] * k), n = Math.hypot(...p) || 1, x = (A1 * A1 - A2 * A2 + L * L) / (2 * L), r = Math.sqrt(Math.max(0, A1 * A1 - x * x)); return s.map((v, i) => v + u[i] * x + (p[i] / n) * r); };
// Kierunek łokcia idzie za klatką; gdy przedramię weszłoby w tułów, łokieć odchodzi na zewnątrz, a potem odsuwa się dłoń (chyba że trzyma deskę).
// arm.keep: punktem wyjścia jest własny kierunek łokcia z pozy (gleba). ease: pamięć z poprzedniej klatki { a, o, p }: łokieć i dłoń ustępują płynnie; dt = 0 ustawia je od razu.
export function freeArm(arm, s1, { Rc, jC, Rs, jS }, ease, dt = 0) {
  const I = T(Rc), W = mm(T(Rs), Rc), off = app(T(Rs), sub(jC, jS)), sh = [0, J.shoulderY - J.chestY, s1 * J.shoulderZ], hand = app(I, sub(arm.to, jC)), hold = !!arm.handM;
  if (arm.keep && !hold) { const y = hand[1], f = clamp((y + 0.52) / 0.12) * clamp((0.46 - y) / 0.1), X = hand[0] / 0.28, Z = hand[2] / 0.32, k = f * clamp((1.04 - Math.hypot(X, Z)) / 0.12), n = Math.hypot(X + 0.3, Z) || 1; hand[0] += (0.28 * (X + 0.3) / n - hand[0]) * k; hand[2] += (0.32 * Z / n - hand[2]) * k; } // przy glebie dłoń omija klatkę i szyję, najchętniej z przodu
  const inside = (q) => { let m = 9; if (q[1] > -0.02 && q[1] < 0.2) m = oval(q, GAP); const w = add(app(W, q), off); if (w[1] > -0.16 && w[1] < 0.18) m = Math.min(m, oval(w, GAP)); return m; };
  const own = arm.keep ? unit(app(I, arm.pole)) : null, axis = unit(sub(hand, sh)), pole = (a) => own ? app(about(axis, a), own) : [-0.5 * Math.cos(a) + 0.1 * Math.sin(a), -0.65 * Math.cos(a) + 0.25 * Math.sin(a), s1 * (0.6 * Math.cos(a) + 0.9 * Math.sin(a))], move = (o) => own ? [hand[0] + 0.85 * o, hand[1], hand[2] + s1 * 0.35 * o] : [hand[0] + (hand[0] > -0.02 ? 0.7 : -0.5) * o, hand[1], hand[2] + s1 * 0.8 * o];
  const free = (h, q) => { const e = elbow(sh, h, q); let m = 9; for (let t = 0; t <= 1.51; t += 0.125) m = Math.min(m, inside(e.map((v, i) => v + (h[i] - v) * t))); return m; }, clear = (a, o) => free(move(o), pole(a));
  // Gleba: łokieć szuka najbliższego położenia obok tułowia i nad ziemią (y w układzie postaci = wysokość), w obie strony wokół ręki.
  const seek = (o) => { const h = move(o); let best = [-9, 0]; for (let i = 0; i <= 31; i++) for (const g of i ? [1, -1] : [1]) { const q = pole(g * i * 0.1), y = add(jC, app(Rc, elbow(sh, h, q)))[1], m = Math.min(free(h, q), 1 + (y - 0.06) * 6); if (m >= 1) return [1, g * i * 0.1]; if (m > best[0] + 0.004) best = [m, g * i * 0.1]; } return best; };
  let a = 0, o = 0, top = own ? 9 : clear(0, 0); if (own) { let b = seek(0); while (b[0] < 1 && !hold && o < 0.3) { o += 0.03; const n = seek(o); if (n[0] > b[0]) b = n; } a = b[1]; } for (let i = 1; !own && i <= 24 && top < 1; i++) { const m = clear(i * 0.07, 0); if (m > top + 0.004) { top = m; a = i * 0.07; } }
  if (!hold && !own) while (top < 1 && o < 0.34) { o += 0.015; top = clear(a, o); }
  const go = (from = 0, to) => (dt ? from + (to - from) * (1 - Math.exp(-dt * (to > from ? 55 : 14))) : to); ease.a = own ? a : go(Math.abs(ease.a ?? 0), a); ease.o = go(ease.o, o); // ustępuje szybko, wraca powoli
  // Strona, w którą zgina się ręka: jedzie z ręką, a do celu obraca się wokół niej najwyżej 12 rad/s (przy glebie 18, a gdy tkwi w tułowiu 45), najlepiej na zewnątrz ciała.
  const h = move(hold ? 0 : ease.o), d = unit(sub(h, sh)), flat = (v) => { const c = v[0] * d[0] + v[1] * d[1] + v[2] * d[2]; return v.map((q, i) => q - d[i] * c); }, w = flat(pole(ease.a)), sure = clamp((Math.hypot(...w) - 0.06) / 0.35);
  if (dt && ease.p) { const p = unit(flat(ease.p)), stuck = free(h, p) < 1, g = unit(w), x = cross(d, p), turn = Math.atan2(g[0] * x[0] + g[1] * x[1] + g[2] * x[2], g[0] * p[0] + g[1] * p[1] + g[2] * p[2]), way = !own && Math.abs(turn) > 2 ? Math.sign(x[2] * s1) * Math.abs(turn) || turn : turn, most = (own ? (stuck ? 45 : 18) : 12) * dt, s = clamp(way * (stuck ? 1 : (1 - Math.exp(-dt * 20)) * sure), -most, most); ease.p = p.map((v, i) => v * Math.cos(s) + x[i] * Math.sin(s)); } else ease.p = unit(w);
  return { ...arm, to: hold ? arm.to : add(jC, app(Rc, h)), pole: app(Rc, ease.p) };
}
