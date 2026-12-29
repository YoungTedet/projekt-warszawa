// Misja poboczna „Statysta”: na placu Defilad kręcą film, a reżyser bierze Oskara z ulicy. Sześć ujęć, każde głupsze: trzy pieszo (widać je z kamery filmowej) i trzy na desce, z sekwencją, którą trzeba wykonać.
// Rozmowy: ../scena.js, teksty: kwestie.js, zasady ujęć: scenariusz.js, miejsca: miejsce.js, plan i ekipa: plan.js, nagrania: nagranie.js, ekran: src/ui/misja-statysta.js. Opis: docs/misje.md.
import * as THREE from 'three';
import { B, nameOf } from '../../player/gamepad.js';
import { portfel } from '../../gracz/portfel.js';
import { DEFS } from '../../people/clips.js';
import { EkranStatysty } from '../../ui/misja-statysta.js';
import { howto } from '../../skate/tricks.js';
import { Scena, clamp, czasKwestii } from '../scena.js';
import { BLASK, BRYLA_KARTONOW, BRYLY, BRZEG, DESKA_LEZY, EKIPA, KAMERA, KARTONY, NAJAZD, OKRUSZKI, ROZMOWA, START, TOR, X0, Z0, ZNAK, kat, kurs, l, polozKlin, startStatysty, w, wKadrze } from './miejsce.js';
import { floodSpots } from '../../world/light.js';
import { BIEG, DUBLE, GUZIKI, KROK, PTAK, SCENA, UJECIE, nowe, przyKartonach, zaplata } from './scenariusz.js';
import { Nagranie } from './nagranie.js';
import { OSKAR, golab } from './pozy.js';
import { Plan } from './plan.js';
import { dajMine } from '../randka/mina.js';
import * as K from './kwestie.js';

const { PI, abs, atan, exp, hypot, max, min, sin, tan } = Math, WCZYTAJ = 95, WIDAC = 140, SLYCHAC = 32, WOLA_CO = 10, KLAPS_S = 1.25, los = (t) => t[Math.floor(Math.random() * t.length)];
const wybor = (t) => ({ wybor: t.map((p) => ({ kto: 'O', tekst: p.o, dalej: p.l ?? [], skutek: p, wynik: p })) }), ZBLIZENIE = [-3.4, 2.1, 33], MINA = { radosc: [OSKAR.radosc, 'smiech', [2.3, 0.9, 0, 0], 0.2], strach: [OSKAR.strach, null, [-0.6, 1.6, 1.5, 0], 1], rozpacz: [OSKAR.rozpacz, null, [-1.9, 0, 2, 0], 0.2], zdziwienie: [OSKAR.zdziwienie, null, [0, 1.5, 0, 1.3], 0.85] }, SPOKOJ = [0, 0, 0, 0]; // ruch ciała, nastrój, mimika (randka/mina.js), rozwarcie ust
const TWARZ = { szer: 7, nizej: 0.1 }, JASNIEJ = { day: 1.08, golden: 1.75, night: 1.2 }; // najazd na twarz: szerokość kadru w stopniach i o ile niżej celuje kamera; ekspozycja kamery filmowej, bo o złotej godzinie plan stoi w cieniu Pałacu

export class Statysta extends Scena {
  constructor(g, { odNowa = false } = {}) {
    super(g, 'statysta', K.IMIE, { stan: 'nowa', dubel: 0, ust: {}, ujecie: UJECIE, pierwsze: 0 }); this.zaczepni = { K: 'Reżyser' }; for (const [p, y, r, sila] of BLASK) { const [x, z] = w(...p); floodSpots.push(x, y, z, r, sila); } if (odNowa) this.zeruj(); this.es = new EkranStatysty(g.hud.root); this.nagrania = {}; this.J = null; this.gramy = false; this.wolaT = 2; this.mowiDo = 0; this.nieMa = this.zalatwione;
    this.bryly = BRYLY.map((b) => ({ ...b, zywy: true, off: true })); this.karton = { ...BRYLA_KARTONOW, off: true }; for (const b of [...this.bryly, this.karton]) g.collision.add(b); if (!this.nieMa) for (const p of Object.values(EKIPA)) g.walkers?.post(...w(...p), 0.7); this.znak();
  }
  get zalatwione() { return this.zapis.stan === 'zrobione'; }
  get wToku() { return this.gramy; }
  get dubel() { return DUBLE[this.zapis.dubel]; }
  zeruj() { this.zapisz({ stan: 'nowa', dubel: 0, ust: {}, ujecie: UJECIE, pierwsze: 0 }); }
  cel() { if (!this.gramy || this.J) return null; const [x, z] = w(...EKIPA.K); return { x, z, trasa: true, nazwa: 'Plan filmowy' }; }
  znak() { const m = this.g.minimap(), on = !this.zalatwione && !this.gramy; if (!m || this.znakOn === on) return; this.znakOn = on; m.znaki = m.znaki.filter((q) => q.id !== this.nazwa); if (on) m.znaki.push({ id: this.nazwa, x: X0, z: Z0, typ: '?' }); }
  menu() { const s = this.zapis.stan; return { label: 'Misja: Statysta', sub: this.zalatwione ? `Film „${this.zapis.tytul}” gotowy. Wybierz, żeby nakręcić go od nowa.` : 'Na placu Defilad kręcą film i szukają kogoś do tła.', value: this.J || this.scena ? 'trwa' : { nowa: 'nowa', trwa: `ujęcie ${this.zapis.dubel + 1} z ${DUBLE.length}`, zrobione: 'zaliczona' }[s], act: () => { const g = this.g; g.skate.menu.close(); if (this.scena) return; this.koniecJazdy(); if (this.zalatwione) { this.zeruj(); this.nieMa = false; this.nagrania = {}; this.gramy = false; } if (g.skate.active) g.toggleBoard(); g.goTo(...startStatysty()); } }; }

