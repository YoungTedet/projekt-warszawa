// Nazwy trików, punkty i lista wyzwań. Strony liczone względem klatki piersiowej jadącego (regular: lewa stopa z przodu).
export const FLIPS = {
  kick: { name: 'kickflip', axis: 'roll', dir: 1, period: Math.PI * 2, time: 0.46, points: 300 },
  heel: { name: 'heelflip', axis: 'roll', dir: -1, period: Math.PI * 2, time: 0.46, points: 320 },
  shove: { name: 'pop shove-it', axis: 'yaw', dir: 1, period: Math.PI, time: 0.36, points: 220 },
};
export const GOALS = [
  ['ollie', 'Ollie'], ['fs180', 'Frontside 180'], ['bs180', 'Backside 180'], ['spin360', '360'], ['kick', 'Kickflip'],
  ['air', 'Wyskok z rampy'], ['5050', '50-50'], ['boardslide', 'Boardslide'], ['heel', 'Heelflip'], ['shove', 'Pop shove-it'],
];

// Skręt w lewo (dodatni) to frontside dla regular, a po obrocie o 180° (switch) odwrotnie.
export const sideOf = (sign, sw) => ((sign > 0) !== sw ? 'Frontside' : 'Backside');

export function describeAir({ half, sw, flips, height, popped, ramped }) {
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
  if (ramped && height > 0.15) { ids.push('air'); if (names[0] !== 'Wyskok z rampy') points += 120; }
  return { ids, names, points };
}
