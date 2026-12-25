// Fabryka klipów: nagrania z robocze/ruch → public/ruchy/klipy.bin + src/people/nagrania-spis.js (wczytuje je src/people/nagrania.js).
//   node scripts/ruch.mjs przeglad [plik…]     rodzaj, czas, prędkość, wysokość bioder: pomaga pisać spis
//   node scripts/ruch.mjs buduj [id…]          robi klipy ze spisu scripts/ruch-spis.txt; złe odrzuca i mówi dlaczego (z id: sama próba, bez zapisu)
//   node scripts/ruch.mjs czesc 1 3            liczy co trzeci klip do pamięci podręcznej, bez zapisu do gry
// Kolejność: przeniesienie na szkielet (bvh.mjs), wycięcie, wygładzenie, pętla, stopy przyklejone do ziemi, ręce poza tułowiem, próba.
import { readFileSync, writeFileSync, readdirSync, mkdirSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { open, retarget, smoothAngles, toEuler } from './bvh.mjs';
import { J, solve, add, sub, app, euler } from '../src/people/rig.js';
import { packPose, POSE } from '../src/people/nagrania-format.js';

const ROOT = new URL('../', import.meta.url).pathname, BASE = `${ROOT}robocze/ruch/`, HEEL = [-0.055, -0.085, 0], BALL = [0.125, -0.085, 0], TIP = [0.19, -0.08, 0], FPS = 30;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), lerp = (a, b, k) => a + (b - a) * k, ease = (t) => t * t * (3 - 2 * t), T = (M) => [0, 1, 2].map((c) => [0, 1, 2].map((r) => M[r][c]));
const mix = (a, b, k) => (typeof a === 'number' ? lerp(a, b, k) : Array.isArray(a) ? a.map((v, i) => mix(v, b[i], k)) : Object.fromEntries(Object.keys(a).map((q) => [q, mix(a[q], b[q], k)])));
const at = (F, x) => { const i = clamp(Math.floor(x), 0, F.length - 2); return mix(F[i], F[i + 1], x - i); }, median = (l) => [...l].sort((a, b) => a - b)[l.length >> 1], ortho = (M) => euler(toEuler(M)), FEET = [['footL', -1], ['footR', 1]], ARMS = ['armL', 'armR'];

