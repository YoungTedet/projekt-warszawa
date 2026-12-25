// Paczkomat OutPost: szafa, szyld i nadruk frontu (skrytki różnych wielkości, ekran). Układ skrytek jest jeden dla wszystkich; górną środkową otwiera scenka 183 (people/scenki-paczkomat.js, skrytka [0, 1,79], 0,44 × 0,3 m).
// Geometria ma szerokość 1, bo furniture.js rozciąga ją do długości przedmiotu (2,4 m).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { paint, box } from './parts.js';
import { made, withMaterial } from './przedmioty.js';

const L = 2.4, BOK = 0.44, GORA = 1.94, DOL = 0.1, LICO = 0.306, SKALA = 1024 / L, H = 2.02, SZYLD = 0.3; // m; SKALA = pikseli na metr
// Wysokości skrytek od góry, kolumnami od lewej; 0 = panel z ekranem. Ostatnia w kolumnie bierze resztę.
const KOLUMNY = [[0.41, 0.41, 0.2, 0.2, 0.2, 0.1, 0.1, 0.2], [0.2, 0.2, 0.2, 0.2, 0.41, 0.41, 0.2], [0.3, 0, 0.2, 0.2, 0.41], [0.1, 0.1, 0.1, 0.1, 0.2, 0.2, 0.41, 0.41, 0.2], [0.41, 0.2, 0.2, 0.2, 0.41, 0.41]], PANEL = 0.66;
const CZARNY = [0.012, 0.013, 0.015], ZOLTY = [0.93, 0.56, 0.012];
export const SZAFA = made('lakier', mergeGeometries([
  paint(box(1, 2.05, 0.6, 0, 1.025, 0), ...CZARNY), ...[-1, 1].map((k) => paint(box(0.034, 2.0, 0.604, k * 0.4835, 1.03, 0), ...ZOLTY)), paint(box(0.915, 1.86, 0.004, 0, 1.02, 0.299), 0.4, 0.41, 0.42), // z daleka, gdy nadruku nie ma, widać szary front
  paint(box(1, SZYLD + 0.04, 0.5, 0, 2.05 + SZYLD / 2, 0.05), ...CZARNY), paint(box(1.012, 0.035, 0.72, 0, 2.4, 0.05), 0.03), paint(box(0.96, 0.07, 0.5, 0, 0.02, 0), 0.05)]));

const pole = (w, h, u0, v0, u1, v1) => { const g = new THREE.PlaneGeometry(w, h), a = g.attributes.uv; for (let i = 0; i < 4; i++) a.setXY(i, a.getX(i) ? u1 : u0, a.getY(i) ? v1 : v0); return g; };
const V = (px) => 1 - px / 1024, SY = 868, SH = SZYLD * SKALA; // szyld leży na atlasie pod frontem
// Nadruk ma białą barwę wierzchołków z kodem lakieru, więc blacha pod farbą ma tę samą fakturę co szafa.
const bialy = (g) => { g.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 3).fill(1), 3)); return made('lakier', g); };
export const NADRUK = bialy(mergeGeometries([pole(1, H - 0.06, 0, V((H - 0.06) * SKALA), 1, 1).translate(0, 0.06 + (H - 0.06) / 2, LICO), pole(0.99, SZYLD, 0, V(SY + SH), 1, V(SY)).translate(0, 2.05 + SZYLD / 2, 0.303),
  ...[-1, 1].map((k) => pole(0.48, 0.13, 0.28, V(SY + SH), 0.72, V(SY)).rotateY((k * Math.PI) / 2).translate(k * 0.5025, 1.72, 0))]));

