// Wspólne dla rzeczy ze scenek i od grajków: siatka z wersją dokładną i uchwyt rzeczy noszonej.
import * as THREE from 'three';
import { hd, dokladnosc, propMaterial } from '../world/parts.js';

const W = 2, gotowe = new WeakSet(), proste = new WeakMap(), dokladne = new WeakMap(), A = new THREE.Vector3(), B = new THREE.Vector3(); let klatka = -1;
const podnies = (g) => { if (!gotowe.has(g)) { g.translate(0, W, 0); gotowe.add(g); } return g; };
// Te rzeczy nie leżą w kaflach, więc World.fill() ich nie zna: bliżej niż `at` metrów od kamery siatka sama podmienia sobie geometrię na zbudowaną w hd() (parts.js). Podmiana działa od następnej klatki.
// Model dokładny powstaje dopiero, gdy gracz jest blisko, najwyżej jeden na klatkę; ta sama funkcja `make` daje jedną geometrię dla wszystkich sztuk.
export function dokladna(m, make, at = 16) {
  const near = m.geometry; m.userData.make = make; m.onBeforeRender = (renderer, scene, camera) => {
    const R = at * dokladnosc.k, d = R ? A.setFromMatrixPosition((m.userData.noszona ? m.parent : m).matrixWorld).distanceTo(B.setFromMatrixPosition(camera.matrixWorld)) : 1e9; let g = dokladne.get(make);
    if (!g) { const f = renderer.info.render.frame; if (d > R + 6 || f === klatka) return; klatka = f; g = hd(make); if (m.userData.noszona) podnies(g); dokladne.set(make, g); }
    const cel = d < R * (m.geometry === g ? 1.1 : 1) ? g : near; if (m.geometry !== cel) m.geometry = cel;
  }; return m;
}
export function siatka(make, name, at) { let g = proste.get(make); if (!g) proste.set(make, (g = make())); const m = new THREE.Mesh(g, propMaterial); m.castShadow = m.receiveShadow = true; m.name = name; return dokladna(m, make, at); }

// Rzecz noszona, zawieszona albo podnoszona: withMaterial (world/przedmioty.js) ściemnia pas do około 0,3 m nad y = 0 modelu jako kurz od ziemi, a takie modele mają środek w zerze, więc połowa byłaby brudna.
// Siatka leży tu o 2 m wyżej w swoim układzie, a uchwyt opuszcza ją z powrotem: położenie i obrót ustawia się na zwróconym obiekcie jak dotąd.
export function noszone(m) {
  podnies(m.geometry); m.userData.noszona = true; const o = new THREE.Object3D(); o.name = m.name; m.position.set(0, -W, 0); o.add(m); return o;
}
