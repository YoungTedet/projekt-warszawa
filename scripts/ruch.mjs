// Fabryka klipów: nagrania z robocze/ruch → public/ruchy/klipy.bin + src/people/nagrania-spis.js (wczytuje je src/people/nagrania.js).
//   node scripts/ruch.mjs przeglad [plik…]     rodzaj, czas, prędkość, wysokość bioder: pomaga pisać spis
//   node scripts/ruch.mjs buduj [id…]          robi klipy ze spisu scripts/ruch-spis.txt; złe odrzuca i mówi dlaczego (z id: sama próba, bez zapisu)
//   node scripts/ruch.mjs dodaj id…            dopisuje nowe klipy na koniec plików gry
//   node scripts/ruch.mjs zycie               klipy `z…` do osobnego pliku: public/ruchy/zycie.bin + src/people/zycie-spis.js
//   node scripts/ruch.mjs czesc 1 3            liczy co trzeci klip do pamięci podręcznej, bez zapisu do gry
// Kolejność: przeniesienie na szkielet (bvh.mjs), wycięcie, wygładzenie, pętla, stopy przyklejone do ziemi, ręce poza tułowiem, próba.
import { readFileSync, writeFileSync, readdirSync, mkdirSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { open, retarget, smoothAngles, toEuler } from './bvh.mjs';
import { J, solve, add, sub, app, euler } from '../src/people/rig.js';
import { palceKlatek } from './palce-bvh.mjs';
import { packPose, POSE, readPose } from '../src/people/nagrania-format.js';

const ROOT = new URL('../', import.meta.url).pathname, BASE = `${ROOT}robocze/ruch/`, HEEL = [-0.055, -0.085, 0], BALL = [0.125, -0.085, 0], TIP = [0.19, -0.08, 0], FPS = 30;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), lerp = (a, b, k) => a + (b - a) * k, ease = (t) => t * t * (3 - 2 * t), T = (M) => [0, 1, 2].map((c) => [0, 1, 2].map((r) => M[r][c]));
const mix = (a, b, k) => (typeof a === 'number' ? lerp(a, b, k) : Array.isArray(a) ? a.map((v, i) => mix(v, b[i], k)) : Object.fromEntries(Object.keys(a).map((q) => [q, mix(a[q], b[q], k)])));
const at = (F, x) => { const i = clamp(Math.floor(x), 0, F.length - 2); return mix(F[i], F[i + 1], x - i); }, median = (l) => [...l].sort((a, b) => a - b)[l.length >> 1], ortho = (M) => euler(toEuler(M)), FEET = [['footL', -1], ['footR', 1]], ARMS = ['armL', 'armR'];

// Pozy 30 na sekundę, wygładzone oknem ok. 0,1 s, bez pozy startowej (pierwsze klatki CMU to T-poza).
export function load(file, from = 0.15, to = Infinity) {
  const [f, anim] = file.split('#'), b = open(existsSync(`${BASE}${f}`) ? `${BASE}${f}` : `${BASE}cmu/${f}.bvh`, anim), f0 = Math.max(anim ? 0 : 3, Math.round(from / b.dt)), f1 = Math.min(b.n - 1, Math.round(to / b.dt)), step = Math.max(1, Math.round(1 / FPS / b.dt / 2)), raw = smoothAngles(retarget(b, f0, f1, { heading: 'mean', step })), pal = palceKlatek(b, f0, f1, step), uklad = raw.uklad, hop = 1 / FPS / (b.dt * step), out = []; if (pal) raw.forEach((P, i) => { P.pal = pal[i]; });
  for (let x = 0; x <= raw.length - 1; x += hop) { let P = null, w = 0; for (let j = -3; j <= 3; j++) { const q = at(raw, clamp(x + j, 0, raw.length - 1)), g = Math.exp(-((j / 1.8) ** 2)); w += g; P = P ? mix(P, q, g / w) : q; } out.push(P); }
  out.uklad = uklad; return out;
}
const speeds = (F, get) => F.map((_, i) => { const a = Math.max(0, i - 2), b = Math.min(F.length - 1, i + 2), p = get(F[a]), q = get(F[b]); return (Math.hypot(q[0] - p[0], q[2] - p[2]) * FPS) / (b - a); });
export function survey(file) { const F = load(file), v = median(speeds(F, (P) => P.hip)), hy = F.map((P) => P.hip[1]), low = hy.filter((y) => y < 0.72).length / hy.length; return { file, sec: F.length / FPS, v, hip: median(hy), low, hand: median(speeds(F, (P) => P.armR.to)), kind: low > 0.55 ? 'siedzi' : v > 0.45 ? 'chod' : low > 0.15 ? 'siada' : 'stoi' }; }

// ---------- stopy ----------
const point = (f, o) => add(f.p, app(f.R, o)), bottom = (f) => Math.min(point(f, HEEL)[1], point(f, BALL)[1], point(f, TIP)[1]);
// Podeszwa w podporze leży na ziemi i płasko, jeśli nagranie jest tego bliskie; w powietrzu nie schodzi pod ziemię.
function ground(F, key, on) { F.forEach((P, i) => { const f = P[key], e = toEuler(f.R); if (on[i]) { e[2] *= 0.15; if (Math.abs(e[1]) < 0.3) e[1] *= 0.15; } f.R = euler(e); const y = bottom(f); f.p = [f.p[0], on[i] ? f.p[1] - y : f.p[1] - Math.min(0, y - 0.004), f.p[2]]; }); }
const smoothMask = (m, k, wrap) => { const n = m.length; return m.map((_, i) => { let s = 0; for (let j = -k; j <= k; j++) s += m[wrap ? (i + j + n) % n : clamp(i + j, 0, n - 1)] ? 1 : 0; return s > k; }); };
// Podpora = nisko i nieruchomo względem ziemi; vx = prędkość chodu, bo klip idzie w miejscu.
function stance(F, key, vx, wrap) {
  const n = F.length, G = (i) => F[wrap ? (i + n) % n : clamp(i, 0, n - 1)][key], y0 = F.map((P) => bottom(P[key])).sort((a, b) => a - b)[Math.floor(n * 0.15)];
  return smoothMask(F.map((P, i) => { const a = point(G(i - 1), BALL), b = point(G(i + 1), BALL), dt = 2 / FPS; return bottom(P[key]) < y0 + 0.06 && Math.hypot((b[0] - a[0]) / dt + vx, (b[2] - a[2]) / dt) < 0.3 + 0.3 * vx; }), 2, wrap);
}
// Poprawka znana w podporze, a między podporami przechodząca płynnie.
function spread(e, wrap) { const n = e.length, near = (i, d) => { for (let k = 1; k <= n; k++) { const j = wrap ? (((i + d * k) % n) + n) % n : i + d * k; if (j < 0 || j >= n) return null; if (e[j]) return [k, e[j]]; } return null; }; return e.map((v, i) => { if (v) return v; const a = near(i, -1), b = near(i, 1); if (!a && !b) return [0, 0]; if (!a || !b) return (a ?? b)[1]; const k = ease(a[0] / (a[0] + b[0])); return [lerp(a[1][0], b[1][0], k), lerp(a[1][1], b[1][1], k)]; }); }
// Stojący i siedzący: w każdym odcinku podpory stopa stoi w jednym punkcie.
function stick(F, key, wrap) {
  const n = F.length, on = stance(F, key, 0, wrap); ground(F, key, on); if (!on.some(Boolean)) return; const first = on.every(Boolean) ? 0 : on.findIndex((v, i) => v && !(i ? on[i - 1] : wrap && on[n - 1])), e = Array(n).fill(null), seg = [];
  if (on.every(Boolean)) seg.push([0, n]); else for (let i = first, end = wrap ? first + n : n; i < end; i++) if (on[i % n]) { const a = i; while (i < end && on[i % n]) i++; seg.push([a, i]); }
  for (const [a, b] of seg) { const pts = []; for (let i = a; i < b; i++) pts.push(point(F[i % n][key], BALL)); const cx = median(pts.map((p) => p[0])), cz = median(pts.map((p) => p[2])); for (let i = a; i < b; i++) e[i % n] = [cx - pts[i - a][0], cz - pts[i - a][2]]; }
  spread(e, wrap).forEach((d, i) => { F[i][key].p = add(F[i][key].p, [d[0], 0, d[1]]); });
}

