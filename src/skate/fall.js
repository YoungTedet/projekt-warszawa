// Gleba, zbiegnięcie z deski i wstawanie. Czysta matematyka, bez three.js.
// Układ postaci zwróconej w stronę jazdy: +x do przodu, +y góra, +z prawa strona; początek w punkcie, który prowadzi fizyka.
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), ease = (t) => t * t * (3 - 2 * t), lerp = (a, b, t) => a + (b - a) * t;

// Klatki kluczowe: czas, biodra [x, y], pochylenia [miednica, lędźwie, klatka, głowa], stopy [x, y, z, palce w dół] i dłonie [x, y, z], najpierw lewa.
const FRONT = [ // kolana, dłonie, poślizg na brzuchu, klęk, wstawanie
  [0.00, [0.00, 0.86], [0.15, 0.10, 0.10, 0.10], [-0.05, 0.09, -0.14, 0.0], [-0.15, 0.10, 0.14, 0.2], [0.35, 1.10, -0.35], [0.35, 1.15, 0.35]],
  [0.16, [0.15, 0.66], [0.55, 0.15, 0.10, 0.20], [0.05, 0.10, -0.13, 0.1], [-0.35, 0.20, 0.14, 0.7], [0.66, 0.70, -0.25], [0.72, 0.62, 0.25]],
  [0.32, [0.18, 0.37], [1.00, 0.10, 0.00, 0.35], [-0.32, 0.12, -0.14, 1.1], [-0.38, 0.14, 0.15, 1.2], [0.76, 0.10, -0.24], [0.84, 0.09, 0.26]],
  [0.52, [0.20, 0.17], [1.42, -0.05, -0.15, 0.85], [-0.58, 0.22, -0.16, 1.4], [-0.52, 0.36, 0.15, 1.5], [0.92, 0.08, -0.30], [0.98, 0.07, 0.30]],
  [0.85, [0.20, 0.16], [1.46, -0.05, -0.12, 0.95], [-0.61, 0.10, -0.15, 1.5], [-0.60, 0.11, 0.15, 1.5], [0.74, 0.07, -0.32], [0.77, 0.07, 0.32]],
  [1.10, [0.04, 0.43], [1.05, 0.10, 0.05, 0.70], [-0.36, 0.10, -0.14, 1.3], [0.14, 0.09, 0.16, 0.0], [0.55, 0.09, -0.25], [0.46, 0.30, 0.26]],
  [1.36, [0.05, 0.68], [0.70, 0.15, 0.05, 0.40], [-0.10, 0.09, -0.13, 0.2], [0.12, 0.09, 0.15, 0.0], [0.28, 0.60, -0.26], [0.30, 0.62, 0.26]],
  [1.75, [0.00, 0.89], [0.10, 0.06, 0.05, 0.40], [0.00, 0.09, -0.12, 0.0], [0.04, 0.09, 0.12, 0.0], [0.08, 0.86, -0.32], [0.08, 0.86, 0.32]],
];
const BACK = [ // deska wyjeżdża spod nóg: siad, podparcie dłońmi za plecami, wstawanie przez kucki
  [0.00, [0.00, 0.84], [-0.05, 0.10, 0.10, 0.20], [0.10, 0.10, -0.13, -0.2], [0.10, 0.10, 0.13, -0.2], [0.30, 1.15, -0.45], [0.25, 1.10, 0.45]],
  [0.15, [-0.12, 0.60], [-0.28, 0.15, 0.10, 0.25], [0.36, 0.24, -0.14, -0.4], [0.42, 0.30, 0.15, -0.5], [0.06, 1.02, -0.62], [-0.12, 0.90, 0.60]],
  [0.32, [-0.18, 0.20], [-0.48, 0.20, 0.15, 0.20], [0.50, 0.30, -0.15, -0.5], [0.55, 0.42, 0.16, -0.6], [-0.52, 0.14, -0.40], [-0.50, 0.12, 0.42]],
  [0.52, [-0.15, 0.13], [-0.75, 0.22, 0.18, 0.00], [0.54, 0.34, -0.17, -0.5], [0.52, 0.48, 0.18, -0.6], [-0.62, 0.07, -0.44], [-0.60, 0.07, 0.45]],
  [0.85, [-0.12, 0.13], [-0.35, 0.28, 0.18, 0.20], [0.48, 0.09, -0.16, 0.0], [0.40, 0.09, 0.18, 0.0], [-0.44, 0.07, -0.35], [-0.42, 0.07, 0.36]],
  [1.10, [-0.08, 0.21], [0.25, 0.32, 0.18, 0.25], [0.24, 0.09, -0.15, 0.0], [0.18, 0.09, 0.16, 0.0], [0.34, 0.42, -0.22], [-0.34, 0.08, 0.33]],
  [1.36, [0.00, 0.54], [0.75, 0.25, 0.10, 0.30], [0.13, 0.09, -0.14, 0.0], [0.03, 0.09, 0.15, 0.0], [0.36, 0.44, -0.24], [0.33, 0.50, 0.25]],
  FRONT[7],
];
const mix = (a, b, t) => (typeof a === 'number' ? lerp(a, b, t) : a.map((v, i) => lerp(v, b[i], t)));

