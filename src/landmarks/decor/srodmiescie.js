// Maszty Pasażu Wiecha, balkony Emilii Plater 47, turkusowe witryny Śliskiej 3 i wielkie reklamy (treść i grafika zmyślone).
import * as THREE from 'three';
import { Carver } from './rzezbiarz.js';
import { Wall } from './sciana.js';
import { MASTS, RELAX } from '../srodmiescie.js';
import { fotoUv, fotoPatch, fotoOn, fotoAt, NO_FOTO, LOOK } from '../../world/grafiki.js';
import { MIEJSCA } from '../../data/grafiki.js';

const range = (n) => Array.from({ length: n }, (_, i) => i), WHITE = 0xe9ebea;
const lod = (m, name, at) => { m.name = name; m.boundingSphere = m.geometry.boundingSphere; m.userData.lod = { at, near: m.geometry, far: null }; return m; };

// Maszt: smukły pień i cztery wygięte ramiona z oprawami na końcach.
function masts(C) {
  const g = [0, 0, -2, 0.4];
  for (const [x, z, a] of MASTS) {
    C.lathe(x, z, [[0.2, 0], [0.17, 0.5], [0.13, 5.6], [0.12, 6.2]], 8, WHITE); C.box(x - 0.3, x + 0.3, z - 0.3, z + 0.3, 0, 0.06, 0x9b9d9c);
    for (const k of range(4)) {
      const t = a + Math.PI / 4 + (k * Math.PI) / 2, P = [[0.08, 6], [0.55, 7.1], [1.45, 8.1], [2.7, 8.7]].map(([r, y]) => [x + Math.cos(t) * r, y, z + Math.sin(t) * r]);
      for (const i of range(3)) C.bar(P[i], P[i + 1], 0.17 - i * 0.035, WHITE);
      const [u, y, v] = P[3], c = Math.cos(t), s = Math.sin(t), q = (l, w) => [u + c * l - s * w, y - 0.07, v + s * l + c * w]; C.bar([u - c * 0.9, y - 0.02, v - s * 0.9], [u + c * 0.2, y, v + s * 0.2], 0.13, WHITE); C.face([q(-0.8, -0.05), q(0.15, -0.05), q(0.15, 0.05), q(-0.8, 0.05)], 0xfff1d6, [0, -1, 0], [g, g, g, g]);
    }
  }
}

// Emilii Plater 47: długie pełne balkony siedmiu pięter i pionowe szklane pasy klatek schodowych.
function plater47(C) {
  const F = new Wall(C, [-219.1, -32.57], [-187.85, 54.46], 1), CREAM = 0xd8cfb9, L = F.L, n = 5, w = L / n;
  for (const i of range(n)) {
    const a = i * w, s = a + w / 2; F.quad(s - 1.25, s + 1.25, 4.3, 24.2, 0.1, 0x2a3136); for (const k of [-1.25, -0.42, 0.42, 1.2]) F.quad(s + k, s + k + 0.05, 4.3, 24.2, 0.13, 0x5a5f61); for (const f of range(13)) F.quad(s - 1.25, s + 1.25, 5.4 + f * 1.46, 5.5 + f * 1.46, 0.13, 0x5a5f61);
    F.block(s - 1.45, s - 1.25, 4.1, 24.5, 0, 0.3, CREAM); F.block(s + 1.25, s + 1.45, 4.1, 24.5, 0, 0.3, CREAM);
    for (const f of range(7)) for (const [p, q] of [[a + 0.35, s - 1.75], [s + 1.75, a + w - 0.35]]) {
      const y = 4.08 + f * 2.92, t = (i * 7 + f * 3 + (p > s ? 5 : 0)) % 11, c = t === 3 ? 0xc9b48e : t === 7 ? 0xc4c1b6 : CREAM; F.block(p, q, y - 0.08, y + 0.1, 0, 1.25, 0xb7b0a0); F.block(p, q, y + 0.1, y + 1.02, 1.15, 1.25, c); F.block(p, p + 0.1, y + 0.1, y + 1.02, 0, 1.15, c); F.block(q - 0.1, q, y + 0.1, y + 1.02, 0, 1.15, c);
      F.block((p + q) / 2 - 0.06, (p + q) / 2 + 0.06, y + 0.1, y + 2.8, 0, 1.15, 0xcdc5b2); if (t === 5) F.quad(p + 0.2, (p + q) / 2 - 0.2, y + 1.02, y + 1.75, 1.18, 0x8f7a4d); if (t === 1) { F.block(p + 0.5, p + 1.6, y + 1.02, y + 1.2, 1.1, 1.32, 0x8a4a34); F.block(p + 0.55, p + 1.55, y + 1.2, y + 1.45, 1.12, 1.3, 0x4f7a3a); }
    }
  }
  F.block(0, L, 24.3, 24.7, 0, 0.35, CREAM); F.block(0, L, 3.62, 4, 0, 1.3, 0xb7b0a0);
}

