import { HITS, LOOPS, makeHit, makeLoop } from './recipes.js';
import { FILES } from './files.js';

// Skład gotowych dźwięków: pod jedną nazwą kilka wariantów, z syntezy albo z nagrań. Nagranie po wczytaniu zastępuje syntezę;
// gdy pliku brakuje lub nie da się go odczytać, zostaje synteza.
const HIT_RATE = 44100, LOOP_RATE = 32000, MAX = 44, LEAD = 0.1; // MAX: tyle krótkich dźwięków gra naraz; LEAD: zapas na początku nagranej pętli, dzięki któremu opóźnienie dekodera nie robi szwu
const NONE = { gain: 1, list: [] };
export class Bank {
  constructor(ctx) { this.ctx = ctx; this.hits = new Map(); this.loops = new Map(); this.last = {}; this.live = 0; }
  buffer(data, rate) { const b = this.ctx.createBuffer(1, data.length, rate); b.getChannelData(0).set(data); return b; }
  hit(name) { let v = this.hits.get(name); if (!v) { if (!HITS[name]) return NONE; this.hits.set(name, (v = { gain: 1, list: Array.from({ length: HITS[name][0] }, () => null) })); } return v; }
  // Czy jest z czego zagrać: nagranie już wczytane albo przepis na syntezę.
  has(name) { return this.hits.has(name) || this.loops.has(name) || !!HITS[name] || !!LOOPS[name]; }
  loop(name) { let v = this.loops.get(name); if (!v && LOOPS[name] && this.worker) return void this.hurry(name); if (!v && LOOPS[name]) this.loops.set(name, (v = { v: LOOPS[name][0], gain: 1, buffer: this.buffer(makeLoop(name, LOOP_RATE), LOOP_RATE) })); return v; }
  // Liczy wszystko w osobnym wątku (synteza.js): razem to kilka do kilkunastu sekund obliczeń, które po trochu na wątku gry zacinały ją przez pierwsze kilkanaście sekund.
  // Co potrzebne wcześniej, wychodzi na początek kolejki, a do tego czasu milczy. Bez wątków (testy, stara przeglądarka, błąd) liczy się po kawałku tutaj, przy pierwszym użyciu od razu.
  prepare(later = (f) => setTimeout(f, 12)) {
    const work = [...Object.keys(HITS).flatMap((n) => Array.from({ length: HITS[n][0] }, (_, i) => () => this.variant(n, i))), ...Object.keys(LOOPS).map((n) => () => this.loop(n))];
    const next = () => { work.shift()?.(); if (work.length) later(next); }, here = () => { this.worker?.terminate(); this.worker = null; later(next); };
    if (typeof Worker === 'undefined' || typeof window === 'undefined') return here();
    try { this.worker = new Worker(new URL('./synteza.js', import.meta.url), { type: 'module' }); } catch { return here(); }
    this.queue = [...Object.keys(HITS).flatMap((n) => Array.from({ length: HITS[n][0] }, (_, i) => ({ name: n, i, rate: HIT_RATE }))), ...Object.keys(LOOPS).map((n) => ({ name: n, i: null, rate: LOOP_RATE }))];
    const send = () => { let q; do q = this.queue.shift(); while (q && this.ready(q)); if (q) this.worker.postMessage(q); else { this.worker.terminate(); this.worker = null; } };
    this.worker.onerror = here; this.worker.onmessage = ({ data: q }) => { if (!this.ready(q)) { const b = this.buffer(q.x, q.rate); if (q.i === null) this.loops.set(q.name, { v: LOOPS[q.name][0], gain: 1, buffer: b }); else this.hit(q.name).list[q.i] = b; } send(); }; send();
  }
  ready({ name, i }) { return i === null ? this.loops.has(name) : this.hit(name).list[i] !== null; } // także wtedy, gdy syntezę zastąpiło nagranie z inną liczbą wariantów
  hurry(name) { if (this.queue[0]?.name !== name) this.queue.sort((a, b) => (b.name === name) - (a.name === name)); }
  variant(name, i) { const l = this.hit(name).list; i %= l.length; return (l[i] ??= this.buffer(makeHit(name, HIT_RATE), HIT_RATE)); }
  // Losowy wariant, nigdy dwa razy z rzędu ten sam.
  pick(name) {
    if (this.worker) { const l = this.hit(name).list.filter(Boolean); if (l.length < this.hit(name).list.length) { this.hurry(name); return l[Math.floor(Math.random() * l.length)]; } }
    const n = this.hit(name).list.length; let i = Math.floor(Math.random() * n); if (n > 1 && i === this.last[name]) i = (i + 1 + Math.floor(Math.random() * (n - 1))) % n; this.last[name] = i; return this.variant(name, i);
  }
  // cut: górna granica pasma w Hz (miękkie podłoże, ściana); rate: wysokość; exact: bez losowej zmiany wysokości i siły; far: dźwięk tła, zostawia miejsce desce i krokom; long: po tylu sekundach dźwięk cichnie.
  play(name, { to, gain = 1, rate = 1, delay = 0, cut = 0, exact = false, far = false, long = 0 } = {}) {
    if (!(gain > 0.002) || this.live >= (far ? MAX - 14 : MAX) || !this.hit(name).list.length) return false;
    const b = this.pick(name); if (!b) return false; const x = this.ctx, s = x.createBufferSource(), g = x.createGain(); s.buffer = b; s.playbackRate.value = rate * (exact ? 1 : 0.97 + Math.random() * 0.06); g.gain.value = gain * (exact ? 1 : 0.9 + Math.random() * 0.2) * this.hit(name).gain;
    if (cut) { const f = x.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = cut; f.Q.value = 0.5; s.connect(f).connect(g); } else s.connect(g);
    g.connect(to); this.live++; s.onended = () => { this.live--; g.disconnect(); }; s.start(x.currentTime + delay); if (long) g.gain.setTargetAtTime(0, x.currentTime + delay + long, 0.03); return true;
  }
  // Nagrania z public/snd (spis w files.js), wczytywane po starcie gry. Zwraca liczbę wczytanych plików.
  async load(files = FILES, get = (f) => fetch(`${import.meta.env?.BASE_URL ?? '/'}snd/${f}`)) {
    let n = 0;
    await Promise.all(Object.entries(files).map(async ([name, { list, gain = 1, v, dl }]) => {
      const got = (await Promise.all(list.map(async (f) => { try { const r = await get(f); return r.ok ? await this.ctx.decodeAudioData(await r.arrayBuffer()) : null; } catch { return null; } }))).filter(Boolean);
      if (!got.length) return; n += got.length;
      if (HITS[name]) this.hits.set(name, { gain, list: got }); else if (dl || LOOPS[name]) this.loops.set(name, { v: v ?? LOOPS[name]?.[0] ?? 1, gain, buffer: got[0], ...(dl ? { from: LEAD, to: LEAD + dl } : {}) }); else this.hits.set(name, { gain, list: got });
    }));
    return n;
  }
}

