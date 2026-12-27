// Dachy kamienic Starego Miasta: kalenica równoległa do ulicy, stromo od frontu i łagodnie od podwórza. Bez three.js.
// Połać to półpłaszczyzna: wysokość = k · (odległość od linii okapu). Dach w punkcie ma najniższą z tych wysokości, więc naroża same układają się w kosze i grzbiety.
const SPADEK = 1.12; // tangens kąta połaci frontowej, ok. 48°
export function polacie(r, f, los) {
  const n = r.length, E = r.map((p, i) => { const q = r[(i + 1) % n], L = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1; return { L, nx: (q[1] - p[1]) / L, nz: -(q[0] - p[0]) / L, p, s: f[i] === 's' }; });
  let fronty = E.filter((e) => e.s && e.L > 3.4); if (!fronty.length) fronty = [E.reduce((a, b) => (b.L > a.L ? b : a))];
  const kier = []; for (const e of [...fronty].sort((a, b) => b.L - a.L)) if (!kier.some((k) => k.nx * e.nx + k.nz * e.nz > 0.8)) kier.push(e);
  const zasieg = (nx, nz) => Math.max(...r.map(([x, z]) => x * nx + z * nz)), glebia = (k) => zasieg(k.nx, k.nz) + zasieg(-k.nx, -k.nz), P = kier.slice(0, 4);
  const D = Math.min(...P.map(glebia)); if (D < 3) return null;
  const rh = Math.min(5.6, Math.max(2.2, D * 0.27)) * (0.88 + 0.24 * los), wynik = [], bieg = (k) => { const d = glebia(k), drugi = P.some((q) => q !== k && q.nx * k.nx + q.nz * k.nz < -0.8); return drugi ? d / 2 : Math.min(rh / SPADEK, d * 0.5); };
  for (const k of P) { const b = bieg(k), d = glebia(k); wynik.push({ nx: k.nx, nz: k.nz, o: zasieg(k.nx, k.nz), k: rh / b, front: 1 }); if (!P.some((q) => q !== k && q.nx * k.nx + q.nz * k.nz < -0.8)) wynik.push({ nx: -k.nx, nz: -k.nz, o: zasieg(-k.nx, -k.nz), k: rh / Math.max(1, d - b), front: 0 }); }
  return { rh, P: wynik };
}
export const wysokosc = (plan, x, z) => Math.max(0, Math.min(...plan.P.map((q) => (q.o - x * q.nx - z * q.nz) * q.k)));
