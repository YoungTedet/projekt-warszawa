import { fountains } from './data/fountains.js';
import { Places } from './audio-places.js';
import { current as metro, TRAIN } from './underground/metro-sim.js';
import { P as metroAt, ST as metroST } from './underground/metro-frame.js';

// Dźwięki syntezowane w WebAudio, bez plików. Startują po pierwszym geście użytkownika, klawisz M je wycisza.
// Pętle szumu mają stałe węzły i zmieniane głośności; krótkie zdarzenia (kroki, dzwonki, ptaki) powstają na bieżąco.
const C = 343, TAU = Math.PI * 2, rnd = Math.random, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const DIAL = 160; // wysokość tarcz zegara Pałacu; wieża stoi w punkcie (0, 0)
// Kroki i kółka deski: [pasmo, dobroć, głośność kroku, drugi stuk] oraz [szorstkość, odstęp fug w metrach, siła stuku].
const STEP = { plyty: [420, 1.1, 1, 1700], chodnik: [440, 1.1, 1, 1800], kostka: [520, 1.2, 1.05, 2100], asfalt: [330, 0.9, 0.85, 1300], beton: [360, 1, 0.9, 1500], drewno: [190, 2.6, 1.3, 900], trawa: [900, 0.5, 0.5, 0], szyna: [700, 3, 1, 3200], schody: [430, 1.1, 1, 1700] };
const ROLL = { beton: [0.16, 3.53, 0.35], plyty: [0.5, 0.5, 0.75], chodnik: [0.5, 0.5, 0.8], asfalt: [0.85, 0, 0], kostka: [1.1, 0.12, 0.42], drewno: [0.45, 0.145, 0.3], trawa: [0.3, 0, 0], szyna: [0.8, 0.7, 1] };

