// Misja „Człowiek-Ściana”: Oskar pomaga BTN-owi wejść na hotel Mariola. Pięć części: winda (winda.js), Zenon (ochrona.js), ściana przez lornetkę (wspinanie.js, wspinaczka.js), wnętrze hotelu (pietro.js, gonitwa.js) i ucieczka (wozek.js).
// Części wpływają na siebie: co Oskar powie w recepcji i jak zagada ochroniarza, wraca później w hotelu. Rozmowy i kamera: ../scena.js, teksty: kwestie.js, miejsca: miejsce.js, wnętrza: hotel.js, wskaźniki: src/ui/misja-mariola.js. Opis: docs/misje.md.
import * as THREE from 'three';
import { B, nameOf } from '../../player/gamepad.js';
import { portfel, zl } from '../../gracz/portfel.js';
import { gracz } from '../../people/miasto.js';
import { STALI } from '../../people/obsada.js';
import { EkranMariola } from '../../ui/misja-mariola.js';
import { compile } from '../../world/shaders.js';
import { NEAR } from '../../ui/dymki.js';
import { Postac } from '../postac.js';
import { Scena, clamp, ease, czasKwestii } from '../scena.js';
import { chwyty } from './sciana.js';
import { zbudujScianke } from './scianka.js';
import { Sprzet, Mundur } from './sprzet.js';
import { wozekBagazowy } from './oslony.js';
import { Hotel } from './hotel.js';
import { SWIATLA } from './swiatla.js';
import { Wspinanie } from './wspinanie.js';
import { Szafa, KOL, RZ } from './winda.js';
import { Zagadywanie, KRYJOWKI } from './ochrona.js';
import { Pietro, SZ as SZ_P } from './pietro.js';
import { Gonitwa } from './gonitwa.js';
import { Wozek, trasa, naTrasie, DL as DL_W } from './wozek.js';
import { DEFS, palm } from '../../people/clips.js';
import * as P from './miejsce.js';
import * as K from './kwestie.js';

const { PI, sin, cos, hypot, min, max, abs, exp, atan2 } = Math, los = (l) => l[Math.floor(Math.random() * l.length)], WCZYTAJ = 130, WIDAC = 260, SLYCHAC = 26;
const NOWA = { etap: 0, polka: 0, upadki: 0, widziany: 0, podejrz: 0, alarmy: 0, wpadki: 0, lubi: 0, pomoc: null, zderzen: 0, zlapany: 0, proby: {} };
const KTO = { B: 'btn', Z: 'zenon', R: 'bozena', J: 'janusz', W: 'wrona', D: 'dariusz', G: 'gosc', H: 'spacerowiczka' };
const CZESCI = ['nowa', 'zepsuj windę', 'zagadaj ochronę', 'prowadź BTN-a po ścianie', 'znajdź pokój z BTN-em', 'przejmij radiowęzeł', 'uciekajcie z dachu', 'zaliczona'];
// Chód o prawdziwej długości kroku: faza rośnie od przebytej drogi (klipy chodu nie mają własnego czasu trwania).
const idzie = (o, ile, D = DEFS.walkM) => { o.faza = ((o.faza ?? 0) + ile / D.stride) % 1; o.robi((o.krokiem ??= () => D.pose(o.faza)), 0.25); };
// Poza za oknem: BTN wisi na parapecie. Poza w wózku: siedzi skulony pod ręcznikami, `p` = wychylenie.
const zaOknem = (t) => ({ hip: [0, 0.9, 0], pelvis: [0, 0.08, 0.02 * sin(t)], spine: [0, 0.1 + 0.012 * sin(t * 2.6), 0], chest: [0, 0.05, 0], head: [0, 0, 0], footL: { p: [0.16, 0.2, -0.17], yaw: 0.3, pitch: -0.1, pole: [0.8, 0.2, -0.6] }, footR: { p: [0.2, 0.34, 0.2], yaw: -0.3, pitch: -0.1, pole: [0.8, 0.2, 0.6] }, armL: { to: [0.37, 1.24, -0.27], pole: [-0.4, -0.5, -1], handM: palm(-1, [1, -0.1, 0.1], [0, -1, 0]) }, armR: { to: [0.37, 1.24, 0.27], pole: [-0.4, -0.5, 1], handM: palm(1, [1, -0.1, -0.1], [0, -1, 0]) } });
const wWozku = (t, p) => ({ hip: [-0.06, 0.12, p * 0.08], pelvis: [0, -0.1, p * 0.35], spine: [0, 0.22, p * 0.4], chest: [0, 0.16 + 0.012 * sin(t * 3), p * 0.35], head: [0, 0, 0], footL: { p: [0.27, 0.05, -0.12], yaw: 0, pitch: 0, pole: [1, 1.2, -0.1] }, footR: { p: [0.27, 0.05, 0.12], yaw: 0, pitch: 0, pole: [1, 1.2, 0.1] }, armL: { to: [0.16, 0.5, -0.3], pole: [-0.8, -0.2, -0.8], handM: palm(-1, [0.7, -0.6, 0], [0, -1, -0.2]) }, armR: { to: [0.16, 0.5, 0.3], pole: [-0.8, -0.2, 0.8], handM: palm(1, [0.7, -0.6, 0], [0, -1, 0.2]) } });

export class Mariola extends Scena {
  constructor(g, { odNowa = false } = {}) {
    super(g, 'mariola', K.IMIE, NOWA); this.zaczepni = { B: K.IMIE.B, Z: K.IMIE.Z }; if (odNowa) this.zapisz(NOWA); this.em = new EkranMariola(g.hud.root); this.root = new THREE.Group(); this.root.name = 'misja przy hotelu Mariola'; this.root.visible = false; this.root.userData.place = 'both'; g.scene.add(this.root); this.wolaT = 2; this.mowiDo = 0; this.tu = new Map(); this.padByl = []; this.pada = []; this.gdzie = 'miasto'; this.kolejka = [];
    this.punkt = { x: 0, z: 0, y: 1.6, mowi: 0, wzrok: null, nastroj: null, co: 'idle', robi() {}, oczy() { return [this.x, this.y, this.z]; } }; const kw = (f, r, a, b) => [[-a, -b], [a, -b], [a, b], [-a, b]].map(([p, q]) => P.zWejscia(f + p, r + q));
    this.bryly = [['BTN', 1.8, kw(...P.BTN_CZEKA, 0.24, 0.24)], ['Zenon', 1.85, kw(...P.ZENON, 0.26, 0.26)], ...P.ZASLONY.map((r) => ['wózek bagażowy', 1.9, kw(P.F_ZASLONY, r, 0.36, 0.76)])].map(([id, y1, r]) => { const b = { id: `Mariola: ${id}`, y0: 0, y1, rings: [r], zywy: true, off: true }; g.collision.add(b); return b; }); if (!this.wygrana) { g.walkers?.post(...P.zWejscia(...P.BTN_CZEKA), 0.6); g.walkers?.post(...P.zWejscia(...P.ZENON), 0.6); for (const r of P.ZASLONY) g.walkers?.post(...P.zWejscia(P.F_ZASLONY, r), 1); for (const [[a, b], [c, d]] of [[P.ZENON, P.ROZMOWA_Z], [P.BTN_CZEKA, P.ROZMOWA_B]]) g.walkers?.post(...P.zWejscia((a + c) / 2, (b + d) / 2), 0.9); /* nikt nie przechodzi między rozmówcami */ } this.znak();
  }
  get wygrana() { return this.zapis.etap >= 7; }
  get wToku() { return this.zapis.etap > 0 && !this.wygrana; }
  cel() { const e = this.zapis.etap; if (!e || this.wygrana) return null; const [x, z] = e === 1 || e >= 4 ? P.DRZWI_G : e === 2 ? P.zWejscia(...P.ROZMOWA_B) : P.LORNETKA; return { x, z, trasa: true, nazwa: e === 3 ? 'Miejsce z widokiem na ścianę' : e === 2 ? 'BTN' : 'Hotel Mariola' }; }
  znak() { const m = this.g.minimap(), on = !this.zapis.etap; if (!m || this.znakOn === on) return; this.znakOn = on; m.znaki = m.znaki.filter((q) => q.id !== 'mariola'); const [x, z] = P.zWejscia(...P.BTN_CZEKA); if (on) m.znaki.push({ id: 'mariola', x, z, typ: '?' }); }
  menu() { const e = this.zapis.etap; return { label: 'Misja: Człowiek-Ściana', sub: this.wygrana ? 'BTN wszedł na Mariolę i uciekł. Wybierz, żeby zagrać tę misję od nowa.' : e ? `Teraz: ${CZESCI[e]}. Wybierz, żeby stanąć pod hotelem.` : 'BTN chce wejść po ścianie na hotel Mariola i szuka pomocnika.', value: this.wygrana ? 'zaliczona' : e ? `część ${min(5, e < 4 ? e : e < 6 ? 4 : 5)} z 5` : 'nowa', act: () => { const g = this.g; g.skate.menu.close(); if (this.scena) return; if (this.wygrana) this.odNowa(); if (g.skate.active) g.toggleBoard(); g.goTo(...P.startMariola()); } }; }
  odNowa() { this.zapisz(NOWA); if (this.gotowy) this.wMiescie(); this.znak(); }

