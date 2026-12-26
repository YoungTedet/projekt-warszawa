// Poziomy podziemi: posadzki, ściany, schody i otwory w ziemi. Bez three.js, więc działa też w testach.
//
// JAK OPISAĆ PODZIEMIE
// Kawałek = obszar, po którym da się chodzić:
//   { id, ring: [[x, z]…], y, top, name, ramp, clear, sky, lift, walls, look }
//   ring   wielokąt prosty w metrach świata, dowolny kierunek
//   y      wysokość podłogi; dla biegu: w punkcie `lo`
//   top    sufit (wysokość bezwzględna); zamiast niego `clear` = sufit równoległy do biegu tyle metrów nad podłogą
//   ramp   { lo: [x, z], hi: [x, z], y1, n, carry: [vx, vz] }: bieg od y w `lo` do y1 w `hi`, n stopni (bez n: pochylnia), carry: schody ruchome (m/s)
//   sky    bez sufitu: obrys jest otworem w ziemi
//   lift   podłoga ruchoma (y zmieniane w locie); taki kawałek nie tworzy ścian, a sąsiednie są ku niemu otwarte
//   base   biegi i podesty: do tej wysokości w dół jest pod nimi mur, więc niższej podłogi tam nie ma
//   walls  false: ściany tego kawałka ktoś robi sam (kolizja w `solids`); sąsiednie nadal są ku niemu otwarte
//   name   napis na tabliczce i mapie; look: styl rysowania (render.js), null = nie rysuj
// Ściany powstają same: krawędź jest otwarta tam, gdzie tuż za nią leży kawałek o podłodze w granicach 0,45 m, w innym miejscu jest ścianą.
// Kawałki mają się stykać albo zachodzić na siebie o ok. 0,2 m. Bieg wycina w płaskich podłogach dziurę na wysokościach, przez które prowadzi.
//
// CO Z TEGO KORZYSTA
//   kolizja  CollisionWorld bierze stąd ściany (`shell`), podłogę i sufit; bryły (słupy, bramki, budki) idą osobno w `solids` planu
//   rysunek  render.js; światło: light.js (mapa z `lamps`: [x, y, z, moc]); widoczność i nazwy: index.js
import { inRing, bounds } from '../geo/polygon.js';

const CELL = 8, OPEN = 0.45, key = (i, j) => i * 100003 + j;
const clamp = (v) => Math.max(0, Math.min(1, v));

// Uzupełnia kawałek o funkcje wysokości i prostokąt ograniczający.
export function piece(p) {
  if (p.box) return p; p.box = bounds(p.ring); const r = p.ramp;
  if (r) { const dx = r.hi[0] - r.lo[0], dz = r.hi[1] - r.lo[1], L2 = dx * dx + dz * dz || 1; p.floorAt = (x, z) => p.y + (r.y1 - p.y) * clamp(((x - r.lo[0]) * dx + (z - r.lo[1]) * dz) / L2); p.lo = Math.min(p.y, r.y1); p.hi = Math.max(p.y, r.y1); } else { p.floorAt = () => p.y; p.lo = p.hi = p.y; }
  p.topAt = p.sky ? () => Infinity : p.clear ? (x, z) => p.floorAt(x, z) + p.clear : () => p.top;
  return p;
}
const has = (p, x, z) => x >= p.box[0] && x <= p.box[2] && z >= p.box[1] && z <= p.box[3] && inRing(x, z, p.ring);

const cuts = (p) => p.ramp || p.lift || p.base !== undefined, cutBy = (p, q) => (q.lift ? Math.abs(q.y - p.y) < OPEN : p.y >= Math.min(q.base ?? q.lo, q.lo) - 0.1 && p.y <= q.hi + 0.1), under = (p, q, x, z) => !!q.ramp && !!q.clear && !q.sky && q.topAt(x, z) < p.y - 0.12; // bieg q wycina płaską podłogę p, ale nie tam, gdzie idzie głęboko pod nią

