// Dalekie tło za granicą mapy szczegółowej (AREA.bbox). Metry względem AREA.origin.
export const FAR = {
  radius: 4900,     // dokąd sięga uproszczone miasto
  tile: 1000,       // bok kafla siatek (osobne wywołania rysowania, frustum culling)
  fetchTile: 2000,  // bok kafla zapytania do Overpass
  near: 60,         // budynki do tylu metrów od granicy dostają pełny materiał elewacji
  mask: { cell: 16, n: 640 }, // zieleń podwórek: siatka n × n komórek wokół początku układu
};
// Barwy ścian i dachów; plik danych zapisuje tylko numer. Kolejność jest częścią formatu far.bin.
export const WALLS = ['#d8cdb8', '#cfc3b0', '#d9d2c5', '#c9b79f', '#bfb8ad', '#d4bfa3', '#e4ded0', '#ebe8e1', '#c8c4bb', '#b3aea4', '#9c978d', '#a9a498', '#cbb98a', '#d6c27f', '#c99a72', '#b5785a', '#9a5a45', '#c8a596', '#d7b9a8', '#a7b0a0', '#8fa3b0', '#7f95a6', '#9aabb3', '#6f8391', '#5c6b76', '#4a525a', '#c2c4c4', '#aeb4b8', '#8a8d90', '#6b5a4c'];
export const ROOFS = ['#7b7d7f', '#8a8b8a', '#6a6c6e', '#9a9894', '#b9b7b1', '#d3d1cb', '#5a5a5c', '#a5532f', '#b4633c', '#96482f', '#8a4a3a', '#6e4a3c', '#7c9c88', '#8fae9c', '#5f6f66', '#8f8a80'];
export const KINDS = ['water', 'forest', 'park', 'grass', 'yard', 'sand', 'pitch', 'plaza'];
export const ROADS = ['main', 'street', 'local', 'rail', 'tram'];
// Obrysy OSM zastąpione modelem z src/world/far-landmarks.js: [x, z, promień].
export const REPLACED = [[2708, -854, 165], [556, -1774, 8]];
