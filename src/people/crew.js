import * as THREE from 'three';
import { People } from './crowd.js';
import { person, writeLook } from './wardrobe.js';
import { CLIPS, rowOf } from './human.js';
import { ROWERY } from './rowery-dane.js';
import { OSOBY } from './obsada.js';
import { worldUniforms } from '../world/shared.js';
import { lezyPose, wstal } from './odskok-widok.js';
import { WYWROTKA } from '../traffic/rower-upadek.js';

// Ludzie w pojazdach i na rowerach. Z bliska to te same postacie co na chodniku (People); dalej rysuje ich shader szyb w vehicle.js
// na podstawie tekstury `crewTexture`, w tych samych miejscach i kolorach, więc podmiana nie rzuca się w oczy.
const LOOKS = 110, W = 96, ROWS = { car: [0, 1024], bus: [1024, 384], tram: [1408, 880] };
export const crewRow = { car: ROWS.car[0], bus: ROWS.bus[0], tram: ROWS.tram[0] };
const hash = (a, b = 0) => { const v = Math.sin(a * 127.1 + b * 311.7 + 17.3) * 43758.5453; return v - Math.floor(v); }, tau = Math.PI * 2;

// Wspólna garderoba: część bez bagażu (siedzący), część z plecakami (stojący). Wzrost dobrany tak, żeby głowa nie sięgała dachu.
let folk; const wardrobe = () => (folk ??= Array.from({ length: LOOKS }, (_, i) => {
  const stand = i >= 78, P = person((i * 0.6180339 + 0.137) % 1, { woman: i % 2 === 1, age: 0.24 + ((i * 0.381966) % 1) * (stand ? 0.45 : 0.62), without: stand ? ['tote', 'cross', 'hat'] : ['tote', 'cross', 'hat', 'backpack', 'phones'] }); P.miara = [0.9, stand ? 1.06 : 1]; return P;
}));
const SIT = 78, sitter = (h) => Math.floor(h * SIT), stander = (h) => SIT + Math.floor(h * (LOOKS - SIT));

// ---------- kto gdzie siedzi ----------
// Auto: 0 kierowca, 1 pasażer z przodu, 2 i 3 z tyłu. seats = [x przedniego oparcia, x tylnego, wysokość zagłówka] jak w vehicle.js.
export function carCrew(seed, seats, small = 1) { // small: skala postaci w bardzo niskich autach, bo nasz ruch „drive” nie zna półleżącej pozycji
  const y = seats[2] - 0.62, out = [{ slot: 0, x: seats[0] + 0.17, y, z: -0.36, clip: 'drive', small, who: sitter(hash(seed, 1)) }], back = seats[1] > -4;
  if (hash(seed, 2) < 0.36) out.push({ slot: 1, x: seats[0] + 0.17, y, z: 0.36, clip: hash(seed, 3) < 0.35 ? 'carPhone' : 'carSit', small, who: sitter(hash(seed, 4)) });
  for (const k of [2, 3]) if (back && hash(seed, 3 + k) < 0.13) out.push({ slot: k, x: seats[1] + 0.17, y, z: k === 2 ? -0.36 : 0.36, clip: hash(seed, 7 + k) < 0.5 ? 'carPhone' : 'carSit', who: sitter(hash(seed, 9 + k)) });
  return out;
}
// Autobus i tramwaj: rzędy co 0,78 m, w każdym fotele po obu stronach i miejsce stojące w przejściu; przy drzwiach foteli nie ma.
// cab = { front, rear, last: skraj ostatniego rzędu przed kabiną, floor: wysokość podłogi, doors: [x…] po prawej, both: drzwi z obu stron, driver: [x, z] }. Zwraca też mapę foteli dla shadera.
export const ROW = 0.78;
export function busCrew(seed, cab, full = 0.5) {
  const FLOOR = cab.floor ?? 0.38, out = [], seats = new Map(); for (let k = -8; k < 8; k++) {
    const cx = (k + 0.5) * ROW; if (cx <= cab.rear + 0.4 || cx >= (cab.last ?? cab.front - 1.5)) continue; const door = cab.doors.some((d) => Math.abs(d - cx) < 1.0);
    for (const j of [0, 1]) { const side = j ? 1 : -1, h = hash(seed * 3 + k, j + 1); if (door && (j || cab.both)) continue; const taken = h < full; seats.set((k + 8) * 3 + j, taken); if (!taken) continue;
      const c = hash(seed + k, j + 5); out.push({ slot: (k + 8) * 3 + j, x: cx - 0.1, y: FLOOR + 0.4, floor: true, z: side * (0.78 - (hash(seed + k, j + 9) > 0.55 ? 0.2 : -0.12)), clip: c < 0.5 ? 'sitPhone' : c < 0.6 ? 'sitTalk' : c < 0.72 ? 'sitLegs' : 'sit', who: sitter(hash(seed * 7 + k, j + 3)) }); }
    if (hash(seed + 31, k) < (door ? full * 1.25 : full * 0.6)) { const c = hash(seed + 7, k), who = stander(hash(seed * 5 + k, 11)), T = wardrobe()[who].tall, m = ((k % 4) + 4) % 4; let clip = c < 0.4 && !(k & 1) ? 'pole' : c < 0.82 ? 'strap' : c < 0.93 ? 'phone' : 'wait', x = cx + 0.12, z = k & 1 ? 0.12 : -0.12, side = k & 1 ? 1 : -1, ang = hash(seed + 9, k) < 0.4 ? side * 1.5 : side > 0 ? 0 : Math.PI;
      if (clip === 'pole') { side = m < 2 ? 1 : -1; ang = side > 0 ? 0 : Math.PI; } // stoi tak, żeby dłoń wypadła na poręczy (rząd parzysty) albo na pasku w środku rzędu
      if (clip === 'pole' || clip === 'strap') { const [u, v] = clip === 'pole' ? [0.327, 0.067] : [0.16, 0.2]; x = (clip === 'pole' ? (k + 1) * ROW : cx) - (u * Math.cos(ang) - v * Math.sin(ang)) * T; z = side * 0.36 - (u * Math.sin(ang) + v * Math.cos(ang)) * T; }
      out.push({ slot: (k + 8) * 3 + 2, x, y: FLOOR, floor: true, z, ang, clip, who }); }
  }
  if (cab.driver) out.push({ slot: 0, x: cab.driver[0] + 0.17, y: cab.driver[2] + FLOOR - 0.38, z: cab.driver[1], clip: 'drive', who: sitter(hash(seed, 77)), driver: true });
  return { people: out, seats };
}