  // ---------- wczytanie ----------
  async osoba(k) { if (this.osoby[k]) return this.osoby[k]; const f = await gracz(STALI[KTO[k]], this.g.renderer), kto = new Postac(f), grupa = new THREE.Group(); if (k === 'B') f.a.tall = 0.95; f.mesh.name = `Mariola: ${KTO[k]}`; f.mesh.frustumCulled = false; grupa.add(f.mesh); grupa.visible = false; this.root.add(grupa); kto.grupa = grupa; if (k === 'B') this.sprzet = new Sprzet(kto, grupa); if (k === 'Z') kto.mundur = new Mundur(kto, grupa); if (k === 'W') kto.mundur = new Mundur(kto, grupa, { kolor: '#16264a', pas: '#eef0f2', tekst: 'POLICJA' }); this.osoby[k] = kto; return kto; }
  gotuj(l, scena) { const { renderer, camera } = this.g, s = []; for (const o of l) o.traverse((q) => { if (q.isMesh) s.push(q); }); return compile(renderer, s, camera, scena, this.g.target()); }
  async wczytaj() {
    await this.osoba('B'); await this.osoba('Z'); this.chwyty = chwyty(); const w = (this.scianka = zbudujScianke(this.chwyty)); w.position.set(...P.naScianie(0, 0, 0)); w.rotation.y = atan2(-P.PRAWO[1], P.PRAWO[0]); this.root.add(w); this.zaslony = P.ZASLONY.map((r, i) => { const m = wozekBagazowy(i), [x, z] = P.zWejscia(P.F_ZASLONY, r); m.position.set(x, 0, z); m.rotation.y = w.rotation.y; this.root.add(m); return m; }); this.wMiescie(); this.zyje(0.05); await this.gotuj([this.root], this.g.scene); this.gotowy = true;
  }
  wczytajHotel() { return (this.pracaH ??= (async () => { const h = await new Hotel(this.g.renderer).wczytaj(); for (const k of 'RJWDGH') await this.osoba(k); h.ustawTrase(trasa()); for (const k in h.plany) h.plany[k].visible = true; await this.gotuj([h.scene, ...Object.values(this.osoby).map((o) => o.grupa)], h.scene); for (const k in h.plany) h.plany[k].visible = false; this.hotel = h; return h; })().catch((e) => { console.warn('Hotel Mariola:', e.message); this.pracaH = null; })); }
  // Ustawia osobę: w mieście albo na planie hotelu (wtedy x, z w osiach planu).
  daj(k, gdzie, x, y, z, ang, co = 'idle', czas = 0) { const o = this.osoby[k]; if (!o) return null; if (gdzie === null) { o.grupa.visible = false; this.tu.delete(k); return o; } const m = gdzie === 'miasto', p = m ? [x, y, z] : this.hotel.swiat(gdzie, x, y, z), g = m ? this.root : this.hotel.scene; if (o.grupa.parent !== g) g.add(o.grupa); o.grupa.visible = true; o.staw(...p, ang); o.robi(co, czas); o.mowi = 0; o.nastroj = null; o.wzrok = null; this.tu.set(k, o); return o; }
  chowaj(...l) { for (const k of l.length ? l : Object.keys(this.osoby)) this.daj(k, null); }
  // Kto stoi przed hotelem, gdy nie trwa scena.
  wMiescie() {
    const e = this.zapis.etap; this.chowaj(); if (this.sprzet) this.sprzet.yerba.visible = false; if (this.wygrana) return; const n = (f, r, c, d) => P.przodem(P.zWejscia(f, r), P.zWejscia(c, d)), [zx, zz] = P.zWejscia(...P.ZENON); this.daj('Z', 'miasto', zx, 0, zz, n(...P.ZENON, 20, 0)); if (e < 3) { const [x, z] = P.zWejscia(...P.BTN_CZEKA); this.daj('B', 'miasto', x, 0, z, n(...P.BTN_CZEKA, ...P.ROZMOWA_B)); } else if (e === 3) { const p = P.naScianie(0.3, 0, 0.7); this.daj('B', 'miasto', ...p, P.DO_SCIANY + PI); }
  }
  zyje(dt) { this.scianka?.userData.krok(dt); for (const [k, o] of this.tu) { o.krok(dt); o.naScene(o.grupa); if (k === 'B') this.sprzet.krok(); o.mundur?.krok(); } }
  krok(dt, me, deska) {
    this.znak(); this.podpowiedz = null; const [bx, bz] = P.zWejscia(...P.BTN_CZEKA), d = hypot(me.x - bx, me.z - bz), e = this.zapis.etap; this.root.visible = !!this.gotowy && d < WIDAC && !(this.wygrana && d > 60 && false); if (d < WCZYTAJ && !this.praca) this.praca = this.wczytaj().catch((q) => { console.warn('Człowiek-Ściana:', q.message); this.proby = (this.proby ?? 0) + 1; if (this.proby < 4) setTimeout(() => { this.praca = null; }, 3000 * this.proby); });
    this.bryly.forEach((b, i) => { b.off = !this.gotowy || this.wygrana || (i === 0 && e > 2); }); if (this.zaslony) for (const m of this.zaslony) m.visible = !this.wygrana; if (!this.gotowy || !this.root.visible) return; if (e && d < 110 && !this.wygrana) this.wczytajHotel(); if (d < 90 || e === 3) this.zyje(dt); if (this.wygrana) return;
    const { B: b, Z: z } = this.osoby, oczy = [me.x, me.y + 1.6, me.z]; this.mowiDo -= dt; b.mowi = this.mowiDo > 0 ? 1 : 0; b.wzrok = e < 3 && d < 14 ? oczy : null; z.wzrok = hypot(me.x - z.x, me.z - z.z) < 7 ? oczy : null; const stoi = !(deska && me.v > 1.5) && abs(me.y) < 0.7;
    if (e < 3 && d < SLYCHAC && d > 3 && (this.wolaT -= dt) < 0) { this.wolaT = 11 + Math.random() * 5; this.wola(e ? K.WRACASZ[e][0] : los(K.WOLA)); } if (!stoi) return; const blisko = ([x, y], r) => hypot(me.x - x, me.z - y) < r;
    if (e < 3 && d < 2.7) this.podpowiedz = K.IMIE.B; else if ((e === 1 || e >= 4) && blisko(P.DRZWI_G, 2.6)) this.podpowiedz = { co: e === 1 ? 'wejdź' : 'wejdź', kto: 'Hotel Mariola' }; else if (e === 3 && blisko(P.LORNETKA, 3.2)) this.podpowiedz = { co: 'weź', kto: 'lornetkę' }; else if (hypot(me.x - z.x, me.z - z.z) < 2.3) this.podpowiedz = K.IMIE.Z;
  }
  wola(q) { const dur = czasKwestii(q.tekst) + 0.5, n = this.g.captions(), m = this.g.mover; this.mowiDo = dur; if (n && hypot(m.x - this.osoby.B.x, m.z - this.osoby.B.z) < NEAR) n.bubbles.say({ key: 'mariola', group: 'mariola', kto: K.IMIE.B, tekst: q.tekst, dur, src: () => { const [x, y, z] = this.osoby.B.oczy(); return { x, y, z, top: y + 0.24 }; } }); }

  // ---------- drobiazgi ----------
  stuk(f, t, g, q = 2, delay = 0) { const S = this.g.sound; if (S.ctx) S.hit(f * (0.94 + Math.random() * 0.12), t, g, q, 'bandpass', { delay }); }
  wiatr(s, g = 0.35) { const S = this.g.sound; if (S.ctx) for (let i = 0; i < 4; i++) S.hit(260 + i * 90, s * 0.6, g * 0.6, 0.6, 'bandpass', { delay: i * s * 0.18 }); }
  nuta(f, t, g, delay = 0, type = 'triangle') { const S = this.g.sound; if (S.ctx) S.tone(f, t, g, { delay, type }); }
  dlaElizy(n = 9) { [659, 622, 659, 622, 659, 494, 587, 523, 440].slice(0, n).forEach((f, i) => this.nuta(f, 0.3, 0.16, i * 0.17)); } // Beethoven, domena publiczna
  drga(m, ms) { this.g.controls.pad.rumble(m, m * 0.6, ms); }
  przycisk(i, k) { return this.urzadzenie === 'pad' ? nameOf(this.g.controls.pad.kind, i) : k; }
  hit(i) { return !!this.pada[i] && !this.padByl[i]; }
  na(i) { return !!this.pada[i]; }
  wejscie(dt) { const w = super.wejscie(dt), b = this.g.controls.pad.raw?.buttons ?? []; this.padByl = this.pada; this.pada = [...b].map((q) => q.value > 0.4); return w; }
  klasa(...l) { const e = this.ekran.el; for (const k of ['w-lornetce', 'przy-zenonie', 'nisko', 'przy-ekranie', 'przy-wozku']) e.classList.toggle(k, l.includes(k)); }
  // Krótkie zdanie w trakcie gry, bez zatrzymywania jej.
  wtrac(kto, tekst) { const m = kto === 'O' ? this.ja : this.osoby[kto]; if (this.wtracil?.m) this.wtracil.m.mowi = 0; this.wtracil = { m: this.tu.has(kto) ? m : null, t: czasKwestii(tekst) }; if (this.wtracil.m) this.wtracil.m.mowi = 1; this.ekran.mowa(kto, this.imiona[kto], tekst); return this.wtracil.t; }
  cicho() { if (!this.wtracil) return; if (this.wtracil.m) this.wtracil.m.mowi = 0; this.wtracil = null; this.ekran.mowa(null); }
  // Rozmowa przez słuchawkę: nikt nie stoi przed Oskarem, więc kamera zostaje, gdzie jest.
  *telefon(l) { for (const q of l) { this.ekran.mowa(q.kto, this.imiona[q.kto], q.tekst); for (let t = 0; t < czasKwestii(q.tekst); ) { this.ekran.dalej(this.dalejNapis()); t += yield; if (t > 0.25 && (this.we.a || this.mysz.klik)) break; } this.ekran.dalej(null); this.ekran.mowa(null); yield* this.czekaj(0.12); } }
  skutek(s) { const Z = this.zapis; if (s === 'kontrola') this.zapisz({ podejrz: Z.podejrz + 1, recepcja: s }); else if (s === 'serwis' || s === 'toaleta') this.zapisz({ recepcja: s }); else if (['yerba', 'magnezja', 'martwi'].includes(s)) this.zapisz({ pomoc: s }); }
  proba(n) { const p = { ...this.zapis.proby, [n]: (this.zapis.proby[n] ?? 0) + 1 }; this.zapisz({ proby: p }); return p[n]; }
  razy(n) { return this.zapis.proby[n] ?? 0; }

