// Kto, co i kiedy mówi: kolejki zapowiedzi, dobór rozmówców z tłumu, przerwy i pamięć, żeby nic się nie powtarzało w kółko. Bez DOM i WebAudio.
// Odtwarzanie dostaje z zewnątrz: play(zlecenie) → { done, stop() }. Zlecenie: { key, ch, ids, src(i), until, room }; src(i) daje { x, y, z, reach } dla głosu
// w przestrzeni, { k } dla głośników stacji (głośność 0–1) albo null, gdy mówiącego już nie ma (wtedy głos kończy kwestię i milknie).
import { TALKS, SPOTS, REACTIONS, line, variants, talkFiles, reactionFiles, SHOUTS, shoutFile, pauseOf, station, stopAt, stopNext } from './glosy.js';
import { years, fits, anywhere, match, tongue, zoned, zoneOf, kindOf, suits } from './grupy.js';
import { SCENKI } from '../data/scenki.js';

const METRO_CITY = 0.4; // część rozmów o metrze, która pada poza stacją
import { Wiec } from './wiec.js';
import { ST, P as metroAt } from '../underground/metro-frame.js';
import { TRAIN } from '../underground/metro-sim.js';
import { DWELL, PLATFORM } from '../underground/dworzec-ruch.js';
import { U0, U1, PLATFORMS } from '../underground/dworzec-plan.js';
import { toLocal } from '../landmarks/dworzec-hala.js';
import { BOARDS } from '../traffic/lines.js';

export { years };
export const VOICES = 9, CHATS = 4, REST = { talk: [8, 20], group: [40, 58], quick: [8, 15], short: 25, walk: [12, 25], lull: 1.2, start: 16, early: 30, clear: 3, met: 20, brief: 45, react: 14, back: 900, chance: 0.65, second: 0.3, same: 900, soon: 210, hear: 14, notice: 150, tannoy: 9, shout: 0.5, echo: 14, praise: 4 }; // najwięcej głosów naraz; przerwy w sekundach; CHATS = najwięcej rozmów grup naraz; quick = przerwa między dwiema krótkimi rozmowami tej samej grupy stojącej lub siedzącej, short = do tylu sekund nagrania rozmowa jest krótka; group i walk = przerwa grupy stojącej i idącej pary, lull = odstęp między początkami rozmów różnych grup; start = z ilu metrów zaczyna grupa stojąca, early = zbliżająca się para (jeszcze niesłyszalna), clear = bliżej siebie nie mówią dwie grupy, met = od tej odległości gracz coś słyszy, brief = tyle czeka przerwana rozmowa idących; same = najwcześniejsza powtórka; soon = najwcześniejsza powtórka tam, gdzie nic innego nie pasuje; chance = jak często ktoś komentuje glebę, second = jak często odzywa się druga osoba; shout = cisza po okrzyku, echo = najwcześniejsza powtórka tego samego okrzyku, praise = tyle po triku młodzi chwalą; back = tak długo przerwana rozmowa czeka na powrót gracza
const SOFT = [0.5, 0.4, 0.32], CHANNELS = ['ludzie', 'ludzie2', 'ludzie3', 'ludzie4', 'ludzie5'], KEYS = new Map(SCENKI.filter((S) => S.rozmowa).map((S) => [S.rozmowa, S])); // SOFT = głośność drugiej, trzeciej i czwartej rozmowy; KEYS = rozmowy scenek
const PRAISE = 8; // „O, ładnie!”: tylko młodzi i tylko tuż po triku
const clamp = (v) => Math.max(0, Math.min(1, v)), beyond = (v, a, b) => Math.max(0, a - v, v - b);
// Świadek widzi gracza, gdy jest przed nim (150° w bok od kierunku patrzenia włącznie z ruchem głowy).
const sees = (a, me) => dist(a, me) < 2.5 || Math.cos(Math.atan2(me.z - a.z, me.x - a.x) - a.ang) > -0.25;
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), onCall = (a) => /^(walkCall|call)$/.test(a.clip), busy = (a) => !!a.talk && !a.talk.hum, gap = (q, p) => Math.min(...q.cast.map((a) => dist(a, p)));

// Jak dobrze słychać głośniki stacji w tym miejscu.
export function metroK(me) { if (me.y > -6) return 0; const [s, t] = ST(me.x, me.z); return clamp(1 - Math.hypot(beyond(s, -60, 145), beyond(t, -26, 26)) / 30); }
export function stationK(me) { const [u, v] = toLocal(me.x, me.z); if (me.y < -2.5) return clamp(1 - Math.hypot(beyond(u, U0, U1), beyond(v, -42, 42)) / 30); return me.y > 9 ? 0 : 0.6 * clamp(1 - Math.hypot(beyond(u, -37, 33.7), beyond(v, -25, 25)) / 10); }