// ---------- ręce ----------
const TORSO = [[0.86, 1.02, 0.135, 0.175, 0], [1.02, 1.2, 0.125, 0.155, 1], [1.2, 1.44, 0.135, 0.165, 2]], buf = new Float32Array(192); // od i do wysokości w pozycji wyjściowej, półosie x i z, kość
function frames(P) { const j = solve(P, buf), M = (b) => [0, 1, 2].map((c) => [buf[b * 12 + c], buf[b * 12 + 4 + c], buf[b * 12 + 8 + c]]), t = (b) => [buf[b * 12 + 3], buf[b * 12 + 7], buf[b * 12 + 11]], G = [0, 1, 2, 4, 5].reduce((o, b) => ({ ...o, [b]: [M(b), t(b)] }), {}); return { j, to: (b, p) => app(T(G[b][0]), sub(p, G[b][1])), from: (b, p) => add(app(G[b][0], p), G[b][1]), elbow: (s) => add(app(G[4 + s][0], [0, J.elbowY, (s ? 1 : -1) * J.shoulderZ]), G[4 + s][1]) }; }
export function inside(B, p, pad) { let worst = 0, out = null; for (const [y0, y1, a, c, b] of TORSO) { const q = B.to(b, p); if (q[1] < y0 || q[1] > y1) continue; const r = Math.hypot(q[0] / (a + pad), q[2] / (c + pad)); if (r < 1 && 1 - r > worst) { worst = 1 - r; const k = 1 / Math.max(r, 0.15); out = B.from(b, [q[0] * k, q[1], q[2] * k]); } } return { worst, out }; }
function arms(F) { for (const P of F) for (let r = 0; r < 3; r++) for (const s of [0, 1]) { const A = P[ARMS[s]], B = frames(P), w = s ? B.j.handR : B.j.handL, e = B.elbow(s), h = inside(B, w, 0.035), g = inside(B, e, 0.045), f = mix(w, e, 0.5), m = inside(B, f, 0.03); if (h.out) A.to = h.out; else if (m.out) A.to = add(A.to, sub(m.out, f)); if (g.out) A.pole = add(A.pole, sub(g.out, e).map((v) => v * 6)); } }

// Łokcie: przy prawie prostej ręce kierunek łokcia z nagrania to szum i ramię potrafi przeskoczyć w jednej klatce. Im prostsza ręka, tym bliżej naturalnego kierunku (w tył i w dół), a całość jest wygładzona w czasie z wagą ugięcia.
export function elbows(F, wrap) {
  const n = F.length; for (const s of [0, 1]) {
    const L = F.map((P) => { const B = frames(P), A = P[ARMS[s]], sh = B.from(2, [0, J.shoulderY, (s ? 1 : -1) * J.shoulderZ]), l = sub(A.to, sh), len = Math.hypot(...l), u = l.map((v) => v / len), perp = (v) => { const q = sub(v, u.map((x) => x * dot3(u, v))), m = Math.hypot(...q); return m > 1e-4 ? q.map((x) => x / m) : [0, 0, 0]; }, w = ease(clamp((0.545 - len) / 0.06, 0.02)); return { d: perp(app(B.j.Rc, [-0.6, -0.5, (s ? 1 : -1) * 0.35])), p: perp(A.pole), w }; });
    F.forEach((P, i) => { let v = [0, 0, 0], g = 0; for (let k = -5; k <= 5; k++) { const q = L[wrap ? (i + k + n) % n : clamp(i + k, 0, n - 1)], h = Math.exp(-((k / 2.2) ** 2)), a = h * q.w, b = h * (1 - q.w) * 0.35; v = v.map((x, c) => x + q.p[c] * a + q.d[c] * b); g += a + b; } const m = Math.hypot(...v); P[ARMS[s]].pole = m > 0.05 * g ? v.map((x) => x / m) : L[i].d; });
  }
}

