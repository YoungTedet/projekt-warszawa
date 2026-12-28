// „Sonia VX-1000”: kamera Radka z rybim okiem i uchwytem na górze, zmyślony odpowiednik znanej kamery MiniDV. Stoi na ziemi obok jego deski. Z kilku brył, bo gotowego modelu na wolnej licencji, który da się pobrać bez konta, nie było.
import * as THREE from 'three';
import { mat, okryj, ruchomy } from '../../world/przedmioty.js';
let m = null;
export function kameraModel() {
  const M = (m ??= { szary: ruchomy('kamera', { color: '#4a4d52' }), czarny: ruchomy('kamera', { color: '#17181a' }), czerwony: ruchomy('kamera', { color: '#c8281e' }), szklo: ruchomy('kamera', { color: '#1d2740' }) }), g = new THREE.Group(), dodaj = (geo, k, x, y, z, rodzaj = 'plastik') => { const o = new THREE.Mesh(geo, M[k]); o.position.set(x, y, z); o.castShadow = true; okryj(o.geometry, ...mat(rodzaj, 1.25)); g.add(o); return o; }, walec = (r1, r2, L, n = 20) => new THREE.CylinderGeometry(r1, r2, L, n).rotateZ(-Math.PI / 2), kostka = (a, b, c) => new THREE.BoxGeometry(a, b, c);
  // Przód to +x, dół na y = 0.
  dodaj(kostka(0.25, 0.105, 0.085), 'szary', 0, 0.075, 0); dodaj(kostka(0.13, 0.085, 0.03), 'czarny', -0.03, 0.075, 0.055); /* kieszeń kasety */ dodaj(kostka(0.06, 0.07, 0.07), 'czarny', -0.15, 0.08, 0); /* bateria */
  dodaj(walec(0.041, 0.041, 0.09), 'czarny', 0.165, 0.078, 0); dodaj(walec(0.058, 0.043, 0.05), 'czarny', 0.232, 0.078, 0); dodaj(new THREE.SphereGeometry(0.052, 20, 10, 0, Math.PI * 2, 0, 1.15).rotateZ(-Math.PI / 2), 'szklo', 0.236, 0.078, 0); // obiektyw i rybie oko
  dodaj(kostka(0.2, 0.02, 0.03), 'szary', 0.02, 0.178, 0); for (const x of [-0.07, 0.11]) dodaj(kostka(0.022, 0.05, 0.028), 'szary', x, 0.15, 0); dodaj(walec(0.013, 0.013, 0.11, 12), 'czarny', 0.16, 0.18, 0, 'guma'); /* uchwyt i mikrofon */ dodaj(walec(0.019, 0.024, 0.075, 14), 'czarny', -0.12, 0.158, 0); /* wizjer */ dodaj(kostka(0.012, 0.008, 0.012), 'czerwony', 0.1, 0.192, 0); dodaj(kostka(0.1, 0.022, 0.05), 'czarny', 0.02, 0.011, 0, 'guma');
  g.name = 'kamera VX'; return g;
}
