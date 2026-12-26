// Pięcioczłonowy tramwaj niskopodłogowy z pobranego modelu (public/modele/pojazdy/tramwaj.dat, pakuje scripts/pojazdy/tramwaj.mjs).
// Jeden opis wymiarów dla pakowania, ruchu, drzwi i rysowania. Metry; człon ma x do przodu od swojego środka.
const SX = 0.935, CUTS = [2.49, 11.26, 17.54, 22.29], LEN = [0, 1, 2].map((i) => (CUTS[i + 1] - CUTS[i]) * SX);
export const TRAM = {
  len: [LEN[0], LEN[1], LEN[2], LEN[1], LEN[0]], // człony od czoła, liczone od przegubu do przegubu
  doors: [[0.04], [1.61, -1.61], []], // środki drzwi: czoło, człon z drzwiami, człon środkowy
  gap: 0.6, // długość przegubu
  // Układ pliku źródłowego: miejsca podziału w osi x, skala, wysokość czerwonego pasa i krawędzi dachu, obrys drzwi, tablica, numer i czarne tło pod nimi [dół, góra, szerokość].
  model: { cuts: CUTS, SX, SY: 1.03, SZ: 0.93, BAND: 0.62, TOP: 3.2, DOOR: { w: 0.727, y: [0.3, 2.735] }, board: [2.66, 2.84, 1.36], number: [0.93, 1.015, 0.34], under: [[2.6, 2.95, 1.66], [0.79, 1.08, 0.7]] },
};
