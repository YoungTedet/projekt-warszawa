// Reżyseria randki: co kto robi przy której kwestii i przy którym wyborze. Tekstów tu nie ma (drzewko.js); słowa we wzorcach tylko wskazują kwestię, a test pilnuje, żeby każdy wzorzec na coś trafiał.
// S to randka.js: S.P Łucja, S.G Gracjan, S.K kelner, S.B Magda, S.ja Oskar, S.stol rekwizyty. Funkcja może być generatorem; wtedy rozmowa czeka, aż się skończy.
import { DRZWI, ON, ONA, PRZED, TRASY } from './miejsce.js';
import { GRACJAN, STOI } from './pozy.js';

const zPara = [...TRASY.kelnerPara].reverse(), zOskar = [...TRASY.kelnerOskar].reverse(), KU_PARZE = -1.0, KU_OSKAROWI = -1.15;
const wraca = (S, l) => { const K = S.K; K.wzrok = null; K.idz(l.slice(1), { v: 1.5, potem: () => { K.grupa.visible = false; } }); };
const przychodzi = (S, l, przodem, o = {}) => { const K = S.K; K.stan(DRZWI[0], DRZWI[1], 1.4); K.grupa.visible = true; K.wzrok = null; K.idz(l.slice(1), { v: 1.55, przodem, ...o }); };
const kelnerDoPary = (S, o) => przychodzi(S, TRASY.kelnerPara, KU_PARZE, o), kelnerDoOskara = (S, o) => przychodzi(S, TRASY.kelnerOskar, KU_OSKAROWI, o);
const siada = (S) => { if (S.G.siedzi) return; S.G.usiadz(ON, GRACJAN.siedzi); };
function* kawy(S) { const D = S.stol; for (const k of ['P', 'G']) { D.daj(`kubek${k}`, k === 'P' ? 'taca' : 'taca2'); } kelnerDoPary(S, { niesie: true }); }
export const pije = (S, k) => { const A = S[k]; A.czym = S.stol.gdzie[`kubek${k}`] === 'stol' ? 'kubek' : k === 'P' ? 'szklanka' : null; if (A.czym) A.graj('pij', S.stol.cel(k, A.czym)); };

