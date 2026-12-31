// Psy: każdy ma własne położenie, prędkość i zajęcie, a z panem łączy go tylko smycz o stałej długości. Sama logika, bez three.js (dogs-test.mjs); kształt i łapy: dog-rig.js, rysowanie: extras.js.
import { hash } from './roles.js';
import { pitY } from '../landmarks/patelnia.js';
import { BREEDS, COATS, sizeOf, wrap } from './dog-rig.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), SHOW = 92; // dalej psów nie widać, więc nie są liczone
// Parki, w których część psów biega luzem, i łąki, na których zawsze ktoś bawi się z psami: [x, z, promień].
export const PARKS = [[12, -232, 62], [132, -284, 40]];
export const MEADOWS = [[12, -232, 11, 3], [132, -284, 10, 2], [168, 72, 9, 2]];
export const HAND = [0.3, 0.97, 0.27]; // dłoń ze smyczą względem osoby wzrostu 1,76 m (ruch `leash` i `leashStand`)
const HAU = { r: 8, v: 2.2 }; // z jakiej odległości i przy jakiej prędkości deska drażni psa
// Czy pan chce iść dalej: nie czeka na światłach, nie rozmawia i nie przystanął sam. Jeśli wtedy stoi, to dlatego, że trzyma go smycz, i pies nie może uznać tego za postój.
const chceIsc = (h) => !!h.edge && h.mode === 'walk' && !h.hold && !h.talks && !h.trip && !(h.czeka > 0);
const TRUNK = 0.27; // `posts` mają zapas dla człowieka; sam pień lub słup jest o tyle węższy

