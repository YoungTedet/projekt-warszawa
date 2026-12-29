// Aktorzy i rekwizyty randki: Aktor to Postac, która umie jeszcze chodzić, siadać i robić krótkie czynności (pozy.js), a Stol trzyma filiżanki, talerze, telefony i widelce i co klatkę kładzie je tam, gdzie są: na blacie, w dłoni albo na tacy kelnera.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { DEFS } from '../../people/clips.js';
import { wczytajZestaw } from '../../world/modele.js';
import { Postac } from '../postac.js';
import { H_STOLU, ON, ONA, OSKAR, T1, kat, zeBaked } from './miejsce.js';
import { AKCJE, KUBEK, STOI, WIDELEC, zAkcja } from './pozy.js';
import { dajMine, srodekUst } from './mina.js';

const { sin, cos, hypot, min, max, atan2, exp, PI } = Math, wrap = (a) => atan2(sin(a), cos(a)), UCHO = [0.004, 1.592, 0.083], NADGARSTEK = [0, 0.875, 0.172], SRODRECZE = [0.035, 0.8, 0.165];
export class Aktor extends Postac {
  constructor(f, nazwa, root) { super(f); this.nazwa = nazwa; this.mina = dajMine(f); this.ustaSiatki = srodekUst(f.mesh.geometry); this.cel4 = [0.1, 0, 0, 0]; this.grupa = new THREE.Group(); this.grupa.add(f.mesh); f.mesh.name = nazwa; this.grupa.visible = false; root.add(this.grupa); this.faza = Math.random(); this.v = 0; this.pozy = new Map(); }
  // Poza z pozy.js, na którą można nakładać czynności.
  poza(f, czas = 0.7) { let q = this.pozy.get(f); if (!q) this.pozy.set(f, (q = zAkcja(f))); this.t0 = this.t; this.robi(q, czas); }
  graj(n, cel = null) { this.akc = { n, t0: this.t, d: AKCJE[n].d, u: 0 }; if (cel) this.cel = cel; }
  gra(n) { return this.akc?.n === n ? this.akc.u : 0; }
  // Droga po punktach (u, v); `potem` raz na końcu, `przodem`: kąt w osiach lokalu, w którym staje.
  idz(punkty, { v = 1.35, potem = null, przodem = null, niesie = false } = {}) { this.siedzi = null; this.droga = punkty.map((q) => zeBaked(...q)); this.vmax = v; this.potem = potem; this.przodem = przodem === null ? null : kat(przodem); this.niesie = niesie; }
  get idzie() { return !!this.droga; }
  // Siada z miejsca, w którym stoi, albo od razu (czas = 0).
  usiadz({ u, v, a }, f, czas = 1.1) { const [x, z] = zeBaked(u, v); this.droga = null; this.siedzi = { od: [this.x, this.z, this.ang], x, z, ang: kat(a), k: czas ? 0 : 1, czas: czas || 1 }; if (!czas) this.staw(x, 0, z, kat(a)); this.poza(f, czas); }
  stan(u, v, a, co = 'idle', czas = 0) { this.droga = this.siedzi = this.zblizenie = this.przodem = this.potem = this.akc = null; this.niesie = false; const [x, z] = zeBaked(u, v); this.staw(x, 0, z, kat(a)); if (typeof co === 'function') this.poza(co, czas); else this.robi(co, czas); }
  krok(dt) {
    const S = this.siedzi; if (S && S.k < 1) { S.k = min(1, S.k + dt / S.czas); const k = S.k * S.k * (3 - 2 * S.k); this.x = S.od[0] + (S.x - S.od[0]) * k; this.z = S.od[1] + (S.z - S.od[1]) * k; this.ang = S.od[2] + wrap(S.ang - S.od[2]) * min(1, k * 1.5); }
    if (this.droga) this.chodz(dt); else if (!S && this.przodem !== null && this.przodem !== undefined) this.ang += wrap(this.przodem - this.ang) * (1 - exp(-dt * 6));
    const m = 1 - exp(-dt * 6); for (let i = 0; i < 4; i++) this.mina[i] += ((this.mowi && i === 0 ? this.cel4[i] * 0.45 : this.cel4[i]) - this.mina[i]) * m;
    const w = this.wzrok; if (w && this.skinienie) this.wzrok = [w[0], w[1] - this.skinienie * hypot(w[0] - this.x, w[2] - this.z), w[2]]; super.krok(dt); this.wzrok = w; if (this.zblizenie) { const k = 1 - exp(-dt * 4); this.x += (this.zblizenie[0] - this.x) * k; this.z += (this.zblizenie[1] - this.z) * k; } this.naScene(this.grupa);
  }
  chodz(dt) {
    const q = this.droga[0], ost = this.droga.length === 1, dx = q[0] - this.x, dz = q[1] - this.z, d = hypot(dx, dz); if (d < (ost ? 0.05 : 0.3)) { this.droga.shift(); if (!this.droga.length) { this.droga = null; this.v = 0; if (this.niesie) this.poza(STOI.taca, 0.3); else this.robi('idle', 0.35); const f = this.potem; this.potem = null; f?.(); } return; }
    const chce = ost ? min(this.vmax, 0.3 + d * 1.7) : this.vmax; this.v += max(-3.2 * dt, min(2.8 * dt, chce - this.v)); const a = atan2(dz, dx), ile = min(d, this.v * dt); this.x += cos(a) * ile; this.z += sin(a) * ile; this.ang += wrap(a - this.ang) * (1 - exp(-dt * 7)); const D = DEFS[this.chod ?? 'walkM']; this.faza += ile / D.stride;
    this.krocz ??= () => { const P = D.pose(((this.faza % 1) + 1) % 1); if (!this.niesie) return P; const T = STOI.taca(this.t); return { ...P, armR: T.armR, armL: T.armL }; }; this.robi(this.krocz, 0.28);
  }
  kosc(k, q) { const D = this.f.data, o = k * 12; return [0, 4, 8].map((r) => D[o + r] * q[0] + D[o + r + 1] * q[1] + D[o + r + 2] * q[2] + D[o + r + 3]); } // punkt przy kości w układzie postaci
  usta() { return this.swiat(this.kosc(3, [this.ustaSiatki[0] + 0.004, this.ustaSiatki[1], 0])); }
  wSwiat([x, y, z]) { return this.swiat([x, y, z]); }
}

