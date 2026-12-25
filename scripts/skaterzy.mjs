// Nagrywa przejazdy innych skaterów: bot steruje prawdziwą fizyką gracza (src/skate/skater.js) po prawdziwych kolizjach miasta, a pozę liczy Rider gracza.
//   node scripts/skaterzy.mjs            zapisuje public/ruchy/skaterzy.bin i src/people/skaterzy-dane.js
//   node scripts/skaterzy.mjs --probuj   tylko wypisuje przebieg, bez zapisu
// W grze tłum odtwarza te klatki (src/people/skaterzy.js), więc nie ma drugiego silnika jazdy. Uruchom ponownie po zmianie src/skate, Zagrody albo miejscówki.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { applyLandmarks } from '../src/landmarks/registry.js'; import { CollisionWorld } from '../src/player/collision.js'; import { cityEdges } from '../src/skate/edges.js'; import { Kerbs } from '../src/skate/kerbs.js';
import { Skater, LEVELS } from '../src/skate/skater.js'; import { Rider } from '../src/skate/rider.js';
import { solve, app, J, euler, cross, norm, add, sub } from '../src/people/rig.js'; import { packPose, readPose, angles, POSE } from '../src/people/nagrania-format.js';
import { ramy, TOR, MM, PLAN, ROLKA, LOT, GLEBA, PCHA } from '../src/people/skaterzy-spis.js'; import { NAGRANIA, WIERSZE } from '../src/people/nagrania-spis.js'; import * as THREE from 'three';

const ROOT = new URL('../', import.meta.url).pathname, PROBA = process.argv.includes('--probuj'), DT = 1 / 60, clamp = (v, a = -1, b = 1) => Math.min(b, Math.max(a, v)), wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
globalThis.location ??= { search: '' };
const city = applyLandmarks(JSON.parse(readFileSync(`${ROOT}public/data/city.json`))), W = CollisionWorld.fromCity(city), kerbs = new Kerbs(city.tiles), edges = cityEdges(city, W, kerbs), RAMY = ramy(city);

// ---------- kości → poza ----------
const kol = (d, o) => [[d[o], d[o + 4], d[o + 8]], [d[o + 1], d[o + 5], d[o + 9]], [d[o + 2], d[o + 6], d[o + 10]]], tr = (d, o) => [d[o + 3], d[o + 7], d[o + 11]], T = (M) => [0, 1, 2].map((i) => M.map((c) => c[i])), mm = (A, B) => B.map((c) => app(A, c));
// d: 16 macierzy z solve(), G: macierz three.js, która stawia postać w układzie aktora (x przód, z prawo).
function pozaZKosci(d, G) {
  const e = G.elements, R0 = [[e[0], e[1], e[2]], [e[4], e[5], e[6]], [e[8], e[9], e[10]]], t0 = [e[12], e[13], e[14]], B = Array.from({ length: 16 }, (_, i) => ({ R: mm(R0, kol(d, i * 12)), t: add(app(R0, tr(d, i * 12)), t0) })), at = (i, p) => add(app(B[i].R, p), B[i].t), z = J.hipZ, s = J.shoulderZ;
  const noga = (i, k) => ({ p: at(i, [0, J.ankleY, k * z]), R: B[i].R, pole: B[i - 4].R[0] }), reka = (i, k) => ({ to: at(i, [0, J.wristY, k * s]), pole: B[i - 4].R[0].map((v) => -v), handM: B[i].R });
  return { hip: at(0, [0, J.hipY, 0]), pelvis: angles(B[0].R), spine: angles(mm(T(B[0].R), B[1].R)), chest: angles(mm(T(B[1].R), B[2].R)), headAbs: angles(B[3].R), footL: noga(14, -1), footR: noga(15, 1), armL: reka(8, -1), armR: reka(9, 1) };
}

