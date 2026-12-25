// Rzeczy siedmiu scenek ulicznych: kij z telefonem, strój pieroga, transporter z kotem, stół z arbuzem i nóż, balony z cyframi, telefon oparty o butelkę, teczka. Dane: `rzeczy` w data/scenki-uliczne.js.
// Wszystko z brył w kodzie (docs/scenki-rzeczy-zrodla.md). To, co ktoś trzyma lub ma na sobie, idzie za kością z clipTexture(), a tam są tylko ruchy z clips.js: osoba z taką rzeczą nie może grać nagranego ruchu.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { paint, box, cyl, propMaterial } from '../world/parts.js';
import { mat, made } from '../world/przedmioty.js';
import { noszone } from './scenki-material.js';
import { BONE } from './rig.js';
import { Hulajnoga } from './scenki-hulajnoga.js';
import { naSwiat } from '../data/scenki.js';

const { sin, cos, PI } = Math, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), ease = (v) => v * v * (3 - 2 * v), los = (i) => { const v = sin(i * 91.7 + 4.1) * 43758.5; return v - Math.floor(v); };
const siatka = (g, name) => { const m = new THREE.Mesh(g, propMaterial); m.castShadow = m.receiveShadow = true; m.name = name; return m; };
const kula = (r, x, y, z, a = 16, b = 12) => new THREE.SphereGeometry(r, a, b).translate(x, y, z), scal = (l) => mergeGeometries(l), telefon = (x, y, z) => [paint(box(0.0085, 0.15, 0.073, x, y, z), ...mat('plastik', 0.02)), paint(box(0.001, 0.14, 0.066, x - 0.0048, y, z), 0.1, 0.14, 0.2), paint(box(0.001, 0.05, 0.05, x - 0.0052, y + 0.02, z), 0.45, 0.36, 0.3)]; // ekran po stronie −x

// Punkt w dłoni i macierz kości osoby w świecie.
const M = new THREE.Matrix4(), O = new THREE.Matrix4(), E = new THREE.Euler(), V = new THREE.Vector3(), nosnik = { M };
const kosc = (a, k) => { O.makeRotationFromEuler(E.set(a.lean || 0, -a.ang, 0, 'YXZ')).scale(V.set(a.tall, a.tall, a.tall)).setPosition(a.x, a.y, a.z); return O.multiply(Hulajnoga.prototype.kosc.call(nosnik, a, k)); };
const dlon = (a, prawa, out) => out.set(0.012, 0.8, prawa ? 0.178 : -0.178).applyMatrix4(kosc(a, prawa ? BONE.handR : BONE.handL));

