// Maszty flagowe z OpenStreetMap (man_made=flagpole, © autorzy OpenStreetMap, ODbL; pobrane 25.12.2026). Położenia są prawdziwe.
// Flagę podają tylko nieliczne maszty (flag:type, country); pozostałe dostały układ typowy dla hoteli i urzędów, a barwy firmowe są zmyślone.
// Rząd: { h wysokość masztu, dir kierunek flag, gdy ściana jest za blisko na wiatr miasta, at: [x, z, flaga] }.
export const FLAGA = { PL: 0, UE: 1, WAWA: 2, GRANAT: 3, BORDO: 4, GRAFIT: 5, ZIELEN: 6 };
const { PL, UE, WAWA, GRANAT, BORDO, GRAFIT, ZIELEN } = FLAGA;
export const MASZTY = [
  { h: 9, at: [[-493.36, -522.92, PL], [-491.45, -524.03, UE], [-489.54, -525.12, GRANAT], [-487.62, -526.22, GRANAT], [-485.71, -527.32, WAWA]] }, // hotel przy Grzybowskiej
  { h: 9, at: [[-201.12, -61.58, PL], [-201.75, -63.62, UE], [-202.43, -65.78, BORDO]] }, // przed InterContinentalem
  { h: 10, at: [[-257.62, -197.4, ZIELEN], [-256.1, -193.14, PL], [-254.77, -188.64, ZIELEN]] }, // Świętokrzyska
  { h: 9, at: [[-643.21, -56.92, PL], [-643.85, -58.92, UE], [-644.54, -61.07, GRAFIT]] }, // Sienna, za aleją Jana Pawła II
  { h: 11, at: [[-68.97, 106.29, PL], [-70.2, 102.71, WAWA], [-71.49, 99.03, UE], [-72.65, 95.67, PL]] }, // Pałac Kultury od Emilii Plater
  { h: 10, at: [[-89.12, 337.1, PL], [-99.45, 340.73, UE]] }, // Dworzec Centralny
  { h: 10, at: [[-126.94, 202.6, UE], [-128.14, 199.08, PL], [-129.35, 195.57, PL]] }, // Złote Tarasy
  { h: 8, dir: true, at: [[-669.08, -409.39, PL], [-669.77, -411.78, UE], [-670.36, -414.09, GRAFIT], [-670.92, -416.64, GRAFIT]] }, // hotel przy al. Jana Pawła II
  { h: 9, at: [[519.7, -452.76, PL], [519.13, -454.73, PL], [518.6, -456.55, PL]] },
  { h: 9, at: [[558.88, -298.77, UE], [559.41, -297.3, GRANAT], [559.81, -295.94, PL]] },
  { h: 8, dir: true, at: [[454.64, -452.78, PL], [453.39, -451.81, UE], [452.48, -452.19, BORDO]] }, // hotel na placu Powstańców Warszawy
];
export const masztSolids = () => MASZTY.flatMap(({ h, at }) => at.map(([x, z]) => ({ id: 'maszt flagowy', rings: [[[x - 0.14, z - 0.14], [x + 0.14, z - 0.14], [x + 0.14, z + 0.14], [x - 0.14, z + 0.14]]], y0: 0, y1: h })));
