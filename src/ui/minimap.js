import { unpack } from '../data/load.js';

const COLORS = { ground: '#d9d5cb', grass: '#b4cb9a', pitch: '#cbb994', plaza: '#e6e1d6', parking: '#c9c8c6', water: '#93bdd1', path: '#ece8de', road: '#ffffff', minor: '#f1eee8', building: '#a79f92', landmark: '#6d6459', rail: '#8d8984' };

// Mapa miasta rysowana raz na dużym płótnie; co klatkę kopiujemy tylko wycinek wokół gracza. Północ u góry.
export class Minimap {
  constructor(canvas, city, landmarkGroups, { span = 420 } = {}) {
    this.canvas = canvas; this.ctx = canvas.getContext('2d'); this.b = city.bounds; this.span = span;
    this.scale = 1.4;
    const { minX, minZ, maxX, maxZ } = this.b, c = (this.map = document.createElement('canvas'));
    c.width = Math.ceil((maxX - minX) * this.scale); c.height = Math.ceil((maxZ - minZ) * this.scale);
    const g = c.getContext('2d'), tiles = Object.values(city.tiles);
    g.fillStyle = COLORS.ground; g.fillRect(0, 0, c.width, c.height);
    g.setTransform(this.scale, 0, 0, this.scale, -minX * this.scale, -minZ * this.scale);
    g.lineCap = g.lineJoin = 'round';
    const trace = (pts, close) => { pts.forEach(([x, z], i) => (i ? g.lineTo(x, z) : g.moveTo(x, z))); if (close) g.closePath(); };
    const line = (f, w, col) => { g.beginPath(); trace(unpack(f)); g.lineWidth = w; g.strokeStyle = col; g.stroke(); };
    for (const t of tiles) for (const a of t.areas) { g.beginPath(); a.r.forEach((r) => trace(unpack(r), true)); g.fillStyle = COLORS[a.k]; g.fill('evenodd'); }
    for (const t of tiles) for (const p of t.paths) line(p.p, p.w / 100, COLORS.path);
    for (const minor of [1, undefined]) for (const t of tiles) for (const r of t.roads) if (r.m === minor) line(r.p, r.w / 100 + 1, minor ? COLORS.minor : COLORS.road);
    for (const t of tiles) for (const r of t.rails) line(r, 0.8, COLORS.rail);
    for (const t of tiles) for (const b of t.buildings) {
      if (b.k || b.y0 > 800) continue;
      g.beginPath(); b.r.forEach((r) => trace(unpack(r), true));
      g.fillStyle = landmarkGroups.has(b.g) ? COLORS.landmark : COLORS.building; g.fill('evenodd');
    }
  }
  draw(x, z, yaw, altitude) {
    const { ctx, canvas } = this, W = canvas.width, span = this.span * (altitude > 40 ? 2 : 1), k = W / span;
    if (!this.low?.(ctx, x, z, W / 160, altitude)) { // pod ziemią mapę korytarzy rysuje underground/index.js
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = COLORS.ground; ctx.fillRect(0, 0, W, W);
    ctx.setTransform(k / this.scale, 0, 0, k / this.scale, W / 2 - (x - this.b.minX) * k, W / 2 - (z - this.b.minZ) * k);
    ctx.drawImage(this.map, 0, 0);
    }
    ctx.setTransform(1, 0, 0, 1, W / 2, W / 2); ctx.rotate(-yaw);
    const s = W / 200;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, 46 * s, -Math.PI / 2 - 0.6, -Math.PI / 2 + 0.6); ctx.closePath(); ctx.fillStyle = 'rgba(20,60,130,.16)'; ctx.fill();
    ctx.beginPath(); ctx.moveTo(0, -10 * s); ctx.lineTo(7 * s, 8 * s); ctx.lineTo(0, 4 * s); ctx.lineTo(-7 * s, 8 * s); ctx.closePath();
    ctx.fillStyle = '#c8102e'; ctx.strokeStyle = '#fff'; ctx.lineWidth = 2 * s; ctx.stroke(); ctx.fill();
  }
}
