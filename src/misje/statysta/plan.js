// Plan filmowy na placu Defilad: kamera na statywie, reflektory, ekipa, Bruno i Liliana, okruszki i stos kartonów. Logika: statysta.js, miejsca: miejsce.js, źródła modeli: docs/modele.md.
import * as THREE from 'three';
import { gracz } from '../../people/miasto.js';
import { STALI } from '../../people/obsada.js';
import { box, cyl, paint, propMaterial } from '../../world/parts.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { compile } from '../../world/shaders.js';
import { wczytaj, wczytajZestaw } from '../../world/modele.js';
import { Postac } from '../postac.js';
import { dajMine } from '../randka/mina.js';
import { ruchy } from '../nagrane.js';
import { AKTORZY, EKIPA, KAMERA, KARTONY, KLIN, OKRUSZKI, PRZY_BRUNIE, ROZMOWA, SPRZET, TOR, ZNAK, kat, w } from './miejsce.js';
import { BLENDA, CZAJNIK, PALCE, W_DLONI, blenda, idzie, klapser, klapsGdzie, operator, pudruje, rezyser, siega, triumf, tuli, tyczka, uklon, zalamany } from './pozy.js';
import { Scenografia } from './scenografia.js';

// Nagrane ruchy planu: kłótnia aktorów, gesty reżysera, przerwa i oklaski.
const KLIPY = ['zKlotnia1', 'zKlotnia3', 'zKlotnia4', 'nArgue', 'aTalk1', 'aTalk2', 'aTalk4', 'aTalk5', 'nTalkB', 'nWaitE', 'sFoldS', 'pReadS', 'aClap', 'aClap2', 'zSmiech2', 'zZmeczony', 'nIdle1'], GADA = ['aTalk2', 'aTalk4', 'aTalk1', 'aTalk5'];
export const MIMIKA = { smutek: [-1.3, 0.2, 1.5, 0], zlosc: [-0.8, -0.5, -1.4, 0], duma: [0.5, 0.8, -0.3, 0.9], szok: [-0.4, 1.5, 0.6, 0], radosc: [1.8, 0.6, 0, 0] }, ZERO = [0, 0, 0, 0];
const ZA_KADREM = [-0.6, 7.9]; // tu Liliana czeka, gdy „odeszła”

const { PI, abs, sin, cos, min, max, hypot, random } = Math, KAR = 26, UP = new THREE.Vector3(0, 1, 0);
const los = (n) => { const x = sin(n * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); };
const siatka = (l, nazwa) => { const m = new THREE.Mesh(mergeGeometries(l), propMaterial); m.name = nazwa; m.castShadow = m.receiveShadow = true; return m; };
const noga = (r, a, b) => { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), g = new THREE.CylinderGeometry(r, r, d.length(), 8); return g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, d.normalize())).translate(...A.add(B).multiplyScalar(0.5).toArray()); };
const statyw = (h, r, gr = 0.014) => [0, 1, 2].map((i) => { const a = (i / 3) * 2 * PI + 0.5; return paint(noga(gr, [0, h, 0], [cos(a) * r, 0, sin(a) * r]), 0.05, 0.05, 0.055); });

