import { Track } from './bank.js';
import { doorsOf } from '../traffic/doors.js';
import { PROP, readProps } from '../data/props.js';
import { TERRACE, toWorld as naZagrodzie } from '../skate/zagroda.js';
import { FRAME as LESSI, SIZE as LESSI_SIZE } from '../landmarks/lessi.js';

// Dźwięki ulicy w miejscach, które naprawdę są w grze: drzwi autobusów i tramwajów, sygnalizatory, klakson, dzwonek roweru, budka z kebabem, fontanny,
// ogródki, gołębie, wiatr. Wywołanie co 0,1 s z Sound.world(); przepisy w recipes.js.
const rnd = Math.random, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), left = (v) => (v.kind ? v.dwell : v.wait);
const BUDOWA = [99.5, -144]; // środek ogrodzenia budowy (SITE w landmarks/muzeum-sztuki.js)
const ZAGRODA = naZagrodzie((TERRACE.u0 + TERRACE.u1) / 2, (TERRACE.v0 + TERRACE.v1) / 2);
const GRILL = (() => { const a = (LESSI.angle * Math.PI) / 180, [u0, u1] = LESSI_SIZE.win, u = (u0 + u1) / 2, v = LESSI_SIZE.v; return [LESSI.x + u * Math.cos(a) - v * Math.sin(a), LESSI.z + u * Math.sin(a) + v * Math.cos(a)]; })();

// Tło miasta: siła i barwa dalekiego szumu. near: ruch obok (0–1), green: drzewa, high: wysokość gracza, deep: pod ziemią.
export function mood({ night, golden, near, green, y, deep }) {
  const day = (night ? 0.42 : golden ? 0.9 : 1) * (1 - 0.92 * deep), high = Math.max(0, y);
  return { city: (0.46 + 0.56 * near) * day * (0.45 + 0.55 / (1 + high / 200)) * (1 - 0.4 * green), cityF: (night ? 135 : 170) + 80 * near, hum: ((night ? 0.02 : 0.036) + 0.1 * near) * day * (1 - 0.5 * green), humF: night ? 340 : 430 + 90 * near };
}

// Pętla stojąca w jednym miejscu.
export class Spot {
  constructor(snd, name, bus) { this.snd = snd; this.pan = snd.ctx.createStereoPanner(); this.pan.connect(bus); this.track = new Track(snd.bank, this.pan); this.name = name; }
  set(x, z, gain, cut = 14000, v = 1) { if (gain < 0.002) { if (this.track.name) { this.track.set(0, 1, cut, 0.3); this.quiet = (this.quiet ?? 0) + 1; if (this.quiet > 20) this.track.use(null); } return; } this.quiet = 0; this.track.use(this.name); this.track.set(gain, v, cut, 0.2); if (x !== undefined) this.pan.pan.setTargetAtTime(this.snd.side(x, z), this.snd.ctx.currentTime, 0.1); }
}

export class Street {
  constructor(snd) {
    this.snd = snd; this.bank = snd.bank; const { miasto, ludzie } = snd.bus; this.stops = new Map(); this.ticks = new Map(); this.hornAt = 4 + rnd() * 8; this.farAt = 6 + rnd() * 10; this.sirenAt = 40 + rnd() * 80; this.passAt = 20 + rnd() * 40; this.doorAt = 15 + rnd() * 30; this.siteAt = 8 + rnd() * 15; this.barkAt = 10 + rnd() * 20; this.crowAt = 15 + rnd() * 30; this.bellsAt = 90 + rnd() * 200; this.ringAt = 12 + rnd() * 20; this.rung = new Map(); this.t = 0;
    this.truckAt = 160; this.lokal = { spot: new Spot(snd, 'restauracja', ludzie), x: 1e6, z: 0 }; this.tlum = new Spot(snd, 'deptak', ludzie); this.rondo = new Spot(snd, 'skrzyzowanie', miasto); this.park = new Spot(snd, 'skatepark', miasto); this.duze = 0;
    this.grill = new Spot(snd, 'skwierczenie', ludzie); this.water = new Spot(snd, 'woda', miasto); this.leaves = new Spot(snd, 'liscie', miasto); this.birds = new Spot(snd, 'wroble', miasto); this.bed = new Spot(snd, 'ulica', miasto); this.wind = new Spot(snd, 'wiatr', miasto); this.site = new Spot(snd, 'budowa', miasto); this.tyres = [0, 1].map(() => ({ b: null, spot: new Spot(snd, 'opony', miasto) }));
  }
  // Pojedynczy dźwięk w miejscu (x, z); false, gdy za daleko.
  at(name, x, z, { reach = 45, ref, y = 1.2, gain = 1, bus, ...o } = {}) { if (!this.bank.has(name)) return false; const q = this.snd.at(x, z, reach, y, bus, ref); return q ? this.bank.play(name, { to: q.to, gain, far: true, ...o, delay: q.delay + (o.delay ?? 0) }) : false; }

