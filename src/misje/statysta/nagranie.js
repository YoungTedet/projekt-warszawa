// Nagranie jednego ujęcia: kości Oskara, położenie ciała i deski, 30 razy na sekundę. Odtwarza się przed kamerą filmową po jeździe i na premierze.
import * as THREE from 'three';
const CO = 1 / 30, NAJ = 40; // s: odstęp klatek i najdłuższe ujęcie
const A = { p: new THREE.Vector3(), q: new THREE.Quaternion(), s: new THREE.Vector3() }, B = { p: new THREE.Vector3(), q: new THREE.Quaternion(), s: new THREE.Vector3() }, M = new THREE.Matrix4();
const miedzy = (a, b, k, cel) => { M.fromArray(a).decompose(A.p, A.q, A.s); M.fromArray(b).decompose(B.p, B.q, B.s); cel.position.lerpVectors(A.p, B.p, k); cel.quaternion.slerpQuaternions(A.q, B.q, k); cel.scale.copy(A.s); };
export class Nagranie {
  constructor() { this.l = []; this.t = 0; }
  get czas() { return this.l.length ? this.l.at(-1).t : 0; }
  // twarz: { mina: [4 liczby z randka/mina.js], usta: rozwarcie, blisko: czy kamera najeżdża na twarz, p: punkt świata }; kosci: Float32Array z Osoba.data, cialo i deska: Matrix4 świata (deska może być null), film: czas na taśmie aktorów
  klatka(dt, kosci, cialo, deska = null, film = this.t, twarz = null) { this.t += dt; if (this.l.length && this.t - this.l.at(-1).t < CO || this.t > NAJ) return; this.l.push({ t: this.t, k: Float32Array.from(kosci), c: Float32Array.from(cialo.elements), d: deska && Float32Array.from(deska.elements), film, twarz }); }
  // Ucina początek: zostaje od pierwszej klatki, która spełnia warunek na (x, z), z zapasem w sekundach.
  od(warunek, zapas = 0.4) { const i = this.l.findIndex((q) => warunek(q.c[12], q.c[14])); return i < 0 ? 0 : Math.max(0, this.l[i].t - zapas); }
  // Wstawia chwilę `t` do postaci (Osoba) i do grup sceny. Oddaje czas na taśmie aktorów.
  pokaz(t, osoba, cialo, deska = null) {
    const L = this.l; if (!L.length) return 0; let a = 0, b = L.length - 1; while (b - a > 1) { const s = (a + b) >> 1; if (L[s].t <= t) a = s; else b = s; } const p = L[a], n = L[b], k = n.t > p.t ? Math.min(1, Math.max(0, (t - p.t) / (n.t - p.t))) : 0, D = osoba.data; for (let i = 0; i < D.length; i++) D[i] = p.k[i] + (n.k[i] - p.k[i]) * k;
    miedzy(p.c, n.c, k, cialo); if (deska) { deska.visible = !!(p.d && n.d); if (deska.visible) miedzy(p.d, n.d, k, deska); } this.twarz = p.twarz; /* mina i usta z tej chwili */ if (p.twarz) osoba.a.open = p.twarz.usta; osoba.write(); osoba.update(1 / 60); return p.film + (n.film - p.film) * k;
  }
}
