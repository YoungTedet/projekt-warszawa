// Gesty stopami: jeden moduł dla prawej gałki pada, myszy i strzałek. Bez DOM, więc sprawdza go scripts/gesture-test.mjs.
// Wejście to położenie gałki (x w prawo, y w górę, promień do 1) z czasem w sekundach. O triku decyduje kształt i tempo ruchu:
//  dół, potem góra = ollie; góra, potem dół = nollie; dół i skos w górę = kickflip lub heelflip;
//  łuk po obwodzie = shove-it; start z boku i skos w górę = połączenie flipa z obrotem deski; lekkie wychylenie = manual.
const DEG = Math.PI / 180, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const GEST = {
  full: 0.6, out: 0.45, rim: 0.7, neutral: 0.3, // przysiad, wyjście z przysiadu, obwód, środek
  zone: 112, // tyle stopni od osi przysiadu nadal go podtrzymuje, żeby flip z obrotem mógł zacząć się z boku
  slow: 0.24, settle: 0.045, memory: 0.32, quick: 4.5, // najdłuższe wybicie, czas na ustalenie kierunku, pamięć ruchu przed wybiciem (s), prędkość gałki uznawana za ruch
  straight: 20, wide: 72, scoop: 25, scoop2: 66, // granice kątów: ollie, flip, brak obrotu deski, obrót o 360
  keys: 0.085, soft: 0.2, side: 0.42, wait: 0.09, // czas na drugi klawisz skosu; manual: najmniejsze wychylenie, dopuszczalne na bok, czas przytrzymania
  hold: 0.3, holdNew: 0.05, // nos i ogon w ślizgu: najmniejsze wychylenie w górę lub w dół i czas przytrzymania
};
// Nazwa rodzaju obrotu: r = flip (1 kick, −1 heel), s = obrót deski w połówkach (dodatni backside, ujemny frontside).
const TABLE = { '1,0': 'kick', '-1,0': 'heel', '0,1': 'shove', '0,-1': 'fshove', '0,2': 'shove360', '0,-2': 'fshove360', '1,1': 'varial', '1,2': 'tre', '1,-1': 'hard', '1,-2': 'hard360', '-1,-1': 'vheel', '-1,-2': 'laser', '-1,1': 'inward', '-1,2': 'inward360' };
// Balans manuala z wychylenia gałki: w paśmie 0,33–0,45 nic nie dociska, dalej siła rośnie coraz szybciej, więc drżenie kciuka nie przewraca, a mocny ruch nadal ratuje.
export const tipOf = (r) => { const d = r < 0.33 ? (r - 0.33) / 0.17 : r > 0.45 ? (r - 0.45) / 0.19 : 0; return Math.sign(d) * Math.min(1, Math.abs(d)) ** 1.25; };
export const trickOf = (r, s) => TABLE[`${r},${s}`] ?? null;

