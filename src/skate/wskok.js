// Wejście na deskę z marszu, biegu i postoju: gracz bierze zamach ręką za siebie, rzuca deskę od tyłu do przodu, pod nogi, i wskakuje na nią, najpierw przednią stopą.
// Do chwili wskoku nogi prowadzi zwykły chód (kopia player/legs.js), więc stopa podporowa stoi na ziemi, a potem ciało po kawałku przejmuje jazda z rider.js. Bez three.js, więc sprawdza to tester.
import { solve, ROW, J, add, sub, mul, dot, cross, norm, app, ry } from '../people/rig.js';
import { Legs } from '../player/legs.js';
import { Stride, stepLength } from '../player/stride.js';
import { Carry, read, v3, m3, turn } from './carry.js';

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), ease = (t) => { t = clamp(t); return t * t * (3 - 2 * t); }, lerp = (a, b, t) => a + (b - a) * t, wrap = (a) => a - 2 * Math.PI * Math.round(a / (2 * Math.PI)), hyp = Math.hypot;
export const WSKOK = {
  first: 0.77, last: 1.1, // s: najwcześniej i najpóźniej przednia stopa staje na desce; w tym oknie czeka na swój krok
  land: 0.13, fly: 0.64, // s: o tyle wcześniej deska leży na kółkach; ile trwa rzut razem z zamachem
  zamach: 0.27, let: 0.67, // części rzutu: do kiedy ręka idzie za siebie i kiedy, już z przodu, puszcza deskę
  luk: 0.05, // m: o tyle ręka schodzi niżej w połowie wymachu
  tyl: [-0.32, 0, 0.03], przod: [0.22, -0.1, -0.01], // m: dłoń na końcu zamachu i przy puszczeniu, względem niesienia (przód, góra, prawo)
  kat: [0.8, 1.12, 1.41], // rad: pochylenie deski na końcu zamachu, przy puszczeniu i przy ziemi; 0 = wisi pionowo, π/2 = leży. Wolny koniec wlecze się z tyłu
  wprzod: 0.7, // cena wysunięcia toru do przodu, bo deska potem się cofa
  bob: 0.1, // s: po takim czasie dłoń z deską podskakuje w biegu razem z ciałem
  reka: [0.44, 0.07], // m: od tej odległości dłoni od barku ręka prostuje się coraz wolniej, najwyżej o tyle dalej
  nad: 0.16, // m: o tyle wyżej przednia stopa przechodzi nad brzegiem deski, która jedzie obok
  krok: 0.4, // s przed wskokiem: z postoju ciało rusza za deską
  dogon: 0.2, // s przed wskokiem: do tej chwili deska jedzie równo z graczem, potem on ją dogania
  front: 0.3, back: 0.32, // s: droga przedniej i tylnej stopy na blat
  ahead: [0.6, 0.32], // m: jak daleko przed graczem ląduje deska z postoju i z ruchu
  siegnij: 0, // s: o tyle dłużej, gdy deska dopiero pojawia się w dłoni
  siega: 0.42, // m: dalej od ciała tylna stopa nie może już stać
  przed: 0.2, // s: o tyle wcześniej może się oderwać tylna stopa, gdy noga już nie sięga
  ogon: 0.54, // m: tylna stopa nie staje bliżej środka deski
  dojdz: 0.4, // s po wskoku: ciało zrównuje się z deską
  side: 0.26, // m: deska ląduje o tyle na prawo od gracza, przed prawą nogą, bo rzuca ją prawa ręka
  go: 0.06, all: 0.34, // s po wskoku: kiedy można się odpychać, a kiedy robić wszystko
  reach: 1.7, // m/s: tak szybko gracz dochodzi do deski leżącej dalej
};
const HEAD = 0.45, Hg = [[1, 0, 0], [0, 1, 0], [0, 0, 1]], REST = 0.08; // środek blatu nad ziemią, gdy deska stoi na kółkach
// Trzy osie → kwaternion i z powrotem, żeby deska obracała się w locie najkrótszą drogą.
const quat = ([X, Y, Z]) => { const t = X[0] + Y[1] + Z[2]; let q; if (t > 0) { const s = 2 * Math.sqrt(t + 1); q = [(Y[2] - Z[1]) / s, (Z[0] - X[2]) / s, (X[1] - Y[0]) / s, s / 4]; } else if (X[0] > Y[1] && X[0] > Z[2]) { const s = 2 * Math.sqrt(1 + X[0] - Y[1] - Z[2]); q = [s / 4, (Y[0] + X[1]) / s, (Z[0] + X[2]) / s, (Y[2] - Z[1]) / s]; } else if (Y[1] > Z[2]) { const s = 2 * Math.sqrt(1 + Y[1] - X[0] - Z[2]); q = [(Y[0] + X[1]) / s, s / 4, (Z[1] + Y[2]) / s, (Z[0] - X[2]) / s]; } else { const s = 2 * Math.sqrt(1 + Z[2] - X[0] - Y[1]); q = [(Z[0] + X[2]) / s, (Z[1] + Y[2]) / s, s / 4, (X[1] - Y[0]) / s]; } return q; };
const slerp = (a, b, t) => { let c = a.reduce((s, v, i) => s + v * b[i], 0); if (c < 0) { b = b.map((v) => -v); c = -c; } if (c > 0.9995) return norm4(a.map((v, i) => lerp(v, b[i], t))); const o = Math.acos(c), s = Math.sin(o); return a.map((v, i) => (v * Math.sin((1 - t) * o) + b[i] * Math.sin(t * o)) / s); };
const norm4 = (q) => { const n = hyp(...q) || 1; return q.map((v) => v / n); }, axes = ([x, y, z, w]) => [[1 - 2 * (y * y + z * z), 2 * (x * y + z * w), 2 * (x * z - y * w)], [2 * (x * y - z * w), 1 - 2 * (x * x + z * z), 2 * (y * z + x * w)]];
// Tor o zadanym przesunięciu i prędkości na początku, a zerowych na końcu (krzywa Hermite'a).
const settle = (p, v, t, T) => { const u = clamp(t / T); return p * (1 + u * u * (2 * u - 3)) + v * T * u * (1 - u) * (1 - u); };

