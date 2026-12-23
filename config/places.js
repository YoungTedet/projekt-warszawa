// Miejsca szybkiego przejścia (klawisze 1–6). x, z w metrach układu lokalnego;
// yaw w stopniach zgodnie z zegarem od północy; pitch w stopniach, w górę dodatni.
export const PLACES = [
  { name: 'Plac Defilad', x: 230, z: 70, yaw: 287, pitch: 14 },
  { name: 'Złote Tarasy', x: -110, z: 255, yaw: 300, pitch: 14 },
  { name: 'Dworzec Centralny', x: -95, z: 285, yaw: 245, pitch: 4 },
  { name: 'Rondo ONZ', x: -470, z: -165, yaw: 150, pitch: 16 },
  { name: 'Rondo Dmowskiego', x: 352, z: 262, yaw: 305, pitch: 10 },
  { name: 'Muzeum Sztuki Nowoczesnej', x: 262, z: -70, yaw: 325, pitch: 6 },
];
export const START = PLACES[0];
