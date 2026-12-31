// Wszystkie krawędzie do ślizgu w mieście: poręcze, ławki, perony, skatepark, a także niskie murki, cokoły i cembrowiny fontann.
import { PROP, readProps, propEdges, readSlabs, slabEdges, stojakZRowerem, FENCE_WIDTH } from '../data/props.js';
import { fountains } from '../data/fountains.js';
import { zagrodaEdges, hasZagroda } from './zagroda.js';
import { stairRails } from './rails.js';
import { stepEdges } from './stopnie.js';

const LOW = 0.25, HIGH = 0.8, PIECE = 16; // wysokości, na które da się wskoczyć; długie krawędzie dzielimy, a ślizg sam przechodzi na następny kawałek
const cut = (e) => { const dx = e.bx - e.ax, dz = e.bz - e.az, n = Math.max(1, Math.ceil(Math.hypot(dx, dz) / PIECE)); return Array.from({ length: n }, (_, i) => ({ ...e, ax: e.ax + (dx * i) / n, az: e.az + (dz * i) / n, bx: e.ax + (dx * (i + 1)) / n, bz: e.az + (dz * (i + 1)) / n, ...(e.y2 === undefined ? {} : { y: e.y + ((e.y2 - e.y) * i) / n, y2: e.y + ((e.y2 - e.y) * (i + 1)) / n }) })); };
const at = (e, k) => e.y + ((e.y2 ?? e.y) - e.y) * k; // wysokość krawędzi, k = 0…1
const around = (ring, y, min) => ring.map((a, i) => [a, ring[(i + 1) % ring.length]]).filter(([a, b]) => Math.hypot(b[0] - a[0], b[1] - a[1]) > min).map(([a, b]) => ({ ax: a[0], az: a[1], bx: b[0], bz: b[1], y, rail: false }));
const pairs = (f) => { const o = []; for (let i = 0; i < f.length; i += 2) o.push([f[i] / 100, f[i + 1] / 100]); return o; };
const ok = (h) => h >= LOW && h <= HIGH;

function wallEdges(city) {
  const out = [];
  for (const t of Object.values(city.tiles)) {
    for (const b of t.buildings) if (!(b.y0 > 0) && !b.k && !b.pit && !b.ramp && !b.st && ok(b.y1 / 100)) /* stopnie: stopnie.js */ out.push(...around(pairs(b.r[0]), b.y1 / 100, 1.5));
    for (const f of t.fences ?? []) if (f.k === 'w' && ok(f.h / 100)) { const p = pairs(f.p), w = FENCE_WIDTH.w / 2;
      for (let i = 1; i < p.length; i++) { const [a, b] = [p[i - 1], p[i]], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 1) continue; const nx = (-(b[1] - a[1]) / L) * w, nz = ((b[0] - a[0]) / L) * w; for (const s of [-1, 1]) out.push({ ax: a[0] + nx * s, az: a[1] + nz * s, bx: b[0] + nx * s, bz: b[1] + nz * s, y: f.h / 100, rail: false }); } }
  }
  for (const s of city.solids ?? []) if (s.y0 === 0 && !s.ramp && !s.pit && !s.stairs && !s.rura && ok(s.y1)) /* rura: jedna krawędź pośrodku, z city.porecze */ out.push(...around(s.rings[0], s.y1, s.luk ? 0.05 : 1.5).map((e) => (s.luk ? { ...e, luk: s.luk, place: s.id } : e))); // luk: brzeg łamany z krótkich kawałków, liczba = jak mocno zakręt wytrąca z równowagi
  for (const f of fountains(city)) out.push(...around(f.ring, 0.5, 0.05));
  return out;
}

