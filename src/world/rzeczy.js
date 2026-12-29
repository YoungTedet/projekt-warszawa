// Obraz rzeczy, które ruszył gracz (src/player/rzeczy.js): stojąca w mieście kopia znika z puli kafla, a na jej miejscu rysuje się ruchoma, z tą samą siatką, materiałem i barwą.
import * as THREE from 'three';
import { sklejkaMaterial } from './sklejka.js';
import { przykryj } from './grass.js';
import { PLYTA } from '../data/plyty.js';

const ZERO = new THREE.Matrix4().makeScale(0, 0, 0), M = new THREE.Matrix4(), O = new THREE.Object3D(), V = new THREE.Vector3(), Q = new THREE.Quaternion(), X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0), BIEL = new THREE.Color(1, 1, 1);

// Płyta sklejki: faktura na wierzchu i spodzie, na krawędziach jaśniejsze warstwy forniru.
export function plyta() {
  const g = new THREE.BoxGeometry(PLYTA.len, PLYTA.h, PLYTA.w).toNonIndexed(), p = g.attributes.position, n = g.attributes.normal, u = g.attributes.uv, c = new Float32Array(p.count * 3).fill(1);
  for (let i = 0; i < p.count; i++) if (Math.abs(n.getY(i)) > 0.5) u.setXY(i, p.getX(i) / PLYTA.len + 0.5, p.getZ(i) / PLYTA.w + 0.5); else { u.setXY(i, 0.1 + 0.3 * (p.getX(i) + p.getZ(i)), 0.93 + 0.01 * (p.getY(i) > 0)); c.set([1.35, 1.3, 1.2], i * 3); }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3)); return g.translate(0, PLYTA.h / 2, 0);
}

