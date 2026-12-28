// Misja z szachistą (src/misje): zasady partii, siła przeciwnika, rozmowa, zajęty murek i zapis postępu. Bez przeglądarki.
import { Partia, ruchBota, sila, zKsiazki, ELO, COFNIEC } from '../src/misje/szachy.js';
import { OTWARCIA } from '../src/misje/otwarcia.js';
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

// ---------- przeciwnik: ma grać na poziomie ELO, więc słabszy od gracza o 450 punktów lepszego i lepszy od dużo słabszego ----------
let ziarno = 11, najdluzej = 0; const los = () => (ziarno = (ziarno * 16807) % 2147483647) / 2147483647, N = Number(process.argv[2]) || 8;
for (const [elo, warunek] of [[ELO + 450, (p) => p > 0.5], [ELO - 375, (p) => p < 0.5]]) {
  let punkty = 0, ruchow = 0; for (let g = 0; g < N; g++) {
    const p = new Partia(); while (!p.wynik() && p.ruchy.length < 160) { const bot = p.kolej === 'b', t = performance.now(), m = ruchBota(p.fen, los, bot ? ELO : elo); if (bot) najdluzej = Math.max(najdluzej, performance.now() - t); if (!p.ruch(m.from, m.to, m.promotion)) { ok('ruch zgodny z zasadami', false, `${JSON.stringify(m)} ${p.fen}`); break; } if (p.kolej === 'w' && p.maDosc()) p.poddaj('b'); }
    const k = p.wynik()?.kto; punkty += k === 'w' ? 1 : k === 'b' ? 0 : p.wynik() ? 0.5 : p.saldo() > 4 ? 1 : p.saldo() < -4 ? 0 : 0.5; ruchow += p.ruchy.length / 2;
  }
  ok(`gracz o sile ${elo} zdobywa ${warunek(1) ? 'więcej' : 'mniej'} niż połowę punktów`, warunek(punkty / N), `${punkty} z ${N}, średnio ${(ruchow / N).toFixed(0)} ruchów`);
}
ok('odpowiada bez czekania', najdluzej < 1500, `najdłużej ${najdluzej.toFixed(0)} ms`); ok('większe elo to większa uwaga', sila(400).uwaga < sila(700).uwaga && sila(700).uwaga < sila(1200).uwaga && sila(9999).uwaga === 1);
{ const p = new Partia(['e4']), r = new Set(); for (let i = 0; i < 40; i++) r.add(zKsiazki(p.fen, los)?.to); ok('na e4 odpowiada różnie i jak ludzie', r.size >= 2 && !r.has(undefined), [...r].join(' ')); ok('spis otwarć', Object.keys(OTWARCIA).length > 100, `${Object.keys(OTWARCIA).length} pozycji`); }
{ const p = new Partia(['f3', 'e5', 'g4']); let mat = 0; for (let i = 0; i < 20; i++) { const m = ruchBota(p.fen, los); if (m.from === 'd8' && m.to === 'h4') mat++; } ok('widzi mata w jednym', mat >= 15, `${mat} z 20`); }
ok('chess.js: liczba pozycji po trzech posunięciach (8902)', new Chess().perft(3) === 8902);

