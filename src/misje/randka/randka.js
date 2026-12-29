// Misja poboczna „Randka w ciemno”: Gracjan pisze SMS-a, że jest spóźniony na randkę w śniadaniowni „Baked”, a Oskar siada w ogródku dwa stoliki dalej i podpowiada mu przez słuchawkę. Łucja reaguje na każde słowo, paski Rizz i Przypał decydują o końcu.
// Drzewko z tekstami: drzewko.js (pisane razem z Tadeuszem), zasady: zasady.js, kto co robi: rezyseria.js, ruchy: pozy.js, aktorzy i rekwizyty: aktorzy.js, miny: mina.js, miejsca: miejsce.js, ekran: src/ui/misja-randka.js. Opis: docs/misje.md.
import * as THREE from 'three';
import { B, nameOf } from '../../player/gamepad.js';
import { portfel } from '../../gracz/portfel.js';
import { kontakty } from '../../gracz/kontakty.js';
import { wiadomosci } from '../../gracz/wiadomosci.js';
import { gracz } from '../../people/miasto.js';
import { STALI } from '../../people/obsada.js';
import { EkranRandki } from '../../ui/misja-randka.js';
import { Kwestie, spis } from '../../audio/kwestie.js';
import { compile } from '../../world/shaders.js';
import { Scena, clamp, czasKwestii } from '../scena.js';
import { ONA, OSKAR, POZEGNANIE, WEJSCIE, WYCHODZI, kat, zeBaked } from './miejsce.js';
import { Aktor, Stol } from './aktorzy.js';
import { KONIEC, KWESTIE, ODCHODZI, WEJDZ, WYBOR, pije } from './rezyseria.js';
import { K, LUDZIE, N, kwestia, nowyStan, widac, wygrana, zagraj } from './zasady.js';
import { URLS } from './nagrania.js';
import * as Z from './pozy.js';

const { hypot, exp, max, min, atan2, PI } = Math, WCZYTAJ = 60, WIDAC = 90, ODPISZ = 18, SMS_PO = 40, SAMO = 2, /* m: stąd da się odpisać klawiszem E; s: po ilu sekundach gry wpada SMS, a po ilu, gdy gra zaczyna się z linku */ DESKA = [5.2, 1.6], ID = 'gracjan', SCHOWA = [1.7, 3.2]; // s: ile czasu na „schowaj ten telefon”, żeby zdążyć od razu albo prawie
const RAD = 180 / PI, ILE = Object.keys(K).length, SCHOWAJ = 'Stary, schowaj ten telefon';

const sms = (l) => l.filter((x) => x[0] !== '*').map((x) => [x[0] === 'S' ? 'ja' : 'on', x.slice(2)]); // kwestie z drzewka jako dymki
export class Randka extends Scena {
  constructor(g, { odNowa = false } = {}) {
    super(g, 'randka2', LUDZIE, { stan: 'nowa', konce: [] }); this.zaIle = SMS_PO; if (odNowa) { this.zapisz({ stan: 'nowa', sms: null }); this.samo = true; this.zaIle = SAMO; } this.er = new EkranRandki(this.ekran); this.root = new THREE.Group(); this.root.name = 'randka'; this.root.visible = false; g.scene.add(this.root); this.timery = []; this.nagr = new Kwestie(g.sound, spis(URLS)); this.gdzie = zeBaked(...WEJSCIE); this.znak();
  }
  get zaliczona() { return this.zapis.stan === 'zrobione'; }
  // Znak zapytania na minimapie, dopóki misja czeka.
  znak() { const m = this.g.minimap(), on = !this.scena && !this.zaliczona; if (!m || this.znakOn === on) return; this.znakOn = on; m.znaki = m.znaki.filter((q) => q.id !== 'randka'); if (on) m.znaki.push({ id: 'randka', x: this.gdzie[0], z: this.gdzie[1], typ: '?' }); }
  menu() { const n = this.zapis.konce.length; return { label: 'Misja: randka w ciemno', sub: n ? `Odkryte zakończenia: ${n} z ${ILE}. Wybierz, żeby zagrać jeszcze raz.` : 'Gracjan (27) ma randkę z Łucją (26) w śniadaniowni „Baked” na Żurawiej i nic nie ogarnia.', value: { nowa: 'nowa', znowu: 'można powtórzyć', zrobione: 'zaliczona' }[this.zapis.stan], act: () => { const g = this.g; g.skate.menu.close(); if (this.scena) return; const T = g.controls.telefon; if (this.zapis.stan !== 'nowa' || !T) return void this.start(); this.samo = true; this.zaIle = 0; if (this.zapis.sms || this.rozmawia) T.rozmowa(ID); } }; }