// ---------- wejście w miejsce drzewka ----------
export const WEJDZ = {
  *r1(S) { S.nastroj('czeka'); S.G.stan(...TRASY.gracjan[0], 0.2); S.G.grupa.visible = true; S.G.chod = 'rush'; S.G.idz(TRASY.gracjan.slice(1), { v: 2.1, przodem: -0.55 }); S.G.wzrok = null; yield* S.czekaj(2.2); pije(S, 'P'); yield* S.az(() => !S.G.idzie, 12); S.nastroj('zdziwiona'); S.G.graj('ucho'); S.stol.daj('telefonP', 'stol'); S.G.patrzyNa = S.ja.oczy(); yield* S.czekaj(1.2); S.G.patrzyNa = null; },
  r3szp: siada, r3tel: siada, r3luz: siada,
  r3cisza(S) { siada(S); S.nastroj('karta'); S.stol.daj('karta', 'reka'); },
  *r4(S) { siada(S); S.stol.daj('karta', null); S.nastroj('spokojna'); S.G.graj('wola'); kelnerDoPary(S, { potem: () => S.K.poza(STOI.notuje, 0.4) }); },
  r4z(S) { S.nastroj('ciekawa'); },
  r5(S) { wraca(S, zPara); S.nastroj('ciekawa'); },
  *os(S) { kelnerDoOskara(S, { potem: () => S.K.poza(STOI.notuje, 0.4) }); S.gluchy = true; yield* S.czekaj(1.6); S.naCo2 = 'kelner'; yield* S.az(() => !S.K.idzie, 9); S.K.wzrok = S.ja.oczy(); },
  *cr(S) { wraca(S, zOskar); S.nastroj('zdziwiona'); S.naCo2 = null; yield* S.czekaj(0.7); S.gluchy = false; },
  r6(S) { S.G.patrzyNa = S.ja.oczy(); },
  *r7(S) { S.G.patrzyNa = null; yield* kawy(S); S.poKelnerze = () => { S.K.poza(STOI.stawia, 0.3); S.zaraz(0.75, () => { for (const k of ['P', 'G']) { S.stol.daj(`kubek${k}`, 'stol'); S.stol.daj(`spodek${k}`, 'stol'); } S.stuk(2100, 0.05, 0.2, 6); }); S.zaraz(1.7, () => wraca(S, zPara)); }; },
  kot(S) { S.stol.daj('kubekO', 'stol'); S.stol.daj('spodekO', 'stol'); },
  muza(S) { S.muzyka = 26; S.P.graj('nuci'); },
  *kinga(S) { S.stol.daj('telefonP', 'dzwoni'); S.dzwonek = 3; yield* S.czekaj(0.8); },
  r8(S) { S.stol.daj('telefonP', 'stol'); S.stol.daj('telefonG', 'pod'); S.G.poza(GRACJAN.podStolem, 0.5); },
  *r9(S) { const D = S.stol; D.daj('talerzP', 'taca'); D.daj('talerzG', 'taca2'); kelnerDoPary(S, { niesie: true }); D.daj('telefonG', 'pod'); yield* S.az(() => !S.K.idzie, 8); S.K.poza(STOI.stawia, 0.3); S.G.poza(GRACJAN.siedzi, 0.5); S.G.graj('siega', D.punkt('G', 'telefon')); yield* S.czekaj(0.75); for (const k of ['P', 'G']) { D.daj(`talerz${k}`, 'stol'); D.daj(`widelec${k}`, 'stol'); } D.daj('telefonG', 'stol'); S.stuk(1700, 0.06, 0.3, 4); yield* S.czekaj(0.9); wraca(S, zPara); S.nastroj('zdziwiona'); S.P.patrzyNa = D.punkt('G', 'telefon'); },
  *umowa(S) { S.P.patrzyNa = null; S.P.graj('podsuwa', S.stol.punkt('P', 'telefon')); yield* S.czekaj(0.9); S.stol.daj('telefonP', 'srodek'); S.stuk(900, 0.05, 0.3); S.talerzO = true; S.stol.daj('talerzO', S.zamowil === 'jajecznica' ? 'stol' : null); S.stol.daj('widelecO', S.zamowil === 'jajecznica' ? 'stol' : null); },
  widelec(S) { S.jedza = true; },
  *szczyp(S) { S.nastroj('rozbawiona'); S.lupaNa(3.2); yield* S.czekaj(0.6); },
  *szefowa(S) { const B = S.B; B.stan(DRZWI[0], DRZWI[1], 1.4); B.grupa.visible = true; S.stol.daj('kubekB', 'reka'); B.chod = 'walkW'; B.idz(TRASY.magda.slice(1), { v: 1.3, przodem: -0.75 }); yield* S.az(() => !B.idzie, 9); B.wzrok = S.P.oczy(); B.robi('listen', 0.4); },
  klient(S) { const B = S.B; B.wzrok = null; B.idz([[0, 2.6], [-3.0, 2.7], [-9.5, 3.4]], { v: 1.35, potem: () => { B.grupa.visible = false; S.stol.daj('kubekB', null); } }); S.nastroj('znudzona'); },
  *migi(S) { S.pik(2); S.gluchy = 'bateria'; S.G.graj('ucho'); yield* S.czekaj(1.1); S.G.patrzyNa = S.ja.oczy(); S.nastroj('ciekawa'); },
  *ucho(S) { S.gluchy = false; S.G.patrzyNa = null; S.pik(3); yield* S.czekaj(0.6); S.nastroj('zdziwiona'); S.P.patrzyNa = null; },
  szuka(S) { S.nastroj('ciekawa'); },
  *wc(S) { S.nastroj('spokojna'); },
  *wraca(S) { S.G.patrzyNa = null; const P = S.P; P.stan(DRZWI[0], DRZWI[1], 1.4); P.grupa.visible = true; P.chod = 'walkW'; P.idz([PRZED, [-1.2, 2.05], [0.2, 1.75], [ONA.u - 0.32, ONA.v + 0.4]], { v: 1.45, przodem: 0.36 }); S.G.poza(GRACJAN.siedzi, 0.5); yield* S.az(() => !P.idzie, 9); S.P.usiadz(ONA, S.pozaP('zdziwiona')); S.nastroj('zdziwiona', 0); yield* S.czekaj(0.7); S.jedza = true; },
  niedziela(S) { S.nastroj('ciekawa'); },
  *nalesniki(S) { kelnerDoPary(S); yield* S.az(() => !S.K.idzie, 8); S.K.wzrok = S.P.oczy(); },
  *foto(S) { const D = S.stol; S.jedza = false; for (const k of ['P', 'G']) D.daj(`talerz${k}`, 'taca'); wraca(S, zPara); yield* S.mrok(1, 0.35); for (const k of ['P', 'G']) D.daj(`talerz${k}`, null); D.daj('telefonP', 'stol'); D.daj('nalesniki', 'stol'); S.K.droga = null; S.K.grupa.visible = false; S.nastroj('rozbawiona', 0); S.G.poza(GRACJAN.siedzi, 0); yield* S.czekaj(0.4); yield* S.mrok(0, 0.35); S.P.graj('kradnij', D.cel('P', 'nalesniki')); },
  *r10(S) { S.stol.daj('telefonP', 'stol'); S.stol.daj('telefonG', null); kelnerDoPary(S); S.stol.daj('terminal', 'reka'); yield* S.az(() => !S.K.idzie, 8); S.K.wzrok = S.G.oczy(); },
  gada(S) { if (S.K.grupa.visible && !S.K.idzie) wraca(S, zPara); S.stol.daj('terminal', null); S.nastroj('rozbawiona'); S.G.poza(GRACJAN.slucha, 0.8); },
  *pa(S) { yield* S.mrok(1, 0.4); S.przedLokal(); yield* S.czekaj(0.3); yield* S.mrok(0, 0.5); },
};

