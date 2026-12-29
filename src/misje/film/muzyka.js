// Podkład pod film: dwa krótkie, zapętlone kawałki grane na żywo przez WebAudio, więc bez plików i bez cudzych praw. Idzie na szynę radia, żeby słuchał tego samego suwaka.
const N = (n) => 440 * 2 ** ((n - 69) / 12);
// Kroki to szesnastki. Bębny: k stopa, w werbel, h talerz; `bas` i `akord` to numery nut MIDI na kolejne ćwierćtakty.
const UTWORY = {
  punk: { bpm: 172, k: 'x.....x.x.....x.', w: '....x.......x...', h: 'x.x.x.x.x.x.x.x.', akordy: [40, 40, 45, 47, 40, 40, 43, 38], co: 2 },
  bity: { bpm: 86, k: 'x......x..x.....', w: '....x.......x..x', h: 'x.x.x.xxx.x.x.x.', akordy: [45, 41, 38, 40], co: 16, kolysze: 0.16 },
};
export class Muzyka {
  constructor(mixer) { this.m = mixer; this.zrodla = new Set(); }
  graj(ktory) {
    this.stop(); const U = UTWORY[ktory], x = this.m?.ctx; if (!U || !x || !this.m.bus.radio) return false;
    this.U = U; this.x = x; this.wy = x.createGain(); this.wy.gain.value = 0.5; this.filtr = x.createBiquadFilter(); this.filtr.type = 'lowpass'; this.filtr.frequency.value = 16000; this.wy.connect(this.filtr).connect(this.m.bus.radio);
    if (!this.szum) { const b = (this.szum = x.createBuffer(1, x.sampleRate * 0.4, x.sampleRate)), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
    this.przester = null; if (ktory === 'punk') { const p = (this.przester = x.createWaveShaper()), g = x.createGain(), f = x.createBiquadFilter(); p.curve = Float32Array.from({ length: 257 }, (_, i) => Math.tanh((i / 128 - 1) * 5)); f.type = 'lowpass'; f.frequency.value = 3200; g.gain.value = 0.13; p.connect(f).connect(g).connect(this.wy); }
    this.nr = 0; this.kiedy = x.currentTime + 0.06; this.krok(); return true;
  }
  // Wołane co klatkę: planuje nuty na ćwierć sekundy naprzód.
  krok() {
    if (!this.U) return; const { U, x } = this, D = 15 / U.bpm; if (this.kiedy < x.currentTime - 0.3) this.kiedy = x.currentTime + 0.03; // po przerwie gra dalej od teraz, bez nadrabiania
    while (this.kiedy < x.currentTime + 0.25) {
      const i = this.nr % 16, t = this.kiedy + (i % 2 ? D * (U.kolysze ?? 0) : 0); if (U.k[i] === 'x') this.stopa(t); if (U.w[i] === 'x') this.uderz(t, 0.16, 1500, 0.5); if (U.h[i] === 'x') this.uderz(t, 0.04, 7500, 0.16);
      if (this.nr % U.co === 0) { const a = U.akordy[Math.floor(this.nr / (U === UTWORY.punk ? 8 : 16)) % U.akordy.length]; if (this.przester) { for (const n of [a, a + 7, a + 12]) this.ton(t, N(n), D * 1.7, 'sawtooth', 0.35, this.przester); } else for (const [j, n] of [a + 12, a + 15 + (a === 41 || a === 38 ? 1 : 0), a + 19, a + 22].entries()) this.ton(t + j * 0.012, N(n), D * 13, 'triangle', 0.1); }
      if (!this.przester && 'x..x..x...x.....'[i] === 'x') this.ton(t, N(U.akordy[Math.floor(this.nr / 16) % 4] - 12 + 12 * (i === 10)), D * 2.6, 'sine', 0.5); this.nr++; this.kiedy += D;
    }
  }
  // Powtórka w zwolnionym tempie: muzyka jak zza ściany.
  przytlum(on) { if (this.U) this.filtr.frequency.setTargetAtTime(on ? 420 : 16000, this.x.currentTime, 0.08); }
  dodaj(o, t, dl) { this.zrodla.add(o); o.onended = () => this.zrodla.delete(o); o.start(t); o.stop(t + dl); }
  obwiednia(t, glos, dl) { const g = this.x.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(glos, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t + dl); return g; }
  ton(t, f, dl, typ, glos, do_ = this.wy) { const o = this.x.createOscillator(), g = this.obwiednia(t, glos, dl); o.type = typ; o.frequency.value = f; o.connect(g).connect(do_); this.dodaj(o, t, dl + 0.02); }
  stopa(t) { const o = this.x.createOscillator(), g = this.obwiednia(t, 0.95, 0.24); o.frequency.setValueAtTime(130, t); o.frequency.exponentialRampToValueAtTime(44, t + 0.11); o.connect(g).connect(this.wy); this.dodaj(o, t, 0.26); }
  uderz(t, dl, f, glos) { const s = this.x.createBufferSource(), h = this.x.createBiquadFilter(), g = this.obwiednia(t, glos, dl); s.buffer = this.szum; h.type = 'highpass'; h.frequency.value = f; s.connect(h).connect(g).connect(this.wy); this.dodaj(s, t, dl + 0.02); }
  stop() { if (!this.U) return; this.U = null; const { wy, filtr, x, zrodla } = this; wy.gain.setTargetAtTime(0, x.currentTime, 0.12); setTimeout(() => { for (const o of zrodla) { try { o.stop(); } catch { /* już skończył */ } } filtr.disconnect(); }, 700); this.zrodla = new Set(); }
}