// Miejsce na jedną pętlę: zmiana dźwięku to krótkie przenikanie, więc przejazd z płyt na asfalt nie trzaska.
export class Track {
  constructor(bank, to) { const x = (this.ctx = bank.ctx); this.bank = bank; this.name = null; this.now = null; this.cut = x.createBiquadFilter(); this.cut.type = 'lowpass'; this.cut.frequency.value = 3000; this.cut.Q.value = 0.4; this.g = x.createGain(); this.g.gain.value = 0; this.cut.connect(this.g).connect(to); }
  use(name) {
    if (name === this.name || (name && !this.bank.loop(name))) return; const x = this.ctx, t = x.currentTime, old = this.now; this.name = name; this.now = null;
    if (old) { old.g.gain.cancelScheduledValues(t); old.g.gain.setTargetAtTime(0, t, 0.035); old.s.onended = () => old.g.disconnect(); old.s.stop(t + 0.35); }
    if (!name) return;
    const L = this.bank.loop(name), s = x.createBufferSource(), g = x.createGain(); s.buffer = L.buffer; s.loop = true; g.gain.value = 0; g.gain.setTargetAtTime(L.gain, t, 0.03); s.connect(g).connect(this.cut); const from = L.from ?? 0, to = L.to ?? L.buffer.duration; if (L.to) { s.loopStart = from; s.loopEnd = to; } s.start(t, from + Math.random() * (to - from) * 0.9); this.now = { s, g, v: L.v };
  }
  // v: prędkość w m/s; tempo pętli idzie za nią
  set(gain, v, cut, tc = 0.05) { if (!Number.isFinite(gain + v + cut)) return; const t = this.ctx.currentTime; this.g.gain.setTargetAtTime(gain, t, tc); if (!this.now) return; this.now.s.playbackRate.setTargetAtTime(Math.min(3, Math.max(0.12, v / this.now.v)), t, tc); this.cut.frequency.setTargetAtTime(cut, t, tc); }
}
