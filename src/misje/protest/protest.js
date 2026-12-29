// Misja poboczna „Protest o nic”: Leszek ma zgodę, megafon i transparent, ale nie ma powodu. Oskar wymyśla hasło, prowadzi pochód prawdziwych przechodniów przez Marszałkowską pod Pałac i godzi żądania, aż z protestu zostaje nic.
// Zasady haseł i zapału: hasla.js, kolumna ludzi: pochod.js, rzeczy: transparenty.js, teksty: kwestie.js, miejsca: miejsce.js, wskaźniki: ../../ui/misja-protest.js. Opis: docs/misje.md.
import * as THREE from 'three';
import { B, nameOf } from '../../player/gamepad.js';
import { portfel, zl } from '../../gracz/portfel.js';
import { CLIPS } from '../../people/human.js';
import { DEFS, palm } from '../../people/clips.js';
import { gracz } from '../../people/miasto.js';
import { STALI } from '../../people/obsada.js';
import { NEAR, project } from '../../ui/dymki.js';
import { EkranProtestu } from '../../ui/misja-protest.js';
import { compile } from '../../world/shaders.js';
import { wczytajZestaw } from '../../world/modele.js';
import { Postac } from '../postac.js';
import { Scena, clamp, czasKwestii } from '../scena.js';
import { ILE, OGOLNIK, Protest, RYTM, TEMATY, haslo, mruczy } from './hasla.js';
import { Pochod } from './pochod.js';
import { KONTRA, LESZEK, PALAC, ROZMOWA, TRASA, startProtestu } from './miejsce.js';
import { Transparenty } from './transparenty.js';
import { PALCE, W_DLONI, rezyser } from '../statysta/pozy.js';
import * as K from './kwestie.js';

const { cos, sin, hypot, atan2, min, max, exp, abs, PI } = Math, los = (l) => l[Math.floor(Math.random() * l.length)], wrap = (a) => atan2(sin(a), cos(a)), WCZYTAJ = 65, WIDAC = 90, WOLA_CO = 12, TEMPO = 2.2, PYTANIE = 34, WERBUJE = 13, KRAWEZNIK = 329, NAGRODA = 150; // KRAWEZNIK: x, za który bez 12 osób się nie wchodzi
const KTO = { leszek: LESZEK, jolanta: KONTRA, urzednik: PALAC };
// Przechodzień z tłumu jako rozmówca: scena zna tylko oczy, a ciałem dalej rządzi miasto.
class Rozmowca { constructor(p, a) { this.p = p; this.a = a; this.co = 'sit'; this.mowi = 0; this.wzrok = null; this.nastroj = null; } get x() { return this.p.x; } get z() { return this.p.z; } robi() {} oczy() { const a = this.a, c = cos(this.p.ang), s = sin(this.p.ang), t = a?.tall ?? 1; return [(a?.x ?? this.p.x) + c * 0.1, (this.p.y || 0) + 1.62 * t, (a?.z ?? this.p.z) + s * 0.1]; } }

export class ProtestONic extends Scena {
  // g jak w Scena, do tego ruch() → widok ruchu ulicznego (tłum) i karta(id).
  constructor(g, { odNowa = false } = {}) {
    super(g, 'protest', K.IMIE, { stan: 'nowa', rekord: 0, razy: 0 }); if (odNowa) this.zapisz({ stan: 'nowa' }); this.ep = new EkranProtestu(g.hud.root); this.root = new THREE.Group(); this.root.name = 'misja: protest'; this.root.visible = false; this.root.userData.place = 'both'; g.scene.add(this.root); this.wolaT = 3; this.mowiDo = 0; this.t = 0; this.reakcje = new Map();
    this.bryla = { id: 'protest: Leszek', y0: 0, y1: 1.8, rings: [[[-0.22, -0.22], [0.22, -0.22], [0.22, 0.22], [-0.22, 0.22]].map(([a, b]) => [LESZEK.x + a, LESZEK.z + b])], zywy: true, off: true }; g.collision.add(this.bryla); g.walkers?.post(LESZEK.x, LESZEK.z, 0.6); g.walkers?.post((LESZEK.x + ROZMOWA[0]) / 2, (LESZEK.z + ROZMOWA[1]) / 2, 1.1); this.znak();
    this.krzyczy = 0; this.cisza = 9; this.unosi = 0; /* megafon: 0 przy udzie, 1 przy ustach */ this.stoiPoza = (t) => this.zMegafonem(DEFS.idle.pose((t / 9) % 1)); this.idziePoza = () => this.zMegafonem(DEFS.walkM.pose(this.faza % 1)); this.faza = 0;
  }
  get wygrana() { return this.zapis.stan === 'wygrana'; }
  get wToku() { return false; }
  cel() { return null; }
  znak() { const m = this.g.minimap(), on = !this.wygrana; if (!m || this.znakOn === on) return; this.znakOn = on; m.znaki = m.znaki.filter((q) => q.id !== 'protest'); if (on) m.znaki.push({ id: 'protest', x: LESZEK.x, z: LESZEK.z, typ: '?' }); }
  menu() { const Z = this.zapis; return { label: 'Misja: protest o nic', sub: this.wygrana ? `Wywalczyliście nic. Rekord pochodu: ${Z.rekord}. Można protestować od nowa.` : 'Leszek ma zgodę na protest, ale nie ma powodu. Wymyśl hasło i poprowadź tłum pod Pałac.', value: this.wygrana ? 'zaliczona' : 'nowa', act: () => { const g = this.g; g.skate.menu.close(); if (this.scena) return; if (g.skate.active) g.toggleBoard(); g.goTo(...startProtestu()); } }; }

