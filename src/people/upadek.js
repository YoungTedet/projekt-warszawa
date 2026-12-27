// Cały upadek jednej osoby: bezwładne ciało (ragdoll.js), chwila leżenia i wstawanie z nagrania (wstawanie-spis.js). Wspólne dla skatera i przechodniów; bez three.js.
// `root` { x, y, z, ang } to miejsce i kierunek postaci, `kosci(out)` zapisuje 16 macierzy względem niego, `x`, `y`, `z` to miejsce ciała dla kamery, kolizji i dźwięku.
import { Ragdoll, zapisz, odczytaj, miedzy, rozsun, najnizej, odsunRece } from './ragdoll.js';
import { solve } from './rig.js';
import { ground } from '../skate/stand.js';
import { readPose, odbijPoze, POSE } from './nagrania-format.js';
import { WSTAWANIE, WIERSZE_WSTAWANIA } from './wstawanie-spis.js';

let dane = null; // klatki wstawania; bez nich osoba podnosi się prosto z leżenia do stania
export function ustawWstawanie(b) { const a = b instanceof Int16Array ? b : new Int16Array(b.buffer ? b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) : b); if (a.length !== WIERSZE_WSTAWANIA * POSE) throw new Error('plik wstawania z innej wersji niż spis'); dane = a; }
export const wczytajWstawanie = () => fetch(`${import.meta.env?.BASE_URL ?? '/'}ruchy/wstawanie.bin`).then((r) => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); }).then(ustawWstawanie).catch((e) => console.warn('ruchy: wstawanie niedostępne', e));

const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), ease = (t) => { const k = clamp(t, 0, 1); return k * k * (3 - 2 * k); }, wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)), WEJSCIE = 0.5, WYJSCIE = 0.45, NAJDLUZEJ = 4.2; // s
const TMP = new Float32Array(192), BUF = new Int16Array(POSE), klatka = (c, i, lustro) => { const o = (c.row + i) * POSE; return solve(lustro ? readPose(odbijPoze(dane, o, BUF), 0) : readPose(dane, o), TMP), TMP; };
// Zwykłe stanie: z niego zaczyna się upadek przechodnia i na nim kończy się wstawanie.
const POZA = { hip: [0, 0.905, 0], pelvis: [0, 0.03, 0], spine: [0, 0.03, 0], chest: [0, 0.02, 0], head: [0, 0, 0], footL: { p: [0.02, 0.085, -0.1] }, footR: { p: [-0.02, 0.085, 0.1] }, armL: { swing: 0.05, out: 0.12, elbow: 0.25 }, armR: { swing: 0.05, out: 0.12, elbow: 0.25 } };
export const STOI = new Float32Array(192); solve(POZA, STOI);
const KROK = new Float32Array(192); solve({ ...POZA, hip: [0, 0.885, 0], footL: { p: [0.24, 0.085, -0.09] }, footR: { p: [-0.26, 0.12, 0.09], pitch: 0.5 }, armL: { swing: -0.3, out: 0.12, elbow: 0.3 }, armR: { swing: 0.35, out: 0.12, elbow: 0.45 } }, KROK);

