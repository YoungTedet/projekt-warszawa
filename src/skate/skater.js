// Fizyka deskorolki. Bez DOM i three.js, więc triki da się testować w Node (scripts/skate-test.mjs).
// Umiejętność siedzi w pięciu rzeczach: naładowanie ollie, złapanie deski, domknięcie obrotu, balans i łączenie trików w jedną linię.
import { teren } from '../obszar.js';
import { zbocze, opadanie } from './zbocze.js';
import { FLIPS, GRINDS, GRABS, describeAir, sideOf } from './tricks.js';
import { findLock, bend, fallTime, CONTACT } from './lock.js';
import { KERB } from './kerbs.js';
import { paceOf, contactOf, PACE } from './ruch.js';
import { onStairs } from './stand.js';
import { footing, rise } from './parked.js';
import { Upadek } from '../people/upadek.js';
import { stairLeap, gain, roof } from './leap.js';
import { hopOff } from './stopnie.js';
import { rurka, czekaj, nadRurka, nadQuarterem, zRurki, COPING } from './coping.js';

const PI = Math.PI, DEG = PI / 180;
export const TUNE = {
  gravity: 9.4, radius: 0.3, height: 1.75, step: 0.09,
  dive: 0.5, water: 0.5, // kałuża: strata prędkości przy wjeździe (m/s) i na każdym metrze wody (m/s)
  studIn: 0.45, studs: 0.12, studV: 2.8, // płytki z wypustkami: strata przy wjeździe (m/s), część prędkości na metrze, od tej prędkości mocny skręt (`studs` w LEVELS) kończy się glebą
  maxPush: 9.7, push: 3.1, roll: 0.1, air: 0.004, rush: 12, // do tylu m/s da się odpychać, siła odepchnięcia z miejsca, opór toczenia (m/s²) i powietrza (razy v²); od rush opór rośnie szybciej, więc na zjazdach kończy się na ok. 14 m/s
  popMin: 2.5, popRange: 1.6, chargeFull: 0.42, chargeHold: 0.32, // idealne wybicie: 0,42–0,74 s ładowania
  flickMin: 1.7, flickRange: 2.4, // wybicie gestem: większa różnica między niedbałym a pełnym
  spinMax: 5.4, spinWind: 2.6, spinAccel: 17, windSpin: 3.0,
  catchOk: 68 * DEG, catchPerfect: 25 * DEG, catchLock: 0.16, // po chybionym łapaniu tyle s nie da się złapać ponownie
  buffer: 0.18, coyote: 0.13, slideMin: 2.4, slideDrag: 6.2, hardLanding: 8.2, maxDrop: 6, tuck: 1.35, bonk: 2.4, // bufor klawiszy, wybicie tuż za krawędzią, powerslide, prędkość spadania, od której lądowanie jest coraz trudniejsze, największa różnica poziomów do ustania (m), prędkość głowy względem stropu, od której uderzenie kończy się glebą (m/s, bonk), wzrost skulonego
  landOk: 50 * DEG, landClean: 22 * DEG,
  manualPull: 2.7, manualGrow: 0.55, manualKick: 5.4, grabRelease: 0.12, // manual: ucieczka balansu, jej wzrost, siła W/S; grab puść najpóźniej tyle s przed ziemią
  link: 0.42, revertTime: 0.34, revertMin: 1.4, // tyle s po czystym lądowaniu manual lub revert dopisuje się do linii; czas i najmniejsza prędkość revertu
  limp: 6.2, // od tej siły (prędkość + dodatki) gleba może być bezwładna, a 2,5 wyżej jest zawsze
  runOut: 5.2, // wolniejsza wpadka kończy się zbiegnięciem z deski, szybsza upadkiem
  rampLaunch: 1.1, // o tyle m/s musi urwać się wznoszenie, żeby deska wyskoczyła z krawędzi rampy
  grass: 3, grassIn: 2.2, grassLand: 0.9, grassMax: 1.1, // trawa: od jakiego oporu (m/s²) nawierzchnia jest trawą; najszybszy wjazd i lądowanie bez gleby; prędkość toczenia
  grindReach: 0.7, crash: 2.4, bump: 3.2, soft: 1.5, brush: 0.21, // strata prędkości na przeszkodzie, od której jest gleba (bump: tuż po pierwszym odepchnięciu przy ścianie); grindReach: klawisz ślizgu w sterowaniu prostym: łapie z takiej odległości bez względu na kierunek
  skid: 6.2, // hamowanie ciała ślizgającego się po ziemi po glebie, m/s²
  aim: 30 * Math.PI / 180, // z zamiarem nos albo ogon wystarczy taki obrót deski, żeby ślizg wyszedł w poprzek; resztę domyka postać
  tip: 0.205, // odległość osi od środka deski (rider.js): gdy tor kończy się dalej przed krawędzią, przednia oś nie przeleciała i na krawędzi leży nos albo ogon
  swap: 0.3, turnHold: 0.2, exitHold: 0.18, // najkrótszy odstęp między zmianami rodzaju ślizgu, przytrzymanie gałki w bok
};
// Poziomy różnią się pomocą: łapaniem deski, przyciąganiem do krawędzi, balansem i prostowaniem przed lądowaniem. Fizyka jest ta sama, tylko hardcore wybija niżej.
//  catch: kto łapie deskę; reach: z jakiej odległości stopy trafiają na krawędź; bal: jak szybko ucieka balans; land i fix: dopuszczalny błąd kąta i ile z niego postać sama domyka;
//  okno: jak daleko od kółek w dół da się jeszcze złapać deskę (bez wpisu `TUNE.catchOk`);
//  save: od jakiej części obrotu deski udaje się ją jeszcze zdeptać; floor: najsłabsze wybicie; push: siła odepchnięcia; points: mnożnik punktów; leap: pomoc przy skoku nad schodami [najdalej tyle m przed krawędzią, najsłabsze wybicie].
export const LEVELS = {
  latwy: { name: 'Łatwy', catch: 'auto', reach: 0.4, near: 0.1, lift: 0.14, steep: 68 * DEG, pull: 45, bal: 0.2, land: 66 * DEG, fix: 60 * DEG, studs: 0.93, save: 0.72, floor: 0.75, pop: 1, push: 1.12, points: 0.7, leap: [1.1, 0.75] },
  normalny: { name: 'Normalny', catch: 'auto', reach: 0.36, near: 0.1, lift: 0.08, steep: 62 * DEG, pull: 28, bal: 0.6, land: 50 * DEG, fix: 42 * DEG, studs: 0.8, save: 0.9, floor: 0.15, pop: 1, push: 1, points: 1, leap: [0.8, 0.8] },
  hardcore: { name: 'Hardcore', catch: 'self', okno: 82 * DEG, reach: 0.38, near: 0.12, lift: 0.04, steep: 48 * DEG, pull: 22, bal: 0.9, land: 42 * DEG, fix: 24 * DEG, studs: 0.68, save: 2, floor: 0.12, pop: 0.905, push: 0.94, points: 1.5, leap: [0.6, 0.85] },
};
// Sterowanie proste (klawisze trików): deskę zawsze łapie się drugim naciśnięciem, chyba że poziom jest łatwy.
export const SIMPLE = { name: 'Proste', catch: 'self', reach: 0.36, near: 0.1, lift: 0.08, steep: 62 * DEG, pull: 28, bal: 1, land: TUNE.landOk, fix: 42 * DEG, studs: 0.8, save: 2, floor: 0.15, pop: 1, push: 1, points: 1, leap: [0.8, 0.8] };
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const nearest = (a, p) => a - Math.round(a / p) * p, ease = (t) => t * t * (3 - 2 * t);
const SOFT = new Set(['Deska niezłapana', 'Złapana bokiem', 'Utrata balansu', 'Za późno puszczona deska', 'Przez nos', 'Obrót niedokręcony', 'Obrót przekręcony']); // z tych wpadek da się zbiec

const rurkaZ = (g) => ({ zjazd: true, e: g.e, L: g.L, ux: g.ux, uz: g.uz, nx: -g.e.dol[0], nz: -g.e.dol[1] });

const SRODEK = { boardslide: 1, lipslide: 1 }, KONIEC = { noseslide: 'nose', tailslide: 'tail' };
export class Skater {
  constructor(world, edges, onEvent = () => {}) {
    this.world = world; this.emit = onEvent;
    this.grid = new Map(); this.ends = new Map(); // krawędzie według końców, do przejścia ślizgu na następną
    for (const e of edges) this.krawedz(e);
    this.score = 0; this.chce = null; /* rodzaj ślizgu z GRINDS, gdy zadanie właśnie tego wymaga (S.K.A.T.E., linie): obrót w dobrą stronę wystarcza, bez ruchu prawą gałką */ this.done = new Set(); this.rng = 1; this.surface = null; this.studs = null; /* studs(x, z, y) = czy pod kółkami są wypustki dla niewidomych (plytki.js) */ this.water = null; /* water(x, z) = metry od brzegu kałuży w głąb, 0 = sucho */ this.kerbs = null; this.tail = null; this.help = SIMPLE; this.goofy = false; // surface(x, z) = opór nawierzchni w m/s²
    this.place(0, 0, 0);
  }
  // Krawędzie dochodzą i znikają także w trakcie gry: przenoszone ławki (src/player/rzeczy.js).
  krawedz(e) {
    for (const Z of this.zajete ?? []) if (Z.test(e)) { Z.lista.push(e); return; }
    const k = `${Math.floor((e.ax + e.bx) / 40)},${Math.floor((e.az + e.bz) / 40)}`; if (!this.grid.has(k)) this.grid.set(k, []); this.grid.get(k).push(e);
    for (const [x, z] of [[e.ax, e.az], [e.bx, e.bz]]) { const q = `${Math.round(x * 5)},${Math.round(z * 5)}`; if (!this.ends.has(q)) this.ends.set(q, []); this.ends.get(q).push(e); }
  }
  bezKrawedzi(e) {
    const ta = (q) => q === e || (Math.abs(q.ax - e.ax) + Math.abs(q.az - e.az) + Math.abs(q.bx - e.bx) + Math.abs(q.bz - e.bz) < 0.04 && Math.abs(q.y - e.y) < 0.02), k = `${Math.floor((e.ax + e.bx) / 40)},${Math.floor((e.az + e.bz) / 40)}`; if (this.grid.has(k)) this.grid.set(k, this.grid.get(k).filter((q) => !ta(q)));
    for (const [x, z] of [[e.ax, e.az], [e.bx, e.bz]]) { const q = `${Math.round(x * 5)},${Math.round(z * 5)}`; if (this.ends.has(q)) this.ends.set(q, this.ends.get(q).filter((o) => !ta(o))); }
  }
  // Zajęte krawędzie: ktoś na nich siedzi (misje). `test(e)` wybiera krawędzie, także te, które dojdą później; zwraca funkcję, która je oddaje.
  zajmij(test) {
    const Z = { test, lista: [...new Set([...this.grid.values()].flat().filter(test))] }; for (const e of Z.lista) this.bezKrawedzi(e); (this.zajete ??= []).push(Z);
    return () => { const i = this.zajete.indexOf(Z); if (i < 0) return; this.zajete.splice(i, 1); for (const e of Z.lista) this.krawedz(e); };
  }
  rand() { this.rng = (this.rng * 16807) % 2147483647; return this.rng / 2147483647; }
  place(x, z, yaw, y = 0) {
    if (this.tail) this.commit();
    Object.assign(this, { x, y, z, soaked: false, onStuds: false, studT: 0, trawa: false, drga: 0, rubP: null, rubT: 0, rubS: 0, dir: yaw, v: 0, vy: 0, lean: 0, wind: 0, body: 0, spin: 0, switched: !!this.goofy, nollie: false, gest: false, grabId: null, softT: 0, boost: false, state: 'roll', climb: 0, pitch: 0, tilt: 0, slide: 0, wob: 0, impact: 0, buf: null, bufT: 0, held: null, next: null, nextT: 0, mongo: false, coy: 0, sink: 0, scrapeT: 0, takeSw: false, man: null, manT: 0, grabT: 0, grabbing: false, letGo: 9, lateF: false, lateB: false, charge: 0, charging: false, pushT: 0, lead: PACE.lead, sincePush: 9, pushV: 0, drag: 0, dragT: 0, rev: null, revT: 0, linkT: 0, lip: 0, backAir: false, quar: null, quarV: 0, quarSw: false, lipPop: null, overArm: false, land0: 0, miss: 0, loose: null, fall: null, lock: null, near: null, lockN: 0, left: null, shock: 0, hitN: 0, grindKey: 0, turnT: 0, best: { grind: 0, air: 0, man: 0 },
      flip: null, flips: [], line: [], ids: [], points: 0, quality: 1, bal: 0, balV: 0, grind: null, grindT: 0, regrind: 0, exitGoal: 0, exitSlide: false, airT: 0, bailT: 0, popY: y, peak: y, popped: false, combo: 1, idle: 9, landT: 9, prevCrouch: false, from: [x, z] });
  }
  get yaw() { return this.dir + this.body; }
  // Podłoże dla deski: posadzka świata, a na poziomie ulicy jeszcze profil krawężnika.
  ground(x, z, y, step) { const f = this.world.floor(x, z, y, step); return this.kerbs && Math.abs(f) < 0.01 ? f + this.kerbs.height(x, z) : f; }
  fwd(a = this.dir) { return [-Math.sin(a), -Math.cos(a)]; }

