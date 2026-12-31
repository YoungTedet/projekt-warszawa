// Banery między kolumnami portyku głównego i Teatru Dramatycznego (układ i barwy ze zdjęć z 2026 r., treść zmyślona).
import * as THREE from 'three';

const BW = 256, BH = 1000, KROJ = '"Avenir Next", "Trebuchet MS", Verdana, sans-serif';
const pisz = (g, t, x, y, px, kolor, waga = 700, max = BW - 28, gdzie = 'center') => { g.fillStyle = kolor; g.textAlign = gdzie; g.font = `${waga} ${px}px ${KROJ}`; g.fillText(t, x, y, max); };
// Pałac z prostych brył: człony wieży, iglica i boczne wieżyczki.
function palac(g, cx, y, s, jasny, ciemny) {
  for (const [w, h, d] of [[200, 46, 0], [120, 110, 46], [84, 190, 156], [54, 60, 346], [30, 40, 406], [10, 90, 446]]) { g.fillStyle = jasny; g.fillRect(cx - (w / 2) * s, y - (d + h) * s, w * s, h * s); g.fillStyle = ciemny; g.fillRect(cx + w * 0.12 * s, y - (d + h) * s, w * 0.38 * s, h * s); }
  for (const k of [-1, 1]) { g.fillStyle = k < 0 ? jasny : ciemny; g.fillRect(cx + k * 52 * s - 11 * s, y - 190 * s, 22 * s, 50 * s); g.fillRect(cx + k * 34 * s - 7 * s, y - 380 * s, 14 * s, 44 * s); }
  g.fillStyle = 'rgba(255,214,120,0.9)'; for (let i = 0; i < 6; i++) for (let j = 0; j < 13; j++) if ((i * 7 + j * 5) % 4) g.fillRect(cx + (-34 + i * 12) * s, y - (176 + j * 13) * s, 5 * s, 7 * s);
}
const RYSUNKI = [
  (g) => { // Lato pod Iglicą
    const n = g.createLinearGradient(0, 0, 0, BH); n.addColorStop(0, '#17284a'); n.addColorStop(0.3, '#8d3b46'); n.addColorStop(0.62, '#f0883a'); n.addColorStop(1, '#f6b04a'); g.fillStyle = n; g.fillRect(0, 0, BW, BH);
    g.fillStyle = '#ffd98a'; g.beginPath(); g.arc(186, 330, 62, 0, 7); g.fill(); palac(g, 118, 760, 1.05, '#f7a64a', '#b9502c');
    g.fillStyle = '#17284a'; g.beginPath(); g.moveTo(0, 770); for (let x = 0; x <= BW; x += 16) g.lineTo(x, 742 + 16 * Math.sin(x * 0.09) - 10 * Math.cos(x * 0.21)); g.lineTo(BW, BH); g.lineTo(0, BH); g.fill();
    pisz(g, 'LATO', 128, 836, 66, '#ffd98a', 800); pisz(g, 'POD IGLICĄ', 128, 886, 36, '#ffffff'); pisz(g, 'leżaki · kino · gołębie', 128, 936, 20, '#f6b04a', 500);
  },
  (g) => { // spis miejsc
    g.fillStyle = '#20443c'; g.fillRect(0, 0, BW, BH); palac(g, 128, 150, 0.2, '#e8e3d4', '#b9c1b2'); pisz(g, 'PAŁAC KULTURY', 128, 206, 25, '#e8e3d4'); pisz(g, 'I NAUKI', 128, 236, 25, '#e8e3d4'); pisz(g, 'CO JEST W ŚRODKU', 128, 276, 17, '#a9bcae', 500);
    ['taras widokowy', 'cztery teatry', 'kino', 'basen', 'muzea', 'koty w piwnicy'].forEach((t, i) => { const y = 350 + i * 98; g.strokeStyle = '#e8e3d4'; g.lineWidth = 4; g.beginPath(); g.arc(128, y, 24, 0, 7); g.stroke(); pisz(g, String(i + 1), 128, y + 9, 26, '#e8e3d4'); pisz(g, t, 128, y + 54, 22, '#e8e3d4', 500); });
  },
  (g) => { // Teatr 6½ piętro
    g.fillStyle = '#d3245f'; g.fillRect(0, 0, BW, BH); pisz(g, 'Teatr', 128, 170, 64, '#ffffff'); pisz(g, '6', 100, 500, 330, '#ffffff', 800); pisz(g, '½', 212, 400, 96, '#ffffff', 800); pisz(g, 'piętro', 128, 620, 60, '#ffffff'); pisz(g, 'winda nie dojeżdża', 128, 668, 20, '#ffd3e0', 500);
    g.fillStyle = '#ffffff'; for (let i = 0; i < 7; i++) g.fillRect(30 + i * 28, 900 - i * 26, 30, 7), g.fillRect(53 + i * 28, 874 - i * 26, 7, 30);
  },
  (g) => { // uczelnia, napis pionowy
    g.fillStyle = '#26344b'; g.fillRect(0, 0, BW, BH); g.save(); g.translate(BW / 2, 90); g.rotate(Math.PI / 2); pisz(g, 'Uniwersytet', 0, 6, 100, '#ffffff', 600, 800, 'left'); pisz(g, 'Windy i Schodów', 0, 84, 62, '#9fb4d0', 500, 800, 'left'); g.restore(); g.fillStyle = '#ffffff'; g.fillRect(150, 40, 60, 10); g.fillRect(150, 40, 10, 34); g.fillStyle = '#c9d3df'; g.fillRect(0, 925, BW, 75); pisz(g, 'rekrutacja: XII piętro', 128, 970, 21, '#26344b', 600);
  },
  (g) => { // wystawa kabli
    g.fillStyle = '#bfe2ee'; g.fillRect(0, 0, BW, BH); pisz(g, 'wystawa', 128, 120, 52, '#1d5d86'); pisz(g, 'KABLI', 128, 196, 78, '#d2452f', 800); pisz(g, 'z szuflady', 128, 244, 36, '#1d5d86');
    g.lineCap = 'round'; ['#20242a', '#d2452f', '#1d5d86', '#e9b23b', '#4d8a58'].forEach((k, i) => { g.strokeStyle = k; g.lineWidth = 13; g.beginPath(); g.moveTo(40 + i * 42, 300); g.bezierCurveTo(240 - i * 50, 420, i * 60, 520, 128 + (i - 2) * 26, 600); g.bezierCurveTo(260 - i * 40, 680, i * 50, 720, 48 + i * 40, 780); g.stroke(); g.fillStyle = k; g.fillRect(34 + i * 40, 780, 28, 34); });
    pisz(g, 'żaden nie pasuje', 128, 880, 25, '#1d5d86', 600); pisz(g, 'sala Rudniewa bis', 128, 940, 22, '#1d5d86', 500);
  },
  (g) => { g.fillStyle = '#e9e2d0'; g.fillRect(0, 0, BW, BH); pisz(g, 'GOŁĘBIE', 128, 130, 50, '#1b1b1b', 800); pisz(g, 'W WARSZAWIE', 128, 176, 30, '#b3261e'); for (let i = 0; i < 9; i++) { const x = 60 + (i % 3) * 66, y = 330 + Math.floor(i / 3) * 150, s = i === 4 ? '#b3261e' : '#1b1b1b'; g.fillStyle = s; g.beginPath(); g.ellipse(x, y, 30, 19, -0.25, 0, 7); g.fill(); g.beginPath(); g.arc(x + 25, y - 22, 11, 0, 7); g.fill(); g.beginPath(); g.moveTo(x - 24, y); g.lineTo(x - 48, y + 16); g.lineTo(x - 18, y + 12); g.fill(); g.fillRect(x - 3, y + 16, 3, 18); g.fillRect(x + 6, y + 16, 3, 18); } pisz(g, 'dramat w trzech okruchach', 128, 850, 20, '#1b1b1b', 600); },
  (g) => { g.fillStyle = '#16181d'; g.fillRect(0, 0, BW, BH); pisz(g, 'JEDEN DZIEŃ', 128, 140, 38, '#f2d03c', 800); pisz(g, 'w kolejce', 128, 190, 38, '#ffffff', 600); pisz(g, 'do okienka', 128, 234, 38, '#ffffff', 600); for (let i = 0; i < 6; i++) { const y = 780 - i * 78, s = 1 - i * 0.12, x = 74 + i * 22; g.fillStyle = `hsl(48,${85 - i * 12}%,${62 - i * 7}%)`; g.beginPath(); g.arc(x, y - 78 * s, 21 * s, 0, 7); g.fill(); g.fillRect(x - 26 * s, y - 54 * s, 52 * s, 100 * s); } pisz(g, 'numerek 746', 128, 890, 30, '#f2d03c', 700); },
  (g) => { g.fillStyle = '#c9512f'; g.fillRect(0, 0, BW, BH); g.fillStyle = '#e8dcc6'; g.beginPath(); g.moveTo(0, 300); for (const [x, y] of [[40, 340], [90, 290], [130, 370], [170, 310], [220, 380], [256, 330], [256, 720], [200, 690], [160, 760], [100, 700], [50, 770], [0, 710]]) g.lineTo(x, y); g.fill(); g.strokeStyle = '#7d5a42'; g.lineWidth = 4; g.beginPath(); g.moveTo(60, 330); g.lineTo(110, 460); g.lineTo(80, 540); g.lineTo(150, 700); g.moveTo(110, 460); g.lineTo(190, 500); g.stroke(); pisz(g, 'TYNK', 128, 190, 92, '#ffffff', 800); pisz(g, 'komedia odpadająca', 128, 850, 23, '#ffffff', 600); pisz(g, 'premiera po remoncie', 128, 890, 20, '#ffd9c4', 500); },
];