export class Plan {
  constructor(g) { this.g = g; this.root = new THREE.Group(); this.root.name = 'plan filmowy'; this.root.visible = false; g.scene.add(this.root); this.krzyczy = 0; this.krzyk = 0; this.klap = 0; this.lecaT = 0; }
  async wczytaj() {
    const g = this.g, [m, k, R_, S_, ...osoby] = await Promise.all([wczytajZestaw('plan'), wczytaj('cardboard_box_01'), ruchy(KLIPY).catch((e) => { console.warn('Statysta:', e.message); return {}; }), new Scenografia().wczytaj(), ...['klaps', 'jagoda', 'bruno', 'liliana', 'filmowiec', 'dzwiekowiec', 'oswietleniowiec', 'charakteryzatorka'].map((n) => gracz(STALI[n], g.renderer))]); if (!m || !k) throw new Error('brak modeli planu'); this.R = R_; this.S = S_; this.root.add(S_.root, S_.czajnik, S_.podkladka);
    const model = (nazwa, skala) => { const { g, m: mat, s } = m[nazwa], q = new THREE.Mesh(g, mat); q.scale.setScalar(s * skala); q.castShadow = q.receiveShadow = true; q.name = nazwa; return q; }, daj = (nazwa, skala, [u, v], y, kier) => { const q = model(nazwa, skala), [x, z] = w(u, v); q.position.set(x, y, z); q.rotation.y = kier; this.root.add(q); };
    // Kamera: głowica, statyw i kompendium; w ujęciu patrzymy z jej miejsca, więc wtedy znika razem z operatorem.
    const K = KAMERA, ka = kat(K.p, K.cel); this.kamera = new THREE.Group(); { const [x, z] = w(...K.p); this.kamera.position.set(x, 0, z); this.kamera.rotation.y = -ka; const cam = model('vintage_video_camera', 2.7); cam.position.set(-0.06, 1.3, 0); cam.rotation.y = PI / 2; this.kamera.add(cam, siatka([...statyw(1.24, 0.44, 0.017).map((g) => g.scale(1, 0.88, 1).translate(0, 0.15, 0)), paint(cyl(0.05, 0.065, 0.1, 14, -0.05, 1.27, 0), 0.06), paint(noga(0.011, [-0.08, 1.27, 0.05], [-0.42, 1.2, 0.17]), 0.05), paint(box(0.16, 0.2, 0.02, 0.24, 1.6, 0).rotateY(0), 0.03)], 'statyw kamery')); this.root.add(this.kamera); }
    // Reflektory: świecą od Pałacu na aktorów, klosz ma własny jasny materiał.
    const swieci = new THREE.MeshBasicMaterial({ color: '#fff1cf' }); for (const p of SPRZET.lampy) { const cel = [1.3, 6.7], a = kat(p, cel), [x, z] = w(...p), L = new THREE.Group(); L.position.set(x, 0, z); L.rotation.y = -a; const r = model('portable_searchlight', 2.1); r.position.set(0, 2.02, 0); r.rotation.y = PI / 2; const sz = new THREE.Mesh(new THREE.CircleGeometry(0.125, 28), swieci); sz.position.set(0.262, 2.2, 0); sz.rotation.y = PI / 2; L.add(r, sz, siatka([...statyw(2.05, 0.55), paint(cyl(0.02, 0.02, 0.12, 10, 0, 2.03, 0), 0.05)], 'statyw lampy')); this.root.add(L); }
    daj('folding_wooden_stool', 1, SPRZET.stolek, 0, 2.1);
    // Krzyżyk z taśmy na torze statysty i kreska, od której się rusza.
    { const [x, z] = w(ZNAK, TOR), t = siatka([PI / 4, -PI / 4].map((a) => paint(box(0.62, 0.006, 0.06, 0, 0.005, 0).rotateY(a), 0.9, 0.24, 0.12)), 'krzyżyk z taśmy'); t.castShadow = false; t.position.set(x, 0.004, z); t.rotation.y = -kat([0, 0], [1, 0]); this.root.add(t); }
    // Klin ze sklejki na krawężniku.
    { const { u0, u1, v, b, h } = KLIN, q = new THREE.Shape([[0, 0], [u0 - u1, h], [u0 - u1 + 0.35, h], [u0 - u1 + 0.35, 0]].map((p) => new THREE.Vector2(...p))), [x, z] = w(u0, v), k = siatka([paint(new THREE.ExtrudeGeometry(q, { depth: 2 * b, bevelEnabled: false }).translate(0, 0.006, -b), 0.62, 0.44, 0.25)], 'klin na krawężniku'); k.position.set(x, 0, z); k.rotation.y = -kat([0, 0], [-1, 0]); this.root.add(k); }
    // Okruszki: kawałki bułki, widać je z kamery.
    this.okruszki = OKRUSZKI.map((u, i) => { const [x, z] = w(u, TOR), o = siatka([0, 1, 2].map((n) => paint(new THREE.DodecahedronGeometry(0.036 + 0.014 * los(i * 5 + n), 0).scale(1, 0.62, 1).translate((los(i + n * 9) - 0.5) * 0.13, 0.024, (los(i * 3 + n) - 0.5) * 0.13), 0.86, 0.66, 0.36)), 'okruszek'); o.position.set(x, 0, z); o.visible = false; this.root.add(o); return o; });
    // Kartony dla kaskadera.
    this.kartony = new THREE.InstancedMesh(k.geometria, k.material, KAR); this.kartony.name = 'kartony kaskadera'; this.kartony.castShadow = this.kartony.receiveShadow = true; this.kartony.frustumCulled = false; k.geometria.computeBoundingBox(); this.bok = k.geometria.boundingBox.getSize(new THREE.Vector3()); this.root.add(this.kartony); this.ulozKartony(); this.kartony.visible = false;
    // Klaps i tuba w rękach.
    this.tuba = model('Megaphone_01', 1); this.root.add(this.tuba); this.klaps = new THREE.Group(); { const b = siatka([paint(box(0.012, 0.21, 0.3, 0, 0, 0), 0.035, 0.036, 0.04), ...[-0.06, 0, 0.055].map((y) => paint(box(0.003, 0.004, 0.27, 0.008, y, 0), 0.8)), ...[-0.06, 0.05].map((z) => paint(box(0.003, 0.055, 0.004, 0.008, -0.03, z), 0.8))], 'klaps'), l = this.listwa = new THREE.Group(); l.add(siatka(Array.from({ length: 6 }, (_, i) => paint(box(0.016, 0.036, 0.05, 0, 0.02, 0.025 + i * 0.05), i % 2 ? 0.9 : 0.03)), 'listwa klapsa')); l.position.set(0, 0.107, -0.15); this.klaps.add(b, l); } this.root.add(this.klaps);
    // Tyczka z mikrofonem w futerku i blenda.
    this.tyczka = siatka([paint(cyl(0.014, 0.017, 3.3, 10, 0, 1.35, 0), 0.06), paint(cyl(0.02, 0.02, 0.09, 10, 0, 0.35, 0), 0.35), ...Array.from({ length: 90 }, (_, i) => { const a = los(i) * 2 * PI, y = (los(i + 40) - 0.5) * 0.3, q = 0.055 * Math.sqrt(max(0.12, 1 - (y / 0.19) ** 2)); return paint(new THREE.ConeGeometry(0.02, 0.06, 4).rotateX(PI / 2).translate(0, 0, q).rotateY(a).translate(0, 3.12 + y, 0), 0.2 + 0.09 * los(i + 7)); }), paint(new THREE.CapsuleGeometry(0.052, 0.22, 6, 14).translate(0, 3.12, 0), 0.22)], 'tyczka z mikrofonem'); this.root.add(this.tyczka);
    this.blenda = new THREE.Group(); { const o = new THREE.Mesh(new THREE.CircleGeometry(0.55, 40).rotateY(PI / 2), new THREE.MeshPhongMaterial({ color: '#d9a84e', specular: '#fff0c0', shininess: 60, side: THREE.DoubleSide })); o.name = 'blenda'; o.castShadow = true; this.blenda.add(o, siatka([paint(new THREE.TorusGeometry(0.55, 0.012, 8, 48).rotateY(PI / 2), 0.03)], 'obręcz blendy')); } this.root.add(this.blenda);
    this.pedzel = siatka([paint(cyl(0.008, 0.006, 0.12, 8, 0, -0.04, 0), 0.05), paint(new THREE.SphereGeometry(0.026, 12, 8).scale(1, 1.25, 1).translate(0, 0.045, 0), 0.82, 0.62, 0.55)], 'pędzel do pudru'); this.paletka = siatka([paint(cyl(0.05, 0.05, 0.014, 20, 0, 0, 0), 0.04), paint(cyl(0.04, 0.04, 0.004, 20, 0, 0.009, 0), 0.8, 0.58, 0.48)], 'puder'); this.root.add(this.pedzel, this.paletka);
    // Ludzie
    this.osoby = {}; this.wezly = {}; ['K', 'J', 'B', 'L', 'T', 'D', 'S', 'C'].forEach((id, i) => { const p = new Postac(osoby[i]), n = new THREE.Group(); n.add(osoby[i].mesh); osoby[i].mesh.name = `plan ${id}`; this.root.add(n); this.osoby[id] = p; this.wezly[id] = n; });
    const O = this.osoby, R = O.K; this.dol = 1; this.spi = 1; this.opada = 0; this.luz = 1; this.broni = 0; this.pozaK = (t, kto) => rezyser(t, { krzyczy: this.krzyczy, mowi: R.gest }, kto); this.pozaJ = (t, kto) => klapser(t, { dol: this.dol, mowi: kto.gest, klap: this.klap }); this.pozaT = (t) => operator(t, { spi: this.spi }); this.pozaD = (t) => (this.os = tyczka(t, { opada: this.opada, odpoczywa: this.luz })); this.pozaS = (t) => blenda(t, { dol: this.luz }); this.czeka = (t) => ({ ...(this.R.nIdle1 ?? operator)(t, null), headAbs: [0, -0.16, 0.03 * sin(t * 0.8)] }); // Bruno nadstawia twarz do pudru
    this.POZY = { siega, tuli: (t, k) => tuli(t, { mowi: k.gest, broni: this.broni }), broni: (t, k) => tuli(t, { mowi: k.gest, broni: this.broni }), chod: () => idzie(this.faza) }; this.miny = { B: dajMine(osoby[2]), L: dajMine(osoby[3]), K: dajMine(osoby[0]) }; R.chwyt = O.D.chwyt = O.D.chwytL = PALCE; O.S.chwyt = O.S.chwytL = 0.3; this.naMiejsca(); for (const id in O) { O[id].krok(0.1); O[id].naScene(this.wezly[id]); }
    this.trzymane(); { const a = this.S.woz(); if (a) this.root.add(a); } const l = []; this.root.traverse((o) => { if (o.isMesh) l.push(o); }); await compile(g.renderer, l, g.camera, g.scene, g.target()); this.gotowy = true; return this;
  }
  ruch(n) { return this.POZY[n] ?? this.R[n] ?? 'talk'; }
  // Wszyscy na swoich miejscach: reżyser przodem do rozmówcy, aktorzy do siebie. ujecie: false to przerwa, wtedy operator śpi, Pola pudruje Brunona, a Liliana czyta rolę.
  naMiejsca(ujecie = false, rekwizyt = null) {
    this.szok = this.reakT = 0; this.reakcjaCo = null; this.kwestia = undefined; this.ujecie = ujecie; this.wyszla = this.idzieDo = null; this.faza = 0; this.trwa = 0; this.dol = this.spi = this.luz = ujecie ? 0 : 1; this.opada = this.broni = 0; this.rekwizyt = rekwizyt;
    const O = this.osoby, staw = (id, p, na) => { const [x, z] = w(...p); O[id].staw(x, 0, z, kat(p, na)); }; staw('K', EKIPA.K, ujecie ? AKTORZY.B : ROZMOWA); staw('J', EKIPA.J, ujecie ? AKTORZY.B : ROZMOWA); staw('T', EKIPA.T, KAMERA.cel); staw('B', AKTORZY.B, ujecie ? AKTORZY.L : PRZY_BRUNIE); staw('L', AKTORZY.L, ujecie ? AKTORZY.B : KAMERA.p); staw('D', EKIPA.D, [0.7, 6.3]); staw('S', EKIPA.S, AKTORZY.L); staw('C', ujecie ? EKIPA.C : PRZY_BRUNIE, AKTORZY.B);
    O.K.robi(this.pozaK, 0); O.J.robi(this.pozaJ, 0); O.T.robi(this.pozaT, 0); O.D.robi(this.pozaD, 0); O.S.robi(this.pozaS, 0); O.C.robi(ujecie ? this.ruch('nWaitE') : pudruje, 0); O.B.robi(ujecie ? this.ruch(rekwizyt === 'czajnik' ? 'tuli' : 'nTalkB') : this.czeka, 0); O.L.robi(this.ruch(ujecie ? 'sFoldS' : 'pReadS'), 0); for (const id in O) { O[id].wzrok = null; O[id].mowi = 0; O[id].nastroj = null; O[id].rozdziaw = 0; } for (const k in this.miny) this.miny[k].fill(0); this.S.czajnik.visible = rekwizyt === 'czajnik';
  }
  // Co widać z kamery filmowej: bez niej samej i bez operatora.
  filmowo(on) { this.kamera.visible = this.wezly.T.visible = this.S.lampy.visible = !on; }
  // Rzeczy w rękach idą za pozami.
  trzymane() {
    const { K, J, B, L, D, S, C } = this.osoby, wez = (o, kto, p) => o.position.set(...kto.swiat(p)); K.wDloni(this.tuba, W_DLONI); { const q = klapsGdzie(this.dol); wez(this.klaps, J, q.p); this.klaps.rotation.set(0, -J.ang + q.obrot, q.pochyl, 'YXZ'); this.listwa.rotation.x = -0.75 * this.klap; }
    if (this.os) { const a = this.va ??= new THREE.Vector3(), b = this.vb ??= new THREE.Vector3(); a.set(...D.swiat(this.os.os.p)); b.set(...D.swiat(this.os.os.l)).sub(a).normalize(); this.tyczka.position.copy(a).addScaledVector(b, 0.02); this.tyczka.quaternion.setFromUnitVectors(UP, b); if (this.luz > 0.5) this.tyczka.position.addScaledVector(b, -0.98); }
    { const q = BLENDA(S.t, this.luz); wez(this.blenda, S, q.p); this.blenda.rotation.set(0, -S.ang, q.pochyl, 'YXZ'); } const pud = !this.ujecie && !this.reakcjaCo; this.pedzel.visible = this.paletka.visible = pud; C.chwyt = pud ? 0.75 : undefined; C.chwytL = pud ? 0.4 : undefined; if (pud) { const P = C.co === pudruje ? pudruje(C.t) : null; if (P) { const h = P.armR.to; wez(this.pedzel, C, [h[0] + 0.115, h[1] + 0.03, h[2] - 0.035]); this.pedzel.rotation.set(0, -C.ang, -1.25, 'YXZ'); wez(this.paletka, C, [P.armL.to[0] + 0.1, P.armL.to[1] + 0.045, P.armL.to[2] + 0.04]); } }
    if (this.S.czajnik.visible) { const a = 0.75 * this.broniK(), c = cos(a), s = sin(a); wez(this.S.czajnik, B, [CZAJNIK[0] * c, CZAJNIK[1], -CZAJNIK[0] * s]); this.S.czajnik.rotation.y = -B.ang + a; } this.S.podkladka.visible = pud; if (pud) { wez(this.S.podkladka, L, [0.34, 1.13, 0]); this.S.podkladka.rotation.set(0, -L.ang - PI / 2, 0, 'YXZ'); this.S.podkladka.rotateX(0.75); }
  }
  broniK() { const k = this.broni; return k * k * (3 - 2 * k); }
  krzyknij(s = 1.8) { this.krzyk = max(this.krzyk, s); }
  // Aktorzy grają kwestię z taśmy (albo milczą); na: punkt świata, na który patrzy Liliana.
  gra(q, na = null) {
    if (this.szok > 0 || this.reakcjaCo) return; const { B, L } = this.osoby; if (!this.ujecie) return; if (q !== this.kwestia) {
      this.kwestia = q; this.trwa = 0; const kto = q?.kto, czaj = this.rekwizyt === 'czajnik'; B.mowi = +(kto === 'B'); L.mowi = +(kto === 'L'); if (q || this.gralo) { B.robi(this.ruch(q?.b ?? (czaj ? 'tuli' : 'nWaitE')), 0.4); if (!this.wyszla) L.robi(this.ruch(q?.l ?? 'sFoldS'), 0.4); } this.gralo = !!q; if (q?.wraca && this.wyszla) this.idzieDo = AKTORZY.L; this.cel = q?.mina ?? this.cel;
    } if (q?.odchodzi && !this.wyszla && this.trwa > 0.9) { this.wyszla = true; this.idzieDo = ZA_KADREM; } this.bronCel = q?.b === 'broni' ? 1 : 0; B.wzrok = L.oczy(); L.wzrok = this.idzieDo && this.idzieDo !== AKTORZY.L ? null : na ?? B.oczy();
  }
  // Liliana wychodzi z kadru i wraca, prawdziwym krokiem.
  przejdz(dt) {
    const L = this.osoby.L, cel = this.idzieDo; if (!cel) return; const [X, Z] = w(...cel), dx = X - L.x, dz = Z - L.z, d = hypot(dx, dz), obrot = (a, k) => { L.ang += Math.atan2(sin(a - L.ang), cos(a - L.ang)) * (1 - Math.exp(-dt * k)); }; if (d > 0.06) { const v = min(1.25, d * 4), s = min(d, v * dt); obrot(Math.atan2(dz, dx), 7); L.x += (dx / d) * s; L.z += (dz / d) * s; this.faza += s / 1.42; L.robi(this.POZY.chod, 0.3); return; }
    const wrocila = cel === AKTORZY.L; if (wrocila) { const B = this.osoby.B; obrot(Math.atan2(B.z - L.z, B.x - L.x), 8); L.robi(this.ruch(this.kwestia?.l ?? 'sFoldS'), 0.3); this.wyszla = null; if (abs(Math.atan2(sin(Math.atan2(B.z - L.z, B.x - L.x) - L.ang), cos(Math.atan2(B.z - L.z, B.x - L.x) - L.ang))) < 0.05) this.idzieDo = null; } else L.robi(this.ruch('nWaitE'), 0.3);
  }
  // Cała ekipa po ujęciu. 'stop': załamany reżyser, zmęczony Bruno; 'dobrze': reżyser skacze, Bruno się kłania, reszta klaszcze.
  reakcja(co, s = 2.4) {
    const O = this.osoby, r = (id, n, t = 0.3) => O[id].robi(typeof n === 'function' ? n : this.ruch(n), t); if (!this.R.aClap) return; this.reakcjaCo = co; this.reakT = s; O.B.mowi = O.L.mowi = 0; this.idzieDo = null; this.S.czajnik.visible = this.S.czajnik.visible && co === 'stop';
    if (co === 'stop') { if (this.krzyk <= 0) r('K', zalamany); if (this.rekwizyt !== 'czajnik') r('B', 'zZmeczony'); r('L', 'nWaitE'); r('C', 'sFoldS'); this.cel = ['smutek', 'zlosc']; } else { r('K', triumf); r('B', uklon); r('L', 'aClap'); r('C', 'aClap2'); this.cel = ['radosc', 'radosc']; O.B.wzrok = O.L.wzrok = null; }
  }
  // Kartony lecą: aktorzy wypadają z roli i odwracają się do tła.
  zdziwieni(s = 3) { const { B, L } = this.osoby, [x, z] = w(KARTONY.u, KARTONY.v); this.szok = s; this.kwestia = undefined; this.cel = ['szok', 'radosc']; B.mowi = L.mowi = 0; B.robi('gape', 0.25); L.robi(this.R.zSmiech2 ?? 'laugh', 0.35); B.wzrok = L.wzrok = [x, 0.8, z]; }
  ulozKartony() {
    const B = this.bok, [X, Z] = w(KARTONY.u, KARTONY.v), a = -kat([0, 0], [1, 0]), c = cos(a), s = sin(a); this.lataja = []; let n = 0; for (let p = 0; p < 4 && n < KAR; p++) for (let i = 0; i < 3 - (p > 2) && n < KAR; i++) for (let j = 0; j < 4 - p && n < KAR; j++) { const du = (i - 1 + (p > 2) * 0.5) * (B.x * 1.12) + (los(n) - 0.5) * 0.08, dv = (j - (3 - p) / 2) * (B.z * 1.12) + (los(n + 50) - 0.5) * 0.08; this.lataja.push({ x: X + du * c + dv * s, y: p * B.y * 0.99, z: Z - du * s + dv * c, r: a + (los(n + 9) - 0.5) * 0.5, rx: 0, rz: 0, vx: 0, vy: 0, vz: 0, wx: 0, wy: 0, wz: 0, lezy: true }); n++; } this.kartony.count = n; this.lecaT = 0; this.wpiszKartony();
  }
  wpiszKartony() { const M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3(), j = new THREE.Vector3(1, 1, 1), h = this.bok.y / 2; this.lataja.forEach((b, i) => { q.setFromEuler(e.set(b.rx, b.r, b.rz, 'YXZ')); p.set(0, -h, 0).applyQuaternion(q); this.kartony.setMatrixAt(i, M.compose(p.add(j.set(b.x, b.y + h, b.z)), q, j.set(1, 1, 1))); }); this.kartony.instanceMatrix.needsUpdate = true; }
  // Wjechał w stos z prędkością (vx, vz): kartony rozlatują się na boki.
  rozrzuc(x, z, vx, vz) { const v = max(3, hypot(vx, vz)); this.lecaT = 4; for (const b of this.lataja) { const dx = b.x - x, dz = b.z - z, d = hypot(dx, dz) + 0.2, k = min(1.3, 1.5 / d) * (0.6 + 0.8 * random()); Object.assign(b, { vx: vx * 0.45 * k + (dx / d) * v * 0.4 * k, vz: vz * 0.45 * k + (dz / d) * v * 0.4 * k, vy: (1.6 + 2.6 * random()) * k + b.y * 0.6, wx: (random() - 0.5) * 9 * k, wy: (random() - 0.5) * 7 * k, wz: (random() - 0.5) * 9 * k, lezy: false }); } }
  kartonyKrok(dt) {
    if (this.lecaT <= 0) return; this.lecaT -= dt; for (const b of this.lataja) { if (b.lezy) continue; b.vy -= 9.8 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; b.r += b.wy * dt; b.rx += b.wx * dt; b.rz += b.wz * dt; if (b.y <= 0) { b.y = 0; const k = Math.exp(-dt * 7); b.vx *= k; b.vz *= k; b.wy *= k; if (b.vy < -1) { b.vy *= -0.28; b.wx *= 0.5; b.wz *= 0.5; } else { b.vy = 0; b.wx = b.wz = 0; const z = 1 - Math.exp(-dt * 12), do90 = (a) => a + (Math.round(a / (PI / 2)) * (PI / 2) - a) * z; b.rx = do90(b.rx); b.rz = do90(b.rz); if (hypot(b.vx, b.vz) < 0.03) b.lezy = true; } } } this.wpiszKartony();
  }
  // Drobne życie planu: mdlejące ręce dźwiękowca, klaps, obrona czajnika, twarze i gesty reżysera.
  zyj(dt, d) {
    const O = this.osoby, k = (v, cel, s) => v + max(-dt * s, min(dt * s, cel - v)); this.trwa += dt; this.przejdz(dt); if (this.ujecie) { const c = this.reakcjaCo === 'dobrze' ? O.K : this.wyszla ? null : O.L; if (c) { const a = Math.atan2(c.z - O.B.z, c.x - O.B.x) - O.B.ang; O.B.ang += Math.atan2(sin(a), cos(a)) * (1 - Math.exp(-dt * 5)); } } this.broni = k(this.broni, this.bronCel && this.ujecie ? 1 : 0, 3.2); this.zegar = (this.zegar ?? 0) + dt; const f = (this.zegar % 11) / 11; this.opada = this.ujecie ? (f < 0.85 ? max(0, (f - 0.3) / 0.55) : max(0, 1 - (f - 0.85) / 0.05)) : 0; this.klap = this.klapT > 0 ? ((this.klapT -= dt) > 0.12 ? min(1, (0.9 - this.klapT) * 3) : max(0, this.klapT / 0.12)) : 0;
    if (this.reakcjaCo && (this.reakT -= dt) <= 0) { this.reakcjaCo = null; this.kwestia = undefined; const uj = this.ujecie; O.K.robi(this.pozaK, 0.4); O.C.robi(uj ? this.ruch('nWaitE') : pudruje, 0.4); O.B.robi(uj ? this.ruch(this.rekwizyt === 'czajnik' ? 'tuli' : 'nTalkB') : this.czeka, 0.4); O.L.robi(this.ruch(uj ? 'sFoldS' : 'pReadS'), 0.4); }
    // Reżyser mówi nagranymi gestami, za każdym razem innymi; krzyczy przez tubę własną pozą.
    if (!this.reakcjaCo && this.R.aTalk2) { const mowi = O.K.mowi && this.krzyk <= 0 && this.krzyczy < 0.05; if (mowi && !this.mowil) { this.mowil = true; this.nrG = ((this.nrG ?? -1) + 1) % GADA.length; O.K.robi(this.R[GADA[this.nrG]], 0.5); } else if (!mowi && this.mowil) { this.mowil = false; O.K.robi(this.pozaK, 0.45); } } else this.mowil = false;
    if (d < 25) { const c = this.ujecie || this.reakcjaCo ? this.cel ?? [] : [], z = 1 - Math.exp(-dt * 6), ku = (v, n) => { const q = MIMIKA[n] ?? ZERO; for (let i = 0; i < 4; i++) v[i] += (q[i] - v[i]) * z; }; ku(this.miny.B, c[0]); ku(this.miny.L, c[1]); ku(this.miny.K, this.reakcjaCo === 'stop' ? 'smutek' : this.reakcjaCo === 'dobrze' ? 'radosc' : this.krzyk > 0 ? 'zlosc' : O.K.mowi ? 'duma' : null); }
  }
  klapnij() { this.klapT = 0.9; }
  krok(dt, d = 5) {
    this.krzyk = max(0, this.krzyk - dt); this.szok = max(0, (this.szok ?? 0) - dt); this.krzyczy += max(-dt * 3.2, min(dt * 5, (this.krzyk > 0 ? 1 : 0) - this.krzyczy)); this.kartonyKrok(dt); this.zyj(dt, d); this.co = (this.co ?? 0) + dt; const rzadko = d > 45; if (rzadko && this.co < 0.1) return; const q = rzadko ? this.co : dt; this.co = 0; for (const id in this.osoby) if (this.wezly[id].visible) { this.osoby[id].krok(q); this.osoby[id].naScene(this.wezly[id]); } if (this.krzyk > 0) this.osoby.K.mowi = 1; this.trzymane(); this.S.drobne.visible = d < 60; if (d < 45) this.g.sky.touch?.(); if (!this.S.auto) { const a = this.S.woz(); if (a) this.root.add(a); }
  }
}