  // ---------- poza sceną ----------
  wczytaj() {
    return (this.praca ??= (async () => {
      const g = this.g, l = await Promise.all(['gracjan', 'lucja', 'kelner', 'magda'].map((k) => gracz(STALI[k], g.renderer))), [G, P, Ke, B_] = l.map((f, i) => new Aktor(f, ['Gracjan', 'Łucja', 'Kelner', 'Magda'][i], this.root)); Object.assign(this, { G, P, K: Ke, B: B_ }); this.osoby = { G, P, K: Ke, B: B_ }; this.stol = await new Stol(this.root, this.osoby).wczytaj();
      const s = []; this.root.traverse((o) => { if (o.isMesh) s.push(o); }); await compile(g.renderer, s, g.camera, g.scene, g.target()); this.gotowa = true;
    })().catch((e) => { console.warn('Randka:', e.message); this.blad = e.message; this.proby = (this.proby ?? 0) + 1; if (this.proby < 4) setTimeout(() => { this.praca = null; }, 3000 * this.proby); }));
  }
  krok(dt, me) {
    this.znak(); this.podpowiedz = null; const d = hypot(me.x - this.gdzie[0], me.z - this.gdzie[1]), g = this.g, stan = this.zapis.stan; if (d < WCZYTAJ) this.wczytaj(); if (this.root.visible) this.root.visible = false;
    if (g.controls.telefon) this.pisz(dt, d); if (!g.mover.flying && !g.controls.telefon?.mapa?.on && !g.controls.telefon?.otwarty && Math.abs(me.y) < 0.6 && !this.zaliczona && d < ODPISZ) this.podpowiedz = { co: stan === 'nowa' ? 'odpisz' : 'spróbuj jeszcze raz', kto: 'Gracjan' };
  }
  // Rozmowa w aplikacji „Wiadomości” (src/gracz/wiadomosci.js): SMS wpada sam, z dowolnego miejsca w mieście, a ostatnia odpowiedź zaczyna randkę. `sms` w zapisie: brak, 'odp' (czeka na odpowiedź), 'start' (umówieni).
  pisz(dt, d) {
    const W = wiadomosci, Q = this.zapis, stan = Q.stan; if (this.rozmawia || W.pyta[ID] || stan === 'zrobione') return; if (stan === 'znowu') return W.zapytaj(ID, { o: ['Spróbuj jeszcze raz'], zrob: () => this.start() });
    if (Q.sms === 'start') { W.zapytaj(ID, { o: [N.sms2.o[0].t], zrob: () => this.start() }); return; } this.zaIle -= dt; if (this.zaIle > 0 && d > ODPISZ) return;
    if (Q.sms === 'odp') { W.ustaw(ID, sms(N.sms.l)); this.pytaj(); W.przypomnij(ID); return; } this.rozmawia = true; W.ustaw(ID, []); if (this.samo) { this.samo = false; this.g.controls.telefon.rozmowa(ID); }
    W.pisz(ID, sms(N.sms.l)).then((ok) => { this.rozmawia = false; if (!ok) return; this.zapisz({ sms: 'odp' }); this.pytaj(); });
  }
  pytaj() { wiadomosci.zapytaj(ID, { o: N.sms.o.map((o) => o.t), zrob: (i) => { const o = N.sms.o[i]; this.rozmawia = true; wiadomosci.pisz(ID, [['ja', o.t], ...sms(o.l), ...sms(N[o.n].l)]).then((ok) => { this.rozmawia = false; if (ok) this.zapisz({ sms: 'start' }); }); } }); }
  zagadaj() { if (!this.podpowiedz || this.scena) return false; const T = this.g.controls.telefon; if (this.zapis.stan !== 'nowa' || !T) return this.start(); T.rozmowa(ID); return true; }
  // Randka zaczyna się tam, gdzie gracz akurat jest: ekran ciemnieje i Oskar siedzi już w ogródku. Deska czeka przed Baked.
  start() {
    const g = this.g, C = g.controls, m = g.mover; if (this.scena) return false; if (C.scena || C.film || C.partia?.on) { g.skate.ui.toast('Najpierw skończ to, co robisz.'); return false; } C.telefon?.schowaj(); if (m.flying) m.flying = false; if (g.skate.active) g.toggleBoard();
    const [bx, bz] = zeBaked(1, 0), [dx, dz] = zeBaked(...DESKA), a = -(C.yaw ?? 0) - PI / 2; this.podpowiedz = null; this.poziom = m.y; this.punktZ = { x: m.x + Math.cos(a) * 3, z: m.z + Math.sin(a) * 3, y: m.y, ang: 0, mowi: 0, wzrok: null, oczy: () => [m.x + Math.cos(a) * 3, this.poziom + 1.5, m.z + Math.sin(a) * 3] }; this.drzwi = { x: bx, z: bz };
    const ok = this.zacznij(this.scenariusz(), { z: this.punktZ, stoi: [m.x, m.z], deska: { x: dx, z: dz, dir: 0 } }); if (!ok) g.skate.ui.toast('Stań na chwilę i spróbuj jeszcze raz.'); this.znak(); return ok;
  }
  poRozmowie() { return zeBaked(1, 0); }
  poScenie() { this.nagr.cicho(); this.g.sound.mixer.scena(false); this.g.pora?.(null); this.er.zamknij(); this.ekran.el.classList.remove('randka'); this.root.visible = false; this.naRandce = false; this.timery.length = 0; this.muzyka = this.dzwonek = 0; this.poziom = 0; this.znak(); }

