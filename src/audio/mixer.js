// Szyny głośności, zapis ustawień i ogranicznik na wyjściu. Pozycje menu: volumeItems().
const KEY = 'warszawa3d.dzwiek';
export const BUSES = ['deska', 'miasto', 'ludzie', 'gwar', 'glosy', 'radio']; // gwar: niewyraźne tło rozmów (src/audio/gwar.js); glosy: zapowiedzi i rozmowy (src/audio/glosy.js); radio: telefon gracza (src/radio)
const POD_RADIEM = { deska: -3, miasto: -9, ludzie: -5, gwar: -10, glosy: -2 }; // o ile dB cichnie gra, gdy gracz słucha radia
const GLOSNIEJ = 1.6; // zapas radia: przy suwakach poniżej ok. 80% film i piosenki grają głośniej, niż wynika z suwaka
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
  constructor(vol = volume.load()) { this.vol = { ...Object.fromEntries(NAMES.map((n) => [n, 1])), ...vol }; this.on = true; this.bus = {}; this.voices = false; this.crowd = false; this._talk = 0; this._gra = false; this.onApply = () => {}; } // voices, crowd: true, gdy są pliki głosów i gwaru
  // Szyny → głośność całości → kompresor → krzywa → głośniki.
  build(x) {
    this.ctx = x; const gain = (v) => { const g = x.createGain(); g.gain.value = v; return g; };
    this.main = gain(this.level()); for (const n of BUSES) (this.bus[n] = gain(this.busLevel(n))).connect(this.main); this.tlo = gain(1); this.tlo.connect(this.bus.glosy); // tlo: głosy przechodniów, cichną podczas nagranej misji
    const soft = x.createDynamicsCompressor(); soft.threshold.value = -14; soft.ratio.value = 5; soft.attack.value = 0.004; soft.release.value = 0.2;
    const down = gain(1 / RANGE), clip = x.createWaveShaper(), n = 4097; clip.curve = Float32Array.from({ length: n }, (_, i) => bend(((i / (n - 1)) * 2 - 1) * RANGE));
    this.main.connect(soft).connect(down).connect(clip).connect(x.destination); this.end = clip; return this;
  }
  level() { return this.on ? LEVEL * curve(this.vol['całość']) : 0; }
  // talk 0–1: ktoś mówi blisko gracza, więc miasto cichnie o najwyżej 4 dB, płynnie w ok. 0,5 s. Można ustawiać co klatkę.
  get talk() { return this._talk; }
  set talk(v) { v = Number.isFinite(v) ? Math.min(1, Math.max(0, v)) : 0; if (Math.abs(v - this._talk) < 0.02 && v !== 0 && v !== 1 || v === this._talk) return; this._talk = v; if (this.ctx) this.bus.miasto.gain.setTargetAtTime(this.busLevel('miasto'), this.ctx.currentTime, 0.17); }
  busLevel(n) { if (n === 'radio') return GLOSNIEJ * curve(this.vol.radio); const db = (n === 'miasto' ? -4 * this._talk : 0) + (this._gra ? POD_RADIEM[n] : 0); return curve(this.vol[n]) * 10 ** (db / 20); }
  // Czy gra radio gracza: miasto cichnie jak przy słuchawkach, bo filmu z YouTube nie da się podgłośnić ponad 100%.
  get gra() { return this._gra; }
  set gra(v) { v = !!v; if (v === this._gra) return; this._gra = v; if (!this.ctx) return; for (const n of BUSES) if (n !== 'radio') this.bus[n].gain.setTargetAtTime(this.busLevel(n), this.ctx.currentTime, 0.3); }
  // Głośność radia dla odtwarzacza spoza WebAudio (YouTube), 0–1.
  get radio() { return this.on ? Math.min(1, GLOSNIEJ * curve(this.vol['całość']) * curve(this.vol.radio)) : 0; }
  // Nagrana misja: przechodnie i gwar nie zagłuszają rozmowy. misja (0 albo 1): ktoś w misji właśnie mówi.
  scena(on) { this.misja = 0; if (this.ctx) this.tlo.gain.setTargetAtTime(on ? 0.12 : 1, this.ctx.currentTime, 0.3); }
  apply(tc = 0.03) { this.onApply(); if (!this.ctx) return; const t = this.ctx.currentTime; this.main.gain.setTargetAtTime(this.level(), t, tc); for (const n of BUSES) this.bus[n].gain.setTargetAtTime(this.busLevel(n), t, tc); }
  set(name, v) { if (!NAMES.includes(name) || !Number.isFinite(v)) return; this.vol[name] = Math.min(1, Math.max(0, v)); this.apply(); volume.save(this.vol); }
  mute(on = !this.on) { this.on = on; this.apply(); return on; }
}

