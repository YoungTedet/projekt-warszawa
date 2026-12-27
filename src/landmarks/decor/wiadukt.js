// Pomosty wiaduktów: przekrój skrzynkowy, gzyms, betonowe słupki z rurą, asfalt z pasami i mury najazdów. Kształt i kolizje: ../wiadukt.js.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Carver } from './rzezbiarz.js';
import { DECKS, DECK, deckHeight as H } from '../wiadukt.js';
import { mat } from '../../world/przedmioty.js';

const TAR = mat('beton', 0x4a4b4d), PAINT = 0xd9d8d2, EDGE = mat('lany', 0xb9b4a8), SIDE = mat('lany', 0x8f8b82), UNDER = mat('lany', 0x77736b), WALL = mat('lany', 0x9a958a), STEEL = mat('lakier', 0xb3a994);
export default function wiadukt({ propMaterial }) {
  const list = [];
  for (const k of DECKS) {
    const C = new Carver({ x: k.x, z: k.z, angle: (Math.atan2(k.uz, k.ux) * 180) / Math.PI }), W = DECK.half, R = DECK.road, T = DECK.thick;
    // Pas wzdłuż osi między dwoma punktami przekroju [d, dy]; dy liczone od jezdni, 'g' = do ziemi.
    const run = (a, b, p, q, c, out) => { const y = (s, v) => (v === 'g' ? 0 : Math.max(0, H(s) + v)); C.face([[a, y(a, p[1]), p[0]], [b, y(b, p[1]), p[0]], [b, y(b, q[1]), q[0]], [a, y(a, q[1]), q[0]]], c, out); };
    for (let s = DECK.from, i = 0; s < DECK.to; s += 6, i++) {
      const e = Math.min(DECK.to, s + 6), wall = s < DECK.ramp0 || s >= DECK.ramp1, up = [0, 1, 0], v = 0.95 + 0.1 * (((i * 7) % 5) / 4), sh = (c) => new THREE.Color(c).multiplyScalar(v);
      run(s, e, [-R, 0.01], [R, 0.01], TAR, up);
      for (const g of [-1, 1]) {
        const o = [0, 0, g];
        run(s, e, [g * (R - 0.32), 0.025], [g * (R - 0.2), 0.025], PAINT, up);
        run(s, e, [g * R, 0.01], [g * R, 0.17], EDGE, [0, 0, -g]); run(s, e, [g * R, 0.17], [g * W, 0.17], EDGE, up); run(s, e, [g * W, 0.17], [g * W, -0.4], sh(EDGE), o);
        if (wall) { run(s, e, [g * W, -0.4], [g * (W - 0.12), -0.4], UNDER, [0, -1, 0]); run(s, e, [g * (W - 0.12), -0.4], [g * (W - 0.12), 'g'], sh(WALL), o); if (H(s) > 0.8) C.box(s - 0.02, s + 0.02, g * (W - 0.14), g * (W - 0.1), 0, H(s) - 0.4, 0x5f5b54); }
        else { run(s, e, [g * W, -0.4], [g * 2.75, -0.72], sh(UNDER), [0, -1, g * 0.2]); run(s, e, [g * 2.75, -0.72], [g * 2.5, -T], sh(SIDE), o); }
      }
      if (!wall) run(s, e, [-2.5, -T], [2.5, -T], sh(UNDER), [0, -1, 0]);
      if (i % 2) run(s + 1, s + 5, [-0.06, 0.025], [0.06, 0.025], PAINT, up);
      if (H(s) > 0.5) for (const g of [-1, 1]) { // słupki co 2 m i dwie rury
        for (let q = s; q < e - 0.1; q += 2) C.box(q - 0.11, q + 0.11, g * (W - 0.32), g * (W - 0.08), H(q) + 0.15, H(q) + 0.92, EDGE);
        C.bar([s, H(s) + 0.98, g * (W - 0.2)], [e, H(e) + 0.98, g * (W - 0.2)], 0.17, STEEL); C.bar([s, H(s) + 0.58, g * (W - 0.18)], [e, H(e) + 0.58, g * (W - 0.18)], 0.08, STEEL);
      }
    }
    for (const s of [DECK.ramp0, DECK.ramp1]) { const y = H(s); C.face([[s, 0, -W], [s, 0, W], [s, y - 0.4, W], [s, y - 0.4, -W]], WALL, [s < 200 ? 1 : -1, 0, 0]); } // przyczółki
    for (const s of [116, 164, 212, 258, 302]) run(s - 0.1, s + 0.1, [-R, 0.03], [R, 0.03], 0x2b2b2c, [0, 1, 0]); // dylatacje
    list.push(C.mb.build());
  }
  const m = new THREE.Mesh(mergeGeometries(list), propMaterial); m.geometry.computeBoundingSphere(); m.castShadow = m.receiveShadow = true; m.name = 'wiadukt Chałubińskiego';
  return [m];
}
