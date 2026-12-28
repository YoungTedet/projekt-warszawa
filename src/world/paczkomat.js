// Paczkomat OutPost: szafa, szyld i nadruk frontu (skrytki różnych wielkości, ekran). Układ skrytek jest jeden dla wszystkich; górną środkową otwiera scenka 183 (people/scenki-paczkomat.js, skrytka [0, 1,79], 0,44 × 0,3 m).
// Szafa jest funkcją długości (furniture.js robi z niej wersję prostą i dokładną), a nadruk ma szerokość 1 i jest rozciągany do długości przedmiotu (2,4 m).
// Z daleka nadruk to jeden prostokąt na gładkim froncie. Z bliska (NADRUK_HD) każda skrytka jest osobną, wypukłą płytką, więc szpary między drzwiczkami są prawdziwe. Razem z szafą ok. 1300 trójkątów.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { paint, box, softBox, isFine } from './parts.js';
import { made, mat, withMaterial } from './przedmioty.js';
import { worldUniforms } from './shared.js';

const L = 2.4, BOK = 0.44, GORA = 1.94, DOL = 0.1, LICO = 0.306, WYP = 0.3105, SKALA = 1024 / L, H = 2.02, SZYLD = 0.3, HT = 1280; // m; SKALA = pikseli na metr, HT = wysokość atlasu
// Wysokości skrytek od góry, kolumnami od lewej; 0 = panel z ekranem. Ostatnia w kolumnie bierze resztę.
const KOLUMNY = [[0.41, 0.41, 0.2, 0.2, 0.2, 0.1, 0.1, 0.2], [0.2, 0.2, 0.2, 0.2, 0.41, 0.41, 0.2], [0.3, 0, 0.2, 0.2, 0.41], [0.1, 0.1, 0.1, 0.1, 0.2, 0.2, 0.41, 0.41, 0.2], [0.41, 0.2, 0.2, 0.2, 0.41, 0.41]], PANEL = 0.66;
// Skrytki po kolei: [x środka, dół, góra, numer albo 0 dla panelu, kolumna, miejsce w kolumnie].
const SKRYTKI = (() => { let nr = 1; return KOLUMNY.flatMap((K, k) => { let y = GORA; return K.map((h, i) => { const a = i === K.length - 1 ? DOL : y - (h || PANEL), s = [(k - 2) * BOK, a, y, h ? nr++ : 0, k, i]; y = a; return s; }); }); })();
const bezUchwytu = (s) => !s[3] || (s[4] === 2 && s[5] === 0); // górną środkową rysuje scenka i nic nie może tam wystawać ponad 0,312 m
const CZARNY = [0.012, 0.013, 0.015], ZOLTY = [0.93, 0.56, 0.012], bryla = (w, h, d, x, y, z, r) => softBox(w, h, d, r, 1).translate(x, y, z);
// Ekran w panelu: środek, szerokość i wysokość w metrach.
const EKRAN = [0, GORA - 0.3 - 46 / SKALA - 0.138, 0.307, 0.246];

export const szafa = (W) => made('lakier', mergeGeometries(isFine() ? dokladna(W) : [
  paint(box(W, 2.05, 0.6, 0, 1.025, 0), ...CZARNY), ...[-1, 1].map((k) => paint(box(0.034 * W, 2.0, 0.604, k * 0.4835 * W, 1.03, 0), ...ZOLTY)), paint(box(0.915 * W, 1.86, 0.004, 0, 1.02, 0.299), 0.4, 0.41, 0.42), // z daleka, gdy nadruku nie ma, widać szary front
  paint(box(W, SZYLD + 0.04, 0.5, 0, 2.05 + SZYLD / 2, 0.05), ...CZARNY), paint(box(1.012 * W, 0.035, 0.72, 0, 2.4, 0.05), 0.03), paint(box(0.96 * W, 0.07, 0.5, 0, 0.02, 0), 0.05), paint(box(0.94 * W, 0.012, 0.05, 0, 2.3765, 0.36), 3, 2.9, 2.6)])); // na końcu listwa świetlna pod daszkiem

