// Misja z szachistą (src/misje): zasady partii, siła przeciwnika, rozmowa, zajęty murek i zapis postępu. Bez przeglądarki.
import { Partia, ruchBota, mysli, sila, zKsiazki, ELO, ELO_PO_PIWIE, COFNIEC, NA_POWAZNIE } from '../src/misje/szachy.js';
import { Gadanie, NASTROJ_ELO, zostaloTematow } from '../src/misje/gadanie.js';
import { TEMATY, UWAGI, wszystkieGadki } from '../src/misje/gadka.js';
import { OTWARCIA } from '../src/misje/otwarcia.js';
import { Chess } from 'chess.js';
import { Czat, TEKSTY, NAJWYZEJ, ilu } from '../src/misje/czat.js';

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
for (const [elo, warunek] of [[ELO + 450, (p) => p > 0.5], [100, (p) => p < 0.5]]) {
  let punkty = 0, ruchow = 0; for (let g = 0; g < N; g++) {
    const p = new Partia(); while (!p.wynik() && p.ruchy.length < 160) { const bot = p.kolej === 'b', t = performance.now(), m = ruchBota(p.fen, los, bot ? ELO : elo); if (bot) najdluzej = Math.max(najdluzej, performance.now() - t); if (!p.ruch(m.from, m.to, m.promotion)) { ok('ruch zgodny z zasadami', false, `${JSON.stringify(m)} ${p.fen}`); break; } if (p.kolej === 'w' && p.maDosc()) p.poddaj('b'); }
    const k = p.wynik()?.kto; punkty += k === 'w' ? 1 : k === 'b' ? 0 : p.wynik() ? 0.5 : p.saldo() > 4 ? 1 : p.saldo() < -4 ? 0 : 0.5; ruchow += p.ruchy.length / 2;
  }
  ok(`gracz o sile ${elo} zdobywa ${warunek(1) ? 'więcej' : 'mniej'} niż połowę punktów`, warunek(punkty / N), `${punkty} z ${N}, średnio ${(ruchow / N).toFixed(0)} ruchów`);
}
ok('odpowiada bez czekania', najdluzej < 1500, `najdłużej ${najdluzej.toFixed(0)} ms`); ok('większe elo to większa uwaga', sila(400).uwaga < sila(700).uwaga && sila(700).uwaga < sila(1200).uwaga && sila(9999).uwaga === 1); ok('po piwie gra słabiej, a nastrój przesuwa siłę o 100', ELO_PO_PIWIE < ELO && NASTROJ_ELO === 100 && sila(100).szum > sila(ELO_PO_PIWIE).szum && sila(ELO_PO_PIWIE).uwaga < sila(ELO).uwaga);
{ const p = new Partia(['e4', 'e5', 'Nf3', 'Nc6', 'Bc4', 'Nf6', 'Qe2', 'Bc5', 'Qd3', 'O-O', 'Qxd7']), m = mysli(p.fen, 1300, los); ok('ocena mówi, że oddany hetman to błąd', m.ocena > 600 && m.po > 600, `${m.ocena}, po ruchu ${m.po}`); }

ok('siła: 500, a po piwie 300', ELO === 500 && ELO_PO_PIWIE === 300); ok('na poważnie: 800, 1000 i 1400, każdy poziom wyraźnie mocniejszy', NA_POWAZNIE.join() === '800,1000,1400' && NA_POWAZNIE.every((e, i) => sila(e).szum < sila(i ? NA_POWAZNIE[i - 1] : ELO).szum - 5) && sila(1400).szum === 0);

