// Akordeoniści: jeden na stałe na patelni, najwyżej jeden dodatkowy w losowym z pięciu miejsc. Utwory, przerwy, rytm i losowanie. Bez three.js i WebAudio.
// Widok: grajkowie-widok.js, dźwięk: src/audio/grajek.js, źródła nagrań: docs/dzwieki-zrodla.md.
import { RYTM } from '../data/grajek-rytm.js';

// Lista utworów w jednym miejscu. Gdy pliku nie ma, utwór jest pomijany (brak(id) po błędzie wczytania).
export const PIOSENKI = ['francois', 'siekiera-motyka', 'czarna-manka'].map((id) => ({ id, plik: `grajek/${id}.mp3` }));
export const SLYCHAC = 42, PRZERWA = [12, 20]; // zasięg muzyki w metrach; cisza między utworami w sekundach
export const KAWIARNIA = { plik: 'grajek/wladka-1917.mp3', nazwa: 'Caffè Zero', x: 479.75, y: 2.95, z: 355.95, ang: 2.79, zasieg: 17, przerwa: 9 }; // głośnik nad wejściem

// Miejsca gościa: x, z, y posadzki, ang = dokąd patrzy (kąt w (x, z)); `pod` = kryte, gra także nocą i z pogłosem.
// `sluchacz` = [w przód, w bok] od grającego.
export const MIEJSCA = [
  { id: 'przejście pod Rondem Dmowskiego', x: 437.4, z: 222, y: -4, ang: 1.65, pod: true, sluchacz: [2.6, 1.2] },
  { id: 'Pasaż Wiecha', x: 378.2, z: 27, y: 0, ang: -1.29, sluchacz: [2.8, -1.2] },
  { id: 'Złote Tarasy, wejście', x: -104.8, z: 243, y: 0, ang: -1.29, sluchacz: [2.7, 1.2] },
  { id: 'hala Dworca Centralnego', x: -215.7, z: 319.3, y: 0, ang: -0.33, pod: true, sluchacz: [2.6, 1.3] },
  { id: 'plac Defilad, Teatr Dramatyczny', x: 126, z: 47, y: 0, ang: -0.39, sluchacz: [2.8, -1.3] },
];
export const GRAJACY = [ // kto gra poza patelnią
  { woman: false, age: 0.62, fit: 'polo', model: 'm14', with: ['cap'] }, { woman: true, age: 0.55, fit: 'blouse', model: 'k05' }, { woman: false, age: 0.34, fit: 'jeans', style: 'curly', model: 'm08' }, { woman: false, age: 0.92, fit: 'shirt', model: 'm03', with: ['glasses'] }, { woman: true, age: 0.8, fit: 'skirt', model: 's09' },
];

const sumy = (l) => { let s = 0; return l.map((v) => (s += v) / 100); };
const TAKT = Object.fromEntries(Object.entries(RYTM).map(([id, r]) => [id, { koniec: r.koniec / 100, miech: sumy(r.miech), nuty: sumy(r.nuty) }]));
const ostatni = (l, t) => { let a = 0, b = l.length; while (a < b) { const m = (a + b) >> 1; if (l[m] <= t) a = m + 1; else b = m; } return a - 1; };

