// Stroje dziewięciorga skaterów z miasta (typ 12 w szafa.js). Wariant = numer osoby z skaterzy-spis.js minus 1, zawsze jedna głowa i jeden komplet barw.
// Barwy: [góra, dół, buty, dodatek]; koszula w kratę i nadruki mają własne kolory w teksturze.
const s = (c, glowa, barwy, w = false, inne = {}) => ({ c, w, glowy: [glowa], barwy: [barwy], ...inne });
export const STROJE_SKATEROW = {
  w: false, wiek: [0, 1], stale: true, barwy: [['#efece4', '#26272b', '#efece4', '#26272b']], zarost: [0],
  czesci: [
    s(['tee_m', 'jeans_szer_m', 'buty_run', 'czapka'], 'ms4', ['#f1eee6', '#1f2023', '#efece4', '#d8ccb0']),
    s(['tee_m', 'jeans_szer_m', 'buty_run', 'czapka'], 'm08', ['#9fc0de', '#5b7ba6', '#f3f1ec', '#20242c']),
    s(['tee_golab_k', 'jeans_szer_k', 'buty_run'], 'k12', ['#e2b433', '#7f8286', '#efece4', '#26272b'], true),
    s(['tee_wieza_m', 'jeans_szer_m', 'buty_run', 'wl_afro'], 'm12', ['#1c1d20', '#c9b48e', '#3f7a4c', '#26272b'], false, { wlosy: 'czarne', skora: [0.155, 0.066, 0.036] /* pomiar barwy skóry w siatki.dat jest dla m12 błędny (szary) */ }),
    s(['tee_kolo_m', 'jeans_szer_m', 'skarpety', 'buty_run'], 'm16', ['#1c1d20', '#28344f', '#efece4', '#26272b'], false, { wlosy: 'tlenione', farbowane: ['m16'] }),
    s(['tee_warstwice_k', 'jeans_wyw_k', 'skarpety', 'buty_run', 'beanie'], 'kp1', ['#45454a', '#6d8db3', '#26272b', '#cdbb95'], true),
    s(['koszula_krata', 'jeans_szer_m', 'buty_run', 'beanie'], 'm20', ['#7a2c2e', '#5c2430', '#232428', '#1c1d20'], false, { zarost: [1] }),
    s(['crew_m2', 'jeans_szer_m', 'buty_run', 'wl_kapt'], 'm01', ['#6b4a33', '#4a4b4e', '#efece4', '#26272b']),
    s(['crew_m2', 'jeans_szer_m', 'buty_run'], 'm07', ['#9a9da1', '#6485ad', '#efece4', '#26272b'], false, { zarost: [1] }),
  ],
};
