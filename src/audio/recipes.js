// Przepisy na dźwięki: czysta matematyka bez WebAudio, więc działa też w Node (scripts/audio-test.mjs).
// Każdy przepis zwraca Float32Array. Uderzenia mają kilka wariantów, bo losują drobne różnice; pętle zszywają się bez szwu.
const TAU = Math.PI * 2;

// Pasmo szumu lub impulsów (filtr środkowoprzepustowy o wzmocnieniu 1 w środku).
export function band(x, sr, f, q) {
  const w = (TAU * Math.min(f, sr * 0.45)) / sr, a = Math.sin(w) / (2 * q), n = 1 / (1 + a), b0 = a * n, a1 = -2 * Math.cos(w) * n, a2 = (1 - a) * n, y = new Float32Array(x.length);
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  for (let i = 0; i < x.length; i++) { const v = b0 * (x[i] - x2) - a1 * y1 - a2 * y2; x2 = x1; x1 = x[i]; y2 = y1; y1 = v; y[i] = v; }
  return y;
}
export const rms = (x) => { let s = 0; for (const v of x) s += v * v; return Math.sqrt(s / x.length); };
export const peak = (x) => { let p = 0; for (const v of x) p = Math.max(p, Math.abs(v)); return p; };
const scale = (x, k) => { for (let i = 0; i < x.length; i++) x[i] *= k; return x; };
const white = (n, r) => Float32Array.from({ length: n }, () => r() * 2 - 1);
const near = (r, a, b) => a + (b - a) * r();

// ---------- uderzenia ----------
// Płótno, na które nakładamy warstwy: tony własne przedmiotu i krótkie pasma szumu. Czasy w sekundach, T = zanik o 60 dB.
class Hit {
  constructor(sr, time, r) { this.sr = sr; this.r = r; this.x = new Float32Array(Math.ceil(sr * time)); }
  // tony: [[Hz, siła, T], …]; `off` rozstraja je losowo, `tune` przesuwa wszystkie naraz
  ring(list, { at = 0, tune = 1, off = 0.02, bend = 1 } = {}) {
    const { sr, x, r } = this, i0 = Math.floor(at * sr);
    for (const [f0, a, T] of list) {
      const f = f0 * tune * (1 + (r() * 2 - 1) * off), g = a * (0.8 + 0.4 * r()), n = Math.min(x.length - i0, Math.ceil(T * 1.3 * sr)); let ph = 0;
      for (let i = 0; i < n; i++) { const t = i / sr; ph += (TAU * f * (1 + (bend - 1) * Math.min(1, t / T))) / sr; x[i0 + i] += Math.sin(ph) * g * Math.exp((-6.9 * t) / T); }
    }
    return this;
  }
  // szum: pasmo f, dobroć q, siła a, zanik T, narastanie `up`; `grit` > 0 rwie go na ziarna (tarcie)
  dust(f, q, a, T, { at = 0, up = 0.0008, grit = 0 } = {}) {
    const { sr, x, r } = this, i0 = Math.floor(at * sr), n = Math.min(x.length - i0, Math.ceil((T * 1.3 + up) * sr)); if (n <= 0) return this;
    const y = band(white(n, r), sr, f * (0.93 + 0.14 * r()), q), k = a / (peak(y) || 1); let g = 1, hold = 0;
    for (let i = 0; i < n; i++) { const t = i / sr; if (grit && --hold < 0) { hold = Math.floor(sr * (0.001 + 0.005 * r())); g = 1 - grit * r(); } x[i0 + i] += y[i] * k * g * (t < up ? t / up : Math.exp((-6.9 * (t - up)) / T)); }
    return this;
  }
  // Wyrównanie szczytu, pół milisekundy narastania i wyciszony koniec, żeby nic nie trzasnęło.
  done(top = 0.9) { const { x, sr } = this, n = Math.min(x.length, Math.floor(sr * 0.012)), m = Math.floor(sr * 0.0005); for (let i = 0; i < m; i++) x[i] *= i / m; for (let i = 0; i < n; i++) x[x.length - 1 - i] *= i / n; return scale(x, top / (peak(x) || 1)); }
}
// Jedna oś deski dotykająca ziemi: dwa kółka, stuk blatu i lekki brzęk trucka.
const axle = (h, at, k) => { const r = h.r, tune = near(r, 0.93, 1.07); h.dust(1350, 0.7, 0.8 * k, 0.045, { at }).dust(1700, 0.9, 0.55 * k, 0.04, { at: at + near(r, 0.001, 0.005) }).ring([[290, 0.28 * k, 0.09], [720, 0.38 * k, 0.07], [1480, 0.4 * k, 0.055], [2350, 0.28 * k, 0.045]], { at, tune }).dust(3900, 1.2, 0.34 * k, 0.05, { at: at + 0.002 }).ring([[3180, 0.09 * k, 0.1], [4730, 0.06 * k, 0.08]], { at, tune, off: 0.05 }); };

