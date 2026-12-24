// Główne wejścia wieżowców zachodniej części. Rysuje je decor/wejscia-zachod.js, a registry.js usuwa sprzed nich wymyślone lokale i ogródki.
// x, z na licu ściany, normalna na zewnątrz, szerokość portalu; roof: [wysięg, wysokość, 'szkło' | 'blacha'], posts = słupy daszku.
export const DOORS = [
  { x: -457.75, z: -117.05, n: [-0.942, 0.336], w: 7, roof: [3, 3.75, 'szkło'] }, // Rondo 1, od al. Jana Pawła II
  { x: -400.5, z: -167.5, n: [-0.314, -0.949], w: 8, roof: [3, 4.4, 'blacha'] }, // Rondo 1, skrzydło od Świętokrzyskiej
  { x: -270.1, z: -190.4, n: [0.943, -0.332], w: 9, roof: [4.2, 4.7, 'blacha'], posts: true }, // Warsaw Financial Center, Emilii Plater
  { x: -288.3, z: -203.1, n: [-0.318, -0.948], w: 7, roof: [2.6, 4.4, 'szkło'] }, // WFC, Świętokrzyska
  { x: -220.42, z: -68.15, n: [0.9455, -0.3256], w: 11, roof: [5, 4.6, 'szkło'], posts: true }, // InterContinental
  { x: -225.4, z: 79.6, n: [0.33, 0.944], w: 6, roof: [2.8, 4.3, 'szkło'] }, // Złota 44
  { x: -470.2, z: -229.1, n: [-0.95, 0.31], w: 8, roof: [2.8, 4.5, 'blacha'] }, { x: -436.8, z: -211.65, n: [0.31, 0.951], w: 8, roof: [2.8, 4.5, 'blacha'] }, // Skysawa
  { x: -368.7, z: 341, n: [0.35, 0.937], w: 8, roof: [2.6, 5, 'blacha'] }, // Varso Tower
  { x: -88, z: 429.46, n: [-0.33, -0.944], w: 10 }, { x: -140, z: 447.75, n: [-0.33, -0.944], w: 7 }, // LIM: hotel i biura, pod nadwieszeniem
];
export const byDoor = (x, z, m = 1.5) => DOORS.some((d) => { const a = x - d.x, b = z - d.z, v = a * d.n[0] + b * d.n[1], u = -a * d.n[1] + b * d.n[0]; return Math.abs(u) < d.w / 2 + m && v > -2 && v < 7; });