// Najkrótszy wektor między osiami dwóch psów (3 × 3 punkty wystarczą): od `o` do `d`.
const V = [0, 0]; function apart(d, x, z, o) { const c = Math.cos(d.ang), s = Math.sin(d.ang), C = Math.cos(o.ang), S = Math.sin(o.ang), l = d.size.nose * 0.85, m = o.size.nose * 0.85; let best = 1e9; for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const u = x + c * l * i - o.x - C * m * j, v = z + s * l * i - o.z - S * m * j, q = u * u + v * v; if (q < best) { best = q; V[0] = u; V[1] = v; } } return V; }
export class Dogs {
  constructor(W) { this.W = W; let q = 40503; this.rand = () => (q = (q * 16807) % 2147483647) / 2147483647; /* własne losy, żeby psy nie zmieniały ruchu ulicznego */ this.list = W.people.filter((p) => p.role === 'dog').map((p) => this.make(p.seed, p)); this.still = new Map(); this.hosts = []; for (const d of this.list) d.host.pet = d; }
  make(seed, host, home = null) {
    const kind = Math.floor(hash(seed, 60) * 0.9999 * COATS.length), [breed, coat] = COATS[kind], z = sizeOf(breed), h = z.h;
    return { seed, host, home, breed, coat: kind, r: 0.13 + z.half, size: z, neck: h * 1.05, top: home ? 4.5 + h * 2 : 2.2 + h * 2.2, long: 1.55 + hash(seed, 61) * 0.75, live: false, x: 1e6, y: 0, z: 1e6, ang: 0, v: 0, turn: 0, act: 'go', want: 'go', t: 0, u: 0.7, w: 0.6, side: 1, tx: 0, tz: 0, tight: 0, wait: 0, near: 0, utk: 0, przez: 0, proba: 0, ux: 0, uz: 0, loose: !!home, head: 0, pace: 0, look: 0, joy: 0.4, hx: 0, hz: 0, id: 1e5 + Math.floor(seed * 1e5), brak: false, slup: null, gap: 0, front: 0, tall: 1, post: false, mate: null, rig: null, mid: null, pull: 0, stuck: 0, drag: 0, pass: 0, jam: false, lane: undefined, taut: 0, gaze: 0, hau: 0, szczeka: 0, cisza: 0, spokoj: 0, glos: 0, ghost: null, bold: hash(seed, 62) };
  }
  // Ludzie stojący w stałych miejscach (scenes.js): omijają ich psy, a ci z polem `dog` sami mają psa na smyczy albo puszczonego luzem.
  settle(spots) {
    const key = (x, z) => `${Math.floor(x / 3)},${Math.floor(z / 3)}`; for (const s of spots) { const k = key(s.x, s.z); if (!this.still.has(k)) this.still.set(k, []); this.still.get(k).push(s); }
    for (const s of spots) if (s.dog) for (let k = 0; k < s.dog.n; k++) { const seed = hash(s.seed, 70 + k), h = { x: s.x, y: s.y, z: s.z, ang: s.ang, v: 0, turn: 0, live: true, edge: null, mode: 'stand', heel: 1, spot: s, pet: null }; const d = this.make(seed, h, s.dog.home ?? null); h.pet = d; this.hosts.push(h); this.list.push(d); }
  }
  floor(h, x, z) { return h.edge?.low ? pitY(x, z, true) : this.W.ground.height(x, z); }
  // Czy w tym miejscu zmieści się punkt psa; `m` = zapas od słupka i pnia.
  // Zakleszczony pies (`przez`) wraca na wprost: za pierwszym razem zatrzymują go tylko bryły, za drugim już nic.
  free(h, x, z, m, wet = true) { const W = this.W, y = this.floor(h, x, z), g = h.pet?.przez > 0 ? h.pet.proba : 0; if (g > 1) return true; if (W.sim.blocked(x, z, y)) return false; if (g) return true; if (W.posted(x, z, m - TRUNK)) return false; return !(wet && !h.edge?.low && W.wet(x, z, 0.06)); }
  fits(d, x, z, a) { const h = d.host, c = Math.cos(a), s = Math.sin(a), n = d.size.nose; return this.free(h, x, z, d.size.half) && (d.przez > 0 || this.free(h, x + c * n, z + s * n, 0.04)); }
  hand(h, T, out) { const c = Math.cos(h.ang), s = Math.sin(h.ang); out[0] = h.x + (HAND[0] * c - HAND[2] * s) * T; out[1] = (h.y || 0) + HAND[1] * T * (h.leap?.stage === 'pad' ? 0.25 : 1); out[2] = h.z + (HAND[0] * s + HAND[2] * c) * T; return out; }
  // Czy smycz od (ax, az) do (bx, bz) zahacza o słupek, pień albo ścianę. Dla słupka zwraca jego wpis [x, z, promień].
  snag(h, ax, az, bx, bz) {
    const L = Math.hypot(bx - ax, bz - az), y = h.y || 0, W = this.W; if (L < 0.3) return false; const n = Math.ceil(L / 0.35); for (let i = 1; i < n; i++) if (W.sim.blocked(ax + ((bx - ax) * i) / n, az + ((bz - az) * i) / n, y)) return true;
    const l = W.near2 ??= []; l.length = 0; W.postsNear((ax + bx) / 2, (az + bz) / 2, l); for (const q of l) { if (q[3] || Math.hypot(q[0] - h.x, q[1] - h.z) < 0.3) continue; /* stojący pan sam jest zgłoszony jako przeszkoda */ const dx = bx - ax, dz = bz - az, t = clamp(((q[0] - ax) * dx + (q[1] - az) * dz) / (L * L), 0, 1); if (Math.hypot(ax + dx * t - q[0], az + dz * t - q[1]) < Math.max(0.06, q[2] - TRUNK) + 0.03) return q; } return false;
  }
  drop(d) { // pojawia się przy nodze pana
    const h = d.host, c = Math.cos(h.ang), s = Math.sin(h.ang); if (d.home) { const a = hash(d.seed, 80) * 6.28, r = d.home[2] * 0.5; for (let k = 0; k < 12; k++) { const x = d.home[0] + Math.cos(a + k) * r, z = d.home[1] + Math.sin(a + k) * r; if (this.free(h, x, z, 0.3)) { d.x = x; d.z = z; break; } } }
    else for (const [u, v] of [[0.2, 0.62], [0.2, -0.62], [0.85, 0], [-0.75, 0], [0.7, 0.4], [-0.6, 0.4], [0, 0.45]]) { const x = h.x + u * c - v * s, z = h.z + u * s + v * c; d.x = x; d.z = z; d.side = v < 0 ? -1 : 1; if (this.fits(d, x, z, h.ang) && !this.snag(h, h.x, h.z, x, z)) break; }
    d.ang = h.ang; d.y = this.floor(h, d.x, d.z); d.v = h.v; d.turn = 0; d.act = d.want = 'go'; d.t = 1 + hash(d.seed, 81) * 3; d.live = true; d.brak = false; d.slup = null; d.tight = d.wait = d.near = d.stuck = d.utk = d.przez = d.proba = 0; d.rig = null; d.mid = null; d.u = 0.3; d.w = (0.6 + d.size.half * 0.6) * d.side; d.loose = !!d.home; h.heel = 1;
  }
  update(dt) {
    const P = this.W.sim.player, W = this.W; this.tick = (this.tick || 0) + 1;
    for (const d of this.list) {
      const h = d.host, near = h.live && h.spot?.shown !== false && !(h.trip && h.trip.state === 'inside') && Math.abs(h.x - P.x) < SHOW && Math.abs(h.z - P.z) < SHOW; if (!near) { d.live = false; h.heel = 1; continue; }
      if (!d.live || Math.hypot(h.x - d.hx, h.z - d.hz) > 2.5) this.drop(d); d.hx = h.x; d.hz = h.z; this.hau(d, h, P, dt); this.move(d, h, dt);
    }
  }
  // Deskorolka przejeżdża obok: pies kilka razy szczeka za nią, na smyczy szarpie się w jej stronę, a luzem biegnie kawałek następem. Dźwięk bierze licznik `glos` (audio/street.js).
  hau(d, h, P, dt) {
    d.hau = Math.max(0, d.hau - dt * 6); d.spokoj -= dt; const D = Math.hypot(P.x - d.x, P.z - d.z), rnd = this.rand;
    if (P.board && P.v > HAU.v && D < HAU.r && d.spokoj < 0 && d.szczeka === 0 && Math.abs((P.y || 0) - d.y) < 2.5) { d.spokoj = 12 + rnd() * 14; if (rnd() > 0.12) { d.szczeka = 3 + Math.floor(rnd() * 3 + d.bold * 3); d.cisza = 0.05 + rnd() * 0.35; } }
    if (!d.szczeka) return; if (D > 32 || !P.board) { d.szczeka = 0; return; }
    if (d.loose && d.want !== 'come') { const L = Math.max(0.1, D), g = Math.min(D - 1.6, 5), x = d.x + ((P.x - d.x) / L) * g, z = d.z + ((P.z - d.z) / L) * g, [X, Z, R] = d.home ?? [h.x, h.z, 11]; if (g > 0.5 && Math.hypot(x - X, z - Z) < R) { d.want = 'run'; d.tx = x; d.tz = z; d.t = 0.6; } else { d.want = 'stand'; d.t = 0.4; } }
    if ((d.cisza -= dt) < 0) { d.szczeka--; d.glos++; d.hau = 1; d.cisza = (d.size.h < 0.34 ? 0.24 : 0.36) + rnd() * 0.4; }
  }
  // Miejsca zajęte przez psy i środki smyczy trafiają do siatki sąsiadów, więc piesi je omijają.
  crowd(put) { for (const d of this.list) if (d.live) { put(d); if (!d.loose) { const g = (d.ghost ??= { ...d, host: d.host, r: 0.12, ghost: true, rig: null, mid: null }); g.x = (d.x + d.host.x) / 2; g.z = (d.z + d.host.z) / 2; g.v = d.host.v; g.ang = d.host.ang; if (Math.hypot(d.x - g.x, d.z - g.z) > 0.55) put(g); } } }

