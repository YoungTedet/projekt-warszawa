// Co robią ludzie stojący i siedzący w stałych miejscach: spokojna pętla dobrana z ziarna, a co kilkanaście sekund krótki epizod (przeciągnięcie, śmiech, machnięcie). Bez three.js.
// `p.clip` zostaje ruchem miejsca (spot.clip), bo po nim poznają osobę dźwięk, odskoki i siedziska; tutaj zmieniają się tylko wiersze tekstury.
import { CLIPS, rowOf } from './human.js';
import { jest, SPIS } from './nagrania.js';
import { SLOT } from './rzeczy-siatka.js';
import { RAZEM } from './dodatki.js';

const los = (s, k) => { const v = Math.sin(s * 127.1 + k * 311.7) * 43758.5453; return v - Math.floor(v); }, ease = (k) => k * k * (3 - 2 * k), DLUGO = 0.55; // sekundy przejścia
// Miejsce → pętle zastępujące ruch podstawowy i epizody. Liczba = waga; `d` tylko dzieci i młodzi, `s` tylko starsi, `m` nie dzieci.
const STOI = { petle: [['', 2], ['nBusB', 0.4], ['nBusC', 0.4], ['nBusE', 2], ['nWaitA', 2], ['nWaitB', 0.4], ['nWaitE', 1.5], ['nWaitG', 1.5], ['nIdle1', 1.5], ['nShift', 1.5], ['nWalk82', 1.5], ['aLook1', 2.5], ['aLook2', 2.5], ['aNeck', 0.8], ['sPocketS', 1.6], ['sFoldS', 1.2], ['sBackS', 0.8, 'm'], ['sAkimboS', 0.6], ['sLookUpS', 0.4], ['nIdle1~', 1], ['nShift~', 1], ['nWalk82~', 1], ['nWaitA~', 1], ['aLook1~', 1.5], ['aLook2~', 1.5], ['zCzeka10', 1.2], ['zCzeka10~', 1], ['zCzeka11', 1.4], ['zCzeka11~', 1.4]],
  epizody: [['rYawnM', 0.7, 'm'], ['rYawnW', 0.7, 'm'], ['rLook', 1.2], ['pLace', 0.35], ['pBagC', 1.6, 'm'], ['nStretch', 1, 'm'], ['nStretch2', 1, 'm'], ['nShrug', 1], ['nComb', 1.4], ['nWave2', 0.4], ['nLaugh4', 0.3], ['nLaugh1', 0.2], ['zCzeka1', 0.9], ['zCzeka2', 0.7], ['zCzeka3', 0.7, 'd'], ['zCzeka4', 0.3], ['zCzeka5', 0.9], ['zCzeka8', 1.3], ['zCzeka9', 1.6], ['zUbiera3', 1.2], ['zZmeczony', 0.7], ['zZiewa1', 0.35, 'm'], ['zZiewa2', 0.35, 'm'], ['zZiewa3', 0.4, 'm'], ['zRozciaga1', 0.4, 'm'], ['zWita2', 0.25], ['zWita3', 0.3], ['rCzekaB', 0.5]] };
