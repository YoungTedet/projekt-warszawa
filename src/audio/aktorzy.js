// Obsada rozmów: ustawia w miejscach z danych tyle osób, ile ma scena, z płcią i wiekiem z tekstu. Wczytuje się tylko razem z nagraniami.
// Postacie pojawiają się, zmieniają i znikają tylko wtedy, gdy gracz ich nie widzi. O tym, która scena jest następna, decyduje lektor.js.
import { People } from '../people/crowd.js';
import { act } from '../people/rozmowa.js';
import { person } from '../people/wardrobe.js';
import { buildProps } from '../people/props.js';
import { CLIPS, rowOf } from '../people/human.js';
import { seatLift } from '../people/siedziska.js';
import { SPOTS, layout, pauseOf } from './glosy.js';
import { looks as AGE } from './grupy.js';

const DECK = 0.1, RIDE = 1.7, AIR = 0.62, POP = 0.42; // deska rozmówcy: wysokość blatu (m), odjazd przed trikiem (m), czas (s) i wysokość kickflipa (m)
const ease = (t) => t * t * (3 - 2 * t), clamp = (v) => Math.max(0, Math.min(1, v));
const SETS = 7, EACH = 6, NEAR = 85, AHEAD = 125, FAR = 145; // obsady naraz; dalej niż NEAR nikt nie zauważy pojawienia się, więc miejsca przed idącym graczem obsadzamy między NEAR a AHEAD
const hash = (s, k) => { const v = Math.sin(s * 91.7 + k * 47.3) * 43758.5453; return v - Math.floor(v); };

