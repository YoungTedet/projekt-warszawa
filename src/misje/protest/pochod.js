// Pochód: prawdziwi przechodnie z symulacji (Walkers), których na czas marszu prowadzi misja. Bez three.js, używa go też test.
// Osoba z polem `marsz` nie idzie po sieci chodników: walkers.js oddaje jej krok tutaj. Gracz zostawia za sobą ślad, a każdy ma na nim swoje miejsce (rząd i pas), więc kolumna skręca tak, jak szedł prowadzący.
import { opinia } from './hasla.js';
const { cos, sin, hypot, atan2, min, max, floor, ceil, sqrt, PI, abs, sign } = Math, clamp = (v, a, b) => max(a, min(b, v)), wrap = (a) => atan2(sin(a), cos(a));
const KROK = 0.4, PIERWSZY = 3.4, RZAD = 1.35, PAS = 0.95, SZYBKO = 3, DOGANIA = 4; // m: co ile punkt śladu, pierwszy rząd za graczem, odstęp rzędów i pasów; m/s: gonienie kolumny i dobieganie z daleka
export const nadajeSie = (p) => p.live && !p.marsz && !p.trip && !p.bieg && (p.role === 'solo' || p.role === 'pair') && !(p.y < -0.5) && !p.edge?.low && !p.leap && p.goal?.what !== 'sit';

export class Pochod {
  constructor(W, tematy) { this.W = W; this.tematy = tematy; this.slad = []; this.S = 0; this.ludzie = []; this.obrazeni = new Map(); this.t = 0; this.podskok = 0; this.glosno = 0; /* s: tyle jeszcze trwa okrzyk */ this.v = 0; }
  // Ślad zaczyna się za plecami prowadzącego.
  start(x, z, ang) { this.slad = []; this.S = 0; for (let k = 30; k >= 0; k--) this.punkt(x - cos(ang) * k * KROK, z - sin(ang) * k * KROK); this.gx = x; this.gz = z; }
  punkt(x, z) { const o = this.slad.at(-1); if (o) this.S += hypot(x - o[0], z - o[1]); this.slad.push([x, z, this.S]); if (this.slad.length > 1400) this.slad.splice(0, 400); }
  // Punkt śladu w odległości `s` od jego początku i kierunek marszu w tym miejscu.
  na(s, o = {}) {
    const L = this.slad, n = L.length; let a = 0, b = n - 1; if (s <= L[0][2]) b = 1; else if (s >= L[b][2]) a = b - 1; else while (b - a > 1) { const m = (a + b) >> 1; if (L[m][2] <= s) a = m; else b = m; }
    const p = L[a], q = L[b], d = q[2] - p[2] || 1, k = clamp((s - p[2]) / d, 0, 1), c = L[max(0, a - 3)], e = L[min(n - 1, b + 3)]; o.x = p[0] + (q[0] - p[0]) * k; o.z = p[1] + (q[1] - p[1]) * k; o.ang = atan2(e[1] - c[1], e[0] - c[0]); return o;
  }
  // Klatka: gdzie jest prowadzący. Miejsca w kolumnie zmieniają się tylko wtedy, gdy zmienia się skład.
  krok(dt, x, z) {
    this.t += dt; const d = hypot(x - this.gx, z - this.gz); if (d > KROK) { this.v += (min(4, d / max(this.odP ?? dt, dt)) - this.v) * 0.5; this.odP = 0; this.punkt(x, z); this.gx = x; this.gz = z; } else { this.odP = (this.odP ?? 0) + dt; if (this.odP > 0.6) this.v = 0; }
    this.podskok = max(0, this.podskok - dt); this.glosno = max(0, this.glosno - dt); if (this.brudny) this.ustaw(); for (const [id, t] of this.obrazeni) if (t < this.t) this.obrazeni.delete(id);
  }
  get osob() { return this.ludzie.reduce((a, p) => a + (p.gap ? 2 : 1), 0); }
  get szer() { return clamp(ceil(sqrt(this.osob * 0.75)), 2, 7); }
  get dlugosc() { return PIERWSZY + (ceil(this.osob / this.szer) - 1) * RZAD; }
  ustaw() { const w = this.szer; let r = 0, c = 0; for (const p of this.ludzie) { const n = p.gap ? 2 : 1; if (c + n > w) { r++; c = 0; } Object.assign(p.marsz, { rzad: r, kol: c, tyl: PIERWSZY + r * RZAD + (p.seed * 37 % 1) * 0.35, bok: (c + (n - 1) / 2 - (w - 1) / 2) * PAS + ((p.seed * 53) % 1 - 0.5) * 0.2, w }); c += n; } this.brudny = false; }

