// Ręce i głowa idących: rzeczy niesione w dłoniach i gesty z nagrań nakładane na dowolny chód (warstwa iUp, GORA w human.js).
// Nogi i tułów zawsze pochodzą z chodu, więc gest nie zmienia kroku. Sam rachunek, bez rysowania.
import { CLIPS } from './human.js';
import { jest } from './nagrania.js';
import { SLOT } from './body.js';

const G = 1, L = 2, R = 4, S = 8, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), ease = (k) => k * k * (3 - 2 * k); // głowa, lewa, prawa; × S = trzymane stale
const wiersz = (id, f) => { const c = CLIPS[id]; if (c.cykle > 1) f /= c.cykle; return c.row + 0.5 + (f - Math.floor(f)) * c.n; };
export const ZASIEG = 48; // dalej gestów nie widać; rzeczy w dłoniach trzyma się z każdej odległości

// Co osoba niesie → ruch ręki. `faza`: ręka z chodu z clips.js, w tym samym momencie kroku; bez niej klip leci swoim tempem. `sam` = ruch zastępczy, zanim dojdą nagrania.
export const NIESIE = {
  walkPhone: { c: 'aText', lustro: true, stale: G | R, wzrok: true }, walkCall: { c: 'call', stale: G | R, gest: L }, walkCup: { c: 'aDrink', lustro: true, stale: R },
  walkBag: { c: 'walkBag', faza: true, stale: R }, walkSack: { c: 'walkSack', faza: true, stale: L },
  straps: { c: 'straps', faza: true, stale: L | R }, tourist: { c: 'tourist', faza: true, stale: R }, pocketOne: { c: 'pocketOne', faza: true, stale: L },
};
const SAM = { aText: ['walkPhone', true], aDrink: ['walkCup', true] };

// Gesty: część nagrania [od, do], które ręce (gdy jedna, gest można odbić na drugą), waga, kto. Czas to czas nagrania.
export const GESTY = [
  { c: 'aNeck', od: 0.36, do: 0.74, m: R, waga: 1 }, { c: 'rYawnM', od: 0.2, do: 0.96, m: G | R, waga: 0.5, kto: (a) => !a.woman }, { c: 'rYawnW', od: 0.15, do: 0.88, m: G | R, waga: 0.5, kto: (a) => a.woman },
  { c: 'rLook', od: 0, do: 1, m: G, waga: 1.6 }, { c: 'aLook1', od: 0, do: 1, m: G, waga: 1.2 }, { c: 'aLook2', od: 0, do: 0.7, m: G, waga: 1 },
  { c: 'nPalm', od: 0, do: 1, m: G | L | R, waga: 0.8 }, { c: 'nComb', od: 0, do: 1, m: L | R, waga: 0.5, kto: (a) => a.woman }, { c: 'nStretch2', od: 0, do: 1, m: L | R, waga: 0.25 },
  { c: 'pBagC', od: 0.1, do: 0.8, m: G | L | R, waga: 2.2, kto: (a) => a.who?.slots.has(SLOT.cross) },
  { c: 'nWave2', od: 0.08, do: 0.8, m: L, waga: 0.3 },
];
// Mowa w marszu: odcinki, w których ręka naprawdę pracuje.
export const MOWA = [['aTalk1', 0.5, 0.8, L], ['aTalk2', 0, 0.2, L], ['aTalk2', 0.27, 0.43, L], ['aTalk2', 0.62, 0.87, L], ['aTalk3', 0.08, 0.25, R], ['aTalk3', 0.26, 0.54, L], ['aTalk4', 0.29, 0.59, R], ['aTalk5', 0.57, 0.85, R], ['aTalk6', 0.2, 0.44, R], ['aLaugh', 0.13, 0.54, R], ['nShrug', 0, 1, L | R], ['nPalm', 0, 1, L | R]].map(([c, od, k, m]) => ({ c, od, do: k, m }));
const los = (l) => { let q = Math.random() * l.reduce((s, g) => s + (g.waga ?? 1), 0); for (const g of l) if ((q -= g.waga ?? 1) < 0) return g; return l[0]; };

