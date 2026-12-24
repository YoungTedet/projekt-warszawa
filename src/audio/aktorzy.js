// Obsada rozmów: ustawia w miejscach z danych tyle osób, ile ma scena, z płcią i wiekiem z tekstu. Wczytuje się tylko razem z nagraniami.
// Postacie pojawiają się, zmieniają i znikają tylko wtedy, gdy gracz ich nie widzi. O tym, która scena jest następna, decyduje lektor.js.
import { People } from '../people/crowd.js';
import { act } from '../people/rozmowa.js';
import { person } from '../people/wardrobe.js';
import { SPOTS, layout } from './glosy.js';

const SETS = 2, EACH = 6, NEAR = 85, FAR = 110;
const AGE = (y) => (y < 14 ? 0.1 : y < 60 ? 0.24 + ((y - 16) / 44) * 0.44 : 0.78 + ((Math.min(y, 85) - 60) / 25) * 0.2); // lata → wiek postaci z garderoby
const hash = (s, k) => { const v = Math.sin(s * 91.7 + k * 47.3) * 43758.5453; return v - Math.floor(v); };

export class Aktorzy {
  constructor(scene, lektor, { seen, post, seats }) {
    for (const p of Object.values(SPOTS)) if (p.lawka && seats) for (let i = seats.length - 1; i >= 0; i--) if (Math.hypot(seats[i].x - p.x, seats[i].z - p.z) < 1) seats.splice(i, 1); // ławka sceny nie jest dla przechodniów
    this.pool = People.of(scene); this.lektor = lektor; this.seen = seen; this.post = post; this.posted = new Set(); this.t = 0; this.at = null;
    this.sets = Array.from({ length: SETS }, () => ({ place: null, scene: null, used: [], x: 0, y: 0, z: 0, all: Array.from({ length: EACH }, () => this.pool.add({ live: false, x: 0, y: 0, z: 0, ang: 0, rowA: 1, rowB: 1, mix: 0, grip: 0, turn: 0, nod: 0, twist: 0, eye: 0, eyeY: 0, talk: null, dodge: null, play: null, open: 0, smile: 0, brow: 0, shift: 0, until: 0, base: 'idle', clip: 'idle' })) }));
    for (const q of this.sets) q.cast = () => this.cast(q); this.pool.hooks.push((dt, t) => this.animate(dt, t));
  }
  // Czy punkt jest poza wzrokiem gracza; innego poziomu nie widać, a po skoku do miejsca (jump) można ustawiać od razu.
  hidden(p) { const C = this.pool.cam, y = p.y ?? 0, dx = p.x - C.x, dz = p.z - C.z, d = Math.hypot(dx, dz); if (this.jump || Math.abs(C.y - 1.7 - y) > 6 && p.pod !== false || d > NEAR) return true; if (C.ready && dx * C.fx + dz * C.fz < -2 && d > 5) return true; return p.pod === false || y > -2 ? d > 45 && !this.seen(p.x, p.z) : false; }
  // Raz na klatkę; zwraca ustawione sceny dla lektora.
  update(dt, me, night) {
    this.t -= dt; if (this.t > 0) return this.sets; this.t = 0.25; this.jump = !this.at || Math.hypot(me.x - this.at.x, me.z - this.at.z) + Math.abs(me.y - this.at.y) > 25; this.at = { x: me.x, y: me.y, z: me.z };
    const away = (p) => Math.hypot(p.x - me.x, p.z - me.z) + Math.abs((p.y ?? 0) - me.y) * 2;
    for (const q of this.sets) if (q.place) {
      const p = SPOTS[q.place], busy = q.used.some((a) => a?.talk) || this.lektor.held.has(q.scene.id); if (busy || !this.hidden(p)) continue;
      if (away(p) > FAR) { this.clear(q); continue; } const heard = this.lektor.ago(q.scene.id) < 1e8, off = (q.scene.noc && !night) || !this.lektor.files(q.scene); if (heard || off) { const next = this.lektor.pick(q.place, night); if (next && next !== q.scene) this.put(q, q.place, next); else if (off) this.clear(q); }
    }
    const free = Object.keys(SPOTS).filter((k) => away(SPOTS[k]) < NEAR && !this.sets.some((q) => q.place === k)).sort((a, b) => away(SPOTS[a]) - away(SPOTS[b]));
    for (const k of free) { const q = this.sets.find((s) => !s.place); if (!q) break; if (!this.hidden(SPOTS[k])) continue; const r = this.lektor.pick(k, night); if (r) this.put(q, k, r); }
    return this.sets;
  }
  clear(q) { for (const a of q.all) { a.live = false; a.talk = a.dodge = a.play = null; } q.place = q.scene = null; q.used = []; }
  put(q, place, r) {
    this.clear(q); const p = SPOTS[place], spots = layout(r, p); Object.assign(q, { place, scene: r, x: p.x, y: p.y ?? 0, z: p.z }); let n = 0;
    q.used = r.osoby.map((o, i) => {
      if (o.stala) return null; const a = q.all[n++], s = spots[i], call = r.kiedy === 'telefon', base = call ? 'call' : s.sit ? 'sit' : 'listen', seed = hash(+r.id, i + 1), w = [...(call ? ['phone'] : []), ...(o.rzecz ?? [])];
      this.pool.dress(a, person(seed, { woman: o.plec === 'k', age: AGE(o.wiek), with: w, without: call ? ['tote'] : [] }));
      return Object.assign(a, { live: true, x: s.x, y: q.y, z: s.z, ang: s.ang, base, clip: base, shift: seed * 7, mix: 0, turn: 0, nod: 0, twist: 0, eye: 0, until: 0, talk: null, dodge: null, play: null, open: 0, smile: 0, brow: 0 });
    });
    if (q.y > -2 && !this.posted.has(place)) { this.posted.add(place); this.post(p.x, p.z, 1.4); } // idący omijają grupę
  }
  // Osoby sceny w kolejności z danych; `stala` to ktoś, kto już tam stoi (sprzedawca), właściwej płci.
  cast(q) {
    if (!q.scene) return null; const out = q.scene.osoby.map((o, i) => { if (!o.stala) return q.used[i]; let best = null, d = 7; for (const a of this.pool.actors) { const k = a.live && a.clip === o.stala && !!a.who?.woman === (o.plec === 'k') && Math.abs(a.y - q.y) < 1 ? Math.hypot(a.x - q.x, a.z - q.z) : 99; if (k < d) { d = k; best = a; } } return best; });
    return out.every((a) => a?.live) ? out : null;
  }
  // Ruch rozmówców robi people/rozmowa.js; kto odskakuje przed deską (dodge), tego prowadzi odskok.js.
  animate(dt, t) { for (const q of this.sets) if (q.scene) for (const a of q.used) if (a?.live && !(a.dodge && a.dodge.stage !== 'wait')) act(a, dt, t, q.used); }
}
