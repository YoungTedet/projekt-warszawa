// Triki w grze w S.K.A.T.E.: jeden zapis dla ustawiania, powtarzania, trudności i pilota. Bez three.js i bez DOM.
// Zadanie to jeden trik albo linia: tablica do trzech kawałków. Kawałek jest trikiem w powietrzu albo ślizgiem.
// Ślizg: { slizg: klucz z GRINDS, flip: przed wejściem, half i wy: obrót i flip przy zeskoku, na: null (przeszkoda spotu) albo 'belka' }. Klucz np. 'kick>nosegrind>-1 kick'.
// Trik: { flip: klucz z FLIPS albo null, half: połówki obrotu ciała (dodatnie frontside, ujemne backside), nollie, sw }. Klucz tekstowy, np. 'sw no 1 kick', służy do porównań i statystyk.
import { FLIPS, GRINDS, describeAir, howto } from '../../skate/tricks.js';

export const PROSTE = ['kick', 'heel', 'shove', 'varial', 'tre']; // tyle flipów ma sterowanie proste (klawisze trików)
// Trudność 1–10 w tej samej skali co siła skatera: przy równych szansa na ustanie wynosi połowę.
export const TRUDNOSC = { ollie: 0.6, shove: 2.2, fshove: 2.6, kick: 3, heel: 3.3, varial: 4, vheel: 4.6, shove360: 4.8, fshove360: 5.2, hard: 5.6, inward: 5.6, tre: 5.8, laser: 7, inward360: 7.6, hard360: 7.8 };
const OBROT = { 0: 0, 1: 1.1, 2: 3.2 }, NOLLIE = 1.5, SWITCH = 1.6;
export const T = (flip = null, half = 0, o = {}) => ({ flip: flip === 'ollie' ? null : flip, half, nollie: !!o.nollie, sw: !!o.sw });
export const S = (slizg, o = {}) => ({ slizg, flip: o.flip ?? null, half: o.half ?? 0, wy: o.wy ?? null, na: o.na ?? null });
export const przez = (t) => ({ ...t, przez: true }); // trik przelatuje nad całymi schodami
export const lista = (z) => (Array.isArray(z) ? z : [z]);
const klucz1 = (t) => (t.slizg ? `${t.na ? `${t.na}:` : ''}${t.flip ?? ''}>${t.slizg}>${[t.half || '', t.wy].filter(Boolean).join(' ')}` : [t.przez && 'schody', t.sw && 'sw', t.nollie && 'no', t.half || '', t.flip ?? 'ollie'].filter(Boolean).join(' '));
export const klucz = (z) => lista(z).map(klucz1).join(' + ');
const obroty = (l) => l.map(Number).find((n) => n) ?? 0;
const zKlucza1 = (k) => { if (k.includes('>')) { const [a, g, w] = k.split('>'), [na, flip] = a.includes(':') ? a.split(':') : [null, a], c = w.split(' ').filter(Boolean); return S(g, { flip: flip || null, na, half: obroty(c), wy: c.find((q) => FLIPS[q]) ?? null }); } const c = k.split(' '), t = T(c.at(-1), obroty(c), { sw: c.includes('sw'), nollie: c.includes('no') }); return c.includes('schody') ? przez(t) : t; };
export const zKlucza = (k) => { const l = k.split(' + ').map(zKlucza1); return l.length > 1 ? l : l[0]; };
export const ten = (a, b) => klucz(a) === klucz(b);
// Trudność ślizgu i dopłaty: za flip przed wejściem, za zeskok z flipem i obrotem, za skok nad schodami. W linii liczy się najtrudniejszy kawałek i dopłata za resztę.
export const SLIZG = { '5050': 1.8, '50': 2.9, nosegrind: 3.4, boardslide: 2.6, lipslide: 3.6, noseslide: 2.8, tailslide: 3.9 };
const trudnosc1 = (t) => (t.slizg ? SLIZG[t.slizg] + (t.na ? -0.2 : 0) + (t.flip ? 1.2 + TRUDNOSC[t.flip] * 0.5 : 0) + (t.wy ? 0.7 + TRUDNOSC[t.wy] * 0.45 : 0) + (t.half ? 0.9 : 0) : TRUDNOSC[t.flip ?? 'ollie'] + OBROT[Math.abs(t.half)] + (t.half < 0 && t.flip ? 0.3 : 0) + (t.nollie ? NOLLIE : 0) + (t.sw ? SWITCH : 0) + (t.przez ? 1.1 : 0));
export const trudnosc = (z) => { const l = lista(z).map(trudnosc1).sort((a, b) => b - a); return Math.min(10, l[0] + l.slice(1).reduce((s, d) => s + 0.35 + d * 0.22, 0)); };
// Nazwa triku taka sama jak na ekranie po lądowaniu, bo robi ją ta sama funkcja; przy ślizgu zeskok ma dopisek „out”, tak jak mówią skaterzy.
const wielka = (n) => n[0].toUpperCase() + n.slice(1), wPowietrzu = (t) => describeAir({ half: t.half, sw: false, flips: t.flip ? [{ type: t.flip, turns: 1 }] : [], height: 1, popped: true, ramped: false, nollie: t.nollie, other: t.sw }).names.join(' ');
const nazwa1 = (t) => (t.slizg ? `${wielka([t.flip && FLIPS[t.flip].name, GRINDS[t.slizg].name].filter(Boolean).join(' '))}${t.na === 'belka' ? ' na belce' : ''}${t.half || t.wy ? `, ${popis(wPowietrzu(T(t.wy, t.half)).replace(/ 180 (?=\S)/, ' '))} out` : ''}` : `${wPowietrzu(t)}${t.przez ? ' przez schody' : ''}`);
export const popis = (n) => (/^[A-Z]{2}/.test(n) ? n : n[0].toLowerCase() + n.slice(1)); // w środku zdania
export const nazwa = (z) => lista(z).map((t, i) => (i ? popis(nazwa1(t)) : nazwa1(t))).join(' + ');

