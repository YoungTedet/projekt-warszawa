// Zadania na desce: linie na spotach i jazda za skaterem. Podchodzisz albo podjeżdżasz do kredy na ziemi, E lub B na padzie zaczyna, a po glebie albo pudle od razu stoisz znowu na starcie.
// Co trzeba zrobić i czy się udało, mówi zadania.js; ekran jest wspólny z grą w S.K.A.T.E. (src/ui/misja-skejt.js). Prowadzący skater jeździ na prawdziwej fizyce (film/aktor.js). Opis: docs/misje.md.
import { SPOTY } from '../skejt/miejsce.js';
import * as THREE from 'three';
import { portfel, zl } from '../../gracz/portfel.js';
import { poziom, ranking } from '../../gracz/ranking.js';
import { gracz } from '../../people/miasto.js';
import { STALI } from '../../people/obsada.js';
import { EkranSkejta } from '../../ui/misja-skejt.js';
import { Aktor } from '../film/aktor.js';
import { naDeske } from '../na-deske.js';
import { Postac } from '../postac.js';
import { Proba, ZWOLNIJ, linie } from './zadania.js';

const { hypot, min, max, cos, sin, PI } = Math, PRZY = 3.2, WIDAC = 70, WCZYTAJ = 95, KTO = { igla: 'Igła' }, SCENA = SPOTY.scena.rozmowa;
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
    this.g = g; this.nazwa = 'linie'; this.scena = null; this.podpowiedz = null; this.osoby = {}; this.imiona = { I: KTO.igla }; this.l = linie(); this.es = new EkranSkejta(g.hud.root); this.G = null; this.znakiK = null; this.proby = {};
    this.root = new THREE.Group(); this.root.name = 'linie'; g.scene.add(this.root); for (const L of this.l) { L.znak = kreda(L); this.root.add(L.znak); g.walkers?.post(...L.start, 0.8); if (L.lider) g.walkers?.post(...L.lider, 0.8); }
  }
  get wToku() { return !!this.G; }
  get mecz() { return !!this.G; } // w trakcie linii inne misje nie zaczepiają
  zaliczona(L) { return portfel.odebrane.has(klucz(L.id)); }
  cel() { return null; }
  klatka() {}
  znaki() { const m = this.g.minimap(), l = this.G ? [] : this.l.filter((L) => !this.zaliczona(L)), k = l.map((L) => L.id).join(); if (!m || this.znakiK === k) return; this.znakiK = k; m.znaki = m.znaki.filter((q) => q.id !== this.nazwa).concat(l.map((L) => ({ id: this.nazwa, x: L.start[0], z: L.start[1], typ: 'deska', blisko: true }))); }
  // Wpisy do zakładki „Wyzwania”: wybór stawia od razu na starcie.
  pozycje() { return this.l.map((L) => ({ label: L.nazwa, sub: `${L.za ? `${KTO[L.za]} jedzie przodem, powtarzasz każdy trik.` : `${L.kroki.map((k) => k.nazwa).join(', ')}.`} Miejsce: ${L.gdzie}.`, on: this.zaliczona(L), value: this.zaliczona(L) ? 'zaliczona' : zl(L.zl), act: () => { this.g.skate.menu.close(); this.zacznij(L); } })); }

  // ---------- w mieście ----------
  async wczytaj(L) { const f = await gracz(STALI[L.za], this.g.renderer), w = new THREE.Group(); f.mesh.name = `linie ${L.za}`; w.add(f.mesh); this.root.add(w); this.w = w; const P = (this.osoby.I = new Postac(f)); P.staw(L.lider[0] + cos(L.kurs) * 0.7, 0, L.lider[1] - sin(L.kurs) * 0.7, -L.kurs - PI / 2); P.naScene(w); P.robi('idle', 0); this.aktor = new Aktor(this.g, f.blizniak(), '#e2572b'); this.gotowy = true; if (this.G?.L === L) this.odNowa(); }
  krok(dt, me, deska) {
    this.podpowiedz = null; this.znaki(); let blisko = null, bd = PRZY;
    for (const L of this.l) { const d = hypot(me.x - L.start[0], me.z - L.start[1]); L.znak.visible = d < WIDAC; if (d < bd && Math.abs(me.y) < 1) { bd = d; blisko = L; } if (L.za) { if (d < WCZYTAJ && !this.praca) this.praca = this.wczytaj(L).catch((e) => { console.warn('Linie:', e.message); setTimeout(() => { this.praca = null; }, 8000); }); if (this.gotowy) { const on = this.G?.L !== L && d < WCZYTAJ + 20 && d <= hypot(me.x - SCENA[0], me.z - SCENA[1]); /* Igła gra też w S.K.A.T.E. przy scenie: stoi tam, gdzie graczowi bliżej */ this.w.visible = on; if (on) { const P = this.osoby.I; P.wzrok = d < 14 ? [me.x, me.y + 1.6, me.z] : null; P.krok(dt); P.naScene(this.w); } } } }
    if (this.G) return this.jazda(dt, me, deska); if (blisko && !(deska && me.v > 2.5)) { this.przy = blisko; this.podpowiedz = blisko.za ? { co: 'jedź za skaterem', kto: KTO[blisko.za] } : { co: 'zacznij linię', kto: blisko.nazwa }; }
  }
  zagadaj() { if (!this.podpowiedz || this.G || !this.g.body.gotowe) return false; this.podpowiedz = null; return this.zacznij(this.przy); }

  // ---------- przejazd ----------
  zacznij(L) {
    const S = this.g.skate; if (this.G || this.g.misje?.()?.scena || this.g.misje?.()?.mecz) return false; if (!naDeske(this.g, ...L.start, L.kurs)) return false;
    this.G = { L, P: new Proba(L), faza: 'jazda', t: 0, znane: L.za ? 0 : L.kroki.length }; this.zdarzenie = S.event; S.event = (t, d) => { this.zdarzenie.call(S, t, d); this.naDesce(t, d ?? {}); }; this.es.pokaz(true); this.es.tablica(null); this.tylkoMy(true); this.znaki(); if (L.za) S.cam.bok = 1.15; this.odNowa(); return true;
  }
  tylkoMy(on) { const B = this.g.captions?.()?.bubbles; if (B) { B.tylko = on ? 'linie' : null; if (on) B.clear(); } }
  odNowa() {
    const G = this.G, { L } = G, S = this.g.skate; this.stawiam = true; if (!naDeske(this.g, ...L.start, L.kurs)) { this.stawiam = false; return this.koniec(); } S.goSpot({ id: 'linia', karta: () => this.karta(), start: [...L.start, L.kurs] }); this.stawiam = false; S.ui.call('', '', 'small');
    G.P.start(); Object.assign(G, { faza: 'jazda', t: 0, ruszyl: false }); this.proby[L.id] = (this.proby[L.id] ?? 0) + 1; if (L.za && this.gotowy) { this.aktor.ustaw(L.trasa); this.nrLidera = 0; } this.napis(); S.card();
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
    const p = poziom(ranking.elo), T = this.aktor?.s; this.dzwiek([880, 1320]); this.es.stan('Linia zaliczona', nowa ? `+${zl(L.zl)}, ranking +${L.pkt}${p.nr > przed ? `. Nowy poziom: ${p.nazwa}` : ''}` : `Próba ${this.proby[L.id]}`, 'dobrze'); this.kroki(); this.proby[L.id] = 0; this.kraweznik = S.skater.kerbs; S.skater.kerbs = null; /* po ostatnim triku krawężnik za spotem nie może wywrócić */ if (L.za && T) this.dymek('Dobra, siedzi. Jeździsz ze mną.');
  }
  dymek(tekst) { const s = this.aktor.s; this.g.captions?.()?.bubbles.say({ key: 'linie', group: 'linie', kto: KTO.igla, tekst, mood: 'krzyk', dur: 2.6, src: () => ({ x: s.x, y: s.y + 1.7, z: s.z, top: s.y + 1.95 }) }); }
  dzwiek(l) { const S = this.g.sound; if (S.ctx) l.forEach((f, i) => S.hit(f, 0.14, 0.3, f < 400 ? 4 : 9, 'bandpass', { to: S.bus?.deska, delay: i * 0.07 })); }
  jazda(dt, me, deska) {
    const G = this.G, { L } = G, S = this.g.skate; if (S.menu.open) return; if (!deska || !S.active || S.spot?.id !== 'linia' || hypot(me.x - L.start[0], me.z - L.start[1]) > 130) return this.koniec(); if (G.wroc) { G.wroc = false; return this.odNowa(); }
    S.skater.chce = G.P.krokTeraz?.z.slizg ?? null; if (L.za) this.lider(dt); if (G.faza !== 'jazda') { if ((G.t -= dt) > 0) return; return G.faza === 'brawo' ? this.koniec() : this.odNowa(); } this.wynik(G.P.klatka(S.skater));
  }
  // Prowadzący rusza razem z graczem i zwalnia, gdy gracz zostaje z tyłu. Nazwę triku widać od chwili, w której go robi.
  lider(dt) {
    const G = this.G, A = this.aktor, s = this.g.skate.skater; if (!this.gotowy) return; if (!G.ruszyl && G.faza === 'jazda' && s.v > 0.6) { G.ruszyl = true; A.jedz(); } const od = hypot(A.s.x - s.x, A.s.z - s.z); A.pilot.wolniej = max(0, min(ZWOLNIJ, ((od - 9) / 8) * ZWOLNIJ)); A.krok(dt); if (G.faza !== 'jazda' || !G.ruszyl) return;
    const q = A.trwa, i = q && q.co !== 'manual' && ['lot', 'slizg', 'zeskok', 'dol'].includes(A.pilot.faza) ? A.pilot.nr + 1 : 0; if (i > G.znane) { G.znane = i; this.napis(); this.g.skate.card(); } if (A.gleba && !G.P.koniec) { G.faza = 'pudlo'; G.t = 1.2; this.es.stan('Tym razem to skater leży', 'Od nowa.', 'zle'); }
  }
  koniec() { const S = this.g.skate; S.cam.bok = 0; S.skater.chce = null; if (this.kraweznik) { S.skater.kerbs = this.kraweznik; this.kraweznik = null; } if (this.zdarzenie) { S.event = this.zdarzenie; this.zdarzenie = null; } this.G = null; this.tylkoMy(false); if (S.spot?.id === 'linia') S.spot = null; this.aktor?.schowaj(); this.es.kroki(null); this.es.pokaz(false); if (S.active) { S.ui.call('', '', 'small'); S.card(); } }
}
