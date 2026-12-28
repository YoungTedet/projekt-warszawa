// Króciec w 32 odmianach, rupiecie z pudeł i komora silnika Łaty. Gotowego silnika do rozkręcania na wolnej licencji nie ma (przegląd w docs/misje.md), więc części są złożone z klocków gry; każda ruchoma jest osobną siatką.
// Barwy niosą rodzaj powierzchni (przedmioty.js): na ulicy rysuje je propMaterial, a w sklepie zwykły materiał po goly().
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { paint, propMaterial, softBox, turned } from '../../world/parts.js';
import { mat } from '../../world/przedmioty.js';
import { klocek, krazek, rura, walec } from '../../landmarks/decor/druk-miasta.js';

const { PI, cos, sin } = Math, V = (p) => new THREE.Vector3(...p);
export const C = { alu: mat('stal', '#b4b8b9'), stal: mat('stal', '#85898b'), ocynk: mat('ocynk', '#b9b29a'), zeliwo: mat('zeliwo', '#5a5a5c'), czarny: mat('plastik', '#17181a'), guma: mat('guma', '#1b1c1e'), mosiadz: mat('stal', '#c08f3a'), niebieski: mat('plastik', '#1f5fc4'), czerwony: mat('plastik', '#b3221c'), zolty: mat('plastik', '#e5ae16'), bialy: mat('plastik', '#d9d8cf'), zielony: mat('plastik', '#3fa35a'), rdza: mat('rdza', '#7c4a30'), olej: mat('zeliwo', '#2c2a28') };
export const zlacz = (l) => { const g = mergeGeometries(l.flat(Infinity).filter(Boolean).map((q) => { const o = q.index ? q.toNonIndexed() : q; for (const k of Object.keys(o.attributes)) if (!['position', 'normal', 'color'].includes(k)) o.deleteAttribute(k); return o; })); g.computeBoundingSphere(); return g; };
const obroc = (g, dir, p = [0, 0, 0]) => g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), V(dir).normalize())).translate(...p);
const szesc = (r, h, c) => paint(new THREE.CylinderGeometry(r, r, h, 6).translate(0, h / 2, 0), ...c), wal = (r, h, c, n = 24) => paint(turned([[0, 0], [r * 0.94, 0], [r, h * 0.08], [r, h * 0.92], [r * 0.94, h], [0, h]], n), ...c);
// Pusta rura wzdłuż +y: ścianka zewnętrzna, wewnętrzna i pierścień na końcu.
const pusta = (r, w, h, c, n = 28) => paint(turned([[r, 0], [r, h - 0.002], [r - 0.0015, h], [w, h], [w, 0.004], [0, 0.004]], n), ...c);