  // input: fwd, back, side (−1 lewo … 1 prawo), crouch, grab (trzymane); kick, heel, shove, varial, tre, grind, manual, revert (naciśnięte w tej klatce)
  update(input, dt) { if (!(dt >= 1e-3)) dt = 1e-3; if (!Number.isFinite(this.v)) this.v = 0;
    const n = Math.max(1, Math.ceil(dt * 120));
    let once = input;
    for (let i = 0; i < n; i++) { this.step(once, dt / n); once = { ...input, kick: false, heel: false, shove: false, varial: false, tre: false, grind: false, manual: false, revert: false, skip: false, flick: null, trick: null, catch: false }; }
  }
  step(inp, dt) {
    if (inp.flick && this.rev) this.held = inp.flick; else if (this.held && !this.rev) { if (this.state === 'roll') inp = { ...inp, flick: this.held, crouch: 0 }; this.held = null; } // wybicie w czasie revertu czeka na jego koniec
    if (inp.trick && this.state !== 'air') { this.next = inp.trick; this.nextT = 0.4; } else if (this.next) { if ((this.nextT -= dt) < 0) this.next = null; else if (this.state === 'air') { inp = { ...inp, trick: this.next }; this.next = null; } }
    this.idle += dt; this.landT += dt; this.sincePush += dt; this.pushT -= dt; this.grindT -= dt; this.regrind -= dt;
    this.gest = !!inp.gest; if (inp.grind || (inp.grindHold && this.state === 'air')) this.grindT = 0.3;
    const early = inp.kick ? 'kick' : inp.heel ? 'heel' : inp.shove ? 'shove' : inp.varial ? 'varial' : inp.tre ? 'tre' : null;
    this.bufT -= dt; this.wob = Math.max(0, this.wob - dt * 1.6); this.drga += ((this.onStuds && this.state === 'roll' ? Math.min(1, 0.25 + this.v / 6) * Math.min(1, this.v) : 0) - this.drga) * Math.min(1, dt * (this.onStuds ? 60 : 16)); /* drżenie deski na wypustkach, 0–1 */ this.impact *= Math.exp(-dt * 7);
    if (early && this.state !== 'air' && this.charging) { this.buf = early; this.bufT = TUNE.buffer; } // flip naciśnięty tuż przed wybiciem
    if (inp.manual) this.manT = 0.4; else this.manT -= dt;
    if (inp.revert) this.revT = 0.3; else this.revT -= dt;
    if (this.tail && (this.linkT -= dt) <= 0 && !this.rev) this.commit();
    if (this.state === 'off') { this.stepLoose(dt); return; }
    if (this.state === 'bail') { this.stepBail(dt, inp); if (this.people && !this.fall.rag && this.bailT < this.fall.walk) this.meet(); this.prevCrouch = inp.crouch; return; }
    if (this.idle > 2.2 && this.state === 'roll') this.combo = 1;
    // Ładowanie wybicia działa na ziemi i na krawędzi.
    if (this.state !== 'air') {
      if (inp.crouch && !this.prevCrouch) { this.charging = true; this.charge = 0; }
      if (this.charging) {
        this.charge += dt;
        this.wind += (inp.side - this.wind) * Math.min(1, dt * 5);
        if (inp.gest && !inp.crouch && !inp.flick) { this.charging = false; this.prevCrouch = false; } // gałka puszczona bez wybicia: tylko wyprostowanie
        else if (!inp.crouch && !this.rev) { this.charging = false; this.pop(inp); this.prevCrouch = false; return; }
      } else if (inp.flick && !this.rev) { this.charge = 0.05; this.pop(inp); return; } else this.wind *= Math.exp(-dt * 6);
    }
    this.prevCrouch = inp.crouch; if (!this.charging) this.relF = this.relB = false; else { this.relF ||= !inp.fwd; this.relB ||= !inp.back; } // puszczone w przysiadzie i wciśnięte od nowa też się liczy
    const lean = this.state === 'grind' ? GRINDS[this.grind.id].tilt ?? 0 : this.man ? (this.man.nose ? -0.24 : 0.24) + this.man.bal * -0.08 : 0;
    this.tilt += (lean - this.tilt) * Math.min(1, dt * 14);
    if (!teren.plasko) zbocze(this, dt);
    if (this.state === 'roll') this.stepRoll(inp, dt); else if (this.state === 'air') this.stepAir(inp, dt); else this.stepGrind(inp, dt); if (!teren.plasko) opadanie(this, this.state === 'air');
    this.rubT -= dt; if (this.rubT > 0.65 && this.state === 'roll') { const [fx, fz] = this.fwd(), q = this.rubS * 0.9 * dt; this.world.move(this, -fz * q, fx * q, this.y, TUNE.radius, TUNE.height, TUNE.step); } // bark odbija o kilkanaście centymetrów w bok
    if (this.people) this.meet();
  }
  // Człowiek, który nie zdążył odskoczyć: people(x, z, y) zwraca osobę w tym miejscu albo null. Szybko – gleba, wolno – deska staje. Odjechać od niego zawsze wolno.
  meet() {
    if (this.v < 0.05 || this.state === 'off') return; const down = this.state === 'bail', [fx, fz] = this.fwd(), d = down ? 0.15 : this.v > TUNE.soft ? 0.1 : 0.3, p = this.people(this.x + fx * d, this.z + fz * d, this.y);
    if (!p || (p.x - this.x) * fx + (p.z - this.z) * fz <= 0) return;
    // Otarcie: człowiek jest z boku toru, a nie na wprost. Bark o bark zwalnia, chwieje i lekko odpycha; każda osoba liczy się raz.
    if (!down && p === this.rubP && this.rubT > 0) return;
    if (!down && this.v > TUNE.soft && (this.state === 'roll' || this.state === 'air')) {
      const at = (o) => this.people(this.x + fx * (d + 0.25) + fz * o, this.z + fz * (d + 0.25) - fx * o, this.y) === p, a = at(TUNE.brush), b = at(-TUNE.brush);
      if (!(a && b)) { const side = a ? 1 : -1; this.rubP = p; this.rubT = 0.8; this.rubS = side; this.v *= 0.72; this.wob = 1; if (this.state === 'roll') this.dir -= side * 0.08; this.emit('brush', { side, person: p }); return; } // side: 1 = człowiek po lewej stronie jazdy
    }
    if (down) this.v = 0; else if (this.v > TUNE.soft || this.state !== 'roll') { const v = this.v; this.bail('Zderzenie z człowiekiem', { person: p }); this.v *= 0.1; if (this.state === 'bail') this.emit('knock', { person: p, v, dir: this.dir }); } else { this.v = 0; this.pushV = 0; }
  }

  // Siła wybicia: rośnie do pełnej, chwilę trzyma, po przetrzymaniu spada.
  power(c = this.charge) {
    if (this.gest) return Math.max(this.help.floor, (0.15 + 0.85 * Math.min(1, c / TUNE.chargeFull) ** 0.8) * (this.tempo ?? 1)); // gestem: czas przysiadu razy tempo wybicia
    if (c < TUNE.chargeFull) return 0.15 + 0.85 * (c / TUNE.chargeFull) ** 0.8;
    const over = c - TUNE.chargeFull - TUNE.chargeHold;
    return over <= 0 ? 1 : Math.max(0.45, 1 - over * 1.1);
  }
  pop(inp) {
    this.tempo = inp.flick?.k ?? 1; const nollie = !!inp.flick?.nollie;
    const p = this.power(), g = this.state === 'grind' ? this.grind : null; if (g?.e.coping && g.time < COPING.settle || czekaj(this, p, inp, TUNE.gravity)) return; // na łuku quartera wybicie czeka na rurkę
    const lift = Math.max(0, this.climb) * 0.45; this.climb = 0;
    this.vy = (this.gest ? TUNE.flickMin + TUNE.flickRange * p : TUNE.popMin + TUNE.popRange * p) * this.help.pop * (nollie ? 0.95 : 1);
    if (g) { const up = g.grade * g.sgn, cos = 1 / Math.sqrt(1 + up * up); this.vy = this.vy * 0.85 + this.v * up * cos; this.v *= cos; this.leaveGrind(); } else { this.startAir(); this.quality = this.gest ? 0.7 + 0.3 * p : p > 0.97 ? 1 : 0.55 + 0.4 * p; }
    if (!g) this.vy += lift;
    if (!g && !lift && !this.world.slope(this.x, this.z, this.y)) this.leapP = p;
    this.nollie = nollie; this.popped = true; this.spin = -this.wind * TUNE.windSpin;
    this.emit('pop', { power: p });
  }
  startAir() {
    Object.assign(this, { state: 'air', lock: null, leap: null, leapP: 0, near: null, lockN: 0, left: null, takeSw: this.switched, slide: 0, coy: 0, airT: 0, flip: null, flips: [], popY: this.y, peak: this.y, from: [this.x, this.z], popped: false, ramped: false, nollie: false, grabId: null, boost: false, backAir: false, quar: null, quarV: 0, lipPop: null, man: null, rev: null, pushV: 0, grabT: 0, grabbing: false, letGo: 9, noskiem: false, lateF: false, lateB: false, upF: !!this.relF, upB: !!this.relB, body: 0, spin: 0, quality: 1 });
  }