  // ---------- co teraz robi ----------
  think(d, h) {
    const W = this.W, rnd = this.rand, e = h.edge, trzyma = h.heel < 0.3 && chceIsc(h), walking = h.v > 0.25 || trzyma; d.t -= 0.1; d.near = Math.max(0, d.near - 0.1); const close = !!e && (e.crossing || h.hold || (h.next?.crossing && e.length - h.s < 6)); if (close) d.near = 0.6;
    // W parku część psów puszczona luzem; przed wyjściem na ulicę wracają na smycz.
    if (!d.home && e) { const park = d.bold < 0.55 && !close && !e.kerb && !h.next?.kerb && PARKS.some(([x, z, r]) => Math.hypot(h.x - x, h.z - z) < r); if (park && !d.loose && d.t < 0) d.loose = true; else if (!park && d.loose) { d.want = 'come'; if (Math.hypot(d.x - h.x, d.z - h.z) < 0.95) d.loose = false; } if (d.loose && park && d.want === 'come' && Math.hypot(d.x - h.x, d.z - h.z) < 2.5) d.want = 'go'; }
    if (d.loose) return this.play(d, h, rnd);
    const D = Math.hypot(d.x - h.x, d.z - h.z), c = Math.cos(h.ang), s = Math.sin(h.ang), snag = this.snag(h, h.x + c * 0.55, h.z + s * 0.55, d.x, d.z) || this.snag(h, h.x, h.z, d.x, d.z);
    if (d.stuck > 1.2 && snag[2] > 0.8 && !(d.przez > 0)) { d.przez = d.t = 4; d.proba = 1; d.stuck = d.pass = 0; d.want = 'come'; } /* to nie słupek, tylko szeroki zapas wokół czegoś: wraca na wprost */ if (d.want === 'come' && d.stuck > 2 && !(d.przez > 0)) { d.stuck = 0; d.pass = 25; d.want = 'go'; d.near = 2.5; h.lost = 6; } if (d.przez > 0) return; d.slup = snag[2] <= 0.8 ? snag : null; if (d.pass > 0) { if (trzyma && d.stuck > 0.8) { d.przez = d.t = 4; d.proba = 1; d.stuck = d.pass = 0; d.want = 'come'; return; } d.pass--; return; } // smycz owinięta: pan zawraca, aż się odplącze
    if (trzyma && h.v < 0.25 && d.tight > 1.5 && d.want === 'go') { d.want = 'come'; d.t = 4; } /* smycz napięta w bok: pies podchodzi, zamiast w kółko szarpać */ if (snag && d.want !== 'come') { d.want = 'come'; d.t = 4; } if (d.want === 'come') { if (D < 0.8 || (!snag && d.t < 2.6)) { d.want = 'go'; d.near = 1.6; d.t = 2 + rnd() * 3; } return; }
    if (d.near > 0) { if (d.want !== 'go') { d.want = 'go'; d.t = 1; } if (!walking) d.want = D < 1.1 && d.t < 0 ? (d.bold < 0.7 ? 'sit' : 'stand') : 'go'; return; }
    if (!walking) { // pan stoi: pies po chwili siada, kładzie się albo obwąchuje okolicę
      if (d.want === 'go') { d.want = 'stand'; d.t = 0.8 + rnd() * 1.6; } else if (d.t < 0) { const q = rnd(); if (d.want === 'sit' || d.want === 'lie') { d.want = q < 0.3 ? 'stand' : q < 0.55 && d.want === 'sit' ? 'lie' : d.want; d.t = d.want === 'stand' ? 1.5 : 6 + rnd() * 10; } else if (q < 0.45) { d.want = 'sit'; d.t = 5 + rnd() * 9; } else if (q < 0.9 && this.scent(d, h, 0.9 * d.long)) { d.want = 'sniff'; d.t = 7; d.wait = 1.5 + rnd() * 3; } else { d.want = 'stand'; d.t = 2 + rnd() * 2; } } return;
    }
    if (['sit', 'lie', 'stand'].includes(d.want)) { d.want = 'go'; d.t = 2; }
    if (d.want === 'mark' && d.wait < 0) { d.want = 'go'; d.t = 4 + rnd() * 5; } if (d.want === 'sniff') { if (d.t < 0 || d.tight > (d.post ? 2.6 : 1.4)) { d.want = 'go'; d.t = 3 + rnd() * 5; d.u = 0.2; } return; }
    if (d.want === 'go' && d.t < 0) { const q = rnd(); d.t = 2.5 + rnd() * 6; if (q < 0.42 && this.scent(d, h, 0.8 * d.long + 0.5)) { d.want = 'sniff'; d.t = 7; d.wait = d.post ? 2.2 + rnd() * 2.6 : 1 + rnd() * 1.8; return; } d.u = q < 0.7 ? 0.55 + rnd() * 0.65 * d.long : q < 0.85 ? rnd() * 0.4 : -0.35 - rnd() * 0.45 * d.long; if (rnd() < 0.2) d.side = rnd() < 0.75 ? 1 : -1; d.w = d.side * (0.58 + d.size.half * 0.6 + rnd() * 0.4); }
  }
  // Zapach: słupek albo drzewo przed panem, a jeśli go nie ma, kawałek chodnika z boku.
  scent(d, h, R) {
    const W = this.W, c = Math.cos(h.ang), s = Math.sin(h.ang), l = W.near2 ??= []; l.length = 0; W.postsNear(h.x + c, h.z + s, l); let best = null, cost = 1e9; for (const q of l) { const dx = q[0] - h.x, dz = q[1] - h.z, u = dx * c + dz * s, v = dz * c - dx * s; if (u < (h.v > 0.2 ? 0.3 : -1.2) || u > 2.6 || Math.abs(v) > R || Math.abs(v) < 0.45) continue; const k = Math.abs(u - 1) + Math.abs(v); if (k < cost) { cost = k; best = q; } }
    const n = d.size.nose; if (best && this.rand() < 0.85) { const dx = h.x + c * 0.7 - best[0], dz = h.z + s * 0.7 - best[1], L = Math.hypot(dx, dz) || 1, r = Math.max(0.06, best[2] - TRUNK) + n + 0.07; for (const a of [0, 0.5, -0.5, 1, -1]) { const x = best[0] + ((dx * Math.cos(a) - dz * Math.sin(a)) / L) * r, z = best[1] + ((dx * Math.sin(a) + dz * Math.cos(a)) / L) * r; if (this.free(h, x, z, d.size.half) && !this.snag(h, h.x, h.z, x, z) && !(h.v > 0.2 && this.snag(h, h.x + c * 1.3, h.z + s * 1.3, x, z))) { d.tx = x; d.tz = z; d.look = Math.atan2(best[1] - z, best[0] - x); d.post = true; return true; } } }
    for (let k = 0; k < 4; k++) { const u = 0.5 + this.rand() * 1.2, v = (this.rand() < 0.65 ? 1 : -1) * (0.5 + this.rand() * (R - 0.6)), x = h.x + u * c - v * s, z = h.z + u * s + v * c, a = Math.atan2(z - d.z, x - d.x); if (this.fits(d, x, z, a) && !this.snag(h, h.x, h.z, x, z) && !(h.v > 0.2 && this.snag(h, h.x + c * 1.3, h.z + s * 1.3, x, z))) { d.tx = x; d.tz = z; d.look = a; d.post = false; return true; } } return false;
  }
  // Luzem: gonitwy, węszenie w trawie, odpoczynek, powrót do pana.
  play(d, h, rnd) {
    if (d.want === 'come' && Math.hypot(d.x - h.x, d.z - h.z) > 0.8 && d.t > -8) return; const [X, Z, R] = d.home ?? [h.x + Math.cos(h.ang) * 4, h.z + Math.sin(h.ang) * 4, 8]; if (!d.home && Math.hypot(d.x - h.x, d.z - h.z) > 13) { d.want = 'come'; d.t = 3; return; }
    if (d.want === 'chase' && d.mate?.live && d.t > 0) return; if (d.want === 'run' && Math.hypot(d.x - d.tx, d.z - d.tz) > 0.8 && d.t > 0) return; if (['sit', 'lie', 'stand', 'sniff'].includes(d.want) && d.t > 0) return;
    const q = rnd(); d.mate = null; if (q < 0.34) { d.mate = this.list.find((o) => o !== d && o.live && o.loose && o.mate !== d && Math.hypot(o.x - d.x, o.z - d.z) < 16) ?? null; if (d.mate) { d.want = 'chase'; d.t = 3 + rnd() * 5; const o = d.mate; if (['sit', 'lie', 'stand', 'sniff'].includes(o.want)) o.t = 0; return; } }
    if (d.home && q > 0.94) { d.want = 'come'; d.t = 4; return; } if (q > 0.8) { d.want = q > 0.88 ? 'lie' : 'sit'; d.t = 4 + rnd() * 7; return; }
    for (let k = 0; k < 8; k++) { const a = rnd() * 6.283, r = Math.sqrt(rnd()) * R, x = X + Math.cos(a) * r, z = Z + Math.sin(a) * r; if (!this.free(h, x, z, 0.35) || this.taken(x, z, 0.5)) continue; d.tx = x; d.tz = z; d.look = Math.atan2(z - d.z, x - d.x); d.post = false; d.want = q < 0.62 ? 'run' : 'sniff'; d.t = q < 0.62 ? 6 : 9; d.wait = 2 + rnd() * 3; return; } d.want = 'stand'; d.t = 1.5;
  }
  taken(x, z, r) { for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (const s of this.still.get(`${Math.floor(x / 3) + i},${Math.floor(z / 3) + j}`) ?? []) if (Math.hypot(s.x - x, s.z - z) < r) return true; return false; }

