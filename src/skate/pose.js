// Postawa jeźdźca: jazda, lot, ślizg. Czysta matematyka w układzie jeźdźca regular: +x klatka piersiowa, −z nos deski, y nad ziemią.
// Kąty [skręt ku nosowi, pochylenie w przód, przechył ku ogonowi]. Dłonie: y względem bioder. Źródło faz: docs/referencje-deska.md.
import { clamp, ease } from './flight.js';

const lerp = (a, b, t) => a + (b - a) * t, mix = (a, b, t) => a.map((v, i) => lerp(v, b[i], t));
export const noise = (T, k = 0) => (Math.sin(T * 1.13 + k * 2.1) + 0.6 * Math.sin(T * 2.71 + k * 4.7) + 0.35 * Math.sin(T * 4.37 + k)) / 1.6; // wolny, nieregularny ruch, mniej więcej −1…1

// Lot: [ułamek lotu, dłoń przednia x y z, dłoń tylna x y z, skręt barków, przechył barków, pochylenie tułowia]
const LOW = [0, 0.16, -0.04, -0.34, 0.0, -0.08, 0.36, 0, 0.05, 0], END = [1, 0.27, -0.02, -0.42, 0.04, 0.12, 0.46, 0.04, 0, 0.05];
const ARMS = {
  ollie: [LOW, [0.1, 0.26, 0.14, -0.46, 0.02, 0.34, 0.42, 0.04, 0.22, -0.04], [0.26, 0.3, 0.2, -0.54, 0.02, 0.52, 0.5, -0.04, 0.17, 0.04], [0.48, 0.26, 0.14, -0.52, 0.0, 0.5, 0.54, 0.04, -0.1, 0.16], [0.72, 0.3, 0.08, -0.48, 0.04, 0.4, 0.54, 0.1, -0.08, 0.1], END],
  kick: [LOW, [0.1, 0.34, 0.22, -0.28, -0.04, 0.34, 0.44, -0.06, 0.2, 0.04], [0.26, 0.42, 0.08, -0.38, -0.06, 0.46, 0.54, -0.16, 0.12, 0.12], [0.48, 0.36, 0.08, -0.5, -0.04, 0.4, 0.58, -0.12, 0, 0.14], [0.72, 0.32, 0.02, -0.52, 0.0, 0.34, 0.58, -0.04, -0.08, 0.1], END], // noga kopie w tył i do przodu, ręce rozchodzą się na boki na wysokości barków i przy złapaniu deski opadają
  heel: [LOW, [0.1, 0.1, 0.36, -0.46, 0.16, 0.18, 0.38, 0.12, 0.16, -0.06], [0.26, -0.14, 0.62, -0.46, 0.36, 0.08, 0.32, 0.34, 0.08, -0.1], [0.48, -0.12, 0.6, -0.48, 0.34, 0.14, 0.38, 0.28, -0.06, 0.02], [0.72, 0.12, 0.3, -0.52, 0.16, 0.2, 0.5, 0.1, -0.08, 0.08], END], // stopa wychodzi przed palce: ręce odwrotnie niż w kickflipie
  shove: [LOW, [0.1, 0.2, 0.1, -0.38, 0.2, 0.16, 0.34, 0.2, 0.14, 0], [0.26, 0.02, 0.1, -0.46, 0.4, 0.26, 0.16, 0.42, 0.06, 0.08], [0.48, 0.06, 0.2, -0.5, 0.3, 0.44, 0.3, 0.28, -0.06, 0.12], [0.72, 0.22, 0.1, -0.5, 0.06, 0.38, 0.5, 0.06, -0.06, 0.08], END], // barki skręcają się przeciw zgarnięciu ogona
  tre: [LOW, [0.1, 0.32, 0.18, -0.27, 0.02, 0.32, 0.42, 0.04, 0.22, 0.05], [0.26, 0.42, 0.02, -0.32, 0.04, 0.42, 0.52, 0.16, 0.16, 0.16], [0.48, 0.35, 0.07, -0.45, 0.02, 0.42, 0.56, 0.12, 0.02, 0.15], [0.72, 0.31, 0.04, -0.52, 0.0, 0.36, 0.57, 0.04, -0.08, 0.1], END],
}; 
// Pozostałe flipy składają się z kopnięcia i zgarnięcia. Odwrotne zgarnięcie: dłonie zamieniają się wysunięciem, a barki skręcają w drugą stronę.
const other = (l) => l.map((r, i) => (i && i < l.length - 1 ? [r[0], r[4], r[5] * 0.45 + 0.02, r[3], r[1], r[2] * 0.6 + 0.08, r[6], -r[7], -r[8] * 0.5, r[9]] : r)), both = (a, b, k = 0.5) => a.map((r, i) => mix(r, b[i], k));
ARMS.fshove = other(ARMS.shove); ARMS.shove360 = both(ARMS.shove, ARMS.tre, 0.4); ARMS.fshove360 = other(ARMS.shove360);
ARMS.varial = both(ARMS.kick, ARMS.shove); ARMS.hard = both(ARMS.kick, ARMS.fshove, 0.6); ARMS.hard360 = both(ARMS.kick, ARMS.fshove360, 0.7);
ARMS.vheel = both(ARMS.heel, ARMS.fshove); ARMS.inward = both(ARMS.heel, ARMS.shove, 0.6); ARMS.laser = both(ARMS.heel, other(ARMS.tre), 0.6); ARMS.inward360 = both(ARMS.heel, ARMS.tre, 0.6);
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
  const k = clamp(v / 7), tuck = clamp((v - 6) / 5), w = 0.78 + 0.22 * Math.sin(T * 0.31), n = noise(T, 1), bump = clamp(v / 4) * (0.5 * Math.sin(dist * 5.1) + 0.5 * Math.sin(dist * 2.3 + 1)) * 0.009;
  const c = 0.34 + 0.13 * k + 0.2 * tuck + 0.02 * n + Math.abs(toe) * 0.16 + bump * 2;
  return { c, hipZ: 0.035 - 0.115 * w, pelvis: [0.3, 0.1 * tuck, 0.09 * w], spine: [0.24, 0.12 * tuck, -0.07 * w], chest: [0.3 + 0.04 * n, 0.1 * tuck, -0.08 * w], look: [1.42 + 0.05 * n, 0.08, 0],
    hF: [0.14 + 0.03 * n, -0.05 + 0.1 * k + 0.02 * noise(T, 5) + bump * 3, -0.3 - 0.1 * k], hB: [0.17 - 0.03 * n - 0.1 * k, 0.02 + 0.07 * k + 0.02 * noise(T, 8) + bump * 4, 0.27 + 0.13 * k], yawF: 0.52, yawK: 0.12 + 0.03 * n };
}

