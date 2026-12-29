// Ruch uliczny: auta, autobusy, tramwaje, rowery, hulajnogi i piesi. Sama logika; siatki są w render.js.
import { roadGraph, railGraph, walkGraph, cycleGraph, laneOffset, turn, track, link, at, crosses } from './network.js';
import { onDeck } from '../landmarks/wiadukt.js';
import { pickLine } from './lines.js';
import { fill, hold } from './doors.js'; // drzwi i pasażerowie; tam też opis dla kodu pieszych
import { Ground } from '../people/podloze.js';
import { Walkers } from '../people/walkers.js';
import { PLACES } from '../../config/places.js';
import { Szybkie, FAST_KINDS } from './szybkie.js';
import { AUTA } from '../data/auta.js';
import { TRAM as LOW } from '../data/tramwaj.js';
import { przewroc, krok as krokUpadku, pojazd, naJezdni } from './rower-upadek.js';

const GRID = (71 * Math.PI) / 180, CYCLE = 46;
// Osobowe mają wymiary z gotowych modeli (data/auta.js); base: od przodu auta do tylnej osi.
const PACE = { maluch: [10.5, 1.5], lada: [11.5, 1.7], zuk: [10.5, 1.3], karetka: [12.5, 1.9], suv: [12, 2], offroad: [12, 2], pickup: [12, 2], minivan: [12, 1.9], ducato: [11.5, 1.7], duster: [12, 2] };
export const KINDS = [
  ...Object.entries(AUTA).map(([id, A]) => ({ id, length: A.L, width: A.W, base: +(A.L / 2 - A.wheels[0]).toFixed(2), vmax: PACE[id]?.[0] ?? 12.5, accel: PACE[id]?.[1] ?? 2.2 })),
  { id: 'van', length: 5.42, width: 2.02, base: 4.35, vmax: 11.5, accel: 1.7 }, { id: 'combo', length: 4.44, width: 1.84, base: 3.6, vmax: 12, accel: 1.9 },
  { id: 'bus', length: 18.35, width: 2.55, base: 8.6, vmax: 11, accel: 1.1, big: true, joint: 11.05, axle: 3.85, parts: [10.7, 6.9] }, // przegubowy: przegub i długości członów
  { id: 'solo', length: 12, width: 2.55, base: 8.75, vmax: 11, accel: 1.2, big: true },
];
const AMBULANCE = 4; // które auto z kolei jest karetką: jedna na miasto, więc nie ma jej w MIX ani wśród zaparkowanych (SHAREOF)
const KIND = Object.fromEntries(KINDS.map((k) => [k.id, k])), MIX = 'suv octavia hatchback passat taxi wagon mazda compact suv octavia van passat logan hatchback mazda maluch combo minivan octavia suv milano taxi wagon hatchback passat mercedes mazda suv compact octavia ducato coupe hatchback wagon lada combo passat offroad duster zuk'.split(' '), CABS = new Set(['octavia', 'passat', 'mazda', 'mercedes']);
// Prostokąty zajęte przez pojazd: środek, kąt, długość; autobus ma dwa człony.
export function carBodies(c) {
  const K = c.kind, ca = Math.cos(c.ang), sa = Math.sin(c.ang); if (!K.joint) return [{ x: c.fx - (ca * K.length) / 2, z: c.fz - (sa * K.length) / 2, ang: c.ang, L: K.length, W: K.width }];
  const [a, b] = K.parts, jx = c.fx - ca * K.joint, jz = c.fz - sa * K.joint, t = c.ang2, o = b / 2 + 0.38; return [{ x: c.fx - (ca * a) / 2, z: c.fz - (sa * a) / 2, ang: c.ang, L: a, W: K.width }, { x: jx - Math.cos(t) * o, z: jz - Math.sin(t) * o, ang: t, L: b, W: K.width }];
}
// Składy: `cuts` = miejsca przegubów liczone od czoła, `doors` = układ drzwi z doors.js; `axles` = odległości wózków od czoła wagonu (sztywny wagon na dwóch wózkach zamiast przegubów).
export const TRAM = { width: 2.4 };
const joints = (l) => l.reduce((c, v) => [...c, c.at(-1) + v], [0]);
export const SETS = { rotem: { units: 5, cuts: joints(LOW.len), doors: 'rotem' }, swing: { units: 5, cuts: joints(Array(5).fill(6.3)), doors: 'low' }, old: { units: 2, doors: 'old', pitch: 14.2, len: 13.5, axles: [3.75, 9.75] } };
const SET_OF = ['old', 'rotem', 'swing', 'rotem']; // zgodne z numerami bocznymi w atlasie (vehicle.js)

// 0 zielone, 1 żółte, 2 czerwone. Dwie fazy: ulice wzdłuż i w poprzek siatki miasta.
export function signalState(ang, t) {
  const cls = Math.abs(Math.cos(ang - GRID)) > 0.707 ? 0 : 1, p = (((t + cls * CYCLE / 2) % CYCLE) + CYCLE) % CYCLE;
  return p < 17 ? 0 : p < 20 ? 1 : 2;
}
// Prostokąty jednego auta z policzonym cosinusem i sinusem, wpisane w stałą tablicę: `gap()` pyta o nie tysiące razy na sekundę. Zwraca ich liczbę; liczby jak w carBodies().
const RECT = [0, 1].map(() => ({ x: 0.5, z: 0.5, c: 0.5, s: 0.5, L: 0.5, W: 0.5 }));
function rects(o, add) {
  const K = o.kind, ca = Math.cos(o.ang), sa = Math.sin(o.ang), A = RECT[0], B = RECT[1], a = K.joint ? K.parts[0] : K.length; A.x = o.fx - (ca * a) / 2; A.z = o.fz - (sa * a) / 2; A.c = ca; A.s = sa; A.L = a / 2 + 0.3; A.W = (K.width + add) / 2; if (!K.joint) return 1;
  const b = K.parts[1], jx = o.fx - ca * K.joint, jz = o.fz - sa * K.joint, c = Math.cos(o.ang2), s = Math.sin(o.ang2), l = b / 2 + 0.38; B.x = jx - c * l; B.z = jz - s * l; B.c = c; B.s = s; B.L = b / 2 + 0.3; B.W = A.W; return 2;
}
const inRects = (n, q, m) => { for (let i = 0; i < n; i++) { const b = RECT[i], dx = q.x - b.x, dz = q.z - b.z; if (Math.abs(dx * b.c + dz * b.s) < b.L && Math.abs(dz * b.c - dx * b.s) < b.W + m) return true; } return false; };
// Pola siatki aut: bok 32 m, więc sąsiedzi do 26 m są zawsze w 3 × 3 polach. Co leży poza ±2 km, trafia do pól brzegowych, więc sąsiedztwo dalej się zgadza.
const PLOT = 32, ROW = 128, side = (v) => { const i = Math.floor(v / PLOT) + ROW / 2; return i < 0 ? 0 : i > ROW - 1 ? ROW - 1 : i; }, plot = (x, z) => side(x) * ROW + side(z), byId = (a, b) => a - b;
const CLS = (ang) => (Math.abs(Math.cos(ang - GRID)) > 0.707 ? 0 : 1); // faza zależy tylko od kierunku ulicy, więc sygnalizator pamięta swoją klasę w `cls`
// Które lampy świecą (bity: 1 zielona, 2 żółta, 4 czerwona) u aut i u pieszych idących w tym samym kierunku. Jak w Warszawie: przed zielonym czerwone z żółtym, a pieszym zielone na końcu miga.
export function lampy(cls, t) { const p = (((t + cls * CYCLE / 2) % CYCLE) + CYCLE) % CYCLE; return { auta: p < 17 ? 1 : p < 20 ? 2 : p > CYCLE - 1.2 ? 6 : 4, piesi: p >= 17 ? 4 : p > 13 && Math.floor(p * 2.4) % 2 ? 0 : 1 }; }
lampy.klasa = CLS;
// Ile sekund potrwa jeszcze zielone; 0, gdy już go nie ma.
const greenLeft = (ang, t) => { const cls = CLS(ang); return Math.max(0, 17 - ((((t + cls * CYCLE / 2) % CYCLE) + CYCLE) % CYCLE)); };

