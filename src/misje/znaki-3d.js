import * as THREE from 'three';
import { SVGLoader } from 'three/addons/loaders/SVGLoader.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { BARWY_ZADAN, ZNAK_DESKI, ZNAK_KAMERY, ZNAK_MISJI, ZNAK_SKEJT } from '../ui/minimap.js';
import { ZN, jestZadaniem, pietra, wielkosc } from './znaki-3d-uklad.js';
// Znaki zadań w świecie gry: gruba pinezka z tym samym rysunkiem i barwą co w Mapach unosi się nad miejscem startu. Miejsca i warunek zniknięcia (`znika`) bierze z listy Map (telefon.mapa.miejsca), więc nowe zadanie dostaje znak samo.
// Znak za drzewem albo ścianą prześwituje blado (`duch`: ta sama siatka rysowana tylko tam, gdzie coś ją zasłania). Dwie siatki z instancjami na rodzaj zadania.
const ZNAK = { q: ZNAK_MISJI, f: ZNAK_KAMERY, b: ZNAK_DESKI, s: ZNAK_SKEJT }, BARWA = { q: BARWY_ZADAN['?'], f: BARWY_ZADAN.film, b: BARWY_ZADAN.deska, s: BARWY_ZADAN.skejt }, MAX = 64, { PI, sin, cos, hypot, atan2 } = Math;

// Rysunek z pola ±8 jako bryła: r = promień pinezki, z0…z1 = grubość. Boki są ciemniejsze, bo materiał nie zna światła.
function bryla(shapes, z0, z1, barwa, faza = 0.02) {
  const g = new THREE.ExtrudeGeometry(shapes, { depth: z1 - z0 - faza * 2, bevelThickness: faza, bevelSize: faza, bevelOffset: -faza, bevelSegments: 2, curveSegments: 28 }); g.translate(0, 0, z0 + faza);
  const n = g.attributes.normal, c = new Float32Array(n.count * 3), B = new THREE.Color(barwa).multiplyScalar(barwa === '#ffffff' ? 0.92 : 0.5); /* krzywa tonalna rozjaśnia, więc barwa startuje ciemniejsza */ for (let i = 0; i < n.count; i++) { const k = 0.5 + 0.5 * Math.max(0, n.getZ(i)) + 0.12 * n.getY(i); c.set([B.r * k, B.g * k, B.b * k], i * 3); }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.deleteAttribute('uv'); g.deleteAttribute('normal'); return g;
}
const kropla = (r) => { const s = new THREE.Shape(), a = 0.42; s.absarc(0, 0, r, -PI / 2 + a, PI * 1.5 - a, false); s.lineTo(0, -r * 1.42); s.closePath(); return s; }, kolo = (r) => new THREE.Shape().absarc(0, 0, r, 0, PI * 2, false);
export function pinezka(typ) {
  const r = ZN.d / 2, k = (r * 0.98) / 11.5, znak = new SVGLoader().parse(`<svg xmlns="http://www.w3.org/2000/svg"><path fill-rule="evenodd" d="${ZNAK[typ]}"/></svg>`).paths.flatMap((p) => p.toShapes());
  const naMetry = (p) => new THREE.Vector2(p.x * k, -p.y * k), odwroc = (s) => { const { shape, holes } = s.extractPoints(12), q = new THREE.Shape(shape.map(naMetry)); q.holes = holes.map((h) => new THREE.Path(h.map(naMetry))); return q; };
  const g = mergeGeometries([bryla(kropla(r), -0.11, 0.11, '#ffffff', 0.03), bryla(kolo(r * 0.87), 0.1, 0.15, BARWA[typ]), bryla(znak.map(odwroc), 0.14, 0.21, '#ffffff', 0.012)]); g.translate(0, r * 1.42, 0); return g; // początek w czubku
}
export class Znaki3D {
  constructor(scene, collision) {
    this.collision = collision; this.root = new THREE.Group(); this.root.name = 'znaki zadań'; this.root.userData.place = 'both'; const m = new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, transparent: true }), duch = new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, transparent: true, opacity: 0.3, depthWrite: false, depthFunc: THREE.GreaterDepth }); /* `transparent` przy pełnym kryciu daje tylko kolejność: najpierw duch, potem znak */
    this.siatki = Object.fromEntries(Object.keys(ZNAK).map((t) => { const s = new THREE.InstancedMesh(pinezka(t), m, MAX), d = new THREE.InstancedMesh(s.geometry, duch, 0); d.instanceMatrix = s.instanceMatrix; s.instanceMatrix.setUsage(THREE.DynamicDrawUsage); s.name = `znak zadania ${t}`; d.name = `duch znaku ${t}`; [d, s].forEach((o, i) => { o.count = 0; o.frustumCulled = false; o.renderOrder = 3 + i; this.root.add(o); }); s.duch = d; return [t, s]; }));
    scene.add(this.root); this.l = null; this.n = 0; this.t = 0; this.M = new THREE.Matrix4();
  }
  // Wysokość podłoża na starcie: taras spotu podaje ją w opisie, resztę zna kolizja (Patelnia leży pod ulicą).
  spis(miejsca) { this.l = miejsca.filter(jestZadaniem).map((m) => { const y = m.spot?.start[3] ?? this.collision.floor(m.x, m.z, 0.3); return { m, x: m.x, z: m.z, y: Number.isFinite(y) ? y : 0, on: false }; }); }
  // zrobione(m): zadanie, które zostaje w Mapach, ale nie potrzebuje już znaku (zaliczone wyzwanie).
  klatka(dt, camera, miejsca, zrobione, ukryj) {
    this.root.visible = !ukryj && !!miejsca; if (!this.root.visible) return; if (!this.l) this.spis(miejsca); this.t += dt;
    if (this.n++ % 30 === 0) { for (const q of this.l) q.on = !q.m.znika?.() && !zrobione(q.m); const w = this.l.filter((q) => q.on); pietra(w).forEach((p, i) => (w[i].p = p)); }
    const c = camera.position, ile = {}; for (const q of this.l) {
      if (!q.on) continue; const dx = c.x - q.x, dz = c.z - q.z, d = hypot(dx, dz), k = wielkosc(d, q.m.typ); if (k < 0.02) continue; const s = this.siatki[q.m.typ], i = ile[q.m.typ] ?? 0; if (i >= MAX) continue; ile[q.m.typ] = i + 1;
      const a = atan2(dx, dz) + 0.38 * sin(this.t * 0.9 + q.x), C = cos(a) * k, S = sin(a) * k; this.M.set(C, 0, S, q.x, 0, k, 0, q.y + ZN.nad + q.p * ZN.pietro * 1.15 * Math.max(1, k) + 0.07 * sin(this.t * 1.7 + q.z), -S, 0, C, q.z, 0, 0, 0, 1); s.setMatrixAt(i, this.M);
    }
    for (const t in this.siatki) { const s = this.siatki[t]; s.count = s.duch.count = ile[t] ?? 0; if (s.count) s.instanceMatrix.needsUpdate = true; }
  }
}
