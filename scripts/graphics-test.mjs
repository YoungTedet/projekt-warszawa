// Ustawienia grafiki bez przeglądarki: zapis, uszkodzone dane, zestawy, „Własne” oraz tryb automatyczny na udawanym komputerze.
import { Graphics, OPTIONS, PRESETS, LADDER } from '../src/graphics.js';
import { Quality, Pace } from '../src/quality.js';
import { Pad } from '../src/player/gamepad.js';
let bad = 0; const ok = (name, v) => { if (!v) bad++; console.log(`${v ? 'ok ' : 'BŁĄD'} ${name}`); };
const memory = (start) => { let v = start ?? null; return { getItem: () => v, setItem: (_, x) => { v = x; }, get raw() { return v; } }; }, make = (store = memory(), dpr = 2) => new Graphics({ store, dpr: () => dpr });

{ const g = make(); ok('start: automatyczna, wartości ze szczebla Wysoka', g.auto && g.get('res') === 0.75 && g.get('ao') === 2); }
for (const junk of ['', '{', 'null', '7', '"x"', '[]', '{"preset":"kosmos"}', '{"preset":"wlasne","set":{"aa":99,"res":"NaN","glass":0},"own":{"fov":5,"limit":60}}', '{"set":null,"own":3}']) {
  const g = make(memory(junk)); ok(`uszkodzony zapis ${junk.slice(0, 24)}`, OPTIONS.every((o) => o.v.includes(g.get(o.id)))); }
{ const g = new Graphics({ store: { getItem() { throw new Error('zakaz'); }, setItem() { throw new Error('zakaz'); } }, dpr: () => 2 }); g.set('aa', 0); ok('brak dostępu do pamięci nie zatrzymuje gry', g.get('aa') === 0); }
{ const s = memory(), g = make(s); g.use('niska'); g.set('fov', 85); ok('pole widzenia nie zmienia zestawu', g.preset === 'niska'); g.set('ao', 2);
  ok('pojedyncza opcja przełącza na Własne i zachowuje resztę', g.preset === 'wlasne' && g.get('trees') === 0 && g.get('ao') === 2);
  const h = make(s); ok('zapis wraca po ponownym starcie', h.preset === 'wlasne' && h.get('ao') === 2 && h.get('trees') === 0 && h.get('fov') === 85); h.reset(); ok('przywrócenie domyślnych', h.auto && h.get('fov') === 70 && make(s).auto); }
{ let n = 0; const g = make(); g.on((_, d) => { n += d.length; }); g.use('wysoka'); ok('przejście z automatycznej na Wysoką nic nie przebudowuje', n === 0); for (const p of PRESETS) g.use(p.id); for (const o of OPTIONS) for (const v of o.v) g.set(o.id, v); ok('każda opcja przyjmuje każdą wartość', OPTIONS.every((o) => g.get(o.id) === o.v.at(-1))); }
ok('ekran zwykłej gęstości nie schodzi poniżej 75%', LADDER.every((_, i) => { const g = make(memory(), 1); g.step(i); return g.get('res') >= 0.75; }));