  // ---------- na ulicy ----------
  wczytaj() { return (this.praca ??= new Plan(this.g).wczytaj().then((p) => { this.plan = p; Object.assign(this.osoby, { K: p.osoby.K, J: p.osoby.J, B: p.osoby.B, L: p.osoby.L }); }).catch((e) => { console.warn('Statysta:', e.message); })); }
  krok(dt, me, deska) {
    this.znak(); this.podpowiedz = null; const d = hypot(me.x - X0, me.z - Z0), P = this.plan, stoi = !!P && !this.nieMa; if (d < WCZYTAJ && !this.nieMa) this.wczytaj(); for (const b of this.bryly) b.off = !stoi; this.karton.off = true; if (this.J) this.jazda(dt, me, deska); if (!P) return; P.root.visible = stoi && d < WIDAC; if (!P.root.visible) return;
    const { K: R, J } = this.osoby, oczy = [me.x, me.y + 1.6, me.z]; if (!this.J) { this.mowiDo -= dt; P.gra(null); const blisko = d < 22; for (const p of [R, J]) p.wzrok = blisko ? oczy : null; if (this.mowiDo <= 0) R.mowi = J.mowi = 0; if (!this.zalatwione && d < SLYCHAC && d > 9 && (this.wolaT -= dt) < 0) { this.wolaT = WOLA_CO; this.wola(los(this.zapis.stan === 'trwa' ? K.WOLA_ZNOWU : K.WOLA)); } }
    if (!this.J && !this.scena && P.ujecie && !P.reakcjaCo) P.naMiejsca(); P.krok(dt, d); const [x, z] = w(...EKIPA.K); if (!this.J && !(deska && me.v > 1.5) && abs(me.y) < 0.6 && hypot(me.x - x, me.z - z) < 3.2) this.podpowiedz = 'Reżyser';
  }
  wola(q) { const p = this.osoby[q.kto], dur = czasKwestii(q.tekst) + 0.5; this.mowiDo = dur; p.mowi = 1; if (q.kto === 'K') this.plan.krzyknij(dur); this.g.captions()?.bubbles.say({ key: 'statysta', group: 'statysta', kto: K.IMIE[q.kto], tekst: q.tekst, mood: 'krzyk', dur, src: () => { const [x, y, z] = p.oczy(); return { x, y, z, top: y + 0.24 }; } }); }
  // Co pół sekundy klatka z kamery filmowej trafia na podgląd reżysera.
  po(plotno) { if (!this.filmowa || !this.plan?.S || (this.podgladT = (this.podgladT ?? 0) - 1) > 0) return; this.podgladT = 30; this.plan.S.podejrzyj(plotno); }
  zagadaj() { if (!this.podpowiedz || this.scena || !this.plan || !this.g.body.gotowe) return false; this.podpowiedz = null; return this.wejdz(this.naPlanie()); }
  // Mimika Oskara: dokładana raz, w ciemności, bo shader postaci kompiluje się od nowa.
  mimika() { const f = this.g.body.full; if (this.mimikaKogo === f) return; this.mimikaKogo = f; this.mm = dajMine(f); f.mesh.material.needsUpdate = true; }
  grymas(dt, cel) { if (this.mm) for (let i = 0; i < 4; i++) this.mm[i] += (cel[i] - this.mm[i]) * (1 - exp(-dt * 11)); }
  wejdz(gen) { const [x, z] = w(...ROZMOWA), [a, b] = w(...DESKA_LEZY); this.plan.krzyk = 0; this.plan.naMiejsca(); return this.zacznij(gen, { z: this.osoby.K, stoi: [x, z], deska: { x: a, z: b, dir: 0.7 } }); }