// ---------- wybór: `miejsce.numer` albo `miejsce.auto` ----------
export const WYBOR = {
  'r3szpt.0': (S) => { S.stol.daj('telefonG', null); S.G.poza(GRACJAN.siedzi, 0.3); }, 'r3szpt.1': (S) => { S.stol.daj('telefonG', null); S.G.poza(GRACJAN.siedzi, 0.3); }, 'r5s.2': (S) => { S.stol.daj('telefonG', 'pod'); S.G.poza(GRACJAN.podStolem, 0.4); }, 'r8.0': (S) => chowa(S), 'r8.1': (S) => chowa(S), 'r8.auto': (S) => chowa(S), 'os.1': (S) => { S.zamowil = 'kawa'; }, 'os.2': (S) => { S.zamowil = 'jajecznica'; },
  'r4.0': (S) => { S.G.graj('kiwa'); }, 'r4.auto': (S) => S.G.graj('wzrusz'), 'r2c.1': (S) => S.G.graj('wzrusz'), 'r2c.2': (S) => S.G.graj('wzrusz'), 'r2b.2': (S) => S.G.graj('wzrusz'), 'r5.0': (S) => S.G.graj('wzrusz'), 'r7.2': (S) => S.G.poza(GRACJAN.dumny), 'r7.1': (S) => S.G.poza(GRACJAN.dumny), 'kot.0': (S) => S.G.poza(GRACJAN.slucha), 'klient.0': (S) => S.G.poza(GRACJAN.slucha), 'niedziela.2': (S) => S.G.poza(GRACJAN.slucha), 'zodiak.2': (S) => S.G.graj('machnij'), 'eks.1': (S) => S.G.graj('machnij'), 'kinga.2': (S) => S.G.graj('twarz'), 'r3cisza.0': (S) => S.G.graj('wita'), 'szefowa.0': (S) => S.G.graj('wita'), 'szefowa.1': (S) => S.G.graj('wita'), 'szefowa.2': (S) => S.G.graj('podaje'), 'niedziela.1': (S) => S.G.poza(GRACJAN.dumny), 'umowa.0': (S) => kladzieTel(S), 'umowa.1': (S) => S.zaraz(3, () => kladzieTel(S)), 'umowa.2': (S) => { S.stol.daj('telefonG', null); S.G.graj('siega', S.stol.punkt('G', 'telefon')); },
  'r9.1': (S) => { S.stol.daj('telefonG', 'reka'); S.G.graj('podaje'); }, 'r9.2': (S) => { S.stol.daj('telefonG', null); S.G.graj('siega', S.stol.punkt('G', 'telefon')); },
  'widelec.0': (S) => S.G.graj('podsuwa', S.stol.cel('G', 'talerz')), 'widelec.1': (S) => S.zaraz(3.6, () => { S.G.graj('siega', S.stol.cel('P', 'kubek')); }), 'widelec.2': (S) => S.G.graj('zaslania'), 'widelec.auto': (S) => S.G.graj('jedz', S.stol.cel('G', 'talerz')), 'szczyp.2': (S) => { S.G.graj('smiech'); S.zaraz(1.2, () => S.P.graj('zaslon')); }, 'szczyp.0': (S) => S.zaraz(2.4, () => S.P.graj('zaslon')),
  'migi.0': (S) => S.gest('samolot'), 'migi.1': (S) => S.gest('kciuk'), 'migi.2': (S) => S.gest('sam'), 'ucho.0': (S) => S.G.graj('ucho'), 'ucho.1': (S) => { S.G.graj('ucho'); S.zaraz(1.4, () => S.P.graj('zaslon')); }, 'ucho.auto': (S) => { S.G.graj('ucho'); S.zaraz(1, () => S.stol.daj('sluchawka', null)); S.zaraz(3.5, () => S.stol.daj('sluchawka', 'ucho')); },
  'wc.0': (S) => S.zaraz(3, () => S.G.graj('wdech')), 'nalesniki.0': (S) => S.zaraz(1.2, () => S.P.graj('smiech')), 'foto.0': (S) => zdjecie(S, 'telefonP'), 'foto.1': (S) => zdjecie(S, 'telefonP'), 'foto.2': (S) => zdjecie(S, 'telefonG'), 'foto.auto': (S) => zdjecie(S, 'telefonP'), 'r10.0': (S) => S.G.graj('podaje'), 'r10.2': (S) => S.G.graj('podaje'),
  'pa.0': (S, ry) => przytulenie(S, ry), 'pa.1': (S) => S.G.robi('talk'), 'pa.2': (S) => S.G.poza(STOI.podajeDlon, 0.4), 'pa.auto': (S) => { S.G.poza(STOI.zolwik, 0.4); S.zaraz(3.2, () => S.G.robi('idle', 0.5)); },
};
const chowa = (S) => { S.stol.daj('telefonG', null); S.G.poza(GRACJAN.siedzi, 0.4); };
const kladzieTel = (S) => { S.G.graj('siega', S.stol.punkt('G', 'telefon')); S.zaraz(0.8, () => { S.stol.daj('telefonG', 'srodek'); S.stuk(900, 0.05, 0.3); S.G.patrzyNa = null; }); };
function zdjecie(S, n) { S.G.graj('zdjecie'); S.P.graj('pozuje'); S.stol.gdzie[n] = 'zdjecieG'; for (const t of [1.6, 2.4, 3.2]) S.zaraz(t, () => S.blysk()); S.zaraz(4.4, () => S.stol.daj(n, 'stol')); }
function przytulenie(S, ry) { S.zaraz(1.4, () => S.G.poza(STOI.otwiera, 0.6)); S.zaraz(3.0, () => { const G = S.G, P = S.P, d = ry ? 0.34 : 0.72, mx = (G.x + P.x) / 2, mz = (G.z + P.z) / 2, a = Math.atan2(P.z - G.z, P.x - G.x); G.zblizenie = [mx - Math.cos(a) * d / 2, mz - Math.sin(a) * d / 2]; P.zblizenie = [mx + Math.cos(a) * d / 2, mz + Math.sin(a) * d / 2]; G.poza(ry ? STOI.przytula : STOI.podajeDlon, 0.7); P.poza(ry ? STOI.przytula : STOI.podajeDlon, 0.7); S.zaraz(ry ? 3.4 : 2.2, () => { for (const [A, o, k] of [[G, -1, a], [P, 1, a]]) { A.zblizenie = [mx + o * Math.cos(k) * 0.55, mz + o * Math.sin(k) * 0.55]; A.robi('idle', 0.6); } }); }); }

