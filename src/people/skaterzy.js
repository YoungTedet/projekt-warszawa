// Inni skaterzy w mieście (kto i gdzie: skaterzy-spis.js). Przejazdy są nagrane z fizyki i postaci gracza (scripts/skaterzy.mjs), więc tu tylko odtwarzamy klatki i tor:
// na jezdni przejazd zwalnia i czeka, gdy ktoś stoi na drodze, a w locie i na krawędzi biegnie zawsze swoim tempem. Daleko od obu miejsc klasa liczy tylko dwie odległości.
import * as THREE from 'three';
import { CLIPS, rowOf } from './human.js';
import { jest, tory } from './nagrania.js';
import { stride, gaze } from './crowd.js';
import { person } from './wardrobe.js';
import { seatLift } from './siedziska.js';
import { Typy } from './typy-widok.js';
import { boardModel } from '../skate/rider.js';
import { ruchomy, staly } from '../world/przedmioty.js';
import { SKATERZY, PLAN, ramy, TOR, MM } from './skaterzy-spis.js';
import { PRZEJAZDY, MONTAZ, POSTOJ } from './skaterzy-dane.js';

const NEAR = 175, FAR = 215, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), ease = (k) => k * k * (3 - 2 * k), wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)), lerp = (a, b, k) => a + (b - a) * k;
const STOI = [MONTAZ + 0.3, MONTAZ + POSTOJ - 0.2], LUZ = 0.72, PRZOD = 1.7; // s: odcinek nagrania odtwarzany na postoju tam i z powrotem; m: wolne miejsce wokół toru; s: na ile naprzód patrzy jeździec
const BLATY = ['#d6452f', '#2f6fb0', '#e0a92e', '#3f8f5a', '#8a4fa0', '#e8e2d2', '#c2562b', '#26a3a0', '#b03a5b'];
const KLIP = new Map(PRZEJAZDY.map((c) => [c.id, c]));
const { idz, obroc, widac } = Typy.prototype;

// Jedna siatka na wszystkie deski: model gracza scalony w jedną geometrię, a kolor instancji barwi tylko spód blatu (staly() wyłącza go dla reszty). Kod materiału z wierzchołków zostaje, zmienia się sama barwa.
function deski(n) {
  const g = boardModel(), P = [], N = [], C = [], v = new THREE.Vector3(), nm = new THREE.Matrix3(); g.updateMatrixWorld(true);
  g.traverse((o) => { if (!o.isMesh) return; const q = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry, p = q.attributes.position, r = q.attributes.normal, k = q.attributes.color, c = o.material.color, blat = c.getHexString() === 'd6452f'; nm.getNormalMatrix(o.matrixWorld); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld); P.push(v.x, v.y, v.z); v.fromBufferAttribute(r, i).applyMatrix3(nm).normalize(); if (blat) v.negate(); N.push(v.x, v.y, v.z); C.push(...(blat ? [k.getX(i), k.getY(i), k.getZ(i)] : staly([k.getX(i) + k.getY(i) * (1 - c.r), k.getY(i) * c.g, k.getZ(i) * c.b]))); } });
  const G = new THREE.BufferGeometry(); for (const [k, a, s] of [['position', P, 3], ['normal', N, 3], ['color', C, 3]]) G.setAttribute(k, new THREE.Float32BufferAttribute(a, s));
  const mat = ruchomy('rzeczy', { side: THREE.DoubleSide });
  const m = new THREE.InstancedMesh(G, mat, n); for (let i = 0; i < n; i++) m.setColorAt(i, new THREE.Color(BLATY[i % BLATY.length])); m.count = 0; m.visible = false; m.frustumCulled = false; m.castShadow = m.receiveShadow = true; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.name = 'deski skaterów'; return m;
}

// Klatka nagrania w chwili t: numer wiersza i tor. `s.k` pamięta poprzednią klatkę, więc szukanie jest darmowe.
export function klatka(id, t, s = {}) {
  const c = KLIP.get(id), T = tory(), o = (i) => (c.row + i) * TOR; let k = clamp(s.id === id ? s.k : 0, 0, c.n - 1); t = clamp(t, c.od, c.dur) * 240; s.id = id;
  while (k > 0 && T[o(k)] > t) k--; while (k < c.n - 1 && T[o(k + 1)] <= t) k++; s.k = k;
  const a = o(k), b = a + TOR, u = clamp((t - T[a]) / Math.max(1, T[b] - T[a])), w = (i) => lerp(T[a + i], T[b + i], u);
  return { wiersz: CLIPS[id].row + 0.5 + k + u, x: w(1) / MM, y: w(2) / MM, z: w(3) / MM, ang: T[a + 4] / 1e4 + wrap((T[b + 4] - T[a + 4]) / 1e4) * u, stan: T[a + 5], d: [w(6) / MM, w(7) / MM, w(8) / MM], q: [w(9), w(10), w(11), w(12)] };
}
const naZiemi = (id, i) => { const T = tory(), o = (KLIP.get(id).row + i) * TOR; return (T[o + 5] & 3) === 0 && T[o + 2] < 0.03 * MM; };