export class Levels {
  constructor(pieces) {
    this.pieces = pieces.map(piece); this.cells = new Map();
    for (const p of this.pieces) for (let i = Math.floor(p.box[0] / CELL); i <= Math.floor(p.box[2] / CELL); i++) for (let j = Math.floor(p.box[1] / CELL); j <= Math.floor(p.box[3] / CELL); j++) { const k = key(i, j); if (!this.cells.has(k)) this.cells.set(k, []); this.cells.get(k).push(p); }
    this.holes = this.pieces.filter((p) => p.sky);
  }
  // Kawałki nad i pod punktem, od najwyższego; biegi i windy zasłaniają płaskie podłogi, przez które przechodzą.
  at(x, z) {
    const c = this.cells.get(key(Math.floor(x / CELL), Math.floor(z / CELL))); if (!c) return NONE;
    const l = c.filter((p) => has(p, x, z)); if (l.length < 2) return l;
    const cut = l.filter(cuts); return cut.length ? l.filter((p) => cuts(p) || !cut.some((q) => cutBy(p, q) && !under(p, q, x, z))) : l;
  }
  hole(x, z) { return this.at(x, z).some((p) => p.sky); }
  // Najwyższa podłoga nie wyżej niż y + step; −Infinity, gdy żadnej nie ma.
  floor(x, z, y, step = 0.4) { let f = -Infinity; for (const p of this.at(x, z)) { const h = p.floorAt(x, z); if (h <= y + step && h > f) f = h; } return f; }
  // Kawałek, w którym stoi ktoś o stopach na wysokości y.
  piece(x, y, z) { let b = null, f = -Infinity; for (const p of this.at(x, z)) { const h = p.floorAt(x, z); if (h <= y + 0.5 && h > f && y < p.topAt(x, z)) { f = h; b = p; } } return b; }
  ceil(x, z, y) { const p = this.piece(x, y, z); return p ? p.topAt(x, z) : Infinity; }
  slope(x, z, y) { for (const p of this.at(x, z)) if (p.ramp && Math.abs(p.floorAt(x, z) - y) < 0.12) { const e = 0.03; return [(p.floorAt(x + e, z) - p.floorAt(x - e, z)) / (2 * e), (p.floorAt(x, z + e) - p.floorAt(x, z - e)) / (2 * e)]; } return null; }
  // Stopnie, także ruchome; pochylnie bez n nie. Same końce biegu leżą równo z podłogą, więc się nie liczą.
  stairs(x, z, y) { for (const p of this.at(x, z)) if (p.ramp && (p.ramp.n || p.ramp.carry)) { const h = p.floorAt(x, z); if (Math.abs(h - y) < 0.12 && h > p.lo + 0.04 && h < p.hi - 0.04) return true; } return false; }
  carry(x, z, y) { for (const p of this.at(x, z)) if (p.ramp?.carry && Math.abs(p.floorAt(x, z) - y) < 0.15) return p.ramp.carry; return null; }
  get walls() { return (this.list ??= shell(this.pieces)); }
}
const NONE = [];

// Ściany: krawędzie kawałków pocięte tam, gdzie zmienia się sąsiad.
// Zwraca { a, b, p, y0: [podłoga w a, w b], y1: [sufit w a, w b], open, q }; open: przejście do kawałka q (przydatne na nadproża), inaczej ściana.
// Wnętrze kawałka leży po prawej stronie kierunku a → b widzianego z góry (n = normalna do wnętrza).
export function shell(pieces) {
  const out = []; pieces.forEach(piece);
  for (const p of pieces) {
    if (p.walls === false || p.lift) continue;
    let area = 0; p.ring.forEach(([x, z], i) => { const [X, Z] = p.ring[(i + 1) % p.ring.length]; area += x * Z - X * z; });
    const near = pieces.filter((q) => q !== p && q.box[0] <= p.box[2] + 0.1 && q.box[2] >= p.box[0] - 0.1 && q.box[1] <= p.box[3] + 0.1 && q.box[3] >= p.box[1] - 0.1 && (q.lift || (Math.min(q.base ?? q.lo, q.lo) <= p.hi + OPEN && q.hi >= p.lo - OPEN)));
    p.ring.forEach((a, i) => {
      const b = p.ring[(i + 1) % p.ring.length], dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz); if (L < 0.01) return;
      const n = area > 0 ? [-dz / L, dx / L] : [dz / L, -dx / L], ts = [0, 1];
      for (const q of near) q.ring.forEach((c, k) => {
        const d = q.ring[(k + 1) % q.ring.length], ex = d[0] - c[0], ez = d[1] - c[1], den = dx * ez - dz * ex;
        if (Math.abs(den) > 1e-9) { const t = ((c[0] - a[0]) * ez - (c[1] - a[1]) * ex) / den, s = ((c[0] - a[0]) * dz - (c[1] - a[1]) * dx) / den; if (t > 0 && t < 1 && s > -0.02 && s < 1.02) ts.push(t); }
        const t = ((c[0] - a[0]) * dx + (c[1] - a[1]) * dz) / (L * L); if (t > 0 && t < 1 && Math.hypot(a[0] + dx * t - c[0], a[1] + dz * t - c[1]) < 0.06) ts.push(t);
      });
      ts.sort((s, t) => s - t); let last = null;
      for (let k = 1; k < ts.length; k++) {
        if ((ts[k] - ts[k - 1]) * L < 0.004) continue;
        const m = (ts[k] + ts[k - 1]) / 2, x = a[0] + dx * m - n[0] * 0.04, z = a[1] + dz * m - n[1] * 0.04, y = p.floorAt(x, z);
        if (!cuts(p)) { const X = x + n[0] * 0.08, Z = z + n[1] * 0.08; if (near.some((q) => cuts(q) && !q.lift && has(q, X, Z) && cutBy(p, q) && !under(p, q, X, Z))) { last = null; continue; } } // tu podłogi nie ma, bo przechodzi bieg
        const list = near.filter((q) => has(q, x, z)), q = list.find((q) => q.lift || Math.abs(q.floorAt(x, z) - y) < OPEN), street = p.sky && y > -OPEN;
        const A = [a[0] + dx * ts[k - 1], a[1] + dz * ts[k - 1]], B = [a[0] + dx * ts[k], a[1] + dz * ts[k]];
        if (last && last.q === q && last.open === !!(q || street)) { last.b = B; last.y0[1] = p.floorAt(...B); last.y1[1] = p.topAt(...B); continue; }
        out.push((last = { a: A, b: B, n, p, q, open: !!(q || street), street, y0: [p.floorAt(...A), p.floorAt(...B)], y1: [p.topAt(...A), p.topAt(...B)] }));
      }
    });
  }
  return out;
}

