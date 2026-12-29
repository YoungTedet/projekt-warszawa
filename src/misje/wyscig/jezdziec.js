// Ktoś na dużej hulajnodze: postać, sprzęt, fryzura „na brokuła”, puszka i e-papieros w jednym. Oskar w wyścigu używa tego samego (z własnym ciałem gracza).
import * as THREE from 'three';
import { BONE } from '../../people/rig.js';
import { DEFS } from '../../people/clips.js';
import { Hulajka, epapieros, fryzura, wPalcach } from './sprzet.js';
import { buchO, jedzie, lezy } from './pozy.js';

const { sin, cos, PI, min, max } = Math, clamp = (v, a = 0, b = 1) => min(b, max(a, v)), ease = (k) => k * k * (3 - 2 * k);
export const OKO = [0.12, 0.1]; // m od stawu szyi: tuż przed kołnierzem, żeby nie było go widać
export class Jezdziec {
  // P: Postac; w: grupa, w której leży siatka; wlosy: kolor brokuła albo null
  constructor(root, P, w, { wlosy = null, epapieros: ep = '#ff5fa8', sprzet = true } = {}) { this.P = P; this.w = w; this.root = root; w.rotation.order = 'YXZ'; if (sprzet) { this.H = new Hulajka(); root.add(this.H.root); } this.v = null; if (wlosy) { this.wlosy = fryzura(wlosy); root.add(this.wlosy); } if (ep) { this.ep = epapieros(ep); this.ep.visible = false; root.add(this.ep); } this.s = { v: 0, pochyl: 0, slizg: 0, buch: 0, hop: 0 }; this.poza = (t) => (this.gleba > 0 ? lezy(t, this.gleba) : jedzie(t, this.s)); this.gleba = 0; this.Q = new THREE.Matrix4(); this.K = new THREE.Matrix4(); this.T = new THREE.Matrix4().makeTranslation(0, 1.635, 0); this.V = new THREE.Vector3(); this.buchT = 0; this.kier = 1; }
  widac(on) { this.w.visible = on; if (this.H) this.H.root.visible = on; if (this.wlosy) this.wlosy.visible = on; if (!on && this.ep) this.ep.visible = false; }
  // j: { x, y, z, ang, tor, v, pochyl, buchT, lezyT? }; dl: ile trwa buch, lez: ile trwa leżenie.
  jazda(dt, j, dl, lez = 1.75) {
    const P = this.P, H = this.H, s = this.s, lezy = (j.lezyT ?? 0) > 0; if (P.co !== this.poza) P.robi(this.poza, 0.2); s.v = j.v; s.pochyl = j.pochyl; s.slizg = Math.atan2(sin(j.ang - j.tor), cos(j.ang - j.tor)); s.skret = clamp(j.skret ?? 0, -0.42, 0.42); s.hop += ((j.y > 0.1 ? 1 : 0) - s.hop) * min(1, dt * 12); const b = j.buchT > 0 ? 1 - j.buchT / dl : 0; s.buch = b > 0 ? clamp(b / 0.25) * clamp((1 - b) / 0.2) : 0; s.wydech = b > 0.75 ? 1 : 0;
    if (lezy) { const t = lez - j.lezyT, k = clamp(t / 0.38), l = this.kier; this.gleba = max(0.01, ease(k)); this.vH = this.vH ?? j.v * 0.75; if (!this.hP) this.hP = { x: j.x, z: j.z, a: j.ang, r: 0 }; const q = this.hP; q.x += cos(j.tor) * this.vH * dt * 0.6; q.z += sin(j.tor) * this.vH * dt * 0.6; this.vH *= Math.exp(-dt * 2.4); q.a += this.vH * dt * 0.7 * l; q.r = l * 1.42 * ease(k); H.staw(q.x, 0.05 * k, q.z, q.a, q.r); P.staw2 = 1; P.x = j.x; P.z = j.z; P.y = 0; P.ang = j.ang; P.krok(dt); P.naScene(this.w); this.w.rotation.order = 'YXZ'; this.w.rotation.x = l * 1.5 * ease(k); this.w.position.y = 0.17 * ease(k) + 0.32 * sin(PI * clamp(t / 0.45)); }
    else { this.gleba = 0; this.vH = undefined; this.hP = null; const zad = clamp(j.zadarcie ?? 0, -0.4, 0.4); H.staw(j.x, j.y, j.z, j.ang, j.pochyl, zad); const [ug, nurt] = j.resor ?? [0, 0]; H.resor(ug, nurt, s.skret); H.krec(j.v * dt); Object.assign(P, { x: j.x, y: j.y, z: j.z, ang: j.ang }); P.krok(dt); P.naScene(this.w); this.w.rotation.order = 'YXZ'; this.w.rotation.x = j.pochyl; this.w.rotation.z = zad + nurt / 1.02; this.w.position.y += ug; }
    const r = this.w.rotation; this.ulozenie = [r.x, r.z, this.w.position.y]; this.reszta(s.buch > 0.3);
  }
  // Oczy jadącego w świecie, po przechyleniu ciała. Zwraca też, jak wysoko są nad hulajnogą.
  oczy() { const q = this.P.szyja(), t = this.P.f.a.tall || 1; return this.V.set((q[0] + OKO[0]) * t, (q[1] + OKO[1]) * t, q[2] * t).applyMatrix4(this.w.matrixWorld).toArray(); }
  // Scena po ruchu stawia ciało Oskara od nowa, prosto (Scena.klatka); to przywraca przechył z jazdy, żeby dłonie zostały na kierownicy.
  popraw() { const u = this.ulozenie, r = this.w.rotation; if (!u) return; r.order = 'YXZ'; r.x = u[0]; r.z = u[1]; this.w.position.y = u[2]; this.w.updateMatrixWorld(); }
  // Fryzura jedzie za kością głowy, e-papieros za dłonią; oba po przechyleniu ciała.
  reszta(pali) {
    const P = this.P, D = P.f.data, o = BONE.head * 12; this.w.updateMatrix(); if (this.wlosy?.visible) { const t = P.f.a.tall || 1; this.K.set(...Array.from(D.subarray(o, o + 12)), 0, 0, 0, 1); this.wlosy.matrix.copy(this.w.matrix).multiply(this.Q.makeScale(t, t, t)).multiply(this.K).multiply(this.T); this.wlosy.matrixWorldNeedsUpdate = true; } if (this.ep) { this.ep.visible = pali && this.w.visible; if (this.ep.visible) { wPalcach(P, this.ep, false); const z = this.s.zOczu && this.s.buch > 0; this.ep.scale.setScalar(z ? 1.35 : 1); if (z) { this.ep.position.y -= 0.036; this.ep.rotation.set(0, 1.9 - P.ang, 0.95, 'YXZ'); } } }
  }
  // Stoi, idzie albo pali poza wyścigiem: ruch ustawia misja, tu tylko obraz.
  stoi(dt) { const P = this.P; P.krok(dt); P.naScene(this.w); this.w.rotation.order = 'YXZ'; this.reszta(!!this.pali && buchO(P.t).k > 0.05 || !!this.trzymaEp); if (this.puszka) { this.puszka.visible = this.w.visible; if (this.w.visible) wPalcach(P, this.puszka, true, -0.6 * (this.pije ?? 0)); } }
}
// Prowadzi hulajnogę obok siebie na piechotę.
export const prowadzi = (faza) => { const P = DEFS.walkM.pose(((faza % 1) + 1) % 1), S = DEFS.scoot.pose(0); return { ...P, armL: { ...S.armR, to: [0.311, 1.213, -0.56], pole: [-0.4, -1, -0.5], handM: S.armL.handM }, armR: { ...S.armR, to: [0.311, 1.213, -0.2] } }; };
