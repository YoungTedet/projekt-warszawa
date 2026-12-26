// Jedenaście postaci z paczki Przymiarka-05 (warszawa.js i public/modele/rigs) w istniejącym ruchu ulicznym.
// Ruchem dalej rządzi symulacja: postać dostaje samotnego pieszego (Rysiek rowerzystę) i pokazuje się zamiast jego zwykłej sylwetki, dopóki ten jest blisko gracza.
// Pobiera się dopiero wtedy. Każdy z czterech poziomów detalu to osobno złożony aktor; strój i faza ruchu leżą tutaj, więc zmiana poziomu ich nie rusza.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { designs, loadDesign, outfit, applyOutfit, cityMaterials } from './warszawa.js';
import { scal } from './scal.js';
import { palceJedenastki } from './dlonie.js';
import { Stopy } from './stopy.js';
import { compile } from '../../world/shaders.js';
import { worldUniforms } from '../../world/shared.js';

const P = new THREE.Quaternion(), R = new THREE.Quaternion(), D = new THREE.Quaternion(), I = new THREE.Quaternion(), M = new THREE.Matrix4(), E = new THREE.Euler();
const tau = Math.PI * 2, wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const STARSI = new Set(['H07', 'H03', 'G01', 'G02']), ROWER = 'D14';
const WIDAC = 40, DALEKO = 80; // m: dalej niż WIDAC idzie zwykła sylwetka, a za DALEKO pieszy traci postać
const PROGI = [4, 12, 24], NAJWIECEJ = [1, 3], ZAPAS = 1.18; // m: granice poziomów 0–3; ile osób naraz ma poziom 0 (tylko ultra) i 1; gorszy poziom dopiero za granicą z zapasem
const TRZYMAJ = 40; // s: po tylu sekundach bez użycia pełny detal znika z pamięci