  advance(dt, k = 1) { // ruch poziomy; k = cosinus nachylenia, bo v liczymy wzdłuż powierzchni
    const [fx, fz] = this.fwd(), ox = this.x, oz = this.z;
    this.world.move(this, fx * this.v * k * dt, fz * this.v * k * dt, this.y, TUNE.radius, this.state === 'air' && this.vy < 0 && this.y < -0.3 ? TUNE.tuck : TUNE.height, TUNE.step); // spadając do przejścia, jeździec jest skulony i mieści się pod nadprożem
    const dx = (this.x - ox) / dt, dz = (this.z - oz) / dt, along = dx * fx + dz * fz, lost = this.v * k - along;
    this.hitN--;
    if (lost > 0.02 * this.v + 0.01) {
      this.shock = (this.hitN > 0 ? this.shock : 0) + lost; this.hitN = 4; // uderzenie w połowie kroku dzieli stratę na dwa kroki, więc liczy się suma
      const q = this.lock; if (q && this.state === 'air') { // bok murku zatrzymuje tylko ruch w poprzek: deska wznosi się tuż przy nim
        const push = (fx * q.ux + fz * q.uz) * this.v - (dx * q.ux + dz * q.uz); if (Math.abs(push) < 1.2 && this.y > this.lineY(q) - 0.75) { const sp = Math.hypot(dx, dz); if (sp > 0.2) this.face(Math.atan2(-dx, -dz)); this.v = sp; return; }
      }
      if (this.shock > (this.state === 'roll' && this.sincePush < 0.6 && this.v < 4 ? TUNE.bump : TUNE.crash)) { if (this.riser()) return this.bail('Schody', { up: true }); this.bail('Uderzenie', { near: this.state === 'air' ? this.near : null }); return; }
      const sp = Math.hypot(dx, dz);
      if (sp > 0.3 && this.state === 'roll') this.dir = Math.atan2(-dx, -dz);
      this.v = Math.min(this.v, sp / k);
    }
  }
  stepRoll(inp, dt) {
    if (this.revT > 0 && !this.rev && !this.man && !this.slide && this.v > TUNE.revertMin && this.landT > 0.06) this.startRevert(inp);
    if (inp.gest && inp.soft && !this.charging && this.v > 1.2) this.manT = 0.05;
    if (this.manT > 0 && !this.man && !this.rev && this.v > 1.2 && this.landT > 0.1) this.startManual(inp);
    else if (this.man && inp.manual) this.endManual();
    const g = this.world.slope(this.x, this.z, this.y);
    if (!g) { this.overArm = false; this.lipPop = null; } else if (!(inp.gest ? inp.over : inp.fwd)) this.overArm = true; // przelot na podest: klawisz wciśnięty dopiero na rampie; trzymany od rozbiegu nic nie zmienia
    this.braking = !!inp.back && !this.man && !this.rev && !this.charging && !this.slide && !inp.side; // tylko dla animacji: stopa szura po ziemi
    this.more = !!inp.fwd && !inp.back && !g && this.v < TUNE.maxPush; // będzie następne odepchnięcie (tylko dla animacji)
    if (inp.fwd && !inp.back && !g && !this.man && !this.rev && !this.charging && this.pushT <= 0 && this.v < TUNE.maxPush) { this.pushV = TUNE.push * (1 - this.v / (TUNE.maxPush + 1.1)) * this.help.push * (inp.mongo ? 0.9 : 1) * (1 + (paceOf(this.v) / 0.72 - 1) * Math.min(1, this.v / 3)); if (inp.goal) this.pushV = Math.min(this.pushV, Math.max(0.3, inp.goal - this.v)); if (this.v < 0.7) this.lead = PACE.start; else { this.lead = PACE.lead; this.pushV *= 0.96; } this.mongo = !!inp.mongo; this.pushT = paceOf(this.v); this.sincePush = 0; this.pushed = 0; this.pushTime = contactOf(this.v); this.toe = true; } // rzadsze odepchnięcia są mocniejsze, więc rozpędzanie trwa tyle samo; pierwsze z miejsca ma dawną siłę i zaczyna działać po 0,1 s, gdy ciężar idzie w przód; goal: prędkość, której spokojna jazda nie przekracza
    // Prędkość rośnie wtedy, gdy stopa pcha ziemię, a nie skokiem na początku ruchu.
    if (this.pushV) { if (this.charging || this.man) this.pushV = 0; else if (this.sincePush > (this.lead < PACE.lead ? 0.1 : PACE.lead)) { if (this.toe && this.sincePush > this.lead) { this.toe = false; this.emit('push'); } const k = Math.min(1, dt / this.pushTime); this.pushed = (this.pushed ?? 0) + k; this.v += this.pushV * Math.min(k, 1 - this.pushed + k); if (this.pushed >= 1) this.pushV = this.pushed = 0; } } else this.pushed = 0;
    if (this.surface && (this.dragT -= dt) <= 0) { this.dragT = this.v > 4 ? 0.05 : 0.1; this.drag = this.surface(this.x, this.z) || 0; }
    if (this.naTrawie(false, dt)) return;
    this.v = Math.max(0, this.v - (TUNE.roll + this.drag * Math.min(1, this.v / 2) + TUNE.air * this.v * this.v + 0.4 * Math.max(0, this.v - TUNE.rush) ** 2 + (inp.back && !this.man && !this.slide ? 5.5 + 0.3 * this.v : 0) + Math.abs(this.lean) * this.v * 0.035 + Math.abs(this.slide) * TUNE.slideDrag) * dt);
    // Kałuża: szarpnięcie przy wjeździe, potem woda zabiera część prędkości na każdym metrze; stanąć w niej nie sposób.
    const wet = this.water && Math.abs(this.y) < 0.06 ? this.water(this.x, this.z) > 0.02 : false;
    if (wet && (!this.soaked || this.landT < 0.02)) { this.emit('splash', { k: Math.min(1, this.v / 7) }); if (this.v > 2) { this.v -= TUNE.dive * Math.min(1, this.v / 4); this.wob = Math.max(this.wob, 0.25 + 0.3 * Math.min(1, this.v / 7)); } }
    if (wet && this.v > 1.2) this.v = Math.max(1.2, this.v * Math.exp(-TUNE.water * dt)); this.soaked = wet;
    // Płytki z wypustkami: szarpnięcie, drżenie i terkot. Kółka ustawione skosem haczą o wypustki, więc mocny skręt lub powerslide kończy się glebą.
    const studs = !!this.studs?.(this.x, this.z, this.y);
    if (studs) {
      if (!this.onStuds) { this.studT = 0; if (this.v > 0.6) { this.emit('plytki', { k: Math.min(1, this.v / 7) }); this.v -= TUNE.studIn * Math.min(1, this.v / 4); } }
      this.studT += dt; if (this.v > TUNE.studV && this.studT > 0.03 && (Math.abs(this.lean) > this.help.studs || Math.abs(this.slide) > 0.55)) { this.onStuds = false; return this.bail('Płytki dla niewidomych', { slide: Math.abs(this.slide) > 0.55 }); }
      if (this.v > 1) this.v = Math.max(1, this.v * Math.exp(-TUNE.studs * this.v * dt)); this.wob = Math.max(this.wob, 0.32 * Math.min(1, this.v / 5));
    }
    this.onStuds = studs;
    // Powerslide: hamowanie ze skrętem stawia deskę w poprzek i zdziera prędkość.
    const want = inp.back && inp.side && !this.man && !this.rev && !this.charging && this.v > (this.slide ? 1 : TUNE.slideMin) ? Math.max(-1, Math.min(1, inp.side * 1.4)) : 0;
    if (want && !this.slide) this.emit('slide');
    this.slide += (want - this.slide) * Math.min(1, dt * (want ? 11 : 9)); if (!want && Math.abs(this.slide) < 0.03) this.slide = 0;
    this.body = -this.slide * 1.25;
    if (this.rev) { // obrót na przednich kółkach o 180° bez odrywania deski od ziemi
      const R = this.rev; R.t += dt; this.body = R.dir * PI * ease(Math.min(1, R.t / TUNE.revertTime)); this.v *= Math.exp(-dt * 0.45);
      if (R.t >= TUNE.revertTime) { this.rev = null; this.body = 0; this.switched = !this.switched; if (R.linked) { if (this.manT > 0 && this.v > 1.2) this.startManual(inp); else this.bank(); } }
    }
    if (this.man && !this.stepManual(inp, dt)) return;
    // Skręt wchodzi miękko, a puszczony klawisz szybko prostuje deskę.
    this.lean += (inp.side * (this.charging ? 0.22 : this.slide ? 0.45 : this.rev ? 0.35 : 1) - this.lean) * Math.min(1, dt * (inp.side ? 6.5 : 10));
    this.dir -= this.lean * dt * (this.v < 0.4 ? 1.9 : 2.3 / (1 + this.v * 0.13 + 0.012 * Math.max(0, this.v - 6) ** 2)); // im szybciej, tym szerszy łuk
    // Rampa: grawitacja hamuje pod górę, rozpędza w dół i ściąga na bok przy jeździe skosem.
    let cos = 1;
    if (g) {
      let [fx, fz] = this.fwd(); const up = g[0] * fx + g[1] * fz, side = -g[0] * fz + g[1] * fx;
      cos = 1 / Math.sqrt(1 + up * up);
      this.v -= TUNE.gravity * up * cos * dt; if (inp.pump && up < -0.05 && this.v < TUNE.rush) this.v += 2.6 * Math.min(1, -up * 2) * dt; this.dir += (TUNE.gravity * side * cos * dt * (g[2] && up > 0 ? COPING.steer : 1)) / Math.max(1.2, this.v); // pod quarter tor zostaje prawie prosty
      if (this.v < 0) { this.v = -this.v; this.dir = wrap(this.dir + PI); this.switched = !this.switched; this.pitch = -this.pitch; this.lean = 0; this.pushT = this.pushV = 0; this.emit('fakie'); }
    }
    if (this.kerbs && !g && this.y < 0.2 && this.y > -0.3 && !this.kerbAhead(inp, dt)) return;
    this.advance(dt, cos);
    if (this.state !== 'roll' || this.steps(dt)) return;
    const f = this.world.floor(this.x, this.z, this.y, TUNE.step), was = this.climb, climb = (f - this.y) / dt;
    if (this.kerbs && !g && Math.abs(f) < 0.01 && this.y < 0.2) { // krawężnik: łagodnie pod górę po skosie, a z kamienia deska spada na jezdnię
      const k = this.kerbs.height(this.x, this.z), [fx, fz] = this.fwd(); if (this.y > k + 0.004) { this.sink -= TUNE.gravity * dt; this.y = Math.max(k, this.y + this.sink * dt); if (this.y === k) { if (this.sink < -0.5) { this.impact = Math.min(0.45, -this.sink / 5); this.emit('kerb', { k: this.impact }); } this.sink = 0; } } else { this.y = Math.min(k, this.y + dt * Math.max(0.8, this.v * 0.6)); this.sink = 0; } // koła wtaczają się na niski próg, zamiast przeskakiwać
      const tip = Math.atan((this.kerbs.height(this.x + fx * 0.2, this.z + fz * 0.2) - this.kerbs.height(this.x - fx * 0.2, this.z - fz * 0.2)) / 0.4); this.climb = 0; this.pitch += (Math.max(-0.3, Math.min(0.3, tip)) - this.pitch) * Math.min(1, dt * 20); return;
    }
    const c = was > 0.05 && climb < was - 0.02 ? rurka(this, g) : null, over = this.overArm && !!(inp.gest ? inp.over : inp.fwd);
    if (c && !over && f >= c.e.y - 0.004) { const p = this.charging && !inp.gest ? this.power() : 0; if (inp.gest && this.charging) this.charge = Math.max(this.charge, 0.05); const h = this.charge; nadRurka(this, c, was, p, inp.side); this.charge = h; if (this.state === 'air') this.emit('pop', { power: 0.4 + Math.max(p, 0) * 0.6 }); return; }
    if (was > 0.4 && was - climb > TUNE.rampLaunch) { // koniec rampy: rozpęd niesie dalej w górę
      // Puszczenie spacji na samej krawędzi dokłada wybicie. Quarter z rurką obsługuje coping.js, tu zostaje przelot na podest i rampy bez rurki.
      const p = this.charging && !inp.gest ? this.power() : 0, h = this.charging ? this.charge : 0;
      this.charging = false; this.v = Math.max(0.3, Math.sqrt(Math.max(0, this.v * this.v - was * was))); this.startAir(); this.vy = was + p * 1.3; this.climb = 0; this.popped = true; this.ramped = true; this.boost = !!inp.gest; this.charge = h;
      this.emit('pop', { power: 0.4 + p * 0.6 });
    } else if (this.y > f + 0.05) { const c = this.charging ? this.charge + 1e-6 : 0, s = this.spin; this.charging = false; this.charge = c; this.climb = 0; this.startAir(); this.vy = 0; this.coy = c; this.spin = s; } else { this.climb = Math.max(-8, Math.min(8, climb)); this.y = f; }
    this.pitch += (Math.atan(g ? (() => { const [fx, fz] = this.fwd(); return g[0] * fx + g[1] * fz; })() : 0) - this.pitch) * Math.min(1, dt * 22);
  }

  // Stopnie tuż przed kółkami, wyższe od deski.
  riser() { const [fx, fz] = this.fwd(); return [0.28, 0.45].some((d) => { const x = this.x + fx * d, z = this.z + fz * d, f = this.world.floor(x, z, this.y, 0.26); return f > this.y + 0.03 && onStairs(this.world, x, z, f); }); }
  // Schody nie są do jazdy: w dół deska zlatuje z pierwszego stopnia, a od dołu przednie kółka stają na podstopnicy. Zwraca true, gdy krok jazdy jest skończony.
  steps(dt) {
    if (!this.world.stairs) return false;
    if (this.noseIn()) return true;
    if (onStairs(this.world, this.x, this.z, this.world.floor(this.x, this.z, this.y, TUNE.step))) { if ((this.stairT = (this.stairT ?? 0) + dt) > (this.charging ? TUNE.coyote : 0.05)) { this.bail('Schody'); return true; } return false; } // tuż za krawędzią można się jeszcze wybić
    this.stairT = 0; if (this.climb > 0.02 || !this.riser()) return false;
    if (this.v < KERB.soft) { const [fx, fz] = this.fwd(); if (this.v > 0.25) { this.wob = 1; this.emit('kerb', { k: 0.3, stop: true }); } this.v = 0; this.pushV = 0; this.x -= fx * 0.02; this.z -= fz * 0.02; return true; }
    this.bail('Schody', { up: true }); return true;
  }

  // Najazd na stopnie pod małym kątem: w przysiadzie deska wchodzi osiami na nosek (jak slappy na krawężniku), a bez niego od dołu ociera się i jedzie wzdłuż.
  noseIn() {
    if (this.v < 2.6 || this.man || this.climb > 0.02) return false; const [fx, fz] = this.fwd(); let best = null, bd = 0.42;
    for (const e of this.around()) {
      if (!e.step || e.y < this.y - 0.03 || e.y > this.y + 0.3) continue; const L = Math.hypot(e.bx - e.ax, e.bz - e.az), ux = (e.bx - e.ax) / L, uz = (e.bz - e.az) / L, t = (this.x - e.ax) * ux + (this.z - e.az) * uz, lat = (this.x - e.ax) * uz - (this.z - e.az) * ux, vl = fx * uz - fz * ux;
      if (t < 0 || t > L || lat * vl > 0 || Math.abs(vl) < 0.05 || Math.abs(lat) > bd) continue; bd = Math.abs(lat); best = { e, L, ux, uz, t: Math.min(L - 0.02, Math.max(0.02, t)), sgn: Math.sign(fx * ux + fz * uz) || 1, ang: Math.asin(Math.min(1, Math.abs(vl))) / DEG, side: Math.sign(lat) || 1 };
    }
    if (!best) return false; const q = best;
    if (this.charging && this.charge > 0.12 && q.ang > 3 && q.ang < KERB.slappy && bd < 0.36) { this.charging = false; this.from = [this.x, this.z]; this.lateF = this.lateB = false; this.flips = []; this.popped = false; this.takeSw = this.switched; this.quality = 0.9; this.startGrind({ ...q, miss: 0.3, slappy: true }); return true; }
    if (q.e.y > this.y + 0.04 && q.ang < KERB.scrape && bd < 0.3) { this.dir = Math.atan2(-q.ux * q.sgn, -q.uz * q.sgn); this.v *= 0.99; this.lean *= 0.4; this.x += q.uz * q.side * 0.02; this.z -= q.ux * q.side * 0.02; if (!(this.scrapeT > 0)) { this.scrapeT = 0.35; this.wob = Math.max(this.wob, 0.35); this.emit('kerb', { k: 0.2, scrape: true }); } this.scrapeT -= 1 / 60; }
    return false;
  }

