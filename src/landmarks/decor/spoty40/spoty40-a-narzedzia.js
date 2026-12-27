// Narzędzia rysunku partii a: gładkie rury po łamanej, fazowane skrzynki, płyty w dowolnej płaszczyźnie, zębatki, belki i taśmy.
// Punkty są w osiach części: [u, y, v]. Materiał bierze się z `m.as` (world/przedmioty.js), drewno z prawdziwymi słojami rysuje `d` (sklejka).
import * as THREE from 'three';
import { matColor } from '../../../world/przedmioty.js';

export const los = (i) => { const q = Math.sin(i * 12.9898 + 4.1) * 43758.5453; return q - Math.floor(q); };
export const lin = (h) => new THREE.Color(h).toArray();
const plus = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], minus = (a, b) => plus(a, b, -1), dl = (a) => Math.hypot(...a), jed = (a) => { const l = dl(a) || 1; return a.map((x) => x / l); }, kr = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], il = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const wek = { plus, minus, dl, jed, kr, il };

const barwy = new Map();
function barwa(m, c) { if (Array.isArray(c)) return m.as && c[0] <= 2 ? matColor(m.as, ...c) : new THREE.Color(...c); const k = `${m.as}${c}`; let v = barwy.get(k); if (!v) barwy.set(k, (v = m.as ? matColor(m.as, ...lin(c)) : new THREE.Color(c))); return v; }