// Telefon i kubek są w prawej ręce, więc nagrania leworęczne bierzemy z lustra (dodatki.js).
const DZWONI = { petle: [['', 1], ['pCallRS', 2], ['qPhone', 2]], epizody: [['zTelefon9', 1]], szansa: 0.3 }, PISZE = { petle: [['', 1], ['nPalm', 0.7], ['aText~', 3], ['zTelefon5', 2.5], ['zTelefon3', 0.8, 'm'], ['zTelefon4', 0.4]], epizody: [['zTelefon8', 1]], szansa: 0.4 };
// Rozmowy i widownia: nagrania Andersona Rohra (a…), gęstsze klatki, więc gesty nie są rozmyte. Stare rozmowy zostają rzadko, dla różnorodności.
const ROZMOWA = { petle: [['aTalk1', 2], ['aTalk2', 2], ['aTalk3', 2], ['aTalk4', 2], ['aTalk5', 2], ['aTalk6', 2], ['aTalk1~', 1.2], ['aTalk2~', 1.2], ['aTalk3~', 1.2], ['aTalk4~', 1.2], ['aTalk5~', 1.2], ['aTalk6~', 1.2], ['zRozmowa3', 2], ['zRozmowa3~', 1.6], ['aLaugh', 0.4], ['nTalkA', 0.5], ['nTalkB', 0.5], ['nArgue', 0.4, 'm'], ['nIdle1', 1.2], ['nShift', 1.2], ['nWaitA', 0.8], ['sPocketS', 1], ['sFoldS', 0.8]], epizody: [['nLaugh1', 0.4], ['nLaugh4', 1], ['nShrug', 1.5], ['qYes', 0.4], ['zRozmowa4', 2], ['zSmiech2', 0.6], ['zSmiech3', 0.7], ['zRamiona2', 1.2], ['zKlotnia1', 0.3, 'm'], ['zZmeczony', 0.3], ['rDroga', 0.35], ['rDroga2', 0.35], ['rDroga3', 0.35]] };
const KLASZCZE = { petle: [['aClap', 3], ['aClap2', 3], ['aClapUp', 0.6], ['aCheer', 0.7], ['aFist', 0.5, 'd'], ['aNod', 1], ['aSway', 0.5, 'd'], ['zMuzyka2', 1.5], ['zMuzyka5', 1.5], ['zMuzyka1', 0.6, 'd']], epizody: [] }, FOCI = { petle: [['', 2], ['aSelfie~', 1], ['zTelefon4', 2], ['zTelefon6', 1.5]], epizody: [] }, PIJE = { petle: [['', 1], ['aDrink~', 2], ['aCup~', 2], ['zRozmowa1', 1.5], ['zRozmowa2', 1.5]], epizody: [['zPije6', 1], ['zPije5', 1]], szansa: 0.5 };
const SLUCHA = { petle: [['', 1.5], ['aTalk6', 1], ['aLook1', 0.8], ['nIdle1', 1.5], ['nWalk82', 1.5], ['nShift', 1.5], ['nWaitA', 1], ['nBusC', 1], ['sPocketS', 1.3], ['sFoldS', 1.2], ['sBackS', 0.5, 'm'], ['aTalk6~', 0.8], ['nIdle1~', 1], ['nShift~', 1], ['nWalk82~', 1], ['zCzeka11', 1], ['zCzeka11~', 1], ['zCzeka10', 0.7]], epizody: [['nShrug', 1.5], ['nLaugh4', 1], ['nLaugh1', 0.5], ['nComb', 1], ['nStretch2', 0.4, 'm'], ['zRozmowa4', 1.5], ['zSmiech3', 0.5], ['zSmiech2', 0.3], ['zRamiona2', 1], ['zUbiera3', 1], ['zZiewa3', 0.3, 'm']] };
// Gesty rozmowy: gdy ktoś obok właśnie gestykuluje, reszta grupy zwykle słucha.
const GESTY = new Set(['aTalk1', 'aTalk2', 'aTalk3', 'aTalk4', 'aTalk5', 'aLaugh', 'aTalk1~', 'aTalk2~', 'aTalk3~', 'aTalk4~', 'aTalk5~', 'zRozmowa3', 'zRozmowa3~', 'zSiedzi9', 'zSiedzi9~', 'zSiedzi10', 'zSiedzi19', 'zSiedzi19~', 'aSitTalk1~', 'aSitTalk2~', 'nTalkA', 'nTalkB', 'nArgue', 'aSitTalk1', 'aSitTalk2', 'nSitA', 'qSitTalk', 'talk', 'sitTalk']);
const SIEDZI = { petle: [['', 2], ['nSit2', 1], ['nSit3', 1], ['nSit4', 1], ['nSit5', 1], ['nSit10', 1], ['nSit11', 1], ['nSit12', 1], ['nSit13', 1], ['nSit14', 1], ['nSit15', 0.6], ['qSit', 0.8], ['nSitThink', 0.6], ['nSit2~', 0.7], ['nSit3~', 0.7], ['nSit10~', 0.7], ['nSit11~', 0.7], ['zSiedzi14', 0.9], ['zSiedzi21', 0.8], ['zSiedzi22', 0.7]], epizody: [['pLaceS', 1]], szansa: 0.08 };
const SIEDZI_MOWI = { petle: [['', 1], ['aSitTalk1', 3], ['aSitTalk2', 3], ['aSitTalk1~', 2], ['aSitTalk2~', 2], ['zSiedzi9', 2], ['zSiedzi9~', 2], ['zSiedzi19', 2], ['zSiedzi19~', 1.5], ['zSiedzi24', 1.2], ['zSiedzi24~', 1.2], ['zSiedzi1', 1.2], ['zSiedzi1~', 1.2], ['zSiedzi3', 1], ['zSiedzi3~', 1], ['nSitA', 1.5], ['qSitTalk', 0.8], ['nSit3', 1], ['nSit11', 1]], epizody: [] };
// Dodatkowe ruchy przy stoliku kawiarnianym (`spot.stol` ze scenes.js): dłonie leżą na blacie.
const PRZY_STOLE = { sitTalk: [['zSiedzi10', 4], ['zSiedzi11', 3]], sit: [['zSiedzi11', 4], ['zSiedzi10', 1]], sitDrink: [['zSiedzi13', 2]] };
// Miejsca z rzeczą (`spot.rzecz`): przedmiot widać tylko w tych ruchach, bo w innych nie leżałby w dłoni.
const RZECZY = { book: { petle: [['pRead', 1], ['pRead2', 1]], epizody: [] }, bookS: { petle: [['pReadS', 1]], epizody: [] }, laptop: { petle: [['pType', 3], ['pThink', 1]], epizody: [] }, story: { petle: [['pSelfS', 3], ['pSelfT', 2]], epizody: [] } }, Z_CZYM = { pRead: SLOT.book, pRead2: SLOT.book, pReadS: SLOT.book, pType: SLOT.laptop, pThink: SLOT.laptop };
const rzecz = (p, z, pool) => { if (!p.spot.rzecz || p.spot.rzecz === 'story') return; const c = z && (Z_CZYM[z.od.c] ?? (z.do && Z_CZYM[z.do.c])); for (const s of [SLOT.book, SLOT.laptop]) pool.trzyma(p, s, s === c); };
const BUTY = [SLOT.dress, SLOT.skirt], moze = (p, c) => { const s = p.who?.slots; if (!s) return true; return c === 'rYawnM' ? !p.who.woman : c === 'rYawnW' ? !!p.who.woman : c === 'pBagC' ? s.has(SLOT.cross) : c === 'pLace' || c === 'pLaceS' ? !p.zach?.but && !BUTY.some((q) => s.has(q)) && !((p.who.look?.flags ?? 0) & 2) && !s.has(SLOT.tote) : true; }; // sandałów i butów pod spódnicą nikt nie wiąże, a torba z ramienia wisiałaby w powietrzu
const MIEJSCA = { bag: { petle: [['', 1], ['pBag', 3]], epizody: [] }, idle: STOI, wait: STOI, hip: STOI, crossed: { petle: [['', 2], ['sFoldS', 1.5], ['sFoldS~', 1.5], ['nWaitE', 0.8], ['nWaitE~', 0.8]], epizody: STOI.epizody }, listen: SLUCHA, talk: ROZMOWA, sit: SIEDZI, sitLegs: SIEDZI, sitBack: SIEDZI, sitTalk: SIEDZI_MOWI, call: DZWONI, phone: PISZE, clap: KLASZCZE, photo: FOCI, drink: PIJE, sitPhone: { petle: [['', 1], ['aSitText~', 2], ['zSiedzi7', 3], ['zSiedzi6', 2], ['zSiedzi8', 1], ['zSiedzi4', 0.8], ['zSiedzi5', 0.8]], epizody: [] }, sitDrink: { petle: [['', 1], ['aSitCafe~', 2], ['zSiedzi18', 2]], epizody: [] } }, NOSZONE = ['cap', 'sun', 'hat', 'phones', 'backpack', 'glasses'];
const dla = (l, wiek) => l.filter(([k, , q]) => (!k || SPIS.has(k)) && (!q || (q === 'd' ? wiek < 0.3 : q === 's' ? wiek > 0.7 : wiek > 0.2))), wybierz = (l, u) => { let sum = 0; for (const q of l) sum += q[1]; u *= sum; for (const q of l) if ((u -= q[1]) < 0) return q[0]; return ''; };

