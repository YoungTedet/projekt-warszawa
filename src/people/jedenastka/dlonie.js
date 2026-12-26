// Rozluźnione dłonie postaci z warszawa.js: palce lekko zgięte i złączone, kciuk przy dłoni. Silnik zostawia je w chodzie i staniu proste, z kciukiem odstawionym o 50–60°.
// Wołać po każdym A.sample(t, 'walk' | 'idle' | 'pose'), nie po 'cycle' (dłonie na kierownicy) ani po gestach. Dłoń, która coś trzyma, poznaje po zaciśniętym palcu wskazującym i jej nie rusza.
// Następne sample() samo przywraca poprzednie ustawienie palców, więc nic się nie sumuje.
import { Matrix4, Quaternion, Vector3 } from 'three';
import { LUZ as LUZNA } from '../palce.js';

// Trzy odcinki każdego palca w stopniach: [zgięcie do wnętrza dłoni, odchylenie w stronę kciuka], licząc od osi dłoni.
const LUZ = {
  Thumb: [[40, 24], [40, 12], [40, 4]],
  Index: [[24, 4], [42, 3], [52, 2]],
  Middle: [[29, -1], [50, -1], [61, -1]],
  Ring: [[31, -6], [53, -6], [64, -5]],
  Pinky: [[34, -11], [57, -10], [69, -9]],
};
const CHWYT = 0.5, st = Math.PI / 180, pamiec = new WeakMap(); // rad: o tyle zaciśnięty palec różni się od luźnego

// Cele liczone raz na postać, z ułożenia szkieletu w siatce.
function przygotuj(sk) {
  const poz = {}, obr = {}, kosc = {}, dlonie = []; sk.bones.forEach((b, i) => { const m = new Matrix4().copy(sk.boneInverses[i]).invert(); kosc[b.name] = b; poz[b.name] = new Vector3().setFromMatrixPosition(m); obr[b.name] = new Quaternion().setFromRotationMatrix(new Matrix4().extractRotation(m)); });
  for (const [bok, znak] of [['Left', 1], ['Right', -1]]) {
    const h = bok + 'Hand'; if (!kosc[h + 'Middle1'] || !kosc[h + 'Pinky1']) continue;
    const x = poz[h + 'Middle1'].clone().sub(poz[h]).normalize(), y = poz[h + 'Index1'].clone().sub(poz[h + 'Pinky1']); y.addScaledVector(x, -y.dot(x)).normalize(); const z = new Vector3().crossVectors(x, y).multiplyScalar(znak), palce = [], poprzek = new Vector3().crossVectors(x, z).normalize();
    Object.entries(LUZ).forEach(([nazwa, odcinki], nr) => {
      let nad = obr[h]; odcinki.forEach(([zgiecie, bokiem], i) => {
        const n = h + nazwa + (i + 1), dalej = poz[h + nazwa + (i + 2)]; if (!kosc[n] || !dalej) return;
        const a = zgiecie * st, b = bokiem * st, cel = new Vector3().addScaledVector(x, Math.cos(a) * Math.cos(b)).addScaledVector(y, Math.cos(a) * Math.sin(b)).addScaledVector(z, Math.sin(a));
        const q = new Quaternion().setFromUnitVectors(dalej.clone().sub(poz[n]).normalize(), cel).multiply(obr[n]); palce.push([kosc[n], nad.clone().invert().multiply(q), (nr ? poprzek : poprzek.clone().addScaledVector(x, -0.8).normalize()).clone().applyQuaternion(nad.clone().invert()), nr, i]); nad = q;
      });
    });
    dlonie.push({ dlon: kosc[h], palce, reka: znak > 0 ? 0 : 6, znak: palce.find(([b]) => b.name === h + 'Index2') });
  }
  return dlonie;
}
// `waga` 0–1: ile luźnej pozy nałożyć, np. mniej podczas gestu.
// `v` = stan z silnika palców (palce.js, `a.palce.v`): o ile zgiąć palce względem luźnej dłoni. Bez niego dłoń jest po prostu luźna.
const ZGIECIE = [1.25, 1.35, 0.7], KCIUK = [0.45, 0.5, 0.5], dod = new Quaternion(), cel = new Quaternion();
export const palceJedenastki = (A, a, waga = 1) => dlonie(A, waga, a.palce?.v);
export function dlonie(A, waga = 1, v = null) {
  if (waga <= 0) return; let D = pamiec.get(A.skeleton); if (!D) pamiec.set(A.skeleton, (D = przygotuj(A.skeleton)));
  for (const { dlon, palce, znak, reka } of D) { if (!znak || znak[0].quaternion.angleTo(znak[1]) > CHWYT) continue; for (const [b, q, os, nr, i] of palce) { cel.copy(q); if (v) cel.premultiply(dod.setFromAxisAngle(os, (v[reka + nr] - LUZNA[nr]) * (nr ? ZGIECIE : KCIUK)[i])); b.quaternion.slerp(cel, waga); } dlon.updateMatrixWorld(true); }
}