// Wszystkie pola pojazdu od razu: dopisywane po kolei zamieniały auto w powolny słownik (V8) i każdy odczyt kosztował kilka razy więcej. Nowe pole dopisz tutaj.
const CAR = { id: 0, kind: null, tint: 0, pace: 0.5, room: 0.5, lag: 0.5, taxi: false, edge: null, lane: 0, s: 0.5, v: 0.5, acc: 0.5, legs: null, from: null, prev: null, away: false, stuck: 0.5, wheel: 0, brake: 0, roll: 0.5, steer: 0.5, pitch: 0.5, dip: 0.5, sway: 0.5, turn: 0, door: 0.5, dwell: 0.5, halt: null, done: null, shift: 0.5, busy: 0, over: 0.5, pax: null,
  fx: 0.5, fz: 0.5, ang: 0.5, ang2: 0.5, rx: 0.5, rz: 0.5, fade: 0.5, board: undefined, debt: 0, y: 0, tilt: 0, yield: -1, na: -1, przed: -1, luz: 0.5 /* na kogo czeka i jak długo nie zważa na cudze nadwozia, patrz zator() */, block: null, look: 0, sight: false };
const TRAMCAR = { id: 0, type: '', set: null, hist: null, edge: null, s: 0.5, door: 0.5, v: 0.5, acc: 0.5, wait: 0.5, done: null, side: 1, busy: 0, over: 0.5, poses: null, pax: null, x: 0.5, z: 0.5, ang: 0.5, board: undefined, spots: null };
export class Traffic {
  constructor(city, { cars = 340, buses = 14, trams = 11, people = 260, bikes = 44, blocked = () => false, wall = () => false, graphs = null } = {}) {
    this.share = { cars: 1 }; this.fleet = { cars, buses }; // share.cars 0…1: jaka część aut osobowych jeździ (opcje graficzne); nadmiar znika poza wzrokiem gracza
    this.rng = 20261; this.time = 0; this.blocked = blocked; this.wall = wall; this.player = { x: 1e6, z: 1e6, y: 0, v: 0 }; this.brzek = null; this.ped = { x: 0, z: 0, X: 1e6, Z: 1e6 }; /* prędkość gracza z jego ruchu */ this.q = {}; this.crossers = []; this.hot = []; this.rail = []; this.phase = [0, 0]; this.X = new Float64Array(cars + buses + FAST_KINDS.length).fill(1e6); this.Z = new Float64Array(cars + buses + FAST_KINDS.length).fill(1e6); this.plots = Array.from({ length: ROW * ROW }, () => []); this.plotOf = new Int32Array(cars + buses + FAST_KINDS.length).fill(-1); this.around = []; this.walk = new Float64Array(256); this.track = new Float64Array(512);
    this.seen = (x, z) => Math.hypot(x - this.player.x, z - this.player.z) < 300; // widok podmienia na prawdziwą widoczność z kamery
    if (!graphs) { const g = Traffic.graphs(city, blocked, wall); while (!graphs) graphs = g.next().value; } Object.assign(this, graphs); // sieć dróg można policzyć wcześniej, w krokach
    this.box = city.bounds;
    this.into = new Map(); for (const e of this.roads) { e.gone = []; if (!this.into.has(e.b)) this.into.set(e.b, []); this.into.get(e.b).push(e); }
    this.sources = this.roads.filter((e) => this.faded(...e.p[0]) === 1 && e.next.length); this.linkCrossings();
    this.mains = this.roads.filter((e) => e.main && e.length > 20 && e.next.length);
    this.railSources = this.rails.filter((e) => this.faded(...e.p[0]) === 1);
    this.cars = []; this.trams = []; this.people = [];
    const long = this.roads.filter((e) => e.length > 14 && e.next.length).flatMap((e) => Array(Math.ceil((e.length * e.lanes) / 60) * (e.main ? 6 : 1)).fill(e)); // więcej aut na długich odcinkach i na czterech głównych ulicach
    for (let i = 0; i < cars + buses; i++) { const c = { ...CAR, id: i, kind: i < buses ? (i % 7 < 3 ? KIND.bus : KIND.solo) : i === buses + AMBULANCE ? KIND.karetka : KIND[MIX[i % MIX.length]], tint: i * 7 + 3, pace: 0.86 + ((i * 7 + 3) % 10) * 0.025, room: 1.7 + this.rand() * 1.1, lag: 0.95 + this.rand() * 0.5 }; c.taxi = CABS.has(c.kind.id) && c.id % 4 === 1; this.cars.push(c); for (let k = 0; k < 20 && !this.putCar(c, long[Math.floor(this.rand() * long.length)], 0.15 + this.rand() * 0.6); k++); }
    const fast = FAST_KINDS.map((kind, i) => { const c = { ...CAR, id: cars + buses + i, kind, tint: i, pace: 1, room: 2, lag: 0.45 }; this.cars.push(c); this.park(c); return c; }); this.sport = new Szybkie(this, fast); // czekają poza światem na swój przejazd
    for (let i = 0; i < trams; i++) { const t = { ...TRAMCAR, id: i, type: SET_OF[i % 4], set: SETS[SET_OF[i % 4]], hist: [] }; this.trams.push(t); this.putTram(t, this.rails.filter((e) => e.length > 30)[0] ? this.pick(this.rails.filter((e) => e.length > 20)) : this.rails[0], this.rand()); }
    this.walkers = new Walkers(this, city, people); this.people = this.walkers.people; // piesi: people/walkers.js
    this.bikes = []; const free = this.lanes.filter((e) => e.length > 6); for (let i = 0; i < (free.length ? bikes : 0); i++) { const b = pojazd({ id: i, scooter: i % 3 === 2, seed: this.rand(), pace: i % 3 === 2 ? 4.6 + this.rand() * 0.9 : 3.9 + this.rand() * 2.4 }); this.bikes.push(b); this.putBike(b, free); } this.kolowe = [...this.bikes]; // do tego hulajnoga scenki 204, którą prowadzi scenki-hulajnoga.js
  }
  static *graphs(city, blocked, wall) {
    const roads = roadGraph(city, wall); yield; const rails = railGraph(city); yield; const walks = walkGraph(city).filter((e) => e.length > 1.5); yield; const lanes = cycleGraph(city, roads, blocked); yield; Ground.of(city); yield; return { roads, rails, walks, lanes };
  }
  lightAt(st, time) { return signalState((st.cls ??= CLS(st.ang)) ? GRID + Math.PI / 2 : GRID, time); }
  light(st) { return this.phase[(st.cls ??= CLS(st.ang))]; } // 0 zielone, 1 żółte, 2 czerwone w bieżącym kroku
  // Położenia aut w zwartych tablicach (indeks = id auta): szukanie sąsiadów przegląda liczby, a nie obiekty.
  note(c) {
    const i = c.id, k = plot(c.fx, c.fz), was = this.plotOf[i]; this.X[i] = c.fx; this.Z[i] = c.fz; if (k === was) return;
    if (was >= 0) { const l = this.plots[was]; l[l.indexOf(i)] = l[l.length - 1]; l.length--; } this.plotOf[i] = k; this.plots[k].push(i);
  }
  // Numery aut z pól wokół punktu, rosnąco: kolejność ma znaczenie dla wyniku.
  closeCars(x, z) {
    const out = this.around, i0 = side(x - PLOT), i1 = side(x + PLOT), j0 = side(z - PLOT), j1 = side(z + PLOT); let n = 0; for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) { const l = this.plots[i * ROW + j]; for (let k = 0; k < l.length; k++) out[n++] = l[k]; }
    out.length = n; return n > 1 ? out.sort(byId) : out;
  }
  rand() { this.rng = (this.rng * 16807) % 2147483647; return this.rng / 2147483647; }
  // Łączy przejścia widziane od strony jezdni (e.zebra) z chodnikami, po których idą piesi, i oznacza przejazdy rowerowe ze światłami.
  linkCrossings() {
    const cells = new Map(), C = 10, k = (x, z) => `${Math.floor(x / C)},${Math.floor(z / C)}`, all = this.roads.flatMap((e) => e.zebra), near = (x, z) => { const o = []; for (const i of [-C, 0, C]) for (const j of [-C, 0, C]) o.push(...(cells.get(k(x + i, z + j)) ?? [])); return o; }; this.zebras = all;
    for (const z of all) { const c = k(z.x, z.z); if (!cells.has(c)) cells.set(c, []); cells.get(c).push(z); }
    for (const e of this.roads) for (const z of e.zebra) z.ang = e.point(z.s).ang;
    for (const w of this.walks) { w.zebra = []; if (!w.crossing) continue; const got = new Set(); for (let s = 0; s <= w.length + 0.49; s += 0.5) { const q = w.point(Math.min(s, w.length)); for (const z of near(q.x, q.z)) if (!got.has(z) && Math.hypot(z.x - q.x, z.z - q.z) < 0.6) { got.add(z); w.zebra.push({ z, s, dir: -Math.sin(z.ang) * Math.cos(q.ang) + Math.cos(z.ang) * Math.sin(q.ang) }); } } w.lit = w.zebra.some((q) => q.z.lit); }
    for (const e of this.lanes) for (const c of e.cross) { const q = e.point((c[0] + c[1]) / 2); c[2] = near(q.x, q.z).some((z) => z.lit && Math.hypot(z.x - q.x, z.z - q.z) < 9); }
  }
  pick(l) { return l[Math.floor(this.rand() * l.length)]; }
  nearEdge([x, z]) { const b = this.box, m = 25; return x < b.minX + m || x > b.maxX - m || z < b.minZ + m || z > b.maxZ - m; }

  // ---------- auta ----------
  putCar(c, e, f = 0) {
    if (!e) return false;
    const lane = c.kind.big ? 0 : Math.floor(this.rand() * e.lanes), s = f * e.length;
    if (e.cars.some((o) => o.lane === lane && Math.abs(o.s - s) < 9 + (o.s > s ? o : c).kind.length)) return false;
    if (e.stops.some((st) => st.s > s - 0.5 && st.s < s + 14)) return false; // tuż przed światłami rozpędzone auto nie zdążyłoby stanąć
    this.leave(c); Object.assign(c, { edge: e, lane, s, v: 6 * this.rand(), acc: 0, legs: [{ e, lane, link: null }], from: null, prev: null, away: false, stuck: 0, na: -1, przed: -1, luz: 0, wheel: 0, brake: 0, roll: 0, steer: 0, pitch: 0, dip: 0, sway: 0, turn: 0, door: 0, dwell: 0, halt: null, done: null, shift: 0, busy: 0, over: 0 }); if (c.kind.big) fill(c, () => this.rand()); this.extend(c);
    const p = this.where(c, 0, {}); c.fx = p.x; c.fz = p.z; c.ang = c.ang2 = Math.atan2(p.uz, p.ux); c.rx = p.x - p.ux * c.kind.base; c.rz = p.z - p.uz * c.kind.base; c.fade = this.faded(p.x - (p.ux * c.kind.length) / 2, p.z - (p.uz * c.kind.length) / 2);
    if (c.kind.big) this.relabel(c); e.cars.push(c); return true;
  }
  // Linia i kierunek zgodne z ulicą; zmienia się tylko tam, gdzie gracz nie patrzy.
  relabel(c) { c.board = pickLine(c.kind.id, c.fx, c.fz, c.ang, this.rand(), c.board); }
  leave(c) { if (c.edge) { const i = c.edge.cars.indexOf(c); if (i >= 0) c.edge.cars.splice(i, 1); } if (c.prev) { c.prev.e.gone.splice(c.prev.e.gone.indexOf(c), 1); c.prev = null; } }
  // Ile z pojazdu już rozpłynęło się za skrajem mapy: 0 widać całe, 1 nic.
  faded(x, z) { const b = this.box, d = Math.max(b.minX - x, x - b.maxX, b.minZ - z, z - b.maxZ); return Math.max(0, Math.min(1, (d - 3) / 27)); }
  choose(e, lane = 0, K = null) {
    if (!e.next.length) return null; if (K?.fast) return this.sport.next(e);
    let sum = 0; const w = e.next.map((n) => { const t = turn(e.headOut, n.headIn), a = Math.abs(t); let k = a > 2.3 ? 0.01 : Math.exp(-a * 1.3) * (n.main ? 5 : n.core ? 0.6 : 1);
      if ((t > 0.5 && lane > 0) || (t < -0.5 && lane < e.lanes - 1)) k *= 0.02; // w prawo z prawego pasa, w lewo z lewego
      if (K?.big && a > 1) k *= 0.25; sum += k; return k; });
    let r = this.rand() * sum; for (let i = 0; i < w.length; i++) if ((r -= w[i]) <= 0) return e.next[i];
    return e.next[0];
  }
  // Trasa na ok. 80 m do przodu: odcinki, pasy i łączniki między nimi.
  extend(c) {
    const L = c.legs; let d = L.reduce((a, l) => a + l.e.length, 0) - c.s;
    while (d < (c.kind.fast ? 170 : 80) && L.length < (c.kind.fast ? 14 : 7)) {
      const l = L.at(-1), n = this.choose(l.e, l.lane, c.kind); if (!n) break; const t = turn(l.e.headOut, n.headIn), off = laneOffset(l.e, l.lane); let lane = 0;
      if (t < -0.5) lane = n.lanes - 1; else if (t <= 0.5) for (let i = 1; i < n.lanes; i++) if (Math.abs(laneOffset(n, i) - off) < Math.abs(laneOffset(n, lane) - off)) lane = i;
      l.link = link(l.e, l.lane, n, lane, this.wall); L.push({ e: n, lane, link: null }); d += n.length;
    }
  }
  // Punkt toru `d` metrów przed zderzakiem.
  where(c, d, out) {
    const L = c.legs; let i = 0, s = c.s + d; while (i < L.length - 1 && s >= L[i].e.length) s -= L[i++].e.length;
    const l = L[i], k = l.link, from = i ? L[i - 1].link : c.from; if (k && s > l.e.length - k.a) return at(k, s - l.e.length + k.a, out); if (from && s < from.b) return at(from, from.a + s, out); return at(track(l.e, l.lane, this.wall), s, out);
  }
  // Wolna droga przed autem: poprzednik, światła, przejścia, skrzyżowania, przeszkody. Zwraca [odstęp, prędkość poprzednika, czy to linia].
  gap(c) {
    const L = c.legs, K = c.kind, F = K.fast ? 2.4 : 1, SEE = K.fast ? 66 : 26, N12 = K.fast ? 36 : 12; let gap = 70 * F, vLead = 0, line = false, base = -c.s, lead = null;
    for (const { e, lane } of L) {
      for (const o of e.cars) { if (o === c || o.lane !== lane || base + o.s <= 0) continue; const d = base + o.s - o.kind.length; if (d < gap) { gap = d; lead = o; } }
      for (const o of e.gone) { if (o === c || o.prev.lane !== lane) continue; const d = base + e.length + o.s - o.kind.length; if (d < gap && d > -4) { gap = d; lead = o; } } // tył auta, które już skręciło
      if ((base += e.length) > 70 * F) break;
    }
    if (lead) vLead = lead.v; const queue = lead && lead.v < 1.5 ? gap - c.room : 1e3; /* gdzie stanie za kolejką */ c.przed = lead && lead.v < 1.5 && gap < 40 ? lead.id : -1;
    const stop = (d, soft) => { d = Math.max(0, d); if (d + (soft ? c.room - 0.4 : 0) < gap) { gap = d + (soft ? c.room - 0.4 : 0); vLead = 0; line = soft; } };
    base = -c.s;
    for (const { e } of L) {
      for (const st of e.stops) { const d = base + st.s - 1; if (d < -1 || d > 60 * F) continue; const q = this.light(st); if (q === 2 || (q === 1 && d > (c.v * c.v) / (K.fast ? 13 : 7))) stop(d, true); }
      for (const z of e.zebra) {
        const d = base + z.s - z.half - 1; if (d < -1 || d > 45 * F) continue;
        if (queue > d + 0.5 && queue < d + 2 * z.half + 1.5 + Math.min(6, K.length)) stop(d, true); // nie staje na pasach
        const off = z.people.length ? laneOffset(e, L.find((l) => l.e === e).lane) : 0, need = (c.v * c.v) / (2 * d + 0.5);
        if (K.fast) { for (const p of z.people) if ((need < 9.5 || (d < 1 && c.v < 4)) && (p.wait ? !z.lit : p.rest + off * p.dir > -2 && p.rest + off * p.dir < 9)) { stop(d, true); break; } continue; } for (const p of z.people) { if (p.wait) { if (need < 2.4 && d > 0.3) stop(d, true); continue; } const r = p.rest + off * p.dir; if (r > -1.4 && r < 4.6 && (need < 5 || r < 2.2)) stop(d, true); }
      }
      if ((base += e.length) > 60 * F) break;
    }
    if (K.big) { c.halt = null; base = -c.s; for (const { e, lane } of L) { const h = lane === 0 && e.halts.find((q) => q !== c.done && base + q.s > -1); if (h) { const d = base + h.s; if (d < 60) { c.halt = { h, d }; stop(d, true); } break; } if ((base += e.length) > 60) break; } } // przystanek
    // Skrzyżowanie: nie wjeżdża, gdy nie ma z niego zjazdu, i przepuszcza tych, których tor przecina jego tor.
    const e = c.edge, k = L[0].link, rest = e.length - c.s, edge = k ? rest - k.a - 0.3 : 99, from = this.into.get(e.b);
    if (k && from.length > 1 && edge < 16 && edge > -0.8) {
      if (queue < rest + Math.min(L[1].e.length * 0.8, k.b + (K.big ? K.length : Math.min(6, K.length)))) stop(edge, true);
      const mine = this.rank(e, k), eta = Math.max(0, edge) / Math.max(1.5, c.v);
      if (this.crossed(c, e, k, from, mine, eta, L[1].e)) stop(edge, true);
    }
    // Gracz na pomoście albo na rampie: liczy się wysokość jezdni w badanym punkcie toru, a nie auta, bo 20 m dalej bywa o 2 m wyżej. Kto stoi pod wiaduktem, nikogo nie zatrzymuje.
    const me = this.player; if ((c.y > 1 || me.y >= 2.5) && Math.abs(me.x - c.fx) < 26 && Math.abs(me.z - c.fz) < 26) for (let j = 0, q = this.q; j < 12; j++) {
      const d = j * 1.8; if (d > gap) break; this.where(c, d, q); const dx = me.x - q.x, dz = me.z - q.z;
      if (Math.abs(dx * q.uz - dz * q.ux) < K.width / 2 + 0.55 && Math.abs(dx * q.ux + dz * q.uz) < 0.95 && this.level(me.y, q.x, q.z, Math.atan2(q.uz, q.ux))) { stop(d - 1.9); break; }
    }
    if (c.y > 2) return [gap, vLead, line]; // na wiadukcie nie widać ruchu dołem
    // Nadwozie innego auta na torze: ogon kolejki na skrzyżowaniu, ktoś wciskający się na pas. Z dwóch wzajemnie blokujących się aut jedno jedzie dalej.
    // Liczone co trzeci krok; `block` pamięta miejsce zatrzymania na odcinku.
    if ((c.id + this.tick) % 3 === 0) { c.yield = -1; c.block = null; const ca = Math.cos(c.ang), sa = Math.sin(c.ang), far = Math.min(gap, 3 + (c.v * c.v) / (K.fast ? 11 : 5) + (K.fast ? c.v * 0.3 : 0)), wide = K.fast ? 90 : 26; let best = far; if ((c.stuck < 8 || K.fast) && !(c.luz > 0) && far > 1) for (let n = 0, N = K.fast ? this.sport.all : this.closeCars(c.fx, c.fz), X = this.X, Z = this.Z, x = c.fx, z = c.fz; n < N.length; n++) {
      const i = N[n]; if (Math.abs(X[i] - x) > wide || Math.abs(Z[i] - z) > wide) continue; const o = this.cars[i];
      if (o === c || o.away || (o.yield === c.id && !K.fast) || Math.abs((o.y || 0) - (c.y || 0)) > 2 || o === lead) continue;
      const ux = o.fx - c.fx, uz = o.fz - c.fz; if (ux * ca + uz * sa < -2 && !o.kind.joint || ux * ux + uz * uz > (far + o.kind.length + 2) ** 2) continue;
      const B = rects(o, K.width), q = this.q; if (inRects(B, this.where(c, 0, q), -0.1)) continue; for (let d = 1; d < best; d += 1.4) if (inRects(B, this.where(c, d, q), 0.1)) { best = d; c.yield = o.id; c.block = { e: c.edge, s: c.s + d - 1.2 }; break; }
    } if (c.stuck < 8 || c.luz > 0) c.na = c.yield; }
    if (c.block?.e === c.edge) stop(c.block.s - c.s);
    // Ruchome przeszkody na torze jazdy, liczone po łuku, a nie na wprost.
    const P = this.player, hot = this.hot, rail = this.rail, R = this.track, W = this.walk; let nr = 0; hot.length = rail.length = 0; for (let i = 0, n = this.crossers.length, x = c.fx, z = c.fz; i < n; i++) if (Math.abs(W[2 * i] - x) < SEE && Math.abs(W[2 * i + 1] - z) < SEE) hot.push(this.crossers[i]); if (K.fast) for (const p of this.people) if (p.live && !(p.y < -1.5) && !p.edge?.crossing && p.trip?.state !== 'inside' && Math.abs(p.x - c.fx) < SEE && Math.abs(p.z - c.fz) < SEE) hot.push(p); /* przy tej prędkości także ci, którzy schodzą z chodnika poza pasami */ for (const t of this.trams) if (Math.abs(t.x - c.fx) < 70 * F && Math.abs(t.z - c.fz) < 70 * F) rail.push(t); if (P.y < 2.5 && Math.abs(P.x - c.fx) < SEE && Math.abs(P.z - c.fz) < SEE) hot.push(P);
    if (rail.length && !(c.y > 1)) for (const t of rail) for (let i = 0; i < t.poses.length; i++) { const s = t.poses[i], H = s.L / 2 + 0.25; R[nr] = s.x; R[nr + 1] = s.z; R[nr + 2] = Math.cos(s.ang); R[nr + 3] = Math.sin(s.ang); R[nr + 4] = -H; R[nr + 5] = H + (i ? 0 : t.v * 2.4); nr += 6; }
    if ((hot.length || rail.length) && !(c.y > 1)) for (let j = 0, // na wiadukcie nie obchodzi go to, co pod spodem
      q = this.q; j < N12; j++) {
      const d = j * 1.8; if (d > gap) break; this.where(c, d, q); const m = K.width / 2 + 0.55;
      let hit = false; for (let i = 0; i < hot.length && !hit; i++) { const p = hot[i], dx = p.x - q.x, dz = p.z - q.z; hit = Math.abs(dx * q.uz - dz * q.ux) < m && Math.abs(dx * q.ux + dz * q.uz) < 0.95; } if (hit) { stop(d - 1.9); break; }
      for (let i = 0; i < nr && !hit; i += 6) { const dx = q.x - R[i], dz = q.z - R[i + 1], u = dx * R[i + 2] + dz * R[i + 3]; hit = Math.abs(dz * R[i + 2] - dx * R[i + 3]) < 2.35 && u > R[i + 4] && u < R[i + 5]; } if (hit) { if (j > 1) stop(d - 2.6); else if (!j && c.v < 0.5) stop(0); break; }
    }
    return [gap, vLead, line];
  }
  // Czy ktoś na wysokości `y` stoi na jezdni biegnącej przez (x, z) w kierunku `ang`, a nie pod wiaduktem albo nad ulicą.
  level(y, x, z, ang) { return Math.abs(y - (onDeck(x, z, ang)?.y ?? 0)) < 2.5; }
  // Czy na skrzyżowaniu jest albo zaraz będzie ktoś, kogo tor przecina łącznik `k` i kto ma pierwszeństwo.
  crossed(c, e, k, from, mine, eta, into) {
    for (const f of from) {
      if (f === e) continue;
      for (const o of f.cars) { const q = o.legs[0].link; if (!q || o.stuck > 1.5) continue; const d = f.length - o.s - q.a; if (d > (o.kind.fast ? 110 : 30) || !crosses(k, q)) continue; if (d <= 0) return true; if (this.held(o, f)) continue; const t = d / Math.max(1.5, o.v); if (!(t < 3)) continue; const r = this.rank(f, q); if (r > mine || (r === mine && (t < eta || (t === eta && o.id < c.id)))) return true; }
      for (const o of f.gone) if (o.stuck < 1.5 && o.from && o.s < o.from.b + 2 && o.edge !== into && crosses(k, o.from)) return true;
    }
    return false;
  }
  // Pierwszeństwo: główna ulica przed boczną, jadący prosto przed skręcającym w lewo.
  rank(e, k) { return (e.main ? 2 : 0) + (e.stops.length ? 2 : 0) + (k.bend < 0.5 ? 1 : 0); }
  // Zator w kółko: auto czeka na nadwozie kogoś, kto przez następnych czeka na nie. Żadne samo nie ruszy, więc jedno przez chwilę (`luz`) nie zważa na cudze nadwozia i przejeżdża; reszta rusza za nim.
  zator(c) {
    for (let o = this.cars[c.na], i = 0; i < 24; i++) { if (o === c) return true; if (!o || o.away || o.luz > 0 || o.v > 0.5 || o.dwell > 0 || this.held(o, o.edge)) return false; o = this.cars[o.na >= 0 ? o.na : o.przed]; }
    return false;
  }
  // Czerwone światło przed autem na tym samym odcinku.
  held(o, e) { for (const st of e.stops) if (st.s > o.s && this.light(st) !== 0) return true; return false; }
  stepCar(c, dt) { // c.kind.fast: auto z szybkie.js, patrzy dalej i mocniej hamuje
    if ((c.id + this.tick) % 40 === 0) { const extra = this.spare(c); if (c.away) { if (!extra) this.retire(c); } else if (extra && !c.kind.fast && !this.watched(c)) this.park(c); } if (c.away) return;
    const K = c.kind, L = c.legs, FAR = K.fast ? 110 : 45, soft = K.fast ? 5 : 1.5; let v0 = K.vmax * c.pace, base = -c.s;
    if (c.dwell > 0) { // na przystanku: przyklęka, otwiera drzwi, zamyka je i rusza z lewym kierunkowskazem
      c.dwell = hold(c, c.dwell, dt); const open = c.dwell > 2; c.door = Math.max(0, Math.min(1, c.door + (open ? dt : -dt) / 1.2)); c.sway += ((open ? 0.032 : 0) - c.sway) * Math.min(1, dt * 2.5); c.pitch *= 1 - Math.min(1, dt * 4); c.v = c.acc = c.dip = 0; c.brake = 1; c.turn = open ? 0 : 2; c.stuck = 1.6; if (c.dwell <= 0) c.door = 0; return;
    }
    for (let i = 0; i < L.length && base < FAR; i++) { // zwalnia przed łukiem tak, żeby wjechać w niego z dobrą prędkością
      const l = L[i], k = l.link, from = i ? L[i - 1].link : c.from, lat = K.big ? 0.8 : K.fast ? 1.3 : 1, look = (T, o) => { for (let n = 0, S = T.slow; n < S.length; n++) { const s = S[n][0], v = S[n][1], d = o + s; if (d > -0.5 && d < FAR) v0 = Math.min(v0, Math.sqrt(v * v * lat * lat + 2 * soft * Math.max(0, d - 0.5))); } };
      if (!i && from && c.s < from.b) look(from, base - from.a); if (!l.track) l.track = track(l.e, l.lane, this.wall); for (let n = 0, S = l.track.slow; n < S.length; n++) { const s = S[n][0], v = S[n][1], d = base + s; if (d > -0.5 && d < FAR && s > (from?.b ?? 0) && s < l.e.length - (k?.a ?? 0)) v0 = Math.min(v0, Math.sqrt(v * v * lat * lat + 2 * soft * Math.max(0, d - 0.5))); }
      base += l.e.length; if (k) look(k, base - k.a);
    }
    if (K.fast) { this.sport.overtake(c, dt); if (Math.abs(c.shift - this.sport.lean(c.edge, c.lane)) > 1) v0 = Math.min(v0, c.v + 1); } // nie przyspiesza, dopóki nie minie boku poprzednika
    const [gap, vl, line] = this.gap(c), room = c.room, want = room + Math.max(0, c.v * (line ? 0.75 : c.lag) + (c.v * (c.v - vl)) / (2 * (K.fast ? 6.5 : Math.sqrt(K.accel * 2.2)))), g = Math.max(0.2, gap);
    let a = K.accel * (1 - Math.min(2.4, (c.v / Math.max(0.5, v0)) ** 4) - (want / g) ** 2); a = Math.max(K.fast ? -10 : -7.5, Math.min(K.accel, a)); if (gap < 0.5) a = -7.5; else if (c.v < 0.4 && gap < room + 0.6) a = Math.min(a, -0.8); // stoi, dopóki poprzednik naprawdę nie ruszy
    // Pedał nie skacze: ruszanie i puszczanie hamulca łagodne, ostre hamowanie tylko w potrzebie.
    if (K.fast) a = Math.min(a, this.sport.guard(c));
    const da = a - c.acc; c.acc += Math.max(-(a < -4 ? 45 : 7) * dt, Math.min((c.acc < 0 ? 9 : K.fast ? 14 : 2.6) * dt, da)); if (c.v <= 0 && c.acc < 0) c.acc = 0;
    c.v = Math.max(0, c.v + c.acc * dt); c.brake = c.acc < -0.5 || c.v < 0.15 ? 1 : 0; c.stuck = c.v < 0.3 ? c.stuck + dt : 0; if (c.luz > 0) c.luz -= dt; else if (c.stuck > 8 && c.na >= 0 && !K.fast && (c.id + this.tick) % 10 === 0 && this.zator(c)) c.luz = 4;
    const q = this.where(c, 0, this.q); c.s += (c.v * dt) / q.stretch;
    if (c.prev && c.s > K.length) { c.prev.e.gone.splice(c.prev.e.gone.indexOf(c), 1); c.prev = null; }
    while (c.s >= c.edge.length) {
      if (L.length < 2) { this.retire(c, true); return; }
      const old = L.shift(), n = L[0]; this.leave(c); c.s -= old.e.length; c.edge = n.e; c.lane = n.lane; c.from = old.link; n.e.cars.push(c); if (c.s < K.length) { c.prev = { e: old.e, lane: old.lane }; old.e.gone.push(c); } if (K.big && !this.watched(c)) this.relabel(c);
    }
    if (c.halt && c.v < 0.35 && c.halt.d < 1.6) { c.done = c.halt.h; c.over = 0; c.dwell = 8 + this.rand() * 6; } this.signal(c);
    this.extend(c); this.where(c, 0, q);
    // Przód jedzie po torze, tylna oś ciągnie się za nim, więc nadwozie skręca jak prawdziwe.
    if (K.big) c.shift += Math.max(-0.05 * c.v * dt, Math.min(0.05 * c.v * dt, (c.halt && c.halt.d < 24 ? c.halt.h.pull : 0) - c.shift)); // dociąga do krawężnika
    if (K.fast) this.sport.settle(c, dt);
    c.fx = q.x - q.uz * c.shift; c.fz = q.z + q.ux * c.shift; const dx = c.fx - c.rx, dz = c.fz - c.rz, D = Math.hypot(dx, dz) || 1; c.rx = c.fx - (dx / D) * K.base; c.rz = c.fz - (dz / D) * K.base; const was = c.ang; c.ang = Math.atan2(dz, dx); c.roll = (c.roll + (c.v * dt) / 0.32) % 6283.1853;
    if (c.v > 0.2) c.steer += (Math.max(-0.55, Math.min(0.55, Math.atan((turn(was, c.ang) / (c.v * dt)) * K.base * 0.8))) - c.steer) * Math.min(1, dt * 6);
    // Nadwozie na zawieszeniu: nurkuje przy hamowaniu, przysiada przy ruszaniu, w zakręcie kładzie się na zewnątrz.
    { const lat = (c.v * turn(was, c.ang)) / dt, soft = K.big ? 0.0035 : 0.006; c.dip += ((Math.max(-6, Math.min(3, c.acc)) * soft - c.pitch) * 70 - c.dip * 9) * dt; c.pitch += c.dip * dt; c.sway += (Math.max(-0.03, Math.min(0.03, -lat * 0.0075)) - c.sway) * Math.min(1, dt * 5); }
    if (K.joint) { const mx = Math.cos(was) * c.v * dt, mz = Math.sin(was) * c.v * dt; c.ang2 += (-Math.sin(c.ang2) * mx + Math.cos(c.ang2) * mz) / K.axle; if (!Number.isFinite(c.ang2)) c.ang2 = c.ang; const bend = turn(c.ang2, c.ang); if (Math.abs(bend) > 0.85) c.ang2 = c.ang - Math.sign(bend) * 0.85; }
    c.fade = this.faded(c.fx - (Math.cos(c.ang) * K.length) / 2, c.fz - (Math.sin(c.ang) * K.length) / 2);
    const up = onDeck(c.fx - Math.cos(c.ang) * K.length * 0.5, c.fz - Math.sin(c.ang) * K.length * 0.5, c.ang); c.y = up ? up.y : 0; c.tilt = up ? up.tilt : 0; // wiadukt
    if (c.stuck > 70 && !this.watched(c)) this.retire(c);
  }
  // Kierunkowskaz: 1 w prawo, 2 w lewo. Włącza się ok. 35 m przed skrętem albo przystankiem; co trzynasty kierowca zapomina.
  signal(c) {
    const way = (k) => (k && Math.abs(k.way) > 0.5 ? (k.way > 0 ? 1 : 2) : 0); c.turn = 0; if (c.id % 13 === 5 && !c.kind.big) return; if (c.halt && c.halt.d < 30) { c.turn = 1; return; } if (c.from && c.s < c.from.b && (c.turn = way(c.from))) return;
    let d = -c.s; for (const l of c.legs) { if ((d += l.e.length) > 38) return; if ((c.turn = way(l.link))) return; }
  }
  spare(c) { return c.id >= this.fleet.buses && c.id - this.fleet.buses >= this.fleet.cars * this.share.cars; }
  // Auto czeka poza światem: nie zajmuje pasa, kolejki ani skrzyżowania.
  park(c) { this.leave(c); Object.assign(c, { away: true, edge: null, legs: [], fx: 1e6, fz: 1e6 + c.id * 50, v: 0, acc: 0, brake: 0, stuck: 0, fade: 1, busy: 0, dwell: 0, door: 0 }); }
  watched(c) { const L = c.kind.length; return [0, L / 2, L].some((d) => this.seen(c.fx - Math.cos(c.ang) * d, c.fz - Math.sin(c.ang) * d)); }
  // Auto po wyjeździe z mapy wraca przeważnie na jedną z czterech głównych ulic, ale tylko tam, gdzie gracz go nie zobaczy (`seen`);
  // inaczej wyłania się za skrajem mapy. Gdy nigdzie nie ma miejsca, czeka poza światem.
  retire(c, must = false) {
    if (c.kind.fast) return this.park(c); // koniec trasy to koniec przejazdu, a nie nowe miejsce
    if (must && this.spare(c)) { this.park(c); return; }
    const spot = (e, f) => { const l = c.kind.length; for (const o of [0, -e.w / 2, e.w / 2]) { const q = e.point(e.length * f, o); if (this.seen(q.x, q.z) || this.seen(q.x - Math.cos(q.ang) * l, q.z - Math.sin(q.ang) * l)) return false; } return true; }; // oś i obie krawędzie, bo pas leży z boku osi
    if (this.rand() < 0.6) for (let i = 0; i < 6; i++) { const e = this.pick(this.mains), q = e.point(e.length * 0.3); if (Math.hypot(q.x - this.player.x, q.z - this.player.z) > 90 && spot(e, 0.3) && this.putCar(c, e, 0.3)) return; }
    for (let i = 0; i < 8; i++) { const e = this.pick(this.sources); if (this.putCar(c, e, 1 / e.length)) return; }
    if (must || c.away) this.park(c);
  }

  // ---------- tramwaje ----------
  putTram(t, e, f = 0) {
    Object.assign(t, { edge: e, s: f * e.length, door: 0, v: 5, acc: 0, wait: 0, done: null, side: 1, busy: 0, over: 0, hist: [], poses: [] }); fill(t, () => this.rand());
    const p = e.point(t.s); for (let i = 0; i < 80; i++) t.hist.push([p.x - Math.cos(p.ang) * (80 - i) * 0.5, p.z - Math.sin(p.ang) * (80 - i) * 0.5]); // ogon: prosto za czołem
    t.x = p.x; t.z = p.z; t.board = pickLine('tram', p.x, p.z, p.ang, this.rand()); this.poseTram(t);
  }
  nextRail(e) { return e.next.length ? e.next.reduce((b, n) => (Math.abs(turn(e.headOut, n.headIn)) < Math.abs(turn(e.headOut, b.headIn)) ? n : b)) : null; }
  stepTram(t, dt) {
    let lim = 11, e = t.edge, base = -t.s; const slow = (d, a = 1) => { lim = Math.min(lim, Math.sqrt(2 * a * Math.max(0, d))); };
    if (t.wait > 0) { t.wait = hold(t, t.wait, dt); t.door = t.wait > 0 ? Math.max(0, Math.min(1, t.door + (t.wait > 2 ? dt : -dt) / 1.3)) : 0; t.v = t.acc = 0; this.poseTram(t); return; }
    for (let k = 0; k < 5 && e && base < 70; k++) { // przystanki, światła i zakręty na kolejnych odcinkach
      for (const st of e.stops) { const d = base + st.s; if (d < -0.5 || t.done === st) continue; slow(d); if (d < 0.05) { t.wait = 9 + this.rand() * 5; t.over = 0; t.side = st.side; t.done = st; t.v = t.acc = 0; return; } }
      for (const l of e.lights) { const d = base + l.s - 1.5; if (d < -0.5) continue; const q = this.light(l); if (q === 2 || (q === 1 && d > (t.v * t.v) / 2.6)) slow(d); }
      base += e.length; const n = this.nextRail(e); if (n && Math.abs(turn(e.headOut, n.headIn)) > 0.3) lim = Math.min(lim, Math.sqrt(16 + 2 * Math.max(0, base))); e = n;
    }
    const ca = Math.cos(t.ang), sa = Math.sin(t.ang), block = (x, z, back = 0, side = 2) => { const dx = x - t.x, dz = z - t.z, u = dx * ca + dz * sa - back, v = Math.abs(-dx * sa + dz * ca); if (u > -1 && u < 45 && v < side) slow(u - 3, 1.6); };
    if (this.player.y < 2.5) block(this.player.x, this.player.z);
    for (const o of this.trams) if (o !== t && Math.abs(o.x - t.x) < 90 && Math.abs(o.z - t.z) < 90) for (const q of o.poses) block(q.x, q.z, q.L / 2 + 0.85);
    for (const p of this.crossers) if (Math.abs(p.x - t.x) < 45 && Math.abs(p.z - t.z) < 45) block(p.x, p.z, 0, 1.7);
    for (let i = 0; i < this.X.length; i++) { if (Math.abs(this.X[i] - t.x) >= 50 || Math.abs(this.Z[i] - t.z) >= 50) continue; const c = this.cars[i]; if (!(c.v < 3) || c.y > 1) continue; const l = c.kind.length; for (const d of c.kind.big ? [0, l / 5, l * 0.4, l * 0.6, l * 0.8, l] : [0, l / 2, l]) block(c.fx - Math.cos(c.ang) * d, c.fz - Math.sin(c.ang) * d, 0, 1.75); }
    const a = lim < t.v ? Math.max(-2.6, (lim - t.v) / dt) : Math.min(0.9, (lim - t.v) / dt); t.acc += Math.max(-4 * dt, Math.min(0.8 * dt, a - t.acc)); if (lim < t.v) t.acc = Math.min(t.acc, a);
    t.v = Math.max(0, t.v + t.acc * dt); if (lim < 0.05 && t.v < 0.4) t.v = 0; t.s += t.v * dt;
    while (t.s >= t.edge.length) { const n = this.nextRail(t.edge); if (!n) { const src = this.railSources.filter((r) => !this.trams.some((o) => o !== t && Math.hypot(o.x - r.p[0][0], o.z - r.p[0][1]) < 60)); this.putTram(t, this.pick(src.length ? src : this.railSources), 0); return; } t.s -= t.edge.length; t.edge = n; if (!t.poses.some((q) => this.seen(q.x, q.z))) { const q = n.point(Math.min(t.s, n.length)); t.board = pickLine('tram', q.x, q.z, q.ang, this.rand(), t.board); } }
    this.poseTram(t);
  }
  poseTram(t) {
    const p = t.edge.point(t.s), h = t.hist, l = h.at(-1); t.x = p.x; t.z = p.z;
    const d = Math.hypot(p.x - l[0], p.z - l[1]); if (d >= 0.5) { h.push([p.x, p.z]); if (h.length > 90) h.shift(); }
    // Człony rozstawione wzdłuż przebytej drogi.
    const at = (dist) => { let a = [p.x, p.z], left = dist; for (let i = h.length - 1; i >= 0; i--) { const b = h[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L >= left && L > 0) return [a[0] + ((b[0] - a[0]) * left) / L, a[1] + ((b[1] - a[1]) * left) / L]; left -= L; a = b; } return a; };
    const K = t.set, add = (a, b, L) => { const x = (a[0] + b[0]) / 2, z = (a[1] + b[1]) / 2; t.poses.push({ x, z, L, fade: this.faded(x, z), ang: Math.atan2(a[1] - b[1], a[0] - b[0]) }); }; t.poses = [];
    if (K.axles) for (let i = 0; i < K.units; i++) add(at(i * K.pitch + K.axles[0]), at(i * K.pitch + K.axles[1]), K.len);
    else { let a = at(0); for (let i = 0; i < K.units; i++) { const b = at(K.cuts[i + 1]); add(a, b, K.cuts[i + 1] - K.cuts[i]); a = b; } }
    t.spots = t.poses.flatMap((q) => (q.L > 8 ? [-0.3, 0.3] : [0]).map((k) => ({ x: q.x + Math.cos(q.ang) * q.L * k, z: q.z + Math.sin(q.ang) * q.L * k }))); // punkty co ok. 6 m, dla omijających tramwaj
    t.ang = t.poses[0].ang;
  }

  // ---------- piesi ----------
  // Czy można wejść na przejście `w`: na światłach zielone musi jeszcze potrwać, bez świateł nie może nadjeżdżać auto ani tramwaj.
  greenFor(w) { return greenLeft((w.mid ??= w.point(w.length / 2).ang), this.time); }
  mayCross(p, w) {
    if (w.lit) { const left = this.greenFor(w); if (left <= 0) return false; let run = w.length; for (let e = w, k = 0; k < 4 && (e = e.next.find((n) => n.crossing && Math.abs(turn(e.headOut, n.headIn)) < 0.6)); k++) run += e.length; if (left < Math.min(16, run / p.pace - 3)) return false; } // zdąży zejść, zanim ruszą auta (6 s po zielonym)
    const q = w.point(Math.min(3, w.length)), comes = (x, z, ang, v, far, side) => { const dx = q.x - x, dz = q.z - z; if (Math.abs(dx) > far + side || Math.abs(dz) > far + side) return false; const u = dx * Math.cos(ang) + dz * Math.sin(ang); return v > 1.6 && u > 0 && u < far && Math.abs(dz * Math.cos(ang) - dx * Math.sin(ang)) < side; };
    return !(this.cars.some((c) => !(c.y > 1) && comes(c.fx, c.fz, c.ang, c.v, 3 + c.v * 2.6, 5)) || this.trams.some((t) => comes(t.x, t.z, t.ang, t.v, 6 + t.v * 4, 5)));
  }

  // ---------- rowery i hulajnogi ----------
  // Nowe miejsce na drodze rowerowej: na starcie gdziekolwiek, potem poza zasięgiem wzroku gracza.
  putBike(b, list = this.lanes) {
    for (let k = 0; k < 14; k++) { const e = this.pick(list), s = this.rand() * e.length, q = e.point(s, e.off), d = Math.hypot(q.x - this.player.x, q.z - this.player.z); if (e.length < 4 || (k < 9 && !e.core && this.rand() < 0.75) || (this.tick && (d < 60 || (d > 420 && k < 8) || (d < 420 && this.seen(q.x, q.z)))) || this.bez?.(q.x, q.z) || e.cross.some(([a, z]) => s > a - 3 && s < z + 1) || this.bikes.some((o) => o !== b && Math.hypot(o.x - q.x, o.z - q.z) < 4)) continue; Object.assign(b, { edge: e, s, x: q.x, z: q.z, ang: q.ang, v: b.pace * 0.7, off: e.off, roll: 0, crank: this.rand() * 6, stuck: 0, onRoad: false, luz: false, next: this.nextLane(e) }); return true; }
    return false;
  }
  nextLane(e) { const o = e.next.filter((n) => Math.abs(turn(e.headOut, n.headIn)) < 2.2); return o.length ? o.reduce((a, n) => (this.rand() * Math.exp(-Math.abs(turn(e.headOut, n.headIn)) * 1.5) > this.rand() * Math.exp(-Math.abs(turn(e.headOut, a.headIn)) * 1.5) ? n : a)) : null; }
  stepBike(b, dt) {
    const e = b.edge; if (!e) return; let lim = b.pace; const rest = e.length - b.s, stop = (d) => { lim = Math.min(lim, Math.sqrt(2 * 1.7 * Math.max(0, d))); };
    const look = b.s + 2.5 < e.length ? e.point(b.s + 2.5).ang : (b.next?.headIn ?? e.headOut), bend = Math.abs(turn(b.ang, look)); lim = Math.min(lim, bend > 0.2 ? Math.max(1.8, 5 - bend * 3.5) : 99);
    if (!b.next && rest < 5) lim = Math.min(lim, 1.6 + rest * 0.6);
    // Przed jezdnią: przepuszcza auto albo tramwaj, które dojeżdża do przejazdu.
    const cross = [e.cross.find((c) => c[0] > b.s - 0.2), b.next?.cross[0] && [b.next.cross[0][0] + e.length, 0, b.next.cross[0][2]]].find(Boolean); b.onRoad = e.cross.some((c) => b.s > c[0] - 0.4 && b.s < c[1] + 0.6);
    if (cross && cross[2] && !b.onRoad && cross[0] - b.s < 12 && greenLeft(cross[0] < e.length ? e.point(cross[0]).ang : b.next.headIn, this.time) < 3) stop(cross[0] - b.s - 0.9);
    if (cross && !b.onRoad && cross[0] - b.s < 9) { const d = cross[0] - b.s, q = d < rest ? e.point(cross[0] + 1.5 < e.length ? cross[0] + 1.5 : e.length) : b.next.point(Math.min(b.next.length, d - rest + 1.5)); for (let i = 0; i < this.X.length; i++) { const dx = q.x - this.X[i], dz = q.z - this.Z[i]; if (Math.abs(dx) > 40 || Math.abs(dz) > 40) continue; const c = this.cars[i], u = dx * Math.cos(c.ang) + dz * Math.sin(c.ang); if (u > -c.kind.length && u < 5 + c.v * 2.6 && Math.abs(dz * Math.cos(c.ang) - dx * Math.sin(c.ang)) < 3.5 && (c.v > 0.8 || u < 1.5)) { stop(d - 0.9); break; } } }
    const ca = Math.cos(b.ang), sa = Math.sin(b.ang), ahead = (x, z, side, room) => { const dx = x - b.x, dz = z - b.z, u = dx * ca + dz * sa; if (u > 0.3 && u < 12 && Math.abs(dz * ca - dx * sa) < side) stop(u - room); };
    if (this.player.y < 2) ahead(this.player.x, this.player.z, 0.8, 1.7); for (const o of this.kolowe) if (o !== b) { if (o.upadek) { for (const q of o.upadek.kola) ahead(q.x, q.z, 0.95, 2.3); ahead(o.kto.x, o.kto.z, 0.9, 1.9); } else if (Math.abs(turn(o.ang ?? 0, b.ang)) < 1.2) ahead(o.x, o.z, 0.5, 2.3); }
    for (const t of this.trams) if (Math.abs(t.x - b.x) < 45 && Math.abs(t.z - b.z) < 45) for (const q of t.spots) ahead(q.x, q.z, 3.6, 5);
    const vWas = b.v; b.v = Math.max(0, Math.min(Math.max(lim, b.v - 3.2 * dt), b.v + (b.scooter ? 1.3 : 0.9) * dt)); b.s += b.v * dt; b.stuck = b.v < 0.2 ? b.stuck + dt : 0; b.roll = (b.roll + (b.v * dt) / (b.scooter ? 0.113 : 0.345)) % 6283.1853; 
    if (b.v > 0.4) { if (b.v >= vWas) b.crank = (b.crank + b.v * dt * 1.25) % 6.2831853; } else b.crank += Math.max(-2.5 * dt, Math.min(2.5 * dt, turn(b.crank, 0))); // hamując, nie pedałuje; na postoju pedał wraca do przodu
    if (b.s >= e.length) { const n = b.next ?? (this.seen(b.x, b.z) ? e.twin : null); if (!n) { if (!this.putBike(b)) { b.s = e.length - 0.01; b.v = 0; } return; } b.s = Math.min(b.s - e.length, n.length * 0.9); b.edge = n; b.next = this.nextLane(n); }
    if (b.stuck > 45 && !this.seen(b.x, b.z)) this.putBike(b);
    // Zmiana odcinka i zawracanie: rower dogania punkt na drodze, więc skręca płynnie.
    const luz = b.luz ? 0.4 * b.v * dt : 1e9; b.off += Math.max(-luz, Math.min(luz, (b.edge.off - b.off) * Math.min(1, dt * 3))); const q = b.edge.point(b.s, b.off), od = Math.hypot(q.x - b.x, q.z - b.z), k = Math.min(1 - Math.exp(-dt * 7), b.luz && od > 0 ? ((b.v * 1.35 + 0.1) * dt) / od : 1); if (b.luz && od < 0.9 && Math.abs(b.edge.off - b.off) < 0.03) b.luz = false; const nx = b.x + (q.x - b.x) * k, nz = b.z + (q.z - b.z) * k, mx = nx - b.x, mz = nz - b.z; b.x = nx; b.z = nz; const da = Math.hypot(mx, mz) > 0.2 * dt ? turn(b.ang, Math.atan2(mz, mx)) : 0; const spin = da * Math.min(1, dt * 6); b.ang += spin; b.lean = (b.lean || 0) + (Math.max(-0.3, Math.min(0.3, Math.atan((b.v * spin) / Math.max(dt, 1e-3) / 9.81))) - (b.lean || 0)) * Math.min(1, dt * 4); b.steer = (b.steer || 0) + (Math.max(-0.5, Math.min(0.5, da * 1.2)) - (b.steer || 0)) * Math.min(1, dt * 5);
  }

  update(dt, player) {
    if (player) this.player = player; for (const c of this.cars) this.note(c);
    if (dt > 0) { const g = this.ped, P = this.player, vx = (P.x - g.X) / dt, vz = (P.z - g.Z) / dt; if (Math.hypot(vx, vz) < 25) { g.x += (vx - g.x) * 0.5; g.z += (vz - g.z) * 0.5; } else g.x = g.z = 0; g.X = P.x; g.Z = P.z; }
    this.tick = (this.tick || 0) + 1;
    const n = Math.max(1, Math.ceil(dt / 0.05)); 
    for (const z of this.zebras) if (z.people.length) z.people.length = 0;
    for (const p of this.people) if (p.live && p.edge && p.trip?.state !== 'inside') { const w = p.edge.crossing ? p.edge : p.hold && !p.next?.lit ? p.next : null; if (w?.zebra) for (const q of w.zebra) q.z.people.push({ wait: w !== p.edge, rest: q.s - p.s, dir: q.dir }); }
    for (let i = 0; i < n; i++) {
      const h = dt / n; this.time += h; this.phase[0] = signalState(GRID, this.time); this.phase[1] = signalState(GRID + Math.PI / 2, this.time); this.crossers.length = 0; for (const p of this.people) if (p.live && (p.edge?.crossing || p.marsz) && p.trip?.state !== 'inside') this.crossers.push(p); /* kto jedzie autobusem, nie jest na pasach */ for (const b of this.kolowe) if (b.upadek) { for (const q of [...b.upadek.kola, b.kto]) if (naJezdni(this, q.x, q.z)) this.crossers.push(q); } else if (b.onRoad) this.crossers.push(b); if (this.scigajacy) this.crossers.push(...this.scigajacy); /* misja z wyścigiem: auta przepuszczają hulajnogi */ /* leżący na jezdni zatrzymuje auta, aż wsiądzie */
      { const Q = this.crossers; if (this.walk.length < Q.length * 2) this.walk = new Float64Array(Q.length * 4); for (let k = 0; k < Q.length; k++) { this.walk[2 * k] = Q[k].x; this.walk[2 * k + 1] = Q[k].z; } } /* stoją w miejscu, dopóki liczą się auta */
      for (const c of this.cars) { const d = this.owed(c, c.fx, c.fz, h); if (d) { this.stepCar(c, d); this.note(c); } } for (const t of this.trams) this.stepTram(t, h);
    }
    this.sport.update(dt);
    this.walkers.update(dt); for (const b of this.kolowe) if (b.upadek) krokUpadku(this, b, Math.min(dt, 0.1)); for (const b of this.bikes) { if (b.upadek) continue; const d = this.owed(b, b.x, b.z, Math.min(dt, 0.1)); if (d) this.stepBike(b, d); }
  }
  // Krawężniki i wolne miejsce wszystkich chodników z góry, w tle, od miejsc szybkiego przejścia: liczone dopiero po skoku w nowe miejsce zatrzymywały grę na 50–120 ms.
  // Zwraca false, gdy nie ma już nic do policzenia; `ms` = najdłuższa praca naraz.
  prepare(ms = 2) {
    const W = this.walkers, t = performance.now(); if (!this.left) { const at = PLACES.map((p) => [p.x, p.z]); this.left = this.walks.filter((e) => !e.room).map((e) => [Math.min(...at.map(([x, z]) => Math.hypot(e.p[0][0] - x, e.p[0][1] - z))), e]).sort((a, b) => b[0] - a[0]).map((q) => q[1]); }
    while (this.left.length) { const e = this.left.at(-1); if (!e.dry) W.kerb(e, 2); else if (e.room) this.left.pop(); else W.survey(8, e); if (performance.now() - t > ms) return true; } if (!W.znane) { W.znane = true; W.cele.wer++; } return false; // zna już wszystkie zagrodzone odcinki: drogi do celów liczą się od nowa
  }
  // Pojazd daleko i poza kadrem liczy się ok. 20 razy na sekundę (tym samym krokiem jeździ tester), każdy w innej klatce według numeru, żeby praca rozkładała się równo.
  // Pominięty czas zbiera się w `debt` i wraca naraz. Zwraca czas do policzenia, 0 = nie w tej klatce.
  owed(c, x, z, h) {
    const d = (c.debt || 0) + h, k = Math.min(6, Math.floor(0.051 / h)); if (k > 1 && (this.tick + c.id) % k && Math.hypot(x - this.player.x, z - this.player.z) > 60 && !this.sighted(c, x, z)) { c.debt = d; return 0; }
    c.debt = 0; return Math.min(d, 0.1);
  }
  // Czy pojazd jest w kadrze: sprawdzane na zmianę co 6–9 klatek, bo szukanie budynku na drodze wzroku kosztuje. To, gdzie coś może się pojawić, rozstrzyga zawsze świeże `seen`.
  sighted(c, x, z) { if (!(c.look > this.tick)) { c.look = this.tick + 6 + (c.id & 3); c.sight = Math.abs(x - this.player.x) + Math.abs(z - this.player.z) < 700 && this.seen(x, z); } return c.sight; }
  // Gracz (`deska` = na desce, `rag` = jego bezwładny upadek) uderzył w rower albo hulajnogę `b`; true, gdy jadący się przewrócił.
  potrac(b, deska, rag = null) { if (!przewroc(this, b, this.player, this.ped, deska, rag)) return false; this.brzek = { x: b.x, z: b.z }; return true; } // brzek: main.js gra uderzenie o bruk
  // Pojazd, którego obrys obejmuje okrąg (x, z, r); null, gdy wolno. `rower` = trafiony rower lub hulajnoga; leżący przeszkadza dopiero po 3 s, a `lezacy` = false pomija go całkiem.
  hit(x, z, r, lezacy = true) {
    const zPedem = (h, a, v = 0) => { h.vx = Math.cos(a) * v; h.vz = Math.sin(a) * v; return h; }; // prędkość pojazdu, żeby było wiadomo, jak mocne jest uderzenie
    const test = (cx, cz, a, L, W) => { const dx = x - cx, dz = z - cz, u = dx * Math.cos(a) + dz * Math.sin(a), v = -dx * Math.sin(a) + dz * Math.cos(a); return Math.abs(u) < L / 2 + r && Math.abs(v) < W / 2 + r ? { nx: Math.abs(v) / W > Math.abs(u) / L ? -Math.sin(a) * Math.sign(v) : Math.cos(a) * Math.sign(u), nz: Math.abs(v) / W > Math.abs(u) / L ? Math.cos(a) * Math.sign(v) : Math.sin(a) * Math.sign(u), depth: Math.abs(v) / W > Math.abs(u) / L ? W / 2 + r - Math.abs(v) : L / 2 + r - Math.abs(u) } : null; };
    for (const c of this.cars) if (!(c.y > 1.8) && Math.abs(c.fx - x) < 22 && Math.abs(c.fz - z) < 22) for (const b of carBodies(c)) { const h = test(b.x, b.z, b.ang, b.L, b.W); if (h) return zPedem(h, b.ang, c.v); }
    for (const b of this.kolowe) if (Math.abs(b.x - x) < 3 && Math.abs(b.z - z) < 3) { if (b.upadek && (!lezacy || b.upadek.t < 3)) continue; const w = b.upadek ? 0.45 * Math.sin(b.lean) : 0, h = test(b.x - Math.sin(b.ang) * w, b.z + Math.cos(b.ang) * w, b.ang, b.scooter ? 1.2 : 1.7, 0.5 + Math.abs(w)); if (h) { h.rower = b; return zPedem(h, b.ang, b.v); } }
    for (const t of this.trams) if (Math.abs(t.x - x) < 45 && Math.abs(t.z - z) < 45) for (const q of t.poses) { const h = test(q.x, q.z, q.ang, q.L, TRAM.width); if (h) return zPedem(h, q.ang, t.v); }
    return null;
  }
}
