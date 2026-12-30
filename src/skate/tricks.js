// Nazwy trików, punkty i lista wyzwań. Strony liczone względem klatki piersiowej jadącego (regular: lewa stopa z przodu).
const flip = (name, dir, spin, time, points) => ({ name, axis: 'roll', dir, spin, period: Math.PI * 2, time, points }), shuv = (name, spin, time, points) => ({ name, axis: 'yaw', dir: Math.sign(spin), spin, period: Math.abs(spin) * Math.PI, time, points });
// dir: 1 kickflip, −1 heelflip; spin: obrót deski w poziomie w połówkach (dodatni backside, ujemny frontside); time: czas pełnego obrotu.
export const FLIPS = {
  kick: flip('kickflip', 1, 0, 0.46, 300), heel: flip('heelflip', -1, 0, 0.46, 320),
  shove: shuv('pop shove-it', 1, 0.36, 220), fshove: shuv('FS pop shove-it', -1, 0.36, 240), shove360: shuv('360 shove-it', 2, 0.54, 460), fshove360: shuv('FS 360 shove-it', -2, 0.54, 480),
  varial: flip('varial kickflip', 1, 1, 0.5, 480), tre: flip('360 flip', 1, 2, 0.62, 720), hard: flip('hardflip', 1, -1, 0.54, 620), hard360: flip('360 hardflip', 1, -2, 0.64, 900),
  vheel: flip('varial heelflip', -1, -1, 0.5, 500), laser: flip('laser flip', -1, -2, 0.62, 840), inward: flip('inward heelflip', -1, 1, 0.54, 600), inward360: flip('360 inward heelflip', -1, 2, 0.64, 880),
};
// Ślizgi: tilt = pochylenie deski (nos w górę dodatnio), off = przesunięcie na bok przeszkody, hard = jak szybko ucieka balans.
export const GRINDS = {
  '5050': { name: '50-50', points: 200, hard: 1 }, '50': { name: '5-0', points: 260, hard: 1.35, tilt: 0.2 }, nosegrind: { name: 'nosegrind', points: 300, hard: 1.5, tilt: -0.2 },
  boardslide: { name: 'boardslide', points: 280, hard: 1 }, lipslide: { name: 'lipslide', points: 340, hard: 1.1 },
  noseslide: { name: 'noseslide', points: 260, hard: 1.2, off: 0.27 }, tailslide: { name: 'tailslide', points: 360, hard: 1.4, off: 0.27 },
};
// Chwyty: która ręka i która krawędź deski.
export const GRABS = { indy: 'Indy', melon: 'Melon', nose: 'Nose', tail: 'Tail', mute: 'Mute', stale: 'Stalefish', double: 'Double' };
export const GOALS = [
  ['ollie', 'Ollie'], ['fs180', 'Frontside 180'], ['bs180', 'Backside 180'], ['spin360', '360'], ['kick', 'Kickflip'],
  ['air', 'Wyskok z rampy'], ['5050', '50-50'], ['boardslide', 'Boardslide'], ['heel', 'Heelflip'], ['shove', 'Pop shove-it'], ['nollie', 'Nollie'], ['hard', 'Hardflip'],
  ['varial', 'Varial kickflip'], ['tre', '360 flip'], ['manual', 'Manual'], ['nosemanual', 'Nose manual'], ['grab', 'Grab'],
  ['50', '5-0'], ['nosegrind', 'Nosegrind'], ['noseslide', 'Noseslide'], ['tailslide', 'Tailslide'], ['curve', 'Ślizg po łuku'],
  ['revert', 'Revert w linii'], ['slappy', 'Slappy na krawężniku'], ['line3', 'Linia z trzech trików'],
];