// ---------- gadanie w trakcie partii ----------
const rozmowa = (odpowiedz, o = {}) => { const mowil = [], nastroje = [], G = new Gadanie({ los, mow: (q) => { mowil.push(q); return 1.1 + q.tekst.length / 15.5; }, zmiana: (n) => nastroje.push(n), pokaz: (l) => { G.lista = l; }, ...o }); for (let t = 0; t < (o.czas ?? 480); t += 0.1) { G.krok(0.1, G.lista ? G.lista.findIndex((q) => q.skutek === odpowiedz) + 1 : 0); o.co?.(G, t); } return { G, mowil, nastroje }; };
{ const { G, mowil } = rozmowa(null, { co: (g, t) => { if (Math.abs(t % 14) < 0.1) g.poRuchu({ ocena: t > 200 ? -400 : 0, figur: 32 - Math.floor(t / 20) }); } }), T = mowil.filter((q) => q.kto === 'T'), tematy = T.filter((q) => q.odp); ok('przez 8 minut gada bez przerwy i nie powtarza rozmów', T.length > 26 && new Set(tematy.map((q) => q.id)).size === tematy.length, `${T.length} kwestii`); ok('bez odpowiedzi nic się nie zmienia', G.elo === 0); ok('gdy przegrywa, mówi o tym', T.some((q) => TEMATY.przegrywa.includes(q) || UWAGI.przegrywa.includes(q)) && !T.some((q) => TEMATY.wygrywa.includes(q))); }
{ const { G } = rozmowa(null), jest = zostaloTematow(new Set()), po = zostaloTematow(G.uzyte); ok('po jednej partii zostają tematy na następną', jest === 25 && po >= 5 && po < jest - 5, `${po} z ${jest}`); }
{ const { G, nastroje, mowil } = rozmowa('podpusc', { czas: 60 }); ok('dwa podpuszczenia: gra od ręki i elo spada o 100', nastroje[0] === 'szybko' && G.elo === -100 && mowil.filter((q) => q.kto === 'O').length >= 2, nastroje.join()); }
{ const { G, nastroje } = rozmowa('wkurz', { czas: 60 }); ok('dwie zaczepki: wkurzony, elo rośnie o 100', nastroje[0] === 'zly' && G.elo === 100, nastroje.join()); }
{ const { G, nastroje } = rozmowa('podpusc', { czas: 60 }); for (let i = 0; i < 14; i++) G.poRuchu({}); ok('po kilku ruchach emocje opadają', G.elo === 0 && nastroje.at(-1) === 'spokoj'); }
{ const co = (...l) => { const G = new Gadanie({ los: () => 0.5, mow: () => 1 }); for (const [ocena, po] of l) G.ocen({ ocena, po }); return G.zdarzenie?.co; };
  ok('mówi o błędzie dopiero, gdy ktoś go zauważył', co([0, 0], [500, 480]) === 'bladO' && co([0, 0], [500, 60]) === undefined && co([20, -400], [-420, -420]) === 'bladT' && co([20, -400], [0, 0]) === 'przegapil' && co([20, -400]) === undefined && co([0, 0], [40, 20]) === undefined); }
{ const l = Object.values(TEMATY).flat(); ok('każdy temat ma trzy odpowiedzi: podpuszczenie, zaczepkę i spokojną', l.every((q) => q.odp.map((o) => o.skutek).join() === 'podpusc,wkurz,spokoj' && q.odp.every((o) => o.dalej?.kto === 'T' && o.tekst.length <= 60)), `${l.length} tematów, ${wszystkieGadki().length} kwestii`); }
{ const p = new Partia(['e4']), r = new Set(); for (let i = 0; i < 40; i++) r.add(zKsiazki(p.fen, los)?.to); ok('na e4 odpowiada różnie i jak ludzie', r.size >= 2 && !r.has(undefined), [...r].join(' ')); ok('spis otwarć', Object.keys(OTWARCIA).length > 100, `${Object.keys(OTWARCIA).length} pozycji`); }
{ const p = new Partia(['f3', 'e5', 'g4']), ile = (elo) => { let mat = 0; for (let i = 0; i < 20; i++) { const m = ruchBota(p.fen, los, elo); if (m.from === 'd8' && m.to === 'h4') mat++; } return mat; }, dobry = ile(1340), nasz = ile(ELO), pijany = ile(100); ok('mocny zawsze widzi mata w jednym, a nasz czasem go przeocza', dobry === 20 && nasz > 5 && pijany < 18, `${dobry}, ${nasz} i ${pijany} z 20`); }
ok('chess.js: liczba pozycji po trzech posunięciach (8902)', new Chess().perft(3) === 8902);

// ---------- czat na streamie ----------
{ const C = new Czat({ los }); let ile = 0; for (let t = 0; t < 120; t += 0.1) if (C.krok(0.1)) ile++; ok('czat żyje sam: kilkanaście wiadomości na minutę, pamięta tylko ostatnie', ile > 18 && ile < 60 && C.l.length <= NAJWYZEJ && C.l.every((q, i) => !i || q.nr === C.l[i - 1].nr + 1 && q.kto !== C.l[i - 1].kto), `${ile} w 2 minuty, ${ilu(C.widzow)} widzów`);
  C.zdarz('tracihetmana'); const od = C.nr; for (let t = 0; t < 5; t += 0.1) C.krok(0.1); ok('na stratę hetmana czat wybucha', C.l.filter((q) => q.nr >= od && TEKSTY.tracihetmana.includes(q.tekst)).length >= 5);
  const slyszal = [], G = new Gadanie({ los: () => 0.99, mow: () => 1, slychac: (co) => slyszal.push(co) }); G.zdarz('bije'); ok('czat słyszy też to, czego Tentacion X nie skomentuje', slyszal.join() === 'bije' && !G.zdarzenie); ok('czat nie podpowiada ruchów i nie używa myślników', !Object.values(TEKSTY).flat().some((t) => /[–—]|\b[a-h][1-8]\b/.test(t)) && ilu(12345) === '12 345'); }

