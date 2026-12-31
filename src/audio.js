import { fountains } from './data/fountains.js';
import { Places } from './audio-places.js';
import { current as metro, TRAIN } from './underground/metro-sim.js';
import { Mixer, volumeItems } from './audio/mixer.js';
import { Bank } from './audio/bank.js';
import { Board } from './audio/board.js';
import { Body } from './audio/body.js';
import { Street, Spot, mood, watchMenu } from './audio/street.js';
import { Ekipa } from './audio/skaterzy.js';
import { Station } from './audio/station.js';
import { Rails } from './audio/tory.js';
import { Vehicles, Walkers } from './audio/miasto.js';
import { Murmur, place } from './audio/gwar.js';
import { Grajek } from './audio/grajek.js';
import { Ryk } from './audio/szybkie.js';
import { toLocal as inStation, HALL } from './landmarks/dworzec-hala.js';

// Dźwięki syntezowane w WebAudio, bez plików. Startują po pierwszym geście użytkownika, klawisz M je wycisza.
// Pętle szumu mają stałe węzły i zmieniane głośności; krótkie zdarzenia (kroki, dzwonki, ptaki) powstają na bieżąco.
// Suwaki i ogranicznik: audio/mixer.js. Deska: audio/board.js, kroki i ciało: audio/body.js; przepisy w audio/recipes.js albo nagrania (audio/files.js).
const C = 343, TAU = Math.PI * 2, rnd = Math.random, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const DIAL = 160; // wysokość tarcz zegara Pałacu; wieża stoi w punkcie (0, 0)
// Mapa nawierzchni opisuje poziom ulicy. Pod ziemią, na schodach i podestach jest twarda, gładka posadzka (granit); w locie słychać to, co pod deską. Zagroda (beton, drewno) ma własne dno i rampy.
export const underfoot = (kind, y, air = false) => (kind !== 'beton' && kind !== 'drewno' && (y < -0.3 || (y > 0.15 && !air)) ? 'granit' : kind);
export class Sound {
  constructor() { this.mixer = new Mixer(); this.loops = {}; this.t = 0; this.walked = 0; this.cars = []; this.last = {}; }
  // Otwarcie karty dźwiękowej trwa ok. 0,1 s, więc robimy to w czasie wczytywania. Dźwięk i tak czeka (stan „suspended”), aż gracz coś naciśnie i start() go wznowi.
  open() {
    const K = globalThis.AudioContext || globalThis.webkitAudioContext; if (this.karta || !K) return;
    try { this.karta = new K(); this.noise = this.szum(this.karta); } catch (e) { console.warn('Dźwięk się nie uruchomił:', e.message); }
  }
  szum(x) { const b = x.createBuffer(1, x.sampleRate * 3, x.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = rnd() * 2 - 1; return b; }
  // ctx można podać z zewnątrz (OfflineAudioContext w testach).
  start(ctx) {
    if (this.ctx) { this.ctx.resume?.(); return; }
    if (!ctx) this.open(); if (!ctx && !this.karta) return;
    const x = (this.ctx = ctx ?? this.karta); if (!ctx) x.resume?.(); this.mixer.build(x); const { deska, miasto, ludzie } = (this.bus = this.mixer.bus); this.out = miasto; // out: szyna domyślna
    this.noise ??= this.szum(x);
    this.bank = new Bank(x); this.board = new Board(this.bank, deska); this.body = new Body(this.bank, ludzie); this.loop('whir', 'bandpass', 3100, 6, deska);
    this.loop('city', 'lowpass', 190, 0.4); this.loop('hum', 'bandpass', 480, 0.5);
    this.loop('metroLow', 'lowpass', 95, 0.8); this.loop('metroRail', 'bandpass', 620, 0.8); this.loop('metroBrake', 'bandpass', 2750, 14); this.loop('metroGust', 'bandpass', 420, 0.5); this.loop('metroAir', 'lowpass', 260, 0.6);
    this.street = new Street(this); this.ekipa = new Ekipa(this); this.vehicles = new Vehicles(this); this.walkers = new Walkers(this); this.walkers.wheels = new Spot(this, 'walizka', ludzie); if (!ctx) this.crowdFiles(); this.station = new Station(this); this.rails = new Rails(this.bank, miasto, { jazda: 'metro:jazda', stoi: 'metro:stoi', hala: 'schody' }); if (!ctx) watchMenu(this);
    this.bank.prepare(); setTimeout(() => this.bank.load(), 1500);
  }
  loop(name, type, f, q, to = this.out) {
    const x = this.ctx, s = x.createBufferSource(), fl = x.createBiquadFilter(), g = x.createGain();
    s.buffer = this.noise; s.loop = true; s.loopStart = rnd(); fl.type = type; fl.frequency.value = f; fl.Q.value = q; g.gain.value = 0; s.connect(fl).connect(g).connect(to); s.start(0, rnd() * 2);
    return (this.loops[name] = { g: g.gain, f: fl.frequency, s });
  }
  set(name, gain, freq, tc = 0.05) { const l = this.loops[name]; if (!l) return; l.g.setTargetAtTime(gain, this.ctx.currentTime, tc); if (freq) l.f.setTargetAtTime(freq, this.ctx.currentTime, tc); }
  // Strona, z której dochodzi dźwięk: −0,85 z lewej, 0,85 z prawej.
  side(x, z) { const L = this.me, dx = x - L.x, dz = z - L.z, d = Math.hypot(dx, dz); return clamp(((Math.cos(L.yaw) * dx - Math.sin(L.yaw) * dz) / (d + 1.5)) * 0.85, -0.85, 0.85); }
  // Wyjście z panoramą i ściszeniem dla zdarzeń w przestrzeni; null, gdy za daleko.
  at(x, z, reach, y = 1.5, bus = this.out, ref = 6) {
    const L = this.me; if (!L) return null; const dx = x - L.x, dz = z - L.z, d = Math.hypot(dx, dz, y - L.y - 1.6); if (d > reach) return null;
    const p = this.ctx.createStereoPanner(), g = this.ctx.createGain(), side = Math.cos(L.yaw) * dx - Math.sin(L.yaw) * dz; p.pan.value = clamp((side / (d + 1.5)) * 0.85, -0.85, 0.85); g.gain.value = (1 / (1 + (d / ref) ** 1.35)) * (1 - d / reach); p.connect(g).connect(bus); return { to: p, d, delay: d / C };
  }
  hit(freq, time, gain, q = 1, type = 'bandpass', { to = this.out, delay = 0, slide = 1 } = {}) {
    if (!this.ctx) return; const x = this.ctx, t = x.currentTime + delay, s = x.createBufferSource(), f = x.createBiquadFilter(), g = x.createGain();
    s.buffer = this.noise; f.type = type; f.frequency.setValueAtTime(freq, t); if (slide !== 1) f.frequency.exponentialRampToValueAtTime(freq * slide, t + time); f.Q.value = q; g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(gain, t + 0.002); g.gain.exponentialRampToValueAtTime(0.001, t + time); s.connect(f).connect(g).connect(to); s.start(t, rnd() * 2, time + 0.05);
  }
  tone(freq, time, gain, { to = this.out, delay = 0, type = 'sine', attack = 0.003, bend = 1, fm = 0, fmRate = 0 } = {}) {
    if (!this.ctx) return; const x = this.ctx, t = x.currentTime + delay, o = x.createOscillator(), g = x.createGain(); o.type = type; o.frequency.setValueAtTime(freq, t); if (bend !== 1) o.frequency.exponentialRampToValueAtTime(freq * bend, t + time);
    if (fm) { const m = x.createOscillator(), a = x.createGain(); m.frequency.value = fmRate; a.gain.value = fm; m.connect(a).connect(o.frequency); m.start(t); m.stop(t + time); }
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(gain, t + attack); g.gain.exponentialRampToValueAtTime(0.0005, t + time); o.connect(g).connect(to); o.start(t); o.stop(t + time + 0.02);
  }

  // ---------- deskorolka ----------
  event(type, d = {}) { if (!this.ctx) return; if (type === 'step') this.step('plyty', 0.8); else this.board.event(type, d); }
  skate(s) { if (!this.ctx) return; this.rider = s; this.board.frame(s); this.set('whir', s?.state === 'air' ? 0.05 * clamp(s.v / 6) : 0, 2600 + 160 * (s?.v ?? 0), 0.08); } // kółka kręcą się dalej w powietrzu
  step(ground, k = 1) { this.body.step(ground, k); }

  // ---------- dzwonek zastępczy, gdy nie ma nagrania ----------
  bell(x, z, n = 2) { const o = this.at(x, z, 130, 3); if (!o) return; for (let i = 0; i < n; i++) for (const [r, a, t] of [[1, 0.30, 0.9], [2.76, 0.18, 0.5], [5.4, 0.10, 0.25], [8.9, 0.05, 0.12]]) this.tone(1180 * r, t, a, { to: o.to, delay: o.delay + i * 0.19, attack: 0.001 }); }

  // ---------- metro ----------
  // Pociąg (dudnienie, szum szyn, hamulce), podmuch z tunelu, szum hali i schodów ruchomych oraz drzwi, sygnał, bramki i windy z MetroSim.events.
  metro(e, deep) {
    if (!metro.sim || !this.loops.metroLow) return; let low = 0, rail = 0, brake = 0, idle = 0, k = 0, gust = 0; const near = [];
    for (const S of [metro.sim, ...metro.more]) { // Centrum i obie linie Świętokrzyskiej
      const { frame, y, area: [s0, s1, wide] } = S.st, [s, t] = frame.ST(e.x, e.z), off = Math.hypot(Math.max(0, s0 - s, s - s1), Math.max(0, Math.abs(t) - wide)), m = off > 40 ? 0 : deep * (1 - off / 40); near.push([S, m]); if (!m) continue; k = Math.max(k, m); gust = Math.max(gust, S.wind);
      for (const q of S.trains) if (q.on) { const d = Math.max(0, Math.abs(q.s - s) - TRAIN.length / 2), g = 1 / (1 + (Math.hypot(d, (e.y - y) * 1.6, (t - q.t) * 0.6) / 14) ** 1.4), v = clamp(q.v / 14), was = (this.stood ??= {}); if (q.v < 0.05) was[q.t] = true; else if (q.v > 0.3) { if (was[q.t]) this.leave(q, m, S.st); was[q.t] = false; } idle += g * (1 - v); low += g * v ** 0.8; rail += g * v; brake += q.a < 0 && q.v > 0.4 && q.v < 5 ? g * (1 - q.v / 5) : 0; }
    }
    const R = this.rails, real = R.ready() ? 1 : 0, air = R.ready('hala') ? 0 : 1; R.frame({ jazda: 0.9 * k * clamp(low) * real, stoi: 0.22 * k * clamp(idle), hala: 0.13 * k }, rail / Math.max(0.05, low)); // nagrana jazda zastępuje dudnienie i szum szyn
    this.set('metroLow', 1.5 * (1 - real) * k * clamp(low), 70 + 70 * clamp(low), 0.12); this.set('metroRail', 0.32 * (1 - real) * k * clamp(rail), 420 + 500 * clamp(rail), 0.12); this.set('metroBrake', 0.10 * k * clamp(brake), 2300 + 700 * clamp(brake), 0.1); this.set('metroGust', 0.35 * k * gust, 300 + 380 * gust, 0.2); this.set('metroAir', 0.10 * air * k, 240, 0.5);
    for (const [S, m] of near) for (const q of S.events.splice(0)) {
      if (!m) continue; const tr = q.i === undefined ? null : S.trains[q.i];
      for (const at of tr ? [-2, 0, 2].map((c) => tr.s + c * TRAIN.car) : [q.s]) {
        const [x, z] = S.st.frame.P(at, tr ? tr.t : q.t), o = this.at(x, z, tr ? 60 : 22, (tr ? S.st.y : q.y) + 1.4); if (!o) continue; const w = { to: o.to, delay: o.delay };
        const horn = this.bank.has(`sygnalMetra:${tr?.type}`) ? `sygnalMetra:${tr.type}` : 'sygnalMetra'; // stary skład ma nagranie z Centrum razem z trzaskiem drzwi
        if (q.kind === 'sygnał' && this.bank.has(horn)) { this.bank.play(horn, { ...w, gain: 0.6, far: true, exact: true }); if (horn === 'sygnalMetra' && this.bank.has('drzwiPociagu')) this.bank.play('drzwiPociagu', { ...w, delay: o.delay + 2, gain: 0.7, far: true }); }
        else if (q.kind === 'sygnał') { for (let i = 0; i < 6; i++) this.tone(i % 2 ? 880 : 1175, 0.2, 0.16, { ...w, delay: o.delay + i * 0.32, type: 'triangle', attack: 0.01 }); if (this.bank.has('drzwiPociagu')) this.bank.play('drzwiPociagu', { ...w, delay: o.delay + 2, gain: 0.7, far: true }); } // drzwi zamykają się 2 s po sygnale
        else if (q.kind === 'drzwi' && this.bank.has('drzwiPociagu')) this.bank.play('drzwiPociagu', { ...w, gain: 0.7, far: true });
        else if (q.kind === 'drzwi') { this.hit(2600, 0.5, 0.35, 0.6, 'bandpass', { ...w, slide: 0.5 }); this.hit(240, 0.16, 0.7, 1.2, 'lowpass', { ...w, delay: o.delay + 1.5 }); }
        else if (q.kind === 'stop') this.hit(3400, 0.9, 0.4, 0.5, 'highpass', { ...w, slide: 0.6 });
        else if (q.kind === 'bramka') { this.tone(1760, 0.09, 0.14, w); this.hit(900, 0.12, 0.35, 1.5, 'bandpass', { ...w, delay: o.delay + 0.08 }); }
        else if (q.kind === 'winda') { if (this.bank.has('drzwiWindy')) this.bank.play('drzwiWindy', { to: o.to, delay: o.delay + 0.5, gain: 0.5, far: true }); this.tone(988, 0.5, 0.16, w); this.tone(784, 0.7, 0.14, { ...w, delay: o.delay + 0.22 }); }
      }
    }
  }

  // Odjazd: nagrany rozruch, w którym słychać narastający ton napędu.
  leave(q, k, st) { if (!this.bank.has('metro:odjazd')) return; const [x, z] = st.frame.P(q.s, q.t), o = this.at(x, z, 90, st.y + 1.5, this.bus.miasto, 16); if (o) this.bank.play('metro:odjazd', { to: o.to, delay: o.delay, gain: 0.85 * k, far: true, exact: true }); }

  // ---------- ptaki, grajek, zegar ----------
  bird(green, night, golden) {
    const L = this.me, a = rnd() * TAU, d = 6 + rnd() * 26, o = this.at(L.x + Math.cos(a) * d, L.z + Math.sin(a) * d, 60, 7); if (!o) return; const k = 0.10 * (0.5 + green), kind = rnd();
    if (night) { if (kind < 0.6) for (let i = 0, n = 3 + rnd() * 5, f = 2200 + rnd() * 1500; i < n; i++) this.tone(f, 0.11, k * 0.8, { to: o.to, delay: i * 0.14, bend: 0.92 }); return; } // słowik: powtarzane nuty
    if (kind < 0.5) for (let i = 0, n = 2 + rnd() * 5; i < n; i++) this.tone(3300 + rnd() * 1500, 0.07, k, { to: o.to, delay: i * (0.16 + rnd() * 0.12), bend: 0.72 + rnd() * 0.5 }); // wróble
    else if (kind < 0.75 || golden) for (let i = 0, n = 4 + rnd() * 5, t = 0; i < n; i++) { const w = 0.1 + rnd() * 0.17; this.tone(1700 + rnd() * 1300, w, k, { to: o.to, delay: t, bend: 0.8 + rnd() * 0.45, attack: 0.02, fm: 60, fmRate: 28 }); t += w + 0.04; } // kos
    else for (let i = 0, f = 5200 + rnd() * 700; i < 6; i++) this.tone(i % 2 ? f : f * 0.8, 0.08, k * 0.6, { to: o.to, delay: i * 0.13 }); // bogatka
  }
  swift() { const L = this.me, a = rnd() * TAU, o = this.at(L.x + Math.cos(a) * 22, L.z + Math.sin(a) * 22, 90, 34); if (!o) return; const n = 1 + rnd() * 3; for (let i = 0; i < n; i++) { const t = i * (0.12 + rnd() * 0.3), f = 4500 + rnd() * 500; this.tone(f, 0.55, 0.07, { to: o.to, delay: t, bend: 1.38, attack: 0.05, type: 'triangle', fm: 330, fmRate: 74 }); } }
  pluck(freq) { // struna Karplusa–Stronga, każda wysokość liczona raz
    this.strings ??= new Map(); if (this.strings.has(freq)) return this.strings.get(freq); const sr = this.ctx.sampleRate, n = Math.floor(sr * 2.2), b = this.ctx.createBuffer(1, n, sr), d = b.getChannelData(0), p = Math.round(sr / freq), q = Float32Array.from({ length: p }, () => rnd() * 2 - 1); for (let k = 0; k < 2; k++) for (let i = 0; i < p; i++) q[i] = 0.5 * (q[i] + q[(i + 1) % p]);
    for (let i = 0; i < n; i++) { const j = i % p; d[i] = q[j] * (1 - i / n); q[j] = 0.4985 * (q[j] + q[(j + 1) % p]); } this.strings.set(freq, b); return b;
  }
  play(x, z) { // cztery akordy rozłożone na palce, 100 uderzeń na minutę
    const now = this.ctx.currentTime, beat = 0.3; this.nextNote ??= now; if (this.nextNote < now - 1) this.nextNote = now; const CH = [[110, 164.81, 220, 261.63, 329.63], [87.31, 174.61, 220, 261.63, 349.23], [130.81, 196, 261.63, 329.63, 392], [98, 146.83, 196, 246.94, 392]], PAT = [0, 2, 3, 4, 1, 3, 4, 2]; let o = null;
    while (this.nextNote < now + 0.25) { o ??= this.at(x, z, 48, 1, this.bus.ludzie); if (!o) { this.nextNote = now; return; } const i = (this.beat = (this.beat ?? 0) + 1), ch = CH[Math.floor(i / 8) % 4]; for (const [n, g] of i % 8 === 0 ? [[0, 0.8], [3, 0.4]] : [[PAT[i % 8], 0.45 + rnd() * 0.15]]) { const s = this.ctx.createBufferSource(), v = this.ctx.createGain(); s.buffer = this.pluck(ch[n]); v.gain.value = g; s.connect(v).connect(o.to); s.start(Math.max(now, this.nextNote + rnd() * 0.012)); } this.nextNote += beat; }
  }
  // Wybijanie pełnej godziny według zegara komputera; dźwięk dociera z opóźnieniem zależnym od odległości.
  strike(n) { const L = this.me, d = Math.hypot(L.x, L.z, DIAL - L.y), k = 0.5 / (1 + (d / 170) ** 1.6), o = { to: this.out }; for (let i = 0; i < n; i++) { const t = d / C + i * 2.4; for (const [r, a, len] of [[0.5, 0.5, 5], [1, 0.8, 3.8], [1.19, 0.45, 3], [1.5, 0.3, 2.4], [2, 0.5, 2], [2.74, 0.2, 1.1], [3.76, 0.1, 0.6]]) this.tone(196 * r, len, a * k, { ...o, delay: t, attack: 0.004 }); this.hit(1200, 0.05, 0.2 * k, 1, 'bandpass', { delay: t }); } }

  // Raz na klatkę. e: { x, y, z, yaw, v, night, golden, board, traffic (TrafficView), flying }
  world(dt, e) {
    if (e.city && !this.pools) { this.places ??= new Places(e.city); this.pools = [...fountains(e.city), ...(e.city.staw ? [{ x: -184.5, z: -472, r: 3 }] : [])]; } if (!this.ctx || !this.places || dt <= 0) return;
    const p = this.me ?? { ...e, vx: 0, vz: 0 }, dx = e.x - p.x, dz = e.z - p.z, moved = Math.hypot(dx, dz), jump = moved > 4, k = Math.min(1, dt * 8); this.me = { x: e.x, y: e.y, z: e.z, yaw: e.yaw, vx: jump ? 0 : p.vx + (dx / dt - p.vx) * k, vz: jump ? 0 : p.vz + (dz / dt - p.vz) * k };
    this.t += dt; const slow = (this.t - (this.tick ?? -1)) > 0.1; if (slow) { this.tick = this.t; this.ground = underfoot(this.places.at(e.x, e.z), e.y, e.board && this.rider?.state === 'air'); this.board.ground = this.ground; this.green = e.y < -1.5 ? 0 : this.places.trees(e.x, e.z); }
    if (!jump && !e.flying) { if (e.board) this.board.joints(moved); else if (e.step !== undefined) this.body.frame(e, this.ground); else { this.walked += moved; const L = moved / dt > 3.5 ? 1.25 : 0.74; if (this.walked > L) { this.walked = 0; this.step(this.ground, L > 1 ? 1.5 : 1); } } }
    const T = e.traffic, deep = clamp((-e.y - 1.5) / 5), low = (1 - deep) / (1 + Math.max(0, e.y) / 45); this.ekipa.frame(T?.idlers?.skaterzy, this.places, dt, low); (this.ryk ??= new Ryk(this)).frame(T?.sim, low, dt, T?.hidden); const folk = T?.crowd?.pool?.actors; if (slow) { if (T?.sim) this.vehicles.frame(T.sim, low, 0.1); if (folk) this.walkers.frame(folk, this.places, 0.1); this.chatter(e, folk); }
    if (slow) {
      const near = T ? T.loudness(e.x, e.z) : 0, m = mood({ ...e, near, green: this.green, deep }); this.metro(e, deep); this.station.frame(e, deep, 0.1); this.street.frame({ ...e, near }, 0.1, low, this.pools, this.green); (this.grajek ??= new Grajek(this)).frame(e, 0.1); const real = this.bank.has('ulica') ? 0.45 : 1; this.set('city', m.city * real, m.cityF, 0.4); this.set('hum', m.hum * real, m.humF, 0.4);
      if (T?.idlers) { const I = T.idlers; for (const s of I.sounds) if (e.y < 30 && !this.grajek?.slychac) this.play(s.x, s.z); const f = I.birds?.flap; if (f && f.id !== this.last.flap) { this.last.flap = f.id; this.street.flap(f); } }
      if ((e.night || !this.bank.has('wroble')) && e.y < 40 && deep < 0.5 && rnd() < 0.1 * (e.night ? 0.12 : 0.55) * this.green * (e.golden ? 1.7 : 1)) this.bird(this.green, e.night, e.golden); if (!e.night && deep < 0.5 && rnd() < 0.1 * (e.golden ? 0.16 : 0.07)) this.swift();
      const now = new Date(), h = now.getHours(); if (this.last.hour === undefined) this.last.hour = h; if (h !== this.last.hour) { this.last.hour = h; this.strike(h % 12 || 12); }
    }
  }
  // Gwar: pliki z prywatnego glosy/, wczytywane po jednym, gdy są potrzebne.
  async crowdFiles() {
    try { const { URLS, get } = await import('./audio/pliki.js'), files = new Map(Object.entries(URLS).map(([p, u]) => [p.split('/').pop().replace(/\.\w+$/, ''), u]).filter(([id]) => id.startsWith('gwar.'))); if (files.size) { this.murmur = new Murmur(this.ctx, this.bus.gwar, files, get); this.mixer.crowd = true; } } catch { /* bez nagrań gra działa dalej */ }
  }
  chatter(e, folk) {
    if (!this.murmur || !folk) return; const [u, v] = inStation(e.x, e.z), hall = e.y < 9 && Math.abs(v) < HALL.V && (Math.abs(u) < HALL.U || (e.y < -1 && Math.abs(u) < 200)), near = []; if (!e.flying || e.y < 25) for (const a of folk) if (a.live && !a.inside) { const d = Math.hypot(a.x - e.x, (a.y - e.y) * 3, a.z - e.z); if (d < 45) near.push(d); }
    this.murmur.frame(place(e.x, e.y, e.z, hall), near, this.mixer.talk, 0.1);
  }
  toggle() { return this.mixer.mute(); }
  get on() { return this.mixer.on; }
  // Pozycje do menu Ustawienia; po zmianie suwaka słychać krótką próbkę z tej szyny.
  settings() { return volumeItems(this.mixer, (n) => { if (!this.ctx || n === 'glosy' || n === 'gwar' || n === 'radio') return; if (n === 'deska') this.bank.play('pop', { to: this.bus.deska, gain: 0.6 }); else if (n === 'ludzie') this.step('plyty', 1.4); else this.tone(1180, 0.7, 0.14, { to: n === 'miasto' ? this.bus.miasto : this.mixer.main, attack: 0.002 }); }); }
}
