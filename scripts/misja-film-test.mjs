// Misja „Nagraj mi to” (src/misje/film): przejazdy skatera na prawdziwej fizyce, ocena kadru, trzech graczy z różną ręką, teksty, miejsca i wypłata. Bez przeglądarki.
import { readFileSync } from 'node:fs';
globalThis.location ??= new URL('http://localhost/');
let zle = 0; const ok = (co, w, info = '') => { console.log(w ? 'OK  ' : 'BŁĄD', co, info); if (!w) zle++; };
const { applyLandmarks } = await import('../src/landmarks/registry.js'), { CollisionWorld } = await import('../src/player/collision.js'), { cityEdges } = await import('../src/skate/edges.js'), { Kerbs } = await import('../src/skate/kerbs.js'), { Skater, LEVELS } = await import('../src/skate/skater.js'), { Places } = await import('../src/audio-places.js'), { DRAG } = await import('../src/skate/opor.js'), { Plytki } = await import('../src/skate/plytki.js');
const { Pilot } = await import('../src/misje/film/pilot.js'), { UJECIA, START, PLASKIE, odmien, zaSkaterem, startFilmu, koniecUjecia } = await import('../src/misje/film/miejsce.js'), { Ocena, kadr, soczewka, ASPEKT, TAN } = await import('../src/misje/film/ocena.js'), { Operator } = await import('../src/misje/film/operator.js');
const city = applyLandmarks(JSON.parse(readFileSync(new URL('../public/data/city.json', import.meta.url)))), W = CollisionWorld.fromCity(city), K = new Kerbs(city.tiles), E = cityEdges(city, W, K), P = new Places(city), pl = new Plytki(city.tiles);
const deska = (ev) => { const s = new Skater(W, E, ev); s.kerbs = K; s.help = LEVELS.latwy; s.surface = (x, z) => (s.y > 0.12 || s.y < -0.05 ? 0 : DRAG[P.at(x, z)] ?? 0); s.studs = (x, z, y) => pl.at(x, z, y); return s; };

// ---------- rybie oko: ocena i shader taśmy (tasma.js) liczą to samo ----------
{ let max = 0; for (const K of [0, 0.3, 0.6]) for (let x = -1; x <= 1; x += 0.1) for (let y = -1; y <= 1; y += 0.1) { const r2 = ((x * ASPEKT) ** 2 + y * y) / (ASPEKT ** 2 + 1), k = (1 + K * r2) / (1 + K), [a, b] = soczewka(x * k, y * k, K); max = Math.max(max, Math.hypot(a - x, b - y)); } ok('rybie oko w ocenie zgadza się z obrazem', max < 1e-3, max.toExponential(1)); }

// ---------- skater sam ----------
for (const U of UJECIA) for (const w of ['luz', 'ostro']) for (const fps of [60, 37]) {
  const lad = [], s = deska((k, d) => k === 'land' && lad.push(d.names.join('+'))), p = new Pilot(s, U[w]); p.staw(); p.jedzie = true; while (!p.koniec && p.t < 80) s.update(p.wejscie(1 / fps), 1 / fps);
  ok(`${U.id} ${w}, ${fps} klatek/s: cały przejazd bez gleby`, !p.gleba && p.nr === U[w].triki.length && p.m > p.droga.dl - 1, `${p.t.toFixed(0)} s, ${lad.join(', ')}`);
}

// Przy kolejnym kręceniu triki są losowane, więc każdy z puli musi wyjść w każdym płaskim miejscu.
for (const U of UJECIA) for (const w of ['luz', 'ostro']) PLASKIE[w].forEach((_, i) => { const T = odmien(U[w], w, () => (i + 0.5) / PLASKIE[w].length), s = deska(() => {}), p = new Pilot(s, T); p.staw(); p.jedzie = true; while (!p.koniec && p.t < 80) s.update(p.wejscie(1 / 60), 1 / 60); const co = T.triki.map((q) => q.co); ok(`${U.id} ${w}, inne triki ${i + 1}`, !p.gleba && p.m > p.droga.dl - 1 && new Set(co.filter((c) => PLASKIE[w].includes(c))).size === co.filter((c) => PLASKIE[w].includes(c)).length, co.join(', ')); });

// ---------- montaż ----------
{ const { naFilm, naGre } = await import('../src/misje/film/nagranie.js'), k = { mapa: [0, 0, 1, 1, 2, 7, 4, 9] }; ok('cięcie trafia w trik także po przycięciu gry', naFilm(k, 3) === 8 && [0, 0.5, 1.5, 3, 4].every((t) => Math.abs(naGre(k, naFilm(k, t)) - t) < 1e-9)); }
{ const { montaz, dlugosc } = await import('../src/misje/film/montaz.js'), u = (o) => ({ czas: 20, triki: [{ nazwa: 'A', od: 4, do: 5, q: o, ok: o > 0.4 }, { nazwa: 'B', od: 14, do: 15, q: o / 2, ok: false }] }), l = [u(0.6), u(0.9), u(0.5)], C = montaz(l), P = C.at(-1); ok('film ma każdy trik, pomija dojazdy i kończy się powtórką najlepszego', C.filter((c) => !c.powtorka).length === 6 + 1 - 0 && dlugosc(C) < 35 && P.powtorka === 'A' && P.u === l[1] && P.tempo < 1 && C.every((c) => c.do > c.od), `${C.length} cięć, ${dlugosc(C).toFixed(0)} s`); ok('bez udanych trików nie ma powtórki', !montaz([u(0.1)]).some((c) => c.powtorka)); }