// ---------- strój pieroga ----------
// Półksiężyc z ciasta: oś w górę od kolan, z przodu otwór na twarz, wokół karbowany brzeg. Wymiary w układzie postaci o wzroście 1,76 m.
export const PIEROG = { y0: 0.56, w: 0.49, h: 1.42, d: 0.3, oko: 1.6, r: 0.135 };
export const grubosc = (y, z) => { const P = PIEROG, q = 1 - (z / P.w) ** 2 - ((y - P.y0) / P.h) ** 2; return q > 0 ? P.d * Math.sqrt(q) : 0; };
function pierog() {
  const P = PIEROG, NR = 26, NT = 64, pos = [], kol = [], tri = (a, b, c, k) => { for (const p of [a, b, c]) { pos.push(...p); const pl = 0.94 + 0.06 * sin(p[1] * 17 + p[2] * 11) * sin(p[2] * 23 - p[1] * 7); kol.push(k[0] * pl, k[1] * pl, k[2] * pl); } }, ciasto = [0.72, 0.6, 0.41];
  const pt = (i, j, s) => { const r = i / NR, t = (j / NT) * PI, z = P.w * r * cos(t), y = P.y0 + P.h * r * sin(t); return [s * grubosc(y, z), y, z]; };
  for (const s of [1, -1]) for (let i = 0; i < NR; i++) for (let j = 0; j < NT; j++) {
    const a = pt(i, j, s), b = pt(i + 1, j, s), c = pt(i + 1, j + 1, s), d = pt(i, j + 1, s); if (s > 0 && [a, b, c, d].some((p) => Math.hypot(p[1] - P.oko, p[2]) < P.r)) continue;
    if (s > 0) { tri(a, c, b, ciasto); if (i) tri(a, d, c, ciasto); } else { tri(a, b, c, ciasto); if (i) tri(a, c, d, ciasto); }
  }
  for (let j = 0; j < 32; j++) { const q = (k) => { const z = -P.w + (2 * P.w * k) / 32, x = P.d * Math.sqrt(Math.max(0, 1 - (z / P.w) ** 2)); return [x, z]; }, [x0, z0] = q(j), [x1, z1] = q(j + 1); const A = [x0, P.y0, z0], B = [x1, P.y0, z1], C = [-x1, P.y0, z1], D = [-x0, P.y0, z0]; tri(A, B, C, [0.5, 0.4, 0.26]); tri(A, C, D, [0.5, 0.4, 0.26]); } // spód
  // Karbowany brzeg: dwie strony tej samej fali.
  const F = 96, rant = (j, q, s) => { const t = (j / F) * PI, r = 0.985 + 0.115 * q, f = 0.022 * q * sin(t * 44); return [f + s * 0.013 * (1 - 0.5 * q), P.y0 + P.h * r * sin(t), P.w * r * cos(t)]; };
  for (const s of [1, -1]) for (let j = 0; j < F; j++) for (let k = 0; k < 2; k++) { const a = rant(j, k / 2, s), b = rant(j, (k + 1) / 2, s), c = rant(j + 1, (k + 1) / 2, s), d = rant(j + 1, k / 2, s), w = [0.76, 0.63, 0.42]; if (s > 0) { tri(a, c, b, w); tri(a, d, c, w); } else { tri(a, b, c, w); tri(a, c, d, w); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(kol, 3)); g.computeVertexNormals();
  // Gładkie normalne z elipsoidy; brzeg i spód zostają płaskie.
  { const p = g.attributes.position, n = g.attributes.normal, ile = p.count; for (let i = 0; i < ile; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); if (Math.abs(Math.abs(x) - grubosc(y, z)) > 1e-5 || y < P.y0 + 0.004 || Math.abs(x) < 0.03) continue; V.set(x / P.d ** 2, (y - P.y0) / P.h ** 2, z / P.w ** 2).normalize(); n.setXYZ(i, V.x, V.y, V.z); } }
  // Otwór na twarz: obrzeże, tunel do środka i ciemne tło za głową, żeby nie było widać na wylot.
  const x = grubosc(P.oko, 0), tunel = new THREE.CylinderGeometry(P.r + 0.012, P.r - 0.012, x, 28, 1, true).rotateZ(-PI / 2).translate(x / 2, P.oko, 0).toNonIndexed(); { const q = tunel.attributes.position.array, m = tunel.attributes.normal.array; for (let i = 0; i < q.length; i += 9) for (let k = 0; k < 3; k++) { const b = q[i + 3 + k]; q[i + 3 + k] = q[i + 6 + k]; q[i + 6 + k] = b; } for (let i = 0; i < m.length; i++) m[i] *= -1; }
  const oczy = [-1, 1].flatMap((s) => { const y = 1.835, z = s * 0.075, X = grubosc(y, z); return [paint(kula(0.027, X - 0.004, y, z), ...mat('plastik', 0.02)), paint(kula(0.008, X + 0.02, y + 0.01, z + 0.006, 8, 6), ...mat('plastik', 0.9))]; }), rum = [-1, 1].map((s) => { const y = 1.42, z = s * 0.2, X = grubosc(y, z); return paint(new THREE.SphereGeometry(0.045, 14, 10).scale(0.25, 1, 1.2).rotateY(-s * 0.35).translate(X - 0.002, y, z), 0.72, 0.36, 0.27); });
  const usmiech = paint(new THREE.TorusGeometry(0.075, 0.009, 6, 18, PI * 0.8).rotateZ(PI * 1.1).rotateY(PI / 2).translate(grubosc(1.4, 0) + 0.004, 1.42, 0), 0.25, 0.1, 0.07);
  return made('plotno', scal([g, paint(new THREE.TorusGeometry(P.r + 0.012, 0.034, 9, 34).rotateY(PI / 2).translate(x - 0.012, P.oko, 0), 0.78, 0.65, 0.44), paint(tunel, 0.3, 0.23, 0.15), paint(new THREE.CircleGeometry(P.r + 0.01, 28).rotateY(PI / 2).translate(0.0, P.oko, 0), 0.05, 0.04, 0.03), ...oczy, ...rum, usmiech]));
}

