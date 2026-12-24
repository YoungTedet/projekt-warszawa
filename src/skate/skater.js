// Fizyka deskorolki. Bez DOM i three.js, więc triki da się testować w Node (scripts/skate-test.mjs).
// Umiejętność siedzi w czterech rzeczach: naładowanie ollie, złapanie deski, domknięcie obrotu i balans na krawędzi.
import { FLIPS, GRINDS, describeAir, sideOf } from './tricks.js';

const PI = Math.PI, DEG = PI / 180;
export const TUNE = {
  gravity: 9.4, radius: 0.3, height: 1.75, step: 0.09, maxPush: 7.6,
  popMin: 2.5, popRange: 1.6, chargeFull: 0.42, chargeHold: 0.32, // idealne wybicie: 0,42–0,74 s ładowania
  spinMax: 5.4, spinWind: 2.6, spinAccel: 17, windSpin: 3.0,
  catchOk: 68 * DEG, catchPerfect: 25 * DEG, catchLock: 0.16, // po chybionym łapaniu tyle s nie da się złapać ponownie
  buffer: 0.18, coyote: 0.13, slideMin: 2.4, slideDrag: 6.2, hardLanding: 8.2, // bufor klawiszy, wybicie tuż za krawędzią, powerslide, zabójcza prędkość spadania
  landOk: 50 * DEG, landClean: 22 * DEG,
  manualPull: 3.4, manualGrow: 1.1, manualKick: 6.2, grabRelease: 0.12, // manual: ucieczka balansu, jej wzrost, siła W/S; grab puść najpóźniej tyle s przed ziemią
  rampLaunch: 1.1, // o tyle m/s musi urwać się wznoszenie, żeby deska wyskoczyła z krawędzi rampy
  grindReach: 0.58, grindAlign: 34 * DEG, slideAlign: 56 * DEG, crash: 2.4,
};
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const nearest = (a, p) => a - Math.round(a / p) * p;

export class Skater {
  constructor(world, edges, onEvent = () => {}) {
    this.world = world; this.emit = onEvent;
    this.grid = new Map(); this.ends = new Map(); // krawędzie według końców, do przejścia ślizgu na następną
    for (const e of edges) {
      const k = `${Math.floor((e.ax + e.bx) / 40)},${Math.floor((e.az + e.bz) / 40)}`;
      if (!this.grid.has(k)) this.grid.set(k, []);
      this.grid.get(k).push(e);
      for (const [x, z] of [[e.ax, e.az], [e.bx, e.bz]]) { const q = `${Math.round(x * 5)},${Math.round(z * 5)}`; if (!this.ends.has(q)) this.ends.set(q, []); this.ends.get(q).push(e); }
    }
    this.score = 0; this.done = new Set(); this.rng = 1;
    this.place(0, 0, 0);
  }
  rand() { this.rng = (this.rng * 16807) % 2147483647; return this.rng / 2147483647; }
  place(x, z, yaw, y = 0) {
    Object.assign(this, { x, y, z, dir: yaw, v: 0, vy: 0, lean: 0, wind: 0, body: 0, spin: 0, switched: false, state: 'roll', climb: 0, pitch: 0, tilt: 0, slide: 0, wob: 0, impact: 0, buf: null, bufT: 0, coy: 0, takeSw: false, man: null, manT: 0, grabT: 0, grabbing: false, letGo: 9, lateF: false, lateB: false, charge: 0, charging: false, pushT: 0, sincePush: 9,
      flip: null, flips: [], line: [], ids: [], points: 0, quality: 1, bal: 0, balV: 0, grind: null, grindT: 0, regrind: 0, exitGoal: 0, exitSlide: false, airT: 0, bailT: 0, popY: y, peak: y, popped: false, combo: 1, idle: 9, landT: 9, prevCrouch: false, from: [x, z] });
  }
  get yaw() { return this.dir + this.body; }
  fwd(a = this.dir) { return [-Math.sin(a), -Math.cos(a)]; }