  // Przechodnie, których da się zwerbować: { kto, o, d, ile }, od najbliższych.
  blisko(x, z, R = 26) { const l = []; for (const p of this.W.people) { if (!nadajeSie(p) || this.obrazeni.has(p.id) || abs(p.x - x) > R || abs(p.z - z) > R) continue; const d = hypot(p.x - x, p.z - z); if (d < R) l.push({ kto: p, o: opinia(p.seed, this.tematy), d, ile: p.gap ? 2 : 1 }); } return l.sort((a, b) => a.d - b.d); }
  opinia(p) { return opinia(p.seed, this.tematy); }
  odczep(p) { const W = this.W; W.board?.quit(p); W.leave(p); Object.assign(p, { mode: 'walk', goal: null, hold: 0, wst: null, chce: null, znaj: null, leap: null, talks: 0, free: false, arrived: false, lost: 0, zwrot: 0, dest: null, next: null, heel: 1 }); }
  bierz(p, tryb, inne = {}) { this.odczep(p); p.marsz = { P: this, tryb, s: null, k: 1, klin: 0, rzad: 9, tyl: 6, bok: 0, od: this.t, duch: 0, plakat: false, hej: false, w: 2, ...inne }; }
  dolacz(p) { this.bierz(p, 'idzie'); this.ludzie.push(p); this.brudny = true; }
  // Odchodzi do najbliższego chodnika i dalej żyje swoim życiem.
  pusc(p, obrazony = false) { const i = this.ludzie.indexOf(p); if (i >= 0) { this.ludzie.splice(i, 1); this.brudny = true; } if (obrazony) this.obrazeni.set(p.id, this.t + 50); if (p.marsz) { p.marsz.tryb = 'odchodzi'; p.marsz.cel = this.chodnik(p); p.marsz.od = this.t; } }
  rozwiaz() { for (const p of [...this.ludzie]) this.pusc(p); }
  // Najbliższe miejsce na sieci chodników: { e, s, x, z }.
  chodnik(p) { const q = {}; let b = 1e9, o = null; for (const e of this.W.edges) { if (e.low || e.crossing || e.shut || e.dead || e.length < 3) continue; const h = e.p[0]; if (abs(h[0] - p.x) > 90 + e.length || abs(h[1] - p.z) > 90 + e.length) continue; for (let s = 1; s < e.length; s += 2) { e.point(s, 0, q); const d = hypot(q.x - p.x, q.z - p.z); if (d < b) { b = d; o = { e, s, x: q.x, z: q.z }; } } } return o; }
  // Ktoś z daleka, kogo gracz nie widzi, staje w konkretnym miejscu (kontrprotest).
  sprowadz(x, z, ang, n, wolny) { const l = this.W.people.filter((p) => nadajeSie(p) && p.role === 'solo' && !this.W.sim.seen(p.x, p.z) && hypot(p.x - x, p.z - z) > 30).slice(0, n); return l.map((p, i) => { const [a, b] = wolny(i); this.bierz(p, 'stoi', { x: a, z: b, ang }); Object.assign(p, { x: a, z: b, y: 0, ang, v: 0 }); return p; }); }

