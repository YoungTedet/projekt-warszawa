// Pieniądze za deskę: każdy trik z listy i każde wyzwanie płacą raz, przy pierwszym zaliczeniu. Bez DOM.
import { GOALS } from './tricks.js';
import { SPOTS, TRUD } from './spots.js';
export const PLACI = { trik: 5 }; // za wyzwanie: TRUD w spots.js
// done: zbiór zaliczonych trików, rekordy: { id wyzwania: wynik }. Wcześniejsze zaliczenia, sprzed portfela, wypłacają się jedną kwotą.
export function zaplac(portfel, done, rekordy) {
  const nowe = [...GOALS.filter(([id]) => done.has(id)).map(([id, n]) => [`trik-${id}`, PLACI.trik, `Pierwszy raz: ${n}`]), ...SPOTS.filter((q) => rekordy[q.id] !== undefined).map((q) => [`wyzwanie-${q.id}`, TRUD[q.trud].wyzwanie[0], `Wyzwanie: ${q.name}`])].filter(([k]) => !portfel.odebrane.has(k));
  if (nowe.length < 4) { for (const n of nowe) portfel.raz(...n); return nowe.length; }
  for (const [k] of nowe) portfel.odebrane.add(k); portfel.dodaj(nowe.reduce((a, n) => a + n[1], 0), 'Zaległe nagrody za triki i wyzwania'); return nowe.length;
}