export class Feet {
  constructor() { this.reset(); }
  reset() { this.path = []; this.state = 'free'; this.load = 1; this.armed = true; this.mode = null; this.tip = 0; this.softT = 0; this.t = 0; this.x = this.y = 0; this.fly = null; this.events = []; this.last = null; this.way = 0; this.wayT = 0; this.popWay = 0; }
  take() { const e = this.events; this.events = []; return e; }
  get crouch() { return this.state === 'load'; }
  // Zamiar „nos” albo „ogon” do ślizgu: gałka w górze lub w dole przy dowolnym wychyleniu. `fresh` = to nowy ruch, a nie palec, który został po wybiciu.
  get fresh() { return !this.popWay; }
  get want() { return this.way && this.fresh && this.wayT >= GEST.holdNew ? (this.way > 0 ? 'nose' : 'manual') : null; }
  // ctx: mirror (1 regular, −1 goofy albo switch), air (w locie), flip (deska się obraca), busy (gałka steruje chwytem), settle (dłuższe czekanie na kierunek przy strzałkach)
  sample(t, x, y, ctx = {}) {
    if (t <= this.t && this.path.length) return; const dt = this.path.length ? t - this.t : 0; this.t = t; this.x = x; this.y = y;
    const G = GEST, m = ctx.mirror ?? 1, r = Math.hypot(x, y), p = this.path; p.push({ t, x: x * m, y, r }); while (p.length && t - p[0].t > 0.6) p.shift();
    if (r < G.neutral) this.armed = true;
    const way = Math.abs(y) > G.hold && Math.abs(y) > Math.abs(x) * 0.8 ? Math.sign(y) : 0; if (way !== this.way) { this.way = way; this.wayT = 0; } else this.wayT += dt; if (way !== this.popWay) this.popWay = 0;
    if (ctx.busy) { this.state = 'free'; this.fly = null; this.mode = null; this.armed = false; return; }
    if (ctx.flip) { this.mode = null; if (this.armed && r > G.full) { this.armed = false; this.events.push({ type: 'catch' }); } if (this.state !== 'settle') { this.state = 'free'; return; } } // ręczne łapanie: każde pchnięcie gałki ze środka

    if (this.state === 'free') {
      const down = this.from(x, y, 1), up = this.from(x, y, -1);
      if (this.armed && r > G.full && (Math.abs(down) <= 100 || Math.abs(up) <= 45)) { this.state = 'load'; this.load = Math.abs(up) <= 45 ? -1 : 1; this.t0 = t; this.armed = false; this.mode = null; this.softT = 0; }
      else { // lekkie wychylenie w górę lub w dół: manual, a wielkość wychylenia to balans
        const soft = Math.abs(y) > (this.mode ? 0.08 : G.soft) && r <= G.full + (this.mode ? 0.12 : 0) && Math.abs(x) < G.side; this.softT = soft ? this.softT + dt : 0;
        if (soft && this.softT >= G.wait) this.mode = y < 0 ? 'manual' : 'nose'; else if (!soft) this.mode = null;
        this.tip = this.mode ? tipOf(Math.abs(y)) : 0;
      }
    } else if (this.state === 'load') this.loaded(t, x * m, y, r);
    else if (this.state === 'fly') {
      const w = y * this.load;
      if (r > G.rim && Math.abs(this.from(x, y, -this.load)) <= 180 - G.zone + 6) this.launch(t); else if (t - this.fly.t0 > G.slow) { this.state = 'free'; this.events.push({ type: 'cancel' }); } else if (r > G.full && w < 0 && Math.abs(this.from(x, y, this.load)) < 70) this.state = 'load';
    }
    if (this.state === 'settle' && (t - this.fly.t1 >= (ctx.settle ?? G.settle) || r < 0.5)) this.resolve();
  }
  from(x, y, load) { return Math.atan2(x, -y * load) / DEG; } // kąt od osi przysiadu, w prawo dodatnio
  loaded(t, X, y, r) {
    const G = GEST, a = this.from(X, y, this.load);
    if (r < G.out || Math.abs(a) > G.zone) { this.fly = { t0: this.path.at(-2)?.t ?? t }; this.state = 'fly'; if (r > G.rim) this.launch(t); return; }
    // Szybki łuk po obwodzie od dołu (albo z drugiej strony) do boku to shove-it; powolne przesunięcie tylko ustawia stopę.
    if (Math.abs(a) >= 74 && r > G.rim) { const s = Math.sign(a), was = this.path.findLast((q) => q.r > 0.5 && this.from(q.x, q.y, this.load) * s < 35); if (was && t - was.t < 0.17 && t - was.t > 0 && was.t >= this.t0) { this.fly = { t0: was.t }; this.launch(t); } }
  }
  launch(t) {
    this.state = 'settle'; this.fly.t1 = t; const tempo = t - this.fly.t0; // im szybszy ruch do obwodu, tym mocniejsze wybicie
    this.fly.k = 1 - 0.5 * clamp((tempo - 0.055) / 0.11); this.popWay = this.way; this.events.push({ type: 'pop', k: this.fly.k, nollie: this.load < 0, tempo });
  }
  resolve() {
    const G = GEST, { t0, t1 } = this.fly, p = this.path, far = p.filter((q) => q.t >= t1 - 0.02).reduce((a, b) => (b.r >= a.r - 0.03 ? b : a)), out = this.from(far.x, far.y, -this.load); // kąt wyjścia od osi wybicia: lewo ujemne
    // Skąd ruszył ruch: położenie stopy, z którego zaczęła się nieprzerwana szybka droga do wybicia. Prędkość liczona z 40 ms, żeby drżenie gałki jej nie udawało.
    let i = p.findLastIndex((q) => q.t <= t0); const quick = (k) => { let j = k; while (j > 0 && p[k].t - p[j].t < 0.038) j--; return Math.hypot(p[k].x - p[j].x, p[k].y - p[j].y) / Math.max(0.01, p[k].t - p[j].t) > G.quick; };
    while (i > 0 && t1 - p[i].t < G.memory && p[i - 1].r > 0.55 && quick(i)) i--; const o = p[Math.max(0, i)], from = o.r > 0.5 ? clamp(this.from(o.x, o.y, this.load), -G.zone, G.zone) : 0;
    let roll = 0, spin = 0, q = 1; const turn = (a) => (Math.abs(a) < G.scoop ? 0 : Math.abs(a) < G.scoop2 ? 1 : 2) * Math.sign(a);
    if (Math.abs(out) > G.wide) { const s = -Math.sign(out); spin = s * (from * s > 32 ? 2 : 1); q = 1 - 0.35 * clamp((Math.abs(Math.abs(out) - 95) - 14) / 16); } // łuk do boku
    else { spin = turn(from); if (Math.abs(out) > G.straight) { roll = out < 0 ? 1 : -1; q = 1 - 0.4 * clamp((Math.abs(Math.abs(out) - 45) - 9) / 18); } else q = 1 - 0.25 * clamp((Math.abs(out) - 8) / 12); }
    if (spin) { const best = Math.abs(spin) === 2 ? 90 : 45; if (Math.abs(out) <= G.wide) q *= 1 - 0.3 * clamp((Math.abs(Math.abs(from) - best) - 9) / 14); }
    const type = trickOf(roll, spin); this.state = 'free'; this.fly = null; this.last = { type, roll, spin, q, out, from };
    this.events.push({ type: 'trick', id: type, q, roll, spin });
  }
}

