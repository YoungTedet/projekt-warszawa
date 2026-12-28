// Misja z zepsutym autem (src/misje/auto): losowanie części i pudeł, cała naprawa przechodzona przez bota, teksty do każdego kroku, miejsca na ulicy i w sklepie. Bez przeglądarki.
import { readFile } from 'node:fs/promises';
const nic = () => {}, ctx = () => new Proxy({}, { get: (o, k) => (k in o ? o[k] : k === 'measureText' ? (t) => ({ width: String(t).length * 10 }) : /^create.*Gradient$/.test(k) ? () => ({ addColorStop: nic }) : nic), set: (o, k, v) => ((o[k] = v), true) });
globalThis.document ??= { createElement: () => { const g = ctx(), c = { width: 1, height: 1, style: {}, getContext: () => g, addEventListener: nic }; g.canvas = c; return c; }, createElementNS: () => ({ style: {}, addEventListener: nic, removeEventListener: nic }) }; globalThis.self ??= globalThis; globalThis.location ??= new URL('http://localhost/');
let zle = 0; const ok = (co, w, info = '') => { console.log(w ? 'OK  ' : 'BŁĄD', co, info); if (!w) zle++; };
const Z = await import('../src/misje/auto/zagadka.js'), Q = await import('../src/misje/auto/kwestie.js'), M = await import('../src/misje/auto/miejsce.js'), { Silnik } = await import('../src/misje/auto/silnik.js'), { pudla } = await import('../src/misje/auto/sklep.js');

// ---------- część i pudła ----------
const CECHY = Object.keys(Z.CECHY), rozne = new Map(); let kiedy = [99, 0], sobowtory = 0, bliskie = 99;
for (let s = 0; s < 3000; s++) { const z = Z.nowa(Z.ziarno(s)), i = z.pudla.findIndex((q) => q.dobry); kiedy = [Math.min(kiedy[0], i), Math.max(kiedy[1], i)]; if (z.pudla.length !== Z.PUDEL || z.pudla.filter((q) => q.typ === 'krociec' && !Z.roznice(q.c, z.cel).length).length !== 1) sobowtory++; bliskie = Math.min(bliskie, z.pudla.slice(0, i).filter((q) => q.typ === 'krociec').length); rozne.set(JSON.stringify(z.cel), z.cel); }
ok('w pudłach leży dokładnie jeden właściwy króciec', sobowtory === 0); ok('trafia się po wielu sprawdzonych pudłach, ale zawsze', kiedy[0] >= Z.NAJWCZESNIEJ && kiedy[1] <= Z.NAJPOZNIEJ, `pudło ${kiedy[0] + 1}–${kiedy[1] + 1}`); ok('przed nim są podobne, ale złe króćce', bliskie >= 5, `co najmniej ${bliskie}`); ok('pudeł w magazynie jest tyle, ile rzeczy w losowaniu', pudla().length === Z.PUDEL, `${pudla().length}`);

{ let zly = 0; for (let s = 0; s < 500; s++) for (const o of [-4, 3]) { const z = Z.nowa(Z.ziarno(s)), i = z.pudla.findIndex((q) => q.dobry); Z.przesun(z, o); if (z.pudla.length !== Z.PUDEL || z.pudla.findIndex((q) => q.dobry) !== i + o) zly++; } ok('rozmowa ze Zbyszkiem przybliża albo oddala część', !zly); }

