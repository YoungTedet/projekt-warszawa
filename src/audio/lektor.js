// Kto, co i kiedy mówi: kolejki zapowiedzi, dobór rozmówców z tłumu, przerwy i pamięć, żeby nic się nie powtarzało w kółko. Bez DOM i WebAudio.
// Odtwarzanie dostaje z zewnątrz: play(zlecenie) → { done, stop() }. Zlecenie: { key, ch, ids, src(i), until, room }; src(i) daje { x, y, z, reach } dla głosu
// w przestrzeni, { k } dla głośników stacji (głośność 0–1) albo null, gdy mówiącego już nie ma (wtedy głos kończy kwestię i milknie).
import { TALKS, SPOTS, REACTIONS, line, variants, talkFiles, reactionFiles, SHOUTS, shoutFile, CALLERS, chain, pauseOf, station, stopAt, stopNext } from './glosy.js';
import { years, fits, anywhere, match, tongue, zoned, zoneOf, blisko, siegna } from './grupy.js';

const METRO_CITY = 0.4; // część rozmów o metrze, która pada poza stacją
import { Wiec } from './wiec.js';
import { ST, P as metroAt } from '../underground/metro-frame.js';
import { TRAIN } from '../underground/metro-sim.js';
import { DWELL, PLATFORM } from '../underground/dworzec-ruch.js';
import { U0, U1, PLATFORMS } from '../underground/dworzec-plan.js';
import { toLocal } from '../landmarks/dworzec-hala.js';
import { BOARDS } from '../traffic/lines.js';

export { years };
export const VOICES = 9, REST = { chorus: 4, side: 3, phone: 60, talk: [8, 20], group: [5, 12], lull: 2.5, again: 300, apart: 80, react: 14, back: 900, chance: 0.65, second: 0.3, same: 900, soon: 210, hear: 14, notice: 150, tannoy: 9, shout: 0.5, echo: 14, praise: 4 }; // najwięcej głosów naraz; chorus = tyle rozmów toczy się naraz wokół gracza (wyraźna jest najbliższa, reszta cicho w tle), side = tyle metrów dzieli dwie rozmawiające grupy, phone = po tylu sekundach ta sama osoba dzwoni znowu; przerwy w sekundach; group = przerwa jednej grupy, lull = cisza między rozmowami różnych grup, again i apart = gdy wszystkie pasujące już padły, wraca najdawniejsza, po tylu sekundach i co najmniej tyle metrów dalej; same = najwcześniejsza powtórka; soon = najwcześniejsza powtórka tam, gdzie nic innego nie pasuje; chance = jak często ktoś komentuje glebę, second = jak często odzywa się druga osoba; shout = cisza po okrzyku, echo = najwcześniejsza powtórka tego samego okrzyku, praise = tyle po triku młodzi chwalą; back = tak długo przerwana rozmowa czeka na powrót gracza
const PADA = [7, 1, 3], ZLY = [2, 3, 5, 6, 4, 1]; // okrzyk w chwili potrącenia i to, co człowiek woła, gdy już wstanie
const PRAISE = 8; // „O, ładnie!”: tylko młodzi i tylko tuż po triku
const clamp = (v) => Math.max(0, Math.min(1, v)), beyond = (v, a, b) => Math.max(0, a - v, v - b);
// Świadek widzi gracza, gdy jest przed nim (150° w bok od kierunku patrzenia włącznie z ruchem głowy).
const sees = (a, me) => dist(a, me) < 2.5 || Math.cos(Math.atan2(me.z - a.z, me.x - a.x) - a.ang) > -0.25;
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), onCall = (a) => /^(walkCall|call|wTelefon)$/.test(a.clip) && !(a.tel?.t < 12), busy = (a) => !!a.talk && !a.talk.hum, gap = (q, p) => Math.min(...q.cast.map((a) => dist(a, p)));

