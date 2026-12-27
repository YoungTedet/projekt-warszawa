// Centrum widziane ze Starego Miasta: far.bin ma w tym miejscu pustkę (tam zaczyna się mapa szczegółowa), więc uproszczone bryły, ulice i zieleń bierzemy z city.json.
// Wczytuje je dopiero mapa w telefonie (FarCity z opcją `centrum`). Bez three.js.
const SCIANY = [[21, 23, 24, 20], [0, 1, 6, 10, 3], [8, 2, 9], [26, 27, 28]], DACHY = [[2, 0], [0, 1, 4, 11], [1, 3], [3, 4]]; // numery z config/far.js według stylu bryły
const pary = (a) => { const o = []; for (let i = 0; i + 1 < a.length; i += 2) o.push([a[i] / 100, a[i + 1] / 100]); return o; };
export function zarys(city, [dx, dz]) {
  const bryly = [], ulice = [], tereny = [], drzewa = [], T = Array.isArray(city.tiles) ? city.tiles : Object.values(city.tiles), P = (a) => pary(a).map(([x, z]) => [x + dx, z + dz]); let nr = 0;
  for (const t of T) {
    for (const b of t.buildings ?? []) {
      const top = b.y1 / 100, base = b.y0 / 100; if (top - base < 2 || b.k || b.r[0].length < 6) continue; const h = [...b.g].reduce((q, c) => (q * 31 + c.charCodeAt(0)) % 9973, 7), s = Math.max(0, Math.min(3, b.s)), roof = Math.max(0, ' ghpd'.indexOf(b.rs ?? ' '));
      bryly.push({ style: s, roof, top, base: base < 1 ? 0 : base, rh: roof ? (b.rh ?? 0) / 100 : 0, wall: SCIANY[s][h % SCIANY[s].length], rc: DACHY[s][h % DACHY[s].length], kol: b.c, kolD: b.rc, rings: b.r.map(P), keys: b.r.map((r) => Array.from({ length: r.length / 2 }, () => (nr += 7))), seed: (h + 0.5) / 9973 });
    }
    for (const r of t.roads ?? []) if (!r.up) ulice.push({ kind: r.w >= 900 ? 0 : 1, w: r.w / 100, pts: P(r.p) });
    for (const a of t.areas ?? []) if (a.k !== 'parking') tereny.push({ k: a.k, rings: a.r.map(P) });
    for (let i = 0; i + 2 < (t.trees?.length ?? 0); i += 3) drzewa.push([t.trees[i] / 100 + dx, t.trees[i + 1] / 100 + dz]);
  }
  return { bryly, ulice, tereny, drzewa };
}