// Usta (źródło głosu) i głowa (dymek: `top` = tuż nad włosami); siedzący jest niżej.
const low = (a) => (/^sit/.test(a.clip ?? '') ? 0.43 : /^(lotus|hug|lean)$/.test(a.clip ?? '') ? 0.88 : 0), mouthOf = (a) => ({ x: a.x, y: a.y + (1.55 - low(a)) * (a.tall ?? 1), z: a.z, reach: 24 });
const head = (a) => { const y = a.y + (1.62 - low(a)) * (a.tall ?? 1); return { x: a.x, y, z: a.z, top: y + 0.26 }; };
export class Lektor {
  constructor({ play, has, rand = Math.random, memory = null, month = new Date().getMonth() + 1 }) { this.month = month; this.metroAt = [0, 0]; this.play = play; this.has = has; this.rand = rand; this.t = 0; this.tick = 0; this.queue = []; this.live = []; this.said = new Map((memory?.ages() ?? []).map(([id, s]) => [id, -s])); this.memory = memory; this.final = memory?.last?.(); this.stand = new Map(); this.seen = new Map(); this.free = {}; this.calm = 6; this.react = 0; this.old = null; this.bags = new Map(); this.pairs = new Set(); this.held = new Map(); this.leaps = new WeakSet(); this.wiec = new Wiec(this); this.where = new Map(); this.lull = 0; this.front = null; this.tried = new Map(); this.bits = new Map(); this.booked = new Map(); this.sets = new Map(); this.pace = 0; this.secs = new Map(); this.cried = -9; this.nice = -99; this.mild = false; }
  ago(key) { return this.t - (this.said.get(key) ?? -1e9); }
  // Jak dawno gracz słyszał choć kawałek tej rozmowy.
  fresh(id) { return Math.min(this.ago(id), this.t - (this.tried.get(id) ?? -1e9)); }
  // Zlecenie przechodzi tylko wtedy, gdy są wszystkie nagrania; pri: większe idzie pierwsze, until: później już nie ma sensu.
  add(job) { if (!job.ids?.length || !job.ids.every((id) => id && this.has(id)) || this.queue.some((q) => q.key === job.key)) return false; this.queue.push({ pri: 1, ...job }); return true; }
  // Zmiana stanu pod kluczem: true tylko w chwili przejścia. Pierwszy odczyt i powrót po przerwie nie liczą się, żeby nie nadrabiać zaległości.
  turned(key, now) { const q = this.seen.get(key); this.seen.set(key, { now, t: this.t }); return !!q && this.t - q.t < 1.5 && q.now !== now; }