const AKTOR = (ziarno) => ({ live: false, wlasny: true, x: 0, y: 0, z: 0, ang: 0, f: 0, shift: ziarno * 7, speed: 0, pace: 1.25, gait: 2, mix: 0, rowA: 1, rowB: 1, px: 0, pz: 0, rest: 'idle', clip: 'walkM', turn: 0, nod: 0, twist: 0, eye: 0, eyeY: 0, until: 0, talk: null, play: null, dodge: undefined, open: 0, smile: 0, brow: 0, bok: 0, v: 0, k: 1, przed: null });
const hex = (c) => { const k = new THREE.Color(c); return [k.r, k.g, k.b]; };

export class Skaterzy {
  constructor(scene, idlers, city) {
    this.idlers = idlers; this.pool = idlers.pool; this.osoby = new Map(); this.siatka = null; this.scene = scene; this.o = new THREE.Object3D(); this.q = new THREE.Quaternion(); this.q2 = new THREE.Quaternion();
    this.miejsca = Object.entries(ramy(city)).filter(([, R]) => R).map(([id, R]) => ({ id, R, x: R.x, z: R.z, plan: PLAN[id], live: false }));
    this.pool.hooks.push((dt, t, C) => this.krok(dt, t, C)); if (new URLSearchParams(globalThis.location?.search ?? '').has('skaterzy')) for (const m of this.miejsca) console.info(`skaterzy ${m.id}: ?x=${m.x.toFixed(1)}&z=${m.z.toFixed(1)}`);
  }
  // Osoba powstaje raz, gdy gracz pierwszy raz się zbliży. Postać ma na stałe z listy STALI w obsada.js.
  osoba(nr) {
    let a = this.osoby.get(nr); if (a) return a; const S = SKATERZY.find((s) => s.nr === nr), P = person(S.ziarno, S.opt), { bluza, ...L } = S.popraw; P.miara = [0.97, 1.03]; P.kto = `skater${nr}`;
    for (const k of ['bottom', 'second', 'shoes']) if (L[k]) L[k] = hex(L[k]); Object.assign(P.look, L); a = this.pool.add(AKTOR(S.ziarno)); a.nr = nr; this.pool.dress(a, P); this.osoby.set(nr, a); return a;
  }
  postaw(m) {
    const { R, plan } = m; m.live = true; if (!this.siatka) this.scene.add((this.siatka = deski(SKATERZY.length + 4)));
    m.jazda ??= plan.jazda.map((p, i) => ({ p, a: this.osoba(p.nr), n: i * 2, gosc: null })); m.stoi ??= plan.siedzi.map((p) => ({ p, a: this.osoba(p.nr) })); m.idzie ??= plan.chodzi.map((p) => ({ p, a: this.osoba(p.nr) }));
    m.jazda.forEach((s, i) => { Object.assign(s, { stan: 'postoj', id: `t_${s.p.trasy[0]}`, t: STOI[0], faza: 0, czekaj: 2 + 7 * i, r: 1, mig: 1, stoj: 0, wolno: true, spr: 0, lezy: null, kl: {} }); s.a.live = true; this.zKlatki(m, s, klatka(s.id, s.t, s.kl)); s.a.dodge = undefined; });
    for (const s of m.stoi) { const [x, z] = R.swiat(s.p.u, s.p.v); Object.assign(s.a, { live: true, x, z, y: s.p.y + seatLift(s.a.who), ang: R.kat + s.p.ang, rest: s.p.ruch, clip: s.p.ruch }); }
    for (const s of m.idzie) { const D = s.p.droga.map((p) => R.swiat(...p)); Object.assign(s, { D, kier: 1, i: 1, stoi: 0 }); Object.assign(s.a, { live: true, x: D[0][0], z: D[0][1], px: D[0][0], pz: D[0][1], y: 0, ang: Math.atan2(D[1][1] - D[0][1], D[1][0] - D[0][0]), clip: s.p.bieg ? 'tBiegnie' : 'tNiesie', rest: 'tCzeka', pace: s.p.bieg ? 2.7 : 1.2, gait: 2, speed: 0, v: 0, k: 1 }); }
    if (plan.kolega) { const s = m.jazda.find((q) => q.p.kolega), a = (m.kumpel = this.osoba(plan.kolega.nr)), f = s.a.ang + KLIP.get('tPiatkaA').bok; Object.assign(a, { live: true, x: s.a.x + Math.cos(f) * plan.kolega.przed, z: s.a.z + Math.sin(f) * plan.kolega.przed, y: 0, ang: f + Math.PI, rest: 'nWaitB', clip: 'walkM' }); a.dom = [a.x, a.z, a.ang]; }
  }
  zdejmij(m) { m.live = false; for (const s of [...m.jazda, ...m.stoi, ...m.idzie]) s.a.live = false; if (m.kumpel) m.kumpel.live = false; const F = this.idlers.sim?.walkers.fright; if (F) F.goscie = F.goscie.filter((g) => !m.jazda.some((s) => s.gosc === g)); for (const s of m.jazda) s.gosc = null; }
  krok(dt, t, C) {
    if (!C.ready) return; if (this.cx === undefined || Math.hypot(C.x - this.cx, C.z - this.cz) > 40) this.byl = false; this.cx = C.x; this.cz = C.z; let n = 0, brak = false;
    for (const m of this.miejsca) {
      if (this.bez === m.id) { if (m.live) this.zdejmij(m); continue; } /* misja z wyścigiem: skatepark zajęty, skejtów nie ma */ const d = Math.hypot(m.x - C.x, m.z - C.z); if (!m.live) { if (d > NEAR) continue; if (tory() && jest('tPiatkaB') && jest('nWaitB') && (!this.byl || !widac(m, C))) this.postaw(m); else { brak = true; continue; } } else if (d > FAR && !widac(m, C)) { this.zdejmij(m); continue; }
      for (const s of m.jazda) { this.jedzie(m, s, dt, t); n = this.deska(n, s.a.nr, s.D); } const cel = m.jazda.reduce((b, s) => (s.stan === 'jazda' && (!b || s.p.kolega) ? s : b), null)?.a;
      for (const s of m.stoi) { this.siedzi(s.a, dt, t, cel); } if (m.kumpel) this.kumpel(m, dt, t, cel);
      for (const s of m.idzie) { this.idzie(m, s, dt, t); n = this.wDloni(n, s.a); }
      m.plan.deski.forEach(([u, v, k], i) => { const [x, z] = m.R.swiat(u, v); this.q.setFromAxisAngle(OY, -(m.R.kat + k) + Math.PI / 2); n = this.poloz(n, 5 + i, x, 0.081, z, this.q); });
    }
    if (!brak) this.byl = true; const M = this.siatka; if (!M) return; M.count = n; M.visible = n > 0; if (n) { M.instanceMatrix.needsUpdate = true; if (this.kolor) { M.instanceColor.needsUpdate = true; this.kolor = false; } }
  }

