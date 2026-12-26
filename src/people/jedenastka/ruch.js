// Nasze ruchy (klipy, gesty, skręt głowy) na szkielecie jedenastki. Shader reszty ludzi czyta kości z tekstury ruchu; tu te same wiersze czyta procesor (`Klatki`) i przenosi na 69 kości postaci (`Ruch`).
// Dzięki temu najnowsze postacie chodzą, rozmawiają, siadają i odskakują dokładnie tak samo jak tłum. Własne klipy z paczki zostają tylko dla roweru.
import { DataUtils, Matrix4, Quaternion, Vector3 } from 'three';
import { BONES, J, ROW } from '../rig.js';

const W = ROW * 4, K = 12, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), gl = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const NOGA = J.hipY - J.ankleY; // długość naszej nogi, od niej zależy skala
const [MIED, KREG, KLAT, GLOWA, RAML, , PRZL, , DLOL, , UDOL, , GOLL, , STOL] = [...Array(16).keys()];

// Poza osoby w naszym szkielecie: 16 macierzy 3×4 jak w teksturze (kolejność liczb: wiersze). To samo, co `bone` i GORA w shaderze.
export class Klatki {
  constructor(tex) { this.tex = tex; this.H = tex.image.height; this.w = tex.image.width * 4; this.A = new Float32Array(BONES * K); this.B = new Float32Array(BONES * K); this.G = new Float32Array(BONES * K); }
  wiersz(row, out) {
    const D = this.tex.image.data, q = Math.floor(row / this.H), y = Math.max(0, row - q * this.H - 0.5), i = Math.min(this.H - 1, Math.floor(y)), f = y - i, a = i * this.w + q * W, b = Math.min(this.H - 1, i + 1) * this.w + q * W, h = DataUtils.fromHalfFloat;
    for (let k = 0; k < W; k++) { const v = h(D[a + k]); out[k] = f > 0.001 ? v + (h(D[b + k]) - v) * f : v; } return out;
  }
  poza(a) {
    const A = this.wiersz(a.rowA, this.A), m = a.mix || 0; if (m > 0.004) { const B = this.wiersz(a.rowB, this.B); for (let i = 0; i < A.length; i++) A[i] += (B[i] - A[i]) * m; }
    const g = a.gest; if (!g || !(g.w > 0.004 || g.stale > 0.004)) return A;
    // Gest: głowa i ręce z innego klipu, liczone względem jego klatki piersiowej i przeniesione na naszą.
    const G = this.wiersz(g.row, this.G), w = g.w * g.w * (3 - 2 * g.w), M = g.maska; if (g.lustro) lustro(G); const c = KLAT * K, C = (r, k) => A[c + r * 4 + k], H = (r, k) => G[c + r * 4 + k], R = [], T = [];
    for (let r = 0; r < 3; r++) { for (let k = 0; k < 3; k++) R[r * 3 + k] = C(r, 0) * H(k, 0) + C(r, 1) * H(k, 1) + C(r, 2) * H(k, 2); T[r] = C(r, 3) - R[r * 3] * H(0, 3) - R[r * 3 + 1] * H(1, 3) - R[r * 3 + 2] * H(2, 3); }
    for (let b = GLOWA; b <= DLOL + 1; b++) {
      const bit = b === GLOWA ? 1 : b % 2 ? 4 : 2, ile = Math.max(M & (bit << 3) ? g.stale : 0, M & bit ? w : 0); if (ile < 0.004) continue; const o = b * K;
      for (let k = 0; k < 4; k++) { const x = G[o + k], y = G[o + 4 + k], z = G[o + 8 + k]; for (let r = 0; r < 3; r++) { const v = R[r * 3] * x + R[r * 3 + 1] * y + R[r * 3 + 2] * z + (k === 3 ? T[r] : 0), j = o + r * 4 + k; A[j] += (v - A[j]) * ile; } }
    }
    return A;
  }
}
// Odbicie lustrzane: kości z drugiej strony i odwrócona oś z.
function lustro(G) {
  for (let b = 4; b < BONES; b += 2) for (let k = 0; k < K; k++) { const i = b * K + k, v = G[i]; G[i] = G[i + K]; G[i + K] = v; }
  for (let b = 0; b < BONES; b++) for (const k of [2, 6, 8, 9, 11]) G[b * K + k] *= -1;
}