  // ---------- gdzie jest Oskar ----------
  // Ciało gracza stoi w hotelu albo w mieście; w hotelu mover zostaje przed drzwiami.
  doHotelu(plan, x, z, yaw = 0) { const h = this.hotel; if (this.gdzie !== 'hotel') { this.gdzie = 'hotel'; h.scene.add(this.g.body.root); this.root.visible = false; } this.plan = plan; h.pokaz(plan, SWIATLA[plan]); Object.assign(h, { x, z, yaw, pitch: -0.05, vx: 0, vz: 0 }); this.widokZOczu = null; this.od = null; this.wlasny = null; this.staje(); }
  staje() { const h = this.hotel, p = h.swiat(this.plan, h.x, 0, h.z); this.ja.staw(...p, -h.yaw - PI / 2); this.ja.robi('listen', 0); this.widokZOczu = null; }
  doMiasta(x, y, z, na) { const g = this.g; if (this.gdzie === 'hotel') { this.gdzie = 'miasto'; this.plan = null; g.scene.add(g.body.root); } this.root.visible = true; this.poziom = y; Object.assign(this.punkt, { x: na[0], z: na[1], y: y + 1.6 }); this.z = this.punkt; Object.assign(g.mover, { x, y, z, vx: 0, vz: 0, vy: 0 }); this.ja.staw(x, y, z, P.przodem([x, z], na)); this.ja.robi('listen', 0); this.widokZOczu = null; this.od = null; this.wlasny = null; }
  zOczuOskara(dt) { if (this.wlasny) { this.g.body.root.visible = false; return this.wlasny(dt); } this.g.body.root.visible = true; return super.zOczuOskara(dt); }
  swiatlo() { return this.gdzie === 'hotel' ? 1 : this.kadr === 'lornetka' ? 1.12 : super.swiatlo() * (this.poziom > 100 ? 1.9 : 1); }
  kamera(dt) { super.kamera(dt); this.poKamerze?.(dt); }
  ruch(dt) { if (this.wtracil && (this.wtracil.t -= dt) < 0) this.cicho(); this.wKlatce?.(dt); this.zyje(dt); }
  rysuj(post, sky) { if (this.gdzie !== 'hotel') return false; this.hotel.kino = this.ekran.el.classList.contains('kino'); this.hotel.rysuj(post, sky.current.id); return true; }
  stoje(x, z) { super.stoje(x, z); }
  poRozmowie() { return this.dokad ?? null; }
  sprzataj() { this.cicho(); this.wlasny = this.poKamerze = this.wKlatce = null; this.kadr = null; this.chodzi = false; this.em.pokaz(false); this.klasa(); this.ekran.klawisze(null); this.ekran.odpowiedzi(null); this.ekran.stan(null); this.g.body.root.visible = true; }
  // Pauza: Start na padzie, P albo Esc. Zatrzymuje całą scenę, a wyjście zostawia zapisany etap.
  klatka(dt) {
    if (this.pauza) { this.dt = dt; this.we = this.wejscie(dt); const r = this.pauza.next(dt), e = this.ekran.el.classList; this.mysz.klik = this.mysz.puszczone = false; if (r.done) { this.pauza = null; e.remove('pauza'); this.trzymane.clear(); if (r.value === 1) { this.koniec(); this.g.skate.ui.toast('Postęp jest zapisany. Wróć przed hotel, kiedy zechcesz.'); } } return; }
    super.klatka(dt); const w = this.we, e = this.ekran.el.classList; if (this.scena && e.contains('gra') && (w.menu || (w.b && this.urzadzenie !== 'pad' && this.plan !== 'szafa' && !this.ekran.opcje.length && this.kadr !== 'lornetka'))) { e.add('pauza'); this.pauza = this.wybor(['Graj dalej', 'Wyjdź z misji'], 0); }
  }
  // Koniec sceny: gracz stoi w mieście, a przed hotelem wszystko jest tak, jak każe etap.
  koniec() { this.sprzataj(); if (this.gdzie === 'hotel') { const [x, z] = P.zWejscia(...P.WYJSCIE); this.doMiasta(x, 0, z, P.zWejscia(24, -3)); } this.g.pora?.(null); this.wMiescie(); super.koniec(); this.poziom = 0; this.dokad = null; }
  naUlice(f = P.WYJSCIE, na = [24, -3]) { this.sprzataj(); const [x, z] = P.zWejscia(...f); this.dokad = P.zWejscia(...na); this.doMiasta(x, 0, z, this.dokad); }

  // ---------- wejście w scenę ----------
  zagadaj() {
    const p = this.podpowiedz, e = this.zapis.etap; if (!p || this.scena || !this.gotowy) return false; const zM = (f, r) => P.zWejscia(f, r); this.dokad = null; this.poziom = 0;
    if (p === K.IMIE.Z) { const [x, z] = zM(...P.ROZMOWA_Z); return this.start(this.mijaZenona(), { z: this.osoby.Z, stoi: [x, z] }); } if (p === K.IMIE.B) return this.start(this.uBtna(), { z: this.osoby.B, stoi: zM(...P.ROZMOWA_B) });
    if (e === 3) { Object.assign(this.punkt, { x: P.O[0], z: P.O[1], y: P.Y0 + 6 }); return this.start(this.lornetka(), { z: this.punkt, stoi: P.LORNETKA }); } if (!this.hotel) { this.g.skate.ui.toast('Portier szuka klucza do drzwi. Spróbuj za chwilę.'); this.wczytajHotel(); return false; }
    Object.assign(this.punkt, { x: P.DRZWI[0], z: P.DRZWI[1], y: 1.6 }); return this.start(e === 1 ? this.czescWinda() : this.wHotelu(), { z: this.punkt, stoi: P.DRZWI_G });
  }
  start(gen, o) { this.podpowiedz = null; const [x, z] = o.stoi, ok = this.zacznij(gen, { ...o, deska: { x: x + 1, z: z + 0.7, dir: 0.6 } }); if (ok) { this.em.pokaz(true); this.padByl = this.pada = []; } return ok; }

  // ---------- 0. pod hotelem ----------
  *mijaZenona() { yield* this.czekaj(0.4); yield* this.kwestia(this.zapis.etap ? { kto: 'Z', tekst: 'Dobry wieczór. Wejście jest otwarte.' } : { kto: 'Z', tekst: 'Dobry wieczór. Witam w Marioli.' }); }
  *uBtna() {
    const e = this.zapis.etap; yield* this.czekaj(0.5); this.wczytajHotel(); if (!e) { if (!this.zapis.gadal) { yield* this.rozmowa(K.POCZATEK); this.zapisz({ gadal: true }); } else yield* this.rozmowa(K.WRACASZ[0]); if ((yield* this.rozmowa(K.PLAN)) !== 'tak') return; this.zapisz({ etap: 1 }); this.znak(); this.g.skate.ui.toast('Wejdź do hotelu Mariola i zepsuj windę.'); return; }
    if (e === 1) { yield* this.rozmowa(K.WRACASZ[1]); return; } yield* this.rozmowa(this.razy('zenon') ? K.WRACASZ[2] : K.DO_BTN); if ((yield* this.rozmowa([K.GOTOW])) !== 'tak') return; yield* this.czescZenon();
  }

  // ---------- chodzenie po hotelu ----------
  // cele: () => [{ id, x, z, r, tekst }]. Zwraca id celu, przy którym gracz nacisnął A. `co(dt)` działa w każdej klatce i może zwrócić własny wynik.
  *chodz(cele, { wypchnij, co = null, notatki = null } = {}) {
    const h = this.hotel; this.ekran.tryb('gra'); this.klasa('nisko'); this.chodzi = true; this.g.controls.lock?.(); this.wlasny = () => h.oko(); let w = null; for (; !w; ) {
      const dt = min(0.05, yield); h.rozejrzyj(this.we, dt); const d = h.idz(this.we, dt, wypchnij); this.krokow = (this.krokow ?? 0) + d; if (this.krokow > 0.78) { this.krokow = 0; this.stuk(this.plan === 'pietro' ? 160 : 520, 0.05, 0.12, 1); }
      let best = null, bd = 9; for (const c of cele()) { const dx = c.x - h.x, dz = c.z - h.z, e = hypot(dx, dz), p = (-sin(h.yaw) * dx - cos(h.yaw) * dz) / (e || 1); if (e < (c.r ?? 1.7) && p > 0.2 && e < bd) { bd = e; best = c; } } this.em.celownik(true, best && `${this.przycisk(B.A, 'E')}: ${best.tekst}`); if (notatki) this.em.notatki(...notatki()); this.ekran.klawisze([[this.urzadzenie === 'pad' ? 'lewa gałka' : 'WASD', 'idź'], [this.urzadzenie === 'pad' ? 'prawa gałka' : 'mysz', 'rozejrzyj się'], [this.urzadzenie === 'pad' ? nameOf(this.g.controls.pad.kind, B.L3) : 'Shift', 'szybciej']]);
      w = co?.(dt) ?? null; if (!w && best && (this.we.a || this.mysz.klik)) w = best.id;
    }
    this.em.celownik(false); this.ekran.klawisze(null); this.chodzi = false; document.exitPointerLock?.(); this.cicho(); this.staje(); this.wlasny = null; return w;
  }
  rozmawiaZ(k) { const o = this.osoby[k]; this.z = o; const h = this.hotel; this.ja.ang = P.przodem([this.ja.x, this.ja.z], [o.x, o.z]); h.yaw = -this.ja.ang - PI / 2; this.widokZOczu = null; this.ekran.tryb('kino'); this.klasa(); o.wzrok = this.ja.oczy(); }