  // Lico krawężnika przed przednimi kółkami. Zwraca false, gdy krok jazdy jest skończony (gleba, zatrzymanie, wejście w ślizg).
  kerbAhead(inp, dt) {
    const [fx, fz] = this.fwd(), n = 0.24, m = n + this.v * dt + 0.01, q = this.kerbs.cross(this.x + fx * 0.05, this.z + fz * 0.05, this.x + fx * m, this.z + fz * m); this.scrapeT -= dt;
    if (!q || q.h < KERB.trip || this.y > q.h - 0.045) return true;
    const along = fx * q.ux + fz * q.uz, sgn = Math.sign(along) || 1, ang = Math.acos(Math.min(1, Math.abs(along))) / DEG, hit = this.v * Math.sin(ang * DEG);
    if (this.man && !this.man.nose && ang > 12) return true; // nos w górze: przednie kółka już są nad kamieniem
    // Slappy: przysiad przy płytkim najeździe wciąga osie na kamień bez wyskoku.
    if (this.charging && this.charge > 0.12 && q.h >= KERB.grind && ang > 5 && ang < KERB.slappy && this.v > 2.6) { const e = this.kerbEdge(this.x + fx * n, this.z + fz * n); if (e) { this.charging = false; this.from = [this.x, this.z]; this.lateF = this.lateB = false; this.flips = []; this.popped = false; this.takeSw = this.switched; this.quality = 0.9; this.startGrind({ ...e, sgn: Math.sign(fx * e.ux + fz * e.uz) || 1, miss: 0.3, slappy: true }); return false; } }
    if (ang < KERB.scrape || (hit < KERB.soft && ang < 50)) { // koła ocierają się o kamień i deska zsuwa się wzdłuż niego
      this.dir = Math.atan2(-q.ux * sgn, -q.uz * sgn) + sgn * 0.02; this.v *= Math.cos(ang * DEG) * 0.99; this.lean *= 0.4; this.x += q.uz * 0.012; this.z -= q.ux * 0.012; if (this.scrapeT <= 0 && ang > 3) { this.scrapeT = 0.35; this.wob = Math.max(this.wob, 0.35); this.emit('kerb', { k: 0.2, scrape: true }); } return true;
    }
    if (hit < KERB.soft) { if (this.v > 0.25) { this.wob = 1; this.emit('kerb', { k: 0.3, stop: true }); } this.v = 0; this.pushV = 0; this.x -= fx * 0.02; this.z -= fz * 0.02; return true; }
    this.bail('Krawężnik'); return false;
  }
  // Opadanie na lico krawężnika z za krótkiego skoku.
  kerbClip(dt) {
    const [fx, fz] = this.fwd(), m = 0.2 + this.v * dt, q = this.kerbs.cross(this.x + fx * 0.05, this.z + fz * 0.05, this.x + fx * m, this.z + fz * m); if (!q || q.h < KERB.trip || this.y > q.h - 0.05 || this.lock || this.world.floor(this.x + fx * m, this.z + fz * m, this.y, 0.02) < -0.15) return true; // nad otworem schodów krawężnika nie ma
    const hit = this.v * Math.abs(fx * q.uz - fz * q.ux); if (hit < KERB.soft) return true; this.bail('Krawężnik', { short: true }); return false;
  }
  hopped() { const f = this.from, q = f && this.kerbs?.cross(f[0], f[1], this.x, this.z); return !!q && q.h >= KERB.trip; } // skok z jezdni na chodnik
  kerbEdge(x, z) { let best = null, bd = 0.35; for (const e of this.around()) { if (!e.kerb) continue; const L = Math.hypot(e.bx - e.ax, e.bz - e.az), ux = (e.bx - e.ax) / L, uz = (e.bz - e.az) / L, t = (x - e.ax) * ux + (z - e.az) * uz, d = Math.abs((x - e.ax) * uz - (z - e.az) * ux); if (t > -0.05 && t < L + 0.05 && d < bd) { bd = d; best = { e, L, ux, uz, t: Math.min(L - 0.01, Math.max(0.01, t)) }; } } return best; }

  stepAir(inp, dt) {
    this.airT += dt;
    // Pochylenie deski w locie: z quartera wraca pod kątem rampy, a przed każdą pochyłością deska ustawia się równolegle do niej.
    let aim = this.backAir ? this.lip * (0.4 + 0.6 * Math.min(1, Math.abs(this.vy) / this.vy0)) : 0;
    if (this.vy < 0 && !this.backAir) { const f = this.world.floor(this.x, this.z, this.y, 0.02); if (this.y - f < 0.7) { const g = this.world.slope(this.x, this.z, f); if (g) { const [fx, fz] = this.fwd(); aim = Math.atan(g[0] * fx + g[1] * fz); } } }
    this.pitch += (aim - this.pitch) * Math.min(1, dt * (aim ? 9 : 5));
    // W i S liczą się w locie dopiero po ponownym naciśnięciu: trzymane od odpychania nie zmieniają triku.
    if (inp.gest) { /* o nosie i ogonie decyduje prawa gałka */ } else if (!inp.fwd) this.upF = true; else if (this.upF) this.lateF = true;
    if (inp.gest) { /* jw. */ } else if (!inp.back) this.upB = true; else if (this.upB) this.lateB = true;
    const air = nadQuarterem(this, inp, TUNE.gravity);
    this.grabbing = !!inp.grab && !this.flip && this.popped && this.airT > 0.08 && !air?.drop; this.letGo += dt;
    if (this.grabbing) { this.grabT += dt; this.letGo = 0; if (inp.grabId && (this.grabT < 0.18 || !this.grabId)) this.grabId = inp.grabId; }
    const over = roof(this.world, this.x, this.y, this.z); // strop nad głową przed tym krokiem
    this.vy -= TUNE.gravity * dt; this.y += this.vy * dt; this.peak = Math.max(this.peak, this.y);
    // Spacja puszczona tuż za krawędzią nadal wybija.
    if (this.boost) { if (this.airT > (this.quar ? COPING.late : 0.16)) this.boost = false; else if (inp.flick) { this.boost = false; this.tempo = inp.flick.k; const p = this.power(); this.vy += p * (this.quar ? COPING.pop : 1.3) * this.help.pop; this.nollie = inp.flick.nollie; this.emit('pop', { power: p }); } }
    if (this.coy && inp.gest && !inp.flick) { if (this.airT >= TUNE.coyote) this.coy = 0; } else if (this.coy) { this.tempo = inp.flick?.k ?? 1; if (!inp.crouch && this.airT < TUNE.coyote) { const p = this.power(this.coy); this.vy = TUNE.popMin + TUNE.popRange * p; this.popped = true; this.quality = p > 0.97 ? 1 : 0.55 + 0.4 * p; this.coy = 0; this.emit('pop', { power: p }); } else if (this.airT >= TUNE.coyote) this.coy = 0; }
    // Nowy ruch gałki w górę lub w dół to zamiar na każdy ślizg. Gałka zostawiona po wybiciu nic nie znaczy: o ślizgu decyduje wtedy sam lot.
    if (inp.gest) { const w = inp.fresh === false ? null : inp.soft ?? inp.want; if (w) { this.lateF = w === 'nose'; this.lateB = !this.lateF; } if (inp.soft && this.vy < 0) this.manT = 0.1; }
    // Obrót ciała: im lepszy zamach przed wybiciem, tym większa prędkość maksymalna.
    const wound = Math.max(0, this.wind * inp.side), max = (TUNE.spinMax + TUNE.spinWind * wound) * (inp.gest ? Math.abs(inp.side) : 1);
    if (this.exitSlide) { const e = this.exitGoal - this.body; this.spin = Math.sign(e) * Math.min(6, Math.abs(e) * 12); }
    else if (!air?.still && inp.side && !(inp.gest && Math.abs(inp.side) < 0.25)) this.spin += Math.sign(-inp.side * max - this.spin) * Math.min(TUNE.spinAccel * dt, Math.abs(-inp.side * max - this.spin));
        else {
          // Bez klawisza ciało samo domyka mały brakujący kąt, dużego błędu nie naprawi.
          this.spin *= Math.exp(-dt * 5.5);
          const miss = nearest(this.body, PI), far = Math.abs(miss), aimed = this.lock && (this.lateF || this.lateB);
          if (this.lock && far > (aimed ? 20 : 30) * DEG) { this.spin = 0; this.body += (Math.sign(miss) * PI / 2 - miss) * Math.min(1, dt * 9); } // nad krawędzią zaczęty obrót się nie cofa: deska sama staje w poprzek
          else if (air?.any ? far < air.fix : (this.vy < 0 || air?.still) && far < (air?.fix ?? this.help.fix)) this.body -= miss * Math.min(1, dt * (air?.rate ?? 5));
        }
    this.body += this.spin * dt; if (Math.abs(this.spin) > 1) this.lastTurn = Math.sign(this.spin);
    this.stepFlip(inp, dt);
    this.seek(dt);
    if (this.lock) this.leap = null; else if (this.leapP) this.leap = stairLeap(this.world, this, this.leapP, TUNE); this.leapP = 0; // najazd na poręcz nie dostaje pomocy
    if (this.leap?.add) this.v += this.leap.add * (gain(this.airT) - gain(this.airT - dt));
    this.advance(dt);
    if (this.state !== 'air' || this.head(over, dt) || this.touchEdge()) return;
    if (this.kerbs && this.y < 0.2 && this.y > -0.3 && this.vy < 0 && !this.kerbClip(dt)) return;
    const f = this.ground(this.x, this.z, this.y - this.vy * dt, 0.02);
    if (this.y <= f) { this.y = f; if (f > 0.3 && this.world.water?.(this.x, this.z)) this.bail('Kąpiel w fontannie'); else this.land(); }
  }
  // Głowa skulonego jeźdźca pod stropem korytarza. Liczy się prędkość względem stropu, bo nad schodami strop opada: mocne uderzenie to gleba, muśnięcie tylko dociska w dół.
  head(over, dt) {
    const c = roof(this.world, this.x, this.y, this.z); if (this.y + TUNE.tuck <= c) return false;
    const drop = Number.isFinite(over) ? (c - over) / dt : 0, hit = this.vy - drop; this.y = c - TUNE.tuck;
    if (hit < TUNE.bonk) { this.vy = Math.min(this.vy, drop, 0); return false; }
    this.vy = Math.min(0, drop) * 0.3 - 0.6; this.v *= 0.45; this.bail('Sufit'); return true;
  }
  stepFlip(inp, dt) {
    if (inp.trick) { const { id, q } = inp.trick; if (id && !this.flip && !this.flips.length && this.popped && !this.grabbing) { this.flip = { type: id, ang: 0, lock: 0, q }; this.emit('flip', { type: id }); } else if (!id && this.airT < 0.15) this.quality *= q; return; }
    if (this.bufT > 0 && this.buf && !this.flip && this.popped && this.airT > 0.02) { this.flip = { type: this.buf, ang: 0, lock: 0 }; this.emit('flip', { type: this.buf }); this.buf = null; return; }
    const key = inp.catch ? 'catch' : inp.kick ? 'kick' : inp.heel ? 'heel' : inp.shove ? 'shove' : inp.varial ? 'varial' : inp.tre ? 'tre' : null;
    if (!this.flip) {
      if (key && key !== 'catch' && this.popped && !this.grabbing && this.airT > 0.02) { this.flip = { type: key, ang: 0, lock: 0 }; this.emit('flip', { type: key }); }
      return;
    }
    const F = FLIPS[this.flip.type];
    this.flip.ang += (F.period / F.time) * (this.flip.q ? 0.7 + 0.3 * this.flip.q : 1) * dt; // niedbały gest kręci deską wolniej
    this.flip.lock -= dt;
    if (this.help.catch === 'auto' && this.flip.ang >= F.period) { const q = this.flip.q ?? 0.95; this.quality *= q; this.flips.push({ type: this.flip.type, turns: 1 }); this.flip = null; this.emit('catch', { perfect: q > 0.92, auto: true }); return; }
    if (!key || this.flip.lock > 0 || this.flip.ang < F.period * 0.55) return;
    // Drugie naciśnięcie = łapanie deski stopami. Liczy się, jak blisko kółka są ziemi.
    const err = nearest(this.flip.ang, F.period) * (PI * 2 / F.period), turns = Math.round(this.flip.ang / F.period);
    const okno = this.help.okno ?? TUNE.catchOk; if (Math.abs(err) > okno) { this.miss = (err / (PI * 2)) * F.time; this.emit('missCatch', { early: err <= 0, off: Math.abs(this.miss) }); this.flip.bad = true; this.flip.lock = TUNE.catchLock; this.quality *= 0.7; return; }
    const perfect = Math.abs(err) < TUNE.catchPerfect;
    this.quality *= perfect ? 1 : 1 - 0.45 * ((Math.abs(err) - TUNE.catchPerfect) / (okno - TUNE.catchPerfect)); this.quality *= this.flip.q ?? 1;
    this.flips.push({ type: this.flip.type, turns }); this.flip = null;
    this.emit('catch', { perfect });
  }