// Mapa nawierzchni opisuje poziom ulicy. Pod ziemią, na schodach i podestach jest twarda posadzka; w locie słychać to, co pod deską. Zagroda (beton, drewno) ma własne dno i rampy.
export const underfoot = (kind, y, air = false) => (kind !== 'beton' && kind !== 'drewno' && (y < -0.3 || (y > 0.15 && !air)) ? 'plyty' : kind);
export class Sound {
  constructor() { this.on = true; this.loops = {}; this.t = 0; this.walked = 0; this.rolled = 0; this.cars = []; this.last = {}; }
  // ctx można podać z zewnątrz (OfflineAudioContext w testach).
  start(ctx) {
    if (this.ctx) { this.ctx.resume?.(); return; }
    const K = globalThis.AudioContext || globalThis.webkitAudioContext; if (!ctx && !K) return;
    const x = (this.ctx = ctx ?? new K()), lim = x.createDynamicsCompressor(); this.out = x.createGain(); this.out.gain.value = this.on ? 0.7 : 0; lim.threshold.value = -14; lim.ratio.value = 5; lim.attack.value = 0.004; lim.release.value = 0.2; this.out.connect(lim).connect(x.destination);
    const b = (this.noise = x.createBuffer(1, x.sampleRate * 3, x.sampleRate)), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = rnd() * 2 - 1;
    this.loop('roll', 'bandpass', 420, 0.7); this.loop('rattle', 'bandpass', 1900, 1.4); this.loop('grind', 'bandpass', 2900, 3.5); this.loop('slide', 'bandpass', 1250, 1.6); this.loop('squeak', 'bandpass', 2600, 9); this.loop('whir', 'bandpass', 3100, 6);
    this.loop('city', 'lowpass', 190, 0.4); this.loop('hum', 'bandpass', 480, 0.5); this.loop('wind', 'bandpass', 700, 0.5); this.loop('leaves', 'bandpass', 3400, 0.4); this.loop('water', 'bandpass', 2300, 0.45); this.loop('splash', 'bandpass', 700, 0.6);
    this.loop('metroLow', 'lowpass', 95, 0.8); this.loop('metroRail', 'bandpass', 620, 0.8); this.loop('metroBrake', 'bandpass', 2750, 14); this.loop('metroGust', 'bandpass', 420, 0.5); this.loop('metroAir', 'lowpass', 260, 0.6); this.loop('breath', 'bandpass', 1300, 0.8);
    this.voices = Array.from({ length: 5 }, () => this.vehicle()); this.tram = this.tramVoice();
    setTimeout(() => this.babble(), 50);
  }
  loop(name, type, f, q, to = this.out) {
    const x = this.ctx, s = x.createBufferSource(), fl = x.createBiquadFilter(), g = x.createGain();
    s.buffer = this.noise; s.loop = true; s.loopStart = rnd(); fl.type = type; fl.frequency.value = f; fl.Q.value = q; g.gain.value = 0; s.connect(fl).connect(g).connect(to); s.start(0, rnd() * 2);
    return (this.loops[name] = { g: g.gain, f: fl.frequency, s });
  }
  set(name, gain, freq, tc = 0.05) { const l = this.loops[name]; if (!l) return; l.g.setTargetAtTime(gain, this.ctx.currentTime, tc); if (freq) l.f.setTargetAtTime(freq, this.ctx.currentTime, tc); }
  // Wyjście z panoramą i ściszeniem dla zdarzeń w przestrzeni; null, gdy za daleko.
  at(x, z, reach, y = 1.5) {
    const L = this.me; if (!L) return null; const dx = x - L.x, dz = z - L.z, d = Math.hypot(dx, dz, y - L.y - 1.6); if (d > reach) return null;
    const p = this.ctx.createStereoPanner(), g = this.ctx.createGain(), side = Math.cos(L.yaw) * dx - Math.sin(L.yaw) * dz; p.pan.value = clamp((side / (d + 1.5)) * 0.85, -0.85, 0.85); g.gain.value = (1 / (1 + (d / 6) ** 1.35)) * (1 - d / reach); p.connect(g).connect(this.out); return { to: p, d, delay: d / C };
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
  event(type, d = {}) {
    const S = this.rider ?? {}, k = S.impact ?? 0.4, wood = this.ground === 'drewno' ? 0.62 : 1, soft = this.ground === 'trawa'; // deski tarasu odpowiadają niżej, trawa tłumi stuk
    if (type === 'pop') { const p = 0.45 + 0.55 * d.power, v = 0.94 + rnd() * 0.12; if (!soft) { this.hit(1500 * v * wood, 0.05 + 0.02 * p, p, 1.3); this.hit(3400 * v, 0.018, 0.4 * p, 0.9); } this.hit(300 * v * wood, 0.09, 0.8 * p, 2); this.tone(215 * v * wood, 0.05, 0.27 * p, { bend: 0.6 }); }
    else if (type === 'touch') { const v = 0.95 + rnd() * 0.1; this.hit((260 + 120 * (1 - k)) * wood * v, 0.12 + 0.1 * k, 0.5 + 1.1 * k, 1.4); if (!soft) { this.hit(1700 * v, 0.045, 0.25 + 0.5 * k, 0.8); this.hit(2500 * v, 0.03, 0.12 + 0.2 * k, 1.5, 'bandpass', { delay: 0.012 + 0.016 * rnd() }); } this.hit(420 * wood, 0.07, 0.3 + 0.4 * k, 2, 'bandpass', { delay: 0.018 + 0.02 * rnd() }); this.tone(95 * wood, 0.1, 0.35 * k, { bend: 0.6 }); }
    else if (type === 'kerb') { const g = d.scrape ? 0.35 : 0.35 + (d.k ?? 0.3); this.hit(950, 0.04, g, 1.8); this.hit(330, 0.07, g * 0.9, 1.6); if (d.scrape) this.hit(1500, 0.22, 0.2, 0.9, 'bandpass', { slide: 0.75 }); else this.hit(880, 0.04, g * 0.8, 1.8, 'bandpass', { delay: 0.41 / Math.max(1.2, S.v ?? 2) }); } // koło o kamień; przy zjeździe druga oś chwilę później
    else if (type === 'catch') this.hit(d.perfect ? 1050 : 800, 0.05, 0.6, 2.4); else if (type === 'grind') { if (d.swap) this.hit(S.grind?.rail ? 2100 : 1300, 0.05, 0.35, 3); else this.clank(!!S.grind?.rail); }
    else if (type === 'revert') { this.hit(1300, 0.3, 0.34, 1.1, 'bandpass', { slide: 0.72 }); this.hit(2300, 0.22, 0.07, 6, 'bandpass', { slide: 1.15 }); } else if (type === 'clatter') { const g = d.k ?? 0.4; this.hit(900 + rnd() * 700, 0.05, 0.55 * g, 2); this.hit(330, 0.06, 0.4 * g, 2); if (rnd() < 0.5) this.hit(1900, 0.04, 0.3 * g, 3, 'bandpass', { delay: 0.05 }); } else if (type === 'link') this.hit(1200, 0.03, 0.12, 2);
    else if (type === 'bail') { this.hit(180, 0.3, 1.2, 0.8); this.hit(800, 0.18, 0.5); this.hit(420, 0.35, 0.22, 0.6, 'bandpass', { delay: 0.12, slide: 0.6 }); }
    else if (type === 'push') { this.hit(620, 0.05, 0.22, 1); this.hit(1500, 0.2, 0.09, 0.6, 'bandpass', { delay: 0.05, slide: 0.6 }); } else if (type === 'step') this.step('plyty', 0.8);
    else if (type === 'slide') { this.hit(1700, 0.16, 0.5, 1.2, 'bandpass', { slide: 0.7 }); this.hit(500, 0.08, 0.4, 1.5); } else if (type === 'manual') { this.hit(900, 0.04, 0.3, 2); this.hit(2200, 0.03, 0.12, 1); } else if (type === 'fakie') this.hit(700, 0.12, 0.10, 0.8, 'bandpass', { slide: 1.4 });
  }
  // Wejście na krawędź: stal dzwoni długo i nieharmonicznie, beton i kamień tylko zgrzytają.
  clank(rail) {
    this.hit(rail ? 2400 : 1500, rail ? 0.1 : 0.07, 0.7, rail ? 4 : 1.6); this.hit(420, 0.05, 0.35, 2);
    if (rail) [612, 1486, 2790, 4310].forEach((f, i) => this.tone(f * (0.99 + rnd() * 0.02), 0.55 - i * 0.1, 0.06 / (i + 1), { type: i ? 'sine' : 'triangle' })); else this.hit(3600, 0.12, 0.14, 0.8);
  }
  skate(s) {
    this.rider = s; if (!this.ctx) return; const roll = s && s.state === 'roll' ? Math.min(1, s.v / 7) : 0, [rough] = ROLL[this.ground] ?? ROLL.plyty, two = s?.man ? 0.6 : 1, sl = s?.state === 'roll' ? Math.abs(s.slide || 0) * clamp(s.v / 4) : 0;
    this.set('roll', roll * (0.10 + 0.24 * rough) * two, 230 + roll * 360 + rough * 60); this.set('rattle', roll * roll * (0.02 + 0.09 * rough) * two, 1500 + 900 * roll);
    this.set('slide', sl * (0.22 + 0.2 * rough), 950 + 90 * (s?.v ?? 0)); this.set('squeak', sl * sl * (this.ground === 'beton' ? 0.10 : 0.03), 2100 + 130 * (s?.v ?? 0));
    const G = s?.state === 'grind' ? s.grind : null, wood = G && G.kind === 'slide', q = clamp(0.3 + (s?.v ?? 0) / 6); // osie po stali świszczą, po betonie chrzęszczą; blat ślizga się głuszej
    this.set('grind', G ? (G.rail ? 0.32 : G.e.kerb ? 0.4 : 0.24) * q * (wood ? 0.55 : 1) : 0, G ? (G.rail ? 2700 + 130 * s.v : (G.e.kerb ? 880 : 1150) + 60 * s.v) * (wood ? 0.6 : 1) : undefined);
    this.set('whir', s?.state === 'air' ? 0.035 * clamp(s.v / 6) : 0, 2600 + 160 * (s?.v ?? 0), 0.08); // kółka kręcą się dalej w powietrzu
  }
  // Fugi pod kółkami: przednia oś, potem tylna.
  joints(d) { const s = this.rider; if (!s || s.state !== 'roll' || s.v < 0.4) return; const [, gap, k] = ROLL[this.ground] ?? ROLL.plyty; if (!gap) return; this.rolled += d; if (this.rolled < gap) return; this.rolled %= gap; const g = k * clamp(0.12 + s.v / 9) * 0.5, axle = 0.41 / Math.max(0.6, s.v), f = 780 + rnd() * 160; this.hit(f, 0.03, g, 2.2); if (gap > 0.3 && !s.man) this.hit(f * 0.86, 0.035, g * 0.85, 2.2, 'bandpass', { delay: axle }); }
  step(ground, k = 1) { k *= 2.1; const [f, q, g, tick] = STEP[ground] ?? STEP.plyty, v = 0.85 + rnd() * 0.3; if (ground === 'trawa') { this.hit(1500 * v, 0.13, 0.06 * k, 0.5); this.hit(300 * v, 0.09, 0.07 * k, 0.8, 'bandpass', { delay: 0.02 }); return; } this.hit(f * v, 0.07, 0.15 * g * k, q); if (tick) this.hit(tick * v, 0.025, 0.05 * k, 1.5); this.hit(f * 0.8 * v, 0.06, 0.08 * k, q, 'bandpass', { delay: 0.055 + rnd() * 0.02 }); if (tick) this.hit(2600, 0.09, 0.012 * k, 0.5, 'bandpass', { delay: 0.03 }); }

  // Oddech biegnącego: pierwsza połowa fazy to wdech (wyższy, krótszy), druga wydech; słychać go od zmęczenia ok. 0,35.
  breathe(effort, phase) { const k = clamp((effort - 0.35) / 0.65); if (!k && !this.breathed) return; this.breathed = k > 0; const p = phase - Math.floor(phase), w = Math.sin(((p * 2) % 1) * Math.PI), out = p >= 0.5; this.set('breath', k * (0.3 + 0.7 * k) * w * w * (out ? 0.07 : 0.045), out ? 900 : 1700, 0.04); }

  // ---------- pojazdy ----------
  vehicle() { // szum opon + pomruk silnika; efekt Dopplera przez tempo odtwarzania i wysokość tonu
    const x = this.ctx, pan = x.createStereoPanner(), g = x.createGain(), tyre = x.createBufferSource(), tf = x.createBiquadFilter(), e = x.createOscillator(), ef = x.createBiquadFilter(), eg = x.createGain(); g.gain.value = 0; eg.gain.value = 0;
    tyre.buffer = this.noise; tyre.loop = true; tf.type = 'bandpass'; tf.frequency.value = 900; tf.Q.value = 0.55; e.type = 'sawtooth'; e.frequency.value = 50; ef.type = 'lowpass'; ef.frequency.value = 220; tyre.connect(tf).connect(g); e.connect(ef).connect(eg).connect(g); g.connect(pan).connect(this.out); tyre.start(0, rnd() * 2); e.start(); return { pan: pan.pan, g: g.gain, rate: tyre.playbackRate, tf: tf.frequency, ef: ef.frequency, e: e.frequency, eg: eg.gain, car: null };
  }
  tramVoice() {
    const x = this.ctx, pan = x.createStereoPanner(), g = x.createGain(); g.gain.value = 0; g.connect(pan).connect(this.out); const low = this.loop('tramLow', 'lowpass', 150, 1.2, g), rail = this.loop('tramRail', 'bandpass', 640, 1.2, g), sq = x.createGain(), hum = x.createOscillator(), hg = x.createGain(); sq.gain.value = 0; hum.type = 'triangle'; hum.frequency.value = 200; hg.gain.value = 0; hum.connect(hg).connect(g); hum.start(); sq.connect(g);
    // Pisk obręczy na łuku: trzy nieharmoniczne tony rozchwiane szumem.
    const wob = x.createBufferSource(), wf = x.createBiquadFilter(), wg = x.createGain(); wob.buffer = this.noise; wob.loop = true; wf.type = 'lowpass'; wf.frequency.value = 14; wg.gain.value = 900; wob.connect(wf).connect(wg); wob.start(); const tones = [2130, 3270, 4890].map((f, i) => { const o = x.createOscillator(), a = x.createGain(); o.type = i ? 'sine' : 'triangle'; o.frequency.value = f; a.gain.value = [0.5, 0.3, 0.14][i]; wg.connect(o.frequency); o.connect(a).connect(sq); o.start(); return o; }); void tones;
    return { pan: pan.pan, g: g.gain, low, rail, sq: sq.gain, hum: hum.frequency, hg: hg.gain };
  }
  bell(x, z, n = 2) { const o = this.at(x, z, 130, 3); if (!o) return; for (let i = 0; i < n; i++) for (const [r, a, t] of [[1, 0.30, 0.9], [2.76, 0.18, 0.5], [5.4, 0.10, 0.25], [8.9, 0.05, 0.12]]) this.tone(1180 * r, t, a, { to: o.to, delay: o.delay + i * 0.19, attack: 0.001 }); }
  pass(sim, dt) {
    const L = this.me, now = this.ctx.currentTime, hear = (x, z, vx, vz) => { const dx = x - L.x, dz = z - L.z, d = Math.hypot(dx, dz, L.y) + 0.5, vr = ((vx - L.vx) * dx + (vz - L.vz) * dz) / d, side = Math.cos(L.yaw) * dx - Math.sin(L.yaw) * dz; return { d, dop: C / (C + vr), pan: clamp((side / (d + 2)) * 0.9, -0.9, 0.9) }; };
    if (L.y < 60 && L.y > -6) {
      const near = sim.cars.filter((c) => Math.abs(c.fx - L.x) < 75 && Math.abs(c.fz - L.z) < 75).map((c) => [Math.hypot(c.fx - L.x, c.fz - L.z) - c.v * 1.5, c]).sort((a, b) => a[0] - b[0]).slice(0, this.voices.length).map((q) => q[1]), idle = this.voices.filter((v) => !near.includes(v.car)); for (const c of near) if (!this.voices.some((v) => v.car === c)) { const v = idle.pop(); if (v) { v.car = c; v.fresh = true; } }
      for (const v of this.voices) {
        const c = v.car; if (!c || !near.includes(c)) { v.g.setTargetAtTime(0, now, 0.12); if (c && !near.includes(c)) v.car = null; continue; }
        const q = hear(c.fx, c.fz, Math.cos(c.ang) * c.v, Math.sin(c.ang) * c.v), big = c.kind.id === 'bus' ? 1.7 : c.kind.id === 'van' ? 1.2 : 1, elec = (c.tint ?? 0) % 9 === 0, tc = v.fresh ? 0.02 : 0.06, rpm = (22 + (c.v % 4.6) * 9 + c.v * 1.6) / Math.sqrt(big); v.fresh = false; // rpm udaje zmianę biegów
        v.pan.setTargetAtTime(q.pan, now, tc); v.g.setTargetAtTime(((0.045 + 1.5 * (c.v / 13) ** 1.4) * big) / (1 + (q.d / 5) ** 1.5), now, v.fresh ? 0.15 : 0.08); v.rate.setTargetAtTime(q.dop, now, 0.04); v.tf.setTargetAtTime((520 + c.v * 55) * q.dop, now, tc); v.e.setTargetAtTime(rpm * 1.9 * q.dop, now, 0.07); v.ef.setTargetAtTime((130 + 16 * c.v) * q.dop, now, tc); v.eg.setTargetAtTime(elec ? 0.02 : 0.42 / (1 + c.v * 0.16), now, 0.1);
      }
    } else for (const v of this.voices) v.g.setTargetAtTime(0, now, 0.2);
    let t = null, best = L.y > -6 ? 95 : 0; for (const q of sim.trams) for (const p of q.poses) { const d = Math.hypot(p.x - L.x, p.z - L.z, L.y); if (d < best) { best = d; t = q; this.tp = p; } }
    const T = this.tram; if (!t) { T.g.setTargetAtTime(0, now, 0.2); return; }
    const q = hear(this.tp.x, this.tp.z, Math.cos(this.tp.ang) * t.v, Math.sin(this.tp.ang) * t.v), a = Math.abs(wrap(t.poses[0].ang - t.poses.at(-1).ang)), v = clamp(t.v / 11);
    T.pan.setTargetAtTime(q.pan * 0.8, now, 0.08); T.g.setTargetAtTime(1 / (1 + (q.d / 8) ** 1.45), now, 0.1); T.low.g.setTargetAtTime(0.9 * v ** 0.7, now, 0.1); T.low.f.setTargetAtTime((110 + 120 * v) * q.dop, now, 0.1); T.rail.g.setTargetAtTime(0.34 * v, now, 0.1); T.hg.setTargetAtTime(t.v > 0.2 ? 0.035 : 0.012, now, 0.1); T.hum.setTargetAtTime((190 + 62 * t.v) * q.dop, now, 0.12);
    T.sq.setTargetAtTime(a > 0.16 && t.v > 1.2 ? clamp((a - 0.16) * 0.35) * (0.4 + 0.6 * clamp(t.v / 5)) * 0.6 : 0, now, 0.25);
    const was = this.last.tram; if (was?.t === t && was.v < 0.02 && t.v > 0.02) this.bell(t.x, t.z, 2); // odjazd z przystanku
    const ahead = (L.x - t.x) * Math.cos(t.ang) + (L.z - t.z) * Math.sin(t.ang), aside = Math.abs(-(L.x - t.x) * Math.sin(t.ang) + (L.z - t.z) * Math.cos(t.ang)); this.warn = (this.warn ?? 0) - dt; if (ahead > 0 && ahead < 26 && aside < 2.2 && L.y < 3 && t.v > 1 && this.warn < 0) { this.warn = 1.6; this.bell(t.x, t.z, 4); } this.last.tram = { t, v: t.v };
  }

  // ---------- metro ----------
  // Pociąg (dudnienie, szum szyn, hamulce), podmuch z tunelu, szum hali i schodów ruchomych oraz drzwi, sygnał, bramki i windy z MetroSim.events.
  metro(e, deep) {
    const S = metro.sim; if (!S || !this.loops.metroLow) return; const [s, t] = metroST(e.x, e.z), off = Math.hypot(Math.max(0, -60 - s, s - 145), Math.max(0, Math.abs(t) - 26)), k = off > 40 ? 0 : deep * (1 - off / 40); let low = 0, rail = 0, brake = 0;
    if (k) for (const q of S.trains) if (q.on) { const d = Math.max(0, Math.abs(q.s - s) - TRAIN.length / 2), g = 1 / (1 + (Math.hypot(d, (e.y + 14.5) * 1.6, (t - q.t) * 0.6) / 14) ** 1.4), v = clamp(q.v / 14); low += g * v ** 0.8; rail += g * v; brake += q.a < 0 && q.v > 0.4 && q.v < 5 ? g * (1 - q.v / 5) : 0; }
    this.set('metroLow', 1.5 * k * clamp(low), 70 + 70 * clamp(low), 0.12); this.set('metroRail', 0.32 * k * clamp(rail), 420 + 500 * clamp(rail), 0.12); this.set('metroBrake', 0.10 * k * clamp(brake), 2300 + 700 * clamp(brake), 0.1); this.set('metroGust', 0.35 * k * S.wind, 300 + 380 * S.wind, 0.2); this.set('metroAir', 0.10 * k, 240, 0.5);
    for (const q of S.events.splice(0)) {
      if (!k) continue; const tr = q.i === undefined ? null : S.trains[q.i];
      for (const at of tr ? [-2, 0, 2].map((c) => tr.s + c * TRAIN.car) : [q.s]) {
        const [x, z] = metroAt(at, tr ? tr.t : q.t), o = this.at(x, z, tr ? 60 : 22, (tr ? -14.5 : q.y) + 1.4); if (!o) continue; const w = { to: o.to, delay: o.delay };
        if (q.kind === 'sygnał') for (let i = 0; i < 6; i++) this.tone(i % 2 ? 880 : 1175, 0.2, 0.16, { ...w, delay: o.delay + i * 0.32, type: 'triangle', attack: 0.01 });
        else if (q.kind === 'drzwi') { this.hit(2600, 0.5, 0.35, 0.6, 'bandpass', { ...w, slide: 0.5 }); this.hit(240, 0.16, 0.7, 1.2, 'lowpass', { ...w, delay: o.delay + 1.5 }); }
        else if (q.kind === 'stop') this.hit(3400, 0.9, 0.4, 0.5, 'highpass', { ...w, slide: 0.6 });
        else if (q.kind === 'bramka') { this.tone(1760, 0.09, 0.14, w); this.hit(900, 0.12, 0.35, 1.5, 'bandpass', { ...w, delay: o.delay + 0.08 }); }
        else if (q.kind === 'winda') { this.tone(988, 0.5, 0.16, w); this.tone(784, 0.7, 0.14, { ...w, delay: o.delay + 0.22 }); }
      }
    }
  }

  // ---------- ludzie, ptaki, grajek, zegar ----------
  // Gwar: kilkanaście głosów z formantami i losowym rytmem sylab, policzone raz do zapętlonego bufora.
  babble() {
    const x = this.ctx, sr = 16000, N = sr * 7, b = x.createBuffer(2, N, sr); const F = [[700, 1150], [420, 2000], [320, 2350], [520, 950], [380, 820], [610, 1700]];
    for (let v = 0; v < 14; v++) {
      const d = b.getChannelData(v % 2), e = b.getChannelData((v + 1) % 2), f0 = v % 2 ? 185 + rnd() * 50 : 98 + rnd() * 38, own = 0.5 + rnd() * 0.5; let ph = 0, i = Math.floor(rnd() * sr), y = [0, 0, 0, 0], talk = rnd() < 0.6;
      while (i < N) {
        if (!talk) { i += Math.floor(sr * (0.4 + rnd() * 1.3)); talk = true; continue; } const n = 5 + Math.floor(rnd() * 12);
        for (let k = 0; k < n && i < N; k++) { const len = Math.floor(sr * (0.09 + rnd() * 0.13)), [a, c] = F[Math.floor(rnd() * F.length)], p = f0 * (1.12 - 0.25 * (k / n) + (rnd() - 0.5) * 0.18), hiss = rnd() < 0.3 ? 0.2 : 0.02, r1 = Math.exp((-Math.PI * 90) / sr), r2 = Math.exp((-Math.PI * 130) / sr), a1 = 2 * r1 * Math.cos((TAU * a) / sr), a2 = 2 * r2 * Math.cos((TAU * c) / sr);
          for (let j = 0; j < len && i < N; j++, i++) { ph += p / sr; const src = (ph % 1 < 0.12 ? 1 : -0.13) + (rnd() - 0.5) * hiss * 4, s0 = src * 0.05 + a1 * y[0] - r1 * r1 * y[1]; y[1] = y[0]; y[0] = s0; const s1 = src * 0.04 + a2 * y[2] - r2 * r2 * y[3]; y[3] = y[2]; y[2] = s1; const w = Math.sin((Math.PI * j) / len) ** 0.7, o = (s0 + s1 * 0.8) * w * own * 0.16, fade = Math.min(1, i / 2000, (N - i) / 2000); d[i] += o * fade; e[i] += o * 0.45 * fade; } }
        talk = false;
      }
    }
    const s = x.createBufferSource(), f = x.createBiquadFilter(), g = x.createGain(); s.buffer = b; s.loop = true; f.type = 'lowpass'; f.frequency.value = 2600; g.gain.value = 0; s.connect(f).connect(g).connect(this.out); s.start(); this.loops.people = { g: g.gain, f: f.frequency, s };
  }
  bird(green, night, golden) {
    const L = this.me, a = rnd() * TAU, d = 6 + rnd() * 26, o = this.at(L.x + Math.cos(a) * d, L.z + Math.sin(a) * d, 60, 7); if (!o) return; const k = 0.10 * (0.5 + green), kind = rnd();
    if (night) { if (kind < 0.6) for (let i = 0, n = 3 + rnd() * 5, f = 2200 + rnd() * 1500; i < n; i++) this.tone(f, 0.11, k * 0.8, { to: o.to, delay: i * 0.14, bend: 0.92 }); return; } // słowik: powtarzane nuty
    if (kind < 0.5) for (let i = 0, n = 2 + rnd() * 5; i < n; i++) this.tone(3300 + rnd() * 1500, 0.07, k, { to: o.to, delay: i * (0.16 + rnd() * 0.12), bend: 0.72 + rnd() * 0.5 }); // wróble
    else if (kind < 0.75 || golden) for (let i = 0, n = 4 + rnd() * 5, t = 0; i < n; i++) { const w = 0.1 + rnd() * 0.17; this.tone(1700 + rnd() * 1300, w, k, { to: o.to, delay: t, bend: 0.8 + rnd() * 0.45, attack: 0.02, fm: 60, fmRate: 28 }); t += w + 0.04; } // kos
    else for (let i = 0, f = 5200 + rnd() * 700; i < 6; i++) this.tone(i % 2 ? f : f * 0.8, 0.08, k * 0.6, { to: o.to, delay: i * 0.13 }); // bogatka
  }
  swift() { const L = this.me, a = rnd() * TAU, o = this.at(L.x + Math.cos(a) * 22, L.z + Math.sin(a) * 22, 90, 34); if (!o) return; const n = 1 + rnd() * 3; for (let i = 0; i < n; i++) { const t = i * (0.12 + rnd() * 0.3), f = 4500 + rnd() * 500; this.tone(f, 0.55, 0.07, { to: o.to, delay: t, bend: 1.38, attack: 0.05, type: 'triangle', fm: 330, fmRate: 74 }); } }
  flap(f) { const o = this.at(f.x, f.z, 45, 1.5); if (!o) return; for (let i = 0; i < 26; i++) { const t = i * 0.055 + rnd() * 0.05; this.hit(700 + rnd() * 900, 0.05, 0.5 * (1 - i / 28), 0.9, 'bandpass', { to: o.to, delay: t }); } }
  pluck(freq) { // struna Karplusa–Stronga, każda wysokość liczona raz
    this.strings ??= new Map(); if (this.strings.has(freq)) return this.strings.get(freq); const sr = this.ctx.sampleRate, n = Math.floor(sr * 2.2), b = this.ctx.createBuffer(1, n, sr), d = b.getChannelData(0), p = Math.round(sr / freq), q = Float32Array.from({ length: p }, () => rnd() * 2 - 1); for (let k = 0; k < 2; k++) for (let i = 0; i < p; i++) q[i] = 0.5 * (q[i] + q[(i + 1) % p]);
    for (let i = 0; i < n; i++) { const j = i % p; d[i] = q[j] * (1 - i / n); q[j] = 0.4985 * (q[j] + q[(j + 1) % p]); } this.strings.set(freq, b); return b;
  }
  play(x, z) { // cztery akordy rozłożone na palce, 100 uderzeń na minutę
    const now = this.ctx.currentTime, beat = 0.3; this.nextNote ??= now; if (this.nextNote < now - 1) this.nextNote = now; const CH = [[110, 164.81, 220, 261.63, 329.63], [87.31, 174.61, 220, 261.63, 349.23], [130.81, 196, 261.63, 329.63, 392], [98, 146.83, 196, 246.94, 392]], PAT = [0, 2, 3, 4, 1, 3, 4, 2]; let o = null;
    while (this.nextNote < now + 0.25) { o ??= this.at(x, z, 48, 1); if (!o) { this.nextNote = now; return; } const i = (this.beat = (this.beat ?? 0) + 1), ch = CH[Math.floor(i / 8) % 4]; for (const [n, g] of i % 8 === 0 ? [[0, 0.8], [3, 0.4]] : [[PAT[i % 8], 0.45 + rnd() * 0.15]]) { const s = this.ctx.createBufferSource(), v = this.ctx.createGain(); s.buffer = this.pluck(ch[n]); v.gain.value = g; s.connect(v).connect(o.to); s.start(Math.max(now, this.nextNote + rnd() * 0.012)); } this.nextNote += beat; }
  }
  // Wybijanie pełnej godziny według zegara komputera; dźwięk dociera z opóźnieniem zależnym od odległości.
  strike(n) { const L = this.me, d = Math.hypot(L.x, L.z, DIAL - L.y), k = 0.5 / (1 + (d / 170) ** 1.6), o = { to: this.out }; for (let i = 0; i < n; i++) { const t = d / C + i * 2.4; for (const [r, a, len] of [[0.5, 0.5, 5], [1, 0.8, 3.8], [1.19, 0.45, 3], [1.5, 0.3, 2.4], [2, 0.5, 2], [2.74, 0.2, 1.1], [3.76, 0.1, 0.6]]) this.tone(196 * r, len, a * k, { ...o, delay: t, attack: 0.004 }); this.hit(1200, 0.05, 0.2 * k, 1, 'bandpass', { delay: t }); } }

  // Raz na klatkę. e: { x, y, z, yaw, v, night, golden, board, traffic (TrafficView), flying }
  world(dt, e) {
    if (e.city && !this.places) { this.places = new Places(e.city); this.pools = fountains(e.city); } if (!this.ctx || !this.places || dt <= 0) return;
    const p = this.me ?? { ...e, vx: 0, vz: 0 }, dx = e.x - p.x, dz = e.z - p.z, moved = Math.hypot(dx, dz), jump = moved > 4, k = Math.min(1, dt * 8); this.me = { x: e.x, y: e.y, z: e.z, yaw: e.yaw, vx: jump ? 0 : p.vx + (dx / dt - p.vx) * k, vz: jump ? 0 : p.vz + (dz / dt - p.vz) * k };
    this.t += dt; const slow = (this.t - (this.tick ?? -1)) > 0.1; if (slow) { this.tick = this.t; this.ground = underfoot(this.places.at(e.x, e.z), e.y, e.board && this.rider?.state === 'air'); this.green = e.y < -1.5 ? 0 : this.places.trees(e.x, e.z); }
    if (!jump && !e.flying) { if (e.board) this.joints(moved); else if (e.step !== undefined) { if (e.step) this.step(this.ground, e.step); } else { this.walked += moved; const L = moved / dt > 3.5 ? 1.25 : 0.74; if (this.walked > L) { this.walked = 0; this.step(this.ground, L > 1 ? 1.5 : 1); } } }
    if (e.land > 3 && !e.board && !e.flying) { const k = clamp((e.land - 3) / 6); this.hit(95, 0.16, 0.5 + 0.9 * k, 0.9, 'lowpass'); this.hit(240, 0.09, 0.25 + 0.4 * k, 1); } // zeskok pieszo: głuche uderzenie całym ciałem
    this.breathe(e.board || e.flying ? 0 : e.effort ?? 0, e.breath ?? 0);
    const T = e.traffic, deep = clamp((-e.y - 1.5) / 5), low = (1 - deep) / (1 + Math.max(0, e.y) / 45); if (T?.sim && this.voices && slow) this.pass(T.sim, 0.1);
    if (slow) {
      const near = T ? T.loudness(e.x, e.z) : 0, day = (e.night ? 0.45 : e.golden ? 0.9 : 1) * (1 - 0.92 * deep); this.metro(e, deep); this.set('city', (0.46 + 0.56 * near) * day * (0.45 + 0.55 / (1 + e.y / 200)) * (1 - 0.35 * this.green), 170 + 80 * near, 0.4); this.set('hum', (0.036 + 0.1 * near) * day * (1 - 0.4 * this.green), 430, 0.4); this.set('wind', Math.min(0.14, e.y / 800), 500 + Math.min(500, e.y * 2), 0.4); this.set('leaves', 0.028 * this.green * (0.6 + 0.4 * Math.sin(this.t * 0.4)) * low, 3200, 0.5);
      let wet = 0; for (const f of this.pools) { const d = Math.max(0, Math.hypot(f.x - e.x, f.z - e.z) - f.r); if (d < 70) wet += Math.min(1, f.r / 6) / (1 + (d / 5) ** 1.7); } this.set('water', Math.min(0.24, wet * 0.2) * low, 2300, 0.3); this.set('splash', Math.min(0.2, wet * 0.16) * low, 700, 0.3); // fontanny
      if (T?.idlers) { const I = T.idlers; let q = 0; for (const a of I.people) if (a.live && /[tT]alk|Drink|listen/.test(a.clip)) { const d = Math.hypot(a.x - e.x, a.z - e.z); if (d < 40) q += 1 / (2 + (d / 3) ** 2); } this.set('people', Math.min(0.75, q * 0.42) * low, 1500 + 1500 * Math.min(1, q), 0.3); for (const s of I.sounds) if (e.y < 30) this.play(s.x, s.z); const f = I.birds?.flap; if (f && f.id !== this.last.flap) { this.last.flap = f.id; this.flap(f); } }
      if (e.y < 40 && deep < 0.5 && rnd() < 0.1 * (e.night ? 0.12 : 0.55) * this.green * (e.golden ? 1.7 : 1)) this.bird(this.green, e.night, e.golden); if (!e.night && deep < 0.5 && rnd() < 0.1 * (e.golden ? 0.16 : 0.07)) this.swift();
      const now = new Date(), h = now.getHours(); if (this.last.hour === undefined) this.last.hour = h; if (h !== this.last.hour) { this.last.hour = h; this.strike(h % 12 || 12); }
    }
  }
  toggle() { this.on = !this.on; if (this.ctx) this.out.gain.setTargetAtTime(this.on ? 0.7 : 0, this.ctx.currentTime, 0.03); return this.on; }
}