  // ---------- wczytanie i życie poza sceną ----------
  async osoba(id) { const f = await gracz(STALI[id], this.g.renderer), m = KTO[id], kto = new Postac(f), grupa = new THREE.Group(); f.mesh.name = `protest: ${id}`; grupa.add(f.mesh); this.root.add(grupa); kto.staw(m.x, 0, m.z, m.ang); kto.robi(id === 'jolanta' ? 'crossed' : 'idle', 0); this.l[id] = { kto, grupa }; const l = []; grupa.traverse((o) => { if (o.isMesh) l.push(o); }); await compile(this.g.renderer, l, this.g.camera, this.g.scene, this.g.target()); return kto; }
  async wczytaj() { this.l = {}; this.osoby = { L: await this.osoba('leszek') }; this.gotowy = true; }
  // Reszta osób i rzeczy: w czasie pierwszej rozmowy.
  async reszta() { if (!this.T) { const m = await wczytajZestaw('plan'); if (!m) throw new Error('brak megafonu'); this.T ??= new Transparenty(this.g.scene, m.Megaphone_01); } const l = []; this.T.root.traverse((o) => { if (o.isMesh) l.push(o); }); await compile(this.g.renderer, l, this.g.camera, this.g.scene, this.g.target()); this.osoby.J ??= await this.osoba('jolanta'); this.osoby.U ??= await this.osoba('urzednik'); return true; }
  krok(dt, me, deska) {
    this.t += dt; this.znak(); this.podpowiedz = null; const d = hypot(me.x - LESZEK.x, me.z - LESZEK.z); if (d < WCZYTAJ && !this.praca) this.praca = this.wczytaj().catch((e) => { console.warn('Protest:', e.message); this.proby = (this.proby ?? 0) + 1; if (this.proby < 4) setTimeout(() => { this.praca = null; }, 3000 * this.proby); });
    if (this.K) { this.K.krok(dt, me.x, me.z); this.T?.krok(dt, this.t, this.K, (p) => this.aktor(p), this.kontra ?? []); if (!this.g.walkers.people.some((p) => p.marsz)) { this.K = null; this.kontra = null; this.T.chowaj(); } }
    if (!this.gotowy) return; const L = this.osoby.L, dL = hypot(me.x - L.x, me.z - L.z), doma = L.x === LESZEK.x && L.z === LESZEK.z; if (!doma && dL > 60 && d > 60) { L.staw(LESZEK.x, 0, LESZEK.z, LESZEK.ang); L.robi('idle', 0); } this.root.visible = min(d, dL) < WIDAC || hypot(me.x - PALAC.x, me.z - PALAC.z) < WIDAC; this.bryla.off = !doma || d > WIDAC; if (!this.root.visible) return;
    for (const id of ['jolanta', 'urzednik']) if (this.l[id]) { const q = this.l[id]; if (hypot(me.x - q.kto.x, me.z - q.kto.z) > 70) q.grupa.visible = false; }
    this.mowiDo -= dt; L.mowi = this.mowiDo > 0 ? 1 : 0; L.wzrok = dL < 12 ? [me.x, me.y + 1.6, me.z] : null; this.zyje(dt); if (!doma || abs(me.y) > 0.7) return;
    if (d < 28 && d > 2.8 && (this.wolaT -= dt) < 0) { this.wolaT = WOLA_CO + Math.random() * 6; this.wola(los(K.WOLA)); } if (d < 2.7 && !(deska && me.v > 1.5) && !this.K) this.podpowiedz = K.IMIE.L;
  }
  zyje(dt) { for (const { kto, grupa } of Object.values(this.l)) if (grupa.visible) { kto.krok(dt); kto.naScene(grupa); } }
  wola(q) { const dur = czasKwestii(q.tekst) + 0.5, N = this.g.captions(), m = this.g.mover, L = this.osoby.L; this.mowiDo = dur; L.robi('wola'); setTimeout(() => { if (!this.scena) L.robi('idle'); }, dur * 1000); if (N && hypot(m.x - L.x, m.z - L.z) < NEAR) N.bubbles.say({ key: 'protest', group: 'protest', kto: K.IMIE.L, tekst: q.tekst, mood: 'krzyk', dur, src: () => { const [x, y, z] = L.oczy(); return { x, y, z, top: y + 0.24 }; } }); this.glos(q); }
  aktor(p) { const C = this.g.ruch()?.crowd; if (!C) return null; if (this.zC !== C) { this.zC = C; this.akt = new Map(C.walkers.map((a) => [a.p, a])); } return this.akt.get(p); }

  // ---------- wejście i wyjście ----------
  zagadaj() { if (this.scena || !this.gotowy || !this.podpowiedz) return false; this.podpowiedz = null; this.bryla.off = true; return this.zacznij(this.scenariusz(), { z: this.osoby.L, stoi: ROZMOWA, deska: { x: ROZMOWA[0] - 0.7, z: ROZMOWA[1] + 0.8, dir: PI / 2 } }); }
  koniec() { const z = this.z; if (!(z instanceof Postac)) this.z = this.osoby.L; super.koniec(); }
  poScenie() { this.lStoi = this.marsz = false; this.idzie = false; this.chodzi = false; this.ep.pokaz(false); this.megafon(); this.T?.bij([0, 0, 0], 0, false); this.K?.rozwiaz(); for (const p of this.kontra ?? []) if (p.marsz) this.K.pusc(p); this.P = null; this.reakcje.clear(); for (const { kto } of Object.values(this.l)) { kto.mowi = 0; kto.nastroj = null; } this.osoby.L.robi('idle'); }
  ruch(dt) {
    this.t += dt; const m = this.g.mover; this.krzyczy = max(0, this.krzyczy - dt); this.cisza = this.krzyczy > 0 ? 0 : this.cisza + dt; this.unosi = clamp(this.unosi + (this.cisza < 2 ? dt / 0.22 : -dt / 0.5)); if (this.K) { this.K.krok(dt, m.x, m.z); if (this.marsz && !this.lStoi) this.leszekIdzie(dt); } this.zyje(dt); this.root.visible = true; if (this.K && this.T) { this.T.krok(dt, this.t, this.K, (p) => this.aktor(p), this.kontra); this.rzeczy(); }
  }

