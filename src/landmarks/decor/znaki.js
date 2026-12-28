// Rysunek rzeczy z ../znaki.js: falująca ławka, drogowskazy, tablice U-21 i kamery miejskie na latarniach.
import * as THREE from 'three';
import { Carver } from './rzezbiarz.js';
import { MeshBuilder } from '../../world/geometry.js';
import { mat, matColor } from '../../world/przedmioty.js';
import { FALA, osLawki, CELE, DROGOWSKAZY, SLUP, INFO, TABLICE, KAMERY } from '../znaki.js';

const los = (n) => { const s = Math.sin(n * 12.9898) * 43758.5453; return s - Math.floor(s); };
const DESKI = [[0.36, 0.23, 0.125], [0.31, 0.19, 0.10], [0.40, 0.27, 0.155], [0.34, 0.235, 0.15]], CEGLA = [0.47, 0.465, 0.45];

// Pas o przekroju prostokąta wzdłuż osi ławki: od v0 do v1 w bok, od y0 do y1.
function pas(q, os, w0, w1, y0, y1, barwa) {
  const P = (k, w, y) => { const [u, v, a, b] = os[k], [x, z] = FALA.w(u + a * w, v + b * w); return [x, y, z]; }, N = (k, m) => { const [, , a, b] = os[k], [x, z] = FALA.w(a * m, b * m); return [x - FALA.x, 0, z - FALA.z]; };
  const sciana = (p, n) => { const i = q.count; for (let k = 0; k < os.length; k++) for (const s of [0, 1]) q.vert(...p(k, s), ...n(k), barwa(k, s), 0, 0, -1, 0.31); for (let k = 0; k < os.length - 1; k++) { const a = i + 2 * k; q.tri(a, a + 1, a + 2); q.tri(a + 2, a + 1, a + 3); } };
  sciana((k, s) => P(k, w1, s ? y1 : y0), (k) => N(k, 1)); sciana((k, s) => P(k, w0, s ? y0 : y1), (k) => N(k, -1)); sciana((k, s) => P(k, s ? w0 : w1, y1), () => [0, 1, 0]);
  for (const [k, s] of [[0, -1], [os.length - 1, 1]]) { const [, , a, b] = os[k], [x, z] = FALA.w(b * s, -a * s), n = [x - FALA.x, 0, z - FALA.z], i = q.count; for (const [w, y] of [[w0, y0], [w1, y0], [w1, y1], [w0, y1]]) q.vert(...P(k, w, y), ...n, barwa(k, y > (y0 + y1) / 2 ? 1 : 0), 0, 0, -1, 0.31); if (s > 0) { q.tri(i, i + 2, i + 1); q.tri(i, i + 3, i + 2); } else { q.tri(i, i + 1, i + 2); q.tri(i, i + 2, i + 3); } }
}
function lawka(c, dokladnie) {
  const q = c.mb, os = osLawki(0.34); pas(q, os, -0.19, 0.19, 0, FALA.h - 0.05, (k, s) => matColor('beton', ...CEGLA.map((v) => v * (s ? 0.96 : 0.62) * (0.92 + 0.16 * los(k)))));
  if (!dokladnie) { pas(q, os, -FALA.W, FALA.W, FALA.h - 0.05, FALA.h, (k) => matColor('drewno', ...DESKI[k % 4])); return; }
  // Deski w poprzek: 8,6 cm z odstępem 1 cm, każda ma własną barwę i drobną różnicę długości.
  const deski = osLawki(0.096), h = FALA.h; deski.forEach(([u, v, a, b], k) => {
    const [x, z] = FALA.w(u, v), o = new Carver({ x, z, angle: FALA.angle + (Math.atan2(b, a) * 180) / Math.PI }); o.mb = q; const t = 0.80 + 0.34 * los(k * 3.1), W = FALA.W + 0.004 * (los(k) - 0.5); o.box(-W, W, -0.043, 0.043, h - 0.045, h, mat('drewno', ...DESKI[Math.floor(los(k * 1.7) * 4)].map((e) => e * t)), { bottom: false });
  });
  const L = new Carver(); L.mb = q; for (const s of [-0.13, 0.13]) for (let k = 1; k < os.length; k++) { const p = (i) => { const [u, v, a, b] = os[i], [x, z] = FALA.w(u + a * s, v + b * s); return [x, h - 0.052, z]; }; L.bar(p(k - 1), p(k), 0.03, mat('stal', 0.3)); } // stalowe legary pod deskami
}