  record({ ids, names, points }, q = 1) { this.points += points * q * this.fresh(ids); this.ids.push(...ids); this.line.push(...names); }
  // Powtórka tego samego triku w jednej linii daje połowę, potem ćwierć punktów.
  fresh(ids) { return ids.length ? 0.5 ** Math.max(0, Math.min(...ids.map((i) => this.ids.filter((q) => q === i).length))) : 1; }
  get mult() { return 1 + 0.25 * Math.max(0, new Set(this.line).size - 1); }
  airTrick(half) { return describeAir({ half, sw: this.takeSw, flips: this.flips, height: this.peak - this.popY, popped: this.popped, ramped: this.ramped, nollie: this.nollie, other: this.takeSw !== this.goofy, grab: this.grabT, grabName: this.grabId ? GRABS[this.grabId] : this.lateF ? 'Nose' : this.lateB ? 'Tail' : this.body > 0.6 ? 'Melon' : 'Indy' }); }

  // Trawa: kółka zapadają się w ziemi. Szybki wjazd i lądowanie po skoku kończą się glebą, a powoli da się po niej tylko przetoczyć.
  naTrawie(lot = false, dt = 1 / 60) {
    const t = lot && this.surface ? this.surface(this.x, this.z) >= TUNE.grass : this.drag >= TUNE.grass; if (!t) { this.trawa = false; return false; } const nowa = !this.trawa; this.trawa = true;
    if (this.v > (lot ? TUNE.grassLand : TUNE.grassIn) && (nowa || lot)) { this.bail('Trawa', { land: lot }); return true; }
    if (!lot && this.v > TUNE.grassMax) this.v = Math.max(TUNE.grassMax, this.v - 7 * dt); return false;
  }
  land() {
    if (onStairs(this.world, this.x, this.z, this.y)) { this.impact = this.land0 = Math.min(1, -this.vy / 7); if (this.noskiem && this.y > this.popY - 2.2) { if (this.flips.length || this.line.length) this.bank(true); return this.bail('Schody', { grind: true }); } return this.bail('Schody', { land: true }); }
    if (this.naTrawie(true)) { this.impact = this.land0 = Math.min(1, -this.vy / 7); return; }
    if (this.flip && this.flip.ang / FLIPS[this.flip.type].period > this.help.save) { this.flips.push({ type: this.flip.type, turns: 1 }); this.quality *= 0.6; this.flip = null; }
    if (this.flip) return this.bail(this.flip.bad ? 'Złapana bokiem' : 'Deska niezłapana', { flip: this.flip.type, turn: this.flip.ang / FLIPS[this.flip.type].period, off: this.miss, self: this.help.catch === 'self' });
    this.impact = this.land0 = Math.min(1, -this.vy / 7); this.prevCrouch = false; // przytrzymana spacja od razu ładuje następne wybicie
    // Wysokość liczy się od miejsca wybicia do ziemi; po wylocie z rampy od szczytu lotu bez zwykłego ollie. deep: 0 do ok. 3,6 m spadania od szczytu, 1 przy 6 m różnicy poziomów.
    const [hx, hz] = this.fwd(), foot = [-0.35, -0.2, -0.08, 0, 0.08, 0.2, 0.35].some((k) => { const X = this.x + hx * k, Z = this.z + hz * k; return onStairs(this.world, X, Z, this.world.floor(X, Z, this.y, 0.25)); }), slope = foot ? null : this.world.slope(this.x, this.z, this.y); // tuż przy stopniach podłoga jest płaska, choć bryła schodów ma nachylenie
    const flat = !slope, drop = Math.max(this.popY - this.y, this.peak - this.y - 1.3), v6 = Math.sqrt(2 * TUNE.gravity * (TUNE.maxDrop + 0.9));
    if (flat && drop > TUNE.maxDrop) return this.bail('Za wysoko', { height: drop });
    const deep = (this.deep = flat ? Math.min(1, Math.max(0, (-this.vy - TUNE.hardLanding) / (v6 - TUNE.hardLanding))) : 0), limit = this.help.land * (1 - 0.5 * deep);
    if (this.grabT > 0.16 && this.letGo < TUNE.grabRelease) return this.bail('Za późno puszczona deska');
    const half = Math.round(this.body / PI), exit = this.exitSlide, err = Math.abs(this.body - half * PI);
    if (err > limit) return this.bail(half === 0 || Math.abs(this.body) < Math.abs(half) * PI ? 'Obrót niedokręcony' : 'Obrót przekręcony', { deg: Math.round(err / DEG), body: this.body, deep });
    const clean = err < TUNE.landClean * (1 - 0.4 * deep), g = slope;
    if (g) { // lądowanie na pochyłości: liczy się tylko ruch wzdłuż powierzchni
      const [fx, fz] = this.fwd(), up = g[0] * fx + g[1] * fz, cos = 1 / Math.sqrt(1 + up * up);
      this.v = Math.max(0.3, this.v * cos + this.vy * up * cos);
    }
    this.climb = 0;
    if (!clean) { this.v *= 0.72; this.quality *= 0.7; this.wob = 1; }
    else if (this.quality > 0.97 && this.flips.length + Math.abs(half) > 0) this.v += 0.35; // czyste lądowanie niesie dalej
    this.best.air = Math.max(this.best.air, this.peak - this.popY); this.record(this.airTrick(exit ? 0 : half), this.quality);
    if (half % 2) this.switched = !this.switched;
    this.body = 0; this.spin = 0; this.vy = 0; this.state = 'roll'; this.exitSlide = false; this.landT = 0; this.wind = 0; this.emit('touch', { k: this.impact }); // samo dotknięcie ziemi; land zgłasza dopiero policzoną linię
    if (clean && this.revT > 0 && this.v > TUNE.revertMin) { this.startRevert(null); return; }
    if (this.manT > 0 && this.v > 1.2 && clean) { this.startManual(null); return; }
    this.bank(clean);
  }
  // Dolicza linię do wyniku. Przez TUNE.link s po czystym lądowaniu można ją jeszcze przedłużyć manualem albo revertem: wtedy punkty wracają do gry.
  bank(clean = true) {
    if (this.line.length) {
      const total = Math.round(this.points * this.combo * this.mult * this.help.points), was = this.combo; if (new Set(this.line).size > 2 && !this.ids.includes('line3')) this.ids.push('line3');
      this.score += total; this.ids.forEach((i) => this.done.add(i));
      if (total > 80) this.combo = Math.min(5, this.combo + 1);
      this.idle = 0; this.tail = { line: this.line, ids: this.ids, points: this.points, total, combo: was, best: this.best }; this.linkT = clean ? TUNE.link : 0;
      this.emit('land', { names: this.line, ids: this.ids, points: total, clean: clean && this.quality > 0.85, sketchy: !clean, combo: was, mult: this.mult, switched: this.switched, best: this.best, x: this.x, z: this.z, kerb: this.hopped() });
      if (!clean) this.commit();
    }
    this.line = []; this.ids = []; this.points = 0; this.best = { grind: 0, air: 0, man: 0 };
  }
  commit() { const q = this.tail; this.tail = null; if (q) this.emit('commit', { total: q.total, names: q.line }); }
  resume() { const q = this.tail; if (!q) return false; this.tail = null; this.score -= q.total; Object.assign(this, { line: q.line, ids: q.ids, points: q.points, combo: q.combo, best: q.best }); this.emit('link', {}); return true; }

  // Revert: obrót o 180° na ziemi. Zaraz po lądowaniu przedłuża linię, poza tym tylko zmienia ustawienie.
  startRevert(inp) {
    const linked = this.resume() || this.line.length > 0, dir = inp?.side ? -Math.sign(inp.side) : this.lastTurn || 1, name = `${sideOf(dir, this.switched)} revert`;
    this.rev = { t: 0, dir, linked }; this.revT = 0; this.pushV = 0; this.pushT = Math.max(this.pushT, TUNE.revertTime);
    if (linked) { this.points += 70 * this.fresh(['revert']); this.line.push(name); this.ids.push('revert'); }
    this.emit('revert', { name, linked });
  }

  // Manual: jazda na dwóch kołach. W dociska nos, S ogon; przechył do tyłu to gleba, do przodu tylko koniec (w nose manualu odwrotnie).
  startManual(inp) {
    const nose = inp?.gest ? inp.soft === 'nose' : inp ? !!inp.fwd : this.lateF; this.resume();
    this.man = { nose, t: 0, bal: (this.rand() < 0.5 ? -1 : 1) * (0.1 + 0.12 * this.rand()), balV: 0 }; this.manT = 0; this.charging = false; this.pushT = 0;
    const id = nose ? 'nosemanual' : 'manual', name = nose ? 'Nose manual' : 'Manual';
    this.man.k = this.fresh([id]); this.points += 60 * this.man.k; this.line.push(name); this.ids.push(id); this.emit('manual', { name });
  }
  stepManual(inp, dt) {
    const m = this.man; m.t += dt;
    if (inp.gest) { m.off = this.charging || inp.soft === (m.nose ? 'nose' : 'manual') ? 0 : (m.off ?? 0) + dt; if (m.off > 0.13) { this.endManual(); return true; } }
    const H = this.help.bal, push = inp.gest ? (inp.tip || 0) * (m.nose ? 1 : -1) + (inp.rock || 0) : inp.fwd - inp.back;
    const wobble = Math.sin(m.t * 4.1) * 0.5 + (this.rand() - 0.5) * 1.5 + (this.drga > 0.1 ? (this.rand() - 0.5) * 22 * this.drga : 0);
    m.balV += ((m.bal * (TUNE.manualPull + TUNE.manualGrow * m.t) + wobble) * H + push * TUNE.manualKick - m.balV * (1.2 + 2.4 * (1 - H))) * dt; m.bal += m.balV * dt;
    m.len = (m.len ?? 0) + this.v * dt; this.best.man = Math.max(this.best.man, m.len); this.points += (m.nose ? 150 : 120) * m.k * dt;
    if (Math.abs(m.bal) > 1) { if (m.bal > 0 === m.nose) { this.bail(m.nose ? 'Przez nos' : 'Za mocno na ogon'); return false; } this.endManual(); }
    else if (this.v < 0.7) this.endManual();
    return true;
  }
  endManual() { if (!this.man) return; if (this.man.t < 0.45) { this.line.pop(); this.ids.pop(); } this.man = null; this.manT = 0; this.bank(true); }

