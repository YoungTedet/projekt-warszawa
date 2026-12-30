// Quarter z rurką na krawędzi (bryła z `coping`, krawędź z `coping: true`): wybicie, powietrze z powrotem na rampę i ślizg po rurce. Bez DOM i three.js.
// Zwykła jazda pod górę to lot i powrót; skosem (od COPING.skos) deska siada na rurce; ćwierć obrotu w locie kończy się ślizgiem zamiast glebą.
import { fallTime } from './lock.js';
const PI = Math.PI, DEG = PI / 180, wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)), nearest = (a, p) => a - Math.round(a / p) * p;
export const COPING = {
  lift: 1.12, min: 1.5, pop: 1.5, late: 0.28, // premia do prędkości w górę, najmniejsza prędkość wylotu, siła wybicia gałką; tyle s za krawędzią wybicie jeszcze działa
  drift: 0.34, steer: 0.3, // tyle m od rurki kończy się lot; część ściągania na bok, która zostaje przy jeździe pod górę
  skos: 34 * DEG, slide: 2.7, fast: 3.5, hop: 1.1, room: 1.3, long: 2.6, glide: 1.1, // od tego skosu wjazd kończy się na rurce; najmniejsza i największa prędkość ślizgu (rurka ma niecałe 7 m); podskok przed ślizgiem z wybiciem; tyle m wolnej rurki musi być przed deską, a po locie na wprost, gdy strona jest obojętna, `long`; prędkość wzdłuż rurki, zanim deska na niej siądzie
  quarter: 60 * DEG, tidy: 0.24, settle: 0.25, grab: 0.17, pull: 60, // od tego kąta niedokończony obrót staje w poprzek rampy; tyle s przed ziemią postać domyka obrót i puszcza deskę; settle: tyle s od wejścia na rurkę spóźnione wybicie z najazdu nie zrzuca z niej; przyspieszenie dociągania do rurki
  exit: 0.95, last: 1.3, end: 0.4, // skręt przy zejściu z rurki na rampę (rad), tuż przed końcem większy, żeby deska nie spadła bokiem; tyle m przed jej końcem deska schodzi sama
};
// Hardcore zostaje bez wyręczania: sam domyka obrót i sam puszcza chwyt.
const helps = (s) => s.help.fix > 30 * DEG;

// Rurka nad rampą, na której stoi deska: krawędź, jej osie i kierunek pod górę.
export function rurka(s, g) {
  if (!g?.[2]) return null; let best = null, bd = 3;
  for (const e of s.around()) { if (!e.coping) continue; const L = Math.hypot(e.bx - e.ax, e.bz - e.az), ux = (e.bx - e.ax) / L, uz = (e.bz - e.az) / L, d = Math.abs((s.x - e.ax) * uz - (s.z - e.az) * ux); if (d < bd) { bd = d; best = { e, L, ux, uz, d }; } }
  if (!best) return null; const n = Math.hypot(g[0], g[1]) || 1; best.nx = g[0] / n; best.nz = g[1] / n; return best;
}
const along = (s, c) => (s.x - c.e.ax) * c.ux + (s.z - c.e.az) * c.uz;

// Gałka ruszona jeszcze na łuku: wybicie czeka na rurkę, o ile rozpędu wystarczy, żeby do niej dojechać. Zwraca true, gdy czeka.
export function czekaj(s, p, inp, g) {
  const c = s.state === 'roll' && !s.rev ? rurka(s, s.world.slope(s.x, s.z, s.y)) : null; if (!c) return false; const [fx, fz] = s.fwd(), up = fx * c.nx + fz * c.nz;
  if (up < 0.3 || s.v ** 2 < 2 * g * (c.e.y - s.y) + 0.6) return false; // pod górę ubywa samej prędkości, kierunek prawie się nie zmienia
  s.lipPop = { p, nollie: !!inp.flick?.nollie, k: inp.flick?.k ?? 1, wind: s.wind }; return true;
}