// ---------- drogowskazy ----------
const WIERSZ = 56, SZER = 512, NAZWY = Object.keys(CELE), TAB = { L: 0.86, h: 0.135 };
const celu = (id, x, z) => { const [n, X, Z] = CELE[id], d = Math.hypot(X - x, Z - z), m = d < 950 ? `${Math.max(50, Math.round(d / 50) * 50)} m` : `${(d / 1000).toFixed(1).replace('.', ',')} km`; return { n, m, a: Math.atan2(Z - z, X - x) }; };
let atlas = null;
function nadruk(lista) {
  if (atlas) return atlas; const cv = document.createElement('canvas'); cv.width = 2 * SZER; cv.height = 1024; const g = cv.getContext('2d'); g.fillStyle = '#1b2f63'; g.fillRect(0, 0, cv.width, cv.height); g.textBaseline = 'middle';
  lista.forEach(({ n, m }, i) => { for (const s of [0, 1]) { // lewa kolumna: strzałka w prawo, prawa kolumna: ta sama tabliczka od tyłu, ze strzałką w lewo
    const x = s * SZER, y = i * WIERSZ, k = y + WIERSZ / 2; g.fillStyle = '#1b2f63'; g.fillRect(x, y, SZER, WIERSZ); g.strokeStyle = '#e8ebf0'; g.lineWidth = 2; g.strokeRect(x + 4, y + 4, SZER - 8, WIERSZ - 8); g.fillStyle = '#f2f4f7'; g.strokeStyle = '#f2f4f7'; g.lineWidth = 6; g.lineCap = 'round'; g.lineJoin = 'round';
    const X = s ? x + 44 : x + SZER - 44, d = s ? -1 : 1; g.beginPath(); g.moveTo(X - 20 * d, k); g.lineTo(X + 18 * d, k); g.moveTo(X + 4 * d, k - 13); g.lineTo(X + 18 * d, k); g.lineTo(X + 4 * d, k + 13); g.stroke();
    g.font = '600 27px "Helvetica Neue", Arial, sans-serif'; g.textAlign = 'left'; const od = s ? x + 84 : x + 20; g.fillText(n, od, k + 2, 300); g.font = '500 21px "Helvetica Neue", Arial, sans-serif'; g.textAlign = 'right'; g.fillText(m, s ? x + SZER - 18 : x + SZER - 84, k + 2); } });
  const map = new THREE.CanvasTexture(cv); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8; return (atlas = new THREE.MeshLambertMaterial({ map }));
}
function drogowskazy(propMaterial) {
  const lista = [], out = [], S = mat('ocynk', 0.42, 0.44, 0.45), G = mat('lakier', 0.055, 0.075, 0.15);
  for (const [x, z, cele] of DROGOWSKAZY) { // każdy słupek osobno, żeby daleki znikał
    const c = new Carver(), p = [], n = [], t = [], I = [], o = new Carver({ x, z }); o.mb = c.mb; o.lathe(0, 0, [[0.10, 0], [0.10, 0.012], [SLUP.r + 0.012, 0.02], [SLUP.r, 0.05], [SLUP.r, SLUP.h - 0.03], [SLUP.r + 0.006, SLUP.h - 0.03], [SLUP.r + 0.006, SLUP.h - 0.008], [0.02, SLUP.h], [0, SLUP.h]], 16, S);
    cele.forEach((id, k) => {
      const q = celu(id, x, z), y = SLUP.h - 0.17 - k * 0.165, i = lista.push(q) - 1, A = new Carver({ x, z, angle: (q.a * 180) / Math.PI }); A.mb = c.mb;
      A.box(0.05, 0.05 + TAB.L, -0.011, 0.011, y - TAB.h / 2, y + TAB.h / 2, G, { bottom: true }); A.lathe(0, 0, [[SLUP.r + 0.001, y - 0.045], [SLUP.r + 0.010, y - 0.043], [SLUP.r + 0.010, y + 0.043], [SLUP.r + 0.001, y + 0.045]], 14, S); A.box(SLUP.r, 0.075, -0.02, 0.02, y - 0.035, y + 0.035, S, { bottom: true });
      for (const s of [1, -1]) { // s = 1: strona, z której strzałka celuje w prawo (kierunek +u leży po prawej patrzącego)
        const v = 0.0125 * s, ca = Math.cos(q.a), sa = Math.sin(q.a), f = p.length / 3, kol = s > 0 ? 0 : 1, V0 = 1 - ((i + 1) * WIERSZ) / 1024, V1 = 1 - (i * WIERSZ) / 1024;
        for (const [a, b] of [[0, 0], [1, 0], [1, 1], [0, 1]]) { const u = 0.05 + TAB.L * (s > 0 ? a : 1 - a); p.push(x + u * ca - v * sa, y + (b - 0.5) * TAB.h, z + u * sa + v * ca); n.push(-sa * s, 0, ca * s); t.push((kol + a) / 2, b ? V1 : V0); } I.push(f, f + 1, f + 2, f, f + 2, f + 3);
      }
    });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(t, 2)); g.setIndex(I); g.computeBoundingSphere();
    const napisy = new THREE.Mesh(g, propMaterial); napisy.receiveShadow = true; out.push([c.mesh(propMaterial), 'drogowskaz', 170], [napisy, 'drogowskaz napisy', 120]);
  }
  if (typeof document !== 'undefined') { const m = nadruk(lista); for (const q of out) if (q[1] === 'drogowskaz napisy') q[0].material = m; }
  return out;
}