// Murki na podestach, tarasach i pod ziemią: wysokość liczy się od podłogi obok, a nie od ulicy. Niższe niż HIGH nad ulicą dodaje już wallEdges().
function platformEdges(world) {
  const out = [];
  for (const s of world.solids) {
    if (s.canopy || s.ramp || s.line || s.pit || s.stairs || s.id === 'auto' || !(s.y1 > HIGH && s.y1 <= 3.2 || s.y1 < -0.3)) continue;
    for (const e of around(s.rings[0], s.y1, 0.8)) {
      const L = Math.hypot(e.bx - e.ax, e.bz - e.az), nx = (-(e.bz - e.az) / L) * 0.35, nz = ((e.bx - e.ax) / L) * 0.35;
      const side = (k) => [0.15, 0.5, 0.85].some((t) => { const x = e.ax + (e.bx - e.ax) * t + nx * k, z = e.az + (e.bz - e.az) * t + nz * k; if (!support(world, x, z, s.y1)) return false; const f = world.floor(x, z, s.y1, 0.02); return Number.isFinite(f) && ok(s.y1 - f) && (f > 0.1 || f < -0.3) && !world.stairs?.(x, z, f) && !world.hits(x, z, f, 0.2, 1.7); });
      if (side(1) || side(-1)) out.push({ ...e, place: s.id, stair: true });
    }
  }
  return out;
}

// Wierzchy murków i balustrad do pasa (0,8–1,15 m nad ulicą): wokół zejść, Patelni, przy budynkach. Samo ollie sięga ok. 0,9 m, więc `high` pozwala lock.js dołożyć resztę wysokości, ale tylko przy wejściu w ślizg.
const SKIP = /^(auto|mebel|płot|taśma|ogrodzenie|podwórko|kebab)/;
function wallTops(world) {
  const out = [], put = (place, a, b, y, rail) => { if (Math.hypot(b[0] - a[0], b[1] - a[1]) >= 0.8) out.push({ place, ax: a[0], az: a[1], bx: b[0], bz: b[1], y, rail, high: true }); };
  for (const s of world.solids) {
    if (!(s.y1 > HIGH && s.y1 <= 1.15) || s.y0 > 0.02 || s.ramp || s.canopy || s.pit || s.off || s.stairs || SKIP.test(s.id)) continue; const R = s.rings[0];
    if (s.line) { // ściana zejścia: murek stoi na zewnątrz od linii kolizji. Przy Śródmieściu to granit gruby na 35 cm, więc ma dwie krawędzie, gdzie indziej cienka balustrada.
      const [a, b] = R, L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 0.8) continue; const n = [-(b[1] - a[1]) / L, (b[0] - a[0]) / L], m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], pit = (k) => !!world.under?.at(m[0] + n[0] * k, m[1] + n[1] * k)?.some((p) => p.sky), k = pit(0.15) ? -1 : 1, side = (d) => [a, b].map((q) => [q[0] + n[0] * k * d, q[1] + n[1] * k * d]);
      if (pit(0.15) === pit(-0.15)) continue; for (const d of /srod/.test(s.id) ? [0.03, 0.32] : [0.09]) put('murek przy zejściu', ...side(d), s.y1, !/srod/.test(s.id));
    } else if (s.id === 'patelnia') { const [a, b, c, d] = R, mid = (p, q) => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]; put('balustrada Patelni', mid(a, d), mid(b, c), 1.09, true); } // balustrada stoi pośrodku muru
    else for (const e of around(R, s.y1, 1.2)) put(s.id, [e.ax, e.az], [e.bx, e.bz], s.y1, false);
  }
  return out;
}

// Drewniane donice przy ulicach: dwa długie boki skrzynki.
const planterEdges = (p) => { if (p.type !== PROP.PLANTER) return []; const c = Math.cos(p.a), s = Math.sin(p.a), l = p.len / 2; return [-0.5, 0.5].map((v) => ({ place: 'donica', ax: p.x - l * c - v * s, az: p.z - l * s + v * c, bx: p.x + l * c - v * s, bz: p.z + l * s + v * c, y: 0.7 })); };

// Wolne odcinki krawędzi: słup przy końcu skraca ją, a nie usuwa. Za krótkie resztki (poniżej 1,2 m i 40% długości) odpadają.
function clear(world, e) {
  const L = Math.hypot(e.bx - e.ax, e.bz - e.az), n = Math.max(4, Math.ceil(L / 0.25)), out = []; let from = null;
  const part = (a, b) => ({ ...e, ax: e.ax + (e.bx - e.ax) * a, az: e.az + (e.bz - e.az) * a, bx: e.ax + (e.bx - e.ax) * b, bz: e.az + (e.bz - e.az) * b, ...(e.y2 === undefined ? {} : { y: at(e, a), y2: at(e, b) }) });
  for (let i = 0; i <= n + 1; i++) {
    const k = Math.min(0.995, Math.max(0.005, i / n)), good = i <= n && !world.hits(e.ax + (e.bx - e.ax) * k, e.az + (e.bz - e.az) * k, at(e, k), 0.16, 1.7, 0, 0.5);
    if (good) from ??= i; else if (from !== null) { const a = from / n, b = (i - 1) / n; if ((b - a) * L >= Math.max(Math.min(1.2, L * 0.9), L * 0.4)) out.push(part(a, b)); from = null; }
  }
  return out;
}