// Chwyty. at: miejsca na desce [dłoń F (przednia) albo B (tylna), x, y, z krawędzi, kierunek od krawędzi do środka blatu x, z]; hip: biodra nad blatem;
// free: wolna dłoń, y względem bioder; deck: dodatkowe pochylenie deski [nos w górę, skręt, palce w górę]. Która ręka i która krawędź: docs/referencje-deska.md.
export const GRAB = {
  indy: { at: [['B', 0.1, 0, 0.05, -1, 0]], hip: [-0.18, 0.4, 0.05], pelvis: [0.12, 0.66, 0.16], spine: [0.15, 0.48, 0.16], chest: [0.28, 0.36, 0.16], look: [1.2, 0.35, 0], free: [0.05, 0.72, -0.56], deck: [0.12, 0, 0.1] }, // tylna dłoń między kolanami, przednia ręka w górę
  melon: { at: [['F', -0.1, 0, -0.03, 1, 0]], hip: [0.06, 0.34, 0.02], pelvis: [0.45, 0.1, -0.3], spine: [0.4, 0.08, -0.38], chest: [0.35, 0.06, -0.36], look: [1.35, 0.2, 0], free: [-0.1, 0.78, 0.5], deck: [0.16, 0, -0.34] }, // kolana w przód, pięty pod siebie, bok złożony do krawędzi od pięt
  mute: { at: [['F', 0.1, 0, -0.09, -1, 0]], hip: [-0.18, 0.4, 0.08], pelvis: [-0.15, 0.6, -0.1], spine: [-0.25, 0.42, -0.08], chest: [-0.3, 0.3, -0.05], look: [0.95, 0.4, 0], free: [-0.35, 0.5, 0.5], deck: [-0.06, -0.28, 0.06] }, // przednie ramię sięga przed kolano, barki zamknięte, deska skręcona
  stale: { at: [['B', -0.1, 0, 0.09, 1, 0]], hip: [0.07, 0.36, 0.0], pelvis: [-0.4, 0.14, 0.36], spine: [-0.35, 0.1, 0.42], chest: [-0.35, 0.1, 0.36], look: [1.3, 0.25, 0], free: [0.3, 0.55, -0.5], deck: [0.1, 0, -0.28] }, // tylna ręka za nogą, klatka otwarta, przednia ręka przed sobą
  nose: { at: [['F', 0, 0.06, -0.4, 0, 1]], hip: [-0.12, 0.41, -0.04], pelvis: [0.4, 0.44, -0.24], spine: [0.35, 0.32, -0.25], chest: [0.3, 0.22, -0.2], look: [1.45, 0.5, 0], free: [-0.2, 0.7, 0.5], deck: [0.34, 0, 0] }, // nos podciągnięty do dłoni, tylna noga prostsza
  tail: { at: [['B', 0, 0.06, 0.4, 0, -1]], hip: [-0.12, 0.44, 0.02], pelvis: [-0.3, 0.38, 0.24], spine: [-0.3, 0.28, 0.26], chest: [-0.3, 0.2, 0.22], look: [1.1, 0.3, 0], free: [0.18, 0.62, -0.6], deck: [-0.34, 0, 0] }, // ogon podciągnięty, przednia noga wyciągnięta, wzrok do przodu
  double: { at: [['F', 0.1, 0, -0.08, -1, 0], ['B', 0.1, 0, 0.1, -1, 0]], hip: [-0.22, 0.38, 0.02], pelvis: [0.05, 0.75, 0], spine: [0, 0.5, 0], chest: [0, 0.36, 0], look: [0.9, 0.5, 0], free: [0, 0, 0], deck: [0, 0, 0.16] }, // obie dłonie między stopami, najciaśniej złożony
};

