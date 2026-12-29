// Ile film zbiera wyświetleń i ile dostaje za niego operator. Bez DOM, sprawdza to test.
const MUZYKA = { ostro: { punk: 1.15, bity: 0.95 }, luz: { punk: 0.9, bity: 1.15 } }; // co pasuje do jazdy; bez muzyki: 1
const TYTUL = { ostro: [1.2, 0.8, 1], luz: [0.85, 1.2, 1] }, { round, exp, max } = Math;
export const poziom = (o) => (o >= 80 ? 'swietny' : o >= 60 ? 'dobry' : o >= 38 ? 'sredni' : 'slaby');
// oceny: 0–100 z kolejnych ujęć; jak: { wersja, styl, tytul, wpadka, sciema: 'przeprosil' | 'styl' | null, extra, muzyka: 'punk' | 'bity' | 'cisza', petardy }.
export function wyplata(oceny, { wersja = 'luz', styl = 'blisko', tytul = 2, wpadka = false, sciema = null, extra = false, muzyka = null, petardy = 0 } = {}) {
  const ocena = round(oceny.reduce((a, b) => a + b, 0) / max(1, oceny.length)), mnoznik = (wersja === 'ostro' ? 1.35 : 1) * (styl === 'blisko' ? 1.25 : 1) * TYTUL[wersja][tytul] * (wpadka ? 1.3 : 1) * (MUZYKA[wersja][muzyka] ?? 1) * (1 + 0.05 * Math.min(8, petardy)), wysw = round(140 * exp(ocena / 22) * mnoznik);
  let zl = 20 + ocena * 1.1 + wysw * 0.006; if (sciema === 'styl') zl *= 0.6; if (extra) zl += 20; return { ocena, wysw, zl: max(10, Math.min(300, round(zl / 5) * 5)), poziom: poziom(ocena) };
}
