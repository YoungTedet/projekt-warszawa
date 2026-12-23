// Dźwięki syntezowane w WebAudio: kółka, wybicie, ślizg, gleba i tło miasta. Startują po pierwszym geście użytkownika.
export class Sound {
  constructor() { this.on = true; this.loops = {}; }
  start() {
    if (this.ctx) { this.ctx.resume?.(); return; }
    const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
    const x = (this.ctx = new C()); this.out = x.createGain(); this.out.gain.value = this.on ? 0.7 : 0; this.out.connect(x.destination);
    const b = (this.noise = x.createBuffer(1, x.sampleRate * 3, x.sampleRate)), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    this.loop('roll', 'bandpass', 420, 0.7); this.loop('rattle', 'bandpass', 1900, 1.4); this.loop('grind', 'bandpass', 2900, 3.5); this.loop('city', 'lowpass', 190, 0.4); this.loop('traffic', 'lowpass', 320, 0.6); this.loop('wind', 'bandpass', 700, 0.5);
  }
  loop(name, type, f, q) {
    const x = this.ctx, s = x.createBufferSource(), fl = x.createBiquadFilter(), g = x.createGain();
    s.buffer = this.noise; s.loop = true; s.loopStart = Math.random(); fl.type = type; fl.frequency.value = f; fl.Q.value = q; g.gain.value = 0; s.connect(fl).connect(g).connect(this.out); s.start(0, Math.random() * 2);
    this.loops[name] = { g: g.gain, f: fl.frequency, s };
  }
  set(name, gain, freq) { const l = this.loops[name]; if (!l) return; l.g.setTargetAtTime(gain, this.ctx.currentTime, 0.05); if (freq) l.f.setTargetAtTime(freq, this.ctx.currentTime, 0.05); }
  hit(freq, time, gain, q = 1, type = 'bandpass') {
    if (!this.ctx) return; const x = this.ctx, t = x.currentTime, s = x.createBufferSource(), f = x.createBiquadFilter(), g = x.createGain();
    s.buffer = this.noise; f.type = type; f.frequency.value = freq; f.Q.value = q; g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.001, t + time); s.connect(f).connect(g).connect(this.out); s.start(t, Math.random() * 2, time + 0.05);
  }
  event(type, d = {}) {
    if (type === 'pop') { this.hit(1300, 0.07, 0.9 * (0.5 + d.power / 2), 1.2); this.hit(260, 0.1, 0.8, 2); }
    else if (type === 'land') { this.hit(340, 0.14, 1.1, 1.4); this.hit(1500, 0.05, 0.5); } else if (type === 'catch') this.hit(900, 0.06, 0.6, 2);
    else if (type === 'grind') this.hit(2400, 0.12, 0.7, 4); else if (type === 'bail') { this.hit(180, 0.3, 1.2, 0.8); this.hit(800, 0.18, 0.5); } else if (type === 'push') this.hit(520, 0.16, 0.16, 0.8); else if (type === 'step') this.hit(300 + Math.random() * 120, 0.07, 0.10, 1);
  }
  skate(s) {
    const roll = s && s.state === 'roll' ? Math.min(1, s.v / 7) : 0; this.set('roll', roll * 0.30, 260 + roll * 340); this.set('rattle', roll * roll * 0.06);
    this.set('grind', s?.state === 'grind' ? (s.grind.rail ? 0.32 : 0.2) : 0, s?.state === 'grind' ? (s.grind.rail ? 3100 : 1300) : undefined);
  }
  traffic(level) { this.set('traffic', level * 0.55, 240 + level * 260); }
  ambience(night, height) { this.set('city', 0.5 * (night ? 0.5 : 1) / (1 + height / 120)); this.set('wind', Math.min(0.12, height / 900)); }
  toggle() { this.on = !this.on; if (this.ctx) this.out.gain.setTargetAtTime(this.on ? 0.7 : 0, this.ctx.currentTime, 0.03); return this.on; }
}
