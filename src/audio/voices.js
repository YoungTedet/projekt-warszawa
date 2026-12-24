// Odtwarzanie głosów: wczytuje nagrania dopiero, gdy są potrzebne, i prowadzi głos za mówiącym. O tym, kto i kiedy mówi, decyduje lektor.js.
// Nagrania leżą w katalogu glosy/ (poza gitem) pod nazwami z glosy.js, np. glosy/metro.wjazd.kabaty.mp3. Spis plików powstaje przy budowaniu,
// więc gdy ich nie ma, gra o nic nie pyta serwera i działa jak bez tego modułu.
import { LINES } from './glosy.js';
import { Lektor } from './lektor.js';
import { current as metro } from '../underground/metro-sim.js';
import { current as dworzec } from '../underground/dworzec-ruch.js';

const KEEP = 60, GAP = 0.06; // tyle odczytanych nagrań zostaje w pamięci; przerwa między częściami zapowiedzi (s)
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const names = (urls) => new Map(Object.entries(urls).map(([p, url]) => [p.split('/').pop().replace(/\.\w+$/, ''), url]).filter(([id]) => LINES.has(id)));

// Głośność i strona głosu względem słuchacza (yaw jak w grze).
export function hear(p, me) {
  if (!p) return { g: 0, pan: 0 }; if (p.k !== undefined) return { g: 0.55 * p.k, pan: 0 }; const dx = p.x - me.x, dz = p.z - me.z, d = Math.hypot(dx, dz, p.y - me.y - 1.6);
  if (d >= p.reach || (Math.abs(p.y - me.y - 1.6) > 3.5 && Math.min(p.y, me.y) < -2)) return { g: 0, pan: 0 }; // strop między poziomami
  return { g: (1 / (1 + (d / 4) ** 1.35)) * (1 - d / p.reach), pan: clamp(((Math.cos(me.yaw) * dx - Math.sin(me.yaw) * dz) / (d + 1.5)) * 0.85, -0.85, 0.85) };
}