// Jak dobrze słychać głośniki stacji w tym miejscu.
export function metroK(me) { if (me.y > -6) return 0; const [s, t] = ST(me.x, me.z); return clamp(1 - Math.hypot(beyond(s, -60, 145), beyond(t, -26, 26)) / 30); }
export function stationK(me) { const [u, v] = toLocal(me.x, me.z); if (me.y < -2.5) return clamp(1 - Math.hypot(beyond(u, U0, U1), beyond(v, -42, 42)) / 30); return me.y > 9 ? 0 : 0.6 * clamp(1 - Math.hypot(beyond(u, -37, 33.7), beyond(v, -25, 25)) / 10); }

// Usta (źródło głosu) i głowa (dymek: `top` = tuż nad włosami); siedzący jest niżej.
const low = (a) => (a.wiotko ? 1.2 : /^sit/.test(a.clip ?? '') ? 0.43 : 0), mouthOf = (a) => ({ x: a.x, y: a.y + (1.55 - low(a)) * (a.tall ?? 1), z: a.z, reach: 24 });
const head = (a) => { const y = a.y + (1.62 - low(a)) * (a.tall ?? 1); return { x: a.x, y, z: a.z, top: y + 0.26 }; };
export class Lektor {
  constructor({ play, has, rand = Math.random, memory = null, month = new Date().getMonth() + 1 }) { this.month = month; this.metroAt = [0, 0]; this.play = play; this.has = has; this.rand = rand; this.t = 0; this.tick = 0; this.queue = []; this.live = []; this.said = new Map((memory?.ages() ?? []).map(([id, s]) => [id, -s])); this.memory = memory; this.final = memory?.last?.(); this.stand = new Map(); this.seen = new Map(); this.free = {}; this.calm = 6; this.react = 0; this.old = null; this.bags = new Map(); this.pairs = new Set(); this.held = new Map(); this.leaps = new WeakSet(); this.wiec = new Wiec(this); this.where = new Map(); this.lull = 0; this.front = null; this.next = 0; this.duos = new WeakMap(); this.calls = new WeakMap(); this.cried = -9; this.nice = -99; this.mild = false; }
  ago(key) { return this.t - (this.said.get(key) ?? -1e9); }
  // Zlecenie przechodzi tylko wtedy, gdy są wszystkie nagrania; pri: większe idzie pierwsze, until: później już nie ma sensu.
  add(job) { if (!job.ids?.length || !job.ids.every((id) => id && this.has(id)) || this.queue.some((q) => q.key === job.key)) return false; this.queue.push({ pri: 1, ...job }); return true; }
  // Zmiana stanu pod kluczem: true tylko w chwili przejścia. Pierwszy odczyt i powrót po przerwie nie liczą się, żeby nie nadrabiać zaległości.
  turned(key, now) { const q = this.seen.get(key); this.seen.set(key, { now, t: this.t }); return !!q && this.t - q.t < 1.5 && q.now !== now; }