  // ---------- deski ----------
  poloz(n, nr, x, y, z, q) { const o = this.o, M = this.siatka; o.position.set(x, y, z); o.quaternion.copy(q); o.updateMatrix(); M.setMatrixAt(n, o.matrix); if ((M.kto ??= [])[n] !== nr) { M.kto[n] = nr; M.setColorAt(n, new THREE.Color(BLATY[(nr - 1) % BLATY.length])); this.kolor = true; } return n + 1; }
  deska(n, nr, D) { return this.poloz(n, nr, D.x, D.y, D.z, D.q); }
  // Położenie w dłoni jest policzone dla każdej klatki ruchu; mieszamy je tak samo jak karta miesza wiersze szkieletu.
  wDloni(n, a) {
    const T = tory(), wez = (r, q) => { for (const id of ['tNiesie', 'tBiegnie', 'tCzeka']) { const c = CLIPS[id], i = r - c.row - 0.5, ile = c.n + (c.low || 0); if (i < -0.01 || i > ile + 0.51) continue; const k = Math.min(ile - 1, Math.max(0, Math.floor(i))), u = i - k, o = (KLIP.get(id).row + k) * TOR; q.set(lerp(T[o + 9], T[o + TOR + 9], u), lerp(T[o + 10], T[o + TOR + 10], u), lerp(T[o + 11], T[o + TOR + 11], u), lerp(T[o + 12], T[o + TOR + 12], u)).normalize(); return [6, 7, 8].map((j) => lerp(T[o + j], T[o + TOR + j], u) / MM); } return null; };
    const A = wez(a.rowA, this.q), B = wez(a.rowB, this.q2), p = A && B ? A.map((v, i) => lerp(v, B[i], a.mix)) : A ?? B; if (!p) return n; if (A && B) this.q.slerp(this.q2, a.mix); else if (!A) this.q.copy(this.q2);
    const c = Math.cos(a.ang), s = Math.sin(a.ang), h = a.tall ?? 1; this.q2.setFromAxisAngle(OY, -a.ang); this.q.premultiply(this.q2); return this.poloz(n, a.nr, a.x + (c * p[0] - s * p[2]) * h, a.y + p[1] * h, a.z + (s * p[0] + c * p[2]) * h, this.q);
  }