// ---------- pętle ----------
const V = (P) => [...P.hip, ...P.footL.p, ...P.footR.p, ...P.armL.to, ...P.armR.to, ...P.headAbs.map((v) => v * 0.2), ...P.pelvis.map((v) => v * 0.4), ...P.chest.map((v) => v * 0.3)], dist = (a, b) => { let d = 0; for (let i = 0; i < a.length; i++) d += (a[i] - b[i]) ** 2; return Math.sqrt(d); };
// Najlepszy odcinek o zadanej długości: koniec podobny do początku w położeniu i w ruchu, a po drodze nikt nie wstaje, nie odwraca się tyłem i nie odchodzi (LIMIT).
const LIMIT = { siedzi: { y: 0.09, yaw: 0.9, xz: 0.16 }, stoi: { y: 0.3, yaw: 1.3, xz: 0.4 } };
// Kolana: przy prawie prostej nodze kierunek kolana z nagrania to szum (udo obracało się tyłem do przodu), więc im prostsza noga, tym bliżej kierunku stopy i miednicy.
function knees(F, most) {
  for (const P of F) FEET.forEach(([k], i) => {
    const hj = add(P.hip, app(euler(P.pelvis), [0, 0, (i ? 1 : -1) * J.hipZ])), l = sub(P[k].p, hj), len = Math.hypot(...l), u = l.map((v) => v / len), perp = (v) => { const q = sub(v, u.map((x) => x * dot3(u, v))), n = Math.hypot(...q); return n > 1e-4 ? q.map((x) => x / n) : null; };
    const fy = toEuler(P[k].R)[0], py = P.pelvis[0], d = perp([Math.cos(fy) + Math.cos(py), 0, -Math.sin(fy) - Math.sin(py)]), r = perp(P[k].pole); if (!d) return; if (!r) { P[k].pole = d; return; }
    const c = [u[1] * d[2] - u[2] * d[1], u[2] * d[0] - u[0] * d[2], u[0] * d[1] - u[1] * d[0]], a = Math.atan2(dot3(r, c), dot3(r, d)), w = ease(clamp((0.985 - len / 0.835) / 0.075, 0, 1)) * (1 - ease(clamp((Math.abs(a) - 1.5) / 0.9, 0, 1))), t = clamp(a * w, -most, most);
    P[k].pole = d.map((v, j) => v * Math.cos(t) + c[j] * Math.sin(t));
  });
}
const dot3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
// Stopy, które przez cały klip stoją, trafiają tam, gdzie w zwykłym staniu z clips.js: przy przejściach między ruchami nic się nie ślizga.
const STAND = { footL: [0.035, -0.105, 0.2], footR: [-0.02, 0.105, -0.24] };
function plant(F) {
  const mid = FEET.map(([k]) => [median(F.map((P) => P[k].p[0])), median(F.map((P) => P[k].p[2])), median(F.map((P) => toEuler(P[k].R)[0]))]); if (FEET.some(([k], i) => F.some((P) => Math.hypot(P[k].p[0] - mid[i][0], P[k].p[2] - mid[i][1]) > 0.12))) return false;
  const leg = (d) => Math.sqrt(0.64 - (d / 2) ** 2), dy = leg(0.217) - leg(Math.min(0.8, Math.hypot(mid[0][0] - mid[1][0], mid[0][1] - mid[1][1])));
  for (const P of F) { FEET.forEach(([k], i) => { const c = STAND[k], e = toEuler(P[k].R); P[k].p = add(P[k].p, [c[0] - mid[i][0], 0, c[1] - mid[i][1]]); P[k].R = euler([e[0] + c[2] - mid[i][2], e[1], e[2]]); P[k].pole = app(euler([(c[2] - mid[i][2]) * 0.6, 0, 0]), P[k].pole); }); raise(P, dy); } return true;
}
function bestLoop(F, lo, hi, L) {
  const X = F.map(V), n = F.length, D = X.map((x, i) => X[Math.min(n - 1, i + 4)].map((v, k) => v - x[k])); let best = null;
  for (let i = 0; i < n - lo * FPS; i += 3) { const m = Array(4).fill(1e9), M = Array(4).fill(-1e9); for (let j = i; j < Math.min(n - 1, i + hi * FPS); j++) { const P = F[j]; [P.hip[1], P.pelvis[0], P.hip[0], P.hip[2]].forEach((v, k) => { m[k] = Math.min(m[k], v); M[k] = Math.max(M[k], v); }); if (M[0] - m[0] > L.y || M[1] - m[1] > L.yaw || Math.hypot(M[2] - m[2], M[3] - m[3]) > L.xz) break; if (j - i < lo * FPS || (j - i) % 3) continue; const g = dist(X[i], X[j]) + 0.6 * dist(D[i], D[j]), q = g - 0.02 * ((j - i) / FPS); if (!best || q < best.q) best = { q, i, j, gap: g }; } }
  if (!best) throw new Error('brak odcinka bez wstawania, obrotu i odchodzenia'); return best;
}
// Szeroki rozkrok z nagrania (serie 79 i 111): stopy o stałe przesunięcie bliżej siebie, a ciało wyżej o tyle, by kolana zostały jak były.
function narrow(F, want) { const c = [0, 2].map((k) => median(F.map((P) => P.footL.p[k] - P.footR.p[k]))), d = Math.hypot(...c); if (d <= want) return; const k = (1 - want / d) / 2, drop = (x) => Math.sqrt(Math.max(0.3, 0.8 ** 2 - (x / 2) ** 2)), dy = drop(want) - drop(d); for (const P of F) { P.footL.p = add(P.footL.p, [-c[0] * k, 0, -c[1] * k]); P.footR.p = add(P.footR.p, [c[0] * k, 0, c[1] * k]); raise(P, dy); } }
// Szew: ostatnie klatki przechodzą w te sprzed początku odcinka, więc pętla nie skacze.
function seam(F, i, j) { const out = F.slice(i, j).map((P) => structuredClone(P)), n = out.length, w = Math.min(14, Math.floor(n / 3)); for (let k = 0; k < w; k++) out[n - w + k] = mix(out[n - w + k], F[Math.max(0, i - w + k)], ease((k + 1) / (w + 1))); return out; }

const shift = (P, d) => { P.hip = add(P.hip, d); for (const k of ARMS) P[k].to = add(P[k].to, d); for (const [k] of FEET) P[k].p = add(P[k].p, [d[0], 0, d[2]]); return P; };
const raise = (P, dy) => { P.hip[1] += dy; for (const k of ARMS) P[k].to = add(P[k].to, [0, dy, 0]); };
const spin = (P, a) => { const Q = euler([-a, 0, 0]), r = (v) => app(Q, v), R = (M) => M.map(r), E = structuredClone(P); E.pelvis[0] -= a; E.headAbs[0] -= a; E.hip = r(P.hip); for (const [k] of FEET) E[k] = { p: r(P[k].p), R: R(P[k].R), pole: r(P[k].pole) }; for (const k of ARMS) E[k] = { to: r(P[k].to), pole: r(P[k].pole), handM: R(P[k].handM) }; return E; };
// Biodra nie wyżej, niż sięgają nogi.
const reachable = (F) => F.forEach((P) => { for (const [k, s] of FEET) { const h = add(P.hip, app(euler(P.pelvis), [0, 0, s * J.hipZ])), f = P[k].p, r2 = (f[0] - h[0]) ** 2 + (f[2] - h[2]) ** 2, top = f[1] + Math.sqrt(Math.max(0.05, 0.832 ** 2 - r2)); if (h[1] > top) raise(P, Math.max(-0.15, top - h[1])); } });