  // ---------- drzwi, przyklęk, odjazd ----------
  doors(sim) {
    const L = this.snd.me; for (const v of [...sim.trams, ...sim.cars]) {
      if (v.kind && !v.kind.big) continue; const x = v.kind ? v.fx : v.x, z = v.kind ? v.fz : v.z, was = this.stops.get(v); if (Math.abs(x - L.x) > 60 || Math.abs(z - L.z) > 60) { if (was) this.stops.delete(v); continue; }
      const now = { left: left(v), door: v.door, warned: was?.warned ?? false }; if (!(now.left > 0)) now.warned = false; this.stops.set(v, now); if (!was) continue;
      const near = now.left > 0 ? doorsOf(v).map((d) => [Math.hypot(d.x - L.x, d.z - L.z), d]).sort((a, b) => a[0] - b[0]).slice(0, 2).map((d) => d[1]) : [{ x, z }], each = (name, o = {}) => near.forEach((d, i) => this.at(name, d.x, d.z, { ...o, gain: (o.gain ?? 1) * (i ? 0.6 : 1), delay: (o.delay ?? 0) + i * 0.05 }));
      const real = v.kind ? 'drzwiAutobusu' : 'drzwiTramwaju', door = this.bank.has(real) ? real : 'drzwi', far = { reach: 60, ref: 9 };
      if (!(was.left > 0) && now.left > 0 && v.kind) each('syk', { gain: 0.5, delay: 0.25, rate: 0.85 }); // przyklęk
      if (!(was.door > 0) && now.door > 0) each(door, { ...far, gain: 0.7 });
      if (now.left > 0 && now.left < 3.4 && was.left >= 3.4 && !now.warned) { now.warned = true; each('sygnalDrzwi', { gain: 0.4 }); }
      if (was.door >= 1 && now.door < 1) each(door, { ...far, gain: 0.75, rate: 1.06 });
      if (was.left > 0 && !(now.left > 0) && v.kind) this.at('syk', x, z, { gain: 0.6, rate: 1.25 }); // hamulec puszcza
    }
  }

  // ---------- sygnalizatory dla niewidomych ----------
  // Zielone dla pieszych: szybkie tykanie, ostatnie 4 s jeszcze szybsze; czerwone: rzadkie i ciche. Stan bierze z tych samych świateł, co piesi.
  signals(sim) {
    this.posts ??= sim.walks.filter((w) => w.crossing && w.lit).flatMap((w) => [0, w.length].map((s) => { const q = w.point(s); return { w, x: q.x, z: q.z }; }));
    const L = this.snd.me, now = this.snd.ctx.currentTime, close = []; for (const p of this.posts) { const d = Math.hypot(p.x - L.x, p.z - L.z); if (d < 20) close.push([d, p]); } close.sort((a, b) => a[0] - b[0]); close.length = Math.min(3, close.length);
    for (const p of this.ticks.keys()) if (!close.some((c) => c[1] === p)) this.ticks.delete(p);
    for (const [, p] of close) {
      const go = sim.greenFor(p.w), state = go > 0 ? (go < 4 ? 2 : 1) : 0, step = [1, 0.125, 0.075][state], q = this.ticks.get(p) ?? { next: now + rnd() * 0.1, state }; if (q.state !== state || q.next < now - 0.5) { q.state = state; q.next = now; } this.ticks.set(p, q);
      while (q.next < now + 0.16) { this.at('tyk', p.x, p.z, { reach: 24, y: 1.1, gain: state ? 0.17 : 0.08, rate: state ? 1 : 0.72, exact: true, delay: Math.max(0, q.next - now) }); q.next += step; }
    }
  }