// ---------- arbuz ----------
export const STOL = { h: 0.74, a: 0.56, b: 1.1, L: 0.19, R: 0.13, n: 8 }; // stół a × b, arbuz: półoś L wzdłuż stołu, promień R, n plastrów
const promien = (z) => STOL.R * Math.sqrt(Math.max(0, 1 - (z / STOL.L) ** 2));
// Plaster od z0 do z1: pasiasta skórka, biały pierścień, miąższ, pestki. Środek plastra w (0, 0, 0), oś wzdłuż z.
function plaster(i, pestki = true) {
  const { L, n } = STOL, z0 = -L * 0.97 + (i * L * 1.94) / n, z1 = z0 + (L * 1.94) / n, h = z1 - z0, g = new THREE.CylinderGeometry(Math.max(0.03, promien(z1)), Math.max(0.03, promien(z0)), h, 36, 1, true).rotateX(PI / 2).toNonIndexed(), p = g.attributes.position, c = new Float32Array(p.count * 3); // góra walca trafia na +z
  for (let k = 0; k < p.count; k += 3) { const a = Math.atan2(p.getY(k) + p.getY(k + 1) + p.getY(k + 2), p.getX(k) + p.getX(k + 1) + p.getX(k + 2)), s = sin(a * 9) > 0.15; for (let j = 0; j < 3; j++) c.set(s ? [0.025, 0.1, 0.03] : [0.16, 0.34, 0.09], (k + j) * 3); } g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.deleteAttribute('uv'); made('plastik', g); // skórka gładka i błyszcząca, miąższ mokry i ziarnisty
  const l = [g]; for (const [s, r] of [[1, Math.max(0.03, promien(z1))], [-1, Math.max(0.03, promien(z0))]]) { const kr = (R, dz, ...k) => { const q = new THREE.CircleGeometry(R, 32); if (s < 0) q.rotateY(PI); return paint(q.translate(0, 0, s * (h / 2 + dz)), ...k); }; l.push(kr(r, 0, ...mat('gres', 0.62, 0.72, 0.45)), kr(r * 0.88, 0.0006, ...mat('gres', 0.72, 0.055, 0.05))); for (let k = 0; k < (pestki ? 9 : 0); k++) { const a = (k / 9) * 2 * PI + i, R = r * (0.42 + 0.22 * los(k + i * 9)); l.push(paint(box(0.0045, 0.008, 0.0016, 0, 0, 0).rotateZ(a - PI / 2).translate(cos(a) * R, sin(a) * R, s * (h / 2 + 0.001)), ...mat('plastik', 0.02))); } }
  const m = noszone(siatka(scal(l), 'plaster arbuza')); m.userData = { z: (z0 + z1) / 2, h }; return m;
}
const stol = () => { const { h, a, b } = STOL, N = [[-1, -1], [-1, 1], [1, -1], [1, 1]]; return made('ocynk', scal([paint(box(a, 0.028, b, 0, h - 0.014, 0), ...mat('plastik', 0.62, 0.6, 0.55)), paint(box(a + 0.012, 0.02, b + 0.012, 0, h - 0.032, 0), ...mat('plastik', 0.32)), ...N.map(([x, z]) => paint(cyl(0.013, 0.013, h - 0.03, 8, (x * a) / 2 - x * 0.05, (h - 0.03) / 2, (z * b) / 2 - z * 0.07), 0.45)), ...[-1, 1].map((z) => paint(box(a - 0.1, 0.018, 0.018, 0, 0.24, z * (b / 2 - 0.07)), 0.4)), paint(box(0.32, 0.014, 0.48, -0.03, h + 0.007, 0.0), ...mat('drewno', 0.5, 0.31, 0.15)), paint(cyl(0.15, 0.11, 0.016, 28, 0.06, h + 0.008, 0.4), ...mat('gres', 0.8, 0.79, 0.76)), ...[0, 1, 2].map((k) => paint(cyl(0.036 , 0.028, 0.095, 14, 0.16, h + 0.0475, -0.34 - k * 0.075), ...mat('papier', 0.75, 0.72, 0.66)))])); };