// ---------- chód ----------
// Jeden cykl w miejscu, od postawienia prawej stopy; podpora leży na linii 0,275·krok − krok·u, jak w clips.js.
function gait(F) {
  // Okres szukany w całym nagraniu, nie tylko od kroku do kroku, więc wystarczy jeden pełny cykl.
  const n = F.length, X = F.map((P) => V(shift(structuredClone(P), [-P.hip[0], 0, -P.hip[2]]))), D = X.map((x, i) => X[Math.min(n - 1, i + 3)].map((v, k) => v - x[k])), turn = (a, b) => Math.abs(Math.atan2(Math.sin(b - a), Math.cos(b - a))), swings = (i, j) => { let c = 0, up = null; for (let k = i; k < j; k++) { const d = F[k].footR.p[0] - F[k].footL.p[0], q = d > 0.06 ? 1 : d < -0.06 ? -1 : 0; if (q && q !== up) { if (up !== null) c++; up = q; } } return c; };
  let best = null; for (let i = 0; i < n - 12; i++) for (let j = i + 13; j < Math.min(n, i + 78); j++) { const d = Math.hypot(F[j].hip[0] - F[i].hip[0], F[j].hip[2] - F[i].hip[2]); if (d < 0.35) continue; const g = dist(X[i], X[j]) + 0.7 * dist(D[i], D[j]) + 0.6 * turn(F[i].pelvis[0], F[j].pelvis[0]) + 0.004 * (j - i) + (d / (j - i) < 0.012 ? 0.3 : 0); if (best && g >= best.g) continue; const c = swings(i, j); if (c < 1 || c > 2) continue; best = { i, j, g }; }
  if (!best) throw new Error('nie widzę pełnego kroku'); const { i, j, g } = best, d = sub(F[j].hip, F[i].hip), a = Math.atan2(-d[2], d[0]), S = Math.hypot(d[0], d[2]), m = j - i, w = Math.min(6, i, m >> 2), o = spin(F[i], a).hip;
  const get = (k) => { const P = spin(F[k], a), x = P.hip[0] - o[0] - (S * (k - i)) / m, z = P.hip[2] - o[2]; return shift(P, [clamp(x, -0.07, 0.07) - P.hip[0], 0, clamp(z, -0.1, 0.1) - P.hip[2]]); }, out = []; for (let k = i; k < j; k++) out.push(get(k)); for (let k = 0; k < w; k++) out[m - w + k] = mix(out[m - w + k], get(i - w + k), ease((k + 1) / (w + 1)));
  const zs = out.map((P) => P.hip[2]), z = (Math.min(...zs) + Math.max(...zs)) / 2; out.forEach((P) => shift(P, [0, 0, -z]));
  const on = stance(out, 'footR', (S * FPS) / m, true); let hit = 0, len = -1; for (let q = 0; q < m; q++) if (on[q] && !on[(q + m - 1) % m]) { let c = 0; while (c < m && on[(q + c) % m]) c++; if (c > len) { len = c; hit = q; } } return { F: [...out.slice(hit), ...out.slice(0, hit)], stride: S, gap: g };
}
// Kilka różnych kroków pod rząd (cykle=4): C pełnych cykli od jednego wykroku prawej stopy do następnego, każdy sprowadzony do tej samej liczby klatek i tej samej długości kroku.
function gaits(F, C, most = 0.42) {
  const n = F.length, W = 14, dir = F.map((_, i) => { const a = F[Math.max(0, i - W)].hip, b = F[Math.min(n - 1, i + W)].hip, d = [b[0] - a[0], b[2] - a[2]], l = Math.hypot(...d) || 1; return [d[0] / l, d[1] / l]; });
  const fwd = F.map((P, i) => (P.footR.p[0] - P.hip[0]) * dir[i][0] + (P.footR.p[2] - P.hip[2]) * dir[i][1]), top = []; for (let i = 4; i < n - 4; i++) { let is = fwd[i] > 0.1; for (let k = -9; k <= 9 && is; k++) if (fwd[clamp(i + k, 0, n - 1)] > fwd[i] || (k < 0 && fwd[clamp(i + k, 0, n - 1)] === fwd[i])) is = false; if (is) { const a = fwd[i - 1], b = fwd[i], c = fwd[i + 1], q = a - 2 * b + c; top.push(i + (q ? clamp((a - c) / (2 * q), -0.5, 0.5) : 0)); } }
  const H = (t) => at(F, t).hip, way = (i) => { const a = H(top[i]), b = H(top[i + 1]); return [b[0] - a[0], b[2] - a[2]]; }, ang = (d) => Math.atan2(-d[1], d[0]), wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)); let best = null;
  for (let i = 0; i + C < top.length; i++) {
    const L = Array.from({ length: C }, (_, c) => top[i + c + 1] - top[i + c]), D = L.map((_, c) => way(i + c)), S = D.map((d) => Math.hypot(...d)), A = D.map(ang), mL = median(L), mS = median(S); if (L.some((l) => l < 18 || l > 60 || Math.abs(l / mL - 1) > 0.14) || S.some((l) => l < 0.6 || Math.abs(l / mS - 1) > 0.17)) continue;
    const turn = Math.max(...A.map((a) => Math.abs(wrap(a - A[0])))); if (turn > most) continue; const still = (t, a) => { const P = spin(at(F, t), a); return V(shift(P, [-P.hip[0], 0, -P.hip[2]])); }, a0 = A[0], a1 = A[C - 1], b = i + C; let g = dist(still(top[i], a0), still(top[b], a1)); if (top[i] > 3) g += 0.6 * dist(still(top[i] - 3, a0), still(top[b] - 3, a1)); g += turn * 0.4; if (!best || g < best.g) best = { i, g, A, S, L };
  }
  if (!best) throw new Error(`nie ma ${C} równych kroków pod rząd (wykroków ${top.length})`);
  const { i, g, A, S, L } = best, M = Math.round(L.reduce((q, v) => q + v, 0) / C), mS = S.reduce((q, v) => q + v, 0) / C, turnTo = A.map((a) => A[0] + wrap(a - A[0])), get = (u) => { // u = numer cyklu z ułamkiem; poza odcinkiem idzie tempem skrajnego cyklu
    const c = clamp(Math.floor(u), 0, C - 1), t = clamp(top[i + c] + (u - c) * L[c], 0, n - 1), e = clamp(u - 0.5, 0, C - 1), k = Math.min(C - 1, Math.floor(e) + 1), a = lerp(turnTo[Math.floor(e)], turnTo[k], e - Math.floor(e)), p0 = H(top[i + c]), d = way(i + c), P = at(F, t), h = [P.hip[0] - p0[0] - d[0] * (u - c), P.hip[2] - p0[2] - d[1] * (u - c)], o = spin(P, a), x = h[0] * Math.cos(turnTo[c]) - h[1] * Math.sin(turnTo[c]), z = h[0] * Math.sin(turnTo[c]) + h[1] * Math.cos(turnTo[c]); return shift(o, [clamp(x, -0.07, 0.07) - o.hip[0], 0, clamp(z, -0.1, 0.1) - o.hip[2]]); };
  return { get, C, L: M, S: mS, g, w: Math.min(8, Math.floor(top[i])) };
}
// Kawałki tej samej osoby (np. 39_04*2+39_14*2) jeden za drugim: koniec każdego przechodzi w to, co było przed początkiem następnego, a ostatni w pierwszy.
function chain(Q) {
  const C = Q.reduce((q, p) => q + p.C, 0), avg = (k) => Q.reduce((q, p) => q + p[k] * p.C, 0) / C, M = Math.round(avg('L')), S = avg('S'), mid = (p) => { const z = Array.from({ length: p.C * M }, (_, k) => p.get(k / M).hip[2]); return (Math.min(...z) + Math.max(...z)) / 2; }, Z = Q.map(mid), get = (q, u) => shift(Q[q].get(u), [0, 0, -Z[q]]), out = []; let gap = 0;
  Q.forEach((p, q) => { const nx = (q + 1) % Q.length, w = Q[nx].w, part = Array.from({ length: p.C * M }, (_, k) => get(q, k / M)), n = part.length; gap = Math.max(gap, dist(V(get(q, p.C)), V(get(nx, 0)))); for (let k = 0; k < w; k++) part[n - w + k] = mix(part[n - w + k], get(nx, (k - w) / M), ease((k + 1) / (w + 1))); out.push(...part); });
  const m = out.length, on = stance(out, 'footR', (S * FPS) / M, true); let hit = 0, len = -1; for (let q = 0; q < m; q++) if (on[q] && !on[(q + m - 1) % m]) { let c = 0; while (c < m && on[(q + c) % m]) c++; if (c > len) { len = c; hit = q; } } return { F: [...out.slice(hit), ...out.slice(0, hit)], stride: S, gap };
}
function walkFeet(F, S, C = 1) {
  const n = F.length, M = n / C, vx = (S * FPS) / M, info = {};
  for (const key of ['footR', 'footL']) {
    const on = stance(F, key, vx, true); ground(F, key, on); if (C > 1) { info[key] = many(F, key, on, S, C); continue; } const len = on.filter(Boolean).length / n; if (len < 0.2) throw new Error('stopa nie ma podpory');
    let hit = 0, run = -1; for (let q = 0; q < n; q++) if (on[q] && !on[(q + n - 1) % n]) { let c = 0; while (c < n && on[(q + c) % n]) c++; if (c > run) { run = c; hit = q; } } for (let i = 0; i < n; i++) on[i] = ((i - hit + n) % n) < run; // jedna podpora na krok, bez przypadkowych muśnięć
    const z = median(F.filter((_, i) => on[i]).map((P) => point(P[key], BALL)[2])), line = (i) => S * 0.275 + BALL[0] - (S * ((i - hit + n) % n)) / n, e = F.map((P, i) => { if (!on[i]) return null; const b = point(P[key], BALL); return [line(i) - b[0], (z - b[2]) * 0.8]; });
    info[key] = { hit: hit / n, len, fix: median(e.filter(Boolean).map((v) => v[0])), e: spread(e, true) };
  }
  const all = (info.footR.fix + info.footL.fix) / 2; F.forEach((P, i) => { P.hip[0] += all; for (const k of ARMS) P[k].to[0] += all; for (const [k] of FEET) P[k].p = add(P[k].p, [info[k].e[i][0], 0, info[k].e[i][1]]); }); return info; // biodra idą za średnią poprawką, więc zostają nad stopami
}
// Jedna podpora na każdy z C cykli, każda na własnej linii: stopa idzie do tyłu dokładnie tempem chodu.
function many(F, key, on, S, C) {
  const n = F.length, M = n / C, runs = []; for (let q = 0; q < n; q++) if (on[q] && !on[(q + n - 1) % n]) { let c = 0; while (c < n && on[(q + c) % n]) c++; runs.push([q, c]); } if (!runs.length) throw new Error('stopa nie ma podpory'); const h0 = runs.reduce((a, b) => (b[1] > a[1] ? b : a))[0], off = (a, b) => { const d = (((a - b) % n) + n) % n; return d > n / 2 ? d - n : d; }, e = Array(n).fill(null), all = []; let sum = 0;
  for (let c = 0; c < C; c++) { const own = runs.filter(([q]) => Math.abs(off(q, h0 + c * M)) < M * 0.3).sort((a, b) => b[1] - a[1])[0]; if (!own || own[1] < M * 0.2) throw new Error('stopa nie ma podpory w każdym kroku'); sum += own[1]; for (let k = 0; k < own[1]; k++) { const i = (own[0] + k) % n, b = point(F[i][key], BALL); all.push(b[2]); e[i] = [S * 0.275 + BALL[0] - (S * k) / M - b[0], b[2]]; } }
  const z = median(all); for (let i = 0; i < n; i++) if (e[i]) e[i][1] = (z - e[i][1]) * 0.6; return { hit: h0 / n, len: sum / n, fix: median(e.filter(Boolean).map((v) => v[0])), e: spread(e, true) };
}
// Wersja krótkim krokiem (SHORT z clips.js): stopy bliżej i niżej, wymach o połowę mniejszy.
const SHORT = 0.55;
function short(F) {
  const mean = F.reduce((s, P, i) => (i ? mix(s, P, 1 / (i + 1)) : structuredClone(P)), null);
  return F.map((P) => { const E = mix(P, mean, 0.45); E.hip = [P.hip[0] * SHORT, P.hip[1], P.hip[2]]; let top = P.hip[1] + 0.03;
    for (const [k, s] of FEET) { const e = toEuler(P[k].R), b = point(P[k], BALL); E[k].R = euler([e[0], e[1] * 0.5, e[2]]); E[k].p = [0, 0, 0]; const o = app(E[k].R, BALL); E[k].p = [(b[0] - BALL[0]) * SHORT + BALL[0] - o[0], -bottom(E[k]) + Math.max(0, bottom(P[k])) * 0.7, b[2] - o[2]]; const h = add(E.hip, app(euler(E.pelvis), [0, 0, s * J.hipZ])); top = Math.min(top, E[k].p[1] + Math.sqrt(0.826 ** 2 - (E[k].p[0] - h[0]) ** 2 - (E[k].p[2] - h[2]) ** 2) - h[1] + E.hip[1]); }
    const dy = top - E.hip[1]; E.hip[1] = top; for (const k of ARMS) E[k].to[1] += dy; return E; });
}