export class Voices {
  constructor(sound, files, { rand, get = (u) => fetch(u).then((r) => (r.ok ? r.arrayBuffer() : null)), show = () => {} } = {}) {
    this.sound = sound; this.files = files; this.get = get; this.show = show; this.cache = new Map(); this.playing = new Set(); this.me = { x: 0, y: 0, z: 0, yaw: 0 };
    this.lektor = new Lektor({ has: (id) => files.has(id), play: (job) => this.play(job), rand }); if (files.size) sound.mixer.voices = true;
  }
  load(id) {
    let q = this.cache.get(id); this.cache.delete(id);
    q ??= (async () => { try { const d = await this.get(this.files.get(id)); return d ? await this.sound.ctx.decodeAudioData(d) : null; } catch { return null; } })().then((b) => { if (!b) this.files.delete(id); return b; }); // popsutego pliku nie próbuje drugi raz
    this.cache.set(id, q); if (this.cache.size > KEEP) this.cache.delete(this.cache.keys().next().value); return q;
  }
  // v.i: numer kwestii, v.parts: zaplanowane źródła, v.held: od której kwestii wznowić rozmowę przerwaną odejściem gracza, v.loud: ktoś właśnie mówi.
  play(job) {
    const v = { job, done: false, i: job.first ?? 0, silent: true, loud: false, last: [], parts: [], shown: -1 }; this.playing.add(v); v.stop = () => this.end(v, 0.15);
    if (job.scene) this.turn(v, 0.05); else Promise.all(job.ids.map((id) => this.load(id))).then((list) => { if (v.done) return; if (list.some((b) => !b) || this.late(v)) { this.end(v); return; } let t = this.sound.ctx.currentTime + 0.05; list.forEach((b, i) => { t = this.part(v, i, b, t) + GAP; }); });
    return v;
  }
  late(v) { return this.lektor.t > v.job.until + 3; } // nagrania doszły za późno
  // Rozmowa idzie kwestia po kwestii; następna wczytuje się, gdy trwa bieżąca.
  turn(v, pause) {
    const { ids, first = 0 } = v.job, i = v.i; v.parts = []; v.loud = false; if (ids[i + 1]) this.load(ids[i + 1]);
    this.load(ids[i]).then((b) => { if (v.done) return; if (!b || (i === first && this.late(v))) { this.end(v); return; } v.silent = true; this.part(v, i, b, this.sound.ctx.currentTime + pause); });
  }
  part(v, i, buffer, t) {
    const x = this.sound.ctx, { mixer } = this.sound, s = x.createBufferSource(), g = x.createGain(), p = x.createStereoPanner(), from = v.job.src(i) ?? v.last[i], q = hear(from, this.me); s.buffer = buffer; let head = s;
    if (from?.k !== undefined || from?.train !== undefined) for (const [type, f] of [['highpass', 320], ['lowpass', 4600]]) { const e = x.createBiquadFilter(); e.type = type; e.frequency.value = f; head = head.connect(e); } // głośnik stacyjny
    g.gain.value = q.g; p.pan.value = q.pan; head.connect(g).connect(p).connect(mixer.bus.glosy); if (v.job.room && mixer.room) p.connect(mixer.room);
    s.onended = () => { g.disconnect(); p.disconnect(); }; s.start(t); v.parts.push({ i, s, g, p, t0: t, t1: t + buffer.duration }); return t + buffer.duration;
  }
  end(v, fade = 0) {
    if (v.done) return; v.done = true; this.playing.delete(v); const t = this.sound.ctx.currentTime;
    for (const q of v.parts) if (q.t1 > t) { q.g.gain.setTargetAtTime(0, t, fade / 3 + 0.01); q.s.stop(t + fade + 0.05); } if (v.text) this.show(null, v.job);
  }
  // Raz na klatkę; e jak w Lektor.update, z yaw.
  update(dt, e) {
    const x = this.sound.ctx; if (!x || !this.sound.mixer.bus.glosy || !(dt > 0)) return; Object.assign(this.me, e.me, { yaw: e.yaw }); this.lektor.update(dt, { metro: metro.sim, dworzec: dworzec.sim, ...e }); const now = x.currentTime;
    for (const v of [...this.playing]) {
      if (!v.parts.length) continue; const { job } = v;
      if (now > v.parts.at(-1).t1) { // koniec zawsze między kwestiami, nigdy w pół słowa
        if (!job.scene || v.over || (!v.silent && v.i === job.ids.length - 1)) this.end(v); else if (v.silent) { v.held = v.i; this.end(v); } else { v.i++; this.turn(v, job.pause(v.i)); } continue;
      }
      const q = v.parts.find((p) => now < p.t1); v.i = q.i; v.loud = now >= q.t0;
      const src = job.src(q.i); if (src) v.last[q.i] = src; else v.over = true; const h = hear(src ?? v.last[q.i], this.me); if (h.g > 0.01) v.silent = false; // mówiący zniknął: kończy kwestię tam, gdzie był
      q.g.gain.setTargetAtTime(h.g, now, src?.k !== undefined ? 0.4 : 0.12); q.p.pan.setTargetAtTime(h.pan, now, 0.06);
      const n = job.scene ? q.i : 0, loud = h.g > 0.03; if (now >= v.parts[0].t0 && loud && (v.shown !== n || !v.text)) { v.shown = n; v.text = true; this.show(caption(job, n), job); } else if (!loud && v.text) { v.text = false; this.show(null, job); }
    }
  }
}
// Napis: rozmowa po jednej kwestii, zapowiedź w całości.
export function caption(job, i) {
  const l = LINES.get(job.ids[i]); if (!job.scene) return { kto: l.kto, tekst: job.ids.map((id) => LINES.get(id).tekst).join(' ').replace(/^./, (c) => c.toUpperCase()) };
  return { kto: l.kto, tekst: l.pl ? `${l.tekst} (${l.pl})` : l.tekst };
}
