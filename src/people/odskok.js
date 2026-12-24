// Ludzie odskakują przed deską. Sama logika, bez three.js (dodge-test.mjs); ruch ciała rysuje crowd.js z klatek LEAPS w clips.js.
// Decyduje przewidywany tor: za ile deska dojedzie i jak blisko minie, a nie sam dystans. Osoba w trakcie odskoku ma obiekt `leap`
// (pieszy z walkers.js) albo `dodge` (postać stojąca w stałym miejscu): etap `wait` (jeszcze nie zareagowała), `go` (skacze), `after` (ogląda się), `home` (wraca).
import { LEAP, LEAPS } from './clips.js';
import { hash } from './roles.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)), HALF = Math.PI / 2, NAMES = ['F', 'R', 'B', 'L'];
export const FEAR = { slow: 1.7, time: 1.25, side: 0.34, far: 20, fast: 3.4, wild: 6 }; // m/s, od których deska straszy; sekundy przed dojazdem; zapas z boku; zasięg; od tych prędkości skok i skok z zachwianiem

export class Odskok {
  constructor(W) { this.W = W; let q = 7919; this.rand = () => (q = (q * 16807) % 2147483647) / 2147483647; /* własne losy, żeby odskoki nie zmieniały ruchu miasta */ this.list = []; this.still = []; this.t = 0; this.was = new Map(); this.stat = { leaps: 0, duck: 0 }; }
  // ---------- co jedzie ----------
  // Gracz na desce i deska tocząca się sama (`player.loose`); prędkość z przebytej drogi, więc działa tak samo w locie, na ślizgu i na rampie.
  track(dt, P) {
    this.list.length = 0; if (!(dt > 0)) return; const put = (k, x, y, z, on, r) => {
      const m = this.was.get(k); if (!m) { this.was.set(k, { x, y, z, vx: 0, vz: 0, vy: 0, n: 0 }); return; } const dx = x - m.x, dz = z - m.z, dy = y - m.y, d = Math.hypot(dx, dz); m.x = x; m.y = y; m.z = z; if (!on || d > 25 * dt + 0.6) { m.vx = m.vz = m.vy = 0; m.n = 0; return; } // teleport albo wejście na deskę
      const q = Math.min(1, dt * 14); m.vx += (dx / dt - m.vx) * q; m.vz += (dz / dt - m.vz) * q; m.vy += (dy / dt - m.vy) * q; const v = Math.hypot(m.vx, m.vz); if (++m.n < 4 || v < FEAR.slow) return; this.list.push({ x, y, z, v, ux: m.vx / v, uz: m.vz / v, vy: m.vy, r });
    };
    put('gracz', P.x, P.y || 0, P.z, P.board ?? P.v > 0, 0.3); const B = P.loose; if (B) put('deska', B.x, B.y || 0, B.z, !B.rest, 0.1); else this.was.delete('deska');
  }
  near(p) { for (const T of this.list) if (Math.abs(p.x - T.x) < FEAR.far && Math.abs(p.z - T.z) < FEAR.far) return true; return false; }
  // Zagrożenie dla osoby `p` o promieniu `r`: czas do minięcia i położenie w bok od toru (w prawo dodatnio), albo null.
  risk(T, p, r, more = 0) {
    const dx = p.x - T.x, dz = p.z - T.z; if (Math.abs(dx) > FEAR.far || Math.abs(dz) > FEAR.far) return null; const v = (p.v || 0), c = Math.cos(p.ang), s = Math.sin(p.ang), rx = T.ux * T.v - c * v, rz = T.uz * T.v - s * v, w = Math.hypot(rx, rz); if (w < FEAR.slow) return null;
    const u = (dx * rx + dz * rz) / w, t = Math.max(0, u - 0.35) / w; if (u < 0.1 || t > FEAR.time + more) return null; const mx = dx + c * v * t, mz = dz + s * v * t, lat = mz * T.ux - mx * T.uz; // miejsce osoby w chwili minięcia względem prostej, po której jedzie deska
    if (Math.abs(lat) > r + T.r + FEAR.side + Math.min(0.3, 0.035 * T.v)) return null;
    const dy = T.y + (Math.abs(T.vy) > 1 ? T.vy * t - 4.9 * t * t * (T.y > (p.y || 0) + 0.4 ? 1 : 0) : 0) - (p.y || 0); if (dy < -1.4 || dy > 2.1) return null; return { t, lat, T };
  }

