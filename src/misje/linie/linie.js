// Zadania na desce: linie na spotach i jazda za skaterem. Podchodzisz albo podjeżdżasz do kredy na ziemi, E lub B na padzie zaczyna, a po glebie albo pudle od razu stoisz znowu na starcie.
// Co trzeba zrobić i czy się udało, mówi zadania.js; ekran jest wspólny z grą w S.K.A.T.E. (src/ui/misja-skejt.js). Prowadzący skater jeździ na prawdziwej fizyce (film/aktor.js). Opis: docs/misje.md.
import { SPOTY } from '../skejt/miejsce.js';
import * as THREE from 'three';
import { portfel, zl } from '../../gracz/portfel.js';
import { poziom, ranking } from '../../gracz/ranking.js';
import { gracz } from '../../people/miasto.js';
import { STALI } from '../../people/obsada.js';
import { TRUD } from '../../skate/spots.js';
import { Skater, LEVELS, TUNE } from '../../skate/skater.js';
import { DRAG } from '../../skate/opor.js';
import { EkranSkejta } from '../../ui/misja-skejt.js';
import { Aktor } from '../film/aktor.js';
import { naDeske } from '../na-deske.js';
import { Postac } from '../postac.js';
import { KRYCIE, rozwin, siatkaToru } from './tor.js';
import { Proba, ZWOLNIJ, linie, zwolnij } from './zadania.js';
import { pasy, prosty, zapisz } from './zapis.js';

const { hypot, min, max, cos, sin, PI } = Math, PRZY = 3.2, WIDAC = 70, WCZYTAJ = 95, TOR = 60, STARE = 0.12 /* krycie toru już zaliczonego wyzwania */, KTO = { igla: 'Igła', kluska: 'Kluska', fela: 'Fela', gwozdz: 'Gwóźdź', rysa: 'Rysa', mlody: 'Młody', pestka: 'Pestka' }, SCENA = SPOTY.scena.rozmowa;
// Po ostatnim triku krawężnik ani trawa za spotem nie wywracają. Oddaje funkcję, która to cofa.
const bezpiecznie = (s) => { const { kerbs, surface } = s; s.kerbs = null; s.surface = (x, z) => min(TUNE.grass - 0.1, surface(x, z)); return () => { s.kerbs = kerbs; s.surface = surface; }; };
const klucz = (id) => `linia-${id}`;
// Znak kredą: kreska startu, strzałka i nazwa linii.
function kreda(L) {
  const c = document.createElement('canvas'), W = (c.width = 512), H = (c.height = 512), g = c.getContext('2d'); g.strokeStyle = g.fillStyle = '#f4f1e8'; g.lineCap = g.lineJoin = 'round'; g.lineWidth = 15;
  const kreska = (...p) => { g.beginPath(); p.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); }; kreska([34, 392], [180, 386], [478, 394]); kreska([256, 330], [253, 60]); kreska([176, 142], [253, 58], [334, 146]);
  let px = 58; do { px -= 2; g.font = `700 ${px}px system-ui, sans-serif`; } while (g.measureText(L.nazwa).width > W - 40); g.textAlign = 'center'; g.fillText(L.nazwa, W / 2, 466);
  g.globalCompositeOperation = 'destination-out'; let a = 7; for (let i = 0; i < 5200; i++) { a = (a * 16807) % 2147483647; const x = a % W; a = (a * 16807) % 2147483647; g.fillRect(x, a % H, 1 + (a % 3), 1 + (a % 2)); } // ziarno chodnika prześwituje przez kredę
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; const m = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 2.2).rotateX(-PI / 2), new THREE.MeshLambertMaterial({ map: t, transparent: true, depthWrite: false })); m.name = `kreda: ${L.id}`; m.position.set(L.start[0], 0.006, L.start[1]); m.rotation.y = L.kurs; m.renderOrder = 1; m.visible = false; return m;
}