  // ---------- scena ----------
  ruch(dt) { const P = this.plan; if (!this.filmowa) { for (const id of P.ujecie ? ['B', 'L'] : []) if (this.z !== this.osoby[id] && !this.osoby[id].mowi) this.osoby[id].wzrok = null; } P.krok(dt, 4); }
  zOczuOskara(dt) {
    if (!this.filmowa) return super.zOczuOskara(dt); const t = (this.drga = (this.drga ?? 0) + dt), k = (this.zbliz = (this.zbliz ?? 0) + ((this.zblizenie ?? 0) - (this.zbliz ?? 0)) * (1 - exp(-dt * 1.6))), [x, z] = w(...KAMERA.p), [a, b] = w(...KAMERA.cel.map((q, i) => q + (ZBLIZENIE[i] - q) * k)), c = this.g.camera, q = { p: [x, KAMERA.h + 0.004 * sin(t * 1.3), z], c: [a + 0.02 * sin(t * 0.7), KAMERA.celH, b + 0.02 * sin(t * 0.9)], fov: 0, obrot: [0, 0], bliska: 0.25 }, tw = this.replay ? this.replay.nag.twarz : null, na = this.replay ? tw?.blisko : this.naTwarz, gdzie = this.replay ? tw?.p : na && this.ja.usta(), e = (this.tw = (this.tw ?? 0) + ((na ? 1 : 0) - (this.tw ?? 0)) * (1 - exp(-dt * 7))); // na czas miny kamera gwałtownie najeżdża na twarz
    if (gdzie) this.twP = gdzie; if (e > 0.002 && this.twP) q.c = q.c.map((v, i) => v + (this.twP[i] - (i === 1 ? TWARZ.nizej : 0) - v) * e); const szer = KAMERA.szer + (ZBLIZENIE[2] - KAMERA.szer) * k; q.fov = (atan(tan(((szer + (TWARZ.szer - szer) * e) * PI) / 360) / c.aspect) * 360) / PI; return q;
  }
  swiatlo() { return this.filmowa ? JASNIEJ[this.g.sky.current.id] ?? 1.08 : super.swiatlo(); }
  // Obraz z kamery filmowej zamiast z oczu Oskara.
  kamerujemy(on) { this.filmowa = on; this.zblizenie = this.zbliz = this.tw = 0; this.naTwarz = false; // ujęcie z minami kończy się najazdem na Oskara
    this.od = null; this.widokZOczu = null; this.widokCiala(!on); this.plan.filmowo(on); this.obrot = [0, 0]; }
  kamera(dt) {
    const b = this.g.body, R = this.replay; if (R) { this.plan.gra(R.nag.film ? R.nag.film.teraz(R.nag.pokaz(R.t, b.full, b.root, this.klon)) : (R.nag.pokaz(R.t, b.full, b.root, this.klon), null)); } else if (this.nag && this.kreci) { b.root.updateMatrixWorld(true); this.nag.klatka(dt, b.full.data, b.root.matrixWorld, null, this.U.t, this.mm && this.U.miny ? { mina: [...this.mm], usta: b.full.a.open ?? 0, blisko: !!this.naTwarz, p: this.ja.usta() } : null); }
    if (R && this.mm) this.grymas(dt, R.nag.twarz?.mina ?? SPOKOJ);
    super.kamera(dt);
  }
  koniec() { this.replay = null; this.ja.rozdziaw = 0; this.ja.wzrok = null; if (this.mm) this.mm.fill(0); this.kreci = false; this.z = this.osoby.K; if (this.filmowa) this.kamerujemy(false); if (this.klon) this.klon.visible = false; this.es.pokaz(false); this.plan.naMiejsca(); super.koniec(); this.g.body.root.scale.setScalar(1); }
  poScenie() { const id = this.rusza; this.rusza = null; if (id) this.start(id); }
  poRozmowie() { return w(...KAMERA.cel); }
  // Odpowiedź Oskara zmienia ujęcie: jak ciasne są okna, ile jest do zrobienia i ile za to płacą.
  skutek(p) { if (!p?.skutek) return; const u = { ...this.zapis.ust }, s = p.skutek; if (K.KIM.includes(p)) u.kim = s; else if (s === 'spokojnie') u.spokojnie = true; else u[this.dubel.id] = s; this.zapisz({ ust: u }); }
  stuk(f, t, g, q = 2) { const S = this.g.sound; if (S.ctx) S.hit(f * (0.95 + Math.random() * 0.1), t, g, q, 'bandpass', { to: S.bus.deska }); }
  klapsuj() { this.es.klaps({ scena: SCENA, ujecie: this.zapis.ujecie, nazwa: `${this.dubel.nazwa}, reż. K. Klaps` }); }
  krzycz(powod) { const t = los(K.STOP[powod]); this.es.okrzyk(`STOP! ${t}`, K.IMIE.K, 'stop'); this.plan.krzyknij(1.3); this.plan.reakcja('stop'); this.zalam = 1.3; this.stuk(240, 0.25, 0.5, 1); this.g.controls.pad.rumble(0.7, 0.4, 180); }
  nastepne() { this.zapisz({ ujecie: this.zapis.ujecie + 1 }); this.zaRazem = false; }

