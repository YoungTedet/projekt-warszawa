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
  // Koło auta na włazie, łacie albo dylatacji: głuche stuknięcie opony i krótki brzęk pokrywy.
  wlaz: [5, (sr, r) => new Hit(sr, 0.3, r).ring([[66, 1, 0.16], [118, 0.6, 0.1], [410, 0.1, 0.12], [690, 0.07, 0.09]], { tune: near(r, 0.88, 1.12), bend: 0.75 }).dust(210, 0.7, 0.7, 0.08).dust(900, 0.7, 0.18, 0.04, { at: 0.004 }).done()],
  // Ciężar jeźdźca i ugięcie blatu; głośność zależy od wysokości.
  // Fortepian (c1) i dzwon kościelny (uderzeniowy ok. 220 Hz: podton, pryma, tercja mała, kwinta, oktawa) dla krawędzi z grajace.js.
  klawisz: [4, (sr, r) => new Hit(sr, 1.6, r).dust(near(r, 1500, 2300), 0.7, 0.14, 0.02).ring([[261.6, 1, 1.5], [523.8, 0.5, 1.1], [787, 0.28, 0.8], [1052, 0.15, 0.55], [1320, 0.08, 0.4]], { off: 0.003, tune: near(r, 0.998, 1.002) }).done()],
  dzwon: [4, (sr, r) => new Hit(sr, 5, r).dust(2600, 0.7, 0.2, 0.04).ring([[110, 0.5, 6], [220, 0.8, 4.4], [262, 0.7, 3.6], [330, 0.32, 2.6], [440, 1, 2.8], [662, 0.4, 1.6], [884, 0.28, 1.1], [1180, 0.16, 0.7]], { off: 0.002 }).done()],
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

