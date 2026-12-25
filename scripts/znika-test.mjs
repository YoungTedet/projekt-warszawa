// Ciało skatera ma być zawsze na desce: żadna liczba w pozie nie może wyjść poza zakres, także przy pierwszym wejściu na deskę z wciśniętym W (wtedy znikał do odświeżenia strony).
import { readFileSync } from 'node:fs';
import { applyLandmarks } from '../src/landmarks/registry.js';
import { CollisionWorld } from '../src/player/collision.js';
import { Rider } from '../src/skate/rider.js';
import { Skater, LEVELS, SIMPLE } from '../src/skate/skater.js';
import { cityEdges } from '../src/skate/edges.js';
import { Kerbs } from '../src/skate/kerbs.js';
import { SkateInput } from '../src/skate/input.js';

let zle = 0, seed = 7; const ok = (w, t) => { if (!w) zle++; console.log(`${w ? 'ok  ' : 'BŁĄD'} ${t}`); }, rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const city = applyLandmarks(JSON.parse(readFileSync(new URL('../public/data/city.json', import.meta.url)))), W = CollisionWorld.fromCity(city), K = new Kerbs(city.tiles), E = cityEdges(city, W, K);
const MIEJSCA = [[180.1, -53.8], [230, 70], [262, -70]];

// v: rozpęd przy wejściu na deskę
function jazda({ v = 0, scheme = 'gesty', goofy = false, sek = 3, pad = false, w = true, n = 0 }) {
  const s = new Skater(W, E, () => {}), r = new Rider({ add() {} }), I = new SkateInput(), keys = new Set(w ? ['KeyW'] : []); s.kerbs = K; s.goofy = goofy; s.rng = n + 1; s.help = scheme === 'proste' ? SIMPLE : Object.values(LEVELS)[n % 3]; r.style = 'uliczny'; I.scheme = scheme;
  const px = [0, 0, 0, 0]; let bad = 0, far = 0, klatki = 0; const btn = new Set(pad ? [0] : []);
  for (let wejscie = 0; wejscie < 2; wejscie++) { // drugie wejście tą samą postacią: błąd nie może przejść dalej
    const [x, z] = MIEJSCA[(n + wejscie) % 3]; s.place(x, z, rnd() * 6.28, 0); s.v = v; r.mount(s, null); I.reset();
    for (let t = 0; t < sek;) {
      const h = 1 / 60; t += h; klatki++;
      s.update(I.frame(h, { keys, mouse: [0, 0], pad: pad ? { any: true, rx: px[0], ry: px[1], lx: px[2], ly: px[3], on: (i) => btn.has(i), hit: () => false } : null, s }), h); r.update(s, h);
      const d = r.fig.data; let zla = false; for (let i = 0; i < 192; i++) if (!(Math.abs(d[i]) < 6)) zla = true; if (zla) bad++;
      r.root.updateMatrixWorld(true); const e = r.fig.mesh.matrixWorld.elements, H = [0, 1, 2].map((q) => e[q] * d[3] + e[q + 4] * d[7] + e[q + 8] * d[11] + e[q + 12]); if (s.state === 'roll' && !(Math.hypot(H[0] - s.x, H[1] - s.y, H[2] - s.z) < 2.2)) far++;
    }
  }
  return { bad, far, klatki };
}
const test = (nazwa, o) => { let q; try { q = jazda(o); } catch (e) { ok(false, `${nazwa}: ${e.message}`); return; } ok(!q.bad && !q.far, `${nazwa}: ${q.klatki} klatek, zła poza ${q.bad}, ciało poza deską ${q.far}`); };
for (const scheme of ['gesty', 'proste']) for (const goofy of [false, true]) for (const v of [0, 1.5, 5]) test(`pierwsze wejście z wciśniętym W, ${scheme}, ${goofy ? 'goofy' : 'regular'}, ${v} m/s`, { v, scheme, goofy });
test('pierwsze wejście bez klawiszy', { w: false }); test('pierwsze wejście z padem i wciśniętym A', { pad: true });
// Pod ziemią rysuje się tylko to, co zgłosi underground.keep(): wywołanie nie może zniknąć ani trafić do komentarza (raz tak się stało i skater znikał w metrze).
{ const kod = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8').split('\n').map((l) => l.replace(/(^|\s)\/\/.*$/, '')).join('\n'); ok(/underground\.keep\(skate\.rider\.root, body\.root/.test(kod), 'skater, deska i gracz są zgłoszeni do rysowania pod ziemią'); }
console.log(zle ? `Błędów: ${zle}` : 'Skater zostaje na desce.'); process.exit(zle ? 1 : 0);
