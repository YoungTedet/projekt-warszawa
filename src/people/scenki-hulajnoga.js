// Scenka 204: chłopak z fryzurą „na brokuła” na dużej hulajnodze, dziadek i wnuczka. Przebieg zdarzenia i ruch hulajnogi liczy `Zdarzenie` w data/scenki.js, tu jest wygląd.
// Wymiary podestu i kierownicy są takie jak w hulajnodze z traffic/models.js, bo do nich pasuje ruch `scoot`.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { paint, box, cyl, propMaterial } from '../world/parts.js';
import { Zdarzenie, naSwiat, gest } from '../data/scenki.js';
import { BONE, ROW } from './rig.js';
import { wrap } from './dog-rig.js';
import { gaze, stride } from './crowd.js';
import { pozaSiodelkiem, naSiodelku } from './crew.js';
import { koniec } from '../traffic/rower-upadek.js';
import { torScenki, poWywrotce } from './scenki-krazy.js';
import { CLIPS, rowOf, clipTexture } from './human.js';
import { act } from './rozmowa.js';
import { Krazenie } from './scenki-krazy.js';
import { ubierz } from './scenki-wyglad.js';

const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), ease = (v) => v * v * (3 - 2 * v), KOLO = 0.125, LEAP = 0.9;
const c3 = (s) => new THREE.Color(s).toArray();
function rura(a, b, r, kolor, n = 10) { const A = new THREE.Vector3(...a), d = new THREE.Vector3(...b).sub(A), g = new THREE.CylinderGeometry(r, r, d.length(), n); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize())); const m = A.addScaledVector(d, 0.5); g.translate(m.x, m.y, m.z); return paint(g, ...kolor); }
// Rama: grube opony, wahacze, szeroki podest, dwie rury kolumny, wyświetlacz. Bez logo.
export function rama(goly = false, barwa = '#d4471f') { // goly: bez kierownicy i widelca, które w misji z wyścigiem się skręcają (misje/wyscig/kierownica.js)
  const czarny = c3('#17181b'), guma = c3('#0d0d0e'), akcent = c3(barwa), stal = c3('#6c7076'), l = [paint(box(0.62, 0.075, 0.23, -0.06, 0.15, 0), ...czarny), paint(box(0.56, 0.006, 0.2, -0.07, 0.19, 0), ...guma), paint(box(0.5, 0.02, 0.236, -0.06, 0.135, 0), ...akcent), paint(box(0.16, 0.02, 0.1, -0.46, 0.27, 0), ...czarny), paint(box(0.012, 0.03, 0.09, -0.545, 0.26, 0), ...c3('#b3130f'))];
  for (const z of [-0.075, 0.075]) l.push(rura([-0.3, 0.16, z], [-0.52, KOLO, z], 0.018, stal), ...(goly ? [] : [rura([0.42, 0.33, z * 0.9], [0.5, KOLO, z], 0.02, akcent)])); // wahacz i widelec
  l.push(rura([0.22, 0.17, 0], [0.43, 0.33, 0], 0.034, czarny)); if (!goly) l.push(rura([0.455, 0.3, 0], [0.375, 1.14, 0], 0.026, czarny), rura([0.375, 1.15, -0.3], [0.375, 1.15, 0.3], 0.014, czarny), rura([0.375, 1.15, 0.18], [0.375, 1.15, 0.31], 0.019, guma), rura([0.375, 1.15, -0.31], [0.375, 1.15, -0.18], 0.019, guma), paint(box(0.06, 0.035, 0.09, 0.4, 1.175, 0), ...czarny), paint(box(0.05, 0.06, 0.075, 0.475, 0.62, 0), ...c3('#f1efe4')));
  return mergeGeometries(l.map((g) => g.toNonIndexed()));
}
export function kolo() { const l = [paint(new THREE.TorusGeometry(KOLO - 0.042, 0.042, 12, 28), ...c3('#0d0d0e')), paint(cyl(0.062, 0.062, 0.07, 18, 0, 0, 0).rotateX(Math.PI / 2), ...c3('#5d6167'))]; for (let i = 0; i < 5; i++) l.push(paint(box(0.012, 0.05, 0.076, 0, 0.032, 0).rotateZ((i * 2 * Math.PI) / 5), ...c3('#17181b'))); return mergeGeometries(l.map((g) => g.toNonIndexed())); }
// Brokuł: wysoka czapa loków, szersza od głowy, nad krótko obciętymi bokami. Środek układu = środek czaszki (y = 1,635 m), +x = twarz; czoło siatki m20 kończy się na x ≈ 0,12, czubek na y ≈ 0,147.
export function brokul(kolor, ile = 120, detal = 2) { // ile, detal: uproszczona wersja dla tłumu (misja z wyścigiem)
  const l = [], C = new THREE.Color(kolor); let s = 11; const r = () => (s = (s * 16807) % 2147483647) / 2147483647, kula = (x, y, z, R, q, i) => { const g = new THREE.IcosahedronGeometry(R, detal), P = g.attributes.position; for (let k = 0; k < P.count; k++) { const a = P.getX(k) / R, b = P.getY(k) / R, c = P.getZ(k) / R, w = 1 + 0.13 * Math.sin(a * 5 + i) * Math.sin(b * 5 + i * 2) + 0.09 * Math.sin(c * 9 + a * 6 + i * 3); P.setXYZ(k, P.getX(k) * w, P.getY(k) * w, P.getZ(k) * w); } g.computeVertexNormals(); g.translate(x, y, z); l.push(paint(g, C.r * q, C.g * q, C.b * q)); };
  kula(0.012, 0.1, 0, 0.108, 0.55, 1); // ciemny środek, żeby między lokami nie było widać czaszki
  for (let i = 0; i < ile; i++) { const t = Math.sqrt((i + 0.5) / ile), a = i * 2.39996, up = Math.sqrt(1 - t * t * 0.86), g = 0.92 + r() * 0.16; kula(0.022 + Math.cos(a) * t * 0.146 * g, 0.045 + up * 0.165 * g, Math.sin(a) * t * 0.138 * g, (0.026 + r() * 0.014) * Math.sqrt(120 / ile) ** 0.8, 0.55 + 0.55 * up + r() * 0.4, i); }
  return mergeGeometries(l.map((g) => (g.index ? g.toNonIndexed() : g)));
}
export const siatka = (g, name) => { const m = new THREE.Mesh(g, propMaterial); m.castShadow = m.receiveShadow = true; m.name = name; return m; };