  // input: fwd, back, side (−1 lewo … 1 prawo), crouch, grab (trzymane); kick, heel, shove, varial, tre, grind, manual (naciśnięte w tej klatce)
  update(input, dt) {
    const n = Math.max(1, Math.ceil(dt * 120));
    let once = input;
    for (let i = 0; i < n; i++) { this.step(once, dt / n); once = { ...input, kick: false, heel: false, shove: false, varial: false, tre: false, grind: false, manual: false, skip: false }; }
  }
  step(inp, dt) {
    this.idle += dt; this.landT += dt; this.sincePush += dt; this.pushT -= dt; this.grindT -= dt; this.regrind -= dt;
    if (inp.grind || (inp.grindHold && this.state === 'air')) this.grindT = 0.3;
    const early = inp.kick ? 'kick' : inp.heel ? 'heel' : inp.shove ? 'shove' : inp.varial ? 'varial' : inp.tre ? 'tre' : null;
    this.bufT -= dt; this.wob = Math.max(0, this.wob - dt * 1.6); this.impact *= Math.exp(-dt * 7);
    if (early && this.state !== 'air' && this.charging) { this.buf = early; this.bufT = TUNE.buffer; } // flip naciśnięty tuż przed wybiciem
    if (inp.manual) this.manT = 0.4; else this.manT -= dt;
    if (this.state === 'bail') { this.stepBail(dt, inp); this.prevCrouch = inp.crouch; return; }
    if (this.idle > 2.2 && this.state === 'roll') this.combo = 1;
    // Ładowanie wybicia działa na ziemi i na krawędzi.
    if (this.state !== 'air') {
      if (inp.crouch && !this.prevCrouch) { this.charging = true; this.charge = 0; }
      if (this.charging) {
        this.charge += dt;
        this.wind += (inp.side - this.wind) * Math.min(1, dt * 5);
        if (!inp.crouch) { this.charging = false; this.pop(inp); this.prevCrouch = false; return; }
      } else this.wind *= Math.exp(-dt * 6);
    }
    this.prevCrouch = inp.crouch;
    const lean = this.state === 'grind' ? GRINDS[this.grind.id].tilt ?? 0 : this.man ? (this.man.nose ? -0.24 : 0.24) + this.man.bal * -0.08 : 0;
    this.tilt += (lean - this.tilt) * Math.min(1, dt * 14);
    if (this.state === 'roll') this.stepRoll(inp, dt); else if (this.state === 'air') this.stepAir(inp, dt); else this.stepGrind(inp, dt);
  }

  // Siła wybicia: rośnie do pełnej, chwilę trzyma, po przetrzymaniu spada.
  power(c = this.charge) {
    if (c < TUNE.chargeFull) return 0.15 + 0.85 * (c / TUNE.chargeFull) ** 0.8;
    const over = c - TUNE.chargeFull - TUNE.chargeHold;
    return over <= 0 ? 1 : Math.max(0.45, 1 - over * 1.1);
  }
  pop(inp) {
    const p = this.power(), g = this.state === 'grind' ? this.grind : null;
    const lift = Math.max(0, this.climb) * 0.45; this.climb = 0;
    this.vy = TUNE.popMin + TUNE.popRange * p;
    if (g) { this.vy *= 0.85; this.leaveGrind(inp); } else { this.startAir(); this.quality = p > 0.97 ? 1 : 0.55 + 0.4 * p; }
    if (!g) this.vy += lift;
    this.popped = true; this.spin = -this.wind * TUNE.windSpin;
    this.emit('pop', { power: p });
  }
  startAir() {
    Object.assign(this, { state: 'air', takeSw: this.switched, slide: 0, coy: 0, airT: 0, flip: null, flips: [], popY: this.y, peak: this.y, from: [this.x, this.z], popped: false, ramped: false, man: null, grabT: 0, grabbing: false, letGo: 9, lateF: false, lateB: false, body: 0, spin: 0, quality: 1 });
  }