  // ---------- pozy ----------
  zMegafonem(P) { return { ...P, armR: rezyser(this.t, { krzyczy: this.unosi }, this.ja).armR }; }
  // Megafon idzie za dłonią, więc kładzie się go dopiero po policzeniu kości Oskara. Między okrzykami zostaje przy ustach, opada po dwóch sekundach ciszy.
  klatka(dt) { super.klatka(dt); this.megafon(); }
  megafon() { const on = !!this.marsz && this.idzie, J = this.ja, m = this.T?.megafon; if (J) J.chwyt = on ? PALCE : null; if (!m) return; m.visible = on; if (on) J.wDloni(m, W_DLONI); }
  zBebnem(P) { const f = (this.faza0 ?? 0) / RYTM.takt * RYTM.uderzen, u = f - Math.floor(f), h = 0.2 * sin(clamp(u) * PI), nr = Math.floor(f) % 2; const reka = (s, on) => ({ to: [0.33, 1.13 + (on ? h : 0.05), s * 0.13], pole: [-0.4, -0.6, s], handM: palm(s, [0.9, -0.25, -s * 0.2], [0, -1, 0]) }); return { ...P, armR: reka(1, nr === 0), armL: reka(-1, nr === 1) }; }
  // Leszek idzie z boku przodu kolumny, a pilnując końca: za ostatnim rzędem.
  leszekIdzie(dt) {
    const L = this.osoby.L, C = this.K, tyl = this.P?.chorazy ? C.dlugosc + 1.6 : 1.7, q = C.na(C.S - tyl, (this.qL ??= {})), bok = this.P?.chorazy ? 0 : -1.25, wolne = (x, z) => !this.g.collision.hits(x, z, 0, 0.2, 1.7); let x = q.x - sin(q.ang) * bok, z = q.z + cos(q.ang) * bok; if (!wolne(x, z)) { x = q.x; z = q.z; } const dx = x - L.x, dz = z - L.z, d = hypot(dx, dz), v = d < 0.12 ? 0 : min(3.4, d * 1.6), s = min(d, v * dt); if (d > 0.001) { L.x += (dx / d) * s; L.z += (dz / d) * s; }
    const cel = v > 0.3 ? atan2(dz, dx) : q.ang; L.ang = wrap(L.ang + clamp(wrap(cel - L.ang) * 6, -4, 4) * dt); this.fazaL = (this.fazaL ?? 0) + s / CLIPS.walkM.stride; const idzie = v > 0.35; this.pL ??= { stoi: (t) => this.zRola(DEFS.idle.pose((t / 9) % 1)), idzie: () => this.zRola(DEFS.walkM.pose(this.fazaL % 1)) }; if (L.co !== this.pL.idzie || !idzie) L.robi(idzie ? this.pL.idzie : this.pL.stoi, 0.3); L.wzrok = null; L.mowi = 0; if (this.wtracil?.m === L) L.mowi = 1;
  }
  // Do rozmowy Leszek staje 1,4 m przed Oskarem, w kierunku, gdzie nikt nie zasłoni.
  stanPrzy() {
    const L = this.osoby.L, m = this.g.mover, C = this.g.collision, W = this.g.walkers.people.filter((p) => p.live && hypot(p.x - m.x, p.z - m.z) < 4), a0 = atan2(L.z - m.z, L.x - m.x); let naj = -9, w = null;
    for (let i = 0; i < 16; i++) { const a = a0 + (i * PI) / 8, x = m.x + cos(a) * 1.4, z = m.z + sin(a) * 1.4; if (C.hits(x, z, 0, 0.35, 1.8) || C.hits(m.x + cos(a) * 0.7, m.z + sin(a) * 0.7, 0, 0.3, 1.8)) continue; let d = 2; for (const p of W) for (const k of [0.6, 1, 1.5]) d = min(d, hypot(p.x - m.x - cos(a) * 1.4 * k, p.z - m.z - sin(a) * 1.4 * k)); const o = d - abs(wrap(a - a0)) * 0.15; if (o > naj) { naj = o; w = [x, z, a]; } }
    if (w) L.staw(w[0], 0, w[1], w[2] + PI); this.lStoi = true; L.robi('idle', 0.2);
  }
  zRola(P) { return this.P?.dobosz ? this.zBebnem(P) : P; }
  rzeczy() {
    const T = this.T; const L = this.osoby.L; T.bij(L.swiat([0.3, 1.0, 0]), L.ang, !!this.marsz && !!this.P?.dobosz);
  }

  // ---------- kamera ----------
  // W marszu kamera idzie za pochodem i podnosi się z liczbą ludzi; w rozmowach patrzymy oczami Oskara.
  zOczuOskara(dt) {
    if (!this.idzie) { this.kam = null; return super.zOczuOskara(dt); } const m = this.g.mover, w = this.we ?? {}, C = (this.kam ??= { kat: this.kat0 ?? m.yaw, pit: 0, d: 4, h: 2.6, x: m.x, z: m.z }), n = this.P?.ile ?? 0, rx = w.rx * 2.4 * dt + (this.urzadzenie !== 'pad' ? (w.mx ?? 0) * 0.0026 : 0), k = 1 - exp(-dt * 3); C.kat -= rx; C.pit = clamp(C.pit + w.ry * 1.6 * dt, -0.7, 0.9);
    if (w.rx) this.kamT = 1.6; else if ((this.kamT = (this.kamT ?? 0) - dt) < 0 && this.vMarszu > 0.6 && this.urzadzenie !== 'mysz') { const cel = -this.angMarszu - PI / 2, r = wrap(cel - C.kat); if (abs(r) < 2.4) C.kat += r * (1 - exp(-dt * 0.8)); }
    const D = 5.4 + min(9, n * 0.27), cel = 2.6 - min(6, n * 0.24), Hh = (2.8 + min(4.2, n * 0.14)) * (1 - 0.55 * this.korona(C, D, dt)) - C.pit * 2.2, bx = sin(C.kat), bz = cos(C.kat); C.x += (m.x - C.x) * (1 - exp(-dt * 9)); C.z += (m.z - C.z) * (1 - exp(-dt * 9)); C.h += (max(1.2, Hh) - C.h) * k; let d = 1.2; for (; d < D; d += 0.45) if (this.g.collision.hits(C.x + bx * d, C.z + bz * d, 1.4 + ((C.h - 1.4) * d) / D, 0.3, 0.3, 0, 0)) break; d = min(D, d); C.d += (d - C.d) * (1 - exp(-dt * (d < C.d ? 12 : 2.2)));
    const y = m.y; return { p: [C.x + bx * C.d, y + 1.5 + (C.h - 1.5) * min(1, C.d / D + 0.15), C.z + bz * C.d], c: [C.x - bx * cel, y + 1.35, C.z - bz * cel], fov: 58, obrot: [0, 0], bliska: 0.2 };
  }

