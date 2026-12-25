// Pary idące obok siebie blisko gracza, jako grupy dla lektora (jak grupy.js dla stojących). Bez three.js.
const REACH = 34, EVERY = 0.3; // dalej nikogo nie słychać (m); co ile sekund lista powstaje od nowa
export class Pary {
  // walkers: osoby z crowd.js; para to ktoś, kto ma towarzysza (`mate`).
  constructor(walkers) { this.t = EVERY; this.list = []; this.all = walkers.filter((a) => a.mate).map((a) => ({ id: 1000 + (a.p?.id ?? 0), walk: true, a, members: [a, a.mate], x: 0, y: 0, z: 0, d: 1e9, rate: 0 })); }
  // rate: o ile metrów na sekundę para zbliża się do gracza.
  update(dt, me) {
    this.t += dt; if (this.t < EVERY) return this.list; const T = this.t; this.t = 0; this.list = [];
    for (const g of this.all) {
      const { a } = g, m = a.mate; if (!a.live || !m.live || a.inside || a.sit || Math.abs(a.x - me.x) > REACH || Math.abs(a.z - me.z) > REACH || Math.abs(a.y - me.y) > 3) { g.d = 1e9; continue; }
      g.x = (a.x + m.x) / 2; g.z = (a.z + m.z) / 2; g.y = a.y; const d = Math.hypot(g.x - me.x, g.z - me.z); g.rate = g.d > 1e8 ? 0 : (g.d - d) / T; g.d = d; if (d < REACH) this.list.push(g);
    }
    return this.list.sort((p, q) => p.d - q.d);
  }
}