// ---------- ocena ----------
{ const cel = { x: 0, y: 0, z: -2.9 }, kam = (yaw = 0, z = 0) => ({ p: [0, 1.4, z], yaw, pitch: -0.15, tan: TAN }), q = (k, zas) => { const o = new Ocena('blisko'); for (let i = 0; i < 60; i++) o.klatka(1 / 60, k, cel, zas); return o.wynik().ocena; };
  const dobrze = q(kam()), bok = q(kam(0.45)), poza = q(kam(1.5)), daleko = q(kam(0, 9)), zas = q(kam(), true); ok('środek > brzeg > poza kadrem', dobrze > 85 && bok < dobrze - 15 && poza === 0, [dobrze, bok, poza].join(' > ')); ok('daleko i za przeszkodą jest gorzej', daleko < 45 && zas < 40, `daleko ${daleko}, zasłonięty ${zas}`); const k = kadr(kam(0.3), cel); ok('kamera w lewo, skater po prawej', k.x > 0.2, k.x.toFixed(2)); }

// ---------- gracze ----------
const REKA = { bierny: null, przecietny: { op: 0.3, moc: 1.5, szum: 0.45 }, dobry: { op: 0.16, moc: 2.6, szum: 0.12 } };
export function nagraj(U, wersja, styl, kto, fps = 60) {
  const dt = 1 / fps, T = U[wersja], a = deska(() => {}), p = new Pilot(a, T), s = deska((k, d) => { if (k === 'bail') s.gleba = d.reason; }), [x, z, dir] = zaSkaterem(T.droga, 2.6, U.bok * 0.6), O = new Operator(p.droga, { styl, bok: U.bok }), oc = new Ocena(styl), R = REKA[kto], kol = []; p.staw(); s.place(x, z, dir); O.wyceluj(s, a); p.jedzie = true; let t = 0, nr = 0, r = 1, najdalej = 0, sk = 0;
  const los = () => ((r = (r * 16807) % 2147483647) / 2147483647) * 2 - 1; let n = [0, 0];
  while (!p.koniec && t < 60 && !s.gleba) {
    const we = {}; if (R) { kol.push([oc.k?.x ?? 0, oc.k?.y ?? 0, oc.k?.h ?? 0.6]); const [kx, ky, h] = kol[Math.max(0, kol.length - 1 - Math.round(R.op * fps))]; if (Math.floor(t * 3) !== sk) { sk = Math.floor(t * 3); n = [los(), los()]; } const m = (v) => (Math.abs(v) < 0.12 ? 0 : Math.max(-1, Math.min(1, v * R.moc))); we.cx = m(kx) + n[0] * R.szum; we.cy = m(ky) + n[1] * R.szum * 0.5; we.gaz = O.dal > O.styl.dystans + 1.2 ? 0.8 : O.dal < O.styl.dystans * 0.6 ? -0.5 : 0; if (kto === 'dobry') we.zoom = h < O.styl.od * 1.1 ? 0.6 : h > O.styl.do * 0.95 ? -0.6 : 0; }
    p.wolniej = Math.max(0, Math.min(1, (O.dal - 7) / 6)); a.update(p.wejscie(dt), dt); s.update(O.jazda(dt, we, s, a, p.m), dt); O.celuj(dt, we, s, a);
    const trwa = p.trik && (p.faza || (p.trik.co === 'manual' && p.m > p.trik.s)); if (p.nr !== nr) { oc.skonczTrik(); nr = p.nr; } else if (trwa) oc.zacznijTrik(p.trik.co); oc.klatka(dt, O.kam(s), a); najdalej = Math.max(najdalej, O.dal); t += dt;
  }
  return { ...oc.wynik(), gleba: s.gleba, najdalej, minus: oc.minus };
}
{ const sr = {}; for (const kto of Object.keys(REKA)) for (const styl of ['blisko', 'szeroko']) { const l = UJECIA.flatMap((U) => ['luz', 'ostro'].map((w) => [U.id + ' ' + w, nagraj(U, w, styl, kto)])); sr[`${kto} ${styl}`] = l.reduce((n, [, q]) => n + q.ocena, 0) / l.length; const G = l.filter(([, q]) => q.gleba); if (process.argv.includes('-v')) for (const [n, q] of l) console.log('   ', kto, styl, n, q.ocena, `${q.nagrane}/${q.triki.length}`, 'dal', q.najdalej.toFixed(1), q.wada, q.gleba ?? ''); ok(`${kto}, ${styl}: dojeżdża do końca`, !G.length, G.map(([n, q]) => `${n}: ${q.gleba}`).join('; ')); }
  console.log(sr); for (const s of ['blisko', 'szeroko']) ok(`${s}: im lepsza ręka, tym lepszy film`, sr[`bierny ${s}`] < 58 && sr[`przecietny ${s}`] > sr[`bierny ${s}`] + 5 && sr[`dobry ${s}`] > 78 && sr[`dobry ${s}`] > sr[`przecietny ${s}`] + 5); }