// ---------- cyfry z folii ----------
const CYFRY = { 0: [[0, 1], [0.6, 0.8], [0.6, 0.2], [0, 0], [-0.6, 0.2], [-0.6, 0.8], [0, 1]], 1: [[-0.35, 0.75], [0.1, 1], [0.1, 0.5], [0.1, 0]], 2: [[-0.5, 0.75], [-0.2, 1], [0.4, 0.92], [0.45, 0.6], [0, 0.3], [-0.5, 0], [0, 0], [0.55, 0]], 3: [[-0.5, 0.9], [0.1, 1], [0.45, 0.76], [0, 0.53], [0.5, 0.28], [0.1, 0], [-0.5, 0.1]], 4: [[0.25, 0], [0.25, 0.5], [0.25, 1], [-0.5, 0.35], [0.5, 0.35]], 5: [[0.5, 1], [-0.35, 1], [-0.42, 0.57], [0.15, 0.62], [0.5, 0.33], [0.15, 0], [-0.5, 0.08]], 6: [[0.35, 1], [-0.25, 0.75], [-0.5, 0.3], [0, 0], [0.45, 0.28], [0, 0.55], [-0.45, 0.35]], 7: [[-0.5, 1], [0.5, 1], [0.15, 0.5], [-0.1, 0]], 8: [[0, 0.53], [0.4, 0.76], [0, 1], [-0.4, 0.76], [0, 0.53], [0.5, 0.26], [0, 0], [-0.5, 0.26], [0, 0.53]], 9: [[0.45, 0.65], [0, 0.45], [-0.45, 0.72], [0, 1], [0.5, 0.7], [0.25, 0.25], [-0.35, 0]] };
function cyfra(c, x) { const H = 0.52, W = 0.27, r = 0.062, P = CYFRY[c].map(([a, b]) => new THREE.Vector3(x + a * W * 0.62, b * H, 0)), k = new THREE.CatmullRomCurve3(P, false, 'centripetal'), kon = [P[0], P.at(-1)].map((p) => paint(kula(r, p.x, p.y, 0, 12, 10), 0.75, 0.5, 0.12)); return [paint(new THREE.TubeGeometry(k, 48, r, 12, false), 0.75, 0.5, 0.12), ...kon].map((g) => made('stal', g)); } // złota folia
const balon = (r, ...k) => made('plastik', scal([paint(new THREE.SphereGeometry(r, 22, 18).scale(1, 1.16, 1).translate(0, r * 1.16, 0), ...k), paint(new THREE.ConeGeometry(0.018, 0.028, 10).translate(0, 0.0, 0), ...k)]));