// Raz przy starcie: każde miejsce bez rzeczy w ręku i bez psa dostaje swoje pętle. Sąsiedzi nie dostają tej samej.
export function przydziel(spots) {
  const last = []; for (const s of spots) { if (s.para) continue; const M = RZECZY[s.rzecz] ?? MIEJSCA[s.clip]; if (!M || s.rola || s.dog || s.opt?.inside || (s.opt?.with ?? []).some((q) => !NOSZONE.includes(q) && !(q === 'phone' && (M === DZWONI || M === PISZE || M === FOCI || s.clip === 'sitPhone')) && !(q === 'cup' && (M === PIJE || s.clip === 'sitDrink')) && !(q === 'phone' && s.rzecz === 'story') && !(q === 'tote' && s.clip === 'bag'))) continue; const wiek = s.opt?.age ?? 0.4, L = dla(s.stol && !s.rzecz && PRZY_STOLE[s.clip] ? [...M.petle, ...PRZY_STOLE[s.clip]] : M.petle, wiek), a = wybierz(L, los(s.seed, 41)); let b = wybierz(L.filter((q) => q[0] !== a), los(s.seed, 42)), c = a; if (c && last.includes(c)) { c = b; b = a; } if (c) { last.push(c); if (last.length > 6) last.shift(); } const chodzi = (k) => k && !SPIS.get(k).seat && !SPIS.get(k).fixed; /* w tym ruchu stopy zmieniają miejsce, więc przejścia by się ślizgały: zostaje sam */ if (chodzi(b)) b = ''; s.zach = { petle: [c, chodzi(c) ? c : b], lista: chodzi(c) ? null : L.filter((q) => !chodzi(q[0])), obok: [], teraz: c, widac: -9, epizody: chodzi(c) ? [] : dla(M.epizody, wiek), szansa: M.szansa ?? 0.7, co: 9 + 22 * los(s.seed, 43), tempo: (wiek > 0.7 ? 0.84 : wiek < 0.2 ? 1.1 : 0.97) * (0.92 + 0.16 * los(s.seed, 44)) }; }
  const pole = new Map(), klucz = (x, z) => `${Math.floor(x / 4)},${Math.floor(z / 4)}`, moje = spots.filter((s) => s.zach); for (const s of moje) { const k = klucz(s.x, s.z); if (!pole.has(k)) pole.set(k, []); pole.get(k).push(s); }
  for (const s of moje) for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const o of pole.get(klucz(s.x + i * 4, s.z + j * 4)) ?? []) if (o !== s && Math.hypot(o.x - s.x, o.z - s.z) < 4 && Math.abs((o.y ?? 0) - (s.y ?? 0)) < 1.5) s.zach.obok.push(o.zach);
}
// Następna pętla: losowana z całej listy miejsca, inna niż trzy ostatnie, i nie ta, którą właśnie robi ktoś obok.
export function nastepna(p, z, t) {
  const Z = p.spot.zach; if (!Z.lista) return Z.petle[++z.nr % 2]; z.nr++; const byly = (z.byly ??= [z.od.c]), blisko = Z.obok.filter((o) => t - o.widac < 1), mowia = blisko.some((o) => GESTY.has(o.teraz));
  const L = Z.lista.filter(([c]) => !c || jest(c)), pula = [(c) => !byly.includes(c || p.spot.clip) && !blisko.some((o) => o.teraz === (c || p.spot.clip)), (c) => (c || p.spot.clip) !== z.od.c && !blisko.some((o) => o.teraz === (c || p.spot.clip)), (c) => !byly.includes(c || p.spot.clip), (c) => (c || p.spot.clip) !== z.od.c].map((f) => L.filter(([c]) => f(c))).find((l) => l.length); if (!pula) return z.od.c === p.spot.clip ? '' : z.od.c;
  const c = wybierz(pula.map(([c, w]) => [c, GESTY.has(c || p.spot.clip) && mowia ? w * 0.2 : w]), Math.random()); byly.push(c || p.spot.clip); if (byly.length > 3) byly.shift(); return c;
}
// Pętla zaczyna się w losowym miejscu i idzie trochę innym tempem, więc dwie osoby z tym samym nagraniem nie ruszają się równo.
const petla = (c, t) => ({ c, t0: null, od: t, faza: Math.random(), v: 0.9 + 0.2 * Math.random(), dl: 0.55 + 0.45 * Math.random() });
const wiersz = (q, p, t) => { const c = CLIPS[q.c]; return q.t0 === null ? rowOf(q.c, (q.c === p.spot.clip ? t / (c.dur * (0.9 + 0.2 * (p.shift % 1))) : q.v ? ((t - q.od) * p.spot.zach.tempo * q.v) / c.dur + q.faza : (t * p.spot.zach.tempo) / c.dur) + (q.v && q.c !== p.spot.clip ? 0 : p.shift)) /* ruch miejsca w tej samej fazie co w idlers.js i odskok-widok.js */ : c.row + 0.5 + Math.min(1, Math.max(0, ((t - q.t0) * p.spot.zach.tempo) / c.dur)) * c.n; };
const id = (p, c) => (c && jest(c) && !(c === 'sBackS' && p.who?.slots?.has(SLOT.backpack)) ? c : p.spot.clip); // z plecakiem nie założy rąk za plecy
// Klatka osoby; false = to miejsce nie ma zachowań i rusza się po staremu.
export function zachowanie(p, dt, t, pool) {
  if (p.spot.para) return podaj(p, dt, t, pool);
  const Z = p.spot.zach; if (!Z) return false; let z = p.zach;
  if (!z || z.spot !== p.spot || t - z.t > 0.3) { // nowa osoba albo powrót po rozmowie lub odskoku: wtedy zaczyna od ruchu miejsca, w którym stoi, i przechodzi do swojego
    const c = id(p, Z.petle[0]), wraca = p.byl === p.spot && c !== p.spot.clip; z = p.zach = { spot: p.spot, od: { c: wraca ? p.spot.clip : c, t0: null }, do: wraca ? { c, t0: null } : null, k: 0, nr: 0, kiedy: t + Z.co * (0.3 + los(p.shift, 45)), ostatni: '', t }; p.byl = p.spot;
  }
  z.t = Z.widac = t; Z.teraz = (z.do ?? z.od).c;
  if (z.do) { z.k += dt / (z.do.dl ?? DLUGO); if (z.k >= 1) { z.od = z.do; z.do = null; z.k = 0; } }
  if (!z.do) {
    if (z.od.t0 !== null) { if ((t - z.od.t0) * Z.tempo > CLIPS[z.od.c].dur - DLUGO) { z.do = petla(id(p, nastepna(p, z, t)), t); z.kiedy = t + Z.co * (0.4 + Math.random()); } }
    else if (t > z.kiedy) { const E = Z.epizody.filter((q) => q[0] !== z.ostatni && jest(q[0]) && moze(p, q[0])); if (E.length && Math.random() < Z.szansa) { const c = wybierz(E, Math.random()); z.ostatni = c; if (c === 'pLace' || c === 'pLaceS') z.but = true; z.do = { c, t0: t }; } else { const c = id(p, nastepna(p, z, t)); if (c !== z.od.c) z.do = petla(c, t); } z.kiedy = t + Z.co * (0.4 + Math.random()); }
  }
  p.rowA = wiersz(z.od, p, t); if (z.do) { p.rowB = wiersz(z.do, p, t); p.mix = ease(Math.min(1, z.k)); } else { p.rowB = p.rowA; p.mix = 0; } rzecz(p, z, pool); return true;
}
// Zanim ktoś zacznie rozmowę z dźwiękiem, wraca do ruchu swojego miejsca. true = już wrócił i można go przejąć.
export function wroc(p, dt, t, pool) {
  if (p.spot.para && p.spot.para.t0 !== null) { podaj(p, dt, t, pool); return p.spot.para.t0 === null; } // zaczęte podanie telefonu kończą, a gesty rozmowy ruszają po nim
  if (p.spot.rzecz) rzecz(p, null, pool);
  const z = p.zach; if (!z || z.spot !== p.spot) return true; const c = p.spot.clip; if (!z.do && z.od.c === c && z.od.t0 === null) { p.zach = null; return true; }
  const swoj = (q) => q.c === c && q.t0 === null; // trwające przejście trzeba dokończyć albo zawrócić, bo podmiana w połowie to skok
  if (!z.do) { z.k = 0; z.do = { c, t0: null }; } else if (!swoj(z.do)) { if (swoj(z.od)) { [z.od, z.do] = [z.do, z.od]; z.k = 1 - z.k; } else { z.k = Math.min(1, z.k + dt / 0.25); p.rowA = wiersz(z.od, p, t); p.rowB = wiersz(z.do, p, t); p.mix = ease(z.k); if (z.k >= 1) { z.od = z.do; z.do = null; } return false; } }
  z.k += dt / 0.35; if (z.k >= 1) { p.zach = null; return true; } p.rowA = wiersz(z.od, p, t); p.rowB = wiersz(z.do, p, t); p.mix = ease(z.k); return false;
}

