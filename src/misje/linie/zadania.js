// Linie na spotach: gdzie się zaczynają, którędy biegną i jakie triki trzeba na nich zrobić, jeden za drugim. Bez three.js i bez DOM.
// Jeden opis służy pilotowi (prowadzący skater i scripts/linie-test.mjs) i sprawdzaniu gracza (Proba), więc zadanie, które przechodzi test, na pewno da się przejechać.
// Linia: `os` osie spotu, `droga` [[u, v], …], `triki` dla pilota (film/pilot.js; `u` = miejsce wybicia, od początku drogi), a w nich `krok`: to, co musi wylądować gracz (zapis z skejt/triki.js). Trik bez `krok` należy do poprzedniego kroku.
// `tyl`: ile metrów za kredą staje gracz przeniesiony z Map (domyślnie 3).
// `trud` 1–3 ustala nagrodę i barwę toru (TRUD w skate/spots.js), `za`: kto jedzie przodem.
// Nowa linia = wpis w `OPISY`, potem npm run test:linie. Między lądowaniem a następnym wybiciem mają być najwyżej 2 s, bo linie mają być gęste (życzenie Tadeusza).
import { GRANIT, LAWA, MUREK } from '../../landmarks/palac-plac.js';
import { MEBLE } from '../../landmarks/plac-meble.js';
import { SPOTY, osie } from '../../landmarks/spoty.js';
import { naBudowe, zBudowy } from '../../landmarks/budowa-tr.js';
import { TRUD } from '../../skate/spots.js';
import { FLIPS, GRINDS } from '../../skate/tricks.js';
import { Droga } from '../film/pilot.js';
import { S, T, jak, ksztalt, nazwa } from '../skejt/triki.js';

const { cos, sin, atan2, hypot, max } = Math, ZA_POZNO = 5, PO_LADOWANIU = 9, OBOK = 9, ROZBIEG = 7, ROZPED = 20; // metry
const flip = (u, co) => ({ u, co, krok: T(co) }), slizg = (u, na, rodzaj, o = {}) => ({ u, co: 'slizg', na, krok: S(rodzaj, { flip: o.flip, wy: o.flip2 }), ...o });
export const os = (x, z, k) => ({ w: (u, v = 0) => [x + u * cos(k) - v * sin(k), z + u * sin(k) + v * cos(k)] });
export const spot = (id) => osie(SPOTY.find((q) => q.id === id));
// Długa rurka przy trawniku na placu Centralnym (powstaje w furnishPlac, więc osie liczymy dopiero po applyLandmarks).
export function rurka() { const [a, b] = MEBLE.rurki.flatMap((r) => r.p.slice(1).map((q, i) => [r.p[i], q])).filter(([p, q]) => hypot(q[0] - p[0], q[1] - p[1]) > 24)[0], k = atan2(b[1] - a[1], b[0] - a[0]), c = cos(k), s = sin(k); return { w: (u, v) => [a[0] + u * c - v * s, a[1] + u * s + v * c] }; }

