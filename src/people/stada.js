import * as THREE from 'three';

// Stada przelatujące nad miastem: gawrony z kawkami (najwięcej o złotej godzinie, gdy lecą na nocleg), gołębie, które zataczają nad dachami kilka kół, i wysoki klucz gęsi.
// Prowadzi je jeden niewidoczny przewodnik; każdy ptak powtarza jego tor z własnym opóźnieniem i odstępem, więc stado samo wygina się na zakrętach. Kształt i ruch skrzydeł z birds.js.
const TAU = Math.PI * 2, rnd = Math.random, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), gauss = () => (rnd() + rnd() + rnd() - 1.5) / 1.5;
const POLE = 25, DALEKO = 330; // bok pola mapy wysokości dachów; skąd stado nadlatuje i gdzie znika
const RODZAJE = {
  gawrony: { ile: [38, 70], v: 11.5, h: [30, 46], wzdluz: 34, bok: 15, gora: 5, skala: 1.5, zamach: 3.7, szybuje: 0.35, kracze: true, barwa: [0.8, 1.15] },
  golebie: { ile: [30, 54], v: 14, h: [24, 34], wzdluz: 17, bok: 9, gora: 3.2, skala: 1.15, zamach: 6.8, szybuje: 0.25, kola: [40, 60], barwa: [0.6, 1.3] },
  gesi: { ile: [13, 25], v: 16, h: [105, 135], klucz: true, skala: 3.1, zamach: 3, szybuje: 0, barwa: [2.6, 3.4] },
};

