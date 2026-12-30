// Triki w grze w S.K.A.T.E.: jeden zapis dla ustawiania, powtarzania, trudności i pilota. Bez three.js i bez DOM.
// Trik: { flip: klucz z FLIPS albo null, half: połówki obrotu ciała (dodatnie frontside, ujemne backside), nollie, sw }. Klucz tekstowy, np. 'sw no 1 kick', służy do porównań i statystyk.
import { FLIPS, describeAir, howto } from '../../skate/tricks.js';

export const PROSTE = ['kick', 'heel', 'shove', 'varial', 'tre']; // tyle flipów ma sterowanie proste (klawisze trików)
// Trudność 1–10 w tej samej skali co siła skatera: przy równych szansa na ustanie wynosi połowę.
export const TRUDNOSC = { ollie: 0.6, shove: 2.2, fshove: 2.6, kick: 3, heel: 3.3, varial: 4, vheel: 4.6, shove360: 4.8, fshove360: 5.2, hard: 5.6, inward: 5.6, tre: 5.8, laser: 7, inward360: 7.6, hard360: 7.8 };
const OBROT = { 0: 0, 1: 1.1, 2: 3.2 }, NOLLIE = 1.5, SWITCH = 1.6;
export const T = (flip = null, half = 0, o = {}) => ({ flip: flip === 'ollie' ? null : flip, half, nollie: !!o.nollie, sw: !!o.sw });
export const klucz = (t) => [t.sw && 'sw', t.nollie && 'no', t.half || '', t.flip ?? 'ollie'].filter(Boolean).join(' ');
export const zKlucza = (k) => { const c = k.split(' '), h = c.map(Number).find((n) => n); return T(c.at(-1), h ?? 0, { sw: c.includes('sw'), nollie: c.includes('no') }); };
export const ten = (a, b) => klucz(a) === klucz(b);
export const trudnosc = (t) => Math.min(10, TRUDNOSC[t.flip ?? 'ollie'] + OBROT[Math.abs(t.half)] + (t.half < 0 && t.flip ? 0.3 : 0) + (t.nollie ? NOLLIE : 0) + (t.sw ? SWITCH : 0));
// Nazwa taka sama jak na ekranie po lądowaniu, bo robi ją ta sama funkcja.
export const nazwa = (t) => describeAir({ half: t.half, sw: false, flips: t.flip ? [{ type: t.flip, turns: 1 }] : [], height: 1, popped: true, ramped: false, nollie: t.nollie, other: t.sw }).names.join(' ');
export const popis = (n) => (/^[A-Z]{2}/.test(n) ? n : n[0].toLowerCase() + n.slice(1)); // w środku zdania

// Zdarzenie `land` z fizyki deski → { trik } albo { nie: powód }, gdy to nie był jeden trik z płaskiego.
export function zLadowania({ names = [], ids = [] }) {
  const flipy = ids.filter((i) => FLIPS[i]), n = names[0] ?? '', obroty = ids.filter((i) => /^(fs180|bs180|spin\d+)$/.test(i));
  if (!names.length) return { nie: 'nic' }; if (ids.includes('air')) return { nie: 'rampa' };
  if (names.some((q) => /slide|grind|50-50|5-0/i.test(q))) return { nie: 'slizg' };
  if (/double|\d× /i.test(names.join(' ')) || flipy.length > 1 || ids.includes('grab') || (obroty[0] && !['fs180', 'bs180', 'spin360'].includes(obroty[0]))) return { nie: 'cyrk' };
  if (!flipy.length && !obroty.length && !ids.includes('ollie')) return { nie: ids.includes('nollie') ? null : 'nic', ...(ids.includes('nollie') ? { trik: T(null, 0, { nollie: true, sw: /^Switch/.test(n) }) } : {}) };
  const strona = /frontside/i.test(n) ? 1 : -1; return { trik: T(flipy[0] ?? null, !obroty.length ? 0 : strona * (obroty[0] === 'spin360' ? 2 : 1), { nollie: ids.includes('nollie'), sw: /^Switch/.test(n) }) };
}

// Czy gracz ma jak zrobić ten trik swoim sterowaniem.
export const mozliwy = (t, proste) => !proste || (!t.nollie && (!t.flip || PROSTE.includes(t.flip)));
// Podpowiedź na kartę: najpierw deska, potem obrót. L to nazwy przycisków, m to strona stóp (session.js).
export function jak(t, L, m = 1) {
  const o = Math.abs(t.half) === 2 ? 'spin360' : t.half > 0 ? 'fs180' : t.half < 0 ? 'bs180' : null, l = [];
  if (t.sw) l.push('Startujesz tyłem do zwykłego ustawienia.'); if (t.nollie) l.push(howto('nollie', L, m)); if (t.flip) l.push(howto(t.flip, L, m) || `Zrób gest z rysunku: ${FLIPS[t.flip].name}.`); else if (!o && !t.nollie) l.push(howto('ollie', L, m)); if (o) l.push(howto(o, L, m)); return l.join(' ');
}
export const ksztalt = (t) => t.flip ?? (t.nollie ? 'nollie' : 'ollie');

// Wszystkie triki, jakie ktoś może ustawić, od najłatwiejszych.
export const WSZYSTKIE = [null, ...Object.keys(FLIPS)].flatMap((f) => [0, 1, -1, 2, -2].flatMap((h) => [{}, { nollie: true }, { sw: true }, { sw: true, nollie: true }].map((o) => T(f, h, o)))).filter((t) => (Math.abs(t.half) < 2 || !t.flip || ['kick', 'heel', 'shove'].includes(t.flip))).sort((a, b) => trudnosc(a) - trudnosc(b));