  *naPlanie() {
    yield* this.czekaj(0.5); if (this.zalatwione) return yield* this.rozmowa(K.PO_WSZYSTKIM); this.gramy = true;
    if (this.zapis.stan === 'trwa') { yield* this.rozmowa(K.WRACA); if (!(yield* this.rozmowa([wybor(K.WRACA_WYBOR)]))?.tak) return; } else { yield* this.rozmowa(K.POCZATEK); yield* this.rozmowa([wybor(K.KIM)]); yield* this.rozmowa(K.JAGODA); this.zapisz({ stan: 'trwa' }); } yield* this.dalej();
  }
  // Kolejne ujęcia aż do pierwszego na desce (wtedy scena się kończy i zaczyna jazda) albo do premiery.
  *dalej() {
    for (;;) {
      const D = this.dubel; if (!D) return yield* this.final(); yield* this.rozmowa(K.PRZED[D.id]); yield* this.rozmowa([wybor(K.WYBOR[D.id])]); this.zaRazem = true; if (D.deska) { this.rusza = D.id; return yield* this.mrok(1); }
      if (!(yield* this.pieszo(D.id))) return; yield* this.poUjeciu(D.id);
    }
  }
  *poUjeciu(id) { this.naSwoje(); yield* this.mrok(0); yield* this.rozmowa(K.PO[id]); if (this.zaRazem) yield* this.rozmowa(K.PIERWSZE); this.zapisz({ dubel: this.zapis.dubel + 1, ujecie: this.zapis.ujecie + 1, pierwsze: this.zapis.pierwsze + this.zaRazem }); }
  // Z ekranu kamery z powrotem do rozmowy z reżyserem (w ciemności).
  naSwoje() { this.replay = null; this.ja.rozdziaw = 0; this.ja.nastroj = null; if (this.mm) this.mm.fill(0); this.es.pokaz(false); if (this.klon) this.klon.visible = false; this.kamerujemy(false); this.plan.naMiejsca(); this.plan.okruszki.forEach((o) => { o.visible = false; }); this.z = this.osoby.K; this.ekran.tryb('kino'); this.ekran.klawisze(null); this.stoje(...w(...ROZMOWA)); }

