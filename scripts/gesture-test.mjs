// Tester gestów: ta sama ręka rysuje gest gałką z różną częstością odczytu, drżeniem i niedokładnością.
import { Feet, SoftStick, GEST, SHAPES, shapePoints } from '../src/skate/gestures.js';
import { Pad, B, kindOf, deadZone } from '../src/player/gamepad.js';
import { SkateInput } from '../src/skate/input.js';
import { Skater, LEVELS, SIMPLE } from '../src/skate/skater.js';
import { GOALS, howto, FLIPS } from '../src/skate/tricks.js';
import { labels } from '../src/skate/labels.js';
import { LESSONS } from '../src/skate/spots.js';
import { CollisionWorld } from '../src/player/collision.js';
import { propSolid, propEdges, PROP } from '../src/data/props.js';
let failed = 0, seed = 5; const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647, D = Math.PI / 180;
const ok = (name, good, info = '') => { if (!good) failed++; console.log(`${good ? 'OK  ' : 'BŁĄD'} ${name}${info ? ': ' + info : ''}`); };
// at(kąt od góry, w prawo dodatnio, promień)
const at = (a, r = 1) => [Math.sin(a * D) * r, Math.cos(a * D) * r];
// pts: [[czas, x, y]...] odcinki liniowe; via: łuk po obwodzie to gęste punkty
const arc = (t0, t1, a0, a1, n = 8) => Array.from({ length: n + 1 }, (_, i) => [t0 + ((t1 - t0) * i) / n, ...at(a0 + ((a1 - a0) * i) / n)]);
function play(pts, { hz = 60, noise = 0, ctx = {} } = {}) {
  const f = new Feet(), out = []; let modes = new Set();
  for (let t = 0.001; t < pts.at(-1)[0] + 0.35; t += 1 / hz) {
    let i = pts.findIndex((p) => p[0] >= t); if (i < 0) i = pts.length - 1; const b = pts[i], a = pts[Math.max(0, i - 1)], k = b[0] > a[0] ? Math.min(1, (t - a[0]) / (b[0] - a[0])) : 1;
    let x = a[1] + (b[1] - a[1]) * k + (rand() - 0.5) * noise, y = a[2] + (b[2] - a[2]) * k + (rand() - 0.5) * noise; const r = Math.hypot(x, y); if (r > 1) { x /= r; y /= r; }
    f.sample(t, x, y, typeof ctx === 'function' ? ctx(t) : ctx); if (f.mode) modes.add(f.mode); out.push(...f.take());
  }
  return { out, pop: out.find((e) => e.type === 'pop'), trick: out.find((e) => e.type === 'trick'), modes: [...modes], f };
}
const go = 0.7; // przysiad trwa 0,7 s, wybicie 60 ms, potem gałka wraca
const flick = (a0, a1, { d = 0.06, back = true } = {}) => [[0, 0, 0], [0.08, ...at(a0)], [go, ...at(a0)], [go + d, ...at(a1)], [go + d + 0.06, ...at(a1)], ...(back ? [[go + d + 0.14, 0, 0]] : [])];
const GOOD = { // kąty od góry: −45 to skos w lewo
  'ollie': [flick(180, 0), null], 'kickflip': [flick(180, -45), 'kick'], 'heelflip': [flick(180, 45), 'heel'],
  'varial kickflip': [flick(135, -45), 'varial'], 'hardflip': [flick(-135, -45), 'hard'], 'varial heelflip': [flick(-135, 45), 'vheel'], 'inward heelflip': [flick(135, 45), 'inward'],
  '360 flip': [[[0, 0, 0], [0.08, ...at(90)], ...arc(go, go + 0.11, 90, 170), [go + 0.17, ...at(-45)], [go + 0.24, ...at(-45)], [go + 0.32, 0, 0]], 'tre'],
  'laser flip': [[[0, 0, 0], [0.08, ...at(-90)], ...arc(go, go + 0.11, -90, -170), [go + 0.17, ...at(45)], [go + 0.24, ...at(45)], [go + 0.32, 0, 0]], 'laser'],
  'pop shove-it': [[[0, 0, 0], [0.08, ...at(180)], ...arc(go, go + 0.09, 180, 270), [go + 0.16, ...at(270)], [go + 0.24, 0, 0]], 'shove'],
  'FS pop shove-it': [[[0, 0, 0], [0.08, ...at(180)], ...arc(go, go + 0.09, 180, 90), [go + 0.16, ...at(90)], [go + 0.24, 0, 0]], 'fshove'],
  '360 shove-it': [[[0, 0, 0], [0.08, ...at(130)], ...arc(go, go + 0.13, 130, 270), [go + 0.2, ...at(270)], [go + 0.28, 0, 0]], 'shove360'],
};
for (const [name, [pts, id]] of Object.entries(GOOD)) { let hit = 0, n = 0; const miss = {}; for (const hz of [30, 60, 144, 240]) for (let k = 0; k < 25; k++) { const r = play(pts, { hz, noise: hz > 100 ? 0.05 : 0.08 }); n++; if (r.pop && r.trick && r.trick.id === id && !r.pop.nollie && r.out.filter((e) => e.type === 'pop').length === 1) hit++; else miss[r.trick?.id ?? (r.pop ? 'ollie' : 'nic')] = (miss[r.trick?.id ?? 'nic'] ?? 0) + 1; } ok(name, hit / n > 0.95, `${hit} z ${n} ${JSON.stringify(miss)}`); }

