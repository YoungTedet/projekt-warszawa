import { app, euler, add } from '../people/rig.js';

// Gleba, zbiegnięcie z deski i wstawanie. Czysta matematyka, bez three.js.
// Układ postaci zwróconej w stronę jazdy: +x do przodu, +y góra, +z prawa strona; początek w punkcie, który prowadzi fizyka.
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), ease = (t) => t * t * (3 - 2 * t), lerp = (a, b, t) => a + (b - a) * t;

// Klatki kluczowe: czas, biodra [x, y], pochylenia [miednica, lędźwie, klatka, głowa], stopy [x, y, z, palce w dół] i dłonie [x, y, z], najpierw lewa.
const BACK = [ // deska wyjeżdża spod nóg: siad, podparcie dłońmi za plecami, wstawanie przez kucki
  [0.00, [0.00, 0.84], [-0.05, 0.10, 0.10, 0.20], [0.10, 0.10, -0.13, -0.2], [0.10, 0.10, 0.13, -0.2], [0.30, 1.15, -0.45], [0.25, 1.10, 0.45]],
  [0.15, [-0.12, 0.60], [-0.28, 0.15, 0.10, 0.25], [0.36, 0.24, -0.14, -0.4], [0.42, 0.30, 0.15, -0.5], [0.06, 1.02, -0.62], [-0.12, 0.90, 0.60]],
  [0.32, [-0.18, 0.20], [-0.48, 0.20, 0.15, 0.20], [0.50, 0.30, -0.15, -0.5], [0.55, 0.42, 0.16, -0.6], [-0.52, 0.14, -0.40], [-0.50, 0.12, 0.42]],
  [0.52, [-0.15, 0.13], [-0.75, 0.22, 0.18, 0.00], [0.54, 0.34, -0.17, -0.5], [0.52, 0.48, 0.18, -0.6], [-0.62, 0.07, -0.44], [-0.60, 0.07, 0.45]],
  [0.85, [-0.12, 0.13], [-0.35, 0.28, 0.18, 0.20], [0.48, 0.09, -0.16, 0.0], [0.40, 0.09, 0.18, 0.0], [-0.44, 0.07, -0.35], [-0.42, 0.07, 0.36]],
  [1.10, [-0.08, 0.21], [0.25, 0.32, 0.18, 0.25], [0.24, 0.09, -0.15, 0.0], [0.18, 0.09, 0.16, 0.0], [0.34, 0.42, -0.22], [-0.34, 0.08, 0.33]],
  [1.36, [0.00, 0.54], [0.75, 0.25, 0.10, 0.30], [0.13, 0.09, -0.14, 0.0], [0.03, 0.09, 0.15, 0.0], [0.36, 0.44, -0.24], [0.33, 0.50, 0.25]],
  [1.75, [0.00, 0.89], [0.10, 0.06, 0.05, 0.40], [0.00, 0.09, -0.12, 0.0], [0.04, 0.09, 0.12, 0.0], [0.08, 0.86, -0.32], [0.08, 0.86, 0.32]],
];
// Warianty z obrotem całego ciała. Klatka: czas, biodra [x, y, z], miednica [skręt, pochylenie, przechył], tułów [lędźwie, klatka, przechył tułowia, głowa], stopy i dłonie.
// Znacznik 1 na końcu = stopy i dłonie podane względem miednicy (ciało zwinięte), bez znacznika = względem ziemi. Pisane na prawy bok; lewy to lustro.
const ROLL = [ // przetoczenie przez bark: ręka, bark, plecy, kucki i kilka kroków
  [0.00, [0.00, 0.86, 0], [0.00, 0.20, 0.00], [0.15, 0.10, 0.0, 0.1], [-0.05, 0.10, -0.14], [-0.15, 0.12, 0.14], [0.35, 1.05, -0.35], [0.40, 1.05, 0.32]],
  [0.14, [0.14, 0.68, 0], [0.12, 0.85, 0.08], [0.30, 0.25, 0.1, 0.5], [0.00, 0.10, -0.13], [-0.34, 0.24, 0.14], [0.62, 0.52, -0.30], [0.70, 0.36, 0.14]],
  [0.27, [0.26, 0.62, 0], [0.45, 1.80, 0.40], [0.55, 0.45, 0.5, 1.0], [0.10, -0.62, -0.12], [0.16, -0.52, 0.14], [0.22, 0.42, -0.26], [0.26, 0.36, 0.06], 1],
  [0.39, [0.24, 0.52, 0], [0.50, 3.25, 0.40], [0.60, 0.50, 0.4, 1.0], [0.30, -0.42, -0.12], [0.34, -0.36, 0.13], [0.36, 0.05, -0.24], [0.34, 0.10, 0.18], 1],
  [0.51, [0.16, 0.20, 0], [0.35, 4.60, 0.12], [0.62, 0.50, 0.1, 0.9], [0.36, -0.34, -0.13], [0.40, -0.28, 0.13], [0.42, -0.06, -0.26], [0.36, 0.00, 0.22], 1],
  [0.66, [0.02, 0.17, 0], [0.18, 5.50, 0.05], [0.60, 0.42, 0.0, 0.7], [0.44, 0.24, -0.15], [0.36, 0.16, 0.15], [0.42, 0.42, -0.28], [-0.24, 0.20, 0.36]],
  [0.84, [-0.02, 0.30, 0], [0.06, 6.75, 0.00], [0.35, 0.22, 0.0, 0.2], [0.17, 0.09, -0.15], [0.02, 0.10, 0.15], [0.52, 0.36, -0.28], [0.34, 0.09, 0.34]],
  [1.08, [0.02, 0.58, 0], [0.00, 6.95, 0.00], [0.22, 0.12, 0.0, 0.1], [0.16, 0.09, -0.13], [-0.16, 0.11, 0.14], [0.42, 0.56, -0.34], [0.12, 0.62, 0.42]],
  [1.40, [0.00, 0.87, 0], [0.00, 6.40, 0.00], [0.08, 0.05, 0.0, 0.1], [0.05, 0.09, -0.12], [0.00, 0.09, 0.12], [0.18, 0.88, -0.32], [0.08, 0.86, 0.32]],
];
const SIDE = [ // bokiem na biodro i przedramię, poślizg z jedną ręką w górze, wstawanie przez siad i podparcie jedną dłonią
  [0.00, [0.00, 0.86, 0], [1.10, 0.18, 0.10], [0.10, 0.10, 0.0, 0.0], [-0.08, 0.10, -0.14], [-0.02, 0.10, 0.12], [0.20, 1.20, -0.45], [0.45, 1.05, 0.20]],
  [0.15, [0.12, 0.60, 0], [1.40, 0.25, 0.50], [0.18, 0.12, 0.1, -0.1], [-0.34, 0.20, -0.16], [-0.06, 0.10, 0.12], [0.18, 1.30, -0.40], [0.72, 0.42, 0.10]],
  [0.30, [0.20, 0.25, 0], [1.52, 0.28, 1.15], [0.20, 0.12, -0.3, -0.3], [-0.42, 0.42, -0.24], [-0.40, 0.12, 0.06], [0.42, 0.92, -0.20], [0.72, 0.08, -0.16]],
  [0.50, [0.20, 0.155, 0], [1.62, 0.34, 1.42], [0.24, 0.14, -0.7, -0.1], [-0.22, 0.44, -0.40], [-0.56, 0.09, -0.02], [0.30, 0.74, -0.34], [0.68, 0.07, -0.26]],
  [0.80, [0.14, 0.15, 0], [1.95, 0.42, 1.30], [0.30, 0.18, -0.7, 0.1], [-0.10, 0.10, -0.46], [-0.50, 0.08, -0.14], [0.34, 0.16, -0.46], [0.60, 0.07, 0.02]],
  [1.02, [0.02, 0.20, 0], [1.30, 0.40, 0.55], [0.35, 0.20, -0.3, 0.3], [0.10, 0.09, -0.40], [-0.26, 0.09, -0.24], [0.30, 0.52, -0.42], [0.30, 0.07, 0.26]],
  [1.22, [0.00, 0.48, 0], [0.60, 0.80, 0.15], [0.28, 0.15, 0.0, 0.3], [0.16, 0.09, -0.22], [-0.24, 0.12, 0.08], [0.30, 0.56, -0.32], [0.38, 0.14, 0.24]],
  [1.44, [0.00, 0.86, 0], [0.05, 0.14, 0.00], [0.10, 0.06, 0.0, 0.2], [0.04, 0.09, -0.12], [0.00, 0.09, 0.12], [0.14, 0.88, -0.32], [0.08, 0.86, 0.32]],
];
const DIVE = [ // dłonie i kolano, potem ciało skręca się na bok; jedna ręka wyciągnięta, jedno kolano podciągnięte, wstawanie z podporu przez wykrok
  [0.00, [0.00, 0.86, 0], [0.00, 0.18, 0.00], [0.12, 0.10, 0.0, 0.1], [-0.05, 0.10, -0.14], [-0.16, 0.12, 0.14], [0.38, 1.10, -0.35], [0.30, 1.15, 0.36]],
  [0.16, [0.14, 0.62, 0], [0.10, 0.70, 0.05], [0.20, 0.14, 0.1, 0.2], [0.02, 0.12, -0.14], [-0.38, 0.22, 0.14], [0.74, 0.52, -0.22], [0.58, 0.70, 0.30]],
  [0.30, [0.20, 0.34, 0], [0.28, 1.12, 0.22], [0.16, 0.04, 0.15, 0.2], [-0.28, 0.14, -0.18], [-0.44, 0.24, 0.12], [0.84, 0.09, -0.20], [0.70, 0.12, 0.26]],
  [0.50, [0.22, 0.175, 0], [0.45, 1.36, 0.55], [0.02, -0.06, 0.2, 0.3], [-0.24, 0.26, -0.34], [-0.60, 0.13, 0.04], [0.92, 0.07, -0.30], [0.50, 0.08, 0.30]],
  [0.80, [0.20, 0.17, 0], [0.55, 1.40, 0.62], [0.06, -0.02, 0.2, 0.15], [-0.06, 0.10, -0.36], [-0.62, 0.09, 0.00], [0.72, 0.07, -0.34], [0.42, 0.07, 0.24]],
  [1.02, [0.04, 0.46, 0], [0.15, 1.15, 0.10], [0.16, 0.10, 0.0, 0.1], [0.10, 0.09, -0.20], [-0.40, 0.11, 0.12], [0.50, 0.09, -0.26], [0.48, 0.08, 0.26]],
  [1.22, [0.04, 0.62, 0], [0.05, 0.78, 0.00], [0.20, 0.10, 0.0, 0.1], [0.18, 0.09, -0.15], [-0.26, 0.12, 0.12], [0.30, 0.58, -0.22], [0.40, 0.42, 0.30]],
  [1.44, [0.00, 0.87, 0], [0.00, 0.12, 0.00], [0.08, 0.05, 0.0, 0.2], [0.04, 0.09, -0.12], [0.00, 0.09, 0.12], [0.14, 0.88, -0.32], [0.08, 0.86, 0.32]],
];
const SIT = [ // deska ucieka do przodu: siad na jednym pośladku, łokieć w tyle, noga w górze, przetoczenie na bok i wstanie z jednej ręki
  [0.00, [0.00, 0.84, 0], [0.00, -0.06, 0.00], [0.10, 0.10, 0.0, 0.2], [0.12, 0.10, -0.13], [0.08, 0.10, 0.13], [0.30, 1.15, -0.45], [0.10, 1.10, 0.48]],
  [0.15, [-0.10, 0.58, 0], [-0.20, -0.30, 0.18], [0.18, 0.12, 0.1, 0.2], [0.42, 0.36, -0.14], [0.36, 0.22, 0.15], [0.16, 1.15, -0.58], [-0.30, 0.66, 0.52]],
  [0.32, [-0.16, 0.19, 0], [-0.38, -0.55, 0.35], [0.26, 0.20, 0.1, 0.3], [0.52, 0.62, -0.16], [0.52, 0.30, 0.12], [0.06, 0.78, -0.60], [-0.48, 0.09, 0.36]],
  [0.52, [-0.14, 0.135, 0], [-0.45, -0.80, 0.40], [0.32, 0.24, 0.0, 0.4], [0.46, 0.56, -0.20], [0.56, 0.16, 0.14], [0.10, 0.62, -0.50], [-0.54, 0.07, 0.30]],
  [0.80, [-0.10, 0.135, 0], [-0.35, -0.30, 0.25], [0.36, 0.24, 0.0, 0.2], [0.40, 0.09, -0.18], [0.44, 0.09, 0.14], [0.36, 0.46, -0.26], [-0.36, 0.07, 0.36]],
  [1.02, [-0.04, 0.24, 0], [-0.10, 0.35, 0.20], [0.36, 0.20, 0.0, 0.2], [0.20, 0.09, -0.16], [0.12, 0.09, 0.18], [0.44, 0.46, -0.28], [-0.20, 0.07, 0.38]],
  [1.22, [0.00, 0.54, 0], [0.00, 0.78, 0.05], [0.26, 0.14, 0.0, 0.2], [0.14, 0.09, -0.14], [0.00, 0.09, 0.16], [0.40, 0.50, -0.28], [0.14, 0.36, 0.40]],
  [1.44, [0.00, 0.87, 0], [0.00, 0.12, 0.00], [0.08, 0.05, 0.0, 0.2], [0.04, 0.09, -0.12], [0.00, 0.09, 0.12], [0.14, 0.88, -0.32], [0.08, 0.86, 0.32]],
];
export const FALLS = { bark: ROLL, bok: SIDE, brzuch: DIVE, siad: SIT };
for (const K of Object.values(FALLS)) for (const k of K) if (k[8]) { const R = euler(k[2]); for (let i = 4; i < 8; i++) k[i] = add(k[1], app(R, k[i])); k.length = 8; } // wszystko do układu ziemi
const flip = (v) => [v[0], v[1], -v[2]], turn = (e) => [-e[0], e[1], -e[2]];
// Który wariant: z miejsca i prędkości, bez losowania fizyki, żeby wynik jazdy się nie zmieniał.
export function pickFall(s) {
  const F = s.fall; if (F.variant) return F.variant; if (F.kind === 'tył') return Math.abs(Math.sin(s.x * 12.9 + s.z * 78.2)) > 0.45 ? 'siad' : 'plecy';
  const h = Math.abs(Math.sin(s.x * 7.31 + s.z * 3.77 + F.v0 * 5.1)); return F.v0 > 3.6 ? (h > 0.62 ? 'bark' : h > 0.28 ? 'bok' : 'brzuch') : h > 0.5 ? 'brzuch' : 'bok';
}
const mix = (a, b, t) => (typeof a === 'number' ? lerp(a, b, t) : a.map((v, i) => lerp(v, b[i], t)));

