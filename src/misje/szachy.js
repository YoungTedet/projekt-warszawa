// Partia szachów bez DOM i three.js: zasady z biblioteki chess.js, ocena ruchów z js-chess-engine (źródła i licencje: docs/misje.md). Sprawdza ją scripts/szachy-test.mjs.
// Oskar gra białymi, Tentacion X czarnymi. Jego siłę ustawia jedna liczba: ELO w skali chess.com. Jak ją zmierzono: docs/misje.md.
import { Chess } from 'chess.js';
import * as szukanie from 'js-chess-engine/dist/ai/Search.js';
import * as ocena from 'js-chess-engine/dist/ai/Evaluator.js';
import * as zapisFen from 'js-chess-engine/dist/utils/fen.js';
import * as ruchy from 'js-chess-engine/dist/core/MoveGenerator.js';
import * as deska from 'js-chess-engine/dist/core/Board.js';
import * as pola from 'js-chess-engine/dist/utils/conversion.js';
import { OTWARCIA } from './otwarcia.js';
import { mistrz } from './silnik-pro.js';

const cjs = (m) => m.default ?? m, { Search } = cjs(szukanie), { Evaluator, SCORE_MAX } = cjs(ocena), { parseFEN } = cjs(zapisFen), { generateLegalMoves, applyMoveComplete } = cjs(ruchy), { copyBoard } = cjs(deska), { indexToSquare } = cjs(pola);
export const WARTOSC = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 }, NAZWA = { p: 'pion', n: 'skoczek', b: 'goniec', r: 'wieża', q: 'hetman', k: 'król' };
export const ELO = 500, ELO_PO_PIWIE = 300, NA_POWAZNIE = [800, 1000, 1400, 2000], COFNIEC = 3, PODDANIE = { przewaga: 7, ruch: 14, ile: 2 }; // siła przeciwnika, stała: przegrane jej nie zmieniają, tylko piwo i nastrój; poziomy partii „na poważnie”; ile razy gracz może cofnąć ruch; kiedy przeciwnik się poddaje: strata w pionach, od którego ruchu i przez ile ruchów z rzędu
const MAT = 3000, druga = (k) => (k === 'w' ? 'b' : 'w'), utnij = (v) => Math.max(-MAT, Math.min(MAT, v));
// [elo chess.com, jaką część zagrożeń zauważa, niepewność oceny w setnych piona]; zmierzone w meczach z modelem ludzkiego gracza, między punktami prosta. Najniższy punkt jest dobrany, a nie zmierzony (docs/misje.md).
const SILA = [[100, 0.5, 110], [325, 0.75, 50], [670, 0.88, 37.5], [1340, 1, 12], [1400, 1, 0]];
export function sila(elo) { const e = Math.max(SILA[0][0], Math.min(SILA.at(-1)[0], elo)), i = Math.max(1, SILA.findIndex((q) => q[0] >= e)), [a, b] = [SILA[i - 1], SILA[i]], k = (e - a[0]) / (b[0] - a[0]); return { uwaga: a[1] + (b[1] - a[1]) * k, szum: a[2] + (b[2] - a[2]) * k }; }
const gauss = (los) => Math.sqrt(-2 * Math.log(1 - los())) * Math.cos(2 * Math.PI * los());
export const klucz = (fen) => { let h = 2166136261; for (const z of fen.split(' ').slice(0, 2).join(' ')) h = Math.imul(h ^ z.charCodeAt(0), 16777619); return (h >>> 0).toString(36); };

