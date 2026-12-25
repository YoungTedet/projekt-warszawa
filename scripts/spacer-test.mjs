// Spacer: ile różnych rozmów słychać w 10 minut na czterech trasach i po odświeżeniu strony. Prawdziwe grupy z miasta, obsada scen, Lektor i Voices; dźwięk na atrapie z prawdziwą długością plików. Bez przechodniów i kolizji.
// node scripts/spacer-test.mjs [trasa] [--src katalog-innej-wersji] [--glosy katalog]; bez trasy uruchamia wszystkie naraz.
import fs from 'node:fs'; import path from 'node:path'; import { spawn } from 'node:child_process'; import { fileURLToPath, pathToFileURL } from 'node:url';
const HERE = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), arg = (n, d) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : d; }, ROOT = path.resolve(arg('--src', HERE)), VOICE = path.resolve(arg('--glosy', path.join(HERE, 'glosy')));
// Punkty trasy: [x, z, poziom]; gracz chodzi w kółko.
const ROUTES = {
  marszalkowska: [[330, 112], [345, 60], [330, -20], [318, -120], [305, -230], [299, -296], [312, -180], [326, -60], [338, 40]],
  patelnia: [[446, 158], [428, 200], [470, 209], [436, 228], [400, 200], [324, 165, -4], [335, 180, -4], [326, 160, -4], [345, 150, -4]],
  stanie: [], // 10 grupek z różnych części miasta: 3 minuty, odświeżenie, znowu 3 minuty
  pasaz: [[395, 60], [405, 0], [410, -60], [418, -120], [425, -180], [412, -90], [402, -20], [390, 90]],
  defilad: [[221, 60], [150, 40], [102, -26], [66, 110], [40, 74], [-60, 60], [-113, 52], [-60, -40], [-70, -189], [40, -120], [131, -240], [180, -80]],
};
const MIN = 10, PACE = 1.9, DT = 0.1, STAY = 0.6, name = process.argv[2] in ROUTES ? process.argv[2] : null;
if (!name) {
  const out = await Promise.all(Object.keys(ROUTES).map((k) => new Promise((done) => { let s = ''; const p = spawn(process.execPath, [fileURLToPath(import.meta.url), k, ...process.argv.slice(2)], { stdio: ['ignore', 'pipe', 'inherit'] }); p.stdout.on('data', (d) => { s += d; }); p.on('close', (c) => { console.log(s.trimEnd()); done(c); }); })));
  process.exit(out.some(Boolean) ? 1 : 0);
}
const I = (p) => import(pathToFileURL(path.join(ROOT, 'src', p)).href), seeded = (s) => () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const [{ CollisionWorld }, { applyLandmarks }, { Traffic }, { planScenes }, { person }, { Grupy }, { Aktorzy }, { Voices }, { LINES }] = await Promise.all(['player/collision.js', 'landmarks/registry.js', 'traffic/traffic.js', 'people/scenes.js', 'people/wardrobe.js', 'audio/grupy.js', 'audio/aktorzy.js', 'audio/voices.js', 'audio/glosy.js'].map(I));
const long = new Map(fs.readdirSync(VOICE).filter((f) => f.endsWith('.mp3') && LINES.has(f.slice(0, -4))).map((f) => [f.slice(0, -4), fs.statSync(path.join(VOICE, f)).size / 8000])); // 64 kb/s
const city = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data/city.json'))); applyLandmarks(city); const world = CollisionWorld.fromCity(city), T = new Traffic(city, { blocked: () => false, wall: () => false }), plan = planScenes(city, world, T.walkers.board.stops).spots;
const shelf = {}, store = { getItem: (k) => shelf[k] ?? null, setItem: (k, v) => { shelf[k] = v; } }; let clock = 1.8e9; // wspólna pamięć przeglądarki, zegar w sekundach
Object.defineProperty(globalThis, 'localStorage', { value: store, configurable: true }); Date.now = () => clock * 1000;
async function walk(seed, stand = null) {
  const rand = seeded(seed), param = () => ({ value: 0, setTargetAtTime(v) { this.value = v; } }), node = () => ({ gain: param(), pan: param(), frequency: param(), connect: (to) => to, disconnect() {}, start() {}, stop() {} });
  const ctx = { currentTime: 0, decodeAudioData: async (d) => ({ duration: d.sec }), createBufferSource: node, createGain: node, createStereoPanner: node, createBiquadFilter: node }, sound = { ctx, mixer: { bus: { glosy: node() }, room: node() } };
  const V = new Voices(sound, new Map([...long.keys()].map((id) => [id, id])), { rand, get: async (id) => ({ sec: long.get(id) }) }), L = V.lektor, actors = new Set();
  const cam = { x: 0, y: 1.7, z: 0, fx: 0, fz: -1, k: 1, ready: true }, pool = { cam, actors, hooks: [], add: (a) => { actors.add(a); return a; }, dress: (a, who) => { a.who = who; } }, S = new Aktorzy({ userData: { people: pool }, add() {} }, L, { seen: (x, z) => { const dx = x - cam.x, dz = z - cam.z, d = Math.hypot(dx, dz), u = dx * cam.fx + dz * cam.fz; return d < 45 || (Math.abs(dz * cam.fx - dx * cam.fz) <= Math.max(0, u) * 1.4 + 25 && !world.hidden(cam.x, cam.z, x, z, cam.y + 1.5)); }, post() {}, seats: null });
  const spots = plan.map((s) => ({ ...s, opt: s.opt && { ...s.opt } })), idle = { spots, people: [], refresh() { for (const a of all) if (!a.spot) { a.spot = a.home; a.live = true; a.who = person(a.home.seed, a.home.opt); } } }, G = new Grupy(idle, (r) => !!L.files(r), rand, (r) => L.ago(r.id) < 1e8); G.hidden = (p) => S.hidden?.(p) ?? false;
  const all = spots.map((s) => ({ live: true, home: s, spot: s, x: s.x, y: s.y, z: s.z, ang: s.ang, clip: s.clip, talk: null, dodge: null, who: person(s.seed, s.opt) })), R = stand ? [stand] : ROUTES[name], me = { x: R[0][0], y: R[0][2] ?? 0, z: R[0][1] }; let to = 1, stop = null, had = null, turn = 0;
  let loudAt = stand ? -1 : 0; const heard = [], open = new Map(), quiet = { since: 0, most: 0, gaps: [] };
  for (let t = 0; t < (stand ? 180 : MIN * 60); t += DT) {
    clock += DT; ctx.currentTime += DT; if ((turn = (turn + 1) % 10) === 1) idle.people = all.filter((a) => Math.hypot(a.x - me.x, a.z - me.z) < 45);
    // Gracz idzie; przy części rozmów przystaje i słucha do końca, resztę mija.
    const now = L.live.find((q) => q.scene && q.v && !q.v.done && Math.hypot(q.cast[0].x - me.x, q.cast[0].z - me.z) < 9); if (now && now !== had) { had = now; stop = rand() < STAY ? now : null; } if (stop?.v.done) stop = null;
    if (!stop && !stand) { const g = R[to], dx = g[0] - me.x, dz = g[1] - me.z, d = Math.hypot(dx, dz); if (d < 1) { me.y = g[2] ?? 0; to = (to + 1) % R.length; } else { me.x += (dx / d) * PACE * DT; me.z += (dz / d) * PACE * DT; cam.fx = dx / d; cam.fz = dz / d; } } Object.assign(cam, { x: me.x, y: me.y + 1.7, z: me.z });
    V.update(DT, { me, yaw: 0, metro: null, dworzec: null, actors: [...idle.people, ...actors], stages: S.update(DT, me, false), groups: G.update(DT, me), night: false }); for (let i = 0; i < 6; i++) await null;
    let loud = false; for (const q of L.live) if (q.scene && q.v?.loud && !q.v.done && q.v.parts.at(-1)?.level > 0.03) { loud = true; let h = open.get(q.key); if (!h || t - h.end > 60) { h = { id: q.key, t, end: t, sec: 0 }; open.set(q.key, h); heard.push(h); } h.end = t; h.sec += DT; }
    if (loud) { if (t - quiet.since > 45) quiet.gaps.push([t - quiet.since, quiet.x, quiet.z, me.x, me.z].map(Math.round)); quiet.since = t; quiet.x = me.x; quiet.z = me.z; loudAt = t; } else quiet.most = Math.max(quiet.most, t - quiet.since);
  }
  if (loudAt < 0) quiet.most = 180;
  return { heard: heard.filter((h) => h.sec > 4), quiet: quiet.most, gaps: quiet.gaps };
}
const show = (n, r, old) => { const ids = r.heard.map((h) => h.id), set = new Set(ids), again = ids.length - set.size, known = old ? [...set].filter((i) => old.has(i)).length : 0; console.log(`${name} ${n}: ${set.size} różnych, powtórek ${again}${old ? `, znanych z pierwszego spaceru ${known}` : ''}, najdłuższa cisza ${r.quiet.toFixed(0)} s | ${ids.join(' ')}${r.gaps.length ? ` | cisza ponad 45 s: ${r.gaps.map(([s, a, b, c, d]) => `${s} s od ${a}, ${b} do ${c}, ${d}`).join('; ')}` : ''}`); return { set, again, known }; };
if (name === 'stanie') {
  const { groupsOf } = await I('audio/grupy.js'), list = groupsOf(plan).filter((g) => g.y > -1), at = [[249, 76], [446, 160], [340, 60], [320, -120], [66, 110], [-60, -190], [-150, 320], [410, -60], [430, 390], [110, 290]], got = []; let bad = 0, most = 0, rep = 0;
  for (const [x, z] of at) {
    const g = list.filter((q) => !got.includes(q)).sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z))[0]; got.push(g); for (const k in shelf) delete shelf[k]; const me = [g.x + 2.5, g.z + 1.5, g.y], a = await walk(7, me); clock += 60; const b = await walk(8, me), ia = a.heard.map((h) => h.id), ib = b.heard.map((h) => h.id), q = Math.max(a.quiet, b.quiet), twice = [ia, ib].some((l) => l.some((id, i) => i && l[i - 1] === id)); most = Math.max(most, q); rep += ib.filter((id) => ia.includes(id)).length; if (!ia.length || !ib.length || q > 90 || twice) bad++;
    console.log(`stanie ${g.x.toFixed(0)}, ${g.z.toFixed(0)} (${g.spots.length} os.): ${ia.join(' ') || 'cisza'} | po odświeżeniu ${ib.join(' ') || 'cisza'} | najdłuższa cisza ${q.toFixed(0)} s`);
  }
  console.log(`stanie: najdłuższa cisza ${most.toFixed(0)} s, znanych po odświeżeniu ${rep}${bad ? `, BŁĄD w ${bad} miejscach` : ''}`); process.exit(bad ? 1 : 0);
}
const p = show('spacer 1', await walk(7)); clock += 3600; show('po odświeżeniu', await walk(8), p.set); const bad = p.set.size < 3; if (bad) console.log(`BŁĄD ${name}: za mało rozmów`); process.exit(bad ? 1 : 0);