// ---------- glebę widać w ocenie ----------
{ const o = new Ocena('blisko'), cel = { x: 0, y: 0, z: -2.9 }, k = { p: [0, 1.4, 0], yaw: 0, pitch: -0.15, tan: TAN }; o.zacznijTrik('Kickflip'); for (let i = 0; i < 40; i++) o.klatka(1 / 60, k, cel); const w = o.skonczTrik(false); ok('dobrze sfilmowana gleba jest nagrana', w.ok && w.gleba); }
{ const T = UJECIA[1].ostro, s = deska(() => {}), p = new Pilot(s, { ...T, triki: T.triki.map((q, i) => (i === T.triki.length - 1 ? { ...q, gleba: true } : q)) }); p.staw(); p.jedzie = true; while (!p.koniec && p.t < 60) s.update(p.wejscie(1 / 60), 1 / 60); ok('zaplanowana gleba naprawdę się zdarza', p.gleba && s.state === 'bail'); }

// ---------- miejsca ----------
{ const [a, b] = startFilmu(), wolne = (x, z) => !W.hits(x, z, 0, 0.35, 1.7), l = [['start gracza', a, b], ['Radek', START.x, START.z], ...UJECIA.flatMap((U) => ['luz', 'ostro'].flatMap((w) => { const k = koniecUjecia(U[w].droga); return [[`${U.id}: koniec, skater`, ...k.skater], [`${U.id}: koniec, Oskar`, ...k.stoi], [`${U.id}: start kamerzysty`, ...zaSkaterem(U[w].droga, 2.6, U.bok * 0.6)]]; }))].filter(([, x, z]) => !wolne(x, z)); ok('wszystkie miejsca misji są wolne', !l.length, l.map(([n]) => n).join(', ')); }

// ---------- teksty i wypłata ----------
{ const Q = await import('../src/misje/film/kwestie.js'), { wyplata } = await import('../src/misje/film/wyplata.js'), ids = [], skutki = new Set(), idz = (q) => { if (Array.isArray(q)) q.forEach(idz); else if (q && typeof q === 'object') { if (q.id) ids.push(q.id); if (q.skutek) skutki.add(q.skutek); Object.values(q).forEach(idz); } }; idz(Object.values(Q)); ok('numery kwestii się nie powtarzają', new Set(ids).size === ids.length, `${ids.length} kwestii`); ok('w tekstach nie ma długich myślników', !/[–—]/.test(JSON.stringify(Q)));
  const kod = readFileSync(new URL('../src/misje/film/film.js', import.meta.url), 'utf8'), bez = [...skutki].filter((s) => !/^t\d$/.test(s) && !kod.includes(`'${s}'`)); ok('każdy skutek odpowiedzi coś robi w misji', !bez.length, bez.join()); ok('komentarze i reakcje są na każdy wynik', ['swietny', 'dobry', 'sredni', 'slaby'].every((k) => Q.KOMENTARZE[k]?.length && Q.OCENY[k] && Q.FINAL[k]) && ['daleko', 'blisko', 'kadr', 'trzesie', 'zaslona'].every((k) => Q.KOMENTARZE[k]));
  const z = (o, j) => wyplata([o, o, o], j).zl; ok('lepszy film to więcej kasy', z(20) < z(50) && z(50) < z(75) && z(75) < z(95), [20, 50, 75, 95].map((o) => `${o}: ${z(o)} zł`).join(', ')); ok('pasująca muzyka i petardy dają więcej kasy', z(80, { wersja: 'ostro', muzyka: 'punk' }) > z(80, { wersja: 'ostro', muzyka: 'bity' }) && z(80, { muzyka: 'bity' }) > z(80, { muzyka: 'punk' }) && z(80, { petardy: 5 }) > z(80)); ok('ściema kosztuje, a pomoc po glebie się opłaca', z(50, { sciema: 'styl' }) < z(50) && z(50, { extra: true }) > z(50)); ok('ostro z bliska płaci więcej niż spokojnie i szeroko', z(80, { wersja: 'ostro', styl: 'blisko', tytul: 0 }) > z(80, { styl: 'szeroko' }) + 20); }
process.exitCode = zle ? 1 : 0; console.log(zle ? `Błędy: ${zle}` : 'Wszystko w porządku');
