import { ILE } from '../szklo-glsl.js';
import './szklo.css';
// Które panele interfejsu są ze szkła. Co klatkę odczytuje ich położenie z HTML-a (także w środku przejścia) i oddaje grupy dla post.js; samo szkło rysuje karta.
// Nowy szklany panel = selektor tutaj i na liście w szklo.css. Gdy szkła nie ma (obraz bez etapu końcowego, nagrywanie), klasa `szklane` znika i wraca zwykłe ciemne tło.
export const PANELE = ['.skate .wyspa', '.skate .kropla', '.skate .card', '.chwyt', '.footboard', '.misja .mowa', '.misja .wybor', '.misja .dalej', '.misja .stan', '.misja .czat', '.misja .klawisze', '.misja .zbite div', '.misja .odp button', '.mariola .zegar:not(.zle)', '.mariola .oko:not(.zle, .uwaga)', '.mariola .zenon:not(.zle, .uwaga)', '.mariola .tu-co'];
const CIEN = 34, BLISKO = 24; // ile pikseli CSS poza panel sięga cień i od jakiej odległości panele rysują się razem, żeby mogły się stopić
export class Szklo {
  constructor(root) { this.root = root; this.grupy = []; this.t = 0; }
  // on: czy w tej klatce karta narysuje szkło
  zbierz(on) {
    if (this.on !== on) { this.on = on; this.root.classList.toggle('szklane', on); } const G = this.grupy; G.length = 0; if (!on) return G;
    if (this.t++ % 20 === 0) this.stale = PANELE.map((s) => [...this.root.querySelectorAll(s)]); // misje dokładają swoje ekrany po wczytaniu
    const L = []; for (const l of this.stale) for (const e of l) { if (e.hidden) continue; const k = e.getBoundingClientRect(); if (k.width < 2 || k.height < 2) continue; const s = getComputedStyle(e); if (s.visibility === 'hidden') continue; const al = s.opacity * (e.parentElement === this.root ? 1 : getComputedStyle(e.parentElement).opacity); if (al < 0.02) continue; L.push({ x0: k.left, y0: k.top, x1: k.right, y1: k.bottom, r: parseFloat(s.borderTopLeftRadius) || 0, al }); }
    for (const p of L) { let g = null; for (let i = G.length - 1; i >= 0; i--) { const q = G[i]; if (q.p.length + (g?.p.length ?? 1) > ILE || q.x0 - BLISKO > p.x1 || q.x1 + BLISKO < p.x0 || q.y0 - BLISKO > p.y1 || q.y1 + BLISKO < p.y0) continue; if (!g) { g = q; g.p.push(p); } else { g.p.push(...q.p); G.splice(i, 1); } g.x0 = Math.min(g.x0, q.x0, p.x0); g.y0 = Math.min(g.y0, q.y0, p.y0); g.x1 = Math.max(g.x1, q.x1, p.x1); g.y1 = Math.max(g.y1, q.y1, p.y1); } if (!g) G.push({ x0: p.x0, y0: p.y0, x1: p.x1, y1: p.y1, p: [p] }); }
    return G;
  }
}
export { CIEN };
