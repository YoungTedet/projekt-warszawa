import './napisy.css';
import { Dymki } from './dymki.js';
// Treść głosów: dymki nad głowami (domyślnie), napisy na dole albo nic; wybór zapamiętany w przeglądarce. Zapowiedź z głośnika nie ma głowy, więc przy dymkach idzie na dół.
const KEY = 'warszawa3d.dymki', MODES = [['dymki', 'Dymki'], ['napisy', 'Napisy na dole'], ['brak', 'Wyłączone']], MILD = 'warszawa3d.bezprzeklenstw', PL = 'warszawa3d.beztlumaczenia';
const load = (k) => { try { return localStorage.getItem(k) === '1'; } catch { return false; } }, save = (k, v) => { try { localStorage.setItem(k, v ? '1' : '0'); } catch { /* tryb prywatny: działa do zamknięcia karty */ } };
export class Napisy {
  constructor(root, blocked) { try { this.mode = localStorage.getItem(KEY); } catch { /* tryb prywatny */ } if (!MODES.some(([m]) => m === this.mode)) this.mode = 'dymki'; this.bubbles = new Dymki(root, blocked); this.bubbles.on = this.mode === 'dymki'; this.mild = load(MILD); this.pl = !load(PL); this.el = document.createElement('div'); this.el.className = 'napisy'; this.el.setAttribute('aria-live', 'off'); root.append(this.el); this.rows = new Map(); }
  say(q) { this.bubbles.say(this.pl ? q : { ...q, pl: undefined }); }
  hush(group) { this.bubbles.hush(group); }
  frame(dt, cam) { this.bubbles.frame(dt, cam); }
  // q = { kto, tekst } albo null, gdy głos ucichł; key rozróżnia głosy.
  show(q, key, person = false) {
    this.rows.get(key)?.remove(); this.rows.delete(key); if (!q || this.mode === 'brak' || (person && this.mode === 'dymki')) return; const p = document.createElement('p'), b = document.createElement('b'); b.textContent = `${q.kto}: `; p.append(b, q.tekst); if (q.pl && this.pl) { const s = document.createElement('small'); s.textContent = q.pl; p.append(s); } this.el.append(p); this.rows.set(key, p);
    if (this.rows.size > 2) { const [k, r] = this.rows.entries().next().value; r.remove(); this.rows.delete(k); }
  }
  turn(d) { const i = MODES.findIndex(([m]) => m === this.mode); this.mode = MODES[(i + d + MODES.length) % MODES.length][0]; try { localStorage.setItem(KEY, this.mode); } catch { /* tryb prywatny: działa do zamknięcia karty */ } this.bubbles.on = this.mode === 'dymki'; this.bubbles.clear(); for (const r of this.rows.values()) r.remove(); this.rows.clear(); }
  clean() { this.mild = !this.mild; save(MILD, this.mild); this.onMild?.(this.mild); }
  translate() { this.pl = !this.pl; save(PL, !this.pl); }
  items() { return [{ label: 'Bez przekleństw', sub: 'Ostre słowa w rozmowach zastępują łagodniejsze.', value: this.mild ? 'włączone' : 'wyłączone', act: () => this.clean(), adjust: () => this.clean() }, { label: 'Treść rozmów', sub: 'Dymki nad głowami mówiących albo napisy u dołu ekranu.', value: MODES.find(([m]) => m === this.mode)[1], act: () => this.turn(1), adjust: (d) => this.turn(d < 0 ? -1 : 1) }, { label: 'Tłumaczenie', sub: 'Polski tekst pod rozmowami w innych językach.', value: this.pl ? 'włączone' : 'wyłączone', act: () => this.translate(), adjust: () => this.translate() }]; }
}