  // Zmienia kierunek lotu. Deska prosta skręca razem z torem, a obrócona przez gracza zachowuje swoje ustawienie.
  face(dir) { const d = wrap(dir - this.dir), k = Math.min(1, Math.max(0, (Math.abs(this.body) - 15 * DEG) / (25 * DEG))); this.dir = wrap(dir); this.body -= d * k; }
  *around() { const ci = Math.floor((this.x * 2) / 40), cj = Math.floor((this.z * 2) / 40); for (let i = ci - 1; i <= ci + 1; i++) for (let j = cj - 1; j <= cj + 1; j++) for (const e of this.grid.get(`${i},${j}`) ?? []) if (!e.kerb || this.open(e)) yield e; }
  // Słupek, znak lub auto na krawężniku zamyka ten kawałek; sprawdzane dopiero, gdy deska jest w pobliżu, bo krawężników jest 60 km.
  open(e) { return (e.free ??= [0.15, 0.5, 0.85].every((k) => !this.world.hits(e.ax + (e.bx - e.ax) * k, e.az + (e.bz - e.az) * k, e.y, 0.12, 1.2, 0, 0.3))); }
  // Po wybiciu gra sama rozpoznaje, na którą krawędź leci deska, i dociąga ją łagodnym łukiem. Działa tak samo dla pada, myszy i klawiszy.
  seek(dt) {
    if (!(this.popped || this.grindT > 0) || this.backAir || this.regrind > 0) return; const H = this.help, G = TUNE.gravity;
    if (!this.lock && this.lockN-- <= 0) {
      this.lockN = 2; const wide = this.grindT > 0 ? TUNE.grindReach : 0, q = findLock(this, this.around(), H, { gravity: G, fresh: this.airT < 0.1, wide, skip: (e) => this.just(e) || (!!e.step && this.left?.e.step === e.step && !(wide || this.lateF || this.lateB)), /* po zeskoku następny stopień tych samych schodów łapie tylko z zamiarem */ open: (e, k) => { const y = e.y + ((e.y2 ?? e.y) - e.y) * k; return this.world.floor(e.ax + (e.bx - e.ax) * k, e.az + (e.bz - e.az) * k, Math.max(this.y, y), 0.05) < y + 0.1; } }); // krawędź pod podłogą, po której jedzie deska, się nie liczy
      this.near = q?.near ?? null; if (q?.lock) { const k = (this.lock = q.lock); this.vy = Math.max(this.vy, k.vy); k.tip = k.short > TUNE.tip && this.ground(k.land[0], k.land[1], k.e.y + 0.3, 0.05) < k.e.y - 0.08; } // tip: środek deski kończy lot obok przeszkody, a nie na jej wierzchu
    }
    const q = this.lock; if (!q) return; q.aim = q.tip && !this.lateF && !this.lateB && Math.abs(nearest(this.body, PI)) > 30 * DEG ? Math.sign(q.end) * Math.min(0.33, q.short) : q.e.wall && Math.abs(nearest(this.body, PI)) > 30 * DEG ? q.e.wall * GRINDS.noseslide.off : 0; const along = (this.fwd()[0] * q.ux + this.fwd()[1] * q.uz) * this.v, T = fallTime(this.y, this.vy - q.grade * along, this.lineY(q), G); if (T === null) return;
    const b = bend(this, q, T, q.pull ?? H.pull, dt); this.v = b.v; this.face(b.dir);
  }
  // Wysokość krawędzi obok deski; za końcami liczona dalej po prostej.
  lineY(q) { return q.e.y + (q.grade ? q.grade * ((this.x - q.e.ax) * q.ux + (this.z - q.e.az) * q.uz) : 0); }
  // Krawędź, z której gracz właśnie zeskoczył, i druga strona tego samego murku nie łapią go z powrotem.
  just(e) {
    const g = this.left; if (!g) return false; if (e === g.e) return true; const o = g.e; if (Math.abs(e.y - o.y) > 0.06 && e.y2 === undefined) return false;
    const off = (x, z) => Math.abs((x - o.ax) * g.uz - (z - o.az) * g.ux); if (off(e.ax, e.az) < 0.5 && off(e.bx, e.bz) < 0.5) { const at = (x, z) => (x - o.ax) * g.ux + (z - o.az) * g.uz, a = at(e.ax, e.az), b = at(e.bx, e.bz); return Math.min(a, b) < g.L + 0.2 && Math.max(a, b) > -0.2; }
    return [[e.ax, e.az], [e.bx, e.bz]].some(([x, z]) => Math.min(Math.hypot(x - o.ax, z - o.az), Math.hypot(x - o.bx, z - o.bz)) < 0.12);
  }
  // Chwila kontaktu. Zwraca true, gdy krok lotu jest skończony (ślizg, gleba albo deska jeszcze się dokręca).
  touchEdge() {
    const q = this.lock; if (!q || this.vy > 0.4) return false; const h = this.y - this.lineY(q); if (h > CONTACT.above) return false;
    const t = (this.x - q.e.ax) * q.ux + (this.z - q.e.az) * q.uz, lat = Math.abs((this.x - q.e.ax) * q.uz - (this.z - q.e.az) * q.ux - (q.aim ?? 0));
    if (lat > CONTACT.side || t < -CONTACT.first - 0.1 || t > q.L + 0.1 || h < CONTACT.below - 0.05) { this.lock = null; return false; }
    if (this.flip) { const k = this.flip.ang / FLIPS[this.flip.type].period; if (this.help.save < 1 && k > Math.min(0.8, this.help.save)) { this.flips.push({ type: this.flip.type, turns: 1 }); this.quality *= 0.8; this.flip = null; this.emit('catch', { perfect: false, auto: true }); } else if (h > CONTACT.below) return true; else { this.bail('Deska niezłapana', { flip: this.flip.type, turn: k, self: this.help.catch === 'self' }); return true; } }
    if (this.grabbing) { this.bail('Za późno puszczona deska'); return true; }
    this.startGrind({ ...q, t: Math.min(q.L - 0.02, Math.max(0.02, t)) }); return true;
  }
  // Rodzaj wynika z ustawienia deski względem krawędzi: do 45° wzdłuż, powyżej w poprzek. Resztę kąta postać domyka już w ślizgu.
  startGrind(best) {
    const edgeYaw = Math.atan2(-best.ux * best.sgn, -best.uz * best.sgn), rel = wrap(this.yaw - edgeYaw), acute = Math.abs(nearest(best.e.coping ? this.body : rel, PI)), kind = acute < (this.lateF || this.lateB || KONIEC[this.chce] ? TUNE.aim : 45 * DEG) ? '5050' : 'slide';
    // Strona: czy przeszkoda była po stronie klatki piersiowej przy najeździe.
    const [ox, oz] = this.from, cx = best.e.ax + best.ux * best.t - ox, cz = best.e.az + best.uz * best.t - oz, right = Math.sign(cx * Math.cos(edgeYaw) - cz * Math.sin(edgeYaw)) || 1;
    const front = right > 0 !== this.switched, half = kind === '5050' ? Math.round(rel / PI) : 0, air = this.airTrick(half); if (half || this.flips.length) this.record(air, this.quality);
    const along = Math.abs(wrap(this.dir - edgeYaw)); this.v *= Math.max(0.6, Math.cos(along)); this.dir = edgeYaw; if (best.e.coping) this.v = Math.min(COPING.fast, Math.max(COPING.slide, this.v)); if (half % 2) this.switched = !this.switched;
    const g = { ...best, kind, right, front, len: 0, from: [this.x, this.z, this.y], time: 0, grade: best.grade ?? 0, vin: Math.max(0, (best.grade ?? 0) * best.sgn * this.v - this.vy), rail: best.e.rail, side: 0, sideTo: 0, bodyTo: kind === '5050' ? 0 : (Math.sign(rel) * PI) / 2, wait: 0 };
    const side0 = (this.x - best.e.ax - best.ux * best.t) * Math.cos(edgeYaw) - (this.z - best.e.az - best.uz * best.t) * Math.sin(edgeYaw);
    this.body = rel - half * PI; const off = (kind === '5050' ? acute : PI / 2 - acute) / (45 * DEG);
    this.bal = (this.rand() < 0.5 ? -1 : 1) * (0.12 + 0.2 * off + 0.16 * best.miss) * this.help.bal; this.balV = 0;
    Object.assign(this, { state: 'grind', grind: g, y: best.e.y + g.grade * best.t, vy: 0, flip: null, flips: [], spin: 0, grindT: 0, charging: false, exitSlide: false, wind: 0, lock: null, near: null, turnT: 0, grindKey: 3 });
    // Bez ruchu prawą gałką koniec deski wynika z toru: na krawędź przed środkiem deski trafia ten koniec, który jest zwrócony w jej stronę.
    const [nx, nz] = this.fwd(this.dir + g.bodyTo), nad = kind === 'slide' && !g.slappy ? ((nx * Math.cos(this.dir) - nz * Math.sin(this.dir)) * right > 0 ? 'nose' : 'tail') : null, tip = best.tip ? nad : null;
    this.setGrind(kind === 'slide' && SRODEK[this.chce] ? null : nad && nad === KONIEC[this.chce] ? nad : this.lateF ? 'nose' : this.lateB ? 'tail' : tip, true); g.side = side0; // deska zostaje tam, gdzie wylądowała, i dopiero w ślizgu płynnie dosuwa się do swojego miejsca
  }
  // Czy nad przeszkodą, `side` metrów od krawędzi, jest miejsce na jeźdźca do końca ślizgu (najwyżej 12 m).
  beyond(g, side) {
    const cx = Math.cos(this.dir) * side, cz = -Math.sin(this.dir) * side, n = Math.min(12, g.sgn > 0 ? g.L - g.t : g.t);
    for (let d = 0; d <= n; d += 0.4) { const t = g.t + g.sgn * d; if (this.world.hits(g.e.ax + g.ux * t + cx, g.e.az + g.uz * t + cz, g.e.y + (g.grade ?? 0) * t, 0.2, 1.7, 0, 0.5)) return false; }
    return true;
  }
  // Nazwa, trudność i punkty dla obecnego ustawienia: end = 'nose' | 'tail' | null (obie osie albo środek deski).
  setGrind(end, first = false, quiet = false) {
    // Poręcz przy ścianie: w poprzek mieści się tylko koniec deski, a jej środek jedzie po wolnej stronie. Który to koniec, wynika z obrotu.
    const g = this.grind, wall = g.kind === 'slide' ? (g.e.wall ?? 0) * g.sgn : 0; if (wall) end = -Math.sin(g.bodyTo) * wall > 0 ? 'nose' : 'tail'; const yaw = this.dir + g.bodyTo, [nx, nz] = this.fwd(yaw), noseOver = (nx * Math.cos(this.dir) - nz * Math.sin(this.dir)) * g.right > 0; // noseOver: czy nad przeszkodą jest koniec prowadzący (w switchu i goofy tak samo)
    const id = g.kind === '5050' ? (end === 'nose' ? 'nosegrind' : end === 'tail' ? '50' : '5050') : end === 'nose' ? 'noseslide' : end === 'tail' ? 'tailslide' : noseOver ? 'boardslide' : 'lipslide', G = GRINDS[id], known = g.seen?.includes(id), across = wall ? wall !== (g.right || 1) : !!G.off && (end === 'nose') !== noseOver && this.beyond(g, (g.right || 1) * G.off); // across: na krawędzi ma leżeć koniec od strony najazdu, więc środek deski jedzie nad przeszkodą
    const slap = first && g.slappy, name = `${g.front ? 'Frontside' : 'Backside'} ${slap ? 'slappy ' : ''}${G.name}`; if (slap) this.ids.push('slappy'); Object.assign(g, { id, end, name, over: noseOver !== this.switched ? 1 : -1, hard: G.hard, across, sideTo: (across ? 1 : -1) * (g.right || 1) * (G.off ?? 0), wait: TUNE.swap, seen: [...(g.seen ?? []), id] });
    if (known || quiet) return; // powrót do wcześniejszego ustawienia nie daje nowych punktów
    g.k = this.fresh([id]); this.points += G.points * g.k * (first ? 1 : 0.6); this.line.push(first ? name : G.name); this.ids.push(id); if (!first) this.balV += (this.rand() < 0.5 ? -1 : 1) * 0.5 * this.help.bal; // zmiana ustawienia wytrąca z równowagi
    this.emit('grind', { name, swap: !first, kerb: !!g.e.kerb });
  }
  // Zmiana rodzaju ślizgu w trakcie: gałka stóp w górę lub lekko w dół obciąża nos albo ogon i tak zostaje po puszczeniu, przytrzymana w bok obraca deskę o 90°.
  // Gałka do końca w dół to najpierw przysiad do zeskoku; w poprzek dopiero po pół sekundy daje tailslide.
  steerGrind(inp, dt) {
    const g = this.grind; g.wait -= dt; let end = g.end, turn = 0;
    if (inp.gest) { const w = inp.fresh === false ? null : inp.soft ?? (inp.want === 'nose' || (g.kind === 'slide' && inp.wantT > 0.5) ? inp.want : null); if (w) end = w === 'nose' ? 'nose' : 'tail'; this.turnT = inp.turn ? this.turnT + dt : 0; if (this.turnT > TUNE.turnHold && !g.turned90) { turn = inp.turn; g.turned90 = true; } if (!inp.turn) g.turned90 = false; }
    else { const now = (inp.fwd ? 1 : 0) + (inp.back ? 2 : 0), hit = now & ~this.grindKey; this.grindKey = now; if (hit & 1) end = end === 'nose' ? null : 'nose'; else if (hit & 2) end = end === 'tail' ? null : 'tail'; if (inp.grind && g.time > 0.25) turn = this.bal > 0 ? -1 : 1; }
    if (g.wait > 0) return; const wall = (g.e.wall ?? 0) * g.sgn; if (wall && g.kind === 'slide') end = g.end; /* przy ścianie zamiana nosa na ogon wymagałaby obrotu przez mur */ else if (wall && turn && !inp.gest) turn = g.end === 'tail' ? -wall : wall; /* bez gałki: po 5-0 tailslide, poza tym noseslide */ if (turn) { this.charging = false; if (g.kind === '5050') { g.kind = 'slide'; g.bodyTo = (-turn * PI) / 2; } else { g.kind = '5050'; g.bodyTo = 0; } this.setGrind(null); } else if (end !== g.end) this.setGrind(end);
  }
  stepGrind(inp, dt) {
    const g = this.grind, px = this.x, pz = this.z, lean = Math.abs(inp.side) > 0.3 ? Math.sign(inp.side) : 0; g.heldT = lean && lean === g.held ? g.heldT + dt : 0; g.held = lean; this.steerGrind(inp, dt); // heldT: jak długo gracz trzyma ten sam kierunek
    const up = g.grade * g.sgn, cos = 1 / Math.sqrt(1 + up * up); g.time += dt; if (up) { this.v -= TUNE.gravity * up * cos * dt; this.v = Math.max(0, this.v); } // pochyła poręcz: w dół rozpędza, w górę hamuje
    g.t += g.sgn * this.v * cos * dt; this.pitch += (Math.atan(up) - this.pitch) * Math.min(1, dt * 16); const Y = g.e.y + g.grade * g.t; g.len += this.v * dt; this.best.grind = Math.max(this.best.grind, g.len);
    this.v = Math.max(0, this.v - (g.rail ? 0.45 : g.e.kerb ? 1.3 : 0.9) * dt);
    this.body += (g.bodyTo - this.body) * Math.min(1, dt * 13); g.side += (g.sideTo - g.side) * Math.min(1, dt * 12); // deska dokręca się i przesuwa płynnie
    this.x = g.e.ax + g.ux * g.t + Math.cos(this.dir) * g.side; this.z = g.e.az + g.uz * g.t - Math.sin(this.dir) * g.side;
    // Resztkę odległości od krawędzi deska pokonuje przez ułamek sekundy zamiast przeskakiwać.
    if (!g.gap) g.gap = [g.from[0] - this.x, g.from[1] - this.z, g.from[2] - Y]; const near = Math.exp(-g.time * 14);
    this.x += g.gap[0] * near; this.z += g.gap[1] * near; this.y = Y + Math.max(0, g.gap[2]) * near;
    if (this.world.hits(this.x, this.z, this.y, 0.14, 1.7, 0, 0.5)) { this.x = px; this.z = pz; this.v *= 0.3; return this.bail('Uderzenie'); } // na krawędzi coś stoi: słup, kosz, donica
    // Odwrócone wahadło: samo ucieka coraz szybciej, A/D kontruje.
    const H = this.help.bal, wobble = Math.sin(g.time * 5.3 + g.t) * 0.5 + (this.rand() - 0.5) * 1.6;
    this.balV += ((this.bal * (5 + 3 * g.time) * g.hard + wobble) * H + inp.side * 7.5 - this.balV * (1.1 + 2.4 * (1 - H))) * dt;
    this.bal += this.balV * dt;
    this.points += 160 * g.hard * g.k * dt;
    if (Math.abs(this.bal) > 1) return this.bail('Utrata balansu', { bal: this.bal });
    if (this.v < 0.5) { this.vy = 0.4; this.leaveGrind(); return; }
    const off = () => { this.vy = 0.55 + this.v * up * cos; this.v *= cos; };
    if (g.e.step && this.stepEnd(g)) return;
    if (g.e.coping && (g.sgn > 0 ? g.L - g.t : g.t) < COPING.end + this.v * 0.1) { this.vy = 0.9; this.leaveGrind(); return; } // koniec rurki: z powrotem na rampę
    if ((g.t < 0 || g.t > g.L) && !this.follow()) { off(); this.leaveGrind(); }
  }
  // Stopnie zwykle kończą się murkiem albo ścianą: deska zeskakuje w bok na tyle wcześnie, żeby w nie nie uderzyć.
  stepEnd(g) {
    const left = g.sgn > 0 ? g.L - g.t : g.t; if (left > this.v * 1.3 + 0.3) return false;
    if (g.wall !== g.e) { g.wall = g.e; g.mur = !this.link(g.sgn > 0) && !hopOff(this.world, { x: g.sgn > 0 ? g.e.bx : g.e.ax, z: g.sgn > 0 ? g.e.bz : g.e.az, y: g.e.y, dir: this.dir, v: this.v }, 1, { straight: true, radius: TUNE.radius }); g.hopN = 0; g.hop = null; }
    if (!g.mur || g.hopN-- > 0) return false; g.hopN = 2; const h = this.offStep(g, 0.6), late = (left < this.v * 0.55 + 0.25 && g.time > 0.35) || left < 0.3 + this.v * 0.08;
    if ((h && !late) || !(h || g.hop || left < 0.3 + this.v * 0.06)) { g.hop = h; return false; }
    this.vy = 0.6; g.hop = h ?? g.hop; if (!g.hop) this.v *= 0.35; this.leaveGrind(); return true;
  }
  // Zeskok poza schody: w stronę trzymaną przez gracza, a bez tego w dół, na końcu w górę na podest.
  offStep(g, vy) {
    const rx = Math.cos(this.dir), rz = -Math.sin(this.dir), want = g.heldT > TUNE.exitHold ? g.held : 0, low = (k) => this.world.floor(g.e.ax + g.ux * g.t + rx * k * 0.2, g.e.az + g.uz * g.t + rz * k * 0.2, this.y, 0.3), down = low(1) <= low(-1) ? 1 : -1;
    for (const k of want ? [want, -want] : [down, -down]) { const h = hopOff(this.world, this, k, { vy, radius: TUNE.radius }); if (h) return h; } return null;
  }
  // Koniec krawędzi: jeśli następna zaczyna się w tym samym miejscu i skręca łagodnie, ślizg trwa dalej (łuki, cembrowiny, długie murki).
  link(end) { // sąsiednia krawędź przy końcu `end` obecnej albo null
    const g = this.grind, x = end ? g.e.bx : g.e.ax, z = end ? g.e.bz : g.e.az, over = end ? g.t - g.L : -g.t, hx = g.ux * g.sgn, hz = g.uz * g.sgn;
    let best = null, bc = Math.cos(34 * DEG); const ci = Math.round(x * 5), cj = Math.round(z * 5);
    for (let i = ci - 1; i <= ci + 1; i++) for (let j = cj - 1; j <= cj + 1; j++) for (const e of this.ends.get(`${i},${j}`) ?? []) {
      if (e === g.e || (e.kerb && !this.open(e))) continue;
      const L = Math.hypot(e.bx - e.ax, e.bz - e.az), ux = (e.bx - e.ax) / L, uz = (e.bz - e.az) / L;
      for (const sgn of [1, -1]) { const sx = sgn > 0 ? e.ax : e.bx, sz = sgn > 0 ? e.az : e.bz, c = (ux * hx + uz * hz) * sgn, y = sgn > 0 ? e.y : e.y2 ?? e.y; if (Math.hypot(sx - x, sz - z) < 0.12 && Math.abs(y - (end ? g.e.y2 ?? g.e.y : g.e.y)) < 0.05 && c > bc) { bc = c; best = { e, L, ux, uz, sgn, grade: ((e.y2 ?? e.y) - e.y) / L, t: sgn > 0 ? Math.min(over, L) : Math.max(0, L - over) }; } }
    }
    return best;
  }
  // Ile sekund ślizgu zostało; dalej, gdy krawędź ma ciąg dalszy. Dla animacji: przygotowanie do zeskoku.
  slideLeft() { const g = this.grind, end = g.sgn > 0, d = end ? g.L - g.t : g.t; if (d > this.v * 0.6) return 9; if (g.peek !== g.e) { g.peek = g.e; g.more = !!this.link(end); } return g.more ? 9 : d / Math.max(0.5, this.v); }
  follow() {
    const g = this.grind, best = this.link(g.t > g.L); if (!best) return false;
    const yaw = Math.atan2(-best.ux * best.sgn, -best.uz * best.sgn), turn = wrap(yaw - this.dir);
    Object.assign(g, best, { rail: best.e.rail });
    this.dir = yaw; if (g.e.wall && g.kind === 'slide') this.setGrind(g.end, false, true); this.balV += turn * (g.e.luk ?? 0.9); // zakręt wytrąca z równowagi
    g.turned = (g.turned ?? 0) + Math.abs(turn); if (g.turned > 45 * DEG && !g.curve) { g.curve = true; this.line.push('po łuku'); this.ids.push('curve'); this.points += 250 * g.k; this.emit('grind', { name: `${g.name} po łuku` }); }
    return true;
  }
  // Tailslide i noseslide z deską nad przeszkodą: gdy tuż za jej końcem stoi następna, zeskok omija ją najmniejszym skrętem.
  aside() {
    const far = this.v * 0.5, y = Math.max(this.y - 0.2, this.world.floor(this.x, this.z, this.y, 0.02)), clear = (q) => { const [fx, fz] = this.fwd(this.dir - q); for (let d = 0.6; d <= far; d += 0.2) if (this.world.hits(this.x + fx * d, this.z + fz * d, y, TUNE.radius, 1.7, 0, 0.1)) return false; return true; };
    return [0, -0.12, 0.12, -0.2, 0.2, -0.28, 0.28].find(clear) ?? 0;
  }
  leaveGrind() {
    // want: kierunek przytrzymany świadomie; krótka kontra balansu ani nie skręca zeskoku, ani nie obraca deski.
    const g = this.grind, want = g.heldT > TUNE.exitHold ? g.held : 0, body = this.body, mid = g.t > 0.05 && g.t < g.L - 0.05, rx = Math.cos(this.dir), rz = -Math.sin(this.dir);
    // Zejście w połowie krawędzi: lekko w bok, tam gdzie jest niżej, a przy poręczy na stronę, z której był najazd. Gałka w bok zmienia stronę.
    const free = [-1, 1].filter((k) => this.world.floor(g.e.ax + g.ux * g.t + rx * k * 0.45, g.e.az + g.uz * g.t + rz * k * 0.45, this.y) < this.y - 0.12), wall = (g.e.wall ?? 0) * g.sgn, s = wall ? -wall : want && free.length !== 1 ? want : free.length === 1 ? free[0] : -g.right; // przy ścianie zawsze od muru, także na końcu poręczy
    const lip = g.e.coping ? zRurki(this, want) : null, hop = g.e.step ? g.hop ?? this.offStep(g, Math.max(0.6, this.vy)) : null; // stopnie: lot kończy się poza nimi, a gdy schody są na to za długie, postać zbiega z deski
    if (hop) { this.face(hop.dir); this.v = hop.v; this.vy = hop.vy; } else if (lip) { /* kierunek ustawiony w zRurki() */ } else if (mid || wall) { this.dir -= s * Math.min(0.3, Math.max(0.11, 0.6 / Math.max(1, this.v))); const o = wall && !mid ? g.e.odb ?? 0.12 : 0.12; this.x += rx * s * o; this.z += rz * s * o; } else this.dir -= want ? want * 0.12 : g.across ? this.aside() : 0;
    const q = this.quality;
    this.startAir(); this.noskiem = !!g.e.step; this.quality = q; this.body = body; this.exitSlide = g.kind === 'slide'; this.regrind = 0.12; if (lip) { this.body += lip.turn; this.regrind = 0.6; if (lip.rampa) { this.quar = rurkaZ(g); this.quarSw = this.switched; } } this.left = { e: g.e, L: g.L, ux: g.ux, uz: g.uz };
    // Zejście z boardslide'a: domyślnie do jazdy przodem; kierunek przytrzymany (TUNE.exitHold) zgodnie z obrotem kończy tyłem (switch), a krótka kontra balansu nie.
    if (lip) this.exitGoal = Math.round(this.body / PI) * PI; else this.exitGoal = want && -want === Math.sign(body) && !(this.bal * want < -0.25) ? Math.sign(body) * PI : 0; this.grind = null; this.charging = false;
  }

