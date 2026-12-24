// Nazwy trików, punkty i lista wyzwań. Strony liczone względem klatki piersiowej jadącego (regular: lewa stopa z przodu).
export const FLIPS = {
  kick: { name: 'kickflip', axis: 'roll', dir: 1, period: Math.PI * 2, time: 0.46, points: 300 },
  heel: { name: 'heelflip', axis: 'roll', dir: -1, period: Math.PI * 2, time: 0.46, points: 320 },
  shove: { name: 'pop shove-it', axis: 'yaw', dir: 1, period: Math.PI, time: 0.36, points: 220 },
  // spin: ile obrotów deski w poziomie przypada na jeden obrót wokół osi podłużnej
  varial: { name: 'varial kickflip', axis: 'roll', dir: 1, spin: 0.5, period: Math.PI * 2, time: 0.5, points: 480 },
  tre: { name: '360 flip', axis: 'roll', dir: 1, spin: 1, period: Math.PI * 2, time: 0.62, points: 720 },
};
// Ślizgi: tilt = pochylenie deski (nos w górę dodatnio), off = przesunięcie na bok przeszkody, hard = jak szybko ucieka balans.
export const GRINDS = {
  '5050': { name: '50-50', points: 200, hard: 1 }, '50': { name: '5-0', points: 260, hard: 1.35, tilt: 0.2 }, nosegrind: { name: 'nosegrind', points: 300, hard: 1.5, tilt: -0.2 },
  boardslide: { name: 'boardslide', points: 280, hard: 1 }, lipslide: { name: 'lipslide', points: 340, hard: 1.1 },
  noseslide: { name: 'noseslide', points: 260, hard: 1.2, off: 0.27 }, tailslide: { name: 'tailslide', points: 360, hard: 1.4, off: 0.27 },
};
export const GOALS = [
  ['ollie', 'Ollie'], ['fs180', 'Frontside 180'], ['bs180', 'Backside 180'], ['spin360', '360'], ['kick', 'Kickflip'],
  ['air', 'Wyskok z rampy'], ['5050', '50-50'], ['boardslide', 'Boardslide'], ['heel', 'Heelflip'], ['shove', 'Pop shove-it'],
  ['varial', 'Varial kickflip'], ['tre', '360 flip'], ['manual', 'Manual'], ['nosemanual', 'Nose manual'], ['grab', 'Grab'],
  ['50', '5-0'], ['nosegrind', 'Nosegrind'], ['noseslide', 'Noseslide'], ['tailslide', 'Tailslide'], ['curve', 'Ślizg po łuku'],
];

// Jak zrobić trik: podpowiedź pokazywana dla pierwszego niezaliczonego.
export const HOWTO = {
  ollie: 'Rozpędź się (W). Przytrzymaj spację i puść, gdy pasek dojdzie do jasnego pola.',
  fs180: 'Trzymając spację, wciśnij A. Puść spację i trzymaj A, aż obrócisz się tyłem.', bs180: 'To samo co frontside, ale z D.',
  spin360: 'Najpierw zamach: ze spacją trzymaj D przez pół sekundy. Po wybiciu dalej trzymaj D.',
  kick: 'Po wybiciu naciśnij J. Naciśnij J drugi raz, gdy znacznik wejdzie w jasne pole.', heel: 'Jak kickflip, ale z K.', shove: 'Jak kickflip, ale z L. Deska obraca się szybciej.',
  air: 'Najedź szybko na rampę. Na quarterze bez W wrócisz na rampę, z W wylądujesz na podeście.',
  5050: 'Jedź prawie równolegle do murka. Wybij się i trzymaj E. Balansuj A i D.', boardslide: 'Najedź jak na 50-50, obróć się w locie o 90° i trzymaj E.',
  varial: 'Po wybiciu U, potem U w jasnym polu.', tre: 'Pełne wybicie, od razu O, potem O w jasnym polu.',
  manual: 'W czasie jazdy naciśnij Q. S przechyla na ogon, W na nos. Q kończy.', nosemanual: 'Trzymaj W i naciśnij Q.', grab: 'Po wysokim wybiciu przytrzymaj G i puść przed ziemią.',
  50: 'Jak 50-50, ale w locie naciśnij jeszcze S.', nosegrind: 'Jak 50-50, ale w locie naciśnij jeszcze W.', noseslide: 'Jak boardslide, z W naciśniętym w locie.', tailslide: 'Jak boardslide, z S naciśniętym w locie.',
  curve: 'Wskocz na cembrowinę fontanny jak na 50-50 i jedź po niej dalej. Na łuku mocniej balansuj A i D.',
};

// Skręt w lewo (dodatni) to frontside dla regular, a po obrocie o 180° (switch) odwrotnie.
export const sideOf = (sign, sw) => ((sign > 0) !== sw ? 'Frontside' : 'Backside');

export function describeAir({ half, sw, flips, height, popped, ramped, grab = 0, grabName = 'Indy' }) {
  const ids = [], names = [];
  let points = 0;
  const flipName = flips.map((f) => (f.turns > 1 ? (f.turns === 2 ? 'double ' : `${f.turns}× `) : '') + (f.type === 'shove' && f.turns > 1 ? `${f.turns * 180} shove-it`.replace(/^/, '') : FLIPS[f.type].name));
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
  if (ramped && height > 0.15) { ids.push('air'); if (names[0] !== 'Wyskok z rampy') points += 120; }
  return { ids, names, points };
}