// ---------- obraz pasażerów dla shadera ----------
// Dwa teksele na miejsce: (pierwiastek koloru góry, 0 brak fotela / 0,33 pusty / 1 zajęty), (pierwiastek koloru włosów, jasność skóry).
const data = new Uint8Array(W * (ROWS.tram[0] + ROWS.tram[1]) * 4); let texture;
export const crewTexture = () => { if (!texture) { texture = new THREE.DataTexture(data, W, data.length / W / 4, THREE.RGBAFormat); texture.needsUpdate = true; } return texture; };
const barwa = new THREE.Color(), kolory = new Map(), barwy = (nr) => { let k = kolory.get(nr); if (!k) { const o = OSOBY[nr].kolory; k = ['gora', 'wlosy', 'skora'].map((n) => barwa.set(o[n]).toArray()); kolory.set(nr, k); } return k; };
function paint(obsada, kind, seed, people, seats = []) {
  const row = (crewRow[kind] + seed) * W * 4, q = (v) => Math.round(255 * Math.sqrt(Math.min(1, Math.max(0, v)))); data.fill(0, row, row + W * 4);
  for (const [slot, taken] of seats) if (!taken) data[row + slot * 8 + 3] = 85;
  for (const p of people) { const [gora, wlosy, skora] = barwy(obsada.obsadz(p.guest?.who ?? wardrobe()[p.who])), o = row + p.slot * 8; data.set([...gora.map(q), 255, ...wlosy.map(q), Math.round(255 * Math.min(1, skora[0] / 0.8))], o); } // te same osoby z obsady co z bliska
  crewTexture().needsUpdate = true;
}

