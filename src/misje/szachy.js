// Partia szachów bez DOM i three.js: zasady z biblioteki chess.js, ruchy przeciwnika z js-chess-engine (źródła i licencje: docs/misje.md). Sprawdza ją scripts/szachy-test.mjs.
// Oskar gra białymi. Tentacion X ma być łatwy: gra na najniższym poziomie silnika, a co kilka ruchów zagrywa z głowy i czegoś nie zauważa (ROZTARGNIENIE).
import { Chess } from 'chess.js';
import * as silnik from 'js-chess-engine';

const { aiMove } = silnik.default ?? silnik;
export const WARTOSC = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 }, NAZWA = { p: 'pion', n: 'skoczek', b: 'goniec', r: 'wieża', q: 'hetman', k: 'król' };
export const ROZTARGNIENIE = 0.38, UWAGA = 0.35, COFNIEC = 3, PODDANIE = { przewaga: 9, ruch: 18, ile: 2 }; // część ruchów „z głowy”; szansa, że zauważy wtedy zagrożenie; ile razy gracz może cofnąć ruch; kiedy przeciwnik się poddaje: strata w pionach, od którego ruchu i przez ile ruchów z rzędu
const druga = (k) => (k === 'w' ? 'b' : 'w');

// Ruch „z głowy”: bierze to, co wisi, lubi środek i szachy, ale nie zawsze widzi, że coś podstawia.
export function zGlowy(c, uwaga = UWAGA, los = Math.random) {
  const ja = c.turn(), pelne = Number(c.fen().split(' ')[5]); let best = null, top = -Infinity;
  for (const m of c.moves({ verbose: true })) {
    let v = los() * 0.9 + (m.captured ? WARTOSC[m.captured] : 0) + (m.promotion === 'q' ? 8 : m.promotion ? -3 : 0) + (/[+#]/.test(m.san) ? 0.3 : 0); if (m.san.includes('#') && los() < uwaga + 0.1) v += 100;
    if (los() < uwaga) { c.move(m); let strata = 0; for (const o of c.moves({ verbose: true })) if (o.captured) strata = Math.max(strata, WARTOSC[o.captured] - (c.attackers(o.to, ja).length ? WARTOSC[o.piece] : 0)); c.undo(); v -= strata * 0.95; }
    if ('nb'.includes(m.piece) && /[18]/.test(m.from[1])) v += 0.5; if (m.piece === 'p' && /[de]/.test(m.from[0]) && pelne < 5) v += 0.6; if (/^O-O/.test(m.san)) v += 1; else if (m.piece === 'k' && pelne < 25) v -= 0.6;
    if (v > top) { top = v; best = m; }
  }
  return best && { from: best.from, to: best.to, promotion: best.promotion };
}
// Ruch przeciwnika dla pozycji w zapisie FEN: { from, to, promotion }.
export function ruchBota(fen, los = Math.random) {
  const c = new Chess(fen); if (los() < ROZTARGNIENIE) return zGlowy(c, UWAGA, los);
  try { const [z, na] = Object.entries(aiMove(fen, 0))[0], m = c.moves({ verbose: true }).find((q) => q.from === z.toLowerCase() && q.to === na.toLowerCase() && (!q.promotion || q.promotion === 'q')); if (m) return { from: m.from, to: m.to, promotion: m.promotion }; } catch { /* silnik nie zna tej pozycji: ruch z głowy */ }
  return zGlowy(c, 0.8, los);
}

export class Partia {
  constructor(ruchy = [], cofniete = 0) { this.c = new Chess(); this.cofniete = cofniete; this.zle = 0; this.poddana = null; for (const r of ruchy) this.c.move(r); }
  get kolej() { return this.c.turn(); }
  get ruchy() { return this.c.history(); }
  get fen() { return this.c.fen(); }
  // Figury na planszy: [{ pole: 'e2', typ: 'p', kolor: 'w' }].
  figury() { return this.c.board().flat().filter(Boolean).map((q) => ({ pole: q.square, typ: q.type, kolor: q.color })); }
  figura(pole) { return this.c.get(pole) ?? null; }
  // Dokąd może pójść figura z tego pola; pion na ostatniej linii zawsze staje się hetmanem.
  dokad(pole) { return this.c.moves({ square: pole, verbose: true }).filter((m) => !m.promotion || m.promotion === 'q'); }
  // Wykonuje ruch i opisuje go dla widoku: bicie (także w przelocie), wieża przy roszadzie, awans pionka. Niedozwolony ruch oddaje null.
  ruch(z, na, awans = 'q') {
    const m = this.dokad(z).find((q) => q.to === na); if (!m || this.wynik()) return null; this.c.move({ from: z, to: na, promotion: m.promotion ? awans : undefined });
    const rz = na[1], bite = m.captured ? { typ: m.captured, kolor: druga(m.color), pole: m.isEnPassant() ? na[0] + z[1] : na } : null, wieza = m.isKingsideCastle() ? { z: `h${rz}`, na: `f${rz}` } : m.isQueensideCastle() ? { z: `a${rz}`, na: `d${rz}` } : null;
    if (m.color === 'b') { const s = this.saldo(); this.zle = s >= PODDANIE.przewaga && this.c.moveNumber() >= PODDANIE.ruch ? this.zle + 1 : 0; }
    return { z, na, typ: m.piece, kolor: m.color, san: m.san, bite, wieza, awans: m.promotion ? awans : null, szach: this.c.inCheck() };
  }
  // Cofa ostatni ruch gracza razem z odpowiedzią; true, gdy się udało.
  cofnij() { if (this.cofniete >= COFNIEC || this.poddana || this.c.isCheckmate() || this.kolej !== 'w' || this.ruchy.length < 2) return false; this.c.undo(); this.c.undo(); this.cofniete++; this.zle = 0; return true; }
  // Przewaga białych w pionach.
  saldo() { let s = 0; for (const f of this.figury()) s += (f.kolor === 'w' ? 1 : -1) * WARTOSC[f.typ]; return s; }
  // Co zbito: { w: [typy białych], b: [typy czarnych] }, od najcenniejszych.
  zbite() { const o = { w: [], b: [] }; for (const m of this.c.history({ verbose: true })) if (m.captured) o[druga(m.color)].push(m.captured); for (const k of ['w', 'b']) o[k].sort((a, b) => WARTOSC[b] - WARTOSC[a]); return o; }
  // Pole króla, który stoi pod szachem, albo null.
  szach() { return this.c.inCheck() ? this.c.findPiece({ type: 'k', color: this.kolej })[0] : null; }
  // Przeciwnik oddaje partię, gdy od kilku ruchów jest o hetmana w plecy; dzięki temu wygrana pozycja nie ciągnie się do mata.
  maDosc() { return this.zle >= PODDANIE.ile && !this.c.isGameOver(); }
  poddaj(kto) { this.poddana = kto; }
  // null, dopóki trwa; potem { kto: 'w' | 'b' | null, jak }.
  wynik() {
    if (this.poddana) return { kto: druga(this.poddana), jak: 'poddanie' }; const c = this.c; if (c.isCheckmate()) return { kto: druga(c.turn()), jak: 'mat' };
    if (c.isStalemate()) return { kto: null, jak: 'pat' }; if (c.isInsufficientMaterial()) return { kto: null, jak: 'za mało figur na mata' }; if (c.isThreefoldRepetition()) return { kto: null, jak: 'trzy razy ta sama pozycja' }; if (c.isDraw()) return { kto: null, jak: 'pięćdziesiąt ruchów bez bicia' }; return null;
  }
}
