// Auta z gotowych modeli (docs/modele-aut.md): pliki public/modele/auta/*.dat pakowane przez scripts/auta.
// Tu powstaje z niego to samo, co buildCar() w cars.js składa z przekrojów: { S, lods, material }.
import * as THREE from 'three';
import { MAT, part, merge, vehicleMaterial } from './vehicle.js';

// Model z bliska ma cztery wersje, po jednej na ustawienie „Zasięg szczegółów” (niska, średnia, wysoka, ultra); gra pobiera tylko potrzebną. Dalsze poziomy są wspólne.
const IDS = ['ferrati'], raw = {}, made = {}, STEPS = [0.5, 0.75, 1, 1.4]; let level = 2, on = false;
export const ready = (id) => !IDS.includes(id) || !!(raw[id]?.base && raw[id].near);

// Odwraca planes() z scripts/auta/narzedzia.mjs: bajty tej samej wagi leżą obok siebie.
const plane = (b, at, n, T) => { const z = T.BYTES_PER_ELEMENT, o = new Uint8Array(n * z); for (let c = 0; c < z; c++) for (let i = 0; i < n; i++) o[i * z + c] = b[at + c * n + i]; return new T(o.buffer); };
export function unpack(bytes) {
  const n = new DataView(bytes.buffer, bytes.byteOffset).getUint32(0, true), head = JSON.parse(new TextDecoder().decode(bytes.subarray(4, 4 + n))); let at = 4 + n;
  const take = (count, T) => { const a = plane(bytes, at, count, T); at += a.byteLength; return a; };
  const lods = head.lods.map(([V, K]) => {
    const ix = take(K, Int32Array), pos = take(V * 3, Int16Array), nor = take(V * 3, Int16Array), ao = take(V, Uint8Array), mat = take(V, Uint8Array), g = new THREE.BufferGeometry(), P = new Float32Array(V * 3), N = new Float32Array(V * 3), M = new Float32Array(V * 4), H = new Float32Array(V * 4);
    for (let i = 0, s = 0; i < K; i++) ix[i] = s += ix[i]; for (let i = 0; i < V * 3; i++) { P[i] = pos[i] / 1e4; N[i] = nor[i] / 32000; }
    for (let i = 0; i < V; i++) { const [m, hub] = head.mats[mat[i]], a = ao[i] / 255; M.set([m[0] * a, m[1] * a, m[2] * a, m[3]], i * 4); H.set(hub, i * 4); }
    for (const [k, a, c] of [['position', P, 3], ['normal', N, 3], ['aUv', new Float32Array(V * 2), 2], ['aMat', M, 4], ['aHub', H, 4]]) g.setAttribute(k, new THREE.BufferAttribute(a, c)); g.setIndex(new THREE.BufferAttribute(new Uint32Array(ix), 1)); return g;
  });
  return { ...head, lods };
}
async function file(name) { const r = await fetch(`${import.meta.env.BASE_URL}modele/auta/${name}.dat`); if (!r.ok) throw new Error(r.status); return unpack(new Uint8Array(await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer())); }
const near = (D) => merge([D.near, ...plates(D.base)]), plates = (B) => B.plates.map(([x, y, dir]) => part(new THREE.PlaneGeometry(0.46, 0.1).rotateY((dir * Math.PI) / 2).translate(x, y, 0), MAT.PLATE));
async function load(id) {
  const D = (raw[id] ??= {}), k = level; if (D.k === k) return;
  try { D.base ??= await file(id); const n = (await file(`${id}-${k}`)).lods[0]; if (k !== level) return; D.near = n; D.k = k; if (made[id]) { made[id].lods[0] = near(D); made[id].v = k; } } catch (e) { console.warn('model auta', id, e); } // bez pliku auto po prostu nie wyjeżdża
}
export const loadBodies = () => { on = true; return Promise.all(IDS.map(load)); };
// Zmiana ustawienia grafiki w trakcie gry: nowa wersja podmienia starą dopiero po pobraniu.
export function bodyDetail(v) { level = STEPS.reduce((b, s, i) => (Math.abs(s - v) < Math.abs(STEPS[b] - v) ? i : b), 0); if (on) IDS.forEach(load); }
export function modelCar(id, S) {
  const D = raw[id], [mid, far, dot] = D.base.lods;
  return (made[id] = { S, v: D.k, lods: [near(D), merge([mid, ...plates(D.base)]), far, dot], material: vehicleMaterial({ clean: S.clean, arch: [...S.wheels, S.r, S.arch], cab: S.cab }) });
}