const mir = (pts, sx, sy) => pts.map(([t, x, y]) => [t, x * sx, y * sy]);
let r = play(mir(flick(180, 0), 1, -1)); ok('nollie', r.pop?.nollie && !r.trick.id);
r = play(mir(flick(180, -45), 1, -1)); ok('nollie kickflip', r.pop?.nollie && r.trick.id === 'kick');
r = play(flick(180, 45), { ctx: { mirror: -1 } }); ok('goofy i switch: strony odwrócone', r.trick?.id === 'kick', r.trick?.id);
// Niedbałe gesty: inny trik, słabsze wybicie albo nic.
r = play(flick(180, -45, { d: 0.17 })); const slow = r.pop?.k ?? 0; ok('wolne wybicie jest słabsze', slow < 0.85 && slow > 0.4, slow.toFixed(2));
r = play(flick(180, -45, { d: 0.6 })); ok('bardzo wolny ruch to tylko wyprostowanie', !r.pop && r.out.some((e) => e.type === 'cancel'));
r = play(flick(180, -12)); ok('za mały skos daje ollie zamiast kickflipa', r.trick && !r.trick.id);
r = play(flick(180, -66)); ok('za duży skos: kickflip słabej jakości', r.trick?.id === 'kick' && r.trick.q < 0.85, r.trick?.q.toFixed(2));
r = play(flick(-150, -45)); ok('stopa zsunięta w lewo zamienia kickflip w hardflip', r.trick?.id === 'hard', r.trick?.id);
r = play([[0, 0, 0], [0.08, ...at(180)], [0.7, ...at(180)], [0.9, 0, 0]]); ok('puszczona gałka nie wybija', !r.pop);
r = play([[0, 0, 0], [0.05, 0, -0.38], [1.2, 0, -0.38], [1.3, 0, 0]]); ok('lekko w dół: manual', r.modes.join() === 'manual' && !r.pop);
r = play([[0, 0, 0], [0.05, 0, 0.38], [1.2, 0, 0.38], [1.3, 0, 0]]); ok('lekko w górę: nose manual', r.modes.join() === 'nose' && !r.pop);
r = play(flick(180, 0)); ok('szybki przysiad nie włącza manuala', r.modes.length === 0, r.modes.join());
r = play([[0, 0, -0.38], [0.5, 0, -0.38], [0.56, 0, -1], [0.75, 0, -1], [0.81, 0, 1], [0.95, 0, 0]]); ok('z manuala do wybicia', r.modes.includes('manual') && r.pop);
r = play([[0, 0, 0], [0.4, 0, 0], [0.44, 0, 1], [0.6, 0, 1], [0.7, 0, 0]], { ctx: { flip: true } }); ok('łapanie deski pchnięciem gałki', r.out.filter((e) => e.type === 'catch').length === 1);
r = play(flick(180, -45), { ctx: { busy: true } }); ok('gałka przy chwycie nie robi trików', !r.pop);

// Losowe kręcenie gałką nie może dawać serii trików z niczego.
{ const f = new Feet(); let pops = 0, a = 0; for (let t = 0; t < 60; t += 1 / 60) { a += (rand() - 0.5) * 0.4; f.sample(t + 0.001, Math.sin(a) * 0.5, Math.cos(a) * 0.5); pops += f.take().filter((e) => e.type === 'pop').length; } ok('krążenie poniżej progu nie wybija', pops === 0, `${pops}`); }

