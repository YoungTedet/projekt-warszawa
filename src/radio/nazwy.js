// Rozpoznaje piosenkę po nazwie pliku („01. Taco Hemingway - Następna stacja (prod. Rumak).mp3”). Bez DOM, sprawdza scripts/radio-test.mjs.
const OGON = /\b(official|oficjalny|video|audio|teledysk|lyrics?|tekst|remaster(ed)?|hd|hq|4k|1080p|320 ?kbps|mp3|prod|feat|ft|x|i|and)\b/g;
export const proste = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[łŁ]/g, 'l').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
// Sama nazwa bez ścieżki, rozszerzenia i numeru ścieżki z początku.
export const czysta = (plik) => plik.split(/[\\/]/).pop().replace(/\.[a-z0-9]{2,5}$/i, '').replace(/^\s*\d{1,3}\s*[._)\-]+\s*/, '').replace(/^\s*0\d\s+/, '');
const slowa = (s) => proste(s).replace(OGON, ' ').split(' ').filter(Boolean), zlacz = (s) => proste(s).replace(/ /g, '');
const czesc = (szukane, w, razem) => { if (!szukane.length) return 0; let n = 0; for (const x of szukane) if (w.has(x)) n++; return Math.max(n / szukane.length, razem.includes(szukane.join('')) && szukane.join('').length > 3 ? 1 : 0); };
// Punkty 0–1: tytuł waży dwa razy więcej niż wykonawca. Liczby, których nie ma w nazwie wzorca, odejmują punkty („Życie Warszawy” to nie „Życie Warszawy 2”).
export function punkty(plik, p) {
  const nazwa = czysta(plik), w = new Set(slowa(nazwa)), razem = zlacz(nazwa), a = slowa(p.a), t = slowa(p.t), wzor = new Set([...a, ...t]);
  const T = czesc(t, w, razem), A = Math.max(czesc(a, w, razem), ...p.a.split(/feat\.?|,|&| x | i /).map((q) => czesc(slowa(q), w, razem))); let k = 0;
  for (const s of p.slowa ?? []) if (slowa(s).every((x) => w.has(x))) return 1;
  for (const x of w) if (/^\d{1,2}$/.test(x) && !wzor.has(x)) k += 0.2;
  if (T < 0.75 || (A < 0.5 && (t.length < 2 || T < 1))) return 0;
  return Math.max(0, (T * 2 + A) / 3 - k);
}
// Najlepsza piosenka dla pliku albo null.
export function dopasuj(plik, piosenki) { let naj = null, ile = 0.6; for (const p of piosenki) { const k = punkty(plik, p); if (k > ile) { ile = k; naj = p; } } return naj; }
// Plik spoza listy: „Wykonawca - Tytuł” z nazwy, a bez myślnika sam tytuł.
export function zNazwy(plik) { const n = czysta(plik).replace(/_/g, ' ').replace(/\s*[([][^)\]]*(official|video|audio|teledysk|lyric)[^)\]]*[)\]]/gi, '').trim(), i = n.search(/\s[-–—]\s/); return i > 0 ? { a: n.slice(0, i).trim(), t: n.slice(i + 3).trim() } : { a: '', t: n }; }
