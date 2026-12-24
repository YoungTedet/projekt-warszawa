// Szyny głośności, zapis ustawień i ogranicznik na wyjściu. Pozycje menu: volumeItems().
const KEY = 'warszawa3d.dzwiek';
export const BUSES = ['deska', 'miasto', 'ludzie'];
const NAMES = ['całość', ...BUSES], LEVEL = 0.7; // LEVEL: głośność całości przy suwaku na 100%
const fine = (v) => typeof v === 'number' && v >= 0 && v <= 1;
export const volume = {
  // Każdy suwak sprawdzany osobno: jedna zła wartość nie kasuje pozostałych.
  load() { let d = null; try { d = JSON.parse(localStorage.getItem(KEY)); } catch { /* uszkodzony zapis albo brak dostępu */ } return Object.fromEntries(NAMES.map((n) => [n, fine(d?.[n]) ? d[n] : 1])); },
  save(v) { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch { /* tryb prywatny: ustawienie działa do zamknięcia karty */ } },
};
// Ucho słyszy logarytmicznie, więc połowa suwaka to ćwierć amplitudy (−12 dB); 0% to cisza.
export const curve = (v) => v * v;
// Krzywa na wyjściu: do 0,6 prosta, wyżej się zagina i nie przekracza 0,95.
const RANGE = 8; // obejmuje sumę źródeł do ±8
export const bend = (v) => { const a = Math.abs(v); return a <= 0.6 ? v : Math.sign(v) * (0.6 + 0.35 * Math.tanh((a - 0.6) / 0.35)); };

export class Mixer {
  constructor(vol = volume.load()) { this.vol = vol; this.on = true; this.bus = {}; }
  // Szyny → głośność całości → kompresor → krzywa → głośniki.
  build(x) {
    this.ctx = x; const gain = (v) => { const g = x.createGain(); g.gain.value = v; return g; };
    this.main = gain(this.level()); for (const n of BUSES) (this.bus[n] = gain(curve(this.vol[n]))).connect(this.main);
    const soft = x.createDynamicsCompressor(); soft.threshold.value = -14; soft.ratio.value = 5; soft.attack.value = 0.004; soft.release.value = 0.2;
    const down = gain(1 / RANGE), clip = x.createWaveShaper(), n = 4097; clip.curve = Float32Array.from({ length: n }, (_, i) => bend(((i / (n - 1)) * 2 - 1) * RANGE));
    this.main.connect(soft).connect(down).connect(clip).connect(x.destination); return this;
  }
  level() { return this.on ? LEVEL * curve(this.vol['całość']) : 0; }
  apply(tc = 0.03) { if (!this.ctx) return; const t = this.ctx.currentTime; this.main.gain.setTargetAtTime(this.level(), t, tc); for (const n of BUSES) this.bus[n].gain.setTargetAtTime(curve(this.vol[n]), t, tc); }
  set(name, v) { if (!NAMES.includes(name) || !Number.isFinite(v)) return; this.vol[name] = Math.min(1, Math.max(0, v)); this.apply(); volume.save(this.vol); }
  mute(on = !this.on) { this.on = on; this.apply(); return on; }
}

// Cztery suwaki w Ustawieniach. sample(nazwa) odtwarza krótką próbkę danej szyny.
export function volumeItems(mixer, sample = () => {}) {
  const item = (name, label, sub, head) => { const v = Math.round(mixer.vol[name] * 10); return { label, sub, ...(head ? { head } : {}), value: `<span class="bar" style="--v:${v * 10}%"></span>${v * 10}%`, adjust: (d) => { mixer.set(name, Math.min(10, Math.max(0, v + d)) / 10); sample(name); } }; };
  return [
    item('całość', 'Głośność', mixer.on ? 'Klawisz M wycisza i włącza dźwięk.' : 'Teraz wyciszone. Klawisz M włącza dźwięk.', 'Dźwięk'),
    item('deska', 'Deska', 'Kółka, wybicia, lądowania, ślizgi i gleby.'), item('miasto', 'Miasto', 'Auta, tramwaje, metro, ptaki i woda.'), item('ludzie', 'Ludzie i kroki', 'Twoje kroki i oddech, rozmowy, grajek.'),
  ];
}