// nazwa: [liczba wariantów, przepis(sr, r)]
export const HITS = {
  // Tail o ziemię: suchy trzask siedmiu warstw klonu, a tuż po nim podeszwa na blacie.
  pop: [6, (sr, r) => new Hit(sr, 0.3, r).ring([[205, 0.3, 0.13], [530, 0.48, 0.1], [1120, 0.9, 0.085], [1860, 0.85, 0.065], [2780, 0.7, 0.05], [3950, 0.5, 0.035]], { tune: near(r, 0.93, 1.07) }).dust(5200, 0.7, 1, 0.024).dust(1900, 0.8, 0.6, 0.04).ring([[112, 0.22, 0.09]], { bend: 0.7 }).dust(2500, 0.8, 0.22, 0.03, { at: near(r, 0.008, 0.02) }).done()],
  // Lądowanie: osie rzadko siadają równo.
  land: [6, (sr, r) => { const h = new Hit(sr, 0.34, r); axle(h, 0, 1); axle(h, near(r, 0.006, 0.03), near(r, 0.6, 1)); return h.done(); }],
  // Ciężar jeźdźca i ugięcie blatu; głośność zależy od wysokości.
  thud: [4, (sr, r) => new Hit(sr, 0.42, r).ring([[88, 1, 0.24], [147, 0.5, 0.15]], { tune: near(r, 0.92, 1.08), bend: 0.62 }).dust(170, 0.7, 0.6, 0.16).dust(420, 0.8, 0.25, 0.07, { at: 0.004 }).done()],
  // Podeszwy łapią deskę na papierze ściernym.
  catch: [5, (sr, r) => new Hit(sr, 0.2, r).dust(2300, 0.6, 0.8, 0.035).ring([[390, 0.32, 0.06], [930, 0.42, 0.05], [1660, 0.35, 0.04]], { tune: near(r, 0.92, 1.1) }).dust(3700, 0.6, 0.2, 0.08, { at: near(r, 0.008, 0.02), up: 0.004, grit: 0.7 }).done()],
  // But zjeżdża z krawędzi blatu przy flipie.
  flick: [5, (sr, r) => new Hit(sr, 0.16, r).dust(3200, 0.6, 0.6, near(r, 0.05, 0.09), { up: near(r, 0.01, 0.025), grit: 0.75 }).dust(1300, 0.8, 0.25, 0.05, { up: 0.01, grit: 0.5 }).done()],
  // Dłoń na desce i szelest rękawa.
  grab: [4, (sr, r) => new Hit(sr, 0.3, r).dust(720, 0.8, 0.7, 0.05).ring([[255, 0.45, 0.08], [610, 0.25, 0.05]], { tune: near(r, 0.92, 1.08) }).dust(2400, 0.45, 0.16, 0.16, { at: 0.01, up: 0.04, grit: 0.5 }).done()],
  // Odepchnięcie: stopa na ziemi, szurnięcie podeszwy, oderwanie palców.
  push: [6, (sr, r) => { const t = near(r, 0.1, 0.16); return new Hit(sr, 0.4, r).dust(300, 0.9, 0.75, 0.06).dust(900, 0.8, 0.3, 0.03).dust(near(r, 1200, 1700), 0.45, 0.42, near(r, 0.12, 0.2), { at: 0.02, up: 0.05, grit: 0.7 }).dust(2300, 0.8, 0.22, 0.03, { at: t + 0.05, up: 0.003 }).done(); }],
  // Gleba: biodro, bark, dłoń i szurające ubranie.
  bail: [5, (sr, r) => { const h = new Hit(sr, 1, r); for (const [at, k] of [[0, 1], [near(r, 0.08, 0.16), near(r, 0.5, 0.8)], [near(r, 0.22, 0.36), near(r, 0.25, 0.5)]]) h.ring([[86, 0.5 * k, 0.16]], { at, bend: 0.65, off: 0.1 }).dust(280, 0.6, 0.8 * k, 0.11, { at }).dust(950, 0.6, 0.65 * k, 0.06, { at }); return h.dust(1900, 0.8, 0.4, 0.03, { at: near(r, 0.04, 0.09) }).dust(1000, 0.4, 0.3, near(r, 0.35, 0.55), { at: 0.1, up: 0.1, grit: 0.6 }).done(); }],
  // Truck o stalową rurę: tony niezgodne z harmonicznymi, każdy podwójny, więc lekko dudnią.
  rail: [5, (sr, r) => { const b = near(r, 205, 255), h = new Hit(sr, 1.2, r).dust(3500, 0.8, 0.7, 0.022).dust(1200, 1, 0.5, 0.04); [[1, 0.1, 0.9], [2.76, 0.3, 0.85], [5.4, 0.45, 0.7], [8.93, 0.36, 0.5], [13.34, 0.22, 0.32]].forEach(([k, a, T]) => h.ring([[b * k, a, T], [b * k * 1.006, a * 0.7, T * 0.9]], { off: 0.003 })); return h.done(); }],
  // Truck o granit lub beton: twardy, krótki stuk i sypiący się pył.
  stone: [5, (sr, r) => new Hit(sr, 0.3, r).dust(2500, 0.9, 0.8, 0.025).dust(520, 1, 0.55, 0.06).ring([[860, 0.35, 0.05], [1730, 0.3, 0.035], [3250, 0.15, 0.03]], { tune: near(r, 0.92, 1.08) }).dust(3300, 0.6, 0.16, 0.14, { at: 0.01, up: 0.01, grit: 0.85 }).done()],
  // Kółka na fudze: lewe i prawe prawie razem.
  joint: [8, (sr, r) => { const h = new Hit(sr, 0.09, r); for (const at of [0, near(r, 0.0005, 0.004)]) h.dust(near(r, 950, 1300), 1, 0.7, 0.028, { at }).ring([[330, 0.22, 0.04], [1020, 0.26, 0.028]], { at, tune: near(r, 0.93, 1.07) }); return h.done(); }],
  // Kółka o krawężnik.
  kerb: [5, (sr, r) => new Hit(sr, 0.22, r).dust(1400, 0.8, 0.9, 0.045).dust(330, 1.2, 0.5, 0.07).ring([[240, 0.25, 0.09], [610, 0.35, 0.07], [1900, 0.28, 0.045]], { tune: near(r, 0.92, 1.08) }).dust(3600, 1.4, 0.14, 0.05).done()],
  // Porzucona deska koziołkuje.
  clatter: [6, (sr, r) => { const h = new Hit(sr, 0.4, r); let at = 0; for (let i = 0; i < 2 + r() * 2; i++) { const k = i ? near(r, 0.25, 0.7) : 1, tune = near(r, 0.8, 1.25); h.dust(1600 * tune, 0.8, 0.7 * k, 0.04, { at }).ring([[270, 0.28 * k, 0.09], [690, 0.42 * k, 0.08], [1580, 0.42 * k, 0.055]], { at, tune }).ring([[3350, 0.05 * k, 0.12]], { at, off: 0.08 }); at += near(r, 0.035, 0.11); } return h.done(); }],
  // Deska postawiona w poprzek: kółka zrywają przyczepność.
  scrub: [5, (sr, r) => new Hit(sr, 0.36, r).dust(near(r, 1200, 1700), 0.9, 0.7, near(r, 0.18, 0.28), { up: 0.012, grit: 0.45 }).dust(460, 0.9, 0.45, 0.09).ring([[near(r, 1050, 1450), 0.09, 0.2]], { bend: 0.86 }).done()],
};