// Jak zrobić trik. L = nazwy klawiszy albo przycisków dla używanego urządzenia (labels.js), m = 1 regular, −1 goofy lub switch.
export const HOWTO = {
  ollie: 'Rozpędź się (W). Przytrzymaj spację i puść, gdy pasek dojdzie do jasnego pola.',
  fs180: 'Trzymając spację, wciśnij A. Puść spację i trzymaj A, aż obrócisz się tyłem.', bs180: 'To samo co frontside, ale z D.',
  spin360: 'Najpierw zamach: ze spacją trzymaj D przez pół sekundy. Po wybiciu dalej trzymaj D.',
  kick: 'Po wybiciu naciśnij J. Naciśnij J drugi raz, gdy znacznik wejdzie w jasne pole.', heel: 'Jak kickflip, ale z K.', shove: 'Jak kickflip, ale z L. Deska obraca się szybciej.',
  nollie: 'Tylko gestami: przełącz sterowanie w menu (Enter).', hard: 'Tylko gestami: przełącz sterowanie w menu (Enter).',
  air: 'Najedź szybko na rampę: wylecisz nad rurkę i wrócisz na łuk. W wciśnięte dopiero na łuku przenosi na podest. Najazd skosem albo ćwierć obrotu w locie kończy się ślizgiem po rurce.',
  5050: 'Najedź na murek lub poręcz pod skosem i wyskocz w ich stronę. Deska sama siada na krawędzi. Balansuj A i D, a spacją zeskoczysz.', boardslide: 'Wyskocz na krawędź i w locie zacznij obrót w jej stronę (A lub D). Deska sama stanie w poprzek. W czasie ślizgu to samo robi E.', lipslide: 'Jak boardslide, ale obróć się w drugą stronę, od krawędzi: nad przeszkodą przechodzi ogon.',
  varial: 'Po wybiciu U, potem U w jasnym polu.', tre: 'Pełne wybicie, od razu O, potem O w jasnym polu.',
  manual: 'W czasie jazdy naciśnij Q. S przechyla na ogon, W na nos. Q kończy.', nosemanual: 'Trzymaj W i naciśnij Q.', grab: 'Po wysokim wybiciu przytrzymaj G i puść przed ziemią.',
  50: 'Jak 50-50, ale naciśnij jeszcze S: w locie albo już na krawędzi.', nosegrind: 'Jak 50-50, ale naciśnij jeszcze W: w locie albo już na krawędzi.', noseslide: 'Zacznij obrót w stronę krawędzi (A lub D) i wyląduj tuż przed nią: na krawędź trafi sam nos. Na pewno wyjdzie, gdy w locie naciśniesz W od nowa.', tailslide: 'Zacznij obrót od krawędzi (A lub D) i wyląduj tuż przed nią: na krawędź trafi sam ogon. Na pewno wyjdzie, gdy w locie naciśniesz S.',
  slappy: 'Jedź jezdnią prawie wzdłuż krawężnika, przytrzymaj spację i skręć na niego pod małym kątem. Bez przysiadu deska się tylko zsunie.',
  revert: 'Wyląduj czysto obrót albo wyskok z rampy i od razu naciśnij C. Deska obróci się na ziemi, a linia trwa dalej.',
  line3: 'Połącz trzy różne triki: po czystym lądowaniu masz chwilę na Q (manual) albo C (revert), a z manuala wybijasz się spacją.',
  curve: 'Wskocz na cembrowinę fontanny jak na 50-50 i jedź po niej dalej. Na łuku mocniej balansuj A i D.',
};
const GESTURE = {
  ollie: (L) => `${L.feet} w dół, przytrzymaj pół sekundy i szybko w górę. Im dłuższy przysiad i szybszy ruch, tym wyżej.`, nollie: (L) => `Odwrotnie niż ollie: ${L.feet.toLowerCase()} w górę, przytrzymaj, szybko w dół.`,
  fs180: (L, a) => `W przysiadzie skieruj ${L.bodyAcc} w ${a[0]}, wybij się i trzymaj, aż obrócisz się tyłem.`, bs180: (L, a) => `Jak frontside 180, ale w ${a[1]}.`,
  spin360: (L) => `Zamach: w przysiadzie trzymaj ${L.bodyAcc} w bok przez pół sekundy. Wybij się mocno i trzymaj dalej.`,
  kick: (L, a) => `Jak ollie, ale w górę i na skos w ${a[0]}.`, heel: (L, a) => `Jak ollie, ale w górę i na skos w ${a[1]}.`, shove: (L, a) => `Z dołu szybkim łukiem po obwodzie w ${a[0]}. Nie przechodź przez środek.`,
  varial: (L, a) => `Przysiad na dole i w ${a[1]}, potem prosto w górę i w ${a[0]}.`, hard: (L, a) => `Przysiad na dole i w ${a[0]}, potem w górę i w ${a[0]}.`, tre: (L, a) => `Zacznij w ${a[1]}, szybko przez dół i w górę na skos w ${a[0]}. Wybij się wysoko, deska potrzebuje czasu.`,
  air: (L) => `Najedź szybko na rampę: wylecisz nad rurkę i wrócisz na łuk. Ollie zrobione gdziekolwiek na łuku dodaje wysokości. ${L.over} dopiero na łuku przenosi na podest. Najazd skosem albo ćwierć obrotu w locie kończy się ślizgiem po rurce.`,
  5050: (L) => `Najedź na murek lub poręcz pod skosem i zrób ollie w ich stronę. Deska sama siada na krawędzi. Balans: ${L.body}, zeskok: kolejne ollie.`, boardslide: (L) => `Zrób ollie na krawędź i w locie zacznij obrót w jej stronę (${L.body}). Deska sama stanie w poprzek. Możesz też już w ślizgu przytrzymać ${L.feetAcc} w bok.`, lipslide: (L) => `Jak boardslide, ale obróć się w drugą stronę, od krawędzi (${L.body}): nad przeszkodą przechodzi ogon.`,
  50: (L) => `Jak 50-50, ale w locie wychyl ${L.feetAcc} w dół. Już na krawędzi wystarczy lekko.`, nosegrind: (L) => `Jak 50-50, ale po wybiciu puść ${L.feetAcc} i wychyl znów w górę: w locie albo już na krawędzi.`, noseslide: (L) => `Zacznij obrót w stronę krawędzi (${L.body}) i wyląduj tuż przed nią: na krawędź trafi sam nos. Na pewno wyjdzie, gdy w locie puścisz ${L.feetAcc} i wychylisz znów w górę.`, tailslide: (L) => `Zacznij obrót od krawędzi (${L.body}) i wyląduj tuż przed nią: na krawędź trafi sam ogon. Na pewno wyjdzie, gdy w locie wychylisz ${L.feetAcc} w dół.`,
  manual: (L) => `W czasie jazdy lekko w dół i przytrzymaj: ${L.soft}. Wychyleniem łapiesz balans.`, nosemanual: (L) => `Lekko w górę i przytrzymaj: ${L.soft}.`,
  grab: (L) => `Wybij się wysoko i w locie przytrzymaj ${L.gl} albo ${L.gr}. Kierunek ${L.feetGen} wybiera chwyt. Puść przed ziemią.`,
  slappy: (L) => `Jedź jezdnią prawie wzdłuż krawężnika, zrób przysiad (${L.feetAcc} w dół) i skręć na niego pod małym kątem. Bez przysiadu deska się tylko zsunie.`,
  revert: (L) => `Wyląduj czysto obrót i od razu ${L.revert}. Deska obróci się na ziemi, a linia trwa dalej.`,
  line3: () => 'Połącz trzy różne triki. Po czystym lądowaniu masz chwilę na manual albo revert, a z manuala możesz się znów wybić.',
  curve: (L) => `Wskocz na cembrowinę fontanny jak na 50-50 i jedź dalej. Na łuku mocniej balansuj (${L.body}).`,
};
export const howto = (id, L, m = 1) => (L.gest ? GESTURE[id]?.(L, m > 0 ? ['lewo', 'prawo'] : ['prawo', 'lewo']) : HOWTO[id]) ?? '';

