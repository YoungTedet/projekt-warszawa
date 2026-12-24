// Tester scenek (src/data/scenki.js): dane, a dla psów zachowanie przez całą rozmowę: nie wchodzą w siebie ani w nogi, mieszczą się na smyczy, nie zamierają i naprawdę plączą smycze.
// `--szybko` pomija miasto (kolizje i nawierzchnia miejsca).
import { SCENKI, ParaPsow, aktDla, naSwiat, oddziel } from '../src/data/scenki.js';
let bad = 0; const ok = (n, v, info = '') => { if (!v) bad++; console.log(`${v ? 'ok ' : 'ZLE'} ${n}${info === '' ? '' : `: ${info}`}`); };
for (const S of SCENKI) {
  ok(`${S.id}: akty po kolei i w zakresie`, S.akty[0][0] === 0 && S.akty.every(([a], i) => a < S.kwestii && (!i || a > S.akty[i - 1][0])) && S.gesty.every(([a, b, k]) => a < b && b <= S.kwestii && S.osoby[k]) && (!S.czasy || S.czasy.length === S.kwestii));
  if (!S.psy) continue;
  const DT = 1 / 30, hand = (o, L) => [L.x + Math.cos(L.ang) * 0.3 - Math.sin(L.ang) * 0.27, L.z + Math.sin(L.ang) * 0.3 + Math.cos(L.ang) * 0.27];
  const run = (plan, name) => {
    const P = new ParaPsow(S), ludzie = S.osoby.map((o) => ({ x: o.q, z: o.p, ang: Math.atan2(o.patrz[1] - o.p, o.patrz[0] - o.q) })), n = { gap: 9, legs: 9, leash: 0, jump: 0, luk: 0, idle: 0, all: 0, nan: 0 }, acts = new Set(), seen = {};
    for (const [akt, sec] of plan) for (let i = 0; i < sec / DT; i++) {
      const was = P.psy.map((d) => [d.x, d.z]); P.krok(DT, akt, ludzie); n.all++;
      if (akt === 'odejscie') continue; n.gap = Math.min(n.gap, oddziel(...P.psy) - P.psy[0].size.half - P.psy[1].size.half);
      P.psy.forEach((d, k) => {
        if (!Number.isFinite(d.x + d.z + d.ang + d.v)) n.nan++; n.jump = Math.max(n.jump, Math.hypot(d.x - was[k][0], d.z - was[k][1])); acts.add(d.act); n.luk = Math.max(n.luk, d.luk); (seen[akt] ??= [0, 0])[k] = Math.max(seen[akt][k], d.v);
        for (const L of ludzie) for (const s of [-0.7 * d.size.tail, 0, 0.75 * d.size.nose]) n.legs = Math.min(n.legs, Math.hypot(d.x + Math.cos(d.ang) * s - L.x, d.z + Math.sin(d.ang) * s - L.z) - 0.12 - d.size.half);
        const h = hand(k, ludzie[k]), z = P.zaczep(k, h, ludzie), neck = [d.x + Math.cos(d.ang) * d.size.nose * 0.5, d.z + Math.sin(d.ang) * d.size.nose * 0.5], drop = 0.97 - d.size.h, len = z ? Math.hypot(z[0] - h[0], z[1] - h[1], 0.5) + Math.hypot(neck[0] - z[0], neck[1] - z[1], 0.1) : Math.hypot(neck[0] - h[0], neck[1] - h[1], drop); if (len / d.long > n.leash) { n.leash = len / d.long; n.at = `${akt} pies ${k}`; }
      });
    }
    ok(`${S.id} (${name}): bez NaN`, !n.nan); ok(`${S.id} (${name}): psy nie przenikają się`, n.gap > -0.05, `najbliżej ${(n.gap * 100).toFixed(1)} cm`); ok(`${S.id} (${name}): psy nie wchodzą w nogi`, n.legs > -0.02, `${(n.legs * 100).toFixed(1)} cm`);
    ok(`${S.id} (${name}): smycz starcza`, n.leash <= 1.05, `${(n.leash * 100).toFixed(0)}% długości (${n.at})`); ok(`${S.id} (${name}): bez skoków`, n.jump < 0.09, `${(n.jump * 100).toFixed(1)} cm na klatkę`); ok(`${S.id} (${name}): smycze się plączą i rozplątują`, n.luk > 2.6 && P.psy.every((d) => d.luk < 0.6), `owinięcie ${((n.luk * 180) / Math.PI).toFixed(0)}°, na koniec ${P.psy.map((d) => d.luk.toFixed(2))}`);
    ok(`${S.id} (${name}): psy wąchają, siadają i chodzą`, ['go', 'sniff', 'sit', 'stand'].every((a) => acts.has(a)), [...acts].join(', ')); ok(`${S.id} (${name}): krążą`, (seen.krag ?? [1, 1]).every((v) => v > 0.35), String(seen.krag?.map((v) => v.toFixed(2))));
  };
  const talk = []; for (let i = 0; i < S.kwestii; i++) { const a = aktDla(S, i), l = talk.at(-1), T = S.czasy?.[i] ?? 2.3; if (l && l[0] === a) l[1] += T; else talk.push([a, T]); } run(talk, 'rozmowa'); run([...S.cicho, ...S.cicho], 'bez słów'); run([['nosy', 4], ['krag', 9], ['wacha', 5], ['siad', 5], ['oplot', 6], ['zaplatane', 2], ['nosy', 9], ['siad', 5]], 'przerwana w splątaniu');
}
if (!process.argv.includes('--szybko')) {
  const { readFile } = await import('node:fs/promises'), { applyLandmarks } = await import('../src/landmarks/registry.js'), { CollisionWorld } = await import('../src/player/collision.js'), { Ground } = await import('../src/people/podloze.js');
  const city = applyLandmarks(JSON.parse(await readFile(new URL('../public/data/city.json', import.meta.url)))), w = CollisionWorld.fromCity(city), g = Ground.of(city);
  for (const S of SCENKI) { let hit = 0, road = 0; for (let q = -1.2; q <= 2.4; q += 0.3) for (let p = -2.2; p <= 2.2; p += 0.3) { const [x, z] = naSwiat(S, q, p), k = g.at(x, z); if (w.hits(x, z, S.y, 0.2, 1.7)) hit++; if (S.y === 0 && (k === 1 || k === 3)) road++; } ok(`${S.id}: miejsce wolne`, !hit && !road, `kolizje ${hit}, jezdnia lub tor ${road}`); }
}
console.log(bad ? `BŁĘDY: ${bad}` : 'Scenki w porządku'); process.exitCode = bad ? 1 : 0;