  // ---------- 1. winda ----------
  *czescWinda() {
    const h = this.hotel, T = this.zapis; yield* this.mrok(1); this.chowaj(); this.doHotelu('hol', -0.4, -1.0, 0.25); this.daj('R', 'hol', 3.5, 0, -7.1, PI / 2, 'idle'); this.daj('G', 'hol', -2.6, 0, -8.9, -PI / 2, 'phone'); this.wlasny = () => h.oko(); yield; yield* this.mrok(0); let gadal = !!T.recepcja, S = null, licz = 0;
    for (;;) {
      const w = yield* this.chodz(() => [!gadal && { id: 'R', x: 3.5, z: -6.1, r: 2.3, tekst: 'podejdź do recepcji' }, { id: 'M', x: -6.9, z: -8.6, r: 1.7, tekst: 'maszynownia' }, { id: 'W', x: -2.9, z: -11, r: 1.6, tekst: 'wezwij windę' }, { id: 'S', x: -6.9, z: -4.9, r: 1.5, tekst: 'schody' }, { id: 'X', x: 0, z: 0.2, r: 1.1, tekst: 'wyjdź z hotelu' }].filter(Boolean), { wypchnij: (x, z) => h.wypchnijHol(x, z), co: (dt) => { licz += dt; this.ekran.stan(gadal ? 'Znajdź maszynownię: drzwi po lewej' : 'Porozmawiaj z panią z recepcji', 'on'); this.osoby.R.wzrok = this.oczyH(); return null; } }); this.ekran.stan(null);
      if (w === 'X') { yield* this.mrok(1); this.naUlice(); yield; yield* this.mrok(0); return; }
      if (w === 'R') { this.rozmawiaZ('R'); yield* this.rozmowa(K.RECEPCJA); gadal = true; continue; }
      if (w === 'W') { this.dlaElizy(5); this.wtrac('O', 'Jeździ. Jeszcze.'); continue; } if (w === 'S') { this.wtrac('O', 'Czterdzieści pięter schodami? Może innym razem.'); continue; }
      if (!gadal) { this.rozmawiaZ('R'); yield* this.kwestia({ kto: 'R', tekst: 'Halo, proszę pana! Najpierw do mnie!' }); yield* this.rozmowa(K.RECEPCJA); gadal = true; }
      const r = yield* this.szafa((S ??= new Szafa())); if (r === 'gotowe') break; yield* this.mrok(1); this.chowaj('J'); this.doHotelu('hol', -5.6, -8.0, -PI / 2 - 0.5); this.daj('R', 'hol', 3.5, 0, -7.1, PI / 2, 'idle'); this.wlasny = () => h.oko(); yield; yield* this.mrok(0);
    }
    yield* this.windaPada(); this.zapisz({ etap: 2 }); yield* this.mrok(1); this.naUlice([15.5, -5.2], P.BTN_CZEKA); this.wMiescie(); this.z = this.osoby.B; yield; yield* this.mrok(0); this.g.skate.ui.toast('Winda nie działa. Wróć do BTN-a.');
  }
  oczyH() { const h = this.hotel; return h.swiat(this.plan, h.x, 1.6, h.z); }
  // Szafa sterownicza: zwraca 'gotowe', 'wyszedl' albo 'wyrzucony'.
  *szafa(S) {
    const h = this.hotel; yield* this.mrok(1); this.doHotelu('szafa', 0, 1.05, 0); this.chowaj(); let t = 0, obrot = null, wycie = 0, przyszedl = false, ost = false, zostalo = this.zapis.recepcja === 'kontrola' ? 60 : 85; const kadr = () => ({ p: h.swiat('szafa', 0, 1.52, 1.02), c: h.swiat('szafa', 0.12, 1.49, -0.8), fov: 56, obrot: [0, 0], bliska: 0.05 }); this.wlasny = kadr; this.ekran.tryb('gra'); this.klasa('nisko'); h.rysujSzafe(S, 0); yield; yield* this.mrok(0); yield* this.telefon(K.SZAFA);
    for (;;) {
      const dt = min(0.05, yield), w = this.we; t += dt; if (obrot && (obrot.t += dt / 0.14) >= 1) obrot = null; if (w.dx || w.dy) { S.idz(w.dx, -w.dy); this.stuk(1400, 0.03, 0.12, 3); } let n = w.a ? 1 : w.x ? 3 : 0; if (this.urzadzenie === 'mysz') { const k = this.kostka(); if (k) { S.x = k[0]; S.y = k[1]; if (this.mysz.klik) n = 1; } }
      if (n) { const k = S.y * KOL + S.x, q = S.kreci(n); obrot = { k, n: n === 3 ? -1 : 1, t: 0 }; this.stuk(900, 0.05, 0.3, 4); this.drga(0.25, 40); if (q.nowe) { this.nuta(784, 0.18, 0.2); this.nuta(1047, 0.25, 0.2, 0.09); } if (q.alarm) { wycie = 1.6; zostalo -= 12; this.zapisz({ alarmy: this.zapis.alarmy + 1 }); this.drga(1, 500); this.wtrac('R', los(K.ALARM).tekst); } if (q.gotowe) break; }
      if (S.alarm && (wycie -= dt) < 1.6 - 0.45) { wycie = 1.6; this.nuta(880, 0.2, 0.14, 0, 'square'); this.nuta(660, 0.2, 0.14, 0.22, 'square'); } h.rysujSzafe(S, t, obrot); zostalo -= dt; if (!ost && !przyszedl && zostalo < 12) { ost = true; this.wtrac('J', K.JANUSZ_IDZIE.tekst); }
      this.ekran.stan(S.alarm ? 'Prąd idzie do alarmu! Odłącz go.' : `Podłączone: ${S.ile} z 3${!przyszedl && zostalo < 30 ? ', ktoś idzie…' : ''}`, S.alarm ? 'szach' : 'on'); this.ekran.klawisze(this.urzadzenie === 'mysz' ? [['klik', 'obróć przewód'], ['Esc', 'wyjdź']] : [[this.urzadzenie === 'pad' ? 'krzyżak' : 'strzałki', 'wybierz'], [this.przycisk(B.A, 'Spacja'), 'obróć'], [this.przycisk(B.X, 'Z'), 'w drugą stronę'], [this.przycisk(B.B, 'Esc'), 'wyjdź']]);
      if (w.b) { this.koniecSzafy(); return 'wyszedl'; }
      if (zostalo < 0 && !przyszedl) { przyszedl = true; this.koniecSzafy(); this.daj('J', 'szafa', 1.35, 0, 0.35, PI * 0.88, 'crossed'); this.rozmawiaZ('J'); const r = yield* this.rozmowa(K.JANUSZ_LAPIE); if (r !== 'pomaga') return 'wyrzucony'; for (let i = 0; i < 4; i++) S.pomoz(); this.stuk(900, 0.05, 0.3, 4); this.stuk(900, 0.05, 0.3, 4, 0.2); this.daj('J', 'szafa', 1.75, 0, 0.4, PI * 0.85, 'crossed'); this.wlasny = kadr; this.ekran.tryb('gra'); this.klasa('nisko'); if (S.gotowe) break; this.wtrac('J', 'O, i o tak. Resztę pan sam widzi.'); }
    }
    this.ekran.stan('Podłączone: 3 z 3', 'on'); for (let i = 0; i < 1.3; ) { const dt = yield; i += dt; t += dt; h.rysujSzafe(S, t, null); } this.koniecSzafy(); return 'gotowe';
  }
  koniecSzafy() { this.ekran.stan(null); this.ekran.klawisze(null); this.cicho(); }
  kostka() { const c = this.g.camera, d = new THREE.Vector3(this.mysz.x, this.mysz.y, 0.5).unproject(c).sub(c.position), z = this.hotel.swiat('szafa', 0, 1.5, -0.79), k = (z[2] - c.position.z) / d.z, x = ((c.position.x + d.x * k - z[0]) / 1.74 + 0.5) * 1280, y = (0.5 - (c.position.y + d.y * k - z[1]) / 1.495) * 1100, a = Math.floor((x - 150) / 158), b = Math.floor((y - 170) / 158); return a >= 0 && b >= 0 && a < KOL && b < RZ ? [a, b] : null; }
  *windaPada() {
    const h = this.hotel; yield* this.mrok(1); this.doHotelu('hol', -2.9, -6.3, 0); this.daj('G', 'hol', -4.0, 0, -9.0, -PI / 2, 'listen'); this.daj('R', 'hol', -0.5, 0, -8.7, -PI * 0.7, 'crossed'); let t = 0; this.wKlatce = (dt) => { t += dt; h.drzwiWindy(t, true); }; this.wlasny = () => ({ p: h.swiat('hol', -2.7, 1.62, -5.9), c: h.swiat('hol', -2.7, 1.35, -11), fov: 54, obrot: [0, 0], bliska: 0.05 }); this.ekran.tryb('kino'); this.klasa(); this.dlaElizy(); for (const k of ['G', 'R']) this.osoby[k].wzrok = h.swiat('hol', -2.9, 1.5, -11); yield; yield* this.mrok(0); yield* this.czekaj(1.4); this.dlaElizy(); yield* this.telefon(K.WINDA_PADLA); this.wKlatce = null; this.wlasny = null;
  }