const pole = (w, h, u0, v0, u1, v1) => { const g = new THREE.PlaneGeometry(w, h), a = g.attributes.uv; for (let i = 0; i < 4; i++) a.setXY(i, a.getX(i) ? u1 : u0, a.getY(i) ? v1 : v0); return g; };
// Płytka z fazą na czterech bokach, bez tyłu (10 trójkątów); gora > 0 ścina górną krawędź, jak w uchwycie do podważenia palcami.
function plytka(x0, x1, y0, y1, z0, z1, f, gora = f) {
  const P = [], N = [], B = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], F = [[x0 + f, y0 + f], [x1 - f, y0 + f], [x1 - f, y1 - gora], [x0 + f, y1 - gora]], d = z1 - z0, sc = (a, b, c, e, n) => { const l = Math.hypot(...n), m = n.map((v) => v / l); for (const q of [a, b, c, a, c, e]) { P.push(...q); N.push(...m); } };
  sc(...F.map((q) => [...q, z1]), [0, 0, 1]); [[0, -d, f], [d, 0, f], [0, d, gora], [-d, 0, f]].forEach((n, i) => { const j = (i + 1) % 4; sc([...B[i], z0], [...B[j], z0], [...F[j], z1], [...F[i], z1], n); });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); return g;
}
// Z bliska: czarny korpus, z którego wystają drzwiczki, uchwyty przy zamkach, obudowa ekranu i czytnika, daszek z rynienką na wspornikach, stopki.
function dokladna(W) {
  const k = W / L, stal = mat('stal', 0.34, 0.35, 0.36), ram = mat('plastik', 0.02), l = [
    paint(bryla(W, 2.05, 0.6, 0, 1.025, 0, 0.004), ...CZARNY), ...[-1, 1].map((s) => paint(bryla(0.034 * W, 2.0, 0.606, s * 0.4835 * W, 1.03, 0, 0.007), ...ZOLTY)), paint(bryla(W, SZYLD + 0.04, 0.5, 0, 2.05 + SZYLD / 2, 0.05, 0.006), ...CZARNY), paint(bryla(0.96 * W, 0.07, 0.5, 0, 0.02, 0, 0.006), 0.05),
    paint(bryla(1.012 * W, 0.03, 0.72, 0, 2.4025, 0.05, 0.01), 0.035), paint(bryla(1.016 * W, 0.062, 0.014, 0, 2.392, 0.412, 0.005), ...ZOLTY), paint(bryla(0.95 * W, 0.022, 0.075, 0, 2.378, 0.36, 0.005), 0.06), paint(new THREE.PlaneGeometry(0.93 * W, 0.05).rotateX(Math.PI / 2).translate(0, 2.3665, 0.36), 3, 2.9, 2.6), // świetlówka w oprawie
    ...[-0.47, 0.47].map((x) => paint(plytka(-0.045, 0.045, -0.006, 0.006, 0, 0.1, 0).rotateY(0).translate(x * W, 2.372, 0.3), ...CZARNY)), ...[-0.42, 0.42].map((x) => paint(new THREE.CylinderGeometry(0.028, 0.034, 0.03, 10).translate(x * W, 0.012, 0.2), ...stal))];
  for (const s of SKRYTKI) if (!bezUchwytu(s)) { const x = (s[0] + BOK / 2 - 0.066) * k, y = (s[1] + s[2]) / 2; l.push(paint(plytka(x - 0.036, x + 0.036, y - 0.004, y + 0.012, WYP, WYP + 0.011, 0.0025, 0.007), ...stal)); }
  const [ex, ey, w, h] = EKRAN, r = 0.016, ew = w * k; // ramka i daszek ekranu, czytnik kart, szybka skanera, kamera
  for (const s of [-1, 1]) l.push(paint(plytka(ex - ew / 2 - r, ex + ew / 2 + r, ey + s * (h / 2 + r / 2) - r / 2, ey + s * (h / 2 + r / 2) + r / 2, WYP, WYP + 0.013, 0.004), ...ram), paint(plytka(ex + s * (ew / 2 + r / 2) - r / 2, ex + s * (ew / 2 + r / 2) + r / 2, ey - h / 2, ey + h / 2, WYP, WYP + 0.013, 0.004), ...ram));
  l.push(paint(bryla(ew + 0.05, 0.007, 0.055, ex, ey + h / 2 + r + 0.004, WYP + 0.025, 0.002), ...ram), paint(new THREE.CylinderGeometry(0.008, 0.01, 0.008, 12).rotateX(Math.PI / 2).translate(ex, ey + h / 2 + 0.034, WYP + 0.003), ...mat('plastik', 0.01)));
  const [cx, cy] = CZYTNIK; l.push(paint(plytka(cx * k - 0.075, cx * k + 0.075, cy - 0.098, cy + 0.098, WYP, WYP + 0.02, 0.008), ...ram), paint(plytka(cx * k - 0.05, cx * k + 0.05, cy - 0.125, cy - 0.105, WYP, WYP + 0.012, 0.003), ...stal));
  return l;
}
const V = (px) => 1 - px / HT, SY = 868, SH = SZYLD * SKALA, CZYTNIK = [-BOK / 2 + 0.118, EKRAN[1] - EKRAN[3] / 2 - 0.138]; // szyld leży na atlasie pod frontem
// Drobne pola w dolnym pasie atlasu [x, y, szerokość, wysokość].
const POLE = { ekran: [0, 1024, 320, 256], znaczek: [324, 1024, 256, 256], kratka: [584, 1024, 200, 110], instrukcja: [584, 1138, 200, 142], kamera: [788, 1024, 110, 110], wlepka: [902, 1024, 122, 110], numer: [788, 1138, 236, 66], czytnik: [788, 1208, 72, 72] };
const naklejka = (k, w, h) => { const [a, b, s, t] = POLE[k]; return pole(w, h, (a + 1) / 1024, V(b + t - 1), (a + s - 1) / 1024, V(b + 1)); };
// Nadruk ma białą barwę wierzchołków z kodem lakieru, więc blacha pod farbą ma tę samą fakturę co szafa. aGlow: światło własne ekranu i szyldu, wartość ujemna to blask świetlówki spod daszka, tylko nocą.
const bialy = (g, blask = 0) => { g = g.index ? g.toNonIndexed() : g; const n = g.attributes.position.count, a = new Float32Array(n), P = g.attributes.position; for (let i = 0; i < n; i++) a[i] = blask || -0.5 * Math.exp((P.getY(i) - GORA) / 0.55); g.setAttribute('aGlow', new THREE.BufferAttribute(a, 1)); g.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(n * 3).fill(1), 3)); return made('lakier', g); };
const boki = () => [1, -1].flatMap((k) => { const na = (g, z, y) => bialy(g.rotateY((k * Math.PI) / 2).translate(k * 0.5012, y, k * z), -0.02); return k > 0 ? [na(naklejka('znaczek', 0.4, 0.4), 0, 1.5), na(naklejka('kratka', 0.3, 0.165), 0.08, 0.42), na(naklejka('numer', 0.3, 0.084), 0, 1.2)] : [na(naklejka('znaczek', 0.4, 0.4), 0, 1.5), na(naklejka('instrukcja', 0.34, 0.241), 0, 1.13), na(naklejka('kratka', 0.3, 0.165), -0.08, 0.42)]; });
const szyld = () => bialy(pole(0.99, SZYLD, 0, V(SY + SH), 1, V(SY)).translate(0, 2.05 + SZYLD / 2, 0.303), 0.6);
export const NADRUK = mergeGeometries([bialy(pole(1, H - 0.06, 0, V((H - 0.06) * SKALA), 1, 1).translate(0, 0.06 + (H - 0.06) / 2, LICO)), bialy(naklejka('ekran', EKRAN[2] / L, EKRAN[3]).translate(0, EKRAN[1], LICO + 0.001), 1), szyld(), ...boki()]);
export const NADRUK_HD = mergeGeometries([...SKRYTKI.map(([x, a, b]) => { const g = plytka(x - BOK / 2 + 0.003, x + BOK / 2 - 0.003, a + 0.003, b - 0.003, 0.3, WYP, 0.004), P = g.attributes.position, uv = []; for (let i = 0; i < P.count; i++) uv.push(X(P.getX(i)) / 1024, V(Y(P.getY(i)))); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); return bialy(g.scale(1 / L, 1, 1)); }),
  bialy(naklejka('ekran', EKRAN[2] / L, EKRAN[3]).translate(0, EKRAN[1], WYP + 0.001), 1), bialy(naklejka('czytnik', 0.128 / L, 0.17).translate(CZYTNIK[0] / L, CZYTNIK[1], WYP + 0.0205), 0.25), bialy(naklejka('wlepka', 0.13 / L, 0.117).rotateZ(0).translate(-0.99 / L, 1.0, WYP + 0.0005)), bialy(naklejka('kamera', 0.1 / L, 0.1).translate(0.75 / L, 0.24, WYP + 0.0005)), szyld(), ...boki()]);