// Postacie w pojazdach blisko kamery. Co klatkę: begin(), seat(...) dla każdego bliskiego pojazdu, end().
export class Crew {
  constructor(scene, size = 230) {
    this.pool = People.of(scene); this.pool.crew = this; this.rows = []; this.lists = new Map(); this.n = 0;
    this.actors = Array.from({ length: size }, () => this.pool.borrow({ live: false, x: 0, y: 0, z: 0, ang: 0, rowA: 1, rowB: 1, mix: 0, row: 0, inside: 1 }));
  }
  look(i) { return (this.rows[i] ??= (() => { const row = this.pool.wiersz(); this.pool.ubierz(row, wardrobe()[i]); return row; })()); }
  // Załoga pojazdu; liczona raz i zapisywana do tekstury dla dalszych planów.
  list(kind, seed, make) { const k = `${kind}${seed}`; let l = this.lists.get(k); if (!l) { const r = make(); l = r.people ?? r; if (r.seats) { l.sort((a, b) => (b.driver ? 1 : 0) - (a.driver ? 1 : 0) || hash(seed, a.slot) - hash(seed, b.slot)); l.seats = [...r.seats.keys()].map((s) => [s, false]); } paint(this.pool.obsada, kind, seed, l, l.seats); this.lists.set(k, l); } return l; }
  // Widoczna liczba pasażerów członu: pierwszych n z listy (kierowca zawsze). Bez zmian nic nie kosztuje.
  show(kind, seed, l, n) { if (l.on === n) return; l.on = n; l.shown = l.slice(0, n + (l[0]?.driver ? 1 : 0)); paint(this.pool.obsada, kind, seed, l.shown, l.seats); }
  begin() { this.n = 0; }
  // Pojazd o środku (x, z) i kącie a; steer = skręt kół, up i tilt = wysokość i pochylenie na wiadukcie.
  seat(list, x, z, a, steer, inside, up = 0, tilt = 0) {
    const c = Math.cos(a), s = Math.sin(a), t = worldUniforms.uTime.value;
    for (const p of list.shown ?? list) {
      if (p.hold) continue; if (this.n >= this.actors.length) return; const o = this.actors[this.n++], G = p.guest, P = G?.who ?? wardrobe()[p.who], T = Math.min(1.08, P.tall) * (p.small ?? 1); o.live = true; o.row = G ? G.row : this.look(p.who); o.mix = 0; o.woman = P.woman; o.tall = T; o.inside = inside; o.grip = p.clip === 'drive' ? 4 : p.clip === 'pole' || p.clip === 'strap' ? 8 : 0;
      o.x = x + p.x * c - p.z * s; o.z = z + p.x * s + p.z * c; o.ang = a + (p.ang ?? 0); o.y = p.clip === 'drive' || p.clip.startsWith('car') ? p.y - 0.54 * T : p.y + (p.clip.startsWith('sit') ? 0.45 * (1 - T) : 0); if (up) o.y += up + p.x * Math.sin(tilt);
      o.rowA = p.clip === 'drive' ? rowOf('drive', 0.5 + 0.45 * Math.max(-1, Math.min(1, steer * 2))) : rowOf(p.clip, t / CLIPS[p.clip].dur + p.who * 0.37 + p.x);
      if (p.fresh) { p.fresh = false; p.since = t; } if (p.since) { const k = (t - p.since) / 0.7; if (k >= 1) p.since = null; else { const e = 1 - k * k * (3 - 2 * k); o.rowB = rowOf('idle', t / CLIPS.idle.dur); o.mix = e; if (p.clip.startsWith('sit')) o.y -= 0.4 * e; } } // siada albo chwyta poręcz
    }
  }
  end() { for (let i = this.n; i < this.actors.length; i++) this.actors[i].live = false; }
}

