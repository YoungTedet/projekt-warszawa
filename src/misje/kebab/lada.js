// Lada w Kebab Lessi widziana oczami kucharza: blat, pojemniki, rożna, sosy, deska ze składanym kebabem i ręce Oskara. Zasady: zasady.js, przebieg: kebab.js, osie u, v: miejsce.js.
// Pomidor, sałata, krążki cebuli, butelka i nóż: KayKit Restaurant Bits (Kay Lousberg, CC0), przerobione w scripts/modele/kebab.py. Resztę składają proste bryły.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { palm } from '../../people/clips.js';
import { BONE } from '../../people/rig.js';
import { FRAME } from '../../landmarks/lessi.js';
import { NOISE } from '../../world/noise.js';
import { GRUPA, WSZYSTKIE } from './zasady.js';
import { NAZWA } from './kwestie.js';

const { sin, cos, PI, min, max, hypot, exp } = Math, B = 1.03, lerp = (a, b, k) => a + (b - a) * k, ease = (k) => k * k * (3 - 2 * k), clamp = (v, a = 0, b = 1) => min(b, max(a, v)), ziarno = (s) => () => (s = (s * 16807) % 2147483647) / 2147483647;
export const DESKA = [2.1, B + 0.03, 2.24], POLKA = [2.1, 1.055, 3.12], CIALO = [2.1, 1.42], OKO = [2.1, 1.66, 1.56];
// Gdzie leży każda rzecz: [u, y, v]; pierwsza z prawej ma najmniejsze u.
export const GDZIE = { bulka: [2.99, B, 2.62], cienkie: [2.98, B, 2.3], pudelko: [2.6, B, 2.24], kapusta: [2.66, B, 2.68], pomidor: [2.38, B, 2.68], ogorek: [2.1, B, 2.68], cebula: [1.82, B, 2.68], papryczka: [1.54, B, 2.68], czosnek: [1.74, B, 2.3], lagodny: [1.6, B, 2.3], ostry: [1.46, B, 2.3], falafel: [1.2, B, 2.26], kurczak: [1.24, B, 2.6], wolowina: [0.84, B, 2.5], podaj: DESKA };
const PUNKT = { kurczak: 0.36, wolowina: 0.36, czosnek: 0.14, lagodny: 0.14, ostry: 0.14, bulka: 0.12, podaj: 0.06 }; // na jakiej wysokości nad blatem wskazuje się i chwyta rzecz
export const punkt = (id) => { const [u, y, v] = GDZIE[id]; return [u, y + (PUNKT[id] ?? 0.07), v]; };
const SASIAD = { bulka: ['wolowina'], cienkie: ['wolowina', 'pudelko'], pudelko: [null, 'podaj'], wolowina: [null, 'cienkie'] }; // wyjątki od „najbliższej na ekranie”: [w lewo, w prawo]; z końca lady przechodzi się na drugi koniec
const SOS = { czosnek: 0xf6f1e2, lagodny: 0xe58a3c, ostry: 0xb81d12 }, KRAWEDZ = { kurczak: [0.185, 0.13, 0xd9a05a, 0x9c5c26], wolowina: [0.2, 0.12, 0x9a5a3a, 0x54291a] };

// ---------- klocki ----------
const K = new THREE.Color();
// Geometria z barwą i rodzajem powierzchni (0 plastik i drewno, 1 jedzenie, 2 stal), gotowa do sklejenia.
function kl(g, kolor, { m = 0, p = [0, 0, 0], r = [0, 0, 0], s = [1, 1, 1], barwa = null } = {}) {
  g = g.index ? g.toNonIndexed() : g; const M = new THREE.Matrix4().compose(new THREE.Vector3(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)), new THREE.Vector3(...(typeof s === 'number' ? [s, s, s] : s))); for (const k of Object.keys(g.attributes)) if (!/^(position|normal|color)$/.test(k)) g.deleteAttribute(k); const n = g.attributes.position.count;
  if (!g.attributes.color) { const c = new Float32Array(n * 3), P = g.attributes.position; for (let i = 0; i < n; i++) { K.set(barwa ? barwa(P.getX(i), P.getY(i), P.getZ(i)) : kolor); K.toArray(c, i * 3); } g.setAttribute('color', new THREE.BufferAttribute(c, 3)); }
  g.applyMatrix4(M); g.setAttribute('aM', new THREE.BufferAttribute(new Float32Array(n).fill(m), 1)); return g;
}
const box = (a, b, c, k, o) => kl(new THREE.BoxGeometry(a, b, c), k, o), wal = (a, b, h, k, o, n = 20) => kl(new THREE.CylinderGeometry(a, b, h, n), k, o), kula = (r, k, o) => kl(new THREE.SphereGeometry(r, 14, 10), k, o), toczone = (l, k, o, n = 32) => kl(new THREE.LatheGeometry(l.map(([x, y]) => new THREE.Vector2(x, y)), n), k, o);
const razem = (l) => { const g = mergeGeometries(l); g.computeBoundingSphere(); return g; };