const OPISY = () => [
  { id: 'palac', trud: 3, nazwa: 'Linia pod Pałacem', gdzie: 'długi murek na placu Defilad', os: MUREK, tempo: 5.8, droga: [[-40, 2], [-22, 2], [-13, 1.25], [8, 1.4], [16, 2], [40, 2]],
    triki: [flip(-24.5, 'kick'), slizg(-13.6, [-7, 0.55], 'nosegrind', { koniec: 'nose', flip: 'heel', zejdz: 4, flip2: 'kick' }), flip(5, 'tre'), flip(14.3, 'heel')] },
  { id: 'rurka', trud: 2, nazwa: 'Dwa razy ta sama rurka', gdzie: 'rurka przy trawniku, plac Centralny', os: rurka(), tyl: 0.8, tempo: 5.6, droga: [[-22, -1.4], [-8, -1.4], [0, -0.85], [10, -0.9], [16, -0.7], [45, -1]],
    triki: [flip(-10.5, 'kick'), slizg(-0.6, [5, 0], 'tailslide', { skos: 1, zejdz: 3, flip2: 'shove' }), slizg(15.2, [19.2, 0], 'nosegrind', { koniec: 'nose', zejdz: 3, flip2: 'kick' }), flip(29.7, 'tre')] },
  { id: 'maluch', trud: 2, nazwa: 'Nad maluchem', gdzie: 'spot z maluchem', os: spot('przeskok'), tyl: 1.6, tempo: 6.3, droga: [[-30, 0], [4, 0], [8, 1.5], [24, 2]],
    triki: [flip(-20.5, 'shove'), flip(-11.2, 'heel'), { ...flip(-1.1, 'kick'), nad: [0.5, 3.2], dopisek: 'nad maluchem' }, flip(6.6, 'tre')] },
  { id: 'fortepian', trud: 2, nazwa: 'Koncert na dwie krawędzie', gdzie: 'fortepian na ulicy', os: spot('fortepian'), tempo: 6.3, droga: [[-34, -1.6], [-6, -1.6], [-4, -1.5], [6, -1.6], [20, -1.6]],
    triki: [flip(-24.8, 'kick'), flip(-15.6, 'heel'), { ...slizg(-6, [-2.8, -1.12], 'nosegrind', { koniec: 'nose', zejdz: 1.6 }), ids: ['nosegrind', '5050', 'shove'], tytul: 'Nosegrind, 50-50, pop shove-it out', potem: 'Z klawiszy zjedź prosto na podest, stań na nim w 50-50 i zeskocz z pop shove-item.' }, { u: 1, co: 'slizg', na: [3, -1.35], zejdz: 0.8, flip2: 'shove' }] },
  { id: 'budowa', trud: 3, nazwa: 'Przejazd przez budowę', gdzie: 'belka i schody z rurką, budowa teatru', os: { w: naBudowe, l: zBudowy }, tempo: 5.8, droga: [[-139, 42.75], [-121, 42.75], [-107, 42.6], [-100, 42.9], [-86, 42.75]],
    triki: [flip(-129, 'kick'), slizg(-118.2, [-114.2, 43.24], '5050', { zejdz: 3.5, flip2: 'heel' }), { ...slizg(-98, [-94.6, 41.95], 'boardslide', { skos: 1, zejdz: 1.5, flip2: 'shove' }), ids: [['boardslide', 'lipslide'], 'shove'], /* który to z dwóch, zależy tylko od tego, z której strony deska wejdzie na rurkę */ tytul: 'Boardslide na rurce, pop shove-it out' }] },
  { id: 'igla', trud: 2, nazwa: 'Jedź za Igłą', gdzie: 'granitowa krawędź przy Pałacu', za: 'igla', os: GRANIT, tempo: 5.6, droga: [[-39, -1.5], [-16, -1.5], [-8, -1], [2, -1], [8, -1.4], [42, -1.4]],
    triki: [flip(-28.5, 'kick'), flip(-19.3, 'varial'), slizg(-9, [-4, -0.2], '5050', { flip: 'heel', zejdz: 3 }), flip(4.8, 'tre'), flip(14, 'shove'), flip(23.2, 'heel')] },
  { id: 'kluska', trud: 1, nazwa: 'Rozgrzewka za Kluską', gdzie: 'alejka na placu Centralnym', za: 'kluska', tyl: 1, os: os(138.9, -54.3, atan2(12.8, 4.7)), tempo: 5.6, droga: [[-31, 1.6], [46, 1.6]],
    triki: [flip(-20.8, 'shove'), flip(-11, 'kick'), flip(-1.2, 'heel'), flip(8.6, 'fshove')] },
  { id: 'fela', trud: 1, nazwa: 'Przez ławę za Felą', gdzie: 'ława na placu przed Pałacem', za: 'fela', os: { w: (u, v) => LAWA.w(-u, v) }, tempo: 5.8, droga: [[-31, 1.2], [20, 1.2]],
    triki: [flip(-23.6, 'kick'), flip(-14.2, 'shove'), slizg(-4.4, [-0.5, 0.25], '5050', { zejdz: 0.7 }), flip(4.8, 'heel')] },
  { id: 'gwozdz', trud: 2, nazwa: 'Wystawa za Gwoździem', gdzie: 'plansze w Pasażu Wiecha', za: 'gwozdz', os: spot('wystawa'), tempo: 5.9, droga: [[-30, -1], [-13, -1], [-6, -0.7], [6, -0.7], [30, -0.7]],
    triki: [flip(-21.3, 'heel'), slizg(-8.8, [-5.6, -0.32], 'nosegrind', { koniec: 'nose', zejdz: 0.52, flip2: 'kick' }), flip(6.7, 'varial'), flip(15.8, 'tre')] },
  { id: 'rysa', trud: 2, nazwa: 'Niska rurka za Rysą', gdzie: 'plan filmowy przy Pałacu', za: 'rysa', os: spot('plan-filmowy'), tempo: 5.8, droga: [[-30, -1.35], [-14, -1.35], [-5, -0.75], [5, -0.75], [30, -1.15]],
    triki: [flip(-17.1, 'varial'), { ...slizg(-6.9, [-2.5, -0.31], 'boardslide', { skos: -1, zejdz: 2.1, flip2: 'shove' }), ids: [['boardslide', 'lipslide'], 'shove'], tytul: 'Boardslide, pop shove-it out' }, flip(8.2, 'kick'), flip(17.4, 'tre')] },
  { id: 'mlody', trud: 3, nazwa: 'Młody i szyna', gdzie: 'wymiana torów', za: 'mlody', os: spot('torowisko'), tempo: 6.1, droga: [[-28, 1.4], [-13, 1.4], [-7, 1.1], [8, 1.1], [25, 1.2]],
    triki: [flip(-18.8, 'hard'), slizg(-10.15, [-5, 0.75], 'nosegrind', { koniec: 'nose', flip: 'kick', zejdz: 5.4, flip2: 'heel' }), flip(6.2, 'laser')] },
  { id: 'pestka', trud: 3, nazwa: 'Pestka nie czeka', gdzie: 'długi murek na placu Defilad, w drugą stronę', za: 'pestka', os: { w: (u, v) => MUREK.w(-u, v) }, tempo: 6.1, droga: [[-44, 2.1], [-20, 2.1], [-10, 1.45], [5, 1.45], [14, 2], [44, 2]],
    triki: [flip(-30.8, 'inward'), flip(-21.8, 'tre'), slizg(-10.6, [-4.75, 0.55], '5050', { flip: 'varial', zejdz: 3.9, flip2: 'tre' }), flip(7.7, 'hard'), flip(17, 'laser'), flip(26.4, 'inward360')] },
];