  // Od 0 do 1: czy między kamerą a Oskarem rośnie drzewo. Kamera schodzi wtedy pod koronę, bo liście zasłoniłyby cały pochód.
  korona(C, D, dt) { const bx = sin(C.kat), bz = cos(C.kat); let on = 0; for (let d = D * 0.35; d <= D + 2.6 && !on; d += 1.5) { const x = C.x + bx * d, z = C.z + bz * d, r = d > D - 3 ? 4.6 : 3; for (const q of this.g.walkers.postsNear(x, z, [])) if (q[2] === 0.42 /* pień */ && hypot(q[0] - x, q[1] - z) < r) { on = 1; break; } } return (C.korona = (C.korona ?? on) + (on - (C.korona ?? on)) * (1 - exp(-dt * 3.5))); }

  // ---------- dźwięk ----------
  // Bęben, okrzyk tłumu złożony z kilkunastu głosów (sylaby hasła) i klaskanie.
  uderzenie(nr) { const S = this.g.sound, L = this.osoby.L; if (!S.ctx) return; const o = S.at(L.x, L.z, 60, 1, S.bus.ludzie, 9); if (!o) return; const p = { to: o.to, delay: o.delay }, g = nr ? 0.4 : 0.85, dob = this.P.dobosz ? 1 : 0.55; S.tone(nr ? 118 : 88, nr ? 0.16 : 0.3, g * dob, { ...p, bend: 0.55 }); S.hit(nr ? 420 : 260, 0.09, g * 0.7 * dob, 0.9, 'bandpass', p); if (nr && this.K.osob > 5) for (let i = 0; i < 4; i++) S.hit(1500 + Math.random() * 900, 0.035, min(0.22, this.K.osob * 0.008), 1.6, 'bandpass', { ...p, delay: o.delay + Math.random() * 0.05 }); }
  okrzyk(h, q) { const S = this.g.sound, m = this.g.mover; if (!S.ctx) return; const o = S.at(m.x, m.z, 80, 1.5, S.bus.ludzie, 12), n = min(7, 1 + Math.floor(this.K.osob / 4)), syl = min(8, haslo(h).split(/[AEIOUYĄĘÓ]+/).length - 1); if (!o) return; for (let s = 0; s < syl; s++) { const t0 = (s * 1.5) / syl, F = [620, 480, 720, 400][(s * 7 + h.t) % 4], ost = s === syl - 1; for (let i = 0; i < n; i++) { const f = (i % 2 ? 205 : 128) * (0.92 + Math.random() * 0.16), d = o.delay + t0 + Math.random() * (q === 1 ? 0.03 : 0.1); S.tone(f, ost ? 0.3 : 0.17, 0.05 / Math.sqrt(n), { to: o.to, delay: d, type: 'triangle', attack: 0.03, bend: 0.93, fm: 9, fmRate: 6 }); S.tone(f * Math.round(F / f), ost ? 0.26 : 0.14, 0.035 / Math.sqrt(n), { to: o.to, delay: d, attack: 0.03, bend: 0.95 }); } S.hit(F * 2.3, 0.08, 0.05, 2, 'bandpass', { to: o.to, delay: o.delay + t0 }); } }
  drga(m, ms) { this.g.controls.pad.rumble(m, m * 0.6, ms); }
  przycisk(i, klawisz) { return this.urzadzenie === 'pad' ? nameOf(this.g.controls.pad.kind, i) : klawisz; }

  // ---------- skład pochodu ----------
  wez(l, rodzaj = 'tak', tekst = null) { let n = 0; for (const q of l) { const p = q.kto; if (!p.live || (p.marsz && p.marsz.tryb !== 'stoi')) continue; this.P.dolacz(p, q.o, q.ile); this.K.dolacz(p); n += q.ile; this.powie(p, tekst ?? los(K.RADOSC), rodzaj, 1.8); } if (n && this.P.ile >= ILE.min && !this.byloPelno) { this.byloPelno = true; this.wtrac(K.PELNO); this.drga(0.7, 300); } return n; }
  odchodza(l, tekst = null) { for (const q of l) { this.K.pusc(q.kto, false); this.powie(q.kto, tekst ?? los(K.WYCHODZI), 'papa', 2.4); } }
  powie(p, t, rodzaj, czas) { this.reakcje.set(p, { t, rodzaj, do: this.t + czas }); }
  wtrac(q) { const m = this.osoby[q.kto]; this.cicho(); this.wtracil = { m, t: czasKwestii(q.tekst) + 0.4 }; if (m) m.mowi = 1; this.ekran.mowa(q.kto, K.IMIE[q.kto], q.tekst); this.glos(q); }
  cicho() { if (!this.wtracil) return; if (this.wtracil.m) this.wtracil.m.mowi = 0; this.wtracil = null; this.ekran.mowa(null); }
  zmienHasla() { this.T.hasla(this.P.transparent); }
  // Głosy nad głowami: reakcje i pomruki najbliższych, których jeszcze nie ma w pochodzie. Z pomruku trzeba się domyślić, czego ktoś chce.
  glosyTlumu(blisko) {
    const c = this.g.camera, W = this.g.hud.root.clientWidth || innerWidth, H = this.g.hud.root.clientHeight || innerHeight, l = [], daj = (p, t, rodzaj, a) => { const o = this.aktor(p), q = project(c, { x: o?.x ?? p.x, y: (p.y || 0) + 1.98 * (o?.tall ?? 1), z: o?.z ?? p.z }, W, H); if (q.front && q.x > 60 && q.x < W - 60 && q.y > 40 && q.y < H - 150) { if (l.some((e) => abs(e.x - q.x) < 170 && abs(e.y - q.y) < 46)) return; l.push({ id: p.id, t, rodzaj, x: q.x, y: q.y, a }); } };
    for (const [p, r] of this.reakcje) { if (r.do < this.t || !p.live) this.reakcje.delete(p); else if (l.length < 5) daj(p, r.t, r.rodzaj, clamp((r.do - this.t) * 3)); } let n = 0; for (const q of blisko) { if (n >= 4 || q.d > 14) break; if (this.reakcje.has(q.kto)) continue; const przed = l.length; daj(q.kto, mruczy(q.o), '', clamp((14 - q.d) / 2.5)); if (l.length > przed) n++; } this.ep.mowia(l);
  }

