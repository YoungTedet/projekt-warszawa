// Wygląd osób ze scenek: opis z garderoby (person) i, gdy wczyta się postacie.js, siatka o numerze z pola `model` w danych scenki (lista MODELE w postacie-spis.js). Bez `model` siatkę dobiera postacie.js.
import { MODELE } from './postacie-spis.js';
import { person } from './wardrobe.js';

// Wolno wołać co klatkę: przebiera tylko za pierwszym razem i po wczytaniu nowych siatek.
export function ubierz(pool, a, o) {
  const N = pool.nowe ?? null; if (a.ubrany === N && a.opis) return; a.opis ??= person(o.ziarno, o.opt); a.ubrany = N;
  if (N && !N.by.has(a.opis)) { const i = MODELE.findIndex((m) => m.id === o.model); N.by.set(a.opis, i >= 0 ? i : N.pick(a.opis)); }
  pool.dress(a, a.opis); if (o.wzrost) a.tall = o.wzrost;
}
