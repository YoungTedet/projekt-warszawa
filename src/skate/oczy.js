// Kamera z oczu skatera (klawisz V albo klik prawej gałki). Bez three.js, więc sprawdza ją scripts/oczy-test.mjs.
// Głowa patrzy tam, dokąd jedzie deska, a nie tam, gdzie obrócone są ramiona. Obroty w locie nie kręcą obrazem, a podskoki głowy są wygładzone, żeby nie robiło się niedobrze.
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)), near = (dt, w) => 1 - Math.exp(-dt * w), clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export const OCZY = { fov: 110, perSpeed: 0.5, most: 4, zPieszego: 76, pitch: -0.82, przod: 0.09, ramie: 0.32, zerk: 0.2, nad: 0.1, turn: 5.5, bok: 2, gora: 1.15, dol: 1.3, krzyzak: 3.2, wraca: 5, spokoj: 1.6, trik: -0.12 }; // stopnie pola widzenia, ile dodaje prędkość i od ilu stopni kadr się rozszerza po wejściu na deskę; pochylenie przy patrzeniu przed siebie: u góry kadru jest droga, a na dole deska i buty; oczy przed szyją (m); o ile są wysunięte w stronę klatki piersiowej, zerkają na deskę (rad) i stoją wyżej, bo inaczej deskę zasłania tors; najszybszy obrót za deską; jak daleko można się obejrzeć (rad); głowa z krzyżaka i jej powrót; po tylu sekundach bez myszy głowa wraca na drogę; o tyle niżej patrzy, gdy zbiera się do triku i gdy deska się kręci

export class Oczy {
  constructor() { this.reset({ x: 0, y: 0, z: 0, dir: 0 }); }
  reset(s) { this.face = this.yaw = s.dir; this.rate = 0; this.hold = 0; this.bok = this.dol = 0; this.cisza = 9; this.y = s.y; this.rel = null; this.roll = 0; this.zPada = false; this.trik = 0; this.fov = OCZY.zPieszego; this.str = null; }
  // Mysz: o ile obrócić głowę w bok i w górę (rad).
  mysza(bok, dol) { if (!bok && !dol) return; this.bok = clamp(this.bok + bok, -OCZY.bok, OCZY.bok); this.dol = clamp(this.dol + dol, -OCZY.dol - OCZY.pitch, OCZY.gora - OCZY.pitch); this.cisza = 0; this.zPada = false; }
  // Krzyżak pada: x w prawo, y w górę; trzymany obraca głowę, puszczony oddaje ją drodze.
  krzyzak(x, y, dt) { if (x || y) { this.zPada = true; this.cisza = 0; const k = near(dt, OCZY.krzyzak); this.bok += (-x * OCZY.bok * 0.95 - this.bok) * k; this.dol += ((y > 0 ? 0.9 : y < 0 ? -0.95 : 0) - this.dol) * k; } else if (this.zPada) this.cisza = 9; }
  // glowa: gdzie są oczy postaci w świecie i dokąd zwrócona jest klatka piersiowa [x, y, z, kx, kz]. Zwraca położenie i kierunek kamery.
  update(s, dt, glowa) {
    if (dt <= 0) dt = 1e-3; const O = OCZY; this.cisza += dt;
    if (Math.abs(wrap(s.dir - this.face)) > 1.9) { this.hold += dt; if (this.hold > (s.state === 'air' ? 9 : 0.18)) { this.face = s.dir; this.hold = 0; } } else { this.hold = 0; if (s.state !== 'bail') this.face = s.dir; } // nagłe odwrócenie (zjazd tyłem z quartera): głowa obraca się płynnie
    const goal = clamp(wrap(this.face - this.yaw) * 9, -O.turn, O.turn); this.rate += (goal - this.rate) * near(dt, 16); this.yaw += this.rate * dt;
    if (this.cisza > O.spokoj && (s.v > 1.2 || this.zPada)) { const k = near(dt, this.zPada ? O.wraca : 1.6); this.bok -= this.bok * k; this.dol -= this.dol * k; }
    this.y += (s.y - this.y) * near(dt, s.state === 'air' ? 45 : 16); this.y = clamp(this.y, s.y - 0.3, s.y + 0.3); // krawężnik i stopień nie szarpią obrazem
    const r = [glowa[0] - s.x, glowa[1] - s.y, glowa[2] - s.z]; if (!this.rel || Math.hypot(r[0] - this.rel[0], r[1] - this.rel[1], r[2] - this.rel[2]) > 1.2) this.rel = r; else { const k = near(dt, 18); this.rel = this.rel.map((v, i) => v + (r[i] - v) * k); }
    this.trik += ((s.charging || s.flip || s.man ? O.trik : 0) - this.trik) * near(dt, 5);
    const yaw = this.yaw + this.bok, ramp = clamp(s.pitch ?? 0, -0.6, 0.6) * (s.state === 'air' ? 0.15 : 0.55) * Math.cos(this.bok), pitch = clamp(O.pitch + ramp + this.dol + this.trik * Math.max(0, Math.cos(this.bok)), -1.5, 1.3), w = O.przod + 0.1 * clamp((-pitch - 0.5) / 0.8, 0, 1); // patrząc w dół, wysuwa się przed tors
    const sin = Math.sin(this.yaw), cos = Math.cos(this.yaw), bok = (glowa[3] ?? 0) * cos - (glowa[4] ?? 0) * sin; this.str = this.str === null ? bok : this.str + (bok - this.str) * near(dt, 5); // po obrocie ciała kamera przechodzi na drugą stronę deski bez szarpnięcia
    this.fov += (O.fov + Math.min(O.most, s.v * O.perSpeed) - this.fov) * near(dt, 5); const b = this.str * O.ramie, zerk = this.str * O.zerk * Math.max(0, Math.cos(this.bok));
    this.roll += (clamp(-(s.lean ?? 0) * 0.3 * Math.min(1, s.v / 4), -0.16, 0.16) - this.roll) * near(dt, 8);
    return { x: s.x + this.rel[0] - Math.sin(yaw) * w + cos * b, y: this.y + this.rel[1] + O.nad, z: s.z + this.rel[2] - Math.cos(yaw) * w - sin * b, yaw, zerk, pitch, roll: this.roll, fov: this.fov };
  }
}
// Krzyżak w lewo ma na desce dwie role: krótkie naciśnięcie to telefon, przytrzymane obraca głowę. Zwraca pada bez krzyżaka i kierunek patrzenia.
export class Krzyzak {
  constructor(B) { this.B = B; this.t = 0; this.x = this.y = 0; }
  czytaj(pad, dt, oczy) {
    const B = this.B, lewo = pad.on(B.LEFT), tyk = !lewo && this.t > 0 && this.t < 0.22; this.t = lewo ? this.t + dt : 0; if (pad.on(B.LB)) { oczy.krzyzak(0, 0, dt); return pad; } // LB z krzyżakiem to znacznik
    this.x = (pad.on(B.RIGHT) ? 1 : 0) - (this.t > 0.14 ? 1 : 0); this.y = (pad.on(B.UP) ? 1 : 0) - (pad.on(B.DOWN) ? 1 : 0); oczy.krzyzak(this.x, this.y, dt);
    const moje = (i) => i === B.UP || i === B.DOWN || i === B.LEFT || i === B.RIGHT; return { ...pad, on: (i) => !moje(i) && pad.on(i), hit: (i) => (i === B.LEFT ? tyk : !moje(i) && pad.hit(i)) };
  }
}