  // ---------- scenariusz ----------
  *scenariusz() {
    this.reszta0 ??= this.reszta().catch((e) => { console.warn('Protest:', e.message); this.reszta0 = null; return false; }); yield* this.czekaj(0.5); yield* this.rozmowa(this.zapis.razy ? los(K.WRACA) : K.POCZATEK); if (this.zapis.razy && (yield* this.wybor(['Prowadzę!', 'Nie dzisiaj'], 1, this.ostatnia)) === 1) return;
    const P = (this.P = new Protest()), W = this.g.walkers; this.byloPelno = this.bylaUlica = this.bylPlac = false; const l = P.tematy.slice(0, 3).map((t) => ({ t, s: +(Math.random() < 0.5) })); yield* this.kwestia(K.HASLO); const h = l[yield* this.wybor(l.map(haslo), -1, K.HASLO)]; P.dopisz(h); yield* this.kwestia(K.WYBRANE(haslo(h))); yield* this.kwestia(los(K.PO_HASLE));
    P[yield* this.rozmowa([K.ROLA])] = true; yield* this.rozmowa(K.JAK); yield* this.mrok(1); if (!(yield* this.czekaNa(this.reszta0))) { this.ekran.ciemno(0); this.g.skate.ui.toast('Transparent się nie rozwinął. Spróbuj jeszcze raz za chwilę.'); return; }
    const m = this.g.mover, C = (this.K = new Pochod(W, P.tematy)); C.start(m.x, m.z, PI); for (const id of ['jolanta', 'urzednik']) { const q = this.l[id]; q.grupa.visible = true; q.kto.staw(KTO[id].x, 0, KTO[id].z, KTO[id].ang); q.kto.robi(id === 'jolanta' ? 'crossed' : 'idle', 0); }
    this.kontra = C.sprowadz(KONTRA.x, KONTRA.z, KONTRA.ang, 9, (i) => { const r = 1.1 + Math.floor(i / 3) * 1.1, b = ((i % 3) - 1) * 1.5 + (Math.floor(i / 3) % 2) * 0.5; return [KONTRA.x - r, KONTRA.z + b]; }); this.zmienHasla(); this.kat0 = PI / 2; this.angMarszu = PI; this.ja.staw(m.x, 0, m.z, PI); this.cel_ = 0; this.zegar = { faza: RYTM.takt * 0.4, pytanie: PYTANIE, werbuje: 6, krzyk: 9 }; this.marsz = true; this.wMarsz(); yield* this.mrok(0);
    for (;;) {
      const co = yield* this.idziemy(); if (co === 'koniec') { this.g.skate.ui.toast('Protest rozwiązany. Leszek wraca na swoje miejsce i dalej nie wie, o co chodziło.'); break; } if (co === 'kontra') yield* this.pojedynek(); if (co === 'palac' && (yield* this.uUrzednika())) break; this.wMarsz();
    }
    this.marsz = false;
  }
  *czekaNa(p) { let w; p.then((v) => { w = !!v; }); while (w === undefined) yield; return w; }
  wMarsz() { this.lStoi = false; this.kadr = 'marsz'; this.idzie = true; this.chodzi = true; this.ekran.tryb('gra'); this.widokCiala(false); this.g.body.root.visible = true; this.ep.pokaz(true); this.ja.robi(this.stoiPoza, 0.2); this.ja.wzrok = null; this.vMarszu = 0; }
  zMarszu(z) { this.cicho(); this.kat0 = this.kam?.kat ?? this.kat0; this.idzie = false; this.chodzi = false; this.kadr = null; this.ep.pokaz(false); this.ekran.klawisze(null); this.ekran.odpowiedzi(null); this.ekran.stan(null); this.ekran.tryb('kino'); this.z = z; const c = this.g.camera, m = this.g.mover; this.od = { t: 0, p: c.position.clone(), q: c.quaternion.clone(), fov: c.fov }; this.ja.staw(m.x, m.y, m.z, atan2(z.z - m.z, z.x - m.x)); this.ja.robi('listen', 0.2); this.widokZOczu = null; this.widokCiala(true); }

