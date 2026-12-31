import { unpack } from '../data/load.js';

export const SIZE = 149; // średnica minimapy w pikselach ekranu; reszta wymiarów (kropka, N, pastylka) jest niezależna
const SPAN = 300, HIGH = 2; // szerokość widoku w metrach; z lotu powyżej 40 m tyle razy więcej
const SMALL = 220; // mniejszych budynków (m²) przy tej wielkości nie widać, więc ich nie rysujemy
const DAY = { ground: '#f3f0ea', grass: '#c9e6b8', pitch: '#b5dca4', plaza: '#ebe6dc', parking: '#e9e7e3', water: '#9fd4f2', casing: '#d9d4ca', minor: '#fff', road: '#fff', building: '#ddd6ca', landmark: '#cbbda5', dot: '#0a84ff', north: '#ff3b30', badge: '#fff', route: '#0a84ff', edge: '#fff' };
const NIGHT = { ground: '#242426', grass: '#20382a', pitch: '#24432f', plaza: '#2b2b2e', parking: '#29292b', water: '#173a55', casing: '#1b1b1d', minor: '#505055', road: '#6c6c72', building: '#38383c', landmark: '#5b5244', dot: '#0a84ff', north: '#ff6961', badge: '#3a3a3c', route: '#0a84ff', edge: '#0a3f7a' };
// Dwie karty, jedna za drugą, w polu ±8: ten sam znak ma minimapa i pinezka w Mapach (mapa.js).
// Znak zapytania: misja poboczna.
export const ZNAK_MISJI = 'M-4.200-2.800A4.200 4.200 0 1 1 1.900 .900C1.200 1.300 1.150 1.500 1.150 2.300H-1.250C-1.250 .600-.800-.200 .700-1.100A1.900 1.900 0 1 0-1.800-2.800ZM-1.550 5.100A1.500 1.500 0 1 0 1.450 5.100A1.500 1.500 0 1 0-1.550 5.100Z';
export const ZNAK_KART = 'M-5.6-2.6L-1.700-4.200-1.700 5.300-2.300 5.600Q-3 5.800-3.300 5.100L-6-1.500Q-6.200-2.300-5.600-2.600ZM0-6H5Q6-6 6-5V4.500Q6 5.500 5 5.500H0Q-1 5.500-1 4.500V-5Q-1-6 0-6ZM2.500-3L.700-.200 2.500 2.600 4.300-.200Z';
// Kamera: zadanie polega na nagrywaniu. Deska: wyzwanie na deskorolce.
export const ZNAK_KAMERY = 'M-5.200-4H1.200Q2.800-4 2.800-2.400V2.400Q2.800 4 1.200 4H-5.200Q-6.800 4-6.800 2.400V-2.400Q-6.800-4-5.200-4ZM3.900-1.300L6.400-3.200Q7.200-3.700 7.200-2.700V2.700Q7.200 3.700 6.400 3.200L3.900 1.300Z';
export const ZNAK_SKEJT = 'M5-3.600V-6.500H-2.600Q-5.600-6.500-5.600-3.600V-1.600Q-5.600 1.200-2.600 1.200H1.600Q2.600 1.200 2.600 2.100V2.700Q2.600 3.600 1.600 3.600H-5.200V6.500H2.400Q5.600 6.500 5.600 3.500V1.500Q5.600-1.600 2.400-1.600H-1.600Q-2.600-1.600-2.600-2.400V-2.800Q-2.600-3.600-1.600-3.600Z'; // litera S: gra w S.K.A.T.E.
export const ZNAK_DESKI = 'M-7.200-3Q-5.600-1.300-4-1.300H4Q5.600-1.300 7.200-3L8-1.700Q6.200 .9 4 .9H-4Q-6.200 .9-8-1.700ZM-4 1.500A1.800 1.800 0 1 0-3.900 1.500ZM4 1.500A1.800 1.800 0 1 0 4.100 1.500Z';
export const BARWY_ZADAN = { '?': '#ff7a1a', film: '#8a4fff', deska: '#00a39a', skejt: '#1c1c1e' }; // te same w Mapach (mapa.js)
// Lupa: okolica, którą trzeba przeszukać.
export const ZNAK_SZUKAJ = 'M-1.300-5.800A4.500 4.500 0 1 0 1.200 2.400L4.600 5.800 5.900 4.500 2.500 1.100A4.500 4.500 0 0 0-1.300-5.800ZM-1.300-4A2.700 2.700 0 1 1-1.300 1.400A2.700 2.700 0 1 1-1.300-4Z';
const area = (r) => { let s = 0; for (let i = 0, j = r.length - 1; i < r.length; j = i++) s += r[j][0] * r[i][1] - r[i][0] * r[j][1]; return Math.abs(s / 2); };