// Śliska 3: turkusowe ramy witryn w przyziemiu od ulicy, z przerwą na lokal z OSM.
function sliska3(C) {
  const F = new Wall(C, [-264.56, -37.19], [-281.19, -31.35], 1), TEAL = 0x1f8f8d, L = F.L, shop = (-271.21 + 264.56) * F.tu + (-34.86 + 37.19) * F.tv;
  F.block(0.4, L - 0.4, 2.72, 3.1, 0, 0.14, TEAL); for (const [a, b] of [[0.4, shop - 1.75], [shop + 1.75, L - 0.4]]) { if (b - a < 1.5) continue; F.quad(a, b, 0, 2.72, 0.02, 0x9fb4b0); F.block(a, b, 0, 0.42, 0, 0.1, 0x3f5a5a); const n = Math.max(1, Math.round((b - a) / 2.3)), w = (b - a) / n; for (const i of range(n)) F.window(a + w * (i + 0.5), w - 0.12, 0.45, 2.68, { frame: TEAL, glass: 0x48555a, nx: 2, ny: 1, d: 0.04, rim: 0.1 }); }
}

// Atlas reklam 2048×1024. Nazwy, hasła i grafiki są wymyślone.
const CELL = { gable: [0, 0, 480, 1016], mural: [490, 0, 256, 1016], red: [756, 0, 360, 504], relax: [1126, 0, 900, 232], strip: [1126, 244, 900, 90] };
const BOARDS = [['TŁUMACZ PRZYSIĘGŁY', '#b3322b', '#fff'], ['LOMBARD ZŁOTÓWKA', '#1f7a3a', '#ffe14d'], ['KSERO 24', '#f2c318', '#1b1b1b'], ['KEBAB U ZENKA', '#2a1613', '#ffb53c'], ['ZEGARMISTRZ', '#f2efe6', '#24304a'], ['KANTOR PELIKAN', '#123a7a', '#ffffff'], ['PIECZĄTKI SZYLDY', '#ffffff', '#c0272d'], ['BIURO PODRÓŻY MEWA', '#38a0c9', '#ffffff'], ['DENTYSTA I p.', '#e9f3f3', '#1c7d7d'], ['KRAWIEC POPRAWKI', '#6b2d5c', '#f7e6c9'], ['SIŁOWNIA KLAMRA', '#1c4f8f', '#ffd23e'], ['NAPRAWA TELEFONÓW', '#e5642b', '#ffffff']];
BOARDS.forEach((b, i) => { CELL[`b${i}`] = [756 + (i % 4) * 322, 512 + Math.floor(i / 4) * 168, 312, 160]; });
function atlas() {
  const cv = document.createElement('canvas'); cv.width = 2048; cv.height = 1024; const g = cv.getContext('2d'), rnd = (a, b) => { const s = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return s - Math.floor(s); };
  const on = (k, f) => { const [x, y, w, h] = CELL[k]; g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.translate(x, y); f(w, h); g.restore(); }, text = (t, x, y, font, c, al = 'center', max) => { g.font = font; g.fillStyle = c; g.textAlign = al; g.textBaseline = 'middle'; g.fillText(t, x, y, max); };
  const SANS = '"Helvetica Neue", Arial, sans-serif';
  on('gable', (w, h) => { // nocne rejsy po Wiśle
    const s = g.createLinearGradient(0, 0, 0, h); s.addColorStop(0, '#0d1634'); s.addColorStop(0.55, '#2b3f7c'); s.addColorStop(0.72, '#d07a4f'); s.addColorStop(0.73, '#16264c'); s.addColorStop(1, '#0a1128'); g.fillStyle = s; g.fillRect(0, 0, w, h);
    g.fillStyle = '#f4e3b0'; g.beginPath(); g.arc(w * 0.7, 330, 62, 0, 7); g.fill(); for (let i = 0; i < 90; i++) { g.fillStyle = `rgba(255,240,205,${0.3 + 0.6 * rnd(i, 1)})`; g.fillRect(rnd(i, 2) * w, rnd(i, 3) * 520, 2.5, 2.5); }
    for (let i = 0; i < 60; i++) { g.fillStyle = `rgba(244,200,130,${0.12 + 0.4 * rnd(i, 4)})`; g.fillRect(rnd(i, 5) * w, 750 + rnd(i, 6) * 150, 20 + 70 * rnd(i, 7), 3); }
    g.fillStyle = '#0a1024'; for (let i = 0; i < 12; i++) { const b = 60 + 90 * rnd(i, 8); g.fillRect(i * 42, 738 - b, 36, b); } g.fillStyle = '#f2ead8'; g.beginPath(); g.moveTo(90, 800); g.lineTo(390, 800); g.lineTo(350, 850); g.lineTo(130, 850); g.fill(); g.fillStyle = '#c8502f'; g.fillRect(150, 764, 180, 36); g.fillStyle = '#ffdf8f'; for (let i = 0; i < 6; i++) g.fillRect(162 + i * 28, 774, 16, 14);
    text('WISŁA', w / 2, 110, `900 118px ${SANS}`, '#f7efdc'); text('PO ZMROKU', w / 2, 200, `700 62px ${SANS}`, '#f0b35a'); text('rejsy do świtu', w / 2, 910, `italic 500 44px Georgia, serif`, '#f7efdc'); text('czerwiec – wrzesień  ·  Flisak i Syn', w / 2, 968, `500 24px ${SANS}`, '#c9cfe2'); });
  on('mural', (w, h) => { // żurawie nad dachami
    g.fillStyle = '#d9d2bf'; g.fillRect(0, 0, w, h); const C = ['#2f5d6b', '#d9a441', '#b4523a', '#7fa08f', '#28333f']; for (let i = 0; i < 9; i++) { g.fillStyle = C[i % 5]; g.beginPath(); const y = 420 + i * 72; g.moveTo(0, y); g.lineTo(w * rnd(i, 1), y - 90 - 60 * rnd(i, 2)); g.lineTo(w, y + 20); g.lineTo(w, y + 90); g.lineTo(0, y + 90); g.fill(); }
    for (let k = 0; k < 4; k++) { const x = 60 + (k % 2) * 110, y = 90 + k * 95; g.fillStyle = '#28333f'; g.beginPath(); g.moveTo(x - 50, y + 10); g.quadraticCurveTo(x - 10, y - 46, x + 6, y); g.quadraticCurveTo(x + 40, y - 50, x + 78, y - 22); g.quadraticCurveTo(x + 40, y - 6, x + 8, y + 24); g.quadraticCurveTo(x - 20, y + 16, x - 50, y + 10); g.fill(); g.fillStyle = '#b4523a'; g.beginPath(); g.arc(x - 44, y + 8, 6, 0, 7); g.fill(); }
    g.fillStyle = '#28333f'; for (let i = 0; i < 14; i++) for (let j = 0; j < 4; j++) if (rnd(i, j + 9) > 0.4) g.fillRect(20 + j * 60, 640 + i * 26, 16, 14); });
  on('red', (w, h) => { g.fillStyle = '#5e1016'; g.fillRect(0, 0, w, h); g.strokeStyle = '#d9a95a'; g.lineWidth = 5; g.strokeRect(16, 16, w - 32, h - 32); g.fillStyle = '#7d1a20'; for (let i = 0; i < 9; i++) { g.beginPath(); g.moveTo(w / 2, 300); g.arc(w / 2, 300, 250, Math.PI * (1 + i / 9), Math.PI * (1 + (i + 0.5) / 9)); g.fill(); } text('TEATR', w / 2, 110, `700 60px Georgia, serif`, '#f2dfb6'); text('POD SUFITEM', w / 2, 170, `700 40px Georgia, serif`, '#f2dfb6'); g.fillStyle = '#f2dfb6'; g.beginPath(); g.ellipse(w / 2, 300, 58, 74, 0, 0, 7); g.fill(); g.fillStyle = '#5e1016'; g.beginPath(); g.ellipse(w / 2 - 22, 284, 11, 7, 0.2, 0, 7); g.ellipse(w / 2 + 22, 284, 11, 7, -0.2, 0, 7); g.fill(); g.lineWidth = 7; g.strokeStyle = '#5e1016'; g.beginPath(); g.arc(w / 2, 306, 30, 0.3, 2.84); g.stroke(); text('komedia w trzech piętrach', w / 2, 420, `italic 400 25px Georgia, serif`, '#f2dfb6'); text('bilety w kasie i u dozorcy', w / 2, 456, `400 19px ${SANS}`, '#d9a95a'); });
  on('relax', (w, h) => { g.fillStyle = '#f0b820'; g.fillRect(0, 0, w, h); g.strokeStyle = '#c42a1e'; g.lineWidth = 34; g.lineCap = 'round'; g.beginPath(); g.moveTo(30, 190); g.bezierCurveTo(120, 20, 210, 20, 190, 130); g.bezierCurveTo(180, 220, 80, 210, 110, 120); g.stroke(); g.beginPath(); g.moveTo(870, 40); g.bezierCurveTo(760, 60, 830, 200, 720, 200); g.stroke(); text('LEŻAK', 470, 96, `900 130px ${SANS}`, '#c42a1e'); text('wypożyczalnia świętego spokoju', 470, 186, `600 34px ${SANS}`, '#3a1a10'); });
  on('strip', (w, h) => { g.fillStyle = '#2b2d2e'; g.fillRect(0, 0, w, h); text('SCENA  ·  KASA  ·  KAWA', w / 2, h / 2, `600 46px ${SANS}`, '#ece7db'); });
  BOARDS.forEach(([t, bg, ink], i) => on(`b${i}`, (w, h) => { g.fillStyle = bg; g.fillRect(0, 0, w, h); g.strokeStyle = ink; g.lineWidth = 4; if (i % 3 === 0) g.strokeRect(8, 8, w - 16, h - 16); const l = t.split(' '), two = l.length > 1, a = two ? l.slice(0, Math.ceil(l.length / 2)).join(' ') : t, b = two ? l.slice(Math.ceil(l.length / 2)).join(' ') : ''; text(a, w / 2, two ? h * 0.33 : h / 2, `800 46px ${SANS}`, ink, 'center', w - 34); if (two) text(b, w / 2, h * 0.7, `700 42px ${SANS}`, ink, 'center', w - 34); g.fillStyle = 'rgba(60,50,40,.10)'; for (let k = 0; k < 26; k++) g.fillRect(rnd(k, i) * w, 0, 3, h * rnd(k, i + 20)); }));
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}

