// Oznaczenie trasy na czas wyścigu: strzałki sprayem na ziemi, pachołki po zewnętrznej zakrętów (można je rozrzucić) i tablice ze strzałkami tam, gdzie trzeba skręcić.
import * as THREE from 'three';
import { propMaterial } from '../../world/parts.js';
import { Strzalki, pacholek, tablica } from './sprzet.js';
import { META, ZAKRETY, nastepny, punkt } from './trasa.js';

const { sin, cos, min, max, hypot, PI } = Math;
// Miejsca liczone z trasy; `wolne(x, z, r)` mówi, czy nic tam nie stoi. Bez three.js w środku, więc sprawdza je test.
export function rozstaw(wolne) {
  const pach = [], tab = []; for (const c of ZAKRETY) { const zew = -c.strona; if (c.kat < 20) continue;
    for (let s = c.a - 6; s <= c.b + 6; s += 2.4) { const p = punkt(s), brzeg = zew > 0 ? p.r : p.l, off = min(3.5, brzeg - 0.35); if (off < 1.9) continue; const q = punkt(s, zew * off); if (wolne(q.x, q.z, 0.25)) pach.push([q.x, q.z]); }
    const p0 = punkt(c.a - 4), dalej = [9, 8, 7, 10.5, 6].map((d) => ({ x: p0.x + cos(p0.ang) * (d + 1), z: p0.z + sin(p0.ang) * (d + 1) })), dobre = dalej.find((q) => { let blisko = 9; for (let s = c.a - 8; s < c.b + 14; s++) { const t = punkt(s); blisko = min(blisko, hypot(t.x - q.x, t.z - q.z)); } return blisko > 2.3 && [-0.7, 0, 0.7].every((o) => wolne(q.x - sin(p0.ang) * o, q.z + cos(p0.ang) * o, 0.2)); }); if (dobre) tab.push({ ...dobre, ang: p0.ang, strona: c.strona }); }
  return { pach, tab };
}
export class Oznaczenia {
  constructor(parent, wolne, zdarza) {
    this.zdarza = zdarza; this.strzalki = new Strzalki(parent); const { pach, tab } = rozstaw(wolne); this.p = pach.map(([x, z]) => ({ x0: x, z0: z })); this.m = new THREE.InstancedMesh(pacholek(), propMaterial, max(1, pach.length)); this.m.count = pach.length; this.m.castShadow = this.m.receiveShadow = true; this.m.frustumCulled = false; this.m.name = 'pachołki trasy'; parent.add(this.m); this.O = new THREE.Object3D(); this.O.rotation.order = 'YXZ';
    this.t = tab.map((q) => { const G = tablica(q.strona); G.position.set(q.x, 0, q.z); G.rotation.y = -q.ang - PI / 2; parent.add(G); return G; }); this.zeruj();
  }
  widac(on) { this.strzalki.m.visible = this.m.visible = on; for (const t of this.t) t.visible = on; }
  zeruj() { this.p.forEach((q, i) => { Object.assign(q, { x: q.x0, z: q.z0, y: 0, a: 0, r: 0, v: null }); this.ustaw(i); }); }
  ustaw(i) { const q = this.p[i], O = this.O; O.position.set(q.x, q.y + 0.13 * min(1, q.r), q.z); O.rotation.set(0, q.a, q.r); O.updateMatrix(); this.m.setMatrixAt(i, O.matrix); this.m.instanceMatrix.needsUpdate = true; }
  // j: hulajnoga gracza, m: Oliwier. Trącony pachołek odlatuje i kładzie się na boku.
  krok(dt, s, odOsi, jada) {
    this.strzalki.krok(punkt, nastepny, s, META, odOsi);
    this.p.forEach((q, i) => {
      if (!q.v) { for (const j of jada) { const d = hypot(q.x - j.x, q.z - j.z); if (d > 0.42 || j.v < 1 || (j.y ?? 0) > 0.5) continue; const n = max(d, 0.05), sila = min(6, j.v * 0.55); q.v = [cos(j.tor) * sila + ((q.x - j.x) / n) * 1.6, 1.4 + sila * 0.28, sin(j.tor) * sila + ((q.z - j.z) / n) * 1.6]; q.a = -j.tor; this.zdarza('pacholek', { x: q.x, z_: q.z, moj: j === jada[0] }); break; } if (!q.v) return; }
      const V = q.v; if (V[0] === 0 && V[1] === 0 && V[2] === 0) return; V[1] -= 9.8 * dt; q.x += V[0] * dt; q.y += V[1] * dt; q.z += V[2] * dt; q.r = min(1.5, q.r + dt * 7); if (q.y <= 0) { q.y = 0; V[1] = V[1] < -1.2 ? -V[1] * 0.3 : 0; const k = Math.exp(-dt * 6); V[0] *= k; V[2] *= k; if (hypot(V[0], V[2]) < 0.1 && !V[1]) V[0] = V[2] = 0; } this.ustaw(i);
    });
  }
}