// ---------- rowerzyści i hulajnogi ----------
// Człowiek zrzucony z roweru albo hulajnogi `b` (rower-upadek.js): upadek, złość i chodzenie daje lezyPose(), a schylenie się (`pick`) i wsiadanie dochodzą tutaj. `siada` = ruch postoju na tym pojeździe.
// `at` = gdzie jest gracz, `krok` = stride z crowd.js.
export function pozaSiodelkiem(a, b, siada, dt, t, at, krok) {
  const U = b.upadek; a.grip = 0; a.lean = 0; b.stand = 1; lezyPose(a, U.L, dt, t, at, 'idle', krok); const stoi = rowOf('idle', t / CLIPS.idle.dur + a.shift);
  if (U.etap === 'podnosi') { const c = CLIPS.pick; a.rowA = stoi; a.rowB = c.row + 0.5 + Math.min(1, U.et / c.dur) * (c.n - 1); a.mix = Math.max(0, Math.min(1, U.et / 0.25, (WYWROTKA.podnosi - U.et) / 0.2)); }
  else if (U.etap === 'wsiada') { const k = Math.min(1, U.et / WYWROTKA.wsiada); if (k > 0.6) a.grip = 4; a.rowA = stoi; a.rowB = rowOf(siada, t / 9 + a.shift); a.mix = k * k * (3 - 2 * k); }
}
// Znów jedzie: skręt głowy i tułowia wraca do zera bez skoku.
export function naSiodelku(a, dt) { if (a.padl) { wstal(a); a.grip = 4; a.y = 0; } for (const k of ['turn', 'nod', 'twist']) if (a[k]) a[k] = Math.abs(a[k]) < 1e-3 ? 0 : a[k] * Math.exp(-dt * 6); }
const COURIER = ['#a62c56', '#4f3f96', '#1f7f78', '#2b2e33'], SHELL = ['#e9eaea', '#23262b', '#b8322c', '#2f5f9e', '#d9dc3c', '#3f7f5a'];
export class Riders {
  constructor(scene, bikes) {
    this.pool = People.of(scene); this.list = bikes.map((b) => {
      const h = (k) => hash(b.seed * 97, k), courier = !b.scooter && h(1) < 0.22, helmet = h(2) < (b.scooter ? 0.22 : 0.58), woman = !courier && h(3) < 0.42, age = 0.24 + h(4) * (b.scooter ? 0.2 : 0.42);
      const fit = woman ? ['jeans', 'shorts', 'tankshorts', 'tankjeans'][Math.floor(h(5) * 4)] : ['shorts', 'jeans', 'shorts', 'shirt', 'polo', 'shirtshorts'][Math.floor(h(5) * 6)];
      const P = person(h(6), { woman, age, fit, ...(courier ? { bag: COURIER[Math.floor(h(7) * 4)], top: COURIER[Math.floor(h(7) * 4)] } : {}), ...(helmet ? { cap: SHELL[Math.floor(h(8) * 6)] } : {}), with: [...(helmet ? ['helmet'] : []), ...(courier ? ['box'] : h(9) < 0.4 ? ['backpack'] : [])], without: ['tote', 'cross', 'hat', 'phones', ...(h(9) < 0.4 ? [] : ['backpack'])] });
      P.miara = [0.92, 1.07]; const a = this.pool.add({ live: false, x: 0, y: 0, z: 0, ang: 0, rowA: 1, rowB: 1, mix: 1, grip: 4, lean: 0, turn: 0, nod: 0, twist: 0, shift: h(10) }); this.pool.dress(a, P, { rower: !b.scooter }); a.b = b; b.size = b.kto.tall = P.tall; b.kto.dress = a; const o = OSOBY[P.osoba]; a.wlasny = !b.scooter && ROWERY.some((r) => r.id === o.id) ? o.id : null; b.wlasny = false; return a;
    });
  }
  // Pozycja, korba i przechył wprost z symulacji, więc stopy trzymają się pedałów.
  update(dt, at, krok) {
    const t = worldUniforms.uTime.value, moje = this.pool.miasto?.rowery, C = this.pool.cam;
    for (const a of this.list) {
      const b = a.b, id = moje?.ma(a.wlasny) ? a.wlasny : ''; a.live = b.x < 9e5; b.wlasny = !!id; if (!a.live) { if (id) moje.schowaj(id); continue; }
      if (b.upadek) { if (id) moje.put(id, b.x, b.z, b.ang, b.roll * 0.345, b.crank, b.lean, Math.hypot(b.x - C.x, b.z - C.z, C.y - 1)); pozaSiodelkiem(a, b, b.scooter ? 'scootStop' : id ? `stop${id}` : 'rideStop', dt, t, at, krok); continue; } naSiodelku(a, dt);
      a.x = b.x; a.z = b.z; a.ang = b.ang; a.lean = b.lean || 0;
      const stop = b.v < 0.35 ? 1 : 0; a.mix += Math.max(-dt * 2.6, Math.min(dt * 2.2, stop - a.mix));
      a.rowA = b.scooter ? rowOf('scoot', t / 3 + a.shift) : rowOf(`ride${id}`, b.crank / tau); a.rowB = rowOf(b.scooter ? 'scootStop' : id ? `stop${id}` : 'rideStop', t / 9 + a.shift); b.stand = a.mix;
      if (id) moje.put(id, b.x, b.z, b.ang, b.roll * 0.345, b.crank, b.lean || 0, Math.hypot(b.x - C.x, b.z - C.z, C.y - 1)); // właściciel jedzie na swoim rowerze
    }
  }
}