// Suwaki w Ustawieniach; „Głosy” dopiero wtedy, gdy są pliki głosów. sample(nazwa) odtwarza krótką próbkę danej szyny.
export function volumeItems(mixer, sample = () => {}) {
  const item = (name, label, sub, head) => { const v = Math.round(mixer.vol[name] * 10); return { label, sub, ...(head ? { head } : {}), value: `<span class="bar" style="--v:${v * 10}%"></span>${v * 10}%`, adjust: (d) => { mixer.set(name, Math.min(10, Math.max(0, v + d)) / 10); sample(name); } }; };
  return [
    item('całość', 'Głośność', mixer.on ? 'Klawisz M wycisza i włącza dźwięk.' : 'Teraz wyciszone. Klawisz M włącza dźwięk.', 'Dźwięk'),
    item('deska', 'Deska', 'Kółka, wybicia, lądowania, ślizgi i gleby.'), item('miasto', 'Miasto', 'Auta, tramwaje, klaksony, metro, ptaki i woda.'), item('ludzie', 'Ludzie i kroki', 'Kroki Twoje i przechodniów, oddech, grajek.'),
    item('radio', 'Radio', 'Telefon: krzyżak w lewo albo klawisz P.'),
    ...(mixer.crowd ? [item('gwar', 'Gwar', 'Niewyraźne rozmowy w tle, tam gdzie jest dużo ludzi.')] : []),
    ...(mixer.voices ? [item('glosy', 'Głosy', 'Zapowiedzi, rozmowy i zaczepki przechodniów.')] : []),
    { label: 'Ruch ludzi', value: '', sub: 'Carnegie Mellon University Graphics Lab Motion Capture Database, mocap.cs.cmu.edu. The data used in this project was obtained from mocap.cs.cmu.edu. The database was created with funding from NSF EIA-0196217. 100STYLE: Ian Mason, Sebastian Starke, Taku Komura, zenodo.org/records/8127870, CC BY 4.0 (creativecommons.org/licenses/by/4.0), po przeróbce. Universal Animation Library 1 i 2: Quaternius (CC0). Modele laptopa, książki i warzyw: Kenney, Quaternius i inni z poly.pizza (CC0).' },
    { label: 'Autorzy modeli 3D', value: '', sub: 'Modele uproszczone na potrzeby gry, w większości CC BY 4.0 (Sketchfab) i CC0 (Poly Haven): James Ray Cock, Stuart Attenborrow, ParzivalCG, Mark Peters, Esther3D, Ottto3d, Just8, Mathieu Godard, Alex.Latigun, Daniil Kulinich, Sabri Ayeş, Nicholas-3D, Delandi, goodronx, Mehdi Shahsavan, Whostea, zixisun02, Evil_Katz, l0wpoly, kenchoo, Ole Gunnar Isager, David Zerba, Prem Mane, RED2000, Prstk, spy_dogg, Renend Studio, Lassi Kaukonen, Cristian Rus, TRYFIELD, GameDev Nick, Dimension Dazzle, Sousinho, Horrd, akerStudio, grafi, PropShop™, Pedro@What-a-mess, kurasdenis95, Monke, MaX3Dd, jimbogies, Оrрндп ЯТG, Alexandr Kovbasa, Sam54123, Jungle Jim, GGBot, Miguel Ángel Jiménez, danlovesmothers, xplanepilot, wolfgar74, sacapuntas, mana5677, SPLEEN VISION, Aleksander Juszyński, gogiart, donnichols, martyn169, Manuel Contento, Martin Trafas, Karol Miklas, tiunov.se, Dan, D_U, D.U., 3D_Mill, Daniel Zhabotinsky, solid3DDD, Danut_Stanciu, Peter_D, razor24, RCC Design (retrovalorem), Comrade1280, dcsdigital.design, AdrianXY, tribhuvantechnoart, Last_Samurai, ZiemniaQ, Silver10211, Zbrojmistrz, Ramón Ruiz, TomasKiniulis, Mikael H., NETRUNNER_pl, gelmi.com.br, blenderboom, Nik, Vault Models, tasha.kosaykina. Pełna lista ze zmianami: docs/modele.md, docs/modele-aut.md, docs/spoty-modele.md, docs/ludzie.md.' },
    { label: 'Autorzy nagrań', value: '', sub: 'CC BY: Niklas Dahlmann, Mark Wilkinson, Maciej Janasik, Work With Sounds (Kraków, Lublana, Bochum, Bruksela). CC0 i domena publiczna: USC, Jean-François Cavro, Peter Cusack, Benjamin Trimoreau i inni. Pełna lista: /snd/autorzy.txt' },
    { label: 'Muzyka akordeonisty', value: '', sub: 'François (Adam Karasiński) i Siekiera, motyka (melodia bezimienna), zagrane z nut na próbkach: juskiddink „accordion notes”, freesound.org/s/120715, CC BY 4.0 (creativecommons.org/licenses/by/4.0), pocięte i przestrojone. Bas: Miles_Thompson, CC0.' },
  ];
}