// Reklamy: [komórka, koniec a ściany, koniec b, od, do (m wzdłuż), dół, góra, odsunięcie]. Ściana a → b ma zewnętrze po prawej, jak obrys w city.json.
const P98 = [-391, 276.55], ADS = [
  ['gable', [-394.73, 266.14], P98, 0.4, 10.7, 7.4, 29.2, 0.18],
  ['mural', [-299.71, -278.74], [-295.78, -275.39], 0.05, 5.05, 5, 25, 0.06],
  ['red', [-435.87, -39.53], [-443.17, -60.78], 6, 16, 22, 36, 0.18],
  ['relax', RELAX.a, [347.48, -129.72], 0.5, 13.1, 6.3, 9.55, 0.35],
  ['strip', RELAX.a, [347.48, -129.72], 1.5, 12, 4.45, 5.5, 0.16],
  ...range(9).map((i) => [`b${i}`, P98, [-425.56, 289.39], 1 + i * 3.9, 4.55 + i * 3.9, 3.75 + (i % 2) * 0.12, 5.6 - (i % 3) * 0.1, 0.16]),
  ...range(5).map((i) => [`b${(i + 7) % 12}`, [-393.51, 252.64], [-385.5, 274.5], 1.2 + i * 4.3, 4.9 + i * 4.3, 3.8, 5.65, 0.16]),
];
const FOTO = { gable: MIEJSCA.szczyt, mural: MIEJSCA.mural, red: MIEJSCA.czerwona }; // komórki, które po wczytaniu atlasu grafik zastępuje zdjęcie
function ads(C) {
  const out = [], mat = new THREE.MeshLambertMaterial({ map: atlas() }); mat.onBeforeCompile = (sh) => fotoPatch(sh, 0.3);
  for (const [name, on] of [['zachód', (a) => a[1][0] < 0], ['wschód', (a) => a[1][0] > 0]]) {
    const p = [], n = [], uv = [], f = [];
    for (const [cell, a, b, t0, t1, y0, y1, d] of ADS.filter(on)) {
      const W = new Wall(C, a, b, 1), [cx, cy, cw, ch] = CELL[cell], F = FOTO[cell] && fotoOn(fotoUv(FOTO[cell]), cell === 'mural' ? 0 : LOOK.SIATKA, t0, y0); W.block(t0 - 0.06, t1 + 0.06, y0 - 0.06, y1 + 0.06, d > 0.1 ? 0 : d - 0.02, d - 0.012, 0x55585a);
      // Widz stoi na zewnątrz, więc t rośnie dla niego w lewo: tekst biegnie od t1 do t0.
      for (const [i, j] of [[1, 0], [0, 0], [0, 1], [1, 0], [0, 1], [1, 1]]) { p.push(...W.at(i ? t1 : t0, j ? y1 : y0, d)); n.push(W.nu, 0, W.nv); uv.push((cx + (i ? 1.5 : cw - 1.5)) / 2048, 1 - (cy + (j ? 1.5 : ch - 1.5)) / 1024); f.push(...(F ? fotoAt(F, i ? 0 : 1, j) : NO_FOTO)); }
      if (d > 0.3) for (const k of range(6)) { const t = t0 + ((t1 - t0) * (k + 0.5)) / 6; C.bar(W.at(t, y1 + 0.1, d), W.at(t, y1 + 0.35, d + 0.9), 0.05, 0x3a3c3d); }
    }
    const g = new THREE.BufferGeometry(); for (const [k, v, s] of [['position', p, 3], ['normal', n, 3], ['uv', uv, 2], ['aFoto', f, 4]]) g.setAttribute(k, new THREE.Float32BufferAttribute(v, s)); g.computeBoundingSphere();
    const m = new THREE.Mesh(g, mat); m.receiveShadow = true; out.push(lod(m, `reklamy ${name}`, 420));
  }
  return out;
}

export default function srodmiescie({ facadeMaterial }) {
  if (typeof document === 'undefined') return [];
  const W = new Carver(), E = new Carver(), probe = new Carver(); masts(E); plater47(W); sliska3(W);
  const out = ads(probe); return [lod(E.mesh(facadeMaterial), 'pasaż Wiecha: maszty', 260), lod(W.mesh(facadeMaterial), 'Emilii Plater 47 i Śliska 3', 300), lod(probe.mesh(facadeMaterial), 'reklamy: ramy', 200), ...out];
}
