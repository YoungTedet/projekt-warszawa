// Piesi: dokąd idą, jak się omijają, gdzie się zatrzymują. Sama logika, bez three.js (używa jej też scripts/traffic-test.mjs).
// Pieszy idzie za punktem wysuniętym na ścieżce, skręca z ograniczoną prędkością i porusza się tylko do przodu, więc stopy się nie ślizgają.
import { szyk, zawias } from './para.js';
import { widok } from './widoki.js';
import { turn } from '../traffic/network.js';
import { pitY } from '../landmarks/patelnia.js';
import { GATES } from '../data/bramy.js';
import { roleOf, hash } from './roles.js';
import { Ground, YARD } from './podloze.js';
import { Boarding } from './boarding.js';
import { Odskok } from './odskok.js';
import { Dogs } from './dogs.js';
import { orca } from './orca.js';
import { Cele, odciete } from './cele.js';
import { krok, miejsce } from './wstawki.js';

const LEAD = 1.3, STEP = 0.75, BINS = 13, BIN = 0.3, HALF = 6, CELL = 4, REACH = 190; // wysunięcie, siatka wolnego miejsca: co 0,75 m wzdłuż i 0,3 m w poprzek
// Miejsca, przy których jest tłoczniej: x, z, zasięg, waga.
const BUSY = [[-95, 285, 70, 1.7], [330, 215, 85, 2.1], [165, -350, 60, 1.6], [-480, -170, 60, 1.2], [-110, 235, 60, 1.4], [425, -10, 95, 1.7], [240, 60, 110, 0.7], [262, -70, 60, 0.9], [60, -240, 120, 0.4]];
const key = (x, z) => (Math.floor(x / CELL) + 4096) * 8192 + Math.floor(z / CELL) + 4096, clamp = (v, a, b) => Math.max(a, Math.min(b, v));

const RING = Array.from({ length: 8 }, (_, i) => [Math.cos((i * Math.PI) / 4), Math.sin((i * Math.PI) / 4)]);
// Wszystkie pola osoby od razu (jeden kształt obiektu = szybki odczyt); nowe pole dopisz tutaj.
const BLANK = { id: 0, seed: 0.5, role: '', woman: false, age: 0.5, old: false, hold: 0.5, pace: 0.5, gap: 0.5, r: 0.5, front: 0.5, pad: 0.5, tall: 1, x: 0.5, z: 0.5, y: 0.5, ang: 0.5, v: 0.5, turn: 0.5, slow: 0.5, lost: 0.5, rest: 0.5, off: 0.5, base: undefined, wide: 0.5, file: 0.5, live: false, mode: 'walk', lat: 0.5, spare: undefined, owe: 0, look: 0, sight: false,
  edge: null, next: null, s: 0.5, trip: null, goal: null, arrived: false, free: false, dodge: 0, passed: undefined, tight: false, slot: null, dry: null, stuck: 0, been: null, when: 0, dress: null, dress2: null, heel: 1, pet: null, talks: 0, face: null, leap: null, scared: 0, carry: null, zgubil: false, stoi: false, sway: 0.01, dest: null, byl: null, wraca: false, wst: null, chce: null, znaj: null, wzrost: 1, wzrost2: 1, prawa: true, skos: 0.01, strona: 0, obok: 0.01, kx: 0.5, kz: 0.5, kt: 0.01, ks: 0.5, ke: null, ox: 0.5, oz: 0.5, objazd: 0.01, czeka: 0.01, bieg: false, szyk: 0.5, razem: false, tyl: 1, foto: 0.5, zwrot: 0, przebij: 0.01, marsz: null };

// Promień, którym ktoś omija innych: para według tego, jak szeroko w tej chwili idzie.
const size = (o) => (o.r ?? 0.3) - (o.gap || 0) / 2 + (o.gap ? (o.wide ?? o.gap) / 2 : 0) - 0.02;

