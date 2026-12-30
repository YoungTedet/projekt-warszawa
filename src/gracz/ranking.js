// Ranking skaterów, jeden dla całej gry: tabela warszawskich skaterów i miejsce Oskara. Bez DOM i three.js, więc działa też w testach (scripts/skejt-test.mjs).
// Punkty liczą się jak w szachach (Elo). Mecz: ranking.mecz('dany', true). Misja, wyzwanie na spocie albo nagrana sekwencja: ranking.raz('spot-schody', 25, 'Spot: schody na budowie') (płaci tylko raz).
// Nowa misja dostaje punkty przez wpis w ZA_MISJE: klucz nagrody z portfela (portfel.raz) albo warunek na zapis misji.
import { SPOTS, TRUD } from '../skate/spots.js';
const KLUCZ = 'warszawa3d.ranking', { round, max, min } = Math, clamp = (v, a, b) => min(b, max(a, v));
export const START = 900, HISTORIA = 20;
// gra: z kim już można zagrać; reszta czeka na swoje spoty. Wszyscy są wymyśleni.
export const TABELA = [
  { id: 'andrzej', imie: 'Pan Andrzej', elo: 1850, gdzie: 'Patelnia, od 1989 roku' }, { id: 'pola', imie: 'Pola', elo: 1720, gdzie: 'poręcz przy Złotych Tarasach', gra: true }, { id: 'bolo', imie: 'Bolo', elo: 1640, gdzie: 'Zagroda' },
  { id: 'igla', imie: 'Igła', elo: 1510, gdzie: 'scena na placu Defilad', gra: true }, { id: 'majka', imie: 'Majka', elo: 1400, gdzie: 'schody z rurką na budowie teatru', gra: true }, { id: 'gustaw', imie: 'Gustaw', elo: 1290, gdzie: 'murek na placu Grzybowskim', gra: true },
  { id: 'domino', imie: 'Domino', elo: 1180, gdzie: 'długa ława na Zagrodzie', gra: true }, { id: 'dany', imie: 'Dany', elo: 1080, gdzie: 'długi murek pod Pałacem', gra: true }, { id: 'kulka', imie: 'Kulka', elo: 960, gdzie: 'rurka na placu Centralnym', gra: true }, { id: 'radek', imie: 'Radek od wiaduktu', elo: 840, gdzie: 'gdzie nie ma ochrony' }, { id: 'zosia', imie: 'Zośka', elo: 760, gdzie: 'pierwszy sezon' },
];
// [klucz, punkty, za co, czy zaliczone(portfel.odebrane, zapisy misji)]
const wzial = (k) => (o) => o.has(k), stan = (m, s) => (o, z) => z[m]?.stan === s;
export const ZA_MISJE = [
  ['misja-film', 50, 'Misja: Nagraj mi to', stan('film', 'zrobione')], ['misja-wyscig', 40, 'Misja: Brokuły na Zagrodzie', stan('wyscig', 'wygrana')],
  ['misja-szachista', 20, 'Misja: szachista z iglicy', wzial('misja-szachista')], ['misja-protest', 20, 'Misja: Ostatnia małpka', wzial('misja-protest')], ['misja-randka', 20, 'Misja: Randka w ciemno', wzial('misja-randka-baked')], ['misja-mariola', 25, 'Misja: Człowiek-Ściana', wzial('misja-mariola')],
  ['misja-kubki', 15, 'Misja: Trzy kubki', wzial('misja-kubki')], ['misja-kebab', 20, 'Misja: noc w kebabie', wzial('misja-kebab')], ['misja-statysta', 15, 'Misja: Statysta', wzial('misja-statysta')], ['misja-auto', 20, 'Misja: króciec dla Ryśka', wzial('misja-auto')],
];
export const zaWyzwanie = (klucz) => TRUD[SPOTS.find((q) => `wyzwanie-${q.id}` === klucz)?.trud ?? 1].wyzwanie[1]; // wyzwania na desce z menu (klucze wyzwanie-… w portfelu), według trudności

export const POZIOMY = [[0, 'Świeżak'], [880, 'Z osiedla'], [980, 'Miejscowy'], [1080, 'Stały bywalec'], [1190, 'Lokals'], [1310, 'Techniczny'], [1430, 'Gwiazda betonu'], [1560, 'Postrach miasta'], [1700, 'Profesor'], [1850, 'Legenda Warszawy']];
export function poziom(elo) { let i = 0; while (i < POZIOMY.length - 1 && elo >= POZIOMY[i + 1][0]) i++; const [od] = POZIOMY[i], dok = POZIOMY[i + 1]?.[0] ?? null; return { nr: i + 1, nazwa: POZIOMY[i][1], do: dok, k: dok ? clamp((elo - od) / (dok - od), 0, 1) : 1 }; }
export const spodziewany = (a, b) => 1 / (1 + 10 ** ((b - a) / 400));
// Pierwsze mecze ważą więcej, żeby poziom szybko się ustalił.
export const poMeczu = (elo, rywal, wygral, mecze) => max(600, round(elo + (mecze < 5 ? 64 : 36) * ((wygral ? 1 : 0) - spodziewany(elo, rywal))));