// ---------- bot ----------
const NIC = { fwd: 0, back: 0, side: 0, crouch: 0, gest: true };
class Bot {
  constructor(rama, styl, { goofy = false, seed = 1 } = {}) { this.F = RAMY[rama]; this.s = new Skater(W, edges, (t, d) => this.ev.push({ t: this.t, co: t, ...d })); this.s.kerbs = kerbs; this.s.help = LEVELS.latwy; this.s.goofy = goofy; this.s.rng = seed; this.r = new Rider({ add() {} }); this.r.style = styl; this.ev = []; this.t = 0; this.kl = []; }
  kat(a, b) { const [x, z] = this.F.swiat(...a), [X, Z] = this.F.swiat(...b); return Math.atan2(-(X - x), -(Z - z)); }
  get uv() { return this.F.lokal(this.s.x, this.s.z); }
  postaw(p, ku, y = 0) { const [x, z] = this.F.swiat(...p); this.s.place(x, z, this.kat(p, ku), y); this.r.mount(this.s, null); this.czekaj(MONTAZ); }
  krok(inp = {}) { this.s.update({ ...NIC, ...inp }, DT); this.r.update(this.s, DT); this.r.root.updateMatrixWorld(true); this.zapisz(); this.t += DT; }
  // Kierownica: patrzy na punkt drogi odległy o `dal` i skręca w jego stronę.
  ku([u, v], moc = 2.2) { const p = this.uv, chce = this.kat(p, [u, v]); return clamp(-wrap(chce - this.s.dir) * moc); }
  linia(v, kier, dal = 2.6) { const [u] = this.uv; return this.ku([u + kier * dal, v]); }
  czekaj(sek, inp = () => ({})) { for (let t = 0; t < sek; t += DT) this.krok(inp(t)); }
  az(warunek, inp, limit = 12) { let t = 0; for (; t < limit; t += DT) { if (warunek(this.uv, t)) return t; this.krok(inp(this.uv, t)); } throw new Error(`${this.id}: bot nie doszedł, miejsce ${this.uv.map((v) => v.toFixed(1))}, v ${this.s.v.toFixed(1)}, stan ${this.s.state}, ${this.ev.map((e) => e.co + (e.reason ? ` ${e.reason}` : '')).slice(-6)}`); }
  ollie(ster, k = 0.9, hold = 0.45) { this.czekaj(hold, () => ({ crouch: 1, side: ster() * 0.6 })); this.krok({ flick: { k } }); }
  wyladuj(ster = () => 0, soft = null) { this.az(() => this.s.state !== 'air', () => ({ soft })); this.czekaj(0.35, () => ({ side: ster() * 0.4 })); }
  zapisz() {
    const { s, r } = this, ang = -(s.dir + r.turn.rotation.y), G = r.fig.mesh.matrixWorld.clone(), c = Math.cos(ang), q = Math.sin(ang), A = G.clone().set(c, 0, -q, s.x, 0, 1, 0, s.y, q, 0, c, s.z, 0, 0, 0, 1).invert(); G.premultiply(A);
    const b = r.board, p = r.tmpV ??= b.position.clone(), Q = r.tmpQ ??= b.quaternion.clone(), S = r.tmpS ??= b.scale.clone(); b.matrixWorld.decompose(p, Q, S);
    this.kl.push({ t: this.t, x: s.x, y: s.y, z: s.z, ang, v: s.v, stan: s.state, pchnij: s.sincePush < 1.1, poza: pozaZKosci(r.fig.data, G), kosci: Float32Array.from(r.fig.data), G, d: p.toArray(), q: Q.toArray() });
  }
  hamuj() { this.az(() => this.s.v < 0.06, () => ({ back: 1, side: 0 }), 5); this.czekaj(0.8); }
}
const MONTAZ = 0.8, POSTOJ = 2.4; // s: wejście na deskę od strony pięt, potem spokojne stanie
const balans = (s) => { const q = s.bal + s.balV * 0.35; return q > 0.02 ? -1 : q < -0.02 ? 1 : 0; };
// Każdy przejazd zaczyna się postojem (gra odtwarza go tam i z powrotem), a kończy w tym samym miejscu, chyba że ma `dalej`.
const ZIARNO = +(process.argv.find((a) => a.startsWith('--ziarno='))?.slice(9) ?? 499955); // ziarno, przy którym deska po glebie staje na kółkach; szuka go --szukaj;
const TRASY = {
  // Zagroda, północny pas: ollie na płycie, quarter, z powrotem tyłem (fakie), bank i postój.
  rampy: { rama: 'zagroda', styl: 'uliczny', jedz(b) {
    const V = -7.1, st = [-33.2, V]; b.postaw(st, [0, V]); b.czekaj(POSTOJ); const E = () => b.linia(V, 1), Z = () => b.linia(V, -1);
    b.az(([u]) => u > -25.6, () => ({ side: E(), fwd: 1, goal: 4.3 })); b.ollie(E, 0.8); b.wyladuj(E);
    b.az(([u]) => u > -12, () => ({ side: E(), fwd: b.s.v < 3.2 ? 1 : 0, goal: 3.7 })); b.az(([u]) => u < -12.5, () => ({}), 6);
    b.az(([u]) => u < -33.9, () => ({ side: Z() })); b.az(([u]) => u > -33.9, () => ({}), 6); b.az(([u]) => u > -33.75, () => ({})); b.hamuj();
  } },
  // Zagroda, środek: 50-50 na niskim padzie, nawrót i powrót wzdłuż długiej ławki.
  pad: { rama: 'zagroda', styl: 'uliczny', jedz(b) {
    const V = -2.45, st = [-31, V]; b.postaw(st, [0, V]); b.czekaj(POSTOJ); const E = () => b.linia(V, 1);
    b.az(([u]) => u > -25.4, ([u]) => ({ side: u > -28.2 ? b.ku([-21, -3.35]) : E(), fwd: 1, goal: 4 })); b.ollie(() => b.ku([-20.5, -3.5]), 0.8, 0.36); b.az(() => b.s.state !== 'air', () => ({})); if (b.s.state !== 'grind') throw new Error('pad: nie wszedł w ślizg');
    b.az(() => b.s.state === 'roll', () => ({ side: b.s.state === 'grind' ? balans(b.s) : 0 })); b.czekaj(0.4);
    b.az(([u]) => u > -15.4, () => ({ side: E(), fwd: b.s.v < 2.6 ? 1 : 0, goal: 3 })); nawrot(b, [-15, -1.1], 1.35); powrot(b, 0.25, -31.8, 2.9); nawrot(b, [-32, -1.1], 1.35); b.az(([u]) => u > -31.6, () => ({ side: E() })); b.hamuj();
  } },
  // Ten sam pad, ale balans ucieka: gleba, wstanie i stanie obok deski.
  gleba: { rama: 'zagroda', styl: 'uliczny', bezPetli: true, seed: ZIARNO, jedz(b) {
    const V = -2.45, st = [-31, V]; b.postaw(st, [0, V]); b.czekaj(POSTOJ); const E = () => b.linia(V, 1);
    b.az(([u]) => u > -25.4, ([u]) => ({ side: u > -28.2 ? b.ku([-21, -3.35]) : E(), fwd: 1, goal: 4 })); b.ollie(() => b.ku([-20.5, -3.5]), 0.8, 0.36); b.az(() => b.s.state !== 'air', () => ({})); b.czekaj(0.55, () => ({ side: balans(b.s) })); b.s.bail('Za mocno na ogon'); // siad na płytę, podparcie i wstanie
    b.az(() => b.s.bailT > b.s.fall.time - 0.05, () => ({}), 6);
  } },
  // Po glebie: wchodzi na deskę tam, gdzie leży, i wraca na początek pasa.
  wraca: { rama: 'zagroda', styl: 'uliczny', bezPetli: true, po: 'gleba', jedz(b, g) {
    const L = g.s.loose; L.dir ??= g.s.dir; const [u, v] = b.F.lokal(L.x, L.z); b.s.place(L.x, L.z, b.kat([u, v], [u - 4, -0.4])); b.r.mount(b.s, L); b.czekaj(MONTAZ + 0.3); powrot(b, 0.25, -31.8, 2.9); nawrot(b, [-32, -1.1], 1.35); b.az(([q]) => q > -31.6, () => ({ side: b.linia(-2.45, 1) })); b.hamuj();
  } },
  // Miejscówka: 50-50 na murku, ollie na płaskim, szeroki nawrót i powrót.
  murek: { rama: 'miejscowka', styl: 'szybki', jedz(b) {
    const V = 3.1, st = [-20, V]; b.postaw(st, [0, V]); b.czekaj(POSTOJ); const E = () => b.linia(V, 1);
    b.az(([u]) => u > -11.8, ([u]) => ({ side: u > -14.6 ? b.ku([-7, 4]) : E(), fwd: 1, goal: 4.8 })); b.ollie(() => b.ku([-6.5, 4.15]), 0.95, 0.4); b.az(() => b.s.state !== 'air', () => ({})); if (b.s.state !== 'grind') throw new Error('murek: nie wszedł w ślizg');
    b.az(() => b.s.state === 'roll', () => ({ side: b.s.state === 'grind' ? balans(b.s) : 0 })); b.czekaj(0.4);
    b.az(([u]) => u > 16.6, () => ({ side: b.linia(2.2, 1), fwd: b.s.v < 3 ? 1 : 0, goal: 3.4 })); nawrot(b, [17, 0.1], 2.1); b.az(([u]) => u < -4, () => ({ side: b.linia(-1.9, -1), fwd: b.s.v < 3.2 ? 1 : 0, goal: 3.9 })); b.ollie(() => b.linia(-1.9, -1), 0.7); b.wyladuj(() => b.linia(-1.9, -1));
    b.az(([u]) => u < -20.6, () => ({ side: b.linia(-1.9, -1), fwd: b.s.v < 2.8 ? 1 : 0, goal: 3.2 })); nawrot(b, [-21, 0.6], 2.5); b.az(([u]) => u > -20.4, () => ({ side: E() })); b.hamuj();
  } },
  // Miejscówka, skraj: spokojna jazda z łagodnym slalomem.
  slalom: { rama: 'miejscowka', styl: 'cruising', goofy: true, jedz(b) {
    const st = [-19, 6.7]; b.postaw(st, [0, 6.7]); b.czekaj(POSTOJ);
    b.az(([u]) => u > 16.5, ([u]) => ({ side: b.linia(6.9 + 0.45 * Math.sin((u + 19) * 0.42), 1, 2), fwd: b.s.v < 2.5 ? 1 : 0, goal: 3.1 }), 25); nawrot(b, [17, 8.1], 1.4);
    b.az(([u]) => u < -19.6, ([u]) => ({ side: b.linia(9.3 - 0.4 * Math.sin((u - 17) * 0.4) * Math.min(1, (17 - u) / 6), -1, 2), fwd: b.s.v < 2.4 ? 1 : 0, goal: 3 }), 25); nawrot(b, [-20, 8], 1.4); b.az(([u]) => u > -19.5, () => ({ side: b.linia(6.7, 1) })); b.hamuj();
  } },
};
// Półkole wokół punktu; stronę wyznacza położenie środka względem kierunku jazdy.
function nawrot(b, [cu, cv], r) {
  const [u0, v0] = b.uv; let zrobione = 0, ost = Math.atan2(v0 - cv, u0 - cu); const kier = kierunek(b), znak = Math.sign(kier[0] * (cv - v0) - kier[1] * (cu - u0)) || 1;
  b.az(() => zrobione > 2.75, ([u, v]) => { const a = Math.atan2(v - cv, u - cu); zrobione += znak * wrap(a - ost); ost = a; const n = a + znak * 0.75; return { side: b.ku([cu + Math.cos(n) * r, cv + Math.sin(n) * r], 3) }; }, 9);
}
const kierunek = (b) => { const [fx, fz] = b.s.fwd(), [u, v] = b.uv, [U, V] = b.F.lokal(b.s.x + fx, b.s.z + fz); return [U - u, V - v]; };
const powrot = (b, v, doU, goal) => b.az(([u]) => u < doU, () => ({ side: b.linia(v, -1), fwd: b.s.v < goal - 0.5 ? 1 : 0, goal }), 14);