// Układ postaci z paczki: +z przód, +y góra, +x lewa strona. Nasz: +x przód, +z prawa. Zamiana to obrót o −90° wokół pionu.
const UKLAD = new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), -Math.PI / 2), M = new Matrix4(), X = new Vector3(), Y = new Vector3(), Z = new Vector3(), U = new Vector3(), V = new Vector3(), S = new Vector3(), L = new Vector3(), D = new Vector3(), T = new Quaternion(), O = new Quaternion(), OS_Y = new Vector3(0, 1, 0), OS_Z = new Vector3(0, 0, 1), D_ = new Quaternion(), IQ = new Quaternion();
const obrotKosci = (A, b, q) => { // ortonormalizacja, bo średnia dwóch macierzy obrotu nie jest obrotem
  const o = b * K; X.set(A[o], A[o + 4], A[o + 8]).normalize(); Y.set(A[o + 1], A[o + 5], A[o + 9]); Y.addScaledVector(X, -Y.dot(X)).normalize(); Z.crossVectors(X, Y); return q.setFromRotationMatrix(M.makeBasis(X, Y, Z));
};
const punkt = (A, b, x, y, z, v) => { const o = b * K; return v.set(A[o] * x + A[o + 1] * y + A[o + 2] * z + A[o + 3], A[o + 4] * x + A[o + 5] * y + A[o + 6] * z + A[o + 7], A[o + 8] * x + A[o + 9] * y + A[o + 10] * z + A[o + 11]); };
const naUklad = (v) => v.set(-v.z, v.y, v.x); // nasz punkt → układ paczki