const DI = [1, -1, 0, 0, 1, 1, -1, -1], DJ = [0, 0, 1, -1, 1, -1, 1, -1]; // sąsiednie pola
const BIEGACZE = 8; // tylu biega w okolicy gracza (przy pełnym tłumie), najchętniej po parkach i szerokich chodnikach
// Gdzie się biega: park i pusta ulica ciągną, tłum, wąskie przejścia i korytarze odpychają.
const dlaBiegacza = (e) => (e.low ? 0 : (e.w >= 3 ? 1 : e.w >= 2 ? 0.55 : 0.15) * Math.exp(-Math.max(0, (e.busy || 1) - 0.5) * 1.4));
export class Walkers {
  constructor(sim, city, n) {
    this.sim = sim; this.edges = sim.walks; this.ground = Ground.of(city); this.posts = new Map(); this.grid = new Map(); this.queue = []; this.tick = 0; this.near = []; this.used = []; this.later = []; this.st = []; this.hoods = new Map(); this.fence = 0;
    for (const t of Object.values(city.tiles)) { for (let i = 0; i + 1 < t.trees.length; i += 2) this.post(t.trees[i] / 100, t.trees[i + 1] / 100, 0.42); for (const l of [t.lamps, t.parkLamps]) for (let i = 0; l && i + 2 < l.length; i += 3) this.post(l[i] / 100, l[i + 1] / 100, 0.34); }
    for (const q of city.omijaj ?? []) this.post(...q); // rampy i rurki spotów na deskę
    for (const q of city.kaluze ?? []) if (q.k > 1) { const n = Math.max(0, Math.ceil((q.L - q.W) / q.W)); for (let i = -n; i <= n; i++) { const u = n ? (i / n) * (q.L - q.W) : 0; this.post(q.x + Math.cos(q.a) * u, q.z + Math.sin(q.a) * u, q.W * 0.85, true); } } // kałuże na chodnikach i placach się omija
    // Witryny lokali: x, z i kierunek na zewnątrz ściany.
    this.shops = new Map(); for (const t of Object.values(city.tiles)) for (const b of t.buildings) for (let i = 0, sh = b.witryny ?? b.sh; sh && i < sh.length; i += 4) { const s = { x: sh[i] / 100, z: sh[i + 1] / 100, a: sh[i + 2] / 1000 - Math.PI / 2 }, k = `${Math.floor(s.x / 20)},${Math.floor(s.z / 20)}`; if (!this.shops.has(k)) this.shops.set(k, []); this.shops.get(k).push(s); }
    this.cells = new Map(); const wyspa = odciete(this.edges); for (const e of this.edges) {
      const m = e.point(e.length / 2), shops = this.shopsNear(m.x, m.z).filter((s) => Math.hypot(s.x - m.x, s.z - m.z) < 22).length; e.busy = 0.3 + (e.main ? 0.95 : 0) + Math.min(1.1, shops * 0.28); for (const [x, z, r, k] of BUSY) e.busy += k * Math.exp(-((m.x - x) ** 2 + (m.z - z) ** 2) / (r * r)); for (const G of GATES) { const [a, b, c, d] = G.line, L = Math.hypot(c - a, d - b), u = ((m.x - a) * (c - a) + (m.z - b) * (d - b)) / L; if (u > 1 && u < L + 32 && Math.hypot(m.x - c, m.z - d) < 34) e.busy = u < L ? 1.1 : 0.6; } // brama i podwórko: pojedyncze osoby
      e.busy *= wyspa.get(e); if (wyspa.get(e) <= 0.02) e.shut = e.dead = true; /* strzęp chodnika odcięty od miasta: kto tam wszedł, chodziłby w kółko */ if (e.crossing || e.length < 1.5) continue; const c = `${Math.floor(m.x / 60)},${Math.floor(m.z / 60)}`; if (!this.cells.has(c)) this.cells.set(c, { x: (Math.floor(m.x / 60) + 0.5) * 60, z: (Math.floor(m.z / 60) + 0.5) * 60, list: [], sum: 0 }); const C = this.cells.get(c); C.list.push(e); C.sum += e.length * e.busy;
    }
    this.people = Array.from({ length: n }, (_, id) => { const seed = sim.rand(), R = roleOf(seed); return { ...BLANK, id, seed, ...R, pad: R.gap || R.role === 'dog' ? BIN : 0, tall: 1, x: 1e6, z: 1e6, y: 0, ang: 0, v: 0, turn: 0, hold: 0, foto: -100 * hash(seed, 87), szyk: 0, razem: R.gap > 0 && (R.hold || R.role === 'kid'), slow: 1, lost: 0, rest: 9, off: 0, wide: R.gap, file: 0, live: false, mode: 'walk', sway: 0, skos: 0, obok: 0, objazd: 0, czeka: 0, kt: 0, lat: hash(seed, 25) < 0.14 ? -0.6 * hash(seed, 24) : 0.12 + 0.86 * hash(seed, 24) }; }); // w Polsce chodzi się prawą stroną, więc strumienie w obie strony się rozdzielają; co siódma osoba idzie lewą
    if (n >= 100) for (let i = 0; i < BIEGACZE; i++) { const seed = (i * 0.618034 + 0.137) % 1, woman = i % 2 === 1; this.people.push({ ...this.people[0], id: n + i, seed, role: 'bieg', bieg: true, woman, age: 0.24 + 0.34 * hash(seed, 5), old: false, hold: 0, gap: 0, wide: 0, pad: 0, front: 0, r: 0.3, pace: 2.45 + 0.75 * hash(seed, 22), lat: 0.2 + 0.6 * hash(seed, 24), dress: null, dress2: null }); } // biegacze: osobne ziarna, żeby nie zmieniać losów pozostałych
    { let n = 0; for (const p of this.people) if (n < 14 && !['dog', 'stroller'].includes(p.role)) { p.spare = true; n++; } } // rezerwa: chodzą po mieście dopiero po wyjściu z autobusu albo tramwaju
    this.dt = 0; this.people.board = this.board = new Boarding(this); // przystanki, wsiadanie i wysiadanie
    this.cele = new Cele(this, city); // dokąd kto idzie
    this.spur(null); // ślepe końce sieci
    this.pack = new Dogs(this); // psy: dogs.js; `heel` (0…1,1) to wpływ smyczy na tempo pana
    this.fright = new Odskok(this); // odskakiwanie przed deską; stan osoby w `leap`
    sim.share ??= {}; sim.share.people ??= 1; // opcje graficzne: jaka część pieszych chodzi (0,3…1)
  }
  // `niska` = płaska albo niska rzecz (kałuża, murek i rampa spotu): omija się ją, ale smycz może nad nią wisieć
  post(x, z, r, niska = false) { for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) { const k = key(x + i * CELL, z + j * CELL); if (!this.posts.has(k)) this.posts.set(k, []); this.posts.get(k).push([x, z, r, niska]); } }
  postsNear(x, z, out) { const l = this.posts.get(key(x, z)); if (l) for (let i = 0; i < l.length; i++) out.push(l[i]); return out; } // słupki i drzewa z pól wokół punktu (ok. 4 m)
  shopsNear(x, z) { const o = []; for (const i of [-20, 0, 20]) for (const j of [-20, 0, 20]) o.push(...(this.shops.get(`${Math.floor((x + i) / 20)},${Math.floor((z + j) / 20)}`) ?? [])); return o; }

  // ---------- wolne miejsce na odcinku ----------
  // Dla każdego przekroju co 0,75 m maska 13 pasów po 30 cm. Liczona po trochu, gdy ktoś ma na odcinek wejść; `shut` = ściana w poprzek.
  want(e) { if (!e.dry) this.kerb(e); if (!e.room && !e.asked) { e.asked = true; this.queue.push(e); } }
  // Pasy, które leżą na jezdni albo torach, odpadają od razu. `e.kerb` = jezdnia jest w zasięgu, więc każdy krok trzeba sprawdzać; przekrój bez chodnika (ścieżka z OSM w obrysie ulicy) zamyka odcinek.
  // Z `rows` liczy tylko tyle przekrojów i wraca (reszta następnym razem); zwraca, ile policzył. `dry` pojawia się dopiero, gdy odcinek jest gotowy.
  kerb(e, rows = Infinity) {
    const n = Math.floor(e.length / STEP) + 1, q = (this.q4 ??= {}); if (e.crossing || e.low) { e.dry = new Uint16Array(n).fill(8191); return 1; }
    const D = (e.draft ??= { i: 0, dry: new Uint16Array(n) }), from = D.i, to = Math.min(n, from + rows); D.i = to;
    for (let i = from; i < to; i++) { let m = 0; for (let b = 0; b < BINS; b++) { const o = (b - HALF) * BIN; let ok = true; for (let k = -1; k < 2 && ok; k++) { e.point(clamp((i + k / 3) * STEP, 0, e.length), o, q); ok = !this.wet(q.x, q.z, 0.2); } if (ok) m |= 1 << b; } D.dry[i] = m; if (m !== 8191) e.kerb = true; if (!m && i && i < n - 1) e.shut = true; }
    if (to < n) return to - from; e.dry = D.dry; e.draft = null;
    if (e.kerb && e.twin) e.twin.kerb = true; if (e.shut && e.twin) e.twin.shut = true; return to - from;
  }
  // Zwiad: krawężniki odcinków do 320 m od gracza, od najbliższych, po trochu w każdej klatce, więc przed idącym (i jadącym na desce) są już gotowe.
  scout(P, rows = 40) {
    const A = this.ahead; if (!A || Math.abs(P.x - A.x) + Math.abs(P.z - A.z) > 70) { const l = []; for (const e of this.edges) if (!e.dry) { const d = Math.hypot(e.p[0][0] - P.x, e.p[0][1] - P.z); if (d < 320) l.push([d, e]); } this.ahead = { x: P.x, z: P.z, list: l.sort((a, b) => b[0] - a[0]) }; }
    const l = this.ahead.list; while (rows > 0 && l.length) { const e = l.at(-1)[1]; if (!e.dry) rows -= this.kerb(e, rows); if (e.dry) { l.pop(); if (!e.room && !e.asked) this.later.push(e); } }
    if (!this.queue.length && this.later.length) { const e = this.later.shift(); if (!e.room) this.want(e); } // potem wolne miejsce, żeby było wiadomo, które odcinki są zagrodzone
  }
  // Jezdnia lub torowisko poza przejściem. Drogi wewnętrzne bez chodnika są dozwolone, bo tam piesi i auta dzielą przestrzeń.
  // Peron i pasy są suche aż po krawędź, więc zapas `m` liczy się tam osobno: czy w tej odległości nie zaczyna się jezdnia albo tor.
  wet(x, z, m = 0.05) {
    const G = this.ground, k = G.at(x, z, m); if (k !== 0) return k !== YARD; if (m < 0.1 || !(G.height(x, z) > 0 || G.at(x, z, m, false) !== 0)) return false;
    for (let i = 0; i < 16; i++) { const r = i < 8 ? m : m / 2, n = G.at(x + RING[i & 7][0] * r, z + RING[i & 7][1] * r); if (n !== 0 && n !== YARD) return true; } return false;
  }
  // To samo dla całej osoby; para to koło, bo przy obrocie jedno z dwojga wychodzi na bok.
  // Para idzie obok siebie, dopóki oboje mają chodnik; w wąskim miejscu schodzą się gęsiego (`wide` = odstęp w tej chwili).
  soaked(p, x, z) { if (this.wet(x, z, 0.12)) return !(p.edge.length < 3 && !p.gap && this.osia(p.edge, x, z)); /* krótki łącznik przecina czasem wąski skrawek jezdni: jego środkiem wolno przejść */ if (!p.gap) return false; const h = p.wide / 2, c = Math.cos(p.szyk) * h, q = Math.sin(p.szyk) * h; if (!this.wet(x - q, z + c, 0.2) && !this.wet(x + q, z - c, 0.2)) return false; p.file = 1.5; return p.wide > 0.26; }
  // `one` = policz ten odcinek poza kolejką.
  survey(budget = 26, one = null) {
    while (budget > 0 && (one ? !one.room : this.queue.length)) {
      const e = one ?? this.queue[0]; if (e.room) { this.queue.shift(); continue; } const n = Math.floor(e.length / STEP) + 1; e.rows ??= []; const q = {};
      for (; e.rows.length < n && budget > 0; budget--) {
        const s = Math.min(e.length, e.rows.length * STEP); let wall = 0, mask = 0; for (let b = 0; b < BINS; b++) {
          const o = (b - HALF) * BIN; if (Math.abs(o) > Math.max(0.6, e.w / 2) + (e.kerb ? 0.9 : 0.2) || !(e.dry[e.rows.length] >> b & 1)) continue; e.point(s, o, q); if (this.sim.blocked(q.x, q.z, e.low ? pitY(q.x, q.z, true) : 0)) continue; { let thin = false; for (const g of [-0.25, 0.25]) { const t = e.point(clamp(s + g, 0, e.length), o, this.q5 ??= {}); if (this.sim.blocked(t.x, t.z, e.low ? pitY(t.x, t.z, true) : 0)) { thin = true; break; } } if (thin) { wall |= 1 << b; continue; } } /* cienki murek albo słupek między przekrojami */ if (!e.low && !e.up && pitY(q.x, q.z) < -0.25) continue; /* otwór schodów lub patelni za murkiem: chodnik się tam kończy */ wall |= 1 << b;
          const P = this.posts.get(key(q.x, q.z)); if (P && P.some((p) => Math.hypot(p[0] - q.x, p[1] - q.z) < p[2])) continue; mask |= 1 << b;
        }
        if (!wall && s > 0.6 && s < e.length - 0.6) e.shut = true; e.rows.push(mask || wall || -1);
      }
      if (e.rows.length < n) return; if (!one) this.queue.shift(); e.room = e.rows; e.raw = Int16Array.from(e.rows); e.rows = null; this.through(e); if (!e.shut && !e.crossing && !e.low) this.drozny(e); if (e.shut) { this.spur(e); if (e.twin) { e.twin.shut = true; this.spur(e.twin); } }
    }
  }
  // Z masek zostają tylko pasy, którymi da się przejść cały odcinek: ślepe kieszenie między meblami znikają, więc nikt w nie nie wchodzi. Gdy przejścia nie ma, odcinek jest zagrodzony, a `reach` mówi, dokąd z jego początku da się dojść.
  through(e) {
    const M = e.room, n = M.length, all = 8191, near = (m) => (m | (m << 1) | (m >> 1) | (m << 2) | (m >> 2)) & all, flood = (m, k) => { for (let i = 0; i < 6; i++) m = (m | (m << 1) | (m >> 1)) & k; return m; }, F = (this.f1 ??= []), k0 = Math.ceil((this.wide(e) + 0.15) / BIN), wolno = [...Array(BINS).keys()].reduce((m, b) => (Math.abs(b - HALF) <= k0 ? m | (1 << b) : m), 0), at = (i) => (M[i] < 0 ? (!e.link && (i === 0 || i === n - 1) ? all : 0) : M[i] & wolno); /* skrajne pasy leżą dalej, niż ktokolwiek schodzi ze ścieżki */
    F[0] = at(0); for (let i = 1; i < n; i++) { F[i] = flood(near(F[i - 1]) & at(i), at(i)); if (!F[i]) { e.reach = (i - 1) * STEP; e.shut = true; return; } }
    for (let i = n - 2; i >= 0; i--) F[i] = flood(near(F[i + 1]) & F[i], F[i]); for (let i = 0; i < n; i++) if (M[i] > 0) M[i] = F[i];
  }
  // To samo po drobnej siatce świata, bez ścinania narożników: wąskie i skośne szpary między murkami, których nie widać w przekrojach co 0,75 m, okazują się nie do przejścia, zanim ktoś w nie wejdzie.
  drozny(e) {
    const H = 0.3, q = (this.q4 ??= {}), w = this.wide(e) + 0.3, S = new Map(), K = (i, j) => (i + 8192) * 32768 + j + 8192; for (let s = 0; ; s = Math.min(e.length, s + 0.25)) { for (let o = -w; o <= w + 0.01; o += 0.25) { e.point(s, o, q); const k = K(Math.floor(q.x / H), Math.floor(q.z / H)); if (!S.has(k)) S.set(k, s); } if (s >= e.length) break; }
    const wolne = (i, j) => { const k = K(i, j); if (!S.has(k)) return false; const v = this.pole(i, j, (i + 0.5) * H, (j + 0.5) * H, 0, false); return !(v & 1) && !(e.kerb && v & 2); }, byl = new Set(), Q = []; let m = 0;
    for (const [k, s] of S) if (s < 0.8) { const i = Math.floor(k / 32768) - 8192, j = (k % 32768) - 8192; if (wolne(i, j)) { byl.add(k); Q.push(i, j); } } const pusto = !Q.length;
    while (Q.length) { const j = Q.pop(), i = Q.pop(); m = Math.max(m, S.get(K(i, j))); for (let g = 0; g < 8; g++) { const a = i + DI[g], b = j + DJ[g], k = K(a, b); if (byl.has(k) || !wolne(a, b) || (g > 3 && !(wolne(a, j) && wolne(i, b)))) continue; byl.add(k); Q.push(a, b); } }
    if (m < e.length - (e.length < 4 ? 1.2 : 0.8) && !(pusto && e.length < 3)) { e.shut = true; e.reach = Math.max(0, m - 0.5); }
  }
  // Odcinek, z którego da się wyjść tylko przez zagrodzone, prowadzi donikąd (`dead`): wchodzi w niego tylko ten, kto ma tam cel (`left` < 1e8). Rozchodzi się wstecz po sieci.
  spur(e) {
    if (!this.into) { this.into = new Map(); const all = new Set(this.edges); for (const q of all) for (const n of q.next) { all.add(n); if (n !== q.twin) { if (!this.into.has(n)) this.into.set(n, []); this.into.get(n).push(q); } } for (const q of all) if (!q.next.some((n) => n !== q.twin)) { q.dead = true; this.spur(q); } }
    if (!e) return;
    const L = [e]; while (L.length) for (const q of this.into.get(L.pop()) ?? []) { if (q.dead || q.shut || !q.next.every((n) => n === q.twin || n.shut || n.dead)) continue; q.dead = true; L.push(q); }
  }
  // Świeże zatory na odcinku: omijają go następni, dopóki się nie rozejdzie (ok. półtorej minuty).
  jam(e) { return e.zator ? e.zator * Math.exp(-(this.fright.t - e.kiedy) / 60) : 0; }
  jammed(e) { for (const q of [e, e.twin]) if (q) { q.zator = Math.min(6, this.jam(q) + 1); q.kiedy = this.fright.t; } }
  open(e, s, off) { const M = e.room ?? e.dry; if (!M) return true; const m = M[clamp(Math.round(s / STEP), 0, M.length - 1)], b = Math.round(off / BIN) + HALF; return b < 0 || b >= BINS ? false : (m >> b & 1) === 1; }
  wide(e) { return Math.max(0.15, (e.w / 2 - (e.crossing ? 0.15 : 0.4)) /* zebra jest szersza niż pas ruchu pieszych */ * (e.length < 3 ? 0.45 : 1)); } // krótkim łącznikiem idzie się środkiem

  // ---------- pojawianie się ----------
  // Miejsce losowane wagą długości i ruchliwości, więc gęstość zależy od okolicy, a krótkie odcinki nie zbierają tłumu.
  put(p, rMin, rMax) {
    const sim = this.sim, P = sim.player, l = this.around; if (!l.length || (p.bieg ? this.bezBiegu(p) : p.id >= this.quota)) { p.live = false; p.x = 1e6; return false; }
    for (let k = 0; k < 6; k++) {
      if (p.bieg) k -= 0.67; /* wybredny, więc próbuje więcej razy */ let r = sim.rand() * this.total, c = l[0]; for (c of l) if ((r -= c.w) <= 0) break; r = sim.rand() * c.c.sum; let e = c.c.list[0]; for (e of c.c.list) if ((r -= e.length * e.busy) <= 0) break;
      if (p.bieg && sim.rand() > dlaBiegacza(e)) continue; const dest = this.cele.pick(e); if (!dest && this.cele.ready && k < 5) continue; if (dest && e.twin && this.cele.left(dest, e.twin) < this.cele.left(dest, e)) e = e.twin; if (e.dead && e.twin && !e.twin.dead) e = e.twin; this.want(e); if (e.shut || e.dead || (e.crossing && this.blind(e)) || (rMin > 10 && !e.room) || this.jam(e) > 1.5) continue; const s = sim.rand() * e.length, off = this.lane(e, s, p.lat * this.wide(e), e.kerb ? p.pad : 0); if (off === null) continue; const q = e.point(s, off), d = Math.hypot(q.x - P.x, q.z - P.z); if (e.kerb && this.wet(q.x, q.z, 0.2 + p.gap / 2)) continue;
      if (e.shut || (this.bez && !e.low && this.bez(q.x, q.z)) || d < rMin * 0.8 || d > rMax || (!e.low && this.posted(q.x, q.z)) /* spot, latarnia, kałuża: odcinek może być jeszcze niepoliczony */ || sim.blocked(q.x, q.z, e.low ? pitY(q.x, q.z, true) : 0) || this.people.some((o) => o.live && o !== p && Math.abs(o.x - q.x) < 1.2 && Math.abs(o.z - q.z) < 1.2) || (rMin > 10 && d < 160 && (--this.looks < 0 || sim.seen(q.x, q.z)))) continue;
      this.board.quit(p); this.leave(p); Object.assign(p, { zwrot: 0, przebij: 0, dest, edge: e, next: null, s, off, base: off, x: q.x, z: q.z, y: e.low ? pitY(q.x, q.z, true) : this.ground.height(q.x, q.z), /* od razu na swoim poziomie: inaczej przez klatkę wisi nad patelnią */ ang: q.ang, szyk: q.ang, v: p.pace, hold: 0, slow: 1, mode: 'walk', live: true, wst: null, chce: null, znaj: null, lost: 0, wide: p.gap, file: 0, rest: 4 + sim.rand() * 20 }); this.want(e); return true;
    }
    p.live = false; p.x = 1e6; return false;
  }
  bezBiegu(p) { return p.id - (this.people.length - BIEGACZE) >= BIEGACZE * (this.sim.share.people ?? 1); }
  // Najbliższy wolny pas do zadanego położenia; null, gdy w tym przekroju nie ma gdzie stanąć.
  lane(e, s, off, pad = 0) { for (let k = 0; k <= 2 * HALF; k++) for (const g of k ? [1, -1] : [1]) { const o = off + g * k * BIN; if (Math.abs(o) <= HALF * BIN + 0.01 && this.open(e, s, o) && (!pad || (this.open(e, s, o - pad) && this.open(e, s, o + pad)))) return o; } return null; }
  posted(x, z, m = 0) { const l = this.posts.get(key(x, z)); if (l) for (const q of l) if (Math.hypot(q[0] - x, q[1] - z) < q[2] + m) return true; return false; }
  // Ruchliwość okolicy, z tych samych miejsc co waga odcinków.
  busyAt(x, z) { let w = 0.3; for (const [X, Z, r, k] of BUSY) w += k * Math.exp(-((x - X) ** 2 + (z - Z) ** 2) / (r * r)); return w; }
  leave(p) { if (p.slot) { p.slot.q[p.slot.i] = null; p.slot = null; } }
  // Następny odcinek: raczej prosto i tam, gdzie jest ruch; ślepe i zagrodzone tylko z konieczności.
  // Przejście, za którym nie ma chodnika (tylko powrót tymi samymi pasami): nikt na nie nie wchodzi.
  blind(e, deep = 3) { for (const n of e.next) { if (n === e.twin) continue; this.want(n); if (!n.shut && !n.dead && (!n.crossing || (deep && !this.blind(n, deep - 1)))) return false; } return true; }
  // Mając cel, idzie najkrótszą drogą (z odrobiną własnego zdania); bez celu raczej prosto i tam, gdzie jest ruch.
  choose(e, p = null) {
    let T = p?.dest ?? null; if (p && !T) T = p.dest = this.cele.pick(e, p.byl); const G = this.cele, l = (this.opts ??= []), w = (this.wagi ??= []); let n = 0, best = 1e9, sum = 0;
    for (const o of e.next) { this.want(o); if (o.shut || (o.dead && !(T && G.left(T, o) < 1e8)) || (o.crossing && this.blind(o))) continue; const a = Math.abs(turn(e.headOut, o.headIn)); l[n] = o; w[n] = T ? G.left(T, o) + G.cost(o) + a * 2.5 + (o === e.twin ? 45 : a > 2.3 ? 18 : 0) /* ostry nawrót na równoległą ścieżkę */ + this.jam(o) * 8 + (p?.bieg ? (1 - dlaBiegacza(o)) * Math.min(30, o.length) * 0.9 : 0) : a; if (w[n] < best) best = w[n]; n++; }
    for (let i = 0; i < n; i++) { const o = l[i]; w[i] = T && best < 1e8 ? Math.exp(-(w[i] - best) / 5) : Math.exp(-Math.abs(turn(e.headOut, o.headIn)) * 1.1) * o.busy ** 0.7 * (o.next.length ? 1 : 0.25) * (o.length < 1 ? 0.4 : 1); sum += w[i]; }
    let r = this.sim.rand() * sum; for (let i = 0; i < n; i++) if ((r -= w[i]) <= 0) return l[i]; return n ? l[0] : e.twin ?? null;
  }
  // Czy z miejsca, w którym stoi, dojdzie tam po linii prostej: bez ścian, mebli i jezdni.
  prosto(p, x, z, low) { const D = Math.hypot(x - p.x, z - p.z); for (let d = 0.25; d < D; d += 0.25) { const X = p.x + ((x - p.x) * d) / D, Z = p.z + ((z - p.z) * d) / D; if (this.sim.blocked(X, Z, p.y) || (!low && this.wet(X, Z, 0.1))) return false; } return true; }
  // Następny odcinek biegnie z powrotem tuż obok (dwie równoległe ścieżki spotykają się dopiero na końcu): przechodzi na niego w poprzek, zamiast iść do końca i wracać.
  skrot(p, e, n) {
    if (n === e.twin || n.crossing || n.low !== e.low || e.length - p.s < 0.6 || Math.abs(turn(e.headOut, n.headIn)) < 2) return false; const q = (this.q7 ??= {}); let s = -1, b = 3.2; for (let k = 0.5; k <= Math.min(n.length, e.length - p.s + 2); k += 0.5) { n.point(k, 0, q); const d = Math.hypot(q.x - p.x, q.z - p.z); if (d < b) { b = d; s = k; } } if (s < 0) return false;
    n.point(s, 0, q); if (!this.prosto(p, q.x, q.z, e.low)) return false;
    this.leave(p); p.edge = n; p.s = s; p.next = null; p.off = clamp(this.side(p), -this.wide(n), this.wide(n)); this.want(n); this.anchor(p); return true;
  }
  // Zepchnięty daleko od swojej ścieżki albo po złej stronie płotu: bierze najbliższą ścieżkę, do której dojdzie prosto, w stronę bliższą celowi. Zwraca false, gdy takiej nie ma.
  wroc(p) {
    const e = p.edge, q = (this.q8 ??= {}), G = 8; if (!this.okolica) { this.okolica = new Map(); for (const o of new Set([...this.edges, ...this.cele.edges])) if (!o.crossing) { const byl = new Set(); for (let s = 0; s <= o.length; s += 2) { o.point(s, 0, q); const k = Math.floor(q.x / G) * 4096 + Math.floor(q.z / G); if (byl.has(k)) continue; byl.add(k); if (!this.okolica.has(k)) this.okolica.set(k, []); this.okolica.get(k).push(o); } } }
    let b = 7, E = null, S = 0; const i = Math.floor(p.x / G), j = Math.floor(p.z / G); for (let a = -1; a < 2; a++) for (let c = -1; c < 2; c++) for (const o of this.okolica.get((i + a) * 4096 + j + c) ?? []) { if (o.shut || o.dead || o.low !== e.low) continue; for (let s = 0; s <= o.length; s += 0.75) { o.point(s, 0, q); const d = Math.hypot(q.x - p.x, q.z - p.z); if (d < b - 0.01 && this.prosto(p, q.x, q.z, e.low)) { b = d; E = o; S = s; } } }
    if (!E) return false; const t = E.twin, g = p.dest; if (t && (g ? this.cele.left(g, t) + S < this.cele.left(g, E) + E.length - S : Math.cos(E.point(S, 0, q).ang - p.ang) < 0)) { E = t; S = t.length - S; }
    if (E !== e) { p.edge = E; p.next = null; this.want(E); } p.s = S; p.off = clamp(this.side(p), -this.wide(E), this.wide(E)); this.anchor(p); return true;
  }
  // Nowy cel jest w drugą stronę: zawraca tu, gdzie stoi, zamiast iść do końca odcinka.
  back(p) { p.wraca = false; const e = p.edge, t = e.twin, G = this.cele; if (!t || !p.dest || e.crossing || p.hold || e.length - p.s + G.left(p.dest, e) < p.s + G.left(p.dest, t) + 6) return; if (this.moze(p)) p.chce = { co: this.sim.rand() < 0.65 ? 'zawraca' : 'waha', t: 1.8, zwrot: true }; else this.reverse(p); }
  // Wstawki (wstawki.js): `chce` = prośba; widok zaczyna ją, gdy krok trafi w początek nagrania (`wstaw`), a jeśli się nie uda, po `t` sekundach zawraca się po staremu. `nagrane` włącza crowd.js, gdy ruchy są wczytane, więc testy bez obrazu idą dawną drogą.
  moze(p) { const P = this.sim.player; return !!this.nagrane && p.live && !p.marsz && p.mode === 'walk' && !p.wst && !p.chce && p.role === 'solo' && !p.trip && !p.hold && !p.goal && !p.free && !p.leap && !p.carry && !p.talks && p.v > 0.75 && !p.edge.crossing && !p.next?.crossing && Math.abs(p.x - P.x) + Math.abs(p.z - P.z) < 45; }
  // Czy na całej drodze jest chodnik i nikt na nią nie wejdzie.
  wolne(p, q) {
    const m = (this.m1 ??= {}), W = q.W, y = p.y, L = [...this.close(p.x, p.z)]; for (let k = 0; ; k = Math.min(W.n, k + 2)) {
      miejsce(q, k, m); if (this.wet(m.x, m.z, 0.25) || this.sim.blocked(m.x, m.z, y) || (k && this.sim.wall?.(m.x, m.z, 0.26, y)) || this.posted(m.x, m.z, 0.1) || Math.abs(this.ground.height(m.x, m.z) - y) > 0.06) return false; const t = k / W.fps;
      for (const o of L) if (o !== p && o !== q.z2 && o.host !== p && Math.hypot(o.x + Math.cos(o.ang ?? 0) * (o.v || 0) * t - m.x, o.z + Math.sin(o.ang ?? 0) * (o.v || 0) * t - m.z) < 0.26 + (o.r ?? 0.3)) return false; if (k >= W.n) return true;
    }
  }
  // Krok wstawki. Na końcu wraca na ścieżkę tam, gdzie doszedł, a po nawrocie idzie nią w drugą stronę.
  wstawiony(p, dt) {
    const q = p.wst, m = (this.m1 ??= {}), x = p.x, z = p.z, koniec = krok(q, dt, m); p.x = m.x; p.z = m.z; p.ang = m.ang; p.v = Math.hypot(m.x - x, m.z - z) / Math.max(dt, 1e-3); p.turn = 0; p.sway = 0; p.lost = 0; p.y += clamp(this.ground.height(p.x, p.z) - p.y, -1.3 * dt, 1.3 * dt); if (!koniec) return;
    p.wst = null; if (q.W.zwrot) { this.reverse(p); if (q.nowy) p.dest = null; } const e = p.edge, r = e.point(clamp(p.s, 0, e.length), 0, this.q0 ??= {}); p.s = clamp(p.s + (p.x - r.x) * Math.cos(r.ang) + (p.z - r.z) * Math.sin(r.ang), 0, e.length); p.off = this.side(p); p.next = null;
  }
  reverse(p) { const e = p.edge; p.edge = e.twin; p.s = Math.max(0, e.length - p.s); p.off = -p.off; p.base = -(p.base ?? 0); p.next = null; }
  // Doszedł: ogląda witrynę, siada albo chwilę stoi, a potem idzie gdzie indziej.
  there(p) { const c = p.dest; p.byl = c; p.dest = this.cele.pick(p.edge, c); p.next = null; p.wraca = true; if (!p.bieg && c.co !== 'dalej' && !p.edge.crossing && !p.edge.low) { p.rest = 10 + this.sim.rand() * 20; this.pause(p, true); } if (p.mode === 'walk') this.back(p); }

  // ---------- plan: kilka razy na sekundę ----------
  plan(p) {
    if (p.wst) return; if (p.trip) return this.yield(p); const sim = this.sim, e = p.edge, rest = e.length - p.s; if (p.dest && !p.hold && p.mode === 'walk' && this.cele.left(p.dest, e) === 0 && Math.hypot(p.dest.x - p.x, p.dest.z - p.z) < 9 + 8 * hash(p.seed, 41)) this.there(p); if (p.wraca && p.mode === 'walk') this.back(p); if (p.edge !== e) return;
    if (e.shut && e.room && !p.hold && p.mode === 'walk' && e.twin && p.s < (e.reach ?? 0) + STEP) { const t = e.twin; if (!t.room || t.reach === undefined || e.length - p.s > t.reach + STEP || p.s < e.length * 0.5) { p.next = null; this.reverse(p); p.dest = null; return; } } // dalej jest zagrodzone: zawraca od razu
    if (p.mode === 'walk' && !p.hold && !(p.objazd > 0) && Math.abs(this.side(p)) > this.wide(e) + 1.1 && !this.prosto(p, (this.q9 = e.point(clamp(p.s, 0, e.length), 0, this.q9 ??= {})).x, this.q9.z, e.low)) { this.wroc(p); if (p.edge !== e) return; }
    if (!p.next || p.next.shut || (p.next.dead && !(p.dest && this.cele.left(p.dest, p.next) < 1e8))) p.next = this.choose(e, p); if (p.next === e.twin && rest < 2.5 && p.mode === 'walk' && !p.hold) { this.reverse(p); p.dest = null; return; }
    if (p.next && p.mode === 'walk' && !p.hold && !e.crossing && this.skrot(p, e, p.next)) return;
    // Przejście: czeka na swoim miejscu przy krawężniku i rusza chwilę po zmianie świateł, każdy w swoim tempie.
    if (!e.crossing && !p.hold && rest < 6 && p.next?.crossing && this.blind(p.next)) p.next = this.choose(e, p);
    if (!e.crossing && p.next?.crossing && rest < 3.2 && p.mode === 'walk') {
      const go = this.may(p, p.next); if (p.hold) { if (go) { p.hold -= 6 / 60; if (p.hold <= 0) { p.hold = 0; this.leave(p); p.passed = p.next; } } else p.hold = 0.15 + hash(p.seed, this.tick) * 1.1; }
      else if (!go && p.passed !== p.next) { p.hold = 0.5; this.queueUp(p); }
    } else if (p.hold) { p.hold = 0; this.leave(p); }
    if (!p.next?.crossing && !e.crossing) p.passed = null;
    if (p.hold || p.mode !== 'walk' || p.talks === 2) { p.slow = 1; return; }
    if (p.znaj) { p.off = p.znaj.off; p.slow = p.znaj.slow; return; } // idzie przywitać się ze znajomym (crowd.js)
    // Witryna albo krótki postój z boku ścieżki.
    if ((p.rest -= 6 / 60) < 0 && !p.bieg && !p.talks && !e.crossing && rest > 3 && p.s > 1 && !e.low) { p.rest = 14 + sim.rand() * 40; this.pause(p); if (p.mode !== 'walk') return; }
    // Boczne położenie: własny pas, a przy przeszkodzie najtańszy z kilku sąsiednich.
    const lim = this.wide(e), mid = clamp(this.czekaja(e) ? 1 + p.lat * 0.3 : p.lat * lim, -lim, lim) /* schodzący z pasów mija czekających po swojej prawej */, base = e.kerb ? this.lane(e, p.s + STEP, mid, p.pad) ?? this.lane(e, p.s + STEP, mid) ?? mid : mid, now = this.side(p), ca = Math.cos(p.ang), sa = Math.sin(p.ang), N = (this.nb ??= []); let nn = 0, slow = 1, best = base, cost = 1e9;
    // Sąsiad: położenie w bok, prędkość w bok, czas do minięcia, suma promieni, prędkość wzdłuż i część tempa, poniżej której nie zwalnia (z dwojga naprzeciw siebie jedno idzie śmielej).
    for (const o of this.close(p.x, p.z)) { if (o === p || (o.host === p)) continue; const dx = o.x - p.x, dz = o.z - p.z, u = dx * ca + dz * sa - (p.front || 0), v = dz * ca - dx * sa, vo = o.v || 0, c = Math.cos((o.ang ?? 0) - p.ang), s = Math.sin((o.ang ?? 0) - p.ang); if (u < -0.4 || u > 6.5 || Math.abs(v) > 3) continue; const cs = p.pace - vo * c, t = Math.max(0, u - 0.35) / Math.max(0.05, cs); if ((cs < 0.06 && u > 0.9) || t > 4.5) continue; const b = (N[nn] ??= new Float64Array(6)); nn++; b[0] = v; b[1] = vo * s; b[2] = t; b[3] = p.r + (o.r ?? 0.3) + 0.14; b[4] = vo * c; b[5] = o.go || (c > 0.5 && vo > 0.3) ? 0 : p.id < (o.id ?? -1) ? 0.75 : 0.4; }
    for (let i = -4; i <= 4; i++) {
      const o = i === 0 ? base : clamp(now + i * 0.32, Math.min(base, -lim) - 0.1, Math.max(base, lim) + 0.1); let c = Math.abs(o - base) * 0.3 + Math.abs(o - p.off) * 0.45 - 0.05 * (o - now), hit = 1;
      for (let k = 1; k <= 4; k++) if (!this.open(e, p.s + k * STEP, o) || (e.kerb && p.pad && !(this.open(e, p.s + k * STEP, o - p.pad) && this.open(e, p.s + k * STEP, o + p.pad)))) c += 9 / k;
      for (let j = 0; j < nn; j++) { const b = N[j], v = b[0], dv = b[1], t = b[2], R = b[3], along = b[4], min = b[5], g = Math.abs(v + dv * t - (o - now) * Math.min(1, t / 0.7)); if (g < R) { c += (1 - g / R) * (4.6 - t) * 1.3 + 0.3; if (t < 1.1) hit = Math.min(hit, clamp((Math.max(0, along) + (t - 0.25) * 0.9) / p.pace, min, 1)); } }
      if (c < cost) { cost = c; best = o; slow = hit; }
    }
    p.off = best; p.slow = 1; /* zwalnia avoid() */ p.tight = !this.open(e, p.s + 1, best - 0.45) || !this.open(e, p.s + 1, best + 0.45);
  }
  // Na przystanku: zwalnia za kimś, kto idzie albo stoi tuż przed nim, i obchodzi go bokiem.
  yield(p) { p.slow = 1; p.dodge = 0; if (p.arrived || p.free) return; const c = Math.cos(p.ang), s = Math.sin(p.ang); for (const o of this.close(p.x, p.z)) { if (o === p) continue; const dx = o.x - p.x, dz = o.z - p.z, u = dx * c + dz * s, v = dz * c - dx * s, R = p.r + (o.r ?? 0.3); if (u < 0.1 || u > 1.7 || Math.abs(v) > R) continue; p.dodge = v > 0 ? -0.6 : 0.6; if (u < R + 0.25) p.slow = 0.45; } }
  side(p) { const q = p.edge.point(clamp(p.s, 0, p.edge.length), 0, this.q0 ??= {}); return (p.z - q.z) * Math.cos(q.ang) - (p.x - q.x) * Math.sin(q.ang); }
  // Ludzie z sąsiednich pól siatki i gracz; tablica jest jedna, wspólna dla kolejnych wywołań.
  // Przestawiona ławka albo leżąca hulajnoga: kilka zajętych miejsc wzdłuż niej, które wszyscy omijają.
  zawada(r) {
    const n = r.typ === 'ławka' ? 3 : 2; if (r.wer !== r.ver) { r.wer = r.ver; const c = Math.cos(r.a), s = Math.sin(r.a), b = r.typ === 'ławka' ? 0 : 0.5 * r.strona; r.kola = Array.from({ length: n }, (_, i) => { const u = (r.len - 0.5) * (i / (n - 1) - 0.5); return { x: r.x + u * c - b * s, z: r.z + u * s + b * c, y: r.y || 0, ang: r.a, v: 0, r: 0.36, spot: true, host: r, id: -1, gap: 0, wide: 0 }; }); }
    for (const k of r.kola) this.mark(k);
  }
  mark(o) { const k = key(o.x, o.z); let l = this.grid.get(k); if (!l) this.grid.set(k, (l = [])); if (!l.length) this.used.push(l); l.push(o); }
  // Lista z 3 × 3 pól jest wspólna dla wszystkich z jednego pola i ważna do następnego wypełnienia siatki (`fence`).
  block(x, z) {
    const k = key(x, z); let b = this.hoods.get(k); if (!b) { if (this.hoods.size > 6000) this.hoods.clear(); this.hoods.set(k, (b = { at: -1, l: [] })); } if (b.at === this.fence) return b.l;
    b.at = this.fence; const G = this.grid, out = b.l; let n = 0; for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) { const l = G.get(key(x + i * CELL, z + j * CELL)); if (l) for (let q = 0; q < l.length; q++) out[n++] = l[q]; } out.length = n; return out;
  }
  get wynik() { return orca; } // prędkość policzona przez avoid()
  close(x, z) { const l = this.block(x, z), out = this.near; let n = 0; for (; n < l.length; n++) out[n] = l[n]; const P = this.me; if (P && Math.abs(P.x - x) < 8 && Math.abs(P.z - z) < 8) out[n++] = P; out.length = n; return out; }
  osia(e, x, z) { const [a, b] = [e.p[0], e.p.at(-1)], dx = b[0] - a[0], dz = b[1] - a[1], q = dx * dx + dz * dz || 1, t = clamp(((x - a[0]) * dx + (z - a[1]) * dz) / q, 0, 1); return Math.hypot(a[0] + dx * t - x, a[1] + dz * t - z) < 0.45; }
  // Miejsca przed pasami: najpierw wzdłuż krawężnika, potem kolejne rzędy. Miejsca w świetle chodnika, który biegnie obok, są ostatnie, żeby czekający nie zastawiali drogi idącym dalej.
  queueUp(p) {
    const w = p.next, Q = (w.wait ??= []), L = (w.miejsca ??= this.miejsca(w)), i = L.findIndex((_, k) => !Q[k]); if (i < 0) return; const m = L[i]; Q[i] = p; p.slot = { q: Q, i, x: m.x, z: m.z, a: w.headIn };
    if (p.edge.length < 3 || !this.prosto(p, m.x, m.z, p.edge.low)) { const q = p.edge.point(clamp(p.s, 0, p.edge.length), 0), t = p.edge.point(p.edge.length * 0.7, 0); p.slot.via = [[q.x, q.z], [t.x, t.z]]; } // na skos byłoby przez jezdnię
  }
  // Czy na końcu tego przejścia (albo tuż za nim, na krótkim łączniku) ktoś czeka, żeby iść w drugą stronę.
  czekaja(e) { const t = e.twin, w = !t ? null : e.crossing ? t : e.length < 4 ? t.next.find((n) => n.crossing && n !== e) : null; return !!w?.wait?.some(Boolean); }
  miejsca(w) {
    const L = [], a = w.headIn, [x, z] = w.p[0], c = Math.cos(a), s = Math.sin(a), P = [], tu = (w.twin?.next ?? []).filter((q) => q !== w && !q.crossing), obok = new Set(tu.length > 1 ? tu : []);
    for (const q of tu) if (q.length < 4) for (const n of q.next) if (n !== q.twin && !n.crossing) obok.add(n);
    for (const q of obok) for (let d = 0; d <= Math.min(q.length, 5); d += 0.4) { const o = q.point(d, 0); P.push([o.x, o.z]); }
    for (let row = 0; row < 4; row++) for (let col = -4; col <= 4; col++) {
      const i = row * 9 + col + 4, u = -(1.0 + row * 0.85 + 0.22 * hash(i, 7)), v = col * 0.72 + (hash(i, 8) - 0.5) * 0.22 + (row % 2) * 0.3, X = x + u * c - v * s, Z = z + u * s + v * c;
      if (this.sim.blocked(X, Z, 0) || this.wet(X, Z, 0.3) || !this.straight(X, Z, x, z) || (this.posts.get(key(X, Z)) ?? []).some((q) => Math.hypot(q[0] - X, q[1] - Z) < q[2])) continue;
      let d = 1; for (const q of P) d = Math.min(d, Math.hypot(q[0] - X, q[1] - Z)); L.push({ x: X, z: Z, k: row + Math.abs(col) * 0.28 + (1 - d) * 4 + (v < -0.4 && v > -1.6 ? 2 : 0) /* po lewej zostaje przejście dla schodzących z pasów */ });
    }
    return L.sort((q, r) => q.k - r.k).slice(0, 20);
  }
  // Czy z miejsca w kolejce dojdzie się do pasów wprost, a nie na skos przez jezdnię.
  straight(X, Z, x, z) { const D = Math.hypot(x - X, z - Z); for (let d = 0.4; d < D - 0.6; d += 0.4) { const a = X + ((x - X) * d) / D, b = Z + ((z - Z) * d) / D; if (this.wet(a, b, 0.1) || this.sim.blocked(a, b, 0)) return false; } return true; }
  pause(p, cel = false) {
    const sim = this.sim, e = p.edge; if (Math.hypot(p.x - sim.player.x, p.z - sim.player.z) > 90) return; const free = (x, z) => !sim.blocked(x, z, 0) && !this.wet(x, z, 0.3 + p.gap / 2) && !(this.posts.get(key(x, z)) ?? []).some((q) => Math.hypot(q[0] - x, q[1] - z) < q[2] + 0.1) && !this.close(x, z).some((o) => o !== p && Math.hypot(o.x - x, o.z - z) < p.r + (o.r ?? 0.3) + 0.15);
    const clear = (x, z) => { const n = Math.ceil(Math.hypot(x - p.x, z - p.z) / 0.5); for (let i = 1; i <= n; i++) if (sim.blocked(p.x + ((x - p.x) * i) / n, p.z + ((z - p.z) * i) / n, 0) || this.wet(p.x + ((x - p.x) * i) / n, p.z + ((z - p.z) * i) / n, 0.1 + p.gap / 2)) return false; return true; };
    const at = (x, z, ang, what, t) => Object.assign(p, { mode: 'go', goal: { x, z, ang, what, t }, lost: 0 });
    if (this.zdjecie(p, e, free, clear, at)) return;
    if (p.role !== 'dog' && p.role !== 'stroller') for (const s of this.shopsNear(p.x, p.z)) { // tylko witryna przed nim, najwyżej 6 m w bok
      const d = p.r > 0.4 ? 1.25 : 0.95 + 0.4 * hash(p.seed, 31), x = s.x + Math.cos(s.a) * d, z = s.z + Math.sin(s.a) * d, dx = x - p.x, dz = z - p.z, u = dx * Math.cos(p.ang) + dz * Math.sin(p.ang); if (u < 0.5 || u > 7 || Math.hypot(dx, dz) > 8 || !free(x, z) || !clear(x, z)) continue; at(x, z, s.a + Math.PI, 'window', 5 + sim.rand() * 12); return; }
    if (p.role === 'solo' && this.seats && !p.stoi) for (const s of this.seats) { // wolna ławka przed nim
      if (s.who?.goal?.seat === s || Math.abs(s.x - p.x) > 7 || Math.abs(s.z - p.z) > 7) continue; const x = s.x + Math.cos(s.a) * 0.4, z = s.z + Math.sin(s.a) * 0.4, dx = x - p.x, dz = z - p.z; if (dx * Math.cos(p.ang) + dz * Math.sin(p.ang) < 0.4 || sim.rand() > (p.old ? 0.9 : 0.5) || !free(x, z) || !clear(x, z)) continue; at(x, z, s.a, 'sit', 18 + sim.rand() * 45); p.goal.seat = s; s.who = p; return; }
    if (sim.rand() < (cel ? 0.7 : p.role === 'pair' ? 0.18 : 0.05)) { const lim = this.wide(e) + 0.35, o = (this.side(p) >= 0 ? 1 : -1) * lim, q = e.point(Math.min(e.length, p.s + 1.6), o); if (free(q.x, q.z) && clear(q.x, q.z)) at(q.x, q.z, q.ang + (o > 0 ? -1 : 1) * (0.5 + sim.rand() * 0.9), 'chat', 7 + sim.rand() * 16); }
  }

  // ---------- krok ----------
  move(p, dt) {
    const sim = this.sim, P = sim.player; if (p.trip?.state === 'inside') return this.board.ride(p, dt); if (!p.live || Math.hypot(p.x - P.x, p.z - P.z) > REACH) { if (p.trip) { this.board.quit(p); p.live = false; } if (p.spare) { p.live = false; return; } if (this.fresh > 0 || (p.id + (this.tick >> 1)) % 4 === 0) this.put(p, this.fresh > 0 ? 6 : 45, REACH - 12); return; }
    // Daleki i niewidoczny czasem przenosi się bliżej, bo inaczej tłum z czasem rozchodzi się na boki.
    if ((p.bieg ? this.bezBiegu(p) : p.id >= this.quota) && !p.trip && (p.id + this.tick) % 40 === 0 && !sim.seen(p.x, p.z)) { this.leave(p); p.live = false; p.x = 1e6; return; }
    if (!p.trip && this.tick % 6 === p.id % 6 && (p.id * 7 + Math.floor(this.tick / 6)) % 100 === 0 && Math.hypot(p.x - P.x, p.z - P.z) > 105 && !sim.seen(p.x, p.z)) { const o = { ...p }; if (!this.put(p, 45, 95)) Object.assign(p, o); return; }
    if (p.wst) return this.wstawiony(p, dt);
    if (this.tick % 6 === p.id % 6) this.plan(p);
    if (p.chce && ((p.chce.t -= dt) < 0 || p.mode !== 'walk' || p.hold)) { const c = p.chce; p.chce = null; if (c.zwrot && p.mode === 'walk' && !p.hold) this.reverse(p); }
    if (p.gap) { if (p.tight && p.v > 0.3) p.file = Math.max(p.file, 0.3); p.file -= dt; p.wide += clamp((p.file > 0 ? 0.2 : p.gap) - p.wide, -1.1 * dt, 0.5 * dt); }
    let e = p.edge, tx, tz, v = p.pace * p.slow * p.heel * (e.crossing && e.lit && this.hurry(e) ? 1.4 : 1) * (p.hold && !p.slot ? 0 : 1), face = null; const goal = p.mode !== 'walk' ? p.goal : p.hold ? p.slot : null;
    if (goal) { // dojście w konkretne miejsce i postój
      const via = goal.via?.[0]; tx = via ? via[0] : goal.x; tz = via ? via[1] : goal.z; const d = Math.hypot(tx - p.x, tz - p.z), near = p.trip && p.trip.state !== 'come' ? 0.3 : 0.14;
      if (via) { v = p.pace * 0.92 * p.slow; if (d < 0.45) goal.via.shift(); } else {
        v = d < near || (p.arrived && d < 0.5) ? 0 : Math.min(p.pace * 0.9 * p.slow, 0.25 + d * 1.1); if (p.free && v) v = Math.max(v, 0.75); if (!p.trip) v *= p.heel;
        if (!v) { const first = !p.arrived; p.arrived = true; face = goal.ang ?? goal.a ?? null; if (first && p.trip) { this.board.arrive(p); if (!p.live || p.mode === 'walk' || p.goal !== goal) return; } }
      }
      if (p.trip && v) { if (d > 0.6 && p.dodge) { const a = Math.atan2(tz - p.z, tx - p.x) + p.dodge; tx = p.x + Math.cos(a) * d; tz = p.z + Math.sin(a) * d; } if ((p.lost += dt * (p.v < 0.15 ? 3 : 0.25)) > 10) { p.lost = 0; this.board.arrive(p, true); if (!p.live || p.mode === 'walk' || p.goal !== goal) return; } }
      if (p.mode === 'go' && ((v && (p.lost += dt) > 9) || (!v && !p.talks && (goal.t -= dt) < 0))) { if (goal.what === 'sit' && p.arrived && !v) { goal.what = 'rise'; goal.t = 2; return; } p.mode = 'walk'; p.goal = null; p.lost = 0; }
    } else {
      p.arrived = false; if (p.hold) v = 0; if (p.talks === 2 && !e.crossing) { v = 0; face = p.face; p.lost = 0; } // stoi w rozmowie z kimś obcym; na pasach nie staje
      if (!p.next) p.next = this.choose(e, p);
      const n = p.next, over = p.s + LEAD - e.length, back = n && Math.abs(turn(e.headOut, n.headIn)) > 2.3, q = this.lead(p, e, back ? null : n); /* zawracając, najpierw dochodzi do końca */ tx = q.x; tz = q.z; if (!n && over > 0 && over > LEAD - 0.2) { p.live = false; return; }
    }
    // Obejście przeszkody, której nie ma w maskach odcinka: czujki co plan, między nimi trzyma ten sam skos.
    if (v > 0.01 && face === null && !p.free && Math.abs(p.x - P.x) < 75 && Math.abs(p.z - P.z) < 75) { if (this.tick % 6 === p.id % 6 || this.rare) this.feel(p, e, tx, tz); if (p.czeka > 0) { p.czeka -= dt; v = 0; } if (p.objazd > 0) { p.objazd -= dt; if (Math.hypot(p.ox - p.x, p.oz - p.z) > 0.2) { tx = p.ox; tz = p.oz; } else p.objazd = 0; } else if (p.skos) { const c = Math.cos(p.skos), s = Math.sin(p.skos), dx = tx - p.x, dz = tz - p.z; tx = p.x + dx * c - dz * s; tz = p.z + dx * s + dz * c; } }
    // Omijanie ludzi: prędkość bez zderzenia najbliższa zamierzonej (orca.js); mały krok w bok pozwala minąć kogoś bez obracania całego ciała.
    let sway = 0; if (v > 0.01 && face === null && !p.free && !p.trip && Math.abs(p.x - P.x) < 75 && Math.abs(p.z - P.z) < 75) { const d = Math.hypot(tx - p.x, tz - p.z) || 1; if (this.avoid(p, ((tx - p.x) / d) * v, ((tz - p.z) / d) * v, goal || p.objazd > 0 ? null : e /* objazd sam wie, gdzie jest wolne */, dt)) { const q = Math.hypot(orca.x, orca.z); sway = clamp(orca.z * Math.cos(p.ang) - orca.x * Math.sin(p.ang), -0.22, 0.22); if (q > 0.12) { tx = p.x + orca.x; tz = p.z + orca.z; } v = q < (p.v < 0.15 ? 0.34 : 0.12) ? 0 : q; /* rusza dopiero, gdy jest dokąd: bez dreptania po parę centymetrów */ } }
    p.sway += clamp(sway - p.sway, -1.2 * dt, 1.2 * dt);
    // Skręt najwyżej 160° na sekundę; w ostrym zakręcie zwalnia, zamiast sunąć bokiem.
    const da = face !== null ? turn(p.ang, face) : v > 0.01 ? turn(p.ang, Math.atan2(tz - p.z, tx - p.x)) : 0, zaw = p.razem && !p.free && !p.trip, spin = zaw ? zawias(p, clamp(da * 4.5, -2.8, 2.8)) : clamp(da * 4.5, -2.8, 2.8); p.ang += spin * dt; p.turn = spin; if (v) v *= clamp(Math.cos(da) * 1.15, zaw ? 0.35 : 0.12, 1); const a = v > p.v ? 1.6 : 2.8; p.v = clamp(v, p.v - a * dt, p.v + a * dt);
    let x = p.x + (Math.cos(p.ang) * p.v - Math.sin(p.ang) * p.sway) * dt, z = p.z + (Math.sin(p.ang) * p.v + Math.cos(p.ang) * p.sway) * dt;
    // Nikt w nikim nie stoi: łagodne rozsunięcie, gdy obrysy na siebie zachodzą. Para to odcinek w poprzek kierunku marszu, reszta to koła.
    if (!p.free && !(p.arrived && goal?.seat) && (this.rare || this.tick % 2) && Math.abs(p.x - P.x) < 70 && Math.abs(p.z - P.z) < 70) { const L = this.close(p.x, p.z), px = -Math.sin(p.gap ? p.szyk : p.ang), pz = Math.cos(p.gap ? p.szyk : p.ang), tuz = this.ciasno(p); for (let i = 0; i < L.length; i++) { const o = L[i]; let dx = p.x - o.x, dz = p.z - o.z; if (o === p || o.host === p || o.ghost || dx * dx + dz * dz > 2.6) continue; if (o.gap) { const c = Math.cos(o.szyk ?? o.ang), q = -Math.sin(o.szyk ?? o.ang), a = clamp(dx * q + dz * c, -o.gap / 2, o.gap / 2); dx -= a * q; dz -= a * c; } if (p.gap) { const a = clamp(-(dx * px + dz * pz), -p.gap / 2, p.gap / 2); dx += a * px; dz += a * pz; } const d = Math.hypot(dx, dz), R = (0.27 + (o.r ?? 0.3) - (o.gap || 0) / 2) * (o.id >= 0 ? tuz : 1); if (d < R && d > 1e-3) { const k = Math.min(1.1, (R - d) * 5) * dt * (this.rare ? 1 : 2); x += (dx / d) * k; z += (dz / d) * k; } } }
    // Ściana albo mebel: krok wzdłuż przeszkody, a gdy nie ma dokąd, staje (nie maszeruje w miejscu).
    if (!p.free && sim.blocked(x, z, p.y) && !sim.blocked(p.x, p.z, p.y)) {
      const k = Math.hypot(x - p.x, z - p.z), a0 = Math.atan2(z - p.z, x - p.x), st = p.strona || 1; let ok = false; for (let i = 0; k > 1e-4 && i < 6 && !ok; i++) { const a = a0 + (i & 1 ? -st : st) * (0.5 + 0.5 * (i >> 1)), X = p.x + Math.cos(a) * k * 0.8, Z = p.z + Math.sin(a) * k * 0.8; if (!sim.blocked(X, Z, p.y) && !((e.kerb || p.trip) && !e.low && this.soaked(p, X, Z))) { x = X; z = Z; ok = true; if (!p.strona) p.strona = i & 1 ? -1 : 1; p.obok = 1.5; } }
      p.lost += dt * (ok ? 0.4 : 2); if (!ok) { x = p.x; z = p.z; p.v = Math.max(0, p.v - 4 * dt); }
    }
    // Nikt nie schodzi z krawężnika poza pasami: krok na jezdnię zamienia się w krok wzdłuż niej.
    // Utknął albo krąży w miejscu (przez 1,2 s nie posunął się po ścieżce): zawraca, jak ktoś, kto pomylił drogę.
    if (p.mode === 'walk' && !p.trip) { if (v > 0.2) { if ((p.kt += dt) > 1.2) { const d = Math.hypot(p.x - p.kx, p.z - p.kz); if (d > 1) p.zwrot = 0; p.lost = d < 0.45 ? p.lost + 1.7 : p.ke === e && p.s - p.ks < 0.3 ? p.lost + (p.objazd > 0 ? 0.7 : 1.15) : Math.max(0, p.lost - 2.5); this.anchor(p); } } else this.anchor(p); if (p.lost > 3.2) { p.lost = 0; this.jammed(e); if (e.twin && !p.hold) { this.reverse(p); p.dest = null; p.skos = p.strona = p.objazd = 0; if (++p.zwrot > 1) { p.zwrot = 0; if (this.sim.seen(p.x, p.z)) p.przebij = 3; else { p.live = false; p.x = 1e6; } } /* drugi raz zawraca w tym samym miejscu, więc z obu stron ma przedmioty: poza kadrem znika, a w kadrze przez 3 s zważa tylko na ściany */ return; } } }
    if (e.kerb && this.tick % 8 === p.id % 8 && !p.free && !this.wet(p.x, p.z, 0.2)) (p.dry ??= [0, 0]).splice(0, 2, p.x, p.z);
    if (!p.free && (e.kerb || p.trip || p.next?.kerb) && !e.low && this.soaked(p, x, z)) {
      const c = Math.cos(p.ang), s = Math.sin(p.ang), k = p.v * dt; let ok = false;
      const g = da < 0 ? -1 : 1; /* najpierw w stronę celu */ for (const a of [0.35 * g, -0.35 * g, 0.8 * g, -0.8 * g, 1.3 * g, -1.3 * g]) { const X = p.x + (c * Math.cos(a) - s * Math.sin(a)) * k, Z = p.z + (s * Math.cos(a) + c * Math.sin(a)) * k; if (!this.soaked(p, X, Z)) { x = X; z = Z; p.ang += clamp(a, -2.6 * dt, 2.6 * dt); ok = true; break; } }
      if (!ok) { if (p.trip) { x = p.x; z = p.z; p.v *= 0.8; } else if (this.wet(p.x, p.z, 0.12) && p.dry && Math.hypot(p.dry[0] - p.x, p.dry[1] - p.z) < 4) { const d = Math.hypot(p.dry[0] - p.x, p.dry[1] - p.z) || 1, k = Math.min(1, (1.2 * dt) / d); x = p.x + (p.dry[0] - p.x) * k; z = p.z + (p.dry[1] - p.z) * k; p.lost += dt * 2; } else if (this.soaked(p, p.x, p.z)) { let S = p.s, o = null; for (let k = 0; k < 7 && o === null; k++) { S = clamp(p.s + (k & 1 ? 1 : -1) * Math.ceil(k / 2) * STEP, 0, e.length); o = this.lane(e, S, p.off); } const q = e.point(S, o ?? 0, this.q3 ??= {}), d = Math.hypot(q.x - p.x, q.z - p.z) || 1; p.lost += dt * 2; x = p.x + ((q.x - p.x) / d) * Math.min(d, 1.2 * dt); z = p.z + ((q.z - p.z) / d) * Math.min(d, 1.2 * dt); } else { x = p.x; z = p.z; p.v *= 0.8; p.lost += dt; } }
    }
    // Na narożniku obrót pary wynosi jedną osobę nad jezdnię: szybciej schodzi się do środka.
    if (p.gap && !p.free && !e.low && p.wide > 0.21) { const h = p.wide / 2 + 0.05, c = Math.cos(p.szyk) * h, q = Math.sin(p.szyk) * h; if (this.wet(x - q, z + c, 0.06) || this.wet(x + q, z - c, 0.06)) { p.file = 1.5; p.wide = Math.max(0.2, p.wide - 3.5 * dt); } }
    // Peron i podłoga pojazdu: wysokość zmienia się płynnie, jak na krawężniku albo stopniu.
    const floor = e.low && !p.trip ? pitY(x, z, true) : p.free && p.trip?.sill ? this.board.floor(p, x, z) : this.ground.height(x, z), y = e.low && !p.trip ? floor : p.y + clamp(floor - p.y, -1.3 * dt, 1.3 * dt); if (!p.free && sim.blocked(x, z, floor) && !sim.blocked(p.x, p.z, p.y)) { x = p.x; z = p.z; p.lost += dt * 2; p.v = Math.max(0, p.v - 4 * dt); } p.x = x; p.z = z; p.y = y; if (goal) { if (p.mode === 'walk' && !p.hold) return; }
    // Postęp na ścieżce z rzutu położenia; na zakręcie przechodzi dalej, gdy jest już za węzłem.
    const q = e.point(clamp(p.s, 0, e.length), p.off, this.q2 ??= {}), along = (x - q.x) * Math.cos(q.ang) + (z - q.z) * Math.sin(q.ang); if (!goal || p.mode === 'go') { p.s = clamp(p.s + clamp(along, -0.1, 0.25) + p.v * dt * 0.1, 0, e.length + 0.01); this.bend(p, e); }
    if (goal || !p.next || p.trip) return; const n = p.next, sharp = Math.abs(turn(e.headOut, n.headIn)) > 2.3, dn = (x - n.p[0][0]) * Math.cos(n.headIn) + (z - n.p[0][1]) * Math.sin(n.headIn);
    if (n.crossing && !e.crossing && p.passed !== n && p.s >= e.length - 1.6 && !this.may(p, n)) { if (!p.hold) { p.hold = 0.5; this.queueUp(p); } return; } // plan() działa co 6 klatek, a na jezdnię nikt nie wchodzi bez sprawdzenia
    if (p.s >= e.length - (sharp ? 0.35 : 0.02) || (!sharp && e.length - p.s < this.inside(p, turn(e.headOut, n.headIn)) && dn > 0.1) || (p.lost > 1 && !sharp && e.length - p.s < 1.3) /* koniec odcinka leży tuż przy przeszkodzie */) { p.edge = n; p.s = clamp(dn, 0, Math.min(n.length, 1.5)); p.next = null; p.off = clamp(p.off, -this.wide(n), this.wide(n)); e = n; if (sharp) p.off = -p.off; this.want(n); if (n.room && n.shut) p.lost += 1; }
    // Kto utknął, zawraca; znika dopiero wtedy, gdy nikt nie patrzy.
    p.lost = p.v < 0.12 && !p.hold && p.heel > 0.3 ? p.lost + dt : Math.max(0, p.lost - dt * 0.5); if (p.lost > 4) { p.lost = 0; this.jammed(e); if (e.twin && !e.crossing) { this.reverse(p); p.dest = null; } if ((p.stuck = (p.stuck || 0) + 1) > 3 && !sim.seen(p.x, p.z)) { p.stuck = 0; p.live = false; p.x = 1e6; } }
  }
  // Kto utknął w tłoku, przeciska się: obraca bark i mija innych na styk (1 = zwykły odstęp).
  ciasno(p) { return p.lost > 0.6 ? Math.max(0.74, 1 - (p.lost - 0.6) * 0.26) : 1; }
  // Prędkość, przy której nie wejdzie w nikogo przez najbliższe 1–2 s; wynik w `orca`. (wx, wz) = zamierzona. Zwraca false, gdy w pobliżu nikogo nie ma.
  avoid(p, wx, wz, e, dt) {
    const L = this.close(p.x, p.z), O = orca, c = Math.cos(p.ang), s = Math.sin(p.ang), w = Math.hypot(wx, wz) || 1, f = p.role === 'stroller' ? 0.45 : 0, X = p.x + c * f, Z = p.z + s * f, r = size(p) + f * 0.35, vx = c * p.v, vz = s * p.v, tuz = this.ciasno(p); O.begin(); let n = 0, right = 0;
    for (let i = 0; i < L.length && O.n < 20; i++) {
      const o = L[i]; if (o === p || o.host === p || o.ghost || o === p.znaj?.kto || (o.trip && o.trip.state === 'inside')) continue; const h = o.role === 'stroller' ? 0.45 : 0, oc = Math.cos(o.ang ?? 0), os = Math.sin(o.ang ?? 0), rx = o.x + oc * h - X, rz = o.z + os * h - Z, q = rx * rx + rz * rz; if (q > 20) continue;
      const R = (r + size(o)) * (o.id >= 0 ? tuz : 1) + h * 0.35, u = (rx * wx + rz * wz) / w, ov = (o.v || 0) > 0.12 ? o.v : 0, sees = -(rx * oc + rz * os) > -0.15; if (u < -0.1 && q > R * R) continue; // kto idzie z tyłu, sam uważa
      if (!n) { if (e && (e.room ?? e.dry)) this.walls(p, e, O); n = 1; }
      const same = o.id >= 0 && ov && sees && o.mode === 'walk' && !o.trip && !o.hold, across = (rz * wx - rx * wz) / w; if (oc * wx + os * wz < -0.4 * w && ov && Math.abs(across) < R) right = Math.max(right, across < 0.12 ? 0.3 : 0); // z naprzeciwka: oboje schodzą na prawo
      O.other(rx, rz, vx, vz, oc * ov, os * ov, R, ov ? 2.2 : 1.3, Math.max(dt, 0.1), same ? 0.5 : 1);
    }
    if (!n) return false; if (right) { const a = wx; wx -= wz * right; wz += a * right; } O.solve(wx, wz, p.pace * 1.12); return true;
  }
  // Ściana, słupek i krawężnik po bokach: najwyżej tyle w bok, ile jest wolnych pasów.
  walls(p, e, O) {
    const q = e.point(clamp(p.s, 0, e.length), 0, this.q0 ??= {}), nx = -Math.sin(q.ang), nz = Math.cos(q.ang), o = (p.x - q.x) * nx + (p.z - q.z) * nz, S = p.s + 0.5; let a = 0, b = 0; while (a < 1.2 && this.open(e, S, o + a + BIN)) a += BIN; while (b < 1.2 && this.open(e, S, o - b - BIN)) b += BIN;
    if (a < 1.2) O.limit(nx, nz, (a + 0.05) / 0.9); if (b < 1.2) O.limit(-nx, -nz, (b + 0.05) / 0.9);
  }
  anchor(p) { p.kt = 0; p.kx = p.x; p.kz = p.z; p.ks = p.ke === p.edge ? Math.max(p.ks, p.s) : p.s; p.ke = p.edge; } // `ks` = najdalej, dokąd doszedł na tym odcinku
  // Punkt, za którym idzie. Po wewnętrznej stronie zakrętu przesunięta ścieżka cofa się za plecy, więc szuka punktu, który naprawdę leży z przodu.
  lead(p, e, n) {
    const q = (this.q1 ??= {}), end = e.length + (n ? n.length : 0); for (let k = 0, s = p.s + LEAD; ; k++, s += 0.4) { const over = s - e.length; if (over > 0 && n) n.point(Math.min(over, n.length), clamp(p.off, -this.wide(n), this.wide(n)), q); else e.point(Math.min(s, e.length), p.off, q); if (k > 7 || s >= end || (q.x - p.x) * Math.cos(q.ang) + (q.z - p.z) * Math.sin(q.ang) > 0.5) return q; }
  }
  // Ile wcześniej kończy zakręt ktoś, kto idzie po jego wewnętrznej stronie.
  inside(p, a) { return clamp(Math.abs(p.off) * Math.tan(Math.min(1.2, Math.abs(a) / 2)) + 0.5, 1.6, 4); }
  // Załamanie wewnątrz odcinka: gdy minął je po wewnętrznej, przechodzi na dalszą część ścieżki.
  bend(p, e) {
    if (e.p.length < 3) return; if (!e.kinks) { e.kinks = []; for (let i = 1, s = 0; i + 1 < e.p.length; i++) { const [a, b, c] = [e.p[i - 1], e.p[i], e.p[i + 1]], h = Math.atan2(c[1] - b[1], c[0] - b[0]), t = turn(Math.atan2(b[1] - a[1], b[0] - a[0]), h); s += Math.hypot(b[0] - a[0], b[1] - a[1]); if (Math.abs(t) > 0.3) e.kinks.push({ s, x: b[0], z: b[1], c: Math.cos(h), n: Math.sin(h), t }); } }
    for (const K of e.kinks) { if (p.s >= K.s || K.s - p.s > this.inside(p, K.t)) continue; const d = (p.x - K.x) * K.c + (p.z - K.z) * K.n; if (d > 0.1) p.s = Math.min(e.length, K.s + Math.min(d, 2.5)); }
  }
  // Czujki: czy na półtora metra przed nim da się przejść, a jeśli nie, w którą stronę najbliżej. Wybrana strona trzyma się do końca przeszkody, żeby nie dreptał w lewo i w prawo.
  // Pomysł z histogramu pola wektorowego (Borenstein, Koren 1991), uproszczony do kilkunastu kierunków.
  feel(p, e, tx, tz) {
    const D = Math.hypot(tx - p.x, tz - p.z), far = Math.min(1.5, D), a = Math.atan2(tz - p.z, tx - p.x), y = p.y, dry = (e.kerb || p.trip || p.next?.kerb) && !e.low && !this.wet(p.x, p.z, 0.15), S = this.sim; if (far < 0.3 || S.blocked(p.x, p.z, y)) { p.skos = 0; return; }
    if (p.przebij > 0) { p.przebij -= 0.1; p.skos = p.objazd = 0; return; }
    this.standing(p); const slup = !e.low && !this.posted(p.x, p.z, 0.02), free = (k) => { const c = Math.cos(a + k), s = Math.sin(a + k); for (let d = 0.3; d <= far + 0.01; d += 0.3) { const X = p.x + c * d, Z = p.z + s * d; if (S.blocked(X, Z, y) || (slup && this.posted(X, Z)) || this.among(p, X, Z) || (dry && this.wet(X, Z, 0.15))) return d - 0.3; } return far; };
    if (free(0) >= far - 0.31) { p.skos = 0; if (p.objazd < 0.4) { p.objazd = 0; if ((p.obok -= 0.1) < 0) p.strona = 0; } return; } if (p.objazd > 0.3 && this.prosto(p, p.ox, p.oz, e.low)) return; const way = this.detour(p, e, a); if (way > 0) return; if (way < 0) { p.skos = 0; p.objazd = 0; if (Math.abs(this.side(p)) > this.wide(e) + 0.7 && this.wroc(p)) return; p.czeka = 0.3; if (p.gap) p.file = 1.5; p.lost += this.st.length ? 0.13 : 0.42; return; } /* nigdzie nie ma przejścia: staje i po chwili zawraca */ let best = 0, top = 0.35;
    for (let k = 0.35; k < 2.3; k += 0.38) for (const g of p.strona === -1 ? [-1, 1] : [1, -1]) { const L = free(k * g); if (L < Math.min(0.6, far)) continue; const q = (L / far) * 1.6 - k * 0.45 + (g === p.strona ? 0.7 : 0) + 0.6; if (q > top) { top = q; best = k * g; } }
    p.skos = best; if (best) { p.strona = Math.sign(best); p.obok = 1; } else p.lost += 0.2;
  }
  // Kto stoi w pobliżu (czeka, rozmawia): obchodzi się go tak samo jak mebel.
  standing(p) { const L = (this.st ??= []); L.length = 0; for (const o of this.close(p.x, p.z)) if (o !== p && o !== this.me && o.host !== p && !o.ghost && (o.v || 0) < 0.12 && (o.hold || o.trip || o.spot || o.arrived || o.talks === 2 || o.mode !== 'walk') && Math.abs((o.y || 0) - p.y) < 1 && Math.abs(o.x - p.x) < 2.6 && Math.abs(o.z - p.z) < 2.6) L.push(o); return L; }
  among(p, x, z) { const m = size(p) + 0.2 - 0.08; for (const o of this.st) { let dx = x - o.x, dz = z - o.z, ex = p.x - o.x, ez = p.z - o.z; const R = m + (o.r ?? 0.3) - 0.2 - (o.gap || 0) / 2; if (o.gap) { const c = Math.cos(o.szyk ?? o.ang), q = -Math.sin(o.szyk ?? o.ang), h = o.gap / 2, a = clamp(dx * q + dz * c, -h, h), b = clamp(ex * q + ez * c, -h, h); dx -= a * q; dz -= a * c; ex -= b * q; ez -= b * c; } const d = dx * dx + dz * dz; if (d < R * R && d < ex * ex + ez * ez) return true; } return false; } // para stoi obok siebie, więc to odcinek, a nie duże koło
  // Objazd po siatce świata (pole 0,3 m, ±6,6 m): przeszukiwanie wszerz od osoby do pasa ścieżki 2,4–5,5 m dalej, także za końcem odcinka. Idzie do najdalszego punktu tej drogi, który widać wprost.
  detour(p, e, kier) {
    if (p.trip || this.objazdy <= 0) return 0; this.objazdy--; const H = 0.3, R = 22, W = 2 * R + 1, n = p.next, q = (this.q6 ??= {}), from = (this.bf ??= new Int16Array(W * W)), Q = (this.bq ??= new Int16Array(W * W)), cel = (this.bg ??= new Uint8Array(W * W)), ox = Math.floor(p.x / H) - R, oz = Math.floor(p.z / H) - R, dry = (e.kerb || n?.kerb) && !e.low && !this.wet(p.x, p.z, 0.15);
    const X = (k) => (ox + (k % W) + 0.5) * H, Z = (k) => (oz + Math.floor(k / W) + 0.5) * H, wolne = (k) => { const x = X(k), z = Z(k), v = this.pole(ox + (k % W), oz + Math.floor(k / W), x, z, p.y, e.low); return !(v & 1) && !(dry && v & 2) && !this.among(p, x, z); }, no = (x, z) => { const i = Math.floor(x / H) - ox, j = Math.floor(z / H) - oz; return i < 0 || j < 0 || i >= W || j >= W ? -1 : j * W + i; };
    cel.fill(0); let sa = 0; const kres = e.length + (n && !(n.crossing && p.passed !== n) ? n.length : 0), od = Math.min(2.4, Math.max(0.6, kres - p.s - 0.3)); for (let d = od; d <= 5.5 && p.s + d <= kres + 0.01; d += 0.25) { const over = p.s + d - e.length, E = over > 0 ? n : e, w = this.wide(E); for (let o = -w; o <= w + 0.01; o += 0.25) { E.point(over > 0 ? over : p.s + d, o, q); const k = no(q.x, q.z); if (k >= 0 && !cel[k]) { cel[k] = 1; sa++; } } } if (!sa) return 0;
    from.fill(-1); const s0 = R * W + R; let h = 0, t = 0, end = -1; Q[t++] = s0; from[s0] = s0; // w bok i na skos bez ścinania narożników; z zajętego pola (ktoś dotyka przeszkody) wolno wyjść
    while (h < t) { const k = Q[h++], i = k % W, j = Math.floor(k / W); if (cel[k] && k !== s0) { end = k; break; } for (let g = 0; g < 8; g++) { const a = i + DI[g], b = j + DJ[g], m = b * W + a; if (a < 0 || b < 0 || a >= W || b >= W || from[m] >= 0 || !wolne(m) || (g > 3 && !(wolne(j * W + a) && wolne(b * W + i)))) continue; from[m] = k; Q[t++] = m; } }
    if (end < 0) return -1; { let m = 0; for (let k = end; k !== s0; k = from[k]) m++; if (m * H > 9) return -1; } /* tak daleko dookoła nikt nie idzie */ for (let k = end; k !== s0; k = from[k]) { const x = X(k), z = Z(k), D = Math.hypot(x - p.x, z - p.z); let ok = true; for (let d = 0.25; d < D && ok; d += 0.25) { const m = no(p.x + ((x - p.x) * d) / D, p.z + ((z - p.z) * d) / D); ok = m === s0 || wolne(m); } if (ok || from[k] === s0) { if ((x - p.x) * Math.cos(kier) + (z - p.z) * Math.sin(kier) < -0.25 * D && p.lost < 2.4) return -1; /* do tyłu nikt nie obchodzi: poczeka, aż się zwolni */ p.ox = x; p.oz = z; p.objazd = Math.min(2.5, D / Math.max(0.6, p.pace) + 0.3); p.skos = 0; return 1; } }
    return 0;
  }
  // Co jest w polu siatki świata: 1 przeszkoda (bryła, słupek, drzewo), 2 jezdnia. Miasto stoi, więc wynik się pamięta.
  pole(i, j, x, z, y, low) { if (low) return this.sim.blocked(x, z, y) || this.posted(x, z, 0.05) ? 1 : 0; const M = (this.pola ??= new Map()), k = i * 65536 + j; let v = M.get(k); if (v === undefined) { if (M.size > 60000) M.clear(); v = (this.sim.blocked(x, z, 0) || this.posted(x, z, 0.05) ? 1 : 0) | (this.wet(x, z, 0.15) ? 2 : 0); M.set(k, v); } return v; }
  may(p, w) { return !(w.lit && this.sim.greenFor(w) <= 0) && this.sim.mayCross(p, w); } // także krótkie przejście tylko na zielonym
  hurry(e) { return this.sim.greenFor(e) < 3; }
  // Zdjęcie widoku (widoki.js) albo selfie na jego tle: staje na skraju chodnika od strony widoku, kilka sekund fotografuje i idzie dalej. Każdy najwyżej raz na trzy minuty.
  zdjecie(p, e, free, clear, at) {
    if ((p.role !== 'solo' && p.role !== 'pair') || p.razem || p.carry === 'cup' || p.stoi || e.low || this.czas - p.foto < 180) return false; const V = widok(p.x, p.z), sim = this.sim; if (!V || sim.rand() > V.k * (p.old ? 0.5 : 1)) return false;
    const q = e.point(Math.min(e.length, p.s + 1.6), 0), to = Math.atan2(V.z - q.z, V.x - q.x), o = (Math.sin(to - q.ang) >= 0 ? 1 : -1) * (this.wide(e) + 0.35), g = e.point(Math.min(e.length, p.s + 1.6), o); if (!free(g.x, g.z) || !clear(g.x, g.z)) return false;
    for (let d = 3; d < 45; d += 3) if (sim.wall?.(g.x + Math.cos(to) * d, g.z + Math.sin(to) * d, 0.3, 3)) return false; // coś zasłania
    const selfie = sim.rand() < 0.4; at(g.x, g.z, selfie ? turn(0, to + Math.PI) : to, 'foto', (selfie ? 6 : 4.5) + 5 * sim.rand()); p.goal.selfie = selfie; p.foto = this.czas; return true;
  }
  // Odskok przed deską: dopóki trwa, zastępuje zwykły krok. W drzwiach pojazdu i w środku nikt nie skacze, a siedzący tylko się odchyla.
  dodge(p, dt, P) {
    if (!p.live || p.free || p.trip?.state === 'inside') { p.leap = null; return false; } if (!p.leap && !this.fright.near(p)) return false;
    const had = p.leap, sits = p.arrived && p.goal?.what === 'sit', on = this.fright.step(p, 'leap', dt, 0.27 + p.gap / 2, { sits }); if (on && p.leap?.stage !== 'wait') { p.wst = p.chce = p.znaj = null; p.v = 0; p.turn = 0; p.lost = 0; return true; }
    if (had && !p.leap && p.edge && !sits) { const e = p.edge, q = e.point(clamp(p.s, 0, e.length), 0, this.q0 ??= {}); p.s = clamp(p.s + (p.x - q.x) * Math.cos(q.ang) + (p.z - q.z) * Math.sin(q.ang), 0, e.length); p.off = this.side(p); } return false;
  }
  update(dt, player) {
    this.tick++; this.czas = (this.czas ?? 0) + dt; this.looks = 10; this.objazdy = 4; const P = player ?? this.sim.player, sim = this.sim; this.survey(this.tick < 600 ? 110 : 45); /* ok. 0,012 ms na przekrój */ this.scout(P); this.cele.update(P);
    // Prędkość gracza z jego ruchu, żeby ustępowali mu z wyprzedzeniem.
    const m = (this.me ??= { x: P.x, z: P.z, X: P.x, Z: P.z, v: 0, ang: 0, r: 0.34 }), dx = P.x - m.X, dz = P.z - m.Z, sp = dt > 0 ? Math.hypot(dx, dz) / dt : 0; if (sp > 0.1 && sp < 14) m.ang = Math.atan2(dz, dx); m.v += ((sp < 14 ? sp : 0) - m.v) * 0.3; if (this.tick === 1 || sp * dt > 60) { this.fresh = 30; this.around = null; } else this.fresh--; // start albo skok w inne miejsce: od razu zapełnia okolicę
    m.X = P.x; m.Z = P.z; m.x = P.y > 2 ? 1e6 : P.x; m.z = P.z; // w locie nikt gracza nie omija
    if (!this.around || this.tick % 30 === 0) { this.around = []; this.total = 0; for (const c of this.cells.values()) { const d = Math.hypot(c.x - P.x, c.z - P.z); if (d > REACH) continue; const w = c.sum / (1 + (d / 60) ** 2); this.around.push({ c, w }); this.total += w; } this.quota = Math.round(Math.min(this.people.length, this.total * 0.075) * sim.share.people); }
    for (const l of this.used) l.length = 0; this.used.length = 0; this.fence++; this.dt = dt; this.board.update(); if (this.grid.size > 6000) this.grid.clear(); for (const p of this.people) if (p.live && p.trip?.state !== 'inside') { const k = key(p.x, p.z); let l = this.grid.get(k); if (!l) this.grid.set(k, (l = [])); if (!l.length) this.used.push(l); l.push(p); }
    const F = this.fright; F.begin(Math.min(dt, 0.1), P); F.holds(); if (this.rzeczy) for (const r of this.rzeczy.zawady()) this.zawada(r);
    this.pack.crowd((d) => { const k = key(d.x, d.z); let l = this.grid.get(k); if (!l) this.grid.set(k, (l = [])); if (!l.length) this.used.push(l); l.push(d); }); this.fence++;
    // Bliscy i widoczni co klatkę, dalecy co drugą, niewidoczni ok. 20 razy na sekundę, rozłożeni po numerze osoby; `owe` zbiera pominięty czas. Dzielniki 6, bo plan() działa co 6 klatek.
    const slowest = dt <= 0.0088 ? 6 : dt <= 0.0175 ? 3 : dt <= 0.034 ? 2 : 1;
    for (const p of this.people) {
      if (this.bez && p.live && !p.marsz && !p.trip && p.y > -0.5 && this.bez(p.x, p.z) && (this.bezT > 0 || !sim.seen(p.x, p.z))) { this.leave(p); p.live = false; p.x = 1e6; continue; } // trasa wyścigu z misji: zwykli przechodnie schodzą z niej poza kadrem
      if (p.marsz) { if (p.live) p.marsz.P.osoba(p, dt); continue; } // prowadzi go misja „Ostatnia małpka” (src/misje/protest/pochod.js)
      const far = Math.abs(p.x - P.x) + Math.abs(p.z - P.z) > 110, k = p.live && Math.abs(p.x - P.x) + Math.abs(p.z - P.z) > 45 && !sim.sighted(p, p.x, p.z) ? Math.max(slowest, far ? 2 : 1) : far ? 2 : 1;
      p.owe = (p.owe || 0) + dt; if ((this.tick + 600 - p.id) % k) continue; const d = k > 1 ? Math.min(0.1, p.owe) : Math.min(p.owe, dt + 0.05); p.owe = 0; this.rare = k > 1; if ((p.leap || F.list.length) && this.dodge(p, d, P)) continue; this.move(p, d); if (p.gap && p.live) szyk(p, d, p.free || p.trip?.state === 'inside');
    }
    this.pack.update(Math.min(dt, 0.1));
  }
}
