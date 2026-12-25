// Muzyka akordeonistów i głośnik przy kawiarni: pliki strumieniowane, głośność z odległości, pogłos pod dachem, ściszanie przy rozmowie. Wywołanie co 0,1 s z Sound.world().
import { KAWIARNIA, SLYCHAC, brak, jest } from '../people/grajkowie.js';

const url = (f) => `${import.meta.env?.BASE_URL ?? '/'}snd/${f}`;
// Jeden odtwarzacz: <audio> → filtr → głośność → strony, obok droga przez pogłos.
class Kanal {
  constructor(snd, bus) {
    const x = snd.ctx, el = (this.el = new Audio()); el.preload = 'none'; this.x = x; this.cut = x.createBiquadFilter(); this.cut.type = 'lowpass'; this.g = x.createGain(); this.g.gain.value = 0; this.pan = x.createStereoPanner(); this.wet = x.createGain(); this.wet.gain.value = 0;
    x.createMediaElementSource(el).connect(this.cut).connect(this.g).connect(this.pan).connect(bus); this.g.connect(this.wet).connect(snd.echo ??= echo(x)); if (!snd.echoOn) { snd.echoOn = true; snd.echo.connect(bus); } this.plik = null;
  }
  // false, gdy pliku nie ma. `zle` dostaje wywołanie po błędzie wczytania.
  graj(plik, t, zle) { const el = this.el; if (plik !== this.plik) { this.plik = plik; el.onerror = () => { if (this.plik === plik) { this.plik = null; zle(); } }; el.src = url(plik); el.currentTime = t; } if (el.paused) { if (Math.abs(el.currentTime - t) > 0.4) el.currentTime = t; el.play().catch(() => {}); } }
  stop() { if (!this.el.paused) this.el.pause(); }
  set(gain, side, cut, wet, tc = 0.15) { const t = this.x.currentTime; this.g.gain.setTargetAtTime(gain, t, tc); this.pan.pan.setTargetAtTime(side, t, 0.1); this.cut.frequency.setTargetAtTime(cut, t, 0.2); this.wet.gain.setTargetAtTime(wet, t, 0.3); }
}
function echo(x) { const n = Math.floor(x.sampleRate * 1.6), b = x.createBuffer(2, n, x.sampleRate), c = x.createConvolver(); for (let k = 0; k < 2; k++) { const d = b.getChannelData(k); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.exp((-4.2 * i) / n) * Math.min(1, i / 400); } c.buffer = b; return c; }

export class Grajek {
  constructor(snd) { this.snd = snd; this.slychac = false; this.pauza = 0; this.bezPlyty = !jest(KAWIARNIA.plik); }
  frame(e, dt) {
    const I = e.traffic?.idlers, snd = this.snd; if (!I) return; const talk = snd.mixer.talk ?? 0;
    // Najbliższy grający w zasięgu, na tym samym poziomie co gracz.
    let best = null; for (const q of [I.patelnia?.muzyka, I.grajkowie?.muzyka]) if (q) { const dy = Math.abs(q.y - e.y), d = Math.hypot(q.x - e.x, q.z - e.z, dy); if (d < SLYCHAC && dy < (q.pod ? 2.8 : 9) && (!best || d < best.d)) best = { q, d }; }
    const K = (this.kanal ??= best ? new Kanal(snd, snd.bus.ludzie) : null); this.slychac = !!best?.q.rep.gra;
    if (K) {
      const R = best?.q.rep; if (R?.gra) {
        if (this.kto !== R) { this.kto = R; K.plik = null; K.stop(); } const id = R.co.id, el = K.el; K.graj(R.co.plik, R.t, () => brak(id)); if (!el.paused && el.readyState > 2 && !el.seeking) { if (Math.abs(el.currentTime - R.t) > 1.5) el.currentTime = R.t; else R.zgraj(el.currentTime); }
        const { d, q } = best, near = (1 / (1 + (d / 7) ** 1.35)) * (1 - d / SLYCHAC); K.set(0.62 * near * q.glos * (1 - 0.6 * talk), snd.side(q.x, q.z), 15000 / (1 + d / 20), q.pod ? 0.32 : 0);
      } else { K.set(0, 0, 9000, 0, 0.12); if (!K.el.paused && (this.ucisz = (this.ucisz ?? 0) + dt) > 0.6) { K.stop(); this.ucisz = 0; } }
    }
    // Kawiarnia: stara płyta z głośnika nad wejściem, cicho i blisko; nocą zamknięta.
    const C = KAWIARNIA, d = Math.hypot(C.x - e.x, C.z - e.z, C.y - 1.6 - e.y), on = d < C.zasieg && !e.night && !this.bezPlyty; if (!on && !this.plyta) return; const L = (this.plyta ??= new Kanal(snd, snd.bus.ludzie));
    if (!on) { L.set(0, 0, 4000, 0); if (d > C.zasieg + 4 || e.night) L.stop(); return; } if (L.el.ended) { this.pauza += dt; if (this.pauza > C.przerwa) { this.pauza = 0; L.el.currentTime = 0; L.el.play().catch(() => {}); } } else L.graj(C.plik, L.el.currentTime, () => { this.bezPlyty = true; });
    L.set((0.3 / (1 + (d / 3.5) ** 1.5)) * (1 - d / C.zasieg) * (1 - 0.7 * talk), snd.side(C.x, C.z), 4200, 0);
  }
}
