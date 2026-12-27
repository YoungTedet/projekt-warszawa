// Drugi zestaw detali ścian, z bliska: rury spustowe (do 110 m), a do 70 m kinkiety, skrzynki gazowe, kratki, i parapety od podwórka.
// Powtarzalne rzeczy to instancje kilku modeli; World.gather() łączy je w pule. Tylko na ustawieniach wysokich (uTex = 2); na niższych rury maluje shader, jak dawniej.
// Nic nie ma kolizji, więc nic przy ziemi nie wystaje dalej niż 20 cm. Stopnie drzwi są w niszy, rysuje je shader. Układ modeli: x wzdłuż ściany, −z na zewnątrz.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { ERA } from '../data/facades.js';
import { worldUniforms } from './shared.js';
import { paint, box, propMaterial } from './parts.js';
import { mat } from './przedmioty.js';
import { lampMaterial } from './furniture.js';
import { opening } from './detal.js';
import { lot, BLANK, BRICKED } from './okna.js';

const HIGH = 13.5, PIECE = 2.1, PIPES = { 1: 0.94, 2: 0.74 }, c = (...a) => new THREE.Color(...a), frac = (v) => v - Math.floor(v), M = (...l) => mergeGeometries(l), slats = (n, w, h, y, step, z) => Array.from({ length: n }, (_, i) => paint(box(w, h, 0.006, 0, y + i * step, z), 0.03));
const ZINC = [c(0.165, 0.17, 0.176), c(0.30, 0.31, 0.32)], GREY = c(0.36, 0.37, 0.36), GAS = c(0.42, 0.33, 0.07), IRON = [0.055, 0.055, 0.06];
const tube = (h) => new THREE.CylinderGeometry(0.058, 0.058, h, 8, 1, true);
const KAMERA = () => M(paint(box(0.10, 0.16, 0.03, 0, 0.08, -0.015), ...mat('plastik', 0.55)), paint(box(0.035, 0.035, 0.16, 0, 0.08, -0.10), ...mat('plastik', 0.55)), paint(box(0.12, 0.11, 0.36, 0, 0.20, -0.33), ...mat('plastik', 0.68)), paint(box(0.09, 0.08, 0.01, 0, 0.20, -0.515), 0.02));
// Model, materiał, zasięg i czy rzuca cień. Białe części barwi egzemplarz.
const KIT = {
  pipe: { g: M(paint(tube(PIECE).translate(0, PIECE / 2, -0.09), ...mat('ocynk', 1)), paint(box(0.155, 0.04, 0.15, 0, 1.2, -0.078), ...mat('ocynk', 0.8))), at: 110, cast: true },
  foot: { g: paint(tube(0.2).rotateX(0.2).translate(0, 0.155, -0.11), ...mat('ocynk', 1)), at: 110, cast: true }, // wylewka: dół odchylony od ściany
  gas: { g: M(paint(box(0.50, 0.62, 0.11, 0, 0.93, -0.055), ...mat('lakier', 1)), paint(box(0.45, 0.57, 0.012, 0, 0.93, -0.115), ...mat('lakier', 1.12)), paint(box(0.025, 0.08, 0.015, 0.17, 0.92, -0.128), ...IRON), ...slats(3, 0.24, 0.014, 1.11, 0.032, -0.122)), at: 70, cast: true },
  vent: { g: M(paint(box(0.22, 0.22, 0.03, 0, 0.95, -0.05), ...mat('ocynk', 0.30)), ...slats(4, 0.18, 0.02, 0.882, 0.045, -0.067)), at: 70 },
  sill: { g: paint(box(1, 0.07, 0.09, 0, -0.035, -0.045), ...mat('blacha', 1)), at: 70, cast: true },
  kamera: { g: KAMERA(), hd: KAMERA(), hdAt: 26, plik: { nazwa: 'security_camera_01', uloz: (g) => g.rotateY(Math.PI) }, at: 60, cast: true }, // z bliska gotowy model z Poly Haven, patrzy od ściany
  lamp: { g: M(paint(box(0.10, 0.28, 0.025, 0, 0.12, -0.0125), ...IRON), paint(box(0.024, 0.025, 0.17, 0, 0.283, -0.085), ...IRON), paint(box(0.13, 0.22, 0.13, 0, 0.11, -0.165), 9), paint(box(0.16, 0.05, 0.16, 0, 0.245, -0.165), ...IRON), paint(box(0.15, 0.025, 0.15, 0, -0.0125, -0.165), ...IRON)), at: 70, cast: true, m: lampMaterial },
};