const fixR = (P) => { for (const [k] of FEET) P[k].R = ortho(P[k].R); for (const k of ARMS) P[k].handM = ortho(P[k].handM); return P; };
const resample = (F, n, wrap) => { const G = wrap ? [...F, F[0]] : F; return Array.from({ length: n + 1 }, (_, i) => fixR(at(G, (i / n) * (G.length - 1)))); };

// ---------- próba ----------
export function check(c) {
  const R = c.rows, bad = [], n = R.length - 1, dt = (c.dur * (c.cykle ?? 1)) / n, v = c.stride ? c.stride / c.dur : 0, jo = []; let slip = 0, time = 0, inn = 0, jump = 0, under = 0, bend = 0;
  for (const P of R) { const B = frames(P); jo.push(B.j); for (const s of [0, 1]) { inn = Math.max(inn, inside(B, s ? B.j.handR : B.j.handL, 0).worst, inside(B, B.elbow(s), 0).worst); const f = P[FEET[s][0]]; under = Math.min(under, bottom(f)); bend = Math.max(bend, Math.hypot(...sub(f.p, s ? B.j.footR : B.j.footL))); } }
  for (let i = 1; i <= n; i++) { for (const k of ['handL', 'handR', 'neck', 'footL', 'footR']) jump = Math.max(jump, Math.hypot(...sub(jo[i][k], jo[i - 1][k])) / dt); for (const [k] of FEET) { const a = point(R[i - 1][k], BALL), b = point(R[i][k], BALL); if (a[1] < 0.006 && b[1] < 0.006) { slip += Math.hypot(b[0] - a[0] + v * dt, b[2] - a[2]); time += dt; } } }
  const S = time ? slip / time : 0; if (![...jo.flatMap((j) => [...j.handL, ...j.handR, ...j.neck, ...j.footL, ...j.footR])].every(Number.isFinite)) bad.push('NaN'); if (S > (v ? 0.12 : 0.06)) bad.push(`poślizg ${(S * 100).toFixed(0)} cm/s`); if (inn > 0.3) bad.push(`ręka w tułowiu ${inn.toFixed(2)}`); if (under < -0.02) bad.push(`stopa pod ziemią ${(under * 100).toFixed(0)} cm`); if (jump > (v ? 11 : c.kind === 'tor' ? 10.5 : 7.5)) bad.push(`skok ${jump.toFixed(1)} m/s`); if (bend > 0.09) bad.push(`noga za krótka o ${(bend * 100).toFixed(0)} cm`); const hips = median(R.map((P) => P.hip[1])), yaw = R.map((P) => P.pelvis[0]); if (c.kind !== 'siedzi' && !c.nisko && hips < 0.83) bad.push(`w kucki, biodra ${hips.toFixed(2)}`); if (c.once && Math.max(...yaw) - Math.min(...yaw) > 1.6) bad.push('odwraca się tyłem'); if (!c.once && c.gap > (v ? 0.75 : 0.62)) bad.push(`szew ${c.gap.toFixed(2)}`);
  return { bad, slip: S, inn, jump, under, bend };
}

