// Zasady partii Warszawomony i bot. Bez DOM, więc te same zasady sprawdzają partie bot kontra bot (scripts/karty-test.mjs), a bot liczy w tle (bot.js).
// Karty, klasy i talie leżą w dane.js. Pole e to lista działań karty, opis pól niżej, przy G.efekt. Gracz ma numer 0, rywal 1.
import { KARTY, TALIE } from './dane.js';
import { ZASADY } from './kolekcja.js';
export const PORY = ['Dzień', 'Złota godzina', 'Noc'];
export const USTAW = { rozdanie: ZASADY.rozdanie, premia: 2, zakryta: 3 }; // premia za zagranie w swojej porze i numer karty, która w każdej rundzie leży zakryta
const los = (n) => Math.floor(Math.random() * n);
const tasuj = (a) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = los(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
export const kopia = (x) => JSON.parse(JSON.stringify(x));
let ID = 1;
const kartaGry = (k) => ({ k, id: ID++, add: 0 });
const nic = () => {};
// działania stałe liczą się w G.sila, dopóki karta leży: aura (dla innych), korek (cel ma siłę 0), licz (dla siebie za inne karty), stale (dla siebie o danej porze)
const STALE = {};
for (const k in KARTY) for (const e of KARTY[k].e || []) if (['aura', 'licz', 'stale', 'korek'].includes(e.co)) (STALE[k] ??= []).push(e);

// Statysta gra cudzą rolę: `jako` to karta, której działania powtarza.
const dziala = (c) => STALE[c.jako ?? c.k], robota = (c) => KARTY[c.jako ?? c.k].e || [];

export const G = {
  // Rozdanie za punkty: potasowane karty po kolei, każda, która jeszcze się mieści. Tania talia dostaje więc dużo kart, a droga mało.
  rozdaj(l) { let zostalo = USTAW.rozdanie; const reka = [], talia = []; for (const k of tasuj(l)) if (KARTY[k].c <= zostalo) { zostalo -= KARTY[k].c; reka.push(kartaGry(k)); } else talia.push(kartaGry(k)); return [reka, talia]; },
  nowa(moja, jego) { // nazwa z TALIE albo lista kart; bez podania losowa talia startowa, zawsze dwie różne
    const n = tasuj(Object.keys(TALIE)); moja ??= n.find((k) => k !== jego); jego ??= n.find((k) => k !== moja);
    const s = { r: 0, reka: [], talia: [], jaka: [moja, jego], stoly: [], pas: [false, false], tura: los(2), koniec: false, widok: 0, pkt: [0, 0] };
    for (const g of [0, 1]) { const l = TALIE[s.jaka[g]]?.k ?? s.jaka[g], [r, t] = G.rozdaj(l); s.reka[g] = r; s.talia[g] = t; }
    s.stoly.push(G.stol(s.tura)); return s;
  },
  stol: (zacz) => ({ rz: [[], []], ile: [0, 0], zacz, wyn: null }),
  premia: (k, r) => (KARTY[k].p.includes(r) ? USTAW.premia : 0),
  // siła = baza + zmiany + pora dnia + działania stałe odkrytych kart na tym stole. Karta c może jeszcze być w ręce.
  sila(s, r, c, g) {
    const K = KARTY[c.k], t = s.stoly[r]; let v = K.s + c.add - (K.spada || 0) * (c.wiek || 0) + (c.bezPory ? 0 : G.premia(c.k, r)); g ??= t.rz[0].includes(c) ? 0 : 1;
    if (dziala(c) && !c.drugi) for (const e of dziala(c)) {
      if (e.pora != null && e.pora !== r) continue; if (e.co === 'stale') v += e.n; if (e.co !== 'licz') continue;
      let ile = 0; for (const h of [0, 1]) for (const d of t.rz[h]) if (d !== c && G.pasuje(e, d, g === h)) ile++; v += Math.min(e.max ?? 99, ile * e.n);
    }
    for (const h of [0, 1]) for (const d of t.rz[h]) if (d !== c && !d.zak && dziala(d)) for (const e of dziala(d)) if (e.co === 'aura' && (e.pora == null || e.pora === r) && !(e.n < 0 && K.odporna) && G.pasuje(e, c, g === h, true)) v += e.n;
    return G.wKorku(s, r, c, g) ? 0 : Math.max(0, v);
  },
  // korek: dopóki po drugiej stronie leży taka karta, siła tej wynosi 0 (kart odpornych to nie rusza)
  wKorku(s, r, c, g) { if (KARTY[c.k].odporna) return false; const t = s.stoly[r]; return [0, 1].some((h) => t.rz[h].some((d) => d !== c && !d.zak && !d.drugi && dziala(d)?.some((e) => e.co === 'korek' && G.pasuje(e, c, g === h, true)))); },
  // czy karta c pasuje do celu e; swoja = czy leży po stronie karty, która działa; sam = pytamy o samą kartę, choćby zakrytą
  pasuje(e, c, swoja, sam) {
    if (e.zakryta ? !(c.zak || c.byla) : c.zak && !sam) return false;
    const kto = e.kto || 'moje'; if (kto === 'moje' && !swoja) return false; if (kto === 'jego' && swoja) return false;
    if (e.klasa && ![].concat(e.klasa).includes(KARTY[c.k].t)) return false; if (e.karta && ![].concat(e.karta).includes(c.k)) return false; return e.bez !== c.k;
  },
  suma: (s, r, g) => s.stoly[r].rz[g].reduce((a, c) => a + (c.zak ? 0 : G.sila(s, r, c, g)), 0), // tylko odkryte
  nastZakryta: (s, g) => s.stoly[s.r].ile[g] === USTAW.zakryta - 1,
  // pytaj: przy działaniu `para` silnik zatrzymuje się na wyborze gracza (s.para), a kończy ruch dopiero G.wybierz
  zagraj(s, g, id, krok = nic, pytaj = false) {
    const i = s.reka[g].findIndex((c) => c.id === id); if (i < 0) return s;
    const [c] = s.reka[g].splice(i, 1), t = s.stoly[s.r]; t.ile[g]++; t.rz[g].push(c);
    if (t.ile[g] === USTAW.zakryta) { c.zak = true; krok(g ? 'Rywal kładzie zakrytą kartę.' : `Kładziesz zakrytą kartę: ${KARTY[c.k].n}. Rywal jej nie widzi.`); }
    else { krok(`${g ? 'Rywal' : 'Ty'}: ${KARTY[c.k].n}.`); G.efekt(s, s.r, g, c, krok, pytaj); }
    return s.para ? s : G.poRuchu(s, g, krok);
  },
  poRuchu(s, g, krok) {
    if (!s.reka[g].length) s.pas[g] = true;
    if (!s.pas[1 - g]) s.tura = 1 - g;
    return G.dalej(s, krok);
  },
  // Tinderówa: karta nr `i` z s.para idzie na rękę tego, kto zagrał, druga do ręki przeciwnika.
  para(s, i, krok) {
    const { g, kto, dwie } = s.para, bierze = dwie[i], oddaje = dwie[1 - i]; s.para = null; s.reka[g].push(bierze); if (oddaje) s.reka[1 - g].push(oddaje);
    const ja = KARTY[kto].n; if (!oddaje) return krok(g ? `${ja}: rywal dobiera ostatnią kartę.` : `${ja}: dobierasz ostatnią kartę: ${KARTY[bierze.k].n}.`);
    krok(g ? `${ja}: rywal jedną kartę bierze, a Ty dostajesz drugą: ${KARTY[oddaje.k].n}.` : `${ja}: bierzesz kartę ${KARTY[bierze.k].n}, a ${KARTY[oddaje.k].n} trafia do rywala.`);
  },
  wybierz(s, i, krok = nic) { const { g } = s.para; G.para(s, i, krok); return G.poRuchu(s, g, krok); },
  // Bot bierze kartę, która u niego da więcej, licząc też, co druga zrobi u przeciwnika.
  ktora(s, g, [a, b]) { return b && G.naOko(s, g, b) - G.naOko(s, 1 - g, a) > G.naOko(s, g, a) - G.naOko(s, 1 - g, b) ? 1 : 0; },
  pasuj(s, g, krok = nic) { s.pas[g] = true; krok(g ? 'Rywal pasuje.' : 'Pasujesz.'); if (!s.pas[1 - g]) s.tura = 1 - g; return G.dalej(s, krok); },
  /* Działanie karty. e = { co, n, kto: moje|jego|oba, klasa, karta, bez, ile: najs|najsl|ost (bez pola: wszystkie), gdy }
     raz, w chwili zagrania: dodaj, zabierz, wyrzuc, ustaw (siła równa n), sklej (cel traci premię za porę), dobierz, dostaw, podejrzyj, sam, para (dwie karty z talii: jedna dla Ciebie, druga dla rywala)
     cały czas, dopóki karta leży: aura, licz (z polem max), stale; powtorz: karta bierze działania ostatniego Twojego Typa (pole jako); z polem pora tylko w tej rundzie
     gdy: pas (rywal spasował), przegrywa, pora (numer), jest / brak (cel, który musi albo nie może leżeć na stole)
     lub: { jest, n } zmienia liczbę, gdy leży dana karta */
  cele(s, r, g, c, e) {
    const t = s.stoly[r], wrogo = e.co === 'wyrzuc' || e.co === 'zabierz' || e.co === 'ustaw' || e.co === 'sklej' || e.co === 'korek' || e.n < 0;
    const l = [g, 1 - g].flatMap((h) => t.rz[h].filter((d) => d !== c && G.pasuje(e, d, h === g) && !(wrogo && KARTY[d.k].odporna) && !(e.co === 'wyrzuc' && KARTY[d.k].siedzi) && !(e.zPora && (d.bezPory || !G.premia(d.k, r)))).map((d) => [h, d]));
    if (!e.ile || l.length < 2) return l; if (e.ile === 'ost') return [l.at(-1)];
    const v = l.map(([h, d]) => G.sila(s, r, d, h)); return [l[v.indexOf(e.ile === 'najs' ? Math.max(...v) : Math.min(...v))]];
  },
  spelnia(s, r, g, c, w) {
    if (!w) return true; if (w.pas && (s.final || !s.pas[1 - g])) return false; if (w.pora != null && w.pora !== r) return false;
    if (w.przegrywa) { const t = s.stoly[r].rz[g].includes(c); if (G.suma(s, r, g) - (t ? G.sila(s, r, c, g) : 0) >= G.suma(s, r, 1 - g)) return false; }
    if (w.jest && !G.cele(s, r, g, c, w.jest).length) return false; return !(w.brak && G.cele(s, r, g, c, w.brak).length);
  },
  ileN: (s, r, g, c, e) => (e.lub && G.cele(s, r, g, c, e.lub.jest).length ? e.lub.n : e.n),
  dobierana: (s, g, e) => (e.klasa ? s.talia[g].findIndex((d) => [].concat(e.klasa).includes(KARTY[d.k].t)) : s.talia[g].length - 1),
  // Czyją rolę bierze Statysta: ostatni odkryty Typ po jego stronie, najpierw w tej rundzie, potem we wcześniejszych.
  rola(s, r, g, c) { for (let q = r; q >= 0; q--) { const l = s.stoly[q].rz[g], i = l.indexOf(c), d = (i < 0 ? l : l.slice(0, i)).filter((x) => KARTY[x.k].t === 'T' && !x.zak && !x.drugi && x.k !== c.k).at(-1); if (d) return d; } return null; },
  efekt(s, r, g, c, krok, pytaj) {
    if (c.drugi) return; const t = s.stoly[r], N = (d) => KARTY[d.k].n, ja = N(c), lista = (l) => l.map(([, d]) => N(d)).join(', '), zn = (n) => (n > 0 ? '+' : '−') + Math.abs(n);
    if (!c.jako && robota(c).some((e) => e.co === 'powtorz')) { const d = G.rola(s, r, g, c); if (!d) { krok(`${ja}: nie ma kogo zagrać.`); return; } c.jako = d.k; krok(`${ja} gra rolę: ${N(d)}.`); }
    for (const e of robota(c)) {
      if (e.co === 'stale' || (e.pora != null && e.pora !== r)) continue;
      if (e.co === 'aura') { const l = G.cele(s, r, g, c, e); if (l.length && !e.zakryta) krok(`${ja}: ${zn(e.n)} dla ${l.length > 3 ? `${l.length} kart` : `kart: ${lista(l)}`}.`); continue; }
      if (e.co === 'korek') { const l = G.cele(s, r, g, c, e); if (l.length) krok(`${ja} blokuje ulicę. W korku: ${lista(l)}.`); continue; }
      if (e.co === 'licz') { const x = Math.min(e.max ?? 99, G.cele(s, r, g, c, e).length * e.n); if (x) krok(`${ja}: ${zn(x)}.`); continue; }
      if (!G.spelnia(s, r, g, c, e.gdy)) continue; const n = G.ileN(s, r, g, c, e);
      if (e.co === 'dobierz') { if (s.final) continue; let ile = 0; while (ile < (n || 1)) { const j = G.dobierana(s, g, e); if (j < 0) break; s.reka[g].push(s.talia[g].splice(j, 1)[0]); ile++; } if (ile) krok(`${ja}: ${g ? 'rywal dobiera' : 'dobierasz'} ${ile === 1 ? 'kartę' : 'dwie karty'}${!g && ile === 1 ? `: ${N(s.reka[0].at(-1))}` : ''}.`); continue; }
      if (e.co === 'para') { if (s.final || !s.talia[g].length) continue; const dwie = s.talia[g].splice(-2); s.para = { g, kto: c.k, dwie }; if (!pytaj || dwie.length < 2) G.para(s, G.ktora(s, g, dwie), krok); continue; }
      if (e.co === 'dostaw') { t.rz[e.kto === 'jego' ? 1 - g : g].push({ ...kartaGry(e.karta), drugi: true }); krok(`${ja}: obok siada kolejny.`); continue; }
      if (e.co === 'sam') { c.add += n; krok(`${ja}: ${zn(n)}.`); continue; }
      if (e.co === 'podejrzyj') { if (s.final) continue; const d = s.stoly.flatMap((q) => q.rz[1 - g]).filter((x) => x.zak && !x.wid).at(-1); if (d) { d.wid = true; krok(g ? `${ja} podejrzał Twoją zakrytą kartę: ${N(d)}.` : `${ja} podgląda zakrytą kartę rywala: ${N(d)}.`); } continue; }
      const l = G.cele(s, r, g, c, e); if (!l.length) continue;
      if (e.co === 'dodaj') { l.forEach(([, d]) => { d.add += n; }); krok(`${ja}: ${lista(l)} ${zn(n)}.`); }
      if (e.co === 'zabierz') { l.forEach(([, d]) => { d.add -= n; c.add += n; }); krok(`${ja} zabiera ${n} siły. Traci: ${lista(l)}.`); }
      if (e.co === 'ustaw') { l.forEach(([h, d]) => { d.add += n - G.sila(s, r, d, h); }); krok(`${ja}: ${lista(l)} ma teraz siłę ${n}.`); }
      if (e.co === 'sklej') { l.forEach(([, d]) => { d.bezPory = true; }); krok(`${ja}: ${lista(l)} traci premię za porę.`); }
      if (e.co === 'wyrzuc') { l.forEach(([h, d]) => t.rz[h].splice(t.rz[h].indexOf(d), 1)); krok(`${ja} usuwa ze stołu: ${lista(l)}.`); }
    }
  },
  dalej(s, krok) {
    if (!s.pas[0] || !s.pas[1]) return s;
    const t = s.stoly[s.r];
    if (s.r < 2) {
      const z = t.rz.some((l) => l.some((c) => c.zak));
      krok(`${PORY[s.r]}: na razie ${G.suma(s, s.r, 0)} do ${G.suma(s, s.r, 1)}${z ? ', ale nie wszystko widać' : ''}.`);
      const n = G.stol(1 - t.zacz); n.rz = t.rz.map((l) => l.filter((c) => KARTY[c.k].zostaje && !c.zak && (!c.byl || KARTY[c.k].zostaje === 'gra') && !c.drugi).map((c) => ({ ...c, byl: true, wiek: (c.wiek || 0) + 1 })));
      for (const g of [0, 1]) for (const c of t.rz[g]) if (KARTY[c.k].wraca && !c.zak && !c.drugi) { s.reka[g].push(kartaGry(c.k)); krok(`${KARTY[c.k].n} wraca ${g ? 'na rękę rywala' : 'Ci na rękę'}.`); }
      s.stoly.push(n); s.r++; s.widok = s.r; s.pas = [!s.reka[0].length, !s.reka[1].length]; s.tura = n.zacz; if (s.pas[s.tura]) s.tura = 1 - s.tura;
      krok(`${s.r === 1 ? 'Druga runda: złota godzina.' : 'Trzecia runda: noc.'}${n.rz.flat().length ? ` Na stole zostaje: ${n.rz.flat().map((c) => KARTY[c.k].n).join(', ')}.` : ''}`);
      return G.dalej(s, krok);
    }
    // finał: zakryte karty odkrywają się runda po rundzie; zaczynający rundę odkrywa drugi
    s.final = true; s.tym = [0, 0]; s.stoly.forEach((q, r) => { const a = G.suma(s, r, 0), b = G.suma(s, r, 1); s.tym[a > b ? 0 : b > a ? 1 : q.zacz]++; });
    for (let r = 0; r < 3; r++) {
      const q = s.stoly[r]; s.widok = r; krok(`Odkrywamy karty: ${PORY[r].toLowerCase()}.`);
      for (const g of [1 - q.zacz, q.zacz]) for (const c of q.rz[g].filter((x) => x.zak)) { c.zak = false; c.byla = true; krok(`${g ? 'Rywal ukrywał' : 'Twoja zakryta karta'}: ${KARTY[c.k].n}.`); G.efekt(s, r, g, c, krok); }
      const a = G.suma(s, r, 0), b = G.suma(s, r, 1), sy = (g) => q.rz[g].some((c) => KARTY[c.k].remis);
      q.wyn = a > b ? 0 : b > a ? 1 : sy(0) !== sy(1) ? +sy(1) : q.zacz; s.pkt[q.wyn]++;
      krok(`${PORY[r]}: ${a} do ${b}. ${a === b ? (sy(0) !== sy(1) ? `Remis, decyduje ${KARTY[q.rz[+sy(1)].find((c) => KARTY[c.k].remis).k].n}. ` : 'Remis wygrywa ten, kto zaczynał. ') : ''}${q.wyn ? 'Rundę bierze rywal.' : 'Runda dla Ciebie.'}`);
    }
    s.koniec = true; s.wynik = +(s.pkt[1] > s.pkt[0]); return s;
  },

  /* ---- bot: losuje to, czego nie widzi, i rozgrywa resztę partii na próbę ---- */
  zgadnij(s, g) { // kopia stanu, w której ręka, talia i zakryte karty przeciwnika są wylosowane; bot nie zna jego talii, tylko karty, które widział
    const t = kopia(s), R = 1 - g, widac = new Set(); t.stoly.forEach((q) => q.rz[R].forEach((c) => { if ((!c.zak || c.wid) && !c.drugi) widac.add(c.k); }));
    const mozliwe = Object.values(TALIE).filter((x) => [...widac].every((k) => x.k.includes(k))), T = mozliwe.length ? mozliwe[los(mozliwe.length)].k : Object.keys(KARTY);
    const pula = tasuj(T.filter((k) => !widac.has(k))), wez = () => pula.pop() || 'tram';
    t.stoly.forEach((q) => q.rz[R].forEach((c) => { if (c.zak && !c.wid) c.k = wez(); })); t.reka[R] = t.reka[R].map((c) => ({ ...c, k: wez() })); t.talia[R] = pula.slice(0, s.talia[R].length).map(kartaGry); t.talia[g] = tasuj(t.talia[g]);
    return t;
  },
  naOko(s, g, c) { // przybliżona wartość zagrania
    const r = s.r, zak = G.nastZakryta(s, g), t = s.stoly[r]; if (robota(c).some((e) => e.co === 'powtorz')) { const d = G.rola(s, r, g, c); if (d) c = { ...c, jako: d.k }; } let v = G.sila(s, r, c, g);
    for (const h of [0, 1]) for (const d of t.rz[h]) if (!d.zak && !d.drugi && dziala(d)) for (const e of dziala(d)) if (e.co === 'licz' && G.pasuje(e, c, g === h)) v += h === g ? e.n : -e.n;
    for (const e of robota(c)) {
      if (e.co === 'licz' || e.co === 'stale' || (e.pora != null && e.pora !== r) || !G.spelnia(s, r, g, c, e.gdy)) continue; const n = G.ileN(s, r, g, c, e);
      if (e.co === 'dobierz') { if (!zak && G.dobierana(s, g, e) >= 0) v += 3.5 * (n || 1); continue; } if (e.co === 'podejrzyj') { if (!zak && t.rz[1 - g].some((d) => d.zak && !d.wid)) v += 1.5; continue; }
      if (e.co === 'para') { if (!zak && s.talia[g].length) v += s.talia[g].length < 2 ? 3.5 : r === 2 && s.pas[1 - g] ? 4 : 1.5; continue; }
      if (e.co === 'dostaw') { v += KARTY[e.karta].s + G.premia(e.karta, r); continue; } if (e.co === 'sam') { v += n; continue; }
      for (const [h, d] of G.cele(s, r, g, c, e)) { const z = h === g ? 1 : -1; v += e.co === 'wyrzuc' || e.co === 'korek' ? -z * G.sila(s, r, d, h) : e.co === 'ustaw' ? -z * (G.sila(s, r, d, h) - n) : e.co === 'sklej' ? USTAW.premia : e.co === 'zabierz' ? 2 * n : z * n; }
    }
    if (KARTY[c.k].wraca && !zak && r < 2) v += 3; if (KARTY[c.k].zostaje && !zak && r < 2) v += KARTY[c.k].zostaje === 'gra' ? 5 * (2 - r) : 3;
    return v;
  },
  szacuj(s, g) { const q = s.stoly[s.r], z = (h) => q.rz[h].reduce((a, c) => a + (c.zak ? (h === g ? G.sila(s, s.r, c, h) + 1 : c.wid ? G.sila(s, s.r, c, h) : 6.5) : G.sila(s, s.r, c, h)), 0); return z(g) - z(1 - g); },
  szybki(s, g) { // prosta gra do prób
    const H = s.reka[g], m = G.szacuj(s, g), zost = 2 - s.r;
    if (s.pas[1 - g]) { if (m > 1) return null; const l = H.map((c) => [G.naOko(s, g, c), c]).filter(([v]) => v > -m + 1).sort((a, b) => a[0] - b[0]); if (l.length) return l[0][1].id; if (zost && (H.length <= 3 * zost || Math.random() < .5)) return null; }
    else if (zost) { if (H.length <= 3 * zost && Math.random() < .55 + m * .04) return null; if (m > 9 && Math.random() < .6) return null; if (m < -11 && Math.random() < .6) return null; }
    const a = H[los(H.length)], b = H[los(H.length)], w = (c) => G.naOko(s, g, c) + G.premia(c.k, s.r) * 1.5 - (KARTY[c.k].p.some((p) => p > s.r) && !G.premia(c.k, s.r) ? 3 : 0); return (w(a) >= w(b) ? a : b).id;
  },
  bot(s, g, prob = 40) { // id karty albo null (pas)
    const ruchy = [null, ...s.reka[g].map((c) => c.id)], pkt = ruchy.map(() => 0);
    for (let n = 0; n < prob; n++) {
      const baza = JSON.stringify(G.zgadnij(s, g));
      ruchy.forEach((id, i) => { const t = JSON.parse(baza); id == null ? G.pasuj(t, g) : G.zagraj(t, g, id); let k = 0; while (!t.koniec && k++ < 60) { const h = t.tura, r = G.szybki(t, h); r == null ? G.pasuj(t, h) : G.zagraj(t, h, r); } const roz = [0, 1, 2].reduce((a, r) => a + Math.tanh((G.suma(t, r, g) - G.suma(t, r, 1 - g)) / 12), 0); pkt[i] += (t.wynik === g ? 1 : 0) + .04 * roz; });
    }
    let naj = 0; pkt.forEach((p, i) => { if (p > pkt[naj]) naj = i; }); return ruchy[naj];
  },
};
// Ruch rywala na poziomie 1–3: ile partii rozgrywa na próbę przed ruchem (`prob`) i jak często kładzie kartę bez namysłu (`myli`).
// Zmierzone partiami przeciw prostej grze G.szybki: wygrywa ona z poziomem 1 w ok. 60% partii, z 2 w ok. 46%, z 3 w ok. 16%.
export const POZIOMY = { 1: { prob: 0, myli: 0.3 }, 2: { prob: 2, myli: 0 }, 3: { prob: 8, myli: 0 } };
export function ruchRywala(s, poziom) { const { prob, myli } = POZIOMY[poziom] ?? POZIOMY[2], R = s.reka[1]; if (Math.random() < myli && R.length) return R[los(R.length)].id; return prob ? G.bot(s, 1, prob) : G.szybki(s, 1); }
