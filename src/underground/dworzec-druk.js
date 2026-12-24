// Napisy na peronach i w galerii dworca: jeden atlas rysowany kodem. Układ i barwy tablic ze zdjęć (docs/referencje-dworzec-perony.md), pociągi i godziny zmyślone.
import * as THREE from 'three';

const W = 2048, H = 1024, NAVY = '#141f86', DEEP = '#101a5c';
const row = (i, h = 96) => [0, i * 100, 1020, h];
export const CELL = {
  peron: (n) => [1026, (n - 1) * 100, 1020, 96], track: (tor) => row(tor - 1, 96),
  hala: [1026, 400, 1020, 96], perony: [1026, 500, 1020, 96], nazwa: [1026, 600, 1020, 96], na: (n) => [((n - 1) % 4) * 256, 804, 252, 96],
  zegar: [1026, 860, 150, 150], wyjscie: [1180, 860, 300, 100],
};
const PERON = { 1: 2, 2: 3, 3: 2, 4: 3, 5: 1, 6: 4, 7: 1, 8: 4 };

function atlas() {
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d'); g.fillStyle = NAVY; g.fillRect(0, 0, W, H); g.textBaseline = 'middle';
  const text = (s, x, y, px, { it = false, w = 700, al = 'left', c = '#fff' } = {}) => { g.font = `${it ? 'italic ' : ''}${w} ${px}px "Helvetica Neue", Arial, sans-serif`; g.textAlign = al; g.fillStyle = c; g.fillText(s, x, y); return g.measureText(s).width; };
  for (let n = 1; n <= 4; n++) {
    const [x, y] = CELL.peron(n); text(String(n), x + 330, y + 50, 92); text('peron', x + 400, y + 54, 50, { w: 500 }); text('platform', x + 550, y + 54, 50, { it: true });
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
  constructor(w = W, h = H) { this.w = w; this.h = h; this.p = []; this.n = []; this.t = []; this.i = []; }
  quad(q, n, [x, y, w, h]) { const k = this.p.length / 3, a = (x + 1) / this.w, b = (x + w - 1) / this.w, c = 1 - (y + h - 1) / this.h, d = 1 - (y + 1) / this.h; q.forEach((v) => { this.p.push(...v); this.n.push(...n); }); this.t.push(a, c, b, c, b, d, a, d); this.i.push(k, k + 1, k + 2, k, k + 2, k + 3); }
  mesh(map = atlas()) {
    const g = new THREE.BufferGeometry(), A = (l, n) => new THREE.Float32BufferAttribute(l, n); g.setAttribute('position', A(this.p, 3)); g.setAttribute('normal', A(this.n, 3)); g.setAttribute('uv', A(this.t, 2)); g.setIndex(this.i); g.computeBoundingSphere();
    return new THREE.Mesh(g, new THREE.MeshLambertMaterial({ map, emissiveMap: map, emissive: 0xffffff, emissiveIntensity: 0.5 }));
  }
}

// Ekrany nad krawędziami: osiem pól, po jednym na tor; odrysowywane tylko po zmianie treści.
export const screen = (tor) => [((tor - 1) % 4) * 512, tor > 4 ? 300 : 0, 512, 300];
export class Screens {
  constructor() { this.cv = document.createElement('canvas'); this.cv.width = 2048; this.cv.height = 600; this.t = new THREE.CanvasTexture(this.cv); this.t.colorSpace = THREE.SRGBColorSpace; this.t.anisotropy = 8; this.last = []; }
  update(sim) {
    const now = new Date(), hm = (min) => { const m = (((now.getHours() * 60 + now.getMinutes() + min) % 1440) + 1440) % 1440; return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`; }; let dirty = false;
    for (let tor = 1; tor <= 8; tor++) {
      const [a, b] = sim.board(tor), key = [a.name, a.state, a.min, b.name, b.min, hm(0)].join(); if (this.last[tor] === key) continue; this.last[tor] = key; dirty = true;
      const g = this.cv.getContext('2d'), [x, y, w, h] = screen(tor), text = (s, u, v, px, c = '#fff', al = 'left', max = 480, wt = 700) => { g.font = `${wt} ${px}px "Helvetica Neue", Arial, sans-serif`; g.textAlign = al; g.textBaseline = 'middle'; g.fillStyle = c; g.fillText(s, x + u, y + v, max); };
      g.fillStyle = '#07133a'; g.fillRect(x, y, w, h); g.fillStyle = '#1458c8'; g.fillRect(x + 8, y + 8, w - 16, 184); g.fillStyle = '#0d2f7a'; g.fillRect(x + 8, y + 200, w - 16, 58);
      text(hm(a.min), 22, 44, 54); text(a.name, w - 22, 32, 28, '#cfe0ff', 'right', 260); text(a.firm, w - 22, 62, 20, '#cfe0ff', 'right', 260, 500); text(a.to, 22, 104, 50); text(a.via, 22, 150, 25, '#dbe6ff', 'left', 468, 500);
      text(hm(b.min), 22, 230, 30); text(b.to, 122, 230, 28, '#fff', 'left', 230); text(b.name, w - 22, 230, 22, '#cfe0ff', 'right', 130, 500);
      text(a.state, 22, 279, 25, '#ffd24a'); text(hm(0), w - 22, 279, 26, '#fff', 'right');
    }
    if (dirty) this.t.needsUpdate = true;
  }
}