// ---------- naprawa dla każdej możliwej części ----------
const napraw = (cel, dobrze = true) => {
  const S = new Silnik(cel, '#8c1f22'), ile = {}; let t = 0, trzyma = false, brak = null; const bez = new Set();
  while (!S.koniec && t < 400) { const K = S.krokT; if (!Q.POLEC[K.id]?.[0]?.length || !Q.POLEC[K.id]?.[1]?.length) bez.add(K.id); if (!S.zajety) { const id = K.co.find((q) => S.moznaTeraz(q)); if (!S.lista().some(([q]) => q === id)) { brak = `${K.id}: nie da się wskazać ${id}`; break; } if (S.zacznij(id)) { brak = K.id; break; } trzyma = true; } const p = S.pasek; if (p && p.jak === 'dokrec' && p.k > (dobrze ? 0.8 : 0.4)) { trzyma = false; if (!dobrze) dobrze = true; } for (const e of S.krok(1 / 60, trzyma)) ile[e.co] = (ile[e.co] ?? 0) + 1; t += 1 / 60; }
  return { S, t, brak, ile, bez };
};
{ let najdluzej = 0; const bledy = [], bez = new Set(); for (const c of rozne.values()) { const w = napraw(c); najdluzej = Math.max(najdluzej, w.t); if (w.brak || !w.S.koniec) bledy.push(w.brak ?? `stoi na ${w.S.krokT?.id}`); w.bez.forEach((k) => bez.add(k)); } ok('każdy wariant części da się wymienić do końca', !bledy.length, bledy[0] ?? `${rozne.size} wariantów, samych ruchów najwyżej ${najdluzej.toFixed(0)} s`); ok('Rysiek ma polecenie i jaśniejszą podpowiedź do każdego kroku', !bez.size, [...bez].join(' ')); }
{ const w = napraw([...rozne.values()][0], false); ok('puszczenie klucza za wcześnie daje „za luźno” i można dokręcić jeszcze raz', w.ile.luzno >= 1 && w.S.koniec); }
{ const S = new Silnik([...rozne.values()][0], '#8c1f22'), dobra = S.krokT.co, inne = S.lista().map(([id]) => id).filter((id) => !dobra.includes(id)), r = inne.map((id) => S.zacznij(id)); ok('chwycenie złej rzeczy to pomyłka z odpowiedzią Ryśka', inne.length > 3 && r.every((e) => e?.co === 'mylka' && (Q.MYLKA[e.klucz] ?? Q.MYLKA.inne)), `${inne.length} rzeczy na zmyłkę`); }

// ---------- teksty ----------
{ const bez = []; for (const k of CECHY) for (const v of Z.CECHY[k]) { if (!Q.OPIS[k]?.[v]?.[1]) bez.push(`OPIS ${k} ${v}`); if (!Q.zly(k, v)?.length) bez.push(`zly ${k} ${v}`); } ok('każda cecha ma opis Ryśka, wpis na kartce i odpowiedź Zbyszka', !bez.length, bez.join(', ')); }
{ const listy = { PYTANIA: Q.PYTANIA, DOPYTAJ: Q.DOPYTAJ, ZNOWU: Q.ZNOWU_WYBOR, LADA: Q.LADA, SZUKASZ: Q.SZUKASZ_WYBOR, DOBRY: Q.DOBRY_KONIEC, ZACZYNA: Q.ZACZYNA, NAGRODA: Q.NAGRODA }, za = Object.entries(listy).filter(([, l]) => !(l?.length >= 2)); ok('w każdej rozmowie gracz wybiera, co powie', !za.length, za.map(([k]) => k).join()); const teksty = JSON.stringify(Q); ok('w tekstach nie ma długich pauz', !/[—–]/.test(teksty)); }
ok('Rysiek nie puszcza węża, gdy mówi (własna poza zostaje w rozmowie)', /siedzi = [^;]*typeof m\.co === 'function'/.test(await readFile(new URL('../src/misje/scena.js', import.meta.url), 'utf8')));
ok('misja trwa osiem minut', Z.LIMIT === 480);