export class Hulajnoga {
  constructor(scene, s) {
    this.s = s; this.Z = new Zdarzenie(s.S); this.P = this.Z.P; const G = (this.group = new THREE.Group()); G.name = 'kukiriniarz'; G.userData.place = 'up'; this.kola = [-0.52, 0.5].map((x) => { const k = siatka(this.kg ??= kolo(), 'koło'); k.position.set(x, KOLO, 0); G.add(k); return k; }); G.add(siatka(rama(), 'hulajnoga')); G.rotation.order = 'YXZ';
    this.wlosy = siatka(brokul(s.S.osoby[0].opt.hair), 'brokuł'); this.wlosy.matrixAutoUpdate = false; scene.add(G, this.wlosy); G.visible = this.wlosy.visible = false; this.data = clipTexture().image.data; this.M = new THREE.Matrix4(); this.O = new THREE.Matrix4(); this.obrot = 0; this.goscie = s.osoby.map((a, i) => ({ id: -1, spot: true, host: a, live: true, gap: 0, x: 1e6, y: 0, z: 1e6, v: 0, ang: 0, r: i ? 0.34 : 0.5, go: false, straszy: i ? null : 'hulajnoga' })); this.b = torScenki(s.S); this.sim = null; this.reset();
  }
  // Zgłasza hulajnogę symulacji ruchu: gracz może w nią wjechać tak samo jak w każdą inną (rower-upadek.js).
  zglos(sim) { const ch = this.s.osoby[0], b = this.b; this.sim = sim; if (!sim) return; if (!sim.kolowe.includes(b)) sim.kolowe.push(b); b.kto.dress = ch; b.size = b.kto.tall = ch.tall; }
  reset() { this.Z.reset(); this.stan = null; }
  get faza() { return this.Z.faza; }
  set faza(f) { this.Z.faza = f; }
  get tf() { return this.Z.tf; }
  schowaj() { const b = this.b, S = this.sim; if (S) { koniec(S, b, true); S.kolowe = S.kolowe.filter((q) => q !== b); } naSiodelku(this.s.osoby[0], 0); b.x = b.z = 1e6; b.luz = this.lezal = false; for (const o of this.goscie) o.x = o.z = 1e6; this.group.visible = this.wlosy.visible = false; }
  // Macierz kości z tekstury ruchów, zmieszana jak w shaderze.
  kosc(a, kosc) { const I = clipTexture().image, D = I.data, W = (n) => ((n % I.height) * I.width + Math.floor(n / I.height) * ROW) * 4 /* nagrania i pozy leżących są w dalszych kolumnach */, H = THREE.DataUtils.fromHalfFloat, b = kosc * 12, o = new Array(12).fill(0); for (const [row, w] of [[a.rowA, 1 - a.mix], [a.rowB, a.mix]]) { if (w < 0.001) continue; const f = row - 0.5, i = Math.floor(f), k = f - i; for (const [n, e] of [[i, 1 - k], [i + 1, k]]) if (e > 0.001) for (let r = 0; r < 12; r++) o[r] += H(D[W(n) + b + r]) * w * e; } return this.M.set(o[0], o[1], o[2], o[3], o[4], o[5], o[6], o[7], o[8], o[9], o[10], o[11], 0, 0, 0, 1); }
  // Kto jest na drodze: wszyscy widoczni oprócz jadącego i wnuczki, oraz gracz.
  ludzie(pool, C, dt) {
    const S = this.s.S, c = Math.cos(S.ang), q = Math.sin(S.ang), out = [], add = (x, z, k, r, swoj, stoi) => { const X = x - S.x, Z = z - S.z, Q = X * c + Z * q, P = Z * c - X * q; if (Q < S.jazda.od - 4 || Q > S.jazda.do + 6 || Math.abs(P) > 7) return; const m = this.byli?.get(k), v = m && dt > 0 && !stoi ? [clamp((Q - m[0]) / dt, -2.5, 2.5), clamp((P - m[1]) / dt, -2.5, 2.5)] : [0, 0]; this.sa.set(k, [Q, P]); out.push({ q: Q, p: P, vq: v[0], vp: v[1], r, swoj }); };
    this.sa = new Map(); for (const a of pool.actors) if (a.live && !a.inside && Math.abs(a.y - S.y) < 1 && a !== this.s.osoby[0]) { const swoj = a === this.s.osoby[1] || a === this.s.osoby[2]; const K = a.p?.leap ?? a.dodge, skok = K?.stage === 'go' && K.d; add(skok ? K.x1 : a.x, skok ? K.z1 : a.z, a, swoj ? 0.6 : 0.85 + (a.p?.gap || 0) / 2, swoj, !!K && K.stage !== 'wait'); } /* kto odskakuje, ten zaraz stanie tam, gdzie ląduje */ if (C.y - S.y < 4) add(C.x, C.z, 'gracz', 1.15, false); this.byli = this.sa; return out;
  }
  // Raz na klatkę. `wolne` = lektor może zacząć rozmowę; zwraca numer aktu do gestów.
  graj(dt, t, C, pool, nr, wolne) {
    const s = this.s, S = s.S, [ch, dz, wn] = s.osoby, P = this.P, D = S.osoby[1], W = S.osoby[2], tall = dz.tall, L = this.ludzie(pool, C, dt); const d = Math.hypot(C.x - S.x, C.z - S.z), patrzy = d < 4 || ((S.x - C.x) * C.fx + (S.z - C.z) * C.fz) / d > 0.55;
    const b = this.b, lezy = !!b.upadek; if (this.lezal && !lezy) { poWywrotce(this.Z, b); naSiodelku(ch, dt); this.lean = 0; } this.lezal = lezy; if (lezy) P.v = P.dp = 0; // scenka czeka, aż chłopak znów wsiądzie
    if (!lezy && this.Z.krok(dt, L, d < 13 && d > 1.5 && patrzy && wolne && this.tf > 2)) this.stan = { t: -1 }; const dq = D.q - P.q;
    // Chłopak
    if (lezy) { this.lean = b.lean; this.obrot = -(b.roll * 0.113) / KOLO; ch.clip = 'idle'; pozaSiodelkiem(ch, b, 'scootStop', dt, t, this.sim.walkers.fright.at, stride); } else {
    [ch.x, ch.z] = naSwiat(S, P.q, P.p); ch.y = S.y; ch.ang = S.ang + Math.atan2(P.dp, Math.max(1.5, P.v)); this.lean = (this.lean ?? 0) + (-P.dp * 0.09 - (this.lean ?? 0)) * Math.min(1, dt * 5); ch.lean = this.lean; const stoi = P.v < 0.3 ? 1 : 0; ch.mix += clamp(stoi - ch.mix, -dt * 2.6, dt * 2.2); ch.rowA = rowOf('scoot', t / 3 + ch.shift); ch.rowB = rowOf('scootStop', t / 9 + ch.shift); ch.turn = ch.twist = ch.nod = 0; ch.clip = 'scoot'; this.obrot -= ((P.v - this.Z.cofa) * dt) / KOLO; Object.assign(b, { x: ch.x, y: S.y, z: ch.z, ang: ch.ang, v: P.v, lean: this.lean, roll: (-this.obrot * KOLO) / 0.113, s: P.q - S.jazda.od, off: P.p }); }
    const G = this.group; G.visible = true; G.position.set(b.x, S.y + b.up, b.z); G.rotation.set(b.lean, -b.ang, 0); for (const k of this.kola) k.rotation.z = this.obrot;
    this.wlosy.visible = true; this.O.makeRotationFromEuler(new THREE.Euler(ch.lean, -ch.ang, 0, 'YXZ')).scale(new THREE.Vector3(ch.tall, ch.tall, ch.tall)).setPosition(ch.x, ch.y, ch.z); this.wlosy.matrix.copy(this.O).multiply(this.kosc(ch, BONE.head)).multiply(new THREE.Matrix4().makeTranslation(0.0, 1.635, 0)); this.wlosy.matrixWorldNeedsUpdate = true;
    // Dziadek: odskok ma w klatkach drogę 0,9 m, więc miejsce postaci przeskakuje dopiero po wylądowaniu.
    const J = this.stan, K = CLIPS[D.skok], g = nr >= 0 ? (i) => gest(S, nr, i) : () => null; if (J) J.t = J.t < 0 ? (dq < 3.6 ? 0.001 : -(dq - 3.6) / Math.max(1, P.v)) : J.t + dt; /* odskok w chwili, gdy koło jest 3,6 m przed nim */ const skacze = J && J.t > 0 && J.t < K.dur, po = J && J.t >= K.dur, dl = LEAP * tall;
    if (!skacze) { const [x, z] = naSwiat(S, D.q, D.p + (po ? dl : 0)); dz.x = x; dz.z = z; }
    if (skacze) { if (J.from === undefined) { J.from = dz.mix > 0.5 ? dz.rowB : dz.rowA; dz.ang = S.ang; } dz.rowA = J.from; dz.rowB = K.row + 0.5 + clamp(J.t / K.dur) * K.n; dz.mix = clamp(J.t / 0.08); dz.turn = dz.twist = dz.nod = 0; dz.brow = 1; dz.clip = 'listen'; dz.play = null; }
    else if (po && J.t < K.dur + 0.28) { dz.rowA = K.row + 0.5 + K.n + (K.low || 0); dz.rowB = rowOf('listen', t / CLIPS.listen.dur + dz.shift); dz.mix = ease((J.t - K.dur) / 0.28); dz.clip = 'listen'; dz.play = null; }
    else this.stoi(dz, wn, ch, g(1), S.ang + (po ? 0.95 : D.kat), dt, t, !!J && J.t > 0 && J.t < 4);
    // Wnuczka łapie go w chwili lądowania i chwilę trzyma.
    const h = J ? J.t - K.dur * 0.35 : -1, trzyma = h > 0 && h < 2.6; if (trzyma) { if (wn.clip !== 'lapie') { wn.z0 = wn.mix > 0.5 ? wn.rowB : wn.rowA; wn.clip = 'lapie'; wn.play = null; } const u = clamp(Math.min(h / 0.3, 1)); wn.rowA = wn.z0; wn.rowB = rowOf('lapie', t / CLIPS.lapie.dur); wn.mix = ease(u); wn.ang += wrap(Math.atan2(dz.z - wn.z, dz.x - wn.x) - wn.ang) * Math.min(1, dt * 9); if (po || !skacze) gaze(wn, 0, 0.1, dt, 0.1); wn.brow = 1; }
    else this.stoi(wn, dz, ch, g(2), h > 0 ? Math.atan2(dz.z - wn.z, dz.x - wn.x) : S.ang + W.kat, dt, t, !!J && h < 4 && h > 0);
    if (this.faza === 'okrzyk' && J.t > K.dur) this.faza = 'po'; for (const [i, a] of s.osoby.entries()) { const o = this.goscie[i]; o.x = a.x; o.y = a.y; o.z = a.z; o.ang = a.ang; o.v = i ? 0 : P.v; if (!i && lezy) o.x = o.z = 1e6; /* leżącego zgłasza rower-upadek.js */ if (!i) o.straszy = !lezy && this.Z.straszy ? 'hulajnoga' : null; /* przed okrzykiem jedzie jak każdy: kto by odskoczył wcześniej, stanąłby mu na drodze */ }
  }
  // Stanie i rozmowa jak w innych scenach, z gestami z danych; `gapi` = patrzy za hulajnogą.
  stoi(a, b, ch, g, kat, dt, t, gapi) {
    const ruch = g?.[3] ?? null, T = [a.turn, a.nod, a.twist]; if (ruch !== a.g) { a.g0 = CLIPS[a.clip] ? a.clip : 'listen'; a.g = ruch; a.gk = 0; }
    if (ruch) { a.gk = Math.min(1, a.gk + dt * 3); const row = (c) => rowOf(c, t / CLIPS[c].dur + a.shift); a.rowA = row(a.g0); a.rowB = row(ruch); a.mix = ease(a.gk); a.clip = ruch; a.play = null; } else act(a, dt, t, [a, b], { rest: 'listen', still: true });
    const za = gapi || g?.[4] === 'jazda' ? ch : b; [a.turn, a.nod, a.twist] = T; a.ang += clamp(wrap(kat - a.ang), -2.6 * dt, 2.6 * dt); gaze(a, -clamp(wrap(Math.atan2(za.z - a.z, za.x - a.x) - a.ang), -1.3, 1.3), 0.03, dt * 1.5, 0.35);
  }
}