  // ---------- klatka ----------
  zaraz(s, f) { this.timery.push({ t: s, f }); }
  ruch(dt) {
    if (!this.naRandce) return; for (const q of [...this.timery]) if ((q.t -= dt) <= 0) { this.timery.splice(this.timery.indexOf(q), 1); q.f(); } if (this.poKelnerze && !this.K.idzie) { const f = this.poKelnerze; this.poKelnerze = null; f(); }
    this.zycie(dt); this.spojrzenia(dt); for (const p of Object.values(this.osoby)) if (p.grupa.visible) p.krok(dt); this.stol.klatka(dt, this.ja); this.dzwieki(dt);
  }
  // Drobne ruchy, gdy nic się nie dzieje: łyk, kęs, włosy za ucho, kiwnięcie, gdy druga osoba mówi.
  zycie(dt) {
    if (this.stoja) return; for (const k of ['P', 'G']) { const A = this[k], D = this.stol.gdzie; A.nuda = (A.nuda ?? 3) - dt; if (A.nuda > 0 || A.akc || A.mowi || !A.siedzi || A.siedzi.k < 1 || A.patrzyNa || this.lupa) continue; A.nuda = 5 + Math.random() * 6; if (this.jedza && D[`talerz${k}`] === 'stol' && Math.random() < 0.62) A.graj('jedz', this.stol.cel(k, 'talerz')); else if (this[k === 'P' ? 'G' : 'P'].mowi) A.graj('kiwa'); else if (['czeka', 'karta', 'zla'].includes(this.mina) && k === 'P') continue; else if (A.co === A.pozy.get(Z.GRACJAN.podStolem)) continue; else if (Math.random() < 0.6 && (D[`kubek${k}`] === 'stol' || k === 'P')) pije(this, k); else A.graj(k === 'P' ? 'wlosy' : 'ucho'); }
  }
  spojrzenia(dt) {
    const { G, P } = this, t = (this.zegar = (this.zegar ?? 0) + dt), k = (G.trema = clamp(this.s.p / 100)), m = Z.NASTROJ[this.mina], sm = P.gra('smiech') || P.gra('smiechDlon'); P.cel4 = sm ? Z.NASTROJ.rozbawiona.twarz : m.twarz; P.nastroj = m.usmiech || sm ? 'smiech' : null; const zadowolony = this.s.r >= 60 && k < 0.4; G.cel4 = zadowolony ? [0.7, 0.35, 0.15, 0] : Z.TREMA(k); G.nastroj = G.gra('smiech') || zadowolony ? 'smiech' : null; this.B.cel4 = [0.7, 0.5, 0.1, 0]; this.K.cel4 = [0.4, 0.3, 0, 0];
    if (P.idzie || !P.grupa.visible) P.wzrok = null; else if (this.stoja) P.wzrok = G.oczy(); else { const w = m.wzrok, stol = P.swiat([0.5, 0.75, 0]); P.wzrok = P.patrzyNa ?? (w === 'dol' ? (t % 7 < 1.6 ? G.oczy() : stol) : w === 'bok' ? (t % 8 < 1.6 ? G.oczy() : [...zeBaked(5, 7)].flatMap((v, i) => (i ? [1.4, v] : [v]))) : w === 'karta' ? P.swiat([0.42, 1.0, 0]) : w === 'telefon' ? P.swiat([0.42, 0.95, 0.04]) : P.gra('kradnij') || P.gra('jedz') ? stol : this.polprofil(P, G)); }
    const pod = G.co === G.pozy.get(Z.GRACJAN.podStolem); G.wzrok = G.idzie ? null : pod ? G.swiat([0.42, 0.72, 0]) : G.patrzyNa ?? (G.gra('jedz') ? G.swiat([0.5, 0.75, 0]) : k > 0.55 && t % 6 < 1.1 ? G.swiat([0.5, 0.75, 0.1]) : P.grupa.visible && !P.idzie ? (this.stoja ? P.oczy() : this.polprofil(G, P, 0.8)) : P.grupa.visible ? P.oczy() : this.ja.oczy());
    this.ja.wzrok = this.naCo2 ? this.K.oczy() : P.grupa.visible ? P.oczy() : G.oczy(); if (this.gestDo > 0 && (this.gestDo -= dt) <= 0) this.ja.gestO = null;
  }
  // Kto patrzy na drugą osobę, tego Oskar widzi z profilu, a z profilu nie widać miny. Głowa staje w pół drogi, jak w filmie.
  polprofil(kto, naKogo, k = 0.62) { const a = kto.oczy(), kier = (b) => { const d = hypot(b[0] - a[0], b[2] - a[2]) || 1; return [(b[0] - a[0]) / d, (b[2] - a[2]) / d]; }, n = naKogo.oczy(), [gx, gz] = kier(n), [ox, oz] = kier(this.ja.oczy()); return [a[0] + gx * k + ox * (1 - k), n[1], a[2] + gz * k + oz * (1 - k)]; }
  pozaP(m) { return Z.NASTROJ[m].cialo; }
  nastroj(m, czas = 0.8) { this.mina = m; if (this.P.siedzi) this.P.poza(Z.NASTROJ[m].cialo, czas); }
  lupaNa(s) { this.lupa = true; this.zaraz(s, () => { this.lupa = false; }); }
  gest(n) { this.ja.gestO = n; this.ja.t0G = this.ja.t; this.gestDo = 2.6; }

