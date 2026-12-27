// Ludzie odskakują przed deską. Sama logika, bez three.js (dodge-test.mjs); ruch ciała rysuje crowd.js z klatek LEAPS w clips.js.
// Decyduje przewidywany tor: za ile deska dojedzie i jak blisko minie, a nie sam dystans. Osoba w trakcie odskoku ma obiekt `leap`
// (pieszy z walkers.js) albo `dodge` (postać stojąca w stałym miejscu): etap `wait` (jeszcze nie zareagowała), `go` (skacze), `after` (ogląda się), `home` (wraca).
import { LEAP, LEAPS, STAY } from './clips.js';
import { hash } from './roles.js';
import { Upadek } from './upadek.js';
import { grubosc } from './grubosc.js';
import { dobierz, gdzie } from './odskok-nagrane.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)), HALF = Math.PI / 2, NAMES = ['F', 'R', 'B', 'L'];
const KROTKO = [0.25, 0.5, 0.75, 1], DLUGO = [...KROTKO, 1.3, 1.6];
export const FEAR = { slow: 1.7, time: 0.80, side: 0.34, far: 32, fast: 3.4, wild: 6, ucho: 2.2, luz: 0.06, skok: 0.58 }; // m/s, od których deska straszy; sekundy przed dojazdem; zapas z boku; luz = przerwa między deską a ciałem, przy której już nie skacze, tylko się usuwa; skok = na ile sekund przed dojazdem rusza się z miejsca; zasięg; od tych prędkości skok i skok z zachwianiem; od tej prędkości kółka słychać za plecami

// Czym człowiek ucieka: zależy od wieku, prędkości deski i rzeczy w ręku; ziarno i czas losują jedną z możliwości.
export const FIXED = /^(lotus|lean|hug|lie|guitar|barista|ride|scoot|drive|car)/; // z tych ruchów nikt nie odskakuje ani się nie przewraca
const STOJA = new Set(['stroller', 'trolley']); // wózek i walizka na kółkach: człowiek zostaje na nogach
export const pick = (l, u) => l[Math.min(l.length - 1, Math.floor(u * l.length))];
function manner(p, v, u, czas) {
  if (p.gap && p.role === 'pair' && u > 0.55) return 'nagrany'; if (!p.gap && u < (czas > 1.05 ? 0.78 : 0.62) && !(p.carry && v >= FEAR.fast && u < 0.24)) return 'nagrany'; u = p.gap ? u : p.carry && u < 0.24 ? u : clamp((u - (czas > 1.05 ? 0.78 : 0.62)) / (czas > 1.05 ? 0.22 : 0.38), 0, 0.999); // większość ucieka ruchem nagranym (odskok-nagrane.js)
  if (p.gap) return v > FEAR.fast && p.role !== 'stroller' ? 'pull' : 'step'; if (p.old) return v < FEAR.wild ? pick(['step', 'heart', 'heart', 'tiptoe'], u) : pick(['heart', 'cover', 'shield', 'hop'], u);
  if (v < FEAR.fast) return pick(['step', 'tiptoe', 'step'], u); if (p.carry && u < 0.6) return 'drop'; if (v > FEAR.wild) return pick(['stum', 'trip', 'cover', 'spin', 'dash', 'hop', 'shield'], p.carry ? (u - 0.6) / 0.4 : u); return pick(['hop', 'spin', 'shield', 'tiptoe', 'cover', 'dash'], p.carry ? (u - 0.6) / 0.4 : u);
}
// Co robi, gdy już stoi bezpiecznie; null = tylko patrzy za deską.
const after = (p, v, u) => pick(p.old ? ['phew', 'phew', 'shoo', 'temple', 'fist', 'shrug', null, null] : v < FEAR.fast ? ['shoo', 'shrug', null, null, null, null] : (p.age ?? 0.5) < 0.42 ? ['laugh', 'clap', 'temple', 'gape', 'shrug', 'shout', 'fist', null, null] : ['temple', 'fist', 'shout', 'shrug', 'shoo', 'gape', 'phew', 'laugh', null, null], u);

