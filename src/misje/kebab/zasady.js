// Zasady zmiany w budzie, bez three.js i bez DOM: składniki, porównanie kebaba z zamówieniem, cierpliwość, napiwki, dobór klientów na noc.
export const GRUPY = { chleb: ['bulka', 'cienkie', 'pudelko'], mieso: ['kurczak', 'wolowina', 'falafel'], warzywa: ['kapusta', 'pomidor', 'ogorek', 'cebula', 'papryczka'], sos: ['czosnek', 'lagodny', 'ostry'] };
export const WSZYSTKIE = Object.values(GRUPY).flat(), GRUPA = Object.fromEntries(Object.entries(GRUPY).flatMap(([g, l]) => l.map((id) => [id, g])));
export const GODZINY = ['22:00', '0:00', '1:00', '2:00', '3:00'], KONIEC = '4:00', SKUCHY = 3; // tyle zepsutych kebabów kończy zmianę
export const KROI = { tempo: 0.72, od: 0.55, do: 0.86 }; // krojenie mięsa: pasek na sekundę i zielone pole
const CIERPLIWOSC = [42, 36, 32, 30, 30], PYTANIE = { co: 2, czyli: 3 }; // s; „Co?” i „Czyli…” kosztują tyle poza samą odpowiedzią
export { PYTANIE };
export const cierpliwosc = (h, styl) => CIERPLIWOSC[h] * (styl === 'milo' ? 1.2 : styl === 'szybko' ? 0.85 : 1);
export const skuch = (styl) => SKUCHY + (styl === 'pyskuje' ? 1 : 0);
// zam: lista składników z zamówienia, jest: co leży na desce. Zwraca, czego brakuje i co jest zbędne; zamieniony składnik to jeden błąd, nie dwa.
export function porownaj(zam, jest) {
  const brak = zam.filter((q) => !jest.includes(q)), nadto = jest.filter((q) => !zam.includes(q)); let n = 0;
  for (const g of Object.keys(GRUPY)) { const a = brak.filter((q) => GRUPA[q] === g).length, b = nadto.filter((q) => GRUPA[q] === g).length; n += Math.max(a, b); }
  return { brak, nadto, bledy: n };
}
// Wynik kebaba: 'super' bez błędu, 'ujdzie' z jednym (po drugiej w nocy klient tego nawet nie zauważy), 'zle' z większą liczbą albo bez pieczywa.
export function ocen(zam, jest, h, zostalo, styl) {
  const r = porownaj(zam, jest), jak = !jest.some((q) => GRUPA[q] === 'chleb') || r.bledy > 1 ? 'zle' : r.bledy ? 'ujdzie' : 'super', baza = jak === 'super' ? 2 + Math.round(4 * Math.max(0, Math.min(1, zostalo))) : jak === 'ujdzie' && h >= 3 ? 2 : 0;
  return { ...r, jak, napiwek: Math.round(baza * (styl === 'szybko' ? 1.5 : 1)) };
}
// Noc: kto po kim przychodzi. Klienci z `h` to pula godziny, `rola: 'staly'` otwiera zmianę i kończy ją zamówieniem „to co wcześniej”, a `rola: 'tosamo'` zamawia jak poprzednik.
export const ILE = [1, 2, 2, 3, 2];
export function noc(klienci, los = Math.random, od = 0) {
  const l = [], staly = klienci.find((k) => k.rola === 'staly'), final = klienci.find((k) => k.rola === 'final'), tosamo = klienci.find((k) => k.rola === 'tosamo');
  for (let h = od; h < GODZINY.length; h++) {
    const pula = klienci.filter((k) => k.h === h && !k.rola), w = []; while (w.length < ILE[h] && pula.length) w.push(pula.splice(Math.floor(los() * pula.length), 1)[0]);
    if (h === 0) w.unshift(staly); if (h === tosamo.h) w.splice(1, 0, tosamo); if (h === GODZINY.length - 1) w.push(final); l.push(...w.map((k) => ({ ...k, h })));
  }
  l.forEach((k, i) => { if (k.rola === 'final') k.z = staly.z; if (k.rola === 'tosamo') { const p = l[i - 1].z, bez = p.includes('cebula'); k.z = bez ? p.filter((q) => q !== 'cebula') : [...p, 'cebula']; Object.assign(k, bez ? k.bez : k.plus); } }); return l;
}
