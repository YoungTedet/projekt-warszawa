import * as THREE from 'three';
import { loadCity } from './data/load.js';
import { World } from './world/world.js';
import { CollisionWorld } from './player/collision.js';
import { Mover } from './player/movement.js';
import { Controls } from './player/controls.js';

const renderer = new THREE.WebGLRenderer({ antialias: true, reversedDepthBuffer: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
document.getElementById('app').append(renderer.domElement);
const scene = new THREE.Scene();
scene.background = new THREE.Color('#b9d0e2');
scene.fog = new THREE.Fog('#b9d0e2', 500, 2600);
const camera = new THREE.PerspectiveCamera(70, 1, 0.1, 5000);
camera.rotation.order = 'YXZ';
scene.add(new THREE.HemisphereLight('#dfeaf5', '#8a8578', 1.6));
const sun = new THREE.DirectionalLight('#fff3dd', 2.4);
sun.position.set(-300, 500, 350);
scene.add(sun);

const city = await loadCity();
const collision = CollisionWorld.fromCity(city);
const mover = new Mover(collision);
const controls = new Controls(renderer.domElement, { onAction });
const world = new World(scene, city, { buildingMaterial: new THREE.MeshLambertMaterial({ vertexColors: true }) });

function onAction(type, v) {
  if (type === 'key' && v === 'KeyF') mover.flying = !mover.flying;
}
// Widok z adresu: ?x=&z=&y=&yaw=&pitch= (stopnie), przydatny do zrzutów i zgłaszania błędów.
const q = new URLSearchParams(location.search), qn = (k, d) => (q.has(k) ? Number(q.get(k)) : d);
function goTo(x, z, yawDeg = 0, pitchDeg = 0, y = 0) {
  controls.yaw = THREE.MathUtils.degToRad(-yawDeg); controls.pitch = THREE.MathUtils.degToRad(pitchDeg);
  mover.teleport(x, z, controls.yaw, y);
}
goTo(qn('x', 150), qn('z', 20), qn('yaw', 270), qn('pitch', 8), qn('y', 0));
world.sortFrom(mover.x, mover.z);
world.step(6);

function resize() { renderer.setSize(innerWidth, innerHeight); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); }
addEventListener('resize', resize); resize();

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.1, Math.max(0, now - last) / 1000); last = now;
  mover.yaw = controls.yaw;
  mover.update(controls.input(), dt);
  camera.position.set(mover.x, mover.y + mover.profile.eye, mover.z);
  camera.rotation.set(controls.pitch, controls.yaw, 0);
  renderer.render(scene, camera);
}
// Pierwsza klatka od razu (można chodzić), reszta kafli dochodzi w tle.
frame(last);
const stats = { interactive: performance.now(), complete: 0 };
renderer.setAnimationLoop(frame);
world.stream().then(() => { stats.complete = performance.now(); });
if (import.meta.env.DEV) window.__app = { goTo, mover, renderer, scene, camera, world, collision, stats, THREE };
