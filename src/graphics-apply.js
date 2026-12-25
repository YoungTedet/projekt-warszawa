import { worldUniforms } from './world/shared.js';
import { setGrass } from './world/grass.js';
import { setTrees } from './world/trees.js';
import { parkedCars } from './world/cars.js';
import { fine } from './underground/detale.js';

// Przenosi ustawienia z graphics.js na scenę: jeden wpis na opcję. Pola widzenia, limitu i licznika pilnuje main.js, bo dotyczą kamery i pętli.
// `parts` to obiekt z main.js; ruch uliczny i dalekie tło powstają później, więc po ich dodaniu trzeba wywołać all().
const TREES = [0.4, 0.7, 1];
export function applyGraphics(graphics, parts) {
  const { renderer, post, sky, world } = parts;
  const A = {
    res: (v) => { const r = Math.min(graphics.dpr(), 2) * v; if (renderer.getPixelRatio() !== r) renderer.setPixelRatio(r); },
    aa: (v) => { post.samples = v; }, ao: (v) => { post.ao = v; }, gi: (v) => { post.gi = !!v; }, bloom: (v) => { post.bloom = !!v; }, shafts: (v) => { post.shafts = !!v; },
    shadows: (v) => sky.setShadows({ quality: v }), range: (v) => sky.setShadows({ range: v }),
    glass: (v) => { worldUniforms.uGlass.value = v; }, tex: (v) => { worldUniforms.uTex.value = v; parts.textures?.setAnisotropy(v ? 8 : 2); },
    models: (v) => { fine.k = [0, 0.5, 1][v]; world.setModels(fine.k); }, litter: (v) => { world.litter?.(v); }, // litter: uchwyt ustawia moduł ściółki
    grass: setGrass, trees: (v) => { setTrees(TREES[v]); sky.refresh(); },
    detail: (v) => { world.detail = parkedCars.detail = v; if (parts.traffic) { parts.traffic.fleet.detail = v; parts.traffic.crowd.pool.far = 0.4 + 0.6 * v; } sky.refresh(); },
    far: (v) => { world.wide = !!v; if (parts.far) parts.far.group.visible = !!v; sky.setFar(!!v); world.fill(); },
    people: (v) => { if (parts.traffic) parts.traffic.sim.share.people = v; }, cars: (v) => { if (parts.traffic) parts.traffic.sim.share.cars = v; },
  };
  const run = (q, keys) => { for (const k of keys) if (k in q) A[k]?.(q[k]); };
  graphics.on(run); const all = () => run(graphics.now, Object.keys(A)); all(); return { all };
}
