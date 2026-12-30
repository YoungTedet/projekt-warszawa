// Dymki nad głowami mówiących. DOM, bez three.js: położenie liczy z macierzy kamery, więc tekst jest ostry i zawsze przodem.
// Kwestię zgłasza voices.js (`say`), a klatka gry woła `frame`. Najwyżej dwa dymki naraz. Widać je tylko, gdy gracz patrzy na kogoś z rozmawiających; głos gra niezależnie od tego.
export const NEAR = 16, FAR = 20, IN = 0.45, OUT = 0.68; // odległość (m) i odchylenie od środka kadru (0 środek, 1 krawędź): dymek pojawia się poniżej NEAR i IN, znika powyżej FAR i OUT
const SPOKOJ = !!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches, TAIL = 8, GAP = 8, EDGE = 14, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
// Punkt świata → piksele ekranu; front = przed kamerą, right = po której stronie patrzącego.
export function project(cam, p, w, h) {
  const V = cam.matrixWorldInverse.elements, P = cam.projectionMatrix.elements, x = V[0] * p.x + V[4] * p.y + V[8] * p.z + V[12], y = V[1] * p.x + V[5] * p.y + V[9] * p.z + V[13], z = V[2] * p.x + V[6] * p.y + V[10] * p.z + V[14], k = 1 / Math.max(0.05, -z);
  return { x: (0.5 + 0.5 * P[0] * x * k) * w, y: (0.5 - 0.5 * P[5] * y * k) * h, front: z < -0.3, right: x > 0, d: Math.hypot(x, y, z) };
}
export const away = (q, W, H) => (q.front ? Math.hypot(q.x / W - 0.5, (q.y / H - 0.5) * 0.7) * 2 : 9);
export const watched = (was, r, d) => (was ? r < OUT && d < FAR : r < IN && d < NEAR);
// Ile dymek zostaje po kwestii: krótki zapas, dłuższy, gdy tekst padł szybciej, niż da się go przeczytać.
export const linger = (n, dur) => clamp(0.6 + n / 17 - dur, 0.6, 1.8);
// Rozstawia dymki { ax, ay, w, h, d } nad głowami tak, żeby się nie zasłaniały: x, y lewy górny róg, tail = długość ogonka, tx = jego miejsce w dymku.
export function arrange(list, W, H, top = 10) {
  for (const b of list) { b.tail = TAIL; b.x = clamp(b.ax - b.w / 2, EDGE, W - EDGE - b.w); b.y = b.ay - b.h - b.tail; }
  if (list.length > 1) {
    const [a, b] = list[0].ax <= list[1].ax ? list : [list[1], list[0]], over = a.x + a.w + GAP - b.x, meet = a.y < b.y + b.h + GAP && b.y < a.y + a.h + GAP;
    if (over > 0 && meet) {
      if (b.ax - a.ax > 52 && a.ax - (a.x - over / 2) < a.w - 18 && b.ax - (b.x + over / 2) > 18 && a.x - over / 2 > EDGE && b.x + over / 2 + b.w < W - EDGE) { a.x -= over / 2; b.x += over / 2; }
      else { const up = a.d >= b.d ? a : b, low = up === a ? b : a; up.y = low.y - up.h - GAP; up.tail = Math.max(TAIL, up.ay - up.y - up.h); if (up.y < top) { up.y = top; up.tail = TAIL; low.y = Math.max(low.y, top + up.h + GAP); } }
    }
  }
  for (const b of list) { b.y = clamp(b.y, top, H - b.h - 20); b.tx = clamp(b.ax - b.x, 16, b.w - 16); }
  return list;
}
export class Dymki {
  // blocked(x, y, z): czy punkt leży w ścianie.
  constructor(root, blocked = () => false) { this.blocked = blocked; this.on = true; this.t = 0; this.list = []; this.el = document.createElement('div'); this.el.className = 'dymki'; this.el.setAttribute('aria-hidden', 'true'); root.prepend(this.el); /* pod resztą interfejsu */ this.free = Array.from({ length: 3 }, () => this.make()); }
  make() { const el = document.createElement('div'), p = document.createElement('p'), b = document.createElement('b'), s = document.createElement('span'), pl = document.createElement('small'), i = document.createElement('i'); el.className = 'dymek'; p.append(b, s, pl); el.append(p, i); el.style.opacity = '0'; this.el.append(el); p.style.transformOrigin = '50% 100%'; return { el, p, b, s, pl, i }; }
  // q = { key, kto, tekst, pl, mood, dur, src, all }; pl = tłumaczenie, all() = cała grupa; src() = głowa mówiącego albo null, gdy go już nie ma.
  say(q) {
    if (!this.on || (this.tylko && q.group !== this.tylko)) return; /* tylko: grupa, która ma teraz głos, np. mecz S.K.A.T.E. */ const at = q.src(); if (!at) return; for (const e of this.list) if (e.kto === q.kto && e.group === q.group) this.drop(e); while (this.list.length > 1) this.drop(this.list[0]);
    const n = this.free.pop() ?? this.make(); n.b.textContent = `${q.kto}: `; n.s.textContent = q.tekst; n.pl.textContent = q.pl ?? ''; const len = Math.max(q.tekst.length, (q.pl?.length ?? 0) * 0.85), loud = q.mood === 'krzyk'; n.el.className = `dymek${loud ? ' krzyk' : ''}`; n.el.style.maxWidth = `${clamp(146 + len * 1.8, 170, 310)}px`;
    this.list.push({ ...q, n, at, top: at.top, until: this.t + q.dur + linger(q.pl?.length ?? q.tekst.length, q.dur), a: 0, seen: false, look: 0, w: 0, h: 0 });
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
      let r = away(q, W, H); for (const a of e.all?.() ?? []) r = Math.min(r, away(project(cam, { x: a.x, y: a.y + 1.6, z: a.z }, W, H), W, H)); // wystarczy patrzeć na kogokolwiek z grupy
      e.seen = watched(e.seen, r, q.d); const out = !q.front || q.x < -20 || q.x > W + 20 || q.y < -20 || q.y > H, want = this.t > e.until || !at || e.wall || out || !e.seen ? 0 : 1;
      if (!e.w || e.W !== W) { e.w = e.n.el.offsetWidth; e.h = e.n.el.offsetHeight; e.W = W; e.fresh = true; } // pomiar raz na kwestię
      if (want && !e.a && !SPOKOJ) e.n.p.animate?.([{ transform: 'scale(.8)' }, { transform: 'none' }], { duration: 340, easing: 'cubic-bezier(.2, 1.4, .4, 1)' }); e.a += clamp(want - e.a, -dt / 0.45, dt / 0.25); e.ax = q.x; e.ay = q.y; e.d = q.d; shown.push(e);
    }
    arrange(shown.filter((e) => e.a > 0), W, H);
    for (const e of shown) {
      if (e.a > 0) { const ox = e.x - (e.ax - e.w / 2), oy = e.y - (e.ay - e.h - TAIL); if (e.fresh || e.dx === undefined) { e.dx = ox; e.dy = oy; } e.dx += (ox - e.dx) * k; e.dy += (oy - e.dy) * k; e.x = e.ax - e.w / 2 + e.dx; e.y = e.ay - e.h - TAIL + e.dy; const tail = clamp(e.ay - e.y - e.h, TAIL, 160); e.n.i.style.height = `${tail.toFixed(0)}px`; e.n.i.style.left = `${clamp(e.ax - e.x, 14, e.w - 14).toFixed(1)}px`; e.fresh = false; }
      e.n.el.style.opacity = (e.a * e.a * (3 - 2 * e.a)).toFixed(2); if (!(e.a > 0)) continue; e.n.el.style.zIndex = String(100 - Math.min(99, Math.round(e.d))); e.n.el.style.transform = `translate(${e.x.toFixed(1)}px, ${e.y.toFixed(1)}px)`;
    }
  }
}