// Każdy możliwy ruch: `plytko` to ocena na pierwszy rzut oka, `strata` to ile zabierze najlepsza odpowiedź wraz z wymianami, `obrona`: pole, którego przeciwnik pilnuje.
const silnik = new Search(0); silnik.qMaxDepth = 4;
export function ocenRuchy(fen) {
  const c = new Chess(fen), on = druga(c.turn()), nr = c.moveNumber(), b = parseFEN(fen), wszystkie = generateLegalMoves(b), l = []; silnik.killerMoves.clear();
  for (const q of c.moves({ verbose: true })) {
    if (q.promotion && q.promotion !== 'q') continue; const m = wszystkie.find((r) => indexToSquare(r.from).toLowerCase() === q.from && indexToSquare(r.to).toLowerCase() === q.to && (!q.promotion || /q$/i.test(String(r.promotionPiece)))); if (!m) continue; // wieża przy roszadzie i awans na słabszą figurę
    const d = copyBoard(b); applyMoveComplete(d, m); const g = utnij(-silnik.negamax(d, d.isCheck ? 2 : 1, -SCORE_MAX, SCORE_MAX, 1)), mat = q.san.includes('#'), od = mat ? MAT : utnij(-Evaluator.evaluate(d, d.turn, 1)); l.push({ from: q.from, to: q.to, promotion: q.promotion, plytko: od + (mat ? 0 : zwyczaj(q, nr)), strata: mat ? 0 : od - g, g: mat ? MAT : g, obrona: c.attackers(q.to, on).length > 0 });
  }
  return l;
}
// Przyzwyczajenia z otwarcia, których silnik nie zna: wyprowadzić lekkie figury, zrobić roszadę, nie ruszać króla i wież (w setnych piona).
const zwyczaj = (q, nr) => nr > 14 ? 0 : /^O-O/.test(q.san) ? 60 : 'nb'.includes(q.piece) && /[18]/.test(q.from[1]) ? 30 : q.piece === 'k' ? -45 : q.piece === 'r' ? -30 : q.piece === 'q' && nr < 8 && !q.captured ? -20 : q.piece === 'p' ? (/[de]/.test(q.from[0]) ? 15 : /[agh]/.test(q.from[0]) ? -15 : 0) : 0;
// Wybiera jak człowiek: patrzy na wszystkie ruchy, ale część odpowiedzi przeciwnika przeocza. Zagrożenie, które już stoi na planszy (strata przy większości ruchów), zauważa albo przeocza w całości; to, że pole jest pilnowane, widzi prawie zawsze.
export function jakCzlowiek(l, { uwaga, szum }, los = Math.random) {
  const s = l.map((m) => m.strata).sort((a, b) => a - b), grozba = Math.max(0, s[s.length >> 1] ?? 0), widziGrozbe = los() < uwaga; let best = null, top = -Infinity;
  for (const m of l) { const stoi = Math.min(m.strata, grozba), widzi = los() < (m.obrona ? 1 - (1 - uwaga) ** 2 : uwaga), v = (m.plytko >= MAT && !widzi ? 0 : m.plytko) /* mata w jednym ruchu też można przeoczyć */ - (widziGrozbe ? stoi : 0) - (widzi ? m.strata - stoi : 0) + gauss(los) * szum; if (v > top) { top = v; best = m; } }
  return best && { from: best.from, to: best.to, promotion: best.promotion };
}
// Pierwsze ruchy tak często, jak grają je ludzie na tym poziomie (otwarcia.js); null, gdy pozycji nie ma w spisie.
export function zKsiazki(fen, los = Math.random) { const w = OTWARCIA[klucz(fen)]?.split(' ').map((q) => q.split(':')); if (!w) return null; let x = los() * w.reduce((a, q) => a + Number(q[1]), 0); for (const [r, n] of w) if ((x -= Number(n)) <= 0) return new Chess(fen).moves({ verbose: true }).some((m) => m.from + m.to === r) ? { from: r.slice(0, 2), to: r.slice(2, 4) } : null; return null; }
// Ruch przeciwnika dla pozycji w zapisie FEN: { from, to, promotion }.
export const ruchBota = (fen, los = Math.random, elo = ELO) => zKsiazki(fen, los) ?? jakCzlowiek(ocenRuchy(fen), sila(elo), los);
// Ruch razem z oceną potrzebną do rozmowy, w setnych piona z jego strony: `ocena` to najlepsze, co mógł zagrać, `po` to co zostało po wybranym ruchu.
// Tryb pro liczy inny silnik (silnik-pro.js), bo ten z jakCzlowiek() kończy się na 1400. Siłę daje liczba przejrzanych pozycji: dwa razy więcej to ok. 120 elo. `przed` to wcześniejsze pozycje partii (FEN).
export const PRO = 1700, pozycji = (elo) => Math.round(6000 * 2 ** ((elo - 2000) / 120));
export function mysli(fen, elo = ELO, los = Math.random, przed = []) { if (elo >= PRO) { const m = mistrz(fen, pozycji(elo), przed), k = zKsiazki(fen, los); return { ruch: k ?? m.ruch, ocena: m.ocena, po: m.ocena }; } const l = ocenRuchy(fen), ruch = zKsiazki(fen, los) ?? jakCzlowiek(l, sila(elo), los), m = l.find((q) => q.from === ruch.from && q.to === ruch.to); return { ruch, ocena: Math.max(...l.map((q) => q.g)), po: m?.g ?? 0 }; }