  // ---------- ujęcia pieszo ----------
  *pieszo(id) {
    const P = this.plan, ja = this.ja, ptak = id === 'golab', zPada = () => this.urzadzenie === 'pad', pad = (i, k) => (!zPada() ? k : typeof i === 'string' ? i : nameOf(this.g.controls.pad.kind, i));
    for (;;) {
      yield* this.mrok(1, 0.25); const U = (this.U = nowe(id, this.zapis.ust)), nag = (this.nag = new Nagranie()); nag.film = U.film; nag.rekwizyt = id === 'miny' ? 'czajnik' : null; let u = START, v = 0, faza = 0, idzie = 0, dziob = 0, mina = null, minaT = 0, k; const lewo = kat([1, 0], [0, 0]); let ang = lewo;
      const staje = () => { const [x, z] = w(u, TOR); Object.assign(ja, { x, y: 0, z, ang }); Object.assign(this.g.mover, { x, y: 0, z, vx: 0, vz: 0 }); }, chod = () => DEFS[abs(v) > 2 ? 'brisk' : 'walkM'].pose(((faza % 1) + 1) % 1), gol = (t) => golab(t, { faza, idzie, dziob });
      P.naMiejsca(true, nag.rekwizyt); P.klapnij(); this.kamerujemy(true); this.ekran.tryb('gra'); this.es.pokaz(true); if (id === 'miny') this.mimika(); ja.wzrok = null; ja.mowi = 0; ja.nastroj = null; ja.rozdziaw = 0; ja.robi(ptak ? gol : 'idle', 0); staje(); P.okruszki.forEach((o, i) => { o.visible = ptak && U.okruszki.some((q) => q.u === OKRUSZKI[i]); }); this.es.kadr({ scena: SCENA, ujecie: this.zapis.ujecie, t: 0 }); this.klapsuj(); yield* this.mrok(0, 0.3);
      yield* this.czekaj(KLAPS_S * 0.45 - 0.3 > 0 ? KLAPS_S * 0.45 - 0.3 : 0.05); this.stuk(1900, 0.05, 0.9, 1.2); yield* this.czekaj(KLAPS_S * 0.6); this.es.klaps(null); this.es.okrzyk('AKCJA!', K.IMIE.K); this.es.minaKlik = null; this.kreci = true; let r = null, akcja = 1;
      while (!r) {
        const dt = yield, we = this.we; if (we.menu || (we.b && id !== 'miny')) { this.kreci = false; this.es.okrzyk(null); if ((yield* this.wybor(['Gram dalej', 'Przerwa'], 0)) === 1) { yield* this.mrok(1); this.naSwoje(); return false; } this.kreci = true; continue; }
        const g = abs(we.lx) > 0.15 ? we.lx : 0, wolno = !(ptak && dziob > 0.05) && !(mina && minaT > 0), cel = wolno ? g * (ptak ? PTAK : we.bieg ? BIEG : KROK) : 0; v += (cel - v) * (1 - exp(-dt * (ptak ? 14 : 9))); if (abs(v) < 0.02) v = 0; u = clamp(u + v * dt, -13, START + 0.6); faza += (abs(v) * dt) / (ptak ? 0.62 : abs(v) > 2 ? 1.56 : 1.42); idzie += (clamp(abs(v) / 0.7) - idzie) * (1 - exp(-dt * 12)); if (abs(v) > 0.1) { const na = v < 0 ? lewo : lewo + PI, q = Math.atan2(Math.sin(na - ang), Math.cos(na - ang)); ang += q * (1 - exp(-dt * 10)); } else if (id === 'miny' && U.wszedl) { const na = kat([u, TOR], KAMERA.p), q = Math.atan2(Math.sin(na - ang), Math.cos(na - ang)); ang += q * (1 - exp(-dt * 7)); this.zblizenie = 1; }
        let nowa = null; if (id === 'miny') { const n = this.es.minaKlik ? GUZIKI.indexOf(this.es.minaKlik) : we.nr ? we.nr - 1 : zPada() ? (we.a ? 0 : we.b ? 1 : we.x ? 2 : we.y ? 3 : -1) : -1; this.es.minaKlik = null; if (n >= 0 && n < 4 && U.teraz) { nowa = GUZIKI[n]; mina = nowa; minaT = 1.9; [k, ja.nastroj] = MINA[nowa]; ja.robi(k, 0.2); this.stuk(900, 0.04, 0.3, 3); } }
        if (mina && (minaT -= dt) <= 0) { mina = null; ja.nastroj = null; } if (id === 'miny') { ja.rozdziaw = mina ? MINA[mina][3] : 0; this.grymas(dt, mina ? MINA[mina][2] : SPOKOJ); ja.wzrok = U.wszedl && abs(v) < 0.08 ? [w(...KAMERA.p)[0], KAMERA.h, w(...KAMERA.p)[1]] : null; this.naTwarz = !!mina || (!!U.teraz && abs(u - ZNAK) < 0.75 && abs(v) < 0.3); } if (!mina && !ptak) ja.robi(abs(v) > 0.08 ? (this.chodF ??= (t) => this.chodP(t)) : 'idle', 0.22); this.chodP = chod; staje();
        const dz = ptak && (we.a || this.mysz.klik); if (dz && U.dziob <= 0) this.stuk(1500, 0.03, 0.25, 3); r = U.krok(dt, { u, v, mina: nowa, dziobie: dz }); if (ptak) { dziob = U.dziob > 0 ? sin(PI * clamp(1 - U.dziob / 0.55)) : 0; P.okruszki.forEach((o, i) => { o.visible = U.okruszki.some((q) => q.jest && q.u === OKRUSZKI[i]); }); }
        const q = U.film.teraz(U.t); P.gra(q, ptak && (U.patrzy || U.uwaga) ? ja.oczy() : null); this.es.kadr({ scena: SCENA, ujecie: this.zapis.ujecie, t: U.t }); this.es.tasma(U.t, U.okna, q && this.napisz(q)); this.es.ty(wKadrze(u) > 5 ? 2 : wKadrze(u)); akcja -= dt;
        const m = id === 'miny' ? U.teraz : null; if (m) { this.es.okrzyk(m.tekst, K.IMIE.K); if (m !== this.bylaMina) { this.bylaMina = m; P.krzyknij(1.6); } } else if (ptak && U.patrzy) this.es.okrzyk('Zamrzyj! Ona patrzy!', 'Uwaga', 'stop'); else if (ptak && U.uwaga) this.es.okrzyk('Liliana się odwraca!', 'Uwaga', 'uwaga'); else if (akcja <= 0) this.es.okrzyk(null);
        if (id === 'miny') this.es.miny(GUZIKI.map((n, i) => ({ id: n, nazwa: K.MINY[n].nazwa, klawisz: pad([B.A, B.B, B.X, B.Y][i], String(i + 1)) })), !!m);
        this.ekran.klawisze(ptak ? [[pad('lewa gałka', 'A D'), 'dreptanie'], [pad(B.A, 'E'), `dziobnij, zostało ${U.zostalo}`]] : [[pad('lewa gałka', 'A D'), 'chodzenie'], [pad(B.L3, 'Shift'), 'bieg']]);
      }
      this.kreci = false; this.es.miny(null); this.es.ty(null); this.ekran.klawisze(null); if (r.co === 'dobrze') { this.nagrania[id] = nag; this.es.okrzyk('Mamy to!', K.IMIE.K, 'dobrze'); this.stuk(1300, 0.12, 0.4, 5); P.reakcja('dobrze', 2); if (!ptak && !mina) ja.robi('idle', 0.3); yield* this.czekaj(1.3); yield* this.mrok(1); return true; }
      if (!ptak) ja.robi('shrug', 0.25); v = 0; idzie = 0; this.krzycz(r.powod); this.nastepne(); for (let t = 0; t < 2.6; ) { t += yield; if (t > 0.6 && (this.we.a || this.mysz.klik)) break; if (t > 1.5 && t < 1.6) this.es.okrzyk(los(K.STOP_J).replace('{n}', this.zapis.ujecie), K.IMIE.J, 'uwaga'); }
    }
  }
  napisz(q) { return ((this.podpisy ??= new Map()).get(q) ?? (this.podpisy.set(q, { imie: K.IMIE[q.kto], tekst: q.tekst, slowo: q.slowo }), this.podpisy.get(q))); }