// Miejsce na deskę przed graczem: równe i wolne, bliżej, gdy dalej się nie da.
export function przed(world, p, dir, want, free) {
  const fx = -Math.sin(dir), fz = -Math.cos(dir), b = -WSKOK.side, bx = fz * b, bz = -fx * b;
  for (let d = want; d > 0.1; d -= 0.12) { let ok = true; for (let k = 0.12; ok && k <= d + 0.3; k += 0.12) ok = !world.hits(p.x + fx * k, p.z + fz * k, p.y, 0.3, 1.75, 0, 0.09); if (!ok) continue; const x = p.x + fx * d + bx, z = p.z + fz * d + bz, q = free(world, x, z, p.y); if (hyp(q.x - x, q.z - z) < 0.02 && Math.abs(q.y - p.y) < 0.05) return { ...q, d }; }
  return { ...p, d: 0 };
}

// Jak głęboko deska wchodzi w nogi (m), razem z centymetrem zapasu.
const wNodze = (q, nogi) => { const w = cross(q.fwd, q.up); let m = 0; for (const [h, k, f] of nogi) for (const [a, b, r] of [[k, f, 0.055], [h, k, 0.07]]) for (let i = 0; i <= 6; i++) { const u = i / 6, x = a[0] + (b[0] - a[0]) * u - q.mid[0], y = a[1] + (b[1] - a[1]) * u - q.mid[1], z = a[2] + (b[2] - a[2]) * u - q.mid[2]; if (Math.abs(x * q.fwd[0] + y * q.fwd[1] + z * q.fwd[2]) < 0.41) m = Math.max(m, Math.min(r - Math.abs(x * q.up[0] + y * q.up[1] + z * q.up[2]), 0.1 + r - Math.abs(x * w[0] + y * w[1] + z * w[2]))); } return m; };