  // ---------- klakson i dzwonek ----------
  // Każde auto ma swój ton; dalszy klakson jest stłumiony.
  honk(c, gain, n = 1) { const bus = c.kind.big && this.bank.has('klaksonBus'), d = Math.hypot(c.fx - this.snd.me.x, c.fz - this.snd.me.z), rate = c.kind.big ? (bus ? 1 : 0.72) : 0.9 + ((c.id * 7) % 10) / 45; for (let i = 0; i < n; i++) this.at(bus ? 'klaksonBus' : 'klakson', c.fx, c.fz, { reach: 260, ref: 17, y: (c.y || 0) + 0.8, gain, rate, delay: i * 0.42, cut: 14000 / (1 + d / 28) }); }
  horns(sim, e, dt) {
    const L = this.snd.me, ahead = (x, z, ang, far, wide) => { const dx = L.x - x, dz = L.z - z, u = dx * Math.cos(ang) + dz * Math.sin(ang); return u > 0 && u < far && Math.abs(dz * Math.cos(ang) - dx * Math.sin(ang)) < wide; };
    // Ten sam poziom co auto, bo wiadukt al. Jana Pawła II biegnie nad ulicą. Reguła jest wspólna z hamowaniem aut.
    const level = (c) => sim.level(e.y, L.x, L.z, c.ang);
    this.hornAt -= dt; if (e.y < 12 && this.hornAt < 0) {
      const c = sim.cars.find((c) => !c.away && c.v < 0.4 && !(c.dwell > 0) && c.stuck > 2.5 && ahead(c.fx, c.fz, c.ang, c.kind.length / 2 + 4, 1.3) && level(c)) // gracz stoi przed maską
        ?? (rnd() < 0.02 ? sim.cars.find((c) => !c.away && c.stuck > 8 && !(c.dwell > 0) && c.edge && !sim.held(c, c.edge) && Math.hypot(c.fx - L.x, c.fz - L.z) < 90) : null); // ktoś utknął bez czerwonego światła
      if (c) { const mine = Math.hypot(c.fx - L.x, c.fz - L.z) < 9; this.honked = this.honked && this.t - this.honked.t < 200 ? { t: this.t, n: this.honked.n + 1 } : { t: this.t, n: 0 }; this.hornAt = mine ? (6 + rnd() * 4) * 2 ** Math.min(4, this.honked.n) : 14 + rnd() * 22; // kto długo stoi przed maskami, słyszy klakson coraz rzadziej
      this.honk(c, 0.8, mine && rnd() < 0.4 ? 2 : 1); }
    }
    // Klaksony z miasta: trąbi prawdziwe auto z okolicy, najchętniej takie, które stoi albo hamuje. Nocą rzadziej.
    this.farAt -= dt; if (e.y < 60 && this.farAt < 0) {
      const l = sim.cars.filter((c) => { if (c.away) return false; const d = Math.hypot(c.fx - L.x, c.fz - L.z); return d > 14 && d < 190; }), slow = l.filter((c) => c.v < 3 && !(c.dwell > 0)), c = (slow.length ? slow : l)[Math.floor(rnd() * (slow.length || l.length))];
      this.farAt = (e.night ? 35 : 8) + rnd() * (e.night ? 50 : 15); if (c) { if (rnd() < 0.22 && Math.hypot(c.fx - L.x, c.fz - L.z) > 70 && this.bank.has('klaksonDaleko')) this.at('klaksonDaleko', c.fx, c.fz, { reach: 260, ref: 34, gain: 0.45, cut: 3200 }); else this.honk(c, 0.75, rnd() < 0.25 ? 2 : 1); }
    }
    // Karetka albo radiowóz daleko poza widokiem: kilkanaście sekund stłumionego sygnału.
    this.sirenAt -= dt; if (e.y < 60 && this.sirenAt < 0) { this.sirenAt = 110 + rnd() * 170; const a = rnd() * Math.PI * 2; this.at('syrena', L.x + Math.cos(a) * 150, L.z + Math.sin(a) * 150, { reach: 400, ref: 60, gain: 0.32, cut: 1500 }); }
    // Motocykl albo skuter gdzieś na sąsiedniej ulicy, a bardzo rzadko pisk opon: dźwięk wychodzi z miejsca prawdziwego auta w ruchu.
    this.passAt -= dt; if (e.y < 60 && this.passAt < 0) { const c = sim.cars.find((c) => { const d = !c.away && c.v > 3 ? Math.hypot(c.fx - L.x, c.fz - L.z) : 0; return d > 60 && d < 170; }); this.passAt = c ? (e.night ? 100 : 42) + rnd() * 75 : 5; if (c) { const r = rnd(); this.at(r < 0.5 ? 'motocykl' : r < 0.92 ? 'skuter' : 'pisk', c.fx, c.fz, { reach: 260, ref: 38, gain: r < 0.92 ? 0.55 : 0.32, cut: 5200 }); } }
    // Drzwi zaparkowanego auta w pobliżu.
    this.doorAt -= dt; if (e.y < 8 && this.doorAt < 0) { this.doorAt = (e.night ? 80 : 18) + rnd() * 35; const near = this.parked(e).filter((q) => { const d = Math.hypot(q[0] - L.x, q[1] - L.z); return d > 14 && d < 50; }); if (near.length) { const q = near[Math.floor(rnd() * near.length)]; this.at('drzwiAuta', q[0], q[1], { reach: 65, ref: 10, y: 0.8, gain: 0.55, cut: 7500 }); } }
    this.ringAt -= dt; if (e.y < 3 && this.ringAt < 0) { const b = sim.bikes.find((b) => b.v > 1 && !b.scooter && Math.hypot(b.x - L.x, b.z - L.z) < 45); this.ringAt = b ? 16 + rnd() * 26 : 2; if (b) this.at('dzwonek', b.x, b.z, { reach: 60, ref: 9, gain: 0.45 }); }
    if (e.y < 3) for (const b of sim.bikes) if (b.v > 1.2 && ahead(b.x, b.z, b.ang, 9, 1.3) && this.t - (this.rung.get(b) ?? -99) > 7) { this.rung.set(b, this.t); this.at('dzwonek', b.x, b.z, { reach: 40, gain: 0.5 }); }
  }