// Ślizg. Rodzaj krawędzi i ustawienie deski dają postawę (STANCE), a ruch bierze się z trzech rzeczy: wejścia (prędkość opadania wciska
// kolana), balansu z fizyki (biodra uciekają w jedną stronę, ręce i barki w drugą) i stałych drobnych poprawek, większych przy dużej prędkości.
// [ugięcie, biodra ku ogonowi, skręt miednicy, skręt klatki, pochylenie, przechył ku ogonowi, dłoń przednia, dłoń tylna, stopa przednia z, stopa tylna z]
const STANCE = {
  '5050': [0.66, 0.03, 0.16, 0.26, 0.06, 0, [0.22, 0.24, -0.54], [-0.04, 0.1, 0.4], -0.2, 0.235],
  '50': [0.8, 0.17, 0.24, 0.3, 0.02, 0.2, [0.24, 0.27, -0.52], [-0.08, 0.12, 0.52], -0.2, 0.3], // ciężar na tylnej osi, przednia noga prawie prosta, przednia ręka wysoko
  nosegrind: [0.82, -0.15, 0.3, 0.2, 0.16, -0.12, [0.3, 0.02, -0.5], [0.0, 0.5, 0.48], -0.3, 0.2], // pochylony nad nosem, tylna ręka wysoko
  board: [0.8, 0.0, 0.14, 0.3, 0.16, 0, [0.16, 0.2, -0.58], [-0.04, 0.3, 0.56], -0.235, 0.255], // rura między stopami, stopy szeroko, ręce szeroko
  lipslide: [0.88, 0.02, 0.06, 0.4, 0.12, 0.04, [0.3, 0.06, -0.52], [-0.02, 0.42, 0.52], -0.22, 0.285], // ogon przeszedł nad przeszkodą: siad głębiej, tylna noga dalej, tylna ręka wysoko
  noseslide: [0.78, -0.13, 0.2, 0.3, 0.12, -0.08, [0.24, 0.08, -0.54], [0.0, 0.42, 0.48], -0.3, 0.2],
  tailslide: [0.84, 0.21, 0.24, 0.34, 0.07, 0.13, [0.24, 0.3, -0.52], [-0.04, 0.06, 0.56], -0.21, 0.31], // ciężar nad ogonem, przednia noga prawie prosta
}; STANCE.boardslide = STANCE.board;
const hump = (t, p) => (t <= 0 ? 0 : (t / p) * Math.exp(1 - t / p)); // szybko w górę, wolniej w dół, szczyt 1 w chwili p
// Ślizg po poręczy przy ścianie (rails.js: `wall`): +1 = ściana przed klatką piersiową, −1 = za plecami. Tułów prosto, ręce przy ciele, biodra odsunięte od muru.
function narrow(P, wall) {
  const k = wall > 0 ? 0.2 : 0.7; for (const b of ['pelvis', 'spine', 'chest']) P[b][1] = wall > 0 ? P[b][1] * k - 0.05 : Math.max(0.04, P[b][1]);
  if (wall > 0) { P.hipX = Math.min(P.hipX, -0.02) - 0.1; P.hF[0] = Math.min(P.hF[0], 0) - 0.08; P.hB[0] = Math.min(P.hB[0], -0.04) - 0.08; } else { P.hipX = Math.max(P.hipX, 0.02) + 0.06; P.hF[0] = Math.max(P.hF[0], 0.12); P.hB[0] = Math.max(P.hB[0], 0.12); }
  P.sway *= 0.4; return P;
}
// Noseslide i tailslide przy ścianie: mur jest za nosem albo za ogonem, więc ręka z tej strony idzie do ciała, a biodra nad środek deski.
function tuck(P, id) {
  const k = id === 'noseslide' ? -1 : 1, H = k < 0 ? P.hF : P.hB; for (const b of ['pelvis', 'spine', 'chest']) { P[b][0] *= k < 0 ? 0.45 : 0.8; P[b][1] *= k < 0 ? 0.45 : 0.8; P[b][2] = P[b][2] * 0.4 - k * (k < 0 ? 0.17 : 0.06); }
  H[2] = k * Math.min(0.08, k * H[2]); H[0] += 0.16; P.hipZ -= k * 0.12; P.sway *= 0.4; return P;
}
// id: rodzaj z GRINDS, time: s od wejścia, vin: prędkość opadania przy wejściu, left: s do końca krawędzi, balV: tempo zmiany balansu
export function grindPose(T, { id = '5050', bal = 0, balV = 0, time = 1, vin = 0, v = 4, left = 9, rail = false, kerb = false, dist = 0, wall = 0, tight = false }) {
  const [c0, hz, py, cy, lean, roll, F, K, fz, kz] = STANCE[id] ?? STANCE['5050'], slide = /slide/.test(id), k = (0.85 + 0.3 * Math.abs(clamp(v / 4, 0, 2) - 1)) * (rail ? 1.15 : 1), on = ease(clamp((time - 0.12) / 0.3));
  // Długi ślizg: ciężar bez przerwy wędruje między krawędziami i między nosem a ogonem, a ciało z czasem się podnosi i otwiera w stronę jazdy. Sam szum miał przestoje, w których postać zastygała.
  const s1 = Math.sin(T * 4.3 + 0.9 * Math.sin(T * 1.7)), s2 = Math.sin(T * 3.1 + 1.2 + 0.8 * Math.sin(T * 2.3)), s3 = Math.cos(T * 4.3 + 0.9 * Math.sin(T * 1.7) - 0.5), long = ease(clamp((time - 0.7) / 1.4)) * (1 - ease(clamp((0.9 - left) / 0.6)));
  const n = (0.75 * noise(T * 3.1, 2) + 0.85 * s1) * on * k, m = (0.75 * noise(T * 3.3, 6) + 0.85 * s2) * on * k, q = (0.8 * noise(T * 4.6, 9) + 0.6 * s3) * on * k, b = clamp(bal + 0.22 * balV, -1.2, 1.2) + 0.3 * n, a = Math.min(1, Math.abs(bal)); // wolny ślizg chwieje się bardziej niż średni, a szybki trzęsie; b: dokąd ucieka środek ciężkości
  const hit = hump(time, 0.1) * clamp(vin / 4.2), rise = hump(time - 0.2, 0.14) * clamp(vin / 4.2), pre = ease(clamp((0.5 - left) / 0.22)), go = ease(clamp((0.16 - left) / 0.16)); // wejście, odbicie w górę, przygotowanie do zeskoku i wyprost
  const grain = clamp(v / 4) * (0.006 * Math.sin(dist * 7.3) + 0.004 * Math.sin(dist * 17.1)); // kolana wybierają nierówności krawędzi
  const P = { c: c0 + (kerb ? -0.06 : 0) + 0.13 * m + 0.045 * q + 0.14 * Math.max(0, q * n) - 0.1 * a + 0.4 * hit - 0.1 * rise + (0.14 * pre - 0.42 * go) - 0.07 * long + grain * 6, hipX: -0.13 * b + 0.025 * q, hipZ: 0.01 + hz + 0.06 * n - 0.02 * q,
    pelvis: [py + 0.12 * m, lean + 0.1 * b + 0.16 * hit, 0.05 * m + roll * 0.4], spine: [0.1 + 0.05 * q, lean + 0.22 * b + 0.16 * hit, -0.05 * n + roll * 0.5], chest: [cy + 0.1 * long - 0.16 * m, 0.06 + 0.2 * b - 0.1 * pre, 0.12 * q - 0.1 * n + roll * 0.5], look: [1.18 + 0.06 * m, 0.34 - 0.1 * pre + 0.2 * hit, 0],
    hF: [F[0] + 0.24 * b + 0.04 * q, F[1] + 0.36 * b + 0.09 * m - 0.24 * hit + 0.12 * rise + 0.12 * go, F[2] + 0.06 * n], hB: [K[0] - 0.16 * b, K[1] - 0.38 * b + 0.08 * q - 0.2 * hit + 0.16 * rise + 0.1 * go, K[2] + 0.06 * m], yawF: (slide ? 0.26 : 0.36) + 0.06 * n, yawK: 0.06 - 0.08 * m, fz, kz,
    upF: 0.004 * Math.max(0, n), upK: 0.005 * Math.max(0, m), rollF: 0.05 * n, rollK: 0.05 * q, // kostki: nacisk przechodzi z palców na pięty
    rock: (slide ? (rail ? 0.05 : 0.02) * m : 0.022 * m) , tip: 0.03 * n + 0.05 * b, swing: slide ? 0.07 * q + 0.05 * n : 0.025 * q, sway: 0.05 * n }; // deska: kołysanie nos–ogon, na boki, w poziomie; całe ciało na boki
  return wall ? narrow(P, wall) : tight ? tuck(P, id) : P;
}

