// Scenki do rozmów z grudnia 2026: krąg na chodniku albo dwoje przy stoliku, gesty przypięte do kwestii. Format jak w scenki.js, które dokleja tę listę do SCENKI.
const BEZ = ['tote', 'backpack', 'phones', 'sun', 'cap', 'cross', 'bag', 'phone'];
export const ROZMOWY = [{
  id: 'r133', nazwa: 'Dwóch studentów SGH: startup', rozmowa: '133', x: 60.7, z: 30, y: 0, ang: 5.18, noc: true, kwestii: 15, stoja: true, dlugosc: 40,
  osoby: [
    { kto: 'Iwo', q: -0.42, p: 0, patrz: [0, 0], ziarno: 0.271, opt: { woman: false, age: 0.3, fit: 'jeans', without: BEZ } },
    { kto: 'Kuba', q: 0.42, p: 0, patrz: [0, 0], ziarno: 0.582, opt: { woman: false, age: 0.3, fit: 'jeans', without: BEZ } },
  ],
  akty: [[0, 'rozmowa']],
  gesty: [[0, 1, 0, 'nShrug', 1], [4, 7, 0, 'pTab', null], [5, 7, 1, null, 0], [8, 9, 0, 'nShrug', 1], [10, 12, 0, 'pTab', null], [11, 12, 1, 'crossed', 0], [13, 14, 1, 'temple', 0], [14, 15, 0, 'shame', 'bok']],
}, {
  id: 'r134', nazwa: 'Dwie studentki UW: gdzie jest egzamin', rozmowa: '134', x: 120, z: -160, y: 0, ang: 5.88, noc: true, kwestii: 15, stoja: true, dlugosc: 40,
  osoby: [
    { kto: 'Gabi', q: -0.42, p: 0, patrz: [0, 0], ziarno: 0.408, opt: { woman: true, age: 0.29, fit: 'jeans', without: BEZ } },
    { kto: 'Pola', q: 0.42, p: 0, patrz: [0, 0], ziarno: 0.719, opt: { woman: true, age: 0.3, fit: 'jeans', without: BEZ } },
  ],
  akty: [[0, 'rozmowa']],
  gesty: [[0, 1, 0, 'phone', 'telefon'], [1, 4, 1, 'phone', 'telefon'], [4, 5, 0, 'nShrug', 1], [5, 8, 1, 'phone', 'telefon'], [7, 8, 0, 'laugh', 1], [8, 9, 0, null, 1], [12, 13, 0, 'phone', 'telefon'], [14, 15, 0, 'temple', 'bok']],
}, {
  id: 'r136', nazwa: 'Dwie współlokatorki: podpisane jajka', rozmowa: '136', x: 410, z: 30, y: 0, ang: 1, noc: true, kwestii: 15, stoja: true, dlugosc: 40,
  osoby: [
    { kto: 'Sara', q: -0.42, p: 0, patrz: [0, 0], ziarno: 0.682, opt: { woman: true, age: 0.31, fit: 'jeans', without: BEZ } },
    { kto: 'Milena', q: 0.42, p: 0, patrz: [0, 0], ziarno: 0.093, opt: { woman: true, age: 0.32, fit: 'jeans', without: BEZ } },
  ],
  akty: [[0, 'rozmowa']],
  gesty: [[0, 1, 0, 'pBagC', null], [2, 3, 0, null, 1], [4, 5, 0, 'shout', 1], [7, 9, 1, null, 0], [9, 10, 1, 'laugh', 0], [11, 12, 1, 'nShrug', 0], [12, 13, 0, 'phew', 'bok'], [14, 15, 0, 'laugh', 1]],
}, {
  id: 'r143', nazwa: 'Analiza kropki', rozmowa: '143', x: 336.75, z: 29.36, y: 0, ang: 5.9, noc: true, kwestii: 15, stoja: true, dlugosc: 40,
  osoby: [
    { kto: 'Emila', q: -0.42, p: 0, patrz: [0, 0], ziarno: 0.741, opt: { woman: true, age: 0.32, fit: 'jeans', without: BEZ } },
    { kto: 'Julia', q: 0.42, p: 0, patrz: [0, 0], ziarno: 0.152, opt: { woman: true, age: 0.33, fit: 'jeans', without: BEZ } },
  ],
  akty: [[0, 'rozmowa']],
  gesty: [[0, 2, 0, 'phone', 'telefon'], [1, 2, 1, null, 0], [3, 4, 1, 'nShrug', 0], [6, 7, 0, 'phone', 'telefon'], [8, 9, 0, 'crossed', 1], [10, 11, 0, 'phone', 'telefon'], [13, 14, 1, 'laugh', 0], [14, 15, 0, 'temple', 1]],
}, {
  id: 'r145', nazwa: 'Pies jest siostry', rozmowa: '145', x: 391.8, z: 21.95, y: 0, ang: 0.43, noc: false, kwestii: 16, siedza: { stolik: true },
  osoby: [
    { kto: 'Ona', q: -0.735, p: 0, patrz: [0, 0], ziarno: 0.115, opt: { woman: true, age: 0.35, fit: 'jeans', without: BEZ } },
    { kto: 'On', q: 0.735, p: 0, patrz: [0, 0], ziarno: 0.426, opt: { woman: false, age: 0.36, fit: 'jeans', without: BEZ } },
  ],
  akty: [[0, 'rozmowa']],
  gesty: [[2, 3, 0, 'sitPhone', 'telefon'], [3, 5, 1, null, 'on'], [5, 6, 1, 'sitDrink', 'bok'], [8, 9, 0, null, 'bok'], [10, 11, 0, 'sitDrink', 'bok'], [11, 12, 1, 'sitPhone', 'telefon'], [14, 15, 0, null, 'bok']],
}, {
  id: 'r148', nazwa: 'Rachunek po połowie', rozmowa: '148', x: 557.22, z: 136.1, y: 0, ang: -1.12, noc: false, kwestii: 16, siedza: { stolik: true },
  osoby: [
    { kto: 'On', q: -0.735, p: 0, patrz: [0, 0], ziarno: 0.526, opt: { woman: false, age: 0.41, fit: 'jeans', without: BEZ } },
    { kto: 'Ona', q: 0.735, p: 0, patrz: [0, 0], ziarno: 0.837, opt: { woman: true, age: 0.39, fit: 'jeans', without: BEZ } },
  ],
  akty: [[0, 'rozmowa']],
  gesty: [[0, 1, 0, 'sitPhone', 'telefon'], [2, 3, 0, null, 'on'], [3, 4, 1, 'sitDrink', 'on'], [4, 5, 0, 'sitPhone', 'telefon'], [5, 6, 1, null, 'on'], [8, 9, 0, null, 'bok'], [10, 11, 0, 'sitPhone', 'telefon'], [11, 13, 1, null, 'bok'], [15, 16, 1, 'sitDrink', 'on']],
}, {
  id: 'r149', nazwa: 'Były siedzi trzy stoliki dalej', rozmowa: '149', x: 417.27, z: 99.49, y: 0, ang: 0.424, noc: false, kwestii: 15, siedza: { stolik: true },
  osoby: [
    { kto: 'Wera', q: -0.735, p: 0, patrz: [0, 0], ziarno: 0.663, opt: { woman: true, age: 0.34, fit: 'jeans', without: BEZ } },
    { kto: 'Ania', q: 0.735, p: 0, patrz: [0, 0], ziarno: 0.074, opt: { woman: true, age: 0.35, fit: 'jeans', without: BEZ } },
  ],
  akty: [[0, 'rozmowa']],
  gesty: [[0, 1, 0, null, 'bok'], [2, 3, 0, null, 'bok'], [3, 4, 1, 'sitDrink', 'on'], [4, 5, 0, null, 'bok'], [8, 9, 0, null, 'bok'], [9, 10, 1, 'sitDrink', 'on'], [10, 11, 0, 'sitPhone', 'telefon'], [11, 12, 1, null, 'on'], [14, 15, 0, null, 'on']],
}];