export class Linie {
  constructor(g) {
    this.g = g; this.nazwa = 'linie'; this.scena = null; this.podpowiedz = null; this.osoby = {}; this.imiona = KTO; this.l = linie(); this.es = new EkranSkejta(g.hud.root); this.G = null; this.znakiK = null; this.proby = {};
    this.root = new THREE.Group(); this.root.name = 'linie'; g.scene.add(this.root); for (const L of this.l) { L.znak = kreda(L); this.root.add(L.znak); g.walkers?.post(...L.start, 0.8); if (L.lider) g.walkers?.post(...L.lider, 0.8); }
    this.tory = [...this.l.map((L) => ({ L, trud: L.trud, x: L.start[0], z: L.start[1], start: L.start, trasa: L.trasa, id: L.id, zrobione: () => this.zaliczona(L) })), ...g.skate.spots.map((q) => ({ q, trud: q.trud, x: q.start[0], z: q.start[1], start: q.start, trasa: q.trasa ?? null, id: q.id, zrobione: () => g.skate.spotBest[q.id] !== undefined }))]; pasy(this.tory);
  }
  get wToku() { return !!this.G; }
  get mecz() { return !!this.G; } // w trakcie linii inne misje nie zaczepiają
  zaliczona(L) { return portfel.odebrane.has(klucz(L.id)); }
  cel() { return null; }
  klatka() {}
  znaki() { const m = this.g.minimap(), l = this.G ? [] : this.l.filter((L) => !this.zaliczona(L)), k = l.map((L) => L.id).join(); if (!m || this.znakiK === k) return; this.znakiK = k; m.znaki = m.znaki.filter((q) => q.id !== this.nazwa).concat(l.map((L) => ({ id: this.nazwa, x: L.start[0], z: L.start[1], typ: 'deska', blisko: true }))); }
  // Wpisy do zakładki „Wyzwania”: wybór stawia od razu na starcie.
  pozycje() { return this.l.map((L) => ({ trud: L.trud, label: L.nazwa, sub: `${L.za ? `${KTO[L.za]} jedzie przodem, powtarzasz każdy trik.` : `${L.kroki.map((k) => k.nazwa).join(', ')}.`} Miejsce: ${L.gdzie}.`, on: this.zaliczona(L), value: this.zaliczona(L) ? 'zaliczona' : zl(L.zl), act: () => { this.g.skate.menu.close(); this.zacznij(L); } })); }