export class Stada {
  // golab, wrona: geometrie z birds.js
  constructor(scene, city, golab, wrona, material) {
    this.city = city; this.leci = false; this.czekaj = 9 + rnd() * 12; this.x = this.y = this.z = 0; this.ile = 0; this.kracze = false; this.o = new THREE.Object3D(); this.col = new THREE.Color();
    const M = 70, mesh = (g) => { g = g.clone(); const f = (g.f = new THREE.InstancedBufferAttribute(new Float32Array(M * 3), 3)); g.setAttribute('iF', f); const m = new THREE.InstancedMesh(g, material, M); m.frustumCulled = false; m.castShadow = false; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.setColorAt(0, this.col.set('#fff')); m.count = 0; scene.add(m); return m; };
    this.golab = mesh(golab); this.wrona = mesh(wrona); this.ptaki = Array.from({ length: M }, () => ({}));
  }
  // Najwyższy dach w promieniu r od (x, z).
  dach(x, z, r) {
    if (!this.mapa) { this.mapa = new Map(); for (const t of Object.values(this.city.tiles)) for (const b of t.buildings) { const R = b.r[0]; for (let i = 0; i < R.length; i += 2) { const k = `${Math.floor(R[i] / 100 / POLE)},${Math.floor(R[i + 1] / 100 / POLE)}`; if (b.y1 / 100 > (this.mapa.get(k) ?? 0)) this.mapa.set(k, b.y1 / 100); } } }
    let h = 0; const n = Math.ceil(r / POLE), i0 = Math.floor(x / POLE), j0 = Math.floor(z / POLE); for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) h = Math.max(h, this.mapa.get(`${i0 + i},${j0 + j}`) ?? 0); return h;
  }
  // Najwyższy dach na drodze przewodnika w pobliżu gracza; dalej stado i tak ginie w mgiełce.
  droga(x, z, a, L, r) { let h = 0; for (let s = -L; s <= L; s += POLE) h = Math.max(h, this.dach(x + Math.cos(a) * s, z + Math.sin(a) * s, r)); return h; }
  // Wypuszcza stado tak, żeby przeszło nad okolicą gracza i nie leciało przez wieżowce.
  lec(C, zloty, jakie = null) {
    const q = rnd(), nazwa = jakie ?? (zloty ? (q < 0.6 ? 'gawrony' : q < 0.9 ? 'golebie' : 'gesi') : q < 0.4 ? 'gawrony' : q < 0.85 ? 'golebie' : 'gesi'), K = RODZAJE[nazwa]; let best = null;
    for (let i = 0; i < 36; i++) { // im dalej od gracza, tym gorzej, ale wieżowiec na drodze jest gorszy
      const a = rnd() * TAU, d = gauss() * 110, u = K.kola ? gauss() * 110 : 0, x = C.x - Math.sin(a) * d + Math.cos(a) * u, z = C.z + Math.cos(a) * d + Math.sin(a) * u, top = K.kola ? Math.max(this.dach(x, z, K.kola[0] + 20), this.droga(x, z, a, 150, 12)) : this.droga(x, z, a, 225, 12), koszt = Math.max(top, 28) + 0.14 * Math.hypot(d, u);
      if (!best || koszt < best.koszt) best = { a, x, z, top, koszt };
    }
    const h = Math.max(K.h[0] + rnd() * (K.h[1] - K.h[0]), best.top + 9); if (h > 88 && !K.klucz) return false; // same wieżowce wokoło: tym razem nic nie leci
    Object.assign(this, { K, nazwa, leci: true, kracze: !!K.kracze, ile: K.ile[0] + Math.floor(rnd() * (K.ile[1] - K.ile[0])), h, h0: h, chce: h, patrz: 0, t: 0, ang: best.a, cel: [best.x, best.z], etap: 0, x: best.x - Math.cos(best.a) * DALEKO, y: h, z: best.z - Math.sin(best.a) * DALEKO, skret: 0, slad: [], R: K.kola ? K.kola[0] + rnd() * (K.kola[1] - K.kola[0]) : 0, strona: rnd() < 0.5 ? 1 : -1, zostalo: K.kola ? 1.6 + rnd() * 1.6 : 0 }); this.slad.push([0, this.x, h, this.z, this.ang, 0]); // od razu jeden punkt, bo pierwsza klatka może mieć dt = 0
    for (let i = 0; i < this.ile; i++) { const b = this.ptaki[i], k = Math.ceil(i / 2) * (i % 2 ? 1 : -1); Object.assign(b, { wz: K.klucz ? Math.abs(k) * 2.5 + 0.4 * rnd() : K.wzdluz * (0.5 + 0.5 * gauss()), bok: K.klucz ? k * 2.1 + 0.3 * rnd() : K.bok * gauss(), gora: K.klucz ? 0.4 * gauss() : K.gora * gauss(), f: rnd() * TAU, q: 0.35 + rnd() * 0.5, tempo: 0.9 + rnd() * 0.2, glide: 0, ton: K.barwa[0] + rnd() * (K.barwa[1] - K.barwa[0]), skala: K.skala * (K.kracze && rnd() < 0.35 ? 0.76 : 0.94 + rnd() * 0.12), x: this.x, y: h, z: this.z, a: this.ang }); }
    return true;
  }
  gdzie(i) { const b = this.ptaki[Math.min(i, this.ile - 1)]; return [b.x, b.y, b.z]; }
  prowadz(dt) {
    const v = this.K.v, [cx, cz] = this.cel, dx = this.x - cx, dz = this.z - cz, D = Math.hypot(dx, dz); let chce = 0;
    if (this.K.kola && this.etap === 0) { const w = Math.atan2(cz + (Math.cos(this.ang) * this.strona) * -this.R - this.z, cx + (Math.sin(this.ang) * this.strona) * this.R - this.x); chce = clamp(Math.atan2(Math.sin(w - this.ang), Math.cos(w - this.ang)) * 0.8, -0.3, 0.3); if (D < this.R * 1.08) this.etap = 1; } // dolot po stycznej
    else if (this.etap === 1) { const styczna = Math.atan2(dz, dx) + this.strona * (Math.PI / 2 + clamp((D - this.R) / this.R, -0.7, 0.7)), e = Math.atan2(Math.sin(styczna - this.ang), Math.cos(styczna - this.ang)); chce = this.strona * (v / this.R) + e * 1.2; this.zostalo -= (v / this.R / TAU) * dt; if (this.zostalo < 0) this.etap = 2; }
    else chce = 0.05 * Math.sin(this.t * 0.35 + this.h0);
    this.skret += (clamp(chce, -0.62, 0.62) - this.skret) * Math.min(1, dt * 1.6); this.ang += this.skret * dt; this.x += Math.cos(this.ang) * v * dt; this.z += Math.sin(this.ang) * v * dt; this.y = this.h + 1.6 * Math.sin(this.t * 0.4);
    if ((this.patrz = (this.patrz ?? 0) - dt) < 0) { this.patrz = 0.4; let top = 0; for (let s = -30; s <= 125; s += POLE) { const k = this.skret * Math.max(0, s) / v * 0.5; top = Math.max(top, this.dach(this.x + Math.cos(this.ang + k) * s, this.z + Math.sin(this.ang + k) * s, 24)); } this.chce = Math.max(this.h0, top + 7); } // nad wyższym domem stado wznosi się z wyprzedzeniem
    this.h += clamp(this.chce - this.h, -1.3 * dt, 3.4 * dt);
    this.slad.push([this.t, this.x, this.y, this.z, this.ang, this.skret]); while (this.slad.length > 2 && this.slad[1][0] < this.t - 9) this.slad.shift();
  }
  // Położenie przewodnika sprzed `s` sekund.
  dawniej(s, out) {
    const L = this.slad, t = this.t - s, v = this.K.v; if (t <= L[0][0]) { const q = L[0], d = (L[0][0] - t) * v; out[0] = q[1] - Math.cos(q[4]) * d; out[1] = q[2]; out[2] = q[3] - Math.sin(q[4]) * d; out[3] = q[4]; out[4] = q[5]; return out; }
    let a = 0, b = L.length - 1; while (b - a > 1) { const m = (a + b) >> 1; if (L[m][0] > t) b = m; else a = m; } const p = L[a], q = L[b], k = clamp((t - p[0]) / Math.max(1e-6, q[0] - p[0])); for (let i = 0; i < 5; i++) out[i] = p[i + 1] + (q[i + 1] - p[i + 1]) * k; return out;
  }
  update(dt, C, night, zloty) {
    if (!this.leci) { this.golab.visible = this.wrona.visible = false; if (night || C.y < -1 || C.y > 120 || (this.czekaj -= dt) > 0) return; this.czekaj = (zloty ? 35 : 45) + rnd() * 60; if (!this.lec(C, zloty)) this.czekaj = 20; return; }
    this.t += dt; if (dt > 0) this.prowadz(dt); const K = this.K, m = this.kracze || K.klucz ? this.wrona : this.golab, F = m.geometry.f, o = this.o, Q = (this.Q ??= []), t = this.t; let daleko = Infinity;
    for (let i = 0; i < this.ile; i++) {
      const b = this.ptaki[i]; this.dawniej(Math.max(0, b.wz) / K.v, Q); const c = Math.cos(Q[3]), s = Math.sin(Q[3]), l = K.klucz ? 0.25 : 1, bok = b.bok * (1 + 0.25 * Math.sin(t * 0.3 + b.f)) + l * 0.9 * Math.sin(t * b.q + b.f), wz = Math.min(0, b.wz) + l * 0.8 * Math.sin(t * b.q * 0.8 + b.f * 2);
      const x = Q[0] - c * wz - s * bok, y = Q[1] + b.gora + l * 0.6 * Math.sin(t * b.q * 1.3 + b.f * 3) - Q[4] * b.bok * 0.3, z = Q[2] - s * wz + c * bok, vy = dt > 0 ? (y - b.y) / dt : 0; b.x = x; b.y = y; b.z = z; daleko = Math.min(daleko, Math.hypot(x - C.x, z - C.z));
      const lot = Math.sin(t * 0.7 * b.tempo + b.f * 2 + (K.kola ? -b.f * 1.6 : 0)) > 1 - 2 * K.szybuje ? 1 : 0; b.glide += (lot - b.glide) * Math.min(1, dt * 5); const zamach = (0.12 + Math.sin(t * TAU * K.zamach * b.tempo + b.f) * (K.klucz ? 0.6 : 0.85)) * (1 - b.glide) + 0.2 * b.glide;
      o.position.set(x, y, z); o.rotation.set(clamp(Q[4] * 1.5, -0.9, 0.9), -Q[3], clamp(vy * 0.08, -0.35, 0.35), 'YXZ'); o.scale.set(b.skala * (K.klucz ? 1.35 : 1), b.skala, b.skala); o.updateMatrix(); m.setMatrixAt(i, o.matrix); m.setColorAt(i, this.col.setScalar(b.ton)); F.setXYZ(i, zamach, 1, 0);
    }
    m.count = this.ile; m.visible = !night; m.instanceMatrix.needsUpdate = F.needsUpdate = m.instanceColor.needsUpdate = true;
    if ((this.t > 14 && daleko > DALEKO) || night || this.t > 150) { this.leci = false; m.visible = false; }
  }
}