// ---------- tablica informacyjna ogrodu na Złotej: plan rabat i kilka zdań, po obu stronach to samo ----------
function plansza() {
  const cv = document.createElement('canvas'); cv.width = 512; cv.height = 700; const g = cv.getContext('2d'), T = (t, x, y, f, k = '#f3f6ee') => { g.font = f; g.fillStyle = k; g.fillText(t, x, y); }, F = '"Helvetica Neue", Arial, sans-serif';
  g.fillStyle = '#1f5a3a'; g.fillRect(0, 0, 512, 700); g.fillStyle = '#2b7049'; g.fillRect(0, 0, 512, 132); T('Ogród na Złotej', 32, 62, `700 44px ${F}`); T('ulica bez samochodów', 32, 104, `400 27px ${F}`, '#cfe3c8');
  g.fillStyle = '#dfe6d2'; g.fillRect(32, 158, 448, 210); g.fillStyle = '#c9c6b8'; g.fillRect(32, 206, 448, 34); g.fillRect(32, 294, 448, 30); g.fillStyle = '#7fa766'; for (let i = 0; i < 6; i++) { g.beginPath(); g.ellipse(74 + i * 74, 267 + (i % 2 ? -4 : 5), 31, 19, i * 0.5, 0, 7); g.fill(); } g.fillStyle = '#4d7f43'; for (let i = 0; i < 17; i++) { g.beginPath(); g.arc(48 + i * 26, 183 + (i % 3) * 4, 9, 0, 7); g.arc(52 + i * 26, 346 - (i % 2) * 5, 8, 0, 7); g.fill(); } g.fillStyle = '#b8402f'; g.beginPath(); g.arc(412, 267, 10, 0, 7); g.fill(); T('tu jesteś', 428, 274, `600 17px ${F}`, '#27312a');
  ['Trawy, szałwie i krzewy zatrzymują', 'deszczówkę i chłodzą ulicę w upały.', 'Między głazami co kilka minut', 'włącza się mgła. Nie wchodź na', 'rabaty, pod korą rosną cebulki.'].forEach((t, i) => T(t, 32, 420 + i * 34, `400 25px ${F}`)); g.strokeStyle = '#7fb08a'; g.lineWidth = 2; g.beginPath(); g.moveTo(32, 602); g.lineTo(480, 602); g.stroke(); T('Zgłoś uszkodzoną roślinę strażnikom zieleni', 32, 640, `500 20px ${F}`, '#cfe3c8'); T('albo podlej ją sam, konewka stoi za ławką.', 32, 668, `400 20px ${F}`, '#cfe3c8');
  const map = new THREE.CanvasTexture(cv); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8; return new THREE.MeshLambertMaterial({ map });
}
function tablicaInfo(propMaterial) {
  const c = new Carver({ x: INFO.x, z: INFO.z, angle: INFO.angle }), { w2: w, y0, y1 } = INFO, S = mat('ocynk', 0.40, 0.41, 0.42), G = mat('lakier', 0.045, 0.13, 0.075);
  for (const s of [-1, 1]) { c.box(s * (w + 0.025) - 0.022, s * (w + 0.025) + 0.022, -0.022, 0.022, 0, 2.02, S); c.box(s * (w + 0.025) - 0.07, s * (w + 0.025) + 0.07, -0.07, 0.07, 0, 0.012, S); } c.box(-w, w, -0.012, 0.012, y0, y1, G, { bottom: true }); c.box(-w, w, -0.018, 0.018, y1, y1 + 0.025, S, { bottom: true });
  const p = [], n = [], t = [], I = []; for (const s of [1, -1]) { const f = p.length / 3; for (const [a, b] of [[0, 0], [1, 0], [1, 1], [0, 1]]) { const [x, z] = INFO.w((a - 0.5) * 2 * (w - 0.012) * s, 0.0135 * s); p.push(x, b ? y1 - 0.012 : y0 + 0.012, z); n.push(-Math.sin(INFO.a) * s, 0, Math.cos(INFO.a) * s); t.push(a, b); } I.push(f, f + 1, f + 2, f, f + 2, f + 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(t, 2)); g.setIndex(I); g.computeBoundingSphere();
  const m = new THREE.Mesh(g, typeof document === 'undefined' ? propMaterial : plansza()); m.receiveShadow = true; return [[c.mesh(propMaterial), 'tablica informacyjna', 150], [m, 'tablica informacyjna nadruk', 90]];
}

// ---------- tablica U-21a: ukośne pasy z obu stron, gumowa podstawa ----------
function u21(c, [x, z, a]) {
  const o = new Carver({ x, z, angle: (a * 180) / Math.PI + (los(x) - 0.5) * 9 }); o.mb = c.mb; const R = mat('plastik', 0.62, 0.035, 0.03), W = mat('plastik', 0.80, 0.79, 0.76), B = mat('guma', 0.035), y0 = 0.14, y1 = 1.02, w = 0.125;
  o.box(-0.20, 0.20, -0.36, 0.36, 0, 0.055, B); o.box(-0.13, 0.13, -0.20, 0.20, 0.055, 0.10, B); o.box(-0.02, 0.02, -0.05, 0.05, 0.10, y0, B); o.box(-0.012, 0.012, -w, w, y0, y1, W, { bottom: true });
  for (const s of [-1, 1]) for (let k = -1; k < 5; k++) { const h = 0.11, b = y0 + k * 0.22, pt = [[-w, b], [w, b + 0.25], [w, b + 0.25 + h], [-w, b + h]], ok = tnij(tnij(pt, y0 + 0.005, 1), y1 - 0.005, -1); if (ok.length > 2) o.face(ok.map(([v, y]) => [s * 0.0135, y, v * s]), R, [s, 0, 0]); }
}
// Ucina wielokąt [v, y] poziomą linią: d = 1 zostawia górę, −1 dół.
function tnij(p, y, d) { const o = []; p.forEach((a, i) => { const b = p[(i + 1) % p.length], A = (a[1] - y) * d, B = (b[1] - y) * d; if (A >= 0) o.push(a); if (A * B < 0) { const t = A / (A - B); o.push([a[0] + (b[0] - a[0]) * t, y]); } }); return o; }

// ---------- kamera miejska: skrzynka, wysięgnik z zastrzałem, kopułka obrotowa i kamera stała ----------
function kamera(c, [x, z, a], i) {
  const o = new Carver({ x, z, angle: (a * 180) / Math.PI }); o.mb = c.mb; const Y = 5.35, R = 0.088, S = mat('ocynk', 0.40, 0.415, 0.42), W = mat('plastik', 0.70, 0.71, 0.70), D = mat('plastik', 0.018), L = 0.92;
  const opaska = (y) => o.lathe(0, 0, [[R - 0.004, y - 0.028], [R + 0.007, y - 0.026], [R + 0.007, y + 0.026], [R - 0.004, y + 0.028]], 14, S); opaska(Y); opaska(Y - 0.42); opaska(3.62); opaska(3.28);
  o.bar([0.05, Y, 0], [L, Y + 0.03, 0], 0.045, S); o.bar([0.07, Y - 0.42, 0], [0.55, Y - 0.005, 0], 0.028, S); // zastrzał
  o.lathe(L - 0.03, 0, [[0.028, Y - 0.12], [0.028, Y - 0.005]], 10, S);
  o.lathe(L - 0.03, 0, [[0.098, Y - 0.315], [0.108, Y - 0.30], [0.112, Y - 0.20], [0.100, Y - 0.155], [0.050, Y - 0.12], [0, Y - 0.115]], 22, W); // obudowa z daszkiem
  o.lathe(L - 0.03, 0, [[0, Y - 0.405], [0.040, Y - 0.398], [0.070, Y - 0.375], [0.088, Y - 0.340], [0.093, Y - 0.312]], 22, mat('lakier', 0.02)); // przydymiona kopułka
  if (i % 3 !== 1) { const k = 0.42, p = [0.40, Y + 0.10, 0]; o.bar([k, Y, 0], p, 0.024, S); const q = new Carver({ x: x + Math.cos(a) * k, z: z + Math.sin(a) * k, angle: (a * 180) / Math.PI + (i % 2 ? 58 : -64) }); q.mb = c.mb; q.box(-0.13, 0.16, -0.045, 0.045, Y + 0.10, Y + 0.19, W, { bottom: true }); q.box(-0.14, 0.20, -0.052, 0.052, Y + 0.19, Y + 0.198, W, { bottom: true }); q.box(0.16, 0.166, -0.036, 0.036, Y + 0.108, Y + 0.18, D); }
  o.box(R - 0.01, R + 0.17, -0.15, 0.15, 3.2, 3.7, W, { bottom: true }); o.box(R - 0.02, R + 0.19, -0.165, 0.165, 3.7, 3.715, W, { bottom: true }); o.box(R + 0.17, R + 0.174, -0.11, 0.11, 3.26, 3.64, mat('plastik', 0.60)); o.bar([R + 0.03, 3.71, 0.11], [0.075, Y - 0.45, 0.05], 0.014, D); // skrzynka i przewód
}

export function znaki({ propMaterial }) {
  const zrob = (name, at, rob) => { const c = new Carver(); c.mb = new MeshBuilder(true); rob(c); return [c.mesh(propMaterial), name, at]; };
  const blisko = zrob('ławka falująca', 45, (c) => lawka(c, true)), dalej = zrob('ławka falująca', 260, (c) => lawka(c, false)), out = [zrob('tablice U-21', 160, (c) => TABLICE.forEach((t) => u21(c, t))), ...drogowskazy(propMaterial), ...tablicaInfo(propMaterial)];
  // Kamery w grupach po sąsiedzku, żeby daleka część miasta nie była rysowana.
  const grupy = new Map(); KAMERY.forEach((k, i) => { const g = `${Math.floor(k[0] / 300)},${Math.floor(k[1] / 300)}`; (grupy.get(g) ?? grupy.set(g, []).get(g)).push([k, i]); }); for (const l of grupy.values()) out.push(zrob('kamery miejskie', 260, (c) => l.forEach(([k, i]) => kamera(c, k, i))));
  const m = blisko[0]; m.name = 'ławka falująca'; m.userData.lod = { at: 45, near: m.geometry, far: dalej[0].geometry, gone: 260 }; m.boundingSphere = m.geometry.boundingSphere;
  return [m, ...out.map(([s, name, at]) => { s.name = name; s.boundingSphere = s.geometry.boundingSphere; s.userData.lod = { at, near: s.geometry, far: null }; return s; })];
}