export class Jedenastka {
  constructor(crowd, bikes, { renderer, camera, target, ultra = () => false }) {
    this.crowd = crowd; this.bikes = bikes; this.gl = renderer; this.camera = camera; this.target = target; this.scene = crowd.pool.scene; this.ultra = ultra; this.busy = false; this.errors = new Set();
    const L = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder); this.read = (p) => L.loadAsync('/modele/' + p);
    this.list = designs.map((d) => ({ id: d.id, name: d.name, d, look: outfit(d.id, {}), woman: !/^(G|C|A12|D14)/.test(d.id), old: STARSI.has(d.id), who: null, b: null, lvl: [null, null, null, null], used: [0, 0, 0, 0], now: -1, f: 0, w: 1}));
    this.wolni = crowd.walkers.filter((a) => a.p.role === 'solo' && !a.mate && !a.p.spare && !a.grip && a.p.age > 0.2);
    this.stopy = new Stopy(this.scene); crowd.pool.jedenastka = this; crowd.pool.hooks.push((dt, t, C) => this.step(dt, t, C));
  }
  // Zmiana osoby z daleka albo poza kadrem, żeby nikt nie przemieniał się na oczach gracza.
  skryte(x, z, C) { const dx = x - C.x, dz = z - C.z, d = Math.hypot(dx, dz); return d > WIDAC * 0.9 || (C.ready && C.flat > 0.75 && dx * C.fx + dz * C.fz < -2); }
  szukaj(e, C) {
    const zajete = new Set(this.list.map((o) => o.a)), K = e.id === ROWER ? this.crowd.riders?.list ?? [] : this.wolni; let best = null, bd = 1e9;
    for (const a of K) {
      if (!a.live || zajete.has(a)) continue; if (e.id === ROWER ? a.b.scooter || a.b.brokul : a.woman !== e.woman || !!a.p.old !== e.old || !this.zwykly(a)) continue;
      const d = Math.hypot(a.x - C.x, a.z - C.z); if (d < 6 || d > DALEKO * 0.95 * (a.b ? 2.5 : 1) || Math.abs(a.y - C.y) > 5 || !this.skryte(a.x, a.z, C) || d >= bd) continue; best = a; bd = d;
    }
    if (best) this.wez(e, best);
  }
  wez(e, a) { e.a = a; e.f = a.f ?? 0; e.px = a.x; e.pz = a.z; e.w = 1; if (a.p) a.p.stoi = true; }
  oddaj(e) { if (e.a?.p) e.a.p.stoi = false; if (e.a?.b) e.a.b.wlasny = false; this.pokaz(e, -1); e.a = null; }
  // W pojeździe, na ławce i w odskoku pieszy zostaje zwykłą sylwetką, bo paczka nie ma tych ruchów.
  zwykly(a) { const p = a.p; return !p || !(a.inside || a.fix || p.goal?.seat || p.leap || p.trip?.state === 'inside'); }
  pokaz(e, l) { if (e.now === l) return; if (e.now >= 0 && e.lvl[e.now]?.root) e.lvl[e.now].root.visible = false; e.now = l; if (l >= 0) e.lvl[l].root.visible = true; }
  async zloz(e, l) {
    if (e.lvl[l]) return; this.busy = true; e.lvl[l] = { wait: true };
    try {
      const A = await loadDesign(e.d, this.read, l), dalej = () => new Promise((r) => setTimeout(r, 0)); await dalej(); applyOutfit(A, e.look); if (e.id === 'A08') dwaPaski(A); await dalej(); cityMaterials(A); let list = [], move = e.id === ROWER ? 'cycle' : 'walk';
      A.root.userData.place = 'both'; A.root.visible = false; A.root.name = `postać ${e.name} ${l}`; A.sample(0, move);
      A.root.traverse((o) => { o.frustumCulled = false; if (o.isMesh) { o.castShadow = false; o.receiveShadow = l < 2; list.push(o); } });
      e.krok ??= this.dlugosc(A); A.sample(0, move); if (l > 1) { let t = performance.now(); list = [await scal(A, () => performance.now() - t < 5 ? null : dalej().then(() => { t = performance.now(); }))]; list[0].receiveShadow = list[0].castShadow = true; } else { const T = (o) => (o.geometry.index?.count ?? 0) * (o.material.transparent ? 0 : 1); list.sort((a, b) => T(b) - T(a)).slice(0, e.id === ROWER ? 12 : 7).forEach((o) => { o.castShadow = true; }); } /* cień z bliska rzuca kilka największych części */ this.scene.add(A.root); await dalej(); await compile(this.gl, list, this.camera, this.scene, this.target); e.lvl[l] = { A, root: A.root, los: l > 1 }; if (l > 1) for (const g of new Set(list.map((o) => o.geometry))) g.userData.gotowa = true; e.used[l] = performance.now();
    } catch (x) { e.lvl[l] = null; this.errors.add(e.id + ': ' + x.message); console.warn('Postać', e.name, x); e.zla = true; }
    this.busy = false;
  }
  // Droga jednego pełnego cyklu (dwóch kroków): prędkość stopy, gdy stoi na ziemi, razy czas cyklu.
  dlugosc(A) {
    const T = A.clips[1].duration, F = A.skeleton.bones.find((b) => b.name === 'LeftFoot'), v = new THREE.Vector3(), Q = [], n = 48; for (let i = 0; i <= n; i++) { A.sample((T * i) / n % T, 'walk'); F.getWorldPosition(v); Q.push([v.y, v.z]); }
    const lo = Math.min(...Q.map((q) => q[0])), V = []; for (let i = 1; i <= n; i++) if (Q[i][0] < lo + 0.025) V.push((Q[i - 1][1] - Q[i][1]) * n / T); V.sort((a, b) => a - b); return { T, S: clamp((V[V.length >> 1] || 1) * T, 0.6, 2) };
  }
  step(dt, t, C) {
    this.tick = (this.tick ?? 0) + 1; this.t = t; const now = performance.now();
    if (this.tick % 20 === 0) for (const e of this.list) if (!e.a && !e.zla) { this.szukaj(e, C); if (e.a) break; }
    { const m = Math.hypot(C.x - (this.cx ?? C.x), C.z - (this.cz ?? C.z)), o = Math.abs(C.fx - (this.cf ?? C.fx)); this.cx = C.x; this.cz = C.z; this.cf = C.fx; this.stoi = m > dt * 0.4 || o > 0.004 ? 0 : (this.stoi ?? 0) + dt; }
    const U = this.ultra(), wolne = U ? [...NAJWIECEJ] : [0, 2], prog = U ? PROGI : [PROGI[0], 8, PROGI[2]]; /* poniżej ultra dokładne są dwie osoby do 8 m */ const R = this.list.filter((e) => e.a); for (const e of R) e.dist = Math.hypot(e.a.x - C.x, e.a.z - C.z, e.a.y - C.y + 1); R.sort((a, b) => a.dist - b.dist);
    for (const e of R) {
      const a = e.a; const kres = DALEKO * (a.b ? 2.6 : 1); /* rowerzystów jest mało i szybko przejeżdżają */ if (!a.live || e.dist > kres * 1.1 || (e.dist > kres && this.skryte(a.x, a.z, C))) { this.oddaj(e); continue; }
      let l = 0; while (l < 3 && e.dist > prog[l] * (e.now >= 0 && e.now <= l ? ZAPAS : 1)) l++; while (l < 2 && wolne[l] <= 0) l++; if (l < 2) wolne[l]--;
      e.chce = l; if (!this.busy && !e.zla) { let q = l; if (l < 2 && !e.lvl[l] && this.stoi < (l ? 0.4 : 1)) q = e.lvl[2] || e.lvl[3] ? -1 : 2; if (q >= 0 && !e.lvl[q]) this.zloz(e, q); } // poziomy 0 i 1 powstają jednym ciągiem (0,1–0,9 s), więc tylko wtedy, gdy gracz stoi; w ruchu wystarcza scalony poziom 2
      let s = l; if (!e.lvl[s]?.A) { s = -1; for (const k of [l + 1, l - 1, l + 2, l - 2, 3, 0]) if (e.lvl[k]?.A) { s = k; break; } }
      if (s >= 0 && (e.dist > WIDAC * (e.now >= 0 ? 1.12 : 1) || (e.now < 0 && !this.skryte(a.x, a.z, C)))) s = -1; // pojawia się z daleka albo poza wzrokiem
      if (!this.zwykly(a) || (a.y > this.crowd.pool.roof) || this.crowd.pool.out?.(a.x, a.y, a.z)) s = -1; this.pokaz(e, s); if (s >= 0) { e.used[s] = now; } if (a.b) a.b.wlasny = s >= 0;
    }
    if (this.tick % 120 === 0) for (const e of this.list) if (e.lvl[0]?.A && e.now !== 0 && now - e.used[0] > TRZYMAJ * 1000) { e.lvl[0].root.removeFromParent(); e.lvl[0].A.dispose(); e.lvl[0] = null; }
  }
  // Woła People.update() dla każdej widocznej osoby; true = rysuje ją ta warstwa.
  take(a, d, V) {
    const e = this.map.get(a); if (!e || e.now < 0) return false; const { A, root } = e.lvl[e.now], x = V ? V[0] : a.x, z = V ? V[1] : a.z, dt = Math.min(0.1, worldUniforms.uTime.value - (e.t0 ?? 0)); e.t0 = worldUniforms.uTime.value;
    root.position.set(x, a.y, z); root.rotation.y = Math.PI / 2 - a.ang; if (a.b) { root.rotation.order = 'YXZ'; root.rotation.z = a.lean ?? 0; }
    const v = Math.max(0, ((x - e.px) * Math.cos(a.ang) + (z - e.pz) * Math.sin(a.ang))); e.px = x; e.pz = z; if (d > 34 && (this.tick + a.row) % 2) { e.f += v < 1 ? v / this.miara(e, v, dt) : 0; return true; }
    if (a.b) { A.sample((((a.b.crank / tau) % 1) + 1) % 1 * this.obrot(A), 'cycle'); return true; }
    if (v < 1) e.f += v / this.miara(e, v, dt); const T = e.krok.T, ph = e.f * T /* bez zawijania: mruganie i ruch oczu liczą się z tego samego czasu, a klip zawija się sam */, stoi = clamp((a.gait ?? 0) - 1, 0, 1); e.w += clamp((stoi ? 0 : 1) - e.w, -dt * 4, dt * 4);
    if (e.w >= 1) A.sample(ph, 'walk'); else if (e.w <= 0) A.sample(this.t + e.f, 'idle'); else { // przejście między krokiem a postojem
      A.sample(this.t + e.f, 'idle'); const B = A.skeleton.bones; this.Q ??= Array.from({ length: 80 }, () => new THREE.Quaternion()); this.H ??= new THREE.Vector3(); let H = null; B.forEach((b, i) => { this.Q[i].copy(b.quaternion); if (b.name === 'Hips') { H = b; this.H.copy(b.position); } });
      A.sample(ph, 'walk'); const k = 1 - e.w * e.w * (3 - 2 * e.w); B.forEach((b, i) => b.quaternion.slerp(this.Q[i], k)); H?.position.lerp(this.H, k); root.updateMatrixWorld(true);
    }
    if (d < 25) palceJedenastki(A, a); this.glowa(e, A, a); if (d < 34) this.stopy.dodaj(A.skeleton, a.y); return true;
  }
  // Głowa i tułów idą za wzrokiem tak samo jak u reszty ludzi (`turn`, `nod`, `twist` z crowd.js). Obrót jest liczony wokół osi świata postaci, więc nie zależy od ustawienia kości w siatce.
  glowa(e, A, a) {
    const turn = a.turn ?? 0, nod = a.nod ?? 0, twist = a.twist ?? 0; if (Math.abs(turn) + Math.abs(nod) + Math.abs(twist) < 0.004) return; const K = (e.kosci ??= new Map()), B = K.get(A) ?? K.set(A, Object.fromEntries(['Spine2', 'Neck', 'Head'].map((n) => [n, A.skeleton.bones.find((b) => b.name === n)]))).get(A), { root } = A;
    const obroc = (b, y, x) => { if (!b) return; b.updateWorldMatrix(true, false); P.setFromRotationMatrix(M.extractRotation(b.parent.matrixWorld)); R.copy(root.quaternion).multiply(D.setFromEuler(E.set(x, y, 0, 'YXZ'))).multiply(I.copy(root.quaternion).invert()); b.quaternion.premultiply(I.copy(P).invert().multiply(R).multiply(P)); };
    obroc(B.Spine2, twist, 0); obroc(B.Neck, (turn - twist) * 0.4, -nod * 0.4); obroc(B.Head, (turn - twist) * 0.6, -nod * 0.6); (B.Spine2 ?? B.Neck).updateWorldMatrix(false, true);
  }
  // Przy wolnym marszu krok się skraca, a nie tylko zwalnia.
  miara(e, v, dt) { const k = e.krok; if (!k) return 1.2; const r = dt > 0 ? v / dt / (k.S / k.T) : 1; return k.S * clamp(Math.sqrt(r), 0.72, 1.12); }
  obrot(A) { return A.clips.find((c) => /rower|cycle/i.test(c.name))?.duration ?? this.czas ?? 1; }
  get map() { if (this.mt !== this.tick) { this.mt = this.tick; (this.mm ??= new Map()).clear(); for (const e of this.list) if (e.a) this.mm.set(e.a, e); } return this.mm; }
}
// Tamara: przy brzegu lampasów była cienka jasna lamówka, przez którą dwa pasy wyglądały jak trzy. Zostają dwa.
function dwaPaski(A) {
  A.root.traverse((o) => {
    if (!/^A08_Lampasy/.test(o.name)) return; const t = o.material.map, { data: d, width: w, height: h } = t.image, n = d.length / (w * h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w;) { const i = (y * w + x) * n; if (d[i] < 110 || d[i + 3] < 90) { x++; continue; } let k = x; while (k < w && d[(y * w + k) * n] >= 110) k++; if (k - x < w * 0.07) for (let q = x; q < k; q++) d.set([58, 60, 54], (y * w + q) * n); x = k; }
    t.needsUpdate = true;
  });
}
export async function wlaczJedenastke(crowd, riders, opt) { crowd.riders = riders; return new Jedenastka(crowd, null, opt); }
