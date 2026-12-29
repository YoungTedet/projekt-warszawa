import { naszaLawka } from '../misje/miejsce.js';
import { GOSCIE, KOLEJKA, OBSLUGA, kat, zeBaked } from '../misje/randka/miejsce.js';
import { bedOf } from '../data/rabaty.js';
import { readProps, readSlabs, PROP } from '../data/props.js';
import { inPolygon } from '../geo/polygon.js';
import { Ground, YARD } from './podloze.js';
import { MEADOWS } from './dogs.js';
import { zamek } from '../obszar.js';
import { STADA, PARK, LODY, GRAJEK, Z_PSEM } from './zamek-sceny.js';
import { pitY, PEOPLE as PATELNIA, toWorld as lower } from '../landmarks/patelnia.js';
import { benchSeat, CHAIR } from './siedziska.js';
import { planTypow, planZiomka, ubierzMiejsca, ustawKawiarnie } from './typy.js';
import { karciarzeMiejsca, karciarzeBryly } from './karciarze-scena.js';
import { patelniaMiejsca, patelniaBryly, WIEC, Y as WIEC_Y, OBROT as WIEC_OBROT } from './patelnia-scena.js';
import { lessiPeople } from '../landmarks/lessi.js';
import { toWorld, FRAME, BENCHES, SLAB, PITS, CANOPY, DOMES, PAVILION, hasZagroda } from '../skate/zagroda.js';

// Gdzie i kto stoi, siedzi albo leży. Bez three.js: zwraca opisy miejsc, a rysują je idlers.js i props.js.
// Miejsce: { x, y, z, ang, clip, seed, opt } – opt trafia do person() w wardrobe.js.
const rnd = (a, b) => { const s = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return s - Math.floor(s); };
const TAU = Math.PI * 2, HOLD = { phone: 'phone', call: 'phone', photo: 'phone', sitPhone: 'phone', lieRead: 'phone', drink: 'cup', sitDrink: 'cup', eat: 'wrap', guitar: 'guitar', bag: 'tote' };
const DOG_STOPS = [[222, 62, 2.6], [300, 214, 0.5], [418, 196, 1.2], [-92, 240, -1.2], [30, -206, 0.4], [250, -66, 3], [120, 150, -0.6]]; // przystanęli z psem: x, z, dokąd patrzą
const STILL = ['tote', 'backpack', 'cross'];

