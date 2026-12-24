// Test głosów: dane, zgodność z rozkładami i tablicami, decyzje lektora i odtwarzanie na atrapie WebAudio. Nie potrzebuje nagrań ani sieci.
import { execFileSync } from 'node:child_process';
import { LINES, TALKS, REACTIONS, SPOTS, STOPS, line, station, stopAt, stopNext, talkId, layout, pauseOf, count, slug } from '../src/audio/glosy.js';
import { Lektor, metroK, stationK, years, REST, VOICES } from '../src/audio/lektor.js';
import { Voices, hear, names, caption } from '../src/audio/voices.js';
import { BOARDS } from '../src/traffic/lines.js';
import { MetroSim, TRACKS } from '../src/underground/metro-sim.js';
import { StationTraffic, service, PLATFORM } from '../src/underground/dworzec-ruch.js';
import { PLATFORMS, toWorld } from '../src/underground/dworzec-plan.js';
import { P } from '../src/underground/metro-frame.js';

let bad = 0; const ok = (name, good, info = '') => { console.log(`${good ? 'ok  ' : 'BŁĄD'} ${name}${info !== '' ? `: ${info}` : ''}`); if (!good) bad++; };
const seeded = (s) => () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

// ---------- dane ----------
ok('każda kwestia ma tekst i mówcę', [...LINES.values()].every((l) => l.tekst.trim() && l.mowa.trim() && l.kto && [l.wiek].flat()[0] > 0 && l.ton && /^[a-z0-9.-]+$/.test(l.id)), `${LINES.size} kwestii, ${count()} znaków`);
ok('rozmowy: 1–30 kwestii, 1–6 osób, każda coś mówi', TALKS.every((r) => r.kwestie.length >= 1 && r.kwestie.length <= 30 && r.osoby.length <= 6 && r.kwestie.every((q) => r.osoby[q.o]) && r.osoby.every((o, i) => r.kwestie.some((q) => q.o === i)) && /^(rozmowa|telefon|trik)$/.test(r.kiedy)), `${TALKS.length}, w tym ${TALKS.filter((r) => r.gdzie && !SPOTS[r.gdzie]).length} czeka na miejsce`);
ok('kwestia z samym wielokropkiem jest pauzą, nie nagraniem', [...LINES.values()].every((q) => /[\p{L}\d]/u.test(q.mowa)));
ok('rozmówcy stoją osobno, twarzami do środka', TALKS.every((r) => { const l = layout(r, { x: 0, z: 0, ang: 0.4 }).filter(Boolean); return l.every((p, i) => l.every((q, j) => i === j || Math.hypot(p.x - q.x, p.z - q.z) > 0.55) && Math.hypot(p.x, p.z) < 2.2 && (l.length === 1 || Math.cos(p.ang) * -p.x + Math.sin(p.ang) * -p.z > 0)); }));
ok('reakcje na glebę: obie płcie, starsi i młodsi', ['k', 'm'].every((p) => [30, 75].every((w) => REACTIONS.gleba.filter((q) => q.plec === p && w >= q.wiek[0] && w <= q.wiek[1]).length === 1)));
ok('tekst w obcym języku ma tłumaczenie', TALKS.every((r) => r.jezyk === 'pl' || r.kwestie.every((q) => q.pl)));
const tab = BOARDS.filter(([n, to]) => !line('pojazd.linia', n) || !line('pojazd.kierunek', to)); ok('każda tablica tramwaju i autobusu ma tekst', !tab.length, tab.join(' '));
const miss = new Set(); for (let tor = 1; tor <= 8; tor++) for (let n = 0; n < 600; n++) { const k = service(tor, n); for (const w of ['wjazd', 'odjazd', ...(k.late ? ['opoznienie'] : [])]) if (!station(w, k, w === 'wjazd' ? '' : '07:05')) miss.add(`${w} ${k.kind} ${k.to} ${k.via} ${k.late}`); }
ok('każdy kurs Dworca da się zapowiedzieć w całości', !miss.size, [...miss].slice(0, 3).join('; '));
ok('tor i peron w tekście zgodne z planem', Object.entries(PLATFORM).every(([t, p]) => ['wjezdza', 'odjedzie'].every((g) => LINES.get(line(`dworzec.${g}`, t)).tekst.includes(`peronie ${p}`))));
let hours = 0; for (let m = 0; m < 1440; m++) if (!station('odjazd', service(1, 0), `${String(m / 60 | 0).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`)) hours++; ok('każda godzina ma tekst', !hours);
ok('metro zapowiada oba kierunki', TRACKS.every((t) => line('metro.wjazd', t.to) && line('metro.nastepna', t.to)));
ok('każdy przystanek ma tekst', STOPS.every((s) => line('pojazd.przystanek', s[1]) && line('pojazd.nastepny', s[1])));
{ const c = STOPS.find((s) => s[0] === 'tram' && s[1] === 'Centrum' && s[2] > 425), south = (71 * Math.PI) / 180, a = stopNext('tram', c[2], c[3], south, 'Centrum'), b = stopNext('tram', c[2], c[3], south + Math.PI, 'Centrum'); ok('następny przystanek wynika z kierunku jazdy', stopAt('tram', c[2], c[3]) === 'Centrum' && a === 'Hoża' && b === 'Metro Świętokrzyska', `${a} / ${b}`); }
ok('polskie litery w nazwach plików', slug('Żerań Łódź ąęćśźń') === 'zeran-lodz-aecszn');
try { execFileSync(process.execPath, [new URL('./glosy.mjs', import.meta.url).pathname, '--sprawdz'], { stdio: 'pipe' }); ok('docs/glosy.md zgodne z danymi', true); } catch { ok('docs/glosy.md zgodne z danymi', false, 'uruchom node scripts/glosy.mjs'); }

