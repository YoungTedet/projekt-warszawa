// Pnie, latarnie i słupy jako koła [x, z, promień]: zwykłe kolizje miasta ich nie znają, a przy 50 km/h przejazd przez drzewo widać. Bez three.js.
export function slupki(city, blisko = null) {
  const o = [], add = (x, z, r) => { if (!blisko || blisko(x, z)) o.push([x, z, r]); };
  for (const t of Object.values(city.tiles)) { for (let i = 0; i + 1 < (t.trees?.length ?? 0); i += 2) add(t.trees[i] / 100, t.trees[i + 1] / 100, 0.24); for (const [l, k, r] of [[t.lamps, 3, 0.13], [t.parkLamps, 3, 0.1], [t.poles, 4, 0.15], [t.signs, 4, 0.06]]) for (let i = 0; l && i + k <= l.length; i += k) add(l[i] / 100, l[i + 1] / 100, r); }
  return o;
}
