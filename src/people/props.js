import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { paint, box, cyl, propMaterial } from '../world/parts.js';
import { made } from '../world/przedmioty.js';

import { worldUniforms } from '../world/shared.js';

// Rekwizyty scen: koce, deskorolki, lodziarnia, foodtruck, futerał i wzmacniacz grajka.
const C = (h) => new THREE.Color(h).toArray(), P = (g, h) => paint(g, ...C(h));
const place = (g, p, y = 0) => g.rotateY(-p.ang).translate(p.x, y, p.z);

function blanket(p) {
  const pal = [['#b8493f', '#ece4d2'], ['#3f5f83', '#e6e2d6'], ['#5d7a58', '#e4d9b8'], ['#c9a04c', '#7c3b34'], ['#6c5a7d', '#d9d2dd']][Math.floor(p.tint * 97) % 5], n = 9, out = [];
  for (let i = 0; i < n; i++) for (let j = 0; j < 7; j++) { const a = (i % 2) + (j % 2), c = new THREE.Color(pal[0]).lerp(new THREE.Color(pal[1]), a / 2), g = new THREE.PlaneGeometry(1.9 / n, 1.65 / 7).rotateX(-Math.PI / 2).translate((i - 4) * 1.9 / n, 0.012, (j - 3) * 1.65 / 7); out.push(paint(g, c.r, c.g, c.b)); }
  if (p.tint > 0.45) out.push(P(box(0.3, 0.2, 0.2, 0.75, 0.11, -0.62), '#4a5a4c'), made('plastik', P(cyl(0.035, 0.035, 0.22, 10, 0.72, 0.12, -0.3), '#7fa7b8'))); // torba i butelka
  return place(made('plotno', mergeGeometries(out)), p);
}
function board(p) {
  const out = [], tail = (s) => new THREE.BoxGeometry(0.13, 0.012, 0.2).rotateZ(s * 0.35).translate(s * 0.345, 0.117, 0); out.push(P(box(0.58, 0.012, 0.2, 0, 0.096, 0), '#26282c'), P(tail(1), '#26282c'), P(tail(-1), '#26282c'), P(box(0.57, 0.006, 0.196, 0, 0.087, 0), ['#d6452f', '#3f7fae', '#e0b13e', '#5b8a5a'][Math.floor(p.tint * 50) % 4]));
  for (const x of [-0.2, 0.2]) for (const z of [-0.085, 0.085]) out.push(P(new THREE.CylinderGeometry(0.028, 0.028, 0.034, 12).rotateX(Math.PI / 2).translate(x, 0.028, z), '#ece6d4')); for (const x of [-0.2, 0.2]) out.push(made('stal', P(box(0.05, 0.05, 0.1, x, 0.056, 0), '#8d9298')));
  return place(made('plastik', mergeGeometries(out)), p);
}
// Napis na aucie: rysowany w kodzie, nazwy zmyślone.
function sign(text, sub, bg, fg) {
  const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 192; const g = cv.getContext('2d'); g.fillStyle = bg; g.fillRect(0, 0, 1024, 192); g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '800 104px "Avenir Next", "Trebuchet MS", sans-serif'; g.fillText(text, 512, 78); g.font = '600 40px "Avenir Next", "Trebuchet MS", sans-serif'; g.fillText(sub, 512, 158);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; const m = new THREE.MeshLambertMaterial({ map: t, emissive: '#ffffff', emissiveMap: t }); m.onBeforeCompile = (sh) => { sh.uniforms.uNight = worldUniforms.uNight; sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uNight;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance *= uNight * 0.55;'); }; return m;
}
function truck(p) {
  const ice = p.kind === 'lody', body = ice ? '#e9dcc6' : '#2f3b3a', trim = ice ? '#c65f57' : '#d9a441', out = [], wall = (w, h, d, x, y, z, c = body) => out.push(P(box(w, h, d, x, y, z), c));
  // Bryła z wyciętym okienkiem po stronie +z.
  wall(4.6, 0.62, 2.1, 0, 0.72, 0); wall(4.6, 0.08, 2.1, 0, 2.62, 0); wall(4.6, 1.6, 0.06, 0, 1.82, -1.02); for (const x of [-2.27, 2.27]) wall(0.06, 1.6, 2.1, x, 1.82, 0); wall(1.0, 1.6, 0.06, -1.8, 1.82, 1.02); wall(0.6, 1.6, 0.06, 2.0, 1.82, 1.02); wall(3.0, 0.32, 0.06, 0.2, 2.44, 1.02); wall(3.0, 0.12, 0.06, 0.2, 1.08, 1.02);
  wall(4.62, 0.09, 2.13, 0, 1.03, 0, trim); wall(3.0, 0.045, 0.38, 0.2, 1.15, 1.2, '#b9bcbe'); wall(4.4, 0.04, 1.9, 0, 0.43, 0, '#5a5650'); wall(2.8, 0.06, 0.5, 0.2, 1.9, -0.75, '#c9c4b8'); wall(2.8, 0.5, 0.5, 0.2, 1.2, -0.75, '#8f9599');
  out.push(P(new THREE.BoxGeometry(3.1, 0.035, 1.05).rotateX(0.28).translate(0.2, 2.5, 1.5), trim)); for (let i = 0; i < 5; i++) out.push(P(cyl(0.06, 0.05, 0.16, 10, -0.8 + i * 0.5, 2.0, -0.7), ['#e6c7a0', '#9a5a48', '#efe6d8', '#c98c9a', '#a9b98a'][i]));
  for (const x of [-1.5, 1.5]) for (const z of [-0.95, 0.95]) out.push(made('guma', P(new THREE.CylinderGeometry(0.33, 0.33, 0.2, 20).rotateX(Math.PI / 2).translate(x, 0.33, z), '#1d1e20')), P(new THREE.CylinderGeometry(0.18, 0.18, 0.21, 14).rotateX(Math.PI / 2).translate(x, 0.33, z), '#b4b7ba')); wall(0.7, 0.08, 0.08, -2.6, 0.5, 0, '#3a3c3f');
  if (ice) { const g = new THREE.SphereGeometry(0.3, 18, 14); out.push(P(g.clone().translate(1.55, 3.35, 0), '#f0d9b8'), P(g.clone().translate(1.38, 3.62, 0.05), '#c98c9a'), P(new THREE.ConeGeometry(0.3, 0.8, 16).rotateX(Math.PI).translate(1.5, 2.95, 0), '#b98448')); } // lód na dachu
  wall(0.62, 0.95, 0.05, -2.0, 0.5, 2.1, '#26282b'); wall(0.54, 0.82, 0.055, -2.0, 0.52, 2.103, ice ? '#40513f' : '#3a2d28'); // stojak z menu
  wall(3.06, 0.6, 0.05, 0.2, 2.94, 1.0, trim);
  const m = new THREE.Mesh(place(made('lakier', mergeGeometries(out)), p), propMaterial), s = new THREE.Mesh(new THREE.PlaneGeometry(3.0, 0.56).translate(0.2, 2.94, 1.03), ice ? sign('LODY BOLEK', 'rzemieślnicze · od 1987 · dwie gałki 14 zł', '#c65f57', '#fff6e6') : sign('BUŁA I SPÓŁKA', 'burgery · frytki · lemoniada', '#d9a441', '#23211d')); place(s.geometry, p);
  const b = new THREE.Mesh(new THREE.PlaneGeometry(3.0, 0.56).rotateY(Math.PI).translate(0, 1.95, -1.056), s.material); place(b.geometry, p);
  // Nocą wnętrze świeci: panele za ladą i pod sufitem dostają własne światło.
  const lit = new THREE.MeshLambertMaterial({ color: '#d8cdb8', emissive: '#ffd9a0' }); lit.onBeforeCompile = (sh) => { sh.uniforms.uNight = worldUniforms.uNight; sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uNight;').replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance *= uNight * 1.1;'); };
  const w = new THREE.Mesh(mergeGeometries([box(3.6, 0.55, 0.02, 0.2, 2.25, -0.97), box(3.4, 0.02, 1.5, 0.2, 2.56, 0)]), lit); place(w.geometry, p); return [m, s, b, w];
}
export function buildProps(list) {
  const small = [], out = []; for (const p of list) {
    if (p.kind === 'blanket') small.push([p, blanket(p)]); else if (p.kind === 'board') small.push([p, board(p)]); else if (p.kind === 'lody' || p.kind === 'burger') out.push(...truck(p));
    else if (p.kind === 'case') small.push([p, place(mergeGeometries([made('skora', P(box(1.05, 0.05, 0.38, 0, 0.03, 0), '#1d1d20')), made('plotno', P(box(0.98, 0.02, 0.31, 0, 0.062, 0), '#7a2430')), P(new THREE.BoxGeometry(1.05, 0.05, 0.38).rotateX(-1.25).translate(0, 0.2, -0.25), '#1d1d20'), ...Array.from({ length: 14 }, (_, i) => P(cyl(0.012, 0.012, 0.004, 8, Math.sin(i * 7) * 0.4, 0.075, Math.cos(i * 11) * 0.12), i % 3 ? '#c9a24c' : '#c8c9ca')), P(box(0.13, 0.003, 0.06, 0.1, 0.076, 0.05), '#8fae8b')]), p)]);
    else if (p.kind === 'amp') small.push([p, place(mergeGeometries([made('skora', P(box(0.24, 0.36, 0.36, 0, 0.18, 0), '#26272a')), made('plotno', P(box(0.01, 0.26, 0.3, 0.121, 0.16, 0), '#4d4a45')), P(box(0.012, 0.05, 0.32, 0.121, 0.325, 0), '#c9b48c')]), p)]);
  }
  // Drobiazgi łączymy w siatki po 100 m, z ukrywaniem z daleka.
  const cells = new Map(); for (const [p, g] of small) { const k = `${Math.floor(p.x / 100)},${Math.floor(p.z / 100)}`; if (!cells.has(k)) cells.set(k, []); cells.get(k).push(g); }
  for (const l of cells.values()) out.push(new THREE.Mesh(mergeGeometries(l), propMaterial));
  for (const m of out) { m.castShadow = m.receiveShadow = true; m.matrixAutoUpdate = false; m.geometry.computeBoundingSphere(); }
  return out;
}
