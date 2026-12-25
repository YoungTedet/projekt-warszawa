// Jazda i odpychanie z nagrań (dane: ruch-dane.js). Czysta matematyka w układzie jeźdźca regular: +x klatka piersiowa, −z nos deski; goofy odbija rider.js.
// Inne nagrania podmienia się w ruch-dane.js: ten plik zna tylko układ wiersza i fazy.
import { NODES, PUSH, RIDE, HEEL, TOE, TUCK } from './ruch-dane.js';

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), ease = (t) => t * t * (3 - 2 * t), lerp = (a, b, t) => a + (b - a) * t, mix = (a, b, t) => (t <= 0 ? a : t >= 1 ? b : a.map((v, i) => lerp(v, b[i], t)));
const noise = (T, k = 0) => (Math.sin(T * 1.13 + k * 2.1) + 0.6 * Math.sin(T * 2.71 + k * 4.7) + 0.35 * Math.sin(T * 4.37 + k)) / 1.6; // jak w pose.js; bez importu, bo ten plik czyta też fizyka
const START = NODES.reduce((l, n) => [...l, l.at(-1) + n], [0]), row = (R, x) => { const i = Math.min(R.length - 2, Math.max(0, Math.floor(x))); return mix(R[i], R[i + 1], clamp(x - i)).map((v) => v / 1000); };
export const PACE = { lead: 0.2, start: 0.14, slow: 0.72, fast: 1.02, reach: 0.82 }; // s od naciśnięcia do dotknięcia ziemi (start: z postoju), odstęp odepchnięć wolno i szybko, jak daleko za przednią stopę sięga noga (m)
export const paceOf = (v) => lerp(PACE.slow, PACE.fast, clamp((v - 7) / 2)); // co ile sekund kolejne odepchnięcie
export const strideOf = (v) => lerp(0.6, 0.9, clamp((v - 1.5) / 5)); // droga stopy po ziemi (m)
export const contactOf = (v) => Math.min(0.34, strideOf(v) / Math.max(1.6, v)); // jak długo stopa pcha (s)

// Klip odepchnięcia w chwili u: 0 stopa rusza z deski, 1 dotyka ziemi, 2 odrywa się, 3 wraca na deskę, 4 ciało stoi bokiem.
// Między próbkami idzie krzywa Catmulla i Roma, więc prędkość nie zmienia się skokiem na każdej z nich.
const curve = (R, x) => { const i = Math.min(R.length - 2, Math.max(0, Math.floor(x))), t = clamp(x - i), a = R[Math.max(0, i - 1)], b = R[i], c = R[i + 1], d = R[Math.min(R.length - 1, i + 2)]; return b.map((v, j) => (v + 0.5 * t * (c[j] - a[j] + t * (2 * a[j] - 5 * v + 4 * c[j] - d[j] + t * (3 * (v - c[j]) + d[j] - a[j])))) / 1000); };
export function pushAt(clip, u) { const q = clamp(u, 0, 3.9999), p = Math.floor(q); return curve(clip.rows, START[p] + (q - p) * NODES[p]); }
export const pickPush = (n, v) => (v < 0.7 ? PUSH.find((c) => c.n === 14) : PUSH[[0, 3, 1, 4, 2, 0, 4, 3, 2, 1][n % 10]]); // z miejsca osobne nagranie, potem na zmianę pięć innych