  // ---------- dźwięki ----------
  stuk(f, t, g, q = 2) { const S = this.g.sound; if (S.ctx) S.hit(f * (0.95 + Math.random() * 0.1), t, g, q, 'bandpass', { to: S.bus.deska }); }
  pik(n) { for (let i = 0; i < n; i++) this.zaraz(i * 0.22 + 0.01, () => this.stuk(2600, 0.07, 0.35, 12)); }
  nuta() { [784, 988, 1175, 988].forEach((f, i) => this.zaraz(0.3 + i * 0.35, () => this.stuk(f, 0.25, 0.25, 14))); }
  blysk() { this.stuk(3200, 0.03, 0.35, 3); this.zaraz(0.05, () => this.stuk(1800, 0.03, 0.25, 3)); }
  // Głośnik ogródka (prosty bit 88 uderzeń na minutę) i wibracje telefonu.
  dzwieki(dt) {
    if (this.muzyka > 0) { this.muzyka -= dt; const co = 60 / 88 / 4, a = Math.floor((this.takt ?? 0) / co); this.takt = (this.takt ?? 0) + dt; const b = Math.floor(this.takt / co); if (a !== b) { const i = b % 16, g = 0.12 * clamp(this.muzyka / 4); if ([0, 6, 10].includes(i)) this.stuk(75, 0.16, g * 2.2, 1.5); if (i === 4 || i === 12) this.stuk(1500, 0.09, g, 0.8); if (i % 2 === 0) this.stuk(7000, 0.025, g * 0.4, 1); if ([0, 3, 8, 11].includes(i)) this.stuk([110, 131, 98, 87][Math.floor(b / 16) % 4], 0.22, g * 1.6, 9); } }
    if (this.dzwonek > 0) { const a = this.dzwonek; this.dzwonek -= dt; if (Math.floor(a * 1.4) !== Math.floor(this.dzwonek * 1.4)) this.stuk(170, 0.4, 0.5, 5); }
  }

  // ---------- widok ----------
  zOczuOskara(dt) {
    if (!this.naRandce) return super.zOczuOskara(dt); const o = this.ja.oczy(), { P, G } = this, p = P.oczy(), g = G.oczy(), L = kat(OSKAR.a), pr = [-Math.sin(L), Math.cos(L)], para = P.grupa.visible && hypot(p[0] - g[0], p[2] - g[2]) < 2.6, idzieG = !para && G.grupa.visible && !P.grupa.visible; let c, h, bok = this.ekran.odpEl.hidden && this.ekran.wyborEl.hidden ? 0.12 : 0.55, zoom = 1;
    if (this.naCo2 === 'kelner') { c = this.K.oczy(); h = 0.62; bok = 0.25; c = [c[0], c[1] - 0.12, c[2]]; } else if (this.gestDo > 0) { c = [(p[0] + g[0]) / 2, 0.62, (p[2] + g[2]) / 2]; h = 3.1; bok = 0; } else if (this.lupa && P.grupa.visible) { c = [p[0], p[1] - 0.03, p[2]]; h = 0.24; bok *= 0.3; } else if (idzieG) { c = [g[0], g[1] - 0.18, g[2]]; h = 0.62; bok *= 0.6; } else { const s = para ? [(p[0] + g[0]) / 2, (p[1] + g[1]) / 2 - 0.2, (p[2] + g[2]) / 2] : [p[0], p[1] - 0.2, p[2]]; c = s; h = this.kadrH ?? 0.86; }
    const d = hypot(c[0] - o[0], c[2] - o[2]), fov = 2 * Math.atan((h * zoom) / max(0.8, d)) * RAD * (this.g.camera.aspect < 1.5 ? 1.2 : 1), cel = [c[0] + pr[0] * bok, c[1], c[2] + pr[1] * bok], V = (this.widokR ??= { p: [...o], c: [...cel], fov }), k = 1 - exp(-dt * 3.6); for (let n = 0; n < 3; n++) { V.p[n] += (o[n] - V.p[n]) * k * 0.5; V.c[n] += (cel[n] - V.c[n]) * k; } V.fov += (min(62, fov) - V.fov) * k; this.rozgladaj(dt); return { p: V.p, c: V.c, fov: V.fov, obrot: this.obrot, bliska: this.gestDo > 0 ? 0.08 : 0.3 };
  }

