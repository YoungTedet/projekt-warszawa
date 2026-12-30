// Wyzwania w konkretnych miejscach kwartału i pierwsze lekcje. Bez DOM.
// at: start [x, z, kąt w stopniach jak w fizyce], r: promień zaliczania (m), ok(d): warunek na zdarzenie lądowania, val: co zapisujemy jako rekord miejsca.
const grindIds = ['5050', '50', 'nosegrind', 'boardslide', 'lipslide', 'noseslide', 'tailslide'], FLIP = ['kick', 'heel', 'shove', 'fshove', 'varial', 'vheel', 'hard', 'inward', 'tre', 'laser', 'shove360', 'fshove360', 'hard360', 'inward360'];
export const has = (d, list) => list.some((i) => d.ids.includes(i));
const metres = (k) => [(d) => d.best[k], ' m'], pts = [(d) => d.points, ' pkt'];
// Trudność wyzwań i linii: nazwa, barwa toru na ziemi, nagroda za linię i za wyzwanie oraz punkty do rankingu.
export const TRUD = { 1: { nazwa: 'łatwe', dla: 'Łatwe', barwa: '#5fd38a', linia: [50, 15], wyzwanie: [30, 5] }, 2: { nazwa: 'średnie', dla: 'Średnie', barwa: '#ffc53d', linia: [90, 25], wyzwanie: [50, 10] }, 3: { nazwa: 'trudne', dla: 'Trudne', barwa: '#ff5a4a', linia: [140, 40], wyzwanie: [80, 20] } };
// Czy triki padły w tej kolejności; element listy może być listą zamienników.
export const kolejno = (ids, wzor) => { let i = 0; for (const id of ids) if (i < wzor.length && [wzor[i]].flat().includes(id)) i++; return i === wzor.length; };
export const SPOTS = [
  { id: 'murek', trud: 1, name: 'Murek przy placu Centralnym', at: [146.85, -29.85, 20], r: 45, text: 'Przejedź ślizgiem 4 m po murku.', ok: (d) => d.best.grind >= 4, val: metres('grind') },
  { id: 'platforma', trud: 2, name: 'Zielna, płyty', at: [203.3, -13.7, 109], r: 50, text: 'Kickflip albo heelflip, a po nim manual, w jednej linii.', ok: (d) => has(d, ['kick', 'heel']) && has(d, ['manual', 'nosemanual']), val: pts },
  { id: 'palac', trud: 2, name: 'Pod ścianą Pałacu', at: [-64, 145.7, 20], r: 50, text: 'Jeden ślizg na co najmniej 9 m.', ok: (d) => d.best.grind >= 9, val: metres('grind') },
  { id: 'tarasy', trud: 2, name: 'Za Złotymi Tarasami', at: [-111.5, 221.4, -162], r: 45, text: 'Wskocz w ślizg z flipa i wyląduj.', ok: (d) => has(d, FLIP) && has(d, grindIds), val: pts },
  { id: 'park', trud: 2, name: 'Za Pałacem, od Emilii Plater', at: [-118.9, -35.2, -160], r: 50, text: 'Boardslide albo lipslide, min. 5 m.', ok: (d) => has(d, ['boardslide', 'lipslide']) && d.best.grind >= 5, val: metres('grind') },
  { id: 'fontanna', trud: 1, name: 'Fontanna w parku', at: [-53.6, -211.5, 0], r: 40, text: 'Ślizg po okrągłej cembrowinie.', ok: (d) => d.ids.includes('curve'), val: metres('grind') },
  { id: 'jerozolimskie', trud: 1, name: 'Rondo Dmowskiego', at: [248.1, 252.7, 19], r: 40, text: '5-0 albo nosegrind na murku.', ok: (d) => has(d, ['50', 'nosegrind']), val: pts },
  { id: 'fangora', trud: 2, name: 'Przy Muzeum', at: [124.1, -209.1, -70], r: 40, text: 'Linia za 1500 pkt.', ok: (d) => d.points >= 1500, val: pts },
  { id: 'quarter', trud: 2, name: 'Zagroda, quarter', zagroda: [-31, -7.2], r: 30, text: 'Wyskocz nad krawędź quartera i zrób 180.', ok: (d) => d.ids.includes('air') && has(d, ['fs180', 'bs180']), val: metres('air') },
  { id: 'linia', trud: 1, name: 'Zagroda, linia', zagroda: [-33.6, -7.1], r: 45, text: 'Trzy różne triki w jednej linii.', ok: (d) => d.ids.includes('line3'), val: pts },
  // Trudne: start i przejazd, który na pewno wychodzi, są w src/misje/linie/trudne.js pod tym samym id (`trasa`), a sprawdza je test:linie.
  { id: 'szyna', trud: 3, trasa: true, name: 'Cała szyna', r: 50, text: 'Kickflip w nosegrind, 9 m po szynie i heelflip na zejściu.', ok: (d) => kolejno(d.ids, ['kick', 'nosegrind', 'heel']) && d.best.grind >= 9, val: metres('grind') },
  { id: 'dluga-rurka', trud: 3, trasa: true, name: 'Rurka bez zejścia', r: 50, text: 'Jeden ślizg na co najmniej 18 m.', ok: (d) => d.best.grind >= 18, val: metres('grind') },
  { id: 'tre-murek', trud: 3, trasa: true, name: 'Dwa flipy na jednym murku', r: 50, text: '360 flip w ślizg i laser flip na zejściu.', ok: (d) => kolejno(d.ids, ['tre', grindIds, 'laser']), val: pts },
  { id: 'tre-manual', trud: 3, trasa: true, name: 'Manual między flipami', r: 60, text: '360 flip, manual i hardflip w jednej linii.', ok: (d) => kolejno(d.ids, ['tre', ['manual', 'nosemanual'], 'hard']), val: pts },
  { id: 'dwa-manuale', trud: 3, trasa: true, name: 'Dwa manuale, trzy flipy', r: 60, text: 'Kickflip, manual, heelflip, manual, 360 flip. Wszystko w jednej linii.', ok: (d) => kolejno(d.ids, ['kick', ['manual', 'nosemanual'], 'heel', ['manual', 'nosemanual'], 'tre']), val: pts },
];
const DEG = Math.PI / 180;
export function placeSpots(zag, trasy = null) { // zag = { toWorld, angle } albo null, gdy Zagrody nie ma w obszarze; trasy = { id: { start, trasa } } z misje/linie/trudne.js
  return SPOTS.filter((s) => (!s.zagroda || zag) && (!s.trasa || trasy?.[s.id])).map((s) => { if (s.trasa) return { ...s, ...trasy[s.id] }; if (!s.zagroda) return { ...s, start: [s.at[0], s.at[1], s.at[2] * DEG] }; const a = zag.angle * DEG; return { ...s, start: [...zag.toWorld(...s.zagroda), Math.atan2(-Math.cos(a), -Math.sin(a))] }; });
}