const boty = {}, wynik = [];
if (process.argv.includes('--szukaj')) { const t = TRASY.gleba; for (let i = 1; i <= 16; i++) { const z = i * 99991, b = new Bot(t.rama, t.styl, { seed: z }); b.id = 'gleba'; try { t.jedz(b); } catch (e) { console.log(z, e.message); continue; } const L = b.s.loose, w = b.F.lokal(L.x, L.z); console.log(z, `roll ${L.roll.toFixed(2)} deska ${w.map((q) => q.toFixed(1))} y ${L.y.toFixed(2)} v ${Math.hypot(L.vx, L.vz).toFixed(2)} rest ${L.rest} człowiek ${b.uv.map((q) => q.toFixed(1))} t ${b.t.toFixed(1)}`); } process.exit(0); }
const TYLKO = process.argv.find((a) => a.startsWith('--trasa='))?.slice(8);
for (const [id, t] of Object.entries(TRASY)) {
  if (TYLKO && TYLKO !== id) continue; const b = new Bot(t.rama, t.styl, { goofy: t.goofy, seed: t.seed }); b.id = id; boty[id] = b;
  try { t.jedz(b, boty[t.po]); } catch (e) { console.log('BŁĄD', id, e.message); process.exitCode = 1; continue; }
  const K = b.kl, a = K[0], z = K.at(-1), [u, v] = b.uv, roz = Math.hypot(z.x - a.x, z.z - a.z), kat = wrap(z.ang - a.ang);
  console.log(id, `${b.t.toFixed(1)} s, koniec (${u.toFixed(1)}, ${v.toFixed(1)}), ${t.bezPetli ? '' : `do początku ${(roz * 100).toFixed(0)} cm i ${(kat * 57.3).toFixed(0)}°, `}${b.ev.filter((e) => ['pop', 'land', 'grind', 'fakie', 'bail', 'slide'].includes(e.co)).map((e) => `${e.t.toFixed(1)} ${e.co} ${e.reason ?? e.name ?? (e.names?.join('+') ?? '')}`).join(', ')}`, b.s.loose ? `deska roll ${b.s.loose.roll.toFixed(2)} (${b.F.lokal(b.s.loose.x, b.s.loose.z).map((q) => q.toFixed(1))}) spoczywa ${b.s.loose.rest}, człowiek ${b.uv.map((q) => q.toFixed(1))}` : '');
  if (process.argv.includes('--slad')) for (let i = 0; i < K.length; i += 30) { const k = K[i], [a1, b1] = b.F.lokal(k.x, k.z); console.log(`   ${k.t.toFixed(1)} u ${a1.toFixed(2)} v ${b1.toFixed(2)} y ${k.y.toFixed(2)} pr ${k.v.toFixed(2)} kąt ${(wrap(k.ang - b.F.kat) * 57.3).toFixed(0)} ${k.stan}`); }
  if (Math.abs(kat) > 0.3 && !t.bezPetli) { console.log('BŁĄD', id, 'nie wrócił na początek'); process.exitCode = 1; continue; } wynik.push({ id, ...t, K, ev: b.ev });
  }

