// Kamera jazdy dużą hulajnogą, wspólna dla wyścigu i wypożyczonych hulajnóg (src/player/najem.js): z oczu i zza pleców. Bez three.js.
import { J as PJ } from './jazda.js';
const { sin, cos, min, max, abs, exp, atan2, hypot, PI } = Math, clamp = (v, a = 0, b = 1) => min(b, max(a, v)), wrap = (a) => atan2(sin(a), cos(a)), ease = (k) => k * k * (3 - 2 * k);
// Stan kamery między klatkami, świeży na początku jazdy i po każdym przestawieniu hulajnogi.
export const nowaKamera = (J) => ({ a: J.tor, d: 3.6, fov: 62, y: J.y, z: 0, sk: 0, o: null, yaw: J.ang, roll: 0, pit: 0, fo: 72, wys: null });
// Głowa jadącego: przechyla się mniej niż hulajnoga, patrzy tam, dokąd jedzie (a nie tam, gdzie zniosło przód), nurkuje przy hamowaniu i tłumi drgania, które na kierownicy widać w całości.
// q: { J: Jazda, H: Jezdziec, t }; F: siła fazy 0–1.
export function zOczu(q, dt, C, F = 0) {
  const { J, t } = q, v = abs(J.v), k = (n) => 1 - exp(-dt * n), O = q.H.oczy(), lezy = J.lezy ? clamp((PJ.lezy - J.lezyT) / 0.42) : 0, up = ease(lezy);
  const r = [O[0] - J.x, O[1] - J.y, O[2] - J.z]; C.wys = C.wys ? C.wys.map((w, i) => w + (r[i] - w) * k(i === 1 ? 14 : 26)) : r; C.y += (J.y - C.y) * k(J.y > 0.06 ? 40 : 16); C.yE = C.yE === undefined ? J.y : C.yE + (J.y - C.yE) * k(18);
  C.yaw = wrap(C.yaw + wrap(J.ang - J.poslizg * 0.5 + clamp(J.torV * 0.16, -0.22, 0.22) - C.yaw) * k(11)); C.roll += (J.pochyl * 0.5 - C.roll) * k(10); C.pit += (J.nurt * 0.9 - 0.008 * max(0, J.przec) * -1 - C.pit) * k(9); const ped = clamp(v / 12.4, 0, 1.12); C.fo += (64 + 23 * ped ** 1.4 + (J.pali ? 9 : 0) - 5 * clamp(-J.przec / 9) + (F ? 5 * sin(t * 1.3) * F : 0) - C.fo) * k(4);
  const na = J.y > 0.06 || lezy ? 0 : 1, tr = J.trzesie * 0.0024 + J.chybo * 0.005 + (J.pali ? 0.0016 : 0) + na * 0.0011 * ped * ped, st = (f) => tr * sin(t * f), kop = J.podskok * 0.012 * sin(J.podskok * 9), s = J.glebaKier ?? 1, yaw = C.yaw + up * s * 0.5 + st(31), pit = -0.3 + C.pit + kop + st(47) + F * 0.03 * sin(t * 1.1) - 0.1 * up, cy = cos(yaw), sy = sin(yaw);
  const p = [J.x + C.wys[0] + cy * up * 0.5, (C.yE + C.wys[1] - 0.07 * ped * ped) * (1 - up) + 0.3 * up + 0.12 * sin(PI * clamp(lezy)) + st(53), J.z + C.wys[2] + sy * up * 0.5]; return { p, c: [p[0] + cy * cos(pit) * 5, p[1] + sin(pit) * 5, p[2] + sy * cos(pit) * 5], fov: min(100, C.fo), przechyl: -C.roll + F * 0.12 * sin(t * 0.9) - s * up * 1.15 };
}
// Zza pleców; kat: obrót kamery wokół jadącego (najazd przed startem, spojrzenie wstecz).
export function zzaPlecow({ J, t, swiat }, dt, C, F = 0, kat = 0) {
  const k = (n) => 1 - exp(-dt * n), v = abs(J.v);
  C.a = wrap(C.a + wrap(J.tor + J.poslizg * 0.35 - C.a) * k(J.lezy ? 1.2 : 5.5)); C.y += (J.y - C.y) * k(7); const D = 3.35 + v * 0.055 + (J.pali ? 0.35 : 0); let d = 0.8; const a = C.a + kat, cx = cos(a), cz = sin(a); for (; d < D; d += 0.3) if (swiat.hits(J.x - cx * d, J.z - cz * d, 1.7, 0.22, 0.3, 0, 0)) break; d = min(D, d); C.d += (d - C.d) * k(d < C.d ? 16 : 3); C.fov += (61 + v * 1.15 + (J.pali ? 9 : 0) + (F ? 5 * sin(t * 1.3) * F : 0) - C.fov) * k(5); C.z += (-J.pochyl * 0.2 + F * 0.13 * sin(t * 0.9) - C.z) * k(6); C.sk += ((J.kier ?? 0) - C.sk) * k(3);
  const dr = J.chybo * 0.018 + (J.pali ? 0.006 : 0) + J.podskok * 0.012, wst = (f) => dr * sin(t * f), bok = C.sk * 0.35, h = 1.62 + C.d * 0.12, p = [J.x - cx * C.d - cz * bok * 0.4 + wst(43), C.y + h + wst(51), J.z - cz * C.d + cx * bok * 0.4], c = [J.x + cx * 4 - cz * bok, C.y + 1.08, J.z + cz * 4 + cx * bok];
  return { p, c };
}
