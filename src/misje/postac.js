// Postać w scenie misji: osoba z własną teksturą kości (miasto.js, `gracz`), prowadzona pozą z kodu. Dwa źródła ruchu: klip z miasta (`klip`) i siad po turecku liczony na żywo (`siedzi`), w którym prawa ręka sięga do wskazanego punktu.
// Przejścia między pozami, spojrzenie i usta są tutaj, więc scena mówi tylko, co kto robi i na co patrzy.
import * as THREE from 'three';
import { J, ROW, solve, euler, app, sub, norm } from '../people/rig.js';
import { palm, gesture, DEFS } from '../people/clips.js';
import { CLIPS, kosciKlipu, maKosci } from '../people/human.js';

const N = ROW * 4, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), ease = (k) => k * k * (3 - 2 * k), lerp = (a, b, k) => a + (b - a) * k, TAU = Math.PI * 2, wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const BIODRA = 0.113, TULOW = J.shoulderY - J.hipY, ZASIEG = 0.5, NADGARSTEK = [-0.115, 0.075, 0]; // m: wysokość bioder w siadzie, barki nad biodrami, jak daleko sięga prosta ręka, nadgarstek względem palców trzymających figurę
const PUSZKA = [-0.039, -0.012, 0.083]; // nadgarstek względem środka trzymanej puszki
export const OCZY = 0.14; // m: oczy nad stawem szyi

// Siad po turecku. t: sekundy; cel: punkt dla palców prawej ręki w układzie postaci (x przód, y góra, z prawo) albo null; siega: 0–1; mowi: 0–1 gestykuluje; puszka: null albo przechył trzymanej puszki 0–1 (wtedy `cel` to jej środek).
export function siad(t, { cel = null, siega = 0, mowi = 0, pochyl = 0.2, puszka = null } = {}) {
  const NAD = puszka === null ? NADGARSTEK : PUSZKA;
  const a = (t / 9) * TAU, od = 0.03 * Math.sin(a), k = ease(siega); let lean = pochyl + 0.012 * Math.sin(a * 2), skret = 0;
  if (cel && k > 0) { let q = lean; for (; q < 1.05; q += 0.03) { const x = TULOW * Math.sin(q), y = BIODRA + TULOW * Math.cos(q); if (Math.hypot(cel[0] + NAD[0] - x, cel[1] + NAD[1] - y, cel[2] - J.shoulderZ * 0.8) < ZASIEG) break; } lean = lerp(lean, q, k); skret = lerp(0, clamp(-cel[2] * 0.9, -0.35, 0.35), k); }
  const udo = 0.3 + 0.14 * Math.sin(lean), spokoj = { to: [udo, 0.3, 0.2], pole: [-0.6, -0.5, 0.7], handM: palm(1, [0.85, -0.45, -0.25], [0.1, -1, 0]) }, gest = gesture(t / 7, 0, 0.42 + 0.04 * Math.sin(a), 1); let armR = spokoj;
  if (mowi > 0) armR = { ...(mowi > 0.5 ? gest : spokoj), to: spokoj.to.map((v, i) => lerp(v, gest.to[i], ease(mowi))) };
  if (cel && k > 0) { const p = puszka ?? 0, f = norm([0.72, -0.62, -0.18 - cel[2] * 0.4]), to = cel.map((v, i) => v + NAD[i]); armR = { to: armR.to.map((v, i) => lerp(v, to[i], k) + (i === 1 ? 0.1 * Math.sin(k * Math.PI) : 0)), pole: [-0.5, -0.35, 0.9], handM: k <= 0.4 ? armR.handM : puszka === null ? palm(1, f, [-0.35, -0.75, -0.45]) : palm(1, [0.75, 0.1 + 0.35 * p, -0.6], [-0.55, 0, -0.8]) }; }
  return { hip: [0, BIODRA, 0.004 * Math.sin(a)], pelvis: [0, lean * 0.42 - 0.08, 0], spine: [od + skret * 0.4, lean * 0.33 + 0.03, 0], chest: [skret * 0.6, lean * 0.25 + 0.05 + 0.007 * Math.sin(a * 3), 0], head: [0, 0, 0],
    footL: { p: [0.27, 0.075, 0.1], yaw: -1.2, pitch: 0.35, pole: [0.5, 0.35, -1] }, footR: { p: [0.36, 0.075, -0.08], yaw: 1.2, pitch: 0.35, pole: [0.5, 0.35, 1] },
    armL: { to: [udo - 0.02, 0.29, -0.22], pole: [-0.6, -0.4, -0.8], handM: palm(-1, [0.9, -0.35, 0.2], [0, -1, 0]) }, armR };
}

