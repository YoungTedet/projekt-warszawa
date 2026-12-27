// Wspinanie pieszo: przejście górą przez zaporę, murek albo krawędź, na którą nie da się wskoczyć. Bez three.js, bo sprawdza to też scripts/wspinaczka-test.mjs.
// Ruch ma cztery części: dojście, podciągnięcie, przejście górą i zeskok. W pułapce (city.pulapki, np. wykop pod rurą) droga jest szukana dookoła, a nie tylko przed oczami.
const R = 0.3, H = 1.7, SKULONY = 1.05, G = 9.81;
export const WSPIN = { min: 0.4, max: 1.45, siega: 0.85, wPulapce: 3.4, za: 2.6, spadek: 0.9 };
const lagodnie = (t) => t * t * (3 - 2 * t), norm = (a) => Math.atan2(Math.sin(a), Math.cos(a));

export const wPulapce = (pulapki, x, z, y = 0) => (Math.abs(y) > 1.2 ? null : (pulapki ?? []).find((p) => { const [u, v] = p.l(x, z); return u > p.o[0] && u < p.o[1] && v > p.o[2] && v < p.o[3]; }) ?? null);

// Droga w jednym kierunku: { h podciągnięcie, d0 przeszkoda, d lądowanie, x, z, y } albo null. `poza(x, z)`: gdzie wolno wylądować.
export function szukaj(W, x, z, y, yaw, siega = WSPIN.siega, poza = null) {
  const fx = -Math.sin(yaw), fz = -Math.cos(yaw), w = (d, h, r = R, wys = H) => W.hits(x + fx * d, z + fz * d, h, r, wys); let d0 = 0;
  for (let d = 0.05; d <= siega; d += 0.05) if (w(d, W.floor(x + fx * d, z + fz * d, y))) { d0 = d; break; }
  if (!d0) return null; const start = Math.max(0, d0 - 0.06);
  for (let h = WSPIN.min; h <= WSPIN.max; h += 0.05) {
    if ((W.under?.ceil?.(x, z, y) ?? Infinity) < y + h + SKULONY || W.hits(x + fx * start, z + fz * start, y + h, 0.2, SKULONY, 0, 0.05)) continue;
    for (let d = start; d <= d0 + WSPIN.za; d += 0.1) {
      if (w(d, y + h, 0.2, SKULONY)) break; if (d < d0 + 0.2) continue; const px = x + fx * d, pz = z + fz * d; if (W.under?.at?.(px, pz)?.some((p) => p.sky)) break; // nad otworem przejścia albo metra
      const f = W.floor(px, pz, y + h, 0.05); if (f < y - WSPIN.spadek || f > y + h + 0.05 || W.hits(px, pz, f, R, H, -0.04) || (poza && !poza(px, pz))) continue;
      return { h: Math.max(h, f - y), d0: start, d, x: px, z: pz, y: f, yaw };
    }
  }
  return null;
}
// Najlepsze wyjście z pułapki: im bliżej kierunku patrzenia i im krótsza droga, tym lepiej.
export function wyjscie(W, x, z, y, yaw, pulapka) {
  const [u0, u1, v0, v1] = pulapka.o, poza = (a, b) => { const [u, v] = pulapka.l(a, b); return u < u0 || u > u1 || v < v0 || v > v1; }; let best = null, waga = Infinity;
  for (let i = 0; i < 24; i++) { const a = yaw + (i * Math.PI) / 12, q = szukaj(W, x, z, y, a, WSPIN.wPulapce, poza); if (!q) continue; const k = q.d + Math.abs(norm(a - yaw)) * 0.8 + q.h; if (k < waga) { waga = k; best = q; } }
  return best;
}

export class Wspinaczka {
  constructor(world, pulapki) { this.world = world; this.pulapki = pulapki; this.q = null; this.nacisk = 0; this.dzwiek = null; this.pitch = this.roll = 0; }
  get trwa() { return !!this.q; }
  // Co można zrobić z tego miejsca; `pcha`: gracz od chwili napiera na przeszkodę.
  mozna(me, yaw, pcha = false) { const p = wPulapce(this.pulapki, me.x, me.z, me.y), q = p ? wyjscie(this.world, me.x, me.z, me.y, yaw, p) : pcha ? szukaj(this.world, me.x, me.z, me.y, yaw) : null; return q && { q, pulapka: p }; }
  start(me, yaw, siega = true) {
    if (this.q) return false; const m = this.mozna(me, yaw, siega); if (!m) return false; const { q } = m, dojscie = Math.max(0, q.d0 - 0.1), spad = Math.max(0, me.y + q.h - q.y);
    this.q = { ...q, x0: me.x, z0: me.z, y0: me.y, t: 0, T: [dojscie / 1.9, 0.42 + 0.3 * q.h, 0.3 + 0.16 * (q.d - q.d0), Math.max(0.12, Math.sqrt((2 * spad) / G))], obrot: norm(q.yaw - yaw), spad }; this.etap = -1; return true;
  }
  stop() { this.q = null; this.pitch = this.roll = 0; }
  // Prowadzi gracza; zwraca kierunek patrzenia. Po ostatniej części oddaje go zwykłemu chodzeniu.
  krok(dt, me, yaw) {
    const q = this.q; if (!q) return yaw; q.t += dt; let t = q.t, k = 0; while (k < 3 && t > q.T[k]) t -= q.T[k++]; const e = Math.min(1, t / (q.T[k] || 1e-6)), gora = q.y0 + q.h;
    if (k !== this.etap) { this.etap = k; if (k) this.dzwiek?.(['', 'chwyt', 'przejscie', 'zeskok'][k]); }
    const nad = q.d - 0.22, drogi = [q.d0 * e, q.d0, q.d0 + (nad - q.d0) * lagodnie(e), nad + 0.22 * e], [d, y] = k === 0 ? [drogi[0], q.y0] : k === 1 ? [drogi[1], q.y0 + q.h * lagodnie(e)] : k === 2 ? [drogi[2], gora + 0.07 * Math.sin(e * Math.PI)] : [drogi[3], Math.max(q.y, gora - 0.5 * G * t * t)];
    me.x = q.x0 - Math.sin(q.yaw) * d; me.z = q.z0 - Math.cos(q.yaw) * d; me.y = y; me.ground = k === 0; const v = k === 0 ? 1.9 : k === 2 ? 1.4 : 0; me.vx = -Math.sin(q.yaw) * v; me.vz = -Math.cos(q.yaw) * v; me.vy = 0; me.land = 0;
    this.pitch = k === 1 ? -0.3 * Math.sin(e * Math.PI) : k === 2 ? -0.14 * Math.sin(e * Math.PI) : 0; this.roll = k === 1 ? 0.045 * Math.sin(e * 2 * Math.PI) : k === 2 ? -0.03 * Math.sin(e * Math.PI) : 0;
    const krecenie = Math.min(1, dt / 0.3), dyw = q.obrot * krecenie; q.obrot -= dyw;
    if (k === 3 && t >= q.T[3]) { me.x = q.x; me.z = q.z; me.y = q.y; me.calm(); me.held = true; me.land = G * q.T[3]; me.vx = -Math.sin(q.yaw) * 1.1; me.vz = -Math.cos(q.yaw) * 1.1; this.stop(); }
    return yaw + dyw;
  }
}
