// Wyzwanie przy stole karciarzy: podpowiedź, wybór rywala i stawki, siadanie do stołu, kamera na rywala i powrót do gry.
// Samą partię prowadzi controls.partia (src/karty/partia.js), pieniądze liczy portfel; tu tylko pytamy, czy gracza stać na stawkę.
import './wyzwanie.css';
import { B, nameOf } from '../player/gamepad.js';
import { TALIE } from './dane.js';
import { BIODRA, LUDZIE, RYWALE, stolObok, naStole, katStolu } from '../people/karciarze-scena.js';

const POZIOM = ['', 'łatwy', 'średni', 'trudny'], OCZY = 1.27, KROK = 300; // wysokość oczu siedzącego, długość zaciemnienia w ms
export const STAWKI = [0, 10, 20, 50];
const zl = (s) => (s ? `${s} zł` : 'o honor');
export class Wyzwanie {
  // widok() → Karciarze albo null; partia() → controls.partia albo atrapa; stac(zł) → czy gracza stać.
  constructor(root, { widok, partia, stac = () => true, naKoniec = () => {} }) {
    Object.assign(this, { root, widok, partia, stac, naKoniec }); this.otwarte = false; this.siedzi = null; this.rywal = 0; this.stawka = 1; this.wiersz = 0; this.pole = 0; this.przez = 'klawisze'; this.lista = [];
    this.el = document.createElement('section'); this.el.className = 'wyzwanie'; this.el.hidden = true; this.el.setAttribute('aria-label', 'Rzuć wyzwanie'); this.mrok = document.createElement('div'); this.mrok.className = 'sciemnia'; root.append(this.el, this.mrok);
  }
  get zajete() { return this.otwarte || !!this.siedzi || !!this.idzie; }
  blisko(x, z, y) { const K = this.widok(); return K?.on && !this.zajete ? stolObok(x, z, y) : -1; }
  otworz(stol, przez = 'klawisze') {
    const T = (id) => LUDZIE.find((q) => q.id === id).stol; this.lista = Object.keys(RYWALE).filter((id) => this.widok().kto[id]).sort((a, b) => (T(a) !== stol) - (T(b) !== stol) || RYWALE[a].poziom - RYWALE[b].poziom); if (!this.lista.length) return false;
    this.otwarte = true; this.przez = przez; this.rywal = 0; this.wiersz = 0; while (this.stawka && !this.stac(STAWKI[this.stawka])) this.stawka--; document.exitPointerLock?.(); this.rysuj(); this.el.hidden = false; return true;
  }
  zamknij() { this.otwarte = false; this.el.hidden = true; }
  rysuj() {
    this.el.replaceChildren(); const add = (co, t, do_ = this.el, k = '') => { const e = document.createElement(co); if (k) e.className = k; if (t) e.textContent = t; do_.append(e); return e; }; add('h2', 'Z kim grasz w Warszawomony?');
    const R = add('div', '', this.el, 'rywale'), S = add('div', '', this.el, 'stawki'), tu = (w, i) => (this.wiersz === w && (w === 2 || i === (w ? this.stawka : this.rywal)) ? ' tu' : '');
    this.lista.forEach((id, i) => { const Q = RYWALE[id], b = add('button', '', R, (i === this.rywal ? 'wybrany' : '') + tu(0, i)); add('b', Q.imie, b); add('i', `${TALIE[Q.talia].n}, ${POZIOM[Q.poziom]}`, b); add('span', Q.opis, b); b.onclick = () => { this.rywal = i; this.wiersz = 0; this.rysuj(); }; });
    add('span', 'Stawka', S); STAWKI.forEach((s, i) => { const b = add('button', zl(s), S, (i === this.stawka ? 'wybrany' : '') + tu(1, i)); b.disabled = !this.stac(s); b.onclick = () => { this.stawka = i; this.wiersz = 1; this.rysuj(); }; }); add('button', 'Siadam do gry', S, `dalej${tu(2, 0)}`).onclick = () => this.graj();
    const pad = typeof this.przez === 'object'; add('p', pad ? `Krzyżak: wybór, ${nameOf(this.przez.kind, B.A)}: siadam, ${nameOf(this.przez.kind, B.B)}: nie teraz` : 'Strzałki: wybór, Enter: siadam, Esc: nie teraz', this.el, 'klawisze');
  }
  ruch(dx, dy) {
    if (dy) this.wiersz = Math.max(0, Math.min(2, this.wiersz + dy)); if (dx && this.wiersz === 0) this.rywal = Math.max(0, Math.min(this.lista.length - 1, this.rywal + dx));
    if (dx && this.wiersz) { let i = this.stawka + dx; if (STAWKI[i] !== undefined && this.stac(STAWKI[i])) this.stawka = i; this.wiersz = 1; } this.rysuj();
  }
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
    if (!this.otwarte) return; const id = this.lista[this.rywal], stawka = STAWKI[this.stawka], Q = RYWALE[id], P = this.partia(); if (!this.stac(stawka)) return; this.zamknij(); this.idzie = true;
    try { await this.mig(() => { this.siedzi = this.widok().siada(id); this.root.classList.add('partia'); }); } finally { this.idzie = false; }
    P.naRuch = (r) => this.widok()?.ruch(r); P.otworz({ rywal: { imie: Q.imie, talia: Q.talia, poziom: Q.poziom }, stawka, koniec: (w) => this.koniec(w) });
  }
  async koniec(w) { this.idzie = true; await this.mig(() => { this.widok()?.wstaje(w.wynik === 'wygrana'); this.siedzi = null; this.root.classList.remove('partia'); this.naKoniec(w); }); this.idzie = false; }
  // Oczy Oskara przy stole. Partia zajmuje dolne 60% ekranu, więc głowa rywala ma być w górnej części kadru.
  kamera(camera, now) {
    const G = this.siedzi, znak = G.miejsce ? -1 : 1, [x, z] = naStole(G.stol, 0, znak * (BIODRA + 0.16)), a = katStolu(G.stol, 0, -znak), r = this.widok()?.kto[G.rywal], h = r ? r.y + 1.16 * (r.tall ?? 1) : 1.2, d = r ? Math.hypot(r.x - x, r.z - z) : BIODRA * 2; const pol = (camera.fov * Math.PI) / 360, t = now / 1000;
    camera.position.set(x, OCZY + 0.004 * Math.sin(t * 1.5), z); camera.rotation.set(Math.atan2(h - OCZY, d) - Math.atan(Math.tan(pol) * 0.46) + 0.004 * Math.sin(t * 0.7), Math.atan2(-Math.cos(a), -Math.sin(a)) + 0.008 * Math.sin(t * 0.43), 0); // głowa 46% powyżej środka kadru
  }
}