// Światło w budzie jest zawsze takie samo (świetlówka nad głową i żar z rożna), więc materiał nie pyta o słońce ani o mapy światła.
const uZar = { value: 1 };
function material(uWyb = { value: 0 }) {
  const m = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uWyb = uWyb; sh.uniforms.uZar = uZar; sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float aM; varying float vM; varying vec3 vL, vW, vN;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvM = aM; vL = position; vW = (modelMatrix * vec4(position, 1.)).xyz; vN = normalize(mat3(modelMatrix) * normal);');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\nuniform float uWyb, uZar; varying float vM; varying vec3 vL, vW, vN; ${NOISE}`).replace('#include <opaque_fragment>', `vec3 kn = normalize(vN); vec3 kv = normalize(cameraPosition - vW); if (dot(kn, kv) < 0.) kn = -kn; vec3 kl = normalize(vec3(0.15, 1., 0.1)); float food = step(0.5, vM) * step(vM, 1.5), stal = step(1.5, vM);
      float zi = nVal(vL.xz * 90. + vL.y * 60.) - 0.5, gr = nVal(vL.xz * 23. + vL.yy * 17.) - 0.5; vec3 kc = diffuseColor.rgb * (1. + food * (zi * 0.42 + gr * 0.36) + (1. - food) * gr * 0.07 + stal * (nVal(vec2(vL.x * 9., vL.z * 260.)) - 0.5) * 0.12);
      kc = mix(vec3(dot(kc, vec3(0.3, 0.59, 0.11))), kc, 1. + 0.28 * food) * mix(1., 0.8, food); float dif = 0.36 + 0.56 * max(dot(kn, kl), 0.); vec3 hv = normalize(kl + kv); float sp = pow(max(dot(kn, hv), 0.), mix(mix(26., 46., food), 70., stal)) * mix(mix(0.08, 0.16, food), 0.4, stal);
      outgoingLight = kc * vec3(1.02, 0.95, 0.83) * dif * 0.92 + sp * vec3(1., 0.95, 0.86) + diffuseColor.rgb * vec3(1., 0.42, 0.14) * uZar * 0.05 + uWyb * (kc * 0.3 + vec3(0.035, 0.028, 0.008) + pow(1. - max(dot(kn, kv), 0.), 2.) * vec3(0.5, 0.38, 0.12));\n#include <opaque_fragment>`);
  }; m.customProgramCacheKey = () => 'lada kebab'; m.userData.uWyb = uWyb; return m;
}
const siatka = (l, mat, nazwa) => { const m = new THREE.Mesh(razem(l), mat); m.name = nazwa; m.castShadow = m.receiveShadow = false; return m; };

// ---------- rzeczy ----------
// Mięso na rożnie: walec z ułożonych plastrów, nierówny i przypieczony na krawędziach.
function rozen(id) {
  const [R, r, jasny, ciemny] = KRAWEDZ[id], L = ziarno(id.length * 977), g = new THREE.CylinderGeometry(1, 1, 1, 44, 64), P = g.attributes.position, warstwy = Array.from({ length: 66 }, () => L()), A = new THREE.Color(jasny), Z = new THREE.Color(ciemny), c = new Float32Array(P.count * 3), C = new THREE.Color(), H = 0.74;
  for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i) + 0.5, z = P.getZ(i), a = Math.atan2(z, x), w = warstwy[Math.round(y * 65)], bok = hypot(x, z) > 0.5, prom = lerp(r, R, y ** 0.8) * (1 - 0.5 * max(0, y - 0.94) / 0.06 - 0.25 * max(0, 0.04 - y) / 0.04) * (0.955 + 0.07 * w + 0.035 * sin(a * 3 + w * 9) + 0.02 * sin(a * 7 + y * 40)); P.setXYZ(i, bok ? (x / hypot(x, z)) * prom : 0, 0.12 + y * H, bok ? (z / hypot(x, z)) * prom : 0); C.lerpColors(A, Z, clamp(0.15 + 0.75 * warstwy[Math.round(y * 65) % 66] + 0.3 * sin(a * 2 + y * 22) * sin(a * 5))); C.toArray(c, i * 3); }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.computeVertexNormals(); return [kl(g, 0, { m: 1 }), wal(0.012, 0.012, 1.02, 0xb9bec0, { m: 2, p: [0, 0.5, 0] }, 8), id === 'kurczak' ? kula(0.05, 0xc7331f, { m: 1, p: [0, 0.9, 0], s: [1, 0.85, 1] }) : kula(0.05, 0xe9ded0, { m: 1, p: [0, 0.9, 0], s: [1, 0.85, 1] })];
}
const paski = (kol, ile, s, L, { x = 0.09, z = 0.09, y = 0.02, wys = 0.05 } = {}) => Array.from({ length: ile }, () => box(s[0] * (0.7 + 0.6 * L()), s[1], s[2] * (0.7 + 0.6 * L()), kol[Math.floor(L() * kol.length)], { m: 1, p: [(L() - 0.5) * 2 * x, y + L() * wys, (L() - 0.5) * 2 * z], r: [(L() - 0.5) * 0.9, L() * PI, (L() - 0.5) * 0.9] }));
const BULKA = [[0, 0], [0.078, 0.004], [0.092, 0.02], [0.094, 0.034], [0.0, 0.036]], GORA = [[0.094, 0], [0.096, 0.012], [0.088, 0.034], [0.062, 0.054], [0.03, 0.064], [0, 0.066]];
const sezam = (L, y0) => Array.from({ length: 26 }, () => { const a = L() * 6.28, r = 0.075 * Math.sqrt(L()); return kula(0.0032, 0xf3e3bd, { p: [cos(a) * r, y0 + 0.066 - r * r * 5.6, sin(a) * r], s: [1.5, 0.7, 1], r: [0, a, 0] }); });
const piecz = (x, y, z) => (y > 0.03 ? 0xc07c33 : 0xe0b06a), gorna = (o) => toczone(GORA, 0, { m: 1, barwa: (x, y) => (y > 0.03 ? 0xb8722b : 0xd49a4e), ...o });
const placek = (o, r = 0.15) => toczone([[0, 0], [r, 0], [r, 0.003], [0, 0.004]], 0, { m: 1, barwa: (x, y, z) => (sin(x * 160 + 3) * sin(z * 140) > 0.55 ? 0xb98544 : 0xecd3a0), ...o }, 40);
const pudlo = (o = {}) => { const P = o.p ?? [0, 0, 0], w = 0.17, h = 0.065, g = 0.004, c = 0xf4efe4, q = (a, b, d, x, y, z) => box(a, b, d, c, { p: [P[0] + x, P[1] + y, P[2] + z] }); return [q(w, g, 0.13, 0, g / 2, 0), q(w, h, g, 0, h / 2, 0.065), q(w, h, g, 0, h / 2, -0.065), q(g, h, 0.13, w / 2, h / 2, 0), q(g, h, 0.13, -w / 2, h / 2, 0)]; };

