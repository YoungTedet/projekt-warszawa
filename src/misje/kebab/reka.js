// Ręce Oskara za ladą: siatka i wagi z MakeHuman (CC0), czarne rękawiczki i podwinięte rękawy. Pozę palców miesza się z listy POZY, a łokieć wynika z barku i nadgarstka.
// Osie dłoni: x do palców, y na grzbiet, z w prawo; punkt chwytu leży pod śródręczem. Lewa ręka to lustro prawej.
import * as THREE from 'three';
import { M, material, naPole } from './material.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), lerp = (a, b, k) => a + (b - a) * k, { exp, hypot, sin, cos, PI, min, max } = Math;
// Zgięcia [nasada, środek, koniec] od wskazującego do małego, kciuk [nasada, środek, koniec, naprzeciw], rozstaw i miejsce chwytu w osiach dłoni.
export const POZY = {
  luz: { p: [[0.28, 0.42, 0.22], [0.36, 0.48, 0.26], [0.42, 0.52, 0.28], [0.46, 0.55, 0.3]], k: [0.05, 0.22, 0.2, 0.15], r: 0.05, c: [0.1, -0.05, -0.012] },
  szczypta: { p: [[0.82, 0.55, 0.3], [0.86, 0.6, 0.32], [0.92, 0.66, 0.36], [0.98, 0.7, 0.4]], k: [0.2, 0.3, 0.32, 0.75], r: 0.02, c: [0.1, -0.075, -0.012] },
  butla: { p: [[0.72, 0.98, 0.5], [0.78, 1.02, 0.55], [0.84, 1.04, 0.58], [0.9, 1.04, 0.6]], k: [0.1, 0.35, 0.45, 0.85], r: 0.02, c: [0.082, -0.062, 0.004] },
  noz: { p: [[1.2, 1.45, 0.75], [1.28, 1.5, 0.8], [1.34, 1.5, 0.8], [1.38, 1.45, 0.8]], k: [0.35, 0.5, 0.55, 0.8], r: 0, c: [0.08, -0.034, 0.002] },
  plasko: { p: [[0.1, 0.16, 0.1], [0.12, 0.18, 0.1], [0.14, 0.2, 0.12], [0.16, 0.22, 0.14]], k: [0, 0.12, 0.1, 0.05], r: 0.11, c: [0.1, -0.022, -0.012] },
};
const kopia = (o) => ({ p: o.p.map((l) => [...l]), k: [...o.k], r: o.r, c: [...o.c] });

