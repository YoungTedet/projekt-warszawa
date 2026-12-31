// Linie na spotach: gdzie się zaczynają, którędy biegną i jakie triki trzeba na nich zrobić, jeden za drugim. Bez three.js i bez DOM.
// Jeden opis służy pilotowi (prowadzący skater i scripts/linie-test.mjs) i sprawdzaniu gracza (Proba), więc zadanie, które przechodzi test, na pewno da się przejechać.
// Linia: `os` osie spotu, `droga` [[u, v], …], `triki` dla pilota (film/pilot.js; `u` = miejsce wybicia, od początku drogi), a w nich `krok`: to, co musi wylądować gracz (zapis z skejt/triki.js). Trik bez `krok` należy do poprzedniego kroku.
// `skad`: gdzie staje gracz, gdy miejsce 7 m za prowadzącym jest zajęte.
// `tyl`: ile metrów za kredą staje gracz przeniesiony z Map (domyślnie 3).
// `trud` 1–3 ustala nagrodę i barwę toru (TRUD w skate/spots.js), `za`: kto jedzie przodem.
// Nowa linia = wpis w `OPISY`, potem npm run test:linie. Między lądowaniem a następnym wybiciem mają być najwyżej 2,2 s, bo linie mają być gęste, a większość trików ma być na przeszkodach, nie na płaskim (życzenia Tadeusza).
// `nad`: trik ma przelecieć od pierwszego do drugiego miejsca (auto, stopnie); `wybij` i `brak`: podpowiedź i powód pudła dla takiego kroku.
import { GRANIT, MUREK } from '../../landmarks/palac-plac.js';
import { MEBLE, onPlac } from '../../landmarks/plac-meble.js';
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
  { id: 'palac', trud: 3, nazwa: 'Linia pod Pałacem', gdzie: 'ławka i długi murek na placu Defilad', os: MUREK, tempo: 6.1, droga: [[-52, -3.4], [-37, -3.7], [-31, -3.5], [-19, 0.8], [-13, 1.3], [8, 1.4], [34, 1.8]],
    triki: [slizg(-39.27, [-35.82, -4.3], '5050', { zejdz: 0.43, flip2: 'shove' }), flip(-25.21, 'kick'), slizg(-14.71, [-9.27, 0.55], 'nosegrind', { koniec: 'nose', flip: 'heel', zejdz: 2.03, flip2: 'kick' }), slizg(0.19, [3.72, 0.55], '5050', { zejdz: 1.19, flip2: 'tre' })] },
  { id: 'rurka', trud: 2, nazwa: 'Ławka i dwa razy ta sama rurka', gdzie: 'rurka przy trawniku, plac Centralny', os: rurka(), tyl: 0.8, tempo: 5.5, droga: [[-31, 0.7], [-22.5, 0.5], [-15, -1.4], [-8, -1.4], [0, -0.72], [26, -0.72], [42, -1]],
    triki: [slizg(-14.38, [-11.42, -2.1], '5050', { zejdz: 1.57, flip2: 'kick' }), slizg(-1.89, [2.93, 0], 'tailslide', { skos: 1, koniec: 'tail', zejdz: 2.34, flip2: 'shove' }), slizg(11.39, [14.53, 0], 'nosegrind', { koniec: 'nose', zejdz: 1.31, flip2: 'heel' })] },
  { id: 'maluch', trud: 2, nazwa: 'Nad maluchem', gdzie: 'murek i maluch na ulicy Przeskok', os: spot('przeskok'), tyl: 1.6, tempo: 6.1, droga: [[-30, 0], [-22, -0.15], [-14, -0.15], [-6, 0], [3.5, 0], [9, 0.7], [26, 0.7]],
    triki: [slizg(-21, [-17.07, -1], '5050', { zejdz: 1.4, flip2: 'shove' }), { ...flip(-1.5, 'kick'), nad: [0.5, 3.2], dopisek: 'nad maluchem', brak: 'Maluch został bez triku.' }, flip(11, 'tre')] },
  { id: 'fortepian', trud: 2, nazwa: 'Koncert na trzy krawędzie', gdzie: 'skrzynia i fortepian na ulicy', os: spot('fortepian'), tempo: 6.3, droga: [[-41.5, -1.8], [-24, -1.7], [-6, -1.6], [-4, -1.5], [6, -1.6], [20, -1.6]],
    triki: [flip(-32.96, 'kick'), slizg(-22.49, [-18.96, -1.15], '5050', { zejdz: 1.62, flip2: 'heel' }), { ...slizg(-6, [-2.8, -1.12], 'nosegrind', { koniec: 'nose', zejdz: 1.6 }), ids: ['nosegrind', '5050', 'shove'], tytul: 'Nosegrind, 50-50, pop shove-it out', potem: 'Z klawiszy zjedź prosto na podest, stań na nim w 50-50 i zeskocz z pop shove-item.' }, { u: 1, co: 'slizg', na: [3, -1.35], zejdz: 0.8, flip2: 'shove' }] },
  { id: 'budowa', trud: 3, nazwa: 'Przejazd przez budowę', gdzie: 'belka i schody z rurką, budowa teatru', os: { w: naBudowe, l: zBudowy }, tempo: 5.8, droga: [[-139, 42.75], [-121, 42.75], [-107, 42.6], [-100, 42.9], [-86, 42.75]],
    triki: [flip(-129, 'kick'), slizg(-118.2, [-114.2, 43.24], '5050', { zejdz: 3.5, flip2: 'heel' }), { ...slizg(-98, [-94.6, 41.95], 'boardslide', { skos: 1, zejdz: 1.5, flip2: 'shove' }), ids: [['boardslide', 'lipslide'], 'shove'], /* który to z dwóch, zależy tylko od tego, z której strony deska wejdzie na rurkę */ tytul: 'Boardslide na rurce, pop shove-it out' }] },
  { id: 'igla', trud: 2, nazwa: 'Jedź za Igłą', gdzie: 'ławki i granitowa krawędź przy Pałacu', za: 'igla', os: GRANIT, tempo: 5.6, droga: [[-64, -3.4], [-52, -3.6], [-45, -3.5], [-35, -1.2], [-31, -1.42], [-24, -1.34], [-12, -1.1], [3, -1.1], [20, -1.3]],
    triki: [slizg(-52.8, [-49.27, -4.4], '5050', { zejdz: 0.43 }), flip(-41, 'varial'), slizg(-31.3, [-28.2, -2], 'nosegrind', { koniec: 'nose', zejdz: 0.85, flip2: 'heel' }), flip(-20.3, 'shove'), slizg(-10.3, [-5.82, -0.2], '5050', { flip: 'kick', zejdz: 1.66, flip2: 'tre' })] },
  { id: 'kluska', trud: 1, nazwa: 'Schodki za Kluską', gdzie: 'trybuna na placu Centralnym', za: 'kluska', tyl: 1, os: { w: onPlac }, tempo: 6, droga: [[-36, 10.4], [-25.5, 10.3], [-18, 7.2], [-12, 6.4], [-7, 6.4], [1.64, 6.4], [9.4, 8.17], [14.5, 10.2], [25, 9.67], [42, 9.8]],
    triki: [{ ...flip(-11.06, 'shove'), nad: [-10.1, -7.5], dopisek: 'na schodki', wybij: 'Wybij się tuż przed pierwszym stopniem.', brak: 'Schodki zostały bez triku.' }, { ...flip(-1.55, 'kick'), dopisek: 'na podeście' }, { ...flip(8.63, 'heel'), nad: [9.4, 9.6], dopisek: 'z podestu', wybij: 'Wybij się tuż przed końcem podestu.', brak: 'Zjechałeś z podestu bez triku.' }, slizg(26.27, [28.94, 9.05], '5050', { zejdz: 0.69 })] },
  { id: 'fela', trud: 1, nazwa: 'Trzy razy murek za Felą', gdzie: 'długi murek za Pałacem, od Emilii Plater', za: 'fela', os: os(-149.5, -85.8, 1.22), tempo: 5.5, droga: [[-4.84, -1.34], [6.16, -0.84], [60, -0.84]],
    triki: [slizg(9.16, [13.35, 0], '5050', { zejdz: 1.71, flip2: 'shove' }), slizg(23.27, [27.71, 0], 'nosegrind', { koniec: 'nose', zejdz: 1.3 }), slizg(36.13, [40.27, 0], '5050', { zejdz: 1.49, flip2: 'kick' })] },
  { id: 'gwozdz', trud: 2, nazwa: 'Wystawa za Gwoździem', gdzie: 'siedziska i plansze w Pasażu Wiecha', za: 'gwozdz', skad: [-44, -1.1], os: spot('wystawa'), tempo: 5.3, droga: [[-40, 0.5], [-27, 0.6], [-10, 0.7], [-3, 0.75], [3, 0.85], [24, 0.9]],
    triki: [slizg(-27.15, [-23.45, 1.3], '5050', { zejdz: 0.55, flip2: 'shove' }), slizg(-15.12, [-11.84, 1.3], 'nosegrind', { koniec: 'nose', zejdz: 0.68, flip2: 'heel' }), slizg(-1.76, [0.91, 0.3], '5050', { zejdz: 0.54, flip2: 'kick' }), flip(11.41, 'tre')] },
  { id: 'rysa', trud: 2, nazwa: 'Szyny i skrzynia za Rysą', gdzie: 'plan filmowy przy Pałacu', za: 'rysa', os: spot('plan-filmowy'), tempo: 5.4, droga: [[-26, -1.2], [-14, -1.2], [-5, -0.67], [2, -0.87], [6, -1.3], [24, -1.2]],
    triki: [flip(-15.86, 'varial'), { ...slizg(-7, [-3.5, -0.31], 'boardslide', { skos: -1, zejdz: 0.8, flip2: 'shove' }), ids: [['boardslide', 'lipslide'], 'shove'], tytul: 'Boardslide, pop shove-it out' }, slizg(4.74, [8.41, -1.9], '5050', { zejdz: 0.53, flip2: 'kick' })] },
  { id: 'mlody', trud: 3, nazwa: 'Młody i szyna', gdzie: 'wymiana torów', za: 'mlody', os: spot('torowisko'), tempo: 6.3, droga: [[-56, 1], [-44, 1], [-28, 1.1], [-7, 1.4], [8, 1.4], [22, 1.2]],
    triki: [slizg(-42.15, [-37.4, 0.1], '5050', { flip: 'kick', zejdz: 3.82, flip2: 'tre' }), flip(-20.24, 'hard'), slizg(-10.31, [-6.36, 0.75], 'nosegrind', { koniec: 'nose', flip: 'heel', zejdz: 5.05, flip2: 'laser' })] },
  { id: 'pestka', trud: 3, nazwa: 'Pestka nie czeka', gdzie: 'długi murek i ławka na placu Defilad', za: 'pestka', os: { w: (u, v) => MUREK.w(-u, v) }, tempo: 6.1, droga: [[-27, 2.1], [-18, 2], [-8, 1.21], [10, 1.21], [17, 0.2], [31, -3.5], [37, -3.7], [50, -3.4]],
    triki: [slizg(-9.85, [-3.53, 0.55], '5050', { flip: 'varial', zejdz: 1.48, flip2: 'tre' }), slizg(5.92, [9.22, 0.55], 'nosegrind', { koniec: 'nose', zejdz: 1.65, flip2: 'heel' }), flip(21.11, 'laser'), slizg(32.14, [35.2, -4.3], '5050', { zejdz: 1, flip2: 'hard' })] },
];