  // Marsz: ruch, rytm, okrzyki, zaczepianie, pytania z tłumu i cele. Zwraca 'kontra', 'palac' albo 'koniec'.
  *idziemy() {
    const { P, K: C, ekran: E, ep: e } = this, m = this.g.mover, Z = this.zegar; let pyta = null;
    for (;;) {
      const dt = yield, w = this.we; this.idz(dt, w); const blisko = C.blisko(m.x, m.z, 26); if (this.wtracil && (this.wtracil.t -= dt) < 0) this.cicho(); this.odchodza(P.tik(dt));
      // Rytm: cztery uderzenia na takt, krzyczy się na pierwsze.
      const bylo = Math.floor((Z.faza / RYTM.takt) * RYTM.uderzen); Z.faza = (Z.faza + dt) % RYTM.takt; this.faza0 = Z.faza; Z.krzyk += dt; const teraz = Math.floor((Z.faza / RYTM.takt) * RYTM.uderzen); if (teraz !== bylo) { this.uderzenie(teraz); if (!teraz) this.drga(0.16, 45); } e.takt(Z.faza / RYTM.takt);
      const nr = w.odp || e.klik || E.odpKlik; e.klik = 0; E.odpKlik = 0; if (pyta) { // pytanie z tłumu: hasła czekają
        pyta.t -= dt; const o = pyta.q.o[nr - 1]; if (o || pyta.t < 0 || !pyta.kto.marsz) { E.odpowiedzi(null); E.mowa(null); this.cicho(); if (o) { P.zapal = clamp(P.zapal + o.z, 0, 100); this.powie(pyta.kto, o.r, o.z > 0 ? 'tak' : 'nie', 2.6); if (o.u) this.odchodza(P.usun(P.ludzie.slice(-o.u))); if (o.z > 10) { C.glosno = 1.4; this.drga(0.4, 120); } } else P.zapal = clamp(P.zapal - 8, 0, 100); pyta = null; Z.pytanie = PYTANIE + Math.random() * 12; }
      } else { if (nr && P.transparent[nr - 1]) this.krzyknij(nr - 1, blisko); if ((w.y || nr === -1) && P.skok) this.skaczemy(blisko); if ((Z.pytanie -= dt) < 0 && P.ludzie.length > 4 && !this.wtracil) { const kto = P.ludzie[Math.floor(Math.random() * min(8, P.ludzie.length))].kto, q = (this.pula = this.pula?.length ? this.pula : [...K.PYTANIA].sort(() => Math.random() - 0.5)).pop(); pyta = { q, kto, t: 7 }; this.ekran.mowa('P', 'Ktoś z tłumu', q.p); E.odpowiedzi(q.o.map((o, i) => [this.przycisk([B.LB, B.RB, B.RT][i], String(i + 1)), o.t]), 7); } }
      if (P.werbuje && (Z.werbuje -= dt) < 0) { Z.werbuje = WERBUJE; const q = blisko.find((p) => p.d < 20); if (q) this.wez([q], 'tak', 'Ten pan mnie namówił.'); }
      // Zaczepianie: najbliższa osoba na wyciągnięcie rozmowy.
      const q = !pyta && blisko[0]?.d < 3.4 ? blisko[0] : null; if (q && w.a) { yield* this.zaczepia(q); this.wMarsz(); continue; } if (w.b || w.menu) { if (yield* this.przerwa()) return 'koniec'; this.wMarsz(); continue; }
      // Cele.
      const T = TRASA[this.cel_], d = hypot(T.x - m.x, T.z - m.z), ku = atan2(T.z - m.z, T.x - m.x), kam = -(this.kam?.kat ?? 0) - PI / 2; e.cel(T.opis, d, wrap(ku - kam)); e.stan(P.ile, P.ile >= ILE.min ? 'to już protest' : this.cel_ < 1 && P.ile < ILE.przejscie ? `${ILE.przejscie} zatrzyma auta` : `${ILE.min} potrzeba pod Pałacem`, P.zapal, P.skok);
      const pad = this.urzadzenie === 'pad', kl = ['LB', 'RB', 'RT'].map((k, i) => this.przycisk(B[k], String(i + 1))); e.hasla(pyta ? null : P.skok ? [{ k: this.przycisk(B.Y, 'C'), t: 'KTO NIE SKACZE, TEN ZA!', skok: true }, ...P.transparent.map((h, i) => ({ k: kl[i], nr: i + 1, t: haslo(h), nuda: min(1, (P.nuda[P.klucz(h)] ?? 0) / 4) }))].slice(0, 4) : P.transparent.map((h, i) => ({ k: kl[i], nr: i + 1, t: haslo(h), nuda: min(1, (P.nuda[P.klucz(h)] ?? 0) / 4) })), { ok: (RYTM.idealnie * (P.dobosz ? 1.45 : 1)) / RYTM.takt, dobrze: (RYTM.dobrze * (P.dobosz ? 1.45 : 1)) / RYTM.takt });
      E.klawisze([q && [this.przycisk(B.A, 'E'), 'zapytaj, czego chce'], [pad ? 'gałka' : 'WASD', 'prowadź'], [this.przycisk(B.B, 'Esc'), 'przerwa']].filter(Boolean)); this.glosyTlumu(pyta ? [] : blisko);
      if (T.id === 'kontra' ? hypot(m.x - KONTRA.x, m.z - KONTRA.z) < 9 : d < T.r) { this.cel_ = min(this.cel_ + 1, TRASA.length - 1); if (T.id === 'kontra') return 'kontra'; if (T.id === 'palac') return 'palac'; if (T.id === 'ulica' && !this.bylaUlica) { this.bylaUlica = true; P.zapal = clamp(P.zapal + 12, 0, 100); this.wtrac(K.ULICA[0]); } } else if (this.cel_ < 2 && m.x < KONTRA.x + 9) this.cel_ = 2; // ktoś obszedł cel bokiem
      if (this.cel_ === 3 && !this.bylPlac && m.x < 240) { this.bylPlac = true; this.wtrac(K.PLAC); }
    }
  }
  // Krok prowadzącego: kierunek względem kamery, bez biegu, żeby kolumna nadążała.
  idz(dt, w) {
    const m = this.g.mover, kat = this.kam?.kat ?? this.kat0, sila = min(1, hypot(w.lx, w.ly)), fx = -sin(kat), fz = -cos(kat); let vx = 0, vz = 0; if (sila > 0.15) { const a = w.ly / hypot(w.lx, w.ly), b = w.lx / hypot(w.lx, w.ly), v = TEMPO * sila; vx = (fx * a - fz * b) * v; vz = (fz * a + fx * b) * v; }
    this.vMarszu += (hypot(vx, vz) - this.vMarszu) * (1 - exp(-dt * 8)); const x0 = m.x, z0 = m.z; if (vx || vz) this.g.collision.move(m, vx * dt, vz * dt, m.y, 0.35, 1.8);
    if (this.P.ile < ILE.przejscie && x0 >= KRAWEZNIK && m.x < KRAWEZNIK) { m.x = KRAWEZNIK; if (!(this.maloT > this.t)) { this.maloT = this.t + 9; this.wtrac(K.ZA_MALO); this.drga(0.5, 160); } }
    const s = hypot(m.x - x0, m.z - z0), v = s / max(dt, 0.001); if (vx || vz) { this.angMarszu = atan2(vz, vx); this.ja.ang = wrap(this.ja.ang + clamp(wrap(this.angMarszu - this.ja.ang) * 9, -7, 7) * dt); } const y = this.g.walkers.ground.height(m.x, m.z); m.y += clamp(y - m.y, -1.5 * dt, 1.5 * dt); const skok = this.K.podskok > 0 ? 0.17 * abs(sin((this.t * PI) / 0.6)) : 0; Object.assign(this.ja, { x: m.x, y: m.y + skok, z: m.z }); this.faza += s / CLIPS.walkM.stride; m.vx = m.vz = 0; this.ja.robi(v > 0.4 ? this.idziePoza : this.stoiPoza, 0.25); this.ja.mowi = this.krzyczy > 0 ? 1 : 0;
  }
  krzyknij(i, blisko) {
    const { P, K: C, zegar: Z, ep: e } = this; if (Z.krzyk < RYTM.takt * 0.55) return; const q = P.rowno(Z.faza); Z.krzyk = 0; const r = P.krzyk(i, q, blisko); e.krzyk(i, q); this.krzyczy = 1.5; this.okrzyk(r.h, q); if (!q) { e.trafil('Obok bębna!', 'zle'); this.drga(0.3, 80); return; }
    C.glosno = 1.7; const n = this.wez(r.dolacza); for (const p of r.obraza) { C.obrazeni.set(p.kto.id, C.t + 50); this.powie(p.kto, los(K.OBRAZA), 'nie', 2.2); } this.drga(q === 1 ? 0.7 : 0.4, 140); if (r.nudne && P.ludzie.length) this.powie(los(P.ludzie).kto, K.NUDNE, 'papa', 2);
    e.trafil([q === 1 ? 'Równo!' : 'Prawie równo', n && `+${n}`, r.obraza.length && `obrażeni: ${r.obraza.length}`].filter(Boolean).join('  '), n || !r.obraza.length ? 'tak' : 'zle');
  }
  skaczemy(blisko) { const l = this.P.skacz(blisko); if (!l) return; this.K.podskok = 4.8; this.K.glosno = 4.8; this.krzyczy = 3; const n = this.wez(l, 'tak', 'Skaczę, skaczę!'); this.ep.trafil(n ? `Kto nie skacze, ten za!  +${n}` : 'Kto nie skacze, ten za!', 'tak'); this.drga(1, 500); this.okrzyk(this.P.transparent[0], 1); }
  *przerwa() { this.stanPrzy(); this.zMarszu(this.osoby.L); this.z = this.osoby.L; const w = yield* this.wybor(['Idziemy dalej', 'Rozwiązuję protest'], 0, { kto: 'L', tekst: `Jest nas ${this.P.ile}. Co robimy, szefie?` }); return w === 1; }

