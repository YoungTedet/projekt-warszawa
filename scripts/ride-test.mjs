// Płynność i fizyczność animacji: postać i deska liczone w Node, bez rysowania. Mierzy skoki między klatkami, stopy na desce, przenikanie i odbicia lustrzane.
// `node scripts/ride-test.mjs <folder ze starym src>` mierzy starszą wersję tym samym miernikiem.
import * as THREE from 'three';
import { pathToFileURL } from 'node:url';
import { CollisionWorld } from '../src/player/collision.js';
import { propSolid, propEdges, PROP } from '../src/data/props.js';
import { zagrodaSolids, toWorld, FRAME } from '../src/skate/zagroda.js';

const base = process.argv[2] ? pathToFileURL(`${process.argv[2]}/`).href : new URL('../src/', import.meta.url).href;
const { Rider } = await import(`${base}skate/rider.js`), { Skater, LEVELS } = await import(`${base}skate/skater.js`), { FLIPS } = await import(`${base}skate/tricks.js`), { solve } = await import(`${base}people/rig.js`), { grindPose } = await import(`${base}skate/pose.js`).catch(() => ({}));
const DT = 1 / 60, DEG = Math.PI / 180, none = { fwd: 0, back: 0, side: 0, crouch: 0, gest: true }, V = (...a) => new THREE.Vector3(...a);
const HALF = new THREE.Quaternion(0, 1, 0, 0); let failed = 0; const ok = (name, good, info = '') => { if (!good) failed++; console.log(`${good ? 'OK  ' : 'BŁĄD'} ${name}${info !== '' ? `: ${info}` : ''}`); };
const BONEP = { biodra: [0, [0, 0.92, 0]], klatka: [2, [0, 1.3, 0]], głowa: [3, [0, 1.62, 0]], 'łokieć L': [6, [0, 1.125, -0.172]], 'łokieć P': [7, [0, 1.125, 0.172]], 'kolano L': [12, [0, 0.495, -0.088]], 'kolano P': [13, [0, 0.495, 0.088]], 'dłoń L': [8, [0, 0.875, -0.172]], 'dłoń P': [9, [0, 0.875, 0.172]] }; // punkty ciała w pozycji wyjściowej
const HARD = []; for (const x of [-0.088, 0.088]) for (const z of [-0.205, 0.205]) HARD.push(V(x, -0.081, z)); for (const z of [-0.4, 0.4]) HARD.push(V(0, 0.065, z)); // spód kółek, nos i ogon w układzie deski

