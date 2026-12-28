// Zagadka misji z autem, bez three.js i bez ekranu: jak wygląda szukany króciec, co leży w pudłach i w jakiej kolejności rozkręca się silnik.
export const LIMIT = 480, KAR = 10; // s: czas na całość; ile kosztuje chwycenie złej rzeczy w silniku
export const CECHY = { sruby: [2, 3], czujnik: [true, false], kolano: [true, false], rurka: [true, false], metal: [true, false] }, KLUCZE = Object.keys(CECHY);
export const PUDEL = 43, NAJWCZESNIEJ = 9, NAJPOZNIEJ = 15; // właściwa część trafia się między 10. a 16. sprawdzonym pudłem, niezależnie od tego, które pudła gracz otwiera
export const ziarno = (s) => () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const los = (l, r) => l[Math.floor(r() * l.length)], tasuj = (l, r) => { for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return l; };
export const roznice = (a, b) => KLUCZE.filter((k) => a[k] !== b[k]);
export const RUPIECIE = ['swieca', 'filtr', 'tarcza', 'klocek', 'zarowka', 'pasek', 'lusterko', 'piesek', 'kaseta', 'termos', 'galka', 'klakson', 'choinka', 'korek', 'puszka', 'sprej', 'olejarka', 'klucz', 'imadlo'];
// Szukana część i kolejność zawartości: królują króćce różniące się jedną albo dwiema cechami, między nimi rupiecie.
export function nowa(r = Math.random) {
  const cel = Object.fromEntries(KLUCZE.map((k) => [k, los(CECHY[k], r)])); if (!cel.czujnik && !cel.rurka) cel[r() < 0.5 ? 'czujnik' : 'rurka'] = true; // sama rura byłaby za łatwa do opisania i za krótka do rozkręcenia
  const zmien = (...l) => { const o = { ...cel }; for (const k of l) o[k] = CECHY[k].find((v) => v !== cel[k]); return o; }, jedna = KLUCZE.map((k) => zmien(k)), dwie = KLUCZE.flatMap((a, i) => KLUCZE.slice(i + 1).map((b) => zmien(a, b)));
  const inne = [...tasuj(jedna, r), ...tasuj(dwie, r).slice(0, 8)], kiedy = NAJWCZESNIEJ + Math.floor(r() * (NAJPOZNIEJ - NAJWCZESNIEJ + 1)), przed = tasuj([...inne.slice(0, 7).map((c) => ({ typ: 'krociec', c })), ...tasuj([...RUPIECIE], r).slice(0, Math.max(0, kiedy - 7)).map((typ) => ({ typ }))], r).slice(0, kiedy);
  const reszta = tasuj([...inne.slice(7).map((c) => ({ typ: 'krociec', c })), ...Array.from({ length: PUDEL }, () => ({ typ: los(RUPIECIE, r) }))], r); return { cel, kiedy, pudla: [...przed, { typ: 'krociec', c: { ...cel }, dobry: true }, ...reszta].slice(0, PUDEL) };
}
// Przestawia właściwą część o `o` pudeł bliżej albo dalej (zależy od tego, jak Oskar zagada do Zbyszka).
export function przesun(z, o) { const i = z.pudla.findIndex((q) => q.dobry), [q] = z.pudla.splice(i, 1); z.pudla.splice(Math.max(5, i + o), 0, q); return z; }
// Kroki naprawy dla danej części. co: rzecz w silniku, jak: 'odkrec' (przytrzymaj), 'ruch' (jedno naciśnięcie), 'dokrec' (puść na zielonym), 'lej' (przytrzymaj); kilka rzeczy naraz = kolejność dowolna.
export function kroki(c) {
  const sruby = Array.from({ length: c.sruby }, (_, i) => `sruba${i}`), k = (id, jak, co = [id]) => ({ id, jak, co });
  return [k('motylek', 'odkrec'), k('filtr', 'ruch'), c.czujnik && k('wtyczka', 'ruch'), c.rurka && k('wezyk', 'ruch'), k('obejma', 'odkrec'), k('waz', 'ruch'), k('sruby', 'odkrec', sruby), k('stary', 'ruch', ['krociec']), k('nowy', 'ruch', ['krociec']),
    k('sruby2', 'dokrec', sruby), k('waz2', 'ruch', ['waz']), k('obejma2', 'dokrec', ['obejma']), c.rurka && k('wezyk2', 'ruch', ['wezyk']), c.czujnik && k('wtyczka2', 'ruch', ['wtyczka']), k('filtr2', 'ruch', ['filtr']), k('motylek2', 'dokrec', ['motylek']), k('plyn', 'lej', ['zbiornik'])].filter(Boolean);
}
export const ZIELONE = [0.7, 0.9], CZAS = { odkrec: 0.95, dokrec: 1.5, lej: 2.2, ruch: 0.55 };
