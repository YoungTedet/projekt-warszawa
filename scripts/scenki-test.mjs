// Tester scenek (src/data/scenki.js): dane, a dla psów zachowanie przez całą rozmowę: nie wchodzą w siebie ani w nogi, mieszczą się na smyczy, nie zamierają i naprawdę plączą smycze.
// `--szybko` pomija miasto (kolizje i nawierzchnia miejsca).
import { SCENKI, ParaPsow, Przejazd, aktDla, naSwiat, oddziel } from '../src/data/scenki.js';
let bad = 0; const ok = (n, v, info = '') => { if (!v) bad++; console.log(`${v ? 'ok ' : 'ZLE'} ${n}${info === '' ? '' : `: ${info}`}`); };
for (const S of SCENKI) {
  ok(`${S.id}: akty po kolei i w zakresie`, S.akty[0][0] === 0 && S.akty.every(([a], i) => a < S.kwestii && (!i || a > S.akty[i - 1][0])) && S.gesty.every(([a, b, k]) => a < b && b <= S.kwestii && S.osoby[k]) && (!S.czasy || S.czasy.length === S.kwestii));
  if (S.jazda) { // przejazd przez pusty chodnik, a potem 400 razy przez losowych pieszych
    const J = S.jazda, D = S.osoby[1], P = new Przejazd(J), dziadek = { q: D.q, p: D.p, vq: 0, vp: 0, r: 0.6, swoj: true }; P.jedzie = true; let near = 9, v = 0, t = 0; for (; !P.koniec && t < 60; t += 1 / 30) { P.krok(1 / 30, [dziadek]); near = Math.min(near, P.od(D.q, D.p)); if (Math.abs(P.q) < 1) v = P.v; }
    ok(`${S.id}: dojeżdża do końca`, P.koniec, `${t.toFixed(1)} s`); ok(`${S.id}: mija dziadka o włos, ale nie dotyka`, near > 0.58 && near < 0.95, `${(near * 100).toFixed(0)} cm od osi do osi`); ok(`${S.id}: przy dziadku pędzi`, v > 5.5, `${(v * 3.6).toFixed(0)} km/h`);
    let s = 7; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647; let worst = 9, stuck = 0, full = 0, jam = 0; for (let k = 0; k < 400; k++) { const Q = new Przejazd(J), W = Array.from({ length: 2 + Math.floor(rnd() * 7) }, () => { const a = rnd() * 7, u = rnd() < 0.25 ? 0 : 0.9 + rnd() * 0.7; return { q: J.od + 8 + rnd() * (J.do - J.od - 8), p: (rnd() - 0.5) * 8, vq: Math.cos(a) * u, vp: Math.sin(a) * u, r: 0.85 }; }); Q.jedzie = true; let u = 0;
      for (; !Q.koniec && u < 120; u += 1 / 30) { Q.krok(1 / 30, [dziadek, ...W]); for (const o of W) { const d = Q.od(o.q + o.vq / 30, o.p + o.vp / 30), was = Q.od(o.q, o.p); /* pieszy też nie wchodzi w hulajnogę */ if (d > 0.6 || d > was) { o.q += o.vq / 30; o.p += o.vp / 30; } if (Q.v > 0.2) worst = Math.min(worst, Q.od(o.q, o.p)); } } if (!Q.koniec) Q.wolny ? stuck++ : full++; jam = Math.max(jam, u); }
    { let start = 0, udane = 0, bad = 0; /* przechodnie skręcają losowo co ok. 3 s, więc czasem ktoś wejdzie w tor już po okrzyku */ const W2 = S.osoby[2]; for (let k = 0; k < 400; k++) { const Q = new Przejazd(J), W = Array.from({ length: 2 + Math.floor(rnd() * 7) }, () => { const a = rnd() * 7, u = rnd() < 0.2 ? 0 : 0.9 + rnd() * 0.7; return { q: J.od + 6 + rnd() * 40, p: (rnd() - 0.5) * 10, vq: Math.cos(a) * u, vp: Math.sin(a) * u, r: 0.85 }; }), all = [dziadek, { q: W2.q, p: W2.p, r: 0.6, swoj: true }, ...W]; if (!Q.proba(all)) continue; start++; Q.jedzie = true; let krzyk = false, slabo = false, u = 0; for (; Q.q < 1.2 && u < 60; u += 1 / 30) { Q.krok(1 / 30, all); for (const o of W) { if (rnd() < 0.01) { const a = rnd() * 7; o.vq = Math.cos(a); o.vp = Math.sin(a); } o.q += o.vq / 30; o.p += o.vp / 30; } if (!krzyk && Q.q > -J.okrzyk && Q.q < -J.najblizej && Q.v > 5 && Q.proba(all)) krzyk = true; if (krzyk && Math.abs(Q.q) < 0.3) { if (Q.v < 4.5) slabo = true; } } if (krzyk) udane++; if (slabo) bad++; }
      ok(`${S.id}: okrzyk tylko przy wolnej drodze`, start > 40 && udane > start * 0.4 && bad <= udane * 0.05, `400 układów: rusza ${start}, woła ${udane}; mimo okrzyku musiał zwolnić ${bad}`); }
    ok(`${S.id}: 400 przejazdów w tłumie bez potrącenia`, worst > 0.45, `najbliżej ${(worst * 100).toFixed(0)} cm od osi hulajnogi`); ok(`${S.id}: bez zakleszczeń`, !stuck && full < 12, `${stuck} mimo wolnej drogi, ${full} razy chodnik naprawdę zastawiony stojącymi`);
  }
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
  for (const S of SCENKI) { let hit = 0, road = 0; const [Q0, Q1, P0] = S.jazda ? [S.jazda.od - 1, S.jazda.do + 1, -1.8] : [-1.2, 2.4, -2.2]; for (let q = Q0; q <= Q1; q += 0.3) for (let p = P0; p <= 2.2; p += 0.3) { const [x, z] = naSwiat(S, q, p), k = g.at(x, z); if (w.hits(x, z, S.y, 0.2, 1.7)) hit++; if (S.y === 0 && (k === 1 || k === 3)) road++; } ok(`${S.id}: miejsce wolne`, !hit && !road, `kolizje ${hit}, jezdnia lub tor ${road}`); }
}
console.log(bad ? `BŁĘDY: ${bad}` : 'Scenki w porządku'); process.exitCode = bad ? 1 : 0;
