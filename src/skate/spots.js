// Wyzwania w konkretnych miejscach kwartału i pierwsze lekcje. Bez DOM.
// at: start [x, z, kąt w stopniach jak w fizyce], r: promień zaliczania (m), ok(d): warunek na zdarzenie lądowania, val: co zapisujemy jako rekord miejsca.
const grindIds = ['5050', '50', 'nosegrind', 'boardslide', 'lipslide', 'noseslide', 'tailslide'], FLIP = ['kick', 'heel', 'shove', 'fshove', 'varial', 'vheel', 'hard', 'inward', 'tre', 'laser', 'shove360', 'fshove360', 'hard360', 'inward360'];
export const has = (d, list) => list.some((i) => d.ids.includes(i));
const metres = (k) => [(d) => d.best[k], ' m'], pts = [(d) => d.points, ' pkt'];
export const SPOTS = [
  { id: 'murek', name: 'Murek przy placu Centralnym', at: [146.85, -29.85, 20], r: 45, text: 'Przejedź ślizgiem 4 m po murku.', ok: (d) => d.best.grind >= 4, val: metres('grind') },
  { id: 'platforma', name: 'Zielna, płyty', at: [203.3, -13.7, 109], r: 50, text: 'Kickflip albo heelflip, a po nim manual, w jednej linii.', ok: (d) => has(d, ['kick', 'heel']) && has(d, ['manual', 'nosemanual']), val: pts },
  { id: 'palac', name: 'Pod ścianą Pałacu', at: [-64, 145.7, 20], r: 50, text: 'Jeden ślizg na co najmniej 9 m.', ok: (d) => d.best.grind >= 9, val: metres('grind') },
  { id: 'tarasy', name: 'Za Złotymi Tarasami', at: [-111.5, 221.4, -162], r: 45, text: 'Wskocz w ślizg z flipa i wyląduj.', ok: (d) => has(d, FLIP) && has(d, grindIds), val: pts },
  { id: 'park', name: 'Za Pałacem, od Emilii Plater', at: [-118.9, -35.2, -160], r: 50, text: 'Boardslide albo lipslide, min. 5 m.', ok: (d) => has(d, ['boardslide', 'lipslide']) && d.best.grind >= 5, val: metres('grind') },
  { id: 'fontanna', name: 'Fontanna w parku', at: [-53.6, -211.5, 0], r: 40, text: 'Ślizg po okrągłej cembrowinie.', ok: (d) => d.ids.includes('curve'), val: metres('grind') },
  { id: 'jerozolimskie', name: 'Rondo Dmowskiego', at: [248.1, 252.7, 19], r: 40, text: '5-0 albo nosegrind na murku.', ok: (d) => has(d, ['50', 'nosegrind']), val: pts },
  { id: 'fangora', name: 'Przy Muzeum', at: [124.1, -209.1, -70], r: 40, text: 'Linia za 1500 pkt.', ok: (d) => d.points >= 1500, val: pts },
  { id: 'quarter', name: 'Zagroda, quarter', zagroda: [-31, -7.2], r: 30, text: 'Wyskocz nad krawędź quartera i zrób 180.', ok: (d) => d.ids.includes('air') && has(d, ['fs180', 'bs180']), val: metres('air') },
  { id: 'linia', name: 'Zagroda, linia', zagroda: [-33.6, -7.1], r: 45, text: 'Trzy różne triki w jednej linii.', ok: (d) => d.ids.includes('line3'), val: pts },
];
const DEG = Math.PI / 180;
export function placeSpots(zag) { // zag = { toWorld, angle } albo null, gdy Zagrody nie ma w obszarze
  return SPOTS.filter((s) => !s.zagroda || zag).map((s) => { if (!s.zagroda) return { ...s, start: [s.at[0], s.at[1], s.at[2] * DEG] }; const a = zag.angle * DEG; return { ...s, start: [...zag.toWorld(...s.zagroda), Math.atan2(-Math.cos(a), -Math.sin(a))] }; });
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
