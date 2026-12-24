// Szkielet postaci: 16 kości, kinematyka odwrotna i zapis pozy jako macierze 3×4. Czysta matematyka, bez three.js.
// Układ postaci: +x przód, +y góra, +z prawa strona. Ziemia na y = 0.
export const BONE = { pelvis: 0, spine: 1, chest: 2, head: 3, uarmL: 4, uarmR: 5, farmL: 6, farmR: 7, handL: 8, handR: 9, thighL: 10, thighR: 11, shinL: 12, shinR: 13, footL: 14, footR: 15 };
export const BONES = 16, ROW = BONES * 3; // trzy teksele na kość

// Stawy w pozycji wyjściowej (ręce wzdłuż ciała), człowiek wzrostu 1,76 m.
export const J = { hipY: 0.92, hipZ: 0.088, kneeY: 0.495, ankleY: 0.085, spineY: 1.02, chestY: 1.18, neckY: 1.475, shoulderY: 1.415, shoulderZ: 0.172, elbowY: 1.125, wristY: 0.875 };
const L1 = J.hipY - J.kneeY, L2 = J.kneeY - J.ankleY, A1 = J.shoulderY - J.elbowY, A2 = J.elbowY - J.wristY;

export const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], norm = (a) => mul(a, 1 / (Math.hypot(...a) || 1)), mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
// Macierz 3×3 jako kolumny [X, Y, Z].
export const app = (M, v) => [M[0][0] * v[0] + M[1][0] * v[1] + M[2][0] * v[2], M[0][1] * v[0] + M[1][1] * v[1] + M[2][1] * v[2], M[0][2] * v[0] + M[1][2] * v[1] + M[2][2] * v[2]];
const mm = (A, B) => B.map((c) => app(A, c)), I = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
export const rx = (a) => { const c = Math.cos(a), s = Math.sin(a); return [[1, 0, 0], [0, c, s], [0, -s, c]]; };
export const ry = (a) => { const c = Math.cos(a), s = Math.sin(a); return [[c, 0, -s], [0, 1, 0], [s, 0, c]]; };
export const rz = (a) => { const c = Math.cos(a), s = Math.sin(a); return [[c, s, 0], [-s, c, 0], [0, 0, 1]]; };
// yaw: w lewo dodatnio; pitch: pochylenie w przód dodatnio; roll: w prawo dodatnio.
export const euler = ([yaw = 0, pitch = 0, roll = 0] = []) => mm(ry(yaw), mm(rz(-pitch), rx(roll)));