  // e: { me: {x, y, z}, flying, board, v, metro, dworzec, traffic (Traffic), actors, skater }
  update(dt, e) {
    this.t += dt; this.tick += dt; if (this.tick < 0.1) return; this.tick = 0; this.e = e;
    for (const q of this.live) if (q.talk) this.listen(q, e.me);
    this.live = this.live.filter((q) => { if (!q.v.done) return true; const lost = q.v.held !== undefined; if (!lost && q.talk && !q.known && !q.side) this.forget(q.key, q.was); if (lost && !q.stray) this.held.set(q.key, { was: q.was, heard: q.heard, known: q.known, place: q.place, i: q.v.held, t: this.t, team: q.team, at: q.at, who: q.who }); this.free[q.ch] = this.t + (q.lull ?? (q.scene ? 0 : q.shout ? REST.shout : 1.2)); if (q.shout) this.cried = this.t; if (q.scene) this.lull = this.t + REST.lull; if (q.done) q.done(); if (q.team) q.team.rest = this.t + REST.group[0] + this.rand() * (REST.group[1] - REST.group[0]); else if (q.scene && !q.stray) this.calm = Math.max(this.calm, REST.talk[0] + this.rand() * (REST.talk[1] - REST.talk[0])); return false; });
    if (e.metro) this.metro(e); if (e.dworzec) this.dworzec(e); if (e.traffic && !e.flying) this.vehicles(e); if (!e.flying) this.people(e); if (e.patelnia) this.wiec.update(e);
    this.queue = this.queue.filter((q) => q.until > this.t); this.look();
    for (const q of [...this.queue].sort((a, b) => b.pri - a.pri)) {
      if (this.live.length >= VOICES) break; if ((q.from ?? 0) > this.t || this.live.some((v) => v.ch === q.ch) || (this.free[q.ch] ?? 0) > this.t) continue;
      if (!q.src(0)) continue; this.queue.splice(this.queue.indexOf(q), 1); if (!q.again) q.was = this.said.get(q.key); this.said.set(q.key, this.t); if (q.group) this.said.set(q.group, this.t); if (q.scene && !q.again) { this.final = q.key; if (q.talk.metro) this.metroAt[q.cast[0].y < -3 ? 0 : 1]++; } if (q.scene) this.where.set(q.key, { x: q.cast[0].x, z: q.cast[0].z }); q.v = this.play(q); this.live.push(q);
    }
  }
  // Niedosłuchana rozmowa wraca do stanu sprzed odtworzenia.
  forget(key, was) { if (was === undefined) this.said.delete(key); else this.said.set(key, was); }
  // Rozmowa liczy się jako usłyszana, gdy gracz był blisko przez ponad połowę kwestii; urwana na początku może wrócić. Z rozmowy w tle (`side`) nie robimy usłyszanej na zawsze, ale na razie nie wraca. W ciągu telefonów każda rozmowa liczy się osobno.
  listen(q, me) {
    if (q.known || q.v.done || q.v.loud === false || !me || gap(q, me) > REST.hear || Math.abs(q.cast[0].y - me.y) > 4) return; (q.heard ??= new Set()).add(q.v.i ?? 0);
    if (q.talk.calls) { const i = q.v.i ?? 0, c = q.talk.calls.find((k) => i >= k.from && i <= k.to); if (!c.heard && [...q.heard].filter((k) => k >= c.from && k <= c.to).length > (c.to - c.from) / 2) { c.heard = true; this.said.set(c.id, this.t); if (this.front === null || this.front === q) this.memory?.add(c.id); } return; }
    if (q.heard.size > q.talk.kwestie.length / 2) { if (this.front && this.front !== q) q.side = true; else { q.known = true; this.memory?.add(q.key); } }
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
  files(r) { return talkFiles(r, this.has, this.mild); }
  // Przełączenie „Bez przekleństw” działa od razu: w trwającej rozmowie podmienia kwestie, które jeszcze nie padły; bez łagodnych nagrań rozmowa się kończy.
  soften(on) { this.mild = on; for (const q of [...this.live, ...this.queue]) if (q.scene) { const ids = this.files(q.talk), from = q.v ? (q.v.parts?.at(-1)?.i ?? q.v.i) + 1 : 0; if (!ids) { q.ids.length = Math.max(1, from); q.until = q.v ? q.until : 0; } else for (let i = from; i < ids.length; i++) q.ids[i] = ids[i]; } }
  // Czy rozmowa pasuje do pory: noc i miesiąc (np. świąteczna tylko w grudniu).
  open(r, night) { return (!r.noc || night) && (!r.miesiac || r.miesiac === this.month); }
  // Jak pilna jest rozmowa: niesłyszana, potem najdawniej słyszana. Rozmowa o metrze poza stacją schodzi za inne niesłyszane, gdy na mieście padło ich już 40%.
  worth(r, zone) { const ago = Math.min(this.ago(r.id), 1e8), [a, b] = this.metroAt; return !r.metro ? ago : zone === 'metro' ? ago + 3 : b >= METRO_CITY * (a + b + 1) ? (ago >= 1e8 ? 1e7 : ago / 10) : ago; }
  // Następna scena w danym miejscu: najpierw niesłyszane, potem najdawniej słyszana, ale nie wcześniej niż po REST.same.
  // Rozmowa dla obsady stałego miejsca: najpierw własne niesłyszane, potem niesłyszane ze wspólnej puli, na końcu najdawniej słyszana.
  pick(place, night) {
    for (const h of this.held.values()) if (h.at?.place === place) { const r = TALKS.find((q) => q.id === h.at.scene); if (r && this.open(r, night) && this.files(r)) return r; } // przerwana rozmowa czeka na tych samych ludzi
    const own = TALKS.filter((r) => r.gdzie === place), p = SPOTS[place], zone = p?.strefa ?? 'ulica', most = p?.wolne ? p.wolne : p?.stala || own.some((r) => r.jezyk !== 'pl' || r.kiedy !== 'rozmowa') ? 0 : p?.lawka ? (p.bok ? 3 : 2) : Math.max(0, ...own.map((r) => r.osoby.length)), spare = TALKS.filter((r) => r.gdzie !== place && anywhere(r) && zoned(r, zone) && (!p || blisko(r, p)) && !(r.podaje && p?.lawka) && r.jezyk === 'pl' && r.osoby.length > 1 && r.osoby.length <= most);
    const l = [...own, ...spare].filter((r) => this.open(r, night) && !this.held.has(r.id) && this.ago(r.id) > REST.same && !(this.busyAt?.(r.id, place)) && this.files(r)).map((r) => [this.worth(r, zone), this.rand() + (r.noc ? 1 : 0) + (r.gdzie === place ? 2 : 0), r]).sort((a, b) => b[0] - a[0] || b[1] - a[1]); return l[0]?.[2] ?? null;
  }
  // Obsada z przechodniów, dla scen bez stałego miejsca: pierwsza osoba pasuje do osoby 0, reszta stoi najwyżej 3,5 m od niej.
  cast(r, near) {
    for (const a of near.filter((q) => fits(q.who, r.osoby[0]) && !busy(q) && (r.kiedy !== 'telefon' || (onCall(q) && !this.calls.has(q.who))))) { const got = [a]; for (const o of r.osoby.slice(1)) { const b = near.filter((q) => !got.includes(q) && !busy(q) && !onCall(q) && dist(q, a) < 3.5 && Math.abs(q.y - a.y) < 1 && fits(q.who, o)).sort((p, q) => dist(p, a) - dist(q, a))[0]; if (!b) break; got.push(b); } if (got.length === r.osoby.length) return got; }
    return null;
  }
  // e.stages: sceny ustawione przez aktorzy.js: { x, y, z, scene, cast() }, cast() = null, gdy kogoś brakuje.
  people(e) {
    const s = e.board ? e.skater : null, was = this.old, now = s && { bail: s.state === 'bail', score: s.score, v: s.v }; this.old = now; this.react -= 0.1; this.calm -= 0.1;
    let what = null; const me = e.me, near = () => { const out = []; for (const a of e.actors) if (a.live && a.who && !a.inside && Math.abs(a.y - me.y) < 3 && dist(a, me) < 16) out.push(a); return out.sort((a, b) => dist(a, me) - dist(b, me)); };
    const falls = e.falls ?? this.falls, fell = this.falls !== undefined && falls > this.falls; this.falls = falls;
    if (fell || (e.falls === undefined && now?.bail && was && !was.bail)) what = 'gleba'; else if (now && was) { if (now.score - was.score >= 150) what = 'trik'; }
    if (now && was && now.score - was.score >= 40) this.nice = this.t; if (e.actors) { this.wscieka(e); this.cry(e); }
    const live = [...this.live, ...this.queue].filter((q) => q.scene);
    if (what && this.react <= 0 && this.witness(what, near())) { this.react = REST.react; return; }
    this.front = live.length > 1 ? live.reduce((p, q) => (gap(q, me) < gap(p, me) ? q : p)) : null; // wyraźna jest tylko najbliższa rozmowa
    if (what === 'gleba' || live.length >= REST.chorus || (what && live.length) || (!what && !live.length && this.resume())) return; if (live.length && this.t < this.next) return; // kolejne rozmowy ruszają po kolei, nie jednym chórem
    if (!what && (this.team(e, live, me) || this.phone(e, live, me))) { this.next = this.t + 0.8 + this.rand() * 2.2; return; }
    if (what ? this.react > 0 : this.calm > 0) return; if (!what) this.calm = 1;
    const fit = (r) => (what ? r.kiedy === what : r.kiedy !== 'trik') && !this.held.has(r.id) && this.ago(r.id) > REST.same, begin = (r, c, more) => { if (!c || !this.scene(r, c, 0, 3, more)) return false; if (what) this.react = REST.react; return true; };
    for (const q of (e.stages ?? []).filter((q) => q.scene && fit(q.scene) && (what || !this.stale(q, e.night)) && Math.abs(q.y - me.y) < 3 && dist(q, me) < (what ? 18 : 12) && !live.some((v) => gap(v, q) < REST.side)).sort((a, b) => dist(a, me) - dist(b, me))) if (begin(q.scene, q.cast(), { place: q.place })) return;
    if (live.length) return; const free = TALKS.filter((r) => !r.gdzie && r.kiedy !== 'rozmowa' && fit(r) && this.files(r)).sort((a, b) => this.ago(b.id) - this.ago(a.id)); if (!free.length) return; const l = near(); for (const r of free) if (begin(r, this.cast(r, l))) return;
  }
  // Rozmowa dla najbliższej grupki. Najpierw niesłyszane, potem najdawniej słyszana; niedawna wraca tylko daleko od miejsca, gdzie padła, i nigdy dwa razy pod rząd.
  team(e, live, me) {
    if (!live.length && this.t < this.lull) return false; const reach = live.length ? 15 : 10, spare = this.spares(e, me), stage = (e.stages ?? []).find((q) => q.scene && !spare.some((g) => g.stage === q) && dist(q, me) < 9 && Math.abs(q.y - me.y) < 3 && this.calm < 4 && !this.held.has(q.scene.id) && this.ago(q.scene.id) > REST.same);
    for (const g of [...(e.groups ?? []), ...spare, ...this.strollers(e, me, reach)].sort((a, b) => a.d - b.d)) {
      if (g.d > reach) break; if (this.t < (g.rest ?? 0) || (stage && dist(stage, me) < g.d) || live.some((q) => gap(q, g) < REST.side) || g.members.some((a) => busy(a) || (a.dodge && a.dodge.stage !== 'wait'))) continue; const c = this.choose(g, e.night); if (!c) { g.rest = this.t + 8; continue; }
      const [r, order] = c, cast = order.map((k) => g.members[k]); if (this.scene(r, cast, 0, 3, { team: g, stray: g.walk, place: g.stage?.place, rest: g.members.filter((a) => !cast.includes(a)) })) return true;
    }
    return false;
  }
  // Pary idące razem ulicą: rozmawiają jak grupki, w marszu. Gdy znikną graczowi z oczu, rozmowa na nich nie czeka (`stray`).
  strollers(e, me, reach) {
    const out = []; for (const a of e.actors ?? []) {
      const b = a.mate; if (!b?.live || !a.live || !a.who || !b.who || a.inside || a.p?.mode !== 'walk' || onCall(a) || onCall(b) || Math.abs(a.y - me.y) > 3) continue; const d = dist(a, me); if (d > reach) continue;
      let g = this.duos.get(a.who); if (!g) this.duos.set(a.who, (g = { id: Math.floor(this.rand() * 1e5), walk: true, strefa: 'spacer', rest: this.t + this.rand() * 3 })); out.push(Object.assign(g, { members: [a, b], x: a.x, y: a.y, z: a.z, d }));
    }
    return out;
  }
  // Ktoś z telefonem przy uchu: jedna z osób z telefony.json, dobrana po płci i wieku, i zostaje przy niej. Mówi o jednej sprawie po drugiej, zaczynając od tych, których gracz nie słyszał.
  phone(e, live, me) {
    const near = []; for (const a of e.actors ?? []) if (a.live && a.who && !a.inside && onCall(a) && !busy(a) && Math.abs(a.y - me.y) < 3 && dist(a, me) < 11 && !live.some((q) => gap(q, a) < REST.side)) near.push(a);
    for (const a of near.sort((p, q) => dist(p, me) - dist(q, me))) {
      let c = this.calls.get(a.who); if (c && this.t < c.rest) continue; const fit = c ? [c.o] : CALLERS.filter((o) => fits(a.who, o)); let best = null, far = -1;
      for (const o of fit) { const key = `telefon.${o.id}`, ago = this.ago(key) + this.rand(); if (ago < far || live.some((q) => q.key === key) || (!c && ago < REST.phone)) continue; const ids = this.route(o); if (ids) { best = chain(o, ids); far = ago; c = { o, rest: 0 }; } }
      if (!best) continue; this.calls.set(a.who, c); c.rest = this.t + 5; if (this.scene(best, [a], 0, 3, { stray: true, done: () => { c.rest = this.t + REST.phone * (0.6 + this.rand()); } })) return true;
    }
    return false;
  }
  // Kolejność spraw: najpierw niesłyszane, potem najdawniej słyszane; świeżo słyszane odpadają. null = nie ma o czym mówić.
  route(o) {
    const left = o.rozmowy.filter((c) => this.ago(c.id) > REST.same && this.files(chain(o, [c.id]))).map((c) => [Math.min(this.ago(c.id), 1e8) + this.rand(), c.id]).sort((a, b) => b[0] - a[0]).map((q) => q[1]), out = left.splice(0, 1);
    while (left.length) { const i = left.findIndex((id) => this.has(`most.${out.at(-1)}.${id}`)); if (i < 0) break; out.push(...left.splice(i, 1)); } return out.length ? out : null;
  }
  // Własna rozmowa miejsca już słyszana, a obsada pasuje do innej, dawniej słyszanej albo nowej: wtedy ci sami ludzie dostają tamtą.
  stale(q, night) { const own = this.ago(q.scene.id); if (own >= 1e8 || q.scene.kiedy !== 'rozmowa' || q.scene.jezyk !== 'pl') return false; const g = this.troupe(q), c = g && this.choose(g, night); return !!c && (own <= REST.same || this.ago(c[0].id) > own); }
  troupe(q) { const all = (q.used ?? []).filter((a) => a?.live && a.who); if (all.length < 2) return null; let g = this.stand.get(q.place); if (!g || g.scene !== q.scene) this.stand.set(q.place, (g = { id: 0, jezyk: 'pl', scene: q.scene, rest: g?.rest })); return Object.assign(g, { stage: q, members: all, x: q.x, y: q.y, z: q.z }); }
  spares(e, me) { const out = []; for (const q of e.stages ?? []) if (q.scene && Math.abs(q.y - me.y) < 3 && dist(q, me) <= 10 && this.stale(q, e.night)) out.push(Object.assign(this.troupe(q), { d: dist(q, me) })); return out; }
  choose(g, night) {
    const who = g.members.map((a) => a.who), l = [], zone = (g.strefa ??= g.stage ? SPOTS[g.stage.place]?.strefa ?? 'ulica' : zoneOf(g)), all = TALKS.filter((r) => anywhere(r) && zoned(r, zone) && blisko(r, g) && this.open(r, night) && !this.held.has(r.id) && this.files(r)), lang = tongue(g, who, all), back = []; for (const r of all) {
      if ((r.jezyk === 'en') !== (lang === 'en') || r.osoby.length > who.length) continue; const ago = this.ago(r.id), at = this.where.get(r.id); if (ago < REST.same && (r.id === this.final || ago < REST.again || !at || dist(at, g) < REST.apart)) { if (ago > REST.soon && r.id !== this.final) back.push(r); continue; }
      const m = match(r.osoby, who); if (m && siegna(r, g.members, m)) l.push([this.worth(r, zone) + (r.noc ? 2 : 0) + (r.osoby.length === who.length ? 1 : 0) + this.rand(), r, m]);
    }
    // Nic innego nie pasuje: lepiej powtórzyć najdawniej słyszaną niż milczeć, byle nie ostatnią.
    if (!l.length) for (const r of back) { const m = match(r.osoby, who); if (m && siegna(r, g.members, m)) l.push([this.ago(r.id), r, m]); } if (!l.length) return null; const [, r, m] = l.sort((a, b) => b[0] - a[0])[0]; return [r, m];
  }
  scene(r, cast, first, wait, more = {}) {
    const who = cast.map((a) => a.who), ids = this.files(r), st = more.place && (this.e.stages ?? []).find((q) => q.place === more.place), all = st?.cast?.(), at = all ? { place: more.place, scene: st.scene.id, slots: cast.map((a) => all.indexOf(a)) } : null; return !!ids && this.add({ key: r.id, ch: ['ludzie', 'ludzie2', 'ludzie3', 'ludzie4'].find((c) => (this.free[c] ?? 0) <= this.t && ![...this.live, ...this.queue].some((q) => q.ch === c)) ?? 'ludzie', scene: true, place: more.place, at, who, again: more.again, was: more.was, heard: more.heard, known: more.known, team: more.team, rest: more.rest, stray: more.stray, done: more.done, back: () => !!this.front && this.front.talk !== r, vol: () => (this.front && this.front.talk !== r ? 0.35 : 1), talk: r, first, pri: 2, ids, cast, turn: (i) => r.kwestie[i].o, pause: (i) => pauseOf(r, i), mood: (i) => r.kwestie[i].gest, busy: () => cast.some((a) => a.dodge), until: this.t + wait, room: SPOTS[more.place ?? (more.team ? '' : r.gdzie)]?.pod ?? cast[0].y < -2, person: true, heads: () => cast.filter((a) => a.live), head: (i) => { const n = r.kwestie[i].o, a = cast[n]; return a.live && a.who === who[n] ? head(a) : null; }, src: (i) => { const n = r.kwestie[i].o, a = cast[n]; return a.live && a.who === who[n] ? mouthOf(a) : null; } });
  }
  // Czy grupa (g) właśnie rozmawia albo na nią lub na miejsce czeka przerwana rozmowa; wtedy jej skład się nie zmienia.
  kept(g, place) { if (g && [...this.live, ...this.queue].some((q) => q.team === g)) return true; for (const h of this.held.values()) if (place ? h.at?.place === place : h.team === g) return true; return false; }
  // Ci sami ludzie po powrocie gracza: w stałym miejscu ta sama scena i kolejność, na ulicy te same postacie (`who`), choć ktoś mógł w międzyczasie zniknąć i stanąć od nowa. `actors` to w grze Set, nie tablica.
  again(h) {
    const at = h.at, e = this.e; let l; if (at) { const c = (e.stages ?? []).find((q) => q.place === at.place && q.scene?.id === at.scene)?.cast?.(); l = c && at.slots.map((i) => c[i]); }
    else { l = h.who.map(() => null); for (const a of e.actors ?? []) if (a.live && !a.inside) { const i = h.who.indexOf(a.who); if (i >= 0) l[i] = a; } }
    return l?.length && l.every((a) => a?.live && !busy(a) && !(a.dodge && a.dodge.stage !== 'wait')) ? l : null;
  }
  // Gracz wrócił do przerwanej rozmowy: leci dalej od kwestii, której już nie słyszał. Po REST.back przepada i może zacząć się od nowa.
  resume() {
    const me = this.e.me; let best = null, near = 14; for (const [id, h] of this.held) {
      if (this.t - h.t > REST.back) { this.held.delete(id); if (!h.known) this.forget(id, h.was); continue; }
      const p = this.where.get(id); if (p && dist(p, me) > 30) continue; const c = this.again(h), d = c ? dist(c[0], me) : 99; if (d <= near && Math.abs(c[0].y - me.y) < 3) { near = d; best = [id, h, c]; }
    }
    if (!best) return false; const [id, h, c] = best; this.held.delete(id); return this.scene(TALKS.find((r) => r.id === id), c, h.i, 2, { ...h, again: true, rest: (h.team?.members ?? []).filter((a) => a.live && !c.includes(a)) });
  }
  // Potrącony przez gracza (odskok.js, stan z ciałem w `c`): krzyczy, padając, a po wstaniu wygarnia. Przerywa to rozmowę, w której był.
  wscieka(e) {
    for (const a of e.actors) {
      const L = a.padl; if (!L || !a.live || L.stage === 'wraca') continue; const po = L.stage === 'zly' && L.t > 0.25, q = (this.padli ??= new WeakMap()).get(L) ?? 0; if (q === 2 || (q === 1 && !po)) continue; this.padli.set(L, po ? 2 : 1);
      if (!q) for (const v of [...this.live]) if (v.scene && v.cast.includes(a) && !v.v.done) { v.v.held = v.v.i ?? 0; v.v.stop?.(); } this.queue = this.queue.filter((v) => !v.scene || !v.cast?.includes(a));
      if (po) for (const v of this.live) if (v.ch === 'okrzyk' && v.shout === a) { v.v.stop?.(); } if (dist(a, e.me) < 30) this.krzyk(a, po ? ZLY : PADA);
    }
  }
  krzyk(a, nry) {
    const y = years(a.who?.age ?? 0.4), sex = a.who?.woman ? 'k' : 'm', all = []; if (!a.who) return false;
    for (const nr of nry) { const q = SHOUTS.find((o) => o.nr === nr); for (const g of q?.glosy ?? []) { const id = shoutFile(q, g, this.has, this.mild); if (!id || g.plec !== sex) continue; const off = Math.max(0, g.wiek[0] - y, y - g.wiek[1]); if ((g.wiek[0] >= 60) !== (y >= 58)) continue; all.push([off + nry.indexOf(nr) * 3 + (this.ago(`okrzyk${nr}`) < 60 ? 12 : 0) + this.rand() * 9, id, nr]); } }
    if (!all.length) return false; const [, id, nr] = all.sort((p, q) => p[0] - q[0])[0], who = a.who, on = () => a.live && a.who === who; this.queue = this.queue.filter((q) => q.ch !== 'okrzyk'); this.free.okrzyk = 0;
    return this.add({ key: `okrzyk${nr}`, ch: 'okrzyk', shout: a, pri: 9, ids: [id], until: this.t + 1.5, slack: 1.5, room: a.y < -2, person: true, mouth: true, mood: () => 'krzyk', head: () => (on() ? head(a) : null), src: () => (on() ? mouthOf(a) : null) });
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
  // Rzecz w dłoni rozmówcy `i` (pole `trzyma`) i podanie jej w kwestii `podaje[0]`; po niej rzecz ma już druga osoba. Kto wrócił do przerwanej rozmowy po tej kwestii, widzi ją od razu w nowych rękach.
  rzecz(q, t, i, now) {
    const { trzyma: M, podaje: G } = q.talk ?? {}; if (!M) return; if (!G) { t.trzyma = M[i] ?? null; return; } const [k, od, komu] = G, co = M[od], po = now >= k;
    t.trzyma = i === (po ? komu : od) ? co : null; if (now === k && (i === od || i === komu)) t.podaje = (q.dane ??= [od, komu].map((n) => ({ kto: n, co, daje: n === od }))).find((d) => d.kto === i);
  }
  // Grupa patrzy na mówiącego, a on na tego, kto odezwie się po nim: a.talk = { mate, says, open, mood } czyta ruch postaci (open = rozwarcie ust 0–1, mood = nastrój kwestii); po rozmowie null.
  look() {
    const on = new Set(); for (const q of this.live) if (q.scene && q.v && !q.v.done) {
      const now = q.v.i ?? 0, n = q.turn(now); let k = now; while (k < q.ids.length && q.turn(k) === n) k++; if (k === q.ids.length) for (k = now; k > 0 && q.turn(k) === n;) k--; const to = q.cast[q.turn(k)];
      for (const a of q.rest ?? []) { on.add(a); if (!a.talk || a.talk.hum) a.talk = { mate: null, says: false, open: 0, mood: undefined }; a.talk.mate = q.cast[n]; a.talk.mood = q.mood(now); } // reszta grupy słucha
      q.cast.forEach((a, i) => { on.add(a); if (a.talk?.hum) a.talk = null; const says = i === n && q.v.loud !== false, mate = i === n ? to : q.cast[n], t = (a.talk ??= { mate, says, open: 0, mood: undefined }); t.mate = mate; t.says = says; t.open = i === n ? q.v.open : 0; t.mood = q.mood(now); this.rzecz(q, t, i, now); }); // loud = false w przerwie między kwestiami
    }
    for (const q of this.live) if (q.shout && q.v && !q.v.done) { const a = q.shout; on.add(a); if (a.talk?.hum) a.talk = null; const t = (a.talk ??= { mate: null, says: true, open: 0, mood: 'krzyk' }); t.says = true; t.mood = 'krzyk'; t.open = q.v.open; }
    for (const a of this.pairs) if (!on.has(a)) a.talk = null; this.pairs = on;
  }
}
