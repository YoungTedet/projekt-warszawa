import * as THREE from 'three';

// Postać z brył rozpiętych między stawami. Układ lokalny: +x to przód klatki piersiowej, −z to kierunek jazdy.
const UNIT = new THREE.CapsuleGeometry(0.5, 1, 4, 10); // promień skalowany osobno od długości
// Kończyny zwężają się ku końcom: profil mnoży promień w zależności od położenia na kości (−1 początek, 1 koniec).
const bump = (y, at, w) => Math.exp(-(((y - at) / w) ** 2)), shaped = (f, flat = 1) => { const g = UNIT.clone(), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const k = f(p.getY(i)); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k * flat); } g.computeVertexNormals(); return g; };
const THIGH = shaped((y) => 1.02 - 0.2 * y), SHIN = shaped((y) => 0.86 - 0.16 * y + 0.24 * bump(y, -0.35, 0.45)), UPPER = shaped((y) => 1.0 - 0.1 * y + 0.08 * bump(y, -0.6, 0.4)), FORE = shaped((y) => 0.92 - 0.2 * y + 0.12 * bump(y, -0.45, 0.4)), PALM = shaped((y) => 0.95 - 0.1 * y, 0.62);
const v = () => new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
const mat = (c) => new THREE.MeshLambertMaterial({ color: c });

export class Figure {
  constructor({ skin = '#c99775', top = '#8f2f2b', legs = '#2f3a4c', shoes = '#e8e4da', cap = '#1f2a3a' } = {}) {
    this.root = new THREE.Group();
    const M = { skin: mat(skin), top: mat(top), legs: mat(legs), shoes: mat(shoes), cap: mat(cap) }, limb = (m, r, g = UNIT) => { const o = new THREE.Mesh(g, m); o.castShadow = true; o.userData.r = r; this.root.add(o); return o; };
    this.parts = {
      torso: limb(M.top, 0.165), belly: limb(M.top, 0.15), neck: limb(M.skin, 0.05), pelvis: limb(M.legs, 0.145),
      thighF: limb(M.legs, 0.085, THIGH), thighB: limb(M.legs, 0.085, THIGH), shinF: limb(M.legs, 0.066, SHIN), shinB: limb(M.legs, 0.066, SHIN),
      upF: limb(M.top, 0.058, UPPER), upB: limb(M.top, 0.058, UPPER), loF: limb(M.skin, 0.042, FORE), loB: limb(M.skin, 0.042, FORE),
      footF: limb(M.shoes, 0.05), footB: limb(M.shoes, 0.05), handF: limb(M.skin, 0.045, PALM), handB: limb(M.skin, 0.045, PALM),
    };
    this.head = new THREE.Group();
    const skull = new THREE.Mesh(new THREE.SphereGeometry(0.105, 16, 12), M.skin); skull.scale.set(1.02, 1.2, 0.92);
    { const p = skull.geometry.attributes.position; for (let i = 0; i < p.count; i++) { const low = Math.max(0, -p.getY(i) / 0.105); p.setZ(i, p.getZ(i) * (1 - 0.3 * low * low)); p.setX(i, p.getX(i) * (p.getX(i) < 0 ? 1 - 0.45 * low * low : 1)); } skull.geometry.computeVertexNormals(); } // węższa żuchwa
    const hat = new THREE.Mesh(new THREE.SphereGeometry(0.118, 16, 8, 0, Math.PI * 2, 0, Math.PI * 0.5), M.cap); hat.position.y = 0.03;
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.012, 14), M.cap); brim.position.set(0.1, 0.035, 0); brim.scale.z = 0.85;
    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.018, 6, 5), M.skin); nose.position.set(0.108, -0.02, 0);
    this.head.add(skull, hat, brim, nose); this.head.traverse((o) => { o.castShadow = true; }); this.root.add(this.head);
  }
  bone(o, a, b) {
    const d = b.clone().sub(a), L = Math.max(0.01, d.length()), r = o.userData.r;
    o.position.copy(a).addScaledVector(d, 0.5); o.quaternion.setFromUnitVectors(UP, d.divideScalar(L)); o.scale.set(r * 2, (L + r * 2) / 2, r * 2);
  }
  // Staw pośredni kończyny o długościach l1, l2, zgięty w stronę `pole`.
  joint(a, b, l1, l2, pole) {
    const d = b.clone().sub(a), L = Math.min(d.length(), (l1 + l2) * 0.999); d.normalize();
    const x = (l1 * l1 - l2 * l2 + L * L) / (2 * L), h = Math.sqrt(Math.max(0, l1 * l1 - x * x));
    const p = pole.clone().addScaledVector(d, -pole.dot(d)).normalize();
    return a.clone().addScaledVector(d, x).addScaledVector(p, h);
  }
  // pose: hip, chest, look (kąt głowy), footF/B, handF/B – Vector3 w układzie postaci
  pose({ hip, chest, look = 0, footF, footB, handF, handB, kneeF, kneeB }) {
    const P = this.parts, side = v().set(0, 0, 0.09), sh = v().set(0, 0, 0.17), up = chest.clone().sub(hip).normalize(), front = v().set(1, 0, 0);
    this.bone(P.pelvis, hip.clone().sub(side.clone().multiplyScalar(0.7)), hip.clone().add(side.clone().multiplyScalar(0.7)));
    this.bone(P.belly, hip.clone().addScaledVector(up, 0.08), hip.clone().lerp(chest, 0.6));
    this.bone(P.torso, chest.clone().addScaledVector(up, -0.1).sub(sh.clone().multiplyScalar(0.5)), chest.clone().addScaledVector(up, -0.1).add(sh.clone().multiplyScalar(0.5)));
    const neck = chest.clone().addScaledVector(up, 0.12); this.bone(P.neck, chest, neck);
    this.head.position.copy(neck).addScaledVector(up, 0.12); this.head.position.x += 0.02; this.head.rotation.set(0, look, 0);
    const leg = (s, foot, th, shn, ft, pole) => {
      const h = hip.clone().addScaledVector(side, s), ankle = foot.clone().setY(foot.y + 0.09), k = this.joint(h, ankle, 0.43, 0.43, pole ?? front);
      this.bone(P[th], h, k); this.bone(P[shn], k, ankle);
      this.bone(P[ft], foot.clone().add(v().set(-0.07, 0.045, 0)), foot.clone().add(v().set(0.13, 0.035, 0)));
    };
    leg(-1, footF, 'thighF', 'shinF', 'footF', kneeF); leg(1, footB, 'thighB', 'shinB', 'footB', kneeB);
    const arm = (s, hand, u, l, hd) => {
      const a = chest.clone().addScaledVector(sh, s), e = this.joint(a, hand, 0.29, 0.27, v().set(-0.6, -0.8, 0));
      this.bone(P[u], a, e); const w = e.clone().add(hand.clone().sub(e).clampLength(0, 0.27)); this.bone(P[l], e, w); this.bone(P[hd], w, w.clone().add(hand.clone().sub(e).setLength(0.06)));
    };
    arm(-1, handF, 'upF', 'loF', 'handF'); arm(1, handB, 'upB', 'loB', 'handB');
  }
}