// ---------- króciec ----------
const K = 1.35, R = 0.018 * K, H = 0.05 * K; // większy niż prawdziwy, żeby dziury po śrubach było widać z odległości ręki
export function otwory(n) { const d = 0.036 * K; return n === 2 ? [[0, -d], [0, d]] : [90, 210, 330].map((a) => [d * 1.06 * cos((a * PI) / 180), d * 1.06 * sin((a * PI) / 180)]); }
// Punkty, do których wracają śruby, węże i wtyczka: [położenie, kierunek] w osiach części (y od silnika).
export function punkty(c) {
  const a = c.kolano ? 1.05 : 0, d = [sin(a), cos(a), 0], p0 = [0, 0.03 * K, 0], w = p0.map((v, i) => v + d[i] * (H - 0.008));
  return { sruby: otwory(c.sruby).map(([x, z]) => [[x, 0.008 * K, z], [0, 1, 0]]), wylot: [w, d], czujnik: [[-0.004, 0.024 * K, -R - 0.012], [0, 0.25, -1]], rurka: [[-R - 0.028, 0.027 * K, 0.006], [-1, 0.35, 0.1]] };
}
export function krociec(c, { pekniety = false } = {}) {
  const m = c.metal ? C.alu : mat('plastik', '#26282b'), g = 0.008 * K, l = [], O = otwory(c.sruby), rk = 0.0125 * K, S = new THREE.Shape(), pkt = [];
  for (let i = 0; i < 90; i++) { const t = (i / 90) * 2 * PI, dir = [cos(t), sin(t)]; let best = R * 1.32; for (const [x, z] of O) best = Math.max(best, x * dir[0] + z * dir[1] + rk); pkt.push([t, best]); } // obrys kołnierza: wspólna otoczka uch na śruby i rury, liczona z funkcji podparcia
  const h = pkt.map(([, v]) => v), dt = (2 * PI) / 90, obrys = pkt.map(([t, v], i) => { const dh = (h[(i + 1) % 90] - h[(i + 89) % 90]) / (2 * dt); return [v * cos(t) - dh * sin(t), v * sin(t) + dh * cos(t)]; }); obrys.forEach(([x, z], i) => (i ? S.lineTo(x, z) : S.moveTo(x, z))); S.closePath();
  for (const [x, z] of O) { const q = new THREE.Path(); q.absarc(x, z, 0.0052 * K, 0, 2 * PI, true); S.holes.push(q); }
  l.push(paint(new THREE.ExtrudeGeometry(S, { depth: g, bevelEnabled: true, bevelThickness: 0.001, bevelSize: 0.001, bevelSegments: 1, curveSegments: 16 }).rotateX(PI / 2).translate(0, g, 0), ...m));
  for (const [x, z] of O) l.push(paint(turned([[0.0053 * K, 0], [0.0082 * K, 0], [0.0082 * K, 0.002], [0.0053 * K, 0.002]], 20).translate(x, g, z), ...m));
  const P = punkty(c), [w, d] = P.wylot; l.push(paint(turned([[R * 1.28, 0], [R * 1.12, 0.006], [R, 0.016], [R, 0.03 * K]], 28).translate(0, g * 0.8, 0), ...m));
  if (c.kolano) { l.push(paint(new THREE.SphereGeometry(R, 28, 18).translate(0, 0.03 * K, 0), ...m)); l.push(obroc(pusta(R, R * 0.76, H - 0.008, m), d, [0, 0.03 * K, 0])); } else l.push(pusta(R, R * 0.76, H - 0.008, m).translate(0, 0.03 * K, 0));
  l.push(obroc(paint(turned([[R, 0], [R * 1.1, 0.002], [R * 1.1, 0.0045], [R, 0.0065]], 28), ...m), d, w.map((v, i) => v - d[i] * 0.009))); // zgrubienie, które trzyma wąż
  if (c.czujnik) { const [p, q] = P.czujnik, n = V(q).normalize().toArray(); l.push(obroc(szesc(0.0135 * K, 0.017, C.mosiadz), n, p.map((v, i) => v - n[i] * 0.013)), obroc(pusta(0.0088 * K, 0.006 * K, 0.008, C.mosiadz, 18), n, p.map((v, i) => v + n[i] * 0.004))); }
  if (c.rurka) { const [p, q] = P.rurka, n = V(q).normalize().toArray(); l.push(obroc(pusta(0.0062 * K, 0.004 * K, 0.042, m, 16), n, p.map((v, i) => v - n[i] * 0.026)), obroc(paint(turned([[0.0062 * K, 0], [0.0076 * K, 0.002], [0.0062 * K, 0.005]], 16), ...m), n, p.map((v, i) => v + n[i] * 0.01))); }
  if (pekniety) for (const [a, y, s] of [[-1.9, 0.03, 0.35], [-1.6, 0.042, -0.3], [-1.75, 0.054, 0.4]]) l.push(paint(new THREE.BoxGeometry(0.003, 0.02, 0.003).rotateZ(s).translate(0, 0, 0).applyMatrix4(new THREE.Matrix4().makeRotationY(-a - PI / 2)).translate(cos(a) * R * 1.0, y, sin(a) * R * 1.0), ...mat('plastik', '#050505')));
  return zlacz(l);
}

