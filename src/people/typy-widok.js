// Scenki „typów z miasta” (plan: typy.js): biegacz nagrywa strój pod kawiarnią i robi rundkę 20 m, freelancer pracuje na laptopie i przenosi się do następnego stolika.
// ?typ=biegacz albo ?typ=freelancer wypisuje w konsoli adresy miejsc.
import * as THREE from 'three';
import { CLIPS, rowOf } from './human.js';
import { jest } from './nagrania.js';
import { stride, gaze } from './crowd.js';
import { person } from './wardrobe.js';
import { SLOT } from './rzeczy-siatka.js';
import { laptopNaStole, puszka } from './rzeczy.js';
import { made, ruchomy } from '../world/przedmioty.js';

const NEAR = 175, FAR = 215, /* dalej niż 160 m z widac(): kto idzie prosto na scenkę, zastaje ją na miejscu */ STOLIK = 8, BLAT = 0.755, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), ease = (k) => k * k * (3 - 2 * k), wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const LAPTOP_X = 0.37, PUSZKA = [0.50, 0.215]; // od bioder siedzącego: przednia krawędź laptopa i puszka (x, z); te same liczby ma scripts/ruch-sceny.mjs
// `przed` to poprzedni ruch (`old` należy do odskok.js i znaczy „starszy”); `wlasny`: startle() nie zmienia ruchu ani prędkości, dopóki osoba nie odskakuje.
const CHOD = { biegacz: 'nJog2', freelancer: 'pLapW', ziomek: 'pSqz' };
const AKTOR = (seed) => ({ live: false, wlasny: true, x: 0, y: 0, z: 0, ang: 0, f: 0, shift: seed * 7, speed: 0, pace: 1.3, gait: 2, mix: 0, rowA: 1, rowB: 1, px: 0, pz: 0, rest: 'idle', clip: 'walkM', turn: 0, nod: 0, twist: 0, eye: 0, eyeY: 0, until: 0, talk: null, play: null, dodge: null, open: 0, smile: 0, brow: 0, bok: 0, v: 0, k: 1, przed: null });
const BEZ = ['backpack', 'tote', 'cross', 'phone', 'cup', 'ice'];
// Rodzina: [w bok od środka, w przód, ruch, wiek, kobieta]. Rodzic prowadzi dziecko za prawą rękę, jak pary w crowd.js.
const RODZINA = [[-0.83, 0.1, 'hands', 0.38, true], [-0.37, 0.1, 'kid', 0.1, true], [0.37, -0.15, 'hands', 0.42, false], [0.83, -0.15, 'kid', 0.12, false]], LUK = 0.95;
export class Typy {
  constructor(scene, idlers, plan) {
    this.pool = idlers.pool; const mat = ruchomy('rzeczy'), siatka = (g, name) => { const m = new THREE.InstancedMesh(g, mat, STOLIK); m.count = 0; m.visible = false; m.frustumCulled = false; m.castShadow = m.receiveShadow = true; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.name = `typy ${name}`; m.userData.place = 'both'; scene.add(m); return m; };
    this.laptop = siatka(made('plastik', laptopNaStole()), 'laptop'); this.puszka = siatka(made('lakier', puszka()), 'puszka'); this.o = new THREE.Object3D();
    this.lista = plan.map((P) => ({ P, a: null, live: false })); this.pool.hooks.push((dt, t, C) => this.klatka(dt, t, C)); const q = new URLSearchParams(globalThis.location?.search ?? '').get('typ'); if (q) for (const P of plan) if (P.co === q) console.info(`typ ${q}: ?x=${P.x.toFixed(1)}&z=${P.z.toFixed(1)}`);
  }
  widac(s, C) { const dx = s.x - C.x, dz = s.z - C.z, d = Math.hypot(dx, dz); return d < 12 || (d < 160 && (dx * C.fx + dz * C.fz) / d > 0.3); }
  gotowe(P) { if (P.co === 'rodzina') return true; return (P.co === 'ziomek' ? ['pSqz', 'pPeek'] : P.co === 'biegacz' ? ['nJog2', 'pFit', 'pSelfS'] : ['pTab', 'pTabThink', 'pTabSip', 'pLapW', 'pLapS']).every(jest); }
  postaw(s) {
    const P = s.P; if (P.co === 'rodzina') return this.rodzinaStart(s); if (P.co === 'ziomek') return this.ziomekStart(s); if (!s.a) { const who = person(P.seed, { typ: P.typ, woman: false, age: 0.26 + 0.2 * P.seed, without: ['backpack', 'tote', 'cross', 'phone', 'cup'] }); if (P.co === 'freelancer') who.tall = 1; /* blat ma stałą wysokość, a dłonie leżą na klawiaturze */ s.a = this.pool.add(AKTOR(P.seed)); this.pool.dress(s.a, who); }
    const a = s.a; Object.assign(a, { live: true, y: P.y, v: 0, bok: 0, speed: 0, gait: 2, k: 1, przed: null }); s.live = true; s.krok = 0; s.t = 0; s.ep = null; s.lyk = 9; s.naStole = s.wDloni = false;
    if (P.co === 'biegacz') { [a.x, a.z] = P.od; a.ang = P.ang; a.rest = 'pFit'; a.clip = 'nJog2'; a.pace = 2.8; this.pool.trzyma(a, SLOT.phone, true); } else { this.siedzi(s, 0); a.rest = 'pTab'; s.czas = 25 + 30 * P.seed; }
    a.px = a.x; a.pz = a.z;
  }
  siedzi(s, i) { const q = s.P.krzesla[i], a = s.a; a.x = a.px = q.x; a.z = a.pz = q.z; a.ang = q.ang; a.y = s.P.y + 0.015; s.stan = 'praca'; s.stol = i; s.t = 0; this.pool.trzyma(a, SLOT.lapclosed, false); }
  klatka(dt, t, C) {
    // Po wczytaniu nagrań i po przeskoku w inne miejsce scenki stają od razu, także w kadrze; potem tylko poza nim.
    if (C.ready) { if (this.cx === undefined || Math.hypot(C.x - this.cx, C.z - this.cz) > 40) this.byl = false; this.cx = C.x; this.cz = C.z; }
    let n = 0, brak = 0; for (const s of this.lista) {
      const d = Math.hypot(s.P.x - C.x, s.P.z - C.z) + Math.abs(s.P.y - C.y) * 0.5; if (!s.live) { if (d < NEAR && C.ready && this.gotowe(s.P) && (!this.byl || !this.widac(s.P, C))) this.postaw(s); else { if (d < NEAR) brak++; continue; } } else if (d > FAR && !this.widac(s.a, C)) { s.live = s.a.live = false; for (const a of s.osoby ?? []) a.live = false; continue; }
      if (s.P.co === 'freelancer') s.a.dodge = s.stan === 'idzie' ? s.a.dodge ?? null : undefined; // z krzesła nie odskakuje
      if (!(s.osoby ?? [s.a]).some((a) => a.dodge && a.dodge.stage !== 'wait')) { if (s.skakal) this.wrocil(s); for (const a of s.osoby ?? [s.a]) if (!CLIPS[a.clip]?.stride) a.clip = a.chod ?? CHOD[s.P.co]; /* odskok podstawia ruch bez kroku */ if (s.P.co === 'rodzina') this.rodzina(s, dt, t, C); else if (s.P.co === 'ziomek') this.ziomek(s, dt, t); else if (s.P.co === 'biegacz') this.biegacz(s, dt, t); else this.freelancer(s, dt, t); } else s.skakal = true;
      if (s.naStole && n < STOLIK) n = this.poloz(s, n);
    }
    if (C.ready && !brak) this.byl = true; for (const m of [this.laptop, this.puszka]) { m.count = n; m.visible = n > 0; if (n) m.instanceMatrix.needsUpdate = true; }
  }
  // Po odskoku krok liczy się od nowego miejsca.
  wrocil(s) { s.skakal = false; for (const a of s.osoby ?? [s.a]) { a.px = a.x; a.pz = a.z; a.v = 0; } }
  // Laptop i puszka stoją na blacie. Puszka podniesiona do picia jest w dłoni, więc wtedy znika ze stolika.
  poloz(s, n) { const q = s.P.krzesla[s.stol], c = Math.cos(q.ang), z = Math.sin(q.ang), o = this.o, put = (m, u, v, skala) => { o.position.set(q.x + c * u - z * v, s.P.y + BLAT, q.z + z * u + c * v); o.rotation.set(0, -q.ang, 0); o.scale.setScalar(skala); o.updateMatrix(); m.setMatrixAt(n, o.matrix); }; put(this.laptop, LAPTOP_X, 0, 1); put(this.puszka, ...PUSZKA, s.wDloni ? 1e-4 : 1); return n + 1; }
  // Pętla w miejscu z płynną zmianą ruchu. Nowy ruch czeka, aż skończy się poprzednie przejście, inaczej dłonie przeskakują.
  petla(a, clip, dt, t) { if (a.rest !== clip && a.k >= 1) { a.przed = a.rest; a.rest = clip; a.k = 0; } a.k = Math.min(1, a.k + dt * 2.2); const row = (c) => rowOf(c, t / CLIPS[c].dur + a.shift); a.rowA = row(a.przed ?? a.rest); a.rowB = row(a.rest); a.mix = ease(a.k); }
  // Idzie albo biegnie do punktu, a kogoś na drodze mija bokiem (`bok`: w lewo lub w prawo od linii). Zwraca true na miejscu.
  idz(a, [x, z], dt, v, stop = true) {
    const dx = x - a.x, dz = z - a.z, d = Math.hypot(dx, dz), D = 1.2 + v, ux = dx / (d || 1), uz = dz / (d || 1); let bok = 0, hamuj = 1;
    for (const b of this.pool.actors) { if (b === a || !b.live || Math.abs(b.y - a.y) > 1) continue; const px = b.x - a.x, pz = b.z - a.z, u = px * ux + pz * uz, w = pz * ux - px * uz; if (u < 0.1 || u > D || u > d + 0.3 || Math.abs(w) > 0.75) continue; const k = 1 - u / D; bok += (w > 0 ? -1 : 1) * (0.8 - Math.abs(w)) * (0.4 + k); if (u < 0.75 && Math.abs(w) < 0.4) hamuj = Math.min(hamuj, clamp((u - 0.45) / 0.3)); }
    a.bok += clamp(clamp(bok, -1, 1) - a.bok, -dt * 2.5, dt * 2.5); const goal = Math.atan2(uz + ux * a.bok, ux - uz * a.bok), off = d < 0.25 && stop ? 0 : wrap(goal - a.ang); a.ang += clamp(off, -dt * 4, dt * 4); const chce = (Math.abs(off) < 0.8 ? (stop ? Math.min(v, 0.25 + d * 1.6) : v) : 0) * hamuj; a.v += clamp(chce - a.v, -dt * 5, dt * (v > 2 ? 3 : 1.8));
    const m = Math.min(d, a.v * dt), blisko = d < 0.6; a.x += (blisko ? ux : Math.cos(a.ang)) * m; a.z += (blisko ? uz : Math.sin(a.ang)) * m; stride(a, dt); gaze(a, 0, 0.04, dt, 0.15); return d < (stop ? 0.05 : 0.5);
  }
  // Obrót w miejscu drobnymi krokami; `gait` schodzi stopniowo, bo skok do chodu w stride() szarpał rękami.
  obroc(a, ang, dt) { const off = wrap(ang - a.ang); a.swing = 0; a.ang += clamp(off, -dt * 2.6, dt * 2.6); if (Math.abs(off) > 0.25) { if (a.gait > 1.45 - dt * 4) a.gait = Math.max(1.45 - dt * 4, a.gait - dt * 7); a.f += dt * 0.55; } return Math.abs(off) < 0.03; }
  // Rozgrzewa się, nagrywa strój, biegnie 20 m, łapie oddech z dłońmi na kolanach, wraca, nagrywa siebie i ogląda nagranie w telefonie. Rozgrzewka za każdym razem jest inna.
  biegacz(s, dt, t) {
    const a = s.a, P = s.P, fit = 16 + 6 * P.seed, dalej = () => { s.krok = (s.krok + 1) % 7; s.t = 0; if (s.krok === 6) s.rozg = ((s.rozg ?? Math.floor(P.seed * 3)) + 1) % 3; }, rozg = ['rRozgrzewka', 'rRozgrzewka2', 'rRozgrzewka3'].filter(jest)[s.rozg ?? 0] ?? 'pFit', zadyszka = jest('rZadyszka') ? 'rZadyszka' : 'hip'; /* do czasu wczytania dodatków dawne ruchy */ s.t += dt;
    if (s.krok === 1 || s.krok === 3) { if (this.idz(a, s.krok === 1 ? P.do : P.od, dt, 2.75)) dalej(); return; }
    a.v = 0; const tam = Math.atan2(P.do[1] - P.od[1], P.do[0] - P.od[0]), ang = s.krok === 2 ? tam + Math.PI : s.krok === 0 && s.t > fit - 1.4 ? tam : P.ang, prosto = this.obroc(a, ang, dt); stride(a, dt); const clip = ['pFit', '', zadyszka, '', 'pSelfS', 'phone', rozg][s.krok]; if (a.gait >= 1.95 || a.k < 1) this.petla(a, clip, dt, t); gaze(a, 0, 0, dt, 0.2);
    if (prosto && s.t > [fit, 0, 4.1, 0, 9, 14 + 8 * P.seed, CLIPS[rozg].dur][s.krok]) dalej();
  }
  // Rodzina czworga chodzi tam i z powrotem całą szerokością, a stojących i idących mija dużym łukiem. Układ osób jest stały względem trasy, więc przy zawracaniu każdy obraca się w miejscu.
  rodzinaStart(s) {
    const P = s.P; if (!s.osoby) { s.osoby = RODZINA.map(([, , clip, age, woman], i) => { const a = this.pool.add(AKTOR((P.seed + i * 0.37) % 1)); this.pool.dress(a, person((P.seed + i * 0.377) % 1, { typ: 7, kto: i, age, woman, with: i === 2 ? ['sun'] : [], without: BEZ })); a.chod = clip; return a; }); s.a = s.osoby[0]; }
    Object.assign(s, { live: true, s: 0, w: 0, vw: 0, v: 0, zwrot: 1, stoi: 3, cel: 0 }); for (const [i, a] of s.osoby.entries()) { const [x, z] = this.miejsce(s, i); Object.assign(a, { live: true, y: P.y, x, z, px: x, pz: z, ang: P.ang, gait: 2, speed: 0, clip: a.chod, rest: 'idle', pace: 1 }); }
  }
  miejsce(s, i) { const [w, u] = RODZINA[i], c = Math.cos(s.P.ang), z = Math.sin(s.P.ang), a = s.s + u, b = s.w + w; return [s.P.od[0] + c * a - z * b, s.P.od[1] + z * a + c * b]; }
  rodzina(s, dt, t, C) {
    const P = s.P, c = Math.cos(P.ang), z = Math.sin(P.ang), L = Math.hypot(P.do[0] - P.od[0], P.do[1] - P.od[1]), d = s.zwrot; let przod = 99, bok = 0, chce = 0;
    const patrz = (x, q) => { const dx = x - P.od[0], dz = q - P.od[1], u = (dx * c + dz * z - s.s) * d, w = -dx * z + dz * c; if (u < -0.6 || u > 7 || Math.abs(w) > 2.6) return; if (u < przod) { przod = u; bok = w; } };
    for (const b of this.pool.actors) if (b.live && Math.abs(b.y - P.y) < 1 && !s.osoby.includes(b)) patrz(b.x, b.z); if (Math.abs(C.y - P.y) < 3) patrz(C.x, C.z);
    if (przod < 99) { if (!s.cel || Math.abs(bok - s.cel) < 1.2) s.cel = bok > s.w ? -LUK : LUK; } else s.cel = 0; const luz = Math.abs(bok - s.w) - 1.15; if (przod < 1.6 && luz < 0) chce = clamp((przod - 0.7) / 0.9); else chce = 1;
    const koniec = d > 0 ? L - s.s : s.s; if (s.stoi > 0) { s.stoi -= dt; chce = 0; if (s.stoi <= 0) s.start = 0; } else chce *= Math.min(0.98, 0.1 + koniec * 0.8); if (koniec < 0.03 && !(s.stoi > 0)) { s.zwrot = -d; s.stoi = 7 + 6 * Math.random(); s.v = 0; }
    s.v += clamp(chce - s.v, -dt * 1.6, dt * 0.9); const zw = clamp((s.cel - s.w) * 0.9, -0.42, 0.42) * clamp(s.v); s.vw += clamp(zw - s.vw, -dt * 0.7, dt * 0.7); s.s += d * s.v * dt; s.w += s.vw * dt;
    for (const [i, a] of s.osoby.entries()) {
      const [x, q] = this.miejsce(s, i), idzie = s.v > 0.12, ang = P.ang + (s.zwrot < 0 ? Math.PI : 0) + (idzie ? Math.atan2(s.vw * s.zwrot, s.v) : 0); if (idzie) { a.ang += clamp(wrap(ang - a.ang), -dt * 2, dt * 2); a.swing = 0; } else if (s.stoi < 3.2 - i * 0.25) this.obroc(a, ang, dt); const rodzic = i === 0 || i === 2; if (a.gait >= 1.95) a.clip = d > 0 ? a.chod : i === 0 ? 'walkW' : 'walkM'; /* z powrotem bez trzymania się za ręce, bo dziecko jest po drugiej stronie */ a.x = x; a.z = q; stride(a, dt);
      gaze(a, idzie ? 0 : (rodzic ? 0.35 : -0.35) * Math.sin(t * 0.5 + i), rodzic ? 0.05 : -0.05, dt, 0.2);
    }
  }
  // „Chodźmy bliżej”: przeciska się przez słuchaczy bokiem z przepraszającym gestem, staje za bardzo wysokim i próbuje coś zobaczyć, w końcu wraca.
  ziomekStart(s) {
    const P = s.P, W = P.wysoki; if (!s.osoby) { const a = this.pool.add(AKTOR(P.seed)), w = this.pool.add(AKTOR(0.77)), wysoki = person(0.77, { typ: 9, kto: 'wysoki', age: 0.36, woman: false, without: [...BEZ, 'hat'] }); wysoki.miara = [1.125, 1.125]; /* 198 cm */ this.pool.dress(a, person(P.seed, { typ: 9, age: 0.34, woman: false, style: 'bald', without: [...BEZ, 'cap', 'hat'] })); this.pool.dress(w, wysoki); s.osoby = [a, w]; s.a = a; }
    const [a, w] = s.osoby; Object.assign(w, { live: true, x: W.x, z: W.z, px: W.x, pz: W.z, y: P.y, ang: P.ang, rest: 'crossed', clip: 'walkM', k: 1, przed: null }); [a.x, a.z] = P.droga[0]; Object.assign(a, { live: true, px: a.x, pz: a.z, y: P.y, ang: Math.atan2(P.droga[1][1] - a.z, P.droga[1][0] - a.x), rest: 'idle', clip: 'pSqz', pace: 1, gait: 2, speed: 0, v: 0, bok: 0, k: 1, przed: null }); Object.assign(s, { live: true, krok: 0, t: 0, trasa: P.droga.slice(1) });
  }
  ziomek(s, dt, t) {
    const [a, w] = s.osoby, P = s.P; s.t += dt; this.petla(w, Math.sin(t * 0.09) > 0.4 ? 'hip' : 'crossed', dt, t); gaze(w, 0.25 * Math.sin(t * 0.31), 0.05, dt, 0.15);
    if (s.krok === 1 || s.krok === 3) { const ost = s.trasa.length === 1; if (this.idz(a, s.trasa[0], dt, 0.62, ost)) s.trasa.shift(); if (!s.trasa.length) { s.krok = (s.krok + 1) % 4; s.t = 0; a.v = 0; } return; }
    const ang = s.krok === 2 ? P.ang : Math.atan2(P.droga[1][1] - P.droga[0][1], P.droga[1][0] - P.droga[0][0]), prosto = this.obroc(a, ang, dt); stride(a, dt); if (a.gait >= 1.95 || a.k < 1) this.petla(a, s.krok === 2 ? (s.t > 34 ? 'hip' : 'pPeek') : 'idle', dt, t); gaze(a, 0, 0, dt, 0.2);
    if (prosto && a.k >= 1 && s.t > (s.krok === 2 ? 42 : 6)) { s.krok++; s.t = 0; s.trasa = s.krok === 1 ? P.droga.slice(1) : [...P.droga].reverse().slice(1); }
  }
  // Praca przy stoliku → zamyka laptopa, wstaje bokiem, przechodzi z nim pod pachą, siada przy drugim. `u` w siadaniu: 0 stoi, 1 siedzi.
  freelancer(s, dt, t) {
    const a = s.a, P = s.P, S = CLIPS.sitDown, q = P.krzesla[s.stol]; s.t += dt; s.wDloni = false;
    if (s.stan === 'praca') {
      s.naStole = true; a.x = q.x; a.z = q.z; a.ang = q.ang; if (!s.ep && s.t > s.lyk && a.k >= 1) s.ep = { t: 0 }; // łyk matchy co kilkanaście sekund
      if (s.ep) { const E = CLIPS.pTabSip; s.ep.t += dt / E.dur; const u = s.ep.t, w = Math.min(ease(clamp((u * E.dur) / 0.4)), ease(clamp(((1 - u) * E.dur) / 0.4))); a.rowA = rowOf(a.rest, t / CLIPS[a.rest].dur + a.shift); a.rowB = E.row + 0.5 + clamp(u) * E.n; a.mix = w; s.wDloni = u > 0.24 && u < 0.78; if (u >= 1) { s.ep = null; s.lyk = s.t + 12 + 14 * Math.random(); } }
      else { this.petla(a, s.t < s.czas && Math.sin(t * 0.13 + a.shift) > 0.75 ? 'pTabThink' : 'pTab', dt, t); if (s.t > s.czas && a.k >= 1 && a.rest === 'pTab') { s.stan = 'wstaje'; s.t = 0; } }
      a.clip = s.wDloni ? 'pTabSip' : 'pLapW'; /* układ palców, palce.js */ this.pool.trzyma(a, SLOT.can, s.wDloni); gaze(a, 0, 0, dt, 0.2); return;
    }
    if (s.stan === 'wstaje' || s.stan === 'siada') { // najpierw obrót na krześle, potem wstawanie; siadanie odwrotnie
      const D = S.dur * 1.2, T = 1 + D, w = s.stan === 'wstaje', u = clamp(w ? 1 - s.t / T : s.t / T), k = clamp((u * T) / D), r = ease(clamp(u * T - D)); a.ang = q.bok + wrap(q.ang - q.bok) * r; s.naStole = w ? s.t < 0.35 : u > 0.9; this.pool.trzyma(a, SLOT.lapclosed, !s.naStole);
      // Ruch sitDown ma biodra SIAD za miejscem stania, więc postać stoi tam, skąd siada; po obrocie liczy się już samo krzesło.
      if (r > 0) { a.x = q.x; a.z = q.z; a.rowA = rowOf('sit', 0); a.rowB = rowOf('pTab', t / CLIPS.pTab.dur + a.shift); a.mix = r; } else { a.x = q.stoi[0]; a.z = q.stoi[1]; a.rowA = S.row + 0.5 + k * S.n; a.rowB = rowOf('pLapS', t / CLIPS.pLapS.dur + a.shift); a.mix = 1 - ease(clamp(k * 5)); }
      a.y = P.y + 0.015 * k; gaze(a, 0, 0.1, dt, 0.2); if (s.t >= T) { if (w) { Object.assign(a, { px: a.x, pz: a.z, v: 0, speed: 0, gait: 2, rest: 'pLapS', clip: 'pLapW', pace: 1.2, y: P.y }); s.trasa = [...(s.stol ? [...P.droga].reverse() : P.droga), P.krzesla[1 - s.stol].stoi]; s.stan = 'idzie'; } else { this.siedzi(s, s.stol); a.rest = 'pTab'; a.przed = null; a.k = 1; s.lyk = 9; s.czas = 40 + 45 * Math.random(); } s.t = 0; } return;
    }
    s.naStole = false; const cel = s.trasa[0], ost = s.trasa.length === 1; if (cel) { if (this.idz(a, cel, dt, ost ? 0.7 : 1.15, ost)) s.trasa.shift(); return; }
    a.v = 0; const ok = this.obroc(a, P.krzesla[1 - s.stol].bok, dt); stride(a, dt); if (ok && a.gait >= 1.95) { s.stol = 1 - s.stol; s.stan = 'siada'; s.t = 0; }
  }
}
