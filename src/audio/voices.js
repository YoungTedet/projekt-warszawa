// Odtwarzanie głosów: wczytuje nagrania dopiero, gdy są potrzebne, i prowadzi głos za mówiącym. O tym, kto i kiedy mówi, decyduje lektor.js.
// Nagrania leżą w katalogu glosy/ (poza gitem) pod nazwami z glosy.js, np. glosy/metro.wjazd.kabaty.mp3. Spis plików powstaje przy budowaniu,
// więc gdy ich nie ma, gra o nic nie pyta serwera i działa jak bez tego modułu.
import { Pamiec } from './pamiec.js';
import { LINES } from './glosy.js';
import { Lektor } from './lektor.js';
import { current as metro } from '../underground/metro-sim.js';
import { current as dworzec } from '../underground/dworzec-ruch.js';

const KEEP = 48, GAP = 0.06; // tyle odczytanych nagrań zostaje w pamięci; przerwa między częściami zapowiedzi (s)
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const names = (urls) => new Map(Object.entries(urls).map(([p, url]) => [p.split('/').pop().replace(/\.\w+$/, ''), url]).filter(([id]) => LINES.has(id)));

// Kwestie do pokazania bez nagrań: zatwierdzone rozmowy i reakcje, bez zapowiedzi.
export const spoken = () => new Map([...LINES.values()].filter((l) => l.stan === 'gotowe' && /^(rozmowa|reakcja|okrzyk)/.test(l.id)).map((l) => [l.id, l.id]));

// Głośność i strona głosu względem słuchacza (yaw jak w grze).
export function hear(p, me) {
  if (!p) return { g: 0, pan: 0 }; if (p.k !== undefined) return { g: 0.55 * p.k, pan: 0 }; const dx = p.x - me.x, dz = p.z - me.z, d = Math.hypot(dx, dz, p.y - me.y - 1.6);
  if (d >= p.reach || (!p.open && Math.abs(p.y - me.y - 1.6) > 3.5 && Math.min(p.y, me.y) < -2)) return { g: 0, pan: 0 }; // strop między poziomami; open = miejsce pod gołym niebem
  // wide: jak daleko niesie się głos (głośnik, tłum)
  return { g: (1 / (1 + (d / (p.wide ?? 4)) ** 1.35)) * (1 - d / p.reach), pan: clamp(((Math.cos(me.yaw) * dx - Math.sin(me.yaw) * dz) / (d + 1.5)) * 0.85, -0.85, 0.85) };
}

