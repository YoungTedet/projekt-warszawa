// Rodzaje szkła. tint: barwa odbicia, r0: odbicie na wprost, wave: nierówność tafli (radiany), room: 0 mieszkanie, 1 biuro, 2 hotel.
// Barwy ocenione ze zdjęć: docs/referencje-szklo.md.
export const GLASS = {
  WINDOW: 0, ZLOTA44: 1, RONDO: 2, WFC: 3, INTERCONTI: 4, VARSO: 5, Q22: 6, SPEKTRUM: 7, TARASY: 8, LIM: 9, DARK: 10, OFFICE: 11,
};
export const KINDS = [
  { tint: [0.96, 0.98, 1.00], r0: 0.09, wave: 0.0070, room: 0 }, // zwykła szyba zespolona
  { tint: [0.90, 0.95, 1.00], r0: 0.20, wave: 0.0060, room: 0 }, // Złota 44: neutralne, lekko srebrne
  { tint: [0.66, 0.88, 0.84], r0: 0.17, wave: 0.0050, room: 1 }, // Rondo 1: zielonkawe, z bliska przejrzyste
  { tint: [0.78, 0.92, 0.94], r0: 0.20, wave: 0.0060, room: 1 }, // Warsaw Financial Center: ciemne, chłodne
  { tint: [0.70, 0.91, 0.95], r0: 0.17, wave: 0.0050, room: 2 }, // InterContinental: niebieskozielone
  { tint: [0.80, 0.91, 1.00], r0: 0.19, wave: 0.0040, room: 1 }, // Varso: neutralne z błękitem
  { tint: [0.76, 0.88, 1.00], r0: 0.27, wave: 0.0045, room: 1 }, // Q22: prawie czarne lustro
  { tint: [0.52, 0.72, 1.00], r0: 0.33, wave: 0.0080, room: 1 }, // Spektrum: granatowe lustro
  { tint: [0.74, 0.90, 0.93], r0: 0.17, wave: 0.0060, room: 1 }, // dach Złotych Tarasów
  { tint: [0.58, 0.82, 0.72], r0: 0.24, wave: 0.0080, room: 2 }, // Centrum LIM: ciemnozielone
  { tint: [0.84, 0.94, 1.00], r0: 0.18, wave: 0.0045, room: 1 }, // Skysawa, Cosmopolitan: grafitowe
  { tint: [0.80, 0.92, 0.98], r0: 0.19, wave: 0.0070, room: 1 }, // pozostałe biurowce
];