export class Reka {
  constructor(d, lewa, tex) {
    const s = (this.s = lewa ? -1 : 1), n = d.p.length / 3; this.n = n; this.P0 = new Float32Array(n * 3); this.N0 = new Float32Array(n * 3); for (let i = 0; i < n * 3; i++) { const z = i % 3 === 2 ? s : 1; this.P0[i] = (d.p[i] / 1e4) * z; this.N0[i] = (d.n[i] / 127) * z; } this.K = new Uint8Array(d.k); this.W = new Float32Array(d.w); for (let i = 0; i < n * 4; i += 4) { const q = d.w[i] + d.w[i + 1] + d.w[i + 2] + d.w[i + 3]; for (let j = 0; j < 4; j++) this.W[i + j] /= q; }
    for (let i = 0; i < n; i++) { const a = i * 3, x = this.P0[a], mank = Math.exp(-(((x + 0.049) / 0.006) ** 2)) * 0.0022 + (x > -0.05 ? 0.0007 : 0), gr = x < -0.05 ? 1.06 : 1; for (let k = 0; k < 3; k++) this.P0[a + k] = this.P0[a + k] * (k ? gr : 1) + this.N0[a + k] * mank; }
    this.h = d.kosci.map(([x, y, z]) => V(x, y, z * s)); this.kon = d.czubki.map(([x, y, z]) => V(x, y, z * s)); this.osie = [];
    for (let f = 0; f < 5; f++) for (let j = 0; j < 3; j++) { const b = 2 + f * 3 + j, a = this.h[b], c = j < 2 ? this.h[b + 1] : this.kon[f], kier = c.clone().sub(a).normalize(), g = f ? V(0, 1, 0) : V(-0.1, 0.62, -0.78 * s); this.osie[b] = kier.cross(g).normalize(); }
    const g = new THREE.BufferGeometry(), kol = new Float32Array(n * 3).fill(1), aM = new Float32Array(n * 3), aU = new Float32Array(n * 2), [bu, bv] = naPole('biel', 0.5, 0.5); for (let i = 0; i < n; i++) { aM.set([M.reka, 0.4, 1], i * 3); aU.set([bu, bv], i * 2); }
    const poz = new THREE.BufferAttribute(new Float32Array(n * 3), 3), nor = new THREE.BufferAttribute(new Float32Array(n * 3), 3); poz.setUsage(THREE.DynamicDrawUsage); nor.setUsage(THREE.DynamicDrawUsage); g.setAttribute('position', poz); g.setAttribute('normal', nor); g.setAttribute('color', new THREE.BufferAttribute(kol, 3)); g.setAttribute('aM', new THREE.BufferAttribute(aM, 3)); g.setAttribute('aU', new THREE.BufferAttribute(aU, 2)); g.setAttribute('aL', new THREE.BufferAttribute(this.P0.slice(), 3)); const ix = [...d.i]; if (lewa) for (let i = 0; i < ix.length; i += 3) [ix[i + 1], ix[i + 2]] = [ix[i + 2], ix[i + 1]]; g.setIndex(ix);
    this.w = new THREE.Group(); this.mat = material(tex); this.dlon = new THREE.Mesh(g, this.mat); this.dlon.name = lewa ? 'lewa dłoń' : 'prawa dłoń'; this.dlon.frustumCulled = false; this.w.add(this.dlon); this.poza = kopia(POZY.luz); this.B = this.h.map(() => new THREE.Matrix4()); this.R = new THREE.Matrix4(); this.p = null;
    this.rekaw = [this.tuba(0.115, 0.05, 0.052, 9), this.tuba(0.31, 0.056, 0.07, 7)]; for (const m of this.rekaw) this.w.add(m);
  }
  // Kawałek rękawa bluzy: rura wzdłuż +y z fałdami i ściągaczem na początku.
  tuba(dl, r0, r1, fald) {
    const g = new THREE.CylinderGeometry(1, 1, 1, 30, 26, true), P = g.attributes.position, U = g.attributes.uv, n = P.count, c = new Float32Array(n * 3), aM = new Float32Array(n * 3), aU = new Float32Array(n * 2);
    for (let i = 0; i < n; i++) { const x = P.getX(i), y = P.getY(i) + 0.5, z = P.getZ(i), a = Math.atan2(z, x), sc = fald === 9 && y < 0.16, r = lerp(r0, r1, y) + (sc ? 0.0008 * sin(a * 40) - 0.002 : 0.0042 * sin(y * fald * 6.28 + 1.6 * sin(a * 2 + 1)) * sin(PI * min(1, y * 1.4 + 0.1)) + 0.002 * sin(a * 5 + y * 9)) - (y < 0.03 ? 0.007 : 0); P.setXYZ(i, x * r, y * dl, z * r); const k = sc ? 0.7 : 1; c.set([0.05 * k, 0.055 * k, 0.07 * k], i * 3); aM.set([M.rzecz, 0.5, 0.75 + 0.25 * sin(y * fald * 6.28 + 1.6 * sin(a * 2 + 1))], i * 3); aU.set(naPole('dres', U.getX(i), U.getY(i)), i * 2); }
    g.computeVertexNormals(); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.setAttribute('aM', new THREE.BufferAttribute(aM, 3)); g.setAttribute('aU', new THREE.BufferAttribute(aU, 2)); g.setAttribute('aL', P.clone()); g.deleteAttribute('uv'); const m = new THREE.Mesh(g, this.mat); m.name = 'rękaw'; m.frustumCulled = false; return m;
  }
  // p: punkt chwytu, bark i dol (dokąd ciąży łokieć) w osiach budy, grzbiet: kierunek grzbietu dłoni, przod: kierunek palców albo null (od łokcia), poza: nazwa z POZY.
  ustaw(dt, { p, bark, dol, grzbiet, przod = null, poza = 'luz' }) {
    const Z = POZY[poza], A = this.poza, k = this.p ? 1 - exp(-dt * 20) : 1, mm = (a, b) => a.forEach((_, i) => { a[i] = lerp(a[i], b[i], k); }); Z.p.forEach((l, i) => mm(A.p[i], l)); mm(A.k, Z.k); mm(A.c, Z.c); A.r = lerp(A.r, Z.r, k); this.p = V(...p);
    const L = V(...dol), f = przod ? V(...przod) : this.p.clone().sub(L); if (!przod) f.y *= 0.55; f.normalize(); const g = V(...grzbiet); g.addScaledVector(f, -g.dot(f)).normalize(); const q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(f, g, V().crossVectors(f, g))); this.q = this.q ? this.q.slerp(q, 1 - exp(-dt * 24)) : q;
    const n = V(A.c[0], A.c[1], A.c[2] * this.s).applyQuaternion(this.q).multiplyScalar(-1).add(this.p), R = this.R.compose(n, this.q, V(1, 1, 1)); this.nad = n; const dl = this.h[0].length(), lok = L.sub(n).normalize(), e0 = this.h[0].clone().normalize(), e1 = lok.clone().applyQuaternion(this.q.clone().invert()), zg = new THREE.Quaternion().setFromUnitVectors(e0, e1); this.B[0].copy(R).multiply(new THREE.Matrix4().makeRotationFromQuaternion(zg)); this.B[1].copy(R);
    const T = new THREE.Matrix4(), O = new THREE.Matrix4(); for (let i = 0; i < 5; i++) for (let j = 0; j < 3; j++) { const b = 2 + i * 3 + j, h = this.h[b], kat = i ? A.p[i - 1][j] : A.k[j], M4 = this.B[b].copy(this.B[j ? b - 1 : 1]).multiply(T.makeTranslation(h.x, h.y, h.z)); if (!j) M4.multiply(i ? O.makeRotationY((2.4 - i) * -A.r * this.s * -1) : O.makeRotationX(-A.k[3] * this.s)); M4.multiply(O.makeRotationAxis(this.osie[b], -kat)).multiply(T.makeTranslation(-h.x, -h.y, -h.z)); }
    this.licz(); const E = n.clone().addScaledVector(lok, dl), [a, b] = this.rekaw, y = V(0, 1, 0); a.position.copy(n).addScaledVector(lok, dl - 0.09); a.quaternion.setFromUnitVectors(y, lok); const bk = V(...bark).sub(E); b.scale.set(1, max(0.5, bk.length() / 0.31), 1); b.position.copy(E).addScaledVector(bk.normalize(), -0.02); b.quaternion.setFromUnitVectors(y, bk);
  }
  licz() {
    const { P0, N0, K, W, n } = this, g = this.dlon.geometry, P = g.attributes.position.array, N = g.attributes.normal.array, B = this.B.map((m) => m.elements);
    for (let i = 0; i < n; i++) { const a = i * 3, x = P0[a], y = P0[a + 1], z = P0[a + 2], u = N0[a], v = N0[a + 1], w = N0[a + 2]; let px = 0, py = 0, pz = 0, nx = 0, ny = 0, nz = 0; for (let j = 0; j < 4; j++) { const s = W[i * 4 + j]; if (!s) continue; const e = B[K[i * 4 + j]]; px += s * (e[0] * x + e[4] * y + e[8] * z + e[12]); py += s * (e[1] * x + e[5] * y + e[9] * z + e[13]); pz += s * (e[2] * x + e[6] * y + e[10] * z + e[14]); nx += s * (e[0] * u + e[4] * v + e[8] * w); ny += s * (e[1] * u + e[5] * v + e[9] * w); nz += s * (e[2] * u + e[6] * v + e[10] * w); } P[a] = px; P[a + 1] = py; P[a + 2] = pz; N[a] = nx; N[a + 1] = ny; N[a + 2] = nz; }
    g.attributes.position.needsUpdate = g.attributes.normal.needsUpdate = true;
  }
}
