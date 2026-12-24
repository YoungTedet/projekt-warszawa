// Linie, które naprawdę jeżdżą ulicami kwartału, z kierunkami. Źródło: relacje tras z OpenStreetMap (24.12.2026), bez linii nocnych i turystycznych.
// Numer w BOARDS to komórka atlasu tablic w vehicle.js, więc wpisów może być najwyżej 64.
export const BOARDS = [];
const add = (list) => list.map(([n, to]) => BOARDS.push([n, to]) - 1);

// Tramwaje: oś ulicy i zwrot (S/N wzdłuż Marszałkowskiej i Jana Pawła II, E/W wzdłuż Alej).
export const TRAM_LINES = {
  marszS: add([['4', 'Wyścigi'], ['15', 'P+R Al. Krakowska'], ['16', 'Miasteczko Wilanów'], ['18', 'PKP Służewiec']]),
  marszN: add([['4', 'Żerań Wschodni'], ['15', 'Marymont-Potok'], ['16', 'Piaski'], ['18', 'Żerań FSO']]),
  jp2S: add([['17', 'PKP Służewiec'], ['19', 'Stegny'], ['33', 'Kielecka']]),
  jp2N: add([['17', 'Winnica'], ['19', 'Nowe Bemowo'], ['33', 'Metro Młociny']]),
  prosta: add([['10', 'Wyścigi'], ['11', 'Sielce']]),
  alejeE: add([['7', 'Kawęczyńska-Bazylika'], ['9', 'Gocławek'], ['22', 'Wiatraczna'], ['24', 'Gocławek'], ['25', 'Annopol']]),
  alejeW: add([['7', 'Banacha'], ['9', 'P+R Al. Krakowska'], ['22', 'Piaski'], ['24', 'Nowe Bemowo'], ['25', 'Pl. Narutowicza']]),
};
// Autobusy; `solo` to linie, na które częściej wyjeżdżają krótkie wozy (podział przybliżony).
export const BUS_LINES = {
  marszS: add([['171', 'Torwar'], ['520', 'Marysin'], ['525', 'Międzylesie']]), marszN: add([['171', 'Chomiczówka']]),
  jp2S: add([['174', 'Bokserska'], ['504', 'Osiedle Kabaty']]), jp2N: add([['174', 'Rondo ONZ'], ['160', 'Grodzisk'], ['106', 'Ostroroga']]),
  swietE: add([['178', 'Konwiktorska'], ['106', 'Mariensztat']]), swietW: add([['178', 'Skorosze']]),
  alejeE: add([['128', 'Pl. Piłsudskiego'], ['127', 'Browarna'], ['131', 'Sadyba'], ['158', 'Witolin'], ['175', 'Pl. Piłsudskiego'], ['117', 'Gocław'], ['507', 'Gocław'], ['517', 'Pl. Trzech Krzyży'], ['521', 'Falenica']]),
  alejeW: add([['128', 'Szczęśliwice'], ['127', 'Nowe Włochy'], ['158', 'CH Reduta'], ['175', 'Terminal Autokarowy'], ['517', 'Ursus-Niedźwiadek'], ['521', 'Dworzec Centralny'], ['525', 'Dworzec Centralny'], ['520', 'Dworzec Centralny']]),
};
const SOLO = new Set(['106', '107', '117', '127', '128', '131', '160', '174', '178']);

// Ulica i zwrot z położenia i kąta jazdy: siatka ulic jest obrócona o 19° względem osi układu.
export function corridor(x, z, ang) {
  const c = Math.cos(ang - (71 * Math.PI) / 180), s = Math.sin(ang - (71 * Math.PI) / 180), u = x * 0.9455 - z * 0.3256, v = x * 0.3256 + z * 0.9455;
  if (Math.abs(c) > 0.707) return (u > -60 ? 'marsz' : 'jp2') + (c > 0 ? 'S' : 'N');
  return (v > 60 ? 'aleje' : 'swiet') + (s < 0 ? 'E' : 'W');
}
// `now` zostaje, jeśli pasuje do ulicy.
export function pickLine(kind, x, z, ang, r, now = -1) {
  const k = corridor(x, z, ang); if (kind === 'tram') { const l = k === 'jp2S' ? [...TRAM_LINES.jp2S, ...TRAM_LINES.prosta] : TRAM_LINES[k] ?? TRAM_LINES.prosta; return l.includes(now) ? now : l[Math.floor(r * l.length)]; }
  const all = BUS_LINES[k]; if (all.includes(now)) return now; const fit = all.filter((i) => SOLO.has(BOARDS[i][0]) === (kind === 'solo')), l = fit.length ? fit : all; return l[Math.floor(r * l.length)];
}

// Przystanki autobusowe z OSM (highway=bus_stop) w pobliżu jezdni kwartału: [x, z] słupka w metrach. Przypisuje je do pasów roadGraph() w network.js.
export const BUS_STOPS = [
  [103.0, -522.1], // Metro Świętokrzyska 01
  [-187.6, -516.4], // Pl. Grzybowski 01
  [230.0, -272.3], // Metro Świętokrzyska 02
  [521.9, -418.0], // Plac Powstańców Warszawy 02
  [-329.1, 261.8], // Dworzec Centralny 18
  [-301.1, 315.4], // Dworzec Centralny 04
  [-702.4, -447.1], // Aleja Jana Pawła II 02
  [-557.3, -459.7], // Aleja Jana Pawła II 01
  [-413.9, 70.7], // Rondo ONZ 10
  [-410.2, -171.9], // Rondo ONZ 05
  [-204.1, -531.4], // Pl. Grzybowski 02
  [-235.5, -141.3], // Emilii Plater 01
  [293.8, 227.9], // Centrum 06
  [402.9, 315.9], // Centrum 01
  [-674.0, -121.7], // Rondo ONZ 06
  [476.0, 214.9], // Centrum 15
  [-115.3, 200.9], // Dworzec Centralny 11
  [-192.9, -154.7], // Emilii Plater 02
  [76.0, -333.9], // Metro Świętokrzyska 03
  [99.4, -368.3], // Metro Świętokrzyska 04
  [350.5, 52.8], // Centrum 04
  [326.6, -5.9], // Centrum 02
  [294.2, 1.8], // Centrum 03
  [-165.6, 384.2], // Dworzec Centralny 02
  [-154.4, 440.3], // Dworzec Centralny 01
  [-359.4, 306.5], // Dworzec Centralny 03
  [-271.7, 531.4], // Dworzec Centralny 05
  [-400.5, 473.7], // Dworzec Centralny 06
  [-87.5, 147.7], // Dworzec Centralny 12
  [-56.7, 245.2], // Dworzec Centralny 14
  [-542.6, -283.1], // Rondo ONZ 02
  [-480.0, 7.6], // Rondo ONZ 01
  [543.8, 579.0], // Hoża 02
  [-170.6, 34.2], // Emilii Plater 05
  [-190.3, -20.7], // Emilii Plater 03
  [-287.2, 358.5], // Dworzec Centralny 79
  [487.6, -539.5], // Plac Powstańców Warszawy 01
  [314.2, -41.2], // Centrum 12
  [272.5, -152.4], // Centrum
  [560.2, 178.7], // Centrum 05
];