let gotowe = null;
export const linie = () => (gotowe ??= OPISY().map(zrob));
// O ile prowadzący może zwolnić (0–1), gdy gracz został z tyłu. Przed krawędzią wraca do pełnego tempa, bo przy wolnym najeździe nie doleciałby na nią.
export const zwolnij = (pilot, ile) => (pilot.trasa.triki.slice(pilot.nr, pilot.nr + 2).some((q) => q.na && q.s - pilot.m < ROZPED) ? 0 : ile);
export function zrob(L) {
    const w = (p) => L.os.w(...p), droga = L.droga.map(w), D = new Droga(droga), u0 = L.droga[0][0], od = (u) => u - u0, triki = L.triki.map(({ u, krok, nad, dopisek, ids, tytul, potem, ...t }) => ({ ...t, s: od(u), ...(t.na && { na: w(t.na) }) }));
    const kroki = L.triki.filter((t) => t.krok).map((t) => { const z = t.krok; return { z, s: od(t.u), ids: t.ids ?? [z.flip, z.slizg, z.wy].filter(Boolean), na: t.na ? D.metr(...w(t.na)) : null, nad: t.nad?.map(od) ?? null, nazwa: t.tytul ?? [nazwa(z), t.dopisek].filter(Boolean).join(' '), jak: (lab, m) => [jak(z, lab, m), t.nad && 'Wybij się tuż przed przeszkodą.', t.potem].filter(Boolean).join(' '), ksztalt: ksztalt(z) }; });
    const start = D.punkt(L.za ? -ROZBIEG : 0), [zl, pkt] = TRUD[L.trud].linia; return { ...L, zl, pkt, trasa: { droga, tempo: L.tempo, triki }, kroki, start, kurs: D.kat(0), lider: L.za ? droga[0] : null };
}