// Deska mija rurkę, jadąc pod górę. Zwraca 'lot' | 'ślizg'; stan ustawia sama.
export function nadRurka(s, c, was, p, side) {
  const q = s.lipPop, pop = Math.max(p, q?.p ?? 0), [fx, fz] = s.fwd(), lat = fx * c.ux + fz * c.uz, up = fx * c.nx + fz * c.nz, t = along(s, c), sgn = Math.sign(lat) || 1, left = sgn > 0 ? c.L - t : t, v = s.v;
  s.lipPop = null; s.charging = false; s.y = Math.max(s.y, c.e.y + 0.002); const mirror = s.switched, back = [s.x - c.nx * 0.5, s.z - c.nz * 0.5];
  if (Math.atan2(Math.abs(lat), up) > COPING.skos && left > COPING.room) {
    if (!pop) { s.from = back; s.lateF = s.lateB = false; s.flips = []; s.popped = false; s.takeSw = s.switched; s.quality = 0.9; s.climb = 0; s.grabT = 0; s.peak = s.popY = s.y; s.startGrind({ e: c.e, L: c.L, ux: c.ux, uz: c.uz, sgn, t, miss: 0.25, grade: 0 }); return 'ślizg'; }
    s.startAir(); s.from = back; s.v = Math.min(2.6, Math.max(2, v * 0.6)); s.vy = COPING.hop + pop * 1.1; s.popped = s.ramped = true; s.climb = 0; s.quality = 0.7 + 0.3 * pop; s.nollie = !!q?.nollie; s.quar = c; s.quarSw = mirror; naRurke(s, c, sgn); return 'lot';
  }
  s.startAir(); s.from = back; s.quar = c; s.quarSw = mirror; s.quarV = Math.abs(lat * v) > 1 ? Math.sign(lat) : 0; s.popped = s.ramped = s.backAir = true; s.climb = 0; s.nollie = !!q?.nollie;
  s.vy = Math.max(COPING.min, was * COPING.lift) + pop * COPING.pop * s.help.pop; s.vy0 = s.vy; s.boost = !pop; if (pop) s.quality = 0.7 + 0.3 * pop; s.spin = -(q?.wind ?? 0) * 3 * (side ? 1 : 0);
  // Tor wraca prosto w dół rampy, a deska zachowuje kierunek i dopiero w locie ustawia się równo z nim.
  const yaw = s.dir + PI, dir = Math.atan2(c.nx, c.nz); s.dir = dir; s.body = wrap(yaw - dir); s.switched = !s.switched; s.pitch = -s.pitch; s.lip = s.pitch; s.v = Math.min(0.55, COPING.drift / ((2 * s.vy) / 9.4)); return 'lot';
}

// Deska ma usiąść na rurce: stały cel zamiast szukania krawędzi.
function naRurke(s, c, sgn) { s.lock = { e: c.e, L: c.L, ux: c.ux, uz: c.uz, sgn, miss: 0.25, vy: s.vy, grade: 0, end: 0, short: 0, land: [s.x, s.z], pull: COPING.pull }; s.backAir = false; }

// Lot nad quarterem. Zwraca { still: gracz nie steruje już obrotem, fix: jaki błąd domyka postać, rate, drop: puść chwyt }.
export function nadQuarterem(s, inp, g) {
  const c = s.quar; if (!c || !(helps(s) || c.zjazd)) return null; const T = fallTime(s.y, s.vy, c.e.y - (s.lock ? 0 : 0.25), g) ?? 0, out = { drop: T < COPING.grab, still: false, fix: s.help.fix, rate: 5 }; if (s.lock) { out.still = !!s.lock.stoi; return out; }
  const miss = nearest(s.body, PI), hold = Math.abs(inp.side) > 0.25, late = T < COPING.tidy;
  // Ćwierć obrotu nad rurką: deska jest z nią równoległa, więc siada na niej i ślizga się dalej.
  if (s.backAir && s.airT > 0.2 && Math.abs(miss) > COPING.quarter && (late || (!hold && s.vy < 0.3 && Math.abs(s.spin) < 2.5)) && s.y > c.e.y + 0.03) {
    const yaw = s.yaw, t = along(s, c), pick = (dir) => { const k = Math.sign(-Math.sin(dir) * c.ux - Math.cos(dir) * c.uz) || 1; return { k, left: k > 0 ? c.L - t : t }; }, a = pick(yaw), b = pick(yaw + PI); // a: dalej tak, jak jedzie teraz; b: druga strona, czyli zmiana ustawienia
    const lead = s.quarV ? (a.k === s.quarV ? a : b) : s.switched === !!s.goofy ? a : b, go = lead.left > (s.quarV ? COPING.room : COPING.long) ? lead : a.left > b.left ? a : b;
    s.takeSw = !!s.switched; if (go === b) { s.dir = wrap(yaw + PI); s.switched = !s.switched; } else s.dir = wrap(yaw);
    s.body = 0; s.spin = 0; s.v = COPING.glide; naRurke(s, c, go.k); s.lock.stoi = true; out.still = true; return out;
  }
  if (late || !s.backAir) { out.still = true; out.fix = PI / 2; out.rate = 13; } else if (!hold) { out.fix = s.vy < 0 || s.airT < 0.3 && Math.abs(miss) < 0.8 && !s.spin ? COPING.quarter : 0; out.any = true; }
  return out;
}

// Zejście z rurki: domyślnie z powrotem na rampę, a z gałką trzymaną w stronę podestu na podest. Zwraca stronę skrętu (+1 w prawo).
export function zRurki(s, want) {
  const g = s.grind, c = g.e.dol, rx = Math.cos(s.dir), rz = -Math.sin(s.dir), down = Math.sign(rx * c[0] + rz * c[1]) || 1, side = want || down, rampa = side === down, left = g.sgn > 0 ? g.L - g.t : g.t, q = rampa ? (left < 1 ? COPING.last : COPING.exit) : 0.3; if (rampa) s.v = Math.min(s.v, 2.6);
  const off = Math.max(0, 0.12 - ((s.x - g.e.ax - g.ux * g.t) * rx + (s.z - g.e.az - g.uz * g.t) * rz) * side); s.dir = wrap(s.dir - side * q); s.x += rx * side * off; s.z += rz * side * off; return { rampa, turn: side * q };
}