// Skręt w lewo (dodatni) to frontside dla regular, a po obrocie o 180° (switch) odwrotnie.
export const sideOf = (sign, sw) => ((sign > 0) !== sw ? 'Frontside' : 'Backside');

const mala = (t) => (/^[A-Z]{2}/.test(t) ? t : t[0].toLowerCase() + t.slice(1)); // „FS pop shove-it” zostaje wielkimi
export function describeAir({ half, sw, flips, height, popped, ramped, nollie = false, other = false, grab = 0, grabName = 'Indy' }) {
  const ids = [], names = [];
  let points = 0;
  const flipName = flips.map((f) => (f.turns > 1 ? (f.turns === 2 ? 'double ' : `${f.turns}× `) : '') + FLIPS[f.type].name);
  flips.forEach((f) => { ids.push(f.type); points += FLIPS[f.type].points * f.turns; });
  if (half) {
    const deg = Math.abs(half) * 180, side = sideOf(half, sw);
    names.push(`${side} ${deg}${flipName.length ? ' ' + flipName.join(' + ') : ''}`);
    ids.push(deg === 180 ? (side === 'Frontside' ? 'fs180' : 'bs180') : deg === 360 ? 'spin360' : `spin${deg}`);
    points += deg === 180 ? 180 : deg === 360 ? 650 : 1400;
  } else if (flipName.length) { const n = flipName.join(' + '); names.push(n[0].toUpperCase() + n.slice(1)); }
  else if (ramped) { if (height > 0.15) { names.push('Wyskok z rampy'); points += 90 + Math.round(height * 160); } }
  else if (popped && height > 0.22) { names.push('Ollie'); ids.push('ollie'); points += 60 + Math.round(height * 80); }
  if (grab > 0.16) { if (names[0] === 'Ollie' || names[0] === 'Wyskok z rampy') names.shift(); names.push(`${grabName} grab`); ids.push('grab'); points += 120 + Math.round(grab * 420); }
  if (nollie && names.length && !ramped) { names[0] = names[0] === 'Ollie' ? 'Nollie' : `Nollie ${mala(names[0])}`; ids.push('nollie'); points = Math.round(points * 1.2); }
  if (ramped && height > 0.15) { ids.push('air'); if (names[0] !== 'Wyskok z rampy') points += 120; }
  if (other && names.length && !ramped) { names[0] = `Switch ${mala(names[0])}`; points = Math.round(points * 1.15); }
  return { ids, names, points };
}

