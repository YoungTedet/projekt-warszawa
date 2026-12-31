// Kałuże po deszczu: gdzie woda naprawdę zostaje. Bez three.js; jeden opis dla rysunku (world/kaluze.js), deski, kroków, aut i testu geometrii.
// Miejsca: przy krawężniku obok zapchanej kratki, w koleinach przed światłami, przy skraju alejki od strony trawnika i w zagłębieniach parkingów. Nigdy pod dachem, na pasach ani na torach.
import { Ground, rect } from './placement.js';
import { COVER } from './streetscape.js';
import { inPolygon, bounds } from '../geo/polygon.js';

export const RODZAJ = { KRAWEZNIK: 0, KOLEINA: 1, SKRAJ: 2, DOLEK: 3, PLYTA: 4, NIECKA: 5, LUSTRO: 6 }; // 4 i 5 to woda wodotrysków w posadzce (wodotryski()): prostokąt i elipsa; 6 to spokojna sadzawka na placu Centralnym
// Lustro wody na placu Centralnym (kształt dobrany tak, żeby mieścił się w obrysie płyt z OSM).
export const SADZAWKA = { x: 159.5, z: -88.5, a: -0.2, L: 10, W: 5.5, s: 0.34, k: RODZAJ.LUSTRO };
const ODSTEP = [0, 62, 46, 58], KROPLA = 7; // m między kałużami danego rodzaju (przy krawężniku liczy się ODSTEP_KR) i wolne miejsce wokół pasów
const ODSTEP_KR = 54, CELL = 6, key = (i, j) => i * 100003 + j, hash = (a, b, c = 0) => { const s = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453; return s - Math.floor(s); };

// Kałuża: { x, z, a, L, W, s, k }. Oś u biegnie wzdłuż (kąt a), v w poprzek; L i W to półosie. Przy krawężniku v = 0 jest licem kamienia, a woda leży po stronie v > 0.
// Kształt: elipsa z falującym brzegiem. Ten sam wzór ma shader (KSZTALT), więc deska zwalnia dokładnie tam, gdzie widać wodę.
export const brzeg = (th, s) => 1 + 0.15 * Math.sin(2 * th + s * 6.28) + 0.10 * Math.sin(3 * th + s * 17.1) + 0.06 * Math.sin(5 * th + s * 41.3);
export const KSZTALT = 'float kBrzeg(float th, float s){ return 1. + 0.15 * sin(2. * th + s * 6.28) + 0.10 * sin(3. * th + s * 17.1) + 0.06 * sin(5. * th + s * 41.3); }';
// Odległość od brzegu w głąb dla każdego rodzaju: p to miejsce w osiach kałuży, r jej półosie, z ziarno, k rodzaj.
export const GLEBIA = `${KSZTALT}
  float kGlebia(vec2 p, vec2 r, float z, float k){ if (k > 3.5 && k < 4.5) { vec2 e = r - abs(p); return min(e.x, e.y); } vec2 U = p / r; return (kBrzeg(atan(U.y, U.x), z) - length(U)) * r.y; }`;
export const ZAPAS = 1.34; // o tyle razy dalej niż półosie sięga najdalszy punkt brzegu
export function glebia(q, x, z) { // metry od brzegu w głąb; ujemne poza wodą
  const c = Math.cos(q.a), s = Math.sin(q.a), dx = x - q.x, dz = z - q.z, u = dx * c + dz * s, v = -dx * s + dz * c; if (q.k === RODZAJ.KRAWEZNIK && v < 0) return -1;
  if (q.k === RODZAJ.PLYTA) return Math.min(q.L - Math.abs(u), q.W - Math.abs(v), 0.4);
  const U = u / q.L, V = v / q.W; return (brzeg(Math.atan2(V, U), q.s) - Math.hypot(U, V)) * q.W;
}

