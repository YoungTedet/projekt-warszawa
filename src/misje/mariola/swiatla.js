// Lampy w planach hotelu: [x, y, z, moc, barwa]. Zawsze najwyżej pięć, bo tyle jest w scenie i ich liczba nie może się zmieniać (każda zmiana to nowe shadery).
export const SWIATLA = {
  hol: [[-1.6, 3.1, -4.6, 15], [3.7, 2.7, -5.2, 9], [3.9, 2.6, -8.6, 7], [-3, 2.5, -9.4, 7], [-5.6, 2.4, -2.4, 6]],
  szafa: [[0, 2.5, 0.8, 7, '#e8f2ff'], [1.7, 2.2, 0, 3, '#ffdcae']],
  pietro: [[0, 2.35, -2.4, 4.6], [0, 2.35, -9.4, 4.6], [0, 2.35, -16.5, 4.6], [0, 2.35, -23.5, 4.6], [0, 2.35, -30.6, 4.6]],
  pokoj: [[-1.6, 1.3, -1.1, 4], [0, 2.3, 0.8, 4], [0, 1.9, -1.4, 2.4, '#ffe8cf']],
  ekran: [[0, 2.6, 0.7, 5], [0, 1.6, -0.3, 1.6, '#8fe8c0']],
};