export class Ruch {
  // `sk` = szkielet z siatki w ułożeniu wyjściowym (ręce lekko odstawione, przedramiona zgięte do przodu).
  constructor(A) {
    const sk = A.skeleton, B = (this.B = {}), R = (this.R = {}), P = (this.P = {}); sk.bones.forEach((b, i) => { M.copy(sk.boneInverses[i]).invert(); B[b.name] = b; P[b.name] = new Vector3().setFromMatrixPosition(M); R[b.name] = new Quaternion().setFromRotationMatrix(M.extractRotation(M.clone())); });
    this.root = A.root; const dl = (a, b) => P[a].distanceTo(P[b]); this.noga = (dl('LeftUpLeg', 'LeftLeg') + dl('LeftLeg', 'LeftFoot')) / NOGA; this.skala = this.noga * A.scale; this.kostka = P.LeftFoot.y; this.srodek = P.LeftUpLeg.clone().add(P.RightUpLeg).multiplyScalar(0.5); this.odBioder = P.Hips.clone().sub(this.srodek); this.szyja = (P.Neck.y - this.kostka) / this.noga + J.ankleY - J.neckY;
    this.q = Object.fromEntries(Object.keys(B).map((n) => [n, new Quaternion()])); this.N = Array.from({ length: BONES }, () => new Quaternion()); this.baza = new Quaternion(); for (let b = B.Hips.parent; b && b !== A.root; b = b.parent) this.baza.premultiply(b.quaternion); this.bazaP = new Matrix4(); B.Hips.parent.updateWorldMatrix(true, false); this.bazaP.copy(A.root.matrixWorld).invert().multiply(B.Hips.parent.matrixWorld).invert(); this.K = A.scale;
    // Obrót z ułożenia w siatce do naszego: kończyny pionowo w dół, zgięcie łokcia do przodu, kciuk do przodu.
    const rama = (kier, bok) => { const y = kier.clone().normalize(), x = bok.clone().addScaledVector(y, -bok.dot(y)).normalize(); return new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(x, y, new Vector3().crossVectors(x, y))); }, do_ = (a, b) => P[b].clone().sub(P[a]), W0 = (this.W = {}), dol = new Vector3(0, -1, 0);
    for (const s of ['Left', 'Right']) {
      const r = do_(s + 'Arm', s + 'ForeArm'), p = do_(s + 'ForeArm', s + 'Hand'), h = do_(s + 'Hand', s + 'HandMiddle1'), os = r.clone().cross(p), kciuk = do_(s + 'HandPinky1', s + 'HandIndex1'), stawia = (a, b) => b.clone().multiply(a.clone().invert());
      W0[s + 'Arm'] = stawia(rama(r, os), rama(dol, new Vector3(-1, 0, 0))); W0[s + 'ForeArm'] = stawia(rama(p, os), rama(dol, new Vector3(-1, 0, 0))); W0[s + 'Hand'] = stawia(rama(h, kciuk), rama(dol, new Vector3(0, 0, 1)));
      // Skręt dłoni względem przedramienia w siatce: połowę oddajemy przedramieniu, żeby nadgarstek się nie zwijał.
      const t = W0[s + 'Hand'].clone().multiply(W0[s + 'ForeArm'].clone().invert()), kat = 2 * Math.atan2(t.y, t.w); (this.skret ??= {})[s] = Math.atan2(Math.sin(kat), Math.cos(kat)); W0[s + 'ForeArm'].premultiply(new Quaternion().setFromAxisAngle(OS_Y, this.skret[s] * 0.5));
      for (const [a, b] of [['UpLeg', 'Leg'], ['Leg', 'Foot']]) W0[s + a] = new Quaternion().setFromUnitVectors(do_(s + a, s + b).normalize(), dol);
    }
    for (const n in W0) W0[n].multiply(R[n]); // gotowy obrót kości, gdy nasza kość jest w położeniu wyjściowym
    this.dl = { ramie: [dl('LeftArm', 'LeftForeArm'), dl('RightArm', 'RightForeArm')], przedramie: [dl('LeftForeArm', 'LeftHand'), dl('RightForeArm', 'RightHand')] };
  }
  // Obrót świata (względem postaci) → lokalny.
  ustaw(n, q) { this.q[n].copy(q); const b = this.B[n], p = b.parent; O.copy(this.q[p.name] ?? this.baza).invert(); b.quaternion.copy(O).multiply(q); }
  // `trzyma` 0–1: na ile prawa dłoń ma trafić dokładnie tam, gdzie u naszej sylwetki, bo coś w niej jest.
  naloz(A, a, trzyma = 0) {
    const { B, R, W: W0, N, q } = this, turn = a.turn ?? 0, nod = a.nod ?? 0, twist = a.twist ?? 0, k = this.noga;
    for (let b = 0; b < BONES; b++) { obrotKosci(A, b, N[b]); if (b === GLOWA) N[b].multiply(T.setFromAxisAngle(OS_Y, turn)).multiply(O.setFromAxisAngle(OS_Z, -nod)); const u = b < 10 ? clamp((b - 0.5) * 0.5 + 0.25, 0, 1) : 0; if (u && twist) N[b].premultiply(T.setFromAxisAngle(OS_Y, twist * u)); N[b].premultiply(UKLAD).multiply(T.copy(UKLAD).invert()); }
    // Biodra: środek między stawami nóg w tym samym miejscu co u nas, w skali nogi.
    punkt(A, MIED, 0, J.hipY, 0, V); naUklad(V); V.set(V.x * k, (V.y - J.ankleY) * k + this.kostka, V.z * k).add(U.copy(this.odBioder).applyQuaternion(N[MIED])); B.Hips.position.copy(V.multiplyScalar(this.K)).applyMatrix4(this.bazaP);
    const kladz = (n, b) => this.ustaw(n, D_.copy(N[b]).multiply(R[n])), pol = (n, a1, b1, t) => this.ustaw(n, D_.slerpQuaternions(N[a1], N[b1], t).multiply(R[n])), wis = (n, b) => this.ustaw(n, D_.copy(N[b]).multiply(W0[n]));
    kladz('Hips', MIED); kladz('Spine', KREG); pol('Spine1', KREG, KLAT, 0.5); kladz('Spine2', KLAT); pol('Neck', KLAT, GLOWA, 0.45); kladz('Head', GLOWA);
    for (const [s, i] of [['Left', 0], ['Right', 1]]) {
      kladz(s + 'Shoulder', KLAT); // obojczyk idzie za klatką, a przy wysoko uniesionym ramieniu unosi się razem z nim
      L.set(0, -1, 0).applyQuaternion(N[RAML + i]); D.set(0, -1, 0).applyQuaternion(N[KLAT]); const up = gl(0.9, 2.4, L.angleTo(D)) * 0.42; if (up > 0.01) { X.crossVectors(D, L).normalize(); this.ustaw(s + 'Shoulder', D_.setFromAxisAngle(X, up).multiply(q[s + 'Shoulder'])); }
      wis(s + 'Arm', RAML + i); wis(s + 'ForeArm', PRZL + i); wis(s + 'Hand', DLOL + i);
      wis(s + 'UpLeg', UDOL + i); wis(s + 'Leg', GOLL + i); kladz(s + 'Foot', STOL + i);
      // Palce stopy zostają na ziemi, gdy pięta idzie w górę.
      L.set(0, 0, 1).applyQuaternion(N[STOL + i]); const pitch = Math.asin(clamp(-L.y, -1, 1)); punkt(A, STOL + i, 0.125, 0, (i ? 1 : -1) * J.hipZ, U); const zgiecie = clamp(pitch, 0, 0.75) * gl(0.09, 0.03, U.y); if (zgiecie > 0.02) { X.set(1, 0, 0).applyQuaternion(N[STOL + i]); this.ustaw(s + 'ToeBase', D_.setFromAxisAngle(X, -zgiecie * 0.85).multiply(N[STOL + i]).multiply(R[s + 'ToeBase'])); } else kladz(s + 'ToeBase', STOL + i);
    }
    this.dlonie(A, trzyma);
  }
  // Uniesiona dłoń (telefon, gest przy twarzy, ręce na biodrach) trafia tam, gdzie u naszej sylwetki, choć ta postać ma inne barki i dłuższe ręce. Opuszczone ręce wiszą swobodnie.
  dlonie(A, trzyma) {
    const { B, q, K: skala } = this, k = this.noga; let gotowe = false;
    for (const [s, i] of [['Left', 0], ['Right', 1]]) {
      punkt(A, DLOL + i, 0, J.wristY, (i ? 1 : -1) * J.shoulderZ, V); const w = Math.max(i ? trzyma : 0, gl(0.92, 1.12, V.y)); if (w < 0.01) continue; if (!gotowe) { this.root.updateMatrixWorld(true); gotowe = true; } const dy = this.szyja * gl(1.0, 1.35, V.y); naUklad(V); V.set(V.x * k, (V.y + dy - J.ankleY) * k + this.kostka, V.z * k);
      const miejsce = (n, v) => { v.setFromMatrixPosition(B[n].matrixWorld).sub(this.root.position).applyQuaternion(IQ.copy(this.root.quaternion).invert()).divideScalar(skala); return v; }; miejsce(s + 'Arm', S); miejsce(s + 'ForeArm', L); miejsce(s + 'Hand', U); V.lerpVectors(U, V, w);
      const l1 = this.dl.ramie[i], l2 = this.dl.przedramie[i]; D.subVectors(V, S); const d = clamp(D.length(), Math.abs(l1 - l2) + 0.02, (l1 + l2) * 0.998); D.normalize(); X.subVectors(L, S); Y.copy(X).addScaledVector(D, -X.dot(D)); if (Y.lengthSq() < 1e-6) continue; Y.normalize();
      const x = (l1 * l1 - l2 * l2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, l1 * l1 - x * x)); Z.copy(S).addScaledVector(D, x).addScaledVector(Y, h); // nowy łokieć
      T.setFromUnitVectors(X.normalize(), Y.subVectors(Z, S).normalize()); this.ustaw(s + 'Arm', D_.copy(T).multiply(q[s + 'Arm'])); V.copy(S).addScaledVector(D, d); T.setFromUnitVectors(X.subVectors(U, L).normalize(), Y.subVectors(V, Z).normalize()); this.ustaw(s + 'ForeArm', D_.copy(T).multiply(q[s + 'ForeArm'])); this.ustaw(s + 'Hand', D_.copy(q[s + 'Hand']));
    }
  }
}