// ---------- lektor ----------
const LEN = (id) => 0.4 + LINES.get(id).mowa.length / 14; // długość przybliżona: 14 znaków na sekundę
function stage({ has = () => true, seed = 5 } = {}) {
  const log = [], r = { log, most: 0, now: [] }; const L = (r.L = new Lektor({ has, rand: seeded(seed), play(job) { const v = { done: false, i: 0, end: L.t + job.ids.reduce((s, id) => s + LEN(id), 0) }; log.push({ t: L.t, key: job.key, ch: job.ch, ids: job.ids, end: v.end }); r.now.push([v, job]); return v; } }));
  r.run = (sec, e, step = 0.05) => { for (let i = 0; i < sec / step; i++) { for (const q of r.now) if (L.t >= q[0].end || !q[1].src(0)) q[0].done = true; r.now = r.now.filter((q) => !q[0].done); r.most = Math.max(r.most, r.now.length); const w = typeof e === 'function' ? e(step) : e; L.update(step, { actors: [], ...w }); } return r; }; return r;
}
const [mx, mz] = P(40, 5), onMetro = { x: mx, y: -14.5, z: mz };
{
  const S = new MetroSim(), late = [], r = stage().run(1200, (dt) => { S.update(dt, null); return { me: onMetro, metro: S }; }), at = r.log.filter((q) => q.key.startsWith('metro.wjazd'));
  const T = new MetroSim(); let i = 0; for (let t = 0; t < 1200; t += 0.05) { T.update(0.05, null); while (i < at.length && at[i].t <= t) { const n = +at[i].key.at(-1), w = T.next(n, 1)[0]; if (w < 5 || w > 21 || !at[i].ids[0].includes(slug(T.trains[n].to))) late.push(w); i++; } }
  ok('metro: każdy wjazd zapowiedziany przed pociągiem i dla właściwego kierunku', at.length >= 15 && !late.length, `${at.length} w 20 min ${late.map((v) => v.toFixed(1)).join(' ')}`);
  ok('metro: następna stacja przy otwartych drzwiach', r.log.filter((q) => q.key.startsWith('stacja')).length >= 14); const g = r.log.filter((q) => q.key.startsWith('metro.ogolne')); ok('metro: komunikaty ogólne rzadko i różne', g.length > 1 && g.length <= 8 && g.every((q, i) => !i || (q.key !== g[i - 1].key && q.t - g[i - 1].t >= REST.notice)), g.length);
  ok('jedne głośniki mówią jedno naraz', ['metro', 'sklad0', 'sklad1'].every((c) => { const l = r.log.filter((q) => q.ch === c); return l.every((q, i) => !i || q.t >= l[i - 1].end - 0.2); }));
}
const [wx, wz] = toWorld(-45, PLATFORMS[0].c), onPeron = { x: wx, y: -9.4, z: wz };
{
  let clock = 0; const S = new StationTraffic(0, () => 1766577600 + clock), wrong = [], hour = [], r = stage(), said = r.L.play; r.L.play = (job) => { const m = /^odjazd(\d):(\d+)$/.exec(job.key); if (m) { const k = service(+m[1], +m[2]), [h, min] = S.board(k.tor).find((b) => b.n === k.n).at.split(':'); if (!job.ids.includes(line('dworzec.godzina', h)) || (min !== '00' && !job.ids.includes(line('dworzec.minuta', min)))) hour.push(job.key); } return said(job); };
  r.run(2400, (dt) => { clock += dt; S.update(dt); return { me: onPeron, dworzec: S }; }); const l = r.log.filter((q) => q.ch === 'dworzec'), talk = l.reduce((s, q) => s + q.end - q.t, 0) / 2400, own = PLATFORMS[0], runs = l.filter((q) => /^wjazd/.test(q.key)), left = l.filter((q) => /^odjazd/.test(q.key));
  for (const q of l) { const m = /^(wjazd|odjazd|opoznienie)(\d):(\d+)$/.exec(q.key); if (m && !q.ids.includes(line('dworzec.do', service(+m[2], +m[3]).to))) wrong.push(q.key); }
  ok('Dworzec: zapowiedzi zgodne z rozkładem', runs.length > 10 && !wrong.length, `w 40 min ${runs.length} wjazdów, ${left.length} odjazdów, ${l.filter((q) => /^opozn/.test(q.key)).length} opóźnień`); ok('Dworzec: godzina jak na tablicy', left.length > 5 && !hour.length, hour.join(' '));
  ok('Dworzec: własny peron ma pierwszeństwo', runs.filter((q) => [own.n, own.s].includes(+q.key[5])).length >= 14); ok('Dworzec: głośniki nie mówią bez przerwy', talk < 0.75, `${Math.round(talk * 100)}% czasu`); const times = l.filter((q) => /:\d+$/.test(q.key)).map((q) => q.key); ok('Dworzec: każda zapowiedź raz', new Set(times).size === times.length);
  const jump = stage().run(20, (dt) => { S.update(dt); return { me: onPeron, dworzec: S }; }), n = jump.log.length; jump.L.update(5, { me: { x: 0, y: 0, z: 0 }, dworzec: S, actors: [] }); jump.L.queue.length = 0; S.clock += 137; S.settle(true); jump.run(0.3, { me: onPeron, dworzec: S }); ok('Dworzec: po przerwie bez zaległych zapowiedzi', jump.log.slice(n).every((q) => !/^(wjazd|odjazd)/.test(q.key)));
}
const man = (x, z, w, age, clip = 'talk', more = {}) => ({ live: true, x, y: 0, z, ang: Math.atan2(-z, -x), clip, talk: null, who: { woman: w, age }, ...more });
// Scena ustawiona jak przez aktorzy.js.
const talk = (id) => TALKS.find((r) => r.id === id), T19 = talk('19'), put = (r, p) => { const l = layout(r, p), who = r.osoby.map((o, i) => ({ live: true, x: l[i]?.x ?? p.x, y: p.y ?? 0, z: l[i]?.z ?? p.z, ang: 0, clip: 'listen', talk: null, who: { woman: o.plec === 'k', age: 0.4 } })); return { x: p.x, y: p.y ?? 0, z: p.z, scene: r, used: who, cast: () => who }; };
{
  const S = SPOTS.lessi, me = { x: S.x + 4, y: 0, z: S.z }, st = put(talk('32'), S), r = stage(), wrong = [], speakers = new Set(); let l;
  const play = r.L.play; r.L.play = (job) => { const v = play(job); l ??= [v, job]; return v; };
  for (let i = 0; i < 4000 && !(l && l[0].done); i++) { r.run(0.05, { me, stages: [st] }); if (l && !l[0].done) { l[0].i = Math.min(l[1].ids.length - 1, Math.floor((r.L.t - r.log[0].t) / 2)); r.L.look(); const n = l[1].turn(l[0].i); speakers.add(n); st.used.forEach((a, k) => { if (!a.talk || a.talk.says !== (k === n) || (k !== n && a.talk.mate !== st.used[n]) || (k === n && a.talk.mate === a)) wrong.push(l[0].i); }); } }
  ok('scena pięciu osób: mówi jedna, reszta na nią patrzy', !wrong.length && speakers.size === 5, wrong.slice(0, 4).join()); r.run(0.3, { me, stages: [st] }); ok('po rozmowie nikt nie ma a.talk', st.used.every((a) => a.talk === null));
  const q = stage().run(2400, { me, stages: [put(T19, S)] }).log; ok('ta sama scena wraca dopiero po długiej przerwie', q.length === 3 && q.every((v, i) => !i || v.t - q[i - 1].t >= REST.same), q.length);
  const L = new Lektor({ has: () => true, play: null, rand: seeded(2) }); L.t = 5000; const order = []; for (let i = 0; i < 4; i++) { const q = L.pick('lessi', true); order.push(q?.id); if (q) L.said.set(q.id, L.t); } ok('miejsce: najpierw wszystkie inne rozmowy, potem przerwa', new Set(order.slice(0, 3)).size === 3 && order[3] === undefined, order.slice(0, 3).join());
  L.said.clear(); ok('sceny nocne tylko nocą', L.pick('lessi', false)?.id === '19');
  const hard = L.files(talk('32')); L.mild = true; const soft = L.files(talk('32')), diff = soft.map((id, i) => i).filter((i) => soft[i] !== hard[i]); ok('„Bez przekleństw” podmienia tylko ostre kwestie', TALKS.every((r) => L.files(r)) && diff.length > 0 && diff.every((i) => soft[i] === `${hard[i]}.czysta` && LINES.get(soft[i]).tekst === talk('32').kwestie[i].zamiast && LINES.get(soft[i]).mowca === LINES.get(hard[i]).mowca), `${diff.length} z ${hard.length}`);
  const two = [man(3, 0, false, 0.24, 'idle'), man(3.8, 1, false, 0.25, 'idle')], tr = stage(), s2 = { state: 'roll', score: 0, v: 3 }, e2 = { me: { x: 0, y: 0, z: 0 }, board: true, skater: s2, actors: two }; tr.run(30, e2); const before = tr.log.length; s2.score = 400; tr.run(3, e2); ok('udany trik uruchamia rozmowę chłopaków', !before && tr.log[0]?.key === '30', tr.log[0]?.key);
  ok('telefon tylko u rozmawiającego', !stage().run(100, { me: { x: 0, y: 0, z: 0 }, actors: [man(4, 0, true, 0.45, 'walkW')] }).log.length && stage().run(100, { me: { x: 0, y: 0, z: 0 }, actors: [man(4, 0, true, 0.45, 'walkCall')] }).log[0]?.key === '29');
  ok('wiek postaci w latach', years(0.1) < 12 && years(0.3) > 20 && years(0.3) < 30 && years(0.9) > 65);
}
// Gleby: gracz przewraca się co 20 s przed czterema świadkami.
{
  const crowd = [man(4, 0, true, 0.9, 'idle'), man(-5, 1, true, 0.4, 'idle'), man(0, 6, false, 0.4, 'idle'), man(1, -6, false, 0.9, 'idle')], fall = (r, actors, n) => { const sk = { state: 'roll', score: 0, v: 3 }, e = { me: { x: 0, y: 0, z: 0 }, board: true, skater: sk, actors }, at = []; for (let i = 0; i < n; i++) { sk.state = 'roll'; r.run(17, e); sk.state = 'bail'; at.push(r.L.t); r.run(3, e); } return at; };
  { const s = stage({ seed: 2 }), e = { me: { x: 0, y: 0, z: 0 }, board: false, skater: null, actors: crowd, falls: 3 }; s.run(5, e); const none = s.log.length; for (let i = 0; i < 6; i++) { e.falls++; s.run(16, e); } ok('gleba z licznika sesji, także gdy gracz jest już pieszo', !none && s.log.filter((q) => q.key === 'reakcja0').length >= 2); }
  const r = stage(), at = fall(r, crowd, 200), l = r.log.filter((q) => q.key.startsWith('reakcja')), first = l.filter((q) => q.key === 'reakcja0'), per = at.map((t) => l.filter((q) => q.t >= t && q.t < t + 5).length), share = per.filter(Boolean).length / 200, two = per.filter((v) => v === 2).length / 200;
  ok('gleba: reaguje większość, nie każda; czasem dwie osoby', share > 0.5 && share < 0.8 && two > 0.05 && two < 0.4 && Math.max(...per) <= 2, `${Math.round(share * 100)}%, dwie osoby ${Math.round(two * 100)}%`); const wait = first.map((q) => q.t - at.findLast((t) => t <= q.t)); ok('gleba: opóźnienie 0,5–1,5 s', Math.min(...wait) >= 0.45 && Math.max(...wait) <= 1.75, `${Math.min(...wait).toFixed(2)}–${Math.max(...wait).toFixed(2)} s`);
  const type = (a) => { const s = stage(); fall(s, [a], 12); const t = s.log.map((q) => LINES.get(q.ids[0]).mowca.slice(8)); return new Set(t).size === 1 ? t[0] : t.join(); }; ok('gleba: płeć i wiek świadka zgodne z głosem', type(crowd[0]) === 'starsza-pani' && type(crowd[1]) === 'kobieta' && type(crowd[2]) === 'mezczyzna' && type(crowd[3]) === 'starszy-pan'); const back = stage(); fall(back, [man(6, 0, false, 0.4, 'idle', { ang: 0 }), man(3, 0, false, 0.1, 'idle')], 30); ok('gleba: milczy ten, kto stoi tyłem, i dziecko', !back.log.length);
  const D = new Lektor({ has: () => true, play: null, rand: seeded(9) }), ids = Array.from({ length: 8 }, (_, i) => `w${i}`), seq = Array.from({ length: 80 }, () => D.draw('t', ids)); ok('wariant wraca dopiero po wszystkich innych', Array.from({ length: 10 }, (_, i) => new Set(seq.slice(i * 8, i * 8 + 8)).size).every((n) => n === 8) && seq.every((v, i) => !i || v !== seq[i - 1]));
}
{
  const c = STOPS.find((s) => s[0] === 'tram' && s[1] === 'Centrum'), t = { id: 1, door: 0, wait: 10, board: 0, x: c[2], z: c[3], ang: (71 * Math.PI) / 180 }, r = stage(), e = { me: { x: c[2] + 4, y: 0, z: c[3] }, traffic: { trams: [t], cars: [] } }; r.run(0.5, e); t.door = 1; r.run(6, e); t.door = 0; r.run(3, e);
  ok('tramwaj: linia, kierunek i przystanek przy otwarciu drzwi, raz', r.log.length === 1 && r.log[0].ids[0] === line('pojazd.linia', BOARDS[0][0]) && r.log[0].ids[1] === line('pojazd.kierunek', BOARDS[0][1]) && r.log[0].ids.includes('pojazd.przystanek.centrum'));
  const all = stage(), S = new MetroSim(), many = Array.from({ length: 6 }, (_, i) => ({ ...t, id: i + 2, door: i % 2 })), fan = [man(e.me.x + 3, e.me.z, true, 0.9, 'idle'), man(e.me.x - 3, e.me.z, false, 0.4, 'idle')], sk = { state: 'roll', score: 0, v: 2 }; for (const a of fan) a.ang = a.x > e.me.x ? Math.PI : 0;
  all.run(400, (dt) => { S.update(dt, null); if (Math.floor(all.L.t / 7) !== all.k) { all.k = Math.floor(all.L.t / 7); for (const v of many) v.door = 1 - v.door; sk.state = all.k % 3 ? 'roll' : 'bail'; } return { ...e, board: true, skater: sk, actors: fan, traffic: { trams: many, cars: [] }, metro: S }; }); ok('najwyżej trzy głosy naraz', all.most <= VOICES && all.most > 0, all.most);
  t.door = 0; const half = stage({ has: (id) => id !== line('pojazd.kierunek', BOARDS[0][1]) }); half.run(0.5, e); t.door = 1; half.run(3, e); ok('brak części zdania = cisza', !half.log.length); ok('bez nagrań lektor milczy', !stage({ has: () => false }).run(600, (dt) => { S.update(dt, null); return { me: onMetro, metro: S }; }).log.length);
}
ok('głośniki słychać tylko na stacji', metroK(onMetro) === 1 && metroK({ ...onMetro, y: 0 }) === 0 && metroK({ x: 0, y: -14, z: 0 }) === 0 && stationK(onPeron) === 1 && stationK({ x: 300, y: 0, z: 0 }) === 0);

