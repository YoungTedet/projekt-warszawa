// Rozluźnione dłonie postaci z warszawa.js: palce lekko zgięte i złączone, kciuk przy dłoni. Silnik zostawia je w chodzie i staniu proste, z kciukiem odstawionym o 50–60°.
// Wołać po każdym A.sample(t, 'walk' | 'idle' | 'pose'), nie po 'cycle' (dłonie na kierownicy) ani po gestach. Dłoń, która coś trzyma, poznaje po zaciśniętym palcu wskazującym i jej nie rusza.
// Następne sample() samo przywraca poprzednie ustawienie palców, więc nic się nie sumuje.
import { Matrix4, Quaternion, Vector3 } from 'three';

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
    const x = poz[h + 'Middle1'].clone().sub(poz[h]).normalize(), y = poz[h + 'Index1'].clone().sub(poz[h + 'Pinky1']); y.addScaledVector(x, -y.dot(x)).normalize(); const z = new Vector3().crossVectors(x, y).multiplyScalar(znak), palce = [];
    for (const [nazwa, odcinki] of Object.entries(LUZ)) {
      let nad = obr[h]; odcinki.forEach(([zgiecie, bokiem], i) => {
        const n = h + nazwa + (i + 1), dalej = poz[h + nazwa + (i + 2)]; if (!kosc[n] || !dalej) return;
        const a = zgiecie * st, b = bokiem * st, cel = new Vector3().addScaledVector(x, Math.cos(a) * Math.cos(b)).addScaledVector(y, Math.cos(a) * Math.sin(b)).addScaledVector(z, Math.sin(a));
        const q = new Quaternion().setFromUnitVectors(dalej.clone().sub(poz[n]).normalize(), cel).multiply(obr[n]); palce.push([kosc[n], nad.clone().invert().multiply(q)]); nad = q;
      });
    }
    dlonie.push({ dlon: kosc[h], palce, znak: palce.find(([b]) => b.name === h + 'Index2') });
  }
  return dlonie;
}
// `waga` 0–1: ile luźnej pozy nałożyć, np. mniej podczas gestu.
export function dlonie(A, waga = 1) {
  if (waga <= 0) return; let D = pamiec.get(A.skeleton); if (!D) pamiec.set(A.skeleton, (D = przygotuj(A.skeleton)));
  for (const { dlon, palce, znak } of D) { if (!znak || znak[0].quaternion.angleTo(znak[1]) > CHWYT) continue; for (const [b, q] of palce) b.quaternion.slerp(q, waga); dlon.updateMatrixWorld(true); }
}