const punkty = (f) => { const o = []; for (let i = 0; i < f.length; i += 2) o.push([f[i] / 100, f[i + 1] / 100]); return o; };
// Prosty kawałek linii krawężnika wokół punktu (x, z): czy kamień ma pełną wysokość i nie odbiega od prostej.
function prosto(v, i, x, z, ux, uz, L) {
  const ok = ([a, b, h]) => { const dx = a - x, dz = b - z; return { t: dx * ux + dz * uz, d: -dx * uz + dz * ux, h }; };
  let lo = false, hi = false; const kraj = (p, q, t) => Math.abs(p.d + ((q.d - p.d) * (t - p.t)) / ((q.t - p.t) || 1)) > 0.05; // odchyłka dokładnie na końcu kałuży
  for (let k = i; k >= 0 && !lo; k--) { const p = ok(v[k]); if (p.h < 0.1 && p.t > -L - 1) return false; if (p.t <= -L) { if (kraj(p, ok(v[k + 1]), -L)) return false; lo = true; } else if (Math.abs(p.d) > 0.05) return false; }
  for (let k = i + 1; k < v.length && !hi; k++) { const p = ok(v[k]); if (p.h < 0.1 && p.t < L + 1) return false; if (p.t >= L) { if (kraj(p, ok(v[k - 1]), L)) return false; hi = true; } else if (Math.abs(p.d) > 0.05) return false; }
  return lo && hi;
}