// Każda rzecz: konstruktor zwraca { klatka(s, dt, t), reset() }; `G` to grupa sceny (x = q, z = p), a `W` grupa w świecie.
const NOWA = {
  kij(D, S, G, W) {
    const dx = 0.62, dy = 0.46, L = 0.78, d = Math.hypot(dx, dy), k = new THREE.Group(), x = (dx / d) * L, y = (dy / d) * L; k.add(noszone(siatka(scal([paint(cyl(0.007, 0.0095, L + 0.12, 10, 0, L / 2 - 0.06, 0).rotateZ(-Math.atan2(dx, dy)), ...mat('lakier', 0.06)), paint(cyl(0.015, 0.015, 0.13, 12, 0, 0, 0).rotateZ(-Math.atan2(dx, dy)), ...mat('guma', 0.03)), paint(box(0.018, 0.03, 0.05, x, y, 0), ...mat('plastik', 0.05)), ...telefon(x + 0.004, y + 0.085, 0)]), 'telefon na kiju'))); W.add(k); const p = new THREE.Vector3();
    return { klatka(s) { const a = s.osoby[D.osoba]; dlon(a, true, p); k.position.copy(p); k.rotation.y = -a.ang; } };
  },
  pierog(D, S, G, W) { const m = siatka(pierog(), 'strój pieroga'); m.matrixAutoUpdate = false; m.frustumCulled = false; W.add(m); return { klatka(s) { m.matrix.copy(kosc(s.osoby[D.osoba], BONE.chest)); m.matrixWorldNeedsUpdate = true; } }; },
  transporter(D, S, G, W) {
    const a = 0.46, b = 0.28, h = 0.29, k = new THREE.Group(), dol = [0.42, 0.44, 0.46], gora = [0.1, 0.3, 0.33], kraty = [];
    for (let i = -3; i <= 3; i++) kraty.push(paint(cyl(0.003, 0.003, h - 0.06, 6, a / 2 + 0.004, h / 2, i * 0.031), ...mat('stal', 0.5))); for (let i = 0; i < 4; i++) kraty.push(paint(box(0.005, 0.005, b - 0.07, a / 2 + 0.004, 0.055 + i * 0.06, 0), ...mat('stal', 0.5)));
    k.add(noszone(siatka(made('plastik', scal([paint(box(a, 0.02, b, 0, 0.01, 0), ...dol), ...[-1, 1].flatMap((s) => [paint(box(a, h * 0.5, 0.012, 0, h * 0.25, s * (b / 2)), ...dol), paint(box(a - 0.02, h * 0.42, 0.012, 0, h * 0.71, s * (b / 2 - 0.008)), ...gora), ...[-1, 0, 1].map((i) => paint(box(0.07, 0.012, 0.004, i * 0.11, h * 0.72, s * (b / 2)), 0.02))]), paint(box(0.012, h * 0.92, b, -a / 2, h * 0.46, 0), ...gora), paint(box(a - 0.02, 0.014, b - 0.03, 0, h - 0.01, 0), ...gora), paint(box(a + 0.012, 0.016, b + 0.016, 0, h * 0.5, 0), 0.3), ...[-1, 1].map((s) => paint(box(0.016, h, 0.034, a / 2, h / 2, s * (b / 2 - 0.012)), ...dol)), paint(box(0.016, 0.03, b, a / 2, h - 0.012, 0), ...gora), ...[-1, 1].map((s) => paint(box(0.016, 0.045, 0.02, s * 0.075, h + 0.018, 0), 0.05)), paint(box(0.17, 0.016, 0.026, 0, h + 0.044, 0), 0.05), ...kraty, paint(box(a - 0.05, 0.012, b - 0.05, 0, 0.026, 0), ...mat('plotno', 0.5, 0.18, 0.16))])), 'transporter')));
    const f = [0.36, 0.17, 0.06], glowa = noszone(siatka(made('plotno', scal([paint(new THREE.SphereGeometry(0.05, 16, 12).scale(0.92, 0.9, 1.05), ...f), paint(new THREE.SphereGeometry(0.024, 10, 8).scale(0.9, 0.7, 1.2).translate(0.04, -0.013, 0), 0.72, 0.66, 0.58), ...[-1, 1].flatMap((s) => [paint(new THREE.ConeGeometry(0.02, 0.042, 4).translate(-0.004, 0.055, s * 0.03), ...f), paint(kula(0.0105, 0.04, 0.012, s * 0.02, 10, 8), ...mat('plastik', 0.5, 0.52, 0.08)), paint(new THREE.SphereGeometry(0.006, 8, 6).scale(0.6, 1.4, 0.55).translate(0.0495, 0.012, s * 0.0205), ...mat('plastik', 0.01))]), paint(kula(0.005, 0.0615, -0.006, 0, 8, 6), ...mat('skora', 0.4, 0.14, 0.12))])), 'głowa kota')); /* sierść: najbliżej jej matowe płótno */ glowa.position.set(0.12, 0.155, 0);
    k.add(glowa, noszone(siatka(made('plotno', scal([paint(new THREE.SphereGeometry(0.075, 16, 12).scale(1.7, 0.85, 1).translate(-0.02, 0.095, 0), ...f), ...[-1, 1].map((s) => paint(kula(0.017, 0.13, 0.045, s * 0.03, 10, 8), 0.72, 0.66, 0.58))])), 'kot'))); W.add(k); const p = new THREE.Vector3(), q = new THREE.Vector3(); let niesie = 0;
    return { reset() { niesie = 0; }, klatka(s, dt, t) {
      const c = s.osoby[D.osoba], o = S.osoby[D.osoba], [x, z] = naSwiat(S, D.q, D.p); niesie = s.koniec && t - s.koniec > (o.zwloka ?? 1) - 0.35 ? clamp(niesie + dt / 0.55) : 0; const e = ease(niesie); q.set(x, S.y, z); if (e > 0) { dlon(c, true, p); p.y -= h + 0.044; q.lerp(p, e); } k.position.copy(q); k.rotation.y = -(e > 0 ? S.ang + Math.atan2(sin(c.ang - S.ang), cos(c.ang - S.ang)) * e : S.ang); k.rotation.z = e * 0.05 * sin(t * 5.2);
      const m = Math.floor(t / 2.7), r = ease(clamp(((t / 2.7) % 1) * 3)); glowa.rotation.y = (los(m) + (los(m + 1) - los(m)) * r - 0.5) * 1.5; glowa.position.y = 0.155 + 0.006 * sin(t * 1.9); } };
  },
  arbuz(D, S, G) {
    const g = new THREE.Group(), l = Array.from({ length: STOL.n }, (_, i) => plaster(i)); g.position.set(D.q, 0, D.p); g.add(siatka(stol(), 'stół z arbuzem'), ...l); G.add(g); let ile = 0, praca = 0; const stan = l.map(() => 0);
    return { reset() { ile = 0; praca = 0; stan.fill(0); }, klatka(s, dt) { // plastrów przybywa od samego krojenia, także w ciszy między kwestiami; ukrojony nie wraca
      if (s.osoby[D.osoba].clip === 'kroi' && s.slowa) praca += dt; ile = Math.min(STOL.n - 2, Math.floor(praca / 9)); // co 9 s jeden, dwa zostają na desce
      l.forEach((m, i) => { const nr = STOL.n - 1 - i, ma = nr < ile; stan[i] = clamp(stan[i] + (ma ? dt : -dt) / 0.7); const k = ease(stan[i]), u = m.userData, wys = STOL.h + 0.016 + nr * 0.047 + 0.024; m.position.set(-0.05 + (0.11 + 0.012 * sin(nr * 2.3)) * k, (STOL.h + 0.014 + STOL.R) * (1 - k) + wys * k + 0.14 * sin(PI * k), u.z * (1 - k) + (0.4 + 0.012 * cos(nr * 3.1)) * k); m.rotation.x = (PI / 2) * k; }); } };
  },
  // Środek arbuza: od kwestii `od` leży na nożu taty, w `bierze` przechodzi do ręki chłopaka i tam zostaje.
  kawalek(D, S, G, W) {
    const m = plaster(3, false), p = new THREE.Vector3(), q = new THREE.Vector3(); W.add(m); let k = 0;
    return { reset() { k = 0; }, klatka(s, dt) {
      m.visible = s.nr >= D.od; if (!m.visible) { k = 0; return; } const a = s.osoby[D.osoba], b = s.osoby[D.dla]; k = clamp(k + (s.nr >= D.bierze ? dt : -dt) / 0.6); const e = ease(k);
      dlon(a, true, p); p.x += cos(a.ang) * 0.22; p.z += sin(a.ang) * 0.22; p.y += 0.035; if (e > 0) { dlon(b, true, q); q.x += cos(b.ang) * 0.05; q.z += sin(b.ang) * 0.05; q.y += 0.1; p.lerp(q, e); } m.position.copy(p); m.rotation.set((PI / 2) * (1 - e), -(e < 0.5 ? a.ang : b.ang), 0, 'YXZ'); } };
  },
  noz(D, S, G, W) { const m = noszone(siatka(made('stal', scal([paint(box(0.12, 0.024, 0.016, 0, 0, 0), ...mat('drewno', 0.03)), paint(box(0.23, 0.034, 0.002, 0.173, -0.004, 0), 0.55, 0.56, 0.58), paint(new THREE.CylinderGeometry(0.017, 0.017, 0.002, 12, 1, false, 0, PI).rotateX(PI / 2).translate(0.288, -0.004, 0), 0.55, 0.56, 0.58)])), 'nóż')), p = new THREE.Vector3(); W.add(m); return { klatka(s) { const a = s.osoby[D.osoba]; dlon(a, true, p); m.position.copy(p); m.rotation.set(0, -a.ang, -0.12, 'YXZ'); } }; },
  // Każda cyfra jest osobnym balonem na swojej wstążce. Ostatnia od kwestii `luzna` wyrywa się w górę, a od `leci` odlatuje.
  balony(D, S, G, W) {
    const l = [...[...D.cyfry].map((c, i, q) => ({ g: scal(cyfra(c, 0)), dol: [0, 1.0, 0], obok: (i - (q.length - 1) / 2) * 0.44, cyfry: true, ostatnia: i === q.length - 1 })), { g: balon(0.14, 0.55, 0.03, 0.05), dol: [-0.12, 0.72, 0.32] }, { g: balon(0.13, 0.05, 0.16, 0.42), dol: [-0.1, 0.66, -0.34] }].map((o) => { const m = noszone(siatka(o.g, 'balon')), w = siatka(paint(cyl(0.0022, 0.0022, 1, 5, 0, 0.5, 0), ...mat('papier', 0.7)), 'wstążka'), n = noszone(w); w.castShadow = false; W.add(m, n); return { ...o, m, n, p: null, v: new THREE.Vector3(), c: new THREE.Vector3() }; }), H = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
    return { reset() { for (const o of l) { o.p = null; o.v.set(0, 0, 0); o.lot = 0; o.m.visible = o.n.visible = true; } }, klatka(s, dt, t) { // balon na sprężynie nad dłonią: spóźnia się za ruchem i buja na wietrze
      const a = s.osoby[D.osoba], ca = cos(a.ang), sa = sin(a.ang); dlon(a, false, H); l.forEach((o, i) => {
        if (o.ostatnia && o.p && s.nr >= D.leci) { o.lot += dt; o.v.x += (0.5 + 0.2 * sin(t) - o.v.x) * dt * 0.5; o.v.y += (1.5 - o.v.y) * dt; o.v.z += (0.2 * cos(t * 0.7) - o.v.z) * dt * 0.5; o.p.addScaledVector(o.v, dt); if (!(o.m.visible = o.n.visible = o.lot < 45)) return; o.m.position.copy(o.p); o.m.rotation.set(0.12 * sin(t), PI / 2 - a.ang + o.lot * 0.5, 0.1 * sin(t * 1.3)); o.n.position.copy(o.p); o.n.position.y -= 1; o.n.scale.set(1, 1, 1); o.n.quaternion.identity(); return; }
        const rwie = o.ostatnia && s.nr >= D.luzna, kat = 0.35 * sin(t * 0.45), [q0, y0, p0] = o.dol, q = q0 - (o.obok ?? 0) * sin(kat), y = y0 + (rwie ? 0.4 + 0.1 * sin(t * 6) : 0), p = p0 - (o.obok ?? 0) * cos(kat), /* oś x cyfr patrzy w −p */ wx = 0.06 * sin(t * 0.9 + i * 2.1) + 0.03 * sin(t * 2.3 + i), wz = 0.05 * sin(t * 0.7 + i * 1.3); o.c.set(H.x + ca * q - sa * p + wx, H.y + y + 0.02 * sin(t * 1.3 + i), H.z + sa * q + ca * p + wz); o.p ??= o.c.clone(); const h = Math.min(dt, 0.05); o.v.addScaledVector(V.subVectors(o.c, o.p), 16 * h).multiplyScalar(Math.exp(-3.2 * h)); o.p.addScaledVector(o.v, h);
        o.m.position.copy(o.p); o.m.rotation.set(clamp(o.v.z * 0.25, -0.4, 0.4), o.cyfry ? PI / 2 - a.ang + kat : 0, clamp(-o.v.x * 0.25, -0.4, 0.4)); V.subVectors(o.p, H); const d = V.length(); o.n.position.copy(H); o.n.scale.set(1, d, 1); o.n.quaternion.setFromUnitVectors(UP, V.multiplyScalar(1 / (d || 1))); }); } };
  },
  // Telefon oparty o butelkę: od kwestii `spada` oboje leżą, od `zabiera` telefon ma już w ręce ta, która po niego poszła (gest `phone`).
  telefon(D, S, G) {
    const g = new THREE.Group(), but = siatka(made('plastik', scal([paint(cyl(0.031, 0.033, 0.17, 18, 0, 0.085, 0), 0.16, 0.32, 0.42), paint(cyl(0.012, 0.03, 0.045, 18, 0, 0.192, 0), 0.16, 0.32, 0.42), paint(cyl(0.0145, 0.0145, 0.022, 14, 0, 0.225, 0), 0.7, 0.12, 0.1), paint(cyl(0.0338, 0.0338, 0.06, 18, 0, 0.1, 0), ...mat('papier', 0.75))])), 'butelka'), tel = siatka(scal(telefon(0, 0.075, 0)), 'telefon oparty o butelkę'); g.position.set(D.q, 0, D.p); g.add(but, tel); G.add(g); let k = 0;
    return { reset() { k = 0; }, klatka(s, dt) { k = clamp(k + (s.nr >= D.spada ? dt : -dt) / 0.45); const e = k * k; but.position.set(0.05 + 0.05 * e, 0.033 * e, 0.12 * e); but.rotation.set(1.571 * e, 0, 0); tel.position.set(0, 0.006 * e, 0); tel.rotation.z = -0.2 - 1.37 * e; tel.visible = !(s.nr >= D.zabiera); } };
  },
  teczka(D, S, G, W) { const m = noszone(siatka(made('skora', scal([paint(box(0.4, 0.28, 0.075, 0, -0.19, 0), 0.13, 0.07, 0.04), paint(box(0.405, 0.012, 0.079, 0, -0.13, 0), 0.07, 0.04, 0.02), ...[-1, 1].map((x) => paint(box(0.03, 0.035, 0.083, x * 0.11, -0.13, 0), ...mat('stal', 0.55, 0.45, 0.2))), ...[-1, 1].map((x) => paint(box(0.012, 0.05, 0.014, x * 0.06, -0.03, 0), 0.06, 0.04, 0.03)), paint(box(0.132, 0.014, 0.02, 0, 0, 0), 0.06, 0.04, 0.03)])), 'teczka')), p = new THREE.Vector3(); W.add(m); return { klatka(s) { const a = s.osoby[D.osoba]; dlon(a, false, p); m.position.copy(p); m.rotation.y = -a.ang; } }; },
};

export class Rzeczy {
  constructor(scene, S) {
    const G = (this.group = new THREE.Group()), W = (this.swiat = new THREE.Group()); G.name = W.name = `rzeczy: ${S.id}`; G.userData.place = W.userData.place = 'up'; G.position.set(S.x, S.y, S.z); G.rotation.y = -S.ang;
    this.l = S.rzeczy.map((D) => NOWA[D.co](D, S, G, W)); scene.add(G, W); this.schowaj();
  }
  reset() { for (const r of this.l) r.reset?.(); }
  schowaj() { this.group.visible = this.swiat.visible = false; }
  klatka(s, dt, t) { this.group.visible = this.swiat.visible = true; for (const r of this.l) r.klatka(s, dt, t); }
}
