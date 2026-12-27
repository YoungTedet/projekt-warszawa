// Okolice Zamku Królewskiego: osobny kawałek mapy, wczytywany z ?obszar=zamek. Układ jak w area.js: metry, x na wschód, z na południe.
export const ZAMEK = {
  name: 'Warszawa – Zamek Królewski i Stare Miasto',
  bbox: { south: 52.2455, west: 21.0085, north: 52.2515, east: 21.0195 },
  // Punkt (0, 0) to Kolumna Zygmunta. Wysokość y = 0 w tym kawałku to `zero` metrów n.p.m., niżej niż najniższy punkt terenu, więc nic nie leży pod y = 0.
  origin: { lat: 52.247253, lon: 21.013378 },
  zero: 77,
  tileSize: 200,
  boundaryStreets: ['Podwale', 'Bugaj', 'Senatorska', 'Krakowskie Przedmieście'],
};