// Udawany komputer: czas pracy klatki zależy od szczebla, a ekran pokazuje ją co pełny okres odświeżania.
const COST = [0.45, 0.55, 0.62, 0.72, 0.85, 1];
function play(full, seconds, { hz = 60, limit = 0, floor = 0, later = null } = {}) {
  const g = make(); if (limit) g.set('limit', limit); const q = new Quality(g), step = 1000 / hz; let t = 0, turns = 0, up = 0, was = g.rung;
  while (t < seconds * 1000) { const work = Math.max(floor, (later && t > later[0] * 1000 ? later[1] : full) * COST[g.rung]) * (0.96 + 0.08 * Math.abs(Math.sin(t))); let ms = Math.ceil(work / step - 0.02) * step; if (limit) ms = Math.max(ms, 1000 / limit); t += ms; q.tick(ms); if (g.rung !== was) { turns++; if (g.rung > was) up++; was = g.rung; } }
  return { rung: g.rung, turns, up };
}
{ const r = play(12, 600); ok(`szybki komputer zostaje na górze (${r.turns} zmian)`, r.rung === 5 && r.turns === 0); }
{ const r = play(22, 1800); ok(`średni komputer: szczebel ${r.rung}, ${r.turns} zmian w 30 minut`, r.rung >= 2 && r.rung <= 3 && r.turns <= 16); }
{ const r = play(60, 600); ok(`słaby komputer schodzi na dół (szczebel ${r.rung})`, r.rung <= 1); }
{ const r = play(30, 900, { floor: 30 }); ok(`spowolnienie niezależne od grafiki nie psuje obrazu (szczebel ${r.rung}, ${r.turns} zmian)`, r.rung === 5 && r.turns <= 6); }
{ const r = play(22, 600, { limit: 30 }); ok('limit 30 klatek nie obniża jakości', r.rung === 5 && r.turns === 0); }
{ const r = play(30, 900, { later: [120, 10] }); ok(`po ustąpieniu obciążenia jakość wraca (szczebel ${r.rung})`, r.rung === 5); }
{ const g = make(), q = new Quality(g); let t = 0; for (let k = 0; k < 40; k++) { q.tick(5000, t += 5000); for (let i = 0; i < 60; i++) q.tick(33, t += 33); for (let i = 0; i < 300; i++) q.tick(16.7, t += 16.7); } ok('karta wracająca z tła nie obniża jakości', g.rung === 5); }
{ const g = make(); g.use('ultra'); const q = new Quality(g); for (let i = 0; i < 9000; i++) q.tick(50); ok('ręczny zestaw zostaje nietknięty', g.preset === 'ultra' && g.get('res') === 1); }
{ const g = { index: 0, id: 'DualSense (054c)', connected: true, mapping: 'standard', axes: [0, 0, 0, 0], buttons: [{ value: 0 }] }, p = new Pad(() => [g]); const a = p.poll().kind; g.id = 'Pro Controller (057e)'; ok('zamiana pada w tym samym gnieździe zmienia nazwy przycisków', a === 'ps' && p.poll().kind === 'nintendo'); }
for (const [hz, limit] of [[60, 30], [60, 60], [120, 60], [120, 30], [144, 60], [120, 120], [60, 120], [120, 0]]) { const p = new Pace(); let n = 0; for (let i = 0; i < hz * 20; i++) if (p.due((i * 1000) / hz + 0.6 * Math.sin(i * 7), limit)) n++; const fps = n / 20, want = Math.min(hz, limit || hz); ok(`ekran ${hz} Hz, limit ${limit || 'brak'}: ${fps} klatek`, Math.abs(fps - want) < 1); }
// Modele pojazdów: żadnych NaN, nieskończoności ani zerowych normalnych, w każdym typie i na każdym poziomie szczegółów. Płótna są udawane i też pilnują liczb.
{ let wild = 0; const ctx = () => new Proxy({ canvas: {} }, { get: (o, k) => o[k] ?? ((...v) => { if (v.some((n) => typeof n === 'number' && !Number.isFinite(n))) wild++; return { addColorStop() {}, width: 1 }; }) });
  globalThis.document ??= { createElement: () => { const g = ctx(), c = { width: 1, height: 1, getContext: () => g }; g.canvas = c; return c; } };
  const { CAR_TYPES, carModel } = await import('../src/world/cars.js'), M = await import('../src/traffic/models.js'), seen = new Set(); let count = 0;
  const check = (name, g) => { if (seen.has(g)) return; seen.add(g); count++; const faults = [], P = g.attributes.position.array, N = g.attributes.normal.array, I = g.index.array;
    for (const k in g.attributes) { const n = g.attributes[k].array.reduce((a, v) => a + !Number.isFinite(v), 0); if (n) faults.push(`${k}: ${n} złych liczb`); }
    let out = 0, zero = 0; for (let i = 0; i < I.length; i += 3) { const [a, b, c] = [I[i] * 3, I[i + 1] * 3, I[i + 2] * 3]; if (Math.max(a, b, c) >= P.length) { out++; continue; }
      const u = [0, 1, 2].map((k) => P[b + k] - P[a + k]), v = [0, 1, 2].map((k) => P[c + k] - P[a + k]), S = Math.hypot(u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]);
      if (S > 1e-7) for (const q of [a, b, c]) if (Math.hypot(N[q], N[q + 1], N[q + 2]) < 0.1) zero++; } // zerowa normalna daje NaN dopiero w shaderze
    if (out) faults.push(`${out} trójkątów poza siatką`); if (zero) faults.push(`${zero} zerowych normalnych`); g.computeBoundingSphere(); if (!(g.boundingSphere.radius > 0.05)) faults.push('zły promień'); if (faults.length) ok(`siatka ${name}: ${faults.join(', ')}`, false); };
  const walk = (name, v) => { if (v?.isBufferGeometry) check(name, v); else if (v && typeof v === 'object' && !v.isMaterial && !v.isTexture) for (const k in v) walk(`${name}.${k}`, v[k]); };
  for (const id of CAR_TYPES) walk(id, carModel(id).lods); for (const k of ['buildBus', 'buildSolo', 'buildSwing', 'buildOld', 'buildBikes']) walk(k, M[k]());
  ok(`modele pojazdów: ${count} siatek, w rysunkach ${wild} złych liczb`, count >= 17 && wild === 0);
  // Auta z plików: te same warunki, do tego rosnąca dokładność wersji (niska, średnia, wysoka, ultra) i tani daleki plan.
  const { readFileSync } = await import('node:fs'), { gunzipSync } = await import('node:zlib'), { unpack } = await import('../src/world/nadwozia.js'), { AUTA } = await import('../src/data/auta.js'), was = count, heavy = [];
  const read = (n) => { const l = unpack(new Uint8Array(gunzipSync(readFileSync(new URL(`../public/modele/auta/${n}.dat`, import.meta.url))))).lods; walk(n, l); return l.map((g) => g.index.count / 3); };
  for (const id of [...Object.keys(AUTA), 'bawaria', 'gruchot', 'ferrati']) { const [mid, far, dot] = read(id), near = [0, 1, 2, 3].map((k) => read(`${id}-${k}`)[0]); if (near.some((n, k) => k && n < 0.9 * near[k - 1]) || far > mid || dot > far || (AUTA[id] && (near[0] > 11000 || near[2] > 31000 || mid > 5500 || far > (id === 'karetka' ? 1700 : 900) /* karetka jest jedna w całym mieście */ || dot > 300))) heavy.push(`${id} ${near.join('/')} ${mid}/${far}/${dot}`); }
  ok(`auta z plików: ${count - was} siatek${heavy.length ? `, za ciężkie lub nie po kolei: ${heavy.join(', ')}` : ''}`, count - was >= 140 && !heavy.length);
  { const { lods } = unpack(new Uint8Array(gunzipSync(readFileSync(new URL('../public/modele/pojazdy/tramwaj.dat', import.meta.url))))), T = M.buildTram({ lods }), n = count; walk('buildTram', T); ok(`tramwaj z pliku: ${count - n} siatek`, count - n >= 6); } }
console.log(bad ? `Błędy: ${bad}` : 'Ustawienia grafiki: wszystko w porządku'); process.exit(bad ? 1 : 0);