// `ground`: przeszkody po settle(city), `at(x, z)`: rodzaj nawierzchni (Places).
export function rozlej(city, ground, at) {
  const T = Object.values(city.tiles), B = city.bounds, out = [], pasy = new Map(), dachy = new Ground({ bounds: B, tiles: {} }), linie = new Map();
  const wokol = (m, x, z, f) => { for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (const q of m.get(key(Math.floor(x / 16) + i, Math.floor(z / 16) + j)) ?? []) if (f(q)) return true; return false; }, wpisz = (m, x, z, q) => { const k = key(Math.floor(x / 16), Math.floor(z / 16)); if (!m.has(k)) m.set(k, []); m.get(k).push(q); };
  for (const t of T) {
    for (const p of t.paths) if (p.x) { const l = punkty(p.p); for (let i = 1; i < l.length; i++) { const n = Math.ceil(Math.hypot(l[i][0] - l[i - 1][0], l[i][1] - l[i - 1][1]) / 2) || 1; for (let k = 0; k <= n; k++) { const q = [l[i - 1][0] + ((l[i][0] - l[i - 1][0]) * k) / n, l[i - 1][1] + ((l[i][1] - l[i - 1][1]) * k) / n]; wpisz(pasy, ...q, q); } } }
    for (const [l, n] of [[t.zebra, 3], [t.tact, 4]]) for (let i = 0; i < (l?.length ?? 0); i += n) wpisz(pasy, l[i] / 100, l[i + 1] / 100, [l[i] / 100, l[i + 1] / 100]);
    for (const b of t.buildings) if (b.y0 >= 220 || b.k || b.gate) dachy.solid([punkty(b.r[0])], 'dach');
    for (const f of t.kerbs ?? []) { const v = []; let X = 0, Z = 0; for (let i = 1; i < f.length; i += 4) { X += f[i]; Z += f[i + 1]; v.push([X / 100, Z / 100, f[i + 2] / 100]); } for (let i = 1; i < v.length; i++) for (let k = 0, n = Math.ceil(Math.hypot(v[i][0] - v[i - 1][0], v[i][1] - v[i - 1][1]) / 8) || 1; k <= n; k++) wpisz(linie, v[i - 1][0] + ((v[i][0] - v[i - 1][0]) * k) / n, v[i - 1][1] + ((v[i][1] - v[i - 1][1]) * k) / n, [v, i - 1]); }
  }
  for (const s of city.solids ?? []) if (s.canopy || s.y0 >= 2.2) dachy.solid(s.rings, 'dach');
  const sucho = (q, skip, m = 0) => { // nic nie stoi w wodzie i nic jej nie zasłania od deszczu
    const v0 = q.k === RODZAJ.KRAWEZNIK ? 0.04 : -q.W - m, r = rect(q.x, q.z, q.a, [-q.L - m, q.L + m, v0, q.W + m]); if (q.x - q.L < B.minX + 4 || q.x + q.L > B.maxX - 4 || q.z - q.L < B.minZ + 4 || q.z + q.L > B.maxZ - 4) return false;
    return !ground.hit(r, skip) && !dachy.hit(rect(q.x, q.z, q.a, [-q.L - 0.6, q.L + 0.6, -q.W - 0.6, q.W + 0.6])) && !wokol(pasy, q.x, q.z, (p) => Math.hypot(p[0] - q.x, p[1] - q.z) < KROPLA) && !((city.gates ?? []).some((g) => Math.hypot(g.x - q.x, g.z - q.z) < 6));
  };
  const mokre = (q, dobre) => { for (let i = -6; i <= 6; i++) for (let j = -6; j <= 6; j++) { const u = (i / 6) * q.L * ZAPAS, v = (j / 6) * q.W * ZAPAS, x = q.x + u * Math.cos(q.a) - v * Math.sin(q.a), z = q.z + u * Math.sin(q.a) + v * Math.cos(q.a); if (glebia(q, x, z) > -0.1 && (q.k !== RODZAJ.KRAWEZNIK || v > 0.12) && !dobre.has(at(x, z))) return false; } return true; }; // cała tafla na właściwej nawierzchni
  const ASFALT = new Set(['asfalt']), TWARDE = new Set(['asfalt', 'plyty', 'kostka', 'chodnik']), ziarno = (q) => { q.s = Math.round(hash(q.x, q.z, 5) * 1000) / 1000; return q; };
  const daleko = (x, z, d) => out.every((q) => Math.hypot(q.x - x, q.z - z) > d), dodaj = (q, d) => { if (!daleko(q.x, q.z, d)) return false; out.push(q); return true; };
  const kolejno = (l) => l.sort((a, b) => a.h - b.h);

  // 1. Koleiny tam, gdzie stają auta przed światłami: dwa wąskie pasy wody w odległości kół, czasem jeden.
  const kol = T.flatMap((t) => t.roads.filter((r) => r.wr && !r.up).flatMap((r) => { const p = punkty(r.p), n = Math.max(1, r.l || (r.o ? 1 : 2)), o = []; for (let k = 0; k < r.wr.length; k += 4) for (let lane = 0; lane < n; lane++) { const h = hash(r.p[0] + lane * 13, r.p[1], k), a = r.wr[k] / 100, b = r.wr[k + 1] / 100; o.push({ p, w: r.w / 100, n, lane, h, s: a + (b - a) * (0.3 + 0.5 * hash(h, lane, 3)) }); } return o; }));
  let n = 0; for (const c of kolejno(kol)) {
    if (n >= 26) break;
    let s = c.s, i = 1; for (; i < c.p.length - 1; i++) { const l = Math.hypot(c.p[i][0] - c.p[i - 1][0], c.p[i][1] - c.p[i - 1][1]); if (s < l) break; s -= l; }
    const [a, b] = [c.p[i - 1], c.p[i]], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l < 6) continue; s = Math.max(2.4, Math.min(l - 2.4, s)); const ux = (b[0] - a[0]) / l, uz = (b[1] - a[1]) / l, off = -c.w / 2 + (c.w * (c.lane + 0.5)) / c.n;
    const tor = (d, ds, L) => ziarno({ x: a[0] + ux * (s + ds) - uz * (off + d), z: a[1] + uz * (s + ds) + ux * (off + d), a: Math.atan2(uz, ux), L, W: 0.17 + 0.10 * hash(L, d), k: RODZAJ.KOLEINA }), q = tor(-0.77, 0, 0.9 + 1.3 * c.h), r = tor(0.77, 1.4 * (hash(c.h, 2) - 0.5), 0.7 + 1.1 * hash(c.h, 1));
    if (!sucho(q, (w) => w === 'jezdnia') || !mokre(q, ASFALT)) continue; if (!dodaj(q, ODSTEP[1])) continue; n++; if (hash(c.h, 7) < 0.7 && sucho(r, (w) => w === 'jezdnia') && mokre(r, ASFALT)) dodaj(r, 0.5);
  }
  // 2. Przy krawężniku: woda stoi przed kratką, której liście nie pozwalają odebrać całej ulicy.
  const kratki = T.flatMap((t) => { const o = []; for (let i = 0; i < (t.covers?.length ?? 0); i += 4) if (t.covers[i] === COVER.GRATE) o.push({ x: t.covers[i + 1] / 100, z: t.covers[i + 2] / 100, h: hash(t.covers[i + 1], t.covers[i + 2]) }); return o; });
  const asfalt = (w) => w === 'jezdnia' || w === 'droga wewnętrzna' || w === 'krawężnik' || w === 'parking' || w === 'auto';
  for (const g of kolejno(kratki)) {
    if (!daleko(g.x, g.z, ODSTEP_KR)) continue; let best = null, near = 0.6;
    wokol(linie, g.x, g.z, ([v, i]) => { const [ax, az] = v[i], dx = v[i + 1][0] - ax, dz = v[i + 1][1] - az, l = Math.hypot(dx, dz); if (l < 0.2) return false; const ux = dx / l, uz = dz / l, t = Math.max(0, Math.min(l, (g.x - ax) * ux + (g.z - az) * uz)), d = Math.hypot(ax + ux * t - g.x, az + uz * t - g.z); if (d < near) { near = d; best = { v, i, ux, uz, x: ax + ux * t, z: az + uz * t }; } return false; });
    if (!best) continue; const { v, i, ux, uz } = best, e = hash(g.x, g.z, 1), f = hash(g.x, g.z, 2), L = 1.1 + 2.3 * e * e, W = 0.42 + 0.5 * f + 0.09 * L, o = (hash(g.x, g.z, 3) < 0.5 ? -1 : 1) * L * (0.35 + 0.5 * hash(g.x, g.z, 4)), x = best.x + ux * o, z = best.z + uz * o;
    if (!prosto(v, i, x, z, ux, uz, L * ZAPAS)) continue; const q = ziarno({ x, z, a: Math.atan2(-uz, -ux), L, W, k: RODZAJ.KRAWEZNIK }); // jezdnia jest po lewej stronie linii, czyli po stronie v > 0 dla odwróconego kierunku
    if (sucho(q, asfalt) && mokre(q, ASFALT)) dodaj(q, ODSTEP_KR);
  }
  // 3. Skraj alejki przy trawniku i 4. dołki na parkingach, placach i w podwórkach.
  const skraj = T.flatMap((t) => t.paths.filter((p) => !p.x && p.w >= 180).flatMap((p) => { const l = punkty(p.p), o = []; let c = 6 + 20 * hash(p.p[0], p.p[1]); for (let i = 1; i < l.length; i++) { const L = Math.hypot(l[i][0] - l[i - 1][0], l[i][1] - l[i - 1][1]), ux = (l[i][0] - l[i - 1][0]) / L, uz = (l[i][1] - l[i - 1][1]) / L; for (; c < L; c += 24) o.push({ x: l[i - 1][0] + ux * c, z: l[i - 1][1] + uz * c, ux, uz, w: p.w / 200, h: hash(l[i][0] + c, l[i][1]) }); c -= L; } return o; }));
  n = 0; for (const c of kolejno(skraj)) {
    if (n >= 90) break; if (!daleko(c.x, c.z, ODSTEP[2])) continue; const side = c.h * 7.7 % 1 < 0.5 ? -1 : 1, W = 0.3 + 0.35 * hash(c.x, c.z, 1), L = W * (1.7 + 1.5 * hash(c.x, c.z, 2)); let e = 0; for (let d = c.w * 0.4; d < c.w + 1.4 && !e; d += 0.1) if (at(c.x - c.uz * d * side, c.z + c.ux * d * side) === 'trawa') e = d;
    if (!e) continue; const d = e - W * 1.2 - 0.12, q = ziarno({ x: c.x - c.uz * d * side, z: c.z + c.ux * d * side, a: Math.atan2(c.uz, c.ux), L, W, k: RODZAJ.SKRAJ });
    if (at(q.x, q.z) !== 'asfalt' && mokre(q, TWARDE) && sucho(q, null, 0.15) && dodaj(q, ODSTEP[2])) n++;
  }
  const dolki = T.flatMap((t) => t.areas.filter((a) => a.k === 'parking' || a.k === 'plaza').flatMap((a) => { const r = a.r.map(punkty), b = bounds(r[0]), o = []; for (let x = b[0] + 4; x < b[2]; x += 14) for (let z = b[1] + 4; z < b[3]; z += 14) { const X = x + 9 * hash(x, z, 1), Z = z + 9 * hash(x, z, 2); if (inPolygon(X, Z, r)) o.push({ x: X, z: Z, h: hash(X, Z) }); } return o; }));
  n = 0; for (const c of kolejno(dolki)) {
    if (n >= 60) break; if (!daleko(c.x, c.z, ODSTEP[3])) continue; const W = 0.45 + 0.75 * hash(c.x, c.z, 3) ** 2, q = { x: c.x, z: c.z, a: hash(c.x, c.z, 4) * Math.PI, L: W * (1.15 + 0.8 * hash(c.x, c.z, 5)), W, k: RODZAJ.DOLEK }; ziarno(q);
    if (mokre(q, TWARDE) && sucho(q, (w) => w === 'parking' || w === 'droga wewnętrzna', 0.2) && dodaj(q, ODSTEP[3])) n++;
  }
  for (const q of out) for (const k of ['x', 'z', 'a', 'L', 'W']) q[k] = Math.round(q[k] * 1000) / 1000;
  return out;
}

