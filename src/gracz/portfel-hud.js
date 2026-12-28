import './portfel.css';
import { zl } from './portfel.js';
// Stan portfela w prawym górnym rogu; każda wpłata i każdy wydatek pokazuje się pod nim na chwilę z powodem.
const TRWA = 4200, MAKS = 4;
export function pokazPortfel(root, portfel, { dzwiek = () => {} } = {}) {
  const el = document.createElement('div'); el.className = 'portfel'; el.setAttribute('aria-live', 'polite'); el.innerHTML = '<b></b><ul></ul>'; const [stan, lista] = el.children, wpisz = () => { stan.textContent = zl(portfel.stan); }; wpisz(); root.append(el); const rusza = !globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const pokaz = ({ ile, za }) => {
    wpisz(); const w = document.createElement('li'); w.className = ile > 0 ? 'plus' : 'minus'; w.append(Object.assign(document.createElement('b'), { textContent: `${ile > 0 ? '+' : '−'}${zl(ile)}` }), za); lista.append(w); while (lista.children.length > MAKS) lista.firstChild.remove(); setTimeout(() => w.remove(), TRWA); if (ile > 0) dzwiek('wez');
    if (rusza) { stan.animate([{ transform: 'scale(1.22)' }, { transform: 'none' }], { duration: 360, easing: 'ease-out' }); w.animate([{ transform: 'translateX(30px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 280, easing: 'ease-out' }); }
  };
  portfel.naZmiane(pokaz); for (const h of portfel.historia.filter((x) => Date.now() - x.kiedy < 30000).reverse()) pokaz(h); // to, co doszło podczas wczytywania gry
  return el;
}
