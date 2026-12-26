// Szybkie auta: raz na kilka minut jedno z trzech przelatuje główną ulicą obok gracza. Bez three.js; nadwozia są w world/szybkie.js, dźwięk w audio/szybkie.js.
// Auto jest zwykłym autem z Traffic (światła, piesi, kolizje), tylko patrzy dalej, mocniej hamuje i zmienia pas, żeby wyprzedzać.
import { turn, laneOffset } from './network.js';
import { carBodies } from './traffic.js'; // używane dopiero w trakcie gry, więc wzajemny import nie szkodzi

// top: prędkość na czerwonym polu w kolejnych biegach (m/s); red i idle: obroty; cut: przerwa na zmianę biegu; pops: ile strzałów po zdjęciu gazu.
export const FAST = {
  gruchot: { length: 4.36, width: 1.74, base: 2.59, vmax: 26, accel: 4.2, top: [12, 20, 29, 39], red: 6400, idle: 850, cut: 0.32, pops: 5 },
  bawaria: { length: 4.47, width: 1.86, base: 2.7, vmax: 32, accel: 7, top: [14, 22, 31, 41, 52], red: 7200, idle: 900, cut: 0.1, pops: 4 },
  ferrati: { length: 4.49, width: 1.96, base: 2.89, vmax: 35, accel: 8, top: [15, 23, 32, 42, 54], red: 8800, idle: 1100, cut: 0.07, pops: 2 },
};
export const FAST_IDS = Object.keys(FAST);
export const FAST_KINDS = FAST_IDS.map((id) => ({ id, ...FAST[id], fast: true }));
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));

