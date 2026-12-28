// Podziemia w działającej grze: co rysować, jak nazywa się miejsce, mapa. Poziomy i kolizje: levels.js, układ: plan.js, światło: light.js.
//
// DLA INNYCH MODUŁÓW
//   underground.add({ group, update(dt, me) })  siatki pod ziemią: trafiają do sceny z place = 'below', update tylko wtedy, gdy podziemia są rysowane
//                                               idle(dt, me) zamiast update, gdy podziemia są schowane; pole near(me): false wyłącza część daleko od gracza
//   underground.keep(object…)                   obiekty widoczne na obu poziomach (gracz na desce, ludzie)
//   underground.name(x, y, z)                   napis na tabliczce albo null
// Trzy stany (world.setLevel): 'up' z dala od zejść, 'down' w głębi korytarzy, 'both' przy zejściach. Z korytarza miasto widać dopiero kilka metrów od
// stóp schodów (dalej strop zasłania wszystko nad górnym stopniem), dlatego 'both' włącza się blisko portali, a nie wtedy, gdy je tylko widać.
import { spotyPodZiemia } from '../landmarks/decor/spoty.js';
import * as THREE from 'three';
import { underground as plan, hasUnderground } from './plan.js';
import { bakeSteps } from './light.js';
import { buildPassage, buildRailings } from './render.js';
import { buildMask } from './maska.js';
import { createDworzec } from './dworzec-widok.js';
import { Windows } from './okna.js';
import { through } from '../world/view.js';
import { distToSegment } from '../geo/polygon.js';
import { createStation } from './metro-view.js';
import { createSwieto } from './swieto-view.js';
import { createPrzechodnie } from './przejscie-ludzie.js';

const NEAR = 75, KEEP = 82, HIGH = 70; // z ulicy: odległość od otworu, przy której podziemia pojawiają się i znikają, oraz najwyższy lot
const side = (p, q, r) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]), cross = (a, b, c, d) => side(a, b, c) * side(a, b, d) < 0 && side(c, d, a) * side(c, d, b) < 0;