  // ---------- jazda ----------
  zKlatki(m, s, K) { const a = s.a, R = m.R; a.x = R.x + K.x; a.y = K.y; a.z = R.z + K.z; a.ang = K.ang; s.K = K; a.rowA = a.rowB = K.wiersz; a.mix = 0; (s.D ??= { q: new THREE.Quaternion() }).x = R.x + K.d[0]; s.D.y = K.d[1]; s.D.z = R.z + K.d[2]; s.D.q.set(...K.q).normalize(); }
  // Czy tor jest wolny od chwili t do bezpiecznego miejsca za najbliższym skokiem albo ślizgiem.
  wolna(m, s, t) {
    const c = KLIP.get(s.id), T = tory(), o = (i) => (c.row + i) * TOR, F = this.idlers.sim?.walkers.fright, L = [], a0 = s.a; let k = s.kl.k ?? 0, kon = t + PRZOD; for (const b of this.pool.actors) if (b.live && b !== a0 && b !== m.kumpel && Math.abs(b.x - a0.x) < 16 && Math.abs(b.z - a0.z) < 16 && Math.abs(b.y - a0.y) < 1.4) L.push(b); if (F?.at) L.push(F.at); if (!L.length) return true;
    for (; k <= c.n; k++) { const j = o(k), tk = T[j] / 240; if (!naZiemi(s.id, k)) kon = Math.max(kon, tk + 0.5); if (tk > kon) break; const x = m.R.x + T[j + 1] / MM, z = m.R.z + T[j + 3] / MM; for (const b of L) if (Math.abs(b.x - x) < LUZ && Math.abs(b.z - z) < LUZ && Math.hypot(b.x - x, b.z - z) < LUZ) { s.za = tk - t; return false; } } return true;
  }
  jedzie(m, s, dt, t) {
    const a = s.a, c = KLIP.get(s.id), x0 = a.x, z0 = a.z; a.turn += -a.turn * Math.min(1, dt * 4); a.nod += -a.nod * Math.min(1, dt * 4); a.twist = 0;
    if ((s.spr -= dt) < 0 && (s.stan === 'postoj' || s.stan === 'jazda')) { s.spr = 0.15; s.wolno = this.wolna(m, s, s.t); }
    if (s.stan === 'postoj') { // stoi na desce; przejazd rusza dopiero przy wolnym torze
      s.faza += dt; const S = STOI[1] - STOI[0], cel = STOI[0] + (S * (1 - Math.cos(s.faza * 0.9))) / 2; s.t += clamp(cel - s.t, -dt, dt); if ((s.czekaj -= dt) < 0 && s.wolno) { s.stan = 'jazda'; s.r = 1; s.gleba = !!s.p.gleba && s.n % 3 === 1; s.n++; }
    } else if (s.stan === 'jazda') {
      const dol = naZiemi(s.id, s.kl.k ?? 0); s.r = clamp(s.r + (s.wolno || !dol ? dt * (dol ? 1.1 : 5) : -dt * clamp(0.8 / Math.max(0.1, s.za), 1.4, 5)), 0, 1); s.t += dt * ease(s.r) ** 0.5;
      if (s.gleba && s.t >= KLIP.get('t_gleba').od) { s.id = 't_gleba'; s.stan = 'gleba'; s.kl = {}; }
      else if (s.t >= c.dur) { s.z = this.zapamietaj(s); s.mig = 0; s.stan = c.id === 't_pad' && m.kumpel ? 'piatka' : 'postoj'; s.id = `t_${s.p.trasy[0]}`; s.t = STOI[0]; s.faza = 0; s.kl = {}; s.czekaj = 4 + 9 * Math.random(); s.piatka = 0; }
    } else if (s.stan === 'gleba') { s.t += dt; if (s.t >= c.dur) { s.lezy = true; s.stan = 'idzie'; this.pieszo(m, s); return; } }
    else if (s.stan === 'idzie') return this.poDeske(m, s, dt, t);
    else if (s.stan === 'wsiada') { s.t += dt; s.mig = Math.min(1, s.mig + dt * 4); if (s.t > MONTAZ + 0.2 && s.mig >= 1) { s.stan = 'jazda'; s.gleba = false; s.r = 1; } }
    this.zKlatki(m, s, klatka(s.id, s.t, s.kl));
    if (s.stan === 'piatka') { const P = CLIPS.tPiatkaA; s.piatka += dt / P.dur; const u = clamp(s.piatka); a.rowB = P.row + 0.5 + u * P.n; a.mix = Math.min(ease(clamp(s.piatka * P.dur * 4)), ease(clamp((1 - u) * P.dur * 4))); if (s.piatka >= 1) s.stan = 'postoj'; }
    if (s.stan === 'jazda' && s.r < 0.98 && naZiemi(s.id, s.kl.k)) { a.rowB = klatka(`t_${s.p.trasy[0]}`, (STOI[0] + STOI[1]) / 2 + 0.5 * Math.sin(t)).wiersz; a.mix = ease(1 - s.r); } // zwolnił, bo ktoś stoi na drodze: przestaje się odpychać i stoi na desce
    if (s.mig < 1 && s.z) this.przejscie(s, dt);
    a.v = dt > 0 ? Math.hypot(a.x - x0, a.z - z0) / dt : 0; this.zglos(s, m);
  }
  zapamietaj(s) { const a = s.a; return { wiersz: s.K.wiersz, x: a.x, y: a.y, z: a.z, ang: a.ang, D: { x: s.D.x, y: s.D.y, z: s.D.z, q: s.D.q.clone() } }; }
  // Łagodne przejście między dwoma nagraniami albo między chodem a nagraniem: początek układu i kąt mieszają się tak samo jak kości, więc biodra zostają w miejscu.
  przejscie(s, dt) { const a = s.a, z = s.z; if (s.stan !== 'wsiada') s.mig = Math.min(1, s.mig + dt * 2.5); const k = ease(s.mig); a.rowB = a.mix > 0.5 ? a.rowB : a.rowA; a.rowA = z.wiersz; a.mix = k; a.x = lerp(z.x, a.x, k); a.y = lerp(z.y, a.y, k); a.z = lerp(z.z, a.z, k); a.ang = z.ang + wrap(a.ang - z.ang) * k; if (z.D) { const D = s.D; D.x = lerp(z.D.x, D.x, k); D.y = lerp(z.D.y, D.y, k); D.z = lerp(z.D.z, D.z, k); this.q.copy(D.q); D.q.copy(z.D.q).slerp(this.q, k); } if (s.mig >= 1) s.z = null; }
  // Dla pieszych: kto jedzie szybko, ten straszy, a stojący na desce jest zwykłą przeszkodą.
  zglos(s) { const F = this.idlers.sim?.walkers.fright; if (!F) return; const a = s.a, g = (s.gosc ??= { r: 0.3, spot: true, host: a, id: -1, gap: 0, wide: 0 }); if (!F.goscie.includes(g)) F.goscie.push(g); Object.assign(g, { x: a.x, y: a.y, z: a.z, ang: a.ang, v: a.v, live: true, straszy: a.v > 1.2 ? `skater${a.nr}` : null }); }

