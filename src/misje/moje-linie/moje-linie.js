// Własne linie gracza: gra zapisuje każdą udaną linię, a w menu, w zakładce „Moje linie”, można ją potem nagrywać tyle razy, ile się chce: z dowolnego miejsca (plan.js) albo jadąc obok na desce z kamerą VX (film/filmowanie.js).
// Zapis przejazdu: zapis.js, pamięć przeglądarki: magazyn.js, skater z zapisu: duch.js, ekran: src/ui/moje-linie.js. Opis: docs/misje.md, sekcja 14.
import { B } from '../../player/gamepad.js';
import { EkranFilmu } from '../../ui/film.js';
import { EkranKrecenia } from '../../ui/moje-linie.js';
import { Filmowanie } from '../film/filmowanie.js';
import { zapiszNaDysk, zwolnij } from '../film/nagranie.js';
import { compile } from '../../world/shaders.js';
import { Duch } from './duch.js';
import { Magazyn } from './magazyn.js';
import { Plan } from './plan.js';
import { Rejestrator, nazwaLinii, trikow } from './zapis.js';

const DATA = new Intl.DateTimeFormat('pl-PL', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }), GUZIKI = ['Zapisz na dysk', 'Nagraj jeszcze raz', 'Wyjdź'], BRAK = ['Nagraj jeszcze raz', 'Wyjdź'];
export class MojeLinie {
  constructor(g) {
    this.g = g; this.nazwa = 'moje-linie'; this.podpowiedz = null; this.osoby = {}; this.imiona = {}; this.wybrana = null; this.stan = null; /* null | 'plan' | 'deska' | 'podglad' */ this.magazyn = new Magazyn(() => g.skate.menu.redraw()); this.rec = new Rejestrator((L) => this.zapisz(L, true));
    g.skate.nagrywa = this.rec; g.skate.mojeLinie = () => this.pozycje();
  }
  get scena() { return this.stan === 'plan' || this.stan === 'podglad' ? this : null; }
  get tempo() { return this.stan === 'plan' ? this.plan.tempo : 1; }
  get wToku() { return !!this.stan; }
  get mecz() { return !!this.stan; } // w trakcie kręcenia inne misje nie zaczepiają
  cel() { return null; }
  zagadaj() { return false; }

  // ---------- zapis ----------
  zapisz(L, sama = false) {
    const teraz = new Date(); let id = teraz.getTime(); while (this.magazyn.l.some((q) => q.id === id)) id++; const gdzie = this.g.controls.telefon?.aparat?.miejsce?.() ?? 'Warszawa'; Object.assign(L, { id, kiedy: DATA.format(teraz), gdzie, stala: !sama }); this.magazyn.zapisz(L).then((ok) => { if (!ok) this.g.skate.ui.toast('Linia zapisana tylko do zamknięcia gry, bo przeglądarka nie dała miejsca'); });
    this.g.skate.ui.toast(sama ? `Linia zapisana (${trikow(L.triki.length)}). Nagrasz ją w menu, zakładka Moje linie` : 'Przejazd zapisany');
  }
  // ---------- menu ----------
  pozycje() {
    const W = this.wybrana, M = this.g.skate.menu, zostan = (f) => () => { f(); return true; };
    if (W && this.magazyn.l.includes(W)) return [
      { head: nazwaLinii(W, 8), label: 'Nagraj z dowolnego miejsca', sub: 'Przejazd leci w kółko, a Ty stawiasz kamerę, gdzie chcesz. Jest też zwolnione tempo.', act: () => { M.close(); this.krec(W, 'plan'); } },
      { label: 'Nagraj z deski, kamerą VX', sub: 'Jedziesz obok samego siebie z kamerą w ręku.', act: () => { M.close(); this.krec(W, 'deska'); } },
      { label: 'Zatrzymaj na stałe', sub: 'Bez tego zostaje 30 ostatnich linii, a starsze znikają same.', value: W.stala ? 'tak' : 'nie', act: zostan(() => { W.stala = !W.stala; this.magazyn.zapisz(W); }) },
      { label: 'Usuń', value: this.pewny ? 'na pewno? wybierz jeszcze raz' : '', act: zostan(() => { if (this.pewny) { this.magazyn.usun(W); this.wybrana = null; } this.pewny = !this.pewny; }) },
      { label: 'Wróć do listy', act: zostan(() => { this.wybrana = null; this.pewny = false; }) }];
    this.wybrana = null; this.pewny = false; const teraz = this.rec.calosc(), o = teraz?.triki.length ? teraz : this.rec.ostatni ?? teraz, l = this.magazyn.l, wpis = o && !o.komplet && { label: 'Zapisz ostatni przejazd', sub: `${nazwaLinii(o)}, ${Math.round(o.czas)} s. Przydaje się, gdy linia nie zapisała się sama, na przykład przez glebę na końcu.`, act: zostan(() => { o.komplet = true; this.zapisz(o); }) };
    return [...(wpis ? [wpis] : []), ...l.map((L, i) => ({ ...(i ? {} : { head: 'Zapisane linie' }), label: nazwaLinii(L), sub: `${L.gdzie}, ${L.kiedy}, ${Math.round(L.czas)} s`, value: L.stala ? 'na stałe' : trikow(L.triki.length), act: zostan(() => { this.wybrana = L; }) })), ...(l.length ? [] : [{ label: 'Nie masz jeszcze żadnej linii', sub: 'Zrób co najmniej dwa triki, jeden po drugim i bez gleby. Linia zapisze się sama, a potem nagrasz ją stąd, ile razy zechcesz.', act: () => true }])];
  }