export class Lada {
  static pobierz() { return (Lada.praca ??= fetch(`${import.meta.env.BASE_URL}modele/kebab.json`).then((r) => { if (!r.ok) throw new Error(`kebab.json ${r.status}`); return r.json(); })); }
  constructor(modele) { this.M = modele; this.root = new THREE.Group(); this.root.name = 'lada kebaba'; this.root.position.set(FRAME.x, 0, FRAME.z); this.root.rotation.y = (-FRAME.angle * PI) / 180; this.mat = material(); this.rzeczy = {}; this.warstwy = []; this.spada = []; this.t = 0; this.wybrane = null; this.buduj(); this.rece(); }
  model(k, o) { const q = this.M[k], g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(q.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(q.n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(q.c.map((v, i) => K.setRGB(...[0, 1, 2].map((n) => (n === i % 3 ? v / 255 : 0)), THREE.SRGBColorSpace).toArray()[i % 3]), 3)); g.setIndex(q.i); return kl(g, 0, { m: 1, ...o }); }
  rzecz(id, l) { const u = { value: 0 }, m = siatka(l, material(u), id); m.position.set(...GDZIE[id]); this.root.add(m); return (this.rzeczy[id] = { m, u, k: 0 }); }

  buduj() {
    const L = ziarno(4242), s = [];
    // Blat, kafle na ścianie frontowej od środka, listwa pod oknem.
    s.push(box(3.8, 0.03, 0.98, 0xaab0b2, { m: 2, p: [2.02, B - 0.015, 2.37] }), box(3.8, 0.02, 0.03, 0xd5d9da, { m: 2, p: [2.02, B + 0.01, 1.89] }));
    for (const [a, b] of [[0.11, 1.17], [3.03, 3.92]]) for (let x = a; x < b - 0.02; x += 0.15) for (let y = B; y < 2.35; y += 0.15) s.push(box(min(0.145, b - x), 0.145, 0.012, L() < 0.12 ? 0xd9cdb4 : 0xe9e1cf, { p: [x + 0.074, y + 0.074, 2.852] }));
    for (const x of [0.11, 3.93]) for (let z = 1.9; z < 2.84; z += 0.15) for (let y = B; y < 2.35; y += 0.15) s.push(box(0.012, 0.145, 0.145, 0xe4dbc7, { p: [x, y + 0.074, z + 0.074] }));
    // Koryto z pięcioma pojemnikami.
    s.push(box(1.44, 0.012, 0.3, 0x8f9698, { m: 2, p: [2.1, B + 0.006, 2.68] })); for (const v of [2.535, 2.825]) s.push(box(1.44, 0.085, 0.012, 0xc3c8ca, { m: 2, p: [2.1, B + 0.043, v] })); for (let i = 0; i < 6; i++) s.push(box(0.012, 0.085, 0.29, 0xc3c8ca, { m: 2, p: [1.4 + i * 0.28, B + 0.043, 2.68] }));
    // Deska, podstawy rożen z ekranem, taca na bułki, serwetki, szczypce i nóż.
    s.push(box(0.5, 0.028, 0.36, 0xb9854e, { p: [DESKA[0], B + 0.014, DESKA[2]] }), box(0.5, 0.003, 0.008, 0x8a5c30, { p: [DESKA[0], B + 0.029, DESKA[2] + 0.06] }), box(0.5, 0.003, 0.006, 0x9a6a3a, { p: [DESKA[0], B + 0.029, DESKA[2] - 0.08] }));
    for (const id of ['kurczak', 'wolowina']) { const [u, , v] = GDZIE[id]; s.push(wal(0.2, 0.21, 0.03, 0xaeb4b6, { m: 2, p: [u, B + 0.02, v] }, 28), wal(0.17, 0.17, 0.02, 0x7b4a24, { m: 1, p: [u, B + 0.036, v] }, 28), box(0.3, 0.95, 0.03, 0x565b5e, { m: 2, p: [u, B + 0.5, v + 0.235] })); }
    s.push(box(0.42, 0.015, 0.26, 0x9ea4a6, { m: 2, p: [3.02, B + 0.008, 2.62] }), box(0.3, 0.012, 0.22, 0x33363a, { p: [1.2, B + 0.006, 2.24] })); s.push(box(0.14, 0.09, 0.12, 0xf3f3ee, { p: [3.3, B + 0.045, 2.22] }), box(0.15, 0.01, 0.13, 0xc4161c, { p: [3.3, B + 0.095, 2.22] }));
    s.push(this.model('recznik', { m: 0, s: [0.32, 0.1, 0.3], p: [2.62, B + 0.0, 2.02], r: [0, 0.3, 0] })); this.stale = siatka(s, this.mat, 'lada'); this.root.add(this.stale);
    // Cienie pod rzeczami i napisy na kartkach.
    this.cienie(); this.kartki();
    // Rzeczy do wzięcia.
    this.rzecz('bulka', [[-0.1, 0, -0.05], [0.1, 0, -0.05], [0, 0, 0.07], [-0.01, 0.088, 0]].flatMap(([x, y, z]) => [toczone(BULKA, 0, { m: 1, barwa: piecz, p: [x, y + 0.016, z] }), gorna({ p: [x, y + 0.05, z] }), ...sezam(L, 0.05).map((g) => g.translate(x, y, z))]));
    this.rzecz('cienkie', Array.from({ length: 6 }, (_, i) => placek({ p: [(L() - 0.5) * 0.02, i * 0.005, (L() - 0.5) * 0.02], r: [0, L() * 6, 0] }, 0.135)));
    this.rzecz('pudelko', Array.from({ length: 4 }, (_, i) => pudlo({ p: [0, i * 0.017, 0] })).flat());
    this.rzecz('kapusta', [...Array.from({ length: 5 }, (_, i) => this.model('salata', { s: [0.15, 0.3, 0.15], p: [(L() - 0.5) * 0.12, 0.03 + i * 0.006, (L() - 0.5) * 0.12], r: [L() * 0.4, L() * 6, L() * 0.4] })), ...paski([0xa9c96a, 0xcfe09a, 0x7fae46, 0xe4edc4], 170, [0.055, 0.004, 0.008], L, { x: 0.105, z: 0.115, y: 0.045, wys: 0.045 })]);
    this.rzecz('pomidor', Array.from({ length: 24 }, () => this.model('pomidor', { s: [0.125, 0.12, 0.125], p: [(L() - 0.5) * 0.17, 0.02 + L() * 0.06, (L() - 0.5) * 0.18], r: [(L() - 0.5) * 0.9, L() * 6, (L() - 0.5) * 0.9] })));
    this.rzecz('ogorek', Array.from({ length: 60 }, () => this.plaster([(L() - 0.5) * 0.19, 0.02 + L() * 0.06, (L() - 0.5) * 0.2], [(L() - 0.5) * 1, L() * 6, (L() - 0.5) * 1])).flat());
    this.rzecz('cebula', Array.from({ length: 17 }, () => this.model('krazki', { s: [0.13, 0.16, 0.13], p: [(L() - 0.5) * 0.14, 0.025 + L() * 0.055, (L() - 0.5) * 0.16], r: [(L() - 0.5) * 0.8, L() * 6, (L() - 0.5) * 0.8] })));
    this.rzecz('papryczka', Array.from({ length: 48 }, () => this.papryka([(L() - 0.5) * 0.17, 0.025 + L() * 0.055, (L() - 0.5) * 0.18], [(L() - 0.5) * 0.7, L() * 6, (L() - 0.5) * 0.7])).flat());
    for (const id of ['czosnek', 'lagodny', 'ostry']) this.rzecz(id, this.butla(SOS[id])); for (const [id, e] of this.etykiety) this.rzeczy[id].m.add(e);
    this.rzecz('falafel', Array.from({ length: 15 }, (_, i) => this.kulka([((i % 5) - 2) * 0.052, 0.034 + (i > 9 ? 0.03 : 0), (Math.floor(i / 5) % 2 ? 0.03 : -0.03) + (i > 9 ? 0.005 : 0)])));
    for (const id of ['kurczak', 'wolowina']) this.rzecz(id, rozen(id));
    // Żar za rożnami.
    const z = []; for (const id of ['kurczak', 'wolowina']) for (let i = 0; i < 4; i++) z.push(new THREE.PlaneGeometry(0.26, 0.03).rotateY(PI).translate(GDZIE[id][0], B + 0.24 + i * 0.2, GDZIE[id][2] + 0.215)); this.zar = new THREE.Mesh(mergeGeometries(z), new THREE.MeshBasicMaterial({ color: 0xff6a22 })); this.root.add(this.zar);
    // Deska: składany kebab, gotowy kebab i okruchy mięsa.
    this.kebab = new THREE.Group(); this.kebab.position.set(...DESKA); this.root.add(this.kebab); const okr = razem([box(0.026, 0.005, 0.014, 0xb06b38, { m: 1 })]); this.okruchy = Array.from({ length: 14 }, () => { const m = new THREE.Mesh(okr, this.mat); m.visible = false; this.root.add(m); return { m, t: 9 }; });
    this.nozM = siatka([this.model('noz', { m: 2, s: [0.3, 0.32, 0.3] })], this.mat, 'nóż'); this.root.add(this.nozM); this.gotowe = Object.fromEntries(['bulka', 'cienkie', 'pudelko'].map((c) => { const m = siatka(this.zapakowany(c), this.mat, `gotowy kebab ${c}`); m.visible = false; this.root.add(m); return [c, m]; }));
  }
  plaster(p, r, k = 1) { return [wal(0.026 * k, 0.026 * k, 0.004, 0x4d8433, { m: 1, p, r }, 12), wal(0.022 * k, 0.022 * k, 0.0052, 0xd3e3a2, { m: 1, p, r }, 12)]; }
  papryka(p, r) { return [kl(new THREE.TorusGeometry(0.016, 0.005, 5, 10), 0x3f8a2a, { m: 1, p, r: [PI / 2 + r[0], r[1], r[2]] })]; }
  kulka(p) { return kl(new THREE.IcosahedronGeometry(0.027, 2), 0, { m: 1, p, barwa: (x, y, z) => (sin(x * 400) * sin(z * 380 + y * 300) > 0.2 ? 0x8a5a26 : 0x6a3f18) }); }
  butla(k) { const c = new THREE.Color(k).multiplyScalar(0.8).getHex(); return [toczone([[0, 0], [0.04, 0], [0.043, 0.01], [0.043, 0.15], [0.034, 0.17], [0, 0.172]], k, {}, 20), toczone([[0.036, 0.165], [0.036, 0.185], [0.014, 0.195], [0.005, 0.235], [0, 0.236]], c, {}, 16)]; }
  cienie() {
    const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 6, 32, 32, 32); g.addColorStop(0, '#000a'); g.addColorStop(0.55, '#0006'); g.addColorStop(1, '#0000'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); const l = []; const pl = (u, v, a, b, y = B + 0.0015) => l.push(new THREE.PlaneGeometry(a, b).rotateX(-PI / 2).translate(u, y, v));
    pl(DESKA[0], DESKA[2], 0.74, 0.6); pl(2.1, 2.68, 1.9, 0.62); for (const q of ['czosnek', 'lagodny', 'ostry']) pl(GDZIE[q][0], GDZIE[q][2], 0.17, 0.17); for (const q of ['kurczak', 'wolowina']) pl(GDZIE[q][0], GDZIE[q][2], 0.7, 0.7); pl(3.0, 2.62, 0.64, 0.46); pl(2.98, 2.3, 0.42, 0.42); pl(2.6, 2.24, 0.28, 0.24); pl(1.2, 2.25, 0.46, 0.38); pl(3.3, 2.22, 0.26, 0.24);
    const m = new THREE.Mesh(mergeGeometries(l), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false })); m.renderOrder = 1; this.root.add(m);
  }
  // Kartki z nazwami, pisane markerem przez szefa.
  kartki() {
    const c = document.createElement('canvas'), W = 256, H = 72; c.width = W * 2; c.height = H * 7; const x = c.getContext('2d'), l = [], naButli = [], opis = { ...NAZWA, cienkie: 'Cienkie', czosnek: 'Czosnek', lagodny: 'Łagodny', ostry: 'OSTRY' };
    WSZYSTKIE.forEach((id, i) => {
      const a = (i % 2) * W, b = Math.floor(i / 2) * H; x.save(); x.translate(a, b); x.fillStyle = GRUPA[id] === 'sos' ? '#fff' : '#f6eed8'; x.fillRect(0, 0, W, H); x.fillStyle = id === 'ostry' ? '#b3130c' : '#1c1a22'; x.font = '700 46px "Marker Felt", "Comic Sans MS", "Chalkboard SE", cursive'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.rotate((((i * 37) % 5) - 2) * 0.012); const w = x.measureText(opis[id]).width; x.translate(W / 2, H / 2 + 3); x.scale(min(1, 232 / w), 1); x.fillText(opis[id], 0, 0); x.restore();
      const [u, , v] = GDZIE[id], sos = GRUPA[id] === 'sos', w0 = sos ? 0.082 : 0.17, g = new THREE.PlaneGeometry(w0, w0 * (H / W) * (sos ? 1.15 : 1)), U = g.attributes.uv; for (let n = 0; n < 4; n++) U.setXY(n, (a + 3 + U.getX(n) * (W - 6)) / c.width, 1 - (b + 2 + (1 - U.getY(n)) * (H - 4)) / c.height);
      g.rotateY(PI); if (sos) { g.translate(0, 0.085, -0.0445); naButli.push([id, g]); return; } else if (GRUPA[id] === 'warzywa') g.rotateX(0.35).translate(u, B + 0.047, 2.518); else if (id === 'kurczak' || id === 'wolowina') g.rotateX(0.5).translate(u, B + 0.045, v - 0.235); else g.rotateX(0.7).translate(u, B + 0.02, v - { bulka: 0.155, cienkie: 0.165, pudelko: 0.1, falafel: 0.13 }[id]); l.push(g);
    });
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; const q = new THREE.MeshBasicMaterial({ map: t, color: 0xd8d0c0 }), m = new THREE.Mesh(mergeGeometries(l), q); m.name = 'kartki'; this.root.add(m); this.etykiety = naButli.map(([id, g]) => [id, new THREE.Mesh(g, q)]);
  }

  // ---------- kebab na desce ----------
  wyczysc() { for (const w of this.warstwy) w.m.geometry.dispose(); this.kebab.clear(); this.warstwy = []; this.kebab.visible = true; for (const m of Object.values(this.gotowe)) m.visible = false; }
  // Układa na desce to, co jest na liście; nowa rzecz spada z góry.
  uloz(lista) {
    const byly = new Set(this.warstwy.map((w) => w.id)), nowe = lista.filter((id) => !byly.has(id)); if (this.warstwy.some((w) => !lista.includes(w.id)) || lista.some((id, i) => this.warstwy[i] && this.warstwy[i].id !== id)) this.wyczysc();
    const chleb = lista.find((id) => GRUPA[id] === 'chleb'); let y = { bulka: 0.05, cienkie: 0.006, pudelko: 0.012 }[chleb] ?? 0; const R = { bulka: 0.075, cienkie: 0.085, pudelko: 0.06 }[chleb] ?? 0.08;
    for (const id of lista) { const jest = this.warstwy.find((w) => w.id === id), h = GRUPA[id] === 'chleb' ? 0 : GRUPA[id] === 'sos' ? 0.004 : 0.016; if (!jest) { const m = siatka(this.warstwa(id, R, chleb), this.mat, `na desce ${id}`); m.position.y = GRUPA[id] === 'chleb' ? 0 : y; this.kebab.add(m); this.warstwy.push({ id, m, y: m.position.y, t: nowe.includes(id) ? 0 : 1 }); } y += h; }
  }
  warstwa(id, R, chleb) {
    const L = ziarno(id.length * 131 + 7), o = () => { const a = L() * 6.28, r = R * Math.sqrt(L()) * 0.9; return [cos(a) * r, sin(a) * r * (chleb === 'pudelko' ? 0.75 : 1)]; };
    if (id === 'bulka') return [toczone(BULKA, 0, { m: 1, barwa: piecz })]; if (id === 'cienkie') return [placek({})]; if (id === 'pudelko') return pudlo();
    if (id === 'kurczak' || id === 'wolowina') return [...paski(id === 'kurczak' ? [0xd9a05a, 0xc08440, 0xa96a2e] : [0x8a4d30, 0x6d3821, 0xa2603c], 34, [0.045, 0.006, 0.014], L, { x: R * 0.8, z: R * 0.65, y: 0.004, wys: 0.018 })];
    if (id === 'falafel') return [[-1, -0.5], [1, -0.4], [0, 0.7], [0, -0.1]].map(([a, b]) => this.kulka([a * R * 0.5, 0.02, b * R * 0.5]));
    if (id === 'kapusta') return paski([0xa9c96a, 0xcfe09a, 0x7fae46, 0xe4edc4], 46, [0.05, 0.003, 0.007], L, { x: R * 0.85, z: R * 0.7, y: 0.004, wys: 0.016 });
    if (id === 'pomidor') return Array.from({ length: 4 }, (_, i) => this.model('pomidor', { s: [0.1, 0.09, 0.1], p: [cos(i * 1.57 + 0.4) * R * 0.5, 0.006, sin(i * 1.57 + 0.4) * R * 0.5], r: [0.15 * (L() - 0.5), i, 0.2] }));
    if (id === 'ogorek') return Array.from({ length: 7 }, () => { const [a, b] = o(); return this.plaster([a, 0.008 + L() * 0.008, b], [(L() - 0.5) * 0.5, 0, (L() - 0.5) * 0.5]); }).flat();
    if (id === 'cebula') return Array.from({ length: 3 }, () => { const [a, b] = o(); return this.model('krazki', { s: [0.1, 0.12, 0.1], p: [a * 0.6, 0.008, b * 0.6], r: [0.1, L() * 6, 0.1] }); });
    if (id === 'papryczka') return Array.from({ length: 8 }, () => { const [a, b] = o(); return this.papryka([a, 0.012, b], [(L() - 0.5) * 0.5, 0, 0]); }).flat();
    const pt = Array.from({ length: 9 }, (_, i) => new THREE.Vector3((i / 8 - 0.5) * R * 1.7, 0.017 + 0.004 * sin(i * 2), (i % 2 ? 1 : -1) * R * 0.5 * Math.sqrt(max(0.1, 1 - (i / 4 - 1) ** 2)))).map((p) => (id === 'czosnek' ? p : id === 'ostry' ? new THREE.Vector3(p.z, p.y + 0.002, p.x) : new THREE.Vector3(p.x * 0.7 + p.z * 0.5, p.y + 0.001, p.z * 0.8 - p.x * 0.6))); return [kl(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pt), 60, 0.0055, 6), SOS[id], { m: 0 })];
  }
  // Gotowy kebab: bułka w papierze, zwinięte ciasto w folii albo zamknięte pudełko z widelcem.
  zapakowany(c) {
    const L = ziarno(99); if (c === 'bulka') return [toczone([[0, 0], [0.075, 0], [0.102, 0.03], [0.108, 0.065], [0.104, 0.068]], 0xf4efe2, {}, 9), toczone([[0.104, 0.03], [0.1085, 0.055]], 0xc4161c, {}, 9), ...paski([0xa9c96a, 0x7fae46, 0xd8442c, 0xe4edc4], 30, [0.05, 0.005, 0.02], L, { x: 0.075, z: 0.075, y: 0.058, wys: 0.018 }), gorna({ p: [0, 0.074, 0] }), ...sezam(L, 0.074)];
    if (c === 'cienkie') return [wal(0.041, 0.036, 0.13, 0xc9cfd2, { m: 2, p: [-0.045, 0.042, 0], r: [0, 0, PI / 2] }, 14), wal(0.0425, 0.042, 0.03, 0xc4161c, { p: [-0.02, 0.042, 0], r: [0, 0, PI / 2] }, 14), wal(0.038, 0.04, 0.09, 0xe6c78c, { m: 1, p: [0.055, 0.042, 0], r: [0, 0, PI / 2] }, 14), ...paski([0xa9c96a, 0xd8442c, 0x9a5a32], 14, [0.03, 0.006, 0.02], L, { x: 0.006, z: 0.022, y: 0.026, wys: 0.032 }).map((g) => g.translate(0.1, 0, 0))];
    return [box(0.172, 0.062, 0.135, 0xf4efe4, { p: [0, 0.031, 0] }), box(0.18, 0.014, 0.143, 0xe9e2d2, { p: [0, 0.069, 0] }), box(0.09, 0.001, 0.07, 0xc4161c, { p: [0, 0.0768, 0] }), box(0.13, 0.004, 0.012, 0xffffff, { p: [0.01, 0.08, 0.02], r: [0, 0.4, 0] })];
  }

  // ---------- ręce ----------
  // Prawa ręka chodzi między rzeczami a deską, lewa trzyma deskę i pomaga pakować. Ruch jest listą odcinków [punkt, sekundy, co się dzieje na końcu].
  rece() { this.R = { p: [1.93, B + 0.1, 2.12], l: [], t: 0, od: null }; this.L = { p: [2.46, B + 0.07, 2.06], l: [], t: 0, od: null }; this.wDloni = null; this.niesie = {}; }
  get zajete() { return this.R.l.length > 0; }
  idz(r, ...odc) { r.l.push(...odc); if (!r.od) { r.od = [...r.p]; r.t = 0; } }
  // Bierze składnik i kładzie na desce; `naDesce` wywołuje się, gdy tam doleci.
  bierz(id, naDesce) {
    const q = punkt(id), d = [DESKA[0] - 0.02, DESKA[1] + 0.13, DESKA[2] + 0.01], sos = GRUPA[id] === 'sos', M = this.rzeczy[id].m, tempo = clamp(hypot(q[0] - d[0], q[2] - d[2]) / 4.2, 0.09, 0.2);
    if (sos) { const nad = (x, z) => [DESKA[0] + x, DESKA[1] + 0.21, DESKA[2] + z]; this.idz(this.R, [q, tempo, () => { this.trzyma = { M, sos: true, dom: GDZIE[id] }; }], [nad(-0.07, 0), 0.13], [nad(0, 0.05), 0.08, naDesce], [nad(0.02, -0.05), 0.08], [nad(0.08, 0.02), 0.08], [q, 0.13, () => { this.trzyma = null; M.position.set(...GDZIE[id]); M.rotation.set(0, 0, 0); }], [[1.93, B + 0.1, 2.12], 0.1]); return; }
    this.idz(this.R, [q, tempo, () => { this.garsc(id); }], [d, tempo, () => { this.pusta(); naDesce(); }], [[d[0] - 0.13, d[1], d[2] - 0.1], 0.08]);
  }
  garsc(id) { this.pusta(); if (id === 'bulka' || id === 'cienkie' || id === 'pudelko') { this.niesie[id] ??= siatka(id === 'bulka' ? [toczone(BULKA, 0, { m: 1, barwa: piecz }), gorna({ p: [0, 0.036, 0] })] : this.warstwa(id, 0.08), this.mat, 'w dłoni'); } else this.niesie[id] ??= siatka(this.warstwa(id, 0.05, 'pudelko'), this.mat, 'w dłoni'); this.wDloni = this.niesie[id]; this.root.add(this.wDloni); this.poloz(); }
  pusta() { this.wDloni?.removeFromParent(); this.wDloni = null; }
  poloz() { const [x, y, z] = this.R.p; this.wDloni?.position.set(x + 0.02, y - 0.075, z + 0.02); }
  // Krojenie: nóż jeździ po mięsie, dopóki trzyma się przycisk.
  kroj(id) { this.krojone = id; this.krojT = 0; }
  dosc(naDesce) { const id = this.krojone; this.krojone = null; this.R.l.length = 0; this.R.od = null; if (naDesce) { this.garsc(id); const d = [DESKA[0] - 0.02, DESKA[1] + 0.13, DESKA[2] + 0.01]; this.idz(this.R, [d, 0.2, () => { this.pusta(); naDesce(); }], [[d[0] - 0.13, d[1], d[2] - 0.1], 0.08]); } }
  // Zwija kebaba i stawia go na półce przed oknem.
  pakuj(chleb, naPolce) {
    const [x, y, z] = DESKA, m = this.gotowe[chleb]; m.position.set(x, y, z); m.rotation.set(0, 0, 0); this.idz(this.L, [[x + 0.1, y + 0.07, z], 0.12], [[x + 0.07, y + 0.08, z], 0.22], [[x + 0.36, y + 0.04, z - 0.18], 0.25]);
    this.idz(this.R, [[x - 0.1, y + 0.07, z], 0.12], [[x - 0.06, y + 0.1, z], 0.16, () => { this.kebab.visible = false; m.visible = true; this.podaje = m; }], [[x, 1.22, 2.7], 0.16], [[POLKA[0] - 0.03, POLKA[1] + 0.12, POLKA[2] - 0.1], 0.16, () => { this.podaje = null; m.position.set(...POLKA); naPolce(m); }], [[1.95, B + 0.12, 2.14], 0.24]);
  }
  krok(dt, wybrane) {
    this.t += dt; uZar.value = 1 + 0.12 * sin(this.t * 5) + 0.08 * sin(this.t * 13); this.zar.material.color.setRGB(1, 0.26 + 0.05 * sin(this.t * 4), 0.05);
    for (const id of ['kurczak', 'wolowina']) this.rzeczy[id].m.rotation.y = this.t * (this.krojone === id ? 0.9 : 0.35) * (id === 'kurczak' ? 1 : -1);
    for (const [id, r] of Object.entries(this.rzeczy)) { r.k += ((id === wybrane ? 1 : 0) - r.k) * (1 - exp(-dt * 16)); r.u.value = r.k * (0.85 + 0.15 * sin(this.t * 6)); const s = 1 + 0.05 * r.k; if (r.m.scale.x !== s) r.m.scale.set(s, s, s); }
    for (const w of this.warstwy) if (w.t < 1) { w.t = min(1, w.t + dt / 0.13); w.m.position.y = w.y + 0.09 * (1 - w.t * w.t); }
    for (const r of [this.R, this.L]) { let zost = dt; while (r.l.length && zost > 0) { const [cel, czas, co] = r.l[0], ile = min(zost, czas - r.t); r.t += ile; zost -= ile; const k = ease(clamp(r.t / czas)), luk = r === this.R ? 0.05 * sin(k * PI) * (hypot(cel[0] - r.od[0], cel[2] - r.od[2]) > 0.15) : 0; r.p = cel.map((v, i) => lerp(r.od[i], v, k) + (i === 1 ? luk : 0)); if (r.t >= czas - 1e-6) { r.p = [...cel]; r.od = [...cel]; r.t = 0; r.l.shift(); co?.(); } } if (!r.l.length) { r.od = null; r.t = 0; } }
    if (this.krojone) { this.krojT += dt; const [u, , v] = GDZIE[this.krojone], f = 0.5 + 0.5 * cos(this.krojT * 9), cel = [u + 0.17, B + 0.42 + 0.26 * f, v - 0.2], k = 1 - exp(-dt * 22); this.R.p = this.R.p.map((q, i) => q + (cel[i] - q) * k); if (this.krojT > (this.nastOkr ?? 0)) { this.nastOkr = this.krojT + 0.07; const o = this.okruchy.find((q) => q.t > 1); if (o) Object.assign(o, { t: 0, x: u + 0.08, y: B + 0.4 + 0.2 * f, z: v - 0.2, vx: (Math.random() - 0.4) * 0.3, vz: -0.25 * Math.random() }); } } else this.nastOkr = 0;
    for (const o of this.okruchy) if (o.t < 1) { o.t += dt * 1.6; o.y = max(B + 0.05, o.y - dt * (0.4 + o.t * 1.6)); o.x += o.vx * dt; o.z += o.vz * dt; o.m.position.set(o.x, o.y, o.z); o.m.rotation.set(o.t * 7, o.x * 90, o.t * 5); o.m.visible = o.t < 1; }
    this.poloz(); const [x, y, z] = this.R.p; if (this.trzyma) { const T = this.trzyma, nad = clamp(1 - hypot(x - DESKA[0], z - DESKA[2]) / 0.2), a = PI * 0.8 * ease(nad); T.M.position.set(x - 0.1 * sin(a), y - 0.1 * cos(a) - 0.03, z + 0.045); T.M.rotation.set(0, 0, -a); } if (this.podaje) this.podaje.position.set(x + 0.06, y - 0.08, z + 0.02);
    const N = this.nozM; if (this.krojone) { N.position.set(x + 0.02, y - 0.02, z + 0.05); N.rotation.set(0.1, PI / 2, 0.18); } else { N.position.set(1.0, B + 0.02, 2.12); N.rotation.set(PI / 2, 0, 1.2); }
  }
  // Poza Oskara: barki nad ladą, dłonie tam, gdzie prowadzi je praca. p: Postac, na: (u, y, v) → świat.
  poza(t, p, na) {
    const daleko = clamp((max(this.R.p[2], this.L.p[2]) - 2.25) / 0.8), bok = clamp((CIALO[0] - this.R.p[0]) / 1.2, -0.6, 1), dlon = (q, s, r) => { const c = p.lokal(na(...q)); return { to: [c[0] - 0.07, c[1] + 0.05, c[2] + s * 0.02], pole: [-0.35, -0.75, s * 0.8], handM: r }; };
    return { hip: [0.1 + 0.42 * daleko, 0.92, 0.32 * max(0, bok)], pelvis: [0, 0.1, 0], spine: [-0.2 * bok, 0.1 + 0.12 * daleko, 0], chest: [-0.2 * bok, 0.08 + 0.1 * daleko, 0], head: [0, 0, 0], footL: { p: [0, 0.085, -0.12], yaw: 0.1, pitch: 0 }, footR: { p: [0, 0.085, 0.12], yaw: -0.1, pitch: 0 },
      armL: dlon(this.L.p, -1, palm(-1, [0.86, -0.42, 0.28], [0.1, -1, 0.3])), armR: dlon(this.R.p, 1, this.krojone ? palm(1, [0.7, 0.1, -0.7], [-0.1, -0.2, -1]) : this.trzyma ? palm(1, [0.8, 0.1, -0.6], [-0.5, 0, -0.85]) : palm(1, [0.88, -0.45, -0.15], [0.15, -1, -0.2])) };
  }
  // Z oczu widać tylko ręce: tułów i nogi zwijają się do punktu za kamerą.
  sameRece(f, za) { const D = f.tex.image.data; for (const k of ['pelvis', 'spine', 'chest', 'head', 'thighL', 'thighR', 'shinL', 'shinR', 'footL', 'footR']) for (let r = 0, o = BONE[k] * 12; r < 3; r++) { D[o + r * 4] = D[o + r * 4 + 1] = D[o + r * 4 + 2] = 0; D[o + r * 4 + 3] = THREE.DataUtils.toHalfFloat(za[r]); } f.tex.needsUpdate = true; }
  // Najbliższa rzecz w kierunku (dx, dy) na ekranie, licząc od `id`; punkty: { id: [x, y] } w pikselach.
  static obok(p, id, dx, dy) { const s0 = SASIAD[id]?.[dx < 0 ? 0 : dx > 0 ? 1 : 2]; if (s0) return s0; const a = p[id]; let naj = id, w = 1e9; for (const [k, b] of Object.entries(p)) { if (k === id) continue; const x = b[0] - a[0], y = a[1] - b[1], wzdl = x * dx + y * dy, wpop = Math.abs(x * dy) + Math.abs(y * dx); if (wzdl < 12 || wpop > wzdl * 2.4) continue; const s = wzdl + wpop * 1.9; if (s < w) { w = s; naj = k; } } return naj; }
  zwolnij() { this.root.removeFromParent(); this.root.traverse((o) => { o.geometry?.dispose(); o.material?.map?.dispose(); o.material?.dispose(); }); }
}
