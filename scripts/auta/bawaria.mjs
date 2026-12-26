// Nowe BWM: „BMW M2” Manuela Contento (CC BY 4.0, docs/modele-aut.md) bez znaczków producenta. Barwy i nasz znak daje atlas (atlas.py).
import { Matrix4 } from 'three';
import { GLOSS, METAL, LAMP, PANE, CABIN, PAINT } from './narzedzia.mjs';
const S = 4.5, UP = 0.15875 * S, T = [1, 1, 1], as = (k, t = 1) => [t, t, t, k], R = 0.0748 * S, X = -0.2822 * S, Y = R;
const far = (c) => Math.hypot(c.x - X, c.y - Y);
export default {
  map: new Matrix4().set(0, 0, S, 0, 0, S, 0, UP, -S, 0, 0, 0, 0, 0, 0, 1),
  atlas: { MAT_LIVERY: [0, 0, 0.5, 2], MAT_RIM1: [0.5, 0, 0.25, 2], MAT_MECHS: [0.75, 0, 0.25, 2], MAT_BACKLIGHT: [0.5, 0.5, 0.25, 2], MAT_FRONTLIGHT: [0.75, 0.5, 0.25, 2] },
  R, rim: R * 0.755, wide: [-0.921, -0.7], wheels: [X, 0.3183 * S],
  wheel: (name, mat, g) => (/^Rim1/.test(name) || name === 'BMW_LOGO2') && { at: [X], keep: (c) => c.z < 0, parts: name === 'BMW_LOGO2' ? [[as(GLOSS), 0.25, 0.0006]] : [[as(GLOSS, 1.6), 0.05, 0.003, true, (c, n, u) => u[0] > 0.697 && u[1] > 0.38], [as(METAL, 0.8), 0.11, 0.0012, false, (c, n, u) => !(u[0] > 0.697 && u[1] > 0.38) && far(c) < R * 0.765]] },
  rules: [
    [/^Rim|BMW_LOGO[16]|pPlane23|^m[56]$|r_glass_01|glass_0[47]|d_glass|r_glass_0[24]|o_glass|BottomPlate/, null, null],
    [/^Livery/, null, as(PAINT, 0.55), 0.24, 0.0012, 1], [/^BMW_LOGO5?$/, null, as(GLOSS), 0.5, 0.0004],
    [/Window/, null, [0, 0, 0, CABIN], 1, 0, 1], [/glass_05/, null, [0, 0, 0, PANE], 0.5, 0.0006],
    [/pPlane22|^glass_01|orange_01|^red_0/, null, as(LAMP, 1.15), 0.5, 0.0006, 1], [/d_red_chrome/, /BACK/, as(LAMP), 0.12, 0.0012, 1], [/^lights_/, null, as(LAMP, 1.3), 0.25, 0.001, 1], [/./, /BACK/, as(GLOSS), 0.4, 0.0008], [/chrome_1[34]|chrome_3/, /FRONT/, as(METAL), 0.2, 0.001], [/./, /FRONT/, as(METAL, 0.8), 0.4, 0.0008, 1],
    [/Radiator_Grid/, null, as(GLOSS), 0.09, 0.0015, 1], [/Radiator_Holes|pCube17|pPlane17|Muffler|Mirror_mechs/, null, as(METAL, 0.75), 0.2, 0.0012, 1], [/Bumper_Grid|radiator/i, null, as(GLOSS, 0.6), 0.6, 0.001, 1], [/./, /MECHS/, as(GLOSS), 0.2, 0.0015, 1]],
  plates: [[0.36, 1], [0.62, -1]],
};
