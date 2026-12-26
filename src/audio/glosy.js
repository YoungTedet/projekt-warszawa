// Teksty głosów: czyta dane z src/data/glosy i nadaje kwestiom stałe nazwy plików. Bez DOM i WebAudio, działa w testach.
// Zmiana tekstu = zmiana w JSON; nazwa pliku zależy od klucza, a nie od tekstu, więc po zmianie trzeba nagrać kwestię od nowa.
import zap from '../data/glosy/zapowiedzi.json' with { type: 'json' };
import roz from '../data/glosy/rozmowy.json' with { type: 'json' };
import stops from '../data/glosy/przystanki.json' with { type: 'json' };
import tel from '../data/glosy/telefony.json' with { type: 'json' };

const PL = { ą: 'a', ć: 'c', ę: 'e', ł: 'l', ń: 'n', ó: 'o', ś: 's', ź: 'z', ż: 'z' };
export const slug = (s) => String(s).toLowerCase().replace(/[ąćęłńóśźż]/g, (c) => PL[c]).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
// Kwestia z `pomin` odpada (np. „Masz, weź szalik”, którego nikt nie ma), a pozostałe zachowują numery nagrań.
const skroc = (r) => { if (r.kwestie.some((q) => q.pomin)) r.kwestie = r.kwestie.map((q, i) => ({ ...q, plik: q.plik ?? `rozmowa.${r.id}.${String(i + 1).padStart(2, '0')}` })).filter((q) => !q.pomin); return r; };
export const STOPS = stops, SPEAKERS = zap.mowcy, TALKS = roz.rozmowy.map(skroc), SPOTS = roz.miejsca, REACTIONS = roz.reakcje, SHOUTS = roz.okrzyki ?? [], CALLERS = tel.osoby, BRIDGES = tel.mosty; // reakcje: chwila → [{ id, kto, plec, wiek: [od, do], teksty }]

// Wszystkie kwestie pod nazwą pliku: { id, grupa, tekst, mowa, kto, plec, wiek, ton, jezyk, stan, pl }. mowa = zapis dla syntezatora.
export const LINES = new Map();
const put = (l) => { if (LINES.has(l.id)) throw new Error(`Dwie kwestie o nazwie ${l.id}`); LINES.set(l.id, l); };
for (const [grupa, { mowca, teksty }] of Object.entries(zap.grupy)) for (const [klucz, t] of Object.entries(teksty)) {
  const tekst = t.tekst ?? t; put({ id: `${grupa}.${slug(klucz)}`, grupa, tekst, mowa: t.mowa ?? tekst, ...zap.mowcy[mowca], mowca, jezyk: 'pl', stan: zap.stan });
}
// Rozmowa: `rozmowa.<numer>.<kwestia>`, wersja bez przekleństw z końcówką `.czysta`. Reakcja: `reakcja.<chwila>.<numer>`.
const nn = (i) => String(i + 1).padStart(2, '0');
export const talkId = (r, i) => r.kwestie[i].plik ?? `rozmowa.${r.id}.${nn(i)}`; // `plik`: kwestia złożonej rozmowy telefonicznej
export const reactionId = (chwila, t) => `reakcja.${chwila}.${t.nr}`;
const clean = (id, q, l) => { put({ id, tekst: q.tekst, mowa: q.mowa ?? q.tekst, pl: q.pl, ...l }); if (q.zamiast) put({ id: `${id}.czysta`, tekst: q.zamiast, pl: q.zamiastPl, mowa: q.zamiast.replace(/^…\s*/, ''), ...l }); };
export const addTalk = (r) => r.kwestie.forEach((q, i) => clean(talkId(r, i), q, { grupa: 'rozmowa', ...r.osoby[q.o], mowca: `${r.id}/${q.o}`, jezyk: r.jezyk ?? 'pl', stan: r.stan }));
TALKS.forEach(addTalk);

