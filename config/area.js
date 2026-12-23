// JEDYNE miejsce, w którym definiuje się obszar mapy.
// Powiększenie mapy = zmiana `bbox` i ponowne `npm run data`.
export const AREA = {
  name: 'Warszawa – Śródmieście',
  // Zasięg świata w stopniach: S, W, N, E (kwartał + ok. 150 m otoczenia).
  bbox: { south: 52.2260, west: 20.9955, north: 52.2370, east: 21.0145 },
  // Początek układu lokalnego (0,0). Stały, niezależny od bboxa, żeby
  // powiększenie mapy nie przesuwało landmarków ani miejsc szybkiego przejścia.
  origin: { lat: 52.2318, lon: 21.0060 },
  // Bok kafla w metrach.
  tileSize: 200,
  // Ulice wyznaczające kwartał, używane do kontroli, czy bbox czegoś nie ucina.
  boundaryStreets: ['Aleja Jana Pawła II', 'Marszałkowska', 'Świętokrzyska', 'Aleje Jerozolimskie'],
};
