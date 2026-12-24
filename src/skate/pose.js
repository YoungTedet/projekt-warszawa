// Postawa jeźdźca: jazda, lot, ślizg. Czysta matematyka w układzie jeźdźca regular: +x klatka piersiowa, −z nos deski, y nad ziemią.
// Kąty [skręt ku nosowi, pochylenie w przód, przechył ku ogonowi]. Dłonie: y względem bioder. Źródło faz: docs/referencje-deska.md.
import { clamp, ease } from './flight.js';

const lerp = (a, b, t) => a + (b - a) * t, mix = (a, b, t) => a.map((v, i) => lerp(v, b[i], t));
export const noise = (T, k = 0) => (Math.sin(T * 1.13 + k * 2.1) + 0.6 * Math.sin(T * 2.71 + k * 4.7) + 0.35 * Math.sin(T * 4.37 + k)) / 1.6; // wolny, nieregularny ruch, mniej więcej −1…1

// Lot: [ułamek lotu, dłoń przednia x y z, dłoń tylna x y z, skręt barków, przechył barków, pochylenie tułowia]
const LOW = [0, 0.16, -0.04, -0.34, 0.0, -0.08, 0.36, 0, 0.05, 0], END = [1, 0.27, -0.02, -0.42, 0.04, 0.12, 0.46, 0.04, 0, 0.05];
const ARMS = {
  ollie: [LOW, [0.1, 0.26, 0.14, -0.46, -0.06, 0.38, 0.4, 0.04, 0.22, -0.04], [0.26, 0.3, 0.2, -0.54, -0.14, 0.76, 0.33, -0.12, 0.17, 0.04], [0.48, 0.26, 0.14, -0.52, -0.18, 0.66, 0.44, 0.06, -0.1, 0.16], [0.72, 0.3, 0.08, -0.48, -0.03, 0.4, 0.54, 0.1, -0.08, 0.1], END],
  kick: [LOW, [0.1, 0.34, 0.22, -0.28, -0.18, 0.34, 0.42, -0.1, 0.2, 0.04], [0.26, 0.44, 0.02, -0.3, -0.32, 0.6, 0.4, -0.32, 0.16, 0.16], [0.48, 0.4, 0.1, -0.42, -0.3, 0.74, 0.36, -0.26, 0, 0.18], [0.72, 0.32, 0.04, -0.5, -0.1, 0.44, 0.54, -0.04, -0.08, 0.1], END], // noga kopie w tył i do przodu, więc przednia ręka idzie nisko przed ciało, tylna wysoko za plecy
  heel: [LOW, [0.1, 0.1, 0.36, -0.46, 0.16, 0.18, 0.38, 0.12, 0.16, -0.06], [0.26, -0.14, 0.62, -0.46, 0.36, 0.08, 0.32, 0.34, 0.08, -0.1], [0.48, -0.12, 0.6, -0.48, 0.34, 0.14, 0.38, 0.28, -0.06, 0.02], [0.72, 0.12, 0.3, -0.52, 0.16, 0.2, 0.5, 0.1, -0.08, 0.08], END], // stopa wychodzi przed palce: ręce odwrotnie niż w kickflipie
  shove: [LOW, [0.1, 0.2, 0.1, -0.38, 0.2, 0.16, 0.34, 0.2, 0.14, 0], [0.26, 0.02, 0.12, -0.46, 0.4, 0.2, 0.16, 0.42, 0.06, 0.08], [0.48, 0.06, 0.26, -0.5, 0.3, 0.36, 0.3, 0.28, -0.06, 0.12], [0.72, 0.22, 0.1, -0.5, 0.06, 0.38, 0.5, 0.06, -0.06, 0.08], END], // barki skręcają się przeciw zgarnięciu ogona
  tre: [LOW, [0.1, 0.3, 0.14, -0.26, 0.12, 0.4, 0.4, 0.12, 0.24, 0.06], [0.26, 0.42, -0.06, -0.26, 0.26, 0.68, 0.28, 0.4, 0.22, 0.2], [0.48, 0.34, 0.04, -0.4, 0.12, 0.8, 0.34, 0.32, 0.04, 0.16], [0.72, 0.3, 0.06, -0.52, -0.04, 0.52, 0.52, 0.1, -0.08, 0.1], END],
}; ARMS.varial = ARMS.kick.map((r, i) => mix(r, ARMS.shove[i], 0.5));
const at = (K, f) => { let i = 1; while (i < K.length - 1 && K[i][0] < f) i++; return mix(K[i - 1], K[i], ease(clamp((f - K[i - 1][0]) / (K[i][0] - K[i - 1][0])))); };

