import './napisy.css';
// Napisy do głosów, domyślnie wyłączone; wybór zapamiętany w przeglądarce. Nowy napis zastępuje poprzedni, najwyżej dwa naraz.
const KEY = 'warszawa3d.napisy', MILD = 'warszawa3d.bezprzeklenstw';
const load = (k) => { try { return localStorage.getItem(k) === '1'; } catch { return false; } }, save = (k, v) => { try { localStorage.setItem(k, v ? '1' : '0'); } catch { /* tryb prywatny: działa do zamknięcia karty */ } };
export class Napisy {
  constructor(root) { this.on = load(KEY); this.mild = load(MILD); this.el = document.createElement('div'); this.el.className = 'napisy'; this.el.setAttribute('aria-live', 'off'); root.append(this.el); this.rows = new Map(); }
  // q = { kto, tekst } albo null, gdy głos ucichł; key rozróżnia głosy.
  show(q, key) {
    this.rows.get(key)?.remove(); this.rows.delete(key); if (!q || !this.on) return; const p = document.createElement('p'), b = document.createElement('b'); b.textContent = `${q.kto}: `; p.append(b, q.tekst); this.el.append(p); this.rows.set(key, p);
    if (this.rows.size > 2) { const [k, r] = this.rows.entries().next().value; r.remove(); this.rows.delete(k); }
  }
  toggle() { this.on = !this.on; save(KEY, this.on); if (!this.on) { for (const r of this.rows.values()) r.remove(); this.rows.clear(); } }
  clean() { this.mild = !this.mild; save(MILD, this.mild); this.onMild?.(this.mild); }
  items() { return [{ label: 'Bez przekleństw', sub: 'Ostre słowa w rozmowach zastępują łagodniejsze.', value: this.mild ? 'włączone' : 'wyłączone', act: () => this.clean(), adjust: () => this.clean() }, { label: 'Napisy', sub: 'Treść zapowiedzi i rozmów u dołu ekranu.', value: this.on ? 'włączone' : 'wyłączone', act: () => this.toggle(), adjust: () => this.toggle() }]; }
}