// Gałka udawana: mysz przesuwa ją jak palec po płytce, strzałki ciągną ją do krawędzi ze skończoną prędkością.
export class SoftStick {
  constructor() { this.x = this.y = 0; this.idle = 9; this.keys = false; }
  mouse(dx, dy, gain = 1 / 150) { if (!dx && !dy) return; this.x += dx * gain; this.y -= dy * gain; const r = Math.hypot(this.x, this.y); if (r > 1) { this.x /= r; this.y /= r; } this.idle = 0; }
  // hold = stopa jest potrzebna w tym miejscu (przysiad, manual), więc gałka nie wraca na środek
  step(dt, arrows, hold) {
    const { x = 0, y = 0, soft = false } = arrows ?? {}; this.idle += dt;
    if (x || y) { const n = Math.hypot(x, y), k = soft ? 0.4 : 1, tx = (x / n) * k, ty = (y / n) * k, dx = tx - this.x, dy = ty - this.y, d = Math.hypot(dx, dy), s = Math.min(d, dt * 22); if (d > 1e-4) { this.x += (dx / d) * s; this.y += (dy / d) * s; } this.keys = true; return; }
    const back = this.keys ? 9 : hold ? 0 : this.idle > 0.07 ? 7 : 0, r = Math.hypot(this.x, this.y), n = Math.max(0, r - back * dt); if (r > 0) { this.x *= n / r; this.y *= n / r; } if (n === 0) this.keys = false;
  }
}

// Wzorcowe gesty w układzie regular: [przysiad, koniec łuku albo null, wyjście albo null], kąty w stopniach od góry, w prawo dodatnie.
// Z nich powstają rysunki w pomocy, a tester sprawdza, że narysowany gest daje opisany trik.
export const SHAPES = {
  ollie: [180, null, 0], nollie: [0, null, 180], kick: [180, null, -45], heel: [180, null, 45], shove: [180, 270, null], fshove: [180, 90, null],
  varial: [135, null, -45], hard: [-135, null, -45], vheel: [-135, null, 45], inward: [135, null, 45], tre: [90, 170, -45], laser: [-90, -170, 45],
  shove360: [130, 270, null], fshove360: [-130, -270, null], hard360: [-90, -170, -45], inward360: [90, 170, 45],
};
// Punkty rysunku: [x, y] z promieniem do 1.
export function shapePoints(id, m = 1) {
  if (id === 'manual') return [[0, 0], [0, -0.45]]; if (id === 'nosemanual') return [[0, 0], [0, 0.45]];
  const s = SHAPES[id]; if (!s) return null; const at = (a) => [Math.sin(a * DEG) * m, Math.cos(a * DEG)], out = [at(s[0])];
  if (s[1] !== null) for (let i = 1; i <= 12; i++) out.push(at(s[0] + ((s[1] - s[0]) * i) / 12)); if (s[2] !== null) out.push(at(s[2])); return out;
}