export class Upadek {
  // W: CollisionWorld; pose: 16 macierzy (domyślnie stanie albo krok), root: gdzie stoi, s: wzrost / 1,76. Opcje: stary, idzie, lezy (s leżenia), tempo, seed, wolno(x, z) = czy tu można stanąć, ku() = punkt, do którego chce się obrócić, uniesie = widok sam podnosi ciało, gdy ręka weszłaby w ziemię.
  constructor(W, root, s = 1, { pose = null, idzie = false, stary = false, lezy = 0.5, tempo = 1, seed = 0.5, wolno = null, ku = null, ubranie = 0.015, uniesie = false } = {}) {
    Object.assign(this, { W, s, stary, lezy, tempo, seed, wolno, ku, ubranie, uniesie, etap: 'leci', t: 0, start: { ...root }, root: { ...root }, x: root.x, y: root.y, z: root.z, v: 0, uderzyl: false }); this.rag = new Ragdoll(W, pose ?? (idzie ? KROK : STOI), root, s, undefined, ubranie); this.S = this.rag.stan();
  }
  // Pęd na starcie: f(wysokość w pozycji wyjściowej 0–1,76, strona −1/0/1) → [vx, vy, vz] dla każdej bryły.
  pchnij(f) { for (const b of this.rag.b) { const v = f(b.c[1], Math.sign(b.c[2])); for (let k = 0; k < 3; k++) b.v[k] += v[k]; } return this; }
  step(dt, szybciej = false) {
    if (!(dt > 0) || this.etap === 'koniec') return; this.t += dt; const R = this.rag;
    if (this.etap === 'leci' || this.etap === 'lezy') {
      const vy = R.b[2].v[1], O = this.inny; if (O && O.etap === 'leci' && this.t < 1.5) rozsun(R, O.rag); R.step(dt); this.v = Math.hypot(R.b[0].v[0], R.b[0].v[2]); this.S = R.stan(); const h = this.S.hip; [this.x, , this.z] = h; const f = this.W.floor(h[0], h[2], h[1], 0.1); this.y = Math.max(Number.isFinite(f) ? f : h[1], h[1] - 0.92 * this.s); odsunRece(this.S, this.s, this.ubranie, this.uniesie ? -1e9 : this.y);
      if (!this.uderzyl && vy < -1.2 && R.b[2].v[1] > vy * 0.4) this.uderzyl = -vy; // tułów dotknął ziemi: chwila na dźwięk
      this.root = this.t < 0.12 ? this.start : { x: h[0], y: this.y, z: h[2], ang: this.start.ang };
      if (this.etap === 'leci') { if ((R.still > 0.2 && this.t > 0.7) || this.t > NAJDLUZEJ) { this.etap = 'lezy'; this.t1 = 0; } } else if ((this.t1 += dt * (szybciej ? 4 : 1)) > this.lezy) this.wstan(); return;
    }
    this.t1 += dt * (szybciej ? 2 : 1); const { klip: c, cel } = this, T = this.czas, s = this.s; let S;
    if (c) { const u = clamp(this.t1 * 30 * c.tempo * this.tempo, 0, c.n - 0.001), i = Math.floor(u), A = odczytaj(klatka(c, i, this.lustro), cel, s), B = odczytaj(klatka(c, i + 1, this.lustro), cel, s); S = miedzy(A, B, u - i); } else S = odczytaj(STOI, cel, s);
    const k = ease(this.t1 / (c ? WEJSCIE : 1.1)); if (k < 1) S = miedzy(this.od, S, k); const e = ease((this.t1 - T + WYJSCIE) / WYJSCIE); if (e > 0) S = miedzy(S, odczytaj(STOI, cel, s), e); odsunRece(S, s, this.ubranie); const dol = najnizej(zapisz(S, cel, s, TMP), this.ubranie) * s; if (dol < 0) S.hip = [S.hip[0], S.hip[1] - dol, S.hip[2]]; /* mieszanie dwóch póz mogło opuścić łokieć albo kolano pod ziemię */ this.S = S; this.root = cel; this.v = 0;
    const q = ease(this.t1 / T); this.x = this.z0[0] + (cel.x - this.z0[0]) * q; this.z = this.z0[1] + (cel.z - this.z0[1]) * q; this.y = cel.y; if (this.t1 >= T) this.etap = 'koniec';
  }
  // Czy w tym miejscu da się stanąć: płasko, bez ścian i wody.
  miejsce(x, z, y) {
    const W = this.W, f = ground(W, x, z, y + 0.1, 0.35); if (!Number.isFinite(f) || Math.abs(f - y) > 0.5 || W.hits(x, z, f, 0.26, 1.7) || W.water?.(x, z)) return null; for (const [a, b] of [[0.28, 0], [-0.28, 0], [0, 0.28], [0, -0.28]]) if (Math.abs(W.floor(x + a, z + b, f + 0.05, 0.1) - f) > 0.05) return null; return f;
  }
  // Wybór nagrania, które zaczyna się tak, jak leży ciało, i miejsca, w którym osoba na końcu stanie.
  wstan() {
    const L = this.rag.lezy(), h = this.S.hip, s = this.s; let best = null, top = Infinity; const goal = this.ku?.(), los = (i) => { const v = Math.sin(this.seed * 917 + i * 37.7) * 43758.5; return v - Math.floor(v); };
    if (dane) WSTAWANIE.forEach((c, i) => { for (const m of [false, true]) { const g = m ? -1 : 1, d = Math.hypot(L.przod - c.przod, L.bok - c.bok * g) + 0.35 * los(i * 2 + m) + (!!c.stary !== !!this.stary ? 0.9 : 0); if (d > top + 1.2) continue;
      for (const o of [0, 0.5, -0.5, 1, -1, 1.6, -1.6]) { const ang = L.ku - c.ku * g + o, C = Math.cos(ang), Q = Math.sin(ang), x = h[0] - (C * c.x - Q * c.z * g) * s, z = h[2] - (Q * c.x + C * c.z * g) * s, y = this.miejsce(x, z, this.y), wrog = goal ? 0.12 * Math.abs(wrap(Math.atan2(goal.z - z, goal.x - x) - ang)) : 0, k = d + Math.abs(o) * 0.7 + wrog + (y === null ? 3 : 0) + (this.wolno && !this.wolno(x, z) ? 2 : 0); if (k < top) { top = k; best = { c, m, cel: { x, y: y ?? this.y, z, ang: wrap(ang) }, ok: y !== null }; } } } });
    best ??= { c: null, m: false, cel: { x: h[0], y: this.y, z: h[2], ang: L.przod < 0 ? L.ku : L.ku + Math.PI }, ok: this.miejsce(h[0], h[2], this.y) !== null };
    if (!best.ok) szukaj: for (let r = 0.3; r < 4; r += 0.3) for (let i = 0; i < 12; i++) { const a = (i / 12) * 2 * Math.PI, x = best.cel.x + Math.cos(a) * r, z = best.cel.z + Math.sin(a) * r, y = this.miejsce(x, z, this.y); if (y !== null && (!this.wolno || r > 2 || this.wolno(x, z))) { Object.assign(best.cel, { x, y, z }); break szukaj; } }
    Object.assign(this, { etap: 'wstaje', t1: 0, klip: best.c, lustro: best.m, cel: best.cel, od: this.S, z0: [this.x, this.z], czas: best.c ? best.c.n / (30 * best.c.tempo * this.tempo) : 1.3 });
  }
  kosci(out, o = 0, root = this.root, s = this.s) { return zapisz(this.S, root, s, out, o); }
}
// Poza z ekranu: macierze kości `data` pomnożone przez macierz siatki `m` (kolumnami, jak w three.js) → macierze względem punktu `at` i kierunku siatki.
export function poza(data, m, at) {
  const ang = Math.atan2(m[2], m[0]), c = Math.cos(ang), q = Math.sin(ang), R = [[c, 0, q], [0, 1, 0], [-q, 0, c]], M = [0, 1, 2].map((r) => [m[r], m[4 + r], m[8 + r], m[12 + r] - [at.x, at.y, at.z][r]]), L = R.map((v) => [0, 1, 2, 3].map((k) => v[0] * M[0][k] + v[1] * M[1][k] + v[2] * M[2][k])), out = new Float32Array(192);
  for (let k = 0; k < 16; k++) for (let r = 0; r < 3; r++) for (let j = 0; j < 4; j++) { const o = k * 12; out[o + r * 4 + j] = L[r][0] * data[o + j] + L[r][1] * data[o + 4 + j] + L[r][2] * data[o + 8 + j] + (j === 3 ? L[r][3] : 0); }
  return { pose: out, root: { x: at.x, y: at.y, z: at.z, ang } };
}