// ---------- kwestie ----------
// [wzorzec, funkcja, 'po' = dopiero gdy kwestia wybrzmi]
export const KWESTIE = [
  [/Dobra, siadaj/, siada, 'po'], [/usiądź na spokojnie/, siada], [/wyciąga telefon pod stołem/, (S) => { S.stol.daj('telefonG', 'pod'); S.G.poza(GRACJAN.podStolem, 0.5); S.zaraz(1.4, () => pije(S, 'P')); }], [/^P:Wodę\./, (S) => pije(S, 'P'), 'po'], [/^P:Przepyszna/, (S) => pije(S, 'P'), 'po'],
  [/haha|jezu|jaki suchar/i, (S, q) => q.kto === 'P' && S.P.graj(Math.random() < 0.5 ? 'smiech' : 'smiechDlon')], [/^P:(Ooo|Uuu|Ej\. To było|Slay)/, (S) => S.P.graj('wlosy')], [/^P:(Oooo|O, to dobrze|Jak w dziewięć)/, (S) => S.P.graj('wlosy')], [/^P:(Aha\. To który|Aha\. Każdy)/, (S) => S.P.graj('odchyla')],
  [/Gracjan zaczyna nucić/, (S) => { S.G.graj('nuci'); S.nuta(); }], [/zaczyna rapować/, (S) => S.G.graj('rapuje')], [/Gracjan zagląda jej/, (S) => { S.G.graj('siega', S.stol.punkt('P', 'telefon')); }],
  [/^K:Hej, co dla was/, function* (S) { yield* S.az(() => !S.K.idzie, 8); S.K.wzrok = S.P.oczy(); }], [/\(do telefonu\)/, (S) => { S.stol.daj('telefonP', 'ucho'); S.P.graj('tel'); S.dzwonek = 0; S.zaraz(5.5, () => S.stol.gdzie.telefonP === 'ucho' && !S.kingaKoniec && S.stol.daj('telefonP', 'stol')); }], [/odrzuca połączenie/, (S) => { S.P.graj('siega', S.stol.punkt('P', 'telefon')); S.zaraz(0.7, () => { S.dzwonek = 0; S.stol.daj('telefonP', 'stol'); }); }],
  [/bierze kawałek jajecznicy/, function* (S) { S.P.graj('kradnij', S.stol.cel('G', 'talerz')); yield* S.czekaj(1.2); }], [/Szefowa|zasłania usta/, (S) => S.P.graj('zaslon')], [/Dwa łyki, liczę/, (S) => S.P.graj('wlosy')], [/^\(pisze\)|P:\(pisze\)/, (S) => { S.stol.daj('telefonG', 'rekaP'); S.P.graj('podaje'); S.zaraz(3.2, () => S.stol.daj('telefonG', 'stol')); }],
  [/Kto pierwszy dotknie/, (S) => { S.nastroj('rozbawiona'); }], [/Pik, pik/, (S) => S.pik(2)], [/Cały ogródek się odwraca/, (S) => { S.nastroj('speszona'); }], [/Zaraz wracam/, (S) => { const P = S.P; S.jedza = false; P.siedzi = null; P.robi('idle', 0.6); P.chod = 'walkW'; S.zaraz(0.55, () => P.idz(TRASY.doWc.slice(1), { v: 1.4, potem: () => { P.grupa.visible = false; } })); }, 'po'], [/odwraca się do Oskara i szepcze/, (S) => { S.G.patrzyNa = S.ja.oczy(); S.G.poza(GRACJAN.slucha); }],
  [/^G:Oddycham/, (S) => S.G.graj('wdech')], [/musi teraz wstać i zabrać krzesło/, function* (S) { yield* S.krzeslo(); }], [/Czekaj, nie ruszaj/, (S) => S.P.graj('machnij')], [/robi selfie/, (S) => S.G.graj('zdjecie')], [/Oskar właśnie mruga/, function* (S) { yield* S.mrok(1, 0.08); yield* S.mrok(0, 0.1); }], [/upuszcza ją do kawy/, (S) => S.stuk(1300, 0.09, 0.4, 5)],
  [/I nic! Pojechali na lody/, (S) => { S.P.graj('wzrusz'); S.zaraz(2.1, () => S.P.graj('smiech')); }], [/tylko kiwa głową/, (S) => { S.G.graj('kiwa'); S.gadanina = true; }],
];

// ---------- zakończenia ----------
export const KONIEC = {
  *wychodzi(S) { S.nastroj('zla'); },
  *kinga(S) { S.kingaKoniec = true; S.nastroj('zdziwiona'); S.stol.daj('telefonP', 'ucho'); S.P.graj('tel'); },
  *nie(S) { S.nastroj('spokojna'); }, *napisz(S) { S.nastroj('ciekawa'); }, *wyprosili(S) { wraca(S, zOskar); yield* S.naUlice(); S.K.droga = null; S.K.grupa.visible = false; }, *druga() {},
};
// Łucja wstaje i odchodzi ulicą.
export const ODCHODZI = (S) => { const P = S.P; S.jedza = false; S.stol.daj('telefonP', null); P.wzrok = P.patrzyNa = null; const stala = !P.siedzi; P.siedzi = null; P.robi('idle', 0.6); P.chod = 'walkW'; S.zaraz(stala ? 0.1 : 0.55, () => P.idz([[1.2, 2.5], [-3, 2.9], [-14, 3.4]].slice(stala ? 1 : 0), { v: 1.5, potem: () => { P.grupa.visible = false; } })); };