  // ---------- dokąd można odskoczyć ----------
  floor(p, x, z) { return p.floor ? p.floor(x, z) : p.edge?.low ? this.W.pack.floor({ edge: p.edge }, x, z) : this.W.ground.height(x, z); }
  // Cała droga sucha, bez ściany, stopnia i słupka. Kto już stoi ciasno, może się od przeszkody oddalać.
  clear(p, x, z, r) {
    const W = this.W, y = p.y || 0, d = Math.hypot(x - p.x, z - p.z), n = Math.max(1, Math.ceil(d / 0.15)), deep = !!p.edge?.low || y < -1, L = (this.l ??= []); L.length = 0; W.postsNear(x, z, L); const px = -(z - p.z) / (d || 1), pz = (x - p.x) / (d || 1), g = p.gap ? Math.min(p.wide ?? p.gap, p.gap) / 2 : 0;
    for (let i = 1; i <= n + 1; i++) for (const o of g ? [-g, g] : [0]) { // krok dalej niż cel: zapas na ramię i zachwianie
      const k = Math.min(i / n, 1 + 0.12 / Math.max(d, 0.12)), gx = -Math.sin(p.ang) * o, gz = Math.cos(p.ang) * o, X = p.x + (x - p.x) * k + gx, Z = p.z + (z - p.z) * k + gz; if (W.sim.blocked(X, Z, y) || Math.abs(this.floor(p, X, Z) - this.floor(p, p.x, p.z)) > 0.06) return false; if (!deep && W.wet(X, Z, 0.24)) return false;
    }
    if (deep && d > 0.05) { const k = 1 + 0.35 / d; if (Math.abs(this.floor(p, p.x + (x - p.x) * k, p.z + (z - p.z) * k) - this.floor(p, p.x, p.z)) > 0.06) return false; } // peron: zapas do krawędzi
    for (const s of [0.24, -0.24]) if (W.sim.blocked(x + px * s, z + pz * s, y)) return false;
    for (const q of L) { const a = Math.hypot(q[0] - x, q[1] - z), b = Math.hypot(q[0] - p.x, q[1] - p.z); if (a < q[2] + g && a < b + 0.05 && !(this.own && b < 0.35)) return false; }
    const near = (o, X, Z) => { if (o === p || o === W.me || !o.live && o.live !== undefined || Math.abs((o.y || 0) - y) > 1.2) return false; const a = Math.hypot(X - x, Z - z), R = r + (o.r ?? 0.27) + 0.03; if (a >= R) return false; const b = Math.hypot(o.x - p.x, o.z - p.z); return a < Math.max(0.42, Math.min(R, b)); };
    for (const o of W.close(x, z)) { if (o.host === p) continue; const l = o.leap; if (near(o, o.x, o.z) || (l && l.d && near(o, l.x1, l.z1))) return false; } for (const o of this.still) { const l = o.dodge; if (near(o, o.x, o.z) || (l?.d && near(o, l.x1, l.z1)) || (l && near(o, l.x0, l.z0))) return false; } return true;
  }
  plan(p, q, r, L) {
    const { T, lat } = q, side = Math.abs(lat) < 0.06 ? (hash(p.seed ?? 0.5, 91) < 0.5 ? 1 : -1) : Math.sign(lat), out = Math.atan2(side * T.ux, -side * T.uz), need = r + T.r + 0.5 + Math.min(0.25, T.v * 0.025), cap = LEAP * (p.tall ?? 1) * (p.old ? 0.75 : 1), free = L.kind === 'hop' || L.kind === 'stum', opts = [];
    if (free && !p.gap) for (const a of [0, 0.5, -0.5, 1, -1]) opts.push([out + a, a]); else for (let i = 0; i < 4; i++) opts.push([p.ang + i * HALF, 0, i]);
    let best = null, top = -1e9; for (const flip of [false, true]) { if (flip && (best || Math.abs(lat) > 0.42 || q.t < 0.35)) break; // na drugą stronę toru tylko wtedy, gdy po swojej nie ma miejsca
      for (const [dir0, off, axis] of opts) { const dir = flip && axis === undefined ? dir0 + Math.PI : dir0, k = Math.cos(wrap(dir - out)) * (flip ? -1 : 1); if (k < 0.4) continue; const want = clamp((need + (flip ? 1 : -1) * Math.abs(lat)) / k, 0.35, cap);
        for (const d of [want, want * 0.7, 0.34]) { if (d > want + 1e-6) continue; const x = p.x + Math.cos(dir) * d, z = p.z + Math.sin(dir) * d; if (!this.clear(p, x, z, r)) continue; const got = Math.min(need, (flip ? -1 : 1) * Math.abs(lat) + d * k), sc = got * 3 - d * 0.3 - Math.abs(off) * 0.12; if (sc > top) { top = sc; best = { dir, d, x, z, axis }; } break; } } }
    return best;
  }

