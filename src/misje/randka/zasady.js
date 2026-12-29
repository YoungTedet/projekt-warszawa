// Zasady randki: co wybór robi z Rizzem i Przypałem i dokąd prowadzi. Bez DOM i three.js, używa ich gra i test. Drzewko z tekstami: drzewko.js (pisane razem z Tadeuszem, zmieniaj tylko tam).
import { K, N, START } from './drzewko.js';
const c = (x) => Math.max(0, Math.min(100, x));
export const nowyStan = () => ({ ...START, f: {} });
// Wybór `o` w stanie `s` (zmienia go): { l: kwestie, n: następne miejsce, e: zakończenie albo undefined, ry: czy tekst siadł }.
export function zagraj(s, o) {
  const ry = o.ryz ? s.r >= o.ryz && s.p <= 50 : o.max ? s.p < o.max : true; s.r = c(s.r + ((ry ? o.r : o.rz) || 0)); s.p = c(s.p + (o.p || 0)); if (o.f) s.f[o.f] = 1; if (o.x) delete s.f[o.x];
  const l = [...(o.l || []), ...((ry ? o.ok : o.zle) || [])]; let { n, e } = o; if (o.e2 && s.r < o.min) e = o.e2; if (!e && s.p >= 100) e = 'wychodzi'; if (n === 'final') n = s.r >= 80 && s.p <= 50 ? 'gada' : 'pa'; if (!e && n === 'koniec') e = s.r >= 45 ? 'napisz' : 'nie';
  return { l: o.e2 && e === o.e2 ? l.slice(0, 1) : l, n, e, ry };
}
// Kwestie z warunkiem („?flaga:…”) zostają tylko wtedy, gdy coś takiego wcześniej padło.
export const widac = (l, f) => (l ?? []).map((x) => { const m = x.match(/^\?(\w+):(.*)$/s); return m ? (f[m[1]] ? m[2] : null) : x; }).filter(Boolean);
// „G:tekst” → { kto, tekst }; „*tekst” → { opis }. Litery jak w drzewku: G Gracjan, P Łucja, K kelner, S Oskar, B Magda. Dopisek w nawiasie na początku zostaje w `jak`.
export const LUDZIE = { G: 'Gracjan', P: 'Łucja', K: 'Kelner', S: 'Oskar', B: 'Magda' };
export function kwestia(x) { if (x[0] === '*') return { opis: x.slice(1) }; const m = x.slice(2).match(/^\(([^)]+)\)\s*(.*)$/s); return { kto: x[0], tekst: m ? m[2] : x.slice(2), jak: m?.[1] ?? null }; }
export const wygrana = (e) => K[e]?.wyn === 'wygrana';
export { K, N };
