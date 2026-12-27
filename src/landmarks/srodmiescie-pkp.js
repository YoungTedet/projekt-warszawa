// Dwa naziemne pawilony stacji Warszawa Śródmieście przy Alejach: jasny kamień, z każdej długiej strony pięć wysokich okien między półkolumnami.
// Rytm ściany (osie okien, półkolumny, wnęki 1,8 m, wejście na całe przęsło) jest z obrysu OSM. Podział okien, drzwi z tabliczką i lampą oraz napis: docs/referencje-filmy.md. Rysuje decor/srodmiescie-pkp.js.
import { SKINS, MODE } from './skorki.js';

export const OKNO = { w: 1.8, y0: 0.62, y1: 5.7 }, WEJSCIE = 3.5; // metry
// side – strona ściany (+1 lub −1 na osi u), p – odległość lica od osi budynku, v – środek otworu, w – szerokość, typ: okno, drzwi (w osi, we wnęce) albo wejscie (całe przęsło).
const rzad = (side, os, p, typ) => os.map((v, i) => ({ side, v, p: Array.isArray(p) ? p[i] : p, w: i === 2 && typ === 'wejscie' ? WEJSCIE : OKNO.w, typ: i === 2 ? typ : 'okno', plaskie: typ === 'wejscie' && i !== 2 }));
export const PAWILONY = [
  { osm: 'w28108686', x: 141.97, z: 254.95, angle: -19.2, otwory: [...rzad(-1, [-9.48, -4.83, -0.05, 4.79, 9.6], 3.98, 'drzwi'), ...rzad(1, [-9.6, -4.8, 0, 4.8, 9.62], [4.24, 4.24, 3.93, 4.15, 4.14], 'wejscie')], konce: { polnoc: 21.25, poludnie: null } }, // od południa jest lokal
  { osm: 'w28010962', x: 74.09, z: 278.46, angle: -19.14, otwory: [...rzad(1, [-9.58, -4.78, 0.02, 4.82, 9.64], 3.96, 'drzwi'), ...rzad(-1, [-9.6, -4.8, 0, 4.8, 9.6], [4.14, 4.14, 3.94, 4.17, 4.17], 'wejscie')], konce: { polnoc: 20.87, poludnie: 21.08 } },
];
const HOL = { mode: MODE.PANEL, panel: 0x1c1d1e, lo: 0, seed: 0.4 };

// Szyba z jasnym wnętrzem: cienka bryła skórki, z której rysuje się tylko przednia ściana. a → b to lico w osiach (u, v), na zewnątrz jest po prawej.
function szyba(P, a, b, y0, y1) {
  const A = (P.angle * Math.PI) / 180, c = Math.cos(A), s = Math.sin(A), L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = [(b[1] - a[1]) / L, -(b[0] - a[0]) / L], cm = ([u, v]) => [Math.round((P.x + u * c - v * s) * 100), Math.round((P.z + u * s + v * c) * 100)];
  const r = [a, b, [b[0] - n[0] * 0.3, b[1] - n[1] * 0.3], [a[0] - n[0] * 0.3, a[1] - n[1] * 0.3]].flatMap(cm);
  SKINS.push({ g: 'PKP Śródmieście', r: [r], y0: 0, y1: Math.round(y1 * 100), w: { '0:0': [Math.round(y0 * 100), Math.round(y1 * 100)], '0:1': [], '0:2': [], '0:3': [] }, o: { ...HOL, lobby: { h: y1, bay: L, panel: 0x1c1d1e, wall: 0xb9ad94, fx: 0.012, head: 0.02 } } });
}

export const pkpSrodmiescie = {
  id: 'pkp-srodmiescie', name: 'PKP Warszawa Śródmieście', osm: PAWILONY.map((p) => p.osm),
  build(osm) {
    for (const b of osm) {
      const P = PAWILONY.find((p) => p.osm === b.id); if (!P) continue;
      Object.assign(b, { s: -1, c: 0xc4b89f, gr: Math.round((P.angle * Math.PI * 1000) / 180), e: undefined, f: undefined }); // ciosy kamienia zamiast okien z shadera
      for (const o of P.otwory) { const u = o.side * o.p, h = o.w / 2, y0 = o.typ === 'okno' ? OKNO.y0 : 0; if (o.side > 0) szyba(P, [u, o.v - h], [u, o.v + h], y0, OKNO.y1); else szyba(P, [u, o.v + h], [u, o.v - h], y0, OKNO.y1); }
      if (P.konce.polnoc) szyba(P, [-1.6, -P.konce.polnoc], [1.6, -P.konce.polnoc], OKNO.y0, OKNO.y1);
      if (P.konce.poludnie) szyba(P, [1.6, P.konce.poludnie], [-1.6, P.konce.poludnie], OKNO.y0, OKNO.y1);
    }
    return osm;
  },
};