export function play({ flick = 'ollie', id = null, v = 5, k = 1, hold = 0.5, sw = false, nollie = false, time = 2.2, level = 'normalny', plan = () => ({}), prop = null, goofy = false, bail = null, z0 = 0, x0 = 0, dir = 0 } = {}) {
  const w = new CollisionWorld({ minX: -5000, maxX: 5000, minZ: -5000, maxZ: 5000 }), ev = [], s = new Skater(w, prop ? propEdges(prop) : [], (type, d) => ev.push({ type, t: s.clock, ...d })), r = new Rider({ add() {} }), data = r.fig.data; let joints; if (prop) w.add(propSolid(prop));
  s.help = LEVELS[level]; s.goofy = goofy; s.place(x0, z0, dir); if (goofy) sw = !sw; s.v = v; s.switched = sw; s.clock = 0; r.fig.pose = (P) => { joints = solve(P, data); joints.hip = P.hip; return joints; };
  const F = []; let flicked = false;
  for (let t = 0; t < time; t += DT) {
    s.clock = t; const inp = { ...none }; if (flick) { if (t < hold) inp.crouch = 1; else if (!flicked) { flicked = true; inp.flick = { k, nollie }; if (id) inp.trick = { id, q: 1 }; } }
    Object.assign(inp, plan(s, t) ?? {}); if (bail && t >= bail.t && !s.told) { s.told = true; s.bail(bail.reason); if (bail.variant) s.fall.variant = bail.variant; }
    s.update(inp, DT); r.update(s, DT); r.root.updateMatrixWorld(true);
    const M = r.board.matrixWorld, inv = M.clone().invert(), W = r.fig.mesh.parent.matrixWorld, at = (p) => V(...p).applyMatrix4(W), feet = { L: at(joints.footL), R: at(joints.footR) };
    F.push({ t, state: s.state, y: s.y, x: s.x, z: s.z, v: s.v, vy: s.vy, airT: s.airT, flip: s.flip && { ...s.flip }, flips: s.flips.length, landT: s.landT, sincePush: s.sincePush, pushT: s.pushT, bailT: s.bailT, rev: !!s.rev, pos: V().setFromMatrixPosition(M), spin: r.spin, body: s.body, rot: new THREE.Quaternion().setFromRotationMatrix(M), hip: at(joints.hip), feet, bones: Object.fromEntries(Object.entries(BONEP).map(([k, [b, q]]) => { const o = b * 12, d = data; return [k, at([0, 4, 8].map((r) => d[o + r] * q[0] + d[o + r + 1] * q[1] + d[o + r + 2] * q[2] + d[o + r + 3]))]; })), loc: { L: feet.L.clone().applyMatrix4(inv), R: feet.R.clone().applyMatrix4(inv) }, low: Math.min(...HARD.map((p) => p.clone().applyMatrix4(M).y)), nose: V(0, 0, -0.4).applyMatrix4(M), hands: [at(joints.handL), at(joints.handR)] });
  }
  return { F, ev, s, r };
}
// Skok = zmiana ruchu względem punktu, który prowadzi fizyka.
export function measure(F, from = 1) {
  const o = { pos: 0, ang: 0, hip: 0, foot: 0, footPos: 0, low: 1, axis: 1 }; let caught = 0;
  for (let i = Math.max(1, from); i < F.length; i++) {
    const a = F[i - 1], b = F[i], d = V(b.x - a.x, b.y - a.y, b.z - a.z), up = (k, v) => { if (!Number.isFinite(v)) v = Infinity; if (v > o[k]) { o[k] = v; o[`${k}At`] = `${b.t.toFixed(2)} ${b.state}`; } };
    const c = F[Math.max(0, i - 2)]; up('pos', b.state === 'bail' ? b.pos.clone().sub(a.pos).sub(a.pos.clone().sub(c.pos)).length() : b.pos.clone().sub(a.pos).sub(d).length()); up('ang', (2 * Math.acos(Math.min(1, Math.max(Math.abs(a.rot.dot(b.rot)), Math.abs(a.rot.dot(b.rot.clone().multiply(HALF))))))) / DEG); up('hip', b.hip.clone().sub(a.hip).sub(d).length()); for (const k of ['L', 'R']) up('footPos', b.feet[k].clone().sub(a.feet[k]).sub(d).length());
    if (!(b.low >= o.low)) { o.low = b.low; o.lowAt = b.t.toFixed(2); }
    if (b.flip) { caught = 0; const q = b.flip.ang / FLIPS[b.flip.type].period; if (FLIPS[b.flip.type].axis === 'roll' && q > 0.12 && q < 0.88) for (const k of ['L', 'R']) { const p = b.loc[k]; if (Math.abs(p.z) < 0.4) { const g = Math.hypot(p.x, p.y) - 0.085; if (g < o.axis) { o.axis = g; o.axisAt = `${b.t.toFixed(2)} ${k}`; } } } } else caught += DT;
    if (b.state !== 'bail' && !b.flip && caught > 0.1 && !(b.pushT > 0 && b.sincePush < 0.8) && (b.state !== 'air' || b.airT > 0.22)) for (const k of ['L', 'R']) { const p = b.loc[k], rise = Math.max(0, Math.abs(p.z) - 0.215) * 0.36; up('foot', Math.max(0, Math.abs(p.y - 0.012 - rise - 0.085) , Math.abs(p.x) - 0.12)); }
  }
  return o;
}
const cm = (v) => (v * 100).toFixed(1), rows = [];
const cases = { ollie: {}, 'ollie małe': { hold: 0.12, k: 0.8 }, nollie: { nollie: true }, 'ollie switch': { sw: true }, kickflip: { id: 'kick' }, heelflip: { id: 'heel' }, 'pop shove-it': { id: 'shove' }, 'varial kickflip': { id: 'varial' }, '360 flip': { id: 'tre' }, 'kickflip switch': { id: 'kick', sw: true }, 'frontside 180': { plan: (s, t) => (t > 0.1 && Math.abs(s.body) + Math.abs(s.spin) / 5.5 < Math.PI && s.state !== 'roll' || t < 0.5 ? { side: -1 } : {}) } };
console.log(`${'trik'.padEnd(18)}skok deski  obrót/kl.  biodra  stopa   stopa–deska  prześwit  stopa–oś flipa`);
const line = (n, m, r) => console.log(`${n.padEnd(18)}${cm(m.pos).padStart(6)} cm ${m.ang.toFixed(0).padStart(7)}° ${cm(m.hip).padStart(8)} ${cm(m.footPos).padStart(7)} ${cm(m.foot).padStart(9)} ${cm(m.low).padStart(10)} ${(m.axis < 1 ? cm(m.axis) : '–').padStart(9)}   ${r.ev.filter((e) => ['bail', 'land', 'grind'].includes(e.type)).map((e) => e.name ?? e.reason ?? e.names?.join('+')).join(', ')}  [${m.posAt} | ${m.angAt} | ${m.hipAt} | ${m.footPosAt} | ${m.footAt} | ${m.lowAt}]`);
for (const [n, o] of Object.entries(cases)) { const r = play(o), m = measure(r.F, 3); rows.push([n, m, r]); line(n, m, r); }
// Ślizgi: ławka i poręcz wzdłuż jazdy, start tak dobrany, żeby lot kończył się na krawędzi. Balans trzyma prosty regulator.
const ledge = { type: PROP.LEDGE, x: 0, z: -5, a: Math.PI / 2, len: 10, w: 0.7, h: 0.42 }, rail = { type: PROP.RAIL, x: 0, z: -5, a: Math.PI / 2, len: 10, w: 0.06, h: 0.4 }, hold = (s) => ({ side: s.bal + s.balV * 0.35 > 0.02 ? -1 : s.bal + s.balV * 0.35 < -0.02 ? 1 : 0 });
const slide = (prop, x0, turn = 0, soft = null) => ({ prop, x0, z0: 4.6, time: 3.4, plan: (s, t) => (s.state === 'grind' ? { ...hold(s), soft } : turn && t > 0.3 && s.state !== 'roll' && !s.left && Math.abs(s.body) + Math.abs(s.spin) / 6 < Math.PI / 2 ? { side: turn } : s.state === 'air' && s.airT > 0.2 && !s.left ? { soft } : {}) });
const ONE = { '50-50 na ławce': [slide(ledge, 0.42), '50-50'], '50-50 na poręczy': [slide(rail, 0.05), '50-50'], '5-0 na ławce': [slide(ledge, 0.42, 0, 'manual'), '5-0'], 'nosegrind': [slide(ledge, 0.42, 0, 'nose'), 'nosegrind'], 'boardslide na poręczy': [slide(rail, 0.05, 1), 'boardslide|lipslide'], 'boardslide na ławce': [slide(ledge, 0.42, -1), 'boardslide|lipslide'] };
for (const [n, [o]] of Object.entries(ONE)) { const r = play(o), m = measure(r.F, 3); rows.push([n, m, r]); line(n, m, r); }
{ const o = { flick: null, v: 4, time: 2, plan: (s, t) => (t > 0.4 && t < 1.4 ? { soft: 'manual', tip: s.man ? Math.sign(s.man.bal + s.man.balV * 0.3) * 0.6 : 0 } : {}) }, r = play(o), m = measure(r.F, 3); rows.push(['manual', m, r]); line('manual', m, r); }
for (const [n, reason, v, variant] of [['gleba przód', 'Krawężnik', 5, 'bark'], ['gleba na bok', 'Krawężnik', 5, 'bok'], ['gleba na brzuch', 'Krawężnik', 5, 'brzuch'], ['gleba siad', 'Za mocno na ogon', 5, 'siad'], ['gleba tył', 'Za mocno na ogon', 5, 'plecy'], ['zbiegnięcie', 'Deska niezłapana', 3]]) { const r = play({ flick: null, v, bail: { t: 0.3, reason, variant }, time: 3.6 }), m = measure(r.F, 3); rows.push([n, m, r]); line(n, m, r); }
export { rows };
if (process.argv[2]) process.exit(0);