// Rura, stożek, kula albo kołnierz: obrót promienia wokół łamanej. P = [[u, y, v, r], …]; dwa punkty w tym samym miejscu z różnym promieniem robią czoło kołnierza.
// `kula`: miękkie przejścia także tam, gdzie zmienia się promień. `kap`: barwa denek (null = otwarte; [pierwsze, ostatnie] osobno). c: barwa albo funkcja (numer odcinka) → barwa.
export function tuba(m, P, n, c, { kap = null, kula = false, od = 0, luk = 1 } = {}) {
  const N = P.length, T = []; for (let i = 1; i < N; i++) { const e = minus(P[i], P[i - 1]); T.push(dl(e) > 1e-6 ? jed(e) : null); }
  for (let i = 0; i < T.length; i++) T[i] ??= T.slice(0, i).reverse().find(Boolean) ?? T.slice(i).find(Boolean) ?? [0, 1, 0];
  const os = (i) => jed(plus(T[Math.max(0, i - 1)], T[Math.min(T.length - 1, i)])), R = []; let a = null;
  for (let i = 0; i < N; i++) { const t = os(i); a = a ? jed(plus(a, t, -il(a, t))) : jed(kr(t, Math.abs(t[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0])); R.push([t, a, kr(t, a)]); }
  const w = (o) => { const [x, z] = m.world(o[0], o[2]); return [x, o[1] + m.y, z]; }, kier = (o) => [o[0] * m.c - o[2] * m.s, o[1], o[0] * m.s + o[2] * m.c], prom = (i, k) => { const q = od + (k / n) * Math.PI * 2 * luk, C = Math.cos(q), S = Math.sin(q), [, p, s] = R[i]; return [p[0] * C + s[0] * S, p[1] * C + s[1] * S, p[2] * C + s[2] * S]; };
  const sp = (i) => Math.atan2(P[i + 1][3] - P[i][3], dl(minus(P[i + 1], P[i]))), nach = Array.from({ length: N - 1 }, (_, i) => sp(i));
  for (let i = 0; i < N - 1; i++) {
    const C = barwa(m, typeof c === 'function' ? c(i) : c), first = m.mb.count, A = kula && i ? (nach[i] + nach[i - 1]) / 2 : nach[i], B = kula && i < N - 2 ? (nach[i] + nach[i + 1]) / 2 : nach[i];
    for (const [j, f] of [[i, A], [i + 1, B]]) for (let k = 0; k <= n; k++) { const r = prom(j, k), o = plus(P[j], r, P[j][3]), q = jed(plus(r.map((x) => x * Math.cos(f)), R[j][0], -Math.sin(f))); m.mb.vert(...w(o), ...kier(q), C, 0, 0, -1, 0.31); }
    for (let k = 0; k < n; k++) { const x = first + k, y = x + n + 1; if (P[i][3] > 1e-5) m.mb.tri(x, x + 1, y); if (P[i + 1][3] > 1e-5) m.mb.tri(x + 1, y + 1, y); }
  }
  const K = Array.isArray(kap) ? kap : [kap, kap]; for (const [i, s, kap] of [[0, -1, K[0]], [N - 1, 1, K[1]]]) if (kap !== null && P[i][3] > 1e-4) m.face(Array.from({ length: n }, (_, k) => plus(P[i], prom(i, k), P[i][3])), kap, R[i][0].map((x) => x * s));
}
// Łuk między dwoma kierunkami jako punkty rury: środek o, promień R, kąty w radianach w płaszczyźnie (a, b).
export const lukiem = (o, a, b, R, t0, t1, r, n) => Array.from({ length: n + 1 }, (_, i) => { const t = t0 + ((t1 - t0) * i) / n; return [...plus(plus(o, a, Math.cos(t) * R), b, Math.sin(t) * R), r]; });

// Skrzynka z fazą na wszystkich krawędziach.
export function faz(m, u0, u1, v0, v1, y0, y1, c, { r = 0.01, top = c, spod = false } = {}) {
  const X = [u0, u1], Y = [y0, y1], Z = [v0, v1], at = (s, k) => [X, Y, Z].map((a, i) => a[s[i]] + (i === k ? 0 : s[i] ? -r : r)), zn = (s) => s.map((x) => (x ? 1 : -1));
  for (let k = 0; k < 3; k++) for (const s of [0, 1]) { if (k === 1 && !s && !spod) continue; const [a, b] = [0, 1, 2].filter((i) => i !== k), q = [[0, 0], [1, 0], [1, 1], [0, 1]].map(([p, w]) => { const z = [0, 0, 0]; z[k] = s; z[a] = p; z[b] = w; return at(z, k); }), o = [0, 0, 0]; o[k] = s ? 1 : -1; m.face(q, k === 1 && s ? top : c, o); }
  for (const [a, b] of [[0, 1], [0, 2], [1, 2]]) { const e = 3 - a - b; for (const p of [0, 1]) for (const q of [0, 1]) { const z = (i) => { const s = [0, 0, 0]; s[a] = p; s[b] = q; s[e] = i; return s; }; if (!spod && ((a === 1 && !p) || (b === 1 && !q))) continue; const o = [0, 0, 0]; o[a] = p ? 1 : -1; o[b] = q ? 1 : -1; m.face([at(z(0), a), at(z(1), a), at(z(1), b), at(z(0), b)], top !== c && ((a === 1 && p) || (b === 1 && q)) ? top : c, o); } }
  for (const x of [0, 1]) for (const y of spod ? [0, 1] : [1]) for (const z of [0, 1]) { const s = [x, y, z]; m.face([at(s, 0), at(s, 1), at(s, 2)], c, zn(s)); }
}

// Własna płaszczyzna: punkt (a, b, h) → [u, y, v]; h wzdłuż normalnej. Domyślnie osie u i v, normalna w górę.
export function rama(o, ex = [1, 0, 0], ez = [0, 0, 1]) { const n = jed(kr(ez, ex)), f = (a, b, h = 0) => plus(plus(plus(o, ex, a), ez, b), n, h); f.n = n; f.ex = ex; f.ez = ez; f.k = (a, b, h = 0) => plus(plus(ex.map((x) => x * a), ez, b), n, h); return f; }
// Płytka z wielokąta wypukłego [[a, b], …] między h0 i h1; boki opcjonalnie w innej barwie.
export function plytka(m, F, pts, h0, h1, c, { bok = c, spod = false } = {}) {
  m.face(pts.map(([a, b]) => F(a, b, h1)), c, F.n); if (spod) m.face(pts.map(([a, b]) => F(a, b, h0)), bok, F.n.map((x) => -x)); if (bok === null || h1 - h0 < 1e-4) return;
  const s = pts.reduce((q, p) => [q[0] + p[0] / pts.length, q[1] + p[1] / pts.length], [0, 0]); pts.forEach((p, i) => { const q = pts[(i + 1) % pts.length], e = [q[1] - p[1], p[0] - q[0]], k = e[0] * (p[0] + q[0] - 2 * s[0]) + e[1] * (p[1] + q[1] - 2 * s[1]) < 0 ? -1 : 1; m.face([F(...p, h0), F(...q, h0), F(...q, h1), F(...p, h1)], bok, F.k(e[0] * k, e[1] * k)); });
}
// Wycinek pierścienia w ramie: n kawałków między kątami t0 i t1.
export function pierscien(m, F, r0, r1, h, c, n, t0 = 0, t1 = Math.PI * 2) { const p = (r, i) => { const t = t0 + ((t1 - t0) * i) / n; return F(Math.cos(t) * r, Math.sin(t) * r, h); }; for (let i = 0; i < n; i++) m.face(r0 < 1e-4 ? [p(0, i), p(r1, i), p(r1, i + 1)] : [p(r0, i), p(r1, i), p(r1, i + 1), p(r0, i + 1)], typeof c === 'function' ? c(i) : c, F.n); }
// Ścianka walca w ramie (na zewnątrz albo do środka).
export function obrecz(m, F, r, h0, h1, c, n, z = 1, t0 = 0, t1 = Math.PI * 2) { const p = (i, h) => { const t = t0 + ((t1 - t0) * i) / n; return F(Math.cos(t) * r, Math.sin(t) * r, h); }; for (let i = 0; i < n; i++) { const t = t0 + ((t1 - t0) * (i + 0.5)) / n; m.face([p(i, h0), p(i + 1, h0), p(i + 1, h1), p(i, h1)], c, F.k(Math.cos(t) * z, Math.sin(t) * z)); } }
// Koło zębate ze szprychami; F = rama w osi koła, grubość g symetrycznie wokół h = 0.
export function zebatka(m, F, r, g, n, c, { szprychy = 5, zab = 0.05, piasta = 0.24 * r, os = 0 } = {}) {
  const h = g / 2, wn = r - zab - 0.18 * r, B = Array.from({ length: n * 3 }, (_, i) => { const q = i % 3, t = ((Math.floor(i / 3) + [0.12, 0.38, 0.62][q]) / n) * Math.PI * 2 + os, R = q === 1 ? r : q === 2 ? r : r - zab; return [Math.cos(t) * R, Math.sin(t) * R, t]; });
  for (let i = 0; i < B.length; i++) { const a = B[i], b = B[(i + 1) % B.length]; m.face([F(a[0], a[1], -h), F(b[0], b[1], -h), F(b[0], b[1], h), F(a[0], a[1], h)], c, F.k(b[1] - a[1], a[0] - b[0])); for (const s of [-1, 1]) m.face([F(Math.cos(a[2]) * wn, Math.sin(a[2]) * wn, s * h), F(a[0], a[1], s * h), F(b[0], b[1], s * h), F(Math.cos(b[2]) * wn, Math.sin(b[2]) * wn, s * h)], c, F.n.map((x) => x * s)); }
  obrecz(m, F, wn, -h, h, c, 18, -1); obrecz(m, F, piasta, -h * 1.5, h * 1.5, c, 10); for (const s of [-1, 1]) { const G = rama(F(0, 0, 0), F.ex, F.ez.map((x) => x * s)); pierscien(m, G, 0, piasta, h * 1.5, c, 10); }
  for (let i = 0; i < szprychy; i++) { const t = (i / szprychy) * Math.PI * 2 + os, C = Math.cos(t), S = Math.sin(t), w = 0.075 * r + 0.008; plytka(m, F, [[C * piasta * 0.9 - S * w * 1.3, S * piasta * 0.9 + C * w * 1.3], [C * wn - S * w, S * wn + C * w], [C * wn + S * w, S * wn - C * w], [C * piasta * 0.9 + S * w * 1.3, S * piasta * 0.9 - C * w * 1.3]], -h * 0.7, h * 0.7, c, { spod: true }); }
}
// Śruba sześciokątna z podkładką; kier = kierunek osi.
export function sruba(m, o, kier, r = 0.014, c = 0xa9aeb0, { pod = true, h = r * 1.1 } = {}) { const k = jed(kier); if (pod) tuba(m, [[...plus(o, k, r * 0.35), r * 1.7], [...plus(o, k, r * 0.35), 0]], 8, c); tuba(m, [[...(pod ? plus(o, k, r * 0.35) : o), r], [...plus(o, k, r * 0.35 + h), r]], 6, c, { kap: [null, c] }); }

// Belka z drewna między punktami a i b (osie części), przekrój w × h; słoje wzdłuż belki.
export function belka(d, q, a, b, w, h, c, nr = 0) {
  const t = jed(minus(b, a)), s = jed(kr(t, Math.abs(t[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0])), g = kr(s, t), L = dl(minus(b, a)), o = los(nr * 3 + 1) * 0.8, W = Math.min(1, L / 2.44), p = (e, i, j) => plus(plus(e, s, (i * w) / 2), g, (j * h) / 2);
  for (const k of [-1, 1]) { d.quad(q, [p(a, k, -1), p(b, k, -1), p(b, k, 1), p(a, k, 1)], s.map((x) => x * k), c, [0, o, W, o + h / 1.22]); d.quad(q, [p(a, -1, k), p(b, -1, k), p(b, 1, k), p(a, 1, k)], g.map((x) => x * k), c, [0, o + 0.3, W, o + 0.3 + w / 1.22]); }
  for (const [e, k] of [[a, -1], [b, 1]]) d.quad(q, [p(e, -1, -1), p(e, 1, -1), p(e, 1, 1), p(e, -1, 1)], t.map((x) => x * k), c.map((x) => x * 0.8), [0.2, o, 0.2 + w / 2.44, o + h / 1.22]);
}
// Taśma, pas transportowy, sznurek płaski: dwustronna wstęga po łamanej; w = szerokość, bok = kierunek szerokości.
export function wstega(m, P, w, bok, c) { const b = jed(bok); for (let i = 1; i < P.length; i++) { const p = P[i - 1], q = P[i], n = jed(kr(minus(q, p), b)), k = [plus(p, b, -w / 2), plus(q, b, -w / 2), plus(q, b, w / 2), plus(p, b, w / 2)], C = typeof c === 'function' ? c(i) : c; m.face(k, C, n); m.face(k.map((x) => plus(x, n, -0.002)), C, n.map((x) => -x)); } }
// Zwis sznurka między punktami.
export const zwis = (a, b, f, n = 8, r = null) => Array.from({ length: n + 1 }, (_, i) => { const t = i / n, p = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - 4 * f * t * (1 - t), a[2] + (b[2] - a[2]) * t]; return r === null ? p : [...p, r]; });
// Gładka krzywa przez punkty (kable, węże, sznury): n odcinków na każdy odstęp, stały promień r.
export function krzywa(P, n, r) { const o = []; for (let i = 0; i < P.length - 1; i++) { const a = P[Math.max(0, i - 1)], b = P[i], c = P[i + 1], e = P[Math.min(P.length - 1, i + 2)]; for (let k = i ? 1 : 0; k <= n; k++) { const t = k / n, t2 = t * t, t3 = t2 * t; o.push([...[0, 1, 2].map((j) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - e[j]) * t2 + (3 * b[j] - a[j] - 3 * c[j] + e[j]) * t3)), r]); } } return o; }
// Hałda: nieregularny kopiec o promieniu r i wysokości h, z kamieniami.
export function halda(m, r, h, c, nr = 1, { n = 20, k = 6, kamienie = 12 } = {}) {
  const at = (i, j) => { const t = ((i % n) / n) * Math.PI * 2, s = j / k, R = r * s * (1 + 0.16 * Math.sin(t * 2 + nr) + 0.09 * Math.sin(t * 5 + nr * 3)); return [Math.cos(t) * R, Math.max(0.002, h * (1 - s) ** 1.15 * (1 + 0.1 * Math.sin(t * 3 + s * 7 + nr)) + (j && j < k ? 0.05 * h * (los((i % n) * 7 + j * 31 + nr) - 0.5) : 0)), Math.sin(t) * R]; };
  for (let j = 0; j < k; j++) for (let i = 0; i < n; i++) { const q = 0.86 + 0.28 * los(i * 5 + j * 17 + nr), C = c.map((x) => x * q), a = at(i, j), b = at(i + 1, j), e = at(i + 1, j + 1), f = at(i, j + 1); if (!j) m.face([a, e, f], C, [0, 1, 0]); else { m.face([a, b, e], C, [0, 1, 0]); m.face([a, e, f], C, [0, 1, 0]); } }
  for (let i = 0; i < kamienie; i++) { const t = los(i + nr * 9) * 6.28, s = 0.45 + 0.62 * los(i + nr * 9 + 50), g = 0.02 + 0.04 * los(i + 90 + nr), y = h * Math.max(0, 1 - s) ** 1.15 + g * 0.3, u = Math.cos(t) * r * s, v = Math.sin(t) * r * s; m.lathe(u, v, [[g, y - g * 0.5], [g * 0.9, y + g * 0.3], [0, y + g * 0.7]], 5, [0.3, 0.28, 0.25].map((x) => x * (0.8 + 0.5 * los(i)))); }
}