// ---------- kroki i ciało ----------
// Podeszwa sportowego buta na nawierzchni: low = głuche tąpnięcie [Hz, siła, T], f = barwa stuku [Hz, dobroć], tick = jasny styk [Hz, siła],
// grit = szurnięcie [Hz, siła, ziarnistość], ring = tony samej nawierzchni.
const SOLE = {
  plyty: { low: [115, 0.35, 0.07], f: [480, 0.9], tick: [1900, 0.3], grit: [2300, 0.13, 0.7] },
  kostka: { low: [120, 0.3, 0.06], f: [600, 0.9], tick: [2300, 0.36], grit: [2000, 0.2, 0.8] },
  asfalt: { low: [105, 0.35, 0.06], f: [400, 0.8], tick: [1500, 0.2], grit: [2900, 0.3, 0.85] },
  granit: { low: [125, 0.25, 0.06], f: [560, 1.1], tick: [2700, 0.45], grit: [3600, 0.07, 0.4], ring: [[1280, 0.1, 0.05]] },
  drewno: { low: [105, 0.5, 0.11], f: [380, 1.1], tick: [1500, 0.28], grit: [1700, 0.08, 0.6], ring: [[205, 0.55, 0.12], [415, 0.3, 0.08]] },
  trawa: { low: [95, 0.25, 0.07], f: [380, 0.5], tick: [900, 0.08], grit: [3300, 0.5, 0.9] },
  metal: { low: [140, 0.3, 0.08], f: [720, 1.4], tick: [3100, 0.4], grit: [2700, 0.08, 0.5], ring: [[640, 0.3, 0.22], [1510, 0.24, 0.18], [2890, 0.14, 0.12]] },
};
const stamp = (h, S, at, k, soft = 1) => { const r = h.r; h.ring([S.low], { at, bend: 0.75, tune: near(r, 0.9, 1.1) }).dust(S.f[0] * near(r, 0.88, 1.12), S.f[1], 0.8 * k, 0.05 * soft, { at, up: 0.0015 * soft }).dust(S.tick[0], 0.8, S.tick[1] * k, 0.022, { at }); if (S.ring) h.ring(S.ring.map(([f, a, T]) => [f, a * k, T]), { at, tune: near(r, 0.92, 1.08) }); return h; };
// Chód: pięta, przetoczenie stopy, palce. Bieg: jedno uderzenie śródstopiem i krótkie szurnięcie przy odbiciu.
const walk = (S) => (sr, r) => { const t = near(r, 0.07, 0.115), h = stamp(new Hit(sr, 0.36, r), S, 0, 1); h.dust(S.grit[0], 0.5, S.grit[1], near(r, 0.07, 0.12), { at: 0.02, up: 0.04, grit: S.grit[2] }).dust(S.f[0] * near(r, 1.2, 1.5), 0.8, near(r, 0.28, 0.45), 0.045, { at: t, up: 0.004 }).dust(S.tick[0] * 1.1, 0.7, S.tick[1] * 0.35, 0.03, { at: t + 0.01, up: 0.003 }); return h.done(); };
const run = (S) => (sr, r) => stamp(new Hit(sr, 0.32, r), { ...S, low: [S.low[0] * 0.88, S.low[1] * 1.05, S.low[2] * 1.2] }, 0, 1, 1.25).dust(S.grit[0], 0.5, S.grit[1] * near(r, 1, 1.6), near(r, 0.05, 0.09), { at: near(r, 0.07, 0.11), up: 0.02, grit: S.grit[2] }).done();
for (const [n, S] of Object.entries(SOLE)) { HITS[`krok:${n}`] = [8, walk(S)]; HITS[`bieg:${n}`] = [8, run(S)]; }
Object.assign(HITS, {
  // Odbicie do skoku: palce szurają, materiał napina się na kolanach.
  odbicie: [5, (sr, r) => new Hit(sr, 0.3, r).dust(520, 0.8, 0.7, 0.05).dust(1900, 0.5, 0.4, near(r, 0.06, 0.1), { at: 0.015, up: 0.02, grit: 0.7 }).dust(near(r, 2600, 3400), 0.5, 0.18, 0.12, { at: 0.04, up: 0.05, grit: 0.4 }).done()],
  // Zeskok na obie nogi: stopy nigdy nie siadają równo, pod spodem masa ciała.
  zeskok: [6, (sr, r) => { const h = new Hit(sr, 0.45, r), t = near(r, 0.008, 0.035); for (const [at, k] of [[0, 1], [t, near(r, 0.6, 0.95)]]) stamp(h, SOLE.plyty, at, k, 1.3); return h.ring([[72, 0.8, 0.2], [118, 0.4, 0.13]], { bend: 0.7, off: 0.08 }).dust(2700, 0.45, 0.12, 0.16, { at: 0.03, up: 0.04, grit: 0.4 }).done(); }],
  // Szelest kurtki i spodni.
  ubranie: [8, (sr, r) => new Hit(sr, 0.34, r).dust(near(r, 1700, 2600), 0.45, 0.8, near(r, 0.1, 0.18), { up: near(r, 0.05, 0.1), grit: 0.35 }).dust(near(r, 4200, 5600), 0.6, 0.35, 0.09, { at: near(r, 0.02, 0.07), up: 0.05, grit: 0.5 }).done()],
  // Oddech ustami: wdech jaśniejszy, wydech z formantami samogłoski „h”.
  wdech: [5, (sr, r) => air(sr, near(r, 0.5, 0.62), [[1500, 1.2, 0.5], [2600, 1.4, 0.8], [4300, 1, 0.35]], r, 0.65)],
  wydech: [5, (sr, r) => air(sr, near(r, 0.6, 0.75), [[560, 1.6, 0.8], [1150, 2, 0.7], [2450, 1.6, 0.35]], r, 0.25)],
});
// Podmuch: pasma szumu [Hz, dobroć, siła] z łagodnym narastaniem; top = chwila szczytu jako ułamek długości.
function air(sr, time, bands, r, top) { const h = new Hit(sr, time, r), n = h.x.length, tune = near(r, 0.93, 1.07); for (const [f, q, a] of bands) { const y = band(white(n, r), sr, f * tune, q), k = a / (rms(y) || 1); for (let i = 0; i < n; i++) h.x[i] += y[i] * k; } for (let i = 0; i < n; i++) { const t = i / n, u = t < top ? t / top : (1 - t) / (1 - top); h.x[i] *= Math.sin((u * Math.PI) / 2) ** 2; } return h.done(); }