  // ---------- 2. Zenon ----------
  *czescZenon() {
    const g = this.g; for (;;) {
      yield* this.mrok(1); const [ox, oz] = P.zWejscia(...P.ROZMOWA_Z), [zx, zz] = P.zWejscia(...P.ZENON), naUlice = P.przodem([zx, zz], [ox, oz]); this.z = this.daj('Z', 'miasto', zx, 0, zz, naUlice, 'idle'); const b = this.daj('B', 'miasto', 0, 0, 0, 0, 'idle'); this.stoje(ox, oz); const G = new Zagadywanie({ trudniej: clamp(this.zapis.podejrz - this.razy('zenon') * 0.5, 0, 2) }); let kat = 0, f = P.F_KRYJE, hak = 'kolano', faza = null, gen = null, opcje = null;
      const ustawB = (dt) => { const bl = min(...KRYJOWKI.map((k) => abs(k - G.r))), cel = bl < 0.9 ? P.F_KRYJE + (P.F_BIEG - P.F_KRYJE) * ease(bl / 0.9) : P.F_BIEG; f += (cel - f) * (1 - exp(-dt * 9)); const [x, z] = P.zWejscia(f, G.r), kier = this.bylR === undefined ? 0 : G.r - this.bylR; this.bylR = G.r; b.x = x; b.z = z; b.y = 0; const a = abs(kier) > 1e-4 ? P.przodem(P.zWejscia(8, G.r), P.zWejscia(8, G.r + Math.sign(kier))) : P.przodem([x, z], [zx, zz]); b.ang += atan2(sin(a - b.ang), cos(a - b.ang)) * (1 - exp(-dt * 10)); b.robi(G.biegnie ? 'tiptoeF' : 'idle', 0.25); b.wzrok = G.biegnie ? null : [zx, 1.6, zz]; };
      const oko = (dt) => { const o = this.ja.oczy(), [bx, bz] = [b.x, b.z], a = atan2(-(zx - o[0]), -(zz - o[2])), c = atan2(-(bx - o[0]), -(bz - o[2])), r = atan2(sin(c - a), cos(c - a)), cel = clamp(r * 0.5, -0.56, 0.56); kat += (cel - kat) * (1 - exp(-dt * 2.6)); const y = a + kat + this.obrot[0]; this.rozgladaj(dt); return { p: [o[0], o[1], o[2]], c: [o[0] - sin(y) * 3, o[1] - 0.22, o[2] - cos(y) * 3], fov: 56, obrot: [0, 0], bliska: 0.25 }; };
      ustawB(1); yield; yield* this.mrok(0); if (!this.razy('zenon')) yield* this.rozmowa(K.ZENON_START); else yield* this.kwestia({ kto: 'Z', tekst: 'O, znowu pan. Kolano dalej rwie, jakby pan pytał.' }); this.wlasny = oko; this.ekran.tryb('gra'); this.klasa('przy-zenonie'); this.em.pokaz(true); void g;
      const M = this; const gadka = function* () { // Zenon mówi, Oskar ma chwilę na odpowiedź, i tak w kółko
        let nic = 0; for (;;) { const dobre = K.TEMATY[hak], i = Math.floor(Math.random() * 3), l = [{ jak: 'trafia', t: dobre.o[i], z: dobre.z[i] }, { jak: 'obok', ...(({ tekst, z }) => ({ t: tekst, z: [z, null] }))(los(K.OBOK)) }, { jak: 'zle', ...(({ tekst, z }) => ({ t: tekst, z: [z, null] }))(los(K.ZLE)) }].sort(() => Math.random() - 0.5); opcje = l; M.ekran.odpowiedzi(l.map((q, n) => [M.klawO(n), q.t]), 9); let k = -1; for (let t = 0; t < 9 && k < 0; ) { t += yield; M.ekran.odpKlawisze([0, 1, 2].map((n) => M.klawO(n))); const o = M.ekran.odpKlik || M.we.odp; if (o >= 1 && o <= 3) k = o - 1; } M.ekran.odpowiedzi(null); opcje = null;
          if (k < 0) { G.odpowiedz('cisza'); for (let t = M.wtrac('Z', K.NUDA[nic++ % 3].tekst); t > 0; ) t -= yield; continue; } const q = l[k]; for (let t = M.wtrac('O', q.t) * 0.85; t > 0; ) t -= yield; G.odpowiedz(q.jak); if (q.jak === 'trafia') { M.zapisz({ lubi: M.zapis.lubi + 1 }); M.osoby.Z.nastroj = 'smiech'; M.nuta(988, 0.12, 0.08); } else { M.osoby.Z.nastroj = null; if (q.jak === 'zle') M.drga(0.4, 120); } if (q.z[1]) hak = q.z[1]; for (let t = M.wtrac('Z', q.z[0]) * 0.8; t > 0; ) t -= yield; } }; gen = gadka(); gen.next(0);
      for (; !G.koniec; ) {
        const dt = min(0.05, yield), w = this.we; const klik = this.urzadzenie === 'mysz' && this.mysz.dol && !this.ekran.nadOdpowiedzia; for (const z of G.krok(dt, w.trzymaA || klik)) { if (z.co === 'zaraz') { this.wtrac('Z', los(K.ZARAZ).tekst); this.stuk(300, 0.3, 0.2, 1); this.drga(0.6, 180); } else if (z.co === 'wraca') this.wtrac('Z', los(K.WRACA_WZROK).tekst); else if (z.co === 'kryje') { this.stuk(420, 0.08, 0.2, 1); this.nuta(660, 0.1, 0.08); } else if (z.co === 'wpadka') { this.drga(1, 300); this.zapisz({ wpadki: this.zapis.wpadki + 1 }); this.wtrac('Z', los(K.WPADKA_Z).tekst); faza = 1.6; } }
        if (faza !== null && (faza -= dt) <= 0) { faza = null; if (G.wpadki < 3) this.wtrac('B', K.WPADKA_B.tekst); } if (w.x && G.patrzPan()) this.wtrac('O', los(K.PATRZ_PAN).tekst); if (faza === null && G.stan === 'slucha') gen.next(dt); else if (opcje) gen.next(0);
        ustawB(dt); const gl = ease(G.glowa); this.osoby.Z.ang = naUlice + gl * 2.5 * (b.x * 0 + (G.r > 0 ? -1 : 1)); this.osoby.Z.wzrok = G.stan === 'patrzy' ? [b.x, 1.4, b.z] : this.ja.oczy(); if (G.stan === 'zaraz') this.osoby.Z.wzrok = [(b.x + ox) / 2, 1.5, (b.z + oz) / 2];
        this.em.tor(KRYJOWKI, G.r, !G.ukryty); const u = G.uwaga; this.em.zenon(G.stan === 'patrzy' ? 'OGLĄDA SIĘ! Nie puszczaj BTN-a.' : G.stan === 'zaraz' ? 'Zaraz się obejrzy!' : u > 0.66 ? 'Zenon jest zasłuchany' : u > 0.36 ? 'Zenon słucha' : 'Zenon się nudzi, zaraz się rozejrzy', G.stan === 'patrzy' ? 'zle' : G.stan === 'zaraz' || u < 0.36 ? 'uwaga' : ''); this.ekran.klawisze([[this.przycisk(B.A, 'Spacja'), 'przytrzymaj: BTN biegnie'], [this.przycisk(B.X, 'Z'), G.machnal > 0 ? `„niech pan patrzy!” za ${Math.ceil(G.machnal)} s` : '„niech pan patrzy!”']]);
      }
      this.ekran.odpowiedzi(null); this.ekran.klawisze(null); this.em.tor(null); this.em.zenon(null); this.cicho(); yield* this.czekaj(0.6); this.wlasny = null; this.ekran.tryb('kino'); this.klasa(); this.osoby.Z.ang = naUlice; this.bylR = undefined;
      if (G.koniec === 'przeszedl') { this.chowaj('B'); this.z = this.osoby.Z; yield* this.telefon([K.PRZESZEDL[0]]); yield* this.rozmowa(K.PRZESZEDL.slice(1)); this.zapisz({ etap: 3, podejrz: this.zapis.podejrz + (G.wpadki >= 2 ? 1 : 0) }); this.dokad = P.LORNETKA; this.g.skate.ui.toast('Przejdź na drugą stronę Alej i weź lornetkę. Droga jest na minimapie.'); return; }
      const [bx, bz] = P.zWejscia(12.1, 1.5); this.daj('B', 'miasto', bx, 0, bz, P.przodem([bx, bz], [ox, oz]), 'shrug'); this.proba('zenon'); yield* this.rozmowa(K.ZLAPANY_Z); if ((yield* this.wybor(['Jeszcze raz', 'Później'], 1)) === 1) return;
    }
  }
  klawO(n) { return this.urzadzenie === 'pad' ? nameOf(this.g.controls.pad.kind, [B.LB, B.RB, B.RT][n]) : String(n + 1); }

