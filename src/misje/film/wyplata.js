// Ile film zbiera wyświetleń i ile dostaje za niego operator. Bez DOM, sprawdza to test.
const MUZYKA = { ostro: { punk: 1.15, bity: 0.95 }, luz: { punk: 0.9, bity: 1.15 } }; // co pasuje do jazdy; bez muzyki: 1
const TYTUL = { ostro: [1.2, 0.8, 1], luz: [0.85, 1.2, 1] }, { round, exp, max } = Math;
export const poziom = (o) => (o >= 80 ? 'swietny' : o >= 60 ? 'dobry' : o >= 38 ? 'sredni' : 'slaby');
// oceny: 0–100 z kolejnych ujęć; jak: { wersja, styl, tytul, wpadka, sciema: 'przeprosil' | 'styl' | null, extra, muzyka: 'punk' | 'bity' | 'cisza', petardy }.
export function wyplata(oceny, { wersja = 'luz', styl = 'blisko', tytul = 2, wpadka = false, sciema = null, extra = false, muzyka = null, petardy = 0 } = {}) {
  const ocena = round(oceny.reduce((a, b) => a + b, 0) / max(1, oceny.length)), mnoznik = (wersja === 'ostro' ? 1.35 : 1) * (styl === 'blisko' ? 1.25 : 1) * TYTUL[wersja][tytul] * (wpadka ? 1.3 : 1) * (MUZYKA[wersja][muzyka] ?? 1) * (1 + 0.05 * Math.min(8, petardy)), wysw = round(14 * exp(ocena / 24) * mnoznik);
  let zl = 8 + ocena * 0.32 + wysw * 0.015; if (sciema === 'styl') zl *= 0.6; if (extra) zl += 10; return { ocena, wysw, zl: max(5, Math.min(80, round(zl))), poziom: poziom(ocena) };
}
// Kolejne nagrania (seria): jedno krótkie ujęcie, a z każdym następnym ogląda Oskara trochę więcej ludzi. nr: 0–9; stala: umówiona z góry kwota zamiast pieniędzy od wyświetleń.
export function honorarium(ocena, nr, { wersja = 'luz', styl = 'blisko', wpadka = false, muzyka = null, petardy = 0, stala = false, extra = false } = {}) {
  const mnoznik = (wersja === 'ostro' ? 1.35 : 1) * (styl === 'szeroko' ? 1 : 1.2) * (wpadka ? 1.3 : 1) * (MUZYKA[wersja][muzyka] ?? 1) * (1 + 0.05 * Math.min(8, petardy)), wysw = round(8 * exp(ocena / 26) * mnoznik * (1 + nr * 0.18)), zl = (stala ? 22 : 4 + ocena * 0.16 + wysw * 0.016) + nr * 1.5 + (extra ? 5 : 0);
  return { ocena, wysw, zl: max(5, Math.min(60, round(zl))), poziom: poziom(ocena) };
}
