// Wygląd osób ze scenek: opis z garderoby (person), a postać z obsady (obsada.js). Kto ma imię z listy STALI, gra zawsze tą samą osobą.
import { person } from './wardrobe.js';

// Wolno wołać co klatkę: ubiera tylko za pierwszym razem.
export function ubierz(pool, a, o) { if (a.opis) return; a.opis = person(o.ziarno, o.opt); a.opis.kto ??= o.kto; if (o.wzrost) a.opis.miara = [o.wzrost, o.wzrost]; pool.dress(a, a.opis); }
