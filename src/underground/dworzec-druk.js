// Napisy na peronach i w galerii dworca: jeden atlas rysowany kodem. Układ i barwy tablic ze zdjęć (docs/referencje-dworzec-perony.md), pociągi i godziny zmyślone.
import * as THREE from 'three';

const W = 2048, H = 1024, NAVY = '#141f86', DEEP = '#101a5c';
const row = (i, h = 96) => [0, i * 100, 1020, h];
export const CELL = {
  peron: (n) => [1026, (n - 1) * 100, 1020, 96], track: (tor) => row(tor - 1, 96),
  hala: [1026, 400, 1020, 96], perony: [1026, 500, 1020, 96], nazwa: [1026, 600, 1020, 96], na: (n) => [((n - 1) % 4) * 256, 804, 252, 96],
  ekran: (n) => [1026 + ((n - 1) % 4) * 255, 704, 252, 150], zegar: [1026, 860, 150, 150], wyjscie: [1180, 860, 300, 100],
};
const PERON = { 1: 2, 2: 3, 3: 2, 4: 3, 5: 1, 6: 4, 7: 1, 8: 4 };
const TRAINS = [['8:05', 'Kraków Główny', 'EIP 1301'], ['8:12', 'Gdynia Główna', 'IC 5106'], ['8:20', 'Poznań Główny', 'IC 8112'], ['8:31', 'Lublin Główny', 'TLK 2101']];

function atlas() {
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d'); g.fillStyle = NAVY; g.fillRect(0, 0, W, H); g.textBaseline = 'middle';
  const text = (s, x, y, px, { it = false, w = 700, al = 'left', c = '#fff' } = {}) => { g.font = `${it ? 'italic ' : ''}${w} ${px}px "Helvetica Neue", Arial, sans-serif`; g.textAlign = al; g.fillStyle = c; g.fillText(s, x, y); return g.measureText(s).width; };
  for (let n = 1; n <= 4; n++) {
    const [x, y] = CELL.peron(n); text(String(n), x + 330, y + 50, 92); text('peron', x + 400, y + 54, 50, { w: 500 }); text('platform', x + 550, y + 54, 50, { it: true });
    const [a, b, w, h] = CELL.ekran(n), t = TRAINS[n - 1]; g.fillStyle = '#07133a'; g.fillRect(a, b, w, h); for (const k of [0, 1]) { g.fillStyle = k ? '#0f7fd6' : '#1590ea'; g.fillRect(a + 8, b + 10 + k * 68, w - 16, 62); } text(t[0], a + 14, b + 30, 28); text(t[1], a + 82, b + 30, 21); text(t[2], a + 82, b + 56, 15, { w: 500 }); text('sektory 1 2 3 4', a + 14, b + 96, 16, { w: 500 }); text('miejscówki w kasie', a + 14, b + 120, 15, { w: 500 });
    const [p, q, r, s] = CELL.na(n); g.fillStyle = NAVY; g.fillRect(p, q, r, s); text('↓', p + 20, q + 50, 60); text(String(n), p + 105, q + 50, 78); text('peron', p + 155, q + 54, 28, { w: 500 });
  }
  for (let t = 1; t <= 8; t++) { const [x, y] = CELL.track(t); text(String(t), x + 40, y + 50, 84); text('tor', x + 110, y + 54, 42, { w: 500 }); text('track', x + 185, y + 54, 42, { it: true }); text('platform', x + 860, y + 54, 42, { it: true, al: 'right' }); text('peron', x + 670, y + 54, 42, { w: 500, al: 'right' }); text(String(PERON[t]), x + 980, y + 50, 84, { al: 'right' }); }
  { const [x, y] = CELL.hala; text('↑', x + 24, y + 50, 72); text('hala główna, kasy', x + 120, y + 34, 40); text('main hall, tickets', x + 120, y + 74, 30, { it: true, w: 500 }); }
  { const [x, y] = CELL.perony; text('perony', x + 60, y + 34, 40); text('platforms', x + 60, y + 74, 30, { it: true, w: 500 }); text('1–4', x + 300, y + 50, 84); text('↓', x + 930, y + 50, 72); }
  { const [x, y, w, h] = CELL.nazwa; g.fillStyle = DEEP; g.fillRect(x, y, w, h); text('WARSZAWA CENTRALNA', x + w / 2, y + 52, 70, { al: 'center' }); }
  { const [x, y, w, h] = CELL.wyjscie; g.fillStyle = '#118a4a'; g.fillRect(x, y, w, h); text('wyjście ↑', x + w / 2, y + 52, 50, { al: 'center' }); }
  { const [x, y, w] = CELL.zegar, c = w / 2; g.fillStyle = '#d9dbd8'; g.fillRect(x, y, w, w); g.translate(x + c, y + c); g.strokeStyle = g.fillStyle = '#16181a'; for (let i = 0; i < 12; i++) { g.rotate(Math.PI / 6); g.fillRect(-3, -66, 6, 14); } for (const [a, l, q] of [[4.2, 40, 9], [1.0, 58, 6]]) { g.save(); g.rotate(a); g.fillRect(-q / 2, -l, q, l + 8); g.restore(); } g.setTransform(1, 0, 0, 1, 0, 0); }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}

// Tabliczki: czworokąty o rogach [lewy dół, prawy dół, prawa góra, lewa góra] w metrach świata.
export class Plates {
  constructor() { this.p = []; this.n = []; this.t = []; this.i = []; }
  quad(q, n, [x, y, w, h]) { const k = this.p.length / 3, a = (x + 1) / W, b = (x + w - 1) / W, c = 1 - (y + h - 1) / H, d = 1 - (y + 1) / H; q.forEach((v) => { this.p.push(...v); this.n.push(...n); }); this.t.push(a, c, b, c, b, d, a, d); this.i.push(k, k + 1, k + 2, k, k + 2, k + 3); }
  mesh() {
    const g = new THREE.BufferGeometry(), A = (l, n) => new THREE.Float32BufferAttribute(l, n); g.setAttribute('position', A(this.p, 3)); g.setAttribute('normal', A(this.n, 3)); g.setAttribute('uv', A(this.t, 2)); g.setIndex(this.i); g.computeBoundingSphere();
    const map = atlas(); return new THREE.Mesh(g, new THREE.MeshLambertMaterial({ map, emissiveMap: map, emissive: 0xffffff, emissiveIntensity: 0.5 }));
  }
}