// type: rodzaj flipa albo null, f: ułamek lotu, amp: siła wybicia 0…1, spin: obrót ciała (+ w stronę nosa), nollie: lustro nos–ogon.
export function airArms(type, f, amp, spin, nollie, T) {
  let r = mix(LOW, at(ARMS[type] ?? ARMS.ollie, f), lerp(0.5, 1, amp)); const s = clamp(Math.abs(spin)), d = Math.sign(spin), lead = 1 - ease(clamp((f - 0.25) / 0.55));
  if (nollie) r = [r[0], r[4], r[5], -r[6], r[1], r[2], -r[3], -r[7], -r[8], r[9]];
  const live = 0.025 * noise(T * 1.6, 3), hF = [r[1] - d * s * 0.26, r[2] - s * 0.1 * d + live, r[3] * (1 - 0.32 * s)], hB = [r[4] + d * s * 0.3, r[5] + s * 0.04 * d - live, r[6] * (1 - 0.32 * s)];
  return { hF, hB, yaw: r[7] + d * s * (0.3 + 0.55 * lead), roll: r[8], lean: r[9], look: d * s * 0.55 }; // przy obrocie barki wyprzedzają deskę, a ręce idą bliżej ciała
}

// Zwykła jazda: ciężar na przedniej nodze, bark i wzrok w stronę jazdy, ręce luźne, kolana wybierają nierówności.
export function cruise(T, v, toe, dist) {
  const k = clamp(v / 7), w = 0.78 + 0.22 * Math.sin(T * 0.31), n = noise(T, 1), bump = clamp(v / 4) * (0.5 * Math.sin(dist * 5.1) + 0.5 * Math.sin(dist * 2.3 + 1)) * 0.009;
  const c = 0.34 + 0.13 * k + 0.02 * n + Math.abs(toe) * 0.16 + bump * 2;
  return { c, hipZ: 0.035 - 0.115 * w, pelvis: [0.3, 0, 0.09 * w], spine: [0.24, 0, -0.07 * w], chest: [0.3 + 0.04 * n, 0, -0.08 * w], look: [1.42 + 0.05 * n, 0.08, 0],
    hF: [0.14 + 0.03 * n, -0.05 + 0.1 * k + 0.02 * noise(T, 5) + bump * 3, -0.3 - 0.1 * k], hB: [0.17 - 0.03 * n - 0.1 * k, 0.02 + 0.07 * k + 0.02 * noise(T, 8) + bump * 4, 0.27 + 0.13 * k], yawF: 0.52, yawK: 0.12 + 0.03 * n };
}

// Ślizg: nisko na nogach, tułów nad krawędzią. bal: wychylenie z fizyki; ciało stale robi małe poprawki, tym większe, im bliżej utraty równowagi.
export function grindPose(T, bal, tilt, slide, time = 1) {
  const n = noise(T * 1.9, 2), m = noise(T * 2.6, 6), b = bal + 0.24 * n, a = Math.abs(bal), end = clamp(tilt * 3.2, -1, 1); // end: +1 ciężar na ogonie (5-0), −1 na nosie
  const dip = Math.exp(-time * 4) * clamp(time * 9) * 0.3; // po dotknięciu krawędzi nogi najpierw się uginają
  return { c: (slide ? 0.76 : 0.84) + 0.06 * m - 0.12 * a + dip, hipX: -0.085 * b, hipZ: 0.01 + 0.12 * end + 0.025 * m, pelvis: [0.12 + 0.05 * n, 0.05 + 0.1 * b, 0.05 * m], spine: [0.1, 0.16 + 0.2 * b, -0.06 * end], chest: [0.16 - 0.07 * m, 0.06 + 0.16 * b, 0.12 * m - 0.12 * end], look: [1.18, 0.36, 0],
    hF: [0.26 + 0.2 * b, 0.1 + 0.34 * b + 0.05 * m, -0.5 + 0.05 * n], hB: [-0.1 - 0.12 * b, 0.46 - 0.36 * b - 0.05 * n, 0.4 + 0.05 * m], yawF: 0.36 + 0.05 * n, yawK: 0.06 - 0.08 * m, upF: 0.006 * Math.max(0, n), upK: 0.008 * Math.max(0, m) };
}
