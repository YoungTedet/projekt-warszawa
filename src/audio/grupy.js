// Grupki stojące i siedzące w stałych miejscach miasta (people/scenes.js): kto do której należy, jaka rozmowa do niej pasuje i ciche gesty tych, których akurat nie słychać. Bez three.js.
import { TALKS, SPOTS } from './glosy.js';

// Wiek postaci z garderoby (0–1) w latach i z powrotem.
const AGE = [[0.1, 9], [0.24, 20], [0.45, 35], [0.72, 60], [1, 85]];
export function years(a) { let i = 1; while (i < AGE.length - 1 && AGE[i][0] < a) i++; const [p, q] = [AGE[i - 1], AGE[i]]; return p[1] + ((q[1] - p[1]) * (a - p[0])) / (q[0] - p[0]); }
export const looks = (y) => (y < 14 ? 0.1 : y < 60 ? 0.24 + ((y - 16) / 44) * 0.44 : 0.78 + ((Math.min(y, 85) - 60) / 25) * 0.2);
// Płeć obowiązkowa, wiek z tolerancją 15 lat; dziecko gra dziecko, a starszą osobę ktoś po 57. roku życia.
export const fits = (who, o) => { if (!who || !!who.woman !== (o.plec === 'k')) return false; const y = years(who.age ?? 0.4); return Math.abs(y - o.wiek) <= 15 && (o.wiek < 60 || y > 57) && (o.wiek > 14 || y < 16); };
export const anywhere = (r) => r.kiedy === 'rozmowa' && (!r.gdzie || !!r.wszedzie);
// Obsada rozmowy z ludzi: osoby[i] → who[wynik[i]]; null, gdy kogoś brakuje.
export function match(osoby, who) {
  if (osoby.length > who.length) return null; const out = [], used = new Set();
  const go = (i) => { if (i === osoby.length) return true; for (let k = 0; k < who.length; k++) if (!used.has(k) && fits(who[k], osoby[i])) { used.add(k); out[i] = k; if (go(i + 1)) return true; used.delete(k); } return false; };
  return go(0) ? out : null;
}

const MUTE = /^(lie|barista|guitar|leash|phone|sitPhone|call|photo|mowa|akordeon|ulotka|plakat|transparent)/, LINK = 1.9, FACE = 0.12, MOST = 6, dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const toward = (a, b) => Math.cos(Math.atan2(b.z - a.z, b.x - a.x) - a.ang) > FACE;
// Grupa = osoby bliżej niż 1,9 m od siebie i zwrócone do siebie; obcy obok siebie na ławce do niej nie należą.
export function groupsOf(spots) {
  const list = spots.filter((s) => !MUTE.test(s.clip) && !s.rola && !s.dog && !s.opt?.inside), grid = new Map(), key = (i, j) => `${i},${j}`, out = [], used = new Set();
  for (const s of list) { const k = key(Math.floor(s.x / 2), Math.floor(s.z / 2)); grid.has(k) ? grid.get(k).push(s) : grid.set(k, [s]); }
  for (const s of list) {
    if (used.has(s)) continue; const g = [s]; used.add(s);
    for (let n = 0; n < g.length && g.length < MOST; n++) { const a = g[n], i = Math.floor(a.x / 2), j = Math.floor(a.z / 2); for (let p = -1; p < 2; p++) for (let q = -1; q < 2; q++) for (const b of grid.get(key(i + p, j + q)) ?? []) if (g.length < MOST && !used.has(b) && dist(a, b) < LINK && Math.abs(a.y - b.y) < 0.6 && toward(a, b) && toward(b, a)) { used.add(b); g.push(b); } }
    if (g.length > 1) out.push({ id: out.length, spots: g, x: g.reduce((t, q) => t + q.x, 0) / g.length, y: g[0].y, z: g.reduce((t, q) => t + q.z, 0) / g.length });
  }
  return out;
}
// Język grupy: po angielsku mówią głównie przyjezdni, najczęściej przy Dworcu, hotelach i atrakcjach. To skłonność, nie reguła: grupa z przyjezdnym (`who.guest` z garderoby) najczęściej trafia na rozmowę angielską, ale część takich grup mówi po polsku. Skład grup obsadzonych do rozmów angielskich jest mieszany, z co najmniej jedną osobą czarnoskórą. Raz wybrany język zostaje.
const TOUR = [[-150, 320, 150], [0, 0, 170], [-216, 60, 80], [400, 260, 70], [-40, 440, 70]], EN = { tour: 0.3, town: 0.05, guest: 0.7 }, luck = (n, k) => { const v = Math.sin(n * 127.1 + k * 311.7) * 43758.5453; return v - Math.floor(v); };
export const touristy = (p) => TOUR.some(([x, z, r]) => Math.hypot(p.x - x, p.z - z) < r);
export const guest = (g) => luck(g.id, 1) < (touristy(g) ? EN.tour : EN.town);
export const tongue = (g, who, talks) => (g.jezyk ??= talks.some((r) => r.jezyk === 'en' && match(r.osoby, who)) && (guest(g) || (who.some((w) => w?.guest) && luck(g.id, 2) < EN.guest)) ? 'en' : 'pl');
// Skład grup jest losowy, więc dobieramy go do rozmów, które są: po równo i tak, żeby sąsiednie grupy różniły się tematem. Zwraca grupy ze zmienionym składem.
// heard(r): rozmowa już słyszana; takie trafiają do składów rzadziej, żeby więcej grup miało coś nowego.
export function castGroups(groups, talks, heard = () => false) {
  const uses = new Map(), near = [], changed = [], en = talks.filter((r) => r.jezyk === 'en'), pl = talks.filter((r) => r.jezyk !== 'en');
  for (const g of groups) {
    if (g.spots.some((s) => s.opt?.woman !== undefined || s.opt?.age !== undefined)) continue; let best = null, low = Infinity;
    const adult = g.spots.filter((s) => !/rink|crossed|hip|bag|wait/.test(s.clip)); // dziecko nie stoi z kubkiem ani założonymi rękami
    const abroad = guest(g) && en.some((r) => r.osoby.length <= g.spots.length); for (const r of abroad ? en : pl) { const n = r.osoby.length, kids = r.osoby.filter((o) => o.wiek < 14).length; if (n > g.spots.length || kids > adult.length) continue; let c = (uses.get(r.id) ?? 0) + (g.spots.length - n) * 6 + (r.noc ? 1e3 : 0) + (heard(r) ? 12 : 0); for (const q of near) if (q.r === r && dist(q, g) < 70) c += 12; if (c < low) { low = c; best = r; } }
    if (!best) continue; uses.set(best.id, (uses.get(best.id) ?? 0) + 1); near.push({ r: best, x: g.x, z: g.z });
    const pick = Math.floor(luck(g.id, 3) * best.osoby.length); let k = 0; const left = [...g.spots].sort((a, b) => adult.includes(a) - adult.includes(b)); for (const o of [...best.osoby].sort((a, b) => a.wiek - b.wiek)) { const s = o.wiek < 14 ? left.pop() : left.shift(); s.opt = { ...s.opt, woman: o.plec === 'k', age: looks(o.wiek), ...(abroad ? { guest: true, ...(k++ === pick ? { shade: 2 } : {}) } : {}) }; } if (abroad) g.jezyk = 'en'; changed.push(g);
  }
  return changed;
}

