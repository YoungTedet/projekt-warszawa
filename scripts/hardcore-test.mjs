// Hardcore w rękach niedokładnego gracza na udawanym padzie: spóźnia łapanie deski, reaguje z opóźnieniem, nie dokręca obrotu.
// `node scripts/hardcore-test.mjs <inne src>` mierzy starszą wersję. Hardcore ma być wyraźnie trudniejszy od normalnego, ale do przejechania.
import { pathToFileURL } from 'node:url';
import path from 'node:path';
const src = process.argv[2], at = (f) => import(pathToFileURL(path.resolve(src ?? new URL('../src', import.meta.url).pathname, f)).href);
const [{ Skater, LEVELS }, { FLIPS }, { shapePoints }, { Pad }, { SkateInput }, { CollisionWorld }, { propSolid, propEdges, PROP }] = await Promise.all(['skate/skater.js', 'skate/tricks.js', 'skate/gestures.js', 'player/gamepad.js', 'skate/input.js', 'player/collision.js', 'data/props.js'].map(at));
const N = 400, DT = 1 / 60, PI = Math.PI;
const los = (k) => { let q = (k + 1) * 7919 + 13; const r = (a = 0, b = 1) => { q = (q * 48271) % 2147483647; return a + (b - a) * (q / 2147483647); }; r(); r(); r.g = (s) => s * Math.sqrt(-2 * Math.log(r(1e-6, 1))) * Math.cos(2 * PI * r()); return r; };
const lin = (P, t) => { if (t <= P[0][0]) return [0, 0]; const i = P.findIndex((p) => p[0] >= t); if (i < 0) return [0, 0]; const a = P[i - 1], b = P[i], k = (t - a[0]) / (b[0] - a[0]); return [a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k]; };
function gest(id, hold, speed) { const q = shapePoints(id, 1), P = [[0, 0, 0], [0.08, ...q[0]], [hold, ...q[0]]]; let t = hold; for (let i = 1; i < q.length; i++) { t += Math.hypot(q[i][0] - q[i - 1][0], q[i][1] - q[i - 1][1]) / speed; P.push([t, ...q[i]]); } P.push([t + 0.06, ...q.at(-1)], [t + 0.12, 0, 0]); return (x) => lin(P, x); }
// flip: trik, murek: najazd na niski murek, pol: obrót o 180°
function proba(k, level, { flip = 'ollie', murek = false, pol = false } = {}) {
  const r = los(k), w = new CollisionWorld({ minX: -500, maxX: 500, minZ: -500, maxZ: 500 }), ev = [], p0 = { type: PROP.LEDGE, x: 0, z: 0, a: PI / 2, len: 8, w: 0.7, h: 0.35 }, props = murek ? [p0] : [];
  props.forEach((p) => w.add(propSolid(p))); const s = new Skater(w, props.flatMap(propEdges), (type, d) => ev.push({ type, ...d })), g = { index: 0, id: 'Xbox Wireless Controller', connected: true, mapping: 'standard', axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ value: 0, pressed: false })) }, pad = new Pad(() => [g]), inp = new SkateInput(), none = new Set();
  const hold = r(0.45, 0.65), f = gest(flip, hold, r(14, 26)), v = r(4.5, 6.5), skew = murek ? r(0.12, 0.3) : 0, off = r(-0.2, 0.2), z = murek ? 3 + v * (hold + 0.45) : 0, blad = r.g(0.055), react = r(0.13, 0.2), cel = PI - r.g(0.45), hist = [], strona = r() < 0.5 ? -1 : 1; let rl = r;
  s.rand = () => rl(); s.place(murek ? -0.35 - off - Math.tan(skew) * v * (hold + 0.6) : 0, z, -skew); s.v = v; s.help = LEVELS[level];
  let start = null, zlap = null;
  for (let t = 0; t < 5; t += DT) {
    g.axes.fill(0); let R = s.state === 'air' ? (s.airT < 0.06 ? f(t) : [0, 0]) : ev.some((e) => e.type === 'pop') ? [0, 0] : f(t);
    if (s.flip) { start ??= t; const F = FLIPS[s.flip.type]; zlap ??= start + F.time / (0.7 + 0.3 * (s.flip.q ?? 1)) + blad; if (t >= zlap && t < zlap + 0.1) R = [0, 1]; }
    let L = 0; if (pol && s.state === 'air' && Math.abs(s.body) + Math.abs(s.spin) / 5.5 < cel) L = strona; if (pol && s.state === 'roll' && t > 0.2 && !ev.length) L = strona;
    hist.push(s.state === 'grind' ? s.bal + s.balV * 0.3 : 0); if (s.state === 'grind') { const e = hist[Math.max(0, hist.length - 1 - Math.round(react / DT))]; L = Math.abs(e) > 0.12 ? -Math.sign(e) * Math.min(1, 0.45 + Math.abs(e)) : 0; }
    g.axes[2] = R[0]; g.axes[3] = -R[1]; g.axes[0] = L; s.update(inp.frame(DT, { keys: none, mouse: [0, 0], pad: pad.poll(), s }), DT);
    if (ev.some((e) => (e.type === 'land' && e.points) || e.type === 'bail')) break;
  }
  const bail = ev.find((e) => e.type === 'bail'), land = ev.find((e) => e.type === 'land'), slizg = ev.some((e) => e.type === 'grind');
  return { ok: !bail && !!land && (!murek || slizg) && (flip === 'ollie' || land.ids.includes(flip)) && (!pol || land.ids.some((i) => /180/.test(i))), czemu: bail?.reason ?? (murek && !slizg ? 'obok murka' : 'inny trik') };
}
const PROBY = { 'kickflip': { flip: 'kick' }, '360 flip': { flip: 'tre' }, 'ollie 180': { pol: true }, 'ślizg po murku': { murek: true }, 'kickflip w ślizg': { flip: 'kick', murek: true } };
let zle = 0; const ok = (n, d, i = '') => { if (!d) zle++; console.log(`${d ? 'OK  ' : 'BŁĄD'} ${n}${i ? ': ' + i : ''}`); };
const W = {};
for (const [n, o] of Object.entries(PROBY)) { W[n] = {}; for (const l of Object.keys(LEVELS)) { let d = 0; const c = {}; for (let k = 0; k < N; k++) { const q = proba(k, l, o); if (q.ok) d++; else c[q.czemu] = (c[q.czemu] ?? 0) + 1; } W[n][l] = d / N; console.log(`${n}, ${l}: ${Math.round((100 * d) / N)}% ${JSON.stringify(c)}`); } }
if (src) process.exit(0);
for (const n of Object.keys(PROBY)) ok(`hardcore, ${n}: trudno, ale do zrobienia`, W[n].hardcore >= 0.8 && W[n].hardcore <= W[n].normalny, `${Math.round(W[n].hardcore * 100)}%, normalny ${Math.round(W[n].normalny * 100)}%`);
ok('hardcore zostaje trudniejszy od normalnego', ['kickflip', '360 flip', 'ollie 180', 'kickflip w ślizg'].every((n) => W[n].hardcore < W[n].normalny));
console.log(zle ? `\nBłędy: ${zle}` : '\nWszystko w porządku'); process.exit(zle ? 1 : 0);
