// Miejsca misji „Ostatnia małpka”, bez three.js: wspólne dla gry, map i testu. Pochód rusza z placyku za Domami Centrum, przecina Marszałkowską i idzie na wprost do głównego wejścia Pałacu.
export const LESZEK = { x: 375.5, z: 6.5, ang: Math.PI }; // stoi między Pasażem Wiecha a przejściem przez Domy Centrum, twarzą na zachód
export const ROZMOWA = [373.6, 6.9];
export const KONTRA = { x: 262, z: 27, ang: 0 }; // kontrprotest za Marszałkowską, twarzą do nadchodzących
export const PALAC = { x: 84.5, z: -1.5, ang: 0 }; // urzędnik przed głównym wejściem, twarzą na wschód
// Kolejne cele pochodu: dokąd prowadzi znacznik, z jakiej odległości się zalicza, co pokazuje pasek.
export const TRASA = [
  { id: 'zbiorka', x: 330, z: 12, r: 9, opis: 'Zbierz ludzi i dojdź do Marszałkowskiej' },
  { id: 'ulica', x: 283, z: 14, r: 10, opis: 'Przejdźcie przez Marszałkowską' },
  { id: 'kontra', x: 271, z: 26, r: 9, opis: 'Ktoś stoi Wam na drodze' },
  { id: 'plac', x: 178, z: 22, r: 14, opis: 'Prowadź pochód przez plac' },
  { id: 'palac', x: 88, z: -1.5, r: 6, opis: 'Główne wejście do Pałacu' },
];
export const startProtestu = () => [LESZEK.x - 9, LESZEK.z + 1.5, 98, 0]; // [x, z, kierunek w stopniach od północy, pochylenie]