// ---------- pętle ----------
// Pętla toczenia to profil nawierzchni przy prędkości `v` (m/s). Odtwarzana szybciej lub wolniej, sama zmienia ton i gęstość jak prawdziwe kółka.
const crackle = (n, sr, rate, r) => { const x = new Float32Array(n), p = rate / sr; for (let i = 0; i < n; i++) if (r() < p) x[i] = (r() < 0.5 ? -1 : 1) * (0.2 + 0.8 * r() ** 2); return x; };
// Uderzenia co `gap` metrów, dwa razy: przednia i tylna oś (rozstaw 0,41 m).
const rows = (n, sr, gap, v, r, loose = 0.12) => { const x = new Float32Array(n), m = Math.max(1, Math.round(((n / sr) * v) / gap)), step = n / m; for (let i = 0; i < m; i++) for (const [off, k] of [[0, 1], [0.41, 0.8]]) x[Math.floor(((i + (r() - 0.5) * loose) * step + (off / v) * sr + n) % n)] += (0.45 + 0.55 * r()) * k * (r() < 0.5 ? -1 : 1); return x; };
const drift = (x, sr, f, depth, r) => { let g = 0, to = 0, left = 0; for (let i = 0; i < x.length; i++) { if (--left < 0) { left = Math.floor((sr / f) * (0.5 + r())); to = r() * 2 - 1; } g += (to - g) * ((3 * f) / sr); x[i] *= 1 + depth * g; } return x; };
function loop(sr, time, layers, r) {
  const N = Math.floor(sr * time), F = Math.floor(sr * 0.25), M = N + F, sum = new Float32Array(M);
  for (const [k, make] of layers) { const y = make(M, sr, r), g = k / (rms(y) || 1); for (let i = 0; i < M; i++) sum[i] += y[i] * g; }
  const x = sum.slice(0, N); for (let i = 0; i < F; i++) { const t = (i / F) * (Math.PI / 2); x[i] = sum[i] * Math.sin(t) + sum[N + i] * Math.cos(t); } // koniec przechodzi w początek
  scale(x, 0.16 / rms(x)); for (let i = 0; i < N; i++) { const a = Math.abs(x[i]); if (a > 0.6) x[i] = Math.sign(x[i]) * (0.6 + 0.36 * Math.tanh((a - 0.6) / 0.36)); } return x; // pojedyncze ostre ziarna zaokrąglone, głośność pętli bez zmian
}
const hiss = (f, q) => (n, sr, r) => band(white(n, r), sr, f, q), grains = (rate, f, q) => (n, sr, r) => band(crackle(n, sr, rate, r), sr, f, q), beat = (gap, v, f, q, loose) => (n, sr, r) => band(rows(n, sr, gap, v, r, loose), sr, f, q), sway = (make, f, d) => (n, sr, r) => drift(make(n, sr, r), sr, f, d, r);
// nazwa: [prędkość wzorcowa m/s, warstwy [siła, przepis]]
export const LOOPS = {
  'toczenie:asfalt': [5, [[1, sway(hiss(950, 0.45), 5, 0.75)], [0.75, grains(620, 1900, 0.9)], [0.6, hiss(300, 0.6)], [0.25, hiss(3600, 0.6)]]],
  'toczenie:beton': [5, [[1, sway(hiss(620, 0.6), 3, 0.45)], [0.55, hiss(210, 0.8)], [0.18, grains(60, 1700, 1.2)], [0.2, hiss(2600, 0.7)]]],
  'toczenie:granit': [5, [[1, sway(hiss(780, 0.7), 2.5, 0.4)], [0.4, hiss(170, 0.8)], [0.3, hiss(3900, 0.6)], [0.14, grains(25, 2300, 1.5)]]],
  'toczenie:plyty': [5, [[1, sway(hiss(560, 0.55), 4, 0.6)], [0.4, grains(150, 1500, 1)], [0.6, hiss(230, 0.7)], [0.18, hiss(3000, 0.6)]]],
  'toczenie:kostka': [5, [[1, beat(0.12, 5, 640, 1.1, 0.35)], [0.7, beat(0.12, 5, 1750, 1.2, 0.35)], [0.75, beat(0.12, 5, 210, 1, 0.35)], [0.45, hiss(900, 0.5)]]],
  'toczenie:drewno': [5, [[1, sway(hiss(400, 0.7), 5, 0.25)], [0.8, beat(0.145, 5, 240, 2, 0.12)], [0.35, beat(0.145, 5, 980, 1.4, 0.12)], [0.5, hiss(165, 1.6)]]],
  'toczenie:trawa': [5, [[1, sway(hiss(420, 0.5), 8, 0.6)], [0.4, grains(260, 2600, 0.7)], [0.4, hiss(130, 0.8)]]],
  'toczenie:szyna': [5, [[1, hiss(1300, 1.6)], [0.6, hiss(2500, 5)], [0.6, hiss(260, 0.8)], [0.3, grains(200, 3200, 1.4)]]],
  // Osie po stali: rura śpiewa, a na wierzchu ostry zgrzyt. Po kamieniu: chrzęst bez wyraźnego tonu.
  'osie:metal': [4, [[0.8, sway(hiss(1340, 14), 30, 0.7)], [0.75, sway(hiss(2470, 16), 40, 0.8)], [0.5, sway(hiss(3980, 18), 50, 0.8)], [0.75, sway(hiss(3100, 0.7), 70, 0.6)], [0.4, hiss(330, 0.9)], [0.3, hiss(5900, 1.5)]]],
  'osie:kamien': [4, [[1, sway(grains(1300, 1500, 0.8), 45, 0.7)], [0.7, grains(700, 3200, 0.9)], [0.7, sway(hiss(420, 0.7), 25, 0.5)], [0.35, hiss(190, 0.9)]]],
  // Sam blat: gładszy, głuchy szum drewna.
  'blat:metal': [4, [[1, sway(hiss(760, 1.1), 18, 0.35)], [0.45, sway(hiss(1950, 5), 25, 0.6)], [0.4, hiss(260, 1)], [0.2, hiss(3400, 0.7)]]],
  'blat:kamien': [4, [[1, sway(hiss(640, 0.7), 22, 0.5)], [0.6, grains(800, 1250, 0.8)], [0.45, hiss(230, 0.9)], [0.2, hiss(2700, 0.6)]]],
  // Kółka w poprzek: szum i drżenie zrywanej przyczepności.
  poslizg: [5, [[1, sway(hiss(1250, 0.8), 35, 0.5)], [0.55, (n, sr, r) => band(rows(n, sr, 0.05, 5, r, 0.3), sr, 1700, 2.5)], [0.5, hiss(480, 0.8)], [0.25, hiss(3300, 0.7)]]],
};
export const makeHit = (name, sr, r = Math.random) => HITS[name][1](sr, r);
export const makeLoop = (name, sr, r = Math.random, time = 3) => loop(sr, time, LOOPS[name][1], r);