  // Rozmowa z przechodniem: mówi wprost, czego chce, a Oskar decyduje, co z tym zrobi na transparencie.
  *zaczepia(q) {
    const { P, K: C } = this, p = q.kto, o = q.o, m = this.g.mover, kob = p.woman ? 1 : 0, dla = (l) => los(l.filter((r) => r.k === undefined || r.k === kob)); C.bierz(p, 'stoi', { x: p.x, z: p.z, ang: atan2(m.z - p.z, m.x - p.x) }); const r = new Rozmowca(p, this.aktor(p)); this.osoby.P = r; this.imiona.P = p.woman ? 'Pani z chodnika' : 'Pan z chodnika'; this.zMarszu(r);
    yield* this.kwestia(K.zaczepka(p.woman)); const co = P.propozycja(o), t = TEMATY[o.t], chce = { nr: 'protest-chce', kto: 'P', tekst: K.CHCE[t.id][o.s] }; yield* this.kwestia(chce); let idzie = false, zgoda = null;
    if (co === 'jest') { idzie = true; zgoda = P.transparent[P.hasloO(o.t)].s === OGOLNIK ? dla(K.ZGODA) : dla(K.TAK); }
    else if (co === 'dopisz') { const w = yield* this.wybor([`Dopisujemy: „${haslo(o)}”`, `Dopisujemy ogólnie: „${t.h[OGOLNIK]}”`, 'Tego nie dopiszę'], 2, chce); if (w < 2) { P.dopisz(w ? { t: o.t, s: OGOLNIK } : o); idzie = true; zgoda = dla(w ? K.ZGODA : K.TAK); } }
    else if (co === 'sprzeczne') { const i = P.hasloO(o.t), stare = haslo(P.transparent[i]), w = yield* this.wybor([`Pogodzimy was: „${t.h[OGOLNIK]}”`, `Zmieniamy zdanie: „${haslo(o)}”`, `Zostaje „${stare}”`], 2, chce); if (w === 0) { P.polacz(o.t); idzie = true; zgoda = dla(K.ZGODA); } if (w === 1) { this.odchodza(P.dopisz(o, i), 'To ja wychodzę!'); idzie = true; zgoda = dla(K.TAK); } }
    else { const w = yield* this.wybor([...P.transparent.map((h) => `Skreślam „${haslo(h)}”`), 'Nie ma miejsca na transparencie'], P.transparent.length, chce); if (w < P.transparent.length) { this.odchodza(P.dopisz(o, w), 'Skreślili moje!'); idzie = true; zgoda = dla(K.TAK); } }
    this.zmienHasla(); if (idzie) { yield* this.kwestia(zgoda); this.P.zapal = clamp(P.zapal + 6, 0, 100); this.wez([q], 'tak', 'Idę!'); } else { yield* this.kwestia(los(K.NIE)); C.pusc(p, true); } delete this.osoby.P;
  }

