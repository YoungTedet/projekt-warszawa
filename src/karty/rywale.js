// Rywale przy stołach karciarzy: talia (klucz z TALIE albo własna lista kart za 90–100 punktów) i poziom 1–3 (jak dobrze liczy bot, patrz POZIOMY w partia.js).
// id = osoba z LUDZIE (src/people/karciarze-scena.js). Kto nie siedzi przy stole, nie pokazuje się w oknie wyzwania; „patelnia" czeka na trzeci stół.
export const RYWALE = [
  { id: 'bartek', imie: 'Bartek', opis: 'Kurier na przerwie. Gra dopiero od wczoraj', talia: 'zbawix', poziom: 1 },
  { id: 'zosia', imie: 'Zosia', opis: 'Studentka. Gra zamiast się uczyć', talia: 'drobne', poziom: 1 },
  { id: 'kinga', imie: 'Kinga', opis: 'Zna każdy rozkład jazdy', talia: 'kolka', poziom: 2 },
  { id: 'patelnia', imie: 'Patelnia', opis: 'Siedzi tu od rana', talia: 'patelnia', poziom: 2 },
  { id: 'heniek', imie: 'Pan Heniek', opis: 'Od miesiąca nikt z nim nie wygrał', talia: 'palac', poziom: 3 },
];