// Wolne ręce idącego: bez tej, która coś trzyma, prowadzi psa, wózek lub walizkę albo jest podana drugiej osobie.
const ZAJETE = { nSad2: 0, sPocket: L | R, sBack: L | R, sFold: L | R, pCane: R, pLapW: L | R, pSelfW: R, pBagsW: L | R, push: L | R, leash: R, trolley: R, hands: R, handsL: L, kid: L | R, walkTalk: R };
export function wolne(a) {
  const k = a.who?.slots; let m = L | R; m &= ~(ZAJETE[a.clip] ?? 0); if (a.niesie) m &= ~NIESIE[a.niesie].stale; if (a.grip & 8) m &= ~R; if (a.grip & 4) m = 0;
  if (k) { if (k.has(SLOT.vegL) || k.has(SLOT.sack)) m &= ~L; if (k.has(SLOT.vegR) || k.has(SLOT.keys) || k.has(SLOT.tote) || k.has(SLOT.phone) || k.has(SLOT.cup) || k.has(SLOT.ice) || k.has(SLOT.glass) || k.has(SLOT.latte) || k.has(SLOT.mat) || k.has(SLOT.ballbag)) m &= ~R; } return m;
}
const odbij = (m) => (m & G) | (m & L ? R : 0) | (m & R ? L : 0);
// Gest pasuje, gdy potrzebne ręce są wolne; jednoręczny można odbić na wolną stronę.
function dobierz(a, lista) {
  const w = wolne(a) | (NIESIE[a.niesie]?.wzrok ? 0 : G), l = lista.filter((g) => jest(g.c) && g.c !== a.ostatni && (!g.kto || g.kto(a)) && ((g.m & w) === g.m || (odbij(g.m) & w) === odbij(g.m))); if (!l.length) return null;
  const g = los(l), sam = (g.m & (L | R)) !== (L | R) && (g.m & (L | R)), prosto = (g.m & w) === g.m, lustro = !prosto || (!!sam && (odbij(g.m) & w) === odbij(g.m) && Math.random() < 0.5); a.ostatni = g.c; return { g, lustro, maska: lustro ? odbij(g.m) : g.m };
}

