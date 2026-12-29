import './portfel.css';
import { zl } from './portfel.js';
// Każda wpłata i każdy wydatek pokazuje się na chwilę nad minimapą, z powodem i nowym stanem. Sam stan jest w menu (Miasto, Portfel) i w sklepie w telefonie.
const TRWA = 4200, MAKS = 4;
export function pokazPortfel(root, portfel, { dzwiek = () => {} } = {}) {
  const el = document.createElement('div'); el.className = 'portfel'; el.setAttribute('aria-live', 'polite'); el.innerHTML = '<ul></ul>'; const lista = el.firstChild; root.append(el); const rusza = !globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const pokaz = ({ ile, za }) => {
    const w = document.createElement('li'); w.className = ile > 0 ? 'plus' : 'minus'; w.append(Object.assign(document.createElement('b'), { textContent: `${ile > 0 ? '+' : '−'}${zl(ile)}` }), za, Object.assign(document.createElement('small'), { textContent: `Masz ${zl(portfel.stan)}` })); lista.append(w); while (lista.children.length > MAKS) lista.firstChild.remove(); setTimeout(() => w.remove(), TRWA); if (ile > 0) dzwiek('wez');
    if (rusza) { w.animate([{ transform: 'translateY(16px) scale(.9)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 380, easing: 'cubic-bezier(.2, 1.3, .35, 1)' }); }
  };
  portfel.naZmiane(pokaz); for (const h of portfel.historia.filter((x) => Date.now() - x.kiedy < 30000).reverse()) pokaz(h); // to, co doszło podczas wczytywania gry
  return el;
}