// Krótka przyczyna gleby: co poszło nie tak i co zrobić następnym razem. w = szczegóły z fizyki.
const s2 = (v) => v.toFixed(2).replace('.', ','), CATCH = { kick: 'J', heel: 'K', shove: 'L', varial: 'U', tre: 'O' };
export function why(reason, w = {}, L = {}) {
  const k = CATCH[w.flip] ?? 'J', g = L.gest, turn = w.body > 0 ? L.left ?? 'A' : L.right ?? 'D';
  switch (reason) {
    case 'Deska niezłapana': return !w.flip ? 'Deska musi skończyć obrót, zanim dotkniesz krawędzi.' : g ? (w.self ? 'Złap deskę: pchnij jeszcze raz, gdy znacznik wejdzie w jasne pole.' : 'Za nisko na ten trik. Dłuższy przysiad i szybsze wybicie dają więcej czasu.') : w.turn < 0.8 ? `Obrót zaczęty za późno. Naciśnij ${k} zaraz po wybiciu.` : `Naciśnij ${k} drugi raz, gdy znacznik wejdzie w jasne pole.`;
    case 'Złapana bokiem': return `Złapana ${w.off < 0 ? 'za wcześnie' : 'za późno'} o ${s2(Math.abs(w.off))} s. Łap w jasnym polu.`;
    case 'Obrót niedokręcony': return `Zabrakło ${w.deg}°. Weź większy zamach przed wybiciem i trzymaj ${turn} dłużej.`;
    case 'Obrót przekręcony': return `O ${w.deg}° za dużo. Puść ${turn} wcześniej.`;
    case 'Utrata balansu': return `Kontruj wcześniej: wskaźnik uciekł w ${w.bal > 0 ? `prawo, trzeba było ${L.left ?? 'A'}` : `lewo, trzeba było ${L.right ?? 'D'}`}.`;
    case 'Za mocno na ogon': return g ? 'Za duże wychylenie. Manual trzyma się na lekkim ruchu.' : 'Naciśnij W, zanim wskaźnik dojdzie do końca.';
    case 'Przez nos': return g ? 'Za duże wychylenie. Nose manual trzyma się na lekkim ruchu.' : 'Naciśnij S, zanim wskaźnik dojdzie do końca.';
    case 'Za późno puszczona deska': return `Puść ${L.gl ? 'chwyt' : 'G'}, gdy zaczynasz opadać.`;
    case 'Za wysoko': return `Lądowanie na płaskie z ${s2(w.height ?? 0).slice(0, -1)} m. Celuj w rampę.`;
    case 'Uderzenie': return w.near === 'nisko' ? `Za niskie wybicie na tę krawędź. ${g ? 'Dłuższy przysiad i szybszy ruch dają więcej wysokości.' : 'Puść spację dopiero w jasnym polu.'}` : w.near === 'stromo' ? 'Za stromy najazd na ślizg. Podjedź bardziej wzdłuż krawędzi.' : 'Przeszkoda jest wyższa niż krawężnik. Przeskocz ją albo omiń.';
    case 'Sufit': return 'Za wysoki skok pod stropem. Wybij się słabiej albo dopiero na otwartej przestrzeni.';
    case 'Zderzenie z człowiekiem': return 'Ktoś nie zdążył odskoczyć. Omijaj tłum szerzej albo zwolnij.';
    case 'Płytki dla niewidomych': return w.slide ? 'Powerslide na wypustkach blokuje kółka. Zahamuj przed nimi.' : 'Kółka zahaczyły o wypustki w skręcie. Przejeżdżaj przez nie prosto.';
    case 'Schody': return w.grind ? 'Zejście z deski na stopnie. Punkty zostają. Z dłuższych schodów wybij się dalej w bok.' : w.up ? 'Schodów nie da się podjechać. Wnieś deskę pieszo albo znajdź pochylnię.' : w.land ? 'Lądowanie na stopniach. Przeskocz całe schody albo zjedź po poręczy.' : 'Deska nie zjedzie po stopniach. Wskocz na krawędź stopnia i jedź wzdłuż niej, przeskocz całe schody albo zjedź po poręczy.';
    case 'Trawa': return w.land ? 'Deska nie ląduje na trawie. Połóż drewnianą płytę albo doleć do chodnika.' : 'Na trawę wjeżdżaj powoli albo po drewnianych płytach: leżą przy trawnikach, pieszo łapiesz je klawiszem E.';
    case 'Krawężnik': return w.short ? 'Za krótki skok. Wybij się bliżej krawężnika albo mocniej.' : `Przeskocz go ollie, najedź w manualu z nosem w górze albo użyj obniżenia przy przejściu.`;
    default: return '';
  }
}