// Czy nagranie jest na dysku. Spis podaje vite.config.js; bez niego (testy w Node) przyjmujemy, że są wszystkie.
const SPIS = typeof __MUZYKA__ === 'undefined' ? null : __MUZYKA__;
export const jest = (plik, spis = SPIS) => !spis || spis.includes(plik.split('/').pop());
const zle = new Set(PIOSENKI.filter((p) => !jest(p.plik)).map((p) => p.id)); // utwory bez pliku, wspólne dla wszystkich grających
export const brak = (id) => zle.add(id), dostepne = () => PIOSENKI.filter((p) => !zle.has(p.id));
// Kolejka utworów jednego grającego. Czas `t` płynie sam, a gdy muzykę słychać, poprawia go odtwarzacz (`zgraj`), więc ruch idzie za nagraniem.
export class Repertuar {
  constructor(rand = Math.random) { this.rand = rand; this.co = null; this.t = 0; this.cisza = 1 + rand() * 3; this.faza = -0.25; this.nuta = 0; this.kolej = []; }
  get gra() { return !!this.co; }
  get dlugosc() { return this.co ? TAKT[this.co.id].koniec : 0; }
  stop(przerwa = PRZERWA[0] + this.rand() * (PRZERWA[1] - PRZERWA[0])) { this.co = null; this.cisza = przerwa; this.nuta = 0; }
  nastepny() { const l = dostepne(); if (!l.length) return this.stop(30); this.kolej = this.kolej.filter((p) => l.includes(p)); if (!this.kolej.length) { this.kolej = [...l].sort(() => this.rand() - 0.5); if (this.kolej.length > 1 && this.kolej[0] === this.byl) this.kolej.push(this.kolej.shift()); } this.co = this.byl = this.kolej.shift(); this.t = 0; }
  zgraj(t) { if (this.co) this.t = t; }
  step(dt) {
    if (this.co && zle.has(this.co.id)) this.stop(0.5); if (!this.co) { this.cisza -= dt; if (this.cisza <= 0) this.nastepny(); return; }
    this.t += dt; const T = TAKT[this.co.id], t = this.t; if (t >= T.koniec) return this.stop();
    const i = ostatni(T.miech, t), a = i < 0 ? 0 : T.miech[i], b = T.miech[i + 1] ?? T.koniec; this.faza = i < 0 ? -0.25 : -0.25 + 0.5 * (i + clamp((t - a) / Math.max(0.1, b - a))); // miech zmienia kierunek dokładnie tam, gdzie w nagraniu
    const n = ostatni(T.nuty, t + 0.03); this.nuta = n < 0 ? 0 : Math.exp(-Math.max(0, t - T.nuty[n]) * 9); // palce: uderzenie przy każdej nucie
  }
}
const clamp = (v) => Math.min(1, Math.max(0, v));

// Gdzie teraz jest gość. widac(m) = gracz może zobaczyć to miejsce; wtedy nikt się tam nie pojawia ani nie znika.
export class Losowanie {
  constructor(miejsca = MIEJSCA, { rand = Math.random, tylko = null } = {}) { this.l = miejsca; this.rand = rand; this.tylko = tylko; this.gdzie = null; this.byl = null; this.do = 0; this.nowy = true; }
  wolno(m, noc) { return !noc || !!m.pod; }
  step(t, noc, widac) {
    const m = this.gdzie, start = this.nowy; this.nowy = false; if (this.tylko !== null) { this.gdzie = this.l[this.tylko] ?? null; return this.gdzie !== m; }
    if (m) { if ((t < this.do && this.wolno(m, noc)) || widac(m)) return false; this.gdzie = null; this.byl = m; this.do = t + 20 + this.rand() * 40; return true; }
    if (t < this.do && !start) return false; const l = this.l.filter((q) => q !== this.byl && this.wolno(q, noc) && (start || !widac(q))); if (!l.length) return false;
    this.gdzie = l[Math.floor(this.rand() * l.length)]; this.do = t + 200 + this.rand() * 200; return true;
  }
}
export const obok = (m, p, q) => { const c = Math.cos(m.ang), s = Math.sin(m.ang); return [m.x + c * q - s * p, m.z + s * q + c * p]; }; // q w przód, p w bok
// Bryły stołka z grającym i futerału, po dwie na miejsce; włączone tylko tam, gdzie gość gra.
export const grajkowieBryly = () => MIEJSCA.map((m) => [[0, 0, 0.36, 0.34, 1.3], [1.06, 0.1, 0.24, 0.32, 0.25]].map(([q, p, a, b, h]) => ({ id: 'grajek', y0: m.y, y1: m.y + h, rings: [[[-a, -b], [a, -b], [a, b], [-a, b]].map(([i, j]) => obok(m, q + i, p + j))] })));