// Jak stoi przechodzień, gdy czeka na światłach, na przystanku albo przed kimś. Tylko ruchy, w których stopy stoją w stałym miejscu (`fixed`), bo wchodzi w nie prosto z kroku. `chod` = nagrany chód tej osoby.
const POSTOJ = [['', 1.5], ['zCzeka11', 1.5], ['zCzeka11~', 1.5], ['zCzeka10', 1], ['nIdle1~', 1], ['nShift~', 1], ['nIdle1', 1.5], ['nShift', 1.5], ['nWaitE', 0.7], ['nWaitA', 1], ['nWalk82', 1.5], ['sPocketS', 1.6], ['sFoldS', 1], ['sAkimboS', 0.5]], PARA = { sPocket: 'sPocketS', sBack: 'sBackS', sFold: 'sFoldS' };
export function postoj(seed, { woman, old, bag }, chod) { const k = PARA[chod]; if (k && SPIS.has(k)) return k; const L = POSTOJ.filter(([c]) => !c || (SPIS.has(c) && (!bag || c !== 'sBackS'))); if (woman && SPIS.has('nWaitG')) L.push(['nWaitG', 1.2]); if (!bag && SPIS.has('sBackS')) L.push(['sBackS', old ? 2 : 0.5]); return wybierz(L, los(seed, 46)) || null; }