// ---------- spis: id | plik | rodzaj (chod, stoi, siedzi, raz, gest) | nazwa | opcje (od= do= min= max= w sekundach, n= klatek, mimo = przyjmij mimo próby) ----------
export const list = () => readFileSync(`${ROOT}scripts/ruch-spis.txt`, 'utf8').split('\n').filter((l) => l.trim() && !l.startsWith('#')).map((l) => { const [id, file, kind, name, o = ''] = l.split('|').map((s) => s.trim()); return { id, file, kind, name, ...Object.fromEntries(o.split(/\s+/).filter(Boolean).map((q) => { const [k, v = '1'] = q.split('='); return [k, isNaN(+v) ? v : +v]; })) }; });
function walk(d, { F, stride, gap }) { const C = d.cykle ?? 1; walkFeet(F, stride, C); reachable(F); knees(F, 0.5); arms(F); if (d.lok) { elbows(F, true); arms(F); } const low = short(F), n = (d.n ?? 28) * C; knees(low, 0.5); arms(low); return { ...d, stride, dur: F.length / C / FPS, gap, rows: resample(F, n, true), low: resample(low, n, true) }; }
// Gest nakładany w grze na dowolny chód: liczy się góra ciała, a na początku i końcu (we=, wy= w sekundach) poza przechodzi w zwykłe stanie z opuszczonymi rękami.
let REST; export const rest = () => { if (REST) return REST; const F = load('rocketbox/m.glb#idle', 0, 4), a = F.reduce((q, P) => q + P.pelvis[0], 0) / F.length, m = F.map((P) => spin(P, a)).reduce((q, P, i) => (i ? mix(q, P, 1 / (i + 1)) : P)); shift(m, [-(m.footL.p[0] + m.footR.p[0]) / 2, 0, -(m.footL.p[2] + m.footR.p[2]) / 2]); plant([m]); return (REST = fixR(m)); };
function gest(d, F0) {
  const n = F0.length, a = Math.atan2(F0.reduce((s, P) => s + Math.sin(P.pelvis[0]), 0), F0.reduce((s, P) => s + Math.cos(P.pelvis[0]), 0)), Z = rest(), we = Math.round((d.we ?? 0.4) * FPS), wy = Math.round((d.wy ?? 0.5) * FPS);
  if (F0[0].pal) Z.pal = F0[0].pal.map(() => 0.35); else delete Z.pal; const F = F0.map((P, i) => { const Q = spin(P, a); shift(Q, [Z.hip[0] - Q.hip[0], 0, Z.hip[2] - Q.hip[2]]); raise(Q, Z.hip[1] - Q.hip[1]); Q.spine = add(Q.spine, [Q.pelvis[0] * 0.5, Q.pelvis[1] - Z.pelvis[1], Q.pelvis[2] - Z.pelvis[2]]); Q.pelvis = [Q.pelvis[0] * 0.5, Z.pelvis[1], Z.pelvis[2]]; for (const [k] of FEET) Q[k] = structuredClone(Z[k]); const w = Math.min(ease(clamp(i / we)), ease(clamp((n - 1 - i) / wy))); return fixR(mix(Z, Q, w)); });
  arms(F); if (d.lok) { elbows(F, false); arms(F); } const dur = (n - 1) / FPS; return { ...d, dur, gap: 0, once: true, fixed: true, rows: resample(F, d.n ?? clamp(Math.round(dur * 12), 20, 72), false) };
}
// Ruch z drogą (rusza, staje, zawraca, podchodzi): klatki zostają w miejscu i patrzą przed siebie, a droga i obrót idą osobno w `tor` (co klatkę [do przodu, w prawo, obrót w lewo] w cm i setnych radiana, od początku klipu). Razem dają nagranie, więc stopy się nie ślizgają.
function start(F) { const { k, X, o } = F.uklad, [x, , z] = F[0].hip, y = F[0].pelvis[0], R = [-X[2], X[0]], f = [Math.cos(y) * X[0] - Math.sin(y) * R[0], Math.cos(y) * X[2] - Math.sin(y) * R[1]]; return { k, p: [o[0] + (x * X[0] + z * R[0]) / k, o[2] + (x * X[2] + z * R[1]) / k], f }; }
// Para: gdzie stoi druga osoba na początku klipu [do przodu, w prawo, obrót w lewo], w cm i setnych radiana, w układzie pierwszej.
function para(d, F0) { const A = start(F0), B = start(load(d.para.split(':')[1], d.od ?? 0.15, d.do ?? Infinity)), k = (A.k + B.k) / 2, v = [(B.p[0] - A.p[0]) * k, (B.p[1] - A.p[1]) * k], [c, s] = A.f; return [d.para.split(':')[0], Math.round((v[0] * c + v[1] * s) * 100), Math.round((-v[0] * s + v[1] * c) * 100), Math.round(Math.atan2(-(c * B.f[1] - s * B.f[0]), c * B.f[0] + s * B.f[1]) * 100)]; }
function tor(d, F0) {
  const yaw = F0[0].pelvis[0], F = F0.map((P) => spin(P, yaw)), mv = [-F[0].hip[0], 0, -F[0].hip[2]]; F.forEach((P) => shift(P, mv)); for (const [k] of FEET) stick(F, k, false); reachable(F); knees(F, 0.6); arms(F); if (d.lok) { elbows(F, false); arms(F); }
  const N = F.length, G = (get) => F.map((_, i) => { let v = 0, g = 0; for (let k = -9; k <= 9; k++) { const q = Math.exp(-((k / 5) ** 2)); v += q * get(F[clamp(i + k, 0, N - 1)]); g += q; } return v / g; }), X = G((P) => P.hip[0]), Z = G((P) => P.hip[2]), Y = G((P) => P.pelvis[0]), n = d.n ?? clamp(Math.round((N / FPS) * 12), 16, 120);
  const swiat = resample(F, n, false), at1 = (l, i) => { const x = (i / n) * (N - 1), a = Math.min(N - 2, Math.floor(x)); return lerp(l[a], l[a + 1], x - a); }, T = swiat.map((_, i) => [at1(X, i), at1(Z, i), at1(Y, i)]), rows = swiat.map((P, i) => fixR(spin(shift(structuredClone(P), [-T[i][0], 0, -T[i][1]]), T[i][2])));
  return { ...d, dur: (N - 1) / FPS, gap: 0, once: true, fixed: false, rows, swiat, ...(d.para ? { para: para(d, F0) } : {}), tor: T.map(([x, z, y]) => [Math.round((x - T[0][0]) * 100), Math.round((z - T[0][1]) * 100), Math.round((y - T[0][2]) * 100)]) };
}
export function make(d) {
  if (d.kind === 'chod' && d.file.includes('*')) { const Q = d.file.split('+').map((q) => { const [f, c] = q.split('*'); return gaits(load(f, d.od ?? 0.15, d.do ?? Infinity), +c, d.skret); }); d = { ...d, cykle: Q.reduce((s, q) => s + q.C, 0) }; return walk(d, chain(Q)); }
  const F0 = load(d.file, d.od ?? 0.15, d.do ?? Infinity); if (F0.length < 15) throw new Error('za krótkie nagranie');
  if (d.kind === 'gest') return gest(d, F0);
  if (d.kind === 'chod') return walk(d, d.cykle > 1 ? chain([gaits(F0, d.cykle, d.skret)]) : gait(F0));
  if (d.kind === 'tor') return tor(d, F0);
  const sits = d.kind === 'siedzi', wrap = d.kind !== 'raz'; let F, gap = 0; if (wrap) { const q = bestLoop(F0, Math.min(d.min ?? 4, (F0.length / FPS) * 0.6), d.max ?? 11, d.luz ? Object.fromEntries(Object.entries(LIMIT[d.kind]).map(([k, v]) => [k, v * d.luz])) : LIMIT[d.kind]); gap = q.gap; F = seam(F0, q.i, q.j); } else F = F0;
  const yaw = wrap ? Math.atan2(F.reduce((s, P) => s + Math.sin(P.pelvis[0]), 0), F.reduce((s, P) => s + Math.cos(P.pelvis[0]), 0)) : F[0].pelvis[0]; F = F.map((P) => spin(P, yaw));
  const mid = (i) => (sits ? median(F.map((P) => P.hip[i])) : wrap ? median(F.map((P) => (P.footL.p[i] + P.footR.p[i]) / 2)) : (F[0].footL.p[i] + F[0].footR.p[i]) / 2), move = [-mid(0), sits ? 0.533 - median(F.map((P) => P.hip[1])) : 0, -mid(2)]; F.forEach((P) => shift(P, move)); // siedzący: biodra w (0, 0) na siedzisku 45 cm, stojący: stopy
  const fixed = !sits && plant(F); if (!sits && !fixed) narrow(F, d.stopy ?? 0.3); for (const [k] of FEET) stick(F, k, wrap); reachable(F); knees(F, sits ? 1.4 : 0.6); arms(F); if (d.lok) { elbows(F, wrap); arms(F); } const dur = F.length / FPS, n = d.n ?? clamp(Math.round(dur * (sits ? 6 : 8)), 16, 96); return { ...d, dur, gap, once: !wrap, fixed, rows: resample(F, n, wrap) };
}
// Policzony klip zostaje w robocze/zachowania/klipy; przelicza się po zmianie jego wiersza w spisie albo skryptów. `part` = [nr, z ilu], żeby liczyć w kilku procesach.
const CACHE = `${ROOT}robocze/zachowania/klipy/`, VERSION = ['./ruch.mjs', './bvh.mjs', '../src/people/rig.js'].map((f) => readFileSync(new URL(f, import.meta.url), 'utf8').replace(/\/\/ BEZ PRZELICZANIA[\s\S]*/, '')).join();
export function one(d) {
  const f = `${CACHE}${d.id}.json`, key = createHash('md5').update(VERSION + JSON.stringify(d)).digest('hex'); if (existsSync(f)) { const c = JSON.parse(readFileSync(f)); if (c.key === key) return c; } let c;
  try { const m = make(d), r = check(m.swiat ? { ...m, rows: m.swiat, once: false } : m); delete m.swiat; c = { key, clip: m, r, line: `${m.dur.toFixed(1)} s${m.stride ? `, krok ${m.stride.toFixed(2)} m, ${(m.stride / m.dur).toFixed(2)} m/s` : ''}, szew ${m.gap.toFixed(2)}, poślizg ${(r.slip * 100).toFixed(1)} cm/s, ręka ${r.inn.toFixed(2)}${r.bad.length ? ` | ${r.bad.join(', ')}` : ''}` }; } catch (e) { c = { key, line: e.message }; }
  mkdirSync(CACHE, { recursive: true }); writeFileSync(f, JSON.stringify(c, (k, v) => (typeof v === 'number' ? Math.round(v * 1e5) / 1e5 : v))); return c;
}
export function build(ids, part = [0, 1]) { const out = [], drop = []; list().forEach((d, i) => { if ((ids.length && !ids.includes(d.id)) || i % part[1] !== part[0]) return; const c = one(d), ok = c.clip && (!c.r.bad.length || !!d.mimo); (ok ? out : drop).push(c.clip); console.log(`${ok ? 'OK  ' : 'NIE '} ${d.id} ${d.name} [${d.file}] ${c.line}`); }); return { out, drop }; }
// BEZ PRZELICZANIA: poniżej nic nie zmienia klatek
// Która ręka unosi się w geście: P, L albo PL.
const reka = (c) => { const h = (k) => { const l = c.rows.map((P) => P[k].to[1]); return Math.max(...l) - l[0] > 0.18; }; return (h('armR') ? 'P' : '') + (h('armL') ? 'L' : ''); };
const opis = (c, row) => ({ id: c.id, name: c.name, src: c.file, kind: c.kind, row, n: c.rows.length - 1, dur: +c.dur.toFixed(3), stride: +(c.stride ?? 0).toFixed(3), low: c.low ? c.rows.length : 0, once: !!c.once, seat: c.kind === 'siedzi', fixed: !!c.fixed, ...(c.cykle > 1 ? { cykle: c.cykle } : {}), ...(c.tor ? { tor: c.tor.flat() } : {}), ...(c.para ? { para: c.para } : {}), ...(c.reka ?? (/^(zg|r)[A-Zg]/.test(c.id) && c.kind !== 'chod' && reka(c)) ? { reka: c.reka ?? reka(c) } : {}) });
// Opis odskoku z drogi klipu: ruszenie = pierwsza chwila z prędkością ponad 1/4 największej, lądowanie = ostatnia chwila ponad 0,25 m/s.
const chwile = (c) => { const T = c.tor, n = T.length - 1, dt = c.dur / n, [f, r] = T[n].map((v) => v / 100), v = T.slice(1).map((q, i) => Math.hypot(q[0] - T[i][0], q[1] - T[i][1]) / 100 / dt), most = Math.max(...v), R = Math.hypot(f, r) > 0.15 ? r : T.reduce((q, e) => (Math.abs(e[1]) > Math.abs(q) ? e[1] : q), 0), a = v.findIndex((q) => q > most / 4), b = v.length - 1 - [...v].reverse().findIndex((q) => q > 0.25), t = (i) => +(i * dt).toFixed(2); return { przes: [f, r], wybicie: t(a), ...(b < n - 1 ? { ladowanie: t(b + 1) } : {}), strona: Math.abs(R) >= Math.abs(f) * 0.6 ? (R > 0 ? 'P' : 'L') : f < 0 ? 'tyl' : 'przod', lustro: true }; };
if (process.argv[1]?.endsWith('/ruch.mjs')) {
  const [cmd, ...a] = process.argv.slice(2);
  if (cmd === 'przeglad') { for (const f of a.length ? a : readdirSync(`${BASE}cmu`).filter((f) => f.endsWith('.bvh')).map((f) => f.slice(0, -4))) try { const s = survey(f); console.log(`${f} ${s.kind} ${s.sec.toFixed(1)}s v${s.v.toFixed(2)} b${s.hip.toFixed(2)} nisko${(s.low * 100).toFixed(0)}% d${s.hand.toFixed(2)}`); } catch (e) { console.log(`${f} BŁĄD ${e.message}`); } }
  else if (cmd === 'czesc') build([], [+a[0] - 1, +a[1]]);
  else if (cmd === 'buduj' || cmd === 'wydaj') {
    const to = cmd === 'wydaj' ? a.shift().replace(/\/?$/, '/') : ROOT, save = cmd === 'wydaj' || !a.length; // wydaj <katalog> <id…>: sama porcja klipów do osobnego katalogu
    const { out, drop } = build(a), rows = out.reduce((s, c) => s + c.rows.length + (c.low?.length ?? 0), 0), data = new Int16Array(rows * POSE); let row = 0;
    const clips = out.map((c) => { const o = opis(c, row); for (const P of [...c.rows, ...(c.low ?? [])]) packPose(P, data, row++ * POSE); return o; });
    if (save) { for (const d of ['public/ruchy', 'src/people']) mkdirSync(to + d, { recursive: true }); writeFileSync(`${to}public/ruchy/klipy.bin`, Buffer.from(data.buffer)); writeFileSync(`${to}src/people/nagrania-spis.js`, `// Plik generowany: node scripts/ruch.mjs buduj. Ruchy z nagrań CMU, 100STYLE i Quaternius (docs/ruch-zrodla.md); klatki leżą w public/ruchy/klipy.bin.\nexport const WIERSZE = ${rows};\nexport const NAGRANIA = [\n${clips.map((c) => `  ${JSON.stringify(c)},`).join('\n')}\n];\n`); }
    console.log(`klipów ${out.length}, odrzuconych ${drop.length}, wierszy ${rows}, plik ${(data.byteLength / 1024).toFixed(0)} kB, w teksturze ${((rows * 384) / 1048576).toFixed(2)} MB`);
  } else if (cmd === 'dodaj') { // dodaj <id…>: nowe klipy na koniec plików gry, dotychczasowe zostają co do bajtu
    const S = `${ROOT}src/people/nagrania-spis.js`, B = `${ROOT}public/ruchy/klipy.bin`, old = readFileSync(S, 'utf8'), bin = readFileSync(B); let row = +old.match(/WIERSZE = (\d+)/)[1]; if (bin.length !== row * POSE * 2) throw new Error('spis nie pasuje do pliku klipów'); const { out } = build(a.filter((id) => !old.includes(`"id":"${id}"`))), start = row, rows = out.reduce((s, c) => s + c.rows.length + (c.low?.length ?? 0), 0), data = new Int16Array(rows * POSE);
    const lines = out.map((c) => { const o = opis(c, row); for (const P of [...c.rows, ...(c.low ?? [])]) packPose(P, data, (row++ - start) * POSE); return `  ${JSON.stringify(o)},\n`; }); writeFileSync(B, Buffer.concat([bin, Buffer.from(data.buffer)])); writeFileSync(S, old.replace(/WIERSZE = \d+/, `WIERSZE = ${row}`).replace(/\];\s*$/, `${lines.join('')}];\n`)); console.log(`dodane ${out.length}, wierszy ${row}, plik ${((row * POSE * 2) / 1024).toFixed(0)} kB`);
  } else if (cmd === 'lokcie') { // lokcie <id chodu…>: wygładza kierunek łokci wprost w klipy.bin, reszta liczb zostaje co do bitu
    const { NAGRANIA } = await import('../src/people/nagrania-spis.js'), B = `${ROOT}public/ruchy/klipy.bin`, bin = readFileSync(B), data = new Int16Array(bin.buffer.slice(bin.byteOffset, bin.byteOffset + bin.length));
    for (const id of a) { const c = NAGRANIA.find((q) => q.id === id); if (!c?.stride) throw new Error(`nie ma chodu ${id}`); for (const [from, len] of [[c.row, c.n], [c.row + c.n + 1, c.low ? c.low - 1 : 0]]) { if (!len) continue; const F = Array.from({ length: len }, (_, i) => readPose(data, (from + i) * POSE)); elbows(F, true); for (let i = 0; i <= len; i++) for (const [k, o] of [['armL', 36], ['armR', 45]]) F[i % len][k].pole.forEach((v, x) => { data[(from + i) * POSE + o + x] = Math.round(v * 5000); }); } }
    writeFileSync(B, Buffer.from(data.buffer)); console.log(`łokcie: ${a.length} klipów`);
  } else if (cmd === 'zycie') { // osobny plik, ten sam zapis co klipy.bin; numery wierszy liczone od zera
    const { out } = build(list().filter((d) => /^zg?[A-Z]/.test(d.id)).map((d) => d.id)), data = new Int16Array(out.reduce((s, c) => s + c.rows.length + (c.low?.length ?? 0), 0) * POSE); let row = 0;
    const clips = out.map((c) => { const o = opis(c, row); for (const P of [...c.rows, ...(c.low ?? [])]) packPose(P, data, row++ * POSE); return o; }); writeFileSync(`${ROOT}public/ruchy/zycie.bin`, Buffer.from(data.buffer)); writeFileSync(`${ROOT}src/people/zycie-spis.js`, `// Plik generowany: node scripts/ruch.mjs zycie. Ruchy z życia miasta (docs/ruch-zrodla.md); klatki leżą w public/ruchy/zycie.bin, w tym samym zapisie co klipy.bin.\nexport const WIERSZE_ZYCIE = ${row};\nexport const ZYCIE = [\n${clips.map((c) => `  ${JSON.stringify(c)},`).join('\n')}\n];\n`); console.log(`życie: klipów ${out.length}, wierszy ${row}, plik ${(data.byteLength / 1024).toFixed(0)} kB`);
  } else if (cmd === 'paczka') { // osobny plik, ten sam zapis co klipy.bin; numery wierszy liczone od zera
    const { out } = build(list().filter((d) => d.paczka).map((d) => d.id)), data = new Int16Array(out.reduce((s, c) => s + c.rows.length + (c.low?.length ?? 0), 0) * POSE); let row = 0;
    const clips = out.map((c) => { const o = opis(c, row); for (const P of [...c.rows, ...(c.low ?? [])]) packPose(P, data, row++ * POSE); return o; }); writeFileSync(`${ROOT}public/ruchy/paczka.bin`, Buffer.from(data.buffer)); writeFileSync(`${ROOT}src/people/paczka-spis.js`, `// Plik generowany: node scripts/ruch.mjs paczka. Kolejne ruchy CMU (docs/ruch-zrodla.md); klatki leżą w public/ruchy/paczka.bin, w tym samym zapisie co klipy.bin.\nexport const WIERSZE_PACZKI = ${row};\nexport const PACZKA = [\n${clips.map((c) => `  ${JSON.stringify(c)},`).join('\n')}\n];\n`); console.log(`paczka: klipów ${out.length}, wierszy ${row}, plik ${(data.byteLength / 1024).toFixed(0)} kB`);
  } else if (cmd === 'odskok') { // odskoki przed deską: osobny plik, ten sam zapis co klipy.bin; numery wierszy liczone od zera
    const { out } = build(list().filter((d) => d.odskok).map((d) => d.id)), data = new Int16Array(out.reduce((s, c) => s + c.rows.length + (c.low?.length ?? 0), 0) * POSE); let row = 0;
    const clips = out.map((c) => { const o = opis(c, row); for (const P of [...c.rows, ...(c.low ?? [])]) packPose(P, data, row++ * POSE); return { ...o, ...(c.tor ? chwile(c) : {}) }; }); writeFileSync(`${ROOT}public/ruchy/odskok.bin`, Buffer.from(data.buffer));
    writeFileSync(`${ROOT}src/people/odskok-spis.js`, `// Plik generowany: node scripts/ruch.mjs odskok. Odskoki CMU (docs/ruch-zrodla.md); klatki leżą w public/ruchy/odskok.bin, w tym samym zapisie co klipy.bin.\n// przes = przesunięcie całego klipu [do przodu, w prawo] w m; wybicie = kiedy rusza, ladowanie = kiedy stoi pewnie (s od początku klipu; brak, gdy biegnie dalej); strona = P, L, tyl, przod; droga po klatkach jest w \`tor\`.\n// lustro = drugą stronę robi odbijPoze() z nagrania-format.js; w \`tor\` i \`przes\` trzeba wtedy odwrócić znak drogi w bok, a w \`tor\` także obrotu.\nexport const WIERSZE_ODSKOK = ${row};\nexport const ODSKOKI = [\n${clips.map((c) => `  ${JSON.stringify(c)},`).join('\n')}\n];\n`); console.log(`odskok: klipów ${out.length}, wierszy ${row}, plik ${(data.byteLength / 1024).toFixed(0)} kB`);
  } else console.log(readFileSync(new URL(import.meta.url), 'utf8').split('\n').slice(1, 6).join('\n'));
}