  advance(dt, k = 1) { // ruch poziomy; k = cosinus nachylenia, bo v liczymy wzdłuż powierzchni
    const [fx, fz] = this.fwd(), ox = this.x, oz = this.z;
    this.world.move(this, fx * this.v * k * dt, fz * this.v * k * dt, this.y, TUNE.radius, TUNE.height, TUNE.step);
    const dx = (this.x - ox) / dt, dz = (this.z - oz) / dt, along = dx * fx + dz * fz, lost = this.v * k - along;
    if (lost > 0.02 * this.v + 0.01) {
      if (lost > TUNE.crash) { this.bail('Uderzenie'); return; }
      const sp = Math.hypot(dx, dz);
      if (sp > 0.3 && this.state === 'roll') this.dir = Math.atan2(-dx, -dz);
      this.v = Math.min(this.v, sp / k);
    }
  }
  stepRoll(inp, dt) {
    if (this.manT > 0 && !this.man && this.v > 1.2 && this.landT > 0.1) this.startManual(inp);
    else if (this.man && inp.manual) this.endManual();
    const g = this.world.slope(this.x, this.z, this.y);
    if (inp.fwd && !inp.back && !g && !this.man && !this.charging && this.pushT <= 0 && this.v < TUNE.maxPush) { this.v += (this.v < 1.5 ? 2.3 : 1.75) * (1 - this.v / (TUNE.maxPush + 1.2)); this.pushT = 0.72; this.sincePush = 0; this.emit('push'); }
    this.v = Math.max(0, this.v - (0.2 + 0.011 * this.v * this.v + (inp.back && !this.man && !this.slide ? 5.5 : 0) + Math.abs(this.lean) * this.v * 0.035 + Math.abs(this.slide) * TUNE.slideDrag) * dt);
    // Powerslide: hamowanie ze skrętem stawia deskę w poprzek i zdziera prędkość.
    const want = inp.back && inp.side && !this.man && !this.charging && this.v > (this.slide ? 1 : TUNE.slideMin) ? inp.side : 0;
    if (want && !this.slide) this.emit('slide');
    this.slide += (want - this.slide) * Math.min(1, dt * (want ? 11 : 9)); if (!want && Math.abs(this.slide) < 0.03) this.slide = 0;
    this.body = -this.slide * 1.25;
    if (this.man && !this.stepManual(inp, dt)) return;
    // Skręt wchodzi miękko, a puszczony klawisz szybko prostuje deskę.
    this.lean += (inp.side * (this.charging ? 0.22 : this.slide ? 0.45 : 1) - this.lean) * Math.min(1, dt * (inp.side ? 6.5 : 10));
    this.dir -= this.lean * dt * (this.v < 0.4 ? 1.9 : 2.3 / (1 + this.v * 0.13));
    // Rampa: grawitacja hamuje pod górę, rozpędza w dół i ściąga na bok przy jeździe skosem.
    let cos = 1;
    if (g) {
      let [fx, fz] = this.fwd(); const up = g[0] * fx + g[1] * fz, side = -g[0] * fz + g[1] * fx;
      cos = 1 / Math.sqrt(1 + up * up);
      this.v -= TUNE.gravity * up * cos * dt; this.dir += (TUNE.gravity * side * cos * dt) / Math.max(1.2, this.v);
      if (this.v < 0) { this.v = -this.v; this.dir = wrap(this.dir + PI); this.switched = !this.switched; this.lean = 0; this.pushT = 0; this.emit('fakie'); }
    }
    this.advance(dt, cos);
    if (this.state !== 'roll') return;
    const f = this.world.floor(this.x, this.z, this.y, TUNE.step), was = this.climb, climb = (f - this.y) / dt;
    if (was > 0.4 && was - climb > TUNE.rampLaunch) { // koniec rampy: rozpęd niesie dalej w górę
      // Puszczenie spacji na samej krawędzi dokłada wybicie. Na quarterze bez W lot wraca na rampę, z W ląduje na podeście.
      const p = this.charging ? this.power() : 0, back = g?.[2] && !inp.fwd;
      this.charging = false; this.v = back ? 0.55 : Math.max(0.3, Math.sqrt(Math.max(0, this.v * this.v - was * was))); this.startAir(); this.vy = was + p * 1.3; this.climb = 0; this.popped = true; this.ramped = true;
      if (back) { this.dir = wrap(this.dir + PI); this.switched = !this.switched; }
      this.emit('pop', { power: 0.4 + p * 0.6 });
    } else if (this.y > f + 0.05) { const c = this.charging ? this.charge + 1e-6 : 0, s = this.spin; this.charging = false; this.climb = 0; this.startAir(); this.vy = 0; this.coy = c; this.spin = s; } else { this.climb = Math.max(-8, Math.min(8, climb)); this.y = f; }
    this.pitch += (Math.atan(g ? (() => { const [fx, fz] = this.fwd(); return g[0] * fx + g[1] * fz; })() : 0) - this.pitch) * Math.min(1, dt * 22);
  }