const V = new THREE.Vector3(), OS = new THREE.Vector3(0, 1, 0), lam = (c, o = {}) => new THREE.MeshLambertMaterial({ color: c, ...o });
const siatka = (l) => { const g = mergeGeometries(l.map(([geo, c]) => { const q = geo.index ? geo.toNonIndexed() : geo.clone(); q.deleteAttribute('uv'); const n = q.attributes.position.count, k = new THREE.Color(c), a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([k.r, k.g, k.b], i * 3); q.setAttribute('color', new THREE.BufferAttribute(a, 3)); return q; })); return new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true })); };
const los = (i) => { const q = sin(i * 12.9898 + 4.1) * 43758.5453; return q - Math.floor(q); }, kul = (r, x, y, z, sx = 1, sy = 1, sz = 1) => new THREE.SphereGeometry(r, 9, 7).scale(sx, sy, sz).translate(x, y, z), walec = (r, h, x, y, z, r2 = r, n = 20) => new THREE.CylinderGeometry(r2, r, h, n).translate(x, y + h / 2, z);
// Jajecznica ze szczypiorkiem, naleśniki ze śliwką, szklanka, widelec, telefon, menu, kubek na wynos i terminal: drobiazgi widziane z kilku metrów.
const jajecznica = () => siatka([...Array.from({ length: 26 }, (_, i) => { const a = los(i) * 6.28, r = 0.058 * Math.sqrt(los(i + 40)); return [kul(0.014 + los(i + 80) * 0.009, cos(a) * r, 0.017 + los(i + 9) * 0.014 * (1 - r / 0.07), sin(a) * r, 1.25, 0.72, 1), ['#f2c037', '#f7d257', '#eeb52b'][i % 3]]; }), ...Array.from({ length: 20 }, (_, i) => { const a = los(i + 200) * 6.28, r = 0.05 * los(i + 240); return [walec(0.0022, 0.007, cos(a) * r, 0.034, sin(a) * r, 0.0022, 5), '#4d8a34']; }), [kul(0.034, 0.066, 0.022, -0.034, 1.1, 0.5, 0.75), '#a9682f'], [kul(0.03, 0.068, 0.03, -0.032, 1.05, 0.4, 0.7), '#ecd3a0']]);
const nalesniki = () => siatka([...Array.from({ length: 5 }, (_, i) => [walec(0.062 + los(i) * 0.006, 0.0095, (los(i + 5) - 0.5) * 0.01, 0.012 + i * 0.0105, (los(i + 7) - 0.5) * 0.01, 0.06, 26), i % 2 ? '#e0a85a' : '#d29143']), ...Array.from({ length: 7 }, (_, i) => [kul(0.013, cos(i * 0.9) * 0.028, 0.072, sin(i * 0.9) * 0.028, 1.2, 0.6, 0.8), i % 2 ? '#5b2347' : '#74305a']), [kul(0.017, 0, 0.078, 0, 1, 0.7, 1), '#fbf6ea']]);
const widelec = () => siatka([[new THREE.BoxGeometry(0.0055, 0.115, 0.0025).translate(0, -0.045, 0), '#d5d8da'], [new THREE.BoxGeometry(0.019, 0.02, 0.0025).translate(0, 0.022, 0), '#d5d8da'], ...[-0.0075, -0.0025, 0.0025, 0.0075].map((x) => [new THREE.BoxGeometry(0.0024, 0.034, 0.0022).translate(x, 0.047, 0), '#d5d8da'])]);
const szklanka = () => { const g = new THREE.Group(), s = new THREE.Mesh(new THREE.CylinderGeometry(0.033, 0.029, 0.115, 20, 1, true).translate(0, 0.0575, 0), lam('#dfeef0', { transparent: true, opacity: 0.32, side: THREE.DoubleSide, depthWrite: false })), w = new THREE.Mesh(new THREE.CylinderGeometry(0.0285, 0.027, 0.03, 18).translate(0, 0.017, 0), lam('#a9cdd6', { transparent: true, opacity: 0.55, depthWrite: false })); g.add(s, w); return g; }; // prawie wypita
const telefon = (obudowa, ekran) => { const g = new THREE.Group(), e = new THREE.Mesh(new THREE.PlaneGeometry(0.066, 0.146), new THREE.MeshBasicMaterial({ color: ekran })); g.add(new THREE.Mesh(new THREE.BoxGeometry(0.074, 0.156, 0.009), lam(obudowa)), e); e.position.z = 0.0052; g.ekran = e; return g; };
const kubekNaWynos = () => siatka([[walec(0.029, 0.11, 0, 0, 0, 0.038), '#f1e8d6'], [walec(0.036, 0.04, 0, 0.035, 0, 0.0385), '#8d9b84'], [walec(0.04, 0.012, 0, 0.11, 0, 0.037), '#2c2a26']]);
const terminal = () => siatka([[new THREE.BoxGeometry(0.075, 0.025, 0.16), '#2a2d31'], [new THREE.BoxGeometry(0.06, 0.004, 0.06).translate(0, 0.014, -0.04), '#9fc7d8']]);
const karta = () => { const c = document.createElement('canvas'); c.width = 256; c.height = 360; const g = c.getContext('2d'); g.fillStyle = '#efe4cd'; g.fillRect(0, 0, 256, 360); g.fillStyle = '#2c2a26'; g.textAlign = 'center'; g.font = 'italic 700 58px Georgia, serif'; g.fillText('Baked', 128, 200); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.28, 0.006), [0, 0, 0, 0, 0, 0].map((_, i) => (i > 3 ? lam('#ffffff', { map: t }) : lam('#e6d8ba')))); };

