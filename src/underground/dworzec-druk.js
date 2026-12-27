// Napisy na peronach i w galerii dworca: jeden atlas rysowany kodem. Układ i barwy tablic ze zdjęć (docs/referencje-dworzec-perony.md), pociągi i godziny zmyślone.
import * as THREE from 'three';
import { FRAKCJE } from './dworzec-kosz.js';

const W = 2048, H = 1024, NAVY = '#141f86', DEEP = '#101a5c';
const row = (i, h = 96) => [0, i * 100, 1020, h];
export const CELL = {
  peron: (n) => [1026, (n - 1) * 100, 1020, 96], track: (tor) => row(tor - 1, 96),
  hala: [1026, 400, 1020, 96], perony: [1026, 500, 1020, 96], nazwa: [1026, 600, 1020, 96], na: (n) => [((n - 1) % 4) * 256, 804, 252, 96],
  zegar: [1026, 860, 150, 150], wyjscie: [1180, 860, 300, 100], kosz: (i) => [i * 128, 902, 124, 120],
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
  FRAKCJE.forEach(([, tlo, c, a, b], i) => { const [x, y, w, h] = CELL.kosz(i); g.fillStyle = tlo; g.fillRect(x, y, w, h); text(a, x + w / 2, y + 46, 27, { al: 'center', c }); text(b, x + w / 2, y + 76, 21, { al: 'center', c, w: 500 }); });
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

const clock = () => { const d = new Date(); return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`; };
// Ekrany nad krawędziami: osiem pól, po jednym na tor; odrysowywane tylko po zmianie treści.
export const screen = (tor) => [((tor - 1) % 4) * 512, tor > 4 ? 300 : 0, 512, 300];
export class Screens {
  constructor() { this.cv = document.createElement('canvas'); this.cv.width = 2048; this.cv.height = 600; this.t = new THREE.CanvasTexture(this.cv); this.t.userData.zmienna = true; this.t.colorSpace = THREE.SRGBColorSpace; this.t.anisotropy = 8; this.last = []; }
  update(sim) {
    const time = clock(); let dirty = false;
    for (let tor = 1; tor <= 8; tor++) {
      const [a, b] = sim.board(tor), key = [a.name, a.state, a.min, b.name, b.min, a.at, b.at, time].join(); if (this.last[tor] === key) continue; this.last[tor] = key; dirty = true;
      const g = this.cv.getContext('2d'), [x, y, w, h] = screen(tor), text = (s, u, v, px, c = '#fff', al = 'left', max = 480, wt = 700) => { g.font = `${wt} ${px}px "Helvetica Neue", Arial, sans-serif`; g.textAlign = al; g.textBaseline = 'middle'; g.fillStyle = c; g.fillText(s, x + u, y + v, max); };
      g.fillStyle = '#07133a'; g.fillRect(x, y, w, h); g.fillStyle = '#1458c8'; g.fillRect(x + 8, y + 8, w - 16, 184); g.fillStyle = '#0d2f7a'; g.fillRect(x + 8, y + 200, w - 16, 58);
      text(a.at, 22, 44, 54); text(a.name, w - 22, 32, 28, '#cfe0ff', 'right', 260); text(a.firm, w - 22, 62, 20, '#cfe0ff', 'right', 260, 500); text(a.to, 22, 104, 50); text(a.via, 22, 150, 25, '#dbe6ff', 'left', 468, 500);
      text(b.at, 22, 230, 30); text(b.to, 122, 230, 28, '#fff', 'left', 230); text(b.name, w - 22, 230, 22, '#cfe0ff', 'right', 130, 500);
      text(a.late ? `${a.state} · opóźnienie ${a.late} min` : a.state, 22, 279, 25, '#ffd24a', 'left', 370); text(time, w - 22, 279, 26, '#fff', 'right');
    }
    if (dirty) this.t.needsUpdate = true;
  }
}

// Tablica odjazdów w hali: 18 najbliższych pociągów w dwóch polach po 9 wierszy, z tego samego rozkładu co ekrany na peronach.
export const HALL_CELL = [[0, 0, 1024, 512], [1024, 0, 1024, 512], [0, 516, 512, 744]];
export class HallBoard {
  constructor() { this.cv = document.createElement('canvas'); this.cv.width = 2048; this.cv.height = 1264; this.t = new THREE.CanvasTexture(this.cv); this.t.userData.zmienna = true; this.t.colorSpace = THREE.SRGBColorSpace; this.t.anisotropy = 8; this.wait = 0; }
  update(sim, dt) {
    if ((this.wait -= dt) > 0) return; this.wait = 0.5; const time = clock(), list = sim.departures(18), key = time + list.map((k) => k.name + k.at + k.here).join(); if (key === this.last) return; this.last = key;
    const g = this.cv.getContext('2d'), fill = (c, x, y, w, h) => { g.fillStyle = c; g.fillRect(x, y, w, h); }, text = (s, x, y, px, c = '#fff', al = 'left', max = 400, wt = 700) => { g.font = `${wt} ${px}px "Avenir Next", "Helvetica Neue", Arial, sans-serif`; g.textAlign = al; g.fillStyle = c; g.fillText(s, x, y, max); }; g.textBaseline = 'middle';
    HALL_CELL.slice(0, 2).forEach(([x, , w, h], b) => {
      fill('#10141c', x, 0, w, h); text('Odjazdy', x + 26, 26, 38, '#f0b13c'); text('Departures', x + 200, 28, 30, '#f0b13c', 'left', 400, 500); text(time, x + w - 26, 26, 40, '#fff', 'right'); text('przez', x + 590, 52, 15, '#9fb2dc', 'left', 200, 500); text('peron', x + 853, 52, 15, '#9fb2dc', 'center', 80, 500); text('tor', x + 925, 52, 15, '#9fb2dc', 'center', 80, 500);
      for (let i = 0; i < 9; i++) { const k = list[b * 9 + i], y = 62 + i * 49.5, q = y + 24; fill(k.here ? '#0d7a3e' : i % 2 ? '#1246c4' : '#1a58e0', x + 12, y, w - 24, 46.5); text(k.at, x + 26, q, 36); fill('#e8edf8', x + 138, y + 10, 104, 27); text(k.name, x + 190, q, 20, '#143a94', 'center', 98); text(k.to, x + 258, q, 33, '#fff', 'left', 320); text(k.via, x + 590, q, 20, '#dbe6ff', 'left', 228, 500); text(String(k.platform), x + 853, q, 34, '#fff', 'center'); text(String(k.tor), x + 925, q, 28, '#dbe6ff', 'center', 60, 500); if (k.here || k.late) text(k.here ? 'stoi' : `+${k.late}′`, x + w - 18, q, 22, '#ffe07a', 'right', 50); }
    });
    const [x, y, w, h] = HALL_CELL[2]; fill('#10141c', x, y, w, h); text('Odjazdy', x + 18, y + 30, 36, '#f0b13c'); text(time, x + w - 18, y + 30, 36, '#fff', 'right'); text('peron', x + w - 18, y + 62, 17, '#9fb2dc', 'right', 80, 500); // słupek: 12 najbliższych
    for (let i = 0; i < 12; i++) { const k = list[i], v = y + 74 + i * 55.5, q = v + 27; fill(k.here ? '#0d7a3e' : i % 2 ? '#1246c4' : '#1a58e0', x + 8, v, w - 16, 52); text(k.at, x + 18, q, 33); text(k.to, x + 118, q - 8, 28, '#fff', 'left', 310); text(k.name, x + 118, q + 15, 15, '#dbe6ff', 'left', 150, 500); if (k.late) text(`opóźnienie ${k.late} min`, x + 270, q + 15, 15, '#ffe07a', 'left', 170); text(String(k.platform), x + w - 26, q, 34, '#fff', 'right'); }
    this.t.needsUpdate = true;
  }
}