// Dwie osoby oglądają coś w jednym telefonie i podają go sobie, a czasem ściskają sobie dłoń albo jedna pociesza drugą (`co` = numer z RAZEM w dodatki.js; ruchy zaczynają się i kończą krokiem ze zwykłego stania). `spot.para` = wspólny stan: `ma` = kto trzyma telefon (0 albo 1), `t0` = początek podawania; zakłada go scenes.js.
const PODANIE = 4, ZMIANA = 0.47, WPLYW = 0.45;
function podaj(p, dt, t, pool) {
  const Q = p.spot.para, i = p.spot.nr, my = (c) => rowOf(c, (t * (0.94 + 0.05 * i)) / CLIPS[c].dur + p.shift); Q.kto[i] = p; Q.byl[i] = t;
  const drugi = Q.kto[1 - i], jestDrugi = drugi && drugi.spot?.para === Q && drugi.live && (Q.t0 !== null || (!p.talk && !drugi.talk && !drugi.play)) && !drugi.dodge && t - Q.byl[1 - i] < 0.3;
  if (Q.t0 !== null && Q.co >= 0) { // wspólny ruch: telefon na ten czas idzie do kieszeni, bo ta sama ręka ściska dłoń
    const c = CLIPS[RAZEM[Q.co][i]], u = (t - Q.t0) / c.dur, swoj = Q.ma === i; if (u >= 1 || (!jestDrugi && (u < 0.2 || u > 0.8))) { Q.t0 = null; Q.co = -1; Q.kiedy = t + 14 + 20 * Math.random(); }
    else { const s = u * c.dur, w = Math.min(1, Math.min(s, c.dur - s) / WPLYW); p.rowA = c.row + 0.5 + Math.max(0, u) * c.n; p.rowB = my(swoj ? 'phone' : 'listen'); p.mix = 1 - ease(Math.max(0, w)); pool.trzyma(p, SLOT.phone, swoj && (u < 0.12 || u > 0.9)); return true; }
  }
  if (Q.t0 !== null && t - Q.t0 >= PODANIE) { Q.ma = 1 - Q.ma; Q.t0 = null; Q.kiedy = t + 9 + 12 * Math.random(); }
  if (Q.t0 !== null && !jestDrugi) { if (t - Q.t0 > PODANIE * ZMIANA) Q.ma = 1 - Q.ma; Q.t0 = null; Q.kiedy = t + 8; }
  if (Q.t0 === null && jestDrugi) { if (!Q.kiedy) Q.kiedy = t + 3 + 9 * los(Q.seed, 47); else if (t > Q.kiedy && jest('pGive') && jest('pTake')) { Q.t0 = t; Q.co = Math.random() < 0.4 && RAZEM.every(([a, b]) => jest(a) && jest(b)) ? wybierz(RAZEM.map(([, , w], k) => [k, w]), Math.random()) : -1; } }
  const daje = Q.ma === i, spokoj = daje ? 'phone' : 'listen'; if (Q.t0 === null) { p.rowA = p.rowB = my(spokoj); p.mix = 0; pool.trzyma(p, SLOT.phone, daje); return true; }
  const u = (t - Q.t0) / PODANIE, c = CLIPS[daje ? 'pGive' : 'pTake'], po = daje ? 'listen' : 'phone', wejscie = (t - Q.t0) / WPLYW, wyjscie = (Q.t0 + PODANIE - t) / WPLYW; p.rowA = c.row + 0.5 + Math.min(1, Math.max(0, u)) * c.n; p.rowB = my(wejscie < 1 ? spokoj : po); p.mix = wejscie < 1 ? 1 - ease(wejscie) : wyjscie < 1 ? 1 - ease(Math.max(0, wyjscie)) : 0;
  pool.trzyma(p, SLOT.phone, daje ? u < ZMIANA : u >= ZMIANA); return true;
}