// ---------- miejsca ----------
const { applyLandmarks } = await import('../src/landmarks/registry.js'), { CollisionWorld } = await import('../src/player/collision.js'), city = applyLandmarks(JSON.parse(await readFile(new URL('../public/data/city.json', import.meta.url)))), W = CollisionWorld.fromCity(city);
const wolne = ([x, z], r = 0.35) => !W.hits(x, z, 0, r, 1.7);
{ const w = [['start', M.startAuta()], ['rozmowa', M.zAuta(...M.ROZMOWA)], ['Rysiek', M.zAuta(...M.RYSIEK.p)], ['przy silniku', M.zAuta(1.42, -1.2)], ['po naprawie', M.zAuta(3.7, 1.5)], ['deska', M.zAuta(M.ROZMOWA[0] + 0.7, M.ROZMOWA[1] + 0.5)], ['drzwi sklepu', M.zeSklepu(...M.DRZWI)], ['deska przy sklepie', M.zeSklepu(2.5, 1.5)]].filter(([, p]) => !wolne(p)); ok('wszystkie miejsca misji są wolne', !w.length, w.map(([k]) => k).join(', ')); }
{ const [a, b] = M.zeSklepu(...M.DRZWI), d = Math.hypot(a - M.AUTO.x, b - M.AUTO.z); ok('sklep jest ok. 200 metrów od auta', d > 150 && d < 260, `${d.toFixed(0)} m w linii prostej`); }
// ---------- droga na mapach ----------
{ const { Traffic } = await import('../src/traffic/traffic.js'), { Trasa } = await import('../src/misje/trasa.js'), T = new Traffic(city, { blocked: (x, z, y = 0) => W.hits(x, z, y, 0.18, 1.7), wall: (x, z, r, y = 0) => W.hits(x, z, y + 0.4, r, 1) }), P = T.walkers; while (P.queue.length) P.survey(1e6);
  const tr = new Trasa(P.cele), O = M.OKOLICA, dl = (l) => l.reduce((n, p, i) => n + (i ? Math.hypot(p[0] - l[i - 1][0], p[1] - l[i - 1][1]) : 0), 0), D = M.zeSklepu(...M.DRZWI), doO = Math.hypot(D[0] - O.x, D[1] - O.z), R = M.zAuta(...M.RYSIEK.p), start = M.zAuta(...M.ROZMOWA);
  ok('sklep leży w zaznaczonej okolicy, ale nie na jej środku', doO > 12 && doO < O.r - 5, `${doO.toFixed(0)} m od środka, promień ${O.r} m`);
  const mur = (l) => { let n = 0, k = 0; for (let i = 1; i < l.length; i++) { const [a, b] = [l[i - 1], l[i]], L = Math.hypot(b[0] - a[0], b[1] - a[1]); for (let s = 0; s < L; s += 0.5) { k++; if (W.hits(a[0] + ((b[0] - a[0]) * s) / L, a[1] + ((b[1] - a[1]) * s) / L, 0, 0.1, 1.7)) n++; } } return n / k; };
  const t0 = performance.now(), tam = tr.z(...start, O), ms = performance.now() - t0, konc = tam?.at(-1) ?? [0, 0], prosto = Math.hypot(start[0] - O.x, start[1] - O.z) - O.r; if (process.argv.includes('--trasa')) console.log(JSON.stringify(tam?.map((p) => p.map(Math.round))));
  ok('od Ryśka droga prowadzi na brzeg okolicy sklepu', tam && Math.abs(Math.hypot(konc[0] - O.x, konc[1] - O.z) - O.r) < 0.5 && dl(tam) < prosto * 2.2, tam && `${dl(tam).toFixed(0)} m, w linii prostej ${prosto.toFixed(0)} m, liczone ${ms.toFixed(0)} ms`); ok('nie idzie przez ściany', tam && mur(tam) < 0.03, tam && `${(mur(tam) * 100).toFixed(1)}%`);
  ok('w okolicy drogi już nie ma, trzeba szukać', tr.z(O.x + 20, O.z, O) === null); const wroc = tr.z(...D, { x: R[0], z: R[1] }); ok('z częścią droga prowadzi do samego Ryśka', wroc && Math.hypot(wroc.at(-1)[0] - R[0], wroc.at(-1)[1] - R[1]) < 1 && dl(wroc) < 420 && mur(wroc) < 0.04, wroc && `${dl(wroc).toFixed(0)} m, w ścianach ${(mur(wroc) * 100).toFixed(1)}%`);
  let bez = 0, n = 0, czas = 0; for (let i = 0; i < 400; i++) { const x = -350 + ((i * 97) % 600), z = -420 + ((i * 61) % 500); if (W.hits(x, z, 0, 0.3, 1.7) || Math.hypot(x - O.x, z - O.z) < O.r) continue; n++; const t = performance.now(); if (!tr.z(x, z, O)) bez++; czas = Math.max(czas, performance.now() - t); } ok('drogę widać prawie zewsząd', bez < n * 0.03, `${n - bez} z ${n} miejsc, najwyżej ${czas.toFixed(1)} ms`);
}
console.log(zle ? `BŁĄD: ${zle}` : 'Misja z autem: wszystko w porządku'); process.exit(zle ? 1 : 0);