  // ---------- ujęcia na desce ----------
  start(id) {
    const S = this.g.skate, [x, z] = w(...NAJAZD); this.koniecJazdy(); this.J = { id }; this.zdejmijKlin = polozKlin(S.skater.kerbs); this.plan.kartony.visible = id === 'kartony'; this.zdarzenie = S.event; S.event = (t, d) => { this.zdarzenie.call(S, t, d); this.naDesce(t, d ?? {}); };
    S.goSpot({ id: 'statysta', name: 'Ujęcie na desce', text: this.jak(nowe(id, this.zapis.ust).kroki[0]), val: [() => 0, ''], start: [x, z, kurs(NAJAZD, [-10, TOR])] }); if (!S.active) return this.koniecJazdy(); this.es.pokaz(true); this.ujecieNaDesce();
  }
  // Podpowiedź na karcie: jak zrobić trik, który jest teraz w kolejce.
  jak(k) { const S = this.g.skate; return k ? (k.jak ? howto(k.jak, S.lab(), S.feetSide()) : 'Rozpędź się i wjedź prosto w stos kartonów.') : ''; }
  karta() { const S = this.g.skate, J = this.J, t = this.jak(J.U.kroki[J.U.ma]); if (S.spot?.id === 'statysta' && t && S.spot.text !== t) { S.spot.text = t; S.card(); } }
  ujecieNaDesce() { const J = this.J; Object.assign(J, { U: nowe(J.id, this.zapis.ust), nag: new Nagranie(), klaps: KLAPS_S, stuk: false, stop: 0, udane: 0, akcja: 1 }); J.nag.film = J.U.film; this.es.okrzyk(null); this.plan.naMiejsca(true); this.plan.klapnij(); this.plan.ulozKartony(); this.klapsuj(); this.karta(); }
  // Zdarzenia fizyki deski: triki, gleby i powrót na start.
  naDesce(t, d) {
    const J = this.J; if (!J?.U || J.wraca) return; if (t === 'wrocil') { if (J.udane || J.stop) return; this.nastepne(); return this.ujecieNaDesce(); } if (J.stop || J.udane) return; const s = this.g.skate.skater, [u, v] = l(d.x ?? s.x, d.z ?? s.z), r = J.U.zdarzenie(t, d, u, v); if (r) this.wynik(r);
  }
  wynik(r) {
    const J = this.J, s = this.g.skate.skater, P = this.plan; if (r.kartony) { P.zdziwieni(); P.rozrzuc(s.x, s.z, -sin(s.dir) * max(J.v ?? 0, 3), -Math.cos(s.dir) * max(J.v ?? 0, 3)); }
    if (r.co === 'krok') { this.karta(); this.stuk(1300, 0.08, 0.35, 5); this.es.okrzyk(J.id === 'kartony' ? 'A teraz w kartony!' : 'Pięknie! Dalej, dalej!', K.IMIE.K, 'dobrze'); J.akcja = 1.2; } else if (r.co === 'pozaKadrem') { this.es.okrzyk('Ładne, ale poza kadrem! Bliżej aktorów!', K.IMIE.K, 'uwaga'); J.akcja = 1.8; }
    else if (r.co === 'stop') { J.stop = r.powod === 'gleba' || r.kartony ? 2.7 : 2; this.krzycz(r.powod); } else { this.pokazListe(); J.udane = r.kartony ? 3 : 1.5; this.es.okrzyk('Mamy to!', K.IMIE.K, 'dobrze'); this.stuk(1300, 0.12, 0.45, 5); P.reakcja('dobrze', J.udane + 1.5); }
  }
  jazda(dt, me, deska) {
    const J = this.J, S = this.g.skate, s = S.skater, P = this.plan; if (!J.U || S.menu.open) return; const [u, v] = l(s.x, s.z);
    if (J.udane) { J.udane -= dt; if (deska) this.nagraj(dt); if (J.udane <= 0.02 && (!deska || s.state !== 'bail' || J.udane < -4)) { this.nagrania[J.id] = J.nag; J.udane = 0.01; const id = J.id; if (this.wejdz(this.poJezdzie(id))) this.koniecJazdy(); } return; }
    if (!deska && !J.stop) { this.krzycz('zszedl'); this.g.skate.ui.toast('Ujęcie przerwane. Wróć do reżysera, żeby zagrać dalej.'); this.koniecJazdy(); return setTimeout(() => { if (!this.J && !this.scena) this.es.pokaz(false); }, 2500); }
    if (J.stop) { J.stop -= dt; if (J.stop <= 0) { this.nastepne(); J.wraca = true; if (!S.active) { this.start(J.id); return; } S.back(); J.wraca = false; this.ujecieNaDesce(); } return; }
    if (J.klaps > 0) { const b = J.klaps; J.klaps -= dt; if (b > 0.68 && J.klaps <= 0.68) this.stuk(1900, 0.05, 0.9, 1.2); if (J.klaps <= 0) { this.es.klaps(null); this.es.okrzyk('AKCJA!', K.IMIE.K); } } else if ((J.akcja -= dt) <= 0) this.es.okrzyk(null);
    if (s.state !== 'bail') J.v = s.v; this.nagraj(dt); const r = J.U.krok(dt, { u, v }); if (r) this.wynik(r); else if (J.id === 'kartony' && s.state !== 'bail' && s.y < KARTONY.h && przyKartonach(u, v, 0.3) && s.v > 1.2) s.bail('Kartony'); P.gra(J.U.film.teraz(J.U.t));
    this.pokazListe();
  }
  pokazListe() { const J = this.J, S = this.g.skate; this.es.lista({ tytul: `Ujęcie ${this.zapis.ujecie}: ${this.dubel.nazwa}`, kroki: J.U.kroki, ma: J.U.ma, zostalo: 1 - J.U.t / J.U.koniec, podpowiedz: `Od nowa: ${S.lab().back}` }); }
  nagraj(dt) { const r = this.g.skate.rider; r.root.updateMatrixWorld(true); this.J.nag.klatka(dt, r.fig.data, r.fig.mesh.matrixWorld, r.board.matrixWorld, this.J.U.t); }
  koniecJazdy() { const S = this.g.skate; this.zdejmijKlin?.(); this.zdejmijKlin = null; if (this.zdarzenie) { S.event = this.zdarzenie; this.zdarzenie = null; } if (this.J && S.spot?.id === 'statysta') { S.spot = null; S.card(); } if (this.J) { this.es.lista(null); this.es.klaps(null); } this.J = null; }
  // Po udanej jeździe najpierw widać ją z kamery filmowej, potem reżyser mówi swoje i idzie się dalej.
  *poJezdzie(id) {
    this.od = null; this.ekran.ciemno(1); this.es.pokaz(true); this.es.okrzyk(null); const nag = this.nagrania[id]; yield; yield* this.odtworz(nag, this.poczatek(nag), min(nag.czas, this.poczatek(nag) + 7), true); yield* this.mrok(1, 0.2); this.plan.kartony.visible = false; yield* this.poUjeciu(id); yield* this.dalej();
  }
  // Odtwarza ciekawy kawałek: od wjazdu w kadr, a w długich ujęciach ostatnie sekundy.
  poczatek(nag) { return max(nag.od((x, z) => { const [u] = l(x, z); return u < BRZEG + 0.8; }), nag.czas - 7); }
  *odtworz(nag, od, dok, podglad = false) {
    const klon = (this.klon ??= this.deska()); this.plan.naMiejsca(true, nag.rekwizyt); this.kamerujemy(true); this.ekran.tryb('gra'); this.replay = { nag, t: od }; let kar = false; if (podglad) this.es.napis('tak to widzi kamera', ''); if (nag === this.nagrania.kartony) { this.plan.ulozKartony(); this.plan.kartony.visible = true; kar = true; } klon.visible = false; yield; yield* this.mrok(0, 0.25);
    while (this.replay.t < dok) { const dt = yield, R = this.replay; R.t += dt; const b = this.g.body.root.position; if (kar) { const [u, v] = l(b.x, b.z); if (przyKartonach(u, v, 0.2)) { kar = false; const n = kat([0, 0], [-1, 0]); this.plan.rozrzuc(b.x, b.z, Math.cos(n) * 4.5, sin(n) * 4.5); this.plan.zdziwieni(); this.stuk(170, 0.3, 0.8, 0.8); } } if (podglad) { this.es.kadr({ scena: SCENA, ujecie: this.zapis.ujecie, t: R.t }); this.ekran.dalej(this.dalejNapis()); } if (this.we.a || this.mysz.klik) { this.ekran.dalej(null); this.es.napis(null); return true; } } this.ekran.dalej(null); if (podglad) this.es.napis(null); return false;
  }
  // Kopia deski do odtwarzania nagrań, bo prawdziwa leży obok Oskara.
  deska() { const d = new THREE.Group(); d.name = 'deska z nagrania'; this.g.skate.rider.board.children.forEach((o) => { const kopia = (p) => { const q = p.isMesh ? new THREE.Mesh(p.geometry, p.material) : new THREE.Group(); q.position.copy(p.position); q.quaternion.copy(p.quaternion); q.scale.copy(p.scale); q.visible = p.visible; q.castShadow = p.castShadow; p.children.forEach((c) => q.add(kopia(c))); return q; }; d.add(kopia(o)); }); if (this.g.skate.rider.board.isMesh) d.add(new THREE.Mesh(this.g.skate.rider.board.geometry, this.g.skate.rider.board.material)); this.g.scene.add(d); return d; }