let gotowe = null;
export const linie = () => (gotowe ??= OPISY().map(zrob));
// O ile prowadzący może zwolnić (0–1), gdy gracz został z tyłu. Przed krawędzią, schodkami i przeszkodą (`pelne`) wraca do pełnego tempa, bo przy wolnym najeździe by nie doleciał.
export const zwolnij = (pilot, ile) => (pilot.trasa.triki.slice(pilot.nr, pilot.nr + 2).some((q) => (q.na || q.pelne) && q.s - pilot.m < ROZPED) ? 0 : ile);
export function zrob(L) {
    const w = (p) => L.os.w(...p), droga = L.droga.map(w), D = new Droga(droga), u0 = L.droga[0][0], od = (u) => u - u0, triki = L.triki.map(({ u, krok, nad, dopisek, ids, tytul, potem, wybij, brak, ...t }) => ({ ...t, s: od(u), ...(t.na && { na: w(t.na) }), ...(nad && { pelne: true }) }));
    const kroki = L.triki.filter((t) => t.krok).map((t) => { const z = t.krok; return { z, s: od(t.u), ids: t.ids ?? [z.flip, z.slizg, z.wy].filter(Boolean), na: t.na ? D.metr(...w(t.na)) : null, nad: t.nad?.map(od) ?? null, brak: t.brak ?? 'Przeszkoda została bez triku.', nazwa: t.tytul ?? [nazwa(z), t.dopisek].filter(Boolean).join(' '), jak: (lab, m) => [jak(z, lab, m), t.nad && (t.wybij ?? 'Wybij się tuż przed przeszkodą.'), t.potem].filter(Boolean).join(' '), ksztalt: ksztalt(z) }; });
    const start = L.skad ? L.os.w(...L.skad) : D.punkt(L.za ? -ROZBIEG : 0), [zl, pkt] = TRUD[L.trud].linia; return { ...L, zl, pkt, trasa: { droga, tempo: L.tempo, triki }, kroki, start, kurs: D.kat(0), lider: L.za ? droga[0] : null };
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
    return m > this.granica ? this.stop(pudlo(K.na !== null ? 'Krawędź została z tyłu.' : K.nad ? K.brak : `Za późno na ${nazwaWBierniku(K)}.`)) : null;
  }
  stop(r) { this.koniec = true; return r; }
  zdarzenie(t, d, s) {
    if (this.koniec) return null; if (t === 'bail') return this.stop(pudlo('')); if (t === 'pop') { if (!this.slizg) this.pop = this.gdzie(s); return null; } if (t === 'grind') { if (!d.swap) this.slizg ??= [this.gdzie(s), !!d.kerb]; return null; }
    if (t === 'link') { this.bylo = this.licz; return null; } // manual albo revert po lądowaniu: następne `land` powtórzy triki, które już policzyliśmy
    if (t !== 'land') return null; const m = this.gdzie(s), l = moje(d.ids ?? []), nowe = l.slice(this.bylo), K = this.krokTeraz, sl = this.slizg, p = this.pop; this.licz = l.length; this.bylo = 0; this.pop = this.slizg = null; if (!nowe.length) return null; // samo ollie albo manual nic nie kosztuje
    let i = 0; for (const id of nowe) if (id === K.ids[i] || (Array.isArray(K.ids[i]) && K.ids[i].includes(id))) i++; const flipy = (q) => q.filter((id) => FLIPS[id]).length;
    if (i < K.ids.length || flipy(nowe) > flipy(K.ids) || (K.na === null && sl)) return this.stop(pudlo(`To był ${(d.names ?? []).join(' + ') || 'inny trik'}.`)); if (K.na !== null && (!sl || sl[1] || sl[0] < K.na - 7 || sl[0] > K.na + 8)) return this.stop(pudlo('Ślizg nie na tej krawędzi.'));
    if (K.nad && !(p !== null && p < K.nad[0] + 0.6 && m > K.nad[1])) return this.stop(pudlo(K.brak)); this.lad = m; this.nr++; if (this.nr < this.L.kroki.length) return { typ: 'krok' }; return this.stop({ typ: 'koniec' });
  }
}
const nazwaWBierniku = (K) => { const n = K.nazwa; return n[0] === '3' ? n : n[0].toLowerCase() + n.slice(1); };
export const ZWOLNIJ = 0.35; // największe zwolnienie prowadzącego, gdy gracz zostaje z tyłu
// Dla goTo: tuż za kredą, twarzą w stronę linii.
export const startLinii = (id) => { const L = linie().find((q) => q.id === id) ?? linie()[0], a = L.kurs; return [L.start[0] + sin(a) * (L.tyl ?? 3), L.start[1] + cos(a) * (L.tyl ?? 3), (-a * 180) / Math.PI, -14]; };