// Sprawdza przejazd gracza: triki we właściwej kolejności i bez pustych metrów. Dostaje zdarzenia fizyki deski i położenie co klatkę, oddaje { typ: 'krok' | 'koniec' | 'pudlo', czemu }.
const moje = (ids) => ids.filter((i) => FLIPS[i] || GRINDS[i]), pudlo = (czemu) => ({ typ: 'pudlo', czemu });
export class Proba {
  constructor(L) { this.L = L; this.droga = new Droga(L.trasa.droga); this.start(); }
  start() { Object.assign(this, { nr: 0, m: 0, lad: 0, pop: null, slizg: null, bylo: 0, licz: 0, koniec: false }); }
  get krokTeraz() { return this.L.kroki[this.nr] ?? null; }
  gdzie(s) { return (this.m = this.droga.metr(s.x, s.z, this.m)); }
  // Najdalsze miejsce, z którego jeszcze można się wybić. Liczy się też od lądowania, żeby szybki przejazd nie zabierał czasu na przygotowanie.
  get granica() { const K = this.krokTeraz; return K.na !== null ? K.na + 6 : K.nad ? K.nad[0] : max(K.s + ZA_POZNO, this.lad + PO_LADOWANIU); }
  klatka(s) {
    if (this.koniec || s.state !== 'roll') return null; const m = this.gdzie(s), K = this.krokTeraz, [x, z] = this.droga.punkt(m); if (hypot(s.x - x, s.z - z) > OBOK) return this.stop(pudlo('Zjechałeś z linii.'));
    return m > this.granica ? this.stop(pudlo(K.na !== null ? 'Krawędź została z tyłu.' : K.nad ? 'Maluch został bez triku.' : `Za późno na ${nazwaWBierniku(K)}.`)) : null;
  }
  stop(r) { this.koniec = true; return r; }
  zdarzenie(t, d, s) {
    if (this.koniec) return null; if (t === 'bail') return this.stop(pudlo('')); if (t === 'pop') { if (!this.slizg) this.pop = this.gdzie(s); return null; } if (t === 'grind') { if (!d.swap) this.slizg ??= [this.gdzie(s), !!d.kerb]; return null; }
    if (t === 'link') { this.bylo = this.licz; return null; } // manual albo revert po lądowaniu: następne `land` powtórzy triki, które już policzyliśmy
    if (t !== 'land') return null; const m = this.gdzie(s), l = moje(d.ids ?? []), nowe = l.slice(this.bylo), K = this.krokTeraz, sl = this.slizg, p = this.pop; this.licz = l.length; this.bylo = 0; this.pop = this.slizg = null; if (!nowe.length) return null; // samo ollie albo manual nic nie kosztuje
    let i = 0; for (const id of nowe) if (id === K.ids[i] || (Array.isArray(K.ids[i]) && K.ids[i].includes(id))) i++; const flipy = (q) => q.filter((id) => FLIPS[id]).length;
    if (i < K.ids.length || flipy(nowe) > flipy(K.ids) || (K.na === null && sl)) return this.stop(pudlo(`To był ${(d.names ?? []).join(' + ') || 'inny trik'}.`)); if (K.na !== null && (!sl || sl[1] || sl[0] < K.na - 7 || sl[0] > K.na + 8)) return this.stop(pudlo('Ślizg nie na tej krawędzi.'));
    if (K.nad && !(p !== null && p < K.nad[0] + 0.6 && m > K.nad[1])) return this.stop(pudlo('To nie był lot nad maluchem.')); this.lad = m; this.nr++; if (this.nr < this.L.kroki.length) return { typ: 'krok' }; return this.stop({ typ: 'koniec' });
  }
}
const nazwaWBierniku = (K) => { const n = K.nazwa; return n[0] === '3' ? n : n[0].toLowerCase() + n.slice(1); };
export const ZWOLNIJ = 0.35; // największe zwolnienie prowadzącego, gdy gracz zostaje z tyłu
// Dla goTo: tuż za kredą, twarzą w stronę linii.
export const startLinii = (id) => { const L = linie().find((q) => q.id === id) ?? linie()[0], a = L.kurs; return [L.start[0] + sin(a) * (L.tyl ?? 3), L.start[1] + cos(a) * (L.tyl ?? 3), (-a * 180) / Math.PI, -14]; };