  // Krok jednej osoby; woła go Walkers.update zamiast własnego marszu.
  osoba(p, dt) {
    const M = p.marsz, W = this.W, T = (this.q ??= {}); let tx, tz, v = 0, face = null; dt = min(dt, 0.1); if (!(dt > 0)) return;
    if (M.tryb === 'stoi') { tx = M.x; tz = M.z; face = M.ang; v = min(1.4, hypot(tx - p.x, tz - p.z) * 1.2); }
    else if (M.tryb === 'odchodzi') {
      const c = M.cel; if (!c || hypot(c.x - p.x, c.z - p.z) < 1 || this.t - M.od > 45) { this.oddaj(p, c); return; } tx = c.x; tz = c.z; v = p.pace * 0.95;
    } else {
      const cel = this.S - M.tyl; if (M.s === null) { let b = 1e9; for (const q of this.slad) { const d = hypot(q[0] - p.x, q[1] - p.z); if (d < b) { b = d; M.s = q[2]; } } } // gdzie najbliżej do kolumny
      // Marchewka: punkt śladu tuż przed osobą, który ucieka w stronę jej miejsca w kolumnie.
      const punkt = () => { const e = this.na(M.s, T), b = M.bok * M.k; tx = e.x - sin(e.ang) * b; tz = e.z + cos(e.ang) * b; return hypot(tx - p.x, tz - p.z); }; let odl = punkt(); if (M.s > cel) { M.s = cel; odl = punkt(); } else for (let i = 0; i < 12 && odl < 1.3 && M.s < cel; i++) { M.s = min(cel, M.s + 0.2); odl = punkt(); } const rest = cel - M.s, e = T;
      const D = odl; v = rest > 0.6 ? min(rest > 8 ? DOGANIA : SZYBKO, this.v + 0.3 + rest * 0.45) : D < 0.3 && this.v < 0.2 ? 0 : min(SZYBKO, this.v * 0.75 + D * 1.1); if (v < 0.35) v = 0; face = v ? null : this.kuTemu ? atan2(this.kuTemu[1] - p.z, this.kuTemu[0] - p.x) : e.ang;
    }
    const dx = tx - p.x, dz = tz - p.z, D = hypot(dx, dz), duch = (M.duch = M.klin > 2.2 ? 1.6 : max(0, (M.duch ?? 0) - dt)) > 0; if (M.klin > 2.2) M.klin = 0; let wx = 0, wz = 0; if (v && D > 0.02) { wx = (dx / D) * v; wz = (dz / D) * v; const tempo = p.pace; p.pace = v; /* granica prędkości w avoid() */ if (!duch && W.avoid(p, wx, wz, null, dt)) { wx = W.wynik.x; wz = W.wynik.z; } p.pace = tempo; }
    const ox = p.x, oz = p.z, wolno = (x, z) => !W.sim.blocked(x, z, p.y || 0); let nx = p.x + wx * dt, nz = p.z + wz * dt; if (!duch && !wolno(nx, nz) && wolno(ox, oz)) { if (wolno(nx, oz)) nz = oz; else if (wolno(ox, nz)) nx = ox; else { nx = ox; nz = oz; } M.k = max(0, M.k - dt * 2.5); } else M.k = min(1, M.k + dt * 0.25);
    p.x = nx; p.z = nz; const szlo = hypot(nx - ox, nz - oz) / dt; if (v > 0.5 && szlo < v * 0.35) M.klin += dt; else M.klin = max(0, M.klin - dt * (v > 2 && szlo < 1 ? 0.3 : 1.5)); /* kto drepcze w miejscu, choć goni kolumnę, też w końcu się przeciska */
    const chce = szlo > 0.25 ? atan2(nz - oz, nx - ox) : face ?? p.ang, r = clamp(wrap(chce - p.ang) * 7, -4.2, 4.2); p.turn = r; p.ang = wrap(p.ang + r * dt); p.v = szlo * max(0.2, cos(wrap(chce - p.ang))); p.wide = p.gap ? 0.8 : 0; p.szyk = p.gap ? wrap(p.szyk + clamp(wrap(p.ang - p.szyk), -2 * dt, 2 * dt)) : p.ang; p.owe = 0;
    const y = W.ground.height(p.x, p.z), skok = this.podskok > 0 && M.tryb === 'idzie' ? 0.17 * abs(sin((this.t + (p.seed * 0.17)) * PI / 0.6)) : 0; M.y = (M.y ?? y) + clamp(y - (M.y ?? y), -1.3 * dt, 1.3 * dt); p.y = M.y + skok;
  }
  // Wraca do zwykłego życia na wskazanym odcinku.
  oddaj(p, c) { p.marsz = null; if (!c) { p.live = false; p.x = 1e6; return; } const W = this.W; Object.assign(p, { edge: c.e, s: c.s, next: null, dest: null, wide: p.gap, file: 0 }); W.want(c.e); const o = W.side(p); if (abs(o) > W.wide(c.e) + 2) { Object.assign(p, { x: c.x, z: c.z }); } p.off = p.base = clamp(W.side(p), -W.wide(c.e), W.wide(c.e)); W.anchor(p); }
}