// Kiedy przednia stopa staje na desce: razem ze swoim krokiem. Gdy ten wypada za wcześnie albo za późno, przednia noga skraca albo wydłuża sam wymach. n: kiedy krok wypadłby bez deski.
export function kiedy(stride, front, v, d = 0, gotowa = true) {
  const W = WSKOK, first = Math.max(W.first + (gotowa ? 0 : W.siegnij), d > 1.3 ? d / W.reach : 0), last = Math.max(W.last, first + 0.3), out = { T: first, n: first }; if (v < 0.5) return out; // z miejsca nie ma na co czekać
  const u = (((stride.s - (front === 'R' ? 0 : 1)) / 2) % 1 + 1) % 1, cycle = (2 * stepLength(v)) / v; let best = Infinity; for (let n = (1 - u) * cycle; n < last * 2; n += cycle) { const T = clamp(n, first, last), c = Math.abs(Math.log(n / T)) + 0.3 * (T - first); if (c < best) { best = c; out.T = T; out.n = n; } } return out;
}
// Jak daleko przed gracza ma lecieć deska. W ruchu blisko, bo toczy się potem razem z nim: rzucona daleko cofałaby się pod nogi i rzut wyglądałby na odwrotny.
export const daleko = (v) => WSKOK.ahead[v < 0.5 ? 0 : 1];

const ZA = 0.07; // s: tak szybko wytraca pęd dłoń, która puściła deskę
const LOKIEC = norm([-1, 0, 0.45]); // przy rzucie łokieć patrzy do tyłu i lekko na zewnątrz
// Droga dłoni w rzucie: b zamach za siebie, s wymach do przodu (0–1), p przesunięcie i v prędkość na jednostkę rzutu.
const zamach = (k) => { const W = WSKOK, d = W.let - W.zamach, b = ease(k / W.zamach), u = clamp((k - W.zamach) / d), s = u * u * (1.5 - 0.5 * u), low = -WSKOK.luk * Math.sin(Math.PI * u) ** 2; return { b, s, p: W.tyl.map((t, i) => lerp(t * b, W.przod[i], s) + (i === 1 ? low : 0)), v: W.tyl.map((t, i) => ((W.przod[i] - t) * 1.5) / d) }; };
// Lot z a do b: na początku prędkość v, na końcu e razy średnia.
const lot = (a, b, v, e, u) => { const u2 = u * u, u3 = u2 * u; return a * (2 * u3 - 3 * u2 + 1) + b * (3 * u2 - 2 * u3) + v * (u3 - 2 * u2 + u) + (b - a) * e * (u3 - u2); };