// Zdarzenie `land` z fizyki deski → { trik } albo { nie: powód }, gdy to nie był jeden trik. przez: czy lot szedł nad schodami, na: na czym był ślizg (null = przeszkoda spotu, 'belka', false = coś poza spotem).
// Ślizg oddaje też `rodzaje`: wszystkie ustawienia deski po drodze, bo powtórka liczy się także po zmianie w trakcie.
export function zLadowania({ names = [], ids = [] }, { przez: nad = false, na = null } = {}) {
  if (!names.length) return { nie: 'nic' }; const g = ids.findIndex((i) => GRINDS[i]);
  if (g >= 0) {
    if (na === false) return { nie: 'poza' }; const k = ids.findLastIndex((i) => GRINDS[i]), przed = ids.slice(0, g), po = ids.slice(k + 1), f1 = przed.filter((i) => FLIPS[i]), f2 = po.filter((i) => FLIPS[i]), o = po.find((i) => /^(fs180|bs180|spin\d+)$/.test(i));
    if (/double|\d× /i.test(names.join(' ')) || f1.length > 1 || f2.length > 1 || przed.some((i) => /180|spin/.test(i)) || ids.includes('grab') || (o && !/180$/.test(o)) || po.includes('spin180')) return { nie: 'cyrk' };
    return { trik: S(ids[k], { flip: f1[0], wy: f2[0], half: o ? (o === 'fs180' ? 1 : -1) : 0, na }), rodzaje: ids.filter((i) => GRINDS[i]) };
  }
  if (ids.includes('air') && !nad) return { nie: 'rampa' }; const flipy = ids.filter((i) => FLIPS[i]), n = names[0] ?? '', obr = ids.filter((i) => /^(fs180|bs180|spin\d+)$/i.test(i)), w = (t) => ({ trik: nad ? przez(t) : t });
  if (/double|\d× /i.test(names.join(' ')) || flipy.length > 1 || ids.includes('grab') || (obr[0] && !['fs180', 'bs180', 'spin360'].includes(obr[0]))) return { nie: 'cyrk' };
  if (!flipy.length && !obr.length && !ids.includes('ollie')) return ids.includes('nollie') ? w(T(null, 0, { nollie: true, sw: /^Switch/.test(n) })) : { nie: 'nic' };
  const strona = /frontside/i.test(n) ? 1 : -1; return w(T(flipy[0] ?? null, !obr.length ? 0 : strona * (obr[0] === 'spin360' ? 2 : 1), { nollie: ids.includes('nollie'), sw: /^Switch/.test(n) }));
}
// Czy wylądowany kawałek to ten, który trzeba było powtórzyć.
export const pasuje = (t, r) => ten(t, r.trik) || (!!t.slizg && !!r.rodzaje?.includes(t.slizg) && klucz({ ...r.trik, slizg: t.slizg }) === klucz(t));
export const samoOllie = (t) => !t.slizg && !t.flip && !t.half && !t.przez; // podskok przed trikiem nic nie znaczy

// Czy gracz ma jak zrobić ten trik swoim sterowaniem.
export const mozliwy = (z, proste) => !proste || lista(z).every((t) => !t.nollie && [t.flip, t.wy].every((f) => !f || PROSTE.includes(f)));
// Podpowiedź na kartę: najpierw deska, potem obrót. L to nazwy przycisków, m to strona stóp (session.js).
export const jak = (z, L, m = 1) => lista(z).map((t, i, l) => `${l.length > 1 ? `${i + 1}. ${nazwa1(t)}: ` : ''}${jak1(t, L, m)}`).join('\n');
const jak1 = (t, L, m) => (t.slizg ? [t.flip && `${howto(t.flip, L, m) || FLIPS[t.flip].name} Zrób to w stronę krawędzi.`, howto(t.slizg, L, m), (t.wy || t.half) && `Zeskok: ${[t.wy && (howto(t.wy, L, m) || FLIPS[t.wy].name), t.half && howto(t.half > 0 ? 'fs180' : 'bs180', L, m)].filter(Boolean).join(' ')}`].filter(Boolean).join(' ') : jakLot(t, L, m) + (t.przez ? ' Wybij się tuż przed pierwszym stopniem.' : ''));
function jakLot(t, L, m) {
  const o = Math.abs(t.half) === 2 ? 'spin360' : t.half > 0 ? 'fs180' : t.half < 0 ? 'bs180' : null, l = [];
  if (t.sw) l.push('Startujesz tyłem do zwykłego ustawienia.'); if (t.nollie) l.push(howto('nollie', L, m)); if (t.flip) l.push(howto(t.flip, L, m) || `Zrób gest z rysunku: ${FLIPS[t.flip].name}.`); else if (!o && !t.nollie) l.push(howto('ollie', L, m)); if (o) l.push(howto(o, L, m)); return l.join(' ');
}
export const ksztalt = (z) => { const t = lista(z)[0]; return t.flip ?? (t.nollie ? 'nollie' : 'ollie'); };

// Wszystkie triki z płaskiego, od najłatwiejszych.
export const WSZYSTKIE = [null, ...Object.keys(FLIPS)].flatMap((f) => [0, 1, -1, 2, -2].flatMap((h) => [{}, { nollie: true }, { sw: true }, { sw: true, nollie: true }].map((o) => T(f, h, o)))).filter((t) => (Math.abs(t.half) < 2 || !t.flip || ['kick', 'heel', 'shove'].includes(t.flip))).sort((a, b) => trudnosc(a) - trudnosc(b));