export class Ranking {
  constructor(magazyn = globalThis.localStorage) {
    this.magazyn = magazyn; this.sluchacze = new Set(); Object.assign(this, { elo: START, mecze: 0, historia: [], odebrane: new Set(), inni: {} }); let d = null; try { d = JSON.parse(magazyn?.getItem(KLUCZ) ?? 'null'); } catch { /* uszkodzony zapis traktujemy jak brak */ }
    if (!d) { try { const s = JSON.parse(magazyn?.getItem('warszawa.misje') ?? '{}')?.skejt; if (Number.isFinite(s?.ranking)) d = { elo: s.ranking, mecze: s.mecze ?? 0 }; } catch { /* jw. */ } } // ranking z pierwszej wersji gry w S.K.A.T.E.
    if (Number.isFinite(d?.elo)) { this.elo = d.elo; this.mecze = d.mecze ?? 0; this.historia = Array.isArray(d.historia) ? d.historia.slice(0, HISTORIA) : []; this.odebrane = new Set(Array.isArray(d.odebrane) ? d.odebrane : []); this.inni = d.inni ?? {}; }
  }
  zapisz() { try { this.magazyn?.setItem(KLUCZ, JSON.stringify({ elo: this.elo, mecze: this.mecze, historia: this.historia, odebrane: [...this.odebrane], inni: this.inni })); } catch { /* bez zapisu gra dalej działa */ } }
  naZmiane(f) { this.sluchacze.add(f); return () => this.sluchacze.delete(f); } // f({ przed, elo, ile, za, rodzaj })
  zmien(ile, za, rodzaj) { const przed = this.elo; this.elo = max(600, this.elo + round(ile)); this.historia.unshift({ ile: this.elo - przed, za }); this.historia.length = min(this.historia.length, HISTORIA); this.zapisz(); const q = { przed, elo: this.elo, ile: this.elo - przed, za, rodzaj }; for (const f of this.sluchacze) f(q); return q; }
  raz(klucz, ile, za) { if (this.odebrane.has(klucz)) return null; this.odebrane.add(klucz); return this.zmien(ile, za, 'misja'); }
  eloInnego(id) { return this.inni[id] ?? TABELA.find((s) => s.id === id)?.elo ?? START; }
  // Mecz z kimś z tabeli: punkty zmieniają się obu stronom. waga 0,5 = szybka gra. Tymczasem gdzieś w mieście gra też inna para, więc tabela żyje.
  // gosc: { imie, elo } rywala spoza tabeli (goście turniejów), jego punkty się nie zmieniają.
  mecz(id, wygral, { waga = 1, r = Math.random, gosc = null, za = 'S.K.A.T.E.' } = {}) {
    const b = gosc?.elo ?? this.eloInnego(id), d = (poMeczu(this.elo, b, wygral, this.mecze) - this.elo) * waga; this.ustaw(id, b - d * 0.4); this.mecze++;
    const l = TABELA.filter((s) => s.id !== id), i = 1 + Math.floor(r() * (l.length - 1)), [a, c] = [l[i - 1], l[i]], x = this.eloInnego(a.id), y = this.eloInnego(c.id), w = r() < spodziewany(x, y) ? 1 : 0, q = 24 * (w - spodziewany(x, y)); this.ustaw(a.id, x + q); this.ustaw(c.id, y - q);
    return this.zmien(d, `${za}: ${gosc?.imie ?? TABELA.find((s) => s.id === id)?.imie ?? id}`, 'mecz');
  }
  ustaw(id, v) { const s = TABELA.find((q) => q.id === id); if (s) this.inni[id] = round(clamp(v, s.elo - 90, s.elo + 90)); }
  // Punkty za misje i wyzwania zaliczone od ostatniego sprawdzenia, także te sprzed rankingu.
  sprawdz(odebrane, zapisy = {}) {
    let n = 0; for (const [k, ile, za, jest] of ZA_MISJE) if (!this.odebrane.has(k) && jest(odebrane, zapisy)) { this.raz(k, ile, za); n++; }
    for (const k of odebrane) if (/^wyzwanie-/.test(k) && !this.odebrane.has(k)) { this.raz(k, zaWyzwanie(k), 'Wyzwanie na desce'); n++; } return n;
  }
  get tabela() { return [...TABELA.map((s) => ({ ...s, elo: this.eloInnego(s.id) })), { id: 'oskar', imie: 'Oskar', elo: this.elo, ja: true, gdzie: poziom(this.elo).nazwa }].sort((a, b) => b.elo - a.elo || (a.ja ? -1 : 1)).map((s, i) => ({ ...s, nr: i + 1 })); }
  get miejsce() { return this.tabela.find((s) => s.ja).nr; }
}
export const ranking = new Ranking();
