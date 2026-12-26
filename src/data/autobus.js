// Krótki autobus z pobranego modelu (public/modele/pojazdy/autobus.dat, pakuje scripts/pojazdy/autobus.mjs).
// Jeden opis wymiarów dla pakowania, ruchu, drzwi i rysowania. Metry; x do przodu od środka, prawa burta ma z dodatnie.
export const AUTOBUS = {
  L: 12, W: 2.55, wheels: [-2.75, 3.08], r: 0.48, // koła: tylna i przednia oś
  doors: [4.59, -0.41], DOOR: { w: 0.75, y: [0.27, 2.47] },
  cab: 5.6, plates: [[5.745, 0.55], [-6.003, 0.75]], // przedni koniec wnętrza, tablice rejestracyjne (x, y)
  // Dla pakowania: góra czerwonego pasa, dół czarnego pasa okien, góra okien, krawędź dachu.
  model: { BAND: 0.62, SILL: 1.1, HEAD: 2.52, TOP: 2.84 },
};
