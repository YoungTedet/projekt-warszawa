// Modele GLB do misji: zestaw = kilka nazwanych siatek w pliku, model = jedna.
import * as THREE from 'three';
const BASE = import.meta.env?.BASE_URL ?? '/'; let gl; const lad = async () => (gl ??= new (await import('three/addons/loaders/GLTFLoader.js')).GLTFLoader());
export async function wczytajZestaw(n) { const { scene } = await (await lad()).loadAsync(`${BASE}modele/${n}.glb`), M = {}; scene.updateMatrixWorld(true); scene.traverse((o) => { if (!o.isMesh) return; const g = o.geometry; g.computeBoundingSphere(); M[o.name] = { g, m: o.material, s: o.getWorldScale(new THREE.Vector3()).x }; }); return M; }
export const wczytajModel = async (n) => Object.values(await wczytajZestaw(n))[0];