  stepAir(inp, dt) {
    this.airT += dt; this.pitch *= Math.exp(-dt * 5);
    // W i S liczą się w locie dopiero po ponownym naciśnięciu: trzymane od odpychania nie zmieniają triku.
    if (!inp.fwd) this.upF = true; else if (this.upF) this.lateF = true;
    if (!inp.back) this.upB = true; else if (this.upB) this.lateB = true;
    this.grabbing = !!inp.grab && !this.flip && this.popped && this.airT > 0.08; this.letGo += dt;
    if (this.grabbing) { this.grabT += dt; this.letGo = 0; }
    this.vy -= TUNE.gravity * dt; this.y += this.vy * dt; this.peak = Math.max(this.peak, this.y);
    // Spacja puszczona tuż za krawędzią nadal wybija.
    if (this.coy) { if (!inp.crouch && this.airT < TUNE.coyote) { const p = this.power(this.coy); this.vy = TUNE.popMin + TUNE.popRange * p; this.popped = true; this.quality = p > 0.97 ? 1 : 0.55 + 0.4 * p; this.coy = 0; this.emit('pop', { power: p }); } else if (this.airT >= TUNE.coyote) this.coy = 0; }
    // Obrót ciała: im lepszy zamach przed wybiciem, tym większa prędkość maksymalna.
    const wound = Math.max(0, this.wind * inp.side), max = TUNE.spinMax + TUNE.spinWind * wound;
    if (this.exitSlide) { const e = this.exitGoal - this.body; this.spin = Math.sign(e) * Math.min(6, Math.abs(e) * 12); }
    else if (inp.side) this.spin += Math.sign(-inp.side * max - this.spin) * Math.min(TUNE.spinAccel * dt, Math.abs(-inp.side * max - this.spin));
        else {
          // Bez klawisza ciało samo domyka mały brakujący kąt, dużego błędu nie naprawi.
          this.spin *= Math.exp(-dt * 5.5);
          const miss = nearest(this.body, PI); if (this.vy < 0 && Math.abs(miss) < 42 * DEG) this.body -= miss * Math.min(1, dt * 5);
        }
    this.body += this.spin * dt;
    this.stepFlip(inp, dt);
    this.advance(dt);
    if (this.state !== 'air') return;
    if (this.grindT > 0 && this.regrind <= 0 && this.vy < 1.2 && this.tryGrind()) return;
    const f = this.world.floor(this.x, this.z, this.y - this.vy * dt, 0.02);
    if (this.y <= f) { this.y = f; if (f > 0.3 && this.world.water?.(this.x, this.z)) this.bail('Kąpiel w fontannie'); else this.land(); }
  }
  stepFlip(inp, dt) {
    if (this.bufT > 0 && this.buf && !this.flip && this.popped && this.airT > 0.02) { this.flip = { type: this.buf, ang: 0, lock: 0 }; this.emit('flip', { type: this.buf }); this.buf = null; return; }
    const key = inp.kick ? 'kick' : inp.heel ? 'heel' : inp.shove ? 'shove' : inp.varial ? 'varial' : inp.tre ? 'tre' : null;
    if (!this.flip) {
      if (key && this.popped && !this.grabbing && this.airT > 0.02) { this.flip = { type: key, ang: 0, lock: 0 }; this.emit('flip', { type: key }); }
      return;
    }
    const F = FLIPS[this.flip.type];
    this.flip.ang += (F.period / F.time) * dt; this.flip.lock -= dt;
    if (!key || this.flip.lock > 0 || this.flip.ang < F.period * 0.55) return;
    // Drugie naciśnięcie = łapanie deski stopami. Liczy się, jak blisko kółka są ziemi.
    const err = nearest(this.flip.ang, F.period) * (PI * 2 / F.period), turns = Math.round(this.flip.ang / F.period);
    if (Math.abs(err) > TUNE.catchOk) { this.emit('missCatch', { early: err > 0 ? false : true }); this.flip.bad = true; this.flip.lock = TUNE.catchLock; this.quality *= 0.7; return; }
    const perfect = Math.abs(err) < TUNE.catchPerfect;
    this.quality *= perfect ? 1 : 1 - 0.45 * ((Math.abs(err) - TUNE.catchPerfect) / (TUNE.catchOk - TUNE.catchPerfect));
    this.flips.push({ type: this.flip.type, turns }); this.flip = null;
    this.emit('catch', { perfect });
  }