// Ten sam chłopak w zwykłym ruchu: postać i pozycję daje `Riders` (crew.js), tu dochodzi fryzura, duża hulajnoga i okrzyk. Widać go najwyżej w jednym miejscu: gdy stoi scenka 204, znika z ulic.
// Podgląd: ?scenka=brokul stawia go na drodze rowerowej najbliżej gracza i skraca przerwy między okrzykami.
export class WMiescie {
  constructor(scene, sim, a, osoba, podglad) {
    this.sim = sim; this.a = a; this.b = a.b; this.podglad = podglad; this.K = new Krazenie(sim, this.b); this.K.wlacz(); this.data = clipTexture().image.data; this.M = new THREE.Matrix4(); this.O = new THREE.Matrix4(); this.E = new THREE.Euler(); this.V = new THREE.Vector3(); this.T = new THREE.Matrix4().makeTranslation(0, 1.635, 0);
    const G = (this.group = new THREE.Group()); G.name = 'kukiriniarz w mieście'; G.userData.place = 'up'; G.rotation.order = 'YXZ'; const kg = kolo(); this.kola = [-0.52, 0.5].map((x) => { const k = siatka(kg, 'koło'); k.position.set(x, KOLO, 0); G.add(k); return k; }); G.add(siatka(rama(), 'hulajnoga'));
    this.wlosy = siatka(brokul(osoba.opt.hair), 'brokuł'); this.wlosy.matrixAutoUpdate = false; scene.add(G, this.wlosy); this.osoba = osoba; if (podglad) { this.K.cd = 4; this.postaw = true; }
  }
  // Na drogę rowerową blisko gracza, najlepiej taką, przy której ktoś chodzi.
  blisko(C) { const q = {}, b = this.b; let best = null, top = 1e9; for (const e of this.sim.lanes) if (e.length > 25) for (let u = 4; u < e.length - 18; u += 6) { e.point(u, e.off, q); const d = Math.abs(Math.hypot(q.x - C.x, q.z - C.z) - 22); if (d < top) { top = d; best = [e, u]; } } if (!best || top > 60) return; const [e, u] = best; e.point(u, e.off, q); Object.assign(b, { edge: e, s: u, x: q.x, z: q.z, ang: q.ang, v: 3, off: e.off, next: this.sim.nextLane(e), stuck: 0, onRoad: false }); }
  schowaj() { Object.assign(this.b, { edge: null, x: 1e6, z: 1e6, v: 0, onRoad: false }); }
  klatka(dt, C, pool, lektor, scenka) {
    const b = this.b, a = this.a, K = this.K; ubierz(pool, a, this.osoba); b.size = a.tall;
    const widac = b.x < 9e5 && this.sim.seen(b.x, b.z); if (scenka) { if (b.edge && !widac && !b.upadek) this.schowaj(); } else if (!b.edge) this.sim.putBike(b); if (this.postaw && C.ready && !scenka) { this.postaw = false; this.blisko(C); }
    if (dt > 0 && K.krok(Math.min(dt, 0.1), this.sim.walkers.people, C)) { if (lektor && Math.hypot(b.x - C.x, b.z - C.z) < 30) { if (lektor.calm > 0) lektor.calm = 0; const zyje = () => b.x < 9e5, usta = (r) => ({ x: a.x, y: 1.6 * a.tall, z: a.z, ...r }); lektor.add({ key: 'kukirin', ch: 'okrzyk', shout: a, pri: 7, ids: ['rozmowa.204.01'], until: lektor.t + 0.5, slack: 0.8, person: true, mouth: true, mood: () => 'krzyk', head: () => (zyje() ? usta({ y: 1.7 * a.tall, top: 1.7 * a.tall + 0.3 }) : null), src: () => (zyje() ? usta({ reach: 28 }) : null) }); } if (this.podglad) K.cd = 0; }
    if (this.podglad && !widac && b.edge && !b.upadek && Math.hypot(b.x - C.x, b.z - C.z) > 60) this.postaw = true; /* w podglądzie wraca, gdy odjedzie */
    if (this.podglad && K.stan === 'jedzie' && K.cd > 9) K.cd = 9; const on = b.x < 9e5 && Math.hypot(b.x - C.x, b.z - C.z) < 260; this.group.visible = this.wlosy.visible = on; if (!on) return; if (lektor?.load && !this.wczytane && Math.hypot(b.x - C.x, b.z - C.z) < 60) { this.wczytane = true; lektor.load('rozmowa.204.01'); }
    const G = this.group; G.position.set(b.x, b.up, b.z); G.rotation.set(b.lean || 0, -b.ang, 0); this.kola[0].rotation.z = this.kola[1].rotation.z = -(b.roll * 0.113) / KOLO;
    this.O.makeRotationFromEuler(this.E.set(a.lean || 0, -a.ang, 0, 'YXZ')).scale(this.V.set(a.tall, a.tall, a.tall)).setPosition(a.x, a.y, a.z); /* po wywrotce fryzura jest przy głowie, a nie przy hulajnodze */ this.wlosy.matrix.copy(this.O).multiply(Hulajnoga.prototype.kosc.call(this, a, BONE.head)).multiply(this.T); this.wlosy.matrixWorldNeedsUpdate = true;
  }
}