// Manual: noga nad kółkami prawie prosta, druga mocno ugięta, tułów w pionie, a równowagę trzymają biodra, kolano i ręce.
// w: przechył z fizyki (+ w stronę podniesionego końca), dw: jego tempo, q: 1 manual, −1 nose manual, t: s od wejścia
export function manualPose(T, w, dw, q, t, v) {
  const k = 0.85 + 0.3 * Math.abs(clamp(v / 4, 0, 2) - 1), n = noise(T * 3.4, 4) * k, m = noise(T * 4.7, 7) * k, b = clamp(w + 0.25 * dw, -1.2, 1.2) + 0.32 * n, f = -b * q, dip = hump(t, 0.13), set = 1 - Math.exp(-t * 7); // wejście: krótkie ugięcie i przerzut ciężaru
  return { c: 0.52 + 0.24 * dip + 0.15 * m + 0.07 * n + 0.14 * Math.abs(b) - 0.04 * set, hipX: 0.045 * m, hipZ: q * (0.165 * set - 0.06 * dip) + 0.12 * f, pelvis: [0.24 + 0.06 * n, 0.09 + 0.05 * m, -0.06 * q], spine: [0.16, 0.05, 0.05 * q + 0.14 * f], chest: [0.26 - 0.16 * n, 0.02 + 0.1 * m, 0.08 * q + 0.24 * f], look: [1.36 + 0.04 * n, 0.16 + (q < 0 ? 0.12 : 0), 0],
    hF: [0.2 + 0.1 * m, (q > 0 ? 0.42 : 0.2) + 0.36 * f + 0.12 * m, (q > 0 ? -0.46 : -0.6) - 0.05 * n], hB: [-0.04 - 0.1 * n, (q > 0 ? 0.3 : 0.48) - 0.36 * f + 0.12 * n, (q > 0 ? 0.76 : 0.5) + 0.05 * m], fz: q > 0 ? -0.17 : -0.31, kz: q > 0 ? 0.315 : 0.19, yawF: 0.34 + 0.05 * n, yawK: 0.08 - 0.06 * m, tip: 0.035 * n, rock: 0.018 * m };
}
