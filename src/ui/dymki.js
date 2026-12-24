// Dymki nad głowami mówiących. DOM, bez three.js: położenie liczy z macierzy kamery, więc tekst jest ostry i zawsze przodem.
// Kwestię zgłasza voices.js (`say`), a klatka gry woła `frame`. Najwyżej dwa dymki naraz; mówiący blisko, ale poza kadrem, ma mały dymek przy krawędzi.
export const NEAR = 19, FAR = 25, SIDE = 13; // m: pełny dymek, koniec widoczności, zasięg dymka przy krawędzi
const GAP = 8, EDGE = 14, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
// Punkt świata → piksele ekranu; front = przed kamerą, right = po której stronie patrzącego.
export function project(cam, p, w, h) {
  const V = cam.matrixWorldInverse.elements, P = cam.projectionMatrix.elements, x = V[0] * p.x + V[4] * p.y + V[8] * p.z + V[12], y = V[1] * p.x + V[5] * p.y + V[9] * p.z + V[13], z = V[2] * p.x + V[6] * p.y + V[10] * p.z + V[14], k = 1 / Math.max(0.05, -z);
  return { x: (0.5 + 0.5 * P[0] * x * k) * w, y: (0.5 - 0.5 * P[5] * y * k) * h, front: z < -0.3, right: x > 0, d: Math.hypot(x, y, z) };
}
// Ile dymek zostaje po kwestii: krótki zapas, dłuższy, gdy tekst padł szybciej, niż da się go przeczytać.
export const linger = (n, dur) => clamp(0.6 + n / 17 - dur, 0.6, 1.8);
// Rozstawia dymki { ax, ay, w, h, d } nad głowami tak, żeby się nie zasłaniały: x, y lewy górny róg, tail = długość ogonka, tx = jego miejsce w dymku.
export function arrange(list, W, H, top = 10) {
  for (const b of list) { b.tail = 12; b.x = clamp(b.ax - b.w / 2, EDGE, W - EDGE - b.w); b.y = b.ay - b.h - b.tail; }
  if (list.length > 1) {
    const [a, b] = list[0].ax <= list[1].ax ? list : [list[1], list[0]], over = a.x + a.w + GAP - b.x, meet = a.y < b.y + b.h + GAP && b.y < a.y + a.h + GAP;
    if (over > 0 && meet) {
      if (b.ax - a.ax > 52 && a.ax - (a.x - over / 2) < a.w - 18 && b.ax - (b.x + over / 2) > 18 && a.x - over / 2 > EDGE && b.x + over / 2 + b.w < W - EDGE) { a.x -= over / 2; b.x += over / 2; }
      else { const up = a.d >= b.d ? a : b, low = up === a ? b : a; up.y = low.y - up.h - GAP; up.tail = Math.max(12, up.ay - up.y - up.h); if (up.y < top) { up.y = top; up.tail = 12; low.y = Math.max(low.y, top + up.h + GAP); } }
    }
  }
  for (const b of list) { b.y = clamp(b.y, top, H - b.h - 20); b.tx = clamp(b.ax - b.x, 16, b.w - 16); }
  return list;
}
export class Dymki {
  // blocked(x, y, z): czy punkt leży w ścianie.
  constructor(root, blocked = () => false) { this.blocked = blocked; this.on = true; this.t = 0; this.list = []; this.el = document.createElement('div'); this.el.className = 'dymki'; this.el.setAttribute('aria-hidden', 'true'); root.prepend(this.el); /* pod resztą interfejsu */ this.free = Array.from({ length: 3 }, () => this.make()); }
  make() { const el = document.createElement('div'), p = document.createElement('p'), b = document.createElement('b'), s = document.createElement('span'), i = document.createElement('i'); el.className = 'dymek'; p.append(b, s); el.append(p, i); el.style.opacity = '0'; this.el.append(el); return { el, b, s, i }; }
  // q = { key, kto, tekst, mood, dur, src }; src() = głowa mówiącego albo null, gdy go już nie ma.
  say(q) {
    if (!this.on) return; const at = q.src(); if (!at) return; for (const e of this.list) if (e.kto === q.kto && e.group === q.group) this.drop(e); while (this.list.length > 1) this.drop(this.list[0]);
    const n = this.free.pop() ?? this.make(); n.b.textContent = `${q.kto}: `; n.s.textContent = q.tekst; const loud = q.mood === 'krzyk'; n.el.className = `dymek${loud ? ' krzyk' : ''}`; n.el.style.maxWidth = `${clamp(150 + q.tekst.length * 2, 170, loud ? 360 : 330)}px`;
    this.list.push({ ...q, n, at, top: at.top, until: this.t + q.dur + linger(q.tekst.length, q.dur), a: 0, see: null, look: 0, side: null, w: 0, h: 0 });
  }
  drop(e) { const i = this.list.indexOf(e); if (i >= 0) this.list.splice(i, 1); e.n.el.style.opacity = '0'; this.free.push(e.n); }
  // Rozmowa urwana (np. „Bez przekleństw” w trakcie): dymek znika od razu.
  hush(group) { for (const e of this.list) if (e.group === group) e.until = Math.min(e.until, this.t + 0.3); }
  clear() { for (const e of [...this.list]) this.drop(e); }
  // Czy między kamerą a głową stoi ściana; strop między poziomami liczy się jak ściana.
  hidden(c, p) {
    if (Math.abs(p.y - c.y) > 3.5 && Math.min(p.y, c.y) < -2) return true; const dx = p.x - c.x, dy = p.y - c.y, dz = p.z - c.z, d = Math.hypot(dx, dy, dz), n = Math.min(60, Math.ceil(d / 0.4)); for (let i = 1; i < n; i++) { const k = i / n; if (d * (1 - k) < 0.5) break; if (this.blocked(c.x + dx * k, c.y + dy * k, c.z + dz * k)) return true; } return false;
  }
  frame(dt, cam) {
    this.t += dt; if (!this.list.length) return; cam.updateMatrixWorld(); const W = innerWidth, H = innerHeight, c = cam.position, shown = [], k = 1 - Math.exp(-dt * 14);
    for (const e of [...this.list]) {
      const at = e.src(); if (at) e.at = at; if ((this.t > e.until || !at) && e.a < 0.03) { this.drop(e); continue; }
      const q = project(cam, { x: e.at.x, y: e.at.top, z: e.at.z }, W, H); e.look -= dt; if (e.look <= 0) { e.look = 0.12; e.wall = this.hidden(c, e.at); }
      const out = !q.front || q.x < -20 || q.x > W + 20 || q.y < -60 || q.y > H, side = out ? (q.right ? 'prawo' : 'lewo') : null, far = out ? clamp((SIDE - q.d) / 2, 0, 1) : clamp((FAR - q.d) / (FAR - NEAR), 0, 1);
      const want = this.t > e.until || !at || e.wall ? 0 : far; if (side !== e.side) { if (e.a > 0.05 && e.side !== undefined && e.w) { e.a = Math.max(0, e.a - dt * 9); e.n.el.style.opacity = e.a.toFixed(2); continue; } e.side = side; e.n.el.classList.toggle('bok', !!side); e.n.el.classList.toggle('prawo', side === 'prawo'); e.w = 0; }
      if (!e.w || e.W !== W) { e.w = e.n.el.offsetWidth; e.h = e.n.el.offsetHeight; e.W = W; e.fresh = true; } // pomiar raz na kwestię
      e.a += clamp(want - e.a, -dt * 6, dt * 8); e.ax = q.x; e.ay = q.y; e.d = q.d; shown.push(e);
    }
    arrange(shown.filter((e) => !e.side && e.a > 0), W, H); let n = 0;
    for (const e of shown) {
      if (e.side) { e.x = e.side === 'prawo' ? W - e.w - EDGE : EDGE; e.y = clamp(H * 0.53 - e.h / 2 + (n++ ? e.h + GAP : 0), 10, H - e.h - 10); e.dx = e.dy = 0; }
      else if (e.a > 0) { const ox = e.x - (e.ax - e.w / 2), oy = e.y - (e.ay - e.h - 12); if (e.fresh || e.dx === undefined) { e.dx = ox; e.dy = oy; } e.dx += (ox - e.dx) * k; e.dy += (oy - e.dy) * k; e.x = e.ax - e.w / 2 + e.dx; e.y = e.ay - e.h - 12 + e.dy; const tail = clamp(e.ay - e.y - e.h, 12, 160); e.n.i.style.height = `${tail.toFixed(0)}px`; e.n.i.style.left = `${clamp(e.ax - e.x, 16, e.w - 16).toFixed(1)}px`; }
      e.fresh = false; e.n.el.style.opacity = e.a.toFixed(2); e.n.el.style.zIndex = String(100 - Math.min(99, Math.round(e.d))); e.n.el.style.transform = `translate(${e.x.toFixed(1)}px, ${e.y.toFixed(1)}px)`;
    }
  }
}