// Miejsca na blacie w układzie siedzącego: x od niego, z w prawo.
const MIEJSCA = { kubek: [0.4, 0.2], talerz: [0.43, 0.01], widelec: [0.42, 0.135], telefon: [0.37, -0.2], szklanka: [0.53, 0.22] };
const naStole = (s, [x, z], y = 0) => { const [px, pz] = zeBaked(s.u + cos(s.a) * x - sin(s.a) * z, s.v + sin(s.a) * x + cos(s.a) * z); return [px, H_STOLU + y, pz]; };
export class Stol {
  // osoby: { G, P, K, B }
  constructor(root, osoby) { this.root = root; this.o = osoby; this.rz = {}; this.gdzie = {}; }
  async wczytaj() {
    const M = await wczytajZestaw('baked'), R = this.root, z = (k) => { const m = new THREE.Mesh(M[k].g, M[k].m); m.scale.setScalar(M[k].s); return m; }, daj = (n, ...l) => { const g = new THREE.Group(); g.add(...l); g.name = `randka: ${n}`; g.traverse((m) => { if (m.isMesh) { m.castShadow = !m.material.transparent; m.receiveShadow = true; } }); R.add(g); this.rz[n] = g; return g; };
    for (const k of ['G', 'P', 'O']) { daj(`kubek${k}`, z('filizanka')); daj(`spodek${k}`, z('spodek')); } for (const k of ['G', 'P', 'O']) { const j = jajecznica(); j.position.y = 0.006; daj(`talerz${k}`, z('talerz'), j).jedzenie = j; daj(`widelec${k}`, widelec()); } const n = nalesniki(); n.position.y = 0.006; daj('nalesniki', z('talerz'), n).jedzenie = n;
    for (const [n, a, b] of [['telefonG', '#17181c', '#8fb4ff'], ['telefonP', '#d9b8b4', '#e9e6f2']]) { const t = telefon(a, b); daj(n, t).ekran = t.ekran; } daj('szklanka', szklanka()); daj('karta', karta()); daj('kubekB', kubekNaWynos()); daj('terminal', terminal()); daj('krzeslo', z('painted_wooden_chair_01')); daj('sluchawka', new THREE.Mesh(new THREE.SphereGeometry(0.0095, 10, 8).scale(1, 1.5, 0.8), lam('#ffffff')));
    return this;
  }
  // Początek randki: przed Łucją stoi prawie pusta szklanka i leży telefon.
  czysto() { for (const n of Object.keys(this.rz)) this.gdzie[n] = null; Object.assign(this.gdzie, { szklanka: 'stol', telefonP: 'reka' }); for (const n of ['talerzG', 'talerzP', 'talerzO', 'nalesniki']) this.rz[n].jedzenie.scale.setScalar(1); }
  daj(n, gdzie) { this.gdzie[n] = gdzie; }
  punkt(kto, co) { return naStole({ P: ONA, G: ON, O: OSKAR }[kto], MIEJSCA[co]); }
  // Kawa i jedzenie do czynności: gdzie sięga ręka (świat).
  cel(kto, co) { const q = co === 'nalesniki' ? [...zeBaked(T1[0], T1[1])] : null; return q ? [q[0], H_STOLU + 0.05, q[1]] : (([x, y, z]) => [x, y + (co === 'kubek' ? 0.045 : 0.03), z])(this.punkt(kto, co)); }
  klatka(dt, ja) {
    const O = { ...this.o, O: ja }; for (const [n, g] of Object.entries(this.rz)) {
      const w = this.gdzie[n], k = n.at(-1), A = O[k], rodzaj = n.slice(0, -1); g.visible = !!w; if (!w) continue; g.rotation.set(0, 0, 0);
      if (w === 'taca' || w === 'taca2') { const K = this.o.K, p = K.kosc(9, SRODRECZE), l = K.kosc(8, [SRODRECZE[0], SRODRECZE[1], -SRODRECZE[2]]), q = w === 'taca' ? p : l; g.position.set(...K.swiat([q[0] + 0.03, q[1] + 0.025, q[2]])); g.visible = K.grupa.visible; continue; }
      if (rodzaj === 'telefon') { this.telefon(g, w, A, k); continue; }
      if (n === 'sluchawka') { g.position.set(...this.o.G.swiat(this.o.G.kosc(3, UCHO))); g.visible = this.o.G.grupa.visible; continue; }
      if (n === 'karta') { const P = this.o.P; g.position.set(...P.swiat([0.41, 0.995, 0])); g.rotation.set(0, -P.ang + PI / 2, 0); g.rotateX(-0.25); g.visible = P.k >= 0.7; continue; }
      if (n === 'kubekB' || n === 'terminal') { const Q = n === 'terminal' ? this.o.K : this.o.B, p = Q.kosc(9, SRODRECZE); g.position.set(...Q.swiat([p[0] + 0.02, p[1] - (n === 'terminal' ? -0.02 : 0.05), p[2]])); g.rotation.y = -Q.ang - PI / 2; g.visible = Q.grupa.visible; continue; }
      if (n === 'krzeslo') { const [x, z] = zeBaked(6.35, 2.32); g.position.set(x, 0, z); g.rotation.y = PI / 2 - kat(-1.3); continue; }
      if (n === 'szklanka') { g.position.set(...this.punkt('P', 'szklanka')); this.wDloni(g, this.o.P, 'pij', 'szklanka'); continue; }
      if (n === 'nalesniki') { const [x, z] = zeBaked(...T1); g.position.set(x, H_STOLU, z); this.ubywa(g, dt); continue; }
      if (w === 'srodek') { g.position.set(...this.cel(k, rodzaj)); continue; }
      const p = this.punkt(k, rodzaj === 'spodek' ? 'kubek' : rodzaj); g.position.set(...p); if (rodzaj === 'widelec') this.widelec(g, A); else if (rodzaj === 'kubek') { g.position.y += 0.012; this.wDloni(g, A, 'pij', 'kubek'); } else if (rodzaj === 'talerz') this.ubywa(g, dt, k);
    }
  }
  // Filiżanka idzie za dłonią od chwycenia do odstawienia i przechyla się przy łyku.
  wDloni(g, A, akcja, co) { const u = A?.gra?.(akcja) ?? 0; if (u < 0.2 || u > 0.92 || (A.czym ?? 'kubek') !== co) return; const q = A.kosc(9, NADGARSTEK), k = min(1, (u - 0.2) / 0.04, (0.92 - u) / 0.04), c = A.swiat([q[0] - KUBEK[0], q[1] - KUBEK[1] - 0.02, q[2] - KUBEK[2]]); V.set(...c); g.position.lerp(V, k); g.rotation.set(0, -A.ang, 0); g.rotateZ((co === 'kubek' ? 0.7 : 0.6) * (A.lyk ?? 0) * k); }
  widelec(g, A) {
    const u = max(A?.gra?.('jedz') ?? 0, A?.gra?.('kradnij') ?? 0); g.rotation.set(PI / 2, 0, 0); g.position.y += 0.006; g.rotation.z = -(A?.ang ?? 0) - PI / 2; if (u < 0.09 || u > 0.93) return;
    const o = WIDELEC(A.wUstach ?? 0), q = A.kosc(9, NADGARSTEK), a = A.swiat([q[0] - o[0] * 0.55, q[1] - o[1] * 0.55, q[2] - o[2] * 0.55]), b = A.swiat([q[0] - o[0], q[1] - o[1], q[2] - o[2]]); g.position.set(...a); V.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize(); g.quaternion.setFromUnitVectors(OS, V);
  }
  ubywa(g, dt, k) { const j = g.jedzenie, je = k ? this.o[k]?.gra?.('jedz') : max(this.o.P.gra('kradnij'), this.o.G.gra('kradnij')); if (je > 0.1 && j.scale.x > 0.55) { const s = j.scale.x - dt * 0.012; j.scale.set(s, 0.4 + 0.6 * s, s); } }
  telefon(g, w, A, k) {
    if (w === 'zdjecieG') { A = this.o.G; w = 'zdjecie'; } else if (w === 'rekaP') { A = this.o.P; w = 'reka'; }
    const T = (p, naCo) => { g.position.set(...p); g.up.set(0, 1, 0); g.lookAt(...naCo); }; g.ekran.material.color.set(w === 'dzwoni' && Math.floor(performance.now() / 350) % 2 ? '#7be08c' : k === 'G' ? '#8fb4ff' : '#e9e6f2');
    if (w === 'stol' || w === 'srodek' || w === 'dzwoni') { const s = w === 'srodek' ? (([x, z]) => [x, H_STOLU, z])(zeBaked(T1[0] + (k === 'G' ? 0.01 : 0), T1[1])) : this.punkt(k, 'telefon'); const dr = w === 'dzwoni' ? 0.0016 * sin(performance.now() / 9) : 0; g.position.set(s[0] + dr, s[1] + 0.006 + (w === 'srodek' && k === 'P' ? 0.01 : 0), s[2]); g.rotation.order = 'YXZ'; g.rotation.set(-PI / 2, -(A.ang) - PI / 2 + (k === 'P' ? 0.25 : -0.2), 0); return; }
    if (w === 'pod') return T(A.swiat([0.33, 0.67, 0.0]), A.oczy()); // pod blatem
    const q = A.kosc(9, SRODRECZE); if (w === 'ucho') { g.position.set(...A.swiat([q[0] - 0.01, q[1] + 0.01, q[2] - 0.035])); g.rotation.set(0, -A.ang, 0); g.rotateX(0.05); g.rotateZ(0.35); return; }
    if (w === 'zdjecie') return T(A.swiat([q[0] + 0.03, q[1] + 0.035, 0]), A.oczy()); T(A.swiat([q[0] + 0.012, q[1] + 0.05, q[2] - 0.03]), A.oczy());
  }
}