  // ---------- po glebie: wstaje, idzie po deskę i na nią wchodzi ----------
  biodra(m, id, K) { const [x, z, ang] = KLIP.get(id).biodra, c = Math.cos(K.ang), s = Math.sin(K.ang); return { x: m.R.x + K.x + c * x - s * z, z: m.R.z + K.z + s * x + c * z, ang: K.ang + ang }; }
  pieszo(m, s) { const a = s.a, K = klatka('t_gleba', 99, {}), b = this.biodra(m, 't_gleba', K); s.z = { wiersz: K.wiersz, x: m.R.x + K.x, y: K.y, z: m.R.z + K.z, ang: K.ang }; s.mig = 0; Object.assign(a, { x: b.x, z: b.z, y: 0, ang: b.ang, px: b.x, pz: b.z, clip: 'walkM', rest: 'idle', gait: 2, speed: 0, v: 0, bok: 0, pace: 1.25 }); s.b = { x: b.x, z: b.z, ang: b.ang }; s.czas = 0; s.cel = this.biodra(m, 't_wraca', klatka('t_wraca', 0, {})); this.poDeske(m, s, 0, 0); }
  poDeske(m, s, dt, t) {
    const a = s.a; s.czas += dt; Object.assign(a, s.b); // s.b to prawdziwe miejsce pieszego, bo w przejściu obraz ma inny początek układu
    const blisko = Math.hypot(s.cel.x - a.x, s.cel.z - a.z) < 0.06; if (s.czas < 0.7) { a.v = 0; stride(a, dt); } else if (!blisko && !s.doszedl) idz.call(this, a, [s.cel.x, s.cel.z], dt, 1.15); else { s.doszedl = true; a.v = 0; const ok = obroc.call(this, a, s.cel.ang, dt); stride(a, dt); if (ok && a.gait >= 1.95) { s.doszedl = false; s.stan = 'wsiada'; s.id = 't_wraca'; s.t = 0; s.kl = {}; s.mig = 0; s.z = { wiersz: a.rowB, x: a.x, y: 0, z: a.z, ang: a.ang }; } }
    s.b = { x: a.x, z: a.z, ang: a.ang }; if (s.z && s.stan === 'idzie') { const Z = s.z, w = a.rowB; a.rowA = a.gait > 1.5 ? w : a.rowA; this.przejscie(s, dt); if (!Z) return; } this.zglos(s);
  }