export class Odskok {
  constructor(W) { this.W = W; let q = 7919; this.rand = () => (q = (q * 16807) % 2147483647) / 2147483647; /* własne losy, żeby odskoki nie zmieniały ruchu miasta */ this.list = []; this.goscie = []; /* postacie i pojazdy ze scenek, które piesi mają omijać: { x, z, y, v, ang, r, spot: true, host, straszy } */ this.still = []; this.spots = []; this.t = 0; this.was = new Map(); this.stat = { leaps: 0, duck: 0 }; }
  // ---------- co jedzie ----------
  // Gracz na desce i deska tocząca się sama (`player.loose`); prędkość z przebytej drogi, więc działa tak samo w locie, na ślizgu i na rampie.
  track(dt, P) {
    this.list.length = 0; if (!(dt > 0)) return; const put = (k, x, y, z, on, r) => {
      const m = this.was.get(k); if (!m) { this.was.set(k, { x, y, z, vx: 0, vz: 0, vy: 0, n: 0, om: 0, kat: 0 }); return; } const dx = x - m.x, dz = z - m.z, dy = y - m.y, d = Math.hypot(dx, dz); m.x = x; m.y = y; m.z = z; if (!on || d > 25 * dt + 0.6) { m.vx = m.vz = m.vy = 0; m.n = 0; return; } // teleport albo wejście na deskę
      if (m.n >= 4 && !m.odd && Math.hypot(dx / dt - m.vx, dz / dt - m.vz) > 6) { m.odd = true; if (Math.hypot(m.vx, m.vz) < FEAR.slow) return; } else { m.odd = false; // jednorazowe przestawienie deski to nie prędkość; dwie takie klatki z rzędu już tak
      const q = Math.min(1, dt * 14); m.vx += (dx / dt - m.vx) * q; m.vz += (dz / dt - m.vz) * q; m.vy += (dy / dt - m.vy) * q; } const v = Math.hypot(m.vx, m.vz); const kat = Math.atan2(m.vz, m.vx); m.om = m.n > 3 && v > FEAR.slow ? m.om + (clamp(wrap(kat - m.kat) / dt, -3, 3) - m.om) * Math.min(1, dt * 9) : 0; m.kat = kat; /* jak szybko deska skręca (rad/s, w prawo dodatnio) */ if (++m.n < 4 || v < FEAR.slow) return; this.list.push({ x, y, z, v, ux: m.vx / v, uz: m.vz / v, vy: m.vy, r, om: m.om });
    };
    put('gracz', P.x, P.y || 0, P.z, P.board ?? P.v > 0, 0.3); const B = P.loose; if (B) put('deska', B.x, B.y || 0, B.z, !B.rest, 0.1); else this.was.delete('deska'); for (const o of this.goscie) if (o.straszy) put(o.straszy, o.x, o.y || 0, o.z, o.v > FEAR.slow, 0.3);
  }
  near(p) { for (const T of this.list) if (Math.abs(p.x - T.x) < FEAR.far && Math.abs(p.z - T.z) < FEAR.far) return true; return false; }
  zaPlecami(p, T) { const dx = T.x - p.x, dz = T.z - p.z; return T.v > FEAR.ucho && dx * Math.cos(p.ang) + dz * Math.sin(p.ang) < -0.25 * Math.hypot(dx, dz); }
  // O ile sekund wcześniej niż FEAR.time ktoś reaguje: kółka na chodniku słychać z daleka, a jadącego z przodu widać. Kto patrzy w telefon, zauważa później.
  wczesniej(p, T) { const s = p.seed ?? hash(p.shift ?? 0.3, 5), u = hash(s, 61 + Math.floor(this.t * 0.4)), k = this.zaPlecami(p, T) ? 0.3 + 0.35 * u : 0.05 + 0.3 * u; return p.carry === 'phone' ? k * 0.45 : k; }
  // O ile metrów w prawo zniesie deskę skręt, gdy minie t sekund. Kto widzi, że deska już go omija, nie ucieka.
  skret(T, t) { const om = Math.abs(T.om || 0) < 0.25 ? 0 : T.om; return clamp(0.5 * om * T.v * t * t, -1.4, 1.4); }
  // Zagrożenie dla osoby `p` o promieniu `r`: czas do minięcia i położenie w bok od toru (w prawo dodatnio), albo null.
  risk(T, p, r, more = 0) {
    const dx = p.x - T.x, dz = p.z - T.z; if (Math.abs(dx) > FEAR.far || Math.abs(dz) > FEAR.far) return null; const v = (p.v || 0), c = Math.cos(p.ang), s = Math.sin(p.ang), rx = T.ux * T.v - c * v, rz = T.uz * T.v - s * v, w = Math.hypot(rx, rz); if (w < FEAR.slow) return null;
    const u = (dx * rx + dz * rz) / w, t = Math.max(0, u - 0.35) / w; if (u < 0.1 || t > FEAR.time + more) return null; const mx = dx + c * v * t, mz = dz + s * v * t, lat = mz * T.ux - mx * T.uz - this.skret(T, t); // miejsce osoby w chwili minięcia względem toru deski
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
    return !this.taken(p, x, z, r - (p.gap || 0) / 2);
  }
  // Odstęp między osobami; para i ktoś z wózkiem obok to odcinek w poprzek kierunku, a nie punkt w środku.
  apart(p, x, z, o, X, Z) {
    const g = p.gap ? (p.wide ?? p.gap) / 2 : 0, h = o.gap ? (o.wide ?? o.gap) / 2 : 0, dx = X - x, dz = Z - z; if (!g && !h) return Math.hypot(dx, dz); const P = p.szyk ?? p.ang, O = o.szyk ?? o.ang, ux = -Math.sin(P) * g, uz = Math.cos(P) * g, vx = -Math.sin(O) * h, vz = Math.cos(O) * h, D = ux * vz - uz * vx;
    if (Math.abs(D) > 1e-6) { const a = (dx * vz - dz * vx) / D, b = (dx * uz - dz * ux) / D; if (Math.abs(a) <= 1 && Math.abs(b) <= 1) return 0; } // odcinki się przecinają
    const to = (px, pz, wx, wz) => { const q = wx * wx + wz * wz, k = q ? clamp((px * wx + pz * wz) / q, -1, 1) : 0; return Math.hypot(px - wx * k, pz - wz * k); }; let m = 9; for (const e of [-1, 1]) m = Math.min(m, to(dx + vx * e, dz + vz * e, ux, uz), to(ux * e - dx, uz * e - dz, vx, vz)); return m;
  }
  // Czy w punkcie (x, z) ktoś stoi, ląduje albo zaraz przejdzie. Kto już stoi ciasno, może się oddalać.
  taken(p, x, z, r) {
    const W = this.W, y = p.y || 0, near = (o, X, Z) => { const a = this.apart(p, x, z, o, X, Z), R = r + (o.r ?? 0.27) - (o.gap || 0) / 2 + 0.03; return a < R && a < Math.max(0.42, Math.min(R, this.apart(p, p.x, p.z, o, o.x, o.z))); }, skip = (o) => o === p || o === W.me || o.host === p || o.live === false || Math.abs((o.y || 0) - y) > 1.2;
    for (const o of W.close(x, z)) { if (skip(o)) continue; if (near(o, o.x, o.z) || (o.leap?.d && this.przetnie(o, o.leap, near)) || (o.role && this.passes(p, x, z, o, 0.45))) return true; }
    for (const o of this.still) { if (skip(o)) continue; const l = o.dodge; if (near(o, o.x, o.z) || (l && (near(o, l.hx ?? l.x0, l.hz ?? l.z0) || (l.d && this.przetnie(o, l, near))))) return true; } return false;
  }
  // Skaczący zajmuje nie tylko miejsce lądowania, ale i całą drogę, która mu została.
  przetnie(o, L, near) { if (L.stage === 'go') for (const k of [0.33, 0.67]) if (near(o, o.x + (L.x1 - o.x) * k, o.z + (L.z1 - o.z) * k)) return true; return near(o, L.x1, L.z1); }
  // Idący będzie tu, zanim skończy się ruch (skok trwa sekundę, nagrany krok do 1,6 s); potem omija już zajęte miejsce.
  passes(p, x, z, o, m) { if (!(o.v > 0.2) || (o.leap && o.leap.stage !== 'wait')) return false; const c = Math.cos(o.ang) * o.v, s = Math.sin(o.ang) * o.v; for (const t of this.dlugo ? DLUGO : KROTKO) if (this.apart(p, x, z, o, o.x + c * t, o.z + s * t) < m) return true; return false; }
  // Zajęte miejsce widzą w siatce sąsiadów wszyscy: piesi, psy i kolejni skaczący. Dotyczy to też postaci stałych, których walkers.js nie zna.
  hold(p, key) { let s = this.spots.find((q) => q.host === p); if (!s) this.spots.push(s = { host: p, key, spot: true, id: -1, v: 0 }); this.mark(s); }
  mark(s) { const p = s.host, L = p[s.key], go = L.stage === 'go' && L.d; if (L.c) { Object.assign(s, { x: L.c.x, z: L.c.z, y: L.c.y, ang: L.c.ang, gap: 0, wide: 0, r: L.stage === 'pad' ? 0.62 : 0.3, go: false }); this.W.mark(s); return; } s.x = go ? L.x1 : p.x; s.z = go ? L.z1 : p.z; s.y = p.y || 0; s.ang = L.ang1; s.gap = p.gap || 0; s.wide = p.wide ?? s.gap; s.r = 0.27 + s.gap / 2; s.go = !!go; this.W.mark(s); }
  holds() { for (const o of this.goscie) if (o.x < 1e5) this.W.mark(o); this.spots = this.spots.filter((s) => { const L = s.host[s.key]; if (!L || s.host.live === false || (s.key === 'leap' && L.stage !== 'go' && !L.c)) return false; this.mark(s); return true; }); }
  plan(p, q, r, L) {
    const { T, lat } = q, side = Math.abs(lat) < 0.06 ? (hash(p.seed ?? 0.5, 91) < 0.5 ? 1 : -1) : Math.sign(lat), out = Math.atan2(side * T.ux, -side * T.uz), need = r + T.r + 0.5 + Math.min(0.25, T.v * 0.025), cap = LEAP * (p.tall ?? 1) * (p.old ? 0.75 : 1), free = !!LEAPS[L.kind].jump, opts = [];
    if (free && !p.gap) for (const a of [0, 0.5, -0.5, 1, -1]) opts.push([out + a, a]); else for (let i = 0; i < 4; i++) opts.push([p.ang + i * HALF, 0, i]);
    let best = null, top = -1e9; for (const flip of [false, true]) { if (flip && (best || Math.abs(lat) > (q.t > 0.8 ? 0.6 : 0.42) || q.t < 0.35)) break; // na drugą stronę toru tylko wtedy, gdy po swojej nie ma miejsca
      for (const [dir0, off, axis] of opts) { const dir = flip && axis === undefined ? dir0 + Math.PI : dir0, k = Math.cos(wrap(dir - out)) * (flip ? -1 : 1); if (k < 0.4) continue; const want = clamp((need + (flip ? 1 : -1) * Math.abs(lat)) / k, 0.35, cap);
        for (const d of [want, want * 0.7, 0.34]) { if (d > want + 1e-6) continue; const x = p.x + Math.cos(dir) * d, z = p.z + Math.sin(dir) * d; if (!this.clear(p, x, z, r)) continue; const got = Math.min(need, (flip ? -1 : 1) * Math.abs(lat) + d * k), sc = got * 3 - d * 0.3 - Math.abs(off) * 0.12; if (sc > top) { top = sc; best = { dir, d, x, z, axis }; } break; } } }
    return best;
  }