// Strzałki i mysz przechodzą przez tę samą logikę.
function arrows(plan, hz = 60) { const s = new SoftStick(), f = new Feet(), out = [], modes = new Set(); for (let t = 0.001; t < 1.6; t += 1 / hz) { s.step(1 / hz, plan(t), f.crouch || f.mode); f.sample(t, s.x, s.y); if (f.mode) modes.add(f.mode); out.push(...f.take()); } return { pop: out.find((e) => e.type === 'pop'), trick: out.find((e) => e.type === 'trick'), modes }; }
for (const hz of [30, 60, 144]) {
  r = arrows((t) => (t < 0.6 ? { y: -1 } : t < 0.64 ? {} : t < 0.78 ? { y: 1 } : {}), hz); ok(`strzałki ${hz} Hz, ollie`, r.pop && !r.trick.id);
  r = arrows((t) => (t < 0.6 ? { y: -1 } : t < 0.63 ? {} : t < 0.65 ? { y: 1 } : t < 0.8 ? { y: 1, x: -1 } : {}), hz); ok(`strzałki ${hz} Hz, kickflip z klawiszami wciśniętymi 20 ms po sobie`, r.trick?.id === 'kick', r.trick?.id ?? 'ollie');
  r = arrows((t) => (t < 0.6 ? { y: -1, x: 1 } : t < 0.62 ? {} : t < 0.8 ? { y: 1, x: -1 } : {}), hz); ok(`strzałki ${hz} Hz, varial kickflip`, r.trick?.id === 'varial', r.trick?.id);
  r = arrows((t) => (t < 0.6 ? { x: 1 } : t < 0.68 ? { y: -1 } : t < 0.85 ? { y: 1, x: -1 } : {}), hz); ok(`strzałki ${hz} Hz, 360 flip`, r.trick?.id === 'tre', r.trick?.id);
  r = arrows((t) => (t < 0.6 ? { y: -1 } : t < 0.8 ? { x: -1 } : {}), hz); ok(`strzałki ${hz} Hz, shove-it`, r.trick?.id === 'shove', r.trick?.id);
}
r = arrows((t) => (t < 1 ? { y: -1, soft: true } : {})); ok('strzałka z Shiftem: manual', r.modes.has('manual') && !r.pop);
function mouse(moves, hz = 60) { const s = new SoftStick(), f = new Feet(), out = [], modes = new Set(); for (let t = 0.001; t < 1.6; t += 1 / hz) { for (const [a, b, dx, dy] of moves) if (t >= a && t < b) s.mouse((dx * (1 / hz)) / (b - a), (dy * (1 / hz)) / (b - a)); s.step(1 / hz, null, f.crouch || f.mode); f.sample(t, s.x, s.y); if (f.mode) modes.add(f.mode); out.push(...f.take()); } return { pop: out.find((e) => e.type === 'pop'), trick: out.find((e) => e.type === 'trick'), modes }; }
r = mouse([[0.1, 0.18, 0, 220], [0.7, 0.78, 0, -420]]); ok('mysz: ollie', r.pop && !r.trick.id);
r = mouse([[0.1, 0.18, 0, 220], [0.7, 0.78, -190, -330]]); ok('mysz: kickflip', r.trick?.id === 'kick', r.trick?.id);
r = mouse([[0.1, 0.18, 0, 220], [0.7, 0.78, 190, -330]]); ok('mysz: heelflip', r.trick?.id === 'heel', r.trick?.id);
r = mouse([[0.1, 0.2, 0, 60]]); ok('mysz: lekkie przesunięcie to manual', r.modes.has('manual') && !r.pop);