  bail(reason, why = {}) {
    if (this.state === 'bail' || this.state === 'off' || this.paused) return;
    const v0 = this.v, turned = this.body + (this.switched ? PI : 0), [ax, az] = this.fwd(), wall = reason === 'Uderzenie' && [0.35, 0.5, 0.65, 0.8].some((d) => this.world.hits(this.x + ax * d, this.z + az * d, this.y + 0.5, 0.15, 0.5, 0, 0)), hard = this.state === 'air' && reason !== 'Schody' ? Math.min(1, Math.max(0, (-this.vy - 5.8) / 4)) : 0, kind = hard > 0.15 ? 'przód' : why.grind ? 'zbieg' : SOFT.has(reason) && v0 < TUNE.runOut && this.y - this.world.floor(this.x, this.z, this.y, 0.02) < 0.7 ? 'zbieg' : reason === 'Za mocno na ogon' || (reason.startsWith('Obrót') && v0 >= 3) || (reason === 'Utrata balansu' && this.bal < 0) || reason === 'Sufit' || wall ? 'tył' : 'przód';
    if ((reason === 'Krawężnik' || (reason === 'Schody' && why.up)) && this.state === 'roll') this.vy = 0.9 + 0.12 * v0; this.emit('bail', { reason, why, kind, lost: this.line, points: Math.round(this.points * this.combo * this.mult * this.help.points) });
    // Deska po wpadce żyje własnym życiem: leci dalej, koziołkuje i zostaje na kółkach albo do góry nogami.
    const [fx, fz] = this.fwd(), q = kind === 'tył' ? 1.5 : kind === 'zbieg' ? 0.9 : 0.55, s = this.rand() < 0.5 ? -1 : 1, hit = reason === 'Uderzenie' || reason === 'Sufit' || reason === 'Potrącenie' || reason === 'Zderzenie z człowiekiem' || reason === 'Krawężnik' || reason === 'Płytki dla niewidomych' || !!why.up;
    this.loose = { x: this.x, y: this.y, z: this.z, vx: fx * v0 * (hit ? -0.12 : q) + fz * s * 0.7, vz: fz * v0 * (hit ? -0.12 : q) - fx * s * 0.7, vy: hit ? 1.2 : this.state === 'roll' ? 0.5 : 1.3, yaw: turned, roll: this.flip ? this.flip.ang : 0, wy: s * (1.2 + 2.6 * this.rand()), wr: this.flip ? 7 : s * (reason.startsWith('Obrót') ? 5 : 2.5 + this.rand() * 4), rest: false };
    const more = kind === 'zbieg' ? 0 : Math.min(0.7, Math.max(0, 0.24 + (v0 * 0.89) / TUNE.skid - 0.85)) + 0.45 * hard; // szybsza gleba: dłuższy poślizg, a z wysoka dłuższe leżenie, zanim postać zacznie wstawać; hard: 0 do ok. 1,8 m spadania, 1 od ok. 5 m
    Object.assign(this, { state: 'bail', bailT: 0, fall: { kind, hard, rebound: wall ? 1.8 + 0.12 * v0 : 0, stairs: reason === 'Schody', v0, more, vy: this.vy, yaw: turned, side: s, time: (kind === 'zbieg' ? 1.15 : 1.85) + more, walk: (kind === 'zbieg' ? 0.55 : 1.3) + more, skip: kind === 'zbieg' ? 0.5 : 0.65 }, line: [], ids: [], points: 0, combo: 1, flip: null, flips: [], charging: false, exitSlide: false, grind: null, lean: 0, climb: 0, pitch: 0, slide: 0, body: 0, rev: null, pushV: 0, land0: 0, man: null, manT: 0, revT: 0, grabbing: false, grabT: 0, best: { grind: 0, air: 0, man: 0 } });
    this.wiotko(reason, wall, hard);
  }
  // Gruba gleba: zamiast klatek z fall.js ciało leci bezwładnie (upadek.js). `moc` rośnie z prędkością, wysokością, ścianą i schodami; zwykłe wpadki zostają bez zmian.
  // `cialo()` podaje pozę widoczną na ekranie (ustawia ją session.js), bez niej ciało zaczyna od stania. `bezwladnie`: null samo decyduje, true zawsze, false nigdy.
  wiotko(reason, wall, hard) {
    const F = this.fall, v0 = F.v0, los = Math.sin(this.x * 5.17 + this.z * 9.43 + v0 * 3.1) * 4375.85, moc = v0 + 5 * hard + (wall || F.stairs || reason === 'Sufit' ? 1.5 : 0) + (reason === 'Zderzenie z człowiekiem' ? 1.2 : 0), force = this.bezwladnie ?? null; F.moc = moc;
    if (F.kind === 'zbieg' || reason === 'Kąpiel w fontannie' || !(force ?? (reason === 'Potrącenie' || los - Math.floor(los) < (moc - TUNE.limp) / 2.5))) return;
    const [fx, fz] = this.fwd(), c = this.cialo?.() ?? { root: { x: this.x, y: this.y, z: this.z, ang: Math.atan2(fz, fx) } }, back = F.kind === 'tył' && !wall, up = Math.max(this.vy, wall || reason === 'Zderzenie z człowiekiem' ? 0.6 : 0.2), stop = wall ? 0.55 : reason === 'Zderzenie z człowiekiem' ? 0.62 : 1;
    F.rag = new Upadek(this.world, c.root, 1, { pose: c.pose, ubranie: c.ubranie ?? 0.05, uniesie: true, lezy: 0.25 + 0.5 * Math.min(1, moc / 14), tempo: 1.25, seed: los - Math.floor(los), wolno: (x, z) => footing(this.world, x, z, this.y), ku: () => F.look === undefined ? null : { x: this.x - Math.sin(F.look) * 50, z: this.z - Math.cos(F.look) * 50 } })
      .pchnij((h, side) => { const k = v0 * stop * (back ? 1.12 - 0.3 * h : 0.4 + 0.52 * h) + F.side * side * 0.25; return [fx * k - fz * F.side * 0.35, up + (h > 1 ? 0.15 : 0), fz * k + fx * F.side * 0.35]; }); // w przód: góra ciała leci szybciej niż nogi; w tył: nogi uciekają do przodu
  }
  stepRag(dt, inp) {
    const F = this.fall, R = F.rag; this.bailT += dt; this.stepLoose(dt); if (this.bailT > 0.7 && (inp.skip || inp.crouch)) F.quick = true;
    const hit = R.uderzyl; R.step(dt, F.quick); if (R.uderzyl && !hit) this.emit('thud', { k: Math.min(1, R.uderzyl / 6) }); this.x = R.x; this.y = R.y; this.z = R.z; this.v = R.v; this.vy = 0; if (R.etap === 'koniec') this.stepOff();
  }
  stepBail(dt, inp) {
    if (this.fall.rag) return this.stepRag(dt, inp);
    const F = this.fall; this.bailT += dt; if (F.kind === 'zbieg') this.v *= Math.exp(-dt * 2.4); else if (this.y > 0.02 + this.world.floor(this.x, this.z, this.y, 0.02) || this.bailT < 0.24) this.v *= Math.exp(-dt * 0.5); else this.v = Math.max(0, this.v - TUNE.skid * dt); // w powietrzu pęd zostaje, a ciało na ziemi hamuje tarcie
    this.vy -= TUNE.gravity * dt; this.y += this.vy * dt;
    const [fx, fz] = this.fwd(), W = this.world, back = this.bailT > F.walk; let mx = fx * this.v, mz = fz * this.v;
    this.stepLoose(dt); if (F.rebound > 0.1) { mx = mz = this.v = 0; W.move(this, -fx * F.rebound * dt, -fz * F.rebound * dt, this.y, TUNE.radius, TUNE.height, TUNE.step); F.rebound *= Math.exp(-dt * 2.6); } // odbicie od ściany: ciało leci w tył, więc nie wchodzi w mur
    const g = W.stairs && !back && this.bailT > 0.2 && onStairs(W, this.x, this.z, this.y) ? W.slope(this.x, this.z, this.y) : null; if (g) { const L = Math.hypot(g[0], g[1]) || 1; mx -= (g[0] / L) * 1.6; mz -= (g[1] / L) * 1.6; } // ciało zsuwa się po stopniach
    if (back && F.spot === undefined) { F.spot = footing(W, this.x, this.z, this.y) ? null : rise(W, this.x, this.z, this.y); if (F.spot) F.time = F.walk + Math.min(3, Math.max(0.7, 0.2 + Math.hypot(F.spot.x - this.x, F.spot.z - this.z) / 3.3)); } // schody, woda, ściana: postać przechodzi tam, gdzie da się stać
    if (back) { mx = mz = 0; if (F.spot) { const dx = F.spot.x - this.x, dz = F.spot.z - this.z, d = Math.hypot(dx, dz); if (d > 0.04) { const v = Math.min(3.8, d / Math.max(0.1, F.time - this.bailT - 0.04)) * Math.min(1, 0.15 + (this.bailT - F.walk) / 0.4); mx = (dx / d) * v; mz = (dz / d) * v; } } }
    const ox = this.x, oz = this.z; W.move(this, mx * dt, mz * dt, this.y, TUNE.radius, TUNE.height, TUNE.step); if (!back) this.v = Math.min(this.v, Math.hypot(this.x - ox, this.z - oz) / dt + 0.05); // ściana zabiera pęd
    const f = W.floor(this.x, this.z, this.y, TUNE.step); if (this.y <= f) { this.y = f; this.vy = 0; }
    if (this.bailT > F.time || (this.bailT > F.skip && (inp.skip || inp.crouch))) this.stepOff(); // spacja lub W skraca zbieranie się
  }
  // Koniec jazdy: postać stoi pieszo (stan `off`), a deska zostaje w świecie jako `loose`. Na deskę wraca się tylko przez place().
  stepOff() {
    if (this.state === 'off') return; if (this.tail) this.commit(); const fell = this.state === 'bail', [fx, fz] = this.fwd();
    if (!fell) { const v = Math.min(2.2, Math.abs(this.v) * 0.6) * Math.sign(this.v), air = this.state !== 'roll'; this.loose = { x: this.x, y: this.y, z: this.z, vx: fx * v - fz * 0.7, vz: fz * v + fx * 0.7, vy: air ? 0.6 : 0, yaw: this.body + (this.switched ? PI : 0), roll: this.flip ? this.flip.ang : 0, wy: 0.5, wr: 0, rest: false }; } // deska odjeżdża kawałek w bok, żeby nie leżała pod stopami
    this.loose.dir = this.dir; this.loose.fell = fell; const moved = fell || this.state === 'grind' || !footing(this.world, this.x, this.z, this.y) && this.state !== 'air', p = moved ? rise(this.world, this.x, this.z, this.y) : this;
    Object.assign(this, { x: p.x, z: p.z, y: p.y, state: 'off', vy: 0, flip: null, grind: null, man: null, line: [], ids: [], points: 0, combo: 1, charging: false, grabbing: false }); if (fell) this.emit('recover');
  }
  stepLoose(dt) {
    const B = this.loose; if (!B || B.rest || !(dt > 0)) return;
    B.vy -= TUNE.gravity * dt; const nx = B.x + B.vx * dt, nz = B.z + B.vz * dt;
    if (this.world.hits(nx, nz, B.y, 0.16, 0.2, 0, 0.09)) { B.vx *= -0.3; B.vz *= -0.3; B.wy *= -0.5; } else if (this.kerbs && this.ground(nx, nz, B.y, 0.12) - B.y > 0.05) { B.vx *= -0.35; B.vz *= -0.35; } else { B.x = nx; B.z = nz; } // lico krawężnika odbija deskę
    B.y += B.vy * dt; B.yaw += B.wy * dt; B.roll += B.wr * dt;
    const f = this.ground(B.x, B.z, B.y, 0.12); if (B.y > f) return;
    B.y = f; const over = Math.round(B.roll / PI) * PI, up = Math.cos(over) > 0; if (B.vy < -0.9) { this.emit('clatter', { k: Math.min(1, -B.vy / 4) }); B.vy *= -0.28; } else B.vy = 0;
    B.wr = (over - B.roll) * 14; const h = Math.exp(-dt * (up ? 2.2 : 4.5)); B.vx *= h; B.vz *= h; B.wy *= Math.exp(-dt * 5);
    if (B.vy === 0 && Math.hypot(B.vx, B.vz) < 0.06 && Math.abs(B.wr) < 0.1) { B.rest = true; B.roll = over; }
  }
  // Najbliższa krawędź przed deską, do ustawienia kamery i podpowiedzi: { d, side (+ po prawej), y, reach }.
  ahead(far = 11) {
    const [fx, fz] = this.fwd(), ci = Math.floor((this.x * 2) / 40), cj = Math.floor((this.z * 2) / 40); let best = null, bs = Infinity;
    for (let i = ci - 1; i <= ci + 1; i++) for (let j = cj - 1; j <= cj + 1; j++) for (const e of this.grid.get(`${i},${j}`) ?? []) {
      if (e.kerb || Math.abs(e.y - this.y) > 1.7 && Math.abs((e.y2 ?? e.y) - this.y) > 1.7) continue; const dx = e.bx - e.ax, dz = e.bz - e.az, L = Math.hypot(dx, dz) || 1; if (Math.abs((fx * dx + fz * dz) / L) < 0.75) continue;
      for (const t of [0, 0.25, 0.5, 0.75, 1]) { const px = e.ax + dx * t - this.x, pz = e.az + dz * t - this.z, d = px * fx + pz * fz, side = -px * fz + pz * fx; if (d < 0.5 || d > far || Math.abs(side) > 1 + d * 0.28) continue; const c = d + Math.abs(side) * 2.5; if (c < bs) { bs = c; best = { d, side, y: e.y + ((e.y2 ?? e.y) - e.y) * t }; } }
    }
    return best;
  }
}