  // ---------- kręcenie ----------
  async krec(L, jak) {
    const g = this.g, S = g.skate, m = g.misje?.(); if (this.stan || S.film || m?.scena || m?.mecz || g.controls.partia?.on) return S.ui.toast('Najpierw skończ to, co teraz robisz'); if (!g.body.gotowe || !S.rider.fig?.blizniak) return S.ui.toast('Chwila, postać jeszcze się wczytuje');
    if (!this.duch) { this.duch = new Duch(g); const l = []; this.duch.rider.root.traverse((q) => { if (q.isMesh) l.push(q); }); this.stan = 'podglad'; g.controls.scena = this; this.pusto = true; try { await compile(g.renderer, l, g.camera, g.scene, g.target()); } catch (e) { console.warn('Moje linie:', e.message); } this.pusto = false; g.controls.scena = null; this.stan = null; }
    const s = S.active ? S.skater : g.mover; this.skad = { x: s.x, y: s.y, z: s.z, dir: S.active ? s.dir : null, yaw: g.controls.yaw, pitch: g.controls.pitch, lot: g.mover.flying }; this.L = L; this.jak = jak; this.rec.zejscie(); if (S.active) g.toggleBoard(); S.forget(); this.dymki(true); this.ruszaj();
  }
  ruszaj(znowu = false) {
    const L = this.L, nazwa = nazwaLinii(L); this.stan = this.jak; if (this.jak === 'plan') { this.plan ??= new Plan(this.g, this.duch, (this.ekran ??= new EkranKrecenia(this.g.hud.root))); return this.plan.start(L, nazwa, (klip) => (klip ? this.pokaz(klip) : this.wroc()), znowu); }
    this.F ??= new Filmowanie(this.g, this.duch, (this.ef = new EkranFilmu(this.g.hud.root))); const T = this.duch.wczytaj(L); this.F.start({ trasa: T, styl: 'blisko', bok: this.strona(T), nazwa: 'Moja linia', opis: nazwa, naKoniec: (w) => { this.ef.zamknij(); if (w.powod === 'przerwane') { w.klip.then(zwolnij); this.wroc(); } else this.pokaz(w.klip, { gleba: 'Gleba, ale film do tego miejsca jest.', zgubiony: 'Skater uciekł, film urywa się w tym miejscu.' }[w.powod]); } });
  }
  // Gdzie ma jechać kamerzysta: z tej strony toru, gdzie jest mniej ścian i nikt nie stoi, a w ciasnym miejscu prawie za skaterem, bo tamtędy na pewno da się przejechać.
  strona({ droga }) {
    const C = this.g.collision, ludzie = this.g.skate.skater.people, y = this.L.n[1], ile = (b) => droga.reduce((n, [x, z], i) => { const [p, q] = [droga[Math.max(0, i - 1)], droga[Math.min(droga.length - 1, i + 1)]], d = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, X = x - ((q[1] - p[1]) / d) * b, Z = z + ((q[0] - p[0]) / d) * b; return n + C.hits(X, Z, y, 0.35, 1.7) + !!ludzie(X, Z, y); }, 0);
    return [[1.6, 0], [-1.6, 0.1], [1.1, 0.5], [-1.1, 0.6], [0.6, 1], [-0.6, 1.1]].map(([b, kara]) => [ile(b) + kara, b]).sort((p, q) => p[0] - q[0])[0][1];
  }
  dymki(on) { const D = this.g.captions?.()?.bubbles; if (D) { D.tylko = on ? this.nazwa : null; if (on) D.clear(); } } // na filmie słychać miasto, a dymki czekają

