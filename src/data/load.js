// Wczytuje gotowy plik miasta. Aplikacja nigdy nie odpytuje Overpass.
export async function loadCity(url = `${import.meta.env.BASE_URL}data/city.json`) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Brak danych miasta (${res.status}). Uruchom: npm run data`);
  return res.json();
}
// Centymetry z pliku → punkty [x, z] w metrach.
export function unpack(flat) {
  const out = new Array(flat.length / 2);
  for (let i = 0; i < out.length; i++) out[i] = [flat[2 * i] / 100, flat[2 * i + 1] / 100];
  return out;
}