// ---------- cała droga: podstawiony pad (navigator.getGamepads) → wejście → fizyka ----------
const DT = 1 / 60;
function fakePad(id = 'Xbox Wireless Controller (STANDARD GAMEPAD Vendor: 045e Product: 0b13)') { const g = { index: 0, id, connected: true, mapping: 'standard', axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ value: 0, pressed: false })), shakes: 0 }; g.vibrationActuator = { playEffect: () => { g.shakes++; return Promise.resolve(); } }; return g; }
// plan(s, t, g) ustawia pad; rs([x, y]) z y w górę
function ride({ level = 'normalny', goofy = false, v = 5.5, props = [], x = 0, z = 0, dir = 0, time = 3, plan, id, on = false, chce = null }) {
  const w = new CollisionWorld({ minX: -500, maxX: 500, minZ: -500, maxZ: 500 }), ev = []; props.forEach((p) => w.add(propSolid(p)));
  const s = new Skater(w, props.flatMap(propEdges), (type, d) => ev.push({ type, ...d })), g = fakePad(id), pad = new Pad(() => [g]), inp = new SkateInput(); s.goofy = goofy; s.chce = chce; s.place(x, z, dir); s.v = v; s.help = LEVELS[level]; const none = new Set();
  for (let t = 0; t < time; t += DT) { g.axes.fill(0); g.buttons.forEach((b) => { b.value = 0; }); plan(s, t, { rs: ([a, b]) => { g.axes[2] = a; g.axes[3] = -b; }, ls: (a, b) => { g.axes[0] = a; g.axes[1] = -b; }, down: (...i) => i.forEach((q) => { g.buttons[q].value = 1; }) }); s.update(inp.frame(DT, { keys: none, mouse: [0, 0], pad: pad.poll(), s }), DT); if (!on && ev.some((e) => (e.type === 'land' && e.points) || e.type === 'bail') && s.state !== 'air') break; }
  return { s, ev, land: ev.find((e) => e.type === 'land' && e.points), bail: ev.find((e) => e.type === 'bail') };
}
const lin = (P, t) => { if (t <= P[0][0]) return [0, 0]; const i = P.findIndex((p) => p[0] >= t); if (i < 0) return [0, 0]; const a = P[i - 1], b = P[i], k = (t - a[0]) / (b[0] - a[0]); return [a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k]; };
// Gest z rysunku pomocy: przysiad przez `hold`, potem ruch po ścieżce w tempie ręki i powrót na środek.
function gesture(name, { hold = 0.55, speed = 24, m = 1, t0 = 0.05 } = {}) { const q = shapePoints(name, m), P = [[t0, 0, 0], [t0 + 0.08, ...q[0]], [t0 + hold, ...q[0]]]; let t = t0 + hold; for (let i = 1; i < q.length; i++) { t += Math.hypot(q[i][0] - q[i - 1][0], q[i][1] - q[i - 1][1]) / speed; P.push([t, ...q[i]]); } P.push([t + 0.06, ...q.at(-1)], [t + 0.14, 0, 0]); return (time) => lin(P, time); }
const say = (q) => (q.land ? `${q.land.names.join(' + ')}, ${q.land.points} pkt` : q.bail ? `gleba, ${q.bail.reason}` : 'nic');
for (const name of Object.keys(SHAPES)) { const f = gesture(name), q = ride({ plan: (s, t, p) => p.rs(f(t)) }), id = name === 'nollie' || name === 'ollie' ? name : name; ok(`pad, rysunek „${name}”`, q.land?.ids.includes(id), say(q)); }
{ const f = gesture('kick', { m: -1 }), q = ride({ goofy: true, plan: (s, t, p) => p.rs(f(t)) }); ok('goofy: kickflip w drugą stronę', q.land?.ids.includes('kick') && !/Switch/.test(q.land.names[0]), say(q)); }
{ const f = gesture('kick', { hold: 0.12, speed: 11 }), q = ride({ level: 'normalny', plan: (s, t, p) => p.rs(f(t)) }); const g = gesture('tre', { hold: 0.085, speed: 40 }), r2 = ride({ plan: (s, t, p) => p.rs(g(t)) }); ok('360 flip z byle jakiego wybicia kończy się glebą', !!r2.bail, `${say(r2)}; krótki kickflip: ${say(q)}`); const e = ride({ level: 'latwy', plan: (s, t, p) => p.rs(g(t)) }); ok('ten sam gest na łatwym wychodzi', e.land?.ids.includes('tre'), say(e)); }
{ const f = gesture('kick'), a = ride({ level: 'hardcore', plan: (s, t, p) => p.rs(f(t)) }); ok('hardcore: bez łapania gleba', !!a.bail, say(a)); const b = ride({ level: 'hardcore', plan: (s, t, p) => p.rs(s.flip && s.flip.ang > 5.7 ? [0, 1] : s.state === 'air' && s.airT > 0.2 ? [0, 0] : f(t)) }); ok('hardcore: złapany kickflip wychodzi', b.land?.ids.includes('kick'), say(b)); }
{ const h = (level) => { const f = gesture('ollie'), q = ride({ level, plan: (s, t, p) => p.rs(f(t)) }); return q.s.peak; }, a = h('latwy'), b = h('normalny'), c = h('hardcore'); ok('hardcore wybija niżej', a >= b && b > c * 1.2, `${a.toFixed(2)} / ${b.toFixed(2)} / ${c.toFixed(2)} m`); }
{ const f = gesture('ollie'), sp = (side, goal) => ride({ plan: (s, t, p) => { p.rs(f(t)); p.ls((s.state === 'roll' && t > 0.2) || (s.state === 'air' && Math.abs(s.body) + Math.abs(s.spin) / 5.5 < goal) ? side : 0, 0); } }); let q = sp(-1, Math.PI); ok('lewa gałka w lewo: frontside 180', q.land?.ids.includes('fs180'), say(q)); q = sp(1, Math.PI / 2 - 0.05); ok('obrót 90° → gleba', !!q.bail, say(q)); }
{ const f = gesture('ollie'), grab = (btn, rs, stop = -1.8) => ride({ plan: (s, t, p) => { if (s.state === 'air' && s.vy > stop) { p.down(...btn); p.rs(rs); } else p.rs(s.state === 'air' ? [0, 0] : f(t)); } }); let q = grab([B.RT], [0, 0]); ok('prawy spust: Indy', /Indy/.test(q.land?.names[0]), say(q)); q = grab([B.LT], [0, 1]); ok('lewy spust i gałka w górę: Nose', /Nose/.test(q.land?.names[0]), say(q)); q = grab([B.LT, B.RT], [0, 0]); ok('oba spusty: Double', /Double/.test(q.land?.names[0]), say(q)); q = grab([B.RT], [0, 0], -99); ok('chwyt trzymany do ziemi → gleba', !!q.bail, say(q)); }
{ const m = (fix) => ride({ time: 5, plan: (s, t, p) => { if (t > 2.6) return; const e = s.man ? s.man.bal + s.man.balV * 0.3 : 0; p.rs(t < 0.1 ? [0, 0] : [0, fix ? -0.42 - Math.max(-0.18, Math.min(0.16, e * 0.9)) : -0.6]); } }); let q = m(true); ok('manual 2,5 s na lekkim wychyleniu', q.land?.ids.includes('manual') && q.land.best.man > 6, say(q)); q = m(false); ok('manual za mocno na ogon → gleba albo krótki', !!q.bail || q.land?.best.man < 6, say(q)); }
{ const f = gesture('ollie'); let q = ride({ time: 3, on: true, plan: (s, t, p) => { if (s.state === 'air' || !s.airT) p.rs(s.state === 'air' && s.airT > 0.2 ? [0, 0] : f(t)); if (s.state === 'roll' && s.tail && s.landT > 0.05) p.ls(0.8, -0.7); } }); ok('lewa gałka w dół i na bok po lądowaniu: revert', q.ev.some((e) => e.type === 'revert' && e.linked), q.ev.map((e) => e.type).join(' ')); }
{ const q = ride({ v: 0, time: 4, plan: (s, t, p) => p.down(B.A) }); ok('odepchnięcia rozpędzają', q.s.v > 4.5 && q.ev.filter((e) => e.type === 'push').length > 3, `${q.s.v.toFixed(1)} m/s po 4 s`); const b = ride({ v: 6, time: 1.2, plan: (s, t, p) => p.down(B.B) }); ok('hamulec', b.s.v < 0.5, `${b.s.v.toFixed(1)} m/s`); }
// Najazd na murek i poręcz bez osobnego przycisku ślizgu.
function rail(type, { spin = 0, soft = 0, keep = true, level, flip = 'ollie', off = 0 } = {}) {
  const h = 0.42, p0 = { type, x: 0, z: 0, a: Math.PI / 2, len: 8, w: type === PROP.RAIL ? 0.06 : 0.7, h: type === PROP.RAIL ? 0.4 : h }, skew = 0.16, z0 = 9, x0 = -p0.w / 2 - off - (spin ? 0.28 : 0) - Math.tan(skew) * (z0 - 4 + 0.95), f = gesture(flip, { hold: 0.62, t0: 0 });
  return ride({ level, props: [p0], x: x0, z: z0, dir: -skew, time: 6, plan: (s, t, p) => { if (s.state === 'grind') { const q = s.bal + s.balV * 0.35; p.ls(keep ? (q > 0.02 ? -1 : q < -0.02 ? 1 : 0) : 0, 0); return; } if (s.exitSlide) return; p.rs(s.state === 'air' && s.airT > 0.16 ? [0, soft * 0.42] : f(t)); if (spin && ((s.state === 'roll' && t > 0.2) || (s.state === 'air' && Math.abs(s.body) + Math.abs(s.spin) / 6 < Math.PI / 2))) p.ls(spin, 0); } });
}
for (const [n, id, o] of [['50-50 na murku', '5050', {}], ['5-0', '50', { soft: -1 }], ['nosegrind', 'nosegrind', { soft: 1 }], ['boardslide', 'boardslide', { spin: 1 }], ['tailslide', 'tailslide', { spin: 1, soft: -1 }], ['noseslide', 'noseslide', { spin: 1, soft: 1 }]]) { const q = rail(PROP.LEDGE, o); ok(`bez przycisku: ${n}`, q.land?.ids.includes(id), say(q)); }
{ const q = rail(PROP.RAIL, {}); ok('bez przycisku: poręcz', q.land?.ids.includes('5050'), say(q)); const b = rail(PROP.RAIL, { keep: false, level: 'hardcore' }); ok('hardcore bez balansowania → gleba', !!b.bail, say(b)); const e = rail(PROP.RAIL, { keep: false, level: 'latwy' }); ok('łatwy bez balansowania przejeżdża', !e.bail, say(e)); const far = rail(PROP.LEDGE, { off: 0.75, level: 'hardcore' }), near = rail(PROP.LEDGE, { off: 0.75, level: 'latwy' }); ok('łatwy przyciąga do krawędzi z dalsza niż hardcore', near.ev.some((q2) => q2.type === 'grind') && !far.ev.some((q2) => q2.type === 'grind'), `${say(near)} / ${say(far)}`); }