  record({ ids, names, points }, q = 1) { this.ids.push(...ids); this.line.push(...names); this.points += points * q; }
  airTrick(half) { return describeAir({ half, sw: this.takeSw, flips: this.flips, height: this.peak - this.popY, popped: this.popped, ramped: this.ramped, grab: this.grabT, grabName: this.lateF ? 'Nose' : this.lateB ? 'Tail' : this.body > 0.6 ? 'Melon' : 'Indy' }); }

  land() {
    if (this.flip) return this.bail(this.flip.bad ? 'Złapana bokiem' : 'Deska niezłapana');
    this.impact = Math.min(1, -this.vy / 7); this.prevCrouch = false; // przytrzymana spacja od razu ładuje następne wybicie
    if (this.vy < -TUNE.hardLanding && !this.world.slope(this.x, this.z, this.y)) return this.bail('Za wysoko');
    if (this.grabT > 0.16 && this.letGo < TUNE.grabRelease) return this.bail('Za późno puszczona deska');
    const half = Math.round(this.body / PI), exit = this.exitSlide, err = Math.abs(this.body - half * PI);
    if (err > TUNE.landOk) return this.bail(half === 0 || Math.abs(this.body) < Math.abs(half) * PI ? 'Obrót niedokręcony' : 'Obrót przekręcony');
    const clean = err < TUNE.landClean, g = this.world.slope(this.x, this.z, this.y);
    if (g) { // lądowanie na pochyłości: liczy się tylko ruch wzdłuż powierzchni
      const [fx, fz] = this.fwd(), up = g[0] * fx + g[1] * fz, cos = 1 / Math.sqrt(1 + up * up);
      this.v = Math.max(0.3, this.v * cos + this.vy * up * cos);
    }
    this.climb = 0;
    if (!clean) { this.v *= 0.72; this.quality *= 0.7; this.wob = 1; }
    else if (this.quality > 0.97 && this.flips.length + Math.abs(half) > 0) this.v += 0.35; // czyste lądowanie niesie dalej
    this.record(this.airTrick(exit ? 0 : half), this.quality);
    if (half % 2) this.switched = !this.switched;
    this.body = 0; this.spin = 0; this.vy = 0; this.state = 'roll'; this.exitSlide = false; this.landT = 0; this.wind = 0;
    if (this.manT > 0 && this.v > 1.2 && clean) { this.startManual(null); return; }
    this.bank(clean);
  }
  // Zapisuje całą linię trików do wyniku.
  bank(clean = true) {
    if (this.line.length) {
      const total = Math.round(this.points * this.combo * (1 + 0.25 * (this.line.length - 1)));
      this.score += total; this.ids.forEach((i) => this.done.add(i));
      this.emit('land', { names: this.line, ids: this.ids, points: total, clean: clean && this.quality > 0.85, sketchy: !clean, combo: this.combo, switched: this.switched });
      if (total > 80) this.combo = Math.min(5, this.combo + 1);
      this.idle = 0;
    }
    this.line = []; this.ids = []; this.points = 0;
  }