  // e: { me: {x, y, z}, flying, board, v, metro, dworzec, traffic (Traffic), actors, skater }
  update(dt, e) {
    this.t += dt; this.tick += dt; if (this.tick < 0.1) return; this.tick = 0; this.e = e;
    for (const q of this.live) if (q.talk) this.listen(q, e.me);
    this.live = this.live.filter((q) => { if (!q.v.done) return true; if (q.talk) { if (q.known) this.bits.delete(q.key); else if (q.heard) this.bits.set(q.key, q.heard); } if (q.v.held === undefined && q.talk && !q.known) this.forget(q.key, q.was); if (q.v.held !== undefined) this.held.set(q.key, { walk: !!q.team?.walk, from: q.v.gave ? this.t + 15 : 0, was: q.was, heard: q.heard, known: q.known, place: q.place, i: q.v.held, t: this.t, team: q.team, at: q.at, who: q.who }); this.free[q.ch] = this.t + (q.lull ?? (q.scene ? 0 : q.shout ? REST.shout : 1.2)); if (q.shout) this.cried = this.t; const [a, b] = this.pauseAfter(q), rest = this.t + a + this.rand() * (b - a); if (q.team) Object.assign(q.team, { rest, spoke: true, next: null }); else if (q.place) { const g = this.stand.get(q.place); if (g) g.rest = rest; else this.stand.set(q.place, { rest }); } if (!q.team && q.scene) this.calm = Math.max(this.calm, REST.talk[0] + this.rand() * (REST.talk[1] - REST.talk[0])); return false; });
    if (e.metro) this.metro(e); if (e.dworzec) this.dworzec(e); if (e.traffic && !e.flying) this.vehicles(e); if (!e.flying) this.people(e); if (e.patelnia) this.wiec.update(e);
    this.queue = this.queue.filter((q) => q.until > this.t); this.look();
    for (const q of [...this.queue].sort((a, b) => b.pri - a.pri)) {
      if (this.live.length >= VOICES - (q.pri > 2 ? 0 : 2)) break; /* dwa miejsca zawsze dla reakcji i zapowiedzi */ if ((q.from ?? 0) > this.t || this.live.some((v) => v.ch === q.ch) || (this.free[q.ch] ?? 0) > this.t) continue;
      if (!q.src(0)) continue; this.queue.splice(this.queue.indexOf(q), 1); if (!q.again) q.was = this.said.get(q.key); this.said.set(q.key, this.t); if (q.group) this.said.set(q.group, this.t); if (q.scene && !q.again) { this.final = q.key; if (q.talk.metro) this.metroAt[q.cast[0].y < -3 ? 0 : 1]++; } if (q.scene) this.where.set(q.key, { x: q.cast[0].x, z: q.cast[0].z }); q.v = this.play(q); this.live.push(q);
    }
  }
  // Niedosłuchana rozmowa wraca do stanu sprzed odtworzenia.
  forget(key, was) { if (was === undefined) this.said.delete(key); else this.said.set(key, was); }
  // Rozmowa liczy się jako usłyszana, gdy gracz był blisko przez ponad połowę kwestii; urwana na początku może wrócić.
  listen(q, me) {
    if (q.v.done || q.v.loud === false || !me) return; const d = gap(q, me); if (d < REST.met) { q.met = true; this.tried.set(q.key, this.t); }
    if (q.known || d > REST.hear || Math.abs(q.cast[0].y - me.y) > 4) return; (q.heard ??= new Set(this.bits.get(q.key))).add(q.v.i ?? 0);
    if (q.heard.size > q.talk.kwestie.length / 2) { q.known = true; this.memory?.add(q.key); }
  }
  metro(e) {
    const k = metroK(e.me), S = e.metro; if (!k) return; const pa = () => { const v = metroK(this.e.me); return v ? { k: v } : null; };
    S.trains.forEach((q, i) => {
      const wait = S.next(i, 1)[0], inside = (j) => { const [x, z] = metroAt(q.s, q.t); return q.on ? { x: this.near(x, e.me.x), y: -14.5, z: this.near(z, e.me.z), reach: 34, train: j } : null; };
      if (this.turned(`m${i}`, wait > 0 && wait < 20)) { if (wait > 12) this.add({ key: `metro.wjazd${i}`, ch: 'metro', pri: 3, ids: [line('metro.wjazd', q.to)], src: pa, until: this.t + 5, room: true }); }
      if (this.turned(`d${i}`, q.door > 0.6) && q.door > 0.6) { this.add({ key: `stacja${i}`, ch: `sklad${i}`, pri: 2, ids: [line('metro.stacja'), line('metro.nastepna', q.to)], src: inside, until: this.t + 4, room: true }); }
    });
    if (e.board && this.ago('metro.deska') > REST.same) this.add({ key: 'metro.deska', ch: 'metro', pri: 2, ids: [line('metro.deska')], src: pa, until: this.t + 10, room: true });
    this.notice('metro.ogolne', 'metro', pa, S.trains.every((q, i) => S.next(i, 1)[0] > 30));
  }
  near(a, b) { return a + Math.max(-TRAIN.length / 3, Math.min(TRAIN.length / 3, b - a)); } // głos z najbliższych drzwi, nie ze środka składu
  // Komunikat ogólny, gdy głośniki milczą; najdawniej słyszany wariant.
  notice(group, ch, src, quiet) {
    this.said.has(group) || this.said.set(group, this.t - REST.notice / 2); if (!quiet || this.ago(group) < REST.notice || this.live.some((q) => q.ch === ch) || this.queue.some((q) => q.ch === ch)) return;
    const id = variants(group).filter((v) => this.has(v) && this.ago(v) > REST.same).sort((a, b) => this.ago(b) - this.ago(a))[0]; if (id) this.add({ key: id, group, ch, pri: 0, ids: [id], src, until: this.t + 3, room: true });
  }
  dworzec(e) {
    const me = e.me, k = stationK(me); if (!k) return; const S = e.dworzec, v = toLocal(me.x, me.z)[1], pa = () => { const q = stationK(this.e.me); return q ? { k: q } : null; };
    const mine = me.y < -7 ? PLATFORMS.reduce((a, b) => (Math.abs(b.c - v) < Math.abs(a.c - v) ? b : a)).no : 0, busy = () => this.live.some((q) => q.ch === 'dworzec') || this.queue.some((q) => q.ch === 'dworzec') || this.t - (this.free.dworzec ?? -99) < REST.tannoy;
    for (const q of S.trains) {
      const own = PLATFORM[q.tor] === mine, tell = (what, k, at, pri, wait) => { const key = `${what}${k.tor}:${k.n}`; if (this.said.has(key) || (!own && busy())) return; this.add({ key, ch: 'dworzec', pri: pri + (own ? 3 : 0), ids: station(what, k, at), src: pa, until: this.t + wait, room: true }); };
      const stood = q.phase === 'stoi' && q.tau - q.arrive > 14; if (this.turned(`w${q.tor}`, q.phase === 'wjeżdża') && q.phase === 'wjeżdża' && q.tau < 5) tell('wjazd', q.service, '', 2, 14);
      if (this.turned(`s${q.tor}`, stood) && stood && q.tau - q.arrive < DWELL - 45) tell('odjazd', q.service, S.hour(q.service, q.service.late ?? 0), 1, 12);
    }
    for (const a of S.departures(8)) if (a.late && !a.here && a.left > 120 && !busy() && !this.said.has(`opoznienie${a.tor}:${a.n}`)) { this.add({ key: `opoznienie${a.tor}:${a.n}`, ch: 'dworzec', pri: 1, ids: station('opoznienie', a, a.at), src: pa, until: this.t + 10, room: true }); break; }
    this.notice('dworzec.ogolne', 'dworzec', pa, !busy());
    if (this.said.size > 400) for (const [key, t] of this.said) if (this.t - t > 1200 && !/^\d+$/.test(key)) this.said.delete(key);
  }
  // Tramwaje i autobusy na przystanku: linia i kierunek przy otwarciu drzwi (słychać na zewnątrz), w środku nazwa przystanku, przed odjazdem następny.
  vehicles(e) {
    const me = e.me; if (me.y < -2 || me.y > 12) return; const T = e.traffic;
    const look = (v, kind, x, z, ang, wait) => {
      const d = Math.hypot(x - me.x, z - me.z); if (d > 40) return; const id = `${kind}${v.id}`, open = v.door > 0.5, src = () => ({ x: kind === 'tram' ? v.x : v.fx, y: 2.4, z: kind === 'tram' ? v.z : v.fz, reach: 30 });
      if (this.turned(id, open) && open && BOARDS[v.board]) {
        const [no, to] = BOARDS[v.board], here = stopAt(kind, x, z), next = stopNext(kind, x, z, ang, here), extra = [here && line('pojazd.przystanek', here), next && line('pojazd.nastepny', next)].filter((q) => q && this.has(q));
        this.add({ key: id, ch: `pojazd${d < 14 ? '' : '2'}`, pri: d < 14 ? 2 : 1, ids: [line('pojazd.linia', no), line('pojazd.kierunek', to), ...(d < 14 && wait > 6 ? extra : [])], src, until: this.t + 3 });
      }
    };
    for (const t of T.trams) if (t.wait > 0 || this.seen.has(`tram${t.id}`)) look(t, 'tram', t.x, t.z, t.ang, t.wait);
    for (const c of T.cars) if (c.kind?.big && !c.away) look(c, 'bus', c.fx, c.fz, c.ang, c.dwell);
  }