  // ---------- rowery i hulajnogi ----------
  // Szum opon dwóch najbliższych jadących. Kto już ma głos, zachowuje go do 22 m, żeby dźwięk nie przeskakiwał między ludźmi.
  rolling(sim, e) {
    const L = this.snd.me, far = (b) => Math.hypot(b.x - L.x, b.z - L.z, Math.max(0, e.y)); if (!this.bank.has('opony')) return;
    for (const q of this.tyres) { if (q.b && !(q.b.v > 0.8 && far(q.b) < 22)) q.b = null; if (!q.b) { let best = 16; for (const b of sim.bikes) { const d = far(b); if (b.v > 0.8 && d < best && !this.tyres.some((t) => t.b === b)) { best = d; q.b = b; } } }
      const b = q.b, d = b ? far(b) : 99; q.spot.set(b?.x, b?.z, b ? (0.3 * Math.min(1, b.v / 5) * (22 - d)) / 22 / (1 + (d / 4) ** 2) : 0, 14000 / (1 + d / 9), b ? b.v * (b.scooter ? 1.2 : 1) : 5); } // małe kółka hulajnogi szumią wyżej
  }

  // ---------- budka, ogródki, gołębie, woda, wiatr ----------
  // Zaparkowane auta z danych miasta jako [x, z].
  parked(e) { return (this.auta ??= Object.values(e.city?.tiles ?? {}).flatMap((t) => { const o = [], a = t.cars ?? []; for (let i = 0; i < a.length; i += 3) o.push([a[i] / 100, a[i + 1] / 100]); return o; })); }
  // Psy z ulicy szczekają rzadko, chętniej przy innym psie; w zieleni odzywa się wrona, a z północy czasem słychać dzwony.
  nature(e, T, green, dt) {
    const L = this.snd.me; for (const d of T?.crowd?.pack?.list ?? []) if (d.live && (d.glos ?? 0) !== (d.slychac ?? 0)) { d.slychac = d.glos; const h = d.size?.h ?? 0.5; this.at(h > 0.52 ? 'szczek:duzy' : h < 0.34 ? 'szczek:maly' : 'szczek', d.x, d.z, { reach: 95, ref: 13, y: (d.y || 0) + h, gain: 0.85, rate: (h < 0.34 ? 1.2 : 1) * (0.94 + 0.12 * ((d.seed * 7) % 1)) }); } // szczeka za deską (dogs.js)
    this.sky(e, T?.idlers?.birds?.stada, dt); if ((this.barkAt -= dt) < 0) {
      this.barkAt = (e.night ? 50 : 22) + rnd() * 45; const near = (T?.crowd?.pack?.list ?? []).filter((d) => d.live && Math.hypot(d.x - L.x, d.z - L.z) < 55), d = near.find((d) => d.mate) ?? near[Math.floor(rnd() * near.length)];
      if (d) { const h = d.size?.h ?? 0.5; this.at(h > 0.52 ? 'szczek:duzy' : h < 0.34 ? 'szczek:maly' : 'szczek', d.x, d.z, { reach: 90, ref: 11, y: (d.y || 0) + h, gain: 0.4, rate: h < 0.34 ? 1.22 : 1 }); }
    }
    if ((this.crowAt -= dt) < 0) { this.crowAt = 40 + rnd() * 70; const a = rnd() * 6.283; if (!e.night && green > 0.25) this.at('wrona', L.x + Math.cos(a) * 35, L.z + Math.sin(a) * 35, { reach: 120, ref: 16, y: 12, gain: 0.22 }); }
    if ((this.bellsAt -= dt) < 0) { this.bellsAt = 420 + rnd() * 400; if (!e.night) this.at('dzwony', L.x - 25, L.z - 180, { reach: 400, ref: 60, y: 30, gain: 0.22, cut: 3000, exact: true }); }
  }
  // Stado nad ulicą (people/stada.js): krakanie z miejsca, w którym leci, i szum skrzydeł, gdy przechodzi nisko; do tego pomruk samolotu ze smugą (world/samolot.js).
  sky(e, stada, dt) {
    const w = e.y > -1 ? 1 : 0, f = stada?.leci ? stada : null, d = f ? Math.hypot(f.x - e.x, f.y - e.y, f.z - e.z) : 1e3;
    (this.wings ??= new Spot(this.snd, 'skrzydla', this.snd.bus.miasto)).set(f?.x, f?.z, f ? (w * 0.3 * Math.min(1, f.ile / 30)) / (1 + (d / 26) ** 2.4) : 0, 9000 / (1 + d / 60));
    if (f && f.kracze && (this.kraAt = (this.kraAt ?? 0) - dt) < 0) { this.kraAt = 0.25 + rnd() * 1.3; const [x, y, z] = f.gdzie(Math.floor(rnd() * f.ile)); this.at('wrona', x, z, { reach: 230, ref: 42, y, gain: 0.42 * w, rate: rnd() < 0.35 ? 1.34 + rnd() * 0.12 : 0.92 + rnd() * 0.16, cut: 8000 / (1 + d / 120) }); } // wyższe głosy to kawki lecące z gawronami
    const s = e.samolot; (this.jet ??= new Spot(this.snd, 'samolot', this.snd.bus.miasto)).set(s?.x, s?.z, s ? 0.16 * s.glos * w : 0, 900);
  }
  // Budowa na placu Centralnym: w dzień praca, od czasu do czasu młot i sygnał cofania; nocą cicho.
  build(e, low, dt) {
    const d = Math.hypot(Math.max(0, Math.hypot(BUDOWA[0] - e.x, BUDOWA[1] - e.z) - 32), Math.max(0, e.y)), on = !e.night && d < 130; this.site.set(BUDOWA[0], BUDOWA[1], on ? (0.32 / (1 + (d / 26) ** 1.6)) * (1 - d / 130) * low : 0, 11000 / (1 + d / 40));
    this.siteAt -= dt; if (!on || low < 0.3 || this.siteAt > 0) return; this.siteAt = 9 + rnd() * 26; const x = BUDOWA[0] + (rnd() - 0.5) * 30, z = BUDOWA[1] + (rnd() - 0.5) * 60; this.at(rnd() < 0.6 ? 'mlot' : 'cofanie', x, z, { reach: 170, ref: 26, gain: 0.4, cut: 9000 / (1 + d / 50) });
  }
  spots(e, T, low, pools, green) {
    const d = Math.hypot(GRILL[0] - e.x, GRILL[1] - e.z, Math.max(0, e.y)); this.grill.set(...GRILL, d < 30 ? (0.42 / (1 + (d / 3.2) ** 2)) * low : 0, 13000 / (1 + d / 12));
    let best = null, wet = 0; for (const f of pools) { const q = Math.max(0, Math.hypot(f.x - e.x, f.z - e.z) - f.r); if (q > 70) continue; const g = Math.min(1, f.r / 6) / (1 + (Math.hypot(q, Math.max(0, e.y)) / 5) ** 1.7); wet += g; if (!best || g > best[0]) best = [g, f]; } this.water.set(best?.[1].x, best?.[1].z, Math.min(0.5, wet * 0.42) * low, 12000);
    const gust = 0.6 + 0.25 * Math.sin(this.t * 0.41) + 0.15 * Math.sin(this.t * 0.97 + 2), L = this.snd.me, v = Math.hypot(L.vx, L.vz); this.leaves.set(undefined, undefined, 0.075 * green * gust * low);
    this.birds.set(undefined, undefined, e.night ? 0 : (0.02 + 0.13 * green) * (e.golden ? 1.3 : 1) * (0.75 + 0.35 * gust) * low); this.bed.set(undefined, undefined, (e.night ? 0.16 : 0.36) * (0.6 + 0.6 * (e.near ?? 0)) * (1 - 0.3 * green) * (1 - 0.5 * this.duze) * low, 9000);
    const air = e.flying ? Math.min(0.3, 0.02 + Math.max(0, e.y) / 1400 + v / 160) : Math.max(0, e.y - 6) / 700 + 0.012 * (1 - 0.5 * green); this.wind.set(undefined, undefined, air * (0.7 + 0.5 * gust) * (e.flying ? 1 : low), 900 + Math.min(5000, 60 * v + 8 * Math.max(0, e.y)));
    const I = T?.idlers; if (!I || low < 0.3) return;
    // Ogródki: naczynia przy pijących i jedzących, rzadziej przesunięte krzesło. Liczą się tylko goście przy stolikach z danych miasta i obsługa budek, a nie ławki i kubki na wynos.
    const obok = this.tables(e).filter((q) => Math.hypot(q.x - e.x, q.z - e.z) < 18), guests = I.people.filter((p) => p.live && Math.hypot(p.x - e.x, p.z - e.z) < 16 && (p.clip === 'barista' || obok.some((q) => Math.hypot(q.x - p.x, q.z - p.z) < 1.7)));
    if (guests.length && rnd() < 0.1 * Math.min(0.9, 0.12 * guests.length)) { const p = guests[Math.floor(rnd() * guests.length)]; this.at('naczynia', p.x, p.z, { reach: 22, y: 0.8, gain: 0.16, bus: this.snd.bus.ludzie }); }
    const seated = guests.filter((p) => /^sit/.test(p.clip)); if (seated.length > 1 && rnd() < 0.008) { const p = seated[Math.floor(rnd() * seated.length)]; this.at('krzeslo', p.x, p.z, { reach: 20, y: 0.1, gain: 0.14, bus: this.snd.bus.ludzie }); }
    const B = I.birds; if (!B || e.night || e.flying) return; const f = B.flocks?.find((f) => Math.hypot(f.x - e.x, f.z - e.z) < 13); if (f && !f.birds[0].mode && rnd() < 0.045) { const b = f.birds[Math.floor(rnd() * f.birds.length)]; this.at('gruchanie', b.x, b.z, { reach: 20, y: 0.2, gain: 0.3 }); }
  }
  tables(e) { return (this.stoliki ??= Object.values(e.city?.tiles ?? {}).flatMap((t) => readProps(t.props).filter((p) => p.type === PROP.CAFE))); }
  // Nagrane tła prawdziwych miejsc: ogródki, tłum na chodniku, duże skrzyżowanie i skatepark. Rozmowy są w nich zlane i stłumione (crowd() w nagrania.py), więc grają cicho nawet przy samym stoliku.
  tla(e, T, low) {
    const up = Math.max(0, e.y), P = this.lokal; let w = 0, x = 0, z = 0; for (const q of this.tables(e)) { const d = Math.hypot(q.x - e.x, q.z - e.z, up); if (d < 48) { const k = (1 - d / 48) ** 2; w += k; x += q.x * k; z += q.z * k; } }
    if (w > 0) { x /= w; z /= w; if (Math.hypot(P.x - x, P.z - z) > 45) { P.x = x; P.z = z; P.spot.name = Math.abs(Math.round(x / 20) + Math.round(z / 20)) % 2 ? 'kawiarnia' : 'restauracja'; } } // jeden ogródek trzyma jedno nagranie
    P.spot.set(w ? x : undefined, z, ((0.17 * w) / (w + 2.5)) * (e.night ? 0.6 : 1) * low, 1900);
    let n = 0; if (up < 25) for (const a of T?.crowd?.pool?.actors ?? []) if (a.live && a.y > -1 && Math.abs(a.x - e.x) < 38 && Math.abs(a.z - e.z) < 38) n++; this.tlum.set(undefined, undefined, 0.15 * clamp((n - 8) / 24) * low, 2400);
    let s = 0; for (const [a, b] of e.city?.signals ?? []) { const d = Math.hypot(a / 100 - e.x, b / 100 - e.z); if (d < 80) s += 1 - d / 80; } this.duze = this.bank.has('skrzyzowanie') ? clamp((s - 0.8) / 2.6) : 0; this.rondo.set(undefined, undefined, (e.night ? 0.13 : 0.3) * this.duze * low, 9000);
    const d = Math.hypot(Math.max(0, Math.hypot(ZAGRODA[0] - e.x, ZAGRODA[1] - e.z) - 16), up); this.park.set(...ZAGRODA, d < 100 ? ((e.night ? 0.08 : 0.3) / (1 + (d / 18) ** 1.6)) * (1 - d / 100) * low : 0, 12000 / (1 + d / 45));
  }
  // Śmieciarka opróżnia kosze gdzieś za rogiem: rzadko, w dzień, przy prawdziwych zaparkowanych autach w odległości 70–150 m.
  truck(e, dt) {
    if ((this.truckAt -= dt) > 0) return; this.truckAt = 260 + rnd() * 340; if (e.night || e.y > 40) return; const l = this.parked(e).filter((q) => { const d = Math.hypot(q[0] - e.x, q[1] - e.z); return d > 70 && d < 150; }); if (l.length) { const q = l[Math.floor(rnd() * l.length)]; this.at('smieciarka', q[0], q[1], { reach: 280, ref: 40, gain: 0.42, cut: 3000 }); }
  }
  flap(f) { if (this.bank.has('golebieStart')) { this.at('golebieStart', f.x, f.z, { gain: 0.9, ref: 9 }); return; } for (let i = 0; i < 12; i++) this.at('skrzydla', f.x, f.z, { gain: 0.8 * (1 - i / 14), rate: 0.9 + rnd() * 0.25, delay: i * 0.075 + rnd() * 0.05 }); }