export class Fall {
  constructor() { this.phase = 0; this.v = 0; this.was = null; }
  start(s) { this.phase = 0.1; this.v = s.fall.v0; this.was = null; }
  // Zwraca pozę: biodra, pochylenia, stopy i dłonie obu stron oraz `on`: ile postać stoi już z powrotem na desce.
  pose(s, dt) {
    const t = s.bailT, F = s.fall, T = F.time, sp = this.was ? Math.hypot(s.x - this.was[0], s.z - this.was[1]) / Math.max(dt, 1e-3) : F.v0; this.was = [s.x, s.z]; this.v += (Math.min(sp, 6) - this.v) * Math.min(1, dt * 10);
    const run = this.run(dt), up = F.kind === 'zbieg' ? 1 : ease(clamp((t - F.walk - 0.13) / 0.2)), on = ease(clamp((t - (T - 0.26)) / 0.26)); let P = run;
    if (up < 1) {
      const K = F.kind === 'tył' ? BACK : FRONT; let i = 1; while (i < K.length - 1 && K[i][0] < t) i++; const q = ease(clamp((t - K[i - 1][0]) / (K[i][0] - K[i - 1][0]))), k = K[i].map((v, j) => mix(K[i - 1][j], v, q)), slip = Math.sin(t * 21) * 0.02 * clamp(this.v / 3);
      const flop = F.side * (F.kind === 'tył' ? 0.32 : 0.16) * clamp(t / 0.2) * (1 - clamp((t - 0.95) / 0.3)); // lekko na bok, żeby każda gleba nie była symetryczna
      P = { hip: [k[1][0], k[1][1] + slip * 0.4, 0], tilt: k[2], yaw: flop, roll: flop * 0.7, feet: [k[3], k[4]], hands: [k[5], k[6]].map((h, j) => [h[0] + slip * (j ? 1 : -1), h[1], h[2]]), low: clamp(1 - k[1][1] / 0.6) };
      if (up > 0) P = { hip: mix(P.hip, run.hip, up), tilt: mix(P.tilt, run.tilt, up), yaw: P.yaw * (1 - up), roll: P.roll * (1 - up), feet: P.feet.map((f, j) => mix(f, run.feet[j], up)), hands: P.hands.map((h, j) => mix(h, run.hands[j], up)), low: P.low * (1 - up) };
    }
    P.on = on; return P;
  }
  // Bieg w tempie ruchu: stopa na ziemi cofa się dokładnie tak szybko, jak postać jedzie do przodu, więc nie ślizga się.
  run(dt) {
    const v = this.v, L = clamp(0.62 + 0.3 * v, 0.7, 2.1), go = clamp(v / 0.7); this.phase += (v * dt) / L; const feet = [], hands = [];
    for (const k of [0, 1]) {
      const u = (((this.phase + k * 0.5) % 1) + 1) % 1, side = k ? 1 : -1, q = (u - 0.5) * 2, air = u >= 0.5, x = (air ? -L / 4 + (L / 2) * ease(q) : L / 4 - L * u) * go;
      feet.push([x - 0.03, 0.085 + (air ? Math.sin(q * Math.PI) * (0.07 + 0.045 * v) * go : 0), side * 0.1, (air ? 0.9 * (1 - q) ** 1.5 - 0.25 * q : 0.55 * clamp((u - 0.32) / 0.18)) * go]);
      const a = -Math.cos(u * Math.PI * 2) * go * clamp(0.3 + v / 5); hands.push([0.12 + 0.27 * a, lerp(0.86, 1.06, clamp(v / 3)) + 0.1 * Math.max(0, a), side * (0.3 - 0.04 * go)]);
    }
    return { hip: [0, 0.885 - 0.012 * v + 0.022 * go * Math.abs(Math.sin(this.phase * Math.PI * 2)), 0], tilt: [0.05 + 0.055 * v, 0.05, 0.05, 0.15 + 0.12 * (1 - clamp(v / 2))], yaw: 0, roll: 0, feet, hands, low: 0 };
  }
}