const get = (n) => rows.find((q) => q[0] === n), worst = (list, k, f = (v) => v) => { const q = list.map(([n, m]) => [n, f(m[k])]).sort((a, b) => b[1] - a[1])[0]; return q; };
const fly = rows.filter(([n]) => cases[n]), grind = rows.filter(([n]) => ONE[n]), down = rows.filter(([n]) => /gleba|zbieg/.test(n)), stand = [...fly, ...grind, get('manual')], say = ([n, v], u = 'cm') => `${v.toFixed(1)} ${u} (${n})`;
const lim = (name, list, k, max, u = 'cm', f = (v) => v * 100) => { const w = worst(list, k, f); ok(name, w[1] <= max, `${say(w, u)}, granica ${max}`); };
console.log(); lim('deska nie skacze w trikach', fly, 'pos', 2.5); lim('deska nie skacze przy wejściu w ślizg i zejściu', [...grind, get('manual')], 'pos', 9); lim('deska nie skacze przy glebie', down, 'pos', 13);
lim('obrót deski bez przeskoku', stand, 'ang', 28, '°', (v) => v); lim('biodra idą płynnie', stand, 'hip', 7.5); lim('po złapaniu stopy trzymają się blatu', stand, 'foot', 3); lim('deska nie wchodzi w ziemię', [...fly, ...down, get('manual')], 'low', 2, 'cm', (v) => -v * 100);
{ const l = fly.filter(([, m]) => m.axis < 1).map(([n, m]) => [n, m.axis * 100]).sort((a, b) => a[1] - b[1])[0]; ok('obracająca się deska omija stopy', l[1] > 3, say(l)); }
for (const [n, [, id]] of Object.entries(ONE)) { const g = get(n)[2].ev.find((e) => e.type === 'grind'); ok(`ślizg w próbie: ${n}`, new RegExp(id, 'i').test(g?.name ?? ''), g?.name ?? 'brak'); }
ok('manual w próbie', get('manual')[2].ev.some((e) => e.type === 'manual'));
{ const f = get('ollie')[2].F, i = f.findIndex((q) => q.state === 'air'), hit = Math.min(...f.slice(i, i + 5).map((q) => q.low)), nose = Math.max(...f.slice(i, i + 9).map((q) => q.nose.y - q.pos.y)); ok('ogon uderza w ziemię, a nos idzie w górę', Math.abs(hit) < 0.02 && nose > 0.2, `ogon ${cm(hit)} cm, nos +${cm(nose)} cm`); const g = get('nollie')[2].F, k = g.findIndex((q) => q.state === 'air'), low = Math.min(...g.slice(k, k + 9).map((q) => q.nose.y - q.pos.y)); ok('nollie: odbija się nos', low < -0.2, `nos ${cm(low)} cm`); }
{ const f = get('ollie')[2].F.filter((q) => q.state === 'air'), dv = f.slice(1).map((q, i) => (q.vy - f[i].vy) / DT), hv = f.map((q) => q.v); ok('lot po paraboli, pęd w poziomie zostaje', Math.max(...dv) - Math.min(...dv) < 0.2 && Math.max(...hv) - Math.min(...hv) < 0.02, `przyspieszenie ${Math.min(...dv).toFixed(2)}…${Math.max(...dv).toFixed(2)} m/s²`); ok('kółka w locie zwalniają', f.at(-1).spin < f[0].spin * 0.75 && f.at(-1).spin > 0, `${f[0].spin.toFixed(0)} → ${f.at(-1).spin.toFixed(0)} rad/s`); }
{ const dip = (n) => { const f = get(n)[2].F, i = f.findIndex((q, k) => k && q.state === 'roll' && f[k - 1].state === 'air'); return Math.min(...f.slice(i, i + 24).map((q) => q.hip.y - q.y)); }; ok('wyższy skok = głębsza amortyzacja', dip('ollie') < dip('ollie małe') - 0.02, `biodra ${cm(dip('ollie'))} i ${cm(dip('ollie małe'))} cm nad ziemią`); }
{ const f = get('gleba przód')[2].F, at = (t) => f.find((q) => q.t >= t); ok('gleba: pęd najpierw zostaje, potem zabiera go tarcie', at(0.45).v > 0.8 * at(0.28).v && at(1.4).v < 0.3, `${at(0.28).v.toFixed(1)} → ${at(0.45).v.toFixed(1)} → ${at(1.4).v.toFixed(1)} m/s`); const gap = Math.max(...f.filter((q) => q.state === 'bail').map((q) => Math.hypot(q.pos.x - q.x, q.pos.z - q.z))); ok('gleba: deska odjeżdża osobno', gap > 0.6, `${gap.toFixed(1)} m`); }
for (const [n, , r] of down) { let low = 1, at = ''; for (const f of r.F) if (f.state === 'bail') for (const [k, p] of Object.entries(f.bones)) { const h = p.y - (k === 'głowa' ? 0.1 : k === 'klatka' ? 0.1 : k === 'biodra' ? 0.1 : 0.04); if (h < low) { low = h; at = `${k} ${f.t.toFixed(2)} s`; } } ok(`${n}: ciało nie wchodzi w ziemię`, low > -0.05, `${cm(low)} cm (${at})`); }
// Postawa: to, co widać z boku. Wysokość bioder nad stopami, różnica wysokości dłoni, ugięcie po lądowaniu.
{ const leg = (f) => f.hip.y - (f.feet.L.y + f.feet.R.y) / 2, mean = (l) => l.reduce((a, b) => a + b, 0) / l.length, fr = (n, st) => get(n)[2].F.filter((f) => f.state === st);
  for (const n of ['50-50 na ławce', '50-50 na poręczy', 'boardslide na poręczy', 'nosegrind']) { const l = fr(n, 'grind').slice(12).map(leg); ok(`${n}: kolana ugięte i biodra pracują`, mean(l) < 0.66 && Math.max(...l) - Math.min(...l) > 0.02, `biodra ${cm(mean(l))} cm nad stopami, ruch ${cm(Math.max(...l) - Math.min(...l))} cm`); }
  for (const n of ['ollie', 'kickflip', 'heelflip', '360 flip', 'pop shove-it']) { const l = fr(n, 'air'), m = Math.min(...l.map(leg)), d = Math.max(...l.map((f) => Math.abs(f.hands[0].y - f.hands[1].y))); ok(`${n}: kolana wysoko, ręce niesymetrycznie`, m < 0.5 && d > 0.2, `biodra ${cm(m)} cm nad stopami, dłonie różnią się do ${cm(d)} cm`); }
  { const p = (n) => { const l = fr(n, 'air'), f = l[Math.round(l.length * 0.42)]; return f.hands.map((h) => [h.x - f.x, h.y - f.y]); }, k = p('kickflip'), h = p('heelflip'), d = Math.max(...k.map((q, i) => Math.hypot(q[0] - h[i][0], q[1] - h[i][1]))); ok('kickflip i heelflip mają inną pracę rąk', d > 0.25, `${cm(d)} cm`); }
  for (const n of ['50-50 na ławce', '50-50 na poręczy', 'boardslide na poręczy']) { // zeskok z krawędzi: kolana pod siebie w locie, nogi wysunięte, ale nie proste przy styku
    const F = play({ ...ONE[n][0], time: 5 }).F, j = F.findIndex((q, k) => k && q.state === 'air' && F[k - 1].state === 'grind'), e = F.findIndex((q, k) => k > j && q.state !== 'air'); if (j < 0 || e < 0) { ok(`${n}: zeskok w próbie`, false, 'brak'); continue; }
    const l = F.slice(j, e).map(leg), m = Math.min(...l.slice(Math.floor(l.length * 0.3))), out = l.at(-1); ok(`${n}: w zeskoku kolana idą pod siebie, nogi wysuwają się do styku`, m < 0.56 && out > m + 0.05 && out < 0.63, `najniżej ${cm(m)} cm, przy styku ${cm(out)} cm`);
    const M = measure(F.slice(j - 6, e + 40)); ok(`${n}: zeskok bez szarpnięć, stopy na desce`, M.hip < 0.075 && M.foot < 0.03, `biodra ${cm(M.hip)} cm/kl., stopa od blatu ${cm(M.foot)} cm`);
  }
  for (const n of ['ollie', 'ollie małe']) { const F = get(n)[2].F, i = F.findIndex((q, k) => k && q.state === 'roll' && F[k - 1].state === 'air'), l = F.slice(i, i + 60).map(leg), m = Math.min(...l), at = l.indexOf(m) * DT; ok(`${n}: ugięcie po lądowaniu z opóźnieniem i powrotem`, at > 0.08 && at < 0.35 && l.at(-1) > m + 0.12, `najniżej po ${at.toFixed(2)} s: ${cm(m)} cm, potem ${cm(l.at(-1))} cm`); }
}
// Wszystkie flipy: stopy omijają deskę, po złapaniu stoją na blacie, a każdy ma własny ruch ciała i deski.
{ const all = Object.keys(FLIPS), runs = Object.fromEntries(all.map((id) => [id, play({ id })])), path = {}; let nearest = [9, ''], off = [0, ''], far = [0, ''], miss = [], bad = [];
  for (const id of all) { const { F, ev } = runs[id], m = measure(F, 3), l = F.filter((f) => f.flip), up = l.filter((f) => { const q = f.flip.ang / FLIPS[id].period; return q > 0.3 && q < 0.8; }); if (!l.length || !ev.some((e) => e.type === 'land') || ev.some((e) => e.type === 'bail')) { bad.push(id); continue; }
    if (FLIPS[id].axis === 'roll' && m.axis < nearest[0]) nearest = [m.axis, id]; if (m.foot > off[0]) off = [m.foot, id]; for (const f of up) for (const k of ['L', 'R']) { const d = f.feet[k].distanceTo(f.pos); if (d > far[0]) far = [d, id]; }
    path[id] = [0.12, 0.25, 0.4, 0.6].map((q) => { const f = l.find((g) => g.flip.ang / FLIPS[id].period >= q); return { p: [...f.hands, f.feet.L, f.feet.R].map((v) => v.clone().sub(f.hip)), r: f.rot }; }); }
  ok('wszystkie flipy lądują', !bad.length, bad.join(', ') || `${all.length} rodzajów`); ok('każdy flip: deska omija stopy', nearest[0] > 0.03, say([nearest[1], nearest[0] * 100])); ok('każdy flip: po złapaniu stopy na blacie', off[0] < 0.03, say([off[1], off[0] * 100])); ok('każdy flip: stopy blisko deski', far[0] < 0.62, say([far[1], far[0] * 100]));
  const ids = Object.keys(path), pairs = ids.flatMap((a, i) => ids.slice(i + 1).map((b) => [`${a} i ${b}`, Math.max(...path[a].map((q, k) => Math.max(...q.p.map((v, n) => v.distanceTo(path[b][k].p[n])))))])).sort((p, q) => p[1] - q[1]); ok('każdy flip ma własny ruch ciała', pairs[0][1] > 0.1, `najbliżej: ${pairs.slice(0, 3).map(([n, d]) => `${n} ${cm(d)} cm`).join(', ')}`);
}
// Sylwetka na quarterze Zagrody: przysiad przed łukiem, tułów blisko pionu także po obrocie o 180°, kolana pod sobą, dłoń naprawdę na desce.
{ const w = new CollisionWorld({ minX: -500, maxX: 500, minZ: -500, maxZ: 500 }), fi = (FRAME.angle * Math.PI) / 180, B = (d, [b, q], M) => V(...[0, 4, 8].map((r) => d[b * 12 + r] * q[0] + d[b * 12 + r + 1] * q[1] + d[b * 12 + r + 2] * q[2] + d[b * 12 + r + 3])).applyMatrix4(M); zagrodaSolids().forEach((q) => w.add(q));
  const quarter = ({ goofy = false, turn = 0, grab = null } = {}) => {
    const s = new Skater(w, [], () => {}), r = new Rider({ add() {} }), [x, z] = toWorld(-20, -7.2), F = []; let j; r.fig.pose = (P) => { j = solve(P, r.fig.data); j.hip = P.hip; return j; }; s.help = LEVELS.normalny; s.goofy = goofy; s.place(x, z, Math.atan2(-Math.cos(fi), -Math.sin(fi))); s.v = 7.2;
    for (let t = 0; t < 2.9; t += DT) {
      const up = s.state === 'air'; s.update({ ...none, side: up && Math.abs(s.body) + Math.abs(s.spin) / 5.5 < Math.PI ? turn : 0, grab: grab && up && s.vy > -1.6 ? 1 : 0, grabId: grab }, DT); r.update(s, DT); r.root.updateMatrixWorld(true);
      const M = r.fig.mesh.parent.matrixWorld, d = r.fig.data, hip = B(d, BONEP.biodra, M), chest = B(d, BONEP.klatka, M).sub(hip), inv = r.board.matrixWorld.clone().invert(), W = (p) => V(...p).applyMatrix4(M), feet = [W(j.footL), W(j.footR)];
      F.push({ t, state: s.state, y: s.y, grabT: s.grabbing ? s.grabT : 0, lean: Math.acos(chest.y / chest.length()) / DEG, leg: hip.distanceTo(feet[0].clone().add(feet[1]).multiplyScalar(0.5)), hip, hands: [W(j.handL), W(j.handR)], rot: new THREE.Quaternion().setFromRotationMatrix(r.board.matrixWorld), miss: Math.max(0, ...Object.entries(r.hold ?? {}).map(([k, c]) => V(...c).distanceTo(V(...j[k === 'L' ? 'handL' : 'handR'])))), shape: [j.handL, j.handR, j.neck, j.hip].map((p) => W(p).applyMatrix4(inv)) });
    }
    return { F, s, air: F.filter((f) => f.state === 'air') };
  };
  const mid = (l, a = 0.2, b = 0.85) => l.slice(Math.floor(l.length * a), Math.floor(l.length * b)), top = (l, k) => Math.max(...l.map((f) => f[k])), low = (l, k) => Math.min(...l.map((f) => f[k])), Q = quarter(), first = Q.F.findIndex((f) => f.y > 0.02), arc = Q.F.slice(0, first), climb = Q.F.filter((f, i) => f.state === 'roll' && f.y > 0.5 && i < Q.F.findIndex((q) => q.state === 'air'));
  ok('quarter: przysiad tuż przed łukiem', arc[20].leg - arc.at(-1).leg > 0.04, `biodra ${cm(arc[20].leg)} → ${cm(arc.at(-1).leg)} cm nad stopami`); ok('quarter: wyjście w górę bez odchylenia w tył', top(climb, 'lean') < 32, `tułów do ${top(climb, 'lean').toFixed(0)}° od pionu`);
  ok('quarter: w locie kolana pod sobą, wyprost do rampy', low(Q.air, 'leg') < 0.52 && Q.air.at(-1).leg > low(Q.air, 'leg') + 0.08, `biodra ${cm(low(Q.air, 'leg'))} cm, przy styku ${cm(Q.air.at(-1).leg)} cm`);
  { const h = mid(Q.air, 0, 1).map((f) => f.hands.map((p) => p.clone().sub(f.hip))), go = [0, 1].map((k) => Math.max(...h.map((a) => a[k].distanceTo(h[0][k])))); ok('quarter: obie ręce pracują w locie', Math.min(...go) > 0.15 && Math.max(...go) > 0.35, go.map(cm).join(' i ') + ' cm'); }
  for (const goofy of [false, true]) for (const turn of [0, 1, -1]) { const q = quarter({ goofy, turn }), a = mid(q.air, 0.75, 1); ok(`quarter${goofy ? ', goofy' : ''}${turn ? `, obrót ${turn > 0 ? 'w prawo' : 'w lewo'}` : ''}: przed powrotem tułów nie kładzie się`, top(a, 'lean') < 50, `do ${top(a, 'lean').toFixed(0)}° od pionu`); }
  const shapes = {}; for (const id of ['indy', 'melon', 'mute', 'stale', 'nose', 'tail', 'double']) {
    let miss = 0, n = 0, jerk = 0; for (const goofy of [false, true]) for (const turn of [0, 1, -1]) { const q = quarter({ goofy, turn, grab: id }), h = q.F.filter((f) => f.grabT > 0.28); n += h.length; miss = Math.max(miss, top(h, 'miss')); q.F.forEach((f, i) => { if (i && f.state === 'air') jerk = Math.max(jerk, (2 * Math.acos(Math.min(1, Math.abs(f.rot.dot(q.F[i - 1].rot))))) / DEG); }); if (!goofy && !turn) shapes[id] = h[Math.floor(h.length / 2)]?.shape; }
    ok(`chwyt ${id}: dłoń trzyma deskę`, n > 40 && miss < 0.015, `najdalej ${cm(miss)} cm przez ${n} klatek`); ok(`chwyt ${id}: deska obraca się bez szarpnięć`, jerk < 28, `${jerk.toFixed(1)}° na klatkę`);
  }
  const ids = Object.keys(shapes), pairs = ids.flatMap((a, i) => ids.slice(i + 1).map((b) => [a, b, Math.max(...shapes[a].map((p, k) => p.distanceTo(shapes[b][k])))])).sort((p, q) => p[2] - q[2]); ok('każdy chwyt ma inną sylwetkę', pairs[0][2] > 0.15, `najbliżej siebie ${pairs[0][0]} i ${pairs[0][1]}: ${cm(pairs[0][2])} cm`);
}
// Styk z ziemią na prawdziwej siatce: przy glebie nic nie wchodzi w podłoże, a leżące ciało naprawdę go dotyka.
for (const [reason, variant] of [['Krawężnik', 'bark'], ['Krawężnik', 'bok'], ['Krawężnik', 'brzuch'], ['Za mocno na ogon', 'siad'], ['Za mocno na ogon', 'plecy']]) {
  const w = new CollisionWorld({ minX: -5000, maxX: 5000, minZ: -5000, maxZ: 5000 }), s = new Skater(w, [], () => {}), r = new Rider({ add() {} }); s.help = LEVELS.normalny; s.place(0, 0, 0); s.v = 5; let low = 9, high = 0, still = 0;
  for (let t = 0; t < 1.5; t += DT) { if (t >= 0.3 && !s.told) { s.told = true; s.bail(reason); s.fall.variant = variant; } s.update({ ...none }, DT); r.update(s, DT); if (s.state !== 'bail') continue; let m = 9; const D = r.fig.data; r.pts.forEach((l, k) => { for (const [x, y, z] of l) m = Math.min(m, s.y + D[k * 12 + 4] * x + D[k * 12 + 5] * y + D[k * 12 + 6] * z + D[k * 12 + 7]); }); low = Math.min(low, m); if (s.bailT > 0.5) high = Math.max(high, m); if (s.v < 0.05 && !still) still = s.bailT; }
  ok(`gleba ${variant}: siatka leży na ziemi`, low > -0.035 && high < 0.04, `najniżej ${cm(low)} cm, unosi się najwyżej ${cm(high)} cm, stoi po ${still.toFixed(2)} s`);
}
// Ślizg: każdy rodzaj ma własną postawę, a mocniejsze wejście głębiej ugina nogi.
{ const mean = (id, k) => { let a = [0, 0, 0]; for (let i = 0; i < 400; i++) { const g = grindPose(i * 0.05, { id, time: 2, v: 4 }); a = a.map((v, j) => v + [g.hipZ, g.hF[1], g.hB[1]][j] / 400); } return a[k]; };
  ok('5-0 i nosegrind: ciężar i ręce po przeciwnych stronach', mean('50', 0) - mean('nosegrind', 0) > 0.2 && mean('50', 1) > mean('50', 2) && mean('nosegrind', 2) > mean('nosegrind', 1), `biodra ${cm(mean('50', 0))} i ${cm(mean('nosegrind', 0))} cm`);
  const top = (vin) => Math.max(...Array.from({ length: 30 }, (_, i) => grindPose(3, { time: i * DT, vin }).c)); ok('ślizg: szybsze opadanie = głębsze ugięcie na wejściu', top(4) > top(1) + 0.15, `${top(1).toFixed(2)} → ${top(4).toFixed(2)}`); }