// `stops`: przystanki obsługiwane przez boarding.js [{ cx, cz }]; tam czekają prawdziwi pasażerowie, więc pod wiatami nikt nie stoi na stałe.
export function planScenes(...a) { const g = planSteps(...a); for (;;) { const { done, value } = g.next(); if (done) return value; } }
// To samo w krokach: między nimi gra może narysować klatkę.
export function* planSteps(city, collision, stops = []) {
  const spots = [], seats = [], props = [], tiles = Object.values(city.tiles), B = city.bounds;
  // Siatka linii: czy punkt leży na jezdni (r), torach albo na osi chodnika (p).
  const cells = new Map(), put = (p, w, k) => { for (let i = 2; i < p.length; i += 2) { const s = [p[i - 2] / 100, p[i - 1] / 100, p[i] / 100, p[i + 1] / 100, w, k], n = Math.ceil(Math.hypot(s[2] - s[0], s[3] - s[1]) / 8) + 1; for (let q = 0, last = ''; q <= n; q++) for (const dx of [-8, 0, 8]) for (const dz of [-8, 0, 8]) { const c = `${Math.floor((s[0] + ((s[2] - s[0]) * q) / n + dx) / 16)},${Math.floor((s[1] + ((s[3] - s[1]) * q) / n + dz) / 16)}`; if (c === last) continue; last = c; if (!cells.has(c)) cells.set(c, new Set()); cells.get(c).add(s); } } };
  for (const t of tiles) { for (const r of t.roads) put(r.p, r.w / 200 + 0.4, 'r'); for (const r of t.rails) put(r, 1.6, 'r'); for (const p of t.paths) put(p.p, p.w / 200, p.k === 'c' ? 'r' : 'p'); }
  const on = (x, z, m, kind) => { for (const s of cells.get(`${Math.floor(x / 16)},${Math.floor(z / 16)}`) ?? []) { if (s[5] !== kind) continue; const dx = s[2] - s[0], dz = s[3] - s[1], u = Math.max(0, Math.min(1, ((x - s[0]) * dx + (z - s[1]) * dz) / (dx * dx + dz * dz || 1))); if (Math.hypot(x - s[0] - dx * u, z - s[1] - dz * u) < s[4] + m) return true; } return false; };
  const trees = new Map(); for (const t of tiles) for (let i = 0; i < t.trees.length; i += 2) { const x = t.trees[i] / 100, z = t.trees[i + 1] / 100, k = `${Math.floor(x / 8)},${Math.floor(z / 8)}`; if (!trees.has(k)) trees.set(k, []); trees.get(k).push([x, z]); }
  const tree = (x, z, r) => { for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (const t of trees.get(`${Math.floor(x / 8) + i},${Math.floor(z / 8) + j}`) ?? []) if (Math.hypot(t[0] - x, t[1] - z) < r) return true; return false; };
  // Zajęte koła w siatce co 6 m: przeglądanie całej listy przy każdym miejscu zajmowało trzecią część tej funkcji.
  const T = 6, held = new Map(), around = (x, z, r, f) => { for (let i = Math.floor((x - r) / T); i <= Math.floor((x + r) / T); i++) for (let j = Math.floor((z - r) / T); j <= Math.floor((z + r) / T); j++) if (f(i * 10007 + j)) return true; return false; };
  const taken = { push(...l) { for (const q of l) around(q[0], q[1], q[2], (k) => { held.get(k)?.push(q) ?? held.set(k, [q]); }); }, some: (x, z, r) => around(x, z, r, (k) => { const l = held.get(k); if (l) for (const q of l) if (Math.hypot(q[0] - x, q[1] - z) < q[2] + r) return true; return false; }) };
  const free = (x, z, r = 0.35) => x > B.minX + 4 && x < B.maxX - 4 && z > B.minZ + 4 && z < B.maxZ - 4 && !collision.hits(x, z, 0, r, 1.7) && !pitY(x, z) && !tree(x, z, r + 0.35) && !on(x, z, r, 'r') && !taken.some(x, z, r); yield;
  const add = (x, z, ang, clip, seed, opt = {}, y = 0) => { const hold = HOLD[clip], sits = /^(sit|lotus|lean|hug|lie)/.test(clip); spots.push({ x, z, y, ang, clip, seed, opt: { ...opt, clip, with: [...(hold ? [hold] : []), ...(opt.with ?? [])], without: [...(sits || clip === 'crossed' || clip === 'eat' || clip === 'guitar' ? STILL : []), ...(opt.without ?? [])] } }); };
  // Część samotnych na ławkach czyta albo pracuje na laptopie; dzieci bez laptopa. Zmienia się tylko ostatnio dodane miejsce, więc reszta miasta zostaje taka sama.
  const zajecie = (u, seed) => { const s = spots.at(-1), co = u < 0.2 ? 'book' : u < 0.34 ? 'laptop' : null; if (!co) return; Object.assign(s, { clip: 'sit', rzecz: co }); s.opt = { ...s.opt, clip: 'sit', with: [], without: STILL, ...(co === 'laptop' ? { age: 0.24 + 0.36 * rnd(seed, 81) } : {}) }; };
  const some = (l, u) => l[Math.floor(u * l.length) % l.length];

  yield; // ogródki, przystanki i ławki z danych miasta
  const slabs = tiles.flatMap((t) => readSlabs(t.slabs)), floor = (x, z) => slabs.find((q) => inPolygon(x, z, [q.ring]))?.h ?? 0;
  for (const t of tiles) for (const p of readProps(t.props)) {
    const s0 = rnd(p.x, p.z);
    if (p.type === PROP.CAFE) { const n = s0 < 0.2 ? 0 : s0 < 0.45 ? 1 : s0 < 0.85 ? 2 : 3; for (let k = 0; k < n; k++) { const f = p.a - (((k * 2) % 4 + (k > 1 ? 1 : 0)) * Math.PI) / 2 - Math.PI / 4, s = rnd(p.x + k, p.z); add(p.x + Math.cos(f) * CHAIR.r, p.z + Math.sin(f) * CHAIR.r, f + Math.PI, n > 1 ? some(['sitTalk', 'sitDrink', 'sitTalk', 'sit'], s * 7) : some(['sitPhone', 'sitDrink', 'sitPhone'], s * 5), s, { fit: undefined }, floor(p.x, p.z) + CHAIR.up); spots.at(-1).stol = true; } }
    if (p.type === PROP.SHELTER && !stops.some((q) => Math.hypot(q.cx - p.x, q.cz - p.z) < 24)) for (let k = 0, n = 2 + Math.floor(s0 * 4); k < n; k++) {
      const base = floor(p.x, p.z), u = (rnd(p.x + k, 3) - 0.5) * 6, v = 0.7 + rnd(p.z + k, 5) * 1.1, c = Math.cos(p.a), s = Math.sin(p.a), x = p.x + u * c - v * s, z = p.z + u * s + v * c, q = rnd(p.x + k, p.z + 2); // przód wiaty to lokalna oś +z
      if (floor(x + Math.sign(-s) * 0.2, z + Math.sign(c) * 0.2) === base) add(x, z, p.a + Math.PI / 2 + (rnd(k, p.x) - 0.5) * 2.2, some(['wait', 'phone', 'phone', 'wait', 'bag', 'crossed', 'idle', 'call'], q * 3), q, {}, base);
    }
    if (p.type === PROP.BENCH && !naszaLawka(p.x, p.z)) { // siedzi się przodem do +z ławki z oparciem; tam, gdzie nogi trafiłyby w ścianę, nikt nie siada
      const base = floor(p.x, p.z), n = s0 < 0.42 ? 0 : s0 < 0.7 ? 1 : 2, legs = (b) => [-0.38, 0, 0.38].every((u) => !collision.hits(p.x + Math.cos(p.a) * u + Math.cos(b.a) * 0.45, p.z + Math.sin(p.a) * u + Math.sin(b.a) * 0.45, base + 0.5, 0.1, 0.6));
      const flip = rnd(p.z, 1) <= 0.5, b = [benchSeat(p, flip), benchSeat(p, !flip)].find(legs); if (!b) continue; const x = p.x - Math.cos(b.a) * b.deep, z = p.z - Math.sin(b.a) * b.deep;
      if (!n && !base) seats.push({ x, z, a: b.a }); // wolna ławka: może na niej usiąść przechodzień
      for (let k = 0; k < n; k++) { const u = n === 1 ? (rnd(p.x, 4) - 0.5) * 0.9 : k ? 0.38 : -0.38, s = rnd(p.x + k * 3, p.z + 8); add(x + Math.cos(p.a) * u, z + Math.sin(p.a) * u, b.a + (n > 1 ? (k ? -0.3 : 0.3) * b.side : 0), n > 1 ? some(['sitTalk', 'sitLegs', 'sitDrink', 'sit'], s * 5) : some(['sitPhone', 'sitLegs', 'sit', 'sitPhone', 'sitDrink'], s * 5), s, {}, base); if (n === 1) zajecie(rnd(p.z + 2, p.x), s); }
    }
  }

  yield;
  // Budka z kebabem: obsługa, kolejka i jedzący przy stolikach, także nocą.
  if (!zamek && city.solids?.some((q) => q.id === 'baked: stolik')) { const put = (q, clip, k, opt = {}) => { const [x, z] = zeBaked(q.u ?? q[0], q.v ?? q[1]); add(x, z, kat(q.a ?? q[2]), clip, rnd(k, 77), { age: 0.24 + 0.3 * rnd(k, 78), ...opt }); taken.push([x, z, 0.6]); }; GOSCIE.forEach((q, k) => put(q, k ? 'sitDrink' : 'sitTalk', k)); KOLEJKA.forEach((q, k) => put(q, q[3], k + 4)); OBSLUGA.forEach((q, k) => put(q, q[3], k + 12, { inside: 2, kto: k ? 'piekarka' : 'piekarz', woman: !!k, without: ['hat', 'cap'] })); } // śniadaniownia Baked: goście, kolejka i obsługa za ladą
  if (!zamek) lessiPeople().forEach(([x, z, a, clip, opt], k) => { add(x, z, a, clip, rnd(k, 71), clip === 'barista' ? { ...opt, inside: 2 } : opt ?? {}); taken.push([x, z, 0.6]); });

  // Rozmowy w grupkach obok chodników i na placach.
  const group = (x, z, n, seed, clips = ['talk', 'listen', 'listen', 'drink', 'idle', 'crossed']) => { const r = 0.42 + n * 0.09, a0 = seed * 40; for (let k = 0; k < n; k++) { const a = a0 + (k / n) * TAU * (n === 2 ? 1 : 0.92) + (rnd(seed, k) - 0.5) * 0.25, s = rnd(seed + k, x); add(x + Math.cos(a) * r, z + Math.sin(a) * r, a + Math.PI + (rnd(k, seed) - 0.5) * 0.3, k === 0 ? 'talk' : some(clips, s * 9), s); } taken.push([x, z, r + 0.5]); };
  // Dwoje ogląda coś w telefonie i podaje go sobie: biodra dokładnie co 1,15 m, twarzą w twarz, bo tak liczone są ruchy pGive i pTake.
  const para = (x, z, seed) => { const a = seed * 40, P = { ma: 0, t0: null, kiedy: 0, seed, kto: [null, null], byl: [0, 0] }; for (const nr of [0, 1]) { const b = a + nr * Math.PI; add(x - Math.cos(b) * 0.575, z - Math.sin(b) * 0.575, b, 'listen', rnd(seed + nr, x), { age: 0.24 + 0.3 * rnd(seed, 83), with: nr ? [] : ['phone'], without: ['phones'] }); Object.assign(spots.at(-1), { para: P, nr }); } taken.push([x, z, 1.1]); };
  let m0 = 0; for (const t of tiles) for (const p of t.paths) {
    if (++m0 % 400 === 0) yield; if (p.k !== 'f' || p.w < 180) continue; let carry = 9 + rnd(p.p[0], p.p[1]) * 34;
    for (let i = 2; i < p.p.length; i += 2) {
      const ax = p.p[i - 2] / 100, az = p.p[i - 1] / 100, dx = p.p[i] / 100 - ax, dz = p.p[i + 1] / 100 - az, L = Math.hypot(dx, dz) || 1;
      for (; carry < L; carry += 34) {
        const s = rnd(ax + carry, az), side = s > 0.5 ? 1 : -1, x = ax + (dx * carry) / L, z = az + (dz * carry) / L, o = side * (p.w / 200 + 0.75), X = x - (dz / L) * o, Z = z + (dx / L) * o; if (!free(X, Z, 0.75) || on(X, Z, 0.25, 'p')) continue;
        const q = rnd(z, x); if (q > 0.44 && q < 0.5) para(X, Z, s); else if (q < 0.5) group(X, Z, 2 + Math.floor(rnd(x, 6) * 2.6), s); else { add(X, Z, Math.atan2(dx * side, -dz * side) + (s - 0.5) * 1.5, some(['phone', 'call', 'wait', 'drink', 'phone', 'crossed'], s * 7), s); if (rnd(x, 84) < 0.1) { const p = spots.at(-1); p.clip = 'idle'; p.rzecz = 'bookS'; p.opt = { ...p.opt, clip: 'idle', with: [], without: STILL }; } taken.push([X, Z, 0.6]); }
      }
      carry -= L;
    }
  }

  yield; // zdjęcia robią przechodnie, którzy przystają i idą dalej (widoki.js)
  // Trawniki: koce, opalanie, siedzenie w kółku. Najgęściej w parku Świętokrzyskim.
  const park = zamek ? PARK : { x: 60, z: -240, r: 210 };
  for (const t of tiles) for (const a of t.areas) {
    if (a.k !== 'grass') continue; if (++m0 % 25 === 0) yield; const rings = a.r.map((f) => { const o = []; for (let i = 0; i < f.length; i += 2) o.push([f[i] / 100, f[i + 1] / 100]); return o; }), xs = rings[0].map((p) => p[0]), zs = rings[0].map((p) => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), z0 = Math.min(...zs), z1 = Math.max(...zs);
    if ((x1 - x0) * (z1 - z0) < 500 || bedOf(rings)?.kind === 3) continue; const step = 11; // w wysokiej trawie nikt nie siedzi
    for (let x = Math.ceil(x0 / step) * step; x < x1; x += step) for (let z = Math.ceil(z0 / step) * step; z < z1; z += step) {
      const u = rnd(x, z), near = Math.hypot(x - park.x, z - park.z) < park.r; if (u > (near ? 0.42 : 0.1)) continue;
      const X = x + (rnd(x, z + 1) - 0.5) * 7, Z = z + (rnd(x + 1, z) - 0.5) * 7; if (!inPolygon(X, Z, rings) || !free(X, Z, 1.3) || on(X, Z, 1.6, 'p')) continue; taken.push([X, Z, 2]);
      const h = rnd(X, Z), ang = h * TAU, c = Math.cos(ang), s = Math.sin(ang), at = (p, q, turn, clip, k, opt) => add(X + p * c - q * s, Z + p * s + q * c, ang + turn, clip, rnd(X + k, Z), { without: ['hat'], ...opt }, 0.015), k = u / (near ? 0.42 : 0.1);
      if (k < 0.62) props.push({ kind: 'blanket', x: X, z: Z, ang, tint: h });
      if (k < 0.18) { at(0, -0.42, 0, 'lieBack', 1, { fit: rnd(X, 2) < 0.5 ? 'tankshorts' : undefined, with: ['sun'] }); at(0, 0.42, 0, some(['lieRead', 'lieBack', 'lean'], h * 9), 2); }
      else if (k < 0.34) at(-0.1, 0, 0, some(['lieRead', 'lieBack', 'lieSide'], h * 11), 3); else if (k < 0.5) { at(-0.1, -0.4, 0.15, 'lean', 4); at(-0.1, 0.4, -0.15, some(['lotus', 'hug'], h * 5), 5); }
      else if (k < 0.62) { at(-0.45, 0, 0, 'lotus', 6); at(0.55, 0.1, Math.PI, some(['hug', 'lotus', 'lean'], h * 7), 7); }
      else if (k < 0.86) { const n = 3 + Math.floor(h * 3); for (let i = 0; i < n; i++) { const b = (i / n) * TAU; at(Math.cos(b) * 0.95, Math.sin(b) * 0.95, b + Math.PI, some(['lotus', 'hug', 'lotus', 'lean'], rnd(i, X) * 4), 10 + i); } } else at(0, 0, 0, some(['lotus', 'hug', 'lean'], h * 5), 8, { with: ['phones'] });
    }
  }

  // Skatepark Zagroda: ławki, stolik pod zadaszeniem, kopuły i pawilon. Bez ludzi zostają: płyta z pasem 1,2 m, pas v −1,5…1,5 przed długą ławką i niecki.
  if (hasZagroda(B)) {
    const A = (FRAME.angle * Math.PI) / 180, [b0, b1, bv, , bh] = BENCHES[0], N = -Math.PI / 2;
    const clear = (u, v) => !(u > SLAB.u0 - 1.2 && u < SLAB.u1 + 1.2 && v > SLAB.v0 - 1.2 && v < SLAB.v1 + 1.2) && !(u > b0 && u < b1 && v > -1.5 && v < 1.5) && !PITS.some(([a, c, r]) => Math.hypot(u - a, v - c) < r + 0.4);
    const at = (u, v, turn, clip, s, opt, y = 0) => { if (!clear(u, v)) return; const [x, z] = toWorld(u, v); add(x, z, A + turn, clip, s, opt, y); }, board = (u, v, turn, s) => { const [x, z] = toWorld(u, v); props.push({ kind: 'board', x, z, ang: A + turn, tint: s }); };
    const kid = (k) => ({ skejt: true, age: 0.24 + rnd(k, 3) * 0.12, woman: rnd(k, 4) < 0.25, fit: rnd(k, 5) < 0.55 ? 'jeans' : 'shorts', with: rnd(k, 6) < 0.55 ? ['cap'] : [], without: [...STILL, 'hat', 'sun'] });
    // Siedzący mają biodra 30 cm od przedniej krawędzi; deski leżą za ławką, żeby nie wchodziły na linię jazdy.
    ['sitTalk', 'sit', 'sitDrink', 'sitPhone', 'sitTalk', 'sitLegs', 'sit'].forEach((clip, k, l) => { const u = b0 + 1 + ((b1 - b0 - 2) * (k + rnd(k, 7) * 0.5)) / (l.length - 0.5); at(u, bv + 0.3, N, clip, rnd(k, 8), kid(k), bh - 0.435); if (k % 3 === 0) board(u + 0.2, BENCHES[0][3] + 0.35, 0.3, rnd(k, 8)); });
    // Trawnikowa ławka patrzy na taras, dwie krótkie przy pawilonie na boiska.
    { const [c0, c1, , cv, ch] = BENCHES[1]; ['sitDrink', 'sitTalk', 'sitPhone'].forEach((clip, k) => at(c0 + 1 + (k * (c1 - c0 - 2)) / 2, cv - 0.3, -N, clip, rnd(k, 14), {}, ch - 0.45)); }
    BENCHES.slice(2).forEach(([u0, , v0, v1, h], j) => ['sitPhone', 'sitTalk'].slice(0, 2 - j).forEach((clip, k) => at(u0 + 0.22, v0 + ((k + 1) * (v1 - v0)) / 3, Math.PI, clip, rnd(k + j * 4, 15), {}, h - 0.45)));
    // Stołki wokół stolika pod zadaszeniem i kopuły: na dużych siedzi się tam, gdzie powierzchnia ma 45 cm wysokości.
    ['sitTalk', 'sitDrink', null, 'sitTalk'].forEach((clip, k) => { const a = (k / 4) * TAU; if (clip) at(CANOPY.u + Math.cos(a) * 0.85, CANOPY.v + Math.sin(a) * 0.85, a + Math.PI, clip, rnd(k, 16), {}, 0.025); });
    DOMES.forEach(([u, v, r], j) => { if (r < 1) return; const R = r * Math.sqrt(1 - (0.45 / (0.74 * r)) ** 2) - 0.07; [2.7, 3.6].slice(0, 2 - j).forEach((a, k) => at(u + Math.cos(a) * R, v + Math.sin(a) * R, a, k ? 'sitPhone' : 'sitDrink', rnd(k + j * 3, 17), kid(k + 30 + j))); });
    // Skejci z deską pod stopą czekają na swoją kolej; widzowie stoją za długą ławką, przy zadaszeniu i przed pawilonem.
    [[-38.6, 1.2], [-16.6, 1.9], [-7.3, 0.4], [-6.6, -1.9]].forEach(([u, v], k) => { const turn = N + (u < -30 ? 0.6 : u > -10 ? -0.8 : 0) + (rnd(k, 9) - 0.5) * 0.4; if (!clear(u, v)) return; at(u, v, turn, 'board', rnd(k, 10), { ...kid(k + 20), without: [...STILL, 'phone', 'hat'] }); board(u + 0.17 * Math.cos(turn), v + 0.17 * Math.sin(turn), turn + Math.PI / 2, rnd(k, 10)); });
    const P = PAVILION.front[0]; [[-29.4, 3.6, 'listen'], [-28.3, 3.75, 'clap'], [-22.6, 3.8, 'crossed'], [-16.2, 3.2, 'drink'], [-8.2, 3.3, 'phone'], [P - 2.2, 3.2, 'talk', 0.2], [P - 1.3, 3.5, 'listen', 3.3], [P - 1.9, 4.1, 'drink', -1.4], [10.2, -7.6, 'idle', 2.6]].forEach(([u, v, clip, turn], k) => at(u, v, turn ?? N + (rnd(k, 12) - 0.5) * 0.7, clip, rnd(k, 13)));
  }

  yield;
  // Wolny prostokąt najbliżej wskazanego punktu, poza jezdnią i osią chodnika.
  const lawns = tiles.flatMap((t) => t.areas.filter((q) => q.k === 'grass').map((q) => { const f = q.r[0], o = [1e9, -1e9, 1e9, -1e9]; for (let i = 0; i < f.length; i += 2) { o[0] = Math.min(o[0], f[i] / 100); o[1] = Math.max(o[1], f[i] / 100); o[2] = Math.min(o[2], f[i + 1] / 100); o[3] = Math.max(o[3], f[i + 1] / 100); } return { o, r: q.r.map((l) => { const p = []; for (let i = 0; i < l.length; i += 2) p.push([l[i] / 100, l[i + 1] / 100]); return p; }) }; }));
  const lawn = (x, z) => lawns.some(({ o, r }) => x > o[0] && x < o[1] && z > o[2] && z < o[3] && inPolygon(x, z, r));
  const place = (x, z, ang, hl, hw, relaxed = false) => { for (let d = 0; d < 45; d += 1.5) for (let k = 0, n = Math.max(1, Math.ceil(d * 2)); k < n; k++) { const X = x + Math.cos((k / n) * TAU) * d, Z = z + Math.sin((k / n) * TAU) * d; let ok = true; for (let u = -hl; ok && u <= hl; u += 0.9) for (let v = -hw; ok && v <= hw; v += 0.9) { const px = X + u * Math.cos(ang) - v * Math.sin(ang), pz = Z + u * Math.sin(ang) + v * Math.cos(ang); ok = free(px, pz, 0.3) && (relaxed || !on(px, pz, 0.05, 'p')) && !lawn(px, pz); } if (ok) return [X, Z]; } return null; };
  // Lodziarnia i foodtruck z kolejką. Okienko po stronie +v.
  (zamek ? LODY : [{ kind: 'lody', near: [176, 172], ang: -0.33, n: 7 }, { kind: 'burger', near: [292, 208], ang: 1.24, n: 6 }]).forEach((q, j) => {
    const at = place(...q.near, q.ang, 4.2, 4.4); if (!at) return; const [X, Z] = at, c = Math.cos(q.ang), s = Math.sin(q.ang), P = (u, v) => [X + u * c - (v - 2) * s, Z + u * s + (v - 2) * c]; const [tx, tz] = P(0, 0); props.push({ kind: q.kind, x: tx, z: tz, ang: q.ang });
    collision.add({ id: 'foodtruck', y0: 0, y1: 2.6, rings: [[[-2.3, -1.05], [2.3, -1.05], [2.3, 1.05], [-2.3, 1.05]].map(([u, v]) => P(u, v))] });
    { const [x, z] = P(0.35, 0.1); add(x, z, q.ang + Math.PI / 2, 'barista', rnd(j, 41), { age: 0.3, fit: 'jeans', without: [...STILL, 'sun', 'hat'], with: ['cap'] }, 0.42); }
    for (let k = 0; k < q.n; k++) { const [x, z] = P(0.4 + Math.min(k, 3) * -0.04 - Math.max(0, k - 3) * 0.55, 1.95 + Math.min(k, 3) * 0.78 + Math.max(0, k - 3) * 0.28), u = rnd(k + j * 9, 42); add(x, z, q.ang - Math.PI / 2 + (k > 3 ? 0.6 : 0) + (u - 0.5) * 0.5, k === 0 ? 'talk' : some(['wait', 'phone', 'idle', 'crossed', 'bag', 'phone'], u * 7), u, k === 3 ? { age: 0.1, without: STILL } : {}); }
    for (let k = 0; k < 3; k++) { const [x, z] = P(2.6 + k * 0.62, 2.6 + (k % 2) * 0.7), u = rnd(k + j * 5, 44); add(x, z, q.ang + [0.7, -1.7, 2.6][k], 'drink', u, q.kind === 'lody' ? { with: ['ice'], without: ['cup', ...STILL] } : {}); }
  });

  yield;
  // Grajek przy wejściu do metra Centrum i słuchacze w półkolu.
  const m = place(...(zamek ? GRAJEK : [312, 204]), 0, 2.6, 2.6), sounds = [];
  if (m) { const [x, z] = m, a = -2.1; add(x, z, a, 'guitar', 0.37, { woman: false, age: 0.36, fit: 'jeans', style: 'curly', without: [...STILL, 'sun', 'phones', 'cap'] }); props.push({ kind: 'case', x: x + Math.cos(a) * 1.15, z: z + Math.sin(a) * 1.15, ang: a + Math.PI / 2 }, { kind: 'amp', x: x - Math.sin(a) * 0.9 - Math.cos(a) * 0.3, z: z + Math.cos(a) * 0.9 - Math.sin(a) * 0.3, ang: a }); sounds.push({ kind: 'guitar', x, z });
    ['clap', 'idle', 'listen', 'crossed', 'drink', 'talk', 'clap', 'idle'].forEach((clip, k) => { const b = a - 0.95 + k * 0.27, r = 2.9 + (k % 2) * 0.55 + rnd(k, 51) * 0.3, X = x + Math.cos(b) * r, Z = z + Math.sin(b) * r; if (free(X, Z, 0.3)) add(X, Z, b + Math.PI, clip, rnd(k, 52), k === 2 ? { age: 0.12 } : {}); }); }

  yield;
  // Właściciele psów: na łące psy biegają luzem, a pan stoi z boku; dalej ludzie, którzy przystanęli z psem na smyczy.
  if (!zamek) MEADOWS.forEach(([X, Z, r, n], j) => { for (let k = 0; k < n; k++) for (let q = 0; q < 14; q++) { const a = j * 1.7 + (k / n) * 1.6 + q * 0.45, x = X + Math.cos(a) * (r + 0.6), z = Z + Math.sin(a) * (r + 0.6); if (!free(x, z, 0.5)) continue; add(x, z, a + Math.PI, 'leashStand', rnd(k + j * 7, 91), { without: ['tote'] }); spots.at(-1).dog = { n: 1, home: [X, Z, r] }; taken.push([x, z, 0.9]); break; } });
  (zamek ? Z_PSEM : DOG_STOPS).forEach(([x, z, ang], k) => { const p = place(x, z, 0, 0.9, 0.9, true); if (!p) return; add(p[0], p[1], ang, 'leashStand', rnd(k, 93), { without: ['tote'] }); spots.at(-1).dog = { n: 1 }; taken.push([p[0], p[1], 1.6]); });

  if (collision.floor(...lower(0, 25), 0) < 0) PATELNIA.forEach(([u, v, a, clip], k) => { const [x, z] = lower(u, v); add(x, z, a, clip, rnd(k, 61), {}, pitY(x, z) + (/^sit/.test(clip) ? 0.035 : 0)); }); // dno patelni
  if (!zamek && city.bounds) { city.karciarze ??= {}; for (const s of karciarzeBryly()) collision.add(s); for (const { x, z, y, ang, clip, seed, opt, ...who } of karciarzeMiejsca()) { add(x, z, ang, clip, seed, opt, y); Object.assign(spots.at(-1), who); } } // karciarze na placu Centralnym
  const lowSolids = []; if (collision.floor(...lower(0, 25), 0) < 0) { // zgromadzenie, grajek i handel
    for (const s of patelniaBryly()) { collision.add(s); lowSolids.push(s); } for (const { x, z, y, ang, clip, seed, opt, ...who } of patelniaMiejsca()) { add(x, z, ang, clip, seed, opt, y); Object.assign(spots.at(-1), who); }
  }

  yield;
  // Stada gołębi: otwarte miejsca na placach z dala od jezdni.
  const flocks = []; for (const [x, z] of zamek ? STADA : [[214, 56], [236, 96], [262, 30], [186, 20], [300, 190], [332, 214], [170, 188], [-70, 250], [-150, 285], [396, 40], [160, -160], [-30, 206], [246, -40], [112, 132], [-250, 290]]) { const p = place(x, z, 0, 1.6, 1.6); if (p) flocks.push(p); }
  yield;
  // Nikt nie stoi na jezdni, w ścianie ani w kimś innym: przy zbyt bliskich miejscach zostaje pierwsze z nich.
  const room = new Map(), ground = Ground.of(city), ok = spots.filter((s) => {
    { const k = s.y > -0.5 ? ground.at(s.x, s.z, 0.25, false) : 0; if (k && k !== YARD) return false; }
    if (!/^(sit|barista)/.test(s.clip) && collision.hits(s.x, s.z, s.y, 0.14, 1.7)) return false; const i = Math.floor(s.x / 2), j = Math.floor(s.z / 2), gap = /^sit/.test(s.clip) ? 0.4 : 0.5;
    for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) if (room.get(`${i + a},${j + b}`)?.some((q) => Math.hypot(q.x - s.x, q.z - s.z) < gap && Math.abs(q.y - s.y) < 1)) return false;
    const k = `${i},${j}`; room.has(k) ? room.get(k).push(s) : room.set(k, [s]); return true;
  });
  yield; // typy z miasta: styl stojących i scenki przy kawiarniach
  const kawiarnie = tiles.flatMap((t) => readProps(t.props)).filter((p) => p.type === PROP.CAFE), osoba = (s) => ({ woman: s.opt.woman ?? rnd(s.seed, 85) < 0.52, age: s.opt.age ?? 0.24 + 0.42 * rnd(s.seed, 86) }); ustawKawiarnie(kawiarnie); ubierzMiejsca(ok, osoba); yield;
  const typy = planTypow({ kawiarnie, miejsca: ok.map(({ x, z }) => ({ x, z })), floor, free: (x, z, r) => !collision.hits(x, z, floor(x, z), r, 1.7) && !pitY(x, z) && !tree(x, z, r + 0.3) && !on(x, z, r, 'r') });
  if (lowSolids.length) typy.push(planZiomka(WIEC, lower, WIEC_Y, WIEC_OBROT));
  return { typy, spots: ok, seats: seats.filter((s) => { const k = ground.at(s.x + Math.cos(s.a) * 0.4, s.z + Math.sin(s.a) * 0.4, 0.2, false); return !k || k === YARD; }), props, flocks, sounds, lowSolids };
}