export class Partia {
  constructor(ruchy = [], cofniete = 0) { this.c = new Chess(); this.cofniete = cofniete; this.zle = 0; this.poddana = null; this.przed = []; this.zbiteWczesniej = { w: [], b: [] }; /* to, co było przed ostatnią zamianą figur, bo chess.js zaczyna wtedy od nowej pozycji */ for (const r of ruchy) if (r[0] === '=') this.zamien(r.slice(1, 3), r.slice(3)); else this.c.move(r); }
  get kolej() { return this.c.turn(); }
  get ruchy() { return [...this.przed, ...this.c.history()]; } // zwykłe ruchy i zamiana figur '=b1b2'; z tej listy partia wraca z zapisu
  get fen() { return this.c.fen(); }
  // Figury na planszy: [{ pole: 'e2', typ: 'p', kolor: 'w' }].
  figury() { return this.c.board().flat().filter(Boolean).map((q) => ({ pole: q.square, typ: q.type, kolor: q.color })); }
  // Pozycje sprzed kolejnych ruchów, od ostatniej zamiany figur; silnik widzi po nich, że coś się powtarza.
  get przedtem() { return this.c.history({ verbose: true }).map((m) => m.before); }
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
  // Oszustwo po piwie: dwie sąsiednie figury jednego koloru zamieniają się miejscami, a ruch dalej ma ten sam gracz. Zawsze chodzi o białe: Oskar zamienia je sobie, a Tentacion X w odwecie jemu. Oddaje FEN po zamianie albo null, gdy nie wolno: król zostaje na miejscu, pion nie staje na skrajnej linii, nikt nie jest pod szachem i partia trwa dalej.
  poZamianie(a, b) {
    const A = this.figura(a), B = this.figura(b), obok = Math.max(Math.abs(a.charCodeAt(0) - b.charCodeAt(0)), Math.abs(a[1] - b[1])); if (!A || !B || obok !== 1 || A.color !== B.color || A.color !== 'w' || A.type === B.type || A.type === 'k' || B.type === 'k' || this.wynik()) return null;
    if ([[A, b], [B, a]].some(([f, p]) => f.type === 'p' && /[18]/.test(p[1]))) return null; const c = new Chess(this.fen); c.remove(a); c.remove(b); c.put(A, b); c.put(B, a); const F = c.fen().split(' '), P = new Set([a, b]);
    F[2] = [...F[2]].filter((z) => !P.has({ K: 'h1', Q: 'a1', k: 'h8', q: 'a8' }[z])).join('') || '-'; F[3] = '-'; const fen = F.join(' '), d = new Chess(fen), on = druga(this.kolej), krol = d.findPiece({ type: 'k', color: on })[0]; return d.inCheck() || d.isAttacked(krol, this.kolej) || d.isGameOver() ? null : fen;
  }
  // Z kim figura z tego pola może się zamienić.
  zamiany(pole) { const l = []; for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) { const r = Number(pole[1]) + j, q = String.fromCharCode(pole.charCodeAt(0) + i) + r; if ((i || j) && r > 0 && r < 9 && /^[a-h]/.test(q) && this.poZamianie(pole, q)) l.push(q); } return l; }
  wszystkieZamiany() { return this.figury().filter((f) => f.kolor === 'w').flatMap((f) => this.zamiany(f.pole).filter((q) => q > f.pole).map((q) => [f.pole, q])); }
  zamien(a, b) { const fen = this.poZamianie(a, b); if (!fen) return null; const z = { z: a, na: b, typy: [this.figura(a).type, this.figura(b).type] }; this.odNowa(fen, `=${a}${b}`); return z; }
  odNowa(fen, wpis) { this.zbiteWczesniej = this.zbite(); this.przed = [...this.ruchy, wpis]; this.c = new Chess(fen); }
  // Odwet: zamiana figur gracza, jedna z trzech, które na pierwszy rzut oka najbardziej mu szkodzą, ale nie dają od razu mata.
  jegoZamiana(los = Math.random) { const l = this.wszystkieZamiany().filter(([a, b]) => !new Chess(this.poZamianie(a, b)).moves().some((m) => m.endsWith('#'))).map(([a, b]) => { const d = parseFEN(this.poZamianie(a, b)); return { a, b, v: Evaluator.evaluate(d, d.turn, 1) }; }).sort((p, q) => q.v - p.v).slice(0, 3); return l[Math.floor(los() * l.length)] ?? null; }
  // Cofa ostatni ruch gracza razem z odpowiedzią; true, gdy się udało. Przez zamianę figur cofnąć się nie da.
  get daSieCofnac() { return this.cofniete < COFNIEC && this.c.history().length > 1; }
  cofnij() { if (!this.daSieCofnac || this.poddana || this.c.isCheckmate() || this.kolej !== 'w') return false; this.c.undo(); this.c.undo(); this.cofniete++; this.zle = 0; return true; }
  // Przewaga białych w pionach.
  saldo() { let s = 0; for (const f of this.figury()) s += (f.kolor === 'w' ? 1 : -1) * WARTOSC[f.typ]; return s; }
  // Co zbito: { w: [typy białych], b: [typy czarnych] }, od najcenniejszych.
  zbite() { const o = { w: [...this.zbiteWczesniej.w], b: [...this.zbiteWczesniej.b] }; for (const m of this.c.history({ verbose: true })) if (m.captured) o[druga(m.color)].push(m.captured); for (const k of ['w', 'b']) o[k].sort((a, b) => WARTOSC[b] - WARTOSC[a]); return o; }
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
