// Ręce i głowa idących: rzeczy niesione w dłoniach i gesty z nagrań nakładane na dowolny chód (warstwa iUp, GORA w human.js).
// Nogi i tułów zawsze pochodzą z chodu, więc gest nie zmienia kroku. Sam rachunek, bez rysowania.
import { CLIPS } from './human.js';
import { jest } from './nagrania.js';
import { SLOT } from './rzeczy-siatka.js';

const G = 1, L = 2, R = 4, S = 8, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), ease = (k) => k * k * (3 - 2 * k); // głowa, lewa, prawa; × S = trzymane stale
const wiersz = (id, f) => { const c = CLIPS[id]; if (c.cykle > 1) f /= c.cykle; return c.row + 0.5 + (f - Math.floor(f)) * c.n; };
export const ZASIEG = 48; // dalej gestów nie widać; rzeczy w dłoniach trzyma się z każdej odległości

// Co osoba niesie → ruch ręki. `faza`: ręka z chodu z clips.js, w tym samym momencie kroku; bez niej klip leci swoim tempem. `sam` = ruch zastępczy, zanim dojdą nagrania.
export const NIESIE = {
  walkPhone: { c: 'aText', lustro: true, stale: G | R, wzrok: true }, walkCall: { c: 'call', stale: G | R, gest: L }, walkCup: { c: 'aDrink', lustro: true, stale: R },
  walkBag: { c: 'wTorba', faza: true, stale: R }, walkSack: { c: 'wSiatka', faza: true, lustro: true, stale: L },
  straps: { c: 'wPlecak', faza: true, stale: L | R }, tourist: { c: 'wPlecak', faza: true, stale: R }, pocketOne: { c: 'sPocket', faza: true, stale: L },
  zaPrawa: { c: 'wReka', faza: true, lustro: true, stale: R }, zaLewa: { c: 'wReka', faza: true, stale: L }, zaDziecko: { c: 'hands', faza: true, stale: R }, // para za ręce; dorosły z dzieckiem
};
const PISZE = [0.73, 0.62]; // część nagrania `aText` z telefonem przed sobą (początek, długość; przechodzi przez koniec pętli), odtwarzana tam i z powrotem
const SAM = { aText: ['walkPhone', true], aDrink: ['walkCup', true] };