// Szew między dwiema bryłami o tym samym wierzchu to nie krawędź: deska jadąca po podeście łapała go jak krawężnik (trybuna na placu Centralnym). Zostają odcinki, przy których choć z jednej strony jest niżej.
function bezSzwow(world, e) {
  const L = Math.hypot(e.bx - e.ax, e.bz - e.az), n = Math.max(2, Math.ceil(L / 0.4)), nx = (-(e.bz - e.az) / L) * 0.3, nz = ((e.bx - e.ax) / L) * 0.3, rowno = (x, z) => Math.abs(world.floor(x, z, e.y + 0.05, 0.02) - e.y) < 0.05, out = []; let from = null;
  for (let i = 0; i <= n; i++) { const k = i < n ? (i + 0.5) / n : 0, x = e.ax + (e.bx - e.ax) * k, z = e.az + (e.bz - e.az) * k, dobry = i < n && !(rowno(x + nx, z + nz) && rowno(x - nx, z - nz)); if (dobry) from ??= i; else if (from !== null) { const a = from / n, b = i / n; if ((b - a) * L > 0.8) out.push(b - a > 0.999 ? e : { ...e, ax: e.ax + (e.bx - e.ax) * a, az: e.az + (e.bz - e.az) * a, bx: e.ax + (e.bx - e.ax) * b, bz: e.az + (e.bz - e.az) * b }); from = null; } }
  return out;
}

// Za dolnym końcem pochyłej poręczy musi być metr miejsca, inaczej ślizg kończy się na ścianie.
// Przy ścianie zeskok odbija w wolną stronę (leaveGrind). Gdy na wprost wystaje narożnik muru, odbija mocniej: pole `odb` w metrach.
function exit(world, e) {
  if (e.y2 === undefined || Math.abs(e.y2 - e.y) < 0.2) return true; const up = e.y2 > e.y, [x, z, X, Z, y] = up ? [e.ax, e.az, e.bx, e.bz, e.y] : [e.bx, e.bz, e.ax, e.az, e.y2], L = Math.hypot(X - x, Z - z);
  for (const odb of e.wall ? [0.15, 0.3, 0.42] : [0]) {
    const o = (-(e.wall ?? 0) * odb) / L, sx = -(e.bz - e.az) * o, sz = (e.bx - e.ax) * o;
    if ([0.35, 0.7, 1].every((d) => !world.hits(x + sx - ((X - x) / L) * d, z + sz - ((Z - z) / L) * d, y, 0.25, 1.4, 0, 0.3))) { if (odb > 0.15) e.odb = odb; return true; }
  }
  return false;
}

// Krawędź podestu bywa już murkiem do ślizgu: nie dodajemy jej drugi raz, tylko oznaczamy jako stopień, żeby skok przez schody jej nie łapał.
function once(edges, old) {
  const grid = new Map(), key = (x, z) => `${Math.floor(x / 20)},${Math.floor(z / 20)}`; for (const o of old) { const k = key((o.ax + o.bx) / 2, (o.az + o.bz) / 2); grid.has(k) ? grid.get(k).push(o) : grid.set(k, [o]); }
  return edges.filter((e) => {
    const x = (e.ax + e.bx) / 2, z = (e.az + e.bz) / 2; for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const o of grid.get(key(x + i * 20, z + j * 20)) ?? []) {
      if (o.y2 !== undefined || Math.abs(o.y - e.y) > 0.04) continue; const L = Math.hypot(o.bx - o.ax, o.bz - o.az), ux = (o.bx - o.ax) / L, uz = (o.bz - o.az) / L, off = (X, Z) => Math.abs((X - o.ax) * uz - (Z - o.az) * ux), t = (x - o.ax) * ux + (z - o.az) * uz; if (off(e.ax, e.az) < 0.08 && off(e.bx, e.bz) < 0.08 && t > -0.1 && t < L + 0.1) { o.step ??= e.step; if (e.wall) o.wall ??= e.wall; return false; }
    }
    return true;
  });
}

