// Auta z gotowych modeli (docs/modele-aut.md): pliki public/modele/auta/*.dat pakowane przez scripts/auta.
// Tu powstaje z niego to samo, co buildCar() w cars.js składa z przekrojów: { S, lods, material }.
import * as THREE from 'three';
import { MAT, part, merge, block, vehicleMaterial } from './vehicle.js';
import { AUTA } from '../data/auta.js';

// Model z bliska ma cztery wersje, po jednej na ustawienie „Zasięg szczegółów” (niska, średnia, wysoka, ultra); gra pobiera tylko potrzebną. Dalsze poziomy są wspólne i wystarczają, żeby auto stanęło na ulicy; wersja z bliska dochodzi chwilę później.
const FAST = ['gruchot', 'bawaria', 'ferrati'], IDS = [...Object.keys(AUTA), ...FAST], raw = {}, made = {}, STEPS = [0.5, 0.75, 1, 1.4]; let level = 2, on = false;
export const ready = (id) => !IDS.includes(id) || !!(raw[id]?.base && (raw[id].map || !raw[id].base.atlas) && (raw[id].near || !FAST.includes(id)));

// Odwraca planes() z scripts/auta/narzedzia.mjs: bajty tej samej wagi leżą obok siebie.
const plane = (b, at, n, T) => { const z = T.BYTES_PER_ELEMENT, o = new Uint8Array(n * z); for (let c = 0; c < z; c++) for (let i = 0; i < n; i++) o[i * z + c] = b[at + c * n + i]; return new T(o.buffer); };
export function unpack(bytes) {
  const n = new DataView(bytes.buffer, bytes.byteOffset).getUint32(0, true), head = JSON.parse(new TextDecoder().decode(bytes.subarray(4, 4 + n))); let at = 4 + n;
  const take = (count, T) => { const a = plane(bytes, at, count, T); at += a.byteLength; return a; };
  const lods = head.lods.map(([V, K]) => {
    const ix = take(K, Int32Array), pos = take(V * 3, Int16Array), nor = take(V * 3, Int16Array), ao = take(V, Uint8Array), mat = take(V, Uint8Array), at2 = head.uv ? take(V * 2, Uint16Array) : null, g = new THREE.BufferGeometry(), P = new Float32Array(V * 3), N = new Float32Array(V * 3), M = new Float32Array(V * 4), H = new Float32Array(V * 4), T = new Float32Array(V * 2).fill(-1);
    for (let i = 0, s = 0; i < K; i++) ix[i] = s += ix[i]; for (let i = 0; i < V * 3; i++) { P[i] = pos[i] / (head.metr ?? 1e4); N[i] = nor[i] / 32000; }
    for (let i = 0; i < V; i++) { const [m, hub] = head.mats[mat[i]], a = ao[i] / 255; M.set([m[0] * a, m[1] * a, m[2] * a, m[3]], i * 4); H.set(hub, i * 4); if (at2 && at2[i * 2] < 65535) { T[i * 2] = at2[i * 2] / 65534; T[i * 2 + 1] = at2[i * 2 + 1] / 65534; } } // −1: część bez tekstury
    for (const [k, a, c] of [['position', P, 3], ['normal', N, 3], ['aUv', T, 2], ['aMat', M, 4], ['aHub', H, 4]]) g.setAttribute(k, new THREE.BufferAttribute(a, c)); g.setIndex(new THREE.BufferAttribute(new Uint32Array(ix), 1)); return g;
  });
  return { ...head, lods };
}
async function file(name) { const r = await fetch(`${import.meta.env.BASE_URL}modele/auta/${name}.dat`); if (!r.ok) throw new Error(r.status); return unpack(new Uint8Array(await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer())); }
const near = (D) => merge([D.near, ...plates(D.base), ...(D.more ?? [])]), plates = (B) => B.plates.map(([x, y, dir]) => part(new THREE.PlaneGeometry(0.46, 0.1).rotateY((dir * Math.PI) / 2).translate(x, y, 0), MAT.PLATE));
// Barwy, napisy i nasze znaczki; alfa to połysk (scripts/auta/atlas.py).
async function atlas(id) { const t = await new THREE.TextureLoader().loadAsync(`${import.meta.env.BASE_URL}modele/auta/${id}.webp`); t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }
const base = (id) => { const D = (raw[id] ??= {}); return (D.wait ??= Promise.all([file(id), id === 'ferrati' ? null : atlas(id)]).then(([b, m]) => { D.map = m; D.base = b; }).catch((e) => console.warn('model auta', id, e))); }; // bez pliku auto po prostu nie wyjeżdża
async function load(id) {
  const D = (raw[id] ??= {}), k = level; if (D.k === k) return;
  try { await base(id); if (!D.base) return; const n = (await file(`${id}-${k}`)).lods[0]; if (k !== level) return; D.near = n; D.k = k; if (made[id]) { made[id].lods[0] = near(D); made[id].v = k; } } catch (e) { console.warn('model auta', id, e); }
}
// Na starcie, zanim powstanie miasto: same poziomy podstawowe zwykłych aut.
export const preloadBodies = () => { for (const id in AUTA) base(id); };
export const loadBodies = async () => { on = true; await Promise.all(Object.keys(AUTA).map(load)); await Promise.all(FAST.map(load)); };
export const bodyLevel = () => level;
// Zmiana ustawienia grafiki w trakcie gry: nowa wersja podmienia starą dopiero po pobraniu.
export function bodyDetail(v) { level = STEPS.reduce((b, s, i) => (Math.abs(s - v) < Math.abs(STEPS[b] - v) ? i : b), 0); if (on) IDS.forEach(load); }
// Kogut i numer boczny auta, które bywa taksówką; shader chowa je (aHub.w = 5), gdy auto nią nie jest.
const taxi = (S) => { const ONLY = [0, 0, 0, 5], tag = (w, h, x, y, z, turn, set) => part(new THREE.PlaneGeometry(w, h).rotateY(turn).translate(x, y, z), MAT.DECAL, [set, 0, 0], ONLY), [x, z] = S.door; return [block(0.14, 0.13, 0.52, -0.15, S.H + 0.03, 0, MAT.HEAD, [0.86, 0.62, 0.05], ONLY), ...[1, -1].map((q) => tag(0.44, 0.11, -0.15 + q * 0.072, S.H + 0.035, 0, (q * Math.PI) / 2, 2)), ...[1, -1].map((q) => tag(0.34, 0.085, x, 0.6, q * (z + 0.008), q > 0 ? 0 : Math.PI, 1))]; };
export function modelCar(id, S) {
  const D = raw[id], [mid, far, dot] = D.base.lods, more = S.cab_ ? taxi(S) : [], M = merge([mid, ...plates(D.base), ...more]); D.more = more;
  return (made[id] = { S, v: D.near ? D.k : -1, lods: [D.near ? near(D) : M, M, far, dot], material: vehicleMaterial({ clean: S.clean, arch: [...S.wheels, S.r, S.arch], cab: S.cab, atlas: D.map, taxi: S.cab_ ? [S.door[0] - 1.25, S.door[0] + 0.45, 0.735] : undefined }) });
}