// Gesty: część nagrania [od, do], które ręce (gdy jedna, gest można odbić na drugą), waga, kto. Czas to czas nagrania. Klipy `g…` zaczynają się i kończą z opuszczonymi rękami.
const ma = (...l) => (a) => l.some((n) => a.who?.slots.has(SLOT[n])), g = (c, m, waga, kto = null, inne = {}) => ({ c, od: 0, do: 1, m, waga, kto, ...inne });
export const GESTY = [
  g('gKark', R, 0.8), g('gKark2', R, 0.8), g('gTwarz', R, 1), g('gTwarz2', R, 1), g('gBroda', L, 0.8), g('gWlosy', R, 1, (a) => a.woman), g('gWlosy2', L | R, 0.6, (a) => a.woman), g('gCzapka', L | R, 2, ma('cap', 'hat')),
  g('gZiewa', G | R, 0.6), g('gKaszel', G | R, 0.7), g('gPrzeciaga', L | R, 0.3), g('gKieszen', L | R, 1.4, (a) => !ma('skirt', 'dress')(a)), g('gZegarek', G | L, 1.1), g('gOkulary', R, 1.8, ma('glasses', 'sun'), { bezLustra: true }),
  g('gSzelki', L | R, 2.2, ma('backpack')), g('gTorba', G | L | R, 2, ma('cross', 'tote')), g('gMacha', R, 0.12), g('gMacha2', R, 0.12), g('gMacha3', L, 0.12), g('nPalm', G | L | R, 0.5),
  g('zgMacha', G | R, 0.12), g('zgMacha2', G | R, 0.15), g('zgZiewa', G | L | R, 0.25), g('zgRamiona', G | L | R, 0.2), // `zg…` to gesty nagrane u jednego aktora, gęściej niż `g…`
  g('rgGlowa', G | L | R, 0.35), g('rgCzeka', L, 0.4),
  g('rLook', G, 1.2), g('aLook1', G, 0.9), g('aLook2', G, 0.8, null, { do: 0.7 }), g('rYawnW', G | R, 0.4, (a) => a.woman, { od: 0.15, do: 0.88 }),
];
// Mowa w marszu, w słuchawkę wolną ręką (`TEL`) i to, co robi ten, kto słucha. Bez gestów z ręką długo wyprostowaną w bok: w ruchu wyglądały jak drogowskaz i trafiały w osobę obok.
export const MOWA = [
  ...['gMowiP', 'gMowiP2', 'gMowiS'].map((c) => g(c, R, 1)), g('gMowiL2', L, 1), g('gMowiL3', L, 1), g('gMowiL4', L, 0.3), ...['gMowiPL', 'gMowiPL2', 'gMowiS2'].map((c) => g(c, L | R, 1.2)),
  g('zgMowi8', G | L, 0.9), g('zgMowi9', G | L, 1.6), g('zgMowi11', G | L | R, 1.8), g('zgMowi12', G | L | R, 0.8), g('zgMowi4', G | L | R, 0.35), g('zgMowi6', G | L | R, 0.35), g('zgMowi3', G | L | R, 0.25),
  g('rgDroga', R, 0.25), g('rgMacha', G | L | R, 0.2),
  g('gRamiona', L | R, 0.3), g('zgRamiona', G | L | R, 0.5), g('gPokazuje', L, 0.2), g('gPokazuje2', L, 0.1), g('gSmiech2', G, 0.4), ...[['aTalk4', 0.29, 0.59], ['aTalk6', 0.2, 0.44]].map(([c, od, k]) => g(c, R, 0.8, null, { od, do: k })),
];
export const TEL = [g('gTelL', L, 1.5), g('zgMowi9', L, 1.6), g('zgMowi8', L, 0.7), g('zgMowi11', L, 1.2), g('gMowiL2', L, 1), g('gMowiL3', L, 1), g('gMowiPL', L, 0.8), g('gMowiPL2', L, 0.6), g('gMowiS2', L, 1), g('gMowiP2', R, 0.6), g('gMowiS', R, 1), g('gKieszen', L, 0.3)];
export const SLUCHA = [g('zgMowi10', G, 1.6), g('gTak', G, 1), g('gTak2', G, 1), g('gSmiech2', G, 0.4), g('gTwarz', R, 0.3), g('gBroda', L, 0.3)];
const los = (l) => { let q = Math.random() * l.reduce((s, g) => s + (g.waga ?? 1), 0); for (const g of l) if ((q -= g.waga ?? 1) < 0) return g; return l[0]; };

// Wolne ręce idącego: bez tej, która coś trzyma, prowadzi psa, wózek lub walizkę albo jest podana drugiej osobie.
const ZAJETE = { sPocket: L | R, sBack: L | R, sFold: L | R, pCane: R, pLapW: L | R, pSelfW: R, pBagsW: L | R, push: L | R, leash: R, trolley: R, hands: R, handsL: L, kid: L | R, walkTalk: R, wTelefon: R, wWozek: L | R, wSmycz: R, wWalizka: R, wSiatki: L | R, lean: L | R, lieBack: L | R, lieSide: L | R, lieRead: L | R }; // oparci na rękach i leżący mówią bez rąk
export function wolne(a) {
  const k = a.who?.slots; let m = L | R; m &= ~(ZAJETE[a.clip] ?? 0); if (a.niesie) m &= ~NIESIE[a.niesie].stale; if (a.grip & 8) m &= ~R; if (a.grip & 4) m = 0;
  if (k) { if (k.has(SLOT.vegL) || k.has(SLOT.sack)) m &= ~L; if (k.has(SLOT.vegR) || k.has(SLOT.keys) || k.has(SLOT.tote) || k.has(SLOT.phone) || k.has(SLOT.cup) || k.has(SLOT.ice) || k.has(SLOT.glass) || k.has(SLOT.latte) || k.has(SLOT.mat) || k.has(SLOT.ballbag)) m &= ~R; } return m;
}
const odbij = (m) => (m & G) | (m & L ? R : 0) | (m & R ? L : 0);
// Gest pasuje, gdy potrzebne ręce są wolne; jednoręczny można odbić na wolną stronę.
function dobierz(a, lista) {
  const w = wolne(a) | G, odb = (g) => !g.bezLustra && (odbij(g.m) & w) === odbij(g.m), l = lista.filter((g) => jest(g.c) && g.c !== a.ostatni && (!g.kto || g.kto(a)) && ((g.m & w) === g.m || odb(g))); if (!l.length) return null;
  const g = los(l), sam = (g.m & (L | R)) !== (L | R) && (g.m & (L | R)), prosto = (g.m & w) === g.m, lustro = !prosto || (!!sam && odb(g) && lista !== TEL && Math.random() < 0.5); a.ostatni = g.c; return { g, lustro, maska: lustro ? odbij(g.m) : g.m };
}

