// InterContinental, 164 m: wieża z wyciętym dolnym narożnikiem wspartym na jednej nodze.
// OSM ma tu pojedynczy prostopadłościan; położenie wycięcia jest uproszczeniem.
import { createKit, STYLE } from './kit.js';

export default {
  id: 'intercontinental',
  name: 'InterContinental',
  osm: ['w30611691'],
  build() {
    const k = createKit(this.id, this.name, { x: -233, z: -58, angle: 71 });
    const wall = { style: STYLE.PLASTER, color: 0xc3c7c6, roof: 0x9a9d9d }, blank = { ...wall, style: STYLE.BLANK };
    const U0 = -26.4, U1 = 15.4, V0 = -15.2, V1 = 27.4;
    k.prism([[U0, V0], [U1, V0], [U1, 8], [-2, 8], [-2, V1], [U0, V1]], 0, 62, wall);
    k.box(U1 - 4.5, U1, V1 - 4.5, V1, 0, 62, blank);
    k.box(U0, U1, V0, V1, 62, 154, wall);
    k.box(U0 + 5, U1 - 5, V0 + 5, V1 - 5, 154, 164, blank);
    return k.solids;
  },
};