// Pozy 30 na sekundę, wygładzone oknem ok. 0,1 s, bez pozy startowej (pierwsze klatki CMU to T-poza).
export function load(file, from = 0.15, to = Infinity) {
  const [f, anim] = file.split('#'), b = open(existsSync(`${BASE}${f}`) ? `${BASE}${f}` : `${BASE}cmu/${f}.bvh`, anim), f0 = Math.max(anim ? 0 : 3, Math.round(from / b.dt)), f1 = Math.min(b.n - 1, Math.round(to / b.dt)), step = Math.max(1, Math.round(1 / FPS / b.dt / 2)), raw = smoothAngles(retarget(b, f0, f1, { heading: 'mean', step })), hop = 1 / FPS / (b.dt * step), out = [];
  for (let x = 0; x <= raw.length - 1; x += hop) { let P = null, w = 0; for (let j = -3; j <= 3; j++) { const q = at(raw, clamp(x + j, 0, raw.length - 1)), g = Math.exp(-((j / 1.8) ** 2)); w += g; P = P ? mix(P, q, g / w) : q; } out.push(P); }
  return out;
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
function walkFeet(F, S) {
  const n = F.length, vx = (S * FPS) / n, info = {};
  for (const key of ['footR', 'footL']) {
    const on = stance(F, key, vx, true); ground(F, key, on); const len = on.filter(Boolean).length / n; if (len < 0.2) throw new Error('stopa nie ma podpory');
    let hit = 0, run = -1; for (let q = 0; q < n; q++) if (on[q] && !on[(q + n - 1) % n]) { let c = 0; while (c < n && on[(q + c) % n]) c++; if (c > run) { run = c; hit = q; } } for (let i = 0; i < n; i++) on[i] = ((i - hit + n) % n) < run; // jedna podpora na krok, bez przypadkowych muśnięć
    const z = median(F.filter((_, i) => on[i]).map((P) => point(P[key], BALL)[2])), line = (i) => S * 0.275 + BALL[0] - (S * ((i - hit + n) % n)) / n, e = F.map((P, i) => { if (!on[i]) return null; const b = point(P[key], BALL); return [line(i) - b[0], (z - b[2]) * 0.8]; });
    info[key] = { hit: hit / n, len, fix: median(e.filter(Boolean).map((v) => v[0])), e: spread(e, true) };
  }
  const all = (info.footR.fix + info.footL.fix) / 2; F.forEach((P, i) => { P.hip[0] += all; for (const k of ARMS) P[k].to[0] += all; for (const [k] of FEET) P[k].p = add(P[k].p, [info[k].e[i][0], 0, info[k].e[i][1]]); }); return info; // biodra idą za średnią poprawką, więc zostają nad stopami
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
  const R = c.rows, bad = [], n = R.length - 1, dt = c.dur / n, v = c.stride ? c.stride / c.dur : 0, jo = []; let slip = 0, time = 0, inn = 0, jump = 0, under = 0, bend = 0;
  for (const P of R) { const B = frames(P); jo.push(B.j); for (const s of [0, 1]) { inn = Math.max(inn, inside(B, s ? B.j.handR : B.j.handL, 0).worst, inside(B, B.elbow(s), 0).worst); const f = P[FEET[s][0]]; under = Math.min(under, bottom(f)); bend = Math.max(bend, Math.hypot(...sub(f.p, s ? B.j.footR : B.j.footL))); } }
  for (let i = 1; i <= n; i++) { for (const k of ['handL', 'handR', 'neck', 'footL', 'footR']) jump = Math.max(jump, Math.hypot(...sub(jo[i][k], jo[i - 1][k])) / dt); for (const [k] of FEET) { const a = point(R[i - 1][k], BALL), b = point(R[i][k], BALL); if (a[1] < 0.006 && b[1] < 0.006) { slip += Math.hypot(b[0] - a[0] + v * dt, b[2] - a[2]); time += dt; } } }
  const S = time ? slip / time : 0; if (![...jo.flatMap((j) => [...j.handL, ...j.handR, ...j.neck, ...j.footL, ...j.footR])].every(Number.isFinite)) bad.push('NaN'); if (S > (v ? 0.12 : 0.06)) bad.push(`poślizg ${(S * 100).toFixed(0)} cm/s`); if (inn > 0.3) bad.push(`ręka w tułowiu ${inn.toFixed(2)}`); if (under < -0.02) bad.push(`stopa pod ziemią ${(under * 100).toFixed(0)} cm`); if (jump > (v ? 11 : 7.5)) bad.push(`skok ${jump.toFixed(1)} m/s`); if (bend > 0.09) bad.push(`noga za krótka o ${(bend * 100).toFixed(0)} cm`); const hips = median(R.map((P) => P.hip[1])), yaw = R.map((P) => P.pelvis[0]); if (c.kind !== 'siedzi' && hips < 0.83) bad.push(`w kucki, biodra ${hips.toFixed(2)}`); if (c.once && Math.max(...yaw) - Math.min(...yaw) > 1.6) bad.push('odwraca się tyłem'); if (!c.once && c.gap > (v ? 0.75 : 0.62)) bad.push(`szew ${c.gap.toFixed(2)}`);
  return { bad, slip: S, inn, jump, under, bend };
}

// ---------- spis: id | plik | rodzaj (chod, stoi, siedzi, raz) | nazwa | opcje (od= do= min= max= w sekundach, n= klatek, mimo = przyjmij mimo próby) ----------
export const list = () => readFileSync(`${ROOT}scripts/ruch-spis.txt`, 'utf8').split('\n').filter((l) => l.trim() && !l.startsWith('#')).map((l) => { const [id, file, kind, name, o = ''] = l.split('|').map((s) => s.trim()); return { id, file, kind, name, ...Object.fromEntries(o.split(/\s+/).filter(Boolean).map((q) => { const [k, v = '1'] = q.split('='); return [k, isNaN(+v) ? v : +v]; })) }; });
export function make(d) {
  const F0 = load(d.file, d.od ?? 0.15, d.do ?? Infinity); if (F0.length < 15) throw new Error('za krótkie nagranie');
  if (d.kind === 'chod') { const { F, stride, gap } = gait(F0); walkFeet(F, stride); reachable(F); knees(F, 0.5); arms(F); const low = short(F), n = d.n ?? 28; knees(low, 0.5); arms(low); return { ...d, stride, dur: F.length / FPS, gap, rows: resample(F, n, true), low: resample(low, n, true) }; }
  const sits = d.kind === 'siedzi', wrap = d.kind !== 'raz'; let F, gap = 0; if (wrap) { const q = bestLoop(F0, Math.min(d.min ?? 4, (F0.length / FPS) * 0.6), d.max ?? 11, LIMIT[d.kind]); gap = q.gap; F = seam(F0, q.i, q.j); } else F = F0;
  const yaw = wrap ? Math.atan2(F.reduce((s, P) => s + Math.sin(P.pelvis[0]), 0), F.reduce((s, P) => s + Math.cos(P.pelvis[0]), 0)) : F[0].pelvis[0]; F = F.map((P) => spin(P, yaw));
  const mid = (i) => (sits ? median(F.map((P) => P.hip[i])) : wrap ? median(F.map((P) => (P.footL.p[i] + P.footR.p[i]) / 2)) : (F[0].footL.p[i] + F[0].footR.p[i]) / 2), move = [-mid(0), sits ? 0.533 - median(F.map((P) => P.hip[1])) : 0, -mid(2)]; F.forEach((P) => shift(P, move)); // siedzący: biodra w (0, 0) na siedzisku 45 cm, stojący: stopy
  const fixed = !sits && plant(F); if (!sits && !fixed) narrow(F, d.stopy ?? 0.3); for (const [k] of FEET) stick(F, k, wrap); reachable(F); knees(F, sits ? 1.4 : 0.6); arms(F); const dur = F.length / FPS, n = d.n ?? clamp(Math.round(dur * (sits ? 6 : 8)), 16, 96); return { ...d, dur, gap, once: !wrap, fixed, rows: resample(F, n, wrap) };
}
// Policzony klip zostaje w robocze/zachowania/klipy; przelicza się po zmianie jego wiersza w spisie albo skryptów. `part` = [nr, z ilu], żeby liczyć w kilku procesach.
const CACHE = `${ROOT}robocze/zachowania/klipy/`, VERSION = ['./ruch.mjs', './bvh.mjs', '../src/people/rig.js'].map((f) => readFileSync(new URL(f, import.meta.url), 'utf8').replace(/\/\/ BEZ PRZELICZANIA[\s\S]*/, '')).join();
export function one(d) {
  const f = `${CACHE}${d.id}.json`, key = createHash('md5').update(VERSION + JSON.stringify(d)).digest('hex'); if (existsSync(f)) { const c = JSON.parse(readFileSync(f)); if (c.key === key) return c; } let c;
  try { const m = make(d), r = check(m); c = { key, clip: m, r, line: `${m.dur.toFixed(1)} s${m.stride ? `, krok ${m.stride.toFixed(2)} m, ${(m.stride / m.dur).toFixed(2)} m/s` : ''}, szew ${m.gap.toFixed(2)}, poślizg ${(r.slip * 100).toFixed(1)} cm/s, ręka ${r.inn.toFixed(2)}${r.bad.length ? ` | ${r.bad.join(', ')}` : ''}` }; } catch (e) { c = { key, line: e.message }; }
  mkdirSync(CACHE, { recursive: true }); writeFileSync(f, JSON.stringify(c, (k, v) => (typeof v === 'number' ? Math.round(v * 1e5) / 1e5 : v))); return c;
}
export function build(ids, part = [0, 1]) { const out = [], drop = []; list().forEach((d, i) => { if ((ids.length && !ids.includes(d.id)) || i % part[1] !== part[0]) return; const c = one(d), ok = c.clip && (!c.r.bad.length || !!d.mimo); (ok ? out : drop).push(c.clip); console.log(`${ok ? 'OK  ' : 'NIE '} ${d.id} ${d.name} [${d.file}] ${c.line}`); }); return { out, drop }; }
// BEZ PRZELICZANIA: poniżej nic nie zmienia klatek
if (process.argv[1]?.endsWith('/ruch.mjs')) {
  const [cmd, ...a] = process.argv.slice(2);
  if (cmd === 'przeglad') { for (const f of a.length ? a : readdirSync(`${BASE}cmu`).filter((f) => f.endsWith('.bvh')).map((f) => f.slice(0, -4))) try { const s = survey(f); console.log(`${f} ${s.kind} ${s.sec.toFixed(1)}s v${s.v.toFixed(2)} b${s.hip.toFixed(2)} nisko${(s.low * 100).toFixed(0)}% d${s.hand.toFixed(2)}`); } catch (e) { console.log(`${f} BŁĄD ${e.message}`); } }
  else if (cmd === 'czesc') build([], [+a[0] - 1, +a[1]]);
  else if (cmd === 'buduj' || cmd === 'wydaj') {
    const to = cmd === 'wydaj' ? a.shift().replace(/\/?$/, '/') : ROOT, save = cmd === 'wydaj' || !a.length; // wydaj <katalog> <id…>: sama porcja klipów do osobnego katalogu
    const { out, drop } = build(a), rows = out.reduce((s, c) => s + c.rows.length + (c.low?.length ?? 0), 0), data = new Int16Array(rows * POSE); let row = 0;
    const clips = out.map((c) => { const o = { id: c.id, name: c.name, src: c.file, kind: c.kind, row, n: c.rows.length - 1, dur: +c.dur.toFixed(3), stride: +(c.stride ?? 0).toFixed(3), low: c.low ? c.rows.length : 0, once: !!c.once, seat: c.kind === 'siedzi', fixed: !!c.fixed }; for (const P of [...c.rows, ...(c.low ?? [])]) packPose(P, data, row++ * POSE); return o; });
    if (save) { for (const d of ['public/ruchy', 'src/people']) mkdirSync(to + d, { recursive: true }); writeFileSync(`${to}public/ruchy/klipy.bin`, Buffer.from(data.buffer)); writeFileSync(`${to}src/people/nagrania-spis.js`, `// Plik generowany: node scripts/ruch.mjs buduj. Ruchy z nagrań CMU, 100STYLE i Quaternius (docs/ruch-zrodla.md); klatki leżą w public/ruchy/klipy.bin.\nexport const WIERSZE = ${rows};\nexport const NAGRANIA = [\n${clips.map((c) => `  ${JSON.stringify(c)},`).join('\n')}\n];\n`); }
    console.log(`klipów ${out.length}, odrzuconych ${drop.length}, wierszy ${rows}, plik ${(data.byteLength / 1024).toFixed(0)} kB, w teksturze ${((rows * 384) / 1048576).toFixed(2)} MB`);
  } else console.log(readFileSync(new URL(import.meta.url), 'utf8').split('\n').slice(1, 5).join('\n'));
}