// Dwuczłonowa kończyna: staw pośredni i obie macierze. pole wskazuje, dokąd wygina się staw; front = strona bindu zwrócona w +x.
function limb(a, b, l1, l2, pole, sign) {
  let d = sub(b, a), len = Math.hypot(...d); const max = (l1 + l2) * 0.9995; d = norm(d); len = Math.min(max, Math.max(Math.abs(l1 - l2) + 0.02, len));
  let p = sub(pole, mul(d, dot(pole, d))); if (Math.hypot(...p) < 1e-3) p = Math.abs(d[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0]; p = norm(sub(p, mul(d, dot(p, d))));
  const x = (l1 * l1 - l2 * l2 + len * len) / (2 * len), h = Math.sqrt(Math.max(0, l1 * l1 - x * x)), m = add(add(a, mul(d, x)), mul(p, h)), end = add(a, mul(d, len));
  const Z = cross(mul(p, sign), mul(d, -1)), basis = (from, to) => { const Y = norm(sub(from, to)); return [cross(Y, Z), Y, Z]; };
  return { mid: m, end, R1: basis(a, m), R2: basis(m, end) };
}

// Poza → 16 macierzy. Pola:
//  hip [x,y,z], pelvis/spine/chest/head: [yaw, pitch, roll] (spine i chest dodają się do poprzednich; head bezwzględnie względem klatki)
//  footL/R: { p: kostka, pitch (palce w dół +), yaw, pole }, armL/R: { swing, out, elbow, twist, hand: [zgięcie, obrót] } albo { to: nadgarstek, pole: dokąd łokieć, local (względem klatki), handM: macierz dłoni }
export function solve(P, out, o = 0) {
  const put = (i, R, j, b) => { const t = sub(j, app(R, b)), k = o + i * 12; for (let r = 0; r < 3; r++) { out[k + r * 4] = R[0][r]; out[k + r * 4 + 1] = R[1][r]; out[k + r * 4 + 2] = R[2][r]; out[k + r * 4 + 3] = t[r]; } };
  const hip = P.hip, Rp = euler(P.pelvis), bHip = [0, J.hipY, 0]; put(0, Rp, hip, bHip);
  const Rs = mm(Rp, euler(P.spine)), jS = add(hip, app(Rp, [0, J.spineY - J.hipY, 0])); put(1, Rs, jS, [0, J.spineY, 0]);
  const Rc = mm(Rs, euler(P.chest)), jC = add(jS, app(Rs, [0, J.chestY - J.spineY, 0])); put(2, Rc, jC, [0, J.chestY, 0]);
  const Rh = P.headAbs ? euler(P.headAbs) : mm(Rc, euler(P.head)), jH = add(jC, app(Rc, [0, J.neckY - J.chestY, 0])); put(3, Rh, jH, [0, J.neckY, 0]);
  const joints = { chest: jC, neck: jH, Rc };
  for (const [s, arm, foot, k] of [[-1, P.armL ?? {}, P.footL, 0], [1, P.armR ?? {}, P.footR, 1]]) {
    const sh = add(jC, app(Rc, [arm.fwd ?? 0, J.shoulderY - J.chestY + (arm.up ?? 0), s * J.shoulderZ])), bS = [0, J.shoulderY, s * J.shoulderZ], bE = [0, J.elbowY, s * J.shoulderZ], bW = [0, J.wristY, s * J.shoulderZ];
    let R1, R2, E, W;
    if (arm.to) { const to = arm.local ? add(jC, app(Rc, sub(arm.to, [0, J.chestY, 0]))) : arm.to, q = limb(sh, to, A1, A2, arm.local ? app(Rc, arm.pole ?? [-0.6, -0.8, s * 0.35]) : arm.pole ?? [-0.6, -0.8, s * 0.35], -1); R1 = q.R1; R2 = q.R2; E = q.mid; W = q.end; }
    else { R1 = mm(Rc, mm(rz(arm.swing ?? 0), mm(rx(-s * (arm.out ?? 0.1)), ry(s * (arm.twist ?? 0))))); R2 = mm(R1, rz(arm.elbow ?? 0.2)); E = add(sh, app(R1, [0, -A1, 0])); W = add(E, app(R2, [0, -A2, 0])); }
    const Rhd = arm.handM ?? mm(R2, mm(ry(s * (arm.hand?.[1] ?? 0)), rz(arm.hand?.[0] ?? 0.08)));
    if (arm.handM) { const X = Rhd[0], Y = R2[1], q = sub(X, mul(Y, dot(X, Y))); R2 = mm(R2, ry(Math.atan2(dot(cross(R2[0], q), Y), dot(R2[0], q)) * 0.55)); } // przedramię przejmuje część skrętu dłoni
    put(4 + k, R1, sh, bS); put(6 + k, R2, E, bE); put(8 + k, Rhd, W, bW);
    const hj = add(hip, app(Rp, [0, 0, s * J.hipZ])), yaw = foot.yaw ?? s * -0.12, pole = foot.pole ?? [Math.cos(yaw), 0, -Math.sin(yaw)], q = limb(hj, foot.p, L1, L2, pole, 1);
    put(10 + k, q.R1, hj, [0, J.hipY, s * J.hipZ]); put(12 + k, q.R2, q.mid, [0, J.kneeY, s * J.hipZ]);
    put(14 + k, foot.R ?? mm(ry(yaw), rz(-(foot.pitch ?? 0))), q.end, [0, J.ankleY, s * J.hipZ]);
    joints[k ? 'handR' : 'handL'] = W; joints[k ? 'footR' : 'footL'] = q.end;
  }
  return joints;
}