// ---------- rupiecie z pudeł ----------
const kula = (r, x, y, z, c, s = [1, 1, 1]) => paint(new THREE.SphereGeometry(r, 20, 14).scale(...s).translate(x, y, z), ...c);
export const RUPIEC = {
  swieca: () => [wal(0.007, 0.022, C.stal).translate(0, -0.045, 0), szesc(0.0125, 0.012, C.stal).translate(0, -0.024, 0), paint(turned([[0.01, 0], [0.0085, 0.02], [0.007, 0.045], [0, 0.046]], 20), ...C.bialy).translate(0, -0.012, 0), wal(0.0035, 0.012, C.mosiadz).translate(0, 0.034, 0), rura([[0.005, -0.045, 0], [0.005, -0.052, 0], [-0.001, -0.052, 0]], 0.0012, C.stal, 0.002)],
  filtr: () => [paint(turned([[0, -0.05], [0.036, -0.05], [0.04, -0.046], [0.04, 0.036], [0.03, 0.05], [0, 0.05]], 32), ...mat('lakier', '#c9571b')), ...Array.from({ length: 12 }, (_, i) => klocek(0.004, 0.02, 0.012, 0.0385, 0.03, 0, mat('lakier', '#a84513'), 0.001, 1).rotateY((i * PI) / 6))],
  tarcza: () => [paint(turned([[0.033, -0.006], [0.085, -0.006], [0.085, 0.006], [0.05, 0.006], [0.046, 0.026], [0.03, 0.026], [0.03, 0.02], [0.033, -0.006]], 40), ...C.rdza), paint(turned([[0.052, 0.0062], [0.084, 0.0062]], 40), ...C.stal)],
  klocek: () => [klocek(0.1, 0.045, 0.008, 0, 0, 0, C.zeliwo), klocek(0.088, 0.038, 0.01, 0, 0, 0.009, mat('beton', '#3c3835'))],
  zarowka: () => [kula(0.016, 0, 0.018, 0, mat('lakier', '#e8dfc4'), [1, 1.25, 1]), wal(0.0095, 0.02, C.stal).translate(0, -0.014, 0), wal(0.004, 0.004, C.mosiadz).translate(0, -0.018, 0)],
  pasek: () => [paint(new THREE.TorusGeometry(0.07, 0.006, 8, 48).scale(1, 0.62, 1.4), ...C.guma)],
  lusterko: () => [klocek(0.15, 0.085, 0.03, 0, 0, 0, C.czarny, 0.012, 3), klocek(0.13, 0.068, 0.004, 0, 0, 0.0155, mat('stal', '#dfe8ee'), 0.002, 1), klocek(0.03, 0.03, 0.05, 0.075, -0.02, -0.02, C.czarny)],
  piesek: () => { const f = mat('plotno', '#9a6a3c'), j = mat('plotno', '#e3cfa8'); return [kula(0.04, 0, -0.025, 0, f, [0.8, 0.75, 1.25]), kula(0.028, 0, 0.022, 0.045, f), kula(0.014, 0, 0.014, 0.072, j), kula(0.005, 0, 0.02, 0.085, C.czarny), ...[-1, 1].flatMap((s) => [kula(0.012, s * 0.026, 0.02, 0.04, mat('plotno', '#6d4522'), [0.5, 1.5, 1]), kula(0.0035, s * 0.011, 0.031, 0.069, C.czarny), kula(0.013, s * 0.018, -0.05, 0.042, j, [0.8, 0.6, 1.5]), kula(0.014, s * 0.022, -0.048, -0.03, f, [0.8, 0.7, 1.4])]), rura([[0, -0.01, -0.045], [0, 0.015, -0.062], [0, 0.03, -0.06]], 0.006, f, 0.01)]; },
  kaseta: () => [klocek(0.1, 0.063, 0.011, 0, 0, 0, mat('plastik', '#24262a')), klocek(0.088, 0.04, 0.0014, 0, 0.007, 0.006, mat('papier', '#e8d8a4'), 0.0004, 1), ...[-1, 1].map((s) => krazek(0.0105, 0.001, s * 0.021, 0.004, 0.0068, C.bialy)), klocek(0.03, 0.012, 0.0006, 0, 0.004, 0.007, C.czarny, 0.0002, 1)],
  termos: () => [paint(turned([[0, -0.1], [0.036, -0.1], [0.038, -0.095], [0.038, 0.06], [0.03, 0.075], [0, 0.075]], 32), ...mat('lakier', '#2f5a49')), paint(turned([[0.031, 0.07], [0.033, 0.074], [0.03, 0.11], [0, 0.112]], 28), ...C.alu), rura([[0.037, -0.045, 0], [0.066, -0.035, 0], [0.066, 0.03, 0], [0.037, 0.04, 0]], 0.005, C.czarny, 0.014)],
  galka: () => [kula(0.026, 0, 0.03, 0, mat('lakier', '#5a1f7a')), wal(0.005, 0.07, C.stal).translate(0, -0.06, 0), kula(0.007, 0, 0.041, 0.017, mat('lakier', '#e6b7c9'), [1.6, 1, 0.6])],
  klakson: () => [paint(turned([[0.012, -0.03], [0.02, -0.01], [0.03, 0.012], [0.055, 0.03], [0.053, 0.032], [0.027, 0.014], [0, -0.02]], 32), ...C.czerwony).rotateX(PI / 2), krazek(0.028, 0.03, 0, 0, -0.06, C.czarny), klocek(0.012, 0.05, 0.004, 0, 0.045, -0.04, C.ocynk)],
  choinka: () => { const l = [[0, 0.062], [0.02, 0.034], [0.012, 0.034], [0.03, 0.006], [0.02, 0.006], [0.04, -0.028], [0.008, -0.028], [0.008, -0.05]], S = new THREE.Shape(); [...l, ...[...l].reverse().map(([x, y]) => [-x, y])].forEach(([x, y], i) => (i ? S.lineTo(x, y) : S.moveTo(x, y))); return [paint(new THREE.ExtrudeGeometry(S, { depth: 0.002, bevelEnabled: false }), ...mat('papier', '#1f8a4c')), rura([[0, 0.06, 0.001], [0.012, 0.09, 0.001], [-0.012, 0.09, 0.001], [0, 0.06, 0.001]], 0.0008, C.bialy, 0.006)]; },
  korek: () => [paint(turned([[0, -0.012], [0.03, -0.012], [0.034, -0.008], [0.034, 0.008], [0.03, 0.012], [0, 0.012]], 12), ...C.czarny), klocek(0.05, 0.012, 0.01, 0, 0.016, 0, C.czarny)],
};
export const rupiec = (typ) => zlacz(RUPIEC[typ]());

