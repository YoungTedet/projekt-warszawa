// Patelnia za dnia: mówca przez głośnik, okrzyki tłumu, zaczepki, ulotki, kwiaciarka i grajek. Kolejność kwestii układa ten plik, postacie i ruch prowadzi people/patelnia-widok.js (`mow`, `otworz`, `cisza`, zdarzenia). Bez DOM i WebAudio.
import { PLACE, placeFile } from './glosy.js';
import { fits } from './grupy.js';

const FAR = 48, id = (n, k) => `${n}.${String(k).padStart(2, '0')}`, dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const ABOUT = new Set(['71.04', '71.06', '71.11', '71.18']); // o Donaldzie: kwiaciarka może odpowiedzieć
export class Wiec {
  constructor(lektor) { this.L = lektor; this.on = null; this.next = {}; this.first = true; this.reply = null; this.gift = null; this.coin = false; this.last = null; this.mouths = new Map(); }
  has(n) { return !!placeFile(n, this.L.has, this.L.mild); }
  draw(n, from, to, skip = []) { const l = []; for (let k = from; k <= to; k++) if (!skip.includes(k) && this.has(id(n, k))) l.push(id(n, k)); return l.length ? this.L.draw(`miejsce.${n}.${from}`, l) : null; }
  busy(ch) { return [...this.L.live, ...this.L.queue].some((q) => q.ch === ch); }
  // n: numer kwestii, a: osoba (albo null, gdy jej nie widać), who: jej nazwa w scenie, more: miejsce dźwięku i zasięg.
  say(n, ch, a, who, more = {}) {
    const f = n && placeFile(n, this.L.has, this.L.mild), P = this.on, q = PLACE.get(n); if (!f || !a) return false; const me = a.who, on = () => a.live && a.who === me && this.on === P;
    const at = () => (on() ? { x: a.x, y: a.y + 1.5 * (a.tall ?? 1), z: a.z, reach: 26, open: true, ...more.at } : null), head = () => (on() ? { x: a.x, y: a.y + 1.62 * (a.tall ?? 1), z: a.z, top: a.y + 1.62 * (a.tall ?? 1) + 0.26 } : null);
    return this.L.add({ key: `miejsce.${n}`, ch, pri: more.pri ?? 1, ids: [f], mouth: true, person: true, lull: 0, vol: /^wiec/.test(ch) ? () => this.beside() : undefined, until: this.L.t + 0.6, slack: 1.5, src: more.src ?? at, head, mood: () => more.mood ?? (q.rozmowa <= 72 ? 'krzyk' : undefined), shout: who ? undefined : a,
      begin: (dur) => { if (who) P.mow(who, { czas: dur, nr: q.nr }); }, mouthed: (v) => { if (who) P.otworz(who, v ?? null); }, end: () => { if (who) P.cisza(who); more.end?.(); } });
  }
  // Przy grającym akordeoniście wiec jest tylko tłem: do 4 m trzecia część głośności, od 14 m pełna.
  beside() { const P = this.on, A = P?.gra && P.kto?.grajek, d = A?.live ? dist(A, this.L.e.me) : 99; return 0.3 + 0.7 * Math.max(0, Math.min(1, (d - 4) / 10)); }
  wait(k, a, b) { this.next[k] = this.L.t + a + this.L.rand() * (b - a); }
  due(k, a = 1, b = 5) { if (this.next[k] === undefined) { this.wait(k, a, b); return false; } return this.L.t > this.next[k]; }
  link(P) { this.off?.(); this.on = P; this.off = P?.sluchaj((e) => { if (e.co === 'ulotka') this.gift = { id: e.id, t: this.L.t, took: e.bierze }; else if (e.co === 'moneta') this.coin = true; }); }
  // Co 0,1 s z Lektor.update; e.patelnia = scena, gdy jest w grze.
  update(e) {
    const P = e.patelnia, L = this.L, me = e.me; if (P && P !== this.on) this.link(P); if (!P?.on || e.flying) { return; } const K = P.kto ?? {}, S = K.mowca, G = P.glosy.find((q) => q.id === 'mowca'); if (!S || dist(S, me) > FAR || Math.abs(S.y - me.y) > 6) return;
    // Mówca i tłum idą na zmianę; bez tego nikt nikogo nie zagłusza.
    const talk = L.live.some((q) => q.scene && q.cast.some((a) => dist(a, me) < 9)); // rozmowa tuż przy graczu: wiec czeka, aż się skończy
    if (!talk && !this.busy('wiec') && !this.busy('wiec2') && this.due('wiec', 0.5, 2)) {
      const u = L.rand(), done = () => this.wait('wiec', 0.5, 1.8), speak = (n) => { this.last = n; return this.say(n, 'wiec', S, 'mowca', { pri: 2, end: done, src: () => { if (!P.on || !S.live) return null; const c = G.glosnik.reduce((a, b) => (dist(a, me) < dist(b, me) ? a : b)); return { x: c.x, y: c.y, z: c.z, reach: 55, wide: 9, open: true }; } }); };
      if (this.reply) { const n = this.reply; this.reply = null; speak(n); }
      else if (this.first || !this.last) { this.first = false; speak(this.has('71.01') ? '71.01' : this.draw(71, 2, 22)); }
      else if (this.after !== this.last && u < 0.74) {
        this.after = this.last; if (u < 0.58) { const l = ['tlum4', 'tlum6', 'tlum1', 'tlum7'].map((k) => K[k]).filter(Boolean), n = this.draw(72, 1, 7), a = K.tlum4 ?? l[0]; this.say(n, 'wiec2', a, K.tlum4 ? 'tlum4' : null, { at: { wide: 6, reach: 40 }, end: done }); }
        else { const n = this.draw(74, 1, 3), q = PLACE.get(n), him = n === '74.01' ? this.passer(e, q, S, 14) : K.przechodzien; if (n && this.say(n, 'wiec2', him, n === '74.01' ? null : 'przechodzien', { mood: 'krzyk', at: { wide: 5, reach: 34 }, end: () => this.wait('wiec', 0.1, 0.4) }) && n === '74.02' && this.has('71.23')) this.reply = '71.23'; }
      } else { this.after = this.last; speak(this.draw(71, 2, 22)); }
    }
    // Drobne głosy słychać z bliska.
    const near = (k, r) => { const a = K[k]; return a && dist(a, me) < r ? a : null; };
    if (!this.busy('ulotki')) { const g = this.gift && L.t - this.gift.t < 1 ? this.gift : null; this.gift = null; const k = g?.id ?? (near('ulotki1', 4) ? 'ulotki1' : near('ulotki2', 4) ? 'ulotki2' : null), a = k && near(k, 18); if (a && this.due('ulotki', 0, 1)) { this.say(this.draw(73, ...(a.who?.woman ? [1, 2] : [3, 4])), 'ulotki', a, k); this.wait('ulotki', 9, 18); } }
    const F = near('kwiaciarka', 16); if (F && !this.busy('kwiaty')) {
      const board = e.board && dist(F, me) < 4.5 && (e.v ?? 0) > 1.5 && L.ago('miejsce.75.05') > 60; if (board) { this.say('75.05', 'kwiaty', F, 'kwiaciarka', { pri: 3, mood: 'krzyk' }); this.wait('kwiaty', 14, 26); }
      else if (this.due('kwiaty', 1, 6)) { const don = ABOUT.has(this.last) && L.ago('miejsce.75.04') > 120; this.say(don ? '75.04' : this.draw(75, 1, 6, [4, 5]), 'kwiaty', F, 'kwiaciarka'); this.wait('kwiaty', 14, 28); }
    }
    const A = near('grajek', 14); if (A && !this.busy('grajek')) { if (this.coin) this.say('76.01', 'grajek', A, 'grajek'); else if (!P.gra && this.due('grajek', 12, 30)) { this.say('76.02', 'grajek', A, 'grajek'); this.wait('grajek', 60, 110); } } this.coin = false;
    if (this.due('metro', 25, 60)) { const a = this.passer(e, PLACE.get('74.04'), me, 5); if (a) this.say('74.04', 'przechodzien', a, null, { mood: 'spokój' }); this.wait('metro', a ? 240 : 4, a ? 420 : 8); }
  }
  // Przechodzień właściwej płci i wieku blisko punktu, niezajęty.
  passer(e, q, at, r) { if (!q) return null; let best = null, d = r; for (const a of e.actors ?? []) if (a.live && !a.inside && !a.spot?.rola && !a.talk && fits(a.who, q) && Math.abs(a.y - at.y) < 1.5) { const k = dist(a, at); if (k < d && k > 1) { d = k; best = a; } } return best; }
}