  // ---------- rozmowy ----------
  // Wynik pamiętany przez kilka sekund, bo przy kilkuset rozmowach pyta o to każda grupa.
  files(r) { const key = `${r.id}${this.mild}`, q = this.sets.get(key); if (q && q.r === r && this.t > 0 && this.t - q.t < 5) return q.ids && [...q.ids]; const ids = talkFiles(r, this.has, this.mild); this.sets.set(key, { r, ids, t: this.t }); return ids && [...ids]; }
  // Przełączenie „Bez przekleństw” działa od razu: w trwającej rozmowie podmienia kwestie, które jeszcze nie padły; bez łagodnych nagrań rozmowa się kończy.
  soften(on) { this.mild = on; for (const q of [...this.live, ...this.queue]) if (q.scene) { const ids = this.files(q.talk), from = q.v ? (q.v.parts?.at(-1)?.i ?? q.v.i) + 1 : 0; if (!ids) { q.ids.length = Math.max(1, from); q.until = q.v ? q.until : 0; } else for (let i = from; i < ids.length; i++) q.ids[i] = ids[i]; } }
  // Czy rozmowa pasuje do pory: noc i miesiąc (np. świąteczna tylko w grudniu).
  open(r, night) { return (!r.noc || night) && (!r.miesiac || r.miesiac === this.month); }
  // Jak pilna jest rozmowa: niesłyszana, potem najdawniej słyszana. Rozmowa o metrze poza stacją schodzi za inne niesłyszane, gdy na mieście padło ich już 40%.
  worth(r, zone) { const ago = Math.min(this.fresh(r.id), 1e8), [a, b] = this.metroAt; return !r.metro ? ago : zone === 'metro' ? ago + 3 : b >= METRO_CITY * (a + b + 1) ? (ago >= 1e8 ? 1e7 : ago / 10) : ago; }
  // Następna scena w danym miejscu: najpierw niesłyszane, potem najdawniej słyszana, ale nie wcześniej niż po REST.same.
  // Rozmowa dla obsady stałego miejsca: najpierw własne niesłyszane, potem niesłyszane ze wspólnej puli, na końcu najdawniej słyszana.
  pick(place, night) {
    for (const h of this.held.values()) if (h.at?.place === place) { const r = TALKS.find((q) => q.id === h.at.scene); if (r && this.open(r, night) && this.files(r)) return r; } // przerwana rozmowa czeka na tych samych ludzi
    const own = TALKS.filter((r) => r.gdzie === place), p = SPOTS[place], zone = p?.strefa ?? 'ulica', most = p?.wolne ? p.wolne : p?.stala || own.some((r) => r.jezyk !== 'pl' || r.kiedy !== 'rozmowa') ? 0 : p?.lawka ? (p.bok ? 3 : 2) : Math.max(0, ...own.map((r) => r.osoby.length)), spare = TALKS.filter((r) => r.gdzie !== place && anywhere(r) && zoned(r, zone) && r.jezyk === 'pl' && r.osoby.length > 1 && r.osoby.length <= most);
    const l = [...own, ...spare].filter((r) => this.open(r, night) && !this.held.has(r.id) && this.ago(r.id) > REST.same && !(this.busyAt?.(r.id, place)) && this.files(r)).map((r) => [this.worth(r, zone), this.rand() + (r.noc ? 1 : 0) + (r.gdzie === place ? 2 : 0), r]).sort((a, b) => b[0] - a[0] || b[1] - a[1]); return l[0]?.[2] ?? null;
  }
  // Obsada z przechodniów, dla scen bez stałego miejsca: pierwsza osoba pasuje do osoby 0, reszta stoi najwyżej 3,5 m od niej.
  cast(r, near) {
    for (const a of near.filter((q) => fits(q.who, r.osoby[0]) && !busy(q) && (r.kiedy !== 'telefon' || onCall(q)))) { const got = [a]; for (const o of r.osoby.slice(1)) { const b = near.filter((q) => !got.includes(q) && !busy(q) && !onCall(q) && dist(q, a) < 3.5 && Math.abs(q.y - a.y) < 1 && fits(q.who, o)).sort((p, q) => dist(p, a) - dist(q, a))[0]; if (!b) break; got.push(b); } if (got.length === r.osoby.length) return got; }
    return null;
  }
  // e.stages: sceny ustawione przez aktorzy.js: { x, y, z, scene, cast() }, cast() = null, gdy kogoś brakuje.
  people(e) {
    const s = e.board ? e.skater : null, was = this.old, now = s && { bail: s.state === 'bail', score: s.score, v: s.v }; this.old = now; this.react -= 0.1; this.calm -= 0.1;
    let what = null; const me = e.me, near = () => { const out = []; for (const a of e.actors) if (a.live && a.who && !a.inside && Math.abs(a.y - me.y) < 3 && dist(a, me) < 16) out.push(a); return out.sort((a, b) => dist(a, me) - dist(b, me)); };
    const falls = e.falls ?? this.falls, fell = this.falls !== undefined && falls > this.falls; this.falls = falls;
    if (fell || (e.falls === undefined && now?.bail && was && !was.bail)) what = 'gleba'; else if (now && was) { if (now.score - was.score >= 150) what = 'trik'; }
    if (now && was && now.score - was.score >= 40) this.nice = this.t; if (e.actors) this.cry(e);
    const live = [...this.live, ...this.queue].filter((q) => q.scene);
    if (what && this.react <= 0 && this.witness(what, near())) { this.react = REST.react; return; }
    this.mix(me); const staged = live.filter((q) => !q.team), chats = live.length - staged.length; if (what === 'gleba') return;
    // Rozmowy grup idą obok siebie; scena z miejsca, telefon albo rozmowa po triku jest najwyżej jedna i może zacząć się obok nich.
    if (!what) { if ((this.pace -= 0.1) <= 0 && chats < CHATS) { this.pace = 0.4; if (this.resume(live)) return; } if (this.team(e, live, me)) return; } if (staged.length) return;
    if (what ? this.react > 0 : this.calm > 0) return; if (!what) this.calm = 1;
    const fit = (r) => (what ? r.kiedy === what : r.kiedy !== 'trik') && !this.held.has(r.id) && this.ago(r.id) > REST.same, begin = (r, c, more) => { if (!c || c.some(busy) || live.some((q) => gap(q, c[0]) < REST.clear) || !this.scene(r, c, 0, 3, more)) return false; if (what) this.react = REST.react; return true; };
    for (const q of (e.stages ?? []).filter((q) => q.scene && fit(q.scene) && (what || !this.stale(q, e.night)) && Math.abs(q.y - me.y) < 3 && dist(q, me) < (what ? 18 : 14)).sort((a, b) => dist(a, me) - dist(b, me))) if (begin(q.scene, q.cast(), { place: q.place })) return;
    const free = TALKS.filter((r) => !r.gdzie && r.kiedy !== 'rozmowa' && fit(r) && this.files(r)).sort((a, b) => this.ago(b.id) - this.ago(a.id)); if (!free.length) return; const l = near(); for (const r of free) if (begin(r, this.cast(r, l))) return;
  }
  // Która rozmowa prowadzi i jak głośne są pozostałe. Prowadzi scena przypisana do miejsca, jeśli jest blisko, a poza tym najbliższa; o włos bliższa jej nie przejmuje. Reszta jest cichsza i stłumiona tym mocniej, im dalej.
  mix(me) {
    const on = this.live.filter((q) => q.scene && q.v && !q.v.done).map((q) => [gap(q, me) - (q === this.front ? 1.5 : 0) - (q.place && !q.team ? 9 : 0), q]).sort((a, b) => a[0] - b[0]); this.front = on.length > 1 ? on[0][1] : null;
    const calls = this.live.some((q) => !q.scene && q.pri >= 4) ? 0.5 : this.live.some((q) => !q.scene && !q.v?.done) ? 0.75 : 1; // reakcja na gracza i zapowiedź mają pierwszeństwo
    on.forEach(([, q], i) => { const d = gap(q, me); q.gain = i ? SOFT[Math.min(i, 3) - 1] * calls : Math.max(0.75, calls); q.hz = i ? Math.max(650, 5200 * Math.exp(-d / 9)) : Math.max(1600, 14000 * Math.exp(-Math.max(0, d - 6) / 7)); });
  }
  // Rozmowy grup w zasięgu słuchu, od najbliższej, najwyżej CHATS naraz. Idąca para zaczyna, zanim ją słychać, od środka rozmowy.
  team(e, live, me) {
    const spare = this.spares(e, me), stages = (e.stages ?? []).filter((q) => q.scene && !spare.some((g) => g.stage === q) && dist(q, me) < 9 && Math.abs(q.y - me.y) < 3 && this.calm < 4 && !this.held.has(q.scene.id) && this.ago(q.scene.id) > REST.same), chats = live.filter((q) => q.team);
    const all = [...(e.groups ?? []), ...spare, ...(e.pairs ?? [])].filter((g) => g.d <= (g.walk ? REST.early : REST.start + 8)).sort((a, b) => a.d - b.d); let soon = 0;
    for (const g of all) {
      if (chats.some((q) => q.team === g) || g.members.some((a) => !a.live || !a.who || busy(a) || onCall(a) || (a.dodge && a.dodge.stage !== 'wait') || a.p?.leap) || this.waits(g)) continue; const rest = (g.rest ?? 0) - this.t; if (rest > 6) continue;
      if (soon++ < 3 && !this.good(g)) this.plan(g, e.night); // trzy najbliższe wybierają temat i wczytują pierwszą kwestię zawczasu
      if (rest > 0 || (g.walk ? g.d > REST.start && !(g.rate > 0.3 && chats.length < CHATS - 1) : g.d > REST.start || this.t < this.lull) || stages.some((q) => dist(q, g) < (q.S?.jazda ? 13 : 5)) || live.some((q) => gap(q, g) < REST.clear)) continue;
      if (chats.length >= CHATS) { this.room(g, chats, me); return false; } if (!this.good(g) && !this.plan(g, e.night)) { g.rest = this.t + 5; continue; } if (g.rest > this.t) continue;
      const { r, order, first } = g.next, cast = order.map((k) => g.members[k]); g.next = null; this.booked.delete(r.id); if (this.scene(r, cast, first, 3, { team: g, place: g.stage?.place, rest: g.members.filter((a) => !cast.includes(a)) })) { if (!g.walk) this.lull = this.t + REST.lull; return true; } g.rest = this.t + 3;
    }
    return false;
  }
  // Długość całej rozmowy (s): z nagrań, które już grały (`secs` dopisuje voices.js), a dla pozostałych kwestii z długości tekstu.
  size(r) { const ids = this.files(r) ?? []; return r.kwestie.reduce((s, q, i) => s + (this.secs.get(ids[i]) ?? 0.4 + (q.tekst?.length ?? 0) / 15) + (i ? pauseOf(r, i) : 0), 0); }
  // Po krótkiej rozmowie grupa stojąca lub siedząca zaraz mówi drugą, dopiero po niej milknie na dłużej. Przerwana rozmowa się nie liczy.
  pauseAfter(q) { const g = q.team; if (g?.walk) return REST.walk; if (!g) return REST.group; g.quick = !g.quick && q.v.held === undefined && this.size(q.talk) < REST.short; return g.quick ? REST.quick : REST.group; }
  // Wybrany zawczasu temat: nadal ci sami ludzie, rozmowa wolna i z kompletem nagrań.
  good(g) { const n = g.next; return !!n && this.t - n.t < 40 && n.who.length === g.members.length && n.who.every((w, i) => g.members[i].who === w) && !this.held.has(n.r.id) && ![...this.live, ...this.queue].some((q) => q.talk === n.r) && !!this.files(n.r); }
  plan(g, night) {
    for (const [id, b] of this.booked) if (b.g === g || this.t - b.t > 40) this.booked.delete(id); g.next = null; if (this.t < (g.none ?? 0)) return false; const c = this.choose(g, night); if (!c) { g.none = this.t + 4; return false; } const [r, order] = c, first = g.walk ? this.middle(r) : 0;
    if (g.quick && this.size(r) >= REST.short) { const [a, b] = REST.group; g.quick = false; g.rest = this.t + a + this.rand() * (b - a) - REST.quick[0]; } // nie ma drugiej krótkiej: długa czeka na zwykłą przerwę
    g.next = { r, order, first, t: this.t, who: g.members.map((a) => a.who) }; this.booked.set(r.id, { g, t: this.t }); this.load?.(this.files(r)[first]); return true;
  }
  // Losowa kwestia, od której zaczyna mijana para; z rozmowy słyszanej w kawałku najpierw to, czego jeszcze nie było.
  middle(r) { const n = r.kwestie.length, had = this.bits.get(r.id), l = []; for (let i = 0; i <= n * 0.6; i++) if (!had?.has(i)) l.push(i); return l.length ? l[Math.floor(this.rand() * l.length)] : 0; }
  // Komplet rozmów, a grupa tuż przy graczu milczy: najdalsza kończy po bieżącej kwestii i wróci do niej później.
  room(g, chats, me) { if (g.d > 9 || chats.some((q) => !q.v || q.v.over)) return; const [d, q] = chats.map((c) => [gap(c, me), c]).sort((a, b) => b[0] - a[0])[0]; if (d > Math.max(11, g.d + 4)) q.v.over = q.v.gave = true; }
  // Własna rozmowa miejsca już słyszana, a obsada pasuje do innej, dawniej słyszanej albo nowej: wtedy ci sami ludzie dostają tamtą.
  stale(q, night) { const own = this.ago(q.scene.id); if (own >= 1e8 || q.scene.kiedy !== 'rozmowa' || q.scene.jezyk !== 'pl') return false; const g = this.troupe(q), c = g && this.choose(g, night); return !!c && (own <= REST.same || this.ago(c[0].id) > own); }
  troupe(q) { const all = (q.used ?? []).filter((a) => a?.live && a.who); if (all.length < 2) return null; let g = this.stand.get(q.place); if (!g || g.scene !== q.scene) this.stand.set(q.place, (g = { id: 0, jezyk: 'pl', scene: q.scene, rest: g?.rest, quick: g?.quick })); return Object.assign(g, { stage: q, members: all, x: q.x, y: q.y, z: q.z }); }
  spares(e, me) { const out = []; for (const q of e.stages ?? []) if (q.scene && Math.abs(q.y - me.y) < 3 && dist(q, me) <= REST.start && this.stale(q, e.night)) out.push(Object.assign(this.troupe(q), { d: dist(q, me) })); return out; }
  choose(g, night) {
    const who = g.members.map((a) => a.who), l = [], zone = g.walk ? (g.y < -3 ? 'metro' : 'ulica') : (g.strefa ??= g.stage ? SPOTS[g.stage.place]?.strefa ?? 'ulica' : zoneOf(g)), all = TALKS.filter((r) => anywhere(r) && zoned(r, zone) && this.open(r, night) && !this.held.has(r.id) && this.files(r)), lang = tongue(g, who, all), kind = kindOf(g), back = []; for (const r of all) {
      if ((this.booked.get(r.id)?.g ?? g) !== g || this.owned(r, g)) continue; // czeka na inną grupę albo scenę
      if ((r.jezyk === 'en') !== (lang === 'en') || r.osoby.length > who.length) continue; const ago = this.fresh(r.id); if (ago < REST.same) { if (ago > REST.soon && r.id !== this.final) back.push(r); continue; }
      const m = match(r.osoby, who); if (m) l.push([this.worth(r, zone) + (r.noc ? 2 : 0) + (r.osoby.length === who.length ? 1 : 0) + (r.miejsce ? (suits(r, kind) ? 1.5 : -4) : 0) + (g.quick && this.size(r) < REST.short ? 0.8 : 0) + this.rand(), r, m]);
    }
    // Nic innego nie pasuje: lepiej powtórzyć najdawniej słyszaną niż milczeć, byle nie ostatnią.
    if (!l.length) for (const r of back) { const m = match(r.osoby, who); if (m) l.push([this.fresh(r.id), r, m]); } if (!l.length) return null; const [, r, m] = l.sort((a, b) => b[0] - a[0])[0]; return [r, m];
  }
  // Rozmowa scenki albo miejsca, które stoi w pobliżu, nie pada u przypadkowych ludzi.
  owned(r, g) { const S = KEYS.get(r.id), me = this.e?.me; return (!!S && !!me && Math.hypot(S.x - me.x, S.z - me.z) < 120) || (this.e?.stages ?? []).some((q) => q.scene === r && q !== g.stage); }
  scene(r, cast, first, wait, more = {}) {
    const on = [...this.live, ...this.queue], wait1 = (c) => Math.max(0, (this.free[c] ?? 0) - this.t), ch = CHANNELS.filter((c) => !on.some((q) => q.ch === c)).sort((a, b) => wait1(a) - wait1(b))[0], alone = !on.some((q) => q.scene); if (!ch) return false; const lektor = this;
    const who = cast.map((a) => a.who), ids = this.files(r), st = more.place && (this.e.stages ?? []).find((q) => q.place === more.place), all = st?.cast?.(), at = all ? { place: more.place, scene: st.scene.id, slots: cast.map((a) => all.indexOf(a)) } : null; return !!ids && this.add({ key: r.id, ch, scene: true, place: more.place, at, who, again: more.again, was: more.was, heard: more.heard, known: more.known, team: more.team, rest: more.rest, vol() { return this.gain ?? (alone ? 1 : 0.4); }, tone() { return this.hz ?? (alone ? 12000 : 2500); }, drift: more.team?.walk ? function () { return !this.met && gap(this, lektor.e.me) < REST.early + 4; } : undefined, talk: r, first, pri: 2, ids, cast, turn: (i) => r.kwestie[i].o, pause: (i) => pauseOf(r, i), mood: (i) => r.kwestie[i].gest, busy: () => cast.some((a) => a.dodge), until: this.t + wait, room: SPOTS[more.place ?? (more.team ? '' : r.gdzie)]?.pod ?? cast[0].y < -2, person: true, heads: () => cast.filter((a) => a.live), head: (i) => { const n = r.kwestie[i].o, a = cast[n]; return a.live && a.who === who[n] ? head(a) : null; }, src: (i) => { const n = r.kwestie[i].o, a = cast[n]; return a.live && a.who === who[n] ? mouthOf(a) : null; } });
  }
  // Czy grupa (g) właśnie rozmawia albo na nią lub na miejsce czeka przerwana rozmowa; wtedy jej skład się nie zmienia.
  kept(g, place) { if (g && [...this.live, ...this.queue].some((q) => q.team === g)) return true; for (const h of this.held.values()) if (place ? h.at?.place === place : h.team === g) return true; return false; }
  // Grupa ma niedokończoną rozmowę, do której może wrócić: nie zaczyna w tym czasie innej.
  waits(g) { for (const h of this.held.values()) if (h.team && (h.team === g || (g.stage?.place !== undefined && h.at?.place === g.stage.place)) && this.t - h.t <= (h.walk ? REST.brief : REST.back) && this.again(h)) return true; return false; }
  // Ci sami ludzie po powrocie gracza: w stałym miejscu ta sama scena i kolejność, na ulicy te same postacie (`who`), choć ktoś mógł w międzyczasie zniknąć i stanąć od nowa. `actors` to w grze Set, nie tablica.
  again(h) {
    const at = h.at, e = this.e; let l; if (at) { const c = (e.stages ?? []).find((q) => q.place === at.place && q.scene?.id === at.scene)?.cast?.(); l = c && at.slots.map((i) => c[i]); }
    else { l = h.who.map(() => null); for (const a of e.actors ?? []) if (a.live && !a.inside) { const i = h.who.indexOf(a.who); if (i >= 0) l[i] = a; } }
    return l?.length && l.every((a) => a?.live && !busy(a) && !(a.dodge && a.dodge.stage !== 'wait')) ? l : null;
  }
  // Gracz wrócił do przerwanej rozmowy: leci dalej od kwestii, której już nie słyszał. Po REST.back przepada i może zacząć się od nowa.
  // `live`: rozmowy, które właśnie trwają; wraca tylko grupa, która nie stoi tuż przy żadnej z nich.
  resume(live = []) {
    const me = this.e.me; let best = null, near = 14; for (const [id, h] of this.held) {
      if (this.t - h.t > (h.walk ? REST.brief : REST.back)) { this.held.delete(id); if (!h.known) this.forget(id, h.was); continue; }
      const p = this.where.get(id); if (h.from > this.t || (p && dist(p, me) > 30)) continue; // from: ustąpiła miejsca bliższej grupie, więc chwilę czeka
      const c = this.again(h), d = c ? dist(c[0], me) : 99; if (d <= near && Math.abs(c[0].y - me.y) < 3 && !live.some((q) => gap(q, c[0]) < REST.clear)) { near = d; best = [id, h, c]; }
    }
    if (!best) return false; const [id, h, c] = best; this.held.delete(id); return this.scene(TALKS.find((r) => r.id === id), c, h.i, 2, { ...h, again: true, rest: (h.team?.members ?? []).filter((a) => a.live && !c.includes(a)) });
  }
  // Okrzyki odskakujących przed deską: stan odskoku czytamy z `leap` (idący) i `dodge` (stojący). Woła większość osób, którym deska przejechała blisko lub szybko, ale nigdy dwie naraz.
  cry(e) {
    if (this.t - this.cried < REST.shout || [...this.live, ...this.queue].some((q) => q.ch === 'okrzyk')) return; // kto jeszcze skacze, gdy ucichnie poprzedni, może się odezwać
    const me = e.me, list = []; for (const a of e.actors) { const L = a.p?.leap ?? a.dodge; if (!L || L.stage !== 'go' || this.leaps.has(L)) continue; this.leaps.add(L); if (L.back || !a.live || a.inside) continue; const d = dist(a, me), v = L.T?.v ?? 0; if (d > 10 || (v < 4.5 && d > 4 && !((L.miss ?? 9) < 0.7))) continue; for (const b of a.mate?.live ? [a, a.mate] : [a]) list.push([d - (L.act ? 1.5 : 0) + this.rand(), b]); }
    if (!list.length || this.rand() > 0.85) return; list.sort((p, q) => p[0] - q[0]);
    for (const [, a] of list) {
      if (!a.who || (busy(a) && a.talk.says)) continue; const y = years(a.who.age ?? 0.4), sex = a.who.woman ? 'k' : 'm', fan = this.t - this.nice < REST.praise && y < 31, all = [];
      for (const q of SHOUTS) for (const g of q.glosy) { const id = shoutFile(q, g, this.has, this.mild); if (!id || g.plec !== sex || y < Math.max(15, g.wiek[0] - 5) || y > g.wiek[1] + 6 || (g.wiek[0] >= 60 && y < 60) || (q.nr === PRAISE && !fan)) continue; const ago = Math.min(this.ago(`okrzyk${q.nr}`), 1e6); if (ago > REST.echo) all.push([(fan && q.nr === PRAISE ? 1e7 : ago) + this.rand(), id, q.nr]); }
      if (!all.length) continue; const [, id, nr] = all.sort((p, q) => q[0] - p[0])[0], who = a.who, on = () => a.live && a.who === who;
      if (this.add({ key: `okrzyk${nr}`, ch: 'okrzyk', shout: a, pri: 6, ids: [id], until: this.t + 0.4, slack: 0.8, room: a.y < -2, person: true, mouth: true, mood: () => 'krzyk', head: () => (on() ? head(a) : null), src: () => (on() ? mouthOf(a) : null) })) return;
    }
  }
  // Świadkowie: jedna osoba, czasem dwie, z małym opóźnieniem i nie za każdym razem. Wariant wraca dopiero, gdy padły wszystkie inne tego typu.
  witness(what, near) {
    const types = REACTIONS[what], me = this.e.me; if (!types || this.rand() > REST.chance) return false; const used = new Set(); let n = 0;
    const type = (a) => { const y = years(a.who.age ?? 0.4); return types.find((q) => (q.plec === 'k') === !!a.who.woman && y >= q.wiek[0] && y <= q.wiek[1] && reactionFiles(what, q, this.has, this.mild).length); };
    for (const a of near) {
      if (n && this.rand() > REST.second) break; const q = !onCall(a) && !busy(a) && dist(a, me) < 14 && sees(a, me) && type(a); if (!q || used.has(q.id)) continue; used.add(q.id); const who = a.who;
      if (this.add({ key: `reakcja${n}`, ch: `swiadek${n}`, pri: 4, ids: [this.draw(`${what}.${q.id}`, reactionFiles(what, q, this.has, this.mild))], from: this.t + 0.5 + this.rand() + n * 1.6, until: this.t + 4 + n * 1.6, room: a.y < -2, person: true, head: () => (a.live && a.who === who ? head(a) : null), src: () => (a.live && a.who === who ? mouthOf(a) : null) })) n++; if (n === 2) break;
    }
    return n > 0;
  }
  draw(name, ids) { // worek: losowo bez zwracania, a nowy worek nie zaczyna się od ostatniego wariantu
    let b = this.bags.get(name); if (!b?.left.some((id) => ids.includes(id))) { b = { left: [...ids], last: b?.last }; this.bags.set(name, b); }
    const l = b.left.filter((id) => ids.includes(id)), m = l.length > 1 ? l.filter((id) => id !== b.last) : l, id = m[Math.floor(this.rand() * m.length)]; b.left.splice(b.left.indexOf(id), 1); b.last = id; return id;
  }
  // Grupa patrzy na mówiącego, a on na tego, kto odezwie się po nim: a.talk = { mate, says, open, mood } czyta ruch postaci (open = rozwarcie ust 0–1, mood = nastrój kwestii); po rozmowie null.
  look() {
    const on = new Set(); for (const q of this.live) if (q.scene && q.v && !q.v.done) {
      const now = q.v.i ?? 0, n = q.turn(now); let k = now; while (k < q.ids.length && q.turn(k) === n) k++; if (k === q.ids.length) for (k = now; k > 0 && q.turn(k) === n;) k--; const to = q.cast[q.turn(k)];
      for (const a of q.rest ?? []) { on.add(a); if (!a.talk || a.talk.hum) a.talk = { mate: null, says: false, open: 0, mood: undefined }; a.talk.mate = q.cast[n]; a.talk.mood = q.mood(now); } // reszta grupy słucha
      q.cast.forEach((a, i) => { on.add(a); if (a.talk?.hum) a.talk = null; const says = i === n && q.v.loud !== false, mate = i === n ? to : q.cast[n], t = (a.talk ??= { mate, says, open: 0, mood: undefined }); t.mate = mate; t.says = says; t.open = i === n ? q.v.open : 0; t.mood = q.mood(now); }); // loud = false w przerwie między kwestiami
    }
    for (const q of this.live) if (q.shout && q.v && !q.v.done) { const a = q.shout; on.add(a); if (a.talk?.hum) a.talk = null; const t = (a.talk ??= { mate: null, says: true, open: 0, mood: 'krzyk' }); t.says = true; t.mood = 'krzyk'; t.open = q.v.open; }
    for (const a of this.pairs) if (!on.has(a)) a.talk = null; this.pairs = on;
  }
}
