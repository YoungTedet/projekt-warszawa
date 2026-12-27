// Świeży mural na chodniku (spot 57): gołąb na deskorolce i napis WARSZAWA. Trzy ostatnie litery i prawy brzeg to dopiero szkic kredą. Rysunek własny.
import * as THREE from 'three';

const W = 1024, H = 576, KONIEC = 716, PI = Math.PI; // KONIEC = dokąd sięga farba
export const BARWY = { morski: 0x1f8f8a, zolty: 0xf2b632, koral: 0xe4572e, granat: 0x1d2f52, kremowy: 0xf6efdc, roz: 0xee8fa0 };
const css = (h) => `#${h.toString(16).padStart(6, '0')}`;

function maluj(g) {
  let ziarno = 71; const los = () => (ziarno = (ziarno * 16807) % 2147483647) / 2147483647, B = Object.fromEntries(Object.entries(BARWY).map(([k, h]) => [k, css(h)]));
  const ksztalt = (c, f, obrys, w = 5) => { g.beginPath(); f(); g.closePath(); if (c) { g.fillStyle = c; g.fill(); } if (obrys) { g.strokeStyle = obrys; g.lineWidth = w; g.lineJoin = 'round'; g.stroke(); } }, wielokat = (c, p, o, w) => ksztalt(c, () => p.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))), o, w), kolo = (x, y, r, c, o, w) => ksztalt(c, () => g.arc(x, y, r, 0, 2 * PI), o, w);
  g.clearRect(0, 0, W, H);
  // Kreda: siatka pomocnicza i szkic całości, spod farby nie wychodzi.
  const kreda = (w = 2.4, a = 0.75) => { g.strokeStyle = `rgba(238,240,244,${a})`; g.lineWidth = w; };
  g.setLineDash([9, 6]); kreda(1.8, 0.5); for (let x = 32; x < W; x += 96) { g.beginPath(); g.moveTo(x, 14); g.lineTo(x, H - 14); g.stroke(); } for (let y = 48; y < H; y += 96) { g.beginPath(); g.moveTo(14, y); g.lineTo(W - 14, y); g.stroke(); } g.setLineDash([]); kreda(3, 0.8); g.strokeRect(14, 14, W - 28, H - 28);
  const WIEZOWCE = [[748, 252, 44], [806, 176, 50], [872, 224, 40], [926, 280, 54]]; for (const [x, y, w] of WIEZOWCE) { g.strokeRect(x, y, w, 400 - y); for (let k = y + 18; k < 390; k += 22) { g.beginPath(); g.moveTo(x + 8, k); g.lineTo(x + w - 8, k); g.stroke(); } } g.beginPath(); g.arc(880, 96, 46, 0, 2 * PI); g.stroke();
  // Pomalowana część: brzeg z prawej jak po wałku.
  g.save(); g.beginPath(); g.moveTo(18, 18); g.lineTo(KONIEC - 30, 18); for (let y = 18; y < H - 18; y += 34) { const x = KONIEC + (los() - 0.55) * 74; g.lineTo(x, y); g.lineTo(x + (los() - 0.5) * 14, y + 33); } g.lineTo(18, H - 18); g.closePath(); g.clip();
  g.fillStyle = B.zolty; g.fillRect(0, 0, W, H); const [sx, sy] = [392, 330]; for (let i = 0; i < 18; i++) if (i % 2) wielokat('#f7cd62', [[sx, sy], [sx + Math.cos((i / 18) * 2 * PI) * 900, sy + Math.sin((i / 18) * 2 * PI) * 900], [sx + Math.cos(((i + 1) / 18) * 2 * PI) * 900, sy + Math.sin(((i + 1) / 18) * 2 * PI) * 900]]);
  // Pałac i miasto jednym kolorem.
  const T = B.koral; for (const [x, y, w] of [[34, 300, 60], [100, 246, 42], [500, 262, 46], [556, 214, 54], [622, 286, 60], [690, 250, 46]]) { g.fillStyle = T; g.fillRect(x, y, w, 420 - y); g.fillStyle = '#f08a5d'; for (let k = y + 14; k < 400; k += 20) for (let j = x + 8; j < x + w - 8; j += 14) g.fillRect(j, k, 7, 9); }
  g.fillStyle = '#c9431f'; g.fillRect(150, 300, 130, 130); g.fillRect(172, 170, 86, 140); g.fillRect(186, 122, 58, 56); g.fillRect(200, 92, 30, 36); wielokat('#c9431f', [[204, 94], [226, 94], [215.5, 22]]); g.fillStyle = '#f2a27a'; for (let k = 184; k < 296; k += 18) for (let j = 182; j < 250; j += 14) g.fillRect(j, k, 6, 10); kolo(215, 150, 15, B.kremowy, B.granat, 3); g.strokeStyle = B.granat; g.lineWidth = 3; g.beginPath(); g.moveTo(215, 150); g.lineTo(215, 140); g.moveTo(215, 150); g.lineTo(222, 153); g.stroke();
  wielokat(B.morski, [[0, 404], [W, 404], [W, H], [0, H]]);
  // Gołąb: tułów, skrzydła, szyja w paskach, głowa, czapka i trampki na desce.
  const O = B.granat, SZARY = '#8fa3b8', JASNY = '#c3cfda', C = (...p) => g.bezierCurveTo(...p), M = (x, y) => g.moveTo(x, y);
  ksztalt('#6f859c', () => { M(286, 262); C(236, 250, 196, 268, 168, 306); C(204, 300, 214, 306, 220, 316); C(238, 312, 262, 318, 292, 326); }, O, 6); // ogon
  ksztalt(SZARY, () => { M(280, 268); C(320, 214, 420, 196, 468, 236); C(500, 262, 494, 322, 446, 352); C(396, 380, 310, 366, 280, 322); C(270, 306, 270, 286, 280, 268); }, O, 7); // tułów
  ksztalt(JASNY, () => { M(330, 250); C(300, 196, 250, 160, 196, 150); C(214, 166, 220, 174, 222, 184); C(210, 182, 200, 184, 190, 188); C(212, 198, 222, 208, 228, 222); C(218, 222, 210, 226, 204, 232); C(246, 246, 280, 300, 372, 300); C(384, 280, 366, 254, 330, 250); }, O, 7); for (const [a, b, c, d] of [[228, 190, 300, 232], [236, 218, 312, 256]]) { g.strokeStyle = O; g.lineWidth = 5; g.beginPath(); M(a, b); g.quadraticCurveTo((a + c) / 2 + 12, (b + d) / 2 - 14, c, d); g.stroke(); } // skrzydło
  ksztalt('#2f8f6b', () => { M(420, 226); C(434, 190, 440, 170, 446, 150); C(476, 142, 512, 150, 522, 172); C(516, 206, 508, 250, 488, 280); C(462, 262, 438, 246, 420, 226); }, O, 7); g.lineWidth = 9; for (const [c, y] of [['#7d4f9e', 236], ['#3fb58a', 214], ['#7d4f9e', 192]]) { g.strokeStyle = c; g.beginPath(); M(436 + (236 - y) * 0.2, y); g.quadraticCurveTo(470, y + 22, 502 + (236 - y) * 0.2, y + 8); g.stroke(); } // szyja
  ksztalt(SZARY, () => { M(444, 158); C(436, 118, 468, 94, 502, 100); C(538, 106, 550, 140, 534, 166); C(516, 192, 458, 190, 444, 158); }, O, 7); wielokat('#f3a03a', [[536, 136], [586, 152], [534, 162]], O, 6); kolo(541, 134, 9, B.kremowy, O, 4); kolo(508, 134, 13, '#f07a26', O, 5); kolo(510, 134, 5, '#14181f'); // głowa
  ksztalt(B.koral, () => { M(448, 122); C(448, 80, 520, 66, 536, 110); g.lineTo(588, 116); C(590, 126, 580, 128, 566, 127); g.lineTo(448, 122); }, O, 6); kolo(492, 82, 6, B.kremowy, O, 4); // czapka
  g.strokeStyle = O; g.lineWidth = 22; g.lineCap = 'round'; for (const [a, b, c, d] of [[344, 352, 328, 392], [420, 350, 446, 388]]) { g.beginPath(); M(a, b); g.lineTo(c, d); g.stroke(); } g.strokeStyle = '#ee7f8e'; g.lineWidth = 11; for (const [a, b, c, d] of [[344, 352, 328, 392], [420, 350, 446, 388]]) { g.beginPath(); M(a, b); g.lineTo(c, d); g.stroke(); }
  for (const x of [302, 424]) { ksztalt(B.kremowy, () => { M(x, 384); g.lineTo(x + 34, 384); C(x + 42, 396, x + 60, 396, x + 64, 412); g.lineTo(x - 2, 412); }, O, 6); g.fillStyle = B.koral; g.fillRect(x + 1, 404, 62, 6); }
  g.save(); g.translate(382, 422); g.rotate(-0.03); ksztalt(B.roz, () => { M(-170, -14); C(-150, 2, -130, 2, -112, 2); g.lineTo(112, 2); C(130, 2, 150, 2, 170, -14); g.lineTo(174, -5); C(152, 16, 132, 17, 112, 17); g.lineTo(-112, 17); C(-132, 17, -152, 16, -174, -5); }, O, 6); for (const x of [-96, 96]) { kolo(x - 17, 28, 13, B.kremowy, O, 6); kolo(x + 17, 28, 13, B.kremowy, O, 6); } g.restore();
  g.strokeStyle = B.kremowy; g.lineWidth = 7; for (const [x, y, l] of [[86, 398, 92], [60, 424, 122], [104, 450, 78]]) { g.beginPath(); M(x, y); g.lineTo(x + l, y); g.stroke(); } g.restore(); // smugi prędkości
  // Litery: pięć pomalowanych, trzy naszkicowane.
  g.font = '900 122px "Avenir Next", "Arial Black", "Trebuchet MS", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; [...'WARSZAWA'].forEach((z, i) => { const x = 92 + i * 120, y = 506 + (i % 2 ? -4 : 4); if (i < 5) { g.fillStyle = O; g.fillText(z, x + 6, y + 7, 116); g.strokeStyle = O; g.lineWidth = 15; g.strokeText(z, x, y, 116); g.fillStyle = [B.kremowy, B.zolty][i % 2]; g.fillText(z, x, y, 116); } else { kreda(3.4, 0.9); g.strokeText(z, x, y, 116); } });
  { g.save(); g.globalCompositeOperation = 'source-atop'; for (let i = 0; i < 520; i++) { const x = los() * KONIEC, y = los() * H, l = 30 + los() * 120; g.fillStyle = los() < 0.5 ? 'rgba(255,255,255,.055)' : 'rgba(10,16,30,.05)'; g.fillRect(x, y, l, 1.5 + los() * 3); } g.restore(); } // ślady wałka
  for (let i = 0; i < 70; i++) { const k = Object.values(B)[Math.floor(los() * 6)], x = 24 + los() * (KONIEC + 90), y = los() < 0.5 ? 10 + los() * 14 : H - 24 + los() * 14; kolo(i % 3 ? KONIEC + los() * 130 : x, i % 3 ? 30 + los() * 500 : y, 1 + los() * 4.5, k); } // kropki
}

let mat = null;
function material() {
  if (mat) return mat; mat = new THREE.MeshPhongMaterial({ color: 0xffffff, specular: 0x8a8f94, shininess: 70, transparent: true, depthWrite: false }); if (typeof document === 'undefined') return mat;
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H; maluj(cv.getContext('2d')); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; mat.map = t; return mat;
}
// Prostokąt [u0, u1] × [v0, v1] na ziemi; dół obrazka od strony +v, skąd patrzą przechodnie.
export function mural(q, { u0, u1, v0, v1 }, y = 0.006) {
  const g = new THREE.BufferGeometry(), p = [[u0, v0], [u1, v0], [u1, v1], [u0, v1]].flatMap(([u, v]) => { const [x, z] = q.world(u, v); return [x, q.y + y, z]; });
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0], 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 1, 1, 1, 1, 0, 0, 0], 2)); g.setIndex([0, 2, 1, 0, 3, 2]);
  const m = new THREE.Mesh(g, material()); m.name = 'mural na chodniku'; m.receiveShadow = true; m.userData.lod = { at: 150, near: g, far: null }; return m;
}