  // ---------- klocki ----------
  *az(f, maks = 10) { for (let t = 0; t < maks && !f(); ) t += yield; }
  przycisk(i, klawisz) { return this.urzadzenie === 'pad' ? nameOf(this.g.controls.pad.kind, i) : klawisz; }
  *graj(f, ...a) { const r = f?.(this, ...a); if (r?.next) yield* r; }
  // Kwestia przy stoliku: podpis na dole, a mówiący gestykuluje. A, spacja albo klik idzie dalej.
  *mow(x) {
    const q = kwestia(x), E = this.ekran, tekst = q.tekst ?? '', cue = KWESTIE.filter(([w]) => w.test(x)); for (const [, f, po] of cue) if (!po) yield* this.graj(f, q);
    const p = q.kto === 'S' ? this.ja : this.osoby[q.kto] ?? null, sam = this.gluchy === true && (q.kto === 'G' || q.kto === 'P') && !/słuchawce/.test(q.jak ?? ''), b = q.opis || sam ? null : yield* this.nagr.czekaj(x), gra = this.nagr.graj(b, this.skad(q, p)), czas = gra ? gra.dur + 0.12 : czasKwestii(q.opis ?? tekst) + (q.opis ? 0.3 : 0); if (p) p.nagranie = gra?.usta ?? null; if (q.opis) E.mowa('opis', '', q.opis); else E.mowa(q.kto === 'S' ? 'O' : q.kto, LUDZIE[q.kto] + (q.jak ? `, ${q.jak}` : ''), tekst.charAt(0).toUpperCase() + tekst.slice(1)); if (p && !sam) p.mowi = 1; this.mowi = q.kto; const stoi = p && !p.siedzi && p !== this.ja && !p.idzie; if (stoi && this.stoja) p.robi('talk', 0.4);
    for (let t = 0; t < czas; ) { E.dalej(this.dalejNapis()); t += yield; if (t > 0.3 && (this.we.a || this.mysz.klik)) break; if (p && t > czas - (gra ? 0.12 : 0.35)) p.mowi = 0; if (this.we.y) this.lupa = !this.lupa; } if (gra) this.nagr.cicho(); if (p) { p.mowi = 0; p.nagranie = null; } if (stoi && this.stoja && p.co === 'talk') p.robi('idle', 0.4); this.mowi = null; E.dalej(null); E.mowa(null); for (const [, f, po] of cue) if (po) yield* this.graj(f, q); yield* this.czekaj(0.14);
  }
  // Skąd dochodzi głos: strona według położenia mówiącego w kadrze. Gdy słuchawka Gracjana padła, parę słychać tylko z dwóch stolików.
  skad(q, p) { if (/słuchawce/.test(q.jak ?? '')) return { sluchawka: true, g: 0.9 }; if (!p || p === this.ja) return {}; const o = this.ja.oczy(), [x, , z] = p.oczy(), w = this.g.controls.yaw ?? 0, dx = x - o[0], dz = z - o[2]; return { pan: clamp((Math.cos(w) * dx - Math.sin(w) * dz) / (hypot(dx, dz) + 1), -1, 1) * 0.6, g: this.gluchy ? 0.55 : 1 }; }
  *kwestie(l) { const w = widac(l, this.s.f); this.nagr.gotuj(w); for (const x of w) yield* this.mow(x); }
  wskazniki() { const w = this.P.grupa.visible && this.P.siedzi && this.teraz !== 'os'; this.ekran.klawisze([...(w ? [[this.przycisk(B.Y, 'C'), this.lupa ? 'patrz na oboje' : 'przyjrzyj się Łucji']] : []), [this.przycisk(B.B, 'Esc'), 'przerwij']]); }
  opisy(l) { const n = this.urzadzenie === 'pad' ? [B.LB, B.RB, B.RT].map((i) => nameOf(this.g.controls.pad.kind, i)) : ['1', '2', '3']; return l.map((o, i) => { const q = (o.l ?? []).map(kwestia).find((x) => x.tekst && (x.kto === 'G' || x.kto === 'S')); return { klawisz: n[i], tytul: o.t, cytat: this.teraz === 'os' || this.teraz === 'migi' ? '' : q ? `„${q.tekst}”` : '', mocny: !!o.ryz }; }); }
  // Czeka na podpowiedź. Zwraca numer, −1 (czas minął) albo null (przerwij).
  *podpowiedzi(l, czas) {
    const E = this.ekran, daj = (t) => this.er.podpowiedzi(this.opisy(l), t); let zostalo = czas, u = this.urzadzenie; daj(czas); this.wskazniki();
    for (;;) {
      const dt = yield, w = this.we; zostalo -= dt; if (u !== this.urzadzenie) { u = this.urzadzenie; E.odpKlawisze(this.opisy(l).map((q) => q.klawisz)); this.wskazniki(); } if (w.y) { this.lupa = !this.lupa; this.wskazniki(); } const nr = E.odpKlik || w.odp; if (nr && l[nr - 1]) { this.er.podpowiedzi(null); E.klawisze(null); this.stuk(1500, 0.02, 0.16, 4); return nr - 1; } if (zostalo <= 0) { this.er.podpowiedzi(null); E.klawisze(null); return -1; }
      if (w.b) { this.er.podpowiedzi(null); E.klawisze(null); if ((yield* this.wybor(['Podpowiadam dalej', 'Wstaję i idę'], 0)) === 1) return null; zostalo = max(zostalo, 4); daj(zostalo); this.wskazniki(); }
    }
  }
  // Telefon pod stołem: liczy się, jak szybko Oskar krzyknie w słuchawkę.
  *krzyknij() {
    const E = this.ekran; for (let t = 0; t < SCHOWA[1]; ) { E.stan(`${this.przycisk(B.X, 'Z')}: „${SCHOWAJ}”`, 'szach'); t += yield; if (this.we.x || (this.urzadzenie === 'mysz' && this.mysz.klik)) { E.stan(null); this.G.patrzyNa = this.ja.oczy(); this.zaraz(1, () => { this.G.patrzyNa = null; }); yield* this.mow(`S:${SCHOWAJ}.`); return t < SCHOWA[0] ? 0 : 1; } } E.stan(null); return -1;
  }