// ---------- niedokładny człowiek na padzie: opóźnienia, różne wychylenia, obrót 50–90° ----------
// style: 'nowy' = kciuk wraca na środek i wychyla gałkę od nowa, 'zostaje' = po wybiciu gałka zostaje w górze (tylko nos)
export function human(type, want, k, { level = 'normalny', turn = true, style = 'nowy', aim = [-0.25, 0.25], way = 0, o1 = {}, flip = 'ollie', goofy = false, chce = null, lap = 0 } = {}) { // lap: ręczne łapanie na Hardcore pchnięciem gałki w górę (1) albo w dół (−1), z błędem do 70 ms
  let q = (k + 1) * 7919 + (want === 'nose' ? 31 : want === 'tail' ? 77 : 5); const rnd = (a = 0, b = 1) => { q = (q * 48271) % 2147483647; return a + (b - a) * (q / 2147483647); }; rnd(); rnd();
  const p0 = { type, x: 0, z: 0, a: Math.PI / 2, len: 12, w: type === PROP.RAIL ? 0.06 : 0.7, h: type === PROP.RAIL ? 0.4 : 0.42 }, skew = rnd(0.12, 0.35), hold = rnd(0.45, 0.7), speed = rnd(12, 26), off = rnd(...aim), v = rnd(4.5, 6.5), f = gesture(flip, { hold, speed, t0: 0, m: goofy ? -1 : 1 });
  const wait = rnd(0.08, 0.25), push = rnd(0.4, 1), slant = rnd(-0.25, 0.25), late = rnd(-0.12, 0.1), side = (rnd() < 0.5 ? -1 : 1) * (way ? 0 : 1) + way, lx = rnd(0.7, 1), goal = (rnd(50, 90) * Math.PI) / 180, react = rnd(0.03, 0.09), keep = rnd(0.25, 0.8), z0 = 11, land = hold + 0.7, x0 = -p0.w / 2 - off - Math.tan(skew) * v * land; const spozn = lap ? rnd(-0.07, 0.07) : 0; let turned = 0, done = 0;
  return ride({ level, v, goofy, chce, props: o1.free ? [] : [p0], x: x0, z: Math.min(z0, 3 + v * land), dir: -skew, time: 6, plan: (s, t, p) => {
    if (s.state === 'grind') { const e = s.bal + s.balV * 0.35; p.ls(e > 0.02 ? -1 : e < -0.02 ? 1 : 0, 0); if (want && s.grind.time < keep) p.rs([slant * push, (want === 'nose' ? 1 : -1) * push]); return; } if (s.exitSlide) return;
    if (o1.free && s.state === 'air' && s.vy < 0 && s.y >= p0.h) o1.land = s.x;
    const air = s.state === 'air', dir = want === 'nose' ? 1 : -1; p.rs(lap && air && s.airT > 0.05 ? (s.flip && s.flip.ang / FLIPS[s.flip.type].period > 1 + spozn / FLIPS[s.flip.type].time ? [slant * push, lap * 0.95] : [0, 0]) : !air || (!want && style === 'nowy') ? f(t) : style === 'zostaje' ? (s.airT > 0.02 ? [0, 0.95] : f(t)) : s.airT < 0.05 ? f(t) : s.airT < wait + 0.05 ? [0, 0] : [slant * push, dir * push]);
    if (!turn) return; if (air && Math.abs(s.body) > goal && !done) done = t; if (!air ? t > hold + late : !done || t < done + react) p.ls(side * lx, 0);
  } });
}
{ const N = 60, run = (type, want, o) => { let n = 0; const got = {}; for (let k = 0; k < N; k++) { const r = human(type, want, k, o), g = r.ev.find((e) => e.type === 'grind'), id = r.ev.filter((e) => e.type === 'grind').map((e) => e.name.replace(/^(Front|Back)side /, '')).join('>') || (r.bail ? 'gleba' : 'obok'); got[id] = (got[id] ?? 0) + 1; if (g && r.land?.ids.includes(o.id)) n++; } return [n / N, JSON.stringify(got)]; };
  for (const [nm, type] of [['murek', PROP.LEDGE], ['poręcz', PROP.RAIL]]) for (const level of ['latwy', 'normalny']) {
    for (const [id, want, style] of [['noseslide', 'nose', 'nowy'], ['tailslide', 'tail', 'nowy']]) { const [r, g] = run(type, want, { id, level, style }); ok(`człowiek, ${nm}, ${level}: ${id} (${style})`, r >= 0.7, `${(r * 100).toFixed(0)}% ${g}`); }
    { const [r, g] = run(type, null, { id: '5050', level, turn: false }); ok(`człowiek, ${nm}, ${level}: zwykłe ollie to 50-50`, r >= 0.7 && !/nose|tail|5-0/.test(g), `${(r * 100).toFixed(0)}% ${g}`); }
  } }

