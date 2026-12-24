import * as THREE from 'three';

// Co może zobaczyć kamera: stożek widzenia szerszy o ZAPAS stopni z każdej strony i o DROGA metrów. Pule instancji (kafle, auta, dalekie drzewa)
// wypełniamy tylko tym, co w nim leży, i dopiero po obrocie albo przejściu większym od zapasu, więc na skraju kadru nic nie znika ani nie wyskakuje.
const MARGIN = 9, TURN = Math.cos((6 * Math.PI) / 180), WAY = 8;
const wide = new THREE.PerspectiveCamera(), frustum = new THREE.Frustum(), m = new THREE.Matrix4(), ball = new THREE.Sphere(), old = { x: 1e9, y: 0, z: 0, fov: 0, aspect: 0, d: new THREE.Vector3(), u: new THREE.Vector3() };
export const view = { stamp: 0, x: 0, y: 0, z: 0 };
// Dodatkowe sito (hala i galeria dworca, underground/okna.js): test(x, y, z, r) = czy kulę widać przez okna; at = miejsce oka, dla którego je policzono.
const sieve = { test: null, at: null, fresh: false };
export function through(test, at) { Object.assign(sieve, { test, at, fresh: true }); }
// Raz na klatkę, po ustawieniu kamery. Zwraca true, gdy stożek się zmienił i pule trzeba przeliczyć.
export function aim(camera) {
  camera.updateMatrixWorld(); const e = camera.matrixWorld.elements, [x, y, z] = [e[12], e[13], e[14]];
  if (sieve.at && Math.hypot(x - sieve.at.x, y - sieve.at.y, z - sieve.at.z) > 0.7) { sieve.test = sieve.at = null; sieve.fresh = true; }
  const again = sieve.fresh; sieve.fresh = false;
  if (!again && Math.hypot(x - old.x, y - old.y, z - old.z) < WAY && -(e[8] * old.d.x + e[9] * old.d.y + e[10] * old.d.z) > TURN && e[4] * old.u.x + e[5] * old.u.y + e[6] * old.u.z > TURN && Math.abs(camera.fov - old.fov) < 3 && camera.aspect === old.aspect) return false;
  Object.assign(old, { x, y, z, fov: camera.fov, aspect: camera.aspect }); old.d.set(-e[8], -e[9], -e[10]); old.u.set(e[4], e[5], e[6]);
  const a = (camera.fov * Math.PI) / 360, b = Math.atan(Math.tan(a) * camera.aspect), more = (MARGIN * Math.PI) / 180, A = Math.min(1.45, a + more), B = Math.min(1.45, b + more);
  wide.fov = (A * 360) / Math.PI; wide.aspect = Math.tan(B) / Math.tan(A); wide.near = 0.1; wide.far = 7000; wide.updateProjectionMatrix();
  frustum.setFromProjectionMatrix(m.multiplyMatrices(wide.projectionMatrix, camera.matrixWorldInverse)); Object.assign(view, { x, y, z }); view.stamp++; return true;
}
// Kula (środek, promień) w stożku; przed pierwszą klatką widać wszystko.
export function sees(x, y, z, r) { if (!view.stamp) return true; ball.center.set(x, y, z); ball.radius = r + WAY; return frustum.intersectsSphere(ball) && (!sieve.test || sieve.test(x, y, z, r)); }