const X = (p) => (p + L / 2) * SKALA, Y = (y) => (H - y) * SKALA;
function znak(g, x, y, r) { // paczka ze skrzydłami
  g.save(); g.translate(x, y); g.rotate(-0.16); g.fillStyle = '#ffcc14'; g.fillRect(-r * 0.55, -r * 0.45, r * 1.1, r); g.fillStyle = '#17191c'; g.fillRect(-r * 0.09, -r * 0.45, r * 0.18, r * 0.42); g.strokeStyle = '#fff'; g.lineWidth = r * 0.13; g.lineCap = 'round';
  for (const k of [-1, 1]) for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(k * r * 0.68, -r * 0.28 + i * r * 0.27); g.quadraticCurveTo(k * r * 1.1, -r * 0.5 + i * r * 0.25, k * r * (1.6 - i * 0.24), -r * 0.62 + i * r * 0.3); g.stroke(); } g.restore();
}
const KROJ = "'Archivo', 'Helvetica Neue', Arial, sans-serif";
function rysuj(swiatlo) {
  if (typeof document === 'undefined') return null; // testy w Node budują meble bez obrazków
  const cv = document.createElement('canvas'); cv.width = cv.height = swiatlo ? 256 : 1024; const g = cv.getContext('2d'); if (swiatlo) g.scale(0.25, 0.25); g.fillStyle = swiatlo ? '#000' : '#17191c'; g.fillRect(0, 0, 1024, 1024);
  if (!swiatlo) { g.fillStyle = '#f2bd10'; g.fillRect(0, 0, X(-1.12), Y(0.06)); g.fillRect(X(1.12), 0, 1024 - X(1.12), Y(0.06)); }
  let nr = 1; KOLUMNY.forEach((K, k) => {
    const x = X(-2.5 * BOK + k * BOK) + 2, w = BOK * SKALA - 4; let y = GORA;
    K.forEach((h0, i) => {
      const h = h0 || PANEL, dol = i === K.length - 1 ? DOL : y - h, a = Y(y) + 2, b = (y - dol) * SKALA - 4; y = dol;
      if (h0) { if (swiatlo) { nr++; return; } const s = g.createLinearGradient(0, a, 0, a + b); s.addColorStop(0, '#c3c6c9'); s.addColorStop(1, '#aeb2b6'); g.fillStyle = s; g.fillRect(x, a, w, b); g.fillStyle = 'rgba(255,255,255,.55)'; g.fillRect(x, a, w, 2); g.fillStyle = 'rgba(0,0,0,.28)'; g.fillRect(x, a + b - 2, w, 2); g.fillRect(x + w - 2, a, 2, b);
        g.fillStyle = '#5d6165'; g.beginPath(); g.arc(x + w - 13, a + b / 2, 4, 0, 7); g.fill(); g.fillStyle = '#4a4e52'; g.font = `600 13px ${KROJ}`; g.textBaseline = 'middle'; g.textAlign = 'left'; g.fillText(String(nr++).padStart(2, '0'), x + 9, a + Math.min(b / 2, 18)); return; }
      // Ekran, czytnik karty, kamera i kod do zeskanowania.
      const cx = x + w / 2, ex = x + 26, ey = a + 44, ew = w - 52, eh = 118; if (!swiatlo) { g.fillStyle = '#24272b'; g.fillRect(x, a, w, b); g.fillStyle = '#ffcc14'; g.fillRect(x, a, w, 26); g.fillStyle = '#17191c'; g.font = `800 17px ${KROJ}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('odbierz, zanim odleci', cx, a + 14, w - 14); g.fillStyle = '#08090a'; g.fillRect(ex - 7, ey - 7, ew + 14, eh + 14); }
      g.fillStyle = '#f4f1e6'; g.fillRect(ex, ey, ew, eh); g.fillStyle = '#ffcc14'; g.fillRect(ex, ey, ew, 24); g.fillStyle = '#17191c'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `800 15px ${KROJ}`; g.fillText('Dzień dobry!', ex + ew / 2, ey + 13); for (const [j, t] of ['Odbieram', 'Nadaję', 'Zwracam'].entries()) { g.fillStyle = j ? '#dcd8c8' : '#17191c'; g.fillRect(ex + 10, ey + 32 + j * 28, ew - 20, 23); g.fillStyle = j ? '#17191c' : '#ffcc14'; g.fillText(t, ex + ew / 2, ey + 44 + j * 28); }
      if (swiatlo) return; g.fillStyle = '#0c0d0e'; g.fillRect(x + 24, ey + eh + 20, 58, 72); g.fillStyle = '#3c8f5a'; g.fillRect(x + 32, ey + eh + 28, 42, 16); g.fillStyle = '#6b7076'; for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) g.fillRect(x + 32 + c * 15, ey + eh + 52 + r * 12, 11, 8);
      g.fillStyle = '#fff'; g.fillRect(x + w - 90, ey + eh + 20, 66, 66); g.fillStyle = '#111'; for (let r = 0; r < 11; r++) for (let c = 0; c < 11; c++) if ((r * 7 + c * 5 + ((r * c) % 5)) % 3 === 0 || (r < 3 && c < 3) || (r < 3 && c > 7) || (r > 7 && c < 3)) g.fillRect(x + w - 85 + c * 5.1, ey + eh + 25 + r * 5.1, 5.2, 5.2); g.fillStyle = '#050505'; g.beginPath(); g.arc(cx, a + 34, 4, 0, 7); g.fill();
    });
  });
  if (!swiatlo) { g.fillStyle = '#17191c'; g.fillRect(0, SY, 1024, SH); } g.textAlign = 'left'; g.textBaseline = 'middle'; g.font = `900 92px ${KROJ}`; g.fillStyle = swiatlo ? '#8a6c08' : '#ffcc14'; g.fillText('OutPost', 378, SY + SH / 2 + 4, 344); if (!swiatlo) { znak(g, 325, SY + SH / 2 + 2, 26); g.fillStyle = '#f3f0e6'; g.font = `700 25px ${KROJ}`; g.fillText('paczka odlatuje', 790, SY + SH / 2 + 4, 200); g.fillText('całą dobę', 34, SY + SH / 2 + 4, 200); }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
let druk; export const nadrukMaterial = () => { if (!druk) { druk = new THREE.MeshLambertMaterial({ vertexColors: true, map: rysuj(false), emissiveMap: rysuj(true), emissive: 0xffffff, emissiveIntensity: 0.55, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 }); druk.onBeforeCompile = withMaterial; } return druk; };