// ---------- dymki ----------
{
  const { arrange, linger, project, away, watched, Dymki } = await import('../src/ui/dymki.js'), W = 1280, H = 720; let clash = 0, off = 0, n = 0; const rnd = seeded(5);
  for (let i = 0; i < 4000; i++) { const l = [0, 1].map(() => ({ ax: rnd() * W, ay: 150 + rnd() * 450, w: 170 + rnd() * 190, h: 40 + rnd() * 70, d: 2 + rnd() * 18 })); arrange(l, W, H); const [a, b] = l; n++; if (Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x) > 1 && Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y) > 1) clash++; if (l.some((q) => q.x < 0 || q.x + q.w > W || q.y < 0 || q.y + q.h > H)) off++; }
  ok('dwa dymki się nie zasłaniają i mieszczą na ekranie', !clash && !off, `${clash} zderzeń, ${off} poza ekranem z ${n}`);
  ok('zapas na doczytanie jest krótki i dłuższy dla szybkich kwestii', linger(20, 3) === 0.6 && linger(120, 5) > 1.5 && linger(157, 3) <= 1.8);
  const I = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1], cam = { matrixWorldInverse: { elements: I }, projectionMatrix: { elements: [1, 0, 0, 0, 0, 1.78] } }, p = project(cam, { x: 1, y: 1, z: -5 }, W, H), q = project(cam, { x: -1, y: 0, z: 5 }, W, H); ok('rzut głowy: w prawo i w górę, za plecami poza kadrem', p.x > W / 2 && p.y < H / 2 && p.front && !q.front && !q.right);
  { let seen = true, flips = 0; for (let i = 0; i < 400; i++) { const now = watched(seen, 0.56 + 0.1 * Math.sin(i * 0.7), 18 + 1.8 * Math.sin(i * 0.31)); if (now !== seen) flips++; seen = now; } ok('dymek nie miga na granicy patrzenia i odległości', flips <= 1, `${flips} zmian`); ok('dymek tylko, gdy patrzymy na rozmówców', watched(false, away(p, W, H), 5) && !watched(true, away(q, W, H), 5) && !watched(false, 0.1, 30) && !watched(true, 0.9, 5)); }
  const hid = (x, z) => Dymki.prototype.hidden.call({ blocked: (a) => Math.abs(a - 5) < 0.25 }, { x: 0, y: 1.6, z: 0 }, { x, y: 1.6, z }); ok('ściana chowa dymek, a brak ściany nie', hid(9, 0) && !hid(4, 0) && Dymki.prototype.hidden.call({ blocked: () => false }, { x: 0, y: 1.6, z: 0 }, { x: 1, y: -12, z: 0 }));
}