// Raz na klatkę dla każdego idącego. `d` = odległość od gracza, `ruch` = może teraz gestykulować, `mowi` = właśnie mówi do osoby obok, `now` = zegar.
export function gestykuluj(a, dt, now, d, { ruch = true, mowi = false, para = false } = {}) {
  const N = NIESIE[a.niesie], T = (a.gest ??= { row: 0, w: 0, maska: 0, lustro: false, stale: 0 }), chod = a.sit || a.inside ? 0 : clamp(2 - a.gait);
  if (N) { // rzecz w dłoni: ta ręka nie macha w rytm kroku
    let c = N.c, faza = N.faza, lustro = !!N.lustro; if (SAM[c] && !jest(c)) { [c, faza] = SAM[c]; lustro = false; }
    T.lustro = lustro; T.stale = chod * (a.zm ? ease(clamp(a.zm.k)) : 1) * (a.tel ? ease(clamp(a.tel.k)) : 1); T.maska = N.stale * S | (N.gest ?? 0);
    if (faza) T.row = wiersz(c, a.f); else if (c === 'aDrink') { // trzyma kubek przed sobą, a co kilkanaście sekund pije
      a.lyk ??= now + 3 + Math.random() * 14; const u = now - a.lyk; if (u > 3.2) a.lyk = now + 9 + Math.random() * 20; a.pije = u > 0;
      const cel = u > 0 ? 0.8 : 0.46 + 0.09 * Math.sin(now * 0.4 + a.shift * 9), v = (dt * 1.2) / CLIPS.aDrink.dur; a.kubek ??= cel; a.kubek += clamp(cel - a.kubek, -v, v); T.row = wiersz('aDrink', a.kubek);
    } else T.row = wiersz(c, now / CLIPS[c].dur + a.shift);
    if (N.gest) { a.mowa ??= { on: true, t: 0 }; const M = a.mowa; if ((M.t -= dt) < 0) { M.on = !M.on; M.t = (M.on ? 4 : 2) + Math.random() * 5; } T.w = clamp(T.w + (M.on && (wolne(a) & N.gest) === N.gest && ruch ? dt : -dt) * 2) * chod; } else T.w = 0;
    return;
  }
  T.stale = 0; const P = a.gra; if (P) { // gest w toku
    P.t += dt; const K = P.D, konczy = !ruch || a.gait > 1.05 || P.stop; if (konczy) { P.stop = true; } T.w = clamp(P.stop ? T.w - dt * 3 : Math.min(P.t / P.na, (K - P.t) / P.na)); T.row = wiersz(P.g.c, P.g.od + (Math.min(P.t, K) / K) * (P.g.do - P.g.od) * 0.999); if (P.t >= K || (P.stop && T.w <= 0)) { a.gra = null; T.w = 0; a.gestAt = now + (P.mowa ? 0.3 + Math.random() * 1.6 : 7 + Math.random() * 16); } return;
  }
  if (!ruch || d > ZASIEG || a.gait > 0.95 || a.zm) { T.w = 0; return; } a.gestAt ??= now + Math.random() * 16; if (mowi && !a.mowil) a.gestAt = Math.min(a.gestAt, now + 0.2); a.mowil = mowi; if (now < a.gestAt || (para && !mowi && Math.random() < 0.6 * dt)) return;
  const q = dobierz(a, mowi ? MOWA : GESTY); if (!q) { a.gestAt = now + 6; return; } const D = CLIPS[q.g.c].dur * (q.g.do - q.g.od); a.gra = { g: q.g, t: 0, D, na: Math.min(0.55, D * 0.3), mowa: mowi }; T.maska = q.maska; T.lustro = q.lustro; T.w = 0; T.row = wiersz(q.g.c, q.g.od);
}
// Para w marszu rozmawia także bez dźwięku: raz mówi jedno, raz drugie, z przerwami. Zwraca, kto mówi (0, 1) albo −1.
export function kolej(P, dt, glos) { if (glos >= 0) { P.kto = glos; P.t = 1; return glos; } if ((P.t -= dt) < 0) { const u = Math.random(); if (P.kto >= 0 && u < 0.35) { P.kto = -1; P.t = 1 + Math.random() * 5; } else { P.kto = P.kto === 0 ? 1 : P.kto === 1 ? 0 : u < 0.67 ? 0 : 1; P.t = 2.5 + Math.random() * 5; } } return P.kto; }
// Telefon wyjęty z kieszeni: kto nic nie niesie, co jakiś czas idąc coś sprawdza albo do kogoś dzwoni. `daj(tak)` pokazuje i chowa telefon w dłoni.
export function telefon(a, dt, now, d, idzie, daj) {
  const Q = a.tel; if (!Q) { if (now < (a.telAt ??= now + Math.random() * 110) || !idzie || d > 80 || d < 4 || a.niesie || a.gra || a.zm || a.talk || a.gait > 0.9) return; a.telAt = now + 50 + Math.random() * 90; if (!(wolne(a) & R) || !jest('aText') || (a.who?.age ?? 0.4) > 0.8 && Math.random() < 0.7) return;
    const dzwoni = Math.random() < 0.35; a.tel = { k: 0, t: dzwoni ? 25 + Math.random() * 35 : 9 + Math.random() * 16, jest: false }; a.niesie = dzwoni ? 'walkCall' : 'walkPhone'; return; }
  const koniec = (Q.t -= dt) < 0 && !a.talk; Q.k += (koniec || a.gait > 1.2 ? -dt : dt) / 0.9; if (Q.k > 1) Q.k = 1; if (!Q.jest && Q.k > 0.25) { Q.jest = true; daj(true); } else if (Q.jest && Q.k < 0.2) { Q.jest = false; daj(false); }
  if (Q.k <= 0) { if (Q.jest) daj(false); a.tel = null; a.niesie = null; a.gest.stale = a.gest.w = 0; a.telAt = now + 50 + Math.random() * 90; }
}