  // ---------- 3. ściana ----------
  *lornetka() {
    this.g.pora?.(1); this.ekran.tryb('kino'); const oko = (fov) => () => ({ p: [P.LORNETKA[0], 1.65, P.LORNETKA[1]], c: P.naScianie(0, 5, 0), fov, obrot: [0, 0], bliska: 0.3 }); this.wlasny = oko(46); const p = P.naScianie(0.3, 0, 0.7); this.daj('B', 'miasto', ...p, P.DO_SCIANY + PI, 'idle'); yield* this.czekaj(1.1); if (!this.zapis.polka && !this.zapis.upadki && !this.razy('sciana')) yield* this.telefon(K.NA_DOLE); else yield* this.telefon([K.WRACASZ[3][0]]);
    yield* this.mrok(1, 0.22); const W = new Wspinanie(this, { polka: this.zapis.polka, latwiej: min(3, Math.floor(this.zapis.upadki / 2)) }); this.proba('sciana'); this.kadr = 'lornetka'; this.ekran.tryb('gra'); this.klasa('w-lornetce'); this.em.lornetka(true); this.wlasny = (dt) => W.oko(dt); this.wKlatce = () => W.postaw(); this.poKamerze = (dt) => W.rysuj(dt); if (import.meta.env?.DEV) this.W = W; yield; yield* this.mrok(0, 0.3); const w = yield* W.graj();
    if (w !== 'szczyt') { this.em.lornetka(false); this.sprzataj(); this.dokad = P.O; return; }
    this.nuta(784, 0.3, 0.2); this.nuta(988, 0.3, 0.2, 0.12); this.nuta(1318, 0.6, 0.2, 0.24); this.em.sciana(0, [], null, null); W.siedzi = { i: 3, u: W.S.hip[0] }; this.osoby.B.robi((t) => ({ ...odpocznij(t) }), 0.6); this.em.cialoEl.hidden = true; this.klasa('w-lornetce', 'nisko'); yield* this.czekaj(0.8); yield* this.telefon(K.PO_SCIANIE); this.zapisz({ etap: 4 }); yield* this.mrok(1); this.em.lornetka(false); this.sprzataj(); this.dokad = P.DRZWI_G; this.chowaj('B'); yield; yield* this.mrok(0); this.g.skate.ui.toast('Biegnij do hotelu: BTN czeka pod oknem na dwunastym piętrze.');
  }

  // ---------- 4 i 5. w hotelu ----------
  *wHotelu() { yield* this.mrok(1); this.chowaj(); for (;;) { const e = this.zapis.etap, w = yield* (e === 4 ? this.pietro() : e === 5 ? this.radio() : e === 6 ? this.ucieczka() : null); if (w === 'przerwa') { yield* this.mrok(1); this.naUlice(); yield; yield* this.mrok(0); return; } if (this.zapis.etap >= 7) return; } }
  *pietro() {
    const h = this.hotel, czujny = min(2, this.zapis.podejrz); for (;;) {
      const PI_ = new Pietro({ czujny, czas: 170 + this.razy('pietro') * 25 }), q = PI_.D[PI_.cel], hint = [K.WSKAZOWKA.swiatlo[q.swiatlo], K.WSKAZOWKA.prog[q.prog], K.WSKAZOWKA.klamka[q.klamka]]; let ile = 1, t = 0, nr = 0, gosc = Math.floor(Math.random() * K.GOSCIE.length); this.chowaj(); h.ustawPietro(PI_); if (import.meta.env?.DEV) this.PT = PI_; this.doHotelu('pietro', 0, -0.9, 0); const Z = this.daj('Z', 'pietro', 0, 0, PI_.S.z, 0); this.wlasny = () => h.oko(); yield; yield* this.mrok(0); this.klasa('nisko'); this.ekran.tryb('gra'); yield* this.telefon(this.razy('pietro') ? [K.PRZYPOMNIJ[0]] : K.PRZEBRANIE); this.g.skate.ui.toast('Zenon chodzi po piętrze. Nie biegaj przy nim i nie stój pod drzwiami, możesz się schować we wnęce.'); this.wtrac('B', hint[0]);
      const krok = (dt) => { t += dt; if (ile < 3 && t > 9 * ile) { this.wtrac('B', hint[ile++]); this.nuta(880, 0.1, 0.08); } else if (ile === 3 && t > 60 + nr * 35) this.wtrac('B', K.PRZYPOMNIJ[nr++ % 3].tekst); let w = null; for (const z of PI_.krok(dt, { x: h.x, z: h.z, v: h.v ?? 0, yaw: h.yaw })) { if (z.co === 'hej') { this.wtrac('Z', los(czujny ? K.ZNAM : K.HEJ).tekst); this.drga(0.4, 150); } else if (z.co === 'lapie') w = 'lapie'; else if (z.co === 'czas') w = 'czas'; } if (h.v > 3.2) PI_.halas(h.z); const S = PI_.S, [x, , zz] = h.swiat('pietro', 0, 0, S.z), a = (S.kier * PI) / 2; Z.x = x; Z.z = zz; Z.ang += atan2(sin(a - Z.ang), cos(a - Z.ang)) * (1 - exp(-dt * 7)); if (S.stoi > 0) Z.robi('idle', 0.3); else idzie(Z, abs(S.z - (Z.bylZ ?? S.z))); Z.bylZ = S.z; Z.wzrok = PI_.widziany ? this.oczyH() : null; const p = PI_.podejrz; this.em.oko(p > 0.6 ? 'Zenon idzie do Ciebie!' : p > 0.12 ? 'Zenon Ci się przygląda' : h.wneka ? 'Nie widzi Cię' : null, p > 0.6 ? 'zle' : 'uwaga'); h.wneka = PI_.weWnece(h.x, h.z); const s = Math.ceil(PI_.czas); this.ekran.stan(`BTN wytrzyma jeszcze ${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`, s < 30 ? 'szach' : 'on'); return w; };
      let wynik = null; for (; !wynik; ) {
        const w = yield* this.chodz(() => { const i = PI_.przy(h.x, h.z, h.yaw); return [i >= 0 && { id: `d${i}`, x: PI_.D[i].s * SZ_P, z: PI_.D[i].z, r: 1.6, tekst: PI_.probowal.has(i) ? `${PI_.D[i].nr}: tu już byłem` : `zapukaj do ${PI_.D[i].nr}` }, { id: 'X', x: 0, z: 0.1, r: 0.9, tekst: 'zejdź schodami na dół' }].filter(Boolean); }, { wypchnij: (x, z) => PI_.wypchnij(x, z), co: krok, notatki: () => ['BTN mówi:', hint.slice(0, ile)] });
        if (w === 'X') { this.sprzatnijPietro(); return 'przerwa'; } if (w === 'czas') { yield* this.telefon(K.CZAS_MINAL); wynik = 'zle'; } else if (w === 'lapie') { this.rozmawiaZ('Z'); if (PI_.koniec === 'wyrzucony') { yield* this.rozmowa(K.WYRZUCONY); wynik = 'zle'; } else { yield* this.rozmowa(K.LAPIE); } } else { const i = Number(w.slice(1)); this.stuk(210, 0.09, 0.6, 1.5); this.stuk(210, 0.09, 0.6, 1.5, 0.22); this.stuk(210, 0.09, 0.6, 1.5, 0.44); yield* this.czekaj(0.8); const r = PI_.otworz(i); if (r === 'okno') wynik = 'okno'; else if (r === 'gosc') { const l = K.GOSCIE[gosc++ % K.GOSCIE.length], k = l[0].kto, d = PI_.D[i]; yield* this.mrok(1, 0.15); this.daj(k, 'pietro', d.s * (SZ_P - 0.2), 0, d.z, d.s > 0 ? PI : 0, 'crossed'); h.x = clamp(h.x, -0.55, 0.55) - d.s * 0.25; this.staje(); this.rozmawiaZ(k); yield; yield* this.mrok(0, 0.15); yield* this.rozmowa(l); yield* this.mrok(1, 0.15); this.chowaj(k); this.staje(); this.wlasny = () => h.oko(); yield; yield* this.mrok(0, 0.15); PI_.halas(d.z); } }
      }
      this.sprzatnijPietro(); yield* this.mrok(1); this.chowaj('Z'); if (wynik === 'okno') { yield* this.przyOknie(); this.zapisz({ etap: 5 }); return 'dalej'; } this.proba('pietro'); this.doHotelu('pietro', 0, -0.9, 0); this.wlasny = () => h.oko(); yield; yield* this.mrok(0); if ((yield* this.wybor(['Próbuję jeszcze raz', 'Schodzę na dół'], 1)) === 1) return 'przerwa'; yield* this.mrok(1);
    }
  }
  sprzatnijPietro() { this.em.oko(null); this.em.notatki(null); this.ekran.stan(null); this.cicho(); }
  *przyOknie() {
    const h = this.hotel; this.doHotelu('pokoj', 0, 1.6, 0); const b = this.daj('B', 'pokoj', 0, -0.33, -2.52, PI / 2, zaOknem); h.skrzydlo.rotation.y = 0; this.wlasny = () => h.oko(); this.ekran.tryb('kino'); this.klasa(); b.wzrok = this.oczyH(); yield; yield* this.mrok(0); for (let t = 0; t < 1; ) { const dt = yield; t = min(1, t + dt / 1.4); h.z = 1.6 - 2.45 * ease(t); this.staje(); } this.stuk(500, 0.2, 0.3, 2); for (let t = 0; t < 1; ) { t = min(1, t + (yield) / 0.6); h.skrzydlo.rotation.y = -1.75 * ease(t); } this.wiatr(2.2, 0.5); this.wlasny = null; this.rozmawiaZ('B'); this.sprzet.yerba.visible = false; yield* this.rozmowa(K.OKNO); yield* this.mrok(1);
  }
  *radio() {
    const h = this.hotel; for (;;) {
      this.chowaj(); this.doHotelu('hol', 2.6, -4.7, -0.35); this.daj('R', 'hol', 3.5, 0, -7.1, PI / 2, 'idle'); this.z = this.osoby.R; this.ekran.tryb('kino'); this.klasa(); let td = 0; this.wKlatce = (dt) => { td += dt; h.drzwiWindy(td, true); }; this.rozmawiaZ('R'); yield; yield* this.mrok(0); if (!this.razy('radio')) { yield* this.rozmowa(K.RADIO_START.slice(0, 2)); } else yield* this.kwestia({ kto: 'R', tekst: 'Zostawiłam pana na pięć minut i cały hotel biega.' }); this.wKlatce = null; yield* this.mrok(1); this.chowaj(); this.doHotelu('ekran', 0, 1.0, 0); this.wlasny = () => ({ p: h.swiat('ekran', 0, 1.6, 0.62), c: h.swiat('ekran', 0, 1.5, -0.9), fov: 52, obrot: [0, 0], bliska: 0.05 }); this.ekran.tryb('gra'); this.klasa('nisko', 'przy-ekranie');
      const S = new Gonitwa({ latwiej: this.razy('radio') + (this.zapis.pomoc === 'yerba' ? 1 : 0), dobrzeZepsuta: !this.zapis.alarmy }); if (this.zapis.pomoc === 'magnezja') S.b += 2; if (import.meta.env?.DEV) this.GN = S; const kart = () => S.opcje.map((o) => los1(K.KOMUNIKAT[o.typ], o.n + o.pietro).replace('{p}', o.pietro)), klaw = () => [0, 1, 2].map((n) => this.klawO(n)); let k = kart(), t = 0, wsk = -1, pokaz = [], pisane = 0; h.rysujEkran(S, 0, k, klaw(), -1); yield; yield* this.mrok(0); if (!this.razy('radio')) yield* this.telefon(K.RADIO_START.slice(2));
      for (; !S.koniec; ) {
        const dt = min(0.05, yield), w = this.we; t += dt; if (w.dy) wsk = (max(0, wsk) - w.dy + 3) % 3; let i = (w.odp || 0) - 1; if (w.a && wsk >= 0) i = wsk; if (this.urzadzenie === 'mysz') { wsk = this.karta(); if (this.mysz.klik && wsk >= 0) i = wsk; } if (i >= 0 && i < 3) { const tekst = k[i], r = S.nadaj(i); if (r) { this.nuta(1047, 0.25, 0.15); this.nuta(784, 0.35, 0.15, 0.2); this.wtrac('O', tekst); k = kart(); pokaz = [[1.9, r.posz.length ? r.posz[0] : 'O', r.posz.length ? los(K.IDZIE[r.posz[0]]) : los(K.NIKT)]]; } }
        for (const q of pokaz) q[0] -= dt; if (pokaz[0]?.[0] <= 0) { const [, a, b] = pokaz.shift(); this.wtrac(a, b); }
        if (w.x && S.bezpiecznik()) { this.stuk(1200, 0.12, 0.5, 3); this.drga(0.5, 120); this.wtrac('O', K.JAN[2]); pokaz.push([1.8, 'J', K.JAN[3].replace('Janusz: ', '')]); }
        for (const z of S.krok(dt)) { if (z.co === 'janusz') { this.wtrac('B', K.JAN[0]); this.nuta(440, 0.3, 0.2, 0, 'square'); } else if (z.co === 'winda') { this.wtrac('B', K.JAN[1]); this.drga(0.8, 250); } else if (z.co === 'padla') this.wtrac('O', K.JAN[2]); else if (z.co === 'wraca' && !this.wtracil) this.wtrac(z.id, K.WRACAJA[z.id]); else if (z.co === 'blisko') { this.wtrac('O', K.BLISKO[z.id]); this.drga(0.5, 200); } else if (z.co === 'widzi') { const [a, b] = K.WIDZI[z.id]; this.wtrac(z.id, a); pokaz = [[1.7, 'B', b]]; this.drga(1, 300); this.zapisz({ widziany: this.zapis.widziany + 1 }); } }
        pisane -= dt; if (pisane < 0) { pisane = 0.04; h.rysujEkran(S, t, k, klaw(), wsk); } this.em.krzyk(S.winda === 'naprawia' ? `${this.przycisk(B.X, 'Z')}: wyciągnij bezpiecznik!` : null); this.ekran.klawisze([[klaw().join(' '), 'nadaj komunikat'], [this.przycisk(B.X, 'Z'), 'bezpiecznik windy']]);
      }
      this.em.krzyk(null); this.ekran.klawisze(null); this.cicho(); this.klasa('nisko'); yield* this.czekaj(0.7); if (S.koniec === 'dach') { yield* this.telefon(K.RADIO_KONIEC); this.zapisz({ etap: 6 }); yield* this.mrok(1); return 'dalej'; } this.proba('radio'); yield* this.telefon(K.RADIO_PADL); const w = yield* this.wybor(['Próbuję jeszcze raz', 'Wychodzę z hotelu'], 1); if (w === 1) return 'przerwa'; yield* this.mrok(1);
    }
  }
  karta() { const c = this.g.camera, d = new THREE.Vector3(this.mysz.x, this.mysz.y, 0.5).unproject(c).sub(c.position), z = this.hotel.swiat('ekran', 0, 1.62, -0.885), k = (z[2] - c.position.z) / d.z, x = ((c.position.x + d.x * k - z[0]) / 1.88 + 0.5) * 1440, y = (0.5 - (c.position.y + d.y * k - z[1]) / 1.175) * 900, i = Math.floor((y - 280) / 172); return x > 850 && x < 1398 && i >= 0 && i < 3 && (y - 280) % 172 < 152 ? i : -1; }