export const PARAPET = 1.05; // murek wokół otworu w chodniku
// Ściany jako odcinki dla CollisionWorld. Otwór w ziemi ma murek ponad chodnik; wąski próg nad otwartym przejściem nie przeszkadza nikomu.
export function wallSolids(levels) {
  const out = [], put = (w, y0, y1) => out.push({ id: `podziemia ${w.p.id}`, line: true, rings: [[w.a, w.b]], y0, y1 });
  for (const w of levels.walls) {
    const rail = w.p.rail ?? PARAPET;
    const gaps = w.open ? [] : (levels.gaps ?? []).filter((s) => { const [x0, z0, x1, z1] = bounds(s.rings[0]); return Math.min(w.a[0], w.b[0]) < x1 + 0.1 && Math.max(w.a[0], w.b[0]) > x0 - 0.1 && Math.min(w.a[1], w.b[1]) < z1 + 0.1 && Math.max(w.a[1], w.b[1]) > z0 - 0.1 && !(s.y1 < Math.min(...w.y0) - 0.1); }); // tylko balustrady obok i nie piętro niżej
    if (gaps.length) { // odcinek w obrysie balustrady schodów ruchomych nie jest ścianą do stropu; reszta odcinka zostaje
      const L = Math.hypot(w.b[0] - w.a[0], w.b[1] - w.a[1]), n = Math.max(1, Math.ceil(L / 0.08)), at = (k) => [w.a[0] + ((w.b[0] - w.a[0]) * k) / n, w.a[1] + ((w.b[1] - w.a[1]) * k) / n];
      const bar = Array.from({ length: n }, (_, k) => { const [x, z] = at(k + 0.5); return gaps.some((s) => [-0.05, 0.05].some((d) => inRing(x + w.n[0] * d, z + w.n[1] * d, s.rings[0]))); });
      if (bar.includes(true)) { for (let k = 0; k < n; k++) if (!bar[k]) { let e = k; while (e < n && !bar[e]) e++; if (((e - k) * L) / n > 0.12) put({ ...w, a: at(k), b: at(e) }, Math.min(...w.y0, w.p.base ?? Infinity) - 0.3, w.p.sky ? rail : Math.max(...w.y1)); k = e; } continue; }
    }
    if (!w.open) put(w, Math.min(...w.y0, w.p.base ?? Infinity) - 0.3, w.p.sky ? rail : Math.max(...w.y1));
    else if (w.p.sky && w.q && !w.q.sky && !w.q.lift) put(w, w.q.topAt(...w.a), rail); // nadproże i murek nad wejściem z otworu do korytarza
  }
  return out;
}