// Raz na klatkę dla każdego idącego. `d` = odległość od gracza, `ruch` = może teraz gestykulować, `mowi` = właśnie mówi do osoby obok, `now` = zegar.
export function gestykuluj(a, dt, now, d, { ruch = true, mowi = false, slucha = false, para = false } = {}) {
  const N = NIESIE[a.niesie], T = (a.gest ??= { row: 0, w: 0, maska: 0, lustro: false, stale: 0 }), chod = a.sit || a.inside ? 0 : clamp(2 - a.gait);
  if (N) { // rzecz w dłoni: ta ręka nie macha w rytm kroku
    let c = N.c, faza = N.faza, lustro = !!N.lustro; if (SAM[c] && !jest(c)) { [c, faza] = SAM[c]; lustro = false; }
    T.lustro = lustro; T.stale = chod * (a.zm ? ease(clamp(a.zm.k)) : 1) * (a.tel ? ease(clamp(a.tel.k)) : 1); T.maska = N.stale * S | (N.gest ?? 0);
    if (faza) T.row = wiersz(c, a.f + (lustro ? 0.5 : 0)); else if (c === 'aDrink') { // trzyma kubek przed sobą, a co kilkanaście sekund pije
      a.lyk ??= now + 3 + Math.random() * 14; const u = now - a.lyk; if (u > 3.2) a.lyk = now + 9 + Math.random() * 20; a.pije = u > 0;
      const cel = u > 0 ? 0.8 : 0.46 + 0.09 * Math.sin(now * 0.4 + a.shift * 9), v = (dt * 1.2) / CLIPS.aDrink.dur; a.kubek ??= cel; a.kubek += clamp(cel - a.kubek, -v, v); T.row = wiersz('aDrink', a.kubek);
    } else if (c === 'aText') { const q = (now / (CLIPS.aText.dur * PISZE[1]) + a.shift * 7) % 2; T.row = wiersz(c, PISZE[0] + PISZE[1] * (q > 1 ? 2 - q : q)); } else T.row = wiersz(c, now / CLIPS[c].dur + a.shift);
    if (N.gest) { a.mowa ??= { on: true, t: 0 }; const M = a.mowa; if ((M.t -= dt) < 0) { M.on = !M.on; M.t = (M.on ? 4 : 2) + Math.random() * 5; } T.w = clamp(T.w + (M.on && (wolne(a) & N.gest) === N.gest && ruch ? dt : -dt) * 2) * chod; } else T.w = 0;
    return;
  }
  T.stale = 0; const P = a.gra; if (P) { // gest w toku
    P.t += dt; const K = P.D, konczy = !ruch || (a.gait > 1.05 && a.gait < 1.9 && !P.stoi) || (P.stoi && a.gait < 1.9) || P.stop; if (konczy) { P.stop = true; } T.w = Math.min(P.stop ? Math.max(0, T.w - dt * 3) : clamp(Math.min(P.t / P.na, (K - P.t) / P.na)) * P.moc, 1); T.row = wiersz(P.g.c, P.g.od + (Math.min(P.t, K) / K) * (P.g.do - P.g.od) * 0.999); if (P.t >= K || (P.stop && T.w <= 0)) { a.gra = null; T.w = 0; a.gestAt = now + (P.mowa ? 0.2 + Math.random() * 1.5 : 7 + Math.random() * 16); } return;
  }
  const stoi = a.gait >= 2; if (!ruch || d > ZASIEG || (a.gait > 0.95 && !stoi) || a.zm) { T.w = 0; return; } a.gestAt ??= now + Math.random() * 16; if (mowi && !a.mowil) a.gestAt = Math.min(a.gestAt, now + 0.2); a.mowil = mowi; const telefon = a.clip === 'wTelefon'; if (now < a.gestAt) return;
  const q = dobierz(a, telefon ? TEL : mowi ? MOWA : slucha ? SLUCHA : GESTY); if (!q) { a.gestAt = now + 6; return; } const D = CLIPS[q.g.c].dur * (q.g.do - q.g.od); a.gra = { g: q.g, stoi, t: 0, D, na: Math.min(q.g.c[0] === 'g' ? 0.3 : 0.55, D * 0.3), mowa: mowi || telefon, moc: mowi || telefon ? 0.78 + Math.random() * 0.22 : 1 }; T.maska = q.maska; T.lustro = q.lustro; T.w = 0; T.row = wiersz(q.g.c, q.g.od);
}
// Para w marszu rozmawia także bez dźwięku: raz mówi jedno, raz drugie, z przerwami. Zwraca, kto mówi (0, 1) albo −1.
export function kolej(P, dt, glos) { if (glos >= 0) { P.kto = glos; P.t = 1; return glos; } if ((P.t -= dt) < 0) { const u = Math.random(); if (P.kto >= 0 && u < 0.35) { P.kto = -1; P.t = 1 + Math.random() * 5; } else { P.kto = P.kto === 0 ? 1 : P.kto === 1 ? 0 : u < 0.67 ? 0 : 1; P.t = 2.5 + Math.random() * 5; } } return P.kto; }
// Telefon wyjęty z kieszeni: kto nic nie niesie, co jakiś czas idąc coś sprawdza (ręka nałożona na jego chód) albo do kogoś dzwoni (płynne przejście na chód `wTelefon`, wtedy gestykuluje lewą). `daj(tak)` pokazuje i chowa telefon w dłoni.
const TELEFON = 'wTelefon';
export function telefon(a, dt, now, d, idzie, daj) {
  const Q = a.tel, pokaz = (tak) => { if (Q.jest !== tak) { Q.jest = tak; daj(tak); } };
  if (!Q) {
    if (now < (a.telAt ??= now + Math.random() * 110) || !idzie || d > 80 || d < 4 || a.niesie || a.gra || a.zm || a.talk || a.want || a.gait > 0.9) return; a.telAt = now + 50 + Math.random() * 90; if (!(wolne(a) & R) || !jest('aText') || ((a.who?.age ?? 0.4) > 0.8 && Math.random() < 0.7)) return;
    const dzwoni = Math.random() < 0.4 && jest(TELEFON); a.tel = { dzwoni, k: 0, t: dzwoni ? 25 + Math.random() * 35 : 9 + Math.random() * 16, jest: false, chod: a.clip, stoi: a.calm }; a.calm = dzwoni ? 'call' : 'phone'; if (dzwoni) a.zm = { c: TELEFON, k: 0, koniec: () => { a.clip = TELEFON; } }; else a.niesie = 'walkPhone'; return;
  }
  const koniec = (Q.t -= dt) < 0 && !a.talk && a.gait < 0.9; if (koniec && a.calm !== Q.stoi) a.calm = Q.stoi;
  if (Q.dzwoni) { if (!Q.wraca) { if (a.clip === TELEFON || a.zm?.k > 0.35) pokaz(true); if (koniec && !a.zm && !a.gra) { Q.wraca = true; a.zm = { c: Q.chod, k: 0, koniec: () => { a.clip = Q.chod; } }; } } else if (!a.zm) { pokaz(false); a.tel = null; a.telAt = now + 50 + Math.random() * 90; } else if (a.zm.k > 0.65) pokaz(false); return; }
  Q.k = clamp(Q.k + (koniec ? -dt : dt) / 0.9); if (Q.k > 0.25) pokaz(true); else if (koniec && Q.k < 0.2) pokaz(false); if (koniec && Q.k <= 0) { a.tel = null; a.niesie = null; a.gest.stale = a.gest.w = 0; a.telAt = now + 50 + Math.random() * 90; }
}