// Okrągła mapa obracana w stronę patrzenia. Miasto rysujemy raz na dużym płótnie (osobno dzień i noc), a w klatce tylko obracamy wycinek.
// `route` ([[x, z], …]) i `goal` ({ x, z }, z `r` także obszar do przeszukania) są dla misji; puste niczego nie rysują. Zmieniona droga musi być nową tablicą. `znaki` ([{ x, z }]) to stałe miejsca: stół z Warszawomonami i zadania, `typ` to '?' (bez deski), 'film' (nagrywanie) 'deska' (wyzwanie albo linia) lub 'skejt' (mecz S.K.A.T.E.). Poza widokiem czekają na brzegu, więc pokazują kierunek; z `blisko` widać je tylko w pobliżu.
export class Minimap {
  constructor(canvas, city, landmarkGroups, { size = SIZE, span = SPAN } = {}) {
    this.canvas = canvas; this.ctx = canvas.getContext('2d'); this.b = city.bounds; this.city = city; this.groups = landmarkGroups; this.span = span; this.scale = 1.4;
    this.box = canvas.parentElement; this.box.style.setProperty('--srednica', `${size}px`); this.maps = {}; this.route = null; this.goal = null; this.znaki = []; this.was = '';
    this.under = document.createElement('canvas'); this.lowCtx = this.under.getContext('2d'); this.fit(); addEventListener('resize', () => this.fit()); this.map(false);
  }
  // Rozdzielczość płótna według rzeczywistej wielkości na ekranie (małe okna zmniejszają mapę w CSS).
  fit() { this.css = this.canvas.clientWidth || SIZE; const W = Math.round(this.css * Math.min(3, Math.max(1, devicePixelRatio || 1))); this.was = ''; if (this.canvas.width === W) return; this.canvas.width = this.canvas.height = W; this.under.width = this.under.height = Math.ceil(W * 1.42); }
  map(night) {
    const key = night ? 'night' : 'day'; if (this.maps[key]) return this.maps[key];
    const C = night ? NIGHT : DAY, { minX, minZ, maxX, maxZ } = this.b, c = (this.maps[key] = document.createElement('canvas')), tiles = Object.values(this.city.tiles);
    c.width = Math.ceil((maxX - minX) * this.scale); c.height = Math.ceil((maxZ - minZ) * this.scale); const g = c.getContext('2d');
    g.fillStyle = C.ground; g.fillRect(0, 0, c.width, c.height); g.setTransform(this.scale, 0, 0, this.scale, -minX * this.scale, -minZ * this.scale); g.lineCap = g.lineJoin = 'round';
    const trace = (pts, close) => { pts.forEach(([x, z], i) => (i ? g.lineTo(x, z) : g.moveTo(x, z))); if (close) g.closePath(); };
    for (const t of tiles) for (const a of t.areas) { g.beginPath(); a.r.forEach((r) => trace(unpack(r), true)); g.fillStyle = C[a.k] ?? C.ground; g.fill('evenodd'); }
    const roads = tiles.flatMap((t) => t.roads.map((r) => ({ p: unpack(r.p), w: r.w / 100 + 2.5, m: r.m }))), pass = (l, more, col) => { g.strokeStyle = col; for (const r of l) { g.beginPath(); trace(r.p); g.lineWidth = r.w + more; g.stroke(); } };
    pass(roads, 3, C.casing); pass(roads.filter((r) => r.m), 0, C.minor); pass(roads.filter((r) => !r.m), 0, C.road);
    for (const t of tiles) for (const b of t.buildings) {
      if (b.k || b.y0 > 800) continue; const r = b.r.map(unpack), known = this.groups.has(b.g); if (!known && area(r[0]) < SMALL) continue;
      g.beginPath(); r.forEach((q) => trace(q, true)); g.fillStyle = known ? C.landmark : C.building; g.fill('evenodd');
    }
    return c;
  }
  draw(x, z, yaw, altitude, night = false) {
    const key = `${x.toFixed(2)} ${z.toFixed(2)} ${yaw.toFixed(3)} ${altitude.toFixed(1)} ${night} ${this.goal?.x} ${this.goal?.z} ${this.route?.length} ${this.znaki.length}`; if (key === this.was && this.route === this.wasR) return; this.was = key; this.wasR = this.route; // stoimy: nic nowego
    const { ctx: g, canvas } = this, W = canvas.width, u = W / this.css, C = night ? NIGHT : DAY; if (this.dark !== night) this.box.classList.toggle('noc', (this.dark = night));
    let k = W / (this.span * (altitude > 40 ? HIGH : 1)); g.setTransform(1, 0, 0, 1, W / 2, W / 2); g.rotate(yaw);
    if (this.low?.(this.lowCtx, x, z, W / 110, altitude)) { k = W / 110; g.drawImage(this.under, -this.under.width / 2, -this.under.height / 2); } // pod ziemią mapę korytarzy rysuje underground/index.js
    else {
      const m = this.map(night), s = this.scale, R = (W / k) * 0.51, sx = (x - this.b.minX - R) * s, sz = (z - this.b.minZ - R) * s; g.fillStyle = C.ground; g.fillRect(-W, -W, 2 * W, 2 * W);
      g.beginPath(); g.arc(0, 0, W * 0.51, 0, 7); g.save(); g.clip(); g.scale(k / s, k / s); g.drawImage(m, -(R * s) - sx, -(R * s) - sz); g.restore();
    }
    const at = (p) => [(p[0] - x) * k, (p[1] - z) * k];
    if (this.goal?.r) { const [a, b] = at([this.goal.x, this.goal.z]); g.beginPath(); g.arc(a, b, this.goal.r * k, 0, 7); g.fillStyle = '#ffb80042'; g.fill(); g.lineWidth = 1.8 * u; g.strokeStyle = '#ff9f0a'; g.setLineDash([5 * u, 3.5 * u]); g.stroke(); g.setLineDash([]); }
    if (this.route?.length > 1) { g.beginPath(); this.route.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](...at(p))); g.lineCap = g.lineJoin = 'round'; g.strokeStyle = C.edge; g.lineWidth = 6.5 * u; g.stroke(); g.strokeStyle = C.route; g.lineWidth = 4 * u; g.stroke(); }
    // Znaczniki: stałe wymiary w pikselach ekranu, zawsze pionowo.
    g.setTransform(u, 0, 0, u, W / 2, W / 2); const H = this.css / 2, cone = g.createRadialGradient(0, 0, 3, 0, 0, 24);
    cone.addColorStop(0, `${C.dot}99`); cone.addColorStop(1, `${C.dot}00`); g.fillStyle = cone; g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, 24, -Math.PI / 2 - 0.55, -Math.PI / 2 + 0.55); g.fill();
    const disc = (px, py, r, col) => { g.beginPath(); g.arc(px, py, r, 0, 7); g.fillStyle = col; g.fill(); }, shade = (on) => { g.shadowColor = on ? 'rgba(0,0,0,.35)' : 'transparent'; g.shadowBlur = on ? 3 * u : 0; };
    shade(true); disc(0, 0, 6.5, '#fff'); shade(false); disc(0, 0, 4.7, C.dot);
    const n = yaw - Math.PI / 2, nx = Math.cos(n) * (H - 10), ny = Math.sin(n) * (H - 10); shade(true); disc(nx, ny, 7.5, C.badge); shade(false); g.fillStyle = C.north; g.font = '700 10px -apple-system, system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('N', nx, ny + 0.5);
    const naBrzegu = (p, max) => { const [a, b] = at([p.x, p.z]), c = Math.cos(yaw), s = Math.sin(yaw), px = (a * c - b * s) / u, py = (a * s + b * c) / u, d = Math.hypot(px, py), q = d > max ? max / d : 1; return [px * q, py * q, d > max]; };
    for (const q of this.znaki) { const [px, py, daleko] = naBrzegu(q, H - 11); if (daleko && q.blisko) continue; const r = daleko ? 8.5 : 11.5; shade(true); disc(px, py, r, q.typ ? '#fff' : '#1a1410'); shade(false); disc(px, py, r - 1.3, BARWY_ZADAN[q.typ] ?? '#ffd21f'); g.save(); g.translate(px, py); g.scale(r / 11.5, r / 11.5); g.fillStyle = q.typ ? '#fff' : '#1a1410'; g.fill((this.rysunki ??= { karty: new Path2D(ZNAK_KART), '?': new Path2D(ZNAK_MISJI), film: new Path2D(ZNAK_KAMERY), deska: new Path2D(ZNAK_DESKI), skejt: new Path2D(ZNAK_SKEJT) })[q.typ ?? 'karty'], 'evenodd'); g.restore(); }
    if (this.goal) { // cel poza widokiem przykleja się do brzegu
      const [px, py] = naBrzegu(this.goal, H - 10);
      shade(true); disc(px, py, 7.5, '#fff'); shade(false); disc(px, py, 5.8, '#ffb800'); if (this.goal.r) { g.save(); g.translate(px, py); g.scale(0.62, 0.62); g.fillStyle = '#fff'; g.fill((this.lupa ??= new Path2D(ZNAK_SZUKAJ)), 'evenodd'); g.restore(); return; } g.beginPath(); for (let i = 0; i < 10; i++) { const t = (i * Math.PI) / 5 - Math.PI / 2, r = i % 2 ? 1.5 : 3.4; g.lineTo(px + Math.cos(t) * r, py + Math.sin(t) * r); } g.closePath(); g.fillStyle = '#fff'; g.fill();
    }
  }
}