  // Manual: jazda na dwóch kołach. W dociska nos, S ogon; przechył do tyłu to gleba, do przodu tylko koniec (w nose manualu odwrotnie).
  startManual(inp) {
    const nose = inp ? !!inp.fwd : this.lateF;
    this.man = { nose, t: 0, bal: (this.rand() < 0.5 ? -1 : 1) * (0.1 + 0.12 * this.rand()), balV: 0 }; this.manT = 0; this.charging = false; this.pushT = 0;
    const id = nose ? 'nosemanual' : 'manual', name = nose ? 'Nose manual' : 'Manual';
    this.line.push(name); this.ids.push(id); this.points += 60; this.emit('manual', { name });
  }
  stepManual(inp, dt) {
    const m = this.man; m.t += dt;
    const wobble = Math.sin(m.t * 4.1) * 0.5 + (this.rand() - 0.5) * 1.5;
    m.balV += (m.bal * (TUNE.manualPull + TUNE.manualGrow * m.t) + wobble + (inp.fwd - inp.back) * TUNE.manualKick - m.balV * 1.2) * dt; m.bal += m.balV * dt;
    this.points += (m.nose ? 150 : 120) * dt;
    if (Math.abs(m.bal) > 1) { if (m.bal > 0 === m.nose) { this.bail(m.nose ? 'Przez nos' : 'Za mocno na ogon'); return false; } this.endManual(); }
    else if (this.v < 0.7) this.endManual();
    return true;
  }
  endManual() { if (!this.man) return; if (this.man.t < 0.45) { this.line.pop(); this.ids.pop(); } this.man = null; this.manT = 0; this.bank(true); }