export class Wskok {
  // me: gracz pieszo { x, y, z, vx, vz, yaw }, legs i stride: jego chód, carry: deska w dłoni, s: Skater już ustawiony tam, gdzie wyląduje deska, lezy: deska leży na ziemi (nie ma rzutu).
  constructor({ world, me, legs, stride, carry = null, s, run = 0, lezy = false }) {
    const copy = (o) => ({ ...o, from: o.from && { ...o.from } }); this.legs = Object.assign(new Legs(world), legs, { feet: legs.feet.map(copy) }); for (const k of ['pose', 'update', 'reset', 'sway']) delete this.legs[k]; this.stride = Object.assign(new Stride(), stride, { out: { ...stride.out } });
    this.inHand = !!carry?.on; this.carry = this.inHand ? Object.assign(new Carry(), carry, { buf: new Float32Array(ROW * 4) }) : null; this.lezy = lezy; this.t = 0; this.run = run; this.front = s.switched ? 'R' : 'L'; this.world = world;
    const vx = me.vx ?? 0, vz = me.vz ?? 0, [fx, fz] = s.fwd(); this.off = [me.x - s.x, me.y - s.y, me.z - s.z]; const far = hyp(this.off[0], this.off[2]); this.f = [fx, fz]; this.h = -WSKOK.side; // gracz idzie po lewej stronie deski, dopóki na nią nie wskoczy, bo rzuca ją prawą ręką
    const v = hyp(vx, vz), plan = kiedy(this.stride, this.front, v, lezy ? far : 0, this.inHand || lezy); this.TF = plan.T; this.stoi = v < 0.5 && far < 1; this.T = this.TF + (this.stoi ? 0.12 : WSKOK.dojdz);
    this.obok = !lezy && !this.stoi; /* deska leci i toczy się obok prawej nogi, równo z graczem */ const v0 = (this.v0 = this.obok ? run : 0); s.v = v0; this.vel = [vx - fx * v0, 0, vz - fz * v0];
    this.m = { x: me.x, y: me.y, z: me.z, vx, vz, vy: 0, yaw: me.yaw, ground: true, flying: false, land: 0, step: 0, slipX: 0, slipZ: 0, get speed() { return hyp(this.vx, this.vz); } };
    this.fly = WSKOK.fly; this.tor = { over: 0.3, ox: 0, oz: 0 }; this.TL = lezy ? 0 : this.TF - WSKOK.land; this.szukaj = !lezy; this.end = this.TF + 0.4; this.A = new Float32Array(ROW * 4); this.B = new Float32Array(ROW * 4); this.landed = lezy; this.krotko(); this.on = false; this.up = null; this.was = null;
  }
  // Ostatni krok tylnej nogi kończy się za ogonem: stopa nie staje tam, gdzie leży albo zaraz spadnie deska.
  krotko() { const legs = this.legs, tyl = this.front === 'L' ? 1 : -1; legs.spot = (f, m, dx, dz, ahead) => { const p = Legs.prototype.spot.call(legs, f, m, dx, dz, ahead); if (f.k === tyl && this.meta && !(this.obok && this.run > 0.5)) { const [fx, fz] = this.f, over = (p[0] - this.meta[0]) * fx + (p[1] - this.meta[1]) * fz + WSKOK.ogon; if (over > 0 && over < 1) { p[0] -= fx * over; p[1] -= fz * over; } } return p; }; }
  // Czego gracz może już użyć: 0 nic, 1 odpychanie i skręt, 2 wszystko.
  get wolno() { return this.t < this.TF + WSKOK.go ? 0 : this.t < this.TF + WSKOK.all ? 1 : 2; }
  // Ile z ciała należy do jazdy. Stopy mają własny czas.
  get k() { return ease((this.t - this.TF + 0.24) / 0.56); }
  get frontU() { return clamp((this.t - this.TF + WSKOK.front) / WSKOK.front); }
  get frontK() { return ease(this.frontU); }
  // Tylna stopa rusza na deskę, gdy sama oderwie się od ziemi, najpóźniej z chwilą wskoku, i nie staje już po drodze na ziemi.
  get backU() { return this.up === null ? 0 : clamp((this.t - this.up) / (Math.max(this.up + WSKOK.back, this.TF + 0.24) - this.up)); }
  get backK() { return ease(this.backU); }
  get grip() { return this.lezy || this.t > this.TL - this.fly * (1 - WSKOK.let) ? 0 : 1; }
  step(s, dt) {
    this.dt = dt; this.t += dt; if (this.t < this.TF + 0.24) s.v = Math.max(this.t < this.TF ? 0 : s.v, lerp(this.v0, this.run, ease((this.t - this.TF + 0.04) / 0.26))); const m = this.m, ox = m.x, oz = m.z, o = this.off, v = this.vel; const [fx, fz] = this.f, h = this.h, od = this.lezy ? 0 : this.TF - (this.obok ? WSKOK.dogon : WSKOK.krok), a = settle(o[0] * fx + o[2] * fz, 0, Math.max(0, this.t - od), this.T - od) + settle(0, v[0] * fx + v[2] * fz, this.t, this.T), b = settle(-o[0] * fz + o[2] * fx - h, -v[0] * fz + v[2] * fx, this.t, this.T) + h * (1 - ease((this.t - this.TF + 0.06) / 0.36)); m.x = s.x + fx * a - fz * b; m.z = s.z + fz * a + fx * b; m.y = s.y + settle(o[1], 0, this.t, this.T);
    if (dt > 0) { m.vx = (m.x - ox) / dt; m.vz = (m.z - oz) / dt; } m.yaw += wrap(s.dir - m.yaw) * (1 - Math.exp(-dt * 12)); { this.meta = [s.x + fx * this.v0 * Math.max(0, this.TF - this.t), s.z + fz * this.v0 * Math.max(0, this.TF - this.t)]; const S = this.stride, feet = this.stoi && this.legs.feet.map((f) => ({ ...f })); S.update(m, dt); this.legs.update(m, S, dt); if (feet) this.legs.feet = feet; /* z miejsca tylna stopa stoi, aż przednia będzie na desce */ } this.carry?.step(dt, true); this.legs.sway = Math.sin(Math.PI * this.stride.s) * this.legs.go;
    if (this.up === null && this.t > this.TF - 0.34) { const f = this.legs.feet[this.front === 'L' ? 1 : 0]; if (this.t >= this.TF || ((f.short || hyp(f.x - m.x, f.z - m.z) > WSKOK.siega) && this.t > this.TF - WSKOK.przed) || (f.mode !== 'stand' && this.stood)) this.up = this.t; this.stood = f.mode === 'stand'; }
    const out = { land: false, on: false }; if (!this.landed && this.t >= this.TL) this.landed = out.land = true; if (!this.on && this.t >= this.TF) this.on = out.on = true; return out;
  }
  get yaw() { return this.legs.yaw + Math.PI / 2; }
  // Z układu idącej postaci do układu jazdy: początek w s, x w stronę jazdy, z w prawo.
  frame(s, yaw) { const R = ry(this.yaw - yaw), o = app(ry(-yaw), [this.m.x - s.x, this.m.y - s.y, this.m.z - s.z]); const d = s.dir + Math.PI / 2 - yaw; return { r: (v) => app(R, v), p: (v) => add(app(R, v), o), D: ry(d), inv: ry(-d) }; } // D: z układu deski (x w stronę jazdy) i z powrotem
  // Deska w układzie jazdy: { mid, fwd, up } w rzucie; po wylądowaniu null, a drobne odbicie daje `hop()`.
  board(s) {
    if (this.lezy || this.t >= this.TL) return null; const yaw = s.dir + Math.PI / 2, F = this.frame(s, yaw), C = this.carry ?? (this.zero ??= new Carry()), q = C.on ? C.board(this.yaw, this.legs.sway ?? 0) : HOLDING(this.legs.sway ?? 0);
    // Dłoń trzyma przedni koniec, a wolny wlecze się za nią: najpierw zamach za siebie, potem ręka idzie w dół i do przodu, a deska wylatuje spod niej w stronę jazdy. Blat obraca się przy tym do góry.
    const W = WSKOK, k = clamp((this.t - this.TL + this.fly) / this.fly), L = W.let, X = F.r(q.fwd), Y = F.r(q.up), u = clamp((k - L) / (1 - L)), z = zamach(k), a = k < L ? lerp(lerp(0.1, W.kat[0], z.b), W.kat[1], z.s) : lerp(W.kat[1], W.kat[2], ease(u)), f = ease((k - W.zamach) / (0.96 - W.zamach)) * (Math.PI / 2), ca = Math.cos(a), sa = Math.sin(a), R = ry(wrap(this.yaw - yaw) * (1 - ease(k))), X1 = app(R, [sa, ca, 0]), Y1 = app(R, [-ca * Math.sin(f), sa * Math.sin(f), -Math.cos(f)]);
    const [fwd, up] = axes(slerp(quat([X, Y, cross(X, Y)]), quat([X1, Y1, cross(X1, Y1)]), ease(k / W.zamach))), n = F.p(add(q.mid, mul(q.fwd, 0.4))), hand = add(n, F.r([z.p[0] - 0.16 * (this.legs.sway ?? 0) * z.b, z.p[1] + (this.bob ?? 0) * ease(this.t / WSKOK.bob), z.p[2]])), { over, ox, oz } = this.tor;
    const nose = k < L ? hand : (() => { const pi = Math.PI / 2 - W.kat[2], end = [0.4 * Math.cos(pi), REST + 0.033 + 0.4 * Math.sin(pi), 0], v = mul(F.r(z.v), 1 - L), side = ease((u - over) / (1 - over)), arc = Math.sin(Math.PI * u) ** 2; return [lot(hand[0], end[0], v[0], 0.7, u) + ox * arc, lot(hand[1], end[1], v[1], 1.6, u), lerp(hand[2], end[2], side) + oz * arc]; })(); // po puszczeniu koniec deski leci dalej z prędkością dłoni
    return { mid: sub(nose, mul(fwd, 0.4)), fwd, up };
  }
  // Raz, na początku: przewiduje kroki aż do wskoku i z wielu torów deski wybiera ten, który omija nogi, a jest najprostszy i najspokojniejszy dla ręki.
  wybierz(pose, s, yaw) {
    const T0 = this.TF, opcje = []; for (const o of [0, 0.07, -0.05]) { this.ustaw(T0 + o); this.tory(pose, s, yaw); opcje.push({ TF: this.TF, TL: this.TL, fly: this.fly, tor: this.tor, cena: this.cena }); if (this.cena < 0.06) break; }
    const best = opcje.reduce((a, b) => (b.cena < a.cena ? b : a)); this.ustaw(best.TF); Object.assign(this, best);
  }
  // Chwila wskoku i to, co od niej zależy.
  ustaw(TF) { this.TF = TF; this.T = TF + (this.stoi ? 0.12 : WSKOK.dojdz); this.end = TF + 0.4; }
  tory(pose, s, yaw) {
    this.szukaj = false; const dt = 1 / 60, S = { x: s.x, y: s.y, z: s.z, dir: s.dir, v: s.v, switched: s.switched }, [fx, fz] = this.f, rel = s.dir + Math.PI / 2, buf = new Float32Array(ROW * 4), kopia = () => { const w = Object.assign(Object.create(Wskok.prototype), this), feet = this.legs.feet.map((f) => ({ ...f, from: f.from && { ...f.from } })); w.legs = Object.assign(new Legs(this.world), this.legs, { feet }); w.stride = Object.assign(new Stride(), this.stride, { out: { ...this.stride.out } }); w.carry = this.carry && Object.assign(new Carry(), this.carry, { buf: new Float32Array(ROW * 4) }); w.m = Object.create(Object.getPrototypeOf(this.m), Object.getOwnPropertyDescriptors(this.m)); w.A = new Float32Array(ROW * 4); w.B = new Float32Array(ROW * 4); w.krotko(); return w; };
    const w = kopia(), klatki = []; for (let i = 0; w.t < this.TF; i++) { const p = w.pose(pose, S, yaw); solve(p, buf); const q = read(buf), D = ry(yaw - rel), turnIn = (v) => app(D, v); const nogi = ['L', 'R'].map((n) => { const z = n === 'L' ? -J.hipZ : J.hipZ, at = (k, y) => turnIn([0, 4, 8].map((o) => buf[k * 12 + o + 1] * y + buf[k * 12 + o + 2] * z + buf[k * 12 + o + 3])), j = n === 'L' ? 0 : 1; return [at(10 + j, J.hipY), at(12 + j, J.kneeY), turnIn(q[`f${n}`])]; });
      klatki.push({ t: w.t, nogi, m: { ...w.m, x: w.m.x, y: w.m.y, z: w.m.z }, bob: w.bob, legs: { yaw: w.legs.yaw, sway: w.legs.sway }, carry: w.carry && { ...w.carry }, S: { ...S } }); S.x += fx * S.v * dt; S.z += fz * S.v * dt; w.step(S, dt); }
    const w2 = kopia(); let best = Infinity; const wynik = {}; szukaj: for (const land of [0.13, 0.17, 0.1]) for (const fly of [0.05, 0, -0.05, -0.1].map((d) => WSKOK.fly + d)) { if (this.TF - land - fly < -0.004) continue; for (const over of [0.15, 0, 0.3, 0.45]) for (const ox of [0, 0.06]) for (const oz of [0, 0.1, 0.2, 0.3]) {
      let cena = WSKOK.wprzod * ox + 0.15 * oz + 0.12 * (WSKOK.fly + 0.05 - fly) + 0.1 * Math.abs(land - 0.13); w2.TL = this.TF - land; w2.fly = fly; w2.tor = { over, ox, oz };
      for (const K of klatki) { if (cena >= best) break; let q = null; if (K.t < w2.TL) { w2.t = K.t; w2.m = K.m; w2.bob = K.bob; Object.assign(w2.legs, K.legs); if (w2.carry) Object.assign(w2.carry, K.carry); q = w2.board(K.S, rel); } cena += 6 * wNodze(q ?? { mid: [0, REST, 0], fwd: [1, 0, 0], up: [0, 1, 0] }, K.nogi); }
      if (cena < best) { best = cena; { Object.assign(wynik, { land, fly, tor: { ...w2.tor } }); if (cena < 0.035) break szukaj; /* dość dobry */ } } } }
    this.fly = wynik.fly; this.tor = wynik.tor; this.TL = this.TF - wynik.land; this.cena = best;
  }
  // Tuż po zetknięciu z ziemią: tylne kółka stoją, przednie opadają i raz lekko podskakują. Zwraca kąt nosa (rad).
  hop() { if (this.lezy) return 0; const t = this.t - this.TL; if (t < 0 || t > 0.3) return 0; return t < 0.05 ? 0.16 * (1 - (t / 0.05) ** 1.5) : 0.035 * Math.sin(Math.PI * clamp((t - 0.05) / 0.11)); }
  // pose: gotowa poza jazdy z rider.js, yaw: obrót jej układu w świecie. Zwraca pozę przejścia w tym samym układzie.
  pose(pose, s, yaw) {
    if (this.szukaj) this.wybierz(pose, s, yaw);
    const legs = this.legs, walk = legs.pose(this.m, this.stride, 0), P = this.carry ? this.carry.pose(walk, this.yaw, legs.sway) : walk; solve(P, this.A); solve(pose, this.B);
    const S = read(this.A), W = read(this.B), F = this.frame(s, yaw), all = wrap(this.yaw - yaw), k = this.k, t = this.t - this.TF, M = (m) => m.map(F.r), kt = this.lezy ? 0 : clamp((this.t - this.TL + this.fly) / this.fly), z = zamach(kt), po = 1 - ease((this.t - this.TL + this.fly * (1 - WSKOK.let)) / 0.36), wstecz = z.b * (1 - z.s), swing = z.s * po; // zamach skręca prawy bark do tyłu, wymach do przodu i w dół
    const out = { hip: v3(F.p(S.hip), W.hip, k) }, look = HEAD * ease(this.t / 0.2) * (1 - ease((t - 0.02) / 0.3)), low = Math.sin(Math.PI * clamp((t + 0.02) / 0.36)); // patrzy na deskę, dopóki na niej nie stanie
    this.hip0 ??= S.hip[1]; if (kt < WSKOK.let) this.bob = S.hip[1] - this.hip0; // w biegu dłoń z deską podskakuje razem z ciałem
    out.hip[1] -= 0.05 * swing + 0.05 * low; // zamach przy rzucie, potem ugięcie pod ciężarem
    out.pelvis = turn([S.pelvis[0] + all, S.pelvis[1] + 0.1 * swing, S.pelvis[2]], W.pelvis, k); out.spine = turn([S.spine[0] + 0.08 * swing - 0.1 * wstecz, S.spine[1] + 0.12 * swing, S.spine[2]], W.spine, k); out.chest = turn([S.chest[0] + 0.16 * swing - 0.22 * wstecz, S.chest[1] + 0.1 * swing, S.chest[2]], W.chest, k); out.headAbs = turn([S.head[0] + all, S.head[1], S.head[2]], W.head, k); out.headAbs[1] += look;
    for (const n of ['L', 'R']) { const a = P[`arm${n}`] ?? {}, b = pose[`arm${n}`] ?? {};
      const first = n === this.front, u = first ? this.frontU : this.backU, e = first ? this.frontK : this.backK, p = v3(first ? F.p(S[`f${n}`]) : this.trail(F, S[`f${n}`]), W[`f${n}`], e); p[1] += (first ? (this.obok ? WSKOK.nad : 0.1) : 0.12) * Math.sin(Math.PI * u);
      out[`foot${n}`] = { p, R: m3(M(S[`F${n}`]), W[`F${n}`], e), pole: norm(v3(F.r(S[`k${n}`] ?? [1, 0, 0]), W[`k${n}`] ?? [1, 0, 0], e)) };
      out[`arm${n}`] = { fwd: lerp(a.fwd ?? 0, b.fwd ?? 0, k), up: lerp(a.up ?? 0, b.up ?? 0, k), to: v3(F.p(S[`h${n}`]), W[`h${n}`], k), handM: m3(M(S[`H${n}`]), W[`H${n}`], k), pole: norm(v3(F.r(S[`e${n}`] ?? [-1, 0, 0]), W[`e${n}`] ?? [-1, 0, 0], k)) };
    }
    if (!this.lezy) this.throwing(out, s, yaw, F);
    // Noga, która jeszcze stoi na ziemi, nie może być za krótka: brakujące centymetry oddają biodra.
    const Rp = ry(out.pelvis[0]); let lack = 0; const Rw = ry(S.pelvis[0]), over = (H, R, z, f) => { const h = add(H, app(R, [0, 0, z])), d = hyp(f[0] - h[0], f[2] - h[2]); return Math.max(0, h[1] - f[1] - Math.sqrt(Math.max(0.05, 0.822 ** 2 - d * d))); }; for (const [n, z] of [['L', -J.hipZ], ['R', J.hipZ]]) lack = Math.max(lack, (over(out.hip, Rp, z, out[`foot${n}`].p) - over(S.hip, Rw, z, S[`f${n}`])) * (1 - (n === this.front ? this.frontK : this.backK))); const was = this.low ?? 0; this.low = clamp(lack, Math.max(0, was - 0.012), Math.min(0.1, was + 0.014)); out.hip[1] -= this.low; for (const a of [out.armL, out.armR]) a.to[1] -= this.low; // dłonie schodzą razem z ciałem
    if (!this.lezy && this.last) { solve(out, this.A); const d = this.A, y = J.shoulderY, z = J.shoulderZ, sh = [60, 64, 68].map((o) => d[o + 1] * y + d[o + 2] * z + d[o + 3]), v = sub(out.armR.to, sh), l = hyp(...v), m = WSKOK.reka[0], w = WSKOK.reka[1]; if (l > m) out.armR.to = add(sh, mul(v, lerp(1, (m + w * (1 - Math.exp((m - l) / w))) / l, ease(this.t / 0.2) * (1 - k)))); } // ręka nie prostuje się do końca, więc łokieć nie przeskakuje
    return out;
  }
  // Skąd leci tylna stopa: z miejsca oderwania, z prędkością, którą wtedy miała względem deski i która szybko gaśnie.
  trail(F, foot) {
    const b = this.brake; if (this.up !== null && b) { const u = this.t - this.up + this.dt, k = 0.11 * (1 - Math.exp(-u / 0.11)); return app(F.D, b.p.map((v, i) => v + b.v[i] * k)); }
    const o = app(F.inv, F.p(foot)); this.brake = { p: o, v: this.was && this.dt > 0 ? o.map((v, i) => (v - this.was[i]) / this.dt) : [0, 0, 0] }; this.was = o; return F.p(foot);
  }
  // Prawa dłoń: trzyma nos deski przez zamach, puszcza go i wraca do ręki jeźdźca.
  throwing(out, s, yaw, F) {
    const k = clamp((this.t - this.TL + this.fly) / this.fly), q = this.board(s), D = ry(s.dir + Math.PI / 2 - yaw), arm = out.armR;
    if (q && k < WSKOK.let) { const nose = app(D, add(q.mid, mul(q.fwd, 0.38))), { b, s: w } = zamach(k), off = v3([-0.02, 0.085, 0.015], [-0.06, 0.075, 0.02], w), g0 = lerp(-0.45 * b, 0.35, w), Hk = Hg.map(([x, y, z]) => [x * Math.cos(g0) - y * Math.sin(g0), x * Math.sin(g0) + y * Math.cos(g0), z]), g = this.inHand ? this.carry.grip : ease(this.t / 0.26), to = add(nose, app(D, off)); arm.to = v3(arm.to, to, g); arm.pole = norm(v3(arm.pole, F.r(LOKIEC), ease(k / WSKOK.zamach) * g)); arm.handM = m3(arm.handM, Hk.map((v) => app(D, v)), g); this.rel = null; const to0 = F0(F, arm.to), w0 = this.last; this.last = { to: to0, t: this.t, v: w0 && this.t > w0.t ? sub(to0, w0.to).map((x) => x / (this.t - w0.t)) : [0, 0, 0] }; }
    else if (this.last) { this.rel ??= sub(this.last.to, F0(F, arm.to)); const u = clamp((this.t - this.last.t) / 0.4), e = 1 - ease(u); arm.pole = norm(v3(arm.pole, F.r(LOKIEC), e)); arm.to = add(arm.to, mul(F.r(add(this.rel, mul(this.last.v, ZA * (1 - Math.exp(-(this.t - this.last.t) / ZA))))), e)); } // po puszczeniu ręka jeszcze chwilę leci za deską
  }
}
const F0 = (F, p) => { const o = F.p([0, 0, 0]), d = sub(p, o), X = F.r([1, 0, 0]), Z = F.r([0, 0, 1]); return [dot(d, X), d[1], dot(d, Z)]; };
// Deska przywołana z daleka pojawia się od razu w dłoni, tak samo jak niesiona.
const HOLDING = (sway) => { const f = [Math.sin(0.1), Math.cos(0.1), 0], nose = [0.03 + 0.16 * sway, 0.9, 0.29]; return { mid: sub(nose, mul(f, 0.4)), nose, fwd: f, up: [0, 0, -1] }; };