// Zadanie „noseslide” albo „tailslide” (Skater.chce): po flipie i po samym ollie wystarcza obrót w dobrą stronę, regular i goofy, z gałką puszczoną albo zostawioną w górze.
for (const goofy of [false, true]) for (const flip of ['ollie', 'kick']) for (const [id, way] of [['noseslide', 1], ['tailslide', -1], ['boardslide', 1], ['lipslide', -1]]) for (const [style, o] of [['nowy', {}], ['zostaje', {}], ['Hardcore, łapie w górę', { level: 'hardcore', lap: 1 }], ['Hardcore, łapie w dół', { level: 'hardcore', lap: -1 }]]) {
  if (o.lap && flip === 'ollie') continue; const N = 60, got = {}; let n = 0; for (let k = 0; k < N; k++) { const r = human(PROP.LEDGE, null, k, { flip, goofy, way, style, chce: id, ...o }), w = r.ev.filter((e) => e.type === 'grind').map((e) => e.name.replace(/^(Front|Back)side /, '')).join('>') || 'bez ślizgu'; got[w] = (got[w] ?? 0) + 1; n += w === id; }
  const zly = Object.entries(got).filter(([w]) => w !== id && w !== 'bez ślizgu').reduce((q, [, c]) => q + c, 0); ok(`zadanie ${id}, ${flip}, ${goofy ? 'goofy' : 'regular'}, gałka: ${style}`, n / N >= 0.55 && zly / N <= 0.05, JSON.stringify(got)); }