// ---------- miejsce, murki i rozmowa ----------
const { readFile } = await import('node:fs/promises'), { applyLandmarks } = await import('../src/landmarks/registry.js'), { CollisionWorld } = await import('../src/player/collision.js'), { cityEdges } = await import('../src/skate/edges.js'), { Kerbs } = await import('../src/skate/kerbs.js'), { probny } = await import('./proba-slizgu.mjs');
const M = await import('../src/misje/miejsce.js'), Q = await import('../src/misje/kwestie.js'), { PROP } = await import('../src/data/props.js'), { STALI } = await import('../src/people/obsada.js');
const city = applyLandmarks(JSON.parse(await readFile(new URL('../public/data/city.json', import.meta.url)))), W = CollisionWorld.fromCity(city), kerbs = new Kerbs(city.tiles), E = cityEdges(city, W, kerbs);
{ let jest = 0; for (const t of Object.values(city.tiles)) for (let i = 0; i < (t.props?.length ?? 0); i += 5) if (t.props[i] === PROP.BENCH && Math.hypot(t.props[i + 1] / 100 - M.LAWKA.x, t.props[i + 2] / 100 - M.LAWKA.z) < 0.05) jest++; ok('ławka szachisty stoi tam, gdzie on potem siada', jest === 1, `${jest}`); }
{ const wolne = (u, w) => { const [x, z] = M.punkt(u, w); return !W.hits(x, z, 0, 0.35, 1.7); }; ok('miejsce rozmowy i start misji są wolne', wolne(M.STOI.u, M.STOI.w) && wolne(M.START.u, M.START.w)); ok('gracze siedzą na stopniu', [M.ON, M.MY].every((q) => { const [x, z] = M.punkt(q.u, q.w); return Math.abs(W.floor(x, z, 0.2, 1) - M.WYS) < 0.02; })); }
{ const { s, start, ride } = probny(W, E, kerbs), kolo = E.filter((e) => { const [u, w] = M.naOsie((e.ax + e.bx) / 2, (e.az + e.bz) / 2); return Math.hypot(u, w) < 6 && e.y > 0.3; }), nasze = kolo.filter(M.zajety), inne = kolo.filter((e) => !M.zajety(e));
  const lapie = (e) => { for (const k of [1, -1]) for (const g of [1, -1]) for (const v of [4, 5]) { const p = start(e, k, g, 16, v, 0.35); if (p && ride(p, v, 0.25).grind === e) return true; } return false; };
  ok('zajęte są dwa stopnie, sześć zostaje', nasze.length === 2 && inne.length >= 6, `${nasze.length} i ${inne.length}`); ok('przed misją wszystkie łapią', kolo.filter(lapie).length >= kolo.length - 1, `${kolo.filter(lapie).length} z ${kolo.length}`);
  const oddaj = s.zajmij(M.zajety), bylo = inne.filter(lapie).length; ok('zajęty murek nie łapie, inne dalej tak', !nasze.some(lapie) && bylo >= inne.length - 1, `${bylo} z ${inne.length}`); oddaj(); ok('po wygranej murek wraca', nasze.every(lapie)); }
{ const l = Q.wszystkie(), id = l.map((q) => q.id); ok('kwestie mają własne numery i tekst', new Set(id).size === id.length && l.every((q) => q.tekst?.length > 1 && /^[OTJ]$/.test(q.kto)), `${l.length} kwestii`); ok('bez myślników i podwójnych spacji', !l.some((q) => /[–—]|  /.test(q.tekst))); ok('szachista i Jonasz mają własne osoby', !!STALI.szachista && !!STALI.kolega && STALI.szachista !== STALI.kolega);
  // Każda droga przez wybory: co pada i czym się kończy.
  const drogi = (l) => l.reduce((D, q) => D.flatMap((d) => q.wybor ? q.wybor.flatMap((o) => drogi([o, ...(o.dalej ?? [])]).map((x) => [...d, ...x])) : [[...d, q]]), [[]]), J = drogi(Q.KOLEGA), T = drogi(Q.POCZATEK), naPrzemian = (d) => d.every((q, i) => !i || q.kto !== d[i - 1].kto);
  ok('rozmowa z Jonaszem: każda odpowiedź mówi, że spot jest zajęty, i kończy się „spróbuję to załatwić”', J.length === 9 && J.every((d) => d.some((q) => /zajął nam spot/.test(q.tekst)) && d.some((q) => q.id === '90') && /^9[02]$/.test(d.at(-1).id)), `${J.length} dróg`); ok('po ostatnich słowach Oskara nikt nie powtarza kwestii', [...J, ...T].every((d) => new Set(d.map((q) => q.id)).size === d.length));
  ok('rozmowa z szachistą: każda odpowiedź prowadzi do zakładu', T.length === 9 && T.every((d) => d[0].id === '01' && d.at(-1).id === '08' && naPrzemian(d)), `${T.length} dróg`); ok('odpowiedzi mieszczą się na przycisku', Q.wszystkie().every((q) => q.tekst.length < 190) && [...Q.KOLEGA, ...Q.POCZATEK].flatMap((q) => q.wybor ?? []).every((o) => (o.skrot ?? o.tekst).length <= 80)); }
console.log(zle ? `\n${zle} błędów` : '\nMisja z szachistą: wszystko się zgadza.'); process.exitCode = zle ? 1 : 0;