// ---------- klipy z deską w ręce i piątka: ręce na nagraniach CMU ----------
const KLIPY = readFileSync(`${ROOT}public/ruchy/klipy.bin`), KL = new Int16Array(KLIPY.buffer.slice(KLIPY.byteOffset, KLIPY.byteOffset + KLIPY.byteLength)), nagr = (id) => { const c = NAGRANIA.find((q) => q.id === id); return { ...c, F: Array.from({ length: c.n + 1 + (c.low || 0) }, (_, i) => readPose(KL, (c.row + i) * POSE)) }; };
const palm = (s, f, n) => { f = norm(f); const Y = f.map((v) => -v), Z0 = s > 0 ? n.map((v) => -v) : n, X = norm(cross(Y, Z0)); return [X, Y, cross(X, Y)]; };
const bark = (P, k) => { const Rp = euler(P.pelvis), Rs = mm(Rp, euler(P.spine)), Rc = mm(Rs, euler(P.chest)), jS = add(P.hip, app(Rp, [0, J.spineY - J.hipY, 0])), jC = add(jS, app(Rs, [0, J.chestY - J.spineY, 0])); return add(jC, app(Rc, [0, J.shoulderY - J.chestY, k * J.shoulderZ])); };
const Q = (X, Y) => { X = norm(X); const Z = norm(cross(X, Y)), y = cross(Z, X), m = new THREE.Matrix4().makeBasis(new THREE.Vector3(...X), new THREE.Vector3(...y), new THREE.Vector3(...Z)); return new THREE.Quaternion().setFromRotationMatrix(m).toArray(); };
// Deska przy prawym boku: palce pod dolną krawędzią, blat płasko przy biodrze, kółka na zewnątrz, ramię między wózkami.
function zDeska(P, wymach) {
  const sh = bark(P, 1), stare = P.armR.to[0] - sh[0], to = [sh[0] + 0.03 + clamp(stare * wymach, -0.14, 0.16), sh[1] - 0.5, Math.max(sh[2] + 0.1, P.hip[2] + 0.285)], a = 0.1 + (to[0] - sh[0]) * 0.8, w = [Math.cos(a), Math.sin(a), 0], n = [-w[1], w[0], 0];
  P.armR = { to, pole: [-0.75, -0.2, 0.65], handM: palm(1, [w[1] * 0.6, -1, -0.12], [0, -0.1, -1]) }; return { P, tor: { d: add(to, [n[0] * 0.02 - 0.01, n[1] * 0.02, -0.05]), q: Q(n, [0, 0, -1]) } };
}
const dodatki = [];
for (const [id, z, name, wym] of [['tNiesie', 'nCool2', 'idzie z deską', 0.35], ['tBiegnie', 'nJog2', 'biegnie z deską', 0.3], ['tCzeka', 'nWaitB', 'stoi z deską', 0.2]]) { const c = nagr(z), R = c.F.map((P) => zDeska(P, wym)); dodatki.push({ id, name, n: c.n, dur: c.dur, stride: c.stride, low: c.low, P: R.map((r) => r.P), tor: R.map((r) => r.tor) }); }
// Piątka: obaj stoją twarzą do siebie w odległości PRZED, prawe dłonie spotykają się pośrodku nad ziemią; uderzenie w UDERZ całego ruchu.
const PRZED = PLAN.zagroda.kolega.przed, CEL = 1.47, klatek = 40, DL = 1.7; const reka5 = (t) => { const e = (a, b) => { const k = clamp((t - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); }; return [e(0, 0.34) - e(0.56, 0.95), e(0.27, 0.36) - e(0.38, 0.52)]; };
const kier = (P) => { const X = mm(mm(euler(P.pelvis), euler(P.spine)), euler(P.chest))[0]; return Math.atan2(X[2], X[0]); };
// `f`: w którą stronę zwrócona jest klatka piersiowa (na desce bokiem do jazdy); tam stoi druga osoba.
const piatka = (P0, f = 0) => Array.from({ length: klatek + 1 }, (_, i) => { const t = i / klatek, [w, s] = reka5(t), P = structuredClone(P0), lerp = (a, b) => a.map((v, j) => v + (b[j] - v) * w), ob = ([x, y, z]) => [x * Math.cos(f) - z * Math.sin(f), y, x * Math.sin(f) + z * Math.cos(f)], g = ob([PRZED / 2 - 0.045 - 0.12 * (1 - s), CEL - 0.07 + 0.03 * (1 - s), 0.03 + 0.06 * (1 - s)]), pal = palm(1, ob([0.15, 1, -0.05]), ob([1, -0.1, 0])), stary = angles(P0.armR.handM), nowy = angles(pal);
  P.chest = add(P.chest, [0.22 * w * s, 0.05 * w, 0]); P.headAbs = [P0.headAbs[0] + wrap(f - P0.headAbs[0]) * w, lerp(P0.headAbs, [0, 0.02, 0])[1], P0.headAbs[2] * (1 - w)]; const mid = ob([0.3, 1.02, 0.3]), b = w < 0.5 ? w * 2 : 1, c = w > 0.5 ? w * 2 - 1 : 0, to = P0.armR.to.map((v, j) => (v + (mid[j] - v) * b) + (g[j] - (v + (mid[j] - v) * b)) * c); P.armR = { to, pole: lerp(P0.armR.pole, ob([-0.35, -0.8, 0.5])), handM: euler(stary.map((v, j) => v + wrap(nowy[j] - v) * w)) }; return P; });
{ const pad = wynik.find((w) => w.id === 'pad'); if (pad) { const p = pad.K.find((q) => q.t > MONTAZ + 0.4).poza, f = kier(p); dodatki.push({ id: 'tPiatkaA', name: 'przybija piątkę na desce', n: klatek, dur: DL, stride: 0, low: 0, bok: +f.toFixed(4), P: piatka(p, f) }, { id: 'tPiatkaB', name: 'przybija piątkę', n: klatek, dur: DL, stride: 0, low: 0, P: piatka(nagr('nWaitB').F[0]) }); } }

// ---------- zapis ----------
// Gleba do chwili upadku jest tym samym przejazdem co `pad`, więc zapisujemy tylko jej koniec.
const klatki = (w) => { const out = [], K = w.K; let nast = 0; const start = w.id === 'gleba' ? K.findIndex((k) => k.stan === 'bail') - 6 : 0; K.forEach((k, i) => { if (i < start || (i < nast && i < K.length - 1)) return; out.push(k); const spokoj = k.stan === 'roll' && !k.pchnij; nast = i + (k.t < MONTAZ ? 2 : k.t < MONTAZ + POSTOJ - 0.05 ? 8 : spokoj && k.v < 0.05 ? 6 : spokoj ? 4 : k.stan === 'roll' ? 3 : 2); }); return out; };
const obroc = ([x, z], a) => [x * Math.cos(a) - z * Math.sin(a), x * Math.sin(a) + z * Math.cos(a)], poza = [], tory = [], spis = [];
for (const w of wynik) {
  const K = klatki(w), F = RAMY[w.rama], wzor = (w.po ? wynik.find((q) => q.id === 'pad') : w).K[0], z = K.at(-1), petla = w.id !== 'gleba', od = Math.max(...w.K.filter((k) => k.stan !== 'roll').map((k) => k.t), MONTAZ + POSTOJ), D = petla ? [wzor.x - z.x, wzor.z - z.z, wrap(wzor.ang - z.ang)] : [0, 0, 0]; let q0 = null; const row = poza.length;
  for (const k of K) { // koniec przejazdu trafia dokładnie w początek: różnica rozkłada się na jazdę po ostatnim triku
    const u = clamp((k.t - od) / (z.t - od), 0, 1), e = petla ? u * u * (3 - 2 * u) : 0, a = D[2] * e, x = k.x + D[0] * e, zz = k.z + D[1] * e, [dx, dz] = obroc([k.d[0] - k.x, k.d[2] - k.z], a); let q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), -a).multiply(new THREE.Quaternion(...k.q)).toArray(); if (q0 && q.reduce((s, v, i) => s + v * q0[i], 0) < 0) q = q.map((v) => -v); q0 = q;
    poza.push(k.poza); tory.push([k.t * 240, (x - F.x) * MM, k.y * MM, (zz - F.z) * MM, wrap(k.ang + a) * 1e4, (k.stan === 'roll' ? ROLKA : k.stan === 'bail' ? GLEBA : LOT) + (k.pchnij && k.stan === 'roll' ? PCHA : 0), (x + dx - F.x) * MM, k.d[1] * MM, (zz + dz - F.z) * MM, ...q.map((v) => v * 1e4)]);
  }
  const ziemia = w.ev.filter((e) => e.co === 'land' || (e.co === 'touch' && w.id === 'murek')).map((e) => +e.t.toFixed(2)); spis.push({ id: `t_${w.id}`, name: `skater: ${w.id}`, row, n: K.length - 1, od: +K[0].t.toFixed(3), dur: +z.t.toFixed(3), stride: 0, low: 0, rama: w.rama, udane: ziemia, biodra: (() => { const P = (w.id === 'gleba' ? z : K[0]).poza; return [P.hip[0], P.hip[2], kier(P)].map((v) => +v.toFixed(4)); })() });
}
for (const c of dodatki) { const row = poza.length; c.P.forEach((P, i) => { poza.push(P); const t = c.tor?.[i]; tory.push([0, 0, 0, 0, 0, 0, ...(t ? [...t.d.map((v) => v * MM), ...t.q.map((v) => v * 1e4)] : [0, 0, 0, 0, 0, 0, 1e4])]); }); spis.push({ id: c.id, name: c.name, row, n: c.n, dur: c.dur, stride: c.stride, low: c.low, reka: !!c.tor, bok: c.bok }); }
for (const q of spis) for (let i = 0; i <= q.n; i++) if (tory[q.row + i]?.some((v) => !Number.isFinite(v))) { console.log('NaN', q.id, i, tory[q.row + i].map((v) => +v.toFixed(1)).join(' ')); break; }
const A = new Int16Array(poza.length * (POSE + TOR)); poza.forEach((P, i) => packPose(P, A, i * POSE)); tory.forEach((r, i) => r.forEach((v, j) => { const c = Math.round(v); if (Math.abs(c) > 32767 || !Number.isFinite(c)) throw new Error(`zakres toru: wiersz ${i}, pole ${j}, ${v}`); A[poza.length * POSE + i * TOR + j] = c; }));
// Kontrola zapisu: poza po spakowaniu ma te same stawy co Rider.
{ let naj = 0, gdzie = ''; const o = new Float32Array(192); let r = 0; for (const w of wynik) for (const k of klatki(w)) { solve(readPose(A, r++ * POSE), o); const G = k.G.elements; for (const [i, p] of [[3, [0, 1.6, 0]], [8, [0, J.wristY, -J.shoulderZ]], [9, [0, J.wristY, J.shoulderZ]], [14, [0, J.ankleY, -J.hipZ]], [15, [0, J.ankleY, J.hipZ]], [12, [0, J.kneeY, -J.hipZ]], [6, [0, J.elbowY, -J.shoulderZ]]]) { const M = (d) => add(app(kol(d, i * 12), p), tr(d, i * 12)), a = M(o), b0 = M(k.kosci), b = add(app([[G[0], G[1], G[2]], [G[4], G[5], G[6]], [G[8], G[9], G[10]]], b0), [G[12], G[13], G[14]]), d = Math.hypot(...sub(a, b)); if (d > naj) { naj = d; gdzie = `${w.id} ${k.t.toFixed(2)} s, kość ${i}`; } } } console.log(`${naj < 0.05 ? 'OK  ' : 'BŁĄD'} zapis kości: największa różnica ${(naj * 100).toFixed(1)} cm (${gdzie})`); if (naj >= 0.05) process.exitCode = 1; }
console.log(`klatek ${poza.length}, plik ${(A.byteLength / 1024).toFixed(0)} kB, wolne miejsce w kolumnie: ${8182 - WIERSZE - poza.length} wierszy`);
if (!PROBA && !process.exitCode) { mkdirSync(`${ROOT}public/ruchy`, { recursive: true }); writeFileSync(`${ROOT}public/ruchy/skaterzy.bin`, Buffer.from(A.buffer)); writeFileSync(`${ROOT}src/people/skaterzy-dane.js`, `// Plik generowany: node scripts/skaterzy.mjs. Przejazdy skaterów nagrane z fizyki i postaci gracza; klatki i tory leżą w public/ruchy/skaterzy.bin.\nexport const KLATEK = ${poza.length}, MONTAZ = ${MONTAZ}, POSTOJ = ${POSTOJ};\nexport const PRZEJAZDY = [\n${spis.map((c) => `  ${JSON.stringify(c)},`).join('\n')}\n];\n`); }