// Woda na płytach wodotrysków: ta sama tafla co w kałużach, więc tak samo odbija, chlapie i zwalnia deskę. Osobna lista, bo piesi omijają te miejsca inaczej niż kałuże.
export function wodotryski(list) {
  return list.map((f) => { const c = Math.cos(f.angle), s = Math.sin(f.angle), U = [], V = []; for (const [x, z] of f.ring) { const a = x - f.x, b = z - f.z; U.push(a * c + b * s); V.push(-a * s + b * c); }
    const u0 = Math.min(...U), u1 = Math.max(...U), v0 = Math.min(...V), v1 = Math.max(...V); let area = 0; f.ring.forEach(([ax, az], i) => { const [bx, bz] = f.ring[(i + 1) % f.ring.length]; area += (ax * bz - bx * az) / 2; });
    return Math.abs(area) > 0.93 * (u1 - u0) * (v1 - v0) ? { x: f.x, z: f.z, a: f.angle, L: (u1 - u0) / 2 - 0.27, W: (v1 - v0) / 2 - 0.27, s: 0.37, k: RODZAJ.PLYTA } : { x: f.x, z: f.z, a: f.angle, L: (u1 - u0) * 0.33, W: (v1 - v0) * 0.33, s: 0.37, k: RODZAJ.NIECKA }; });
}

// Szybkie pytanie „czy tu jest woda”: at(x, z) = metry od brzegu w głąb (0 = sucho), q = ostatnio trafiona kałuża.
export class Kaluze {
  constructor(list) {
    this.list = list; this.cells = new Map(); this.q = null;
    list.forEach((q, n) => { q.n = n; const R = Math.max(q.L, q.W) * ZAPAS; for (let i = Math.floor((q.x - R) / CELL); i <= Math.floor((q.x + R) / CELL); i++) for (let j = Math.floor((q.z - R) / CELL); j <= Math.floor((q.z + R) / CELL); j++) { const k = key(i, j); if (!this.cells.has(k)) this.cells.set(k, []); this.cells.get(k).push(q); } });
  }
  at(x, z) { let d = 0; const l = this.cells.get(key(Math.floor(x / CELL), Math.floor(z / CELL))); if (l) for (const q of l) { const g = glebia(q, x, z); if (g > d) { d = g; this.q = q; } } return d; }
}
