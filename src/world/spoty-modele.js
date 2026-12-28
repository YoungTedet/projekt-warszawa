// Duże przedmioty spotów z pobranych modeli (public/modele/spoty.dat i spoty.ktx2; format, autorzy i licencje: docs/spoty-modele.md).
// Wszystkie modele jednego spotu to jedna siatka z trzema poziomami dokładności; geometria powstaje dopiero, gdy gracz jest w pobliżu.
import * as THREE from 'three';
import { KTX2Loader } from 'three/addons/loaders/KTX2Loader.js';
import { SPOTY, osie } from '../landmarks/spoty.js';

const BLISKO = 26, SREDNIO = 80, DALEKO = 270; // m od środka spotu
// Składa modele spotu w jedną geometrię. `wkop` (y < 0) chowa dół modelu w ziemi: wierzchołki stają na 0, bo ziemia niczego nie zasłania.
export function zloz(H, s, lv) {
  const list = s.parts.filter((p) => p.t === 'model' && H[p.key]), { w } = osie(s), base = s.angle * (Math.PI / 180); let v = 0, n = 0; for (const p of list) { v += H[p.key].lod[lv].v; n += H[p.key].lod[lv].i; } if (!v) return null;
  const P = new Float32Array(v * 3), N = new Float32Array(v * 3), U = new Float32Array(v * 2), I = new Uint32Array(n); let a = 0, j = 0;
  for (const p of list) {
    const m = H[p.key], h = m.lod[lv], [X, Z] = w(p.u, p.v), t = base + (p.rot * Math.PI) / 180, c = Math.cos(t), q = Math.sin(t), k = p.k * m.q, y0 = (s.y ?? 0) + p.y, up = m.max[1] * p.k; // lezy: przewrócony na bok, oś pionowa modelu idzie wzdłuż −z
    for (let i = 0; i < h.v; i++, a++) {
      let x = h.p[i * 3] * k, y = h.p[i * 3 + 1] * k, z = h.p[i * 3 + 2] * k, nx = h.n[i * 3] / 127, ny = h.n[i * 3 + 1] / 127, nz = h.n[i * 3 + 2] / 127; if (p.lezy) { [y, z] = [z + m.max[2] * p.k, -y]; [ny, nz] = [nz, -ny]; }
      P[a * 3] = X + x * c - z * q; P[a * 3 + 1] = Math.max(s.y ?? 0, y0 + y); P[a * 3 + 2] = Z + x * q + z * c; N[a * 3] = nx * c - nz * q; N[a * 3 + 1] = ny; N[a * 3 + 2] = nx * q + nz * c; U[a * 2] = h.u[i * 2] / 65535; U[a * 2 + 1] = h.u[i * 2 + 1] / 65535;
    }
    for (let i = 0; i < h.i; i++) I[j++] = h.x[i] + a - h.v;
  }
  const g = new THREE.BufferGeometry(); for (const [k, d, z] of [['position', P, 3], ['normal', N, 3], ['uv', U, 2]]) g.setAttribute(k, new THREE.BufferAttribute(d, z)); g.setIndex(new THREE.BufferAttribute(I, 1)); g.computeBoundingSphere(); return g;
}
export function rozpakuj(b) {
  const n = new DataView(b).getUint32(0, true), H = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))), o = 4 + n;
  for (const m of Object.values(H)) for (const h of m.lod) { h.p = new Int16Array(b, o + h.p, h.v * 3); h.n = new Int8Array(b, o + h.n, h.v * 3); h.u = new Uint16Array(b, o + h.u, h.v * 2); h.x = new Uint16Array(b, o + h.x, h.i); }
  return H;
}
// Zestawy: klucz modelu należy dokładnie do jednego z nich. Spot z modelami z obu zestawów ma dwie siatki, bo każdy zestaw to osobny atlas.
const ZESTAWY = { spoty: null, spoty40: null };
export const NOWE_MODELE = new Set(['beczka', 'wozek_sklepowy', 'budka', 'kon', 'opony', 'tlumik', 'sztanga', 'konik', 'antena', 'fortepian', 'klawiatura', 'maluch', 'rozek', 'ul', 'zawor', 'dzwon', 'dzwon_belka', 'wanna', 'skarbiec']); // klucze z public/modele/spoty40.dat
const zestaw = (key) => (NOWE_MODELE.has(key) ? 'spoty40' : 'spoty');
async function wczytaj(renderer, nazwa) {
  const base = import.meta.env.BASE_URL, l = new KTX2Loader().setTranscoderPath(`${base}miasto/basis/`).detectSupport(renderer);
  const [b, t] = await Promise.all([fetch(`${base}modele/${nazwa}.dat`).then((r) => { if (!r.ok) throw new Error(r.status); return new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(); }), l.loadAsync(`${base}modele/${nazwa}.ktx2`)]); l.dispose();
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; ZESTAWY[nazwa] = { mat: new THREE.MeshLambertMaterial({ map: t, side: THREE.DoubleSide }), head: rozpakuj(b) };
}

export class SpotyModele {
  constructor(scene, renderer, onChange = () => {}) { this.scene = scene; this.renderer = renderer; this.onChange = onChange; this.stan = {}; this.next = 0; this.spoty = SPOTY.flatMap((s) => [...new Set(s.parts.filter((p) => p.t === 'model').map((p) => zestaw(p.key)))].map((z) => ({ s, z, m: null, lv: -1, g: [] }))); }
  // Co 0,4 s: który spot jest w zasięgu i z jaką dokładnością. Pliki pobierają się dopiero przy pierwszym spocie w zasięgu.
  update(dt, x, y, z, detail = 1) {
    if ((this.next -= dt) > 0) return; this.next = 0.4; let nowe = false;
    for (const q of this.spoty) {
      const d = Math.hypot(q.s.x - x, q.s.z - z, q.s.dol ? (y < -1 ? 0 : 999) : Math.max(0, y - 3)), pop = q.lv >= 0 ? 6 : 0, lv = d > DALEKO * detail + pop ? -1 : d < BLISKO * detail + (q.lv === 0 ? 3 : 0) ? 0 : d < SREDNIO * detail + (q.lv === 1 ? 6 : 0) ? 1 : 2; if (lv < 0) { if (q.m && q.lv >= 0) { q.m.visible = false; q.lv = -1; nowe = true; } continue; }
      const Z = ZESTAWY[q.z]; if (!Z) { this.stan[q.z] ??= wczytaj(this.renderer, q.z).catch((e) => console.warn('modele spotów', q.z, e)); continue; } if (lv === q.lv || nowe) continue; // jeden spot na raz, żeby składanie nie zatrzymało klatki
      const g = (q.g[lv] ??= zloz(Z.head, q.s, lv)); if (!g) continue;
      if (!q.m) { q.m = new THREE.Mesh(g, Z.mat); q.m.name = `modele spotu ${q.s.id}`; q.m.castShadow = q.m.receiveShadow = true; q.m.matrixAutoUpdate = false; if (q.s.dol) q.m.userData.place = 'below'; this.scene.add(q.m); } q.m.geometry = g; q.m.visible = true; q.lv = lv; nowe = true;
    }
    if (nowe) this.onChange();
  }
}