export class Aktorzy {
  constructor(scene, lektor, { seen, post, seats }) {
    lektor.busyAt = (id, place) => this.sets.some((q) => q.place && q.place !== place && q.scene?.id === id); // ta sama rozmowa nie stoi w dwóch miejscach naraz
    for (const p of Object.values(SPOTS)) if (p.lawka && seats) for (let i = seats.length - 1; i >= 0; i--) if (Math.hypot(seats[i].x - p.x, seats[i].z - p.z) < 1) seats.splice(i, 1); // ławka sceny nie jest dla przechodniów
    this.pool = People.of(scene); this.lektor = lektor; this.seen = seen; this.post = post; this.posted = new Set(); this.t = 0; this.at = null;
    this.sets = Array.from({ length: SETS }, () => ({ place: null, scene: null, used: [], x: 0, y: 0, z: 0, all: Array.from({ length: EACH }, () => this.pool.add({ live: false, x: 0, y: 0, z: 0, ang: 0, rowA: 1, rowB: 1, mix: 0, grip: 0, turn: 0, nod: 0, twist: 0, eye: 0, eyeY: 0, talk: null, dodge: null, play: null, open: 0, smile: 0, brow: 0, shift: 0, until: 0, base: 'idle', clip: 'idle' })) }));
    this.scene = scene; this.boards = []; for (const q of this.sets) q.cast = () => this.cast(q); this.pool.hooks.push((dt, t) => this.animate(dt, t));
    this.pool.zmiana = (old, who) => { for (const q of [...lektor.live, ...lektor.queue, ...lektor.held.values()]) { const i = q.who?.indexOf(old) ?? -1; if (i >= 0) q.who[i] = who; } }; // telefon wzięty do ręki daje osobie nowy opis, a lektor po opisie poznaje mówiących
  }
  // Czy punkt jest poza wzrokiem gracza; innego poziomu nie widać, a po skoku do miejsca (jump) można ustawiać od razu.
  hidden(p) { const C = this.pool.cam, y = p.y ?? 0, dx = p.x - C.x, dz = p.z - C.z, d = Math.hypot(dx, dz); if (this.jump || Math.abs(C.y - 1.7 - y) > 6 && p.pod !== false || d > NEAR) return true; if (C.ready && dx * C.fx + dz * C.fz < -2 && d > 5) return true; return p.pod === false || y > -2 ? d > 45 && !this.seen(p.x, p.z) : false; }
  // Raz na klatkę; zwraca ustawione sceny dla lektora.
  update(dt, me, night) {
    this.t -= dt; if (this.t > 0) return this.sets; this.t = 0.25; this.jump = !this.at || Math.hypot(me.x - this.at.x, me.z - this.at.z) + Math.abs(me.y - this.at.y) > 25; this.at = { x: me.x, y: me.y, z: me.z };
    const away = (p) => Math.hypot(p.x - me.x, p.z - me.z) + Math.abs((p.y ?? 0) - me.y) * 2;
    for (const q of this.sets) if (q.place) {
      const p = SPOTS[q.place], busy = q.used.some((a) => a?.talk); if (busy || !this.hidden(p)) continue;
      if (away(p) > FAR) { this.clear(q); continue; } if (this.lektor.kept(null, q.place)) continue; const heard = this.lektor.ago(q.scene.id) < 1e8, off = (q.scene.noc && !night) || !this.lektor.files(q.scene); if (heard || off) { const next = this.lektor.pick(q.place, night); if (next && next !== q.scene) this.put(q, q.place, next); else if (off) this.clear(q); }
    }
    const free = Object.keys(SPOTS).filter((k) => away(SPOTS[k]) < AHEAD && !this.sets.some((q) => q.place === k)).sort((a, b) => away(SPOTS[a]) - away(SPOTS[b]));
    for (const k of free) {
      if (!this.hidden(SPOTS[k])) continue; let q = this.sets.find((s) => !s.place); if (!q) { const far = this.sets.filter((s) => !s.used.some((a) => a?.talk) && this.hidden(SPOTS[s.place])).sort((a, b) => away(SPOTS[b.place]) - away(SPOTS[a.place]))[0]; if (!far || away(SPOTS[far.place]) < away(SPOTS[k]) + 30) break; this.clear(far); q = far; } // komplet zajęty: obsada, od której gracz odszedł, przechodzi w bliższe miejsce
      const r = this.lektor.pick(k, night); if (r) this.put(q, k, r); }
    return this.sets;
  }
  // Deski rozmówców: leżą obok nóg albo ktoś na niej stoi (`deska` w danych). Siatki powstają dopiero przy pierwszej takiej scenie.
  deck(a, where, tint) {
    let m = this.boards.find((b) => !b.visible); if (!m) { [m] = buildProps([{ kind: 'board', x: 0, z: 0, ang: 0, tint: (tint + this.boards.length * 0.021) % 1 }]); m.matrixAutoUpdate = true; m.rotation.order = 'YXZ'; m.name = 'deska rozmówcy'; this.boards.push(m); this.scene.add(m); }
    m.visible = true; const on = where === 'stoi', c = Math.cos(a.ang), s = Math.sin(a.ang), v = on ? 0 : 0.48; Object.assign(a, { board: m, on, lift: on ? DECK : 0, ride: null, hx: a.x, hz: a.z, face: a.ang }); m.position.set(a.x - s * v + c * (on ? 0.03 : 0), a.y, a.z + c * v + s * (on ? 0.03 : 0)); m.rotation.set(0, -(a.ang + (on ? Math.PI / 2 : 0.12)), 0);
  }
  clear(q) { for (const a of q.all) { a.live = false; a.talk = a.dodge = a.play = null; if (a.board) { a.board.visible = false; a.board = null; a.on = false; a.lift = 0; a.ride = null; } } q.place = q.scene = null; q.used = []; }
  put(q, place, r) {
    this.clear(q); const p = SPOTS[place], spots = layout(r, p); Object.assign(q, { place, scene: r, x: p.x, y: p.y ?? 0, z: p.z }); let n = 0;
    q.used = r.osoby.map((o, i) => {
      if (o.stala) return null; const a = q.all[n++], s = spots[i], call = r.kiedy === 'telefon', base = call ? 'call' : s.sit ? 'sit' : 'listen', seed = hash(+r.id, i + 1), w = [...(call ? ['phone'] : []), ...(o.rzecz ?? []), ...(o.ma ? [o.ma] : [])];
      const who = person(seed, { woman: o.plec === 'k', age: AGE(o.wiek), with: w, without: call ? ['tote'] : o.deska ? ['tote', 'bag', 'hat', 'sun'] : [], ...(o.deska ? { fit: hash(seed, 3) < 0.6 ? 'jeans' : 'shorts' } : {}) });
      if (o.postac) who.kto = o.postac; if (o.rola) who.rola = o.rola; this.pool.dress(a, who); // `postac`: stała osoba z obsady (STALI), `rola`: ktoś w stroju, np. robotnik
      Object.assign(a, { live: true, x: s.x, y: q.y, z: s.z, ang: s.ang, base, clip: base, shift: seed * 7, mix: 0, turn: 0, nod: 0, twist: 0, eye: 0, until: 0, talk: null, dodge: null, play: null, open: 0, smile: 0, brow: 0 }); if (s.sit) a.y += seatLift(a.who); if (o.deska) { this.deck(a, o.deska, seed); if (a.on) a.y += DECK; } return a;
    });
    if (q.y > -2 && !this.posted.has(place)) { this.posted.add(place); this.post(p.x, p.z, 1.4); } // idący omijają grupę
  }
  // Osoby sceny w kolejności z danych; `stala` to ktoś, kto już tam stoi (sprzedawca), właściwej płci.
  cast(q) {
    if (!q.scene) return null; const out = q.scene.osoby.map((o, i) => { if (!o.stala) return q.used[i]; let best = null, d = 7; for (const a of this.pool.actors) { const k = a.live && a.clip === o.stala && !!a.who?.woman === (o.plec === 'k') && Math.abs(a.y - q.y) < 1 ? Math.hypot(a.x - q.x, a.z - q.z) : 99; if (k < d) { d = k; best = a; } } return best; });
    return out.every((a) => a?.live) ? out : null;
  }
  // Ruch rozmówców robi people/rozmowa.js; kto odskakuje przed deską (dodge), tego prowadzi odskok.js.
  animate(dt, t) { for (const q of this.sets) if (q.scene) for (const a of q.used) if (a?.live) { const off = a.dodge && a.dodge.stage !== 'wait'; if (a.on) { a.y = q.y + (off ? 0 : DECK); if (!off && this.trick(q, a, dt, t)) continue; } if (!off) act(a, dt, t, q.used, a.on ? { still: true } : undefined); } }
  // Kickflip w rozmowie: w kwestii z polem `trik` osoba odjeżdża bokiem, wraca i ląduje na początku następnej kwestii. Zwraca true, gdy sama ustawia ciało.
  trick(q, a, dt, t) {
    const r = q.scene, m = a.board, v = this.lektor.live.find((j) => j.talk === r)?.v, i = v?.i ?? -1, k = r.kwestie[i]; let R = a.ride;
    if (!R) { if (!k?.trik || q.used[k.trik - 1] !== a || a.did === v) return false; const p = v.parts?.at(-1); a.did = v; R = a.ride = { t: 0, all: Math.max(2.8, (p ? p.t1 - p.t0 : 2.5) + pauseOf(r, i + 1)) }; }
    R.t += dt; const u = clamp(R.t / R.all), pop = R.all - AIR - 0.1, f = (R.t - pop) / AIR, air = f > 0 && f < 1, d = RIDE * (u < 0.42 ? ease(u / 0.42) : 1 - ease((u - 0.42) / 0.58)), c = Math.cos(a.face), s = Math.sin(a.face), h = air ? 4 * POP * f * (1 - f) : 0;
    a.x = a.hx - s * d; a.z = a.hz + c * d; a.y = q.y + DECK + h; m.position.set(a.x + c * 0.03, q.y + (air ? h * 0.86 : 0), a.z + s * 0.03);
    const spin = air ? 2 * Math.PI * ease(clamp((f - 0.12) / 0.66)) : 0, y = 0.09 * Math.sin(spin / 2) ** 2; m.position.y += y; m.rotation.set(spin, -(a.face + Math.PI / 2), 0);
    if (u >= 1) { a.ride = null; a.x = a.hx; a.z = a.hz; a.y = q.y + DECK; m.position.set(a.x + c * 0.03, q.y, a.z + s * 0.03); m.rotation.x = 0; a.play = null; a.clip = 'idle'; return false; }
    // Ciało: ugięcie i praca rąk z klatek podskoku w miejscu, poza lotem zwykłe stanie.
    const H = CLIPS.hopF, g = (R.t - pop + 0.16) / (AIR + 0.42), idle = rowOf('idle', t / CLIPS.idle.dur + a.shift); if (H && g > 0 && g < 1) { a.rowA = idle; a.rowB = H.row + 0.5 + H.low + g * H.n; a.mix = ease(clamp(Math.min(g, 1 - g) * 7)); } else { a.rowA = a.rowB = idle; a.mix = 0; }
    a.clip = 'idle'; a.play = null; const w = 1 - Math.exp(-dt * 6); a.turn += (0 - a.turn) * w; a.twist += (0 - a.twist) * w; a.nod += (0.3 - a.nod) * w; return true;
  }
}