// c = Carver w osiach Pałacu; każda pozycja: [numer rysunku, strona czytania, płaszczyzna, środek, dół, góra, szerokość].
export function banery(c, worldUniforms, LISTA) {
  const cv = document.createElement('canvas'); cv.width = BW * RYSUNKI.length; cv.height = 1024; const g = cv.getContext('2d');
  RYSUNKI.forEach((r, i) => { g.save(); g.translate(i * BW, 0); g.beginPath(); g.rect(0, 0, BW, 1024); g.clip(); g.scale(1, 1024 / BH); r(g); g.restore(); });
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  const p = [], n = [], uv = [], idx = [], N = 8;
  for (const [i, dir, plane, t0, y0, y1, w] of LISTA) for (const tyl of [0, 1]) { // płótno lekko wydęte, zadrukowane z obu stron
    const ns = dir === 'S' || dir === 'N', s = (dir === 'S' || dir === 'W' ? 1 : -1) * (tyl ? -1 : 1), way = (dir === 'W' || dir === 'N' ? 1 : -1) * (tyl ? -1 : 1), b = p.length / 3;
    for (let k = 0; k <= N; k++) for (const q of [0, 1]) {
      const v = k / N, a = t0 + way * (q - 0.5) * w, o = plane + 0.07 * Math.sin(v * 3.14159 + i) + s * 0.006, [x, z] = ns ? c.world(o, a) : c.world(a, o), [nx, nz] = ns ? [s, 0] : [0, s];
      p.push(x, y0 + (y1 - y0) * v, z); n.push(nx * c.c - nz * c.s, 0, nx * c.s + nz * c.c); uv.push((i + 0.004 + q * 0.992) / RYSUNKI.length, v);
    }
    for (let k = 0; k < N; k++) { const a = b + k * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  }
  const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); G.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); G.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); G.setIndex(idx); G.computeBoundingSphere();
  const mat = new THREE.MeshLambertMaterial({ map: t });
  mat.onBeforeCompile = (sh) => { sh.uniforms.uLamps = worldUniforms.uLamps; sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uLamps;').replace('#include <opaque_fragment>', 'outgoingLight += diffuseColor.rgb * uLamps * 0.14;\n#include <opaque_fragment>'); };
  const m = new THREE.Mesh(G, mat); m.name = 'banery Pałacu'; m.castShadow = m.receiveShadow = true; m.boundingSphere = G.boundingSphere; m.userData.lod = { at: 280, near: G, far: null }; return m;
}