// Bez prawej gałki (co druga próba: zostaje w górze po ollie): rodzaj ślizgu wynika z miejsca, w którym kończy się lot, i ze strony obrotu. Wzorzec to ten sam skok w pustym miejscu, bez krawędzi i bez dociągania.
{ const AX = 0.205, all = {}, kinds = {}; let good = 0, n = 0, other = 0, tries = 0; const wrong = {};
  for (const [nm, type, w, h] of [['murek', PROP.LEDGE, 0.7, 0.42], ['poręcz', PROP.RAIL, 0.06, 0.4]]) for (const level of ['latwy', 'normalny']) for (const way of [1, -1]) for (let k = 0; k < 90; k++) {
    const o1 = { free: true }, set = { level, way, style: k % 2 ? 'zostaje' : 'nowy', aim: [-0.5, 0.35] }; human(type, null, k, { ...set, o1 }); const r = human(type, null, k, set), g = r.ev.find((e) => e.type === 'grind'); tries++; if (!g || o1.land === undefined) { other++; continue; } const id = g.name.replace(/^(Front|Back)side /, ''); kinds[id] = (kinds[id] ?? 0) + 1; (all[nm + ' ' + (way > 0 ? 'w prawo' : 'w lewo')] ??= {})[id] = (all[nm + ' ' + (way > 0 ? 'w prawo' : 'w lewo')][id] ?? 0) + 1; if (!/slide/.test(id)) { other++; continue; }
    const short = -w / 2 - o1.land; if (Math.abs(short - AX) < 0.02) continue; // na samej granicy każdy wynik jest dobry
    const end = short > AX, want = way > 0 ? (end ? 'noseslide' : 'boardslide') : end ? 'tailslide' : 'lipslide'; n++; if (id === want) good++; else { const q = `${want} → ${id}`; wrong[q] = (wrong[q] ?? 0) + 1; }
  }
  const sum = Object.values(kinds).reduce((a, b) => a + b, 0); ok('sam tor lotu: ślizg zgodny z geometrią deski', good / n >= 0.95, `${((good / n) * 100).toFixed(1)}% z ${n}, ${JSON.stringify(wrong)}`);
  ok('sam tor lotu: wychodzą wszystkie cztery ślizgi w poprzek', ['boardslide', 'lipslide', 'noseslide', 'tailslide'].every((q) => kinds[q] / sum > 0.05), `${Object.entries(kinds).map(([q, c]) => `${q} ${((c / sum) * 100).toFixed(0)}%`).join(', ')}; bez ślizgu w poprzek ${other} z ${tries}; ${JSON.stringify(all)}`); }

