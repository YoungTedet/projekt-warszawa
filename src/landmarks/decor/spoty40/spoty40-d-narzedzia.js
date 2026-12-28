// Wspólne przedmioty partii d: bryła obrotowa o dowolnej osi, keg, opona, blacha ryflowana, plama, pas. Osie i materiały jak w spoty40-a-narzedzia.js.
import { matColor } from '../../../world/przedmioty.js';
import { los, lin, wek, rama, tuba, faz, pierscien, plytka } from './spoty40-a-narzedzia.js';

const { jed } = wek, PI = Math.PI;
const barwa = (m, c) => matColor(m.as, ...(Array.isArray(c) ? c : lin(c)));
// Obrót profilu [[promień, wysokość], …] wokół normalnej ramy F. Profil idzie w górę po zewnętrznej stronie i w dół po wewnętrznej. Powtórzony punkt daje ostrą krawędź. c: barwa albo funkcja (odcinek, wycinek).
export function krag(m, F, P, n, c, { t0 = 0, t1 = PI * 2 } = {}) {
  const N = P.length, dl = (i) => { const a = P[i], b = P[i + 1]; return Math.hypot(b[0] - a[0], b[1] - a[1]); }, nor = (i) => { const a = P[i], b = P[i + 1], L = dl(i) || 1; return [(b[1] - a[1]) / L, (a[0] - b[0]) / L]; }, w = (o) => { const [x, z] = m.world(o[0], o[2]); return [x, o[1] + m.y, z]; }, kier = (o) => [o[0] * m.c - o[2] * m.s, o[1], o[0] * m.s + o[2] * m.c], fun = typeof c === 'function', stala = fun ? null : barwa(m, c);
  const srednia = (i, j) => { const q = [nor(i)]; if (j >= 0 && j < N - 1 && dl(j) > 1e-6) q.push(nor(j)); const s = q.reduce((a, b) => [a[0] + b[0], a[1] + b[1]], [0, 0]), l = Math.hypot(...s) || 1; return s.map((x) => x / l); };
  for (let i = 0; i < N - 1; i++) {
    if (dl(i) < 1e-6) continue; const A = srednia(i, i - 1), B = srednia(i, i + 1), pas = [];
    for (let k = 0; k <= n; k++) { const t = t0 + ((t1 - t0) * k) / n; pas.push([Math.cos(t), Math.sin(t)]); }
    const wierz = (j, q, k, C) => { const [x, z] = pas[k], o = F(x * P[j][0], z * P[j][0], P[j][1]), v = jed(F.k(x * q[0], z * q[0], q[1])); return m.mb.vert(...w(o), ...kier(v), C, 0, 0, -1, 0.31); };
    if (fun) { for (let k = 0; k < n; k++) { const C = barwa(m, c(i, k)), a = wierz(i, A, k, C), b = wierz(i, A, k + 1, C), d = wierz(i + 1, B, k, C), e = wierz(i + 1, B, k + 1, C); if (P[i][0] > 1e-5) m.mb.tri(a, d, b); if (P[i + 1][0] > 1e-5) m.mb.tri(b, d, e); } continue; }
    const f = m.mb.count; for (const [j, q] of [[i, A], [i + 1, B]]) for (let k = 0; k <= n; k++) wierz(j, q, k, stala);
    for (let k = 0; k < n; k++) { const a = f + k, b = a + n + 1; if (P[i][0] > 1e-5) m.mb.tri(a, b, a + 1); if (P[i + 1][0] > 1e-5) m.mb.tri(a + 1, b, b + 1); }
  }
}
// Keg 30 l jak model `beczka`: średnica 0,40, wysokość 0,37. Stoi na poziomie y, środek w (u, v), nadruk od strony s (±v). `pod`: stoi pod blatem, więc rysuje się bez wierzchu i tylko widoczna połowa; `caly`: na końcu rzędu widać go dookoła.
export function keg(m, u, v, y, { D = null, q = null, pole = null, s = 1, obrot = 0, pod = false, caly = !pod } = {}) {
  const F = rama([u, y, v]), n = caly ? 14 : 8, S = Math.PI / 7, t0 = !caly ? s * PI / 2 - 4 * S : 0, t1 = !caly ? t0 + 8 * S : PI * 2; m.as = 'stal'; const c = 0xaab0b3;
  krag(m, F, [[0.188, 0], [0.19, 0.06], [0.178, 0.08], [0.198, 0.106], [0.186, 0.128], [0.186, 0.238], [0.198, 0.261], [0.178, 0.288], [0.19, 0.306], [0.188, 0.364]], n, c, { t0, t1 });
  if (!pod) krag(m, F, [[0.184, 0.366], [0.176, 0.36], [0.176, 0.3], [0.05, 0.305], [0, 0.306]], n, 0x8f9699); if (!D) return;
  const N = 8, w = Math.round(obrot / S) * S + (!caly ? t0 : s * PI / 2 - 4 * S); for (let k = 0; k < N; k++) { const a = w + k * S, b = a + S, p = (t, h) => F(Math.cos(t) * 0.1875, Math.sin(t) * 0.1875, h), t = (a + b) / 2; D.daj(q, [p(b, 0.234), p(a, 0.234), p(a, 0.134), p(b, 0.134)], F.k(Math.cos(t), Math.sin(t)), pole, [1 - (k + 1) / N, 0, 1 - k / N, 1]); }
}
// Opona: rama w środku, oś = normalna ramy; R promień, r promień otworu, w szerokość. Bieżnik z klocków, na boku obwódka.
export function opona(m, F, R, r, w, { klocki = 22, n = 22, c = 0x26272a, bieznik = 0.012 } = {}) {
  const h = w / 2, b = R - bieznik; m.as = 'guma';
  krag(m, F, [[r, -h * 0.72], [r + 0.012, -h * 0.9], [r + (R - r) * 0.5, -h], [R - (R - r) * 0.2, -h * 0.94], [b, -h * 0.72], [b, h * 0.72], [R - (R - r) * 0.2, h * 0.94], [r + (R - r) * 0.5, h], [r + 0.012, h * 0.9], [r, h * 0.72], [r + 0.03, h * 0.4], [r + 0.03, -h * 0.4], [r, -h * 0.72]], n, c);
  for (let i = 0; i < klocki; i++) for (const s of [-1, 1]) { const t = ((i + (s > 0 ? 0.5 : 0)) / klocki) * PI * 2, d = (PI / klocki) * 0.62, p = (a, x, y) => F(Math.cos(a) * x, Math.sin(a) * x, y), h0 = s * h * 0.05, h1 = s * h * 0.8, sk = s * 0.35 * d; const A = [p(t - d, R, h0), p(t + d, R, h0), p(t + d + sk, R - 0.004, h1), p(t - d + sk, R - 0.004, h1)], B = [p(t - d, b, h0), p(t + d, b, h0), p(t + d + sk, b, h1), p(t - d + sk, b, h1)]; m.face(A, 0x303135, F.k(Math.cos(t), Math.sin(t))); m.face([A[0], A[3], B[3], B[0]], c, F.k(Math.sin(t), -Math.cos(t))); m.face([A[1], A[2], B[2], B[1]], c, F.k(-Math.sin(t), Math.cos(t))); m.face([A[2], A[3], B[3], B[2]], c, F.n.map((x) => x * s)); }
}
// Blacha ryflowana: łezki na prostokącie w ramie, na wysokości h; krok w metrach.
export function lezki(m, F, a0, a1, b0, b1, h, krok, c) { let i = 0; for (let a = a0 + krok / 2; a < a1; a += krok, i++) for (let b = b0 + krok / 2 + (i % 2 ? krok / 2 : 0), j = i; b < b1 - krok * 0.2; b += krok, j++) { const s = j % 2 ? 1 : -1, l = krok * 0.3, w = krok * 0.075, dx = l * 0.7071, dy = l * 0.7071 * s; m.face([F(a - dx, b - dy, h), F(a + w * s, b - w, h + 0.0022), F(a + dx, b + dy, h), F(a - w * s, b + w, h + 0.0022)], c, F.n); } }
// Plama na ziemi: nieregularny placek o promieniu r tuż nad chodnikiem.
export function plama(m, u, v, r, c, nr = 1, { n = 16, y = 0.004, k = 0.7 } = {}) { const p = (i) => { const t = ((i % n) / n) * PI * 2, R = r * (0.78 + 0.3 * los((i % n) * 3 + nr) + 0.12 * Math.sin(t * 3 + nr)); return [u + Math.cos(t) * R, y, v + Math.sin(t) * R * k]; }; for (let i = 0; i < n; i++) m.face([[u, y, v], p(i), p(i + 1)], c, [0, 1, 0]); }
// Koło na widełkach (wózki, podesty): środek osi (u, y, v), promień r, szerokość w; toczy się wzdłuż u.
export function kolko(m, u, y, v, r, w, c = 0x1d1f21, felga = 0xb9bdbf) { const F = rama([u, y, v], [1, 0, 0], [0, 1, 0]); m.as = 'guma'; krag(m, F, [[r * 0.62, -w / 2], [r * 0.94, -w / 2], [r, -w * 0.3], [r, w * 0.3], [r * 0.94, w / 2], [r * 0.62, w / 2]], 14, c); m.as = 'plastik'; for (const s of [-1, 1]) { const G = rama([u, y, v + s * w * 0.42], [1, 0, 0], [0, s, 0]); pierscien(m, G, 0, r * 0.64, 0, felga, 12); m.as = 'stal'; pierscien(m, G, 0, r * 0.18, 0.004, 0x6d7375, 8); m.as = 'plastik'; } }
// Stalowy kątownik na krawędzi wierzchu: wzdłuż u od a do b, przy v = z, po stronie s, na wysokości h; starty na górze.
export function katownik(m, a, b, z, s, h, c = 0xb0b6b8, w = 0.035) { m.as = 'stal'; m.face([[a, h, z - s * w], [b, h, z - s * w], [b, h, z], [a, h, z]], c, [0, 1, 0]); m.face([[a, h - w, z], [b, h - w, z], [b, h, z], [a, h, z]], 0x969da0, [0, 0, s]); }
// Zwinięty na ziemi przewód albo lina.
export function zwoj(m, u, v, R, r, n, c, nr = 0) { const P = []; for (let i = 0; i <= n * 14; i++) { const t = (i / 14) * PI * 2, q = R * (1 - 0.1 * (i / (n * 14)) + 0.05 * los(i + nr)); P.push([u + Math.cos(t) * q, r + (i / (n * 14)) * r * 2 * (n - 1), v + Math.sin(t) * q, r]); } tuba(m, P, 5, c); }
export { faz, plytka };
// Pochyła belka albo płyta: wierzch od (u0, h0) do (u1, h1), między v0 i v1, grubość g liczona w pionie; nic nie schodzi pod ziemię.
export function skosna(m, [u0, h0], [u1, h1], v0, v1, g, c, { top = c, konce = true } = {}) {
  const d0 = Math.max(0.002, h0 - g), d1 = Math.max(0.002, h1 - g), n = [-(h1 - h0), u1 - u0, 0], sp = [h1 - h0, u0 - u1, 0];
  m.face([[u0, h0, v0], [u1, h1, v0], [u1, h1, v1], [u0, h0, v1]], top, n); m.face([[u0, d0, v0], [u1, d1, v0], [u1, d1, v1], [u0, d0, v1]], c, sp);
  for (const [v, s] of [[v0, -1], [v1, 1]]) m.face([[u0, d0, v], [u1, d1, v], [u1, h1, v], [u0, h0, v]], c, [0, 0, s]); if (konce) for (const [u, d, h, s] of [[u0, d0, h0, -1], [u1, d1, h1, 1]]) m.face([[u, d, v0], [u, d, v1], [u, h, v1], [u, h, v0]], c, [s, 0, 0]);
}
// Potykacz: dwie ramy z listew zbite u góry, plakat 0,53 × 0,68 m po obu stronach ±v.
export function potykacz(m, d, q, D, pole, B = [0.62, 0.42, 0.26]) {
  const w = 0.29, h = 0.88, t = 0.2; for (const s of [-1, 1]) {
    const F = rama([0, 0.012, s * (0.02 + t)], [-s, 0, 0], [0, 1, -s * t / h]); for (const e of [-1, 1]) { d.quad(q, [F(e * w - 0.022, 0, 0.012), F(e * w - 0.022, h, 0.012), F(e * w + 0.022, h, 0.012), F(e * w + 0.022, 0, 0.012)], F.n, B, [0, 0.1, 0.36, 0.14]); d.quad(q, [F(e * (w + 0.022), 0, 0.012), F(e * (w + 0.022), h, 0.012), F(e * (w + 0.022), h, -0.012), F(e * (w + 0.022), 0, -0.012)], F.k(e, 0), B, [0, 0.5, 0.36, 0.52]); }
    for (const y of [0.1, h - 0.04]) d.quad(q, [F(-w, y - 0.022, 0.0125), F(w, y - 0.022, 0.0125), F(w, y + 0.022, 0.0125), F(-w, y + 0.022, 0.0125)], F.n, B, [0, 0.3, 0.3, 0.34]); d.quad(q, [F(-w, 0, -0.012), F(w, 0, -0.012), F(w, h, -0.012), F(-w, h, -0.012)], F.n.map((x) => -x), B.map((x) => x * 0.65)); D.na(q, F, 0, h / 2 + 0.03, 2 * w - 0.05, h - 0.2, PI, pole, 0.0135);
  }
  m.as = 'stal'; for (const e of [-1, 1]) tuba(m, [[e * w, 0.012 + h, -0.03, 0.007], [e * w, 0.012 + h, 0.03, 0.007]], 6, 0x8b9194);
}
