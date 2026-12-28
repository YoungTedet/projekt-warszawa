// Wyzwanie przy stole karciarzy: podpowiedź, wybór rywala, siadanie do stołu, kamera na rywala i powrót do gry.
// Samą partię, talię i stawkę prowadzi controls.partia (src/karty/partia.js).
import './karta.css';
import './partia.css';
import './wyzwanie.css';
import { B, nameOf } from '../player/gamepad.js';
import { KARTY, TALIE } from './dane.js';
import { mala } from './rysuj.js';
import { ustawWyglad } from './wyglad.js';
import { BIODRA, LUDZIE, RYWALE, stolObok, naStole, katStolu } from '../people/karciarze-scena.js';

const POZIOM = ['', 'łatwy', 'średni', 'trudny'], OCZY = 1.27, KROK = 300; // wysokość oczu siedzącego, długość zaciemnienia w ms
export class Wyzwanie {
  // widok() → Karciarze albo null; partia() → controls.partia; niebo(0 | 1 | 2 | null) → pora rundy, null przywraca porę sprzed gry.
  constructor(root, { widok, partia, niebo = () => {}, naKoniec = () => {} }) {
    Object.assign(this, { root, widok, partia, niebo, naKoniec }); this.otwarte = false; this.siedzi = null; this.rywal = 0; this.wiersz = 0; this.przez = 'klawisze'; this.lista = [];
    this.el = document.createElement('section'); this.el.className = 'wyzwanie'; this.el.hidden = true; this.el.setAttribute('aria-label', 'Rzuć wyzwanie'); this.mrok = document.createElement('div'); this.mrok.className = 'sciemnia'; root.append(this.el, this.mrok);
  }
  get zajete() { return this.otwarte || !!this.siedzi || !!this.idzie; }
  blisko(x, z, y) { const K = this.widok(); return K?.on && !this.zajete ? stolObok(x, z, y) : -1; }
  otworz(stol, przez = 'klawisze') {
    const T = (id) => LUDZIE.find((q) => q.id === id).stol; this.lista = Object.keys(RYWALE).filter((id) => this.widok().kto[id]).sort((a, b) => (T(a) !== stol) - (T(b) !== stol) || RYWALE[a].poziom - RYWALE[b].poziom); if (!this.lista.length) return false;
    this.otwarte = true; this.przez = przez; this.rywal = 0; this.wiersz = 0; document.exitPointerLock?.(); ustawWyglad(this.el); this.rysuj(); this.el.hidden = false; return true;
  }
  zamknij() { this.otwarte = false; this.el.hidden = true; }
  rysuj() {
    this.el.replaceChildren(); const add = (co, t, do_ = this.el, k = '') => { const e = document.createElement(co); if (k) e.className = k; if (t) e.textContent = t; do_.append(e); return e; }; add('h2', 'Z kim grasz w Warszawomony?', this.el, 'px-ram');
    const R = add('div', '', this.el, 'rywale'), S = add('div', '', this.el, 'dol px-ram');
    this.lista.forEach((id, i) => { const Q = RYWALE[id], b = add('button', '', R, `${i === this.rywal ? 'wybrany' : ''}${i === this.rywal && !this.wiersz ? ' tu' : ''}`); b.classList.add('px-ram'); add('b', Q.imie, b); add('i', `Poziom: ${POZIOM[Q.poziom]}`, b); add('span', Q.opis, b); add('div', '', b, 'karty').innerHTML = [...TALIE[Q.talia].k].sort((x, y) => KARTY[y].r - KARTY[x].r || KARTY[y].c - KARTY[x].c).slice(0, 3).map((x) => mala(x)).join(''); add('small', TALIE[Q.talia].n, b); b.onclick = () => { this.rywal = i; this.wiersz = 0; this.rysuj(); }; });
    const pad = typeof this.przez === 'object'; add('p', pad ? `Krzyżak: wybór, ${nameOf(this.przez.kind, B.A)}: siadam, ${nameOf(this.przez.kind, B.B)}: nie teraz` : 'Strzałki: wybór, Enter: siadam, Esc: nie teraz', S, 'klawisze'); add('button', 'Siadam do gry', S, `dalej${this.wiersz ? ' tu' : ''}`).onclick = () => this.graj();
  }
  ruch(dx, dy) { if (dy) this.wiersz = dy > 0 ? 1 : 0; if (dx) { this.wiersz = 0; this.rywal = Math.max(0, Math.min(this.lista.length - 1, this.rywal + dx)); } this.rysuj(); }
  // Zwraca true, gdy klawisz należał do okna albo gdy gracz siedzi (partia czyta klawiaturę sama).
  klawisz(e) {
    if (!this.zajete) return false; if (!this.otwarte) return !this.siedzi || !this.partia().on; const p = { ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowRight: [1, 0], KeyD: [1, 0], ArrowUp: [0, -1], KeyW: [0, -1], ArrowDown: [0, 1], KeyS: [0, 1] }[e.code]; this.przez = 'klawisze';
    if (p) this.ruch(...p); else if (!e.repeat && /^(Enter|NumpadEnter|KeyE|Space)$/.test(e.code)) this.graj(); else if (!e.repeat && /^(Escape|Backspace|KeyQ)$/.test(e.code)) this.zamknij(); return true;
  }
  pad(p, now, kind) {
    if (!this.otwarte) return; this.przez = { kind }; const x = p.on(B.RIGHT) || p.lx > 0.6 ? 1 : p.on(B.LEFT) || p.lx < -0.6 ? -1 : 0, y = p.on(B.DOWN) || p.ly < -0.6 ? 1 : p.on(B.UP) || p.ly > 0.6 ? -1 : 0, k = x * 3 + y;
    if (p.hit(B.A)) return void this.graj(); if (p.hit(B.B)) return this.zamknij(); if (!k) this.pk = 0; else if (k !== this.pk || now > this.pt) { this.pt = now + (k !== this.pk ? 380 : 150); this.pk = k; this.ruch(x, x ? 0 : y); }
  }
  async mig(f) { this.mrok.classList.add('tak'); await new Promise((r) => setTimeout(r, KROK)); try { f(); } finally { setTimeout(() => this.mrok.classList.remove('tak'), 60); } }
  async graj() {
    if (!this.otwarte) return; const id = this.lista[this.rywal], Q = RYWALE[id], P = this.partia(); if (!P || P.on) return; this.zamknij(); this.idzie = true;
    try { await this.mig(() => { this.siedzi = this.widok().siada(id); this.root.classList.add('partia'); }); } finally { this.idzie = false; }
    if (typeof this.przez === 'object') Object.assign(P, { przez: 'pad', rodzaj: this.przez.kind }); else P.przez = 'klawiatura';
    let runda = -1; P.naRuch = (r) => this.widok()?.ruch(r); P.naWynik = (w) => this.widok()?.wynik(w.wynik === 'wygrana');
    P.naPore = (r) => { if (r !== null && (r === 0 || r > runda)) { runda = r; this.widok()?.sprzatnij(); } clearTimeout(this.poraT); if (r !== null) this.poraT = setTimeout(() => this.niebo(r), 350); }; // przeglądanie rund strzałkami nie ma migać niebem
    if (!P.otworz({ rywal: { imie: Q.imie, opis: Q.opis, talia: Q.talia, poziom: Q.poziom }, koniec: (w) => this.koniec(w) })) this.koniec({ wynik: null });
  }
  async koniec(w) { const P = this.partia(); P.naRuch = P.naWynik = P.naPore = null; clearTimeout(this.poraT); this.idzie = true; try { await this.mig(() => { this.niebo(null); this.widok()?.wstaje(); this.siedzi = null; this.root.classList.remove('partia'); this.naKoniec(w); }); } finally { this.idzie = false; } }
  // Oczy Oskara przy stole. Partia zajmuje dolne 65% ekranu, więc głowa rywala ma być w górnej części kadru.
  kamera(camera, now) {
    const G = this.siedzi, znak = G.miejsce ? -1 : 1, [x, z] = naStole(G.stol, 0, znak * (BIODRA + 0.16)), a = katStolu(G.stol, 0, -znak), r = this.widok()?.kto[G.rywal], h = r ? r.y + 1.16 * (r.tall ?? 1) : 1.2, d = r ? Math.hypot(r.x - x, r.z - z) : BIODRA * 2; const pol = (camera.fov * Math.PI) / 360, t = now / 1000;
    camera.position.set(x, OCZY + 0.004 * Math.sin(t * 1.5), z); camera.rotation.set(Math.atan2(h - OCZY, d) - Math.atan(Math.tan(pol) * 0.46) + 0.004 * Math.sin(t * 0.7), Math.atan2(-Math.cos(a), -Math.sin(a)) + 0.008 * Math.sin(t * 0.43), 0); // głowa 46% powyżej środka kadru
  }
}
