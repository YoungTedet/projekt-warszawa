// Scenki z src/data/scenki.js w grze: osoby, psy i smycze prowadzone przez akty przypięte do kwestii. Rozmowę odtwarza lektor.js, któremu `sceny()` podaje gotową obsadę.
// Podgląd: ?scenka=184 (albo id scenki); wtedy bez właściwych nagrań leci rozmowa zastępcza.
import { SCENKI, ParaPsow, aktDla, gest, naSwiat, tor } from '../data/scenki.js';
import { wrap } from './dog-rig.js';
import { gaze } from './crowd.js';
import { CLIPS, rowOf } from './human.js';
import { act } from './rozmowa.js';
import { Hulajnoga, WMiescie } from './scenki-hulajnoga.js';
import { Paczkomat } from './scenki-paczkomat.js';
import { Stol } from './scenki-stol.js';
import { worldUniforms } from '../world/shared.js';
import { siedza, usiadz } from './scenki-siedza.js';
import { stoja, ustaw, zacznie } from './scenki-stoja.js';
import { ubierz } from './scenki-wyglad.js';

const NEAR = 95, FAR = 130, KOLANO = 0.42, CZAS = 420, clamp = (v) => Math.max(0, Math.min(1, v)), ease = (v) => v * v * (3 - 2 * v); // CZAS: po rozejściu się wracają najwcześniej po tylu sekundach
export class Scenki {
  constructor(scene, idlers) {
    this.scene = scene; this.idlers = idlers; this.pool = idlers.pool; this.tylko = new URLSearchParams(globalThis.location?.search ?? '').get('scenka'); this.lista = []; this.talks = null; this.post = false;
    this.wszystkie = SCENKI.map((S) => ({ S, osoby: null, live: false, wraca: 0, x: S.x, y: S.y, z: S.z, scene: null, nr: 0, akt: null, cykl: 0, t: 0, koniec: 0, cast: null }));
    for (const s of this.wszystkie) s.cast = () => (s.live && !s.koniec && s.osoby.every((a) => a.live) && (!s.hul || s.hul.faza === 'okrzyk' || s.scena) && zacznie(s) ? (s.S.mowi ? s.osoby.slice(0, s.S.mowi) : s.osoby) : null);
    this.pool.hooks.push((dt, t, C) => this.frame(dt, t, C));
  }
  widac(s, C) { if (s.y < -2) return C.y < -6 && Math.hypot(s.x - C.x, s.z - C.z) < 45; /* peron widać dopiero ze schodów */ const dx = s.x - C.x, dz = s.z - C.z, d = Math.hypot(dx, dz); return C.y > -1.2 && (d < 30 || (d < 160 && (dx * C.fx + dz * C.fz) / d > 0.3)); }
  // Sceny dla lektora: te, które stoją i mają nagrania (w podglądzie także zastępcze).
  sceny(lektor) {
    this.lektor = lektor; if (!this.talks) { this.talks = []; import('../audio/glosy.js').then((m) => { this.talks = m.TALKS; }); }
    this.lista.length = 0; for (const s of this.wszystkie) { if (!s.live || s.koniec) continue; if (!s.scene && this.talks.length) { const f = (id) => { const r = id && this.talks.find((q) => q.id === id); return r && lektor.files(r) ? r : null; }; s.scene = f(s.S.rozmowa) ?? (this.wybrana(s.S) ? f(s.S.zastepcza) : null); } if (s.scene && this.wybrana(s.S) && !lektor.live.some((q) => q.talk === s.scene) && !lektor.held.has(s.scene.id)) lektor.said.delete(s.scene.id); /* w podglądzie rozmowa może się powtarzać */ if (s.scene && (!s.hul || s.hul.faza === 'okrzyk' || s.scena || !(lektor.ago(s.scene.id) < 900))) this.lista.push(s); /* para czekająca na hulajnogę też jest na liście, żeby inna grupka obok nie zaczęła rozmowy; rusza dopiero z okrzykiem, bo wcześniej `cast` zwraca null */ } return this.lista;
  }
  wybrana(S) { return this.tylko !== null && (this.tylko === S.id || this.tylko === S.rozmowa); }
  postaw(s) {
    const S = s.S; s.osoby ??= S.osoby.map((o) => this.pool.add({ live: false, x: 0, y: 0, z: 0, ang: 0, rowA: 1, rowB: 1, mix: 0, grip: o.jedzie ? 4 : S.psy ? 8 : 0, lean: 0, turn: 0, nod: 0, twist: 0, eye: 0, eyeY: 0, until: 0, talk: null, play: null, dodge: S.jazda ? undefined : null, open: 0, smile: 0, brow: 0, shift: 0, clip: 'leashStand' }));
    if (S.jazda) {
      S.osoby.forEach((o, i) => { const a = s.osoby[i], [x, z] = naSwiat(S, o.q ?? S.jazda.od, o.p ?? S.jazda.tor); ubierz(this.pool, a, o); Object.assign(a, { live: true, x, y: S.y, z, ang: S.ang + (o.kat ?? 0), clip: 'listen', shift: o.ziarno * 7, talk: null, play: null, turn: 0, nod: 0, twist: 0, g: null, mix: 0, rowA: rowOf('listen', 0), rowB: rowOf('listen', 0) }); }); s.hul ??= new Hulajnoga(this.scene, s); s.hul.reset(); s.live = true; s.koniec = 0; s.nr = 0; s.scena = false; s.slowa = false; this.zajmij(s, tor(S)); this.idlers.sim?.walkers.fright.goscie.push(...s.hul.goscie); return;
    }
    S.osoby.forEach((o, i) => { const a = s.osoby[i], [x, z] = naSwiat(S, o.q, o.p); ubierz(this.pool, a, o); Object.assign(a, { live: true, x, y: S.y, z, q: o.q, p: o.p, kat: Math.atan2(o.patrz[1] - o.p, o.patrz[0] - o.q), clip: 'leashStand', shift: o.ziarno * 7, talk: null, play: null, turn: 0, nod: 0, twist: 0, droga: 0, krok: 0, g: null, idzie: 0 }); a.ang = a.kat + S.ang; });
    if (S.paczka) { s.osoby.forEach((a, i) => { a.clip = 'listen'; a.cel = null; a.rowA = a.rowB = rowOf('listen', a.shift); a.mix = 0; }); s.pacz ??= new Paczkomat(this.scene, s); s.pacz.reset(); s.live = true; s.koniec = 0; s.nr = 0; s.slowa = false; this.zajmij(s, [[1.1, 0, 0.9], [1.4, -1.2, 0.7], [1.4, 1.3, 0.6]]); return; }
    if (S.stoja) { ustaw(s); s.live = true; s.koniec = 0; s.nr = 0; s.slowa = false; if (S.y > -2) this.zajmij(s, S.osoby.map((o) => [o.q, o.p, 0.6])); return; }
    if (S.siedza) { usiadz(s); s.live = true; s.koniec = 0; s.nr = 0; s.slowa = false; return; }
    s.psy = new ParaPsow(S); s.rys = s.psy.psy.map((d) => ({ breed: d.breed, coat: d.coat, seed: d.seed, long: d.long, loose: false, y: S.y })); s.zwis = s.psy.psy.map((d) => ({ seed: d.seed, long: 0.8, loose: false })); s.live = true; s.koniec = 0; s.nr = 0; s.mowi = false; s.akt = S.cicho[0][0]; s.cykl = 0; s.t = 0; s.ludzie = s.osoby.map(() => ({ x: 0, z: 0, ang: 0 }));
    const W = this.idlers.sim?.walkers; if (W && !s.post) { s.post = true; W.post(...naSwiat(S, 0.6, 0), 2); }
  }
  // Miejsce wyłączone z chodzenia, dopóki scenka stoi: [q, p, promień]. Pasy na okolicznych odcinkach liczą się od nowa.
  zajmij(s, T) { const W = this.idlers.sim?.walkers; if (!W || s.slupki) return; s.slupki = T.map(([q, p, r]) => { const o = [...naSwiat(s.S, q, p), r]; W.post(...o); return o; }); this.policz(s, W); }
  zwolnij(s) { const W = this.idlers.sim?.walkers; if (!W || !s.slupki) return; for (const [k, l] of W.posts) { const n = l.filter((a) => !s.slupki.some((o) => o[0] === a[0] && o[1] === a[1] && o[2] === a[2])); if (n.length !== l.length) W.posts.set(k, n); } this.policz(s, W); s.slupki = null; }
  policz(s, W) { const q = {}; for (const e of W.edges) { if (!e.room) continue; let near = false; for (let u = 0; u <= e.length && !near; u += 2) { e.point(u, 0, q); near = s.slupki.some((o) => Math.hypot(o[0] - q.x, o[1] - q.z) < 4); } if (near) { e.room = null; e.asked = false; W.want(e); } } }
  zdejmij(s, t) { s.live = false; s.stol?.schowaj(); if (s.pacz) { s.pacz.schowaj(); this.zwolnij(s); } if (s.S.stoja) this.zwolnij(s); if (s.hul) { s.hul.schowaj(); this.zwolnij(s); const F = this.idlers.sim?.walkers.fright; if (F) F.goscie = F.goscie.filter((o) => !s.hul.goscie.includes(o)); } for (const a of s.osoby) { a.live = false; a.talk = null; } s.nagr = null; if (s.koniec) s.wraca = t + CZAS; s.koniec = 0; }
  // Numer kwestii: z trwającej albo przerwanej rozmowy; zastępcza ma inną długość, więc jest rozciągnięta na akty scenki.
  kwestia(s) {
    const L = this.lektor, r = s.scene; if (!L || !r) return -1; const v = L.live.find((q) => q.talk === r)?.v, h = L.held.get(r.id), i = v ? v.i ?? -1 : h ? h.i : -1; s.mowi = !!v; if (i < 0) return -1; return r.id === s.S.rozmowa ? i : Math.floor((i * s.S.kwestii) / r.kwestie.length);
  }
  frame(dt, t, C) {
    for (const s of this.wszystkie) {
      const d = Math.hypot(C.x - s.x, C.z - s.z) + Math.abs(C.y - s.y) * 0.5;
      const spi = (s.S.noc === false && worldUniforms.uNight.value > 0.5) || (s.y < -2 && C.y > -2); /* ogródki nocą puste */ if (!s.live) { if (!spi && d < NEAR && t >= s.wraca && C.ready && (!this.widac(s, C) || this.wybrana(s.S) || !this.byl)) this.postaw(s); else continue; }
      else if (d > FAR || (spi && !this.widac(s, C)) || (s.koniec && t - s.koniec > 12 && !this.widac(s, C) && !(s.S.pociag && C.y < -6))) { this.zdejmij(s, t); continue; }
      s.osoby.forEach((q, i) => ubierz(this.pool, q, s.S.osoby[i])); // siatki z postacie.js wczytują się po mieście
      if (s.hul) this.jazda(s, dt, t, C); else if (s.pacz) this.przyPaczkomacie(s, dt, t); else if (s.S.siedza) this.naSiedzaco(s, dt, t); else if (s.S.stoja) this.naStojaco(s, dt, t); else this.graj(s, dt, t, d > 45);
    }
    if (C.ready) this.byl = true;
    // Chłopak na hulajnodze poza scenką: jedna z hulajnóg w ruchu ulicznym.
    const sim = this.idlers.sim, S = this.wszystkie.find((q) => q.S.jazda); if (!sim || !S) return; if (!this.brokul && C.ready) { for (const a of this.pool.actors) if (a.b?.scooter) { this.brokul = new WMiescie(this.scene, sim, a, S.S.osoby[0], this.tylko === 'brokul'); break; } } this.brokul?.klatka(dt, C, this.pool, this.lektor, S.live);
  }
  // Dwie pierwsze kwestie wczytane zawczasu: okrzyk musi paść w chwili przejazdu. Po 12 s czekania rusza mimo to.
  gotowe(s, L) { if (!s.scene || !L.load) return true; if (!s.nagr) { s.nagr = { ok: false, t: s.hul.tf }; Promise.all((L.files(s.scene) ?? []).slice(0, 2).map((id) => L.load(id))).then(() => { if (s.nagr) s.nagr.ok = true; }); } return s.nagr.ok || s.hul.tf - s.nagr.t > 12; }
  // Lektor zdąży zacząć: nikt nie rozmawia obok (dalsza rozmowa nie przeszkadza, tak samo liczy to lektor.js).
  cisza(s, L) { const l = L.live.filter((q) => q.talk); return l.length < 2 && !L.queue.some((q) => q.talk) && l.every((q) => (q.cast ?? []).every((a) => Math.hypot(a.x - s.x, a.z - s.z) > 12)); }
  // Scenka z hulajnogą: rozmowa rusza razem z okrzykiem; gdy lektor nie zdąży, zanim chłopak odjedzie, tym razem kończy się na strachu.
  jazda(s, dt, t, C) {
    const L = this.lektor, nr = s.koniec ? -1 : this.kwestia(s); if (L && nr < 0 && s.hul.faza === 'okrzyk' && L.calm > 0) L.calm = 0; /* okrzyk nie może czekać na swoją kolej */ if (nr >= 0) { s.scena = s.slowa = true; s.nr = nr; } else if (s.slowa && s.nr >= s.S.kwestii - 2) { s.koniec = t; s.slowa = s.scena = false; }
    s.hul.graj(dt, t, C, this.pool, nr, !!L && this.cisza(s, L) && !(s.scene && L.ago(s.scene.id) < 900) /* niedawno słyszana: bez rozmowy nie ma i zdarzenia */ && this.gotowe(s, L)); if (s.hul.faza === 'nic' && s.hul.P.koniec && (Math.hypot(s.osoby[0].x - C.x, s.osoby[0].z - C.z) > 34 || !this.widac({ x: s.osoby[0].x, y: s.y, z: s.osoby[0].z }, C))) { s.hul.reset(); [s.osoby[0].x, s.osoby[0].z] = naSwiat(s.S, s.S.jazda.od, s.S.jazda.tor); } // nieudana próba: od razu wraca na początek, bo oba końce toru są daleko od pary
    if (s.hul.faza === 'po' && !s.scena && !s.koniec) { s.po = (s.po ?? 0) + dt; if (s.po > 25) { s.koniec = t; s.po = 0; } }
  }
  naSiedzaco(s, dt, t) {
    const nr = s.koniec ? -1 : this.kwestia(s); if (nr >= 0) { s.nr = nr; s.slowa = true; } else if (s.slowa) { if (s.nr >= s.S.kwestii - 2) { s.koniec = t; s.scene = null; for (const a of s.osoby) { a.droga = 0; a.idzie = 0; a.krok = 0; } } s.slowa = false; }
    siedza(s, this.pool, this.lektor, dt, t, nr, (i) => this.osoba(s, s.osoby[i], i, -1, dt, t)); if (s.S.siedza.stol) (s.stol ??= new Stol(this.scene, s.S)).graj(s.osoby);
  }
  naStojaco(s, dt, t) {
    const nr = s.koniec ? -1 : this.kwestia(s); if (nr >= 0) { s.nr = nr; s.slowa = true; } else if (s.slowa) { if (s.nr >= s.S.kwestii - 2) { s.koniec = t; s.scene = null; for (const a of s.osoby) { a.droga = 0; a.idzie = 0; a.krok = 0; } } s.slowa = false; }
    if (stoja(s, this.pool, this.lektor, dt, t, nr, (i) => this.osoba(s, s.osoby[i], i, -1, dt, t))) this.zdejmij(s, t);
  }
  przyPaczkomacie(s, dt, t) {
    const nr = s.koniec ? -1 : this.kwestia(s); if (nr >= 0) { s.nr = nr; s.slowa = true; } else if (s.slowa && s.nr >= s.S.kwestii - 2) { s.koniec = t; s.slowa = false; s.scene = null; for (const a of s.osoby) { a.droga = 0; a.idzie = 0; a.krok = 0; } } else if (s.slowa) s.slowa = false;
    s.pacz.graj(dt, t, nr, !!s.koniec); if (s.koniec) for (const i of [1, 2]) this.osoba(s, s.osoby[i], i, -1, dt, t); // Bartosz i Kinga odchodzą, Halina dzwoni do syna
  }
  graj(s, dt, t, far) {
    const S = s.S, was = s.nr, nr = s.koniec ? -1 : this.kwestia(s); s.t += dt;
    if (s.koniec) s.akt = 'odejscie';
    else if (nr >= 0) { s.nr = nr; s.akt = aktDla(S, nr); s.slowa = true; if (s.akt === 'odejscie') s.akt = 'odplot'; }
    else if (s.slowa && was >= S.kwestii - 2) { s.koniec = t; s.slowa = false; s.scene = null; s.akt = 'odejscie'; }
    else { if (s.slowa) { s.slowa = false; s.nr = 0; s.cykl = 0; s.t = 0; } const [a, sec] = S.cicho[s.cykl]; s.akt = a; if (s.t > sec) { s.t = 0; s.cykl = (s.cykl + 1) % S.cicho.length; } }
    s.osoby.forEach((a, i) => { const off = a.dodge && a.dodge.stage !== 'wait'; if (!off) this.osoba(s, a, i, nr, dt, t); const L = s.ludzie[i], c = Math.cos(S.ang), q = Math.sin(S.ang), V = a.dodge?.view, x = (V ? V[0] : a.x) - S.x, z = (V ? V[1] : a.z) - S.z; L.x = x * c + z * q; L.z = z * c - x * q; L.ang = a.ang - S.ang; });
    s.psy.krok(Math.min(dt, 0.05), s.akt, s.ludzie); const E = this.pool.extras, H = [0, 0];
    s.psy.psy.forEach((d, i) => {
      const r = s.rys[i], a = s.osoby[i], hand = [...this.idlers.patelnia.grip(a, 1)]; [r.x, r.z] = naSwiat(S, d.x, d.z); Object.assign(r, { ang: wrap(d.ang + S.ang), v: d.v, turn: d.turn, act: d.act, gaze: d.gaze, joy: d.joy });
      const c = Math.cos(S.ang), q = Math.sin(S.ang), hx = hand[0] - S.x, hz = hand[2] - S.z; H[0] = hx * c + hz * q; H[1] = hz * c - hx * q; const Z = s.psy.zaczep(i, H, s.ludzie);
      if (!Z) { if (r.zaczep) { r.mid = null; r.zaczep = false; } E.dog(r, hand, () => S.y, dt, far); return; }
      if (!r.zaczep) { r.mid = null; s.zwis[i].mid = null; r.zaczep = true; } const [x, z] = naSwiat(S, ...Z), k = [x, S.y + KOLANO, z]; E.dog(r, k, () => S.y, dt, far); if (E.lines.count < 40) E.rope(s.zwis[i], k, hand, dt, S.y);
    });
  }
  osoba(s, a, i, nr, dt, t) {
    const S = s.S, o = S.osoby[i];
    if (s.koniec) { // rozchodzą się każdy w swoją stronę
      const cel = (a.trasa ?? o.wyjscie)[a.droga], [x, z] = cel ? naSwiat(S, ...cel) : [a.x, a.z], L = Math.hypot(x - a.x, z - a.z); if (cel && L < 0.35) a.droga++; const idzie = cel && (s.S.stoja || t - s.koniec > 0.8 + i * 0.7); a.idzie += ((idzie ? 1.15 : 0) - a.idzie) * Math.min(1, dt * 3);
      if (idzie) a.ang += Math.max(-2.2 * dt, Math.min(2.2 * dt, wrap(Math.atan2(z - a.z, x - a.x) - a.ang))); const v = a.idzie * dt * (idzie ? Math.max(0.15, Math.cos(wrap(Math.atan2(z - a.z, x - a.x) - a.ang))) : 1); a.x += Math.cos(a.ang) * v; a.z += Math.sin(a.ang) * v; const stoi = S.psy ? 'leashStand' : 'idle', chod = S.psy ? 'leash' : a.woman ? 'walkW' : 'walkM'; a.krok += v / ((CLIPS[chod].stride ?? 1.3) * a.tall);
      a.rowA = rowOf(stoi, t / CLIPS[stoi].dur + a.shift); a.rowB = rowOf(chod, a.krok); a.mix = clamp(a.idzie / 0.7); a.clip = stoi; a.play = null; gaze(a, 0, 0.12, dt, 0.1); return;
    }
    const g = nr >= 0 ? gest(S, nr, i) : null, ruch = g?.[3] ?? null, wzrok = g?.[4] ?? (s.akt === 'zaplatane' ? 'nogi' : 'psy'), T = [a.turn, a.nod, a.twist];
    if (ruch !== a.g) { a.g0 = a.clip; a.g = ruch; a.gk = 0; }
    if (ruch) { a.gk = Math.min(1, a.gk + dt * 2.8); const row = (c) => rowOf(c, t / CLIPS[c].dur + a.shift); a.rowA = row(a.g0); a.rowB = row(ruch); a.mix = ease(a.gk); a.clip = ruch; a.play = null; } else act(a, dt, t, s.osoby, { rest: 'leashStand', still: true });
    // Patrzą na psy, a nie na siebie; na rozmówcę tylko tam, gdzie mówią o tym dane.
    [a.turn, a.nod, a.twist] = T; const b = s.osoby[1 - i], d = s.rys[wzrok === 'psy' && Math.sin(t * 0.31 + i * 2) > 0 ? 1 - i : i], cel = wzrok === 'on' ? b : d, x = cel.x ?? a.x + 1, z = cel.z ?? a.z, w = wzrok === 'nogi' ? 0 : wrap(Math.atan2(z - a.z, x - a.x) - a.ang), D = Math.max(0.6, Math.hypot(x - a.x, z - a.z));
    a.ang += wrap(a.kat + S.ang - a.ang) * Math.min(1, dt * 2); gaze(a, -w, wzrok === 'on' ? 0 : wzrok === 'nogi' ? 0.55 : Math.min(0.5, 0.75 / D), dt, 0.3);
  }
}