  // ---------- reszta ekipy ----------
  petla(a, clip, dt, t) { Typy.prototype.petla.call(this, a, clip, dt, t); }
  naKogo(a, b, dt, k = 0.35) { const want = b ? clamp(wrap(Math.atan2(b.z - a.z, b.x - a.x) - a.ang), -1.05, 1.05) : 0; gaze(a, want, b ? 0.04 : 0, dt * 0.7, k); }
  siedzi(a, dt, t, cel) { this.petla(a, a.nr === 6 && Math.sin(t * 0.11) > 0.2 ? 'sitTalk' : a.nr === 5 && Math.sin(t * 0.083 + 2) > 0.5 ? 'sit' : 'sitLegs', dt, t); this.naKogo(a, cel, dt, 0.25); }
  // Kolega stoi obok pasa jazdy, patrzy na przejazd i przybija piątkę, gdy trik się udał.
  kumpel(m, dt, t, cel) { const a = m.kumpel, s = m.jazda.find((q) => q.p.kolega); if (s.stan === 'piatka') { const P = CLIPS.tPiatkaB, u = clamp(s.piatka); a.rowA = rowOf('nWaitB', t / CLIPS.nWaitB.dur + a.shift); a.rowB = P.row + 0.5 + u * P.n; a.mix = Math.min(ease(clamp(s.piatka * P.dur * 4)), ease(clamp((1 - u) * P.dur * 4))); a.k = 1; gaze(a, 0, 0, dt, 0.1); return; } this.petla(a, 'nWaitB', dt, t); this.naKogo(a, cel, dt); }
  // Chodzi albo biega tam i z powrotem z deską w ręce, na końcach chwilę stoi. Przed graczem i jadącymi się zatrzymuje.
  idzie(m, s, dt, t) {
    const a = s.a, D = s.D, G = this.idlers.sim?.walkers.fright?.at; if (s.stoi > 0) { s.stoi -= dt; a.v = 0; const c = D[s.i]; obroc.call(this, a, Math.atan2(c[1] - a.z, c[0] - a.x), s.stoi < 2 ? dt : 0); stride(a, dt); if (s.stoi > 2) this.naKogo(a, G, dt); return; }
    if (G && Math.abs(G.y - a.y) < 1.5) { const dx = G.x - a.x, dz = G.z - a.z, u = dx * Math.cos(a.ang) + dz * Math.sin(a.ang), w = -dx * Math.sin(a.ang) + dz * Math.cos(a.ang); if (u > 0 && u < 0.9 + a.v * 0.6 && Math.abs(w) < 0.6) { a.v = Math.max(0, a.v - dt * 6); a.x += Math.cos(a.ang) * a.v * dt; a.z += Math.sin(a.ang) * a.v * dt; stride(a, dt); return; } }
    const last = s.kier > 0 ? s.i === D.length - 1 : s.i === 0; if (idz.call(this, a, D[s.i], dt, a.pace, last)) { if (last) { s.kier *= -1; s.stoi = 4 + 5 * Math.random(); } s.i += s.kier; }
  }
}
const OY = new THREE.Vector3(0, 1, 0);