// Stoi i macha prawą ręką nad głową, wołając z daleka.
const wola = (t) => { const P = DEFS.idle.pose((t / 9) % 1), m = Math.sin(t * 9.5); return { ...P, spine: [0.04 * m, 0.03, 0.03], chest: [0.05 * m, 0.02, 0.02], armR: { to: [0.13, 1.84 - 0.03 * m * m, 0.27 + 0.15 * m], pole: [-0.25, -0.35, 1], handM: palm(1, [0.15, 1, 0.45 * m], [1, -0.1, 0]) } }; };
const NA_ZYWO = { siad: (p) => siad(p.t, { cel: p.cel && p.lokal(p.cel), siega: p.siega, mowi: p.gest, puszka: p.puszka }), wola: (p) => wola(p.t) }; // pozy liczone co klatkę; reszta to klipy miasta

export class Postac {
  // f: Osoba z miasto.js (mesh, data, write, update, a, grip)
  constructor(f, { oczami = null } = {}) { this.f = f; this.oczami = oczami; /* druga siatka bez głowy, do widoku z oczu */ this.t = Math.random() * 40; this.x = this.y = this.z = this.ang = 0; this.was = new Float32Array(N); this.k = 1; this.co = 'idle'; this.cel = null; this.siega = 0; this.puszka = null; this.mowi = 0; this.gest = 0; this.wzrok = null; this.glowa = [0, 0]; this.nastroj = null; this.spokojneRece = false; /* mówi bez gestów, np. Oskar nad planszą widziany z własnych oczu */ this.f.a.d = 1; }
  staw(x, y, z, ang) { Object.assign(this, { x, y, z, ang }); this.glowa[0] = this.glowa[1] = 0; return this; }
  // 'siad', 'wola', funkcja (t, postać) => poza dla rig.js albo nazwa klipu miasta, ale tylko z clips.js: klipy nagrane (n…, g…, r…) leżą wyłącznie na karcie graficznej, więc tu zastępuje je 'idle' ('idle', 'talk', 'listen', 'shrug', 'laugh', 'crossed', 'sit', …); czas przejścia w sekundach.
  robi(co, czas = 0.45) { if (typeof co !== 'function' && !NA_ZYWO[co] && !maKosci(co)) { console.warn(`Postać: klip ${co} nie ma kości w pamięci`); co = 'idle'; } if (co === this.co) return; this.was.set(this.f.data); this.k = czas > 0 ? 0 : 1; this.czas = czas; this.co = co; this.t0 = this.t; }
  // Punkt świata → układ postaci i odwrotnie.
  lokal(p) { const c = Math.cos(this.ang), s = Math.sin(this.ang), k = this.f.a.tall || 1, dx = p[0] - this.x, dz = p[2] - this.z; return [(dx * c + dz * s) / k, (p[1] - this.y) / k, (-dx * s + dz * c) / k]; }
  swiat(q) { const c = Math.cos(this.ang), s = Math.sin(this.ang), k = this.f.a.tall || 1; return [this.x + (q[0] * c - q[2] * s) * k, this.y + q[1] * k, this.z + (q[0] * s + q[2] * c) * k]; }
  szyja() { const D = this.f.data, o = 2 * 12, b = [0, J.neckY, 0]; return [0, 4, 8].map((r) => D[o + r] * b[0] + D[o + r + 1] * b[1] + D[o + r + 2] * b[2] + D[o + r + 3]); }
  // Kładzie przedmiot w prawej dłoni: idzie za kością, więc zostaje w palcach przy każdym ruchu i przejściu. w: { M, p } położenie przedmiotu w układzie dłoni w spoczynku, wiersz po wierszu; `chwyt` zgina palce (kciuk … mały, rozstawienie).
  wDloni(o, { M, p }) {
    const D = this.f.data, k = 9 * 12, c = Math.cos(this.ang), s = Math.sin(this.ang), t = this.f.a.tall || 1, R = [0, 4, 8].map((r) => [0, 1, 2, 3].map((j) => (D[k + r] * (j < 3 ? M[0][j] : p[0]) + D[k + r + 1] * (j < 3 ? M[1][j] : p[1]) + D[k + r + 2] * (j < 3 ? M[2][j] : p[2]) + (j < 3 ? 0 : D[k + r + 3])) * (j < 3 ? 1 : t)));
    this.mD ??= new THREE.Matrix4(); this.mD.set(...R[0].map((v, j) => v * c - R[2][j] * s + (j < 3 ? 0 : this.x)), ...R[1].map((v, j) => v + (j < 3 ? 0 : this.y)), ...R[0].map((v, j) => v * s + R[2][j] * c + (j < 3 ? 0 : this.z)), 0, 0, 0, 1); this.mD.decompose(o.position, o.quaternion, (this.vD ??= new THREE.Vector3()));
  }
  // Gdzie są usta; tu dochodzi puszka.
  usta() { const q = this.szyja(); return this.swiat([q[0] + 0.11, q[1] + 0.065, q[2]]); }
  oczy() { const q = this.szyja(); return this.swiat([q[0] + 0.07, q[1] + OCZY, q[2]]); }
  krok(dt) {
    const f = this.f, D = f.data; this.t += dt; this.kiedy = performance.now(); /* kiedy ostatnio żyła: imię nad głową ma tylko ktoś, kto naprawdę stoi */ if (this.wraca) { this.siega = Math.max(0, this.siega - dt * 2.4); if (!this.siega) { this.wraca = false; this.cel = null; } } this.gest += clamp((this.mowi && !this.spokojneRece ? 1 : 0) - this.gest, -dt * 2.2, dt * 2.2);
    if (typeof this.co === 'function') solve(this.co(this.t, this), D); else if (NA_ZYWO[this.co]) solve(NA_ZYWO[this.co](this), D); else { const c = CLIPS[this.co], u = (this.t - (c.once ? this.t0 : 0)) / c.dur; kosciKlipu(this.co, c.once ? Math.min(0.98, u) : u, D); }
    if (this.k < 1) { this.k = Math.min(1, this.k + dt / this.czas); const e = ease(this.k), W = this.was; for (let i = 0; i < N; i++) D[i] = W[i] + (D[i] - W[i]) * e; }
    // Głowa: niezależnie od tułowia patrzy na wskazany punkt, z ograniczeniem szyi.
    const q = this.szyja(), o = 3 * 12, tulow = Math.atan2(-D[2 * 12 + 8], D[2 * 12]); let want = null; if (this.wzrok) { const w = sub(this.lokal(this.wzrok), [q[0], q[1] + OCZY, q[2]]); want = [clamp(wrap(-Math.atan2(w[2], w[0]) - tulow), -1.2, 1.2) + tulow, clamp(-Math.atan2(w[1], Math.hypot(w[0], w[2])), -0.5, 0.95)]; }
    if (want) { const g = this.glowa, z = 1 - Math.exp(-dt * 6); if (!this.patrzy) { this.patrzy = true; } g[0] += (want[0] - g[0]) * z; g[1] += (want[1] - g[1]) * z; const R = euler([g[0], g[1] - 0.05, 0.03 * Math.sin(this.t * 0.7)]), b = app(R, [0, J.neckY, 0]); for (let r = 0; r < 3; r++) { D[o + r * 4] = R[0][r]; D[o + r * 4 + 1] = R[1][r]; D[o + r * 4 + 2] = R[2][r]; D[o + r * 4 + 3] = q[r] - b[r]; } } else this.patrzy = false;
    const a = f.a, usta = this.mowi && this.nagranie ? this.nagranie() * 0.85 /* rozwarcie ust z nagrania */ : this.mowi ? clamp(Math.abs(Math.sin(this.t * 12.5)) * (0.62 + 0.38 * Math.sin(this.t * 4.3)) * clamp(1.6 + 2.4 * Math.sin(this.t * 1.9)), 0, 1) * 0.8 : 0; a.talk = this.mowi ? { says: true } : null; a.open = (a.open ?? 0) + (Math.max(usta, this.rozdziaw ?? 0) - (a.open ?? 0)) * Math.min(1, dt * 24); a.smile = (a.smile ?? 0) + ((this.nastroj === 'smiech' ? 0.9 : 0.05) - (a.smile ?? 0)) * Math.min(1, dt * 5);
    f.grip = [this.chwytL ?? 0, this.chwyt ?? (this.siega > 0.6 && this.trzyma ? 0.6 : 0)]; f.write(); f.update(dt); if (this.oczami) this.bezGlowy(q);
  }
  bezGlowy(szyja) { const g = this.oczami, a = this.f.tex.image.data, b = g.tex.image.data, k = 3 * 12; b.set(a); for (let r = 0; r < 3; r++) { b[k + r * 4] = b[k + r * 4 + 1] = b[k + r * 4 + 2] = 0; b[k + r * 4 + 3] = THREE.DataUtils.toHalfFloat(szyja[r] - (r === 1 ? 0.03 : 0)); } g.tex.needsUpdate = true; g.grip = this.f.grip; g.update(0.016); }
  // Ustawia grupę, w której leży siatka postaci.
  naScene(root) { root.position.set(this.x, this.y, this.z); root.rotation.set(0, -this.ang, 0); }
}