// Rozmowy przez telefon: `rozmowa.<numer>.00` powitanie, .01… środek, .99 pożegnanie, `most.<skąd>.<dokąd>` zdanie, którym ta sama osoba przechodzi do następnej sprawy.
const bridge = (a, b) => `most.${a}.${b}`;
for (const o of CALLERS) { const l = { grupa: 'telefon', kto: o.kto, plec: o.plec, wiek: o.wiek, ton: o.ton, mowca: `telefon/${o.id}`, jezyk: 'pl' }; for (const c of o.rozmowy) { clean(`rozmowa.${c.id}.00`, c.start, { ...l, stan: c.stan }); c.kwestie.forEach((q, i) => clean(`rozmowa.${c.id}.${nn(i)}`, q, { ...l, stan: c.stan })); clean(`rozmowa.${c.id}.99`, c.koniec, { ...l, stan: c.stan }); for (const [to, tekst] of Object.entries(BRIDGES[c.id] ?? {})) clean(bridge(c.id, to), { tekst }, { ...l, stan: c.stan }); } }
// Łączy rozmowy osoby `o` w jedną: powitanie, środek, przejście, środek następnej… pożegnanie. `ids` = kolejność; `calls` w wyniku mówi, które kwestie należą do której rozmowy.
const TAKE = 1.1; // tyle druga strona odpowiada przed zmianą tematu
export function chain(o, ids) {
  const kwestie = [], calls = [], put = (q, plik, pauza) => kwestie.push({ o: 0, tekst: q.tekst, zamiast: q.zamiast, pauza, plik });
  ids.forEach((id, k) => { const c = o.rozmowy.find((q) => q.id === id), from = kwestie.length; if (k) put({ tekst: BRIDGES[ids[k - 1]][id] }, bridge(ids[k - 1], id), TAKE); else put(c.start, `rozmowa.${id}.00`, 0.05); c.kwestie.forEach((q, i) => put(q, `rozmowa.${id}.${nn(i)}`, q.pauza)); if (k === ids.length - 1) put(c.koniec, `rozmowa.${id}.99`, TAKE); calls.push({ id, from, to: kwestie.length - 1 }); });
  return { id: `telefon.${o.id}`, tytul: ids.join(', '), kiedy: 'telefon', jezyk: 'pl', osoby: [o], kwestie, calls };
}
for (const [chwila, typy] of Object.entries(REACTIONS)) for (const q of typy) for (const t of q.teksty) clean(reactionId(chwila, t), t, { grupa: `reakcja.${chwila}`, kto: q.kto, plec: q.plec, wiek: q.wiek, ton: q.ton, mowca: `reakcja/${q.id}`, jezyk: 'pl', stan: q.stan });

// Okrzyk przed deską: `okrzyk.<numer>.<głos>`; ten sam tekst ma kilka głosów.
export const shoutId = (q, g) => `okrzyk.${q.nr}.${g.id}`;
for (const q of SHOUTS) for (const g of q.glosy) clean(shoutId(q, g), q, { grupa: 'okrzyk', kto: g.wiek[0] >= 60 ? (g.plec === 'k' ? 'Starsza pani' : 'Starszy pan') : g.plec === 'k' ? 'Kobieta' : 'Mężczyzna', plec: g.plec, wiek: g.wiek, ton: 'przestraszony, głośny', mowca: `okrzyk/${g.id}`, jezyk: 'pl', stan: q.stan });

// Kwestie jednego miejsca (patelnia), mówione pojedynczo: `rozmowa.<numer>.<kwestia>`; kolejność układa wiec.js.
export const PLACE = new Map((roz.patelnia ?? []).map((q) => [q.id, { ...q, rozmowa: +q.id.split('.')[0], nr: +q.id.split('.')[1] }]));
for (const q of PLACE.values()) clean(`rozmowa.${q.id}`, q, { grupa: 'patelnia', kto: q.kto, plec: q.plec, wiek: q.wiek, ton: q.ton, mowca: `patelnia/${q.kto}`, jezyk: 'pl', stan: q.stan });

// Pliki całej rozmowy; null, gdy któregoś brakuje. mild: kwestie z wersją bez przekleństw podmienia na nią, reszta rozmowy jest wspólna.
const file = (id, q, mild, has) => { const f = mild && q.zamiast ? `${id}.czysta` : id; return has(f) ? f : null; };
// `ostra`: przekleństwo bez łagodnej wersji, więc przy „Bez przekleństw” rozmowy nie ma.
export function talkFiles(r, has, mild = false) { if (mild && r.ostra) return null; const out = r.kwestie.map((q, i) => file(talkId(r, i), q, mild, has)); return out.includes(null) ? null : out; }
export const placeFile = (n, has, mild = false) => { const q = PLACE.get(n); return q ? file(`rozmowa.${n}`, q, mild, has) : null; };
export const shoutFile = (q, g, has, mild = false) => file(shoutId(q, g), q, mild, has);
export const reactionFiles = (chwila, q, has, mild = false) => q.teksty.map((t) => file(reactionId(chwila, t), t, mild, has)).filter(Boolean);
// Cisza przed kwestią i (s): z danych albo z końca poprzedniej. Po pytaniu odpowiedź pada po chwili, po wykrzykniku od razu.
export function pauseOf(r, i) { const q = r.kwestie[i], w = r.kwestie[i - 1]; if (q.pauza !== undefined) return q.pauza; if (!w) return 0.05; return (w.o === q.o ? 0.55 : /!$/.test(w.tekst) ? 0.16 : /\?$/.test(w.tekst) ? 0.42 : 0.3) + ((i * 7) % 5) * 0.04; }