// ---------- miasto ----------
Object.assign(HITS, {
  // Powietrze z siłowników: przyklęk autobusu, zwolnienie hamulca.
  syk: [5, (sr, r) => new Hit(sr, 1, r).dust(near(r, 3800, 4800), 0.5, 0.7, near(r, 0.45, 0.8), { up: 0.03 }).dust(1500, 0.6, 0.4, near(r, 0.25, 0.4), { up: 0.02 }).dust(320, 1, 0.35, 0.05).done()],
  // Skrzydło drzwi: zwolnienie zamka, sunięcie i dobicie na końcu.
  drzwi: [6, (sr, r) => new Hit(sr, 1.45, r).dust(1100, 0.9, 0.5, 0.05).dust(near(r, 480, 640), 0.6, 0.4, near(r, 1.2, 1.5), { at: 0.05, up: 0.25, grit: 0.3 }).dust(2900, 0.6, 0.13, 1, { at: 0.08, up: 0.2 }).dust(230, 1, 0.8, 0.09, { at: near(r, 1.08, 1.18) }).ring([[165, 0.4, 0.12], [390, 0.25, 0.08]], { at: 1.15 }).done()],
  // Neutralne trzy piknięcia przed zamknięciem drzwi.
  sygnalDrzwi: [4, (sr, r) => { const h = new Hit(sr, 1, r), f = near(r, 950, 1010); for (let i = 0; i < 3; i++) h.dust(f, 25, 0.02, 0.1, { at: i * 0.3 }).ring([[f, 0.7, 0.42], [f * 2, 0.16, 0.3], [f * 3, 0.07, 0.2]], { at: i * 0.3, off: 0.004 }); return h.done(); }],
  // Sygnalizator dla niewidomych: suche tyknięcie.
  tyk: [4, (sr, r) => new Hit(sr, 0.06, r).ring([[1020, 0.7, 0.035], [2040, 0.35, 0.025], [3070, 0.18, 0.015]], { off: 0.01 }).dust(2600, 0.8, 0.7, 0.009).done()],
  klakson: [6, (sr, r) => { const h = new Hit(sr, 0.62, r), n = h.x.length, len = near(r, 0.16, 0.5), f = near(r, 370, 440), g = f * near(r, 1.18, 1.27); let a = r(), b = r(); for (let i = 0; i < n; i++) { const t = i / sr, e = Math.min(1, t / 0.012) * (t < len ? 1 : Math.exp(-(t - len) * 60)); a += f / sr; b += g / sr; const saw = (p) => Math.tanh(3 * Math.sin(TAU * p)) + 0.4 * Math.sin(TAU * p * 3 + 0.6) + 0.2 * Math.sin(TAU * p * 6); h.x[i] = (saw(a) + saw(b)) * e; } h.x.set(band(h.x, sr, 1150, 0.35)); return h.done(); }],
  dzwonek: [5, (sr, r) => { const h = new Hit(sr, 1.1, r), f = near(r, 2050, 2450), n = 1 + Math.floor(r() * 2); for (let k = 0; k <= n; k++) { const at = k * near(r, 0.11, 0.15); h.dust(5200, 0.8, 0.2, 0.01, { at }).ring([[f, 0.8, 0.8], [f * 1.007, 0.5, 0.75], [f * 2.63, 0.4, 0.35], [f * 4.9, 0.15, 0.15]], { at, off: 0.003 }); } return h.done(); }],
  // Jedno uderzenie skrzydeł gołębia i gruchanie z wibracją.
  skrzydla: [8, (sr, r) => new Hit(sr, 0.12, r).dust(near(r, 650, 1000), 0.7, 0.9, 0.045, { up: 0.008 }).dust(near(r, 2300, 3200), 0.7, 0.35, 0.02, { at: 0.01 }).done()],
  gruchanie: [6, (sr, r) => { const h = new Hit(sr, 1.3, r), n = h.x.length, parts = [[0, 0.22, 1], [0.27, near(r, 0.42, 0.6), 1.12], [0.92, 0.2, 0.92]], f0 = near(r, 270, 330), roll = near(r, 20, 26); let ph = 0; for (let i = 0; i < n; i++) { const t = i / sr; let e = 0, m = 1; for (const [a, d, k] of parts) if (t > a && t < a + d) { e = Math.sin((Math.PI * (t - a)) / d) ** 0.7; m = k; } ph += (TAU * f0 * m * (1 + 0.02 * Math.sin(TAU * roll * t))) / sr; h.x[i] = e * (0.65 + 0.35 * Math.sin(TAU * roll * t)) * (Math.sin(ph) + 0.18 * Math.sin(2 * ph) + 0.05 * (r() * 2 - 1)); } return h.done(); }],
  // Filiżanka na spodku, sztuciec o talerz.
  naczynia: [8, (sr, r) => { const h = new Hit(sr, 0.5, r); for (let k = 0, at = 0; k < 1 + r() * 2.5; k++, at += near(r, 0.05, 0.14)) { const f = near(r, 2100, 3900), a = k ? near(r, 0.3, 0.7) : 1; h.dust(4500, 0.8, 0.25 * a, 0.008, { at }).ring([[f, 0.6 * a, 0.22], [f * 1.58, 0.4 * a, 0.15], [f * 2.41, 0.2 * a, 0.09]], { at }); } return h.done(); }],
  // Menu: przejście po pozycjach i zatwierdzenie.
  menu: [4, (sr, r) => new Hit(sr, 0.07, r).ring([[near(r, 1150, 1230), 0.6, 0.035], [2350, 0.2, 0.02]]).dust(2800, 0.8, 0.25, 0.008).done()],
  menuOk: [4, (sr, r) => new Hit(sr, 0.14, r).ring([[near(r, 760, 800), 0.6, 0.08], [1560, 0.2, 0.05]]).ring([[near(r, 1150, 1200), 0.5, 0.09]], { at: 0.035 }).dust(2400, 0.8, 0.2, 0.01).done()],
});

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
// Muzyka z auta słyszana z ulicy: przez szyby przechodzi sam bas i stopa. Dwanaście ósemek linii basu w 3 s, więc pętla trafia w rytm.
const NUTY = [55, 0, 55, 65.4, 0, 49, 49, 0, 73.4, 65.4, 0, 49], basy = (n, sr) => { const x = new Float32Array(n); for (let i = 0; i < n; i++) { const t = i / sr, b = t % 0.5, u = t % 0.25, f = NUTY[Math.floor(t / 0.25) % 12]; x[i] = Math.sin(TAU * (46 * b + 1.6 * (1 - Math.exp(-28 * b)))) * Math.exp(-9 * b) + 0.55 * Math.min(1, u * 60) * Math.exp(-5 * u) * (Math.sin(TAU * f * t) + 0.4 * Math.sin(2 * TAU * f * t)); } return x; };
// nazwa: [prędkość wzorcowa m/s, warstwy [siła, przepis]]
export const LOOPS = {
  'toczenie:beton': [5, [[1, sway(hiss(620, 0.6), 3, 0.45)], [0.55, hiss(210, 0.8)], [0.18, grains(60, 1700, 1.2)], [0.2, hiss(2600, 0.7)]]],
  'toczenie:granit': [5, [[1, sway(hiss(780, 0.7), 2.5, 0.4)], [0.4, hiss(170, 0.8)], [0.3, hiss(3900, 0.6)], [0.14, grains(25, 2300, 1.5)]]],
  'toczenie:drewno': [5, [[1, sway(hiss(400, 0.7), 5, 0.25)], [0.8, beat(0.145, 5, 240, 2, 0.12)], [0.35, beat(0.145, 5, 980, 1.4, 0.12)], [0.5, hiss(165, 1.6)]]],
  'toczenie:trawa': [5, [[1, sway(hiss(420, 0.5), 8, 0.6)], [0.4, grains(260, 2600, 0.7)], [0.4, hiss(130, 0.8)]]],
  'toczenie:szyna': [5, [[1, hiss(1300, 1.6)], [0.6, hiss(2500, 5)], [0.6, hiss(260, 0.8)], [0.3, grains(200, 3200, 1.4)]]],
  // Osie po stali: rura śpiewa, a na wierzchu ostry zgrzyt. Po kamieniu: chrzęst bez wyraźnego tonu.
  'osie:metal': [4, [[0.8, sway(hiss(1340, 14), 30, 0.7)], [0.75, sway(hiss(2470, 16), 40, 0.8)], [0.5, sway(hiss(3980, 18), 50, 0.8)], [0.75, sway(hiss(3100, 0.7), 70, 0.6)], [0.4, hiss(330, 0.9)], [0.3, hiss(5900, 1.5)]]],
  'osie:kamien': [4, [[1, sway(grains(1300, 1500, 0.8), 45, 0.7)], [0.7, grains(700, 3200, 0.9)], [0.7, sway(hiss(420, 0.7), 25, 0.5)], [0.35, hiss(190, 0.9)]]],
  // Sam blat: gładszy, głuchy szum drewna.
  'blat:metal': [4, [[1, sway(hiss(760, 1.1), 18, 0.35)], [0.45, sway(hiss(1950, 5), 25, 0.6)], [0.4, hiss(260, 1)], [0.2, hiss(3400, 0.7)]]],
  'blat:kamien': [4, [[1, sway(hiss(640, 0.7), 22, 0.5)], [0.6, grains(800, 1250, 0.8)], [0.45, hiss(230, 0.9)], [0.2, hiss(2700, 0.6)]]],
  // Miasto; tempo stałe, więc prędkość wzorcowa to 1.
  skwierczenie: [1, [[1, sway(grains(900, 5200, 0.6), 9, 0.7)], [0.8, sway(hiss(6500, 0.5), 4, 0.5)], [0.35, grains(60, 2600, 1)], [0.2, hiss(700, 0.6)]]],
  liscie: [1, [[1, sway(hiss(4200, 0.5), 2.5, 0.8)], [0.6, sway(grains(500, 5600, 0.7), 3, 0.8)], [0.35, sway(hiss(1700, 0.5), 1.5, 0.6)]]],
  wiatr: [1, [[1, sway(hiss(360, 0.6), 1.3, 0.7)], [0.45, sway(hiss(820, 2.2), 2, 0.8)], [0.5, hiss(150, 0.6)]]],
  woda: [1, [[1, hiss(2400, 0.45)], [0.8, sway(grains(700, 1500, 1.6), 6, 0.5)], [0.5, grains(160, 760, 2.4)], [0.4, hiss(5200, 0.6)]]],
  basy: [1, [[1, basy], [0.05, hiss(140, 0.8)]]],
  // Samolot bardzo wysoko: niski, falujący pomruk bez wyraźnego tonu.
  samolot: [1, [[1, sway(hiss(120, 0.7), 0.9, 0.5)], [0.5, sway(hiss(260, 0.6), 1.4, 0.6)], [0.12, sway(hiss(700, 0.5), 2, 0.7)]]],
  // Skrzydła stada tuż nad głową.
  skrzydla: [1, [[1, sway(hiss(950, 0.6), 11, 0.9)], [0.6, sway(hiss(2100, 0.7), 14, 0.9)], [0.3, hiss(420, 0.7)]]],
  // Kółka w poprzek: szum i drżenie zrywanej przyczepności.
  poslizg: [5, [[1, sway(hiss(1250, 0.8), 35, 0.5)], [0.55, (n, sr, r) => band(rows(n, sr, 0.05, 5, r, 0.3), sr, 1700, 2.5)], [0.5, hiss(480, 0.8)], [0.25, hiss(3300, 0.7)]]],
};
export const makeHit = (name, sr, r = Math.random) => HITS[name][1](sr, r);
export const makeLoop = (name, sr, r = Math.random, time = 3) => loop(sr, time, LOOPS[name][1], r);