  // ---------- premiera ----------
  *final() {
    yield* this.rozmowa(K.TYTUL); const p = yield* this.rozmowa([wybor(K.TYTULY)]), tytul = p.tytul; yield* this.mrok(1); yield* this.premiera(tytul); this.naSwoje(); yield* this.mrok(0); yield* this.rozmowa(K.PREMIERA); yield* this.rozmowa([wybor(K.NAGRODA)]);
    const ile = zaplata(this.zapis.ust, this.zapis.pierwsze), nowe_ = portfel.raz('misja-statysta', ile, 'Misja: Statysta'), T = this.g.controls.telefon?.talia?.K, karta = !!T && !T.mam?.has('statysta'); T?.dodaj('statysta'); this.zapisz({ stan: 'zrobione', tytul }); this.gramy = false; this.znak(); this.g.skate.ui.toast(nowe_ || karta ? `${nowe_ ? `Zarobiłeś ${ile} zł. ` : ''}${karta ? 'Nowa karta w Twojej Talii: Statysta.' : ''}` : `Film „${tytul}” nakręcony od nowa.`);
  }
  // Gotowa scena: tytuł, po kawałku z każdego nagranego ujęcia i napisy końcowe. A albo spacja przeskakuje dalej.
  *premiera(tytul) {
    this.mimika(); this.es.pokaz(true); this.es.premiera(true); this.ekran.tryb('gra'); this.kamerujemy(true); this.es.napis('Kordian Klaps przedstawia', tytul, true); yield* this.pauza(2.6); const l_ = DUBLE.map((d) => this.nagrania[d.id]).filter(Boolean), n = K.NAPISY(tytul, this.zapis.ujecie - UJECIE);
    for (let i = 0; i < max(l_.length, 1); i++) { const q = l_[i], [a, b] = n[i % n.length]; this.es.napis(a, b); if (!q) { yield* this.pauza(2); continue; } const od = this.poczatek(q), dl = q.czas - od, od2 = q === this.nagrania.kartony || q === this.nagrania.sekwencja ? max(od, q.czas - 4.4) : od + max(0, min(dl - 3.6, dl * 0.35)); yield* this.odtworz(q, od2, min(q.czas, od2 + 3.6)); yield* this.mrok(1, 0.18); this.plan.kartony.visible = false; }
    this.replay = null; if (this.klon) this.klon.visible = false; this.es.napis('', 'Koniec', true); yield* this.pauza(1.6); this.es.premiera(false); this.es.napis(null);
  }
  *pauza(s) { for (let t = 0; t < s; ) { t += yield; if (t > 0.3 && (this.we.a || this.mysz.klik)) return; } }
}
