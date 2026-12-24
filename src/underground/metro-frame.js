// Układ stacji Centrum: s = metry wzdłuż torów na południe, t = w bok od osi torów (na wschód dodatnie). Bez three.js.
// Stacja leży na lekkim łuku: środek i promień dopasowane do obrysów obu peronów z OpenStreetMap (odchyłka poniżej 0,2 m).
const OX = 1325.8, OZ = -353.87, R = 1130.63, A0 = 2.7927823658;
export const P = (s, t) => { const a = A0 - s / R; return [OX + (R - t) * Math.cos(a), OZ + (R - t) * Math.sin(a)]; };
export const ST = (x, z) => { const a = x - OX, b = z - OZ; return [(A0 - Math.atan2(b, a)) * R, R - Math.hypot(a, b)]; };
// Kierunki w punkcie s: [wzdłuż, w bok] jako wektory świata, oraz kąt osi u = s.
export const along = (s) => { const a = A0 - s / R; return [Math.sin(a), -Math.cos(a)]; };
export const across = (s) => { const a = A0 - s / R; return [-Math.cos(a), -Math.sin(a)]; };
export const angle = (s) => { const [x, z] = along(s); return Math.atan2(z, x); };

// Wysokości poziomów, przyjęte z liczby stopni i długości biegów w OSM.
export const Y = { street: 0, museum: -3.6, pit: -4, hall: -7.2, gallery: -10.8, platform: -14.5, rail: -15.6, bed: -15.9, navy: -7.0, grid: -7.6 };

// Prostokąt w (s, t) jako wielokąt świata; dłuższe boki dzielone, żeby szły po łuku.
export function rect(s0, s1, t0, t1) {
  const n = Math.max(1, Math.ceil((s1 - s0) / 8)), out = [];
  for (let i = 0; i <= n; i++) out.push(P(s0 + ((s1 - s0) * i) / n, t0));
  for (let i = n; i >= 0; i--) out.push(P(s0 + ((s1 - s0) * i) / n, t1));
  return out;
}
export const poly = (list) => list.map(([s, t]) => P(s, t));