export class RzeczyWidok {
  constructor(scene, world, sky, model) {
    Object.assign(this, { scene, world, sky, model, siatki: new Map(), mam: new Map(), bezWzoru: new Map() });
    const m = (this.deski = new THREE.InstancedMesh(plyta(), sklejkaMaterial(), Math.max(1, model.plyty.length))); m.name = 'drewniane płyty'; m.castShadow = m.receiveShadow = true; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.frustumCulled = false; scene.add(m); for (const r of model.plyty) { this.ustawPlyte(r); m.setColorAt(r.nr, BIEL.clone().multiplyScalar(0.8 + 0.3 * ((r.nr * 0.618) % 1))); } przykryj((x, z, e) => !!model.naPlycie(x, z, e)); // trawa nie przebija przez płyty
  }
  ustawPlyte(r) { const niesiona = r.stan === 'niesie'; O.position.set(r.x, niesiona ? 0.62 : (r.pokaz ?? r.y), r.z); O.rotation.set(0, -r.a, 0); O.scale.setScalar(1); O.updateMatrix(); this.deski.setMatrixAt(r.nr, O.matrix); this.deski.instanceMatrix.needsUpdate = true; r.byla = r.ver; }
  // Kopia stojąca w kaflu: szukana po miejscu, raz, gdy ktoś jej dotknie.
  wzor(r) {
    const ch = this.world.chunks ?? [], [x, z] = r.dom, ok = (o) => { const a = o.instanceMatrix.array; for (let i = 0; i < o.count; i++) if (Math.abs(a[i * 16 + 12] - x) < 0.012 && Math.abs(a[i * 16 + 14] - z) < 0.012) return i; return -1; };
    for (const { o, s } of ch) { if (Math.hypot(s.center.x - x, s.center.z - z) > s.radius + 0.5) continue; const i = ok(o); if (i >= 0) return { o, i }; }
    let w = null; this.scene.traverse((o) => { if (w || !o.isInstancedMesh || !o.parent || o === this.deski || /^(pula|ruszone)/.test(o.name) || o.instanceMatrix.usage === THREE.DynamicDrawUsage) return; const i = ok(o); if (i >= 0) w = { o, i }; }); return w;
  }
  zabierz(r) {
    const w = this.wzor(r); if (!w) { this.bezWzoru.set(r, (this.bezWzoru.get(r) ?? 0) + 1); return null; } const { o, i } = w; o.getMatrixAt(i, M); const skala = M.clone(), barwa = new THREE.Color(1, 1, 1); if (o.instanceColor) o.getColorAt(i, barwa); o.setMatrixAt(i, ZERO); o.instanceMatrix.needsUpdate = true;
    for (const c of this.world.chunks ?? []) if (c.o === o) for (const p of c.at.values()) p.was = NaN; this.world.fill(); this.sky.refresh(); skala.decompose(V, Q, O.scale); const g = o.userData.lod?.near ?? o.geometry, k = `${g.uuid},${o.material.uuid ?? 0},${!!o.instanceColor}`; let m = this.siatki.get(k);
    if (!m) { m = new THREE.InstancedMesh(g, o.material, 48); if (o.instanceColor) m.setColorAt(0, BIEL); m.name = 'ruszone'; m.castShadow = m.receiveShadow = true; m.count = 0; m.frustumCulled = false; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.userData.wolne = []; this.scene.add(m); this.siatki.set(k, m); }
    const nr = m.userData.wolne.pop() ?? (m.count < 48 ? m.count++ : -1); if (nr < 0) return null; if (m.instanceColor) { m.setColorAt(nr, barwa); m.instanceColor.needsUpdate = true; } const q = { m, nr, o, i, skala, sx: O.scale.x }; this.mam.set(r, q); return q;
  }
  oddaj(r) { const q = this.mam.get(r); if (!q) return; q.o.setMatrixAt(q.i, q.skala); q.o.instanceMatrix.needsUpdate = true; for (const c of this.world.chunks ?? []) if (c.o === q.o) for (const p of c.at.values()) p.was = NaN; this.world.fill(); q.m.setMatrixAt(q.nr, ZERO); q.m.instanceMatrix.needsUpdate = true; q.m.userData.wolne.push(q.nr); this.mam.delete(r); this.sky.refresh(); }
  update(dt) {
    let cien = false; for (const r of this.model.plyty) { if (r.stan === 'stoi' && (r.pokaz ?? r.y) > r.y + 1e-3) { r.spada = (r.spada ?? 0) + 9.8 * dt; r.pokaz = Math.max(r.y, r.pokaz - r.spada * dt); if (r.pokaz === r.y) { r.spada = 0; this.model.on('spadła', r); } r.ver++; } else if (r.stan === 'niesie') { r.pokaz = 0.62; r.spada = 0; } else if (r.byla !== r.ver) r.pokaz = r.y; if (r.byla !== r.ver) { this.ustawPlyte(r); cien = true; if (r.stan === 'stoi') przykryj(); } }
    for (const r of [...this.model.hulajnogi, ...this.model.chwytne]) {
      if (r.typ === 'płyta' || r.byla === r.ver || (r.byla === undefined && !r.ver)) continue; if (r.typ === 'hulajnoga' && r.stan === 'stoi' && !r.poza) { this.oddaj(r); r.byla = r.ver; continue; }
      const q = this.mam.get(r) ?? this.zabierz(r); if (!q) { if ((this.bezWzoru.get(r) ?? 0) > 200) r.byla = r.ver; continue; }
      O.position.set(r.x, r.y + (r.stan === 'niesie' ? 0.035 : 0), r.z); O.quaternion.setFromAxisAngle(Y, -r.a); if (r.typ === 'hulajnoga') { const s = r.strona ?? 1; O.quaternion.multiply(Q.setFromAxisAngle(X, s * r.kat)); O.position.y += 0.03 * Math.sin(r.kat); } if (r.stan === 'jedzie') O.scale.setScalar(0); else O.scale.set(q.sx, 1, 1); O.updateMatrix(); q.m.setMatrixAt(q.nr, O.matrix); q.m.instanceMatrix.needsUpdate = true; r.byla = r.ver; cien = true;
    }
    if (cien) this.sky.touch();
  }
}