// close = { list: egzemplarze }; w jak w detail(), a do tego kind 1 ulica albo 2 podwórko, quarter = ściana w obszarze z drobiazgami.
export function closeup(close, w) {
  const { p, q, ua, ub, bw, fh, era, seed, y0, iv, mark, finish, floors, kind, quarter } = w, L = Math.hypot(q[0] - p[0], q[1] - p[1]); if (!era || L < 1.2 || ub - ua < 0.8 || bw < 1 || finish > 4.5) return;
  const tx = (q[0] - p[0]) / L, tz = (q[1] - p[1]) / L, a = Math.atan2(tz, tx), yard = kind === 2, look = frac(seed * 23.7), put = (on, t, y, col, sx = 1, sy = 1) => close.list.push({ on, x: p[0] + tx * t, y, z: p[1] + tz * t, a, col, sx, sy });
  const T = (k) => (k - ua) * bw, first = Math.ceil(ua - 0.01), last = Math.floor(ub + 0.01) - 1, g = (k) => mark?.get(k) ?? 0, free = (lo, hi) => { for (let k = 0; k < iv.length; k += 2) if (iv[k] <= lo + 0.01 && iv[k + 1] >= hi - 0.01) return true; return false; };
  const top = y0 + floors * fh, busy = (k) => g(k) > 0.5 && g(k) < 3.5, holes = mark?.holes ?? [], piped = new Set();

  // --- rury spustowe na granicach przęseł; gdy na drodze jest lokal, brama albo drzwi, rura schodzi na najbliższej wolnej granicy obok ---
  const drobne = quarter && (era === ERA.TENEMENT || era === ERA.BLOCK), clear = (k) => { const t = T(k); return k >= first && k <= last + 1 && t > 0.12 && t < L - 0.12 && !piped.has(k) && !(drobne && ((L > 9 && t < 0.9) || (L > 26 && Math.abs(t - L / 2) < bw * 0.6))) && !holes.some(([m, n]) => t > m - 0.42 && t < n + 0.42); }; // drobne: tam rurę daje już drobiazgi.js; 0,42 m to obramienie i zapas
  if (era < 3.5) for (let k = first; k <= last + 1; k++) {
    if (!(lot(k, seed) > PIPES[kind])) continue; const at = [0, 1, -1, 2, -2, 3, -3].map((d) => k + d).find(clear); if (at === undefined) continue; piped.add(at);
    const col = ZINC[lot(k + 500, seed) > 0.5 ? 1 : 0], t = T(at);
    for (let i = 0; i < iv.length; i += 2) { const lo = Math.max(y0, iv[i]), hi = Math.min(top - 0.05, iv[i + 1]), h = hi - lo - 0.25; if (h < 0.8) continue; const n = Math.max(1, Math.round(h / PIECE)), s = h / n / PIECE; put('foot', t, lo, col); for (let j = 0; j < n; j++) put('pipe', t, lo + 0.25 + (j * h) / n, col, 1, s); }
  }

  // --- kinkiety; obramienie, daszek, domofon i numer daje signs.js ---
  if (y0 < 0.1 && !yard && era !== ERA.UTILITY) for (let k = first; k <= last; k++) if (g(k) === 3 && free(0.1, 2.4)) {
    const gate = era === ERA.TENEMENT, t = T(k + 0.5); for (const s of gate ? [-1, 1] : [1]) { const x = t + s * (gate ? 1.5 : 1.27); if (x > 0.2 && x < L - 0.2 && !(g(k + s) > 0.5 && g(k + s) < 2.5)) put('lamp', x, 2.12); }
  }

  // --- kamery monitoringu: na filarze przy bramie albo przy narożniku domu, nad kinkietami, a pod gzymsem parteru ---
  if (y0 < 0.1 && fh > 2.9) {
    const kam = (k, t) => t > 0.25 && t < L - 0.25 && !piped.has(k) && !busy(k - 1) && !busy(k) && free(2.6, 3.2) && (put('kamera', t, Math.min(2.78, fh - 0.42)), true);
    for (let k = first; k <= last; k++) if (g(k) === 3 && lot(k + 1300, seed) < 0.5) { const s = lot(k + 1400, seed) < 0.5 ? 0 : 1; [s, 1 - s].some((d) => { const j = k + d, obok = d ? k + 1 : k - 1; return !(g(obok) > 0.5) && !piped.has(j) && T(j) > 0.25 && T(j) < L - 0.25 && free(2.6, 3.2) && (put('kamera', T(j), Math.min(2.78, fh - 0.42)), true); }); }
    if (L > 9 && lot(1500, seed) < (yard ? 0.3 : 0.22)) { const k = lot(1600, seed) < 0.5 ? first : last + 1; if (!drobne) kam(k, k === first ? Math.max(0.34, T(first)) : Math.min(L - 0.34, T(last + 1))); }
  }

  // --- skrzynki gazowe i kratki wentylacyjne między oknami parteru ---
  if (y0 < 0.1 && era < 3.5 && bw > 1.9) for (let k = first + 1; k <= last; k++) {
    if (busy(k - 1) || busy(k) || !clear(k) || !free(0.1, 1.6)) continue; const r = lot(k + 900, seed); if (r > 0.90) put('gas', T(k), 0, r > 0.95 ? GAS : GREY); else if (r < 0.10) put('vent', T(k), 0);
  }

  // --- parapety od podwórka; zamurowane okno też mogło zachować parapet ---
  if (yard && quarter) {
    const col = c(0.17, 0.165, 0.16).multiplyScalar(frac(look * 9) > 0.5 ? 1 : 2.6), sill = (t, half, y) => { if (free(y - 0.1, y + 0.4)) put('sill', t, y, col, 2 * half + 0.2); };
    for (let k = first; k <= last; k++) { const t = T(k + 0.5);
      if (g(k) === 3) { for (let n = 0; n < floors - 1 && (n + 0.94) * fh < HIGH; n++) sill(t, Math.min(0.95, bw - 0.36) / 2, y0 + (n + 0.94) * fh); continue; } // okna klatki leżą na półpiętrach
      if (g(k) === 4) continue; // balkon ma okno do podłogi
      const none = lot(k + 300, seed); if (none > BLANK && none <= BRICKED) continue; // przęsło bez okien (ten sam los w facade.js)
      for (let f = 0; f < floors && f * fh + 1 < HIGH; f++) { if (!f && busy(k)) continue; const o = opening(era, look, bw, fh, !f, f > floors - 1.5, false); if (!o) break; const old = era < 2.5; sill(t, old ? Math.min(1.06, bw - 0.36) / 2 : o.a, y0 + f * fh + (old ? (f ? 0.27 : 0.31) * fh : o.y0)); }
    }
  }
}

export function closeMeshes(list) {
  const out = [], o = new THREE.Object3D(), add = (m, g, at, cast, hd) => { m.castShadow = !!cast; m.receiveShadow = true; m.userData.lod = { ...hd, get at() { return worldUniforms.uTex.value > 1.5 ? at : -1e9; }, near: g, far: null, own: true }; out.push(m); }; // własny zasięg, niezależny od „Zasięgu szczegółów”: bez siatki nie byłoby żadnej rury
  for (const [on, k] of Object.entries(KIT)) {
    const l = list.filter((v) => v.on === on); if (!l.length) continue; const m = new THREE.InstancedMesh(k.g, k.m ?? propMaterial, l.length); m.name = `przyziemie ${on}`;
    l.forEach((v, i) => { o.position.set(v.x, v.y, v.z); o.rotation.set(0, -v.a, 0); o.scale.set(v.sx, v.sy, 1); o.updateMatrix(); m.setMatrixAt(i, o.matrix); if (v.col) m.setColorAt(i, v.col); }); m.computeBoundingSphere(); add(m, k.g, k.at, k.cast, k.hd && { hd: k.hd, hdAt: k.hdAt, plik: k.plik });
  }
  return out;
}