// Zwykła jazda: krótkie nagrania przechodzą jedno w drugie i idą tam i z powrotem, każde w innym tempie, więc nie widać pętli.
// Styl jazdy to warstwa na nagraniu, bez wpływu na fizykę: drive: ile z mocnego odepchnięcia zawodowca (skłon, siad na przedniej nodze, noga daleko w tyle), low: biodra niżej (m; ujemne: wyżej, na prostszych nogach), lean pochylenie tułowia (rad), twist skręt barków i arm zamach rąk (1 = nagranie),
// hang ręce niżej (m), sway kołysanie bioder i barków, vary o ile kolejne odepchnięcia różnią się od siebie. Wybór: ?styl=uliczny | szybki | cruising
export const STYLES = {
  uliczny: { drive: 0.6, low: -0.05, lean: 0.03, twist: 1.1, arm: 1, hang: 0.05, sway: 1.15, vary: 0.16 },
  szybki: { drive: 1, low: -0.015, lean: 0.1, twist: 1.25, arm: 1.3, hang: 0.01, sway: 0.8, vary: 0.1 },
  cruising: { drive: 0.25, low: -0.055, lean: -0.03, twist: 0.85, arm: 0.75, hang: 0.07, sway: 1.3, vary: 0.2 },
};
// Czego osoba z nagrań CMU nie robi, bo pcha ostrożnie, a widać to u dobrych skaterów (pomiar w docs/referencje-deska.md): [faza, skłon tułowia (rad), biodra niżej (m), dłonie w przód (m), stopa wyżej po odbiciu (m), dłonie opadają przy powrocie nogi (m; w każdym stylu tak samo)].
const DRIVE = [[0, 0, 0, 0, 0, 0], [0.7, 0.02, -0.01, -0.04, 0, 0], [1, 0.1, -0.01, -0.03, 0, 0], [2, 0.5, 0.04, 0.03, 0, 0.02], [2.4, 0.52, 0.045, 0.01, 0.17, 0.06], [3, 0.24, 0.02, -0.04, 0, 0.17], [3.6, 0.04, 0, 0, 0, 0.08], [4, 0, 0, 0, 0, 0]];
const driveAt = (u) => { for (let i = 1; i < DRIVE.length; i++) { const a = DRIVE[i - 1], b = DRIVE[i]; if (u <= b[0]) return mix(a, b, ease(clamp((u - a[0]) / (b[0] - a[0])))); } return DRIVE.at(-1); };
// Nakłada styl na pozę tułowia i rąk: q = { hip, pelvis, spine, chest, hF, hB }, m: siła tego odepchnięcia (ok. 1), k: udział stylu.
export function styled(q, S, T, m = 1, k = 1) {
  const s = 0.5 * noise(T * 0.8, 11) * S.sway * k, a = 1 + (S.arm * m - 1) * k, t = 1 + (S.twist * m - 1) * k, l = S.lean * k;
  q.hip[1] -= S.low * m * k; q.hip[0] += 0.012 * s; q.pelvis[1] += l * 0.45; q.spine[1] += l * 0.35; q.chest[1] += l * 0.2; q.pelvis[2] += 0.03 * s; q.chest[2] -= 0.045 * s; q.spine[0] *= t; q.chest[0] *= t;
  for (const [h, z] of [[q.hF, -0.2], [q.hB, 0.12]]) { h[1] -= (S.low * m + S.hang) * k; h[2] = q.hip[2] + z + (h[2] - q.hip[2] - z) * a; }
}

const hash = (n) => { const x = Math.sin(n * 127.1 + 3.7) * 43758.5453; return x - Math.floor(x); }, SPAN = 3.1;
const one = (n, T) => { const c = RIDE[Math.floor(hash(n) * RIDE.length)], k = 0.5 - 0.5 * Math.cos(T * lerp(1.1, 1.9, hash(n + 0.5)) + hash(n + 0.2) * 6.28); return row(c.rows, k * (c.rows.length - 1)); };
export function rideAt(T) { const x = T / SPAN, n = Math.floor(x), f = ease(clamp((x - n - 0.55) / 0.45)), a = one(n, T); return f > 0 ? mix(a, one(n + 1, T), f) : a; }
const [H, P, D] = [HEEL, TOE, TUCK].map((R) => R.map((v) => v / 1000)), MID = RIDE.flatMap((c) => c.rows).reduce((s, r, _, l) => s.map((v, i) => v + r[i] / 1000 / l.length), Array(29).fill(0));

// Postawa w jeździe w kształcie, którego oczekuje rider.js: ugięcie c, a reszta jako różnice względem jego pozy bazowej.
export function cruise(T, v, toe, dist) {
  const k = clamp(v / 7), fast = clamp((v - 5) / 6), a = Math.min(1, Math.abs(toe)), n = noise(T, 1), bump = clamp(v / 4) * (0.5 * Math.sin(dist * 5.1) + 0.5 * Math.sin(dist * 2.3 + 1)) * 0.009;
  let q = rideAt(T); const turn = toe > 0 ? P : H, low = 0.34 * fast;
  q = q.map((x, i) => { const y = lerp(MID[i], x, 0.85) + (i < 3 ? 0 : (turn[i] - MID[i]) * a * 0.7); return i > 0 && i < 12 ? lerp(y, D[i], i === 1 ? low * 0.62 : low) : y; }); // skręt: nagrany skręt tułowia, głowy i rąk (biodra przesuwa rider.js); szybciej: niżej i bardziej złożony
  // tylna dłoń idzie 26 cm ku ogonowi względem nagrania: tam zwisała przed brzuchem, a nasza postać musiałaby wystawiać łokieć za plecy
  const c = (0.905 - 0.085 - q[1]) / 0.44 + 0.17 + 0.09 * k + a * 0.16 + 0.03 * n + bump * 2, m = (i, j) => q[i] + 0.03 * noise(T * 1.3, j);
  return { c, hipX: 0.025 + c * 0.15 + q[0] * 0.45, hipZ: -0.2 + q[2] * 1.2 + 0.012 * noise(T * 0.8, 4), pelvis: [q[3], q[4] - 0.05 - c * 0.42 + 0.1 * k, q[5]], spine: [m(6, 2), q[7] - 0.05 - c * 0.24, q[8]], chest: [m(9, 3), q[10] - 0.05 - c * 0.16, q[11]], look: [lerp(q[12], 1.42, 0.45), q[13] * 0.7, q[14] * 0.4],
    hF: [q[15], q[16] + 0.06 * k + 0.02 * noise(T, 5) + bump * 3, q[17] - 0.2 - 0.05 * k], hB: [q[18] * 0.6, q[19] - 0.03 + 0.04 * k + 0.02 * noise(T, 8) + bump * 4, q[20] + 0.06 + 0.08 * k], yawF: 0.24 + q[21] * 0.6, yawK: 0.1 + q[27] * 0.35,
    rollF: 0.05 * noise(T * 1.7, 2) + 0.03 * toe, rollK: 0.05 * noise(T * 1.5, 7) + 0.03 * toe, slipF: 0.012 * noise(T * 0.23, 3), slipK: 0.014 * noise(T * 0.19, 6) }; // roll: kostki, slip: drobne poprawki stóp
}

