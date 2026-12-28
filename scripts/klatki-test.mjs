// Nierówne klatki: jazda, skoki i gleby w prawdziwym mieście, a między nimi klatki o czasie 0, 1 ms i 100 ms. Prędkość, położenie i obie kamery muszą zostać zwykłymi liczbami, bo NaN zatrzymuje obraz do zejścia z deski.
// node scripts/klatki-test.mjs [sekundy] [folder z innym src]
import { readFile, readdir } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { plik } from './osoba.mjs';
const SEK = +(process.argv[2] ?? 14), base = process.argv[3] ? pathToFileURL(`${process.argv[3]}/`).href : new URL('../src/', import.meta.url).href, I = (p) => import(base + p);
const [{ applyLandmarks }, { CollisionWorld }, { Skater, LEVELS }, { cityEdges }, { Kerbs }, { Rider }, { SkateCam, trunks }, { Oczy }, { stand }, { mount }, { gracz }, { GRACZ }, { FLIPS }, { SPOTY, start }] = await Promise.all(['landmarks/registry.js', 'player/collision.js', 'skate/skater.js', 'skate/edges.js', 'skate/kerbs.js', 'skate/rider.js', 'skate/camera.js', 'skate/oczy.js', 'skate/stand.js', 'skate/parked.js', 'people/miasto.js', 'people/obsada.js', 'skate/tricks.js', 'landmarks/spoty.js'].map(I));
let ziarno = 4242; const rnd = () => (ziarno = (ziarno * 16807) % 2147483647) / 2147483647, bledy = new Map(), zapisz = (k, i) => { const o = bledy.get(k) ?? { n: 0, i }; o.n++; bledy.set(k, o); };
const city = applyLandmarks(JSON.parse(await readFile(new URL('../public/data/city.json', import.meta.url)))), W = CollisionWorld.fromCity(city), kerbs = new Kerbs(city.tiles), wzor = await gracz(GRACZ, null, { plik: plik(`m/${GRACZ}.dat`) });
const s = new Skater(W, cityEdges(city, W, kerbs), () => {}), r = new Rider({ add() {} }), cam = new SkateCam(W, trunks(city.tiles)), oczy = new Oczy(), P = SPOTY.map((q) => start(q)), triki = Object.keys(FLIPS); s.kerbs = kerbs; s.help = LEVELS.normalny; r.wear(wzor.blizniak()); s.cialo = () => r.cialo?.(s);
const czas = () => { const q = rnd(); return q < 0.03 ? 0 : q < 0.06 ? 0.001 : q < 0.09 ? 0.1 : 0.012 + rnd() * 0.04; }, t0 = performance.now(); let klatki = 0, gleby = 0, wejscia = 0, daleko = 0;
while (performance.now() - t0 < SEK * 1000) {
  const q = P[Math.floor(rnd() * P.length)], f = W.findFree(q[0] + (rnd() - 0.5) * 40, q[1] + (rnd() - 0.5) * 40); let me = { x: f.x, y: f.y ?? 0, z: f.z }, deska = null, yaw = rnd() * 6.283;
  try {
    for (let w = 0; w < 3; w++) {
      const p = deska ? mount(W, me, deska, yaw) : { ...stand(W, me.x, me.z, me.y), dir: yaw, near: false }; wejscia++; s.place(p.x, p.z, p.dir, p.y); r.mount(s, p.near ? deska : null); cam.reset(s); oczy.reset(s); s.v = rnd() * 5.5; let hold = 0, side = 0, zla = false; const N = 60 + rnd() * 300, upadek = rnd() < 0.5 ? Math.floor(rnd() * N) : -1;
      for (let i = 0; i < N && s.state !== 'off' && !zla; i++) {
        const dt = czas(), inp = { fwd: 1, back: 0, side, crouch: 0, gest: true }; if (rnd() < 0.03) side = Math.floor(rnd() * 3) - 1; if (hold > 0) { if (--hold) inp.crouch = 1; else { inp.flick = { k: 0.4 + rnd() * 0.6, nollie: rnd() < 0.2 }; if (rnd() < 0.6) inp.trick = { id: triki[Math.floor(rnd() * triki.length)], q: 1 }; } } else if (rnd() < 0.03) hold = 8 + Math.floor(rnd() * 20);
        if (i === upadek && s.state !== 'bail') s.bail('Potrącenie'); s.update(inp, dt); if (s.state === 'off') break; r.update(s, dt); const c = cam.update(s, dt), o = oczy.update(s, dt, r.oczy([])); klatki++;
        for (const [k, v] of Object.entries({ 'deska x': s.x, 'deska y': s.y, 'deska z': s.z, 'prędkość': s.v, 'kierunek': s.dir, 'kamera x': c.x, 'kamera y': c.y, 'kamera z': c.z, 'kamera obrót': c.yaw, 'kamera pole widzenia': c.fov, 'oczy x': o.x, 'oczy y': o.y, 'oczy obrót': o.yaw })) if (!Number.isFinite(v)) { zapisz(`${k} to nie liczba, stan ${s.state}`, `dt ${dt}`); zla = true; }
        if (Math.hypot(c.x - s.x, c.y - s.y, c.z - s.z) > 9) daleko++;
      }
      if (s.state === 'bail') gleby++; s.stepOff(); me = { x: s.x, y: s.y, z: s.z }; deska = s.loose; if (![me.x, me.y, me.z].every(Number.isFinite)) break;
    }
  } catch (e) { zapisz(`wyjątek: ${e.message}`, (e.stack.split('\n')[1] ?? '').trim()); }
}
let failed = 0; const ok = (n, g, t = '') => { if (!g) failed++; console.log(`${g ? 'OK  ' : 'BŁĄD'} ${n}${t ? `: ${t}` : ''}`); };
ok('nierówne klatki: deska i obie kamery zawsze mają zwykłe liczby', !bledy.size, `${wejscia} wejść na deskę, ${klatki} klatek, ${gleby} gleb przerwanych zejściem`); for (const [k, o] of [...bledy].slice(0, 6)) console.log(`     ${o.n} × ${k} (${o.i})`);
ok('kamera nie odstaje od deski', daleko === 0, `${daleko} klatek dalej niż 9 m`); ok('próba jest dość duża', wejscia > 60 && klatki > 5000);
// Stan przycisków (`hit`, `on`) ma tylko wynik `poll()`. Wywołanie ich na samym padzie zatrzymywało obraz w każdej klatce jazdy z padem.
const { GamePad } = await I('player/gamepad.js').then((m) => ({ GamePad: Object.values(m).find((q) => q?.prototype?.poll) })), obce = []; for (const f of await readdir(new URL(base), { recursive: true })) if (f.endsWith('.js')) for (const [, m] of (await readFile(new URL(f, base), 'utf8')).matchAll(/(?:controls|C)\.pad\.(\w+)\(/g)) if (typeof GamePad.prototype[m] !== 'function') obce.push(`${f}: pad.${m}()`);
ok('gra woła na padzie tylko metody, które on ma', !obce.length, obce.join(', '));
if (failed) process.exitCode = 1;