// ---------- okrzyki ----------
{
  const run = (mild, spec, after = () => 0) => {
    const said = [], rnd = seeded(11); let live = null, over = 0; const L = new Lektor({ has: (id) => LINES.has(id), rand: rnd, play: (job) => { if (job.shout) { if (live && !live.done) over++; live = { done: false, end: L.t + 1.4, open: 0.5 }; said.push([job.ids[0], job.shout, L.t]); return live; } return { done: true }; } }); L.mild = mild; let leaps = 0;
    for (let i = 0; i < 6000; i++) { if (live && L.t >= live.end) live.done = true; const who = spec(i, rnd), actors = []; if (i % 30 === 0) for (const w of who) { leaps++; actors.push({ live: true, x: 2, y: 0, z: 0, ang: 0, clip: 'idle', talk: null, who: w, dodge: { stage: 'go', T: { v: 6 } } }); } L.update(0.1, { me: { x: 0, y: 0, z: 0 }, board: true, v: 6, actors, skater: { state: 'ride', score: after(i), v: 6 }, falls: 0 }); }
    return { said, over, leaps };
  }, crowd = (i, r) => [{ woman: r() < 0.5, age: 0.24 + r() * 0.76 }], A = run(false, crowd), M = run(true, crowd), kid = run(false, () => [{ woman: false, age: 0.1 }]), F = run(false, (i, r) => [{ woman: r() < 0.5, age: 0.28 }], (i) => i * 50), nr = (id) => +id.split('.')[1];
  ok('okrzyki: woła większość odskakujących blisko, nigdy dwie osoby naraz', !A.over && A.said.length > 0.5 * A.leaps, `${A.said.length} z ${A.leaps}`); ok('okrzyk nie wraca od razu', A.said.every(([id, , t], i) => !A.said.slice(0, i).some(([b, , u]) => nr(b) === nr(id) && t - u < 13)));
  ok('okrzyk pasuje do płci, a „zawał” wołają tylko starsze kobiety', A.said.every(([id, a]) => { const l = LINES.get(id); return (l.plec === 'k') === a.who.woman && (nr(id) !== 4 || (a.who.woman && a.who.age > 0.7)) && (nr(id) !== 7 || a.who.woman); })); ok('dzieci nie wołają, bez triku nikt nie chwali', !kid.said.length && !A.said.some(([id]) => nr(id) === 8) && F.said.some(([id]) => nr(id) === 8));
  ok('„Bez przekleństw” podmienia okrzyki', M.said.length > 60 && M.said.every(([id]) => !/kurwa|pierdol|debil/i.test(LINES.get(id).tekst)) && A.said.some(([id]) => /kurwa/i.test(LINES.get(id).tekst)));
  const T = TALKS.find((r) => r.id === '57'); ok('ukraińska kwestia ma osobno tekst i tłumaczenie', caption({ scene: true, ids: ['rozmowa.57.01'] }, 0).pl === T.kwestie[0].pl && caption({ scene: true, ids: ['rozmowa.57.01.czysta'] }, 0).pl === T.kwestie[0].zamiastPl);
}