  // ---------- w mieście ----------
  // Prowadzący każdej linii: { P: Postac na starcie, w: jej grupa, aktor: ten sam skater na desce }.
  async wczytaj(L) { const f = await gracz(STALI[L.za], this.g.renderer), w = new THREE.Group(); f.mesh.name = `linie ${L.za}`; w.add(f.mesh); this.root.add(w); const P = (this.osoby[L.za] = new Postac(f)); P.staw(L.lider[0] + cos(L.kurs) * 0.7, 0, L.lider[1] - sin(L.kurs) * 0.7, -L.kurs - PI / 2); P.naScene(w); P.robi('idle', 0); L.kto = { P, w, aktor: new Aktor(this.g, f.blizniak(), TRUD[L.trud].barwa) }; if (this.G?.L === L) this.odNowa(); }
  get aktor() { return this.G?.L.kto?.aktor ?? null; }
  // Tor na ziemi: liczy się po kawałku, dopiero gdy gracz jest blisko, a w trakcie linii widać tylko jej własny.
  deska() { const g = this.g, m = g.skate.skater; return (emit) => { const s = new Skater(g.collision, [], emit), P = g.sound.places; s.grid = m.grid; s.ends = m.ends; s.kerbs = m.kerbs; s.studs = m.studs; s.help = LEVELS.latwy; s.surface = (x, z) => (s.y > 0.12 || s.y < -0.05 ? 0 : DRAG[P.at(x, z)] ?? 0); return s; }; }
  ziemia(me, dt) {
    const zajete = !this.G && (this.g.misje?.()?.scena || this.g.misje?.()?.mecz); let licz = null;
    for (const T of this.tory) T.d = hypot(me.x - T.x, me.z - T.z);
    for (const T of this.tory) { const { d } = T, on = this.G ? this.G.L === T.L : !zajete && d < TOR && !T.obok?.some((U) => U.d < d) && Math.abs(me.y) < 3; if (T.siatka) { T.siatka.visible = on; if (on) T.siatka.material.opacity = this.G || !T.zrobione() ? KRYCIE : STARE; rozwin(T.siatka, dt, this.G ? [me.x, me.z] : null); } else if (on && (!licz || d < licz.d)) licz = { T, d }; }
    if (!licz) return; const { T } = licz, r = T.trasa ? (T.praca ??= zapisz(this.deska(), T.trasa, T.start)).next() : { done: true, value: prosty(T.start, [...this.g.skate.skater.grid.values()].flat()) }; if (r.done) { T.praca = null; this.root.add((T.siatka = siatkaToru(r.value, T.trud, T.id, TRUD))); }
  }
  // Wyzwanie bez kredy: kto wjedzie na początek toru, dostaje jego opis na karcie.
  opis(me, deska) { const S = this.g.skate; if (!deska || this.G || S.film || (S.spot && !this.tory.some((T) => T.q === S.spot))) return; const T = this.tory.find((T) => T.q && hypot(me.x - T.x, me.z - T.z) < 2.2 && Math.abs(me.y) < 1); if (T && S.spot !== T.q) { S.spot = T.q; S.card(); } }
  krok(dt, me, deska) {
    this.podpowiedz = null; this.znaki(); this.ziemia(me, dt); this.opis(me, deska); let blisko = null, bd = PRZY;
    for (const L of this.l) { const d = hypot(me.x - L.start[0], me.z - L.start[1]); L.znak.visible = d < WIDAC; if (d < bd && Math.abs(me.y) < 1) { bd = d; blisko = L; } if (L.za) { if (d < WCZYTAJ && !L.praca) L.praca = this.wczytaj(L).catch((e) => { console.warn('Linie:', e.message); setTimeout(() => { L.praca = null; }, 8000); }); if (L.kto) { const { P, w } = L.kto, on = this.G?.L !== L && d < WCZYTAJ + 20 && (L.za !== 'igla' || d <= hypot(me.x - SCENA[0], me.z - SCENA[1])); /* Igła gra też w S.K.A.T.E. przy scenie: stoi tam, gdzie graczowi bliżej */ w.visible = on; if (on) { P.wzrok = d < 14 ? [me.x, me.y + 1.6, me.z] : null; P.krok(dt); P.naScene(w); } } } }
    if (this.G) return this.jazda(dt, me, deska); if (blisko && !(deska && me.v > 2.5)) { this.przy = blisko; this.podpowiedz = blisko.za ? { co: `jedź za skaterem, ${TRUD[blisko.trud].nazwa}`, kto: KTO[blisko.za] } : { co: `zacznij linię, ${TRUD[blisko.trud].nazwa}`, kto: blisko.nazwa }; }
  }
  zagadaj() { if (!this.podpowiedz || this.G || !this.g.body.gotowe) return false; this.podpowiedz = null; return this.zacznij(this.przy); }