// ---------- oszukiwanie po piwie ----------
{ const O = await import('../src/misje/oszustwo.js'), p = new Partia(['e4', 'e5', 'Nf3', 'Nc6']), z = p.zamien('f3', 'f2'); ok('skoczek i pion przed nim zamieniają się miejscami, a ruch dalej mają białe', z && p.figura('f2').type === 'n' && p.figura('f3').type === 'p' && p.kolej === 'w'); ok('partia z zamianą wraca z zapisu', new Partia(p.ruchy).fen === p.fen && p.ruchy.at(-1) === '=f3f2'); ok('przez zamianę nie da się cofnąć', !p.cofnij());
  const q = new Partia(['e4', 'e5', 'Nf3', 'Nc6']); ok('nie wolno: daleko, król, pion na pierwszej linii, cudze figury', !q.zamien('a1', 'h1') && !q.zamien('d1', 'e1') && !q.zamien('b1', 'b2') && !q.zamien('c6', 'c7') && !q.zamiany('d7').length); q.zamien('a1', 'b1'); ok('wieża zamieniona z rogu traci roszadę', q.fen.split(' ')[2] === 'Kkq');
  let ile = 0, zle2 = 0, odwety = 0; for (let g = 0; g < 40; g++) { const r = new Partia(); for (let i = 0; i < 50 && !r.wynik(); i++) { const m = r.c.moves({ verbose: true }), x = m[Math.floor(los() * m.length)]; r.ruch(x.from, x.to); if (r.wynik()) break; const bite = JSON.stringify(r.zbite()), saldo = r.saldo(), kolej = r.kolej, l = r.wszystkieZamiany(); if (i % 5 || !l.length) continue; const [a, b] = kolej === 'b' ? Object.values(r.jegoZamiana(los) ?? { a: l[0][0], b: l[0][1] }) : l[Math.floor(los() * l.length)]; odwety += kolej === 'b'; r.zamien(a, b); ile++;
    if (r.c.inCheck() || r.wynik() || r.kolej !== kolej || r.saldo() !== saldo || JSON.stringify(r.zbite()) !== bite || !mysli(r.fen, 500, los).ruch || new Partia(r.ruchy).fen !== r.fen) zle2++; } }
  ok('po każdej zamianie partia toczy się dalej i nic nie ginie', ile > 100 && odwety > 30 && !zle2, `${ile} zamian, w tym ${odwety} w odwecie`);
  const w = (co) => { const W = new O.Wymowka({ los }); for (const y of W.pytania) W.dolicz(co === null ? null : y.odp.find((o) => o.ile === co)); return W.zapomnial; }; ok('dobre odpowiedzi: zapomina; żadne, złe i brak odpowiedzi: pamięta', w(1) && !w(0) && !w(-1) && !w(null)); ok('odpowiedzi mieszczą się na przycisku', O.PYTANIA.every((y) => y.odp.map((o) => o.ile).join() === '1,0,-1' && y.odp.every((o) => o.tekst.length <= 60))); }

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
  ok('rozmowa z Jonaszem: każda odpowiedź mówi, że spot jest zajęty, i kończy się „spróbuję to załatwić” i radą Jonasza', J.length === 9 && J.every((d) => d.some((q) => /zajął nam spot/.test(q.tekst)) && d.some((q) => q.id === '90') && d.at(-1).id === '118' && /^9[02]$/.test(d.at(-2).id)), `${J.length} dróg`); ok('po ostatnich słowach Oskara nikt nie powtarza kwestii', [...J, ...T].every((d) => new Set(d.map((q) => q.id)).size === d.length));
  ok('„na poważnie”: on pyta, jak bardzo, a odpowiedź ustala siłę', drogi(Q.POWAZNIE).map((d) => d.find((q) => q.wynik)?.wynik).join() === NA_POWAZNIE.join() && /jak bardzo/.test(Q.POWAZNIE[1].tekst) && drogi(Q.POWAZNIE).every(naPrzemian));
  ok('rozmowa z szachistą: każda odpowiedź prowadzi do zakładu', T.length === 9 && T.every((d) => d[0].id === '01' && d.at(-1).id === '08' && naPrzemian(d)), `${T.length} dróg`); ok('piwo tylko dla dorosłych: Oskar pyta o wiek, a szachista ma 22 lata', drogi(Q.CZESTUJE).every((d) => d.some((q) => q.id === '150') && d.some((q) => /dwadzieścia dwa/.test(q.tekst)))); ok('odpowiedzi mieszczą się na przycisku', Q.wszystkie().every((q) => q.tekst.length < 190) && [...Q.KOLEGA, ...Q.POCZATEK, ...Q.PIWO, ...Q.CZESTUJE].flatMap((q) => q.wybor ?? []).every((o) => (o.skrot ?? o.tekst).length <= 80)); }
{ // nagrania: plik ma nazwę z treści, więc zmieniona kwestia nie może zostawić starego nagrania
  const { lista } = await import('./szachista-nagrania.mjs'), fs = await import('node:fs'), l = lista(), mam = fs.existsSync(new URL('../glosy/szachista', import.meta.url)) ? fs.readdirSync(new URL('../glosy/szachista', import.meta.url)).filter((f) => f.endsWith('.mp3')) : [], brak = l.filter((q) => !mam.includes(q.plik)), stare = mam.filter((f) => !l.some((q) => q.plik === f));
  ok('nazwy nagrań się nie powtarzają', new Set(l.map((q) => q.plik)).size === l.length); ok('nie ma nagrań bez kwestii', !stare.length, stare.join()); if (mam.length) ok('każda kwestia z listy ma nagranie', !brak.length, brak.map((q) => q.nr).join());
}
console.log(zle ? `\n${zle} błędów` : '\nMisja z szachistą: wszystko się zgadza.'); process.exitCode = zle ? 1 : 0;