  // Nagrany ruch w stronę od toru; gdy po tej stronie nie ma miejsca, a deska jedzie prosto na niego, próbuje drugiej.
  nagrany(p, q, r) {
    const { T, lat } = q, side = Math.abs(lat) < 0.06 ? (hash(p.seed ?? 0.5, 91) < 0.5 ? 1 : -1) : Math.sign(lat), need = r + T.r + 0.5 + Math.min(0.25, T.v * 0.025), czas = q.t + 0.35 / Math.max(T.v, 1), los = (p.seed ?? 0.5) + Math.floor(this.t * 0.5) * 0.173;
    this.dlugo = true; let b = null; for (const s of Math.abs(lat) < 0.42 && q.t > 0.5 ? [side, -side] : [side]) { b = dobierz(p, { out: Math.atan2(s * T.ux, -s * T.uz), want: Math.max(0.3, need - s * side * Math.abs(lat)), czas, los, stary: !!p.old, obrot: p.gap ? 0.35 : 0.75, wolno: (x, z, bok) => this.clear(p, x, z, r + Math.max(0, bok - 0.1)) }); if (b) break; } this.dlugo = false; return b;
  }

  // ---------- przebieg ----------
  // `p` = pieszy albo postać stała, `key` = pole ze stanem ('leap' lub 'dodge').
  start(p, key, q, o = {}, r = 0.27) {
    const s = p.seed ?? hash(p.shift ?? 0.3, 5), u = this.rand(), old = !!p.old, v = q.T.v, role = p.role, sits = !!o.sits; let kind = role === 'stroller' ? 'cart' : role === 'trolley' ? 'tow' : role === 'dog' || o.led ? 'led' : manner(p, v, hash(s, 92 + Math.floor(this.t * 0.7)), q.t);
    const lat = Math.abs(q.lat), side = lat - r - q.T.r; if (!['cart', 'tow', 'led'].includes(kind) && !sits && !p.gap && !old) { if (q.T.r < 0.2 && lat < 0.3 && v > 2 && v < 7 && (p.age ?? 0.5) < 0.42 && hash(s, 96) < 0.7) kind = 'vault'; /* młody przeskakuje deskę bez jeźdźca */ else if (side > 0.13 && v > FEAR.fast && hash(s, 97 + Math.floor(this.t)) < 0.6) kind = 'suck'; /* minie go o włos: wciąga brzuch */ }
    const slyszy = !sits && q.t > 1.35 && this.zaPlecami(p, q.T); // najpierw słyszy kółka i zerka przez ramię, dopiero potem schodzi z drogi
    const lezy = p.zgubil && !sits; if (lezy) kind = 'flinch'; // telefon leży obok: wzdryga się w miejscu i dalej go podnosi
    p[key] = { stage: 'wait', t: 0, wait: lezy ? 0 : Math.max(0, kind === 'vault' ? q.t - 0.3 : q.t - (FEAR.skok + 0.14 * u + (old ? 0.14 : 0) + (p.gap ? 0.1 : 0))), slyszy, miss: Math.max(0, lat - q.T.r), kind, sits, d: 0, dir: 0, x0: p.x, z0: p.z, x1: p.x, z1: p.z, ang0: p.ang, ang1: p.ang, rate: old ? 0.8 : 0.95 + 0.15 * hash(s, 93), dur: 1, name: '', full: 0, s: 0, ox: 0, oz: 0, nag: null, klatka: 0, T: { ...q.T }, calm: 0.5 + 0.9 * u, back: false, act: sits /* gesty są pisane dla stojących */ ? null : lezy || (kind === 'drop' && p.carry === 'phone') ? 'pick' : after(p, v, hash(s, 94 + Math.floor(this.t))), home: !!o.home, hx: undefined, hz: undefined, ha: undefined }; return p[key];
  }
  launch(p, L, r) {
    const T = this.list.find((q) => this.risk(q, p, r, 1.3)), q = T && this.risk(T, p, r, 1.3); if (!q) return false; q.lat = (p.z - T.z) * T.ux - (p.x - T.x) * T.uz - this.skret(T, q.t); /* odskakując, przestaje iść, więc liczy się miejsce, w którym jest teraz */ const luz = Math.abs(q.lat) - r - T.r; if (L.sits) { Object.assign(L, { stage: 'go', t: 0, name: 'sitFlinch', dur: 1.2 / L.rate, d: 0, T: { ...T } }); this.stat.duck++; return true; }
    if (luz > FEAR.luz && L.kind !== 'vault' && L.act !== 'pick') return this.stay(p, L, luz < 0.42 && !p.gap && !p.old && ['nagrany', 'suck', 'hop'].includes(L.kind) && T.v > FEAR.fast ? 'suck' : '', T); // stojąc, jest już poza torem: przepuszcza deskę
    if (L.kind === 'suck' && luz < 0.13) L.kind = 'nagrany'; if (STAY[L.kind]) return this.stay(p, L, L.kind, T); this.own = L.home; if (L.kind === 'nagrany') { const N = this.nagrany(p, q, r); if (N) { L.T = { ...T }; Object.assign(L, { stage: 'go', t: 0, x0: p.x, z0: p.z, x1: N.x, z1: N.z, ang0: p.ang, ang1: p.ang + N.baza - N.R.koniec, d: N.d, dir: N.dir, axis: 0, nag: N, name: N.R.id, full: 1, dur: N.R.czas / N.tempo, klatka: N.R.od }); this.hold(p, L === p.leap ? 'leap' : 'dodge'); this.stat.leaps++; return true; } L.kind = p.gap ? 'pull' : q.t > 1 || p.old ? pick(['step', 'tiptoe'], hash(p.seed ?? 0.3, 97)) : pick(['hop', 'dash', 'spin'], hash(p.seed ?? 0.3, 97)); } L.nag = null; const b = this.plan(p, q, r, L); L.T = { ...T }; L.t = 0; L.stage = 'go'; L.x0 = p.x; L.z0 = p.z; L.ang0 = L.ang1 = p.ang; if (!b) return this.stay(p, L, ['tow', 'led', 'cart'].includes(L.kind) ? '' : p.old || p.gap ? 'flinch' : pick(['flinch', 'squat', 'jump', 'squat'], hash(p.seed ?? 0.3, 98 + Math.floor(this.t))), T);
    this.aim(p, L, b); this.hold(p, L === p.leap ? 'leap' : 'dodge'); this.stat.leaps++; return true;
  }
  // Kto skulił się, bo nie miał gdzie uciec, co 0,2 s sprawdza, czy sąsiedzi już się odsunęli, i wtedy jednak odskakuje.
  znowu(p, key, L, r) {
    if (L.d || L.back || L.sits || L.act === 'pick' || p.zgubil || !['flinch', 'squat', ''].includes(L.name) || L.t < (L.proba ?? 0) + 0.2) return false; L.proba = L.t; const T = this.list.find((q) => { const n = this.risk(q, p, r, 1.3); return n && n.t > 0.3; }), q = T && this.risk(T, p, r, 1.3); if (!q) return false;
    q.lat = (p.z - T.z) * T.ux - (p.x - T.x) * T.uz; if (Math.abs(q.lat) - r - T.r > 0.3) return false; const was = L.kind; if (['nagrany', 'suck', 'vault'].includes(L.kind) || STAY[L.kind]) L.kind = p.gap ? 'pull' : p.old ? 'step' : q.t > 0.7 ? 'hop' : 'dash'; const b = this.plan(p, q, r, L); if (!b) { L.kind = was; return false; }
    Object.assign(L, { T: { ...T }, t: 0, nag: null, x0: p.x, z0: p.z, ang0: p.ang, ang1: p.ang, proba: 0 }); this.aim(p, L, b); this.hold(p, key); this.stat.leaps++; return true;
  }
  stay(p, L, name, T) { Object.assign(L, { stage: 'go', t: 0, name, nag: null, dur: (STAY[name] ?? 1) / L.rate, d: 0, T: { ...T }, x0: p.x, z0: p.z, x1: p.x, z1: p.z, ang0: p.ang, ang1: p.ang }); if (L.act === 'pick' && !p.zgubil) L.act = null; this.stat.duck++; return true; }
  aim(p, L, b) {
    const wall = !p.gap && LEAPS[L.kind].move !== 'drop' && !['tow', 'led', 'cart', 'trip', 'stum'].includes(L.kind) && this.W.sim.blocked(b.x + Math.cos(b.dir) * 0.36, b.z + Math.sin(b.dir) * 0.36, (p.y || 0) + 1.05); if (wall) L.kind = 'wall'; // tuż za nim ściana: opiera się o nią
    this.turnTo(p, L, b); }
  turnTo(p, L, b) { const near = Math.round(wrap(b.dir - p.ang) / HALF), i = b.axis ?? (((L.kind === 'spin' ? near + (wrap(b.dir - p.ang - near * HALF) > 0 ? 1 : -1) : near) % 4) + 4) % 4, /* obrót na pięcie: ląduje przekręcony o 45–90° */ turn = b.axis === undefined ? wrap(b.dir - p.ang - i * HALF) : 0; Object.assign(L, { d: b.d, dir: b.dir, x1: b.x, z1: b.z, ang1: p.ang + turn, axis: i, name: L.kind + NAMES[i], full: b.d / (LEAP * (p.tall ?? 1)), dur: LEAPS[L.kind].dur / L.rate }); }
  // Ciało: początek układu postaci (ox, oz) stoi, dopóki stopy są na ziemi, a przesuwa się i obraca tylko w locie; klatka sama niesie biodra o s·d.
  pose(p, L) {
    const K = LEAPS[L.kind], t = clamp(L.t / L.dur, 0, 1); if (L.nag) { const G = gdzie(L, t, (this.g ??= {})); p.x = L.ox = G.x; p.z = L.oz = G.z; p.ang = G.ang; L.klatka = G.k; L.s = t; return; } L.s = L.d ? K.s(t) : 0; if (!L.d) { L.ox = L.x0; L.oz = L.z0; p.x = L.x0; p.z = L.z0; return; } const w = K.b > K.a ? clamp((t - K.a) / (K.b - K.a), 0, 1) : 0, k = w * w * (3 - 2 * w); p.ang = L.ang0 + (L.ang1 - L.ang0) * k;
    const a = L.ang1 + L.axis * HALF; L.ox = L.x0 + (L.x1 - Math.cos(a) * L.d - L.x0) * k; L.oz = L.z0 + (L.z1 - Math.sin(a) * L.d - L.z0) * k; const b = p.ang + L.axis * HALF; p.x = L.ox + Math.cos(b) * L.d * L.s; p.z = L.oz + Math.sin(b) * L.d * L.s;
  }
  // Zwraca true, gdy osobą rządzi teraz odskok.
  step(p, key, dt, r, o = {}) {
    let L = p[key]; if (!L) { if (!this.list.length) return false; let q = null; for (const T of this.list) { const n = this.risk(T, p, r, o.sits ? 0 : this.wczesniej(p, T)); if (n && (!q || n.t < q.t)) q = n; } if (!q || (p.scared > this.t && q.t > 0.6)) return false; L = this.start(p, key, q, o, r); }
    if (L.c) return this.lezy(p, key, L, dt); L.t += dt; if (L.stage === 'wait') { if (L.t < L.wait) return false; if (!this.launch(p, L, r)) { if (p.zgubil) { L.stage = 'after'; L.t = 0; L.act = 'pick'; return true; } if (L.hx === undefined) { p[key] = null; return false; } L.stage = 'after'; L.t = L.calm + 0.3; L.act = null; return true; } }
    if (L.stage === 'go') { if (this.znowu(p, key, L, r)) return true; this.pose(p, L); if (L.t < L.dur) return true; L.stage = 'after'; L.t = L.back ? L.calm + 0.5 : 0; if (L.back) return true; p.scared = this.t + 1; return true; }
    // Po odskoku stoi chwilę i patrzy za deską; nowe zagrożenie zaczyna wszystko od nowa.
    if (L.t > 0.15) for (const T of this.list) { const q = this.risk(T, p, r); if (q && q.t < 0.8 && L.t > (L.d ? 0.15 : 0.6)) { const H = L.home && [L.hx ?? L.x0, L.hz ?? L.z0, L.ha ?? L.ang0]; L = this.start(p, key, q, o, r); if (L.kind !== 'vault') L.wait *= 0.5; if (H) [L.hx, L.hz, L.ha] = H; if (p.zgubil && !this.launch(p, L, r)) { L.stage = 'after'; L.t = 0; L.act = 'pick'; } return true; } }
    if (L.t < L.calm + (L.act === 'pick' ? 1.7 : L.act ? 1.3 : 0) + (L.home ? 0.8 : 0)) return true; if (!L.home || !(L.d || L.hx !== undefined)) { p[key] = null; return !!L.home; }
    // Powrót na swoje miejsce: krok wzdłuż ciała i krok w bok (stopy bez ślizgania), na końcu obrót do dawnego kierunku.
    L.hx ??= L.x0; L.hz ??= L.z0; L.ha ??= L.ang0; const dx = L.hx - p.x, dz = L.hz - p.z, d = Math.hypot(dx, dz), gone = Math.abs(p.x - this.at.x) + Math.abs(p.z - this.at.z) > 150; if (gone) { p.x = L.hx; p.z = L.hz; p.ang = L.ha; p[key] = null; return true; }
    if (d > 0.05) {
      if (this.list.some((T) => this.risk(T, { x: L.hx, z: L.hz, y: p.y, ang: 0, v: 0 }, r, 0.8)) || Math.hypot(this.at.x - L.hx, this.at.z - L.hz) < 0.75) { L.t = L.calm + 0.5; return true; } // droga zajęta: czeka
      const c = Math.cos(p.ang), s = Math.sin(p.ang), f = dx * c + dz * s, g = dz * c - dx * s, along = Math.abs(f) > Math.abs(g), q = along ? f : g, i = (along ? 0 : 1) + (q < 0 ? 2 : 0), m = Math.min(Math.abs(q), LEAP * (p.tall ?? 1)), dir = p.ang + i * HALF, X = p.x + Math.cos(dir) * m, Z = p.z + Math.sin(dir) * m, kind = ['tow', 'led', 'cart'].includes(L.kind) ? L.kind : 'step';
      if (this.W.close(X, Z).some((o) => o !== p && o.role && o.live !== false && Math.abs((o.y || 0) - (p.y || 0)) < 1.2 && (this.apart(p, X, Z, o, o.x, o.z) < 0.42 || this.passes(p, X, Z, o, 0.42)))) { L.t = L.calm + 0.5; return true; } // ktoś właśnie tędy idzie: przepuszcza go
      Object.assign(L, { stage: 'go', kind, nag: null, back: true, t: 0, x0: p.x, z0: p.z, x1: X, z1: Z, ang0: p.ang, ang1: p.ang, act: null, d: m, dir, axis: i, name: kind + NAMES[i], full: m / (LEAP * (p.tall ?? 1)), dur: LEAPS[kind].dur / 0.8 }); return true;
    }
    const k = Math.min(1, dt * 4), a = wrap(L.ha - p.ang), v = clamp(a, -1.4 * dt, 1.4 * dt); L.back = true; p.ang += v; p.x += dx * k; p.z += dz * k; if (Math.abs(a) < 0.02) { p.x = L.hx; p.z = L.hz; p.ang = L.ha; p[key] = null; } return true;
  }
  // ---------- potrącenie ----------
  // Deska wjechała w osobę `p` (z touch): przewraca się bezwładnie (upadek.js), wstaje, wścieka się na gracza i dopiero wraca do swoich spraw.
  // hit = { v, ux, uz, x, z, rag }: prędkość i kierunek jazdy, miejsce skatera, jego własny bezwładny upadek albo null. Zwraca stan (stage: `pad`, `zly`, `wraca`, ciało w `c`) albo null.
  knock(p, hit) {
    const key = this.still.includes(p) ? 'dodge' : 'leap', L0 = p[key], s = p.seed ?? hash(p.shift ?? 0.3, 5), u = hash(s, 71 + Math.floor(this.t)); if (!this.swiat || L0?.stage === 'pad') return null;
    const co = key === 'dodge' ? (L0 ? p.rest : p.clip) : ''; if (key === 'dodge' ? !co || FIXED.test(co) || /^sit/.test(co) : p.arrived && p.goal?.what === 'sit') return null;
    // Z pary przewraca się ta osoba, którą trafiła deska; dziecko zostaje na nogach. `kto` = strona: −1 lewa, 1 prawa, 0 = idzie sam.
    const C = Math.cos(p.ang), S = Math.sin(p.ang), sz = p.gap ? p.szyk : p.ang, cs = Math.cos(sz), ss = Math.sin(sz), kto = !p.gap ? 0 : p.role === 'kid' ? -1 : (hit.z - p.z) * cs - (hit.x - p.x) * ss < 0 ? -1 : 1, h = p.gap ? (kto * (p.wide ?? p.gap)) / 2 : 0, c = L0?.c ? { ...L0.c } : { x: p.x - ss * h, y: p.y || 0, z: p.z + cs * h, ang: p.ang }, old = !!p.old, tall = p.gap && kto > 0 === (p.prawa ?? true) ? p.wzrost2 ?? 1 : p.wzrost ?? p.tall ?? 1;
    const L = { stage: 'pad', t: 0, c, kto, pad: null, name: '', kind: 'pad', d: 0, back: false, miss: 0, act: null, acts: this.zlosc(s, old, (old ? 5.5 : 4.8) + 2 * u), zly: (old ? 5.5 : 4.8) + 2 * u, obraca: false, droga: 0, v: 0, skret: 0, T: { ...hit }, x0: p.x, z0: p.z, x1: p.x, z1: p.z, ang0: p.ang, ang1: p.ang, home: key === 'dodge' || !!kto, hx: L0?.hx ?? (kto ? c.x : L0?.x0 ?? p.x), hz: L0?.hz ?? (kto ? c.z : L0?.z0 ?? p.z), ha: L0?.ha ?? L0?.ang0 ?? p.ang }; p[key] = L; this.stat.padli = (this.stat.padli ?? 0) + 1;
    if (STOJA.has(p.role)) L.stage = 'zly'; else {
      const { v, ux, uz } = hit, own = (p.v || 0) * 0.7, bok = u < 0.5 ? -1 : 1, deep = (p.y || 0) < -1, W = this.W;
      L.pad = new Upadek(this.swiat, { x: c.x, y: c.y, z: c.z, ang: c.ang }, tall, { idzie: (p.v || 0) > 0.4, stary: old, lezy: 0.35 + 0.8 * u + (old ? 0.6 : 0) + 0.06 * v, tempo: old ? 0.95 : 1.15, seed: s, wolno: (x, z) => deep || !W.wet(x, z, 0.24), ku: () => this.at, ubranie: grubosc((p.gap && kto > 0 === (p.prawa ?? true) ? p.dress2 : p.dress)?.who?.osoba) })
        .pchnij((y, side) => { const k = y < 0.5 ? 0.5 * v : 0.55 + 0.4 * v, q = bok * side * 0.35; return [ux * k + C * own - uz * bok * 0.3 + ux * q, 0.25 + 0.06 * v, uz * k + S * own + ux * bok * 0.3 + uz * q]; }); // deska podcina nogi, a ciało skatera pcha tułów
      if (hit.rag) L.pad.inny = hit.rag;
    }
    this.hold(p, key); return L;
  }
  // Gesty złości, jeden po drugim: [klip, początek, koniec] w sekundach od wstania.
  zlosc(s, old, ile) {
    const i = Math.floor(hash(s, 72 + Math.floor(this.t)) * 4), G = old ? [['mowaPalecZly', 1.9], ['fist', 1.7], ['temple', 1.4], ['shoo', 1.5]] : [['mowaReceZly', 2.8], ['mowaPalecZly', 2.1], ['shout', 2.2], ['temple', 1.3]], out = [];
    for (let k = 0, t = 0.25; t < ile - 0.7; k++) { const [n, d] = G[(i + k) % 4], e = Math.min(ile - 0.2, t + d); out.push([n, t, e]); t = e; } return out;
  }
  lezy(p, key, L, dt) {
    const c = L.c, P = this.at, solo = !L.kto; L.t += dt; L.v = L.skret = 0; const obrot = (ku, tempo) => { const w = wrap(ku - c.ang), v = clamp(w * 5, -tempo, tempo) * dt; c.ang += Math.abs(v) > Math.abs(w) ? w : v; L.skret = v / Math.max(dt, 1e-3); return w; };
    if (L.stage === 'pad') { const U = L.pad; U.step(dt); c.x = U.x; c.y = U.y; c.z = U.z; if (U.etap === 'koniec') { c.ang = U.root.ang; L.stage = 'zly'; L.t = 0; } }
    else if (L.stage === 'zly') {
      const w = wrap(Math.atan2(P.z - c.z, P.x - c.x) - c.ang), far = Math.hypot(P.x - c.x, P.z - c.z) > 40; if (!far && Math.abs(w) > (L.obraca ? 0.12 : 0.85) && L.t < L.zly - 0.8) { L.obraca = true; obrot(c.ang + w, 3.2); } else L.obraca = false;
      // Podchodzi do gracza na odległość rozmowy, ale najwyżej 2,5 m i nigdy na jezdnię ani w ścianę.
      const d = Math.hypot(P.x - c.x, P.z - c.z); if (d > 1.45 && d < 9 && Math.abs(w) < 0.6 && L.t > 0.3 && L.droga < 2.5 && Math.abs((P.y || 0) - c.y) < 0.5) { const v = Math.min(1.25, (L.t - 0.3) * 3, (d - 1.35) * 3), x = c.x + Math.cos(c.ang) * v * dt, z = c.z + Math.sin(c.ang) * v * dt; if (((p.y || 0) < -1 || !this.W.wet(x, z, 0.3)) && !this.swiat.hits(x, z, c.y, 0.3, 1.6)) { c.x = x; c.z = z; L.droga += v * dt; L.v = v; } }
      if (L.t > L.zly) { if (L.home) { L.stage = 'wraca'; L.t = 0; } else { p.ang = c.ang; p.scared = this.t + 1; p[key] = null; return false; } }
    } else { // z powrotem na swoje miejsce albo do osoby, z którą szedł
      const dx = L.hx - c.x, dz = L.hz - c.z, d = Math.hypot(dx, dz), gone = Math.abs(c.x - P.x) + Math.abs(c.z - P.z) > 150;
      if (d > 0.05 && !gone) { if (Math.hypot(P.x - L.hx, P.z - L.hz) > 0.6 || d > 0.95 || L.t > 20) { /* gracz stoi na jego miejscu: czeka obok */ const w = obrot(Math.atan2(dz, dx), 3.2), v = Math.min(1.15, 0.2 + d * 2.2, d / Math.max(dt, 1e-3)) * clamp(Math.cos(w) * 1.3, 0, 1); c.x += (dx / d) * v * dt; c.z += (dz / d) * v * dt; L.v = v; } }
      else if (gone || Math.abs(obrot(L.ha, 2.6)) < 0.03) { c.x = L.hx; c.z = L.hz; c.ang = L.ha; if (solo) { p.x = c.x; p.z = c.z; p.ang = c.ang; } p[key] = null; return true; }
    }
    if (solo) { p.x = c.x; p.z = c.z; if (L.stage !== 'pad') p.ang = c.ang; } return true;
  }
  // Kogo dotyka punkt (x, z, y) o promieniu r: deska może się o niego zatrzymać. Zwraca osobę albo null.
  touch(x, z, y = 0, r = 0.12) {
    const hit = (p) => {
      if (p === this.W.me || p.spot === true || p.live === false || p.ghost || p.size) return false; // spot: true to znacznik miejsca, a nie człowiek
      const kl = p.rest || p.clip || '', siedzi = /^sit/.test(kl) || (p.arrived && p.goal?.what === 'sit'), h = y - (p.y || 0); if (h < -1 || h > (/^(lie|lean)/.test(kl) ? 0.4 : siedzi ? 1.22 : /^(lotus|hug)/.test(kl) ? 0.85 : 1.5)) return false; // nad kim da się przelecieć
      let dx = x - p.x, dz = z - p.z; const S = p.gap ? p.szyk : p.ang, s = Math.sin(S), c = Math.cos(S); if (p.gap) { const g = (p.wide ?? p.gap) / 2, k = clamp(-dx * s + dz * c, -g, g); dx += k * s; dz -= k * c; } else if (siedzi && h < 0.6) { const k = clamp(dx * c + dz * s, 0, 0.42); dx -= k * c; dz -= k * s; } /* kolana i stopy przed ławką */ return dx * dx + dz * dz < (0.2 + r) ** 2;
    };
    for (const p of this.W.close(x, z)) if (p.trip?.state !== 'inside' && hit(p)) return p; for (const p of this.still) if (hit(p)) return p; return null;
  }
  // Raz na krok symulacji.
  begin(dt, P) { this.t += dt; this.at = P; this.track(dt, P); }
}