export class Underground {
  constructor({ scene, world, city }) {
    this.scene = scene; this.world = world; this.parts = []; this.on = hasUnderground(city.bounds); this.i = 0; this.depth = 0; if (!this.on) return;
    const { levels } = plan(); this.levels = levels; this.holes = levels.holes.filter((p) => !p.plac).map((p) => p.box); this.gates = [];
    // Portale: przejścia z otworu w ziemi do zadaszonego korytarza. `far`: z tej odległości widać przez nie ulicę.
    for (const w of levels.walls) {
      if (!w.open || !w.q || Math.hypot(w.b[0] - w.a[0], w.b[1] - w.a[1]) < 0.8) continue;
      const [o, c] = w.p.sky ? [w.p, w.q] : [w.q, w.p]; if (!o.sky || c.sky || c.lift || (o === w.q && o.walls !== false)) continue; // otwór i korytarz; otwory bez własnych ścian (patelnia) znajdujemy od strony korytarza
      const eye = w.y0[0] + 1.65, top = c.topAt(...w.a), r = o.ramp, run = r ? Math.hypot(r.hi[0] - r.lo[0], r.hi[1] - r.lo[1]) : 0, k = Math.min(0.9, (top - eye) / Math.max(0.3, -eye));
      this.gates.push({ a: w.a, b: w.b, y: w.y0[0], far: r ? Math.min(40, Math.max(8, (k * run) / (1 - k)) + 4) : 70, seen: false });
    }
    this.blind = levels.walls.filter((w) => !w.open && !w.p.sky);
  }
  // Siatki przejścia, balustrady, maska i mapa światła. Wołać raz, po wczytaniu miasta.
  // `rest` oddaje wątek grze między krokami; bez niego (start pod ziemią, za zasłoną) wszystko powstaje naraz.
  async build(rest = null) {
    if (!this.on || this.built) return; this.built = true; let t = performance.now(); const breath = async () => { if (rest && performance.now() - t > 6) { await rest(); t = performance.now(); } };
    for (const _ of bakeSteps()) if (rest && performance.now() - t > 6) await breath(); await breath();
    const rail = buildRailings(); for (const o of [rail, buildMask()]) { o.matrixAutoUpdate = false; this.scene.add(o); } this.world.lods.push(rail); await breath();
    const group = new THREE.Group(); group.add(...buildPassage(), ...spotyPodZiemia()); this.add({ group }); await breath();
    const st = createStation(this.scene); st.near = (me) => me.x > -40 && me.z > -230; this.add((this.station = st)); await breath();
    this.swieto = this.add(createSwieto(this.scene)); await breath(); this.przechodnie = this.add(createPrzechodnie(this.scene)); await breath();
    const d = this.add(createDworzec(this.scene)); d.board.updateMatrixWorld(true); this.scene.add(d.board); this.world.lods.push(d.board);
  }
  add(part) { part.group.userData.place = 'below'; part.group.updateMatrixWorld(true); this.scene.add(part.group); this.parts.push(part); return part; }
  keep(...list) { for (const o of list.flat(3)) if (o) o.userData.place = 'both'; }
  name(x, y, z) { return this.on && y < -1 ? this.levels.piece(x, y + 0.1, z)?.name ?? null : null; }
  // Czy z punktu p (i z metra w bok, na zapas) widać portal.
  sees(p, g) {
    const near = distToSegment(p[0], p[1], ...g.a, ...g.b); if (near > g.far) return false; if (near < 5) return true;
    const to = [0.06, 0.5, 0.94].map((t) => [g.a[0] + (g.b[0] - g.a[0]) * t, g.a[1] + (g.b[1] - g.a[1]) * t]), y = this.y + 1.6;
    for (const [dx, dz] of [[0, 0], [1.2, 0], [-1.2, 0], [0, 1.2], [0, -1.2]]) for (const t of to) { const q = [p[0] + dx, p[1] + dz], e = [q[0] + (t[0] - q[0]) * 0.985, q[1] + (t[1] - q[1]) * 0.985]; if (!this.blind.some((w) => w.y0[0] < y && w.y1[0] > y && cross(q, e, w.a, w.b))) return true; }
    return false;
  }
  update(dt, me, cam) {
    if (!this.on) return; const { world, gates } = this, { x, y: h, z } = cam.position, y = (this.y = Math.min(me.y, h - 0.3)), was = world.level, at = y < -0.6 && this.levels.piece(x, y + 0.1, z); let level;
    if (at?.sky) level = at.plac ? 'up' : 'both'; else if (at?.deep) { this.last = at.id; this.calm = 1; level = 'down'; } // z peronów dworca ulicy nie widać
    else if (at) {
      if (this.last !== at.id) for (const g of gates) g.seen = Math.abs(g.y - y) < 6 && this.sees([x, z], g); this.last = at.id;
      for (let k = 0; k < 3 && gates.length; k++) { const g = gates[this.i++ % gates.length]; g.seen = Math.abs(g.y - y) < 6 && this.sees([x, z], g); } // po trzy portale na klatkę
      this.calm = gates.some((g) => g.seen) ? 0 : (this.calm ?? 1) + dt; level = this.calm < 0.6 && (was === 'both' || !this.calm) ? 'both' : 'down';
    } else { const R = was === 'up' ? NEAR : KEEP; this.last = null; this.calm = 1; level = h < HIGH && this.holes.some((b) => { const dx = Math.max(b[0] - x, x - b[2], 0), dz = Math.max(b[1] - z, z - b[3], 0); return dx * dx + dz * dz < R * R; }) ? 'both' : 'up'; }
    // Naświetlenie: przy portalu w połowie między ulicą a korytarzem.
    this.depth = at && !at.sky ? 1 : at ? Math.min(0.6, Math.max(0, (-y - 1) / 5)) : 0;
    world.setLevel(level); if (this.scene.userData.people) this.scene.userData.people.roof = level === 'down' ? -1 : Infinity; // ludzi z ulicy nie rysujemy pod stropem
    // Z hali dworca i z galerii pod nią rysujemy z miasta tylko to, co widać przez szyby, drzwi i otwór schodów (okna.js).
    if (world.pools) { const w = (this.windows ??= new Windows(this.scene)); if (w.update(cam, !!at && !at.sky && !at.deep && at.id.startsWith('dworzec'))) { const P = this.scene.userData.people; if (P) P.out = w.on ? (px, py, pz) => !w.ball(px, py + 1, pz, w.at.where === 'hala' ? 6 : 1.3) : null; through(w.on ? w.ball.bind(w) : null, w.at); } }
    for (const p of this.parts) { if (level !== 'up' && p.near) p.group.visible = p.near(me); if (level !== 'up' && p.group.visible) p.update?.(dt, me); else p.idle?.(dt, me); } // near: część miasta, z której dany kawałek podziemi widać
  }
  // Mapa: korytarze na poziomie gracza zamiast ulic; k = piksele na metr, gracz w środku płótna. Zwraca false nad ziemią.
  map(ctx, x, z, k, y) {
    if (!this.on || y > -1.5) return false; const W = ctx.canvas.width, P = ([a, b]) => [W / 2 + (a - x) * k, W / 2 + (b - z) * k], path = (l) => l.forEach((q, i) => (i ? ctx.lineTo(...P(q)) : ctx.moveTo(...P(q)))), draw = (p, c) => { ctx.beginPath(); path(p.ring); ctx.closePath(); ctx.fillStyle = ctx.strokeStyle = c; ctx.lineWidth = 1; ctx.fill(); ctx.stroke(); };
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = '#6f6b63'; ctx.fillRect(0, 0, W, W); const list = this.levels.pieces.filter((p) => !p.lift && p.lo < y + 1.8 && p.hi > y - 1.8);
    for (const p of list) if (!p.ramp) draw(p, p.sky ? '#d5e3cf' : '#efe9dc');
    for (const p of list) if (p.ramp) {
      draw(p, p.sky ? '#a9cf9c' : '#cfc5ae'); const { lo, hi, n } = p.ramp; if (!n) continue; const d = [hi[0] - lo[0], hi[1] - lo[1]], L = Math.hypot(...d) || 1, w = (p.w ?? 3) / 2, o = [(-d[1] / L) * w, (d[0] / L) * w];
      ctx.strokeStyle = 'rgba(60,60,50,.45)'; for (let i = 1; i < 7; i++) { const c = [lo[0] + (d[0] * i) / 7, lo[1] + (d[1] * i) / 7]; ctx.beginPath(); path([[c[0] - o[0], c[1] - o[1]], [c[0] + o[0], c[1] + o[1]]]); ctx.stroke(); }
    }
    return true;
  }
}