// Wierzch wysoko nad ulicą: czy obok w ogóle jest podłoga, od której dałoby się wskoczyć (tanie pytanie przed dokładnym).
function support(world, x, z, y) { if (y <= REST.max || world.under?.at(x, z)?.length) return true; const T = world.near(x, z)?.solids; if (T) for (let i = 0; i < T.length; i++) if (T[i].y1 >= y - REST.max && (T[i].y1 <= y - REST.min || T[i].ramp)) return true; return false; }

// Cała reszta: każda bryła, której wierzch leży 0,18–1,22 m nad podłogą obok, ma kawałek prosty na co najmniej 0,8 m, wolne miejsce nad sobą i gdzie do niej podjechać.
// Dzięki temu nowy murek, płotek czy klocek działa od razu, bez wpisu na listę. Cienkie rzeczy (płot, barierka, stojak) mają jedną krawędź pośrodku. scripts/przeglad-krawedzi.mjs pokazuje, co jeszcze zostało.
const REST = { min: 0.18, max: 1.22, short: 0.8, thin: 0.2, step: 0.4 }, NIE = /^(auto|taśma|lada|kebab|schody ruchome|balustrada wiaduktu|głaz|stół|mebel kina|podwórko: wieza|baked: (stolik|krzesło|tablica))/;
const rideable = (s) => !(s.canopy || s.pit || s.off !== undefined || s.stairs || (s.line && !/^basen/.test(s.id)) || s.zywy || NIE.test(s.id)) && (s.id !== 'mebel' || s.typ === PROP.PLANTER || s.typ === PROP.BENCH || (s.typ === PROP.RACK && !stojakZRowerem((s.x0 + s.x1) / 2, (s.z0 + s.z1) / 2)));
function* rest(world, old) {
  // Znane krawędzie w siatce 1 m: punkt co ćwierć metra, żeby nie dodać drugiej w tym samym miejscu.
  const grid = new Map(), key = (x, z) => Math.floor(x) * 100003 + Math.floor(z), out = [];
  for (const e of old) { if (e.kerb) continue; const L = Math.hypot(e.bx - e.ax, e.bz - e.az) || 1, n = Math.ceil(L / 0.25); for (let i = 0; i <= n; i++) { const k = i / n, x = e.ax + (e.bx - e.ax) * k, z = e.az + (e.bz - e.az) * k, c = key(x, z), q = [x, z, at(e, k), (e.bx - e.ax) / L, (e.bz - e.az) / L]; grid.has(c) ? grid.get(c).push(q) : grid.set(c, [q]); } }
  const known = (x, z, y, ux, uz) => { for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const q of grid.get(key(x + i, z + j)) ?? []) if (Math.abs(q[2] - y) < 0.12 && Math.abs(q[3] * ux + q[4] * uz) > 0.9 && (q[0] - x) ** 2 + (q[1] - z) ** 2 < 0.09) return true; return false; };
  const drop = (x, z, y) => { if (!support(world, x, z, y)) return 0; const f = world.floor(x, z, y - 0.1, 0.02), h = y - f; return Number.isFinite(f) && h >= REST.min && h <= REST.max && !world.stairs?.(x, z, f) && !world.hits(x, z, f, 0.2, 1.7, 0, 0.3) ? h : 0; }; // ile w dół do podłogi, 0 = nie ma jak podjechać
  const add = (s, a, b, thin) => {
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < REST.short) return; const ux = (b[0] - a[0]) / L, uz = (b[1] - a[1]) / L, n = Math.max(2, Math.ceil(L / REST.step)), top = (x, z) => (s.ramp ? s.ramp(x, z) : s.y1); let from = -1, hi = 0;
    const end = (to) => { const l = ((to - from) * L) / n; if (from >= 0 && l >= REST.short) { const p = [from, to].map((i) => [a[0] + (ux * L * i) / n, a[1] + (uz * L * i) / n]), [y, y2] = s.ramp ? [from, to].map((i) => { const k = Math.min(0.99, Math.max(0.01, i / n)) * L; return top(a[0] + ux * k, a[1] + uz * k); }) : [s.y1, s.y1]; out.push({ place: s.id, ax: p[0][0], az: p[0][1], bx: p[1][0], bz: p[1][1], y, ...(Math.abs(y2 - y) > 0.01 ? { y2 } : {}), rest: true, rail: thin && s.typ !== PROP.PLANTER, ...(hi > HIGH ? { high: true } : {}) }); } from = -1; hi = 0; };
    for (let i = 0; i <= n; i++) {
      const k = Math.min(0.98, Math.max(0.02, i / n)) * L, x = a[0] + ux * k, z = a[1] + uz * k, y = top(x, z), o = thin ? 0.45 : 0.4, h = known(x, z, y, ux, uz) ? 0 : Math.max(drop(x + uz * o, z - ux * o, y) || drop(x + uz * 0.8, z - ux * 0.8, y), thin ? drop(x - uz * o, z + ux * o, y) || drop(x - uz * 0.8, z + ux * 0.8, y) : 0);
      if (h && !world.hits(x, z, y, 0.16, 1.7, 0, 0.5)) { if (from < 0) from = i; hi = Math.max(hi, h); } else end(i - 1);
    }
    end(n);
  };
  for (const s of world.solids) {
    if (!rideable(s) || s.y1 > 12) continue; if (out.length) { yield* out; out.length = 0; } const r = s.rings[0], side = (i) => Math.hypot(r[(i + 1) % 4][0] - r[i][0], r[(i + 1) % 4][1] - r[i][1]), mid = (p, q) => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
    if (s.line) add(s, r[0], r[1], true); else if (r.length === 4 && Math.min(side(0), side(1)) < REST.thin) side(0) > side(1) ? add(s, mid(r[0], r[3]), mid(r[1], r[2]), true) : add(s, mid(r[1], r[0]), mid(r[2], r[3]), true); else for (const q of s.rings) q.forEach((a, i) => add(s, a, q[(i + 1) % q.length], false));
    yield null; // jedna bryła za nami: kto liczy w tle, może tu oddać wątek
  }
  yield* out;
}