// ---------- odtwarzanie ----------
{
  const me = { x: 0, y: 0, z: 0, yaw: 0 }, a = hear({ x: 3, y: 1.6, z: 0, reach: 20 }, me), b = hear({ x: -9, y: 1.6, z: 0, reach: 20 }, me); ok('głos z prawej i bliższy głośniejszy', a.pan > 0.3 && b.pan < -0.3 && a.g > b.g * 1.5 && hear({ x: 25, y: 1.6, z: 0, reach: 20 }, me).g === 0 && hear({ x: 1, y: -8, z: 0, reach: 20 }, me).g === 0);
  const param = () => ({ value: 0, setTargetAtTime(v) { this.value = v; } }), made = [], ctx = { currentTime: 0, decodeAudioData: async (d) => (d.bad ? Promise.reject(new Error('zły plik')) : { duration: 2 }) }, node = (kind) => { const n = { kind, gain: param(), pan: param(), frequency: param(), connect: (to) => { n.to = to; return to; }, disconnect() { n.off = true; }, start: (t) => { n.at = t; }, stop: (t) => { n.cut = t; } }; made.push(n); return n; };
  for (const k of ['BufferSource', 'Gain', 'StereoPanner', 'BiquadFilter']) ctx[`create${k}`] = () => node(k); const room = node('room'), bus = node('bus'), sound = { ctx, mixer: { bus: { glosy: bus }, room } }, seen = [], S = new MetroSim(); let asked = 0; const wait = () => new Promise((r) => setTimeout(r, 0));
  const urls = Object.fromEntries([...LINES.keys()].map((id) => [`/glosy/${id}.mp3`, id])), V = new Voices(sound, names({ ...urls, '/glosy/obcy.mp3': 'x' }), { rand: seeded(3), get: async () => { asked++; return {}; }, show: (q, j) => seen.push([q, j]) }), run = async (V, n, e) => { for (let i = 0; i < n; i++) { ctx.currentTime += 0.05; V.update(0.05, { yaw: 0, dworzec: null, metro: null, actors: [], ...e() }); if (V.playing.size) await wait(); } };
  ok('spis plików pomija nieznane nazwy', V.files.size === LINES.size && sound.mixer.voices === true); ok('nic nie wczytuje się przed potrzebą', asked === 0); await run(V, 4000, () => { S.update(0.05, null); return { me: onMetro, metro: S }; });
  const src = made.filter((n) => n.kind === 'BufferSource'); ok('zapowiedzi grają i sprzątają po sobie', src.length > 4 && V.playing.size <= VOICES && asked < 12, `${src.length} części, ${asked} wczytanych`); ok('napis pojawia się i znika', seen.some(([q]) => q?.tekst.includes('Kabaty')) && seen.some(([q]) => q === null));
  const W = new Voices(sound, names(urls), { get: async () => ({ bad: true }) }), T = new MetroSim(); await run(W, 3000, () => { T.update(0.05, null); return { me: onMetro, metro: T }; }); ok('uszkodzone pliki: cisza bez błędu', W.playing.size <= 1 && W.files.size < LINES.size);
  // Gracz odchodzi w trakcie rozmowy: głos cichnie, a źródło nie jest ucinane w środku kwestii.
  const L = SPOTS.lessi, st = put(T19, L), G = new Voices(sound, names(urls), { rand: seeded(3), get: async () => ({}) }), pos = { x: L.x + 3, y: 0, z: L.z }; made.length = 0; for (let i = 0; i < 400 && !made.length; i++) await run(G, 1, () => ({ me: pos, stages: [st] })); const live = [...G.playing][0], start = ctx.currentTime; await run(G, 20, () => ({ me: pos, stages: [st] })); const loud = live.parts[0].g.gain.value; pos.x += 60; await run(G, 5, () => ({ me: pos, stages: [st] })); const quiet = live.parts[0].g.gain.value, alive = !live.done && ctx.currentTime - start < 2; await run(G, 120, () => ({ me: pos, stages: [st] }));
  ok('odejście gracza wycisza rozmowę bez urwania słowa', loud > 0.1 && quiet === 0 && alive && live.done && live.parts[0].s.cut === undefined, `${loud.toFixed(2)} → ${quiet}`);
  // Powrót: rozmowa leci dalej od następnej kwestii i dochodzi do końca; kwestie po kolei, bez nakładania.
  const over = Math.min(0, ...T19.kwestie.map((q) => q.pauza ?? 0)) - 1e-6; // najmocniejsze zamierzone wejście w słowo
  pos.x -= 60; for (let i = 0; i < 1200 && G.lektor.held.size + G.playing.size; i++) await run(G, 1, () => ({ me: pos, actors: st.used, stages: [st] })); const texts = made.filter((n) => n.kind === 'BufferSource').map((n) => n.at); ok('po powrocie rozmowa idzie dalej do końca, kwestie nie nachodzą na siebie', texts.length >= T19.kwestie.length && texts.length <= T19.kwestie.length + 2 && texts.every((t, i) => !i || t >= texts[i - 1] + 2 + over), `${texts.length} z ${T19.kwestie.length}`);
  // Rozmowa 50 z montażem: odstępy co do kilku setnych sekundy, także ujemne, czyli wchodzenie w słowo.
  { const r = talk('50'), p = SPOTS['metro-centrum'], s50 = put(r, p), Q = new Voices(sound, names(urls), { rand: seeded(3), get: async () => ({}) }), at = { x: p.x + 3, y: p.y, z: p.z }; made.length = 0; for (let i = 0; i < 1600; i++) await run(Q, 1, () => ({ me: at, stages: [s50] })); const l = made.filter((n) => n.kind === 'BufferSource').slice(0, 16).map((n) => n.at), off = l.slice(1).map((t, i) => Math.abs(t - l[i] - 2 - pauseOf(r, i + 1))); ok('przerwy i wchodzenie w słowo jak w montażu', l.length === 16 && Math.max(...off) < 0.06 && r.kwestie.some((q) => q.pauza < 0), `najwięcej ${Math.max(...off).toFixed(3)} s`); }
  { const s = put(talk('19'), L), Q = new Voices(sound, names(urls), { rand: seeded(3), get: async () => ({}) }), at = { x: L.x + 3, y: 0, z: L.z }, step = () => run(Q, 1, () => ({ me: at, stages: [s] })); while (![...Q.playing][0]?.parts.length) await step(); Q.lektor.soften(true); const job = [...Q.playing][0].job; ok('przełącznik działa w trwającej rozmowie', job.ids[0] === 'rozmowa.19.01' && job.ids[2] === 'rozmowa.19.03.czysta' && job.ids.length === talk('19').kwestie.length); }
  G.lektor.mild = true; ok('napis w wersji bez przekleństw', caption({ scene: true, ids: G.lektor.files(talk('50')) }, 0).tekst.includes(talk('50').kwestie[0].zamiast));
}
console.log(bad ? `\n${bad} błędów` : '\nGłosy: wszystko dobrze'); process.exit(bad ? 1 : 0);
