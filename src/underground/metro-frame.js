// Układy stacji metra: s = metry wzdłuż torów, t = w bok od osi torów. Bez three.js.
// Rama to { P, ST, along, across, angle, rect, poly }. Dostają ją w parametrze Mesh3, Prints, Trains, stationMaterial i MetroSim; bez parametru liczą dla stacji Centrum.
// W każdej ramie across = along obrócone tak samo: gdy s rośnie na południe, t rośnie na wschód.
function frame(P, ST, along) {
  const across = (s) => { const [x, z] = along(s); return [z, -x]; }, angle = (s) => { const [x, z] = along(s); return Math.atan2(z, x); };
  // Prostokąt w (s, t) jako wielokąt świata; dłuższe boki dzielone, żeby szły po łuku.
  const rect = (s0, s1, t0, t1) => {
    const n = Math.max(1, Math.ceil((s1 - s0) / 8)), out = [];
    for (let i = 0; i <= n; i++) out.push(P(s0 + ((s1 - s0) * i) / n, t0));
    for (let i = n; i >= 0; i--) out.push(P(s0 + ((s1 - s0) * i) / n, t1));
    return out;
  };
  return { P, ST, along, across, angle, rect, poly: (list) => list.map(([s, t]) => P(s, t)) };
}
// Stacja na łuku: środek (x, z), promień osi torów i kąt punktu s = 0.
export const arcFrame = (OX, OZ, R, A0) => frame(
  (s, t) => { const a = A0 - s / R; return [OX + (R - t) * Math.cos(a), OZ + (R - t) * Math.sin(a)]; },
  (x, z) => { const a = x - OX, b = z - OZ; return [(A0 - Math.atan2(b, a)) * R, R - Math.hypot(a, b)]; },
  (s) => { const a = A0 - s / R; return [Math.sin(a), -Math.cos(a)]; });
// Stacja prosta: punkt s = 0, t = 0 i kierunek rosnącego s w stopniach od osi x (wschód) w stronę z (południe).
export function lineFrame(x0, z0, deg) {
  const ux = Math.cos((deg * Math.PI) / 180), uz = Math.sin((deg * Math.PI) / 180);
  return frame((s, t) => [x0 + ux * s + uz * t, z0 + uz * s - ux * t], (x, z) => { const a = x - x0, b = z - z0; return [a * ux + b * uz, a * uz - b * ux]; }, () => [ux, uz]);
}

// Stacja Centrum: s na południe, t na wschód. Leży na lekkim łuku dopasowanym do obrysów obu peronów z OpenStreetMap (odchyłka poniżej 0,2 m).
export const CENTRUM_FRAME = arcFrame(1325.8, -353.87, 1130.63, 2.7927823658);
export const { P, ST, along, across, angle, rect, poly } = CENTRUM_FRAME;

// Wysokości poziomów stacji Centrum, przyjęte z liczby stopni i długości biegów w OSM.
export const Y = { street: 0, museum: -3.6, pit: -4, hall: -7.2, gallery: -10.8, platform: -14.5, rail: -15.6, bed: -15.9, navy: -7.0, grid: -7.6 };