const pull = (u, v, T) => Math.min(3, v) * T * (u ** 6 - u ** 5); // tuż przed ziemią stopa już cofa się z prędkością jazdy, więc nie hamuje
// Pięta w górze o kąt p, a poduszka stopy w miejscu: o ile podnosi się i wyprzedza kostka.
export const BALL = 0.13; const rise = (p) => BALL * Math.sin(p) - 0.085 * (1 - Math.cos(p)), ahead = (p) => BALL * (1 - Math.cos(p)) + 0.085 * Math.sin(p), OFF = 0.62;
// Przebieg odpychania. Stan prowadzi fizyka (sincePush, more, v), a tu powstaje faza, poza ciała i miejsce tylnej stopy (początek układu pod przednią stopą).
export class Push {
  constructor() { this.on = false; this.n = 0; this.was = 9; this.W = 0; }
  // Następne nagranie jest znane już w czasie lotu nogi, więc ciało płynnie do niego dochodzi, a nie przeskakuje przy zetknięciu z ziemią.
  get after() { return (this.then ??= pickPush(this.n++, 5)); }
  take(v) { const c = v < 0.7 ? pickPush(0, v) : this.after; this.then = null; return c; }
  drive = 0; // ustawia rider.js według stylu
  stop() { this.on = this.join = false; this.W = 0; }
  // s: Skater, ok: czy wolno (jazda bez ładowania, reverta i manuala). Zwraca { body, W, foot, deck, yaw, down, next } albo null.
  step(s, dt, ok) {
    const fresh = s.sincePush < this.was && s.pushT > 0 && s.sincePush < PACE.lead; this.was = s.sincePush; if (!ok || s.sincePush > 3) { this.stop(); return null; }
    if (fresh) { // nowe odepchnięcie: z jazdy od początku, a w serii noga jest już w powietrzu
      if (this.on && this.end > 0 && this.next > 0.4) { this.join = true; this.next0 = this.next; } else Object.assign(this, { W0: this.W, on: true, join: false, next: 0, end: 0, p: 0, back: 0, g: 0, chain: false, t: 0, clip: this.take(s.v) });
      this.at = 0;
    }
    if (!this.on) return null;
    const lead = s.lead ?? PACE.lead; this.t += dt; this.at += dt;
    if (this.join && this.at >= lead) Object.assign(this, { join: false, end: 0, p: 0, g: 0, back: 0, next: 0, chain: true, t: lead, stride: strideOf(s.v), clip: this.take(s.v) }); // seria: stopa znów na ziemi
    if (this.t < lead || !this.stride) this.stride = strideOf(s.v); if (!this.end && this.t >= lead) { this.p = Math.min(1, this.p + Math.max((s.v * dt) / this.stride, dt / 0.42)); if (this.p >= 1) this.end = this.t; }
    const z0 = PACE.reach - this.stride; let ext, body, W = 1, foot, deck = 0, yaw;
    if (!this.end) {
      const u = this.t < lead ? this.t / lead : 1 + this.p; body = pushAt(this.clip, u); ext = driveAt(u); if (this.chain && u < 1.6) ext = mix(driveAt(1), ext, ease(clamp((u - 1) / 0.6))); W = this.chain ? 1 : Math.max(this.W0, ease(clamp(this.t / (lead * 0.9))));
      if (u < 1) { deck = 1 - ease(clamp(u / 0.45)); foot = [lerp(-0.02, 0.18, ease(clamp(u / 0.7))), (0.02 + 0.13 * Math.sin(Math.PI * clamp(0.25 + u * 0.75)) * (1 - u * 0.5)) * (1 - ease(clamp((u - 0.6) / 0.4))), lerp(0.4, z0, ease(u)) + pull(u, s.v, lead), lerp(0.5, 1.42, ease(u)), 0]; }
      else { const e = ease(clamp((this.p - 0.62) / 0.38)); foot = [0.18, rise(OFF * e), z0 + this.stride * this.p - ahead(OFF * e), 1.46, OFF * e]; } // pięta odrywa się pierwsza, noga kończy na palcach
      yaw = lerp(this.chain ? 0.88 : 0.3, 0.88, ease(clamp(this.t / (lead * 0.8))));
    } else {
      if (!this.back) this.set = 0; this.back += dt; const go = (s.more && s.pushT > -0.05) || this.join ? 1 : 0; this.next += (go - this.next) * Math.min(1, dt * 11); if (this.join) this.next = Math.max(this.next, lerp(this.next0, 1, ease(clamp(this.at / (lead * 0.8))))); // zanim stopa dotknie ziemi, cały ruch należy już do następnego odepchnięcia
      const left = this.join ? Math.max(0, lead - this.at) : Math.max(0, s.pushT) + lead, total = this.back + left, g = (this.g = Math.max(this.g, this.back / total)); // g: jaka część lotu nogi do następnego dotknięcia ziemi minęła
      const r = this.back, uR = r < 0.36 ? 2 + r / 0.36 : 3 + (r - 0.36) / 0.5; if (uR >= 4 && !this.join && this.set > 0.3) { this.stop(); return null; }
      const home = pushAt(this.clip, uR), swing = mix(pushAt(this.clip, 2 + 0.7 * g), pushAt(this.after, 0.4 + 0.6 * g), ease(g)); body = mix(home, swing, this.next); W = lerp(1 - ease(clamp((uR - 3) / 0.9)), 1, this.next);
      const off = rise(OFF), far = PACE.reach - ahead(OFF) + Math.sin(clamp(r / 0.3) * Math.PI) * 0.09, S = (a, b) => ease(clamp((uR - a) / b)); // noga jeszcze chwilę leci w tył, potem wraca luźnym łukiem
      const A = [lerp(0.18, -0.03, S(2.35, 0.6)), off + 0.2 * Math.sin(Math.PI * clamp((uR - 2) * 0.92)) + (0.15 - off) * S(2.4, 0.5), lerp(far, 0.42, S(2.12, 0.8)), lerp(1.46, 0.35, S(2.4, 0.6)), lerp(OFF, 0, clamp((uR - 2.3) / 0.6)) + 0.35 * Math.sin(Math.PI * clamp(uR - 2))];
      const B = [0.18 + 0.02 * Math.sin(g * Math.PI), (off * (1 - g) + 0.17 * Math.sin(Math.PI * g)) * (1 - ease(clamp((g - 0.72) / 0.28))), lerp(far, PACE.reach - strideOf(s.v), ease(clamp((g - 0.1) / 0.9))) + pull(g, s.v, total), 1.44, OFF * (1 - ease(clamp(g / 0.45))) + 0.45 * Math.sin(Math.PI * clamp(g / 0.6)) - 0.12 * Math.sin(Math.PI * clamp((g - 0.6) / 0.4))];
      ext = mix(driveAt(uR), mix(driveAt(2 + 0.9 * g), driveAt(1), ease(clamp((g - 0.35) / 0.65))), this.next); foot = mix(A, B, this.next); foot[1] += ext[4] * this.drive; foot[2] += ext[4] * this.drive * 0.5; deck = S(2.78, 0.22) * (1 - this.next); if (deck > 0.95) this.set += dt; yaw = lerp(0.88, 0.3, ease(clamp((this.set - 0.04) / 0.25))); // najpierw tylna stopa staje na desce, dopiero potem przednia obraca się w poprzek
    }
    this.W = W; return { body, W, foot, deck, yaw, ext, lead: this.end || this.chain ? 1 : this.t / lead, m: 1 + (hash(this.n * 3.1) - 0.5) * 2, load: this.load = (this.load ?? 0) + (((this.end ? this.next * clamp((this.g - 0.7) / 0.2) : 1)) - (this.load ?? 0)) * Math.min(1, dt * 12), down: !this.end && this.t >= lead, next: this.next };
  }
}
