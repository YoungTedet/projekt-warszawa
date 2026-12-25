// Rzecz noszona, zawieszona albo podnoszona: withMaterial (world/przedmioty.js) ściemnia pas do około 0,3 m nad y = 0 modelu jako kurz od ziemi, a takie modele mają środek w zerze, więc połowa byłaby brudna.
// Siatka leży tu o 2 m wyżej w swoim układzie, a uchwyt opuszcza ją z powrotem: położenie i obrót ustawia się na zwróconym obiekcie jak dotąd.
import * as THREE from 'three';

const W = 2, gotowe = new WeakSet();
export function noszone(m) {
  if (!gotowe.has(m.geometry)) { m.geometry.translate(0, W, 0); gotowe.add(m.geometry); }
  const o = new THREE.Object3D(); o.name = m.name; m.position.set(0, -W, 0); o.add(m); return o;
}