export class Szybkie {
  constructor(sim, cars) { this.sim = sim; this.cars = cars; this.all = sim.cars.filter((c) => !c.kind.fast).map((c) => c.id); this.close = []; this.on = null; this.wait = 120 + Math.random() * 60; this.can = () => true; /* czy model auta jest już wczytany */ this.only = 0; this.last = -1; this.engine = { rpm: 0, gear: 0, gas: 0, cut: 0, pop: 0, left: 0, seq: 0 }; }
  // ?szybkie=1|2|3: przejazd wybranego auta po 5 s i potem co kilkanaście sekund.
  test(n) { this.only = clamp(Math.round(n), 1, 3); this.wait = 5; }
  // Najbardziej prosty dalszy ciąg ulicy, najlepiej też głównej.
  next(e) { let b = null, w = 1e9; for (const n of e.next) { const k = Math.abs(turn(e.headOut, n.headIn)) + (n.main ? 0 : 0.35); if (k < w) { w = k; b = n; } } return b; }
  // Jak blisko gracza przejdzie trasa z odcinka `e` od metra `s` i ile metrów do tego miejsca.
  pass(e, s) {
    const P = this.sim.player; let miss = 1e9, at = 0, d = 0; for (let f = e, u = s; f && d < 480; ) { const q = f.point(u), m = Math.hypot(q.x - P.x, q.z - P.z); if (m < miss) { miss = m; at = d; } u += 12; d += 12; if (u > f.length) { u -= f.length; f = this.next(f); if (f) u = Math.min(u, f.length); } } return { miss, at };
  }
  // Czy do gracza będzie zielona fala: światła na trasie w chwili, gdy auto tam dojedzie.
  green(e, s, far) { const S = this.sim; for (let f = e, d = -s; f && d < far; d += f.length, f = this.next(f)) for (const st of f.stops) if (d + st.s > 0 && d + st.s < far && S.lightAt(st, S.time + 1 + (d + st.s) / 21) !== 0) return false; return true; }
  start() {
    const S = this.sim, P = S.player, best = []; if (Math.abs(P.x) > 1e5) return false;
    for (const e of S.mains) for (let s = Math.min(8, e.length / 2); s < e.length; s += 25) {
      const q = e.point(s), D = Math.hypot(q.x - P.x, q.z - P.z); if (D < 110 || D > 420 || S.faded(q.x, q.z) > 0) continue; const w = this.pass(e, s); if (w.miss > 150 || w.at < 100) continue;
      if (S.seen(q.x, q.z) || S.seen(q.x - Math.cos(q.ang) * 6, q.z - Math.sin(q.ang) * 6)) continue; best.push({ e, s, at: w.at, k: w.miss + Math.abs(w.at - 230) * 0.25 });
    }
    best.sort((a, b) => a.k - b.k); this.tries = (this.tries ?? 0) + 1; const wave = best.filter((b) => this.green(b.e, b.s, b.at + 90)); if (!wave.length && this.tries < (this.only ? 8 : 40)) return false; // czeka na zielone, najdłużej minutę
    let i = this.only ? this.only - 1 : Math.floor(Math.random() * 3); if (!this.only && i === this.last) i = (i + 1) % 3; const c = this.cars[i]; if (!this.can(FAST_IDS[i])) return false;
    for (const b of (wave.length ? wave : best).slice(0, 24)) for (let n = 0; n < 2; n++) if (S.putCar(c, b.e, b.s / b.e.length)) { const w = (c.shift = this.lean(c.edge, c.lane)), sx = -Math.sin(c.ang) * w, sz = Math.cos(c.ang) * w; c.fx += sx; c.fz += sz; c.rx += sx; c.rz += sz; if (S.seen(c.fx, c.fz) || S.seen(c.fx - Math.cos(c.ang) * c.kind.length, c.fz - Math.sin(c.ang) * c.kind.length)) { S.park(c); continue; } /* pas leży obok środka jezdni, więc sprawdzam jeszcze raz */ c.v = Math.min(18, Math.max(3, S.gap(c)[0] * 0.45)); this.on = c; this.last = i; this.tries = 0; this.age = 0; this.calm = 0; Object.assign(this.engine, { gear: 1, gas: 1, cut: 0, left: 0 }); return true; }
    return false;
  }
  stop() { if (this.on && !this.on.away) this.sim.park(this.on); this.on = null; this.wait = this.only ? 9 : 240 + Math.random() * 240; }
  // Wolne metry na pasie: przed autem i za nim; przed końcem odcinka zagląda na następny.
  free(c, lane) {
    const e = c.edge; let ahead = e.length - c.s, back = 99, cut = false, v = 0; for (const o of e.cars) if (o !== c && o.lane === lane) { if (o.s >= c.s) { const d = o.s - o.kind.length - c.s; if (!cut || d < ahead) { ahead = d; cut = true; v = o.v; } } else back = Math.min(back, c.s - c.kind.length - o.s - Math.max(0, o.v - c.v) * 2); }
    if (!cut) { const n = this.next(e); if (n) { let more = 70; for (const o of n.cars) if (o.lane === Math.min(lane, n.lanes - 1)) if (o.s - o.kind.length < more) { more = o.s - o.kind.length; v = o.v; } ahead += more; } } return { ahead, back, v };
  }
  // Zmiana pasa: tor przeskakuje na sąsiedni, a `shift` prowadzi nadwozie płynnie w bok.
  overtake(c, dt) {
    if ((this.calm -= dt) > 0 || Math.abs(c.shift - this.lean(c.edge, c.lane)) > 0.4) return; this.calm = 0.25; const e = c.edge, L = c.legs[0]; if (e.lanes < 2 || c.v < 4 || (c.from && c.s < c.from.b + 1) || c.s > e.length - (L.link?.a ?? 0) - Math.max(6, c.v * 0.6)) return;
    const now = this.free(c, c.lane); if (now.ahead > 25 + c.v * 1.8 || now.ahead < 4 + Math.max(0, c.v - now.v) * 2) return; /* za blisko: zahaczyłby tył poprzednika */ let to = -1, best = now.ahead + 12; for (const l of [c.lane - 1, c.lane + 1]) if (l >= 0 && l < e.lanes) { const f = this.free(c, l); if (f.back > 2.5 && f.ahead > best) { best = f.ahead; to = l; } }
    if (to < 0) return; c.shift += laneOffset(e, c.lane) - laneOffset(e, to); c.lane = to; c.legs.length = 1; c.legs[0] = { e, lane: to, link: null }; this.sim.extend(c); this.calm = 1.2;
  }
  // Bok po zmianie pasa: najwyżej 4 m/s, przy końcu łagodniej.
  settle(c, dt) { const off = c.shift - this.lean(c.edge, c.lane), r = Math.min(4, 0.26 * c.v) * clamp(Math.abs(off) * 1.6, 0.12); c.shift -= Math.sign(off) * Math.min(Math.abs(off), r * dt); }
  // Gdzie pas z mapy nachodzi na pas z przeciwka (Świętokrzyska), auto trzyma się dalej od niego: przesunięcie w bok w metrach, liczone raz na pas.
  lean(e, lane) {
    const k = (e.lean ??= []); if (k[lane] !== undefined) return k[lane]; let best = 9;
    for (const f of [0.15, 0.4, 0.65, 0.9]) { const q = e.point(e.length * f, laneOffset(e, lane)); for (const o of this.sim.mains) { if (o === e) continue; for (let s = 1; s < o.length; s += 3) { const m = o.point(s); if (Math.abs(m.x - q.x) > 14 || Math.abs(m.z - q.z) > 14 || Math.cos(m.ang - q.ang) > -0.9) continue; for (let l = 0; l < o.lanes; l++) { const n = o.point(s, laneOffset(o, l)), dx = n.x - q.x, dz = n.z - q.z, u = dx * Math.cos(q.ang) + dz * Math.sin(q.ang), v = dz * Math.cos(q.ang) - dx * Math.sin(q.ang); if (Math.abs(u) < 2 && Math.abs(v) < best) best = Math.abs(v); } } } }
    return (k[lane] = best < 2.3 ? Math.min(1.5, 2.3 - best) : 0); // ruch prawostronny: plus to w prawo, od przeciwnego kierunku
  }
  motor(c, dt) {
    const M = this.engine, K = c.kind; M.cut = Math.max(0, M.cut - dt); const want = c.v / K.top[M.gear] * K.red, pull = c.acc > 0.4 || (c.acc > -0.4 && c.v > 8);
    if (!M.cut) { if (want > K.red * 0.96 && M.gear < K.top.length - 1) { M.gear++; M.cut = K.cut; M.seq++; M.pop = 1; } else if (M.gear && c.v < K.top[M.gear - 1] * (c.acc < -1 ? 0.8 : 0.5)) { M.gear--; if (c.acc < -1) M.cut = K.cut; } }
    const gas = M.cut ? 0 : pull ? clamp(0.45 + c.acc / K.accel * 0.7) : 0; if (gas < 0.1 && M.gas > 0.5 && !M.cut && M.rpm > K.red * 0.5) M.left = K.pops; // po zdjęciu gazu strzela z wydechu
    if (M.left > 0 && Math.random() < dt * 5) { M.left--; M.seq++; M.pop = 0.5 + Math.random() * 0.5; }
    // Na światłach kierowca przygazowuje.
    let rev = 0; if (c.v < 0.5) { this.blip = (this.blip ?? 1) - dt; if (this.blip < 0) rev = this.blip > -0.35 ? 1 : ((this.blip = 0.6 + Math.random() * 2.2), 0); }
    M.gas += (Math.max(gas, rev) - M.gas) * Math.min(1, dt * 14); const goal = Math.max(K.idle, c.v < 3 ? K.idle + (rev ? K.red * 0.7 : c.v * 700) : want); M.rpm += (goal - M.rpm) * Math.min(1, dt * (c.v < 3 && !rev ? 4 : 11));
  }
  // Hamulec awaryjny, liczony co klatkę: pas przed maską na drogę hamowania, z ludźmi i autami przesuniętymi tam, gdzie będą, gdy auto dojedzie. Zwraca najwyższe dozwolone przyspieszenie.
  guard(c) {
    const S = this.sim, q = S.q, v = c.v, reach = 2.6 + v * 0.25 + (v * v) / 16, half = c.kind.width / 2, near = this.close, P = S.player; near.length = 0;
    for (const p of S.people) if (p.live && !(p.y < -1.5) /* przejście pod jezdnią */ && p.trip?.state !== 'inside' && Math.abs(p.x - c.fx) < reach + 6 && Math.abs(p.z - c.fz) < reach + 6) near.push(p); if (P.y < 2.5 && P.y > -1.5 && Math.abs(P.x - c.fx) < reach + 6 && Math.abs(P.z - c.fz) < reach + 6) near.push(P);
    const cars = S.cars.filter((o) => o !== c && !o.away && Math.abs(o.fx - c.fx) < reach + 20 && Math.abs(o.fz - c.fz) < reach + 20 && Math.abs((o.y || 0) - (c.y || 0)) < 2).flatMap((o) => carBodies(o).map((b) => ({ ...b, v: o.v })));
    if (v < 4) { const ca = Math.cos(c.ang), sa = Math.sin(c.ang); for (const p of near) { const dx = p.x - c.fx, dz = p.z - c.fz, u = dx * ca + dz * sa; if (u < 0.3 && u > -c.kind.length && Math.abs(dz * ca - dx * sa) < half + 0.05) return v > 0.3 ? -8 : -0.5; } } /* ktoś przeciska się obok stojącego auta: rusza dopiero, gdy przejdzie */
    for (let d = 0; d < reach; d += 0.7) {
      S.where(c, d, q); const t = Math.min(2, d / Math.max(2, v)), X = q.x - q.uz * c.shift, Z = q.z + q.ux * c.shift; let hit = false;
      for (const p of near) { const w = p === P ? 0 : (p.v ?? 0) * t, dx = p.x + Math.cos(p.ang ?? 0) * w - X, dz = p.z + Math.sin(p.ang ?? 0) * w - Z, u = dx * q.ux + dz * q.uz; if (u > -0.6 && u < 0.7 && Math.abs(dx * q.uz - dz * q.ux) < half + 0.45) { hit = true; break; } }
      if (!hit) for (const b of cars) { const ca = Math.cos(b.ang), sa = Math.sin(b.ang); for (const side of [-half, 0, half]) { const dx = X - q.uz * side - b.x - ca * b.v * t, dz = Z + q.ux * side - b.z - sa * b.v * t; if (Math.abs(dx * ca + dz * sa) < b.L / 2 + 0.25 && Math.abs(dz * ca - dx * sa) < b.W / 2 + 0.2) { hit = d > 0 || b.v < 0.3; break; } } if (hit) break; }
      if (hit) { const room = d - 0.9; if (room <= 0.2) return -10; const need = (v * v) / (2 * room); return need > 4 ? -Math.min(12, need * 1.15) : room < 2 && v < 2 ? -2 : 9; }
    }
    return 9;
  }
  step(c, dt) { this.overtake(c, dt); this.settle(c, dt); }
  update(dt) {
    const c = this.on, S = this.sim; if (!c) { if ((this.wait -= dt) < 0 && !this.start()) this.wait = 1.5; return; }
    this.age += dt; if (c.away) { this.on = null; this.stop(); return; } this.motor(c, dt); const P = S.player, d = Math.hypot(c.fx - P.x, c.fz - P.z), ahead = (P.x - c.fx) * Math.cos(c.ang) + (P.z - c.fz) * Math.sin(c.ang) > 0;
    if (!S.watched(c) && ((d > 330 && !ahead) || d > 600 || (this.age > 150 && d > 120))) this.stop();
  }
}