// Rozwarcie ust z nagrania: głośność co 20 ms względem 95. percentyla, 0–255.
export function envelope(b) {
  if (!b.getChannelData) return null; const d = b.getChannelData(0), h = Math.max(1, Math.round(b.sampleRate / 50)), out = new Float32Array(Math.ceil(d.length / h)); for (let i = 0; i < out.length; i++) { let s = 0, n = 0; for (let k = i * h; k < Math.min(d.length, (i + 1) * h); k += 2) { s += d[k] * d[k]; n++; } out[i] = Math.sqrt(s / n); }
  const top = [...out].sort((a, b) => a - b)[Math.floor(out.length * 0.95)] || 1; return Uint8Array.from(out, (v) => Math.min(255, (v / top) * 255));
}
// Bez nagrań: cisza o długości czytania kwestii, żeby rozmowy szły na samych dymkach.
const mute = (ctx, l) => ctx.createBuffer(1, Math.round(8000 * (0.7 + l.tekst.length / 15)), 8000);
export class Voices {
  constructor(sound, files, { rand, get = (u) => fetch(u).then((r) => (r.ok ? r.arrayBuffer() : null)), show = () => {}, say = () => {}, hush = () => {}, silent = false, memory = new Pamiec() } = {}) {
    this.sound = sound; this.files = files; this.get = get; this.show = show; this.say = say; this.hush = hush; this.silent = silent; this.cache = new Map(); this.playing = new Set(); this.me = { x: 0, y: 0, z: 0, yaw: 0 };
    this.lektor = new Lektor({ has: (id) => files.has(id), play: (job) => this.play(job), rand, memory }); this.lektor.load = (id) => (files.has(id) ? this.load(id) : null); if (files.size && !silent) sound.mixer.voices = true; // load: scenki wczytują pierwsze kwestie zawczasu
  }
  load(id) {
    let q = this.cache.get(id); this.cache.delete(id);
    q ??= (async () => { try { if (this.silent) return mute(this.sound.ctx, LINES.get(id)); const d = await this.get(this.files.get(id)); if (!d) return null; const b = await this.sound.ctx.decodeAudioData(d); b.mouth = envelope(b); return b; } catch { return null; } })().then((b) => { if (!b) this.files.delete(id); return b; }); // popsutego pliku nie próbuje drugi raz
    this.cache.set(id, q); if (this.cache.size > KEEP) this.cache.delete(this.cache.keys().next().value); return q;
  }
  // Powiedziana kwestia rozmowy nie jest już potrzebna: zwalnia pamięć.
  drop(id) { this.cache.delete(id); }
  // Dymki i napisy ma tylko najbliższa rozmowa (`front` z lektor.js).
  lead(job) { const F = this.lektor.front; return !job.scene || !F || F === job || !!F.v?.done; }
  // v.i: numer kwestii, v.parts: zaplanowane źródła (przy wchodzeniu w słowo grają dwa), v.held: od której kwestii wznowić rozmowę przerwaną odejściem gracza albo zniknięciem mówiącego, v.loud: ktoś właśnie mówi.
  play(job) {
    const v = { job, done: false, i: job.first ?? 0, loud: false, last: [], parts: [], shown: -1 }; this.playing.add(v); v.stop = () => this.end(v, 0.15);
    if (job.scene) this.turn(v, v.i, 0); else Promise.all(job.ids.map((id) => this.load(id))).then((list) => { if (v.done) return; if (list.some((b) => !b) || this.late(v)) { this.end(v); return; } let t = this.sound.ctx.currentTime + 0.05; list.forEach((b, i) => { t = this.part(v, i, b, t) + GAP; }); });
    return v;
  }
  late(v) { return this.lektor.t > v.job.until + (v.job.slack ?? 3); } // nagrania doszły za późno
  // Kwestia i ma zacząć się w chwili t; następna wczytuje się od razu.
  turn(v, i, t) {
    const { ids, first = 0 } = v.job; v.wait = true; if (ids[i + 1]) this.load(ids[i + 1]); if (i - 2 >= first) this.drop(ids[i - 2]);
    this.load(ids[i]).then((b) => { v.wait = false; if (v.done) return; if (!b || (i === first && this.late(v))) { this.end(v); return; } this.part(v, i, b, Math.max(this.sound.ctx.currentTime + 0.03, t)); });
  }
  part(v, i, buffer, t) {
    const x = this.sound.ctx, { mixer } = this.sound, s = x.createBufferSource(), g = x.createGain(), p = x.createStereoPanner(), from = v.job.src(i) ?? v.last[i], q = hear(from, this.me); s.buffer = buffer; let head = s;
    if (from?.k !== undefined || from?.train !== undefined) for (const [type, f] of [['highpass', 320], ['lowpass', 4600]]) { const e = x.createBiquadFilter(); e.type = type; e.frequency.value = f; head = head.connect(e); } // głośnik stacyjny
    let tone = null; if (v.job.tone && x.createBiquadFilter) { tone = x.createBiquadFilter(); tone.type = 'lowpass'; tone.frequency.value = v.job.tone(); head = head.connect(tone); } // dalsze rozmowy są stłumione
    if (v.job.talk) this.lektor.secs.set(v.job.ids[i], buffer.duration);
    g.gain.value = q.g * (v.job.vol?.() ?? 1); p.pan.value = q.pan; head.connect(g).connect(p).connect(mixer.bus.glosy); if (v.job.room && mixer.room) p.connect(mixer.room);
    s.onended = () => { g.disconnect(); p.disconnect(); }; s.start(t); v.parts.push({ i, s, g, p, tone, mouth: v.job.scene || v.job.mouth ? buffer.mouth ?? null : null, silent: true, t0: t, t1: t + buffer.duration }); return t + buffer.duration;
  }
  end(v, fade = 0) {
    if (v.done) return; v.done = true; if (v.job.scene) for (const q of v.parts) this.drop(v.job.ids[q.i]); this.playing.delete(v); v.job.end?.(); const t = this.sound.ctx.currentTime; if (v.job.person && v.parts.some((q) => q.t1 > t)) this.hush(v.job);
    for (const q of v.parts) if (q.t1 > t) { q.g.gain.setTargetAtTime(0, t, fade / 3 + 0.01); q.s.stop(t + fade + 0.05); } if (v.text) this.show(null, v.job, v.job.person);
  }
  // Raz na klatkę; e jak w Lektor.update, z yaw.
  update(dt, e) {
    const x = this.sound.ctx; if (!x || !this.sound.mixer.bus.glosy || !(dt > 0)) return; Object.assign(this.me, e.me, { yaw: e.yaw }); this.lektor.update(dt, { metro: metro.sim, dworzec: dworzec.sim, ...e }); const now = x.currentTime; let near = 0;
    for (const v of [...this.playing]) {
      if (!v.parts.length) continue; const { job } = v, last = v.parts.at(-1), mute = last.silent && !job.drift?.() /* para jeszcze za daleko, ale się zbliża: mówi dalej */, lead = this.lead(job), more = job.scene && last.i + 1 < job.ids.length;
      if (now > last.t1 && !v.wait && (v.over || !more || mute)) { if (job.scene && (mute || (v.over && more))) v.held = last.i; this.end(v); continue; } // koniec zawsze między kwestiami, nigdy w pół słowa
      if (more && !v.wait && !v.over && !mute && !job.busy()) { const t = last.t1 + job.pause(last.i + 1); // busy: ktoś z grupy odskoczył przed deską, rozmowa czeka
        if (now > t - 0.3) this.turn(v, last.i + 1, t); } // pauza ujemna: następny wchodzi w słowo
      if (v.parts.length > 2 && job.scene) v.parts = v.parts.filter((p) => p === last || now < p.t1); let q = null; for (const p of v.parts) if (now >= p.t0) q = p;
      for (const p of v.parts) {
        if (now > p.t1) continue; const src = job.src(p.i); if (src) v.last[p.i] = src; else v.over = true; const h = hear(src ?? v.last[p.i], this.me); if (h.g > 0.01 && now >= p.t0) p.silent = false; if (now >= p.t0 && !p.said) { p.said = true; job.begin?.(p.t1 - now); } if (job.person && lead && now >= p.t0 && !p.bubble && (now - p.t0 < 0.2 || p.t1 - now > 1)) { p.bubble = true; this.say({ group: job, ...caption(job, p.i), mood: job.mood?.(p.i), dur: p.t1 - now, src: () => job.head(p.i), all: job.heads }); } // mówiący zniknął: kończy kwestię tam, gdzie był
        p.g.gain.setTargetAtTime(h.g * (job.vol?.() ?? 1), now, src?.k !== undefined || job.scene ? 0.35 : 0.12); if (p.tone) p.tone.frequency.setTargetAtTime?.(job.tone(), now, 0.35); p.p.pan.setTargetAtTime(h.pan, now, 0.06); if (p === q) p.level = h.g;
      }
      v.loud = !!q && now < q.t1; v.open = !v.loud ? 0 : q.mouth ? (q.mouth[((now - q.t0) * 50) | 0] ?? 0) / 255 : undefined; job.mouthed?.(v.open); if (v.loud) near = Math.max(near, q.level * (job.vol?.() ?? 1)); if (!q) continue; v.i = q.i; if (!v.loud) continue;
      const n = job.scene ? q.i : 0, loud = q.level > 0.03 && lead; if (v.led && !lead && job.person) this.hush(job); v.led = lead; if (loud && (v.shown !== n || !v.text)) { v.shown = n; v.text = true; this.show(caption(job, n), job, job.person); } else if (!loud && v.text) { v.text = false; this.show(null, job, job.person); }
    }
    this.sound.mixer.talk = this.silent ? 0 : Math.min(1, near / 0.25); // 0–1: ktoś mówi blisko; mikser lekko ścisza wtedy miasto
  }
}
// Napis: rozmowa po jednej kwestii, zapowiedź w całości.
export function caption(job, i) {
  const l = LINES.get(job.ids[i]); if (!job.scene) return { kto: l.kto, tekst: job.ids.map((id) => LINES.get(id).tekst).join(' ').replace(/^./, (c) => c.toUpperCase()) };
  return { kto: l.kto, tekst: l.tekst, pl: l.pl };
}