  // ---------- krok ----------
  move(d, h, dt) {
    const W = this.W, H = (this.H ??= [0, 0, 0]); if ((this.tick + d.id) % 6 === 0 || dt > 0.09) this.think(d, h); this.hand(h, d.tall, H);
    const c = Math.cos(h.ang), s = Math.sin(h.ang), rx = d.x - h.x, rz = d.z - h.z, u = rx * c + rz * s, v = rz * c - rx * s, D = Math.hypot(rx, rz), walking = h.v > 0.12; let head = d.ang, pace = 0, stop = false, obok = false; d.act = 'go'; d.wait -= d.act === 'go' && ((d.want === 'sniff' && Math.hypot(d.x - d.tx, d.z - d.tz) < 0.2) || d.want === 'mark') ? dt : 0;
    if (d.want === 'go' && !d.loose) { // idzie z panem: miejsce względem niego, a nie sztywny punkt
      let tu = d.near > 0 ? 0.15 : d.u, tv = d.near > 0 ? d.side * 0.55 : d.w; if ((this.tick + d.id) % 6 === 1 || d.lane === undefined) d.lane = this.lane(d, h, tv, c, s); tv = d.lane; if (Math.abs(tv) < 0.4) tu = d.near > 0 || tu < 0 ? -0.75 : 0.95;
      const eu = tu - u; let ev = tv - v; if (u > -0.45 && u < 0.7 && Math.abs(v) < 0.42 && Math.abs(tv) >= 0.4) ev = (tv > 0 ? 1 : -1) * 0.8; // spod nóg od razu w bok
      if (walking) { head = h.ang + Math.atan2(ev * 1.5, Math.max(0.7, h.v + eu)); pace = Math.max(0, h.v + eu * 1.3); if (pace < 0.15 && Math.abs(ev) < 0.5) pace = 0; else if (Math.abs(ev) > 0.4) pace = Math.max(pace, 0.55); } else { const x = h.x + tu * c - tv * s - d.x, z = h.z + tu * s + tv * c - d.z, L = Math.hypot(x, z); if (L > 0.3) { head = Math.atan2(z, x); pace = Math.min(1.2, L * 1.4); } }
    } else if (d.want === 'sniff' || d.want === 'mark') { const L = Math.hypot(d.tx - d.x, d.tz - d.z); if (L > 0.16) { head = Math.atan2(d.tz - d.z, d.tx - d.x); pace = Math.min(d.loose ? 1.8 : 1.6, 0.35 + L * 1.5); if (L < 0.7) d.act = 'sniff'; } else { head = d.look; d.act = d.want; if (d.wait < 0) { if (d.want === 'sniff' && d.post && d.bold > 0.3) { d.want = 'mark'; d.wait = 1.6; } else { d.want = 'go'; d.t = d.loose ? 0 : 3 + 4 * hash(d.seed, this.tick); if (d.loose) d.want = 'stand'; } } } }
    else if (d.want === 'come') { const g = d.loose ? 0.75 : 0.5; if (D > g) { head = Math.atan2(-rz, -rx); pace = d.loose ? Math.min(d.top, 1 + D) : Math.min(2, 0.7 + D); if (d.slup && !d.loose && !(d.przez > 0)) { /* smycz zaczepiona o słupek: obchodzi go z tej strony, po której biegnie smycz */ const q = d.slup, n = (q[0] - d.x) * -rz + (q[1] - d.z) * rx, k = (n > 0 ? 1 : -1) * (Math.max(0.06, q[2] - TRUNK) + d.size.half + 0.18) / D, X = q[0] + rz * k - d.x - (rx / D) * 0.25, Z = q[1] - rx * k - d.z - (rz / D) * 0.25; if (X * X + Z * Z > 0.02) { head = Math.atan2(Z, X); obok = true; } } } else d.act = 'stand'; }
    else if (d.want === 'run') { head = Math.atan2(d.tz - d.z, d.tx - d.x); pace = Math.min(d.top * (0.55 + 0.45 * d.bold), 1.2 + Math.hypot(d.tx - d.x, d.tz - d.z)); }
    else if (d.want === 'chase' && d.mate) { const o = d.mate, L = Math.hypot(o.x - d.x, o.z - d.z), a = Math.atan2(o.z - d.z, o.x - d.x), keep = d.size.half * 1.6 + o.size.half * 1.6 + 0.35, side = d.id < o.id ? 1 : -1; head = L > keep + 0.6 ? a : a + side * (1.2 + 0.8 * clamp((keep + 0.6 - L) / 0.6, 0, 1)); pace = Math.min(d.top, L > keep ? 1.2 + (L - keep) * 1.3 : 1.2); /* goni, ale w pobliżu mija bokiem, zamiast wpadać */ if (d.home && Math.hypot(d.x - d.home[0], d.z - d.home[1]) > d.home[2]) { head = Math.atan2(d.home[1] - d.z, d.home[0] - d.x); } }
    else d.act = d.want === 'go' ? 'stand' : d.want;
    const zly = d.szczeka > 0 && !d.loose && d.want !== 'come' && !h.edge?.crossing && !d.near; if (zly) { head = Math.atan2(W.sim.player.z - d.z, W.sim.player.x - d.x); pace = walking ? 0.7 : 0.45; d.act = 'go'; }
    if (d.loose && d.want === 'go') { d.want = 'stand'; d.t = 0; }
    // Omijanie ludzi, innych psów, słupków i ścian: kilka kierunków, wygrywa najtańszy.
    if (pace > 0.05 && ((this.tick + d.id) % 3 === 0 || dt > 0.05)) {
      const N = W.close(d.x, d.z); let best = 0, cost = 1e9; const base = head; for (const a of [0, 0.4, -0.4, 0.85, -0.85, 1.4, -1.4, 2.2, -2.2]) { const b = base + a, ca = Math.cos(b), sa = Math.sin(b); let k = Math.abs(a) * 0.8 + Math.abs(wrap(a - d.pull)) * 0.25; if (k >= cost) continue; /* koszt może już tylko rosnąć */ for (const q of [0.25, 0.6 + d.v * 0.25]) if (!this.fits(d, d.x + ca * q, d.z + sa * q, b)) k += q < 0.3 ? 9 : 3; if (k >= cost) continue;
        for (let i = 0; i < N.length; i++) { const o = N[i]; if (o === d || o.ghost || o === h) continue; const f = 0.55, ox = o.x + Math.cos(o.ang || 0) * (o.v || 0) * f - d.x - ca * pace * f, oz = o.z + Math.sin(o.ang || 0) * (o.v || 0) * f - d.z - sa * pace * f, L = Math.hypot(ox, oz), R = d.r + (o.r || 0.3) + 0.12; if (L < R) k += (1 - L / R) * (d.want === 'chase' && o === d.mate ? 1.5 : 5); }
        if (this.taken(d.x + ca * 0.7, d.z + sa * 0.7, 0.55)) k += 3; if (d.want !== 'come') { const ox = h.x + c * h.v * 0.5 - d.x - ca * pace * 0.5, oz = h.z + s * h.v * 0.5 - d.z - sa * pace * 0.5; if (Math.hypot(ox, oz) < 0.5) k += 2; } if (k < cost) { cost = k; best = a; } }
      d.pull = best; d.jam = cost > 9;
    }
    if (pace > 0.05) { head += d.pull; if (d.jam) pace = Math.min(pace, 0.35); }
    // Skręt i prędkość; w ostrym skręcie zwalnia.
    const da = wrap(head - d.ang), top = d.v > 2.5 ? 3.2 : 4.6, spin = Math.abs(da) < 0.03 ? 0 : clamp(da * 5, -top, top); d.turn += (spin - d.turn) * Math.min(1, dt * 10); if (pace) pace *= clamp(Math.cos(da) * 1.3, 0.1, 1);
    // Smycz: przy końcu długości pies zwalnia, a pan czeka albo daje się lekko ciągnąć.
    const col = d.neck * 0.8, reach = Math.sqrt(Math.max(0.3, d.long ** 2 - (H[1] - d.y - d.neck) ** 2)) - 0.04, cx = d.x + Math.cos(d.ang) * col - H[0], cz = d.z + Math.sin(d.ang) * col - H[2], R = Math.hypot(cx, cz) || 1e-6, k = R / reach; h.heel = 1; let taut = 0;
    if (!d.loose) {
      taut = clamp((k - 0.82) / 0.16, 0, 1); const out = (Math.cos(d.ang) * cx + Math.sin(d.ang) * cz) / R, hout = (c * cx + s * cz) / R; if (taut && out > 0) { const lim = Math.max(0, h.v * Math.max(0, hout)) + (1 - taut) * 1.2; pace = Math.min(pace, lim / Math.max(0.3, out)); }
      if (taut && d.act === 'go' && d.want === 'go' && u < 0 && walking) pace = Math.max(pace, h.v * 1.15);
      if (hout < 0.25) h.heel = 1 - taut; else if (taut) h.heel = 1 + 0.1 * taut; if (d.want === 'come') h.heel = 0; else if (d.want === 'sniff' || d.want === 'mark') h.heel = Math.min(h.heel, u > 0.2 ? 0.75 : 0.45);
      if (u > 0 && u < 0.95 && Math.abs(v) < 0.34 && d.v < h.v + 0.1 && (h.v > 0.05 || chceIsc(h))) h.heel = Math.min(h.heel, 0.25); d.tight = taut > 0.5 && hout < 0.25 ? d.tight + dt : Math.max(0, d.tight - dt);
      if (zly) h.heel = Math.min(h.heel, 0.35); // pan przytrzymuje szarpiącego się psa
      if (h.edge?.crossing) h.heel = Math.max(h.heel, 0.85); const stoi = h.heel < 0.3 || d.brak; /* `brak`: smyczy zabrakło w poprzedniej klatce, więc pan stoi także na pasach, gdzie `heel` jest wyżej podniesiony */ d.stuck = stoi ? d.stuck + dt : Math.max(0, d.stuck - dt);
      // Zakleszczenie: pan czeka na psa, a pies nie obejdzie przeszkody. Po 1,2 s (przy obwąchiwaniu 2,5 s) przechodzi na wprost (patrz free()), a poza kadrem od razu staje przy nodze.
      if (d.przez > 0) { d.przez -= dt; if (Math.hypot(d.x - d.ux, d.z - d.uz) > 0.3) { d.utk = 0; d.ux = d.x; d.uz = d.z; } else if ((d.utk += dt) > 0.6) d.proba = 2; if (D < 0.8 || d.przez <= 0) { d.przez = d.utk = 0; d.want = 'go'; d.near = 1.6; d.t = 3; } } else if (stoi && h.v < 0.15 && Math.hypot(d.x - d.ux, d.z - d.uz) < 0.3) { if ((d.utk += dt) > (chceIsc(h) && d.want !== 'sniff' && d.want !== 'mark' ? 1.2 : 2.5)) { d.utk = 0; if (!W.sim.seen(d.x, d.z) && !W.sim.seen(h.x, h.z)) { this.drop(d); return; } d.przez = d.t = 4; d.proba++; d.pass = 0; d.want = 'come'; } } else { d.utk = d.proba = 0; d.ux = d.x; d.uz = d.z; }
    }
    d.v = clamp(pace, d.v - 5 * dt, d.v + (d.loose ? 5 : 3) * dt); if (d.v < 0.02 && !pace) d.v = 0;
    const na = d.ang + d.turn * dt; let x = d.x + Math.cos(na) * d.v * dt, z = d.z + Math.sin(na) * d.v * dt; if (this.fits(d, x, z, na)) d.ang = na; else { const ok = this.fits(d, d.x, d.z, d.ang); if (ok && !this.fits(d, d.x, d.z, na)) { d.turn = 0; const L = D || 1, q = d.slup, l = q ? Math.hypot(d.x - q[0], d.z - q[1]) || 1 : 1, prob = obok ? [[Math.cos(head), Math.sin(head)], [(d.x - q[0]) / l, (d.z - q[1]) / l]] : [[-rx / L, -rz / L]]; for (const [a, b] of prob) { const X = d.x + a * 0.5 * dt, Z = d.z + b * 0.5 * dt; if (this.fits(d, X, Z, d.ang)) { d.x = X; d.z = Z; x = X; z = Z; break; } } /* nie ma jak się obrócić: cofa się w stronę pana, a przy zaczepionej smyczy odsuwa się od słupka */ } else d.ang = na; if (!this.fits(d, x, z, d.ang) && ok) { x = d.x; z = d.z; d.v = Math.min(d.v, 0.15); } }
    // Nikt w nikim nie stoi: pies usuwa się spod nóg.
    { const N = W.close(d.x, d.z); for (let i = -1; i < N.length; i++) { const o = i < 0 ? h : N[i]; if (o === d || o.ghost || (i >= 0 && o === h)) continue; let dx = x - o.x, dz = z - o.z; if (dx * dx + dz * dz > (d.loose ? 1.7 : 1)) continue; const long = o.size && d.loose; if (long) { /* psy są długie: liczy się odległość dwóch odcinków od zadu do pyska */ const s = apart(d, x, z, o); dx = s[0]; dz = s[1]; } const L = Math.hypot(dx, dz) || 1e-3, q = (long ? 0.02 + o.size.half : o.size ? 0.16 + o.size.half : 0.24 + (o.gap || 0) / 2) + d.size.half + 0.06; if (L < q) { const m = Math.min(1.6, (q - L) * 7) * dt, X = x + (dx / L) * m, Z = z + (dz / L) * m; if (this.free(h, X, Z, d.size.half)) { x = X; z = Z; } } } }
    // Smycz się nie rozciąga: brakujący kawałek pies nadrabia za panem.
    d.drag = 0; d.brak = false; if (!d.loose) { const ex = x + Math.cos(d.ang) * col - H[0], ez = z + Math.sin(d.ang) * col - H[2], L = Math.hypot(ex, ez); if (L > reach) { const m = Math.min(L - reach, 3 * dt), a0 = Math.atan2(-ez, -ex); for (const q of [0, 0.7, -0.7, 1.25, -1.25]) { /* na wprost przeszkoda: obchodzi ją bokiem */ const X = x + Math.cos(a0 + q) * m, Z = z + Math.sin(a0 + q) * m; if (this.free(h, X, Z, d.size.half)) { x = X; z = Z; d.drag = m; break; } } if (L - reach > 0.02) { h.heel = 0; d.brak = true; } } }
    d.x = x; d.z = z; const y = this.floor(h, x, z); d.y = h.edge?.low ? y : d.y + clamp(y - d.y, -1.4 * dt, 1.4 * dt); d.taut = taut; d.joy = d.loose ? 0.9 : walking ? 0.4 + 0.3 * d.bold : 0.55;
    // Dokąd patrzy: przy siedzeniu i staniu na pana, na przechodzących, w biegu przed siebie.
    d.gaze = d.act === 'sit' || d.act === 'stand' || d.act === 'lie' ? (Math.floor(this.tick / 90 + d.seed * 9) % 3 ? wrap(Math.atan2(h.z - d.z, h.x - d.x) - d.ang) : Math.sin(this.tick * 0.01 + d.seed * 20)) : 0.25 * Math.sin(this.tick * 0.02 + d.seed * 30) + clamp(d.turn * 0.2, -0.4, 0.4);
    if (d.szczeka > 0) { const P = W.sim.player; d.gaze = wrap(Math.atan2(P.z - d.z, P.x - d.x) - d.ang); if (d.act === 'sit' || d.act === 'lie') d.act = 'stand'; d.joy = 1; }
  }
  // Po której stronie pana przejdzie pies: słupek między nimi zahaczyłby smycz, więc wybiera pas po stronie pana albo idzie gęsiego.
  lane(d, h, want, c, s) {
    const l = this.W.near2 ??= []; l.length = 0; this.W.postsNear(h.x + c * 1.2, h.z + s * 1.2, l); let lo = -9, hi = 9; for (const q of l) { const dx = q[0] - h.x, dz = q[1] - h.z, u = dx * c + dz * s, v = dz * c - dx * s, r = Math.max(0.06, q[2] - TRUNK) + d.size.half + 0.1; if (u < -0.6 || u > 3.2 || u * u + v * v < 0.09) continue; if (v > 0) hi = Math.min(hi, v - r); else lo = Math.max(lo, v + r); }
    const ok = (v) => { if (v > hi || v < lo) return false; for (const u of [0.1, 0.8, 1.6]) if (!this.free(h, h.x + u * c - v * s, h.z + u * s + v * c, d.size.half + 0.04)) return false; return true; }; for (const v of [want, d.side * 0.5, -d.side * 0.55]) if (ok(v)) return v; return 0;
  }
}
export const breedName = (d) => BREEDS[d.breed].id;
