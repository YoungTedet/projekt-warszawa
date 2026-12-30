// Gdzie przy spocie stoją pozostali zawodnicy: w rzędzie wzdłuż przeszkody, po stronie, której kamera nie ma za plecami, na wolnym i równym gruncie, z dala od toru jazdy. Bez three.js.
const { hypot, atan2 } = Math;
// P: spot z ../skejt/miejsce.js, W: CollisionWorld. Oddaje do `ile` miejsc { x, z, ang }, ang: przodem do przeszkody.
export function widownia(P, W, ile = 7) {
  const wolne = (x, z) => !W.hits(x, z, 0, 0.35, 1.8, 0, 0) && Math.abs(W.floor(x, z, 1.3)) < 0.06, tor = P.droga.map((q) => P.punkt(...q)), omin = [P.stoi, P.rozmowa, P.deska, P.patrzy, P.punkt(...P.start)], l = [];
  const odToru = (x, z) => { let d = Infinity; for (let i = 1; i < tor.length; i++) { const [a, b] = [tor[i - 1], tor[i]], dx = b[0] - a[0], dz = b[1] - a[1], k = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz))); d = Math.min(d, hypot(a[0] + dx * k - x, a[1] + dz * k - z)); } return d; };
  const srodek = (P.start[0] + P.stop) / 2, v0 = P.start[1], cel = P.punkt(P.stop - (P.stop - P.start[0]) * 0.3, v0);
  for (const s of [-(P.bok || 1), P.bok || 1]) for (const dv of [4.4, 5.4, 6.4, 7.4]) for (let k = 0; k < 22 && l.length < ile; k++) { const u = srodek + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 1.35 + (dv > 5 ? 0.5 : 0), [x, z] = P.punkt(u, v0 + s * dv); if (odToru(x, z) < 3 || !wolne(x, z) || l.some((q) => hypot(q.x - x, q.z - z) < 1.15) || omin.some((q) => hypot(q[0] - x, q[1] - z) < 1.6)) continue; l.push({ x, z, ang: atan2(cel[1] - z, cel[0] - x) }); }
  return l;
}