// Goofy ma być lustrzanym odbiciem regular: lewa stopa i ręka po jednej stronie = prawa po drugiej. Switch to ten sam układ co goofy.
for (const [n, o] of Object.entries({ ollie: {}, kickflip: { id: 'kick' }, heelflip: { id: 'heel' }, '360 flip': { id: 'tre' } })) {
  const a = play(o).F, b = play({ ...o, goofy: true }).F; let w = 0, at = ''; for (let i = 5; i < a.length; i++) for (const [p, q, k] of [[a[i].feet.L, b[i].feet.R, 'stopa'], [a[i].feet.R, b[i].feet.L, 'stopa'], [a[i].hands[0], b[i].hands[1], 'ręka'], [a[i].hands[1], b[i].hands[0], 'ręka'], [a[i].hip, b[i].hip, 'biodra']]) { const d = Math.hypot(p.x - a[i].x + q.x - b[i].x, p.y - q.y, p.z - a[i].z - q.z + b[i].z); if (d > w) { w = d; at = `${k} ${a[i].t.toFixed(2)} s`; } } ok(`goofy to lustro regular: ${n}`, w < 0.04, `${cm(w)} cm (${at})`);
}
console.log(failed ? `\nBłędy: ${failed}` : '\nAnimacja jest płynna.'); process.exit(failed ? 1 : 0);