// ---------- komora silnika (osie auta: x przód, y góra, z w prawo) ----------
export const KROCIEC = { p: [1.5, 0.685, -0.1], obrot: 0 }, FILTR = [1.4, 0.795, -0.015], GDZIE_FILTR = [0.86, 0.985, 0.36], CHLODNICA = [1.8, 0.705, -0.2], CHWYT = [[1.5, 0.735, 0.33], [1.62, 0.735, 0.31]];
const naSilniku = (p) => p.map((v, i) => v + KROCIEC.p[i]);
export function tlo(lakier = '#7d1519') {
  const b = mat('lakier', lakier), l = [], k = (...a) => l.push(klocek(...a)); // blachy komory są w kolorze nadwozia
  k(0.02, 0.5, 1.2, 1.035, 0.6, 0, b, 0.004, 1); k(0.02, 0.44, 1.2, 1.885, 0.55, 0, b, 0.004, 1); k(0.88, 0.02, 1.2, 1.46, 0.33, 0, C.olej, 0.004, 1); for (const s of [-1, 1]) { k(0.88, 0.46, 0.02, 1.46, 0.59, s * 0.6, b, 0.004, 1); k(0.62, 0.3, 0.12, 1.44, 0.48, s * 0.54, b, 0.03, 3); }
  k(0.5, 0.26, 0.24, 1.33, 0.5, 0, C.zeliwo, 0.012); k(0.52, 0.05, 0.27, 1.34, 0.642, 0, C.alu, 0.008); k(0.47, 0.05, 0.13, 1.31, 0.692, 0.04, C.alu, 0.02, 3); for (let i = 0; i < 5; i++) k(0.44, 0.006, 0.008, 1.31, 0.72, -0.005 + i * 0.022, C.alu, 0.002, 1);
  for (let i = 0; i < 4; i++) l.push(szesc(0.009, 0.008, C.stal).translate(1.13 + i * 0.12, 0.716, i % 2 ? 0.1 : -0.02)); k(0.075, 0.03, 0.085, KROCIEC.p[0], 0.67, KROCIEC.p[2], C.alu, 0.006); // półka głowicy pod króćcem
  l.push(paint(turned([[0, 0], [0.034, 0], [0.034, 0.05], [0.03, 0.06], [0, 0.064]], 24).translate(1.13, 0.66, -0.19), ...C.czarny)); for (let i = 0; i < 4; i++) { const a = i * 1.3 + 0.6, x = 1.15 + i * 0.085, p = [1.13 + cos(a) * 0.02, 0.72, -0.19 + sin(a) * 0.02]; l.push(rura([p, [p[0], 0.752, p[2]], [x, 0.742, -0.185], [x, 0.7, -0.142], [x, 0.672, -0.132]], 0.0045, i === 3 ? C.niebieski : C.czarny, 0.03)); } // aparat zapłonowy i przewody świec
  l.push(paint(turned([[0, 0], [0.12, 0], [0.13, 0.012], [0.13, 0.03], [0.09, 0.062], [0, 0.066]], 32).rotateZ(-PI / 2).translate(1.05, 0.71, -0.42), ...C.czarny), rura([[1.11, 0.71, -0.42], [1.26, 0.7, -0.42]], 0.02, C.alu)); k(0.1, 0.05, 0.06, 1.24, 0.75, -0.42, C.bialy, 0.012, 3); // serwo i zbiorniczek płynu hamulcowego
  k(0.17, 0.16, 0.24, 1.17, 0.64, 0.42, C.czarny, 0.008); k(0.172, 0.025, 0.242, 1.17, 0.708, 0.42, mat('plastik', '#d8d3c4'), 0.006); k(0.09, 0.004, 0.13, 1.16, 0.722, 0.42, mat('papier', '#c9a21a'), 0.001, 1); // akumulator
  k(0.04, 0.32, 0.62, 1.82, 0.57, 0, C.czarny, 0.006); for (let i = 0; i < 26; i++) k(0.006, 0.28, 0.004, 1.798, 0.57, -0.29 + i * 0.0232, C.alu, 0.001, 1); k(0.05, 0.04, 0.64, 1.82, 0.735, 0, C.czarny, 0.012, 3); l.push(obroc(pusta(0.024, 0.018, 0.05, C.czarny), [-1, 0.15, 0], [1.8, CHLODNICA[1] - 0.004, CHLODNICA[2]]), obroc(pusta(0.024, 0.018, 0.05, C.czarny), [-1, 0.15, 0], [1.8, 0.705, 0.24])); // chłodnica
  l.push(paint(new THREE.TorusGeometry(0.17, 0.008, 8, 40).rotateY(PI / 2).translate(1.74, 0.56, 0), ...C.czarny), krazek(0.03, 0.03, 1.72, 0.56, 0, C.stal, 'x')); for (let i = 0; i < 6; i++) l.push(klocek(0.012, 0.13, 0.055, 0, 0.09, 0, C.bialy, 0.004, 1).applyMatrix4(new THREE.Matrix4().makeRotationY(0.4)).rotateX((i * PI) / 3).translate(1.735, 0.56, 0)); // wentylator
  l.push(wal(0.055, 0.12, C.alu, 28).rotateZ(PI / 2).translate(1.66, 0.55, 0.24), krazek(0.045, 0.014, 1.665, 0.55, 0.24, C.stal, 'x', 28)); l.push(paint(new THREE.TorusGeometry(0.1, 0.006, 8, 40).scale(1.3, 0.9, 1).rotateY(PI / 2).translate(1.66, 0.52, 0.1), ...C.guma)); // alternator i pasek
  l.push(paint(turned([[0, 0], [0.055, 0], [0.06, 0.01], [0.06, 0.11], [0.03, 0.14], [0.022, 0.15]], 24).scale(1, 1, 1.1).translate(1.68, 0.6, 0.45), ...C.bialy)); k(0.12, 0.1, 0.13, 1.69, 0.62, -0.44, mat('plastik', '#dfe5da'), 0.02, 3); k(0.121, 0.045, 0.131, 1.69, 0.592, -0.44, C.zielony, 0.018, 3); l.push(rura([[1.63, 0.64, -0.42], [1.58, 0.69, -0.36], [1.78, 0.75, -0.3], [1.8, 0.75, -0.26]], 0.007, C.guma, 0.03)); // spryskiwacz i zbiorniczek płynu chłodzącego
  l.push(rura([[1.19, 0.735, 0.35], [1.2, 0.78, 0.3], [1.08, 0.79, 0.2], [1.05, 0.7, 0.1]], 0.008, C.czerwony, 0.04), rura([[1.17, 0.735, 0.5], [1.12, 0.77, 0.5], [1.05, 0.7, 0.46]], 0.008, C.czarny, 0.03), rura([[1.05, 0.76, -0.2], [1.2, 0.79, -0.3], [1.42, 0.7, -0.35], [1.75, 0.66, -0.3]], 0.01, C.czarny, 0.08)); k(0.05, 0.05, 0.07, 1.065, 0.74, -0.24, C.czarny); // kable
  return zlacz(l);
}
// Rzeczy, które da się wskazać. p: gdzie jest kółko, mylka: chwycenie zawsze jest błędem; geometria w osiach rzeczy, `os` = oś odkręcania.
export function rzeczy(c) {
  const P = punkty(c), [w, d] = P.wylot, W = naSilniku(w), poza = (q, n = [0, 1, 0]) => ({ p: q, os: n }), R0 = { };
  const korek = (r, h, barwa) => zlacz([paint(turned([[0, 0], [r * 0.94, 0], [r, h * 0.12], [r, h * 0.8], [r * 0.88, h], [0, h]], 14), ...barwa), klocek(r * 1.3, h * 0.35, r * 0.3, 0, h * 1.05, 0, barwa)]);
  R0.motylek = { ...poza([FILTR[0], FILTR[1] + 0.052, FILTR[2]]), g: zlacz([szesc(0.011, 0.014, C.ocynk), ...[-1, 1].map((s) => klocek(0.026, 0.016, 0.005, s * 0.02, 0.012, 0, C.ocynk, 0.002, 2))]) };
  R0.filtr = { ...poza([...FILTR]), g: zlacz([paint(turned([[0, -0.03], [0.145, -0.03], [0.155, -0.024], [0.155, 0.018], [0.162, 0.02], [0.162, 0.028], [0.15, 0.036], [0.05, 0.046], [0.045, 0.05], [0, 0.05]], 48), ...mat('lakier', '#23262a')), paint(turned([[0.05, 0.0465], [0.135, 0.0382]], 48), ...mat('papier', '#d8932a')), rura([[0.02, 0, 0.13], [0.05, 0, 0.26], [0.1, -0.005, 0.34]], 0.034, mat('lakier', '#23262a'), 0.1, 16), wal(0.005, 0.02, C.stal).translate(0, 0.048, 0)]) };
  R0.krociec = { ...poza([...KROCIEC.p]), g: krociec(c, { pekniety: true }), nowa: krociec(c) };
  P.sruby.forEach(([q], i) => { R0[`sruba${i}`] = { ...poza(naSilniku(q)), g: zlacz([szesc(0.0105, 0.009, C.stal), wal(0.013, 0.002, C.ocynk), wal(0.0055, 0.026, C.stal).translate(0, -0.026, 0)]) }; });
  R0.obejma = { ...poza(W, d), g: zlacz([obroc(paint(new THREE.TorusGeometry(0.0335, 0.0042, 6, 36).rotateX(PI / 2).scale(1, 2, 1), ...C.ocynk), d), obroc(klocek(0.016, 0.016, 0.022, 0, 0, -0.04, C.ocynk), d), obroc(szesc(0.006, 0.012, C.stal).rotateZ(PI / 2).translate(0.018, 0, -0.04), d)]) };
  R0.waz = { ...poza(W.map((v, i) => v + d[i] * 0.05)), trasa: [W.map((v, i) => v - d[i] * 0.014), W.map((v, i) => v + d[i] * 0.05), [1.68, 0.785, -0.17], [1.75, 0.725, CHLODNICA[2]], [CHLODNICA[0] - 0.03, CHLODNICA[1], CHLODNICA[2]]], zdjety: [[1.6, 0.86, -0.27], [1.61, 0.85, -0.26], [1.66, 0.81, -0.25], [1.75, 0.74, CHLODNICA[2]], [CHLODNICA[0] - 0.03, CHLODNICA[1], CHLODNICA[2]]] };
  if (c.czujnik) { const [q, n] = P.czujnik, p = naSilniku(q).map((v, i) => v + n[i] * 0.014); R0.wtyczka = { ...poza(p, n), g: obroc(zlacz([klocek(0.024, 0.026, 0.02, 0, 0.006, 0, C.niebieski, 0.003), klocek(0.01, 0.016, 0.004, 0, 0.004, 0.012, C.niebieski, 0.001, 1), rura([[0, 0.016, 0], [0, 0.05, 0], [-0.05, 0.09, 0.03], [-0.13, 0.08, 0.05]], 0.004, C.czarny, 0.03)]), n) }; }
  if (c.rurka) { const [q, n] = P.rurka, p = naSilniku(q); R0.wezyk = { ...poza(p.map((v, i) => v + n[i] * 0.03), n), g: zlacz([rura([[0, 0, 0].map((v, i) => v - n[i] * 0.03), n.map((v) => v * 0.02), [-0.09, 0.03, -0.04], [-0.17, -0.04, -0.1]], 0.0115, C.guma, 0.03, 12)]) }; }
  R0.zbiornik = { ...poza([1.69, 0.668, -0.44]), g: korek(0.022, 0.02, C.czarny) };
  // Zmyłki: każda ma w kwestie.js własny komentarz właściciela.
  Object.assign(R0, { olej: { ...poza([1.14, 0.717, 0.04]), g: korek(0.026, 0.018, C.czarny), mylka: 1 }, bagnet: { ...poza([1.27, 0.735, -0.19]), g: zlacz([paint(new THREE.TorusGeometry(0.014, 0.0028, 6, 20), ...C.zolty).translate(0, 0.018, 0), wal(0.004, 0.07, C.stal).translate(0, -0.065, 0)]), mylka: 1 }, spryskiwacz: { ...poza([1.68, 0.75, 0.45]), g: korek(0.027, 0.018, C.niebieski), mylka: 1 }, hamulce: { ...poza([1.24, 0.775, -0.42]), g: korek(0.024, 0.018, C.zolty), mylka: 1 }, chlodnica: { ...poza([1.82, 0.755, 0.05]), g: korek(0.026, 0.016, C.stal), mylka: 1 }, akumulator: { ...poza([1.19, 0.72, 0.35]), g: zlacz([wal(0.011, 0.018, C.stal), klocek(0.034, 0.014, 0.026, 0.008, 0.008, 0, C.czerwony)]), mylka: 1 }, swieca: { ...poza([1.32, 0.742, -0.185]), g: zlacz([wal(0.008, 0.012, C.czarny).translate(0, -0.006, 0)]), mylka: 1 }, obejma2: { ...poza([CHLODNICA[0] - 0.032, CHLODNICA[1] + 0.002, CHLODNICA[2]], [-1, 0.1, 0]), g: zlacz([paint(new THREE.TorusGeometry(0.0335, 0.0042, 6, 36).scale(1, 1, 2).rotateY(PI / 2), ...C.ocynk), klocek(0.016, 0.022, 0.016, 0, 0.04, 0, C.ocynk)]), mylka: 1 } });
  return R0;
}
// Wąż po łamanej z czterech punktów; k = 0 na miejscu, 1 zdjęty.
export function waz(trasa, zdjety, k, r = 0.0305) { const p = trasa.map((q, i) => new THREE.Vector3(...q.map((v, j) => v + (zdjety[i][j] - v) * k))); return paint(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p, false, 'centripetal'), 26, r, 16, false), ...C.guma); }
export const wazRyska = () => zlacz([paint(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[1.36, 0.67, 0.14], [1.42, 0.735, 0.27], [1.56, 0.745, 0.33], [1.7, 0.735, 0.29], [1.77, 0.708, 0.24]].map(V)), 30, 0.028, 16, false), ...C.guma), paint(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[1.52, 0.7435, 0.325], [1.56, 0.7455, 0.33], [1.6, 0.7445, 0.327]].map(V)), 8, 0.0315, 16, false), ...mat('plastik', '#c9c5b4'))]);
// Grzechotka z nasadką: czubek w (0, 0, 0), trzonek w bok.
export const klucz = () => zlacz([wal(0.012, 0.045, C.stal), wal(0.019, 0.022, C.alu).translate(0, 0.04, 0), klocek(0.2, 0.014, 0.018, 0.11, 0.052, 0, C.alu, 0.005, 2), klocek(0.09, 0.022, 0.026, 0.2, 0.052, 0, C.czerwony, 0.009, 3)]);
export const siatka = (g, nazwa) => { const m = new THREE.Mesh(g, propMaterial); m.name = nazwa; m.castShadow = m.receiveShadow = true; return m; };
export { softBox, walec };
