// Nagrane kwestie misji: jeden mówiący naraz, blisko i wyraźnie, z rozwarciem ust z nagrania. Plik ma nazwę z treści kwestii (nazwa()), więc po zmianie tekstu stare nagranie samo przestaje pasować i kwestia idzie na samych napisach.
// Misja podaje spis plików (import.meta.glob) i woła gotuj() z wyprzedzeniem, graj() przy kwestii i cicho(), gdy gracz ją pominie. Lista do nagrania: docs/misje.md.
import { envelope } from './usta.js';

const ILE = 90, SZEPT = 0.14; // tyle odczytanych nagrań zostaje w pamięci; s: jak szybko cichnie pominięta kwestia
// „G:Hej.” → „g-1abcdef”: litera mówiącego i skrót treści. Zmiana tej funkcji unieważnia wszystkie nagrania.
export function nazwa(x) { let h = 5381; for (const c of x) h = ((h * 33) ^ c.codePointAt(0)) >>> 0; return `${x[0].toLowerCase()}-${h.toString(36).padStart(7, '0')}`; }
export const spis = (urls) => new Map(Object.entries(urls).map(([p, url]) => [p.split('/').pop().replace(/\.\w+$/, ''), url]));

export class Kwestie {
  constructor(sound, pliki, get = (u) => fetch(u).then((r) => (r.ok ? r.arrayBuffer() : null))) { this.sound = sound; this.pliki = pliki; this.get = get; this.pamiec = new Map(); this.teraz = null; }
  get sa() { return this.pliki.size > 0; }
  ma(x) { return this.pliki.has(nazwa(x)); }
  // Wczytuje nagrania z wyprzedzeniem; oddaje { b } po odczytaniu.
  gotuj(l) { for (const x of l) if (x && x[0] !== '*') this.wez(x); }
  wez(x) {
    const id = nazwa(x), url = this.pliki.get(id), ctx = this.sound.ctx; if (!url || !ctx) return null; let q = this.pamiec.get(id); this.pamiec.delete(id);
    if (!q) { q = { b: null, blad: false }; const w = q; this.get(url).then((d) => d && ctx.decodeAudioData(d)).then((b) => { if (!b) throw new Error('pusty plik'); b.mouth = envelope(b); w.b = b; }).catch(() => { w.blad = true; this.pliki.delete(id); }); }
    this.pamiec.set(id, q); if (this.pamiec.size > ILE) this.pamiec.delete(this.pamiec.keys().next().value); return q;
  }
  // Czeka na nagranie najwyżej `maks` s, żeby brak sieci nie zatrzymał rozmowy (generator jak klocki w scena.js). Oddaje bufor albo null.
  *czekaj(x, maks = 0.8) { const q = this.wez(x); if (!q) return null; for (let t = 0; !q.b && !q.blad && t < maks; ) t += yield; return q.b; }
  // pan: −1 lewo … 1 prawo; sluchawka: głos przez słuchawkę telefonu. Oddaje { dur, usta() }: usta 0–1 w tej chwili.
  graj(b, { g = 1, pan = 0, sluchawka = false } = {}) {
    const x = this.sound.ctx, M = this.sound.mixer; if (!b || !x || !M.bus.glosy) return null; this.cicho(); const s = x.createBufferSource(), v = x.createGain(), p = x.createStereoPanner(), t0 = x.currentTime + 0.02; s.buffer = b; v.gain.value = g; p.pan.value = pan; let h = s;
    if (sluchawka) for (const [typ, f] of [['highpass', 380], ['lowpass', 3600]]) { const e = x.createBiquadFilter(); e.type = typ; e.frequency.value = f; h = h.connect(e); }
    h.connect(v).connect(p).connect(M.bus.glosy); s.onended = () => { v.disconnect(); p.disconnect(); }; s.start(t0); M.misja = 1; this.teraz = { s, v }; return { dur: b.duration, usta: () => (b.mouth ? (b.mouth[Math.floor((x.currentTime - t0) * 50)] ?? 0) / 255 : 0) };
  }
  cicho() { const q = this.teraz, x = this.sound.ctx; this.sound.mixer.misja = 0; this.teraz = null; if (!q || !x) return; q.v.gain.setTargetAtTime(0, x.currentTime, SZEPT / 4); try { q.s.stop(x.currentTime + SZEPT); } catch { /* już się skończyło */ } }
}