  // ---------- podgląd filmu ----------
  async pokaz(klip, uwaga = '') {
    this.stan = 'podglad'; this.g.controls.scena = this; this.nowe = []; this.pusto = true; document.exitPointerLock?.(); const k = (this.klip = await klip); this.pusto = false; this.ekran ??= new EkranKrecenia(this.g.hud.root); this.guziki = k ? GUZIKI : BRAK;
    this.ekran.podglad(k, k ? uwaga || 'Gotowe. Film zostaje tu, dopóki go nie zapiszesz albo nie wyjdziesz.' : 'Ta przeglądarka nie zapisała filmu. Spróbuj jeszcze raz albo w innej przeglądarce.', this.guziki);
  }
  klatka(dt) {
    if (this.stan === 'plan') return this.plan.klatka(dt); if (this.stan !== 'podglad') return; const p = this.g.controls.pad.poll(), l = this.nowe?.splice(0) ?? [], N = (...k) => l.some((q) => k.includes(q)); if (this.pusto) return; const E = this.ekran, os = Math.abs(p?.lx ?? 0) > 0.6 ? Math.sign(p.lx) : 0, d = N('ArrowRight', 'KeyD') || p?.hit(B.RIGHT) || (os > 0 && this.os !== 1) ? 1 : N('ArrowLeft', 'KeyA') || p?.hit(B.LEFT) || (os < 0 && this.os !== -1) ? -1 : 0; this.os = os; if (d) E.wskaz(E.nr + d);
    const n = E.klik >= 0 ? E.klik : N('Enter', 'NumpadEnter', 'Space') || p?.hit(B.A) ? E.nr : N('Escape', 'Backspace', 'KeyB') || p?.hit(B.B) ? this.guziki.length - 1 : -1; E.klik = -1; if (n < 0) return; const co = this.guziki[n];
    if (co === GUZIKI[0]) { zapiszNaDysk(this.klip, `Moja linia ${this.L.triki.slice(0, 4).map((q) => q.nazwa).join(', ')}`.replace(/[\\/:*?"<>|]/g, '-').slice(0, 90)); E.opis.textContent = 'Film zapisany w pobranych plikach.'; return E.wskaz(1); }
    this.sprzatnij(); if (co === GUZIKI[1]) this.ruszaj(true); else this.wroc();
  }
  sprzatnij() { zwolnij(this.klip); this.klip = null; this.ekran.zamknij(); this.g.controls.scena = null; }
  // Klawisze podglądu; w trakcie kręcenia controls.scena to plan.
  klawisz(e) { if (!e.repeat) (this.nowe ??= []).push(e.code); return true; }
  puszczony() {}
  wskaznik() {}
  // Powrót tam, skąd gracz zaczął, i na deskę, jeśli na niej był.
  wroc() {
    const g = this.g, S = g.skate, q = this.skad; this.stan = null; this.dymki(false); if (S.active) g.toggleBoard(); S.forget(); g.mover.flying = false; g.goTo(q.x, q.z, (-q.yaw * 180) / Math.PI, (q.pitch * 180) / Math.PI, q.y); g.mover.flying = q.lot; g.mover.y = q.y; g.body.root.visible = !q.lot; g.widok(g.camera); // zwykły kąt widzenia i krótki przelot kamery z powrotem do gracza
    if (q.dir !== null) { S.hop = true; g.toggleBoard(); if (S.active) { S.skater.place(q.x, q.z, q.dir, q.y); S.mark = [q.x, q.z, q.dir, q.y]; S.input.reset(); S.cam.reset(S.skater); S.oczy.reset(S.skater); } }
  }
  krok(dt) { if (this.stan === 'deska') this.F.krok(dt); }
  po(plotno) { if (this.stan === 'plan') this.plan.po(plotno); else if (this.stan === 'deska') this.F.po(plotno); }
}
