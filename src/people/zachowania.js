// Co robią ludzie stojący i siedzący w stałych miejscach: spokojna pętla dobrana z ziarna, a co kilkanaście sekund krótki epizod (przeciągnięcie, śmiech, machnięcie). Bez three.js.
// `p.clip` zostaje ruchem miejsca (spot.clip), bo po nim poznają osobę dźwięk, odskoki i siedziska; tutaj zmieniają się tylko wiersze tekstury.
import { CLIPS, rowOf } from './human.js';
import { jest, SPIS } from './nagrania.js';
import { SLOT } from './body.js';

const los = (s, k) => { const v = Math.sin(s * 127.1 + k * 311.7) * 43758.5453; return v - Math.floor(v); }, ease = (k) => k * k * (3 - 2 * k), DLUGO = 0.55; // sekundy przejścia
// Miejsce → pętle zastępujące ruch podstawowy i epizody. Liczba = waga; `d` tylko dzieci i młodzi, `s` tylko starsi, `m` nie dzieci.
const STOI = { petle: [['', 2], ['nBusB', 2], ['nBusC', 2], ['nBusE', 2], ['nWaitA', 2], ['nWaitB', 2], ['nWaitE', 1.5], ['nWaitG', 1.5], ['nIdle1', 2], ['nShift', 2], ['nWalk82', 2], ['sPocketS', 1.6], ['sFoldS', 1.2], ['sBackS', 0.8, 'm'], ['sAkimboS', 0.6], ['sLookUpS', 0.4]],
  epizody: [['nStretch', 1, 'm'], ['nStretch2', 1, 'm'], ['nShrug', 1], ['nComb', 1.4], ['nWave2', 0.4], ['nLaugh4', 0.3], ['nLaugh1', 0.2]] };
const DZWONI = { petle: [['', 1], ['sCallRS', 2], ['qPhone', 2]], epizody: [] }, PISZE = { petle: [['', 2], ['nPalm', 1.5]], epizody: [] }; // telefon jest w prawej ręce, tak jak w tych nagraniach
const ROZMOWA = { petle: [['', 1.5], ['nTalkA', 2], ['nTalkB', 2], ['nTalkA2', 1.5], ['nTalkB2', 1.5], ['qTalk', 1.5], ['nArgue', 0.5, 'm']], epizody: [['nLaugh1', 0.4], ['nLaugh4', 1], ['nShrug', 1.5], ['qYes', 0.4]] };
const SLUCHA = { petle: [['', 2], ['nIdle1', 1.5], ['nWalk82', 1.5], ['nShift', 1.5], ['nWaitA', 1], ['nBusC', 1], ['sPocketS', 1.3], ['sFoldS', 1.2], ['sBackS', 0.5, 'm']], epizody: [['nShrug', 1.5], ['nLaugh4', 1], ['nLaugh1', 0.5], ['nComb', 1], ['nStretch2', 0.4, 'm']] };
const SIEDZI = { petle: [['', 2], ['nSit2', 1], ['nSit3', 1], ['nSit4', 1], ['nSit5', 1], ['nSit10', 1], ['nSit11', 1], ['nSit12', 1], ['nSit13', 1], ['nSit14', 1], ['nSit15', 0.6], ['qSit', 0.8], ['nSitThink', 0.6]], epizody: [] };
const SIEDZI_MOWI = { petle: [['', 2], ['nSitA', 2], ['qSitTalk', 1.5], ['nSit3', 1], ['nSit11', 1]], epizody: [] };
const MIEJSCA = { idle: STOI, wait: STOI, hip: STOI, crossed: { petle: [['', 2], ['sFoldS', 1.5], ['nWaitE', 0.8]], epizody: STOI.epizody }, listen: SLUCHA, talk: ROZMOWA, sit: SIEDZI, sitLegs: SIEDZI, sitBack: SIEDZI, sitTalk: SIEDZI_MOWI, call: DZWONI, phone: PISZE }, NOSZONE = ['cap', 'sun', 'hat', 'phones', 'backpack', 'glasses'];
const dla = (l, wiek) => l.filter(([k, , q]) => (!k || SPIS.has(k)) && (!q || (q === 'd' ? wiek < 0.3 : q === 's' ? wiek > 0.7 : wiek > 0.2))), wybierz = (l, u) => { let sum = 0; for (const q of l) sum += q[1]; u *= sum; for (const q of l) if ((u -= q[1]) < 0) return q[0]; return ''; };