  tryGrind() {
    const T = TUNE, [fx, fz] = this.fwd(), ci = Math.floor((this.x * 2) / 40), cj = Math.floor((this.z * 2) / 40);
    let best = null, bd = T.grindReach;
    for (let i = ci - 1; i <= ci + 1; i++) for (let j = cj - 1; j <= cj + 1; j++) for (const e of this.grid.get(`${i},${j}`) ?? []) {
      const dx = e.bx - e.ax, dz = e.bz - e.az, L = Math.hypot(dx, dz), t = ((this.x - e.ax) * dx + (this.z - e.az) * dz) / L;
      const h = this.y - e.y;
      if (t < -0.35 || t > L - 0.35 || h < -0.14 || h > 0.32) continue;
      const lat = Math.abs(((this.x - e.ax) * dz - (this.z - e.az) * dx) / L);
      if (lat < bd) { bd = lat; best = { e, L, t: Math.max(0.05, t), ux: dx / L, uz: dz / L }; }
    }
    if (!best) return false;
    const along = fx * best.ux + fz * best.uz, sgn = Math.sign(along) || 1;
    if (Math.abs(along) < 0.6) return false; // zbyt stromy najazd
    if (this.flip) { this.bail('Deska niezłapana'); return true; }
    const edgeYaw = Math.atan2(-best.ux * sgn, -best.uz * sgn), rel = wrap(this.yaw - edgeYaw), acute = Math.abs(nearest(rel, PI));
    let kind;
    if (acute < T.grindAlign) kind = '5050'; else if (acute > T.slideAlign) kind = 'slide'; else { this.emit('badAngle'); this.grindT = 0; return false; }
    // Strona: czy przeszkoda była po stronie klatki piersiowej przy najeździe.
    const [ox, oz] = this.from, cx = best.e.ax + best.ux * best.t - ox, cz = best.e.az + best.uz * best.t - oz, right = cx * Math.cos(edgeYaw) - cz * Math.sin(edgeYaw);
    const front = right > 0 !== this.switched, sideName = front ? 'Frontside' : 'Backside';
    const half = kind === '5050' ? Math.round(rel / PI) : 0, air = this.airTrick(half);
    if (half || this.flips.length) this.record(air, this.quality);
    const [nx, nz] = this.fwd(this.yaw), noseOver = (nx * Math.cos(edgeYaw) - nz * Math.sin(edgeYaw)) * right * (this.switched ? -1 : 1) > 0;
    const id = kind === '5050' ? (this.lateF ? 'nosegrind' : this.lateB ? '50' : '5050') : this.lateF ? 'noseslide' : this.lateB ? 'tailslide' : noseOver ? 'boardslide' : 'lipslide', G = GRINDS[id], name = `${sideName} ${G.name}`;
    const away = -Math.sign(right) || 1, shift = G.off ? [Math.cos(edgeYaw) * away * G.off, -Math.sin(edgeYaw) * away * G.off] : [0, 0];
    this.v *= Math.abs(along); this.dir = edgeYaw;
    if (half % 2) this.switched = !this.switched;
    this.body = kind === '5050' ? 0 : Math.sign(rel) * PI / 2;
    const off = kind === '5050' ? acute / T.grindAlign : (PI / 2 - acute) / (PI / 2 - T.slideAlign);
    this.bal = (this.rand() < 0.5 ? -1 : 1) * (0.08 + 0.22 * off + 0.15 * (bd / T.grindReach)); this.balV = 0;
    Object.assign(this, { state: 'grind', grind: { ...best, sgn, kind, id, name, shift, side: away * (G.off ?? 0), from: [this.x, this.z, this.y], hard: G.hard, time: 0, rail: best.e.rail }, y: best.e.y, vy: 0, flip: null, flips: [], spin: 0, grindT: 0, charging: false, exitSlide: false, wind: 0 });
    this.line.push(name); this.ids.push(id); this.points += G.points;
    this.emit('grind', { name });
    return true;
  }
  stepGrind(inp, dt) {
    const g = this.grind;
    g.time += dt; g.t += g.sgn * this.v * dt;
    this.v = Math.max(0, this.v - (g.rail ? 0.45 : 0.9) * dt);
    this.x = g.e.ax + g.ux * g.t + g.shift[0]; this.z = g.e.az + g.uz * g.t + g.shift[1];
    // Deska wsuwa się na krawędź przez ułamek sekundy zamiast przeskakiwać.
    if (!g.gap) g.gap = [g.from[0] - this.x, g.from[1] - this.z, g.from[2] - g.e.y]; const near = Math.exp(-g.time * 16);
    this.x += g.gap[0] * near; this.z += g.gap[1] * near; this.y = g.e.y + Math.max(0, g.gap[2]) * near;
    // Odwrócone wahadło: samo ucieka coraz szybciej, A/D kontruje.
    const wobble = Math.sin(g.time * 5.3 + g.t) * 0.5 + (this.rand() - 0.5) * 1.6;
    this.balV += (this.bal * (5 + 3 * g.time) * g.hard + wobble + inp.side * 7.5 - this.balV * 1.1) * dt;
    this.bal += this.balV * dt;
    this.points += 160 * g.hard * dt;
    if (Math.abs(this.bal) > 1) return this.bail('Utrata balansu');
    if (this.v < 0.5) { this.vy = 0.4; this.leaveGrind(inp); return; }
    if ((g.t < 0 || g.t > g.L) && !this.follow()) { this.vy = 0.55; this.leaveGrind(inp); }
  }
  // Koniec krawędzi: jeśli następna zaczyna się w tym samym miejscu i skręca łagodnie, ślizg trwa dalej (łuki, cembrowiny, długie murki).
  follow() {
    const g = this.grind, end = g.t > g.L, x = end ? g.e.bx : g.e.ax, z = end ? g.e.bz : g.e.az, over = end ? g.t - g.L : -g.t, hx = g.ux * g.sgn, hz = g.uz * g.sgn;
    let best = null, bc = Math.cos(34 * DEG); const ci = Math.round(x * 5), cj = Math.round(z * 5);
    for (let i = ci - 1; i <= ci + 1; i++) for (let j = cj - 1; j <= cj + 1; j++) for (const e of this.ends.get(`${i},${j}`) ?? []) {
      if (e === g.e || Math.abs(e.y - g.e.y) > 0.05) continue;
      const L = Math.hypot(e.bx - e.ax, e.bz - e.az), ux = (e.bx - e.ax) / L, uz = (e.bz - e.az) / L;
      for (const sgn of [1, -1]) { const sx = sgn > 0 ? e.ax : e.bx, sz = sgn > 0 ? e.az : e.bz, c = (ux * hx + uz * hz) * sgn; if (Math.hypot(sx - x, sz - z) < 0.12 && c > bc) { bc = c; best = { e, L, ux, uz, sgn, t: sgn > 0 ? Math.min(over, L) : Math.max(0, L - over) }; } }
    }
    if (!best) return false;
    const yaw = Math.atan2(-best.ux * best.sgn, -best.uz * best.sgn), turn = wrap(yaw - this.dir);
    Object.assign(g, best, { rail: best.e.rail, shift: [Math.cos(yaw) * g.side, -Math.sin(yaw) * g.side] });
    this.dir = yaw; this.balV += turn * 0.9; // zakręt wytrąca z równowagi
    g.turned = (g.turned ?? 0) + Math.abs(turn); if (g.turned > 45 * DEG && !g.curve) { g.curve = true; this.line.push('po łuku'); this.ids.push('curve'); this.points += 250; this.emit('grind', { name: `${g.name} po łuku` }); }
    return true;
  }
  leaveGrind(inp) {
    const g = this.grind, body = this.body;
    this.dir -= inp.side * 0.16;
    // Zejście z krawędzi: przesunięcie na bok, żeby nie wylądować z powrotem na niej.
    const s = inp.side || (this.bal > 0 ? 1 : -1), rx = Math.cos(this.dir), rz = -Math.sin(this.dir);
    if (g.t > 0 && g.t < g.L) { this.x += rx * s * 0.12; this.z += rz * s * 0.12; }
    const q = this.quality;
    this.startAir(); this.quality = q; this.body = body; this.exitSlide = g.kind === 'slide'; this.regrind = 0.3;
    // Zejście z boardslide'a: domyślnie do jazdy przodem; kierunek przytrzymany zgodnie z obrotem kończy tyłem (switch).
    this.exitGoal = inp.side && -Math.sign(inp.side) === Math.sign(body) && !(this.bal * inp.side < -0.25) ? Math.sign(body) * PI : 0; this.grind = null; this.charging = false;
  }

  bail(reason) {
    if (this.state === 'bail') return;
    this.emit('bail', { reason, lost: this.line });
    Object.assign(this, { state: 'bail', bailT: 0, line: [], ids: [], points: 0, combo: 1, flip: null, flips: [], charging: false, exitSlide: false, grind: null, lean: 0, climb: 0, pitch: 0, man: null, manT: 0, grabbing: false, grabT: 0 });
  }
  stepBail(dt, inp) {
    this.bailT += dt; this.v *= Math.exp(-dt * 3.2); this.vy -= TUNE.gravity * dt; this.y += this.vy * dt;
    const [fx, fz] = this.fwd(); this.world.move(this, fx * this.v * dt, fz * this.v * dt, this.y, TUNE.radius, TUNE.height, 0.5);
    const f = this.world.floor(this.x, this.z, this.y, 0.5); if (this.y <= f) { this.y = f; this.vy = 0; }
    if (this.bailT > 1.7 || (this.bailT > 0.65 && (inp.skip || inp.crouch))) { // spacja lub W skraca zbieranie się
      const p = this.world.findFree(this.x, this.z); this.place(p.x, p.z, this.dir); this.emit('recover'); }
  }
}
