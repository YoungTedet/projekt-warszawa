// Wyposażenie stacji z pobranych modeli (public/modele/metro.dat, robi je scripts/modele/metro.mjs; autorzy w docs/modele.md).
// Wszystkie przedmioty jednej stacji to jedna siatka z tym samym materiałem co ściany. Do czasu pobrania pliku jest niewidoczna.
import * as THREE from 'three';
import { stationMaterial, K } from './metro-mesh.js';
import { onDetail, detailNow } from '../world/gotowe.js';
import { COLS, WALL, BENCHES } from './metro-plan.js';
import { Y } from './metro-frame.js';
import { M1P, SPOTS, TOP } from './swieto-plan.js';

const B = Y.platform, UNDER = Y.gallery - 0.4;
// Miejsca: [model, s, t, y, przód]; przód 't+', 't-', 's+' lub 's-' to kierunek, w który patrzy przedmiot (przy lampach w poprzek świetlówek).
export function centrumPlaces() {
  const out = [], wall = (n, i, k, y) => out.push([n, COLS[i] + 1.2, k < 0 ? -WALL.w : WALL.e, y, k < 0 ? 't+' : 't-']);
  for (const c of COLS) for (const k of [-1, 1]) out.push(['lampa', c + 3, k * 10.4, UNDER - 0.3, 't+']);
  for (const [s, t] of [[14.5, -15], [17, -19], [19, 15], [22, 19], [94, -15.4], [98, -15.4], [94, 16.2], [98, 16.2]]) out.push(['raster', s, t, UNDER, 't+']);
  for (const s of [-62, -56, -50, -44, -38]) out.push(['lampa', s, 8, Y.hall + 2.9, 't+']);
  for (const [s, t, y, k] of BENCHES) out.push(['lawka', s, t, y, k < 0 ? 't+' : 't-']);
  for (const i of [3, 8, 12]) for (const k of [-1, 1]) wall('hydrant', i, k, B + 1.25);
  wall('skrzynki', 6, -1, B + 1.55); wall('skrzynki', 6, 1, B + 1.55); wall('skrzynki', 2, -1, B + 1.55);
  for (const s of [13.5, 31.5, 49.5, 67.5, 85.5]) for (const k of [-1, 1]) { out.push(['kopula', s, k * 9.3, UNDER, 't+']); out.push(['glosnik', s + 9, k * 9.6, UNDER, 't+']); }
  return out;
}
export const m1Places = () => [-42, -22, -2, 18, 38].flatMap((s) => [-1, 1].flatMap((k) => [['kopula', s, k * 4.6, M1P.top, 't+'], ['glosnik', s + 8, k * 4.6, M1P.top, 't+']]));
export const hallPlaces = (F) => SPOTS.filter((q) => q[0] === F).flatMap(([, s, t], i) => (i % 9 === 4 ? [['kopula', s - 1.5, t, TOP - 0.005, 't+']] : i % 7 === 2 ? [['glosnik', s + 1.5, t, TOP - 0.005, 't+']] : []));

let file = null; // jedno pobranie dla wszystkich stacji
const load = () => (file ??= fetch(`${import.meta.env.BASE_URL}modele/metro.dat`).then(async (r) => {
  if (!r.ok) throw new Error(r.status); const b = await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(); return unpackMetro(b);
}));
export function unpackMetro(b) {
  const n = new DataView(b).getUint32(0, true), head = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))), o = 4 + n;
  for (const l of Object.values(head)) for (const h of l) { h.p = new Int16Array(b, o + h.p, h.v * 3); h.n = new Int8Array(b, o + h.n, h.v * 3); h.c = new Uint8Array(b, o + h.c, h.v * 3); h.k = new Uint8Array(b, o + h.k, h.v); h.x = new Uint16Array(b, o + h.x, h.i); }
  return head;
}
export function placesGeometry(head, frame, places, lv) {
  let v = 0, n = 0; for (const [m] of places) { v += head[m][lv].v; n += head[m][lv].i; }
  const p = new Float32Array(v * 3), N = new Float32Array(v * 3), c = new Float32Array(v * 3), e = new Float32Array(v * 4), ix = new Uint32Array(n); let a = 0, j = 0;
  for (const [m, s, t, y, dir] of places) {
    const h = head[m][lv], [px, pz] = frame.P(s, t), f = dir[1] === '+' ? 1 : -1, [fx, fz] = (dir[0] === 't' ? frame.across(s) : frame.along(s)).map((q) => q * f); // przód; oś x przedmiotu = góra × przód
    for (let i = 0; i < h.v; i++, a++) {
      const X = h.p[i * 3] / 1e4, Z = h.p[i * 3 + 2] / 1e4, nx = h.n[i * 3] / 127, nz = h.n[i * 3 + 2] / 127;
      p[a * 3] = px + fz * X + fx * Z; p[a * 3 + 1] = y + h.p[i * 3 + 1] / 1e4; p[a * 3 + 2] = pz - fx * X + fz * Z; N[a * 3] = fz * nx + fx * nz; N[a * 3 + 1] = h.n[i * 3 + 1] / 127; N[a * 3 + 2] = -fx * nx + fz * nz;
      for (let q = 0; q < 3; q++) c[a * 3 + q] = (h.c[i * 3 + q] / 255) ** 2; e[a * 4 + 2] = h.k[i] ? K.glow : K.plain; e[a * 4 + 3] = h.k[i] ? 2 : 0;
    }
    for (let i = 0; i < h.i; i++) ix[j++] = h.x[i] + a - h.v;
  }
  const g = new THREE.BufferGeometry(); for (const [k, d, w] of [['position', p, 3], ['normal', N, 3], ['color', c, 3], ['aTile', e, 4]]) g.setAttribute(k, new THREE.BufferAttribute(d, w)); g.setIndex(new THREE.BufferAttribute(ix, 1)); g.computeBoundingSphere(); return g;
}
export function furnish(frame, places) {
  const o = new THREE.Mesh(new THREE.BufferGeometry(), stationMaterial(frame)); o.frustumCulled = false; let lv = -1; // pusta siatka nic nie rysuje
  load().then((head) => { const set = () => { const k = detailNow() >= 1 ? 1 : 0; if (k === lv) return; lv = k; const old = o.geometry; o.geometry = placesGeometry(head, frame, places, k); o.frustumCulled = true; old.dispose(); }; set(); onDetail(set); }).catch((e) => console.warn('modele metra', e));
  return o;
}