// Nazwa kwestii z grupy i klucza z gry (np. kierunek pociągu); null, gdy takiej nie ma.
export const line = (grupa, klucz = 0) => { const id = `${grupa}.${slug(klucz)}`; return LINES.has(id) ? id : null; };
export const variants = (grupa) => [...LINES.values()].filter((l) => l.grupa === grupa).map((l) => l.id);
export const count = (list = [...LINES.values()]) => list.reduce((s, l) => s + [...l.mowa].length, 0);

// Najbliższy przystanek danego rodzaju i następny w kierunku jazdy (ang jak w ruchu: x = cos, z = sin). null = poza zasięgiem lub nie wiadomo.
export function stopAt(kind, x, z, r = 45) { let best = null, d = r; for (const s of STOPS) { const q = Math.hypot(s[2] - x, s[3] - z); if (s[0] === kind && q < d) { d = q; best = s; } } return best?.[1] ?? null; }
export function stopNext(kind, x, z, ang, here) {
  const c = Math.cos(ang), s = Math.sin(ang); let best = null, d = 700;
  for (const q of STOPS) { const dx = q[2] - x, dz = q[3] - z, u = dx * c + dz * s, v = Math.abs(dz * c - dx * s); if (q[0] === kind && q[1] !== here && u > 90 && u < d && v < 25 + u * 0.06) { d = u; best = q; } } return best?.[1] ?? null;
}

// Zapowiedzi Dworca z krótkich części. k = service(tor, n), at = godzina rozkładowa z tablicy „HH:MM”. Brak którejś części = null, żeby nie poszło pół zdania.
export function station(what, k, at = '') {
  const [h, m] = at.split(':'), hour = at ? [line('dworzec.godzina', h), ...(m === '00' ? [] : [line('dworzec.minuta', m)])] : [], who = [line('dworzec.pociag', k.kind), line('dworzec.do', k.to)];
  const out = what === 'wjazd' ? [...who, line('dworzec.przez', k.via), line('dworzec.wjezdza', k.tor), line('dworzec.krawedz')]
    : what === 'odjazd' ? [...who, line('dworzec.odjedzie', k.tor), ...hour, line('dworzec.wsiadac')]
      : [...who, line('dworzec.planowo'), ...hour, line('dworzec.opozniony', k.late), line('dworzec.przepraszamy')];
  return out.includes(null) ? null : out;
}

// Ustawienie rozmówców [{ x, z, ang }] w miejscu p: krąg twarzami do środka, wolny od strony p.ang; obcy stoi krok dalej. null = ktoś, kto już tam jest (`stala`).
export function layout(r, p) {
  const ring = r.osoby.filter((o) => !o.stala && !o.obcy).length, side = r.osoby.filter((o) => o.obcy).length, gap = r.osoby.some((o) => o.stala || o.obcy) ? 1 : 0, n = ring + gap, R = r.krag ?? (n < 2 ? 0 : [0.46, 0.62, 0.72, 0.85, 1][n - 2]); let a = 0, b = 0; // gap: wolne miejsce w kręgu od strony obcego lub lady
  if (p.lawka) { let k = 0, s = 0; const n = r.osoby.length, c = Math.cos(p.ang), q = Math.sin(p.ang); return r.osoby.map(() => { const i = k++; if (i < 2) { const u = i ? 0.38 : -0.38; return { x: p.x - q * u, z: p.z + c * u, ang: p.ang + (i ? -0.3 : 0.3), sit: true }; } if (p.bok && !s++) { const [f, u] = p.bok; return { x: p.x + c * f - q * u, z: p.z + q * f + c * u, ang: Math.atan2(-c * u - q * f, q * u - c * f) }; } const u = ((p.bok ? s - 1 : s++) - (n - 3) / 2) * 0.7; return { x: p.x + c * 1.45 - q * u, z: p.z + q * 1.45 + c * u, ang: p.ang + Math.PI }; }); } // dwie osoby na ławce, kolejne stoją przed nią; bok = [w przód, wzdłuż] dla trzeciej, gdy przed ławką jest rabata
  return r.osoby.map((o) => {
    if (o.stala) return null; let t, d; if (o.obcy) { t = p.ang + (b++ - (side - 1) / 2) * 0.5; d = o.dal ?? Math.max(R + 0.75, 1.3); } else { t = p.ang + (2 * Math.PI * (a++ + (gap ? 1 : 0.5))) / n; d = R; }
    const x = p.x + Math.cos(t) * d, z = p.z + Math.sin(t) * d; return { x, z, ang: d ? Math.atan2(p.z - z, p.x - x) : p.ang };
  });
}
