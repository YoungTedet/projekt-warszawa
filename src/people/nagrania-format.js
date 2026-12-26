// Zapis klatki nagranego ruchu: 51 liczb całkowitych (0,2 mm albo 0,2 mrad). Wspólne dla scripts/ruch.mjs i gry; bez three.js.
import { euler } from './rig.js';
export const POSE = 51; const K = 5000; // zakres ±6,5
const dot = (u, v) => u[0] * v[0] + u[1] * v[1] + u[2] * v[2], unit = (v) => { const l = Math.hypot(...v) || 1; return v.map((x) => x / l); }, turn = (v) => v.map((x) => Math.atan2(Math.sin(x), Math.cos(x)));
export const angles = (M) => { const a = Math.asin(Math.max(-1, Math.min(1, M[0][1]))), yaw = Math.atan2(-M[0][2], M[0][0]), c = Math.cos(yaw), s = Math.sin(yaw), ca = Math.cos(a), sa = Math.sin(a), Z = [s, 0, c], Y = [-sa * c, ca, sa * s]; return [yaw, -a, Math.atan2(dot(M[1], Z), dot(M[1], Y))]; };
export function packPose(P, out, o) { const l = [...P.hip, ...turn(P.pelvis), ...turn(P.spine), ...turn(P.chest), ...turn(P.headAbs)]; for (const k of ['footL', 'footR']) l.push(...P[k].p, ...angles(P[k].R), ...unit(P[k].pole)); for (const k of ['armL', 'armR']) l.push(...P[k].to, ...unit(P[k].pole), ...angles(P[k].handM)); l.forEach((v, i) => { out[o + i] = Math.round(Math.max(-6.5, Math.min(6.5, v)) * K); }); }
export function readPose(d, o) { const v = (i) => [d[o + i] / K, d[o + i + 1] / K, d[o + i + 2] / K], foot = (i) => ({ p: v(i), R: euler(v(i + 3)), pole: v(i + 6) }), arm = (i) => ({ to: v(i), pole: v(i + 3), handM: euler(v(i + 6)) }); return { hip: v(0), pelvis: v(3), spine: v(6), chest: v(9), headAbs: v(12), footL: foot(15), footR: foot(24), armL: arm(33), armR: arm(42) }; }
// Lustro klatki: lewa strona staje się prawą (z → −z). Dzięki temu telefon nagrany w lewej ręce trafia do prawej, a z jednego nagrania są dwa różne ruchy.
const PARY = [[15, 24], [33, 42]], ZNAK3 = [1, 1, -1], ZNAK_K = [-1, 1, -1]; // miejsca: tylko z; kąty: obrót i przechył
export function odbijPoze(d, o, out) {
  const kop = (z, na, zn) => { for (let i = 0; i < 3; i++) out[na + i] = d[o + z + i] * zn[i]; }; kop(0, 0, ZNAK3); for (const k of [3, 6, 9, 12]) kop(k, k, ZNAK_K);
  for (const [a, b] of PARY) for (const [z, na] of [[a, b], [b, a]]) { kop(z, na, ZNAK3); if (a === 15) { kop(z + 3, na + 3, ZNAK_K); kop(z + 6, na + 6, ZNAK3); } else { kop(z + 3, na + 3, ZNAK3); kop(z + 6, na + 6, ZNAK_K); } } return out;
}
// Klatka między dwiema pozami: kąty idą krótszą drogą, a każda stopa po kolei robi mały krok. Tak osoba stojąca wchodzi w nagranie, które zaczyna się w innym rozkroku, i nic się nie ślizga.
const PELNY = Math.round(Math.PI * 2 * K), KATY = [3, 6, 9, 12, 18, 27, 39, 48], gladko = (u) => { const k = Math.max(0, Math.min(1, u)); return k * k * (3 - 2 * k); };
const krotko = (d) => { d %= PELNY; return d > PELNY / 2 ? d - PELNY : d < -PELNY / 2 ? d + PELNY : d; };
export function krokMiedzy(A, a, B, b, u, out) {
  const e = gladko(u), dl = (i) => Math.hypot(B[b + i] - A[a + i], B[b + i + 2] - A[a + i + 2]) / K, pierwsza = dl(24) > dl(15) ? 24 : 15;
  for (let i = 0; i < POSE; i++) { const s = i >= 15 && i < 24 ? 15 : i >= 24 && i < 33 ? 24 : 0, v = s ? gladko(s === pierwsza ? u * 2 : u * 2 - 1) : e, d = B[b + i] - A[a + i], kat = KATY.some((k) => i >= k && i < k + 3); out[i] = Math.round(A[a + i] + (kat ? krotko(d) : d) * v); if (s && i === s + 1 && dl(s) > 0.02) out[i] += Math.round(Math.sin(Math.PI * v) * Math.min(0.055, 0.02 + dl(s) * 0.15) * K); }
  return out;
}
// Klatka przesunięta i obrócona razem z miejscem, w którym stoi osoba: `p` do przodu i `b` w prawo w metrach, `kat` w lewo w radianach. Służy do nagrań z drogą (`tor` w paczka-spis.js), które ktoś odgrywa, stojąc w stałym miejscu.
const MIEJSCA = [0, 15, 24, 33, 42], WEKTORY = [21, 30, 36, 45], YAW = [3, 12, 18, 27, 39, 48];
export function przesunPoze(d, o, p, b, kat, out) {
  const c = Math.cos(kat), s = Math.sin(kat); for (let i = 0; i < POSE; i++) out[i] = d[o + i];
  for (const i of MIEJSCA) { const x = d[o + i], z = d[o + i + 2]; out[i] = Math.round(x * c + z * s + p * K); out[i + 2] = Math.round(z * c - x * s + b * K); } for (const i of WEKTORY) { const x = d[o + i], z = d[o + i + 2]; out[i] = Math.round(x * c + z * s); out[i + 2] = Math.round(z * c - x * s); }
  for (const i of YAW) out[i] = krotko(d[o + i] + Math.round(kat * K)); return out;
}