const HUM = 6, SEE = 24, LEAVE = 30;
export class Grupy {
  // idlers: people/idlers.js; ready(r): czy rozmowa ma komplet nagrań.
  constructor(idlers, ready, rand = Math.random, heard = undefined) {
    this.idlers = idlers; this.rand = rand; this.list = groupsOf(idlers.spots); this.of = new Map(); this.t = 0; this.live = []; this.hums = new Map(); const set = castGroups(this.list, TALKS.filter((r) => anywhere(r) && ready(r)), heard), fresh = new Set(set.flatMap((g) => g.spots));
    for (const r of TALKS) for (const o of r.osoby) if (o.stala && r.gdzie && SPOTS[r.gdzie]?.stala) { const p = SPOTS[r.gdzie], s = idlers.spots.filter((q) => q.clip === o.stala && dist(q, p) < 4)[0]; if (s && ready(r)) { s.opt = { ...s.opt, woman: o.plec === 'k', age: looks(o.wiek) }; fresh.add(s); } } // np. właściciel psa
    for (const g of this.list) for (const s of g.spots) this.of.set(s, g);
    for (const s of fresh) s.who = undefined; for (const p of idlers.people) if (fresh.has(p.spot)) { p.talk = null; p.live = false; p.spot = null; } // kto już stoi, ubiera się od nowa przy najbliższym odświeżeniu
  }
  // Raz na klatkę: grupy blisko gracza z osobami, które właśnie tam są.
  update(dt, me) {
    this.t += dt; this.wait = (this.wait ?? 0) - dt; if (this.wait > 0) return this.live; this.wait = 0.3; const near = new Map();
    for (const p of this.idlers.people) { const g = p.live && p.spot ? this.of.get(p.spot) : null; if (!g || Math.abs(g.y - me.y) > 3 || dist(g, me) > LEAVE) continue; near.has(g) ? near.get(g).push(p) : near.set(g, [p]); }
    this.live = [...near].filter(([, m]) => m.length > 1).map(([g, members]) => Object.assign(g, { members, d: dist(g, me) })).sort((a, b) => a.d - b.d); this.hum(); return this.live;
  }
  // Grupy, których nie słychać, też rozmawiają: jedna osoba mówi, reszta patrzy na nią, co kilka sekund ktoś inny. `hum` odróżnia to od rozmowy z dźwiękiem.
  hum() {
    const on = new Set(); let n = 0; for (const g of this.live) {
      if (n >= HUM || g.d > SEE) break; if (g.members.some((a) => a.talk && !a.talk.hum)) continue; n++; let h = this.hums.get(g); if (!h || this.t > h.until || !h.who.live) { const l = g.members.filter((a) => a !== h?.who); h = { who: l[Math.floor(this.rand() * l.length)], until: this.t + 2 + this.rand() * 4, mood: this.rand() < 0.12 ? 'smiech' : undefined }; this.hums.set(g, h); }
      for (const a of g.members) { on.add(a); const says = a === h.who, mate = says ? g.members.find((b) => b !== a) : h.who; if (a.talk) Object.assign(a.talk, { mate, says, mood: h.mood }); else a.talk = { mate, says, open: undefined, mood: h.mood, hum: true }; }
    }
    for (const a of this.was ?? []) if (!on.has(a) && a.talk?.hum) a.talk = null; this.was = on; if (this.hums.size > 30) for (const g of this.hums.keys()) if (!this.live.includes(g)) this.hums.delete(g);
  }
}