  frame(e, dt, low, pools, green) { this.t += dt; const T = e.traffic, near = e.y < 40 && low > 0.3; if (T?.sim && near) { this.doors(T.sim); if (e.y < 8) this.signals(T.sim); this.horns(T.sim, e, dt); } if (T?.sim) this.rolling(near ? T.sim : { bikes: [] }, e); this.spots(e, T, low, pools, green); this.build(e, low, dt); this.tla(e, T, low); if (near) this.truck(e, dt); if (near) this.nature(e, T, green, dt); }
}

// Kliknięcia menu: obserwuje zaznaczenie, więc działają tak samo dla myszy, klawiatury i pada.
export function watchMenu(snd, el = globalThis.document?.querySelector('.menu')) {
  if (!el || !globalThis.MutationObserver) return; let was = '', open = !el.hidden, last = 0; const state = () => `${[...el.querySelectorAll('nav > *')].findIndex((b) => b.classList.contains('on'))}|${el.querySelector('.row.sel')?.dataset.i}`, click = (n, gain) => { const t = performance.now(); if (t - last < 45) return; last = t; snd.bank.play(n, { to: snd.mixer.main, gain }); };
  new MutationObserver(() => { const now = !el.hidden, s = state(); if (now !== open) { open = now; was = s; click('menuOk', now ? 0.12 : 0.08); } else if (now && s !== was) { was = s; click('menu', 0.09); } }).observe(el, { attributes: true, attributeFilter: ['class', 'hidden'], subtree: true });
  el.addEventListener('click', (e) => { if (e.target.closest('[data-i]')) { last = 0; click('menuOk', 0.1); } });
}