  // Kontrprotest: trzy rundy. Trafia ten rodzaj odpowiedzi, który pasuje do zarzutu; powtórzony dwa razy z rzędu już nie działa.
  *pojedynek() {
    const { P, K: C } = this, J = this.osoby.J, m = this.g.mover; let pkt = 0, byl = null; C.kuTemu = [J.x, J.z]; this.zMarszu(J); m.x = max(m.x, J.x + 1.6); { const d = hypot(m.x - J.x, m.z - J.z) || 1, k = 2.1 / d; let x = J.x + (m.x - J.x) * k, z = J.z + (m.z - J.z) * k; if (!this.g.collision.hits(x, z, 0, 0.35, 1.8)) this.stoje(x, z); } yield* this.rozmowa(K.KONTRA);
    for (const r of K.RUNDY) { yield* this.kwestia(r.p); const l = Object.entries(r.o).sort(() => Math.random() - 0.5), [rodz, [ja, ona]] = l[yield* this.wybor(l.map(([, q]) => q[0].tekst), -1, r.p)]; yield* this.kwestia(ja); if (rodz === byl) { yield* this.kwestia(K.ZNOWU); continue; } byl = rodz; const traf = rodz === r.dobre; if (traf) { pkt++; C.glosno = 1.6; P.zapal = clamp(P.zapal + 12, 0, 100); this.drga(0.5, 160); } J.nastroj = traf ? 'smiech' : null; yield* this.kwestia(ona); }
    const w = pkt === 3 ? 'wszyscy' : pkt ? 'czesc' : 'nikt', ile = pkt === 3 ? 9 : pkt * 2 + 1; yield* this.rozmowa(K.KONIEC_KONTRY[w]);
    if (w === 'nikt') this.odchodza(P.usun(P.ludzie.slice(-5)), 'Przekonała mnie.'); else this.wez(this.kontra.slice(0, ile).map((p) => ({ kto: p, o: C.opinia(p), ile: 1 })), 'tak', 'Zmieniam stronę!'); for (const p of this.kontra) if (p.marsz?.tryb === 'stoi') C.pusc(p); C.kuTemu = null; J.robi(pkt === 3 ? 'laugh' : 'crossed');
  }

  // Urzędnik liczy ludzi i pyta, czego chcą. Zwraca true, gdy protest się skończył.
  *uUrzednika() {
    const { P, K: C } = this, U = this.osoby.U, m = this.g.mover; C.kuTemu = [U.x, U.z]; this.zMarszu(U); { const d = hypot(m.x - U.x, m.z - U.z) || 1, x = U.x + ((m.x - U.x) / d) * 1.9, z = U.z + ((m.z - U.z) / d) * 1.9; if (!this.g.collision.hits(x, z, 0, 0.35, 1.8)) this.stoje(x, z); } if (!this.witany) { this.witany = true; yield* this.kwestia(K.PALAC.wita); } yield* this.kwestia(K.PALAC.liczy(P.ile));
    if (P.ile < ILE.min) { yield* this.kwestia(K.PALAC.malo); const w = P.ile >= 20 ? yield* this.rozmowa([K.BLEF]) : 'wraca'; if (w === 'blef' && P.zapal >= 65) yield* this.kwestia(K.BLEF_TAK); else { if (w === 'blef') yield* this.kwestia(K.BLEF_NIE); this.cel_ = TRASA.length - 1; C.kuTemu = null; m.x += 8; if (this.g.collision.hits(m.x, m.z, 0, 0.35, 1.8)) m.x -= 8; return false; } }
    yield* this.kwestia(K.DOSC); const l = [...P.transparent, null], h = l[yield* this.wybor(l.map((q) => (q ? `„${haslo(q)}”` : 'Niczego!')), -1, K.DOSC)]; yield* this.kwestia(h ? K.CHCEMY(haslo(h)) : K.NICZEGO); C.glosno = 2.5; this.okrzyk(h ?? P.transparent[0], 1); yield* this.rozmowa(K.ODPOWIEDZ[h === null ? 'nic' : h.s === OGOLNIK ? 'ogolnik' : 'konkret'].slice(0, 1)); C.podskok = 9; C.glosno = 9; this.drga(1, 500); const L = this.osoby.L; this.stanPrzy(); this.z = L; this.ja.staw(m.x, m.y, m.z, atan2(L.z - m.z, L.x - m.x)); this.widokZOczu = null; yield* this.rozmowa(K.ODPOWIEDZ[h === null ? 'nic' : h.s === OGOLNIK ? 'ogolnik' : 'konkret'].slice(1));
    const pierwszy = !this.wygrana, rekord = max(this.zapis.rekord, P.rekord); this.zapisz({ stan: 'wygrana', rekord, razy: this.zapis.razy + 1 }); this.znak(); yield* this.rozmowa(pierwszy ? K.NAGRODA : K.JESZCZE_RAZ); const kasa = portfel.raz('misja-protest', NAGRODA, 'Misja: protest o nic'), karta = this.g.karta('protest'); this.g.sound.menuDzwiek?.(); this.g.skate.ui.toast([kasa && `Nagroda: ${zl(NAGRODA)}`, karta && 'karta „Protest o nic”', `największy pochód: ${P.rekord}`].filter(Boolean).join(', ') + '.'); yield* this.czekaj(1.4); return true;
  }
}