function X(p) { return (p + L / 2) * SKALA; } function Y(y) { return (H - y) * SKALA; }
function znak(g, x, y, r) { // paczka ze skrzydłami
  g.save(); g.translate(x, y); g.rotate(-0.16); g.fillStyle = '#ffcc14'; g.fillRect(-r * 0.55, -r * 0.45, r * 1.1, r); g.fillStyle = '#17191c'; g.fillRect(-r * 0.09, -r * 0.45, r * 0.18, r * 0.42); g.strokeStyle = '#fff'; g.lineWidth = r * 0.13; g.lineCap = 'round';
  for (const k of [-1, 1]) for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(k * r * 0.68, -r * 0.28 + i * r * 0.27); g.quadraticCurveTo(k * r * 1.1, -r * 0.5 + i * r * 0.25, k * r * (1.6 - i * 0.24), -r * 0.62 + i * r * 0.3); g.stroke(); } g.restore();
}
const KROJ = "'Archivo', 'Helvetica Neue', Arial, sans-serif", los = (i) => { const q = Math.sin(i * 12.9898 + 78.233) * 43758.5453; return q - Math.floor(q); };
function rysuj() {
  if (typeof document === 'undefined') return null; // testy w Node budują meble bez obrazków
  const cv = document.createElement('canvas'); cv.width = 1024; cv.height = HT; const g = cv.getContext('2d'), CZ = '#17191c', ZO = '#ffcc14', KR = '#f4f1e6';
  const prost = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); }, obly = (x, y, w, h, c, r = 6) => { g.fillStyle = c; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); }, pismo = (t, x, y, px, c, gr = 700, wy = 'center', max) => { g.fillStyle = c; g.font = `${gr} ${px}px ${KROJ}`; g.textAlign = wy; g.textBaseline = 'middle'; g.fillText(t, x, y, max); }, kreska = (p, c, w) => { g.strokeStyle = c; g.lineWidth = w; g.lineCap = g.lineJoin = 'round'; g.beginPath(); p.forEach(([a, b], i) => (i ? g.lineTo(a, b) : g.moveTo(a, b))); g.stroke(); };
  prost(0, 0, 1024, HT, CZ); prost(0, 0, X(-1.12), Y(0.06), '#f2bd10'); prost(X(1.12), 0, 1024 - X(1.12), Y(0.06), '#f2bd10');
  for (const [sx, y0, y1, nr, k, i] of SKRYTKI) {
    const x = X(sx - BOK / 2) + 1, w = BOK * SKALA - 2, a = Y(y1) + 1, b = (y1 - y0) * SKALA - 2, cx = x + w / 2, my = a + b / 2;
    if (nr) {
      const s = g.createLinearGradient(0, a, 0, a + b), d = (los(nr) - 0.5) * 8, odc = (v) => `rgb(${v + d},${v + 3 + d},${v + 6 + d})`; s.addColorStop(0, odc(197)); s.addColorStop(1, odc(178)); prost(x, a, w, b, s); prost(x, a, w, 2, 'rgba(255,255,255,.5)'); prost(x, a + b - 2, w, 2, 'rgba(0,0,0,.25)');
      for (let j = 0; j < 5; j++) { g.globalAlpha = 0.10 + 0.14 * los(nr * 9 + j); kreska([[x + 20 + los(nr + j * 7) * 130, a + los(nr * 3 + j) * b], [x + 24 + los(nr + j * 7) * 130 + 16 * los(j + nr), a + los(nr * 3 + j) * b * 0.96]], los(j * nr) > 0.5 ? '#fff' : '#53585c', 1); } g.globalAlpha = 1;
      obly(x + 7, a + Math.min(b / 2, 19) - 10, 29, 20, '#f6f6f2', 3); pismo(String(nr).padStart(2, '0'), x + 21.5, a + Math.min(b / 2, 19) + 0.5, 15, '#1c1f22', 800); // tabliczka z numerem
      if (!(k === 2 && i === 0)) { obly(x + w - 47, my - 8, 36, 17, '#3c4146', 5); obly(x + w - 45, my - 3, 32, 10, '#1a1d20', 4); g.fillStyle = '#6d7276'; g.beginPath(); g.arc(x + w - 60, my, 5, 0, 7); g.fill(); g.fillStyle = '#24282b'; g.fillRect(x + w - 61, my - 3, 2, 6); } // wgłębienie na palce i zamek
      if (y0 < 0.3) { const q = g.createLinearGradient(0, a, 0, a + b); q.addColorStop(0, 'rgba(70,62,50,0)'); q.addColorStop(1, 'rgba(70,62,50,.34)'); prost(x, a, w, b, q); } continue; // kurz od chodnika
    }
    // Panel: pasek z hasłem, miejsce na ekran, czytnik kart i kod do zeskanowania.
    prost(x, a, w, b, '#24272b'); prost(x, a, w, 26, ZO); pismo('odbierz, zanim odleci', cx, a + 14, 17, CZ, 800, 'center', w - 14); prost(X(-EKRAN[2] / 2) - 6, Y(EKRAN[1] + EKRAN[3] / 2) - 6, EKRAN[2] * SKALA + 12, EKRAN[3] * SKALA + 12, '#08090a');
    const qx = x + w - 88, qy = Y(CZYTNIK[1]) - 33; prost(qx, qy, 66, 66, '#fff'); g.fillStyle = '#111'; for (let r = 0; r < 11; r++) for (let c = 0; c < 11; c++) if ((r * 7 + c * 5 + ((r * c) % 5)) % 3 === 0 || (r < 3 && c < 3) || (r < 3 && c > 7) || (r > 7 && c < 3)) g.fillRect(qx + 5 + c * 5.1, qy + 5 + r * 5.1, 5.2, 5.2); pismo('pokaż kod', qx + 33, qy + 76, 13, KR, 700, 'center', 66);
    for (let r = 0; r < 3; r++) for (let c = 0; c < 9; c++) { g.fillStyle = '#0b0c0d'; g.beginPath(); g.arc(cx - 78 + c * 7, a + b - 20 + r * 6, 1.6, 0, 7); g.fill(); } // głośnik
  }
  prost(0, SY, 1024, SH, CZ); g.font = `900 92px ${KROJ}`; pismo('OutPost', 378, SY + SH / 2 + 4, 92, ZO, 900, 'left', 344); znak(g, 325, SY + SH / 2 + 2, 26); pismo('paczka odlatuje', 790, SY + SH / 2 + 4, 25, '#f3f0e6', 700, 'left', 200); pismo('całą dobę', 34, SY + SH / 2 + 4, 25, '#f3f0e6', 700, 'left', 200);
  const na = (k, f) => { const [a, b, w, h] = POLE[k]; g.save(); g.beginPath(); g.rect(a, b, w, h); g.clip(); g.translate(a, b); f(w, h); g.restore(); };
  na('ekran', (w, h) => { prost(0, 0, w, h, KR); prost(0, 0, w, 50, ZO); znak(g, 40, 27, 17); pismo('Dzień dobry!', 76, 27, 25, CZ, 800, 'left'); pismo('12:47', w - 12, 27, 18, CZ, 700, 'right');
    [['Odbieram', 'mam kod'], ['Nadaję', 'mam karton'], ['Zwracam', 'mam żal']].forEach(([t, o], j) => { const y = 62 + j * 54; obly(12, y, w - 24, 46, j ? '#dedaca' : CZ, 9); pismo(t, 62, y + 24, 23, j ? CZ : ZO, 800, 'left'); pismo(o, w - 26, y + 24, 15, j ? '#5b5a52' : '#d9d4c0', 600, 'right'); const c = j ? CZ : ZO, m = y + 23; if (j < 2) { const s = j ? -1 : 1; kreska([[36, m - 10 * s], [36, m + 6 * s]], c, 4); kreska([[28, m - 1 * s], [36, m + 7 * s], [44, m - 1 * s]], c, 4); kreska([[25, m + 13], [47, m + 13]], c, 4); } else { kreska([[46, m + 9], [46, m - 3], [28, m - 3]], c, 4); kreska([[34, m - 10], [27, m - 3], [34, m + 4]], c, 4); } });
    pismo('wolne skrytki: 9     mówię po polsku i trochę po paczkowemu', w / 2, h - 16, 11, '#5b5a52', 600, 'center', w - 24); });
  na('znaczek', (w, h) => { prost(0, 0, w, h, CZ); obly(8, 8, w - 16, h - 16, '#f2bd10', 14); obly(20, 20, w - 40, 128, CZ, 8); znak(g, w / 2, 86, 46); pismo('OutPost', w / 2, 178, 50, CZ, 900, 'center', w - 44); pismo('paczka odlatuje', w / 2, 220, 22, CZ, 700, 'center', w - 44); });
  na('kratka', (w, h) => { prost(0, 0, w, h, '#a87c08'); for (let i = 0; i < 9; i++) { prost(8, 8 + i * 11, w - 16, 7, '#0c0b08'); prost(8, 13 + i * 11, w - 16, 2, '#d9a410'); } });
  na('instrukcja', (w, h) => { prost(0, 0, w, h, '#f6f4ec'); prost(0, 0, w, 24, CZ); pismo('jak odebrać', w / 2, 13, 14, ZO, 800); [['1', 'dotknij ekranu'], ['2', 'wpisz kod albo pokaż telefon'], ['3', 'otwórz, wyjmij, zamknij'], ['4', 'karton zabierz ze sobą']].forEach(([n, t], i) => { obly(10, 33 + i * 26, 20, 20, ZO, 10); pismo(n, 20, 43.5 + i * 26, 13, CZ, 800); pismo(t, 38, 43.5 + i * 26, 12.5, '#2a2d30', 600, 'left', w - 46); }); });
  na('kamera', (w, h) => { obly(3, 3, w - 6, h - 6, '#1f5fa8', 10); obly(24, 32, 46, 26, '#fff', 5); kreska([[70, 40], [86, 32], [86, 58], [70, 50]], '#fff', 5); pismo('patrzymy', w / 2, 76, 14, '#fff', 700); pismo('na paczki', w / 2, 92, 14, '#fff', 700); });
  na('wlepka', (w, h) => { prost(0, 0, w, h, '#c4c7ca'); g.translate(w / 2, h / 2); g.rotate(-0.09); obly(-54, -42, 108, 84, '#d23a6b', 8); pismo('nie mieszkam', 0, -16, 15, '#fff', 800, 'center', 98); pismo('w skrytce', 0, 4, 17, '#fff', 800); pismo('kot z nr 13', 0, 26, 11, '#ffd9e5', 600); });
  na('numer', (w, h) => { prost(0, 0, w, h, '#f2bd10'); obly(4, 4, w - 8, h - 8, CZ, 6); pismo('WAW 37 OP', w / 2, 24, 23, ZO, 800); pismo('awaria: 22 000 00 37', w / 2, 47, 13, KR, 600); });
  na('czytnik', (w, h) => { prost(0, 0, w, h, '#0c0d0e'); prost(8, 6, 56, 17, '#3c8f5a'); pismo('gotowe', 36, 15, 11, '#0c1f13', 800); for (let r = 0; r < 4; r++) for (let c = 0; c < 3; c++) { obly(10 + c * 18, 28 + r * 10.4, 15, 8, r === 3 && c !== 1 ? (c ? '#2f8a4c' : '#b3372e') : '#767c82', 2); if (r < 3) pismo(String(r * 3 + c + 1), 17.5 + c * 18, 32.4 + r * 10.4, 7, '#101214', 800); } });
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
let druk;
export function nadrukMaterial() {
  if (druk) return druk; druk = new THREE.MeshLambertMaterial({ vertexColors: true, map: rysuj(), polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 });
  druk.onBeforeCompile = (sh) => { withMaterial(sh); sh.uniforms.uLamps = worldUniforms.uLamps; sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float aGlow; varying float vGlow;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvGlow = aGlow;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uLamps; varying float vGlow;').replace('#include <opaque_fragment>', 'outgoingLight += diffuseColor.rgb * (vGlow < 0. ? -vGlow * uLamps * vec3(1., 0.95, 0.86) : vec3(vGlow * (0.28 + 0.75 * uLamps)));\n#include <opaque_fragment>'); };
  druk.customProgramCacheKey = () => 'paczkomat'; return druk;
}
