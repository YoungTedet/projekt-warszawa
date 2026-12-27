// Telefon w dłoni postaci (src/player/telefon-reka.js): wyjmowanie z kieszeni bez szarpnięć, w zasięgu ręki, przed oczami, a po schowaniu dokładnie ta sama poza co bez telefonu.
import { TelefonReka, WYJMIJ, SCHOWAJ, W_DLONI } from '../src/player/telefon-reka.js';
import { solve, ROW, J, sub } from '../src/people/rig.js';

let bledy = 0; const ok = (n, dobrze, i = '') => { if (!dobrze) bledy++; console.log(`${dobrze ? 'OK  ' : 'BŁĄD'} ${n}${i !== '' ? `: ${i}` : ''}`); }, DT = 1 / 60, m = (v) => Math.hypot(...v);
const at = (d, k, p) => [0, 4, 8].map((r) => d[k * 12 + r] * p[0] + d[k * 12 + r + 1] * p[1] + d[k * 12 + r + 2] * p[2] + d[k * 12 + r + 3]), stopa = (z, x = 0) => ({ p: [x, 0.085, z] });
const POZY = {
  stoi: () => ({ hip: [0, 0.915, 0], pelvis: [0, 0, 0], spine: [0, 0.03, 0], chest: [0, 0.02, 0], headAbs: [0, 0, 0], footL: stopa(-0.09), footR: stopa(0.09), armL: { swing: 0.05, out: 0.12, elbow: 0.25 }, armR: { swing: 0.05, out: 0.12, elbow: 0.25 } }),
  idzie: (t) => { const s = Math.sin(t * 6); return { hip: [0, 0.905, 0], pelvis: [0.06 * s, 0.03, 0], spine: [-0.05 * s, 0.03, 0], chest: [-0.06 * s, 0.02, 0], headAbs: [0, 0, 0], footL: stopa(-0.09, 0.3 * s), footR: stopa(0.09, -0.3 * s), armL: { swing: -0.4 * s, out: 0.12, elbow: 0.3 }, armR: { swing: 0.4 * s, out: 0.12, elbow: 0.3 } }; },
  'jedzie na desce': (t) => ({ hip: [-0.05, 0.86, 0], pelvis: [0.35, 0.2, 0], spine: [0.1, 0.16, 0], chest: [0.2, 0.14, 0], headAbs: [1.1, 0.1, 0], footL: stopa(-0.24), footR: stopa(0.24), armL: { to: [0.2, 1.05, -0.45], pole: [-0.55, -0.75, -0.5], hand: [0.2, 0.3] }, armR: { to: [0.05, 0.95 + 0.02 * Math.sin(t * 3), 0.42], pole: [-0.55, -0.75, 0.5], hand: [0.2, 0.3] } }),
};
for (const [nazwa, poza] of Object.entries(POZY)) {
  const T = new TelefonReka(), d = new Float32Array(ROW * 4); let was = null, v0 = null, vmax = 0, amax = 0, zasieg = 0, lok = 9; const N = Math.round((WYJMIJ + 0.6) / DT), N2 = Math.round((SCHOWAJ + 0.3) / DT);
  for (let i = 0; i < N + N2; i++) {
    T.krok(DT, i < N); const P = T.poza(poza(i * DT)); solve(P, d); const r = at(d, 9, [0, J.wristY, J.shoulderZ]), e = at(d, 7, [0, J.elbowY, J.shoulderZ]);
    if (P.armR.to) zasieg = Math.max(zasieg, m(sub(P.armR.to, r))); { const q = [0, 1, 2].map((k) => d[24 + k] * (e[0] - d[27]) + d[28 + k] * (e[1] - d[31]) + d[32 + k] * (e[2] - d[35])); lok = Math.min(lok, Math.hypot(q[0] / 0.12, q[2] / 0.17)); } // łokieć względem klatki
    if (was) { const v = sub(r, was).map((x) => x / DT); vmax = Math.max(vmax, m(v)); if (v0) amax = Math.max(amax, m(sub(v, v0)) / DT); v0 = v; } was = r;
    if (i === N - 1) { const g = at(d, 3, [0.1, 1.64, 0]), tel = at(d, 9, W_DLONI.p), Z = W_DLONI.M[2], n = [0, 4, 8].map((r) => -(d[108 + r] * Z[0] + d[109 + r] * Z[1] + d[110 + r] * Z[2])), do_ = sub(g, tel), l = m(do_), kat = Math.acos((n[0] * do_[0] + n[1] * do_[1] + n[2] * do_[2]) / l) * 180 / Math.PI; ok(`${nazwa}: telefon przed oczami, ekranem do twarzy`, l > 0.25 && l < 0.6 && kat < 40, `${(l * 100).toFixed(0)} cm od oczu, ekran odchylony o ${kat.toFixed(0)}°`); }
  }
  ok(`${nazwa}: dłoń sięga celu`, zasieg < 0.01, `${(zasieg * 100).toFixed(1)} cm`); ok(`${nazwa}: ruch bez szarpnięć`, vmax < 3.2 && amax < 45, `najwięcej ${vmax.toFixed(2)} m/s i ${amax.toFixed(0)} m/s²`); ok(`${nazwa}: łokieć nie wchodzi w klatkę`, lok > 1, lok.toFixed(2));
  const P = poza(1); ok(`${nazwa}: po schowaniu poza bez zmian`, T.t === 0 && T.poza(P) === P && !T.widac);
}
if (bledy) { console.log(`\nBłędy: ${bledy}`); process.exit(1); } console.log('\nTelefon w dłoni: wszystko w porządku.');