// `later` = tablica na resztę: wtedy krawędzie z rest() nie blokują wczytywania gry, tylko czekają w niej jako generator (session.js dokłada je po trochu).
export function cityEdges(city, world, kerbs = null, later = null) {
  const base = [...Object.values(city.tiles).flatMap((t) => [...readProps(t.props).flatMap((p) => [...propEdges(p), ...planterEdges(p)]), ...readSlabs(t.slabs).flatMap(slabEdges)]), ...(hasZagroda(city.bounds) ? zagrodaEdges() : [])];
  // Krawędź przy ścianie albo pod inną bryłą odpada, bo w ślizgu nie liczymy kolizji.
  const free = (e) => [0.02, 0.25, 0.5, 0.75, 0.98].every((k) => !world.hits(e.ax + (e.bx - e.ax) * k, e.az + (e.bz - e.az) * k, at(e, k), 0.16, 1.7, 0, 0.5));
  const rails = world ? [...(city.porecze ?? []), ...stairRails(city)] : [], steps = world ? [...rails, ...platformEdges(world), ...wallTops(world)] : [], keep = []; cityEdges.dropped = []; // dropped: do zestawienia w grind-test
  for (const e of steps) { const l = clear(world, e).filter((q) => exit(world, q)); if (l.length) keep.push(...l.flatMap(cut)); else cityEdges.dropped.push(e); }
  const walls = [...wallEdges(city).flatMap(cut).filter((e) => !world || free(e)).flatMap((e) => (world && !e.luk ? bezSzwow(world, e) : [e])), ...keep], stopnie = world ? once(stepEdges(city, world, rails).flatMap((e) => clear(world, e)).flatMap(cut).flatMap((e) => (e.y2 === undefined ? bezSzwow(world, e) : [e])), walls) : [];
  const known = [...base.flatMap(cut), ...walls, ...stopnie];
  const more = function* () { for (const e of rest(world, known)) if (!e) yield null; else if (exit(world, e)) yield* cut(e); };
  if (later && world) later.push(more());
  return [...known, ...(world && !later ? [...more()].filter(Boolean) : []), ...(kerbs?.edges().flatMap(cut) ?? [])];
}
