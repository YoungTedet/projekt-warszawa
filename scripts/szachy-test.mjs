// Misja z szachistą (src/misje): zasady partii, siła przeciwnika, rozmowa, zajęty murek i zapis postępu. Bez przeglądarki.
import { Partia, ruchBota, zGlowy, COFNIEC } from '../src/misje/szachy.js';
import { Chess } from 'chess.js';

let zle = 0; const ok = (co, w, info = '') => { console.log(w ? 'OK  ' : 'BŁĄD', co, info); if (!w) zle++; };
const graj = (p, ...r) => r.map(([a, b]) => p.ruch(a, b)).at(-1);

// ---------- zasady ----------
{ const p = new Partia(); ok('32 figury na starcie, zaczynają białe', p.figury().length === 32 && p.kolej === 'w'); ok('niedozwolony ruch odrzucony', p.ruch('e2', 'e5') === null && p.kolej === 'w');
  ok('mat szewski kończy partię wygraną białych', graj(p, ['e2', 'e4'], ['e7', 'e5'], ['f1', 'c4'], ['b8', 'c6'], ['d1', 'h5'], ['g8', 'f6'], ['h5', 'f7']).szach && p.wynik()?.kto === 'w' && p.wynik().jak === 'mat'); ok('po macie nie ma ruchów', p.ruch('e8', 'f7') === null); }
{ const p = new Partia(['e4', 'e5', 'Nf3', 'Nc6', 'Bc4', 'Nf6']), m = p.ruch('e1', 'g1'); ok('roszada przestawia też wieżę', m.wieza?.z === 'h1' && m.wieza.na === 'f1'); }
{ const p = new Partia(['e4', 'a6', 'e5', 'd5']), m = p.ruch('e5', 'd6'); ok('bicie w przelocie zdejmuje pionka obok', m.bite?.pole === 'd5'); }
{ const p = new Partia(); p.c.load('8/P6k/8/8/8/8/8/K7 w - - 0 1'); const m = p.ruch('a7', 'a8'); ok('pion na końcu staje się hetmanem', m.awans === 'q' && p.figura('a8').type === 'q'); }
{ const p = new Partia(); p.c.load('7k/5Q2/8/8/8/8/8/K7 b - - 0 1'); ok('pat to remis', p.wynik()?.kto === null && p.wynik().jak === 'pat'); }
{ const p = new Partia(['e4', 'e5']); ok('cofnięcie wraca o ruch gracza i odpowiedź', p.cofnij() && p.ruchy.length === 0 && p.kolej === 'w'); for (let i = 0; i < 5; i++) { p.ruch('e2', 'e4'); p.ruch('e7', 'e5'); p.cofnij(); } ok(`cofnąć można ${COFNIEC} razy`, p.cofniete === COFNIEC && p.ruchy.length > 0); }
{ const a = new Partia(['d4', 'd5', 'c4', 'dxc4']), b = new Partia(a.ruchy); ok('partia wraca z zapisu ruchów', a.fen === b.fen && b.zbite().w.join() === 'p' && b.saldo() === -1); }

// ---------- przeciwnik: kto w miarę ogarnia zasady, powinien częściej wygrywać niż przegrywać ----------
let ziarno = 11; const los = () => (ziarno = (ziarno * 16807) % 2147483647) / 2147483647, N = Number(process.argv[2]) || 14, w = { b: 0, r: 0, c: 0 }; let ruchow = 0, najdluzej = 0;
for (let g = 0; g < N; g++) {
  const p = new Partia(); let m = null; while (!p.wynik() && p.ruchy.length < 240) {
    if (p.kolej === 'w') m = zGlowy(p.c, 0.82, los); else { const t = performance.now(); m = ruchBota(p.fen, los); najdluzej = Math.max(najdluzej, performance.now() - t); }
    if (!p.ruch(m.from, m.to, m.promotion)) { ok('ruch zgodny z zasadami', false, `${JSON.stringify(m)} ${p.fen}`); break; } if (p.kolej === 'w' && p.maDosc()) p.poddaj('b');
  }
  const k = p.wynik()?.kto; w[k === 'w' ? 'b' : k === 'b' ? 'c' : 'r']++; ruchow += p.ruchy.length / 2;
}
console.log(`     ${N} partii: gracz wygrał ${w.b}, remis ${w.r}, przegrał ${w.c}; średnio ${(ruchow / N).toFixed(0)} ruchów, najdłuższe myślenie ${najdluzej.toFixed(0)} ms`);
ok('przeciwnik jest łatwy, ale nie bezbronny', w.b >= N * 0.5 && w.c <= N * 0.3);
{ const p = new Partia(['f3', 'e5', 'g4']); let mat = 0; for (let i = 0; i < 20; i++) { const m = ruchBota(p.fen, los); if (m.from === 'd8' && m.to === 'h4') mat++; } ok('widzi mata w jednym, choć nie zawsze', mat > 5, `${mat} z 20`); }
ok('chess.js: liczba pozycji po trzech posunięciach (8902)', new Chess().perft(3) === 8902);
if (!globalThis.__dalej) { console.log(zle ? `\n${zle} błędów` : '\nMisja z szachistą: wszystko się zgadza.'); process.exitCode = zle ? 1 : 0; }