// Raz przy starcie: każde miejsce bez rzeczy w ręku i bez psa dostaje swoje pętle. Sąsiedzi nie dostają tej samej.
export function przydziel(spots) {
  const last = []; for (const s of spots) { const M = MIEJSCA[s.clip]; if (!M || s.rola || s.dog || s.opt?.inside || (s.opt?.with ?? []).some((q) => !NOSZONE.includes(q) && !(q === 'phone' && (M === DZWONI || M === PISZE)))) continue; const wiek = s.opt?.age ?? 0.4, L = dla(M.petle, wiek), a = wybierz(L, los(s.seed, 41)); let b = wybierz(L.filter((q) => q[0] !== a), los(s.seed, 42)), c = a; if (c && last.includes(c)) { c = b; b = a; } if (c) { last.push(c); if (last.length > 6) last.shift(); } const chodzi = (k) => k && !SPIS.get(k).seat && !SPIS.get(k).fixed; /* w tym ruchu stopy zmieniają miejsce, więc przejścia by się ślizgały: zostaje sam */ if (chodzi(b)) b = ''; s.zach = { petle: [c, chodzi(c) ? c : b], epizody: chodzi(c) ? [] : dla(M.epizody, wiek), co: 9 + 22 * los(s.seed, 43), tempo: (wiek > 0.7 ? 0.84 : wiek < 0.2 ? 1.1 : 0.97) * (0.92 + 0.16 * los(s.seed, 44)) }; }
}
const wiersz = (q, p, t) => { const c = CLIPS[q.c]; return q.t0 === null ? rowOf(q.c, (q.c === p.spot.clip ? t / (c.dur * (0.9 + 0.2 * (p.shift % 1))) : (t * p.spot.zach.tempo) / c.dur) + p.shift) /* ruch miejsca w tej samej fazie co w idlers.js i odskok-widok.js */ : c.row + 0.5 + Math.min(1, Math.max(0, ((t - q.t0) * p.spot.zach.tempo) / c.dur)) * c.n; };
const id = (p, c) => (c && jest(c) && !(c === 'sBackS' && p.who?.slots?.has(SLOT.backpack)) ? c : p.spot.clip); // z plecakiem nie założy rąk za plecy
// Klatka osoby; false = to miejsce nie ma zachowań i rusza się po staremu.
export function zachowanie(p, dt, t) {
  const Z = p.spot.zach; if (!Z) return false; let z = p.zach;
  if (!z || z.spot !== p.spot || t - z.t > 0.3) { // nowa osoba albo powrót po rozmowie lub odskoku: wtedy zaczyna od ruchu miejsca, w którym stoi, i przechodzi do swojego
    const c = id(p, Z.petle[0]), wraca = p.byl === p.spot && c !== p.spot.clip; z = p.zach = { spot: p.spot, od: { c: wraca ? p.spot.clip : c, t0: null }, do: wraca ? { c, t0: null } : null, k: 0, nr: 0, kiedy: t + Z.co * (0.3 + los(p.shift, 45)), ostatni: '', t }; p.byl = p.spot;
  }
  z.t = t;
  if (z.do) { z.k += dt / DLUGO; if (z.k >= 1) { z.od = z.do; z.do = null; z.k = 0; } }
  if (!z.do) {
    if (z.od.t0 !== null) { if ((t - z.od.t0) * Z.tempo > CLIPS[z.od.c].dur - DLUGO) { z.do = { c: id(p, Z.petle[z.nr % 2]), t0: null }; z.kiedy = t + Z.co * (0.6 + 0.8 * Math.random()); } }
    else if (t > z.kiedy) { const E = Z.epizody.filter((q) => q[0] !== z.ostatni && jest(q[0])); if (E.length && Math.random() < 0.7) { const c = wybierz(E, Math.random()); z.ostatni = c; z.do = { c, t0: t }; } else { const c = id(p, Z.petle[++z.nr % 2]); if (c !== z.od.c) z.do = { c, t0: null }; } z.kiedy = t + Z.co * (0.6 + 0.8 * Math.random()); }
  }
  p.rowA = wiersz(z.od, p, t); if (z.do) { p.rowB = wiersz(z.do, p, t); p.mix = ease(Math.min(1, z.k)); } else { p.rowB = p.rowA; p.mix = 0; } return true;
}
// Zanim ktoś zacznie rozmowę z dźwiękiem, wraca do ruchu swojego miejsca. true = już wrócił i można go przejąć.
export function wroc(p, dt, t) {
  const z = p.zach; if (!z || z.spot !== p.spot) return true; const c = p.spot.clip; if (!z.do && z.od.c === c && z.od.t0 === null) { p.zach = null; return true; }
  const swoj = (q) => q.c === c && q.t0 === null; // trwające przejście trzeba dokończyć albo zawrócić, bo podmiana w połowie to skok
  if (!z.do) { z.k = 0; z.do = { c, t0: null }; } else if (!swoj(z.do)) { if (swoj(z.od)) { [z.od, z.do] = [z.do, z.od]; z.k = 1 - z.k; } else { z.k = Math.min(1, z.k + dt / 0.25); p.rowA = wiersz(z.od, p, t); p.rowB = wiersz(z.do, p, t); p.mix = ease(z.k); if (z.k >= 1) { z.od = z.do; z.do = null; } return false; } }
  z.k += dt / 0.35; if (z.k >= 1) { p.zach = null; return true; } p.rowA = wiersz(z.od, p, t); p.rowB = wiersz(z.do, p, t); p.mix = ease(z.k); return false;
}

// Jak stoi przechodzień, gdy czeka na światłach, na przystanku albo przed kimś. Tylko ruchy, w których stopy stoją w stałym miejscu (`fixed`), bo wchodzi w nie prosto z kroku. `chod` = nagrany chód tej osoby.
const POSTOJ = [['', 1.5], ['nIdle1', 1.5], ['nShift', 1.5], ['nWaitE', 0.7], ['nWaitA', 1], ['nWalk82', 1.5], ['sPocketS', 1.6], ['sFoldS', 1], ['sAkimboS', 0.5]], PARA = { sPocket: 'sPocketS', sBack: 'sBackS', sFold: 'sFoldS' };
export function postoj(seed, { woman, old, bag }, chod) { const k = PARA[chod]; if (k && SPIS.has(k)) return k; const L = POSTOJ.filter(([c]) => !c || (SPIS.has(c) && (!bag || c !== 'sBackS'))); if (woman && SPIS.has('nWaitG')) L.push(['nWaitG', 1.2]); if (!bag && SPIS.has('sBackS')) L.push(['sBackS', old ? 2 : 0.5]); return wybierz(L, los(seed, 46)) || null; }