  // ---------- przebieg ----------
  // `p` = pieszy albo postać stała, `key` = pole ze stanem ('leap' lub 'dodge').
  start(p, key, q, o = {}) {
    const s = p.seed ?? hash(p.shift ?? 0.3, 5), u = this.rand(), old = !!p.old, v = q.T.v, role = p.role, sits = !!o.sits; let kind = role === 'stroller' ? 'cart' : role === 'trolley' ? 'tow' : role === 'dog' || o.led ? 'led' : v < FEAR.fast || (old && v < FEAR.wild) || p.hold || p.gap ? 'step' : v > FEAR.wild && hash(s, 92) < 0.55 && !old ? 'stum' : 'hop'; if (p.gap && v > FEAR.wild && !p.hold) kind = 'hop';
    p[key] = { stage: 'wait', t: 0, wait: Math.max(0, Math.min(0.04 + 0.2 * u + (old ? 0.12 : 0), q.t - 0.45)), kind, sits, d: 0, dir: 0, x0: p.x, z0: p.z, x1: p.x, z1: p.z, ang0: p.ang, ang1: p.ang, rate: old ? 0.8 : 0.95 + 0.15 * hash(s, 93), dur: 1, name: '', full: 0, s: 0, ox: 0, oz: 0, T: { ...q.T }, calm: 0.5 + 0.9 * u, back: false, act: !sits /* gesty są pisane dla stojących */ && hash(s, 94 + Math.floor(this.t)) < (v > 4 ? 0.38 : 0.12) ? (hash(s, 95) < 0.6 ? 'fist' : 'shout') : null, home: !!o.home, hx: undefined, hz: undefined, ha: undefined }; return p[key];
  }
  launch(p, L, r) {
    const T = this.list.find((q) => this.risk(q, p, r, 0.6)), q = T && this.risk(T, p, r, 0.6); if (!q) return false; if (L.sits) { Object.assign(L, { stage: 'go', t: 0, name: 'sitFlinch', dur: 1.2 / L.rate, d: 0, T: { ...T } }); this.stat.duck++; return true; }
    this.own = L.home; const b = this.plan(p, q, r, L); L.T = { ...T }; L.t = 0; L.stage = 'go'; L.x0 = p.x; L.z0 = p.z; L.ang0 = L.ang1 = p.ang; if (!b) { L.name = ['step', 'hop', 'stum'].includes(L.kind) ? 'flinch' : ''; L.dur = 1 / L.rate; L.d = 0; L.x1 = p.x; L.z1 = p.z; this.stat.duck++; return true; }
    this.aim(p, L, b); this.stat.leaps++; return true;
  }
  aim(p, L, b) { const i = b.axis ?? ((Math.round(wrap(b.dir - p.ang) / HALF) % 4) + 4) % 4, turn = b.axis === undefined ? wrap(b.dir - p.ang - i * HALF) : 0; Object.assign(L, { d: b.d, dir: b.dir, x1: b.x, z1: b.z, ang1: p.ang + turn, axis: i, name: L.kind + NAMES[i], full: b.d / (LEAP * (p.tall ?? 1)), dur: LEAPS[L.kind].dur / L.rate }); }
  // Ciało: początek układu postaci (ox, oz) stoi, dopóki stopy są na ziemi, a przesuwa się i obraca tylko w locie; klatka sama niesie biodra o s·d.
  pose(p, L) {
    const K = LEAPS[L.kind], t = clamp(L.t / L.dur, 0, 1); L.s = L.d ? K.s(t) : 0; if (!L.d) { L.ox = L.x0; L.oz = L.z0; p.x = L.x0; p.z = L.z0; return; } const w = K.b > K.a ? clamp((t - K.a) / (K.b - K.a), 0, 1) : 0, k = w * w * (3 - 2 * w); p.ang = L.ang0 + (L.ang1 - L.ang0) * k;
    const a = L.ang1 + L.axis * HALF; L.ox = L.x0 + (L.x1 - Math.cos(a) * L.d - L.x0) * k; L.oz = L.z0 + (L.z1 - Math.sin(a) * L.d - L.z0) * k; const b = p.ang + L.axis * HALF; p.x = L.ox + Math.cos(b) * L.d * L.s; p.z = L.oz + Math.sin(b) * L.d * L.s;
  }
  // Zwraca true, gdy osobą rządzi teraz odskok.
  step(p, key, dt, r, o = {}) {
    let L = p[key]; if (!L) { if (!this.list.length) return false; let q = null; for (const T of this.list) { const n = this.risk(T, p, r); if (n && (!q || n.t < q.t)) q = n; } if (!q || (p.scared > this.t && q.t > 0.6)) return false; L = this.start(p, key, q, o); }
    L.t += dt; if (L.stage === 'wait') { if (L.t < L.wait) return false; if (!this.launch(p, L, r)) { if (L.hx === undefined) { p[key] = null; return false; } L.stage = 'after'; L.t = L.calm + 0.3; L.act = null; return true; } }
    if (L.stage === 'go') { this.pose(p, L); if (L.t < L.dur) return true; L.stage = 'after'; L.t = L.back ? L.calm + 0.5 : 0; if (L.back) return true; p.scared = this.t + 1; return true; }
    // Po odskoku stoi chwilę i patrzy za deską; nowe zagrożenie zaczyna wszystko od nowa.
    if (L.t > 0.15) for (const T of this.list) { const q = this.risk(T, p, r); if (q && q.t < 0.8 && L.t > (L.d ? 0.15 : 0.6)) { const H = L.home && [L.hx ?? L.x0, L.hz ?? L.z0, L.ha ?? L.ang0]; L = this.start(p, key, q, o); L.wait *= 0.5; if (H) [L.hx, L.hz, L.ha] = H; return true; } }
    if (L.t < L.calm + (L.act ? 1.3 : 0) + (L.home ? 0.8 : 0)) return true; if (!L.home || !(L.d || L.hx !== undefined)) { p[key] = null; return !!L.home; }
    // Powrót na swoje miejsce: krok wzdłuż ciała i krok w bok (stopy bez ślizgania), na końcu obrót do dawnego kierunku.
    L.hx ??= L.x0; L.hz ??= L.z0; L.ha ??= L.ang0; const dx = L.hx - p.x, dz = L.hz - p.z, d = Math.hypot(dx, dz), gone = Math.abs(p.x - this.at.x) + Math.abs(p.z - this.at.z) > 150; if (gone) { p.x = L.hx; p.z = L.hz; p.ang = L.ha; p[key] = null; return true; }
    if (d > 0.05) {
      if (this.list.some((T) => this.risk(T, { x: L.hx, z: L.hz, y: p.y, ang: 0, v: 0 }, r, 0.8)) || Math.hypot(this.at.x - L.hx, this.at.z - L.hz) < 0.75) { L.t = L.calm + 0.5; return true; } // droga zajęta: czeka
      const c = Math.cos(p.ang), s = Math.sin(p.ang), f = dx * c + dz * s, g = dz * c - dx * s, along = Math.abs(f) > Math.abs(g), q = along ? f : g, i = (along ? 0 : 1) + (q < 0 ? 2 : 0), m = Math.min(Math.abs(q), LEAP * (p.tall ?? 1)), dir = p.ang + i * HALF, kind = ['tow', 'led', 'cart'].includes(L.kind) ? L.kind : 'step';
      Object.assign(L, { stage: 'go', kind, back: true, t: 0, x0: p.x, z0: p.z, x1: p.x + Math.cos(dir) * m, z1: p.z + Math.sin(dir) * m, ang0: p.ang, ang1: p.ang, act: null, d: m, dir, axis: i, name: kind + NAMES[i], full: m / (LEAP * (p.tall ?? 1)), dur: LEAPS[kind].dur / 0.8 }); return true;
    }
    const k = Math.min(1, dt * 4), a = wrap(L.ha - p.ang), v = clamp(a, -1.4 * dt, 1.4 * dt); L.back = true; p.ang += v; p.x += dx * k; p.z += dz * k; if (Math.abs(a) < 0.02) { p.x = L.hx; p.z = L.hz; p.ang = L.ha; p[key] = null; } return true;
  }
  // Raz na krok symulacji.
  begin(dt, P) { this.t += dt; this.at = P; this.track(dt, P); }
}