// ---------- pad jako urządzenie ----------
{ let list = [], log = []; const pad = new Pad(() => list); pad.onChange = (w, k) => log.push(w + (k ? ':' + k : '')); ok('bez pada', pad.poll() === null); const a = fakePad('DualSense Wireless Controller (STANDARD GAMEPAD Vendor: 054c Product: 0ce6)'); a.buttons[0].value = 1; list = [null, a]; let p = pad.poll(); ok('podłączenie w trakcie gry, trzymany przycisk nie liczy się jako naciśnięty', p && !p.hit(0) && p.on(0) && log.join() === 'podłączony:ps', log.join()); a.buttons[0].value = 0; pad.poll(); a.buttons[0].value = 1; p = pad.poll(); ok('naciśnięcie zgłoszone raz', p.hit(0) && !pad.poll().hit(0)); list = [null, null]; ok('odłączenie', pad.poll() === null && pad.poll() === null && log.join() === 'podłączony:ps,odłączony', log.join()); list = [{ ...fakePad('Dziwny pad'), mapping: '' }]; pad.poll(); pad.poll(); ok('pad bez standardowego układu: jeden komunikat', log.filter((q) => q.startsWith('nieznany')).length === 1); }
{ const z = deadZone(0.1, 0.1), e = deadZone(0.7, 0.7); ok('martwa strefa', z[0] === 0 && Math.hypot(...e) > 0.99 && Math.hypot(...deadZone(0.2, 0)) < 0.1 && deadZone(NaN, 0)[0] === 0); ok('rozpoznanie pada', kindOf('Wireless Controller (STANDARD GAMEPAD Vendor: 054c)') === 'ps' && kindOf('Xbox Wireless Controller') === 'xbox' && kindOf('Pro Controller (Vendor: 057e)') === 'nintendo' && kindOf('') === 'xbox'); }
{ const g = fakePad(), pad = new Pad(() => [g]); pad.poll(); pad.rumble(1, 1, 50); pad.rumbleOn = false; pad.rumble(1, 1, 50); delete g.vibrationActuator; pad.rumbleOn = true; pad.rumble(1, 1, 50); ok('wibracje: działają, dają się wyłączyć i nie wymagają silnika', g.shakes === 1); }

// ---------- klawiatura: sterowanie proste i gesty na strzałkach ----------
function keys(scheme, plan, { time = 3, help } = {}) { const w = new CollisionWorld({ minX: -500, maxX: 500, minZ: -500, maxZ: 500 }), ev = [], s = new Skater(w, [], (type, d) => ev.push({ type, ...d })), inp = new SkateInput(), held = new Set(); inp.scheme = scheme; s.place(0, 0, 0); s.v = 5.5; s.help = help ?? (scheme === 'proste' ? SIMPLE : LEVELS.normalny); for (let t = 0; t < time; t += DT) { const want = new Set(plan(s, t)); for (const c of want) if (!held.has(c)) { held.add(c); inp.key(c); } for (const c of [...held]) if (!want.has(c)) held.delete(c); s.update(inp.frame(DT, { keys: held, mouse: [0, 0], pad: null, s }), DT); if (ev.some((e) => (e.type === 'land' && e.points) || e.type === 'bail') && s.state !== 'air') break; } return { s, ev, land: ev.find((e) => e.type === 'land' && e.points), bail: ev.find((e) => e.type === 'bail') }; }
r = keys('proste', (s, t) => [...(t < 0.55 ? ['Space'] : []), ...(s.state === 'air' && ((!s.flip && !s.flips.length && s.airT > 0.05) || (s.flip && s.flip.ang > 6.1)) ? ['KeyJ'] : [])]); ok('proste: spacja, J, J', r.land?.ids.includes('kick'), say(r));
r = keys('gesty', (s, t) => (t < 0.6 ? ['ArrowDown'] : t < 0.63 ? [] : t < 0.76 ? ['ArrowUp', 'ArrowLeft'] : [])); ok('strzałki: kickflip', r.land?.ids.includes('kick'), say(r));
for (const late of [0.02, 0.045]) { const q = keys('gesty', (s, t) => (t < 0.6 ? ['ArrowDown'] : t < 0.62 ? [] : t < 0.62 + late ? ['ArrowUp'] : t < 0.78 ? ['ArrowUp', 'ArrowLeft'] : [])); ok(`strzałki: skos wciśnięty ${late * 1000} ms po górze`, q.land?.ids.includes('kick'), say(q)); }
r = keys('gesty', (s, t) => (t < 2.4 ? ['ShiftLeft', 'ArrowDown', ...(s.man && s.man.bal + s.man.balV * 0.3 < -0.04 ? ['KeyW'] : s.man && s.man.bal + s.man.balV * 0.3 > 0.04 ? ['KeyS'] : [])] : []), { time: 4 }); ok('strzałki: manual z Shiftem i balansem W S', r.land?.best.man > 6, say(r));

// ---------- teksty ----------
{ const all = [labels('pad', 'gesty', 'ps'), labels('klawiatura', 'gesty'), labels('klawiatura', 'proste')], miss = []; for (const L of all) { for (const [id] of GOALS) if (!howto(id, L)) miss.push(id); for (const l of LESSONS) { const q = l.text ? l.text(L) : howto(l.goal, L); if (!q || /undefined/.test(q)) miss.push(l.id); } for (const [id] of GOALS) if (/undefined/.test(howto(id, L))) miss.push(`${id}?`); } ok('każdy trik i lekcja mają opis dla każdego sterowania', !miss.length, miss.join()); const bare = Object.keys(FLIPS).filter((k) => !SHAPES[k]); ok('każdy flip ma gest', !bare.length, bare.join()); }
console.log(`progi: przysiad ${GEST.full}, najwolniejsze wybicie ${GEST.slow} s, flip od ${GEST.straight}° do ${GEST.wide}°`);
process.exit(failed ? 1 : 0);