export class Fall {
  constructor() { this.phase = 0; this.v = 0; this.was = null; }
  start(s) { this.phase = 0.1; this.v = s.fall.v0; this.was = null; this.kind = pickFall(s); const lead = Math.cos(s.fall.yaw) > 0 ? -1 : 1; this.side = this.kind === 'bok' || this.kind === 'bark' ? lead : s.fall.side; } // na bok i przez bark leci się tym ramieniem, które jechało z przodu
  // Zwraca pozę: biodra, pochylenia, stopy i dłonie obu stron oraz `on`: ile postać stoi już z powrotem na desce.
  pose(s, dt) {
    const F = s.fall, more = F.more ?? 0, t0 = s.bailT, t = t0 < 0.5 ? t0 : t0 < 0.85 + more ? 0.5 + ((t0 - 0.5) * 0.35) / (0.35 + more) : t0 - more, T = F.time - more, walk = F.walk - more, // leżenie trwa tak długo, jak poślizg
      sp = this.was ? Math.hypot(s.x - this.was[0], s.z - this.was[1]) / Math.max(dt, 1e-3) : F.v0; this.was = [s.x, s.z]; this.v += (Math.min(sp, 6) - this.v) * Math.min(1, dt * 10);
    const run = this.run(dt), up = F.kind === 'zbieg' ? 1 : ease(clamp((t - walk - 0.13) / 0.24)), on = ease(clamp((t - (T - 0.26)) / 0.26)); let P = run;
    const V = FALLS[this.kind];
    if (up < 1 && V && F.kind !== 'zbieg') {
      let i = 1; while (i < V.length - 1 && V[i][0] < t) i++; const q = clamp((t - V[i - 1][0]) / (V[i][0] - V[i - 1][0])), a = V[i - 1], b = V[i], k = b.map((v, j) => mix(a[j], v, j === 2 && this.kind === 'bark' ? q : ease(q))), m = this.side < 0, low = clamp(1 - k[1][1] / 0.6), rub = Math.sin(t * 23) * 0.012 * clamp(this.v / 3) * low;
      let feet = [k[4], k[5]], hands = [k[6], k[7]], o = k[2]; if (m) { feet = [flip(k[5]), flip(k[4])]; hands = [flip(k[7]), flip(k[6])]; o = turn(o); }
      hands = hands.map((h, j) => [h[0] + rub * (j ? 1 : -1), h[1], h[2]]); const s1 = m ? -1 : 1, full = 2 * Math.PI, wrap = o[1] > Math.PI + 1.4 && up > 0 ? full : 0;
      P = { hip: [k[1][0], k[1][1] + rub * 0.4, 0], o: [o[0], o[1] - wrap, o[2]], sp: [0, k[3][0], k[3][2] * s1 * 0.5], ch: [0, k[3][1], k[3][2] * s1 * 0.5], hd: [0, k[3][3], 0], feet, hands, low, roll: clamp((t - (this.kind === 'bark' ? 0.2 : 0.36)) / 0.12) * clamp((0.92 - t) / 0.14) };
      const R = run; if (up > 0) P = { hip: mix(P.hip, R.hip, up), o: mix(P.o, [0, R.tilt[0], 0], up), sp: mix(P.sp, [0, R.tilt[1], 0], up), ch: mix(P.ch, [0, R.tilt[2], 0], up), hd: mix(P.hd, [0, 0, 0], up), feet: P.feet.map((f, j) => mix(f, R.feet[j].slice(0, 3), up)), hands: P.hands.map((h, j) => mix(h, R.hands[j], up)), low: P.low * (1 - up), pitch: R.feet.map((f) => f[3] * up) };
      P.body = true;
    } else if (up < 1) {
      const K = BACK; let i = 1; while (i < K.length - 1 && K[i][0] < t) i++; const q = ease(clamp((t - K[i - 1][0]) / (K[i][0] - K[i - 1][0]))), k = K[i].map((v, j) => mix(K[i - 1][j], v, q)), slip = Math.sin(t * 21) * 0.02 * clamp(this.v / 3);
      const flop = F.side * (F.kind === 'tył' ? 0.32 : 0.16) * clamp(t / 0.2) * (1 - clamp((t - 0.95) / 0.3)); // lekko na bok, żeby każda gleba nie była symetryczna
      P = { hip: [k[1][0], k[1][1] + slip * 0.4, 0], tilt: k[2], yaw: flop, roll: flop * 0.7, feet: [k[3], k[4]], hands: [k[5], k[6]].map((h, j) => [h[0] + slip * (j ? 1 : -1), h[1], h[2]]), low: clamp(1 - k[1][1] / 0.6) };
      if (up > 0) P = { hip: mix(P.hip, run.hip, up), tilt: mix(P.tilt, run.tilt, up), yaw: P.yaw * (1 - up), roll: P.roll * (1 - up), feet: P.feet.map((f, j) => mix(f, run.feet[j], up)), hands: P.hands.map((h, j) => mix(h, run.hands[j], up)), low: P.low * (1 - up) };
    }
    P.on = on; return P;
  }
  // Bieg w tempie ruchu: stopa na ziemi cofa się dokładnie tak szybko, jak postać jedzie do przodu, więc nie ślizga się.
  run(dt) {
    const v = this.v, L = clamp(0.62 + 0.3 * v, 0.7, 2.1), go = clamp(v / 0.7); const step = clamp((this.spin ?? 0) / 3) * (1 - go); this.phase += (v * dt) / L + (this.spin ?? 0) * dt * 0.3; const feet = [], hands = [];
    for (const k of [0, 1]) {
      const u = (((this.phase + k * 0.5) % 1) + 1) % 1, side = k ? 1 : -1, q = (u - 0.5) * 2, air = u >= 0.5, x = (air ? -L / 4 + (L / 2) * ease(q) : L / 4 - L * u) * go;
      feet.push([x - 0.03, 0.085 + (air ? Math.sin(q * Math.PI) * ((0.07 + 0.045 * v) * go + 0.06 * step) : 0), side * 0.1, (air ? 0.9 * (1 - q) ** 1.5 - 0.25 * q : 0.55 * clamp((u - 0.32) / 0.18)) * go]);
      const a = -Math.cos(u * Math.PI * 2) * go * clamp(0.3 + v / 5); hands.push([0.12 + 0.27 * a, lerp(0.86, 1.06, clamp(v / 3)) + 0.1 * Math.max(0, a), side * (0.3 - 0.04 * go)]);
    }
    return { hip: [0, 0.885 - 0.012 * v + 0.022 * go * Math.abs(Math.sin(this.phase * Math.PI * 2)), 0], tilt: [0.05 + 0.055 * v, 0.05, 0.05, 0.15 + 0.12 * (1 - clamp(v / 2))], yaw: 0, roll: 0, feet, hands, low: 0 };
  }
}