// Pierwsze lekcje: krok po kroku, każda sprawdzana na żywo. ok(s, m) dostaje fizykę i pamięć lekcji, ev(type, d) reaguje na zdarzenia.
export const LESSONS = [
  { id: 'jazda', name: 'Rozpęd', text: (L) => `Odepchnij się kilka razy: ${L.push}. Jedź szybciej niż 4 m/s.`, ok: (s) => s.v > 4 },
  { id: 'skret', name: 'Skręt', text: (L) => `Skręcaj: ${L.body}. Pojedź łukiem w obie strony.`, ok: (s, m, dt) => { if (s.v > 2) { if (s.lean > 0.55) m.r = (m.r ?? 0) + dt; if (s.lean < -0.55) m.l = (m.l ?? 0) + dt; } return m.r > 0.35 && m.l > 0.35; } },
  { id: 'ollie', name: 'Ollie', shape: 'ollie', goal: 'ollie', ev: (t, d) => t === 'land' && d.ids.includes('ollie') },
  { id: 'wysoko', name: 'Wysokie ollie', shape: 'ollie', text: (L) => (L.gest ? 'Przytrzymaj przysiad pół sekundy i wybij się jednym szybkim ruchem.' : 'Puść spację dopiero w jasnym polu.'), ev: (t, d) => t === 'pop' && d.power > 0.88 },
  { id: 'kick', name: 'Kickflip', shape: 'kick', goal: 'kick', ev: (t, d) => t === 'land' && d.ids.includes('kick') },
  { id: 'manual', name: 'Manual', shape: 'manual', goal: 'manual', ev: (t, d) => t === 'land' && d.best.man > 4 },
  { id: 'slizg', name: 'Ślizg', goal: '5050', ev: (t, d) => t === 'land' && has(d, grindIds) },
  { id: 'znacznik', name: 'Znacznik', text: (L) => `Postaw znacznik (${L.mark}), odjedź i wróć do niego (${L.back}). Tak ćwiczy się jeden trik wiele razy.`, ev: (t) => t === 'wrocil' },
  { id: 'kraweznik', name: 'Krawężnik', text: (L) => `Wysoki krawężnik zatrzymuje kółka i kończy się glebą. Zjedź na jezdnię, a potem ${L.gest ? 'ollie' : 'spacją'} wskocz na chodnik. Pod małym kątem deska sama wejdzie w ślizg po krawężniku. Przy przejściach krawężnik jest obniżony i przejedziesz bez skoku.`, ev: (t, d) => (t === 'land' && d.kerb) || (t === 'grind' && d.kerb) },
];