  // ---------- 5. dach, wózek, tłum ----------
  *ucieczka() {
    const D = P.DACH; let jak = this.zapis.droga; if (!jak) {
      this.g.pora?.(2); this.chowaj(); this.doMiasta(D.wejscie[0], P.DACH_Y, D.wejscie[1], D.btn); this.stoje(...D.oskar); const b = this.daj('B', 'miasto', D.btn[0], P.DACH_Y, D.btn[1], P.DO_SCIANY, 'idle'); b.ang = P.przodem(D.btn, D.oskar); this.z = b; this.stoje(...D.oskar); this.ekran.tryb('kino'); this.klasa(); const daleko = P.naScianie(6, 0, 160); let t = 0; const widok = () => { const o = this.ja.oczy(), k = ease(clamp(t / 6)); return { p: o, c: [daleko[0] + 60 * (1 - k), P.DACH_Y - 16 + 6 * k, daleko[2]], fov: 58, obrot: [0, 0], bliska: 0.25 }; }; this.wiatr(3, 0.5); yield; yield* this.mrok(0, 0.6);
      yield* this.rozmowa(K.DACH.slice(0, 2)); this.wKlatce = (dt) => { t += dt; }; this.wlasny = widok; yield* this.czekaj(2.4); yield* this.telefon(K.DACH.slice(2, 4)); yield* this.czekaj(0.8); this.wlasny = null; this.wKlatce = null; this.widokZOczu = null; yield* this.rozmowa([K.DACH[4]]); if (this.zdj) this.zdj = null; const w = this.daj('W', 'miasto', D.wrona[0], P.DACH_Y, D.wrona[1], P.przodem(D.wrona, D.oskar), 'phew'); this.stuk(180, 0.3, 0.6, 1); yield* this.kwestia(K.DACH[5]); w.robi('phew'); this.z = b; yield* this.kwestia(K.DACH[6]); jak = yield* this.rozmowa([K.DROGA]); this.zapisz({ droga: jak }); this.stuk(160, 1.2, 0.5, 0.7); yield* this.mrok(1); this.g.pora?.(null);
    }
    if (!this.zapis.dol) { const r = yield* this.wozek(jak); if (r === 'przerwa') return r; this.zapisz({ dol: true }); } yield* this.tlum(); return 'koniec';
  }
  *wozek(jak) {
    const h = this.hotel; for (;;) {
      const n = this.razy('wozek'), T = trasa(undefined, { gesciej: jak === 'winda' ? 0.6 : 0 }), W = new Wozek({ T, zapas: (jak === 'winda' ? 17 : 13) + min(3, n) * 2 , szybciej: (jak === 'winda' ? 0.6 : 0) - min(1, this.zapis.lubi * 0.25) }); if (import.meta.env?.DEV) this.WZ = W; this.chowaj(); h.ustawTrase(T); this.doHotelu('pralnia', 0, 0, 0); this.ekran.tryb('gra'); this.klasa('nisko', 'przy-wozku'); const b = this.daj('B', 'pralnia', 0, 0, 0, 0, (t) => wWozku(t, this.leci ?? 0)), Z = this.daj('Z', 'pralnia', 0, 0, 0, 0); let tyl = 0, gada = 1.5, x0 = 0, kadr = null; this.leci = 0;
      const ustaw = (dt) => { const q = naTrasie(T, W.s), c = cos(q.a), s = sin(q.a); x0 += (W.x - x0) * (1 - exp(-dt * 18)); const X = q.x + c * x0, Zz = q.z + s * x0, w = h.wozekG, sk = clamp(W.vx * 0.05, -0.2, 0.2); w.position.set(X + s * 0.95, 0, Zz - c * 0.95); w.rotation.set(0, -q.a - sk, -W.p * 0.42, 'YXZ'); const [bx, , bz] = h.swiat('pralnia', X + s * 1.0, 0, Zz - c * 1.0); Object.assign(b, { x: bx, y: 0.3 - abs(W.p) * 0.05, z: bz, ang: q.a + PI / 2 }); this.leci += ((W.balans * 0.9 + W.p * 0.3) - this.leci) * (1 - exp(-dt * 8)); b.wzrok = this.oczyWozka; const g = naTrasie(T, max(0, W.gon)), [gx, , gz] = h.swiat('pralnia', g.x, 0, g.z); Object.assign(Z, { x: gx, z: gz, y: 0, ang: g.a - PI / 2 }); Z.grupa.visible = W.gon > 0; idzie(Z, max(0, W.gon - (Z.bylG ?? W.gon)), DEFS.rush); Z.bylG = W.gon; h.x = X; h.z = Zz; h.lampyPralni(W.s); h.krokPralni(W, dt); const kier = q.a + ease(tyl) * PI, by = 1.6 + sin(W.s * 2.3) * 0.022, zz = W.lezy > 0 ? 0.35 : 0, p = h.swiat('pralnia', X + (tyl > 0.5 ? s * 0.2 : 0), by - zz, Zz - (tyl > 0.5 ? c * 0.2 : 0)); this.oczyWozka = p; kadr = { p, c: [p[0] + sin(kier) * 4, p[1] - 0.62 + ease(tyl) * 0.5, p[2] - cos(kier) * 4], fov: 66 + clamp((W.v - 6) * 2.4, 0, 9), obrot: [0, 0], bliska: 0.05, przechyl: -W.p * 0.09 }; };
      ustaw(1); this.wlasny = () => kadr; yield; yield* this.mrok(0); if (!n) yield* this.telefon(K.PRALNIA); for (const l of ['3', '2', '1']) { this.em.krzyk(l); this.nuta(520, 0.15, 0.2); yield* this.czekaj(0.55); } this.em.krzyk(null); this.nuta(1040, 0.4, 0.2);
      for (; !W.koniec; ) {
        const dt = min(0.05, yield), w = this.we, T_ = (...k) => k.some((q) => this.trzymane.has(q)), pad = this.urzadzenie === 'pad', we = pad ? { skret: w.lx, sprint: this.na(B.RT) || this.na(B.A), balans: (this.na(B.RB) ? 1 : 0) - (this.na(B.LB) ? 1 : 0) } : { skret: +T_('KeyD') - +T_('KeyA'), sprint: T_('ShiftLeft', 'ShiftRight', 'KeyW'), balans: +T_('ArrowRight') - +T_('ArrowLeft') }, wst = pad ? this.na(B.Y) : T_('KeyC'); tyl = clamp(tyl + (wst ? dt : -dt) / 0.18); gada -= dt; const Zd = []; for (let r = dt; r > 1e-4; r -= 1 / 60) Zd.push(...W.krok(min(r, 1 / 60), we)); // znak równowagi: przechyl w drugą stronę niż leci wózek
        for (const z of Zd) { if (z.co === 'trach') { this.stuk(320, 0.25, 0.8, 0.8); this.stuk(1500, 0.2, 0.4, 2, 0.05); this.drga(1, 220); this.wtrac('B', los(K.WB.trach)); gada = 2; } else if (z.co === 'sciana') { this.stuk(200, 0.2, 0.6, 1); this.drga(0.7, 140); if (gada < 0) { this.wtrac('B', los(K.WB.sciana)); gada = 2; } } else if (z.co === 'wywrotka') { this.stuk(140, 0.5, 0.9, 0.7); this.drga(1, 500); this.wtrac('B', los(K.WB.wywrotka)); gada = 2.4; } }
        const dy = W.s - W.gon; if (gada < 0) { if (dy < 4.5) { this.wtrac('B', los(K.WB.blisko)); gada = 4; } else if (abs(W.balans) > 0.8 && abs(W.p) > 0.3) { this.wtrac('B', los(W.balans < 0 ? K.WB.lewo : K.WB.prawo)); gada = 4; } else if (dy > 21) { this.wtrac('B', los(K.WB.daleko)); gada = 7; } } if ((this.kolT = (this.kolT ?? 0) - W.v * dt) < 0) { this.kolT = 1.1; this.stuk(130, 0.06, 0.1 + W.v * 0.02, 1); }
        ustaw(dt); this.em.poscig(true, W.s / DL_W, W.gon / DL_W, W.p); this.em.krzyk(W.lezy > 0 ? 'Podnosisz wózek!' : W.p > 0.55 ? `${this.przycisk(B.LB, '←')}: BTN w lewo!` : W.p < -0.55 ? `${this.przycisk(B.RB, '→')}: BTN w prawo!` : null); this.ekran.klawisze(pad ? [['lewa gałka', 'skręt'], [nameOf(this.g.controls.pad.kind, B.RT), `sprint (${Math.round(W.sila * 100)}%)`], [`${this.przycisk(B.LB)} ${this.przycisk(B.RB)}`, 'BTN balansuje'], [this.przycisk(B.Y), 'spójrz za siebie']] : [['A D', 'skręt'], ['Shift', `sprint (${Math.round(W.sila * 100)}%)`], ['← →', 'BTN balansuje'], ['C', 'spójrz za siebie']]);
      }
      this.em.poscig(false); this.em.krzyk(null); this.ekran.klawisze(null); this.cicho(); this.zapisz({ zderzen: W.zderzen }); if (W.koniec === 'uciekli') { yield* this.mrok(1, 0.4); return 'dalej'; } this.proba('wozek'); this.zapisz({ zlapany: this.zapis.zlapany + 1 }); for (let t = 0; t < 0.5; ) { const dt = yield; t += dt; tyl = clamp(tyl + dt / 0.3); ustaw(dt); } Z.robi('phew', 0.3); yield* this.telefon(K.ZLAPANI); if ((yield* this.wybor(['Jeszcze raz', 'Przerwa'], 1)) === 1) return 'przerwa'; yield* this.mrok(1);
    }
  }
  *tlum() {
    const F = P.FINAL, w = (k) => P.zWejscia(...F[k]), o = w('oskar'), stawiaj = (k, co) => { const p = w(k); return this.daj(k, 'miasto', p[0], 0, p[1], P.przodem(p, o), co); }; this.wKlatce = null; this.g.pora?.(2); this.chowaj(); this.doMiasta(o[0], 0, o[1], w('W')); const b = (() => { const p = w('btn'); return this.daj('B', 'miasto', p[0], 0, p[1], P.przodem(p, w('W')), 'idle'); })(); for (const [k, co] of [['W', 'crossed'], ['Z', 'idle'], ['R', 'listen'], ['J', 'crossed'], ['G', 'phone'], ['H', 'listen']]) stawiaj(k, co); this.z = this.osoby.W; this.stoje(...o); this.ekran.tryb('kino'); this.klasa(); yield; yield* this.mrok(0, 0.6); let wynik = yield* this.rozmowa(K.TLUM); if (wynik === 'zenon') { wynik = this.zapis.lubi >= 3 && this.zapis.wpadki < 3 ? 'tak' : 'nie'; yield* this.rozmowa(K.ZENON_POMAGA[wynik]); } if (wynik === 'spartakus') for (const k of 'ZRGH') { this.osoby[k].robi('clap'); this.osoby[k].nastroj = 'smiech'; } yield* this.czekaj(0.6);
    yield* this.mrok(1, 0.4); this.chowaj('W', 'Z', 'R', 'J', 'G', 'H'); this.osoby.B.ang = P.przodem([b.x, b.z], o); this.z = b; this.stoje(...o); yield; yield* this.mrok(0, 0.4); yield* this.rozmowa(K.KONIEC); yield* this.wynik(wynik); yield* this.mrok(1); this.zapisz({ etap: 7 }); this.znak(); this.naUlice([16, -3], [26, -4]); this.wMiescie(); yield; yield* this.mrok(0);
  }
  // Karta wyniku: podstawa 150 zł i po 30 zł za każdą część przejścia bez wpadki.
  *wynik(jak) {
    const Z = this.zapis, l = [['Winda bez alarmu', !Z.alarmy], ['Zenon niczego nie zauważył', !Z.wpadki], ['Ściana bez odpadnięcia', !Z.upadki], ['Nikt nie widział BTN-a w oknie', !Z.widziany], ['Ucieczka za pierwszym razem', !Z.zlapany]], kasa = 150 + 30 * l.filter((q) => q[1]).length, nowa = portfel.raz('misja-mariola', kasa, 'Misja: Człowiek-Ściana'), karta = this.g.karta('sciana'); this.g.sound.menuDzwiek?.(); [784, 988, 1175, 1568].forEach((f, i) => this.nuta(f, 0.4, 0.18, i * 0.11));
    this.em.wynik({ tytul: 'Człowiek-Ściana', opis: { spartakus: 'Tego wieczoru cała Warszawa była BTN-em.', dach: 'Aspirant Wrona dalej jedzie windą.', tak: 'Zenon powiedział, że to rodzina.', nie: 'Mandat zapłacony, autograf rozdany.' }[jak] ?? '', l: l.map(([a, k]) => [a, k ? '+30 zł' : 'nie tym razem']), nagroda: [nowa ? `Nagroda: ${zl(kasa)}` : 'Zagrane jeszcze raz', karta && 'karta „Człowiek-Ściana”'].filter(Boolean).join(' i ') }); for (let t = 0; ; ) { this.ekran.dalej(this.dalejNapis()); t += yield; if (t > 0.6 && (this.we.a || this.mysz.klik)) break; } this.ekran.dalej(null); this.em.wynik(null);
  }
}
import { odpoczywa } from './pozy.js';
const odpocznij = (t) => odpoczywa(t, 0), los1 = (l, n) => l[n % l.length];