  // ---------- przejazd ----------
  zacznij(L) {
    const S = this.g.skate; if (this.G || this.g.misje?.()?.scena || this.g.misje?.()?.mecz) return false; if (!naDeske(this.g, ...L.start, L.kurs)) return false;
    this.G = { L, P: new Proba(L), faza: 'jazda', t: 0, znane: L.za ? 0 : L.kroki.length }; this.zdarzenie = S.event; S.event = (t, d) => { this.zdarzenie.call(S, t, d); this.naDesce(t, d ?? {}); }; this.es.pokaz(true); this.es.tablica(null); this.tylkoMy(true); this.znaki(); if (L.za) S.cam.bok = 1.15; this.odNowa(); return true;
  }
  // Tylko nasze dymki, a z ławek i murków na trasie znikają siedzący, bo skater wpadał w nich na końcu ślizgu.
  tylkoMy(on) { const d = on ? this.G.L.trasa.droga : null; this.g.idlers?.()?.zwolnij(d ? (s) => d.some((b, i) => { if (!i) return false; const a = d[i - 1], ux = b[0] - a[0], uz = b[1] - a[1], k = max(0, min(1, ((s.x - a[0]) * ux + (s.z - a[1]) * uz) / (ux * ux + uz * uz || 1))); return hypot(s.x - a[0] - ux * k, s.z - a[1] - uz * k) < 2; }) : null); const B = this.g.captions?.()?.bubbles; if (B) { B.tylko = on ? 'linie' : null; if (on) B.clear(); } }
  odNowa() {
    this.G.dojechal?.(); this.G.dojechal = null;
    const G = this.G, { L } = G, S = this.g.skate; this.stawiam = true; if (!naDeske(this.g, ...L.start, L.kurs)) { this.stawiam = false; return this.koniec(); } S.goSpot({ id: 'linia', karta: () => this.karta(), start: [...L.start, L.kurs] }); this.stawiam = false; S.ui.call('', '', 'small');
    G.P.start(); Object.assign(G, { faza: 'jazda', t: 0, ruszyl: false }); this.proby[L.id] = (this.proby[L.id] ?? 0) + 1; if (L.za && L.kto) { this.aktor.ustaw(L.trasa); this.nrLidera = 0; } this.napis(); S.card();
  }
  nazwaKroku(i) { const G = this.G; return i < G.znane ? G.L.kroki[i].nazwa : '?'; }
  napis(pod = null, rodzaj = '') { const { L, P, znane } = this.G, i = P.nr, n = L.kroki.length; this.es.stan(i < znane ? L.kroki[i].nazwa : 'Patrz i powtarzaj', pod ?? (i ? `${i} z ${n}` : `${L.nazwa}, próba ${this.proby[L.id]}`), rodzaj); this.kroki(); }
  kroki() { const { L, P } = this.G; this.es.kroki(L.kroki.map((_, i) => ({ t: this.nazwaKroku(i), s: i < P.nr ? 'ma' : i === P.nr ? 'on' : '' }))); }
  karta() { const G = this.G; if (!G) return null; const S = this.g.skate, lab = S.lab(), i = G.P.nr, K = G.L.kroki[min(i, G.L.kroki.length - 1)], wie = i < G.znane; return { tytul: wie ? K.nazwa : 'Jedź za skaterem', tekst: wie ? K.jak(lab, S.feetSide()) : 'Rusz, a skater ruszy przed tobą. Zrób każdy trik w tym samym miejscu.', ksztalt: wie ? K.ksztalt : null, stopka: `Od nowa: ${lab.back}. Zejście z deski kończy zadanie.` }; }
  naDesce(t, d) { const G = this.G; if (!G || this.stawiam) return; if (t === 'wrocil') return void (G.wroc = true); if (G.faza !== 'jazda') return; this.wynik(G.P.zdarzenie(t, d, this.g.skate.skater)); }
  wynik(r) {
    const G = this.G; if (!r) return; if (r.typ === 'krok') { this.dzwiek([880]); this.napis(); return this.g.skate.card(); }
    if (r.typ === 'pudlo') { G.faza = 'pudlo'; G.t = 1.5; this.dzwiek([260]); this.es.stan(r.czemu || 'Gleba', `${G.P.nr} z ${G.L.kroki.length}. Od nowa.`, 'zle'); return; } this.zaliczone();
  }
  zaliczone() {
    const G = this.G, { L } = G, S = this.g.skate, przed = poziom(ranking.elo).nr, nowa = !this.zaliczona(L); G.faza = 'brawo'; G.t = 3.4; if (nowa) { portfel.raz(klucz(L.id), L.zl, L.nazwa); ranking.raz(klucz(L.id), L.pkt, L.nazwa); }
    const p = poziom(ranking.elo), T = this.aktor?.s; this.dzwiek([880, 1320]); this.es.stan('Linia zaliczona', nowa ? `+${zl(L.zl)}, ranking +${L.pkt}${p.nr > przed ? `. Nowy poziom: ${p.nazwa}` : ''}` : `Próba ${this.proby[L.id]}`, 'dobrze'); this.kroki(); this.proby[L.id] = 0; this.kraweznik = bezpiecznie(S.skater); if (L.za && T) this.dymek('Dobra, siedzi. Jeździsz ze mną.');
  }
  dymek(tekst) { const s = this.aktor.s; this.g.captions?.()?.bubbles.say({ key: 'linie', group: 'linie', kto: KTO[this.G.L.za], tekst, mood: 'krzyk', dur: 2.6, src: () => ({ x: s.x, y: s.y + 1.7, z: s.z, top: s.y + 1.95 }) }); }
  dzwiek(l) { const S = this.g.sound; if (S.ctx) l.forEach((f, i) => S.hit(f, 0.14, 0.3, f < 400 ? 4 : 9, 'bandpass', { to: S.bus?.deska, delay: i * 0.07 })); }
  jazda(dt, me, deska) {
    const G = this.G, { L } = G, S = this.g.skate; if (S.menu.open) return; if (!deska || !S.active || S.spot?.id !== 'linia' || hypot(me.x - L.start[0], me.z - L.start[1]) > 130) return this.koniec(); if (G.wroc) { G.wroc = false; return this.odNowa(); }
    S.skater.chce = G.P.krokTeraz?.z.slizg ?? null; if (L.za) this.lider(dt); if (G.faza !== 'jazda') { if ((G.t -= dt) > 0) return; return G.faza === 'brawo' ? this.koniec() : this.odNowa(); } this.wynik(G.P.klatka(S.skater));
  }
  // Prowadzący rusza razem z graczem i zwalnia, gdy gracz zostaje z tyłu. Nazwę triku widać od chwili, w której go robi.
  lider(dt) {
    const G = this.G, { L } = G, A = this.aktor, s = this.g.skate.skater; if (!A) return; if (!G.ruszyl && G.faza === 'jazda' && s.v > 0.6) { G.ruszyl = true; A.jedz(); } const od = hypot(A.s.x - s.x, A.s.z - s.z); A.pilot.wolniej = zwolnij(A.pilot, max(0, min(ZWOLNIJ, ((od - 9) / 8) * ZWOLNIJ))); A.krok(dt); if (!G.dojechal && A.pilot.nr === L.trasa.triki.length - 1 && A.pilot.faza === 'dol') G.dojechal = bezpiecznie(A.s); if (G.faza !== 'jazda' || !G.ruszyl) return;
    const q = A.trwa, i = q && q.co !== 'manual' && ['lot', 'slizg', 'zeskok', 'dol'].includes(A.pilot.faza) ? A.pilot.nr + 1 : 0; if (i > G.znane) { G.znane = i; this.napis(); this.g.skate.card(); } if (A.gleba && !G.dojechal && !G.P.koniec) { G.faza = 'pudlo'; G.t = 1.2; this.es.stan('Tym razem to skater leży', 'Od nowa.', 'zle'); }
  }
  koniec() { const S = this.g.skate, aktor = this.aktor; this.G?.dojechal?.(); S.cam.bok = 0; S.skater.chce = null; if (this.kraweznik) { this.kraweznik(); this.kraweznik = null; } if (this.zdarzenie) { S.event = this.zdarzenie; this.zdarzenie = null; } this.G = null; this.tylkoMy(false); if (S.spot?.id === 'linia') S.spot = null; aktor?.schowaj(); this.es.kroki(null); this.es.pokaz(false); if (S.active) { S.ui.call('', '', 'small'); S.card(); } }
}