  // ---------- SMS-y ----------
  // Rozmowa w telefonie. l: kwestie. Rozmowa przed randką toczy się w telefonie gracza (start()).
  *smsuj(l) {
    const R = this.er; for (const x of l) { if (x[0] === '*') { yield* this.czekaj(0.5); R.dymek('*', x.slice(1)); yield* this.czekaj(czasKwestii(x) * 0.8); continue; } const kto = x[0], t = x.slice(2); if (kto === 'G') { R.pisze(true); for (let k = 0.5 + t.length / 38; k > 0; k -= yield) if (this.we.a || this.mysz.klik) k = 0; } else yield* this.czekaj(0.7); R.dymek(kto, t); this.stuk(kto === 'G' ? 1250 : 900, 0.08, 0.22, 8); yield* this.czekaj(0.45); }
  }

  // ---------- scenariusz ----------
  // SMS-y nie czekają na postacie z bliska: te doczytują się w trakcie, a kto był szybszy, widzi ciemny ekran z napisem. Gdy się nie uda, ekran mówi dlaczego.
  *doczekaj() { for (let t = 0; !this.gotowa; t += yield) { this.wczytaj(); if (this.proby >= 4 || t > 90) { this.ekran.mowa('opis', '', `Nie udało się wczytać randki (${this.blad ?? 'za długo'}). Odśwież stronę i spróbuj jeszcze raz.`); yield* this.czekaj(8); this.ekran.mowa(null); return false; } if (t > 0.6) this.ekran.stan('Wczytuję ogródek Baked…', ''); } this.ekran.stan(null); return true; }
  *scenariusz() {
    this.wczytaj(); this.opisStartu = N.sms2.l.filter((x) => x[0] === '*'); for (;;) {
      yield* this.mrok(1, 0.5); this.er.smsy(null); if (!(yield* this.doczekaj())) { yield* this.mrok(0, 0.4); return; } for (const x of this.opisStartu) { this.ekran.mowa('opis', '', x.slice(1)); yield* this.czekaj(czasKwestii(x) * 0.75); this.ekran.mowa(null); } const e = yield* this.randka(); this.sprzataj(); if (!e) { yield* this.mrok(1, 0.4); this.wyjdz(); yield; yield* this.mrok(0, 0.4); return; } if (!(yield* this.wynik(e))) { yield* this.mrok(1, 0.4); this.wyjdz(); yield; yield* this.mrok(0, 0.4); return; }
    }
  }
  sprzataj() { const E = this.ekran; this.nagr.cicho(); this.er.podpowiedzi(null); E.klawisze(null); E.stan(null); E.mowa(null); this.lupa = false; this.naCo2 = null; }
  // Umówili się na dziesiątą rano, więc na czas randki jest dzień; po niej wraca pora, którą miał gracz.
  siadaj() {
    this.g.pora?.(0); this.poziom = 0; Object.assign(this.punktZ, this.drzwi, { y: 0 }); if (this.g.skate.parked) this.g.skate.parked.y = 0;
    const { G, P, K: Ke, B: Be, ja } = this, m = this.g.mover, [x, z] = zeBaked(OSKAR.u, OSKAR.v); this.s = nowyStan(); this.timery.length = 0; this.poKelnerze = null; this.gluchy = false; this.jedza = this.stoja = this.gadanina = this.kingaKoniec = this.lupa = false; this.zamowil = null; this.muzyka = this.dzwonek = 0; this.kadrH = null; this.gestDo = 0; this.root.visible = true;
    for (const A of [G, P, Ke, Be]) { A.grupa.visible = false; A.mowi = 0; A.patrzyNa = A.wzrok = null; A.nuda = 4 + Math.random() * 3; A.stan(-9, 4, 0); } this.stol.czysto(); this.stol.daj('sluchawka', 'ucho'); P.grupa.visible = true; this.mina = 'czeka'; P.usiadz(ONA, Z.NASTROJ.czeka.cialo, 0); Object.assign(m, { x, y: 0, z, vx: 0, vz: 0, vy: 0 }); ja.staw(x, 0, z, kat(OSKAR.a)); ja.gestO = null; ja.robi(Z.OSKAR, 0); ja.spokojneRece = true;
    this.naRandce = true; this.g.sound.mixer.scena(this.nagr.sa); this.widokR = null; this.obrot = [0, 0]; this.ekran.tryb('gra'); this.ekran.el.classList.add('randka'); ja.krok(0.05); P.krok(0.05); this.stol.klatka(0.05, ja);
  }
  // Prowadzi po drzewku od wejścia Gracjana. Zwraca klucz zakończenia albo null, gdy gracz przerwał.
  *randka() {
    this.siadaj(); yield; yield* this.mrok(0, 0.7); this.er.stan(this.s); if (!this.zapis.konce.length) this.g.skate.ui.toast('Pilnuj Rizzu i uważaj na Przypał. Na każdą podpowiedź masz mało czasu.'); let id = 'r1';
    for (;;) {
      const m = N[id]; this.nagr.gotuj(widac([...(m.l ?? []), ...[...m.o, ...(m.auto ? [m.auto] : [])].flatMap((o) => [...(o.l ?? []).slice(0, 2), ...(o.ok ?? []).slice(0, 1), ...(o.zle ?? []).slice(0, 1)])], this.s.f)); const bez = this.teraz === 'gada' && id === 'gada'; this.teraz = id; if (!bez) yield* this.graj(WEJDZ[id]); yield* this.kwestie((m.l ?? []).filter((x) => !/^\*(Co Gracjan ma|Oskar może krzyknąć)/.test(x))); let k, o;
      if (m.los) { k = Math.floor(Math.random() * m.o.length); o = m.o[k]; } else { k = id === 'r3szpt' ? yield* this.krzyknij() : yield* this.podpowiedzi(m.o, m.czas ?? 10); if (k === null) return null; o = k < 0 ? m.auto ?? m.o[0] : m.o[k]; } this.lupa = false;
      const przed = { ...this.s }, w = zagraj(this.s, o); yield* this.graj(WYBOR[`${id}.${k < 0 ? 'auto' : k}`], w.ry); if (k < 0 && id !== 'r3szpt') this.ekran.nastroj('Za późno, Gracjan mówi sam', 'zly'); yield* this.poWyborze(w, przed); this.ekran.nastroj(null); if (w.e) return yield* this.koncz(w.e); id = w.n;
    }
  }
  // Kwestie po wyborze: Łucja reaguje miną, gdy tylko Gracjan skończy zdanie, a paski ruszają razem z nią.
  *poWyborze(w, przed) {
    this.nagr.gotuj(widac(w.l, this.s.f)); const dr = this.s.r - przed.r, dp = this.s.p - przed.p, l = widac(w.l, this.s.f); let raz = false; const reaguj = () => { if (raz) return; raz = true; this.er.stan(this.s); this.stuk(dr > 0 && dp <= 0 ? 1700 : 420, 0.12, 0.22, 7); if (!this.P.grupa.visible || !this.P.siedzi) return; this.nastroj(dr <= -14 ? 'zla' : dp >= 15 ? 'zdziwiona' : dr < 0 ? 'znudzona' : dr >= 12 ? 'rozbawiona' : dr > 0 ? 'ciekawa' : dp > 0 ? 'zdziwiona' : 'spokojna'); if (dp >= 20 || dr <= -14) this.zaraz(1.3, () => this.G.siedzi && !this.G.akc && this.G.graj('twarz')); };
    for (const x of l) { if (/^[PBK]:/.test(x)) reaguj(); yield* this.mow(x); } reaguj(); yield* this.czekaj(0.35);
  }
  // Oskar wstaje i zabiera sprzed pary puste krzesło.
  *krzeslo() { const m = this.g.mover, ja = this.ja, idz = (u, v, a, co) => { const [x, z] = zeBaked(u, v); Object.assign(m, { x, y: 0, z }); ja.staw(x, 0, z, kat(a)); ja.robi(co, 0); this.widokR = null; }; yield* this.mrok(1, 0.3); idz(3.75, 2.35, PI + 0.5, 'idle'); this.kadrH = 1.0; this.P.patrzyNa = ja.oczy(); yield; this.P.patrzyNa = ja.oczy(); this.G.patrzyNa = ja.oczy(); yield* this.mrok(0, 0.3); yield* this.czekaj(1.9); yield* this.mrok(1, 0.3); this.stol.daj('krzeslo', 'stoi'); this.stuk(240, 0.12, 0.5); this.kadrH = null; idz(OSKAR.u, OSKAR.v, OSKAR.a, Z.OSKAR); this.P.patrzyNa = this.G.patrzyNa = null; yield; yield* this.mrok(0, 0.3); }
  // Para żegna się przed wejściem.
  przedLokal() { const { G, P } = this, D = this.stol; this.stoja = true; this.jedza = false; for (const n of ['telefonP', 'telefonG', 'terminal']) D.daj(n, null); this.K.droga = null; this.K.grupa.visible = false; G.stan(...POZEGNANIE.on); P.stan(...POZEGNANIE.ona); G.akc = P.akc = null; this.kadrH = 1.05; this.widokR = null; }
  // Oskar na chodniku, gdy już wyszedł z ogródka.
  *naUlice() { yield* this.mrok(1, 0.5); const [x, z] = zeBaked(...WYCHODZI), m = this.g.mover; Object.assign(m, { x, y: 0, z, vx: 0, vz: 0 }); this.ja.staw(x, 0, z, kat(PI + 0.36)); this.ja.robi('idle', 0); this.kadrH = 1.25; this.widokR = null; yield; yield* this.mrok(0, 0.6); }
  *koncz(e) {
    this.nr = e; yield* this.graj(KONIEC[e]); if (e === 'druga') { this.gadanina = true; yield* this.naUlice(); this.P.mowi = 1; this.P.graj('smiech'); yield* this.czekaj(2.6); this.P.mowi = 0; this.er.stan(null); this.er.smsy('Gracjan'); const l = widac(K.druga.l, this.s.f).filter((x) => !/^\*Dostajesz/.test(x)); yield* this.smsuj(l); wiadomosci.dopisz(ID, sms(l)); yield* this.czekaj(1.6); this.er.smsy(null); return e; }
    const l = widac(K[e].l, this.s.f), ost = l.findLastIndex((x) => x.startsWith('P:')); for (const [i, x] of l.entries()) { yield* this.mow(x); if (i === ost && ['wychodzi', 'kinga', 'napisz', 'nie'].includes(e)) { ODCHODZI(this); if (this.stoja) this.G.robi(e === 'napisz' ? 'idle' : 'shrug', 0.5); else this.zaraz(1.6, () => this.G.siedzi && this.G.poza(Z.GRACJAN.zalamany, 0.9)); yield* this.czekaj(1.4); if (!this.stoja) this.G.patrzyNa = e === 'wychodzi' || e === 'kinga' ? this.ja.oczy() : null; } } yield* this.czekaj(1.6); return e;
  }
  // Karta z wynikiem i nagrodą. true: gramy jeszcze raz.
  *wynik(e) {
    const Q = K[e], nowe = !this.zapis.konce.includes(e), konce = nowe ? [...this.zapis.konce, e] : this.zapis.konce, w = wygrana(e), nagrody = []; this.zapisz({ stan: w || this.zaliczona ? 'zrobione' : 'znowu', konce }); if (w) { if (portfel.raz('misja-randka-baked', 150, 'Misja: randka Gracjana')) nagrody.push('150 zł'); if (this.g.karta('tinderowa')) nagrody.push('Karta „Tinderówa”'); if (kontakty.dodaj('gracjan')) nagrody.push('Gracjan w Kontaktach'); this.stuk(1568, 0.3, 0.3, 14); }
    this.er.stan(null); this.er.koniec({ tytul: Q.t, wyn: Q.wyn, r: this.s.r, p: this.s.p, nagrody, odkryte: `Odkryte zakończenia: ${konce.length} z ${ILE}` }); const k = yield* this.wybor(w ? ['Kończę', 'Jeszcze raz'] : ['Jeszcze raz', 'Kończę'], w ? 0 : 1); this.er.koniec(null); return w ? k === 1 : k === 0;
  }
  // Po randce gracz stoi na chodniku przy ogródku.
  wyjdz() { this.g.pora?.(null); this.naRandce = false; this.root.visible = false; this.er.stan(null); this.ekran.el.classList.remove('randka'); this.ekran.tryb('kino'); const [x, z] = zeBaked(...WYCHODZI); this.ja.spokojneRece = false; this.ja.gestO = null; this.z = this.punktZ; this.stoje(x, z); this.ja.robi('idle', 0); }
}
