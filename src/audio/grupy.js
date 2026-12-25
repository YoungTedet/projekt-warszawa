// Grupki stojące i siedzące w stałych miejscach miasta (people/scenes.js): kto do której należy, jaka rozmowa do niej pasuje i ciche gesty tych, których akurat nie słychać. Bez three.js.
import { TALKS, SPOTS } from './glosy.js';

// Wiek postaci z garderoby (0–1) w latach i z powrotem.
const AGE = [[0.1, 9], [0.24, 20], [0.45, 35], [0.72, 60], [1, 85]];
export function years(a) { let i = 1; while (i < AGE.length - 1 && AGE[i][0] < a) i++; const [p, q] = [AGE[i - 1], AGE[i]]; return p[1] + ((q[1] - p[1]) * (a - p[0])) / (q[0] - p[0]); }
export const looks = (y) => (y < 14 ? 0.1 : y < 60 ? 0.24 + ((y - 16) / 44) * 0.44 : 0.78 + ((Math.min(y, 85) - 60) / 25) * 0.2);
// Płeć obowiązkowa, wiek z tolerancją 20 lat; dzieci (do 14 lat) i osoby po sześćdziesiątce osobno. Wiek w danych to liczba albo zakres [od, do].
export const ageOf = (o) => (Array.isArray(o.wiek) ? (o.wiek[0] + o.wiek[1]) / 2 : o.wiek);
export const fits = (who, o) => { if (!who || !!who.woman !== (o.plec === 'k')) return false; const y = years(who.age ?? 0.4), w = ageOf(o); if (w < 14) return y < 14 && Math.abs(y - w) <= 6; if (y < 14) return false; return Math.abs(y - w) <= 20 && (w < 60 || y >= 58) && (w > 55 || y < 62); };
export const anywhere = (r) => r.kiedy === 'rozmowa' && (!r.gdzie || !!r.wszedzie);
// Strefa miejsca: stolik, przystanek, kolejka, biuro, metro albo zwykła ulica. Rozmowa z listą stref pada tylko w nich.
export const zoned = (r, zone) => !r.strefy || r.strefy.includes(zone);
export const zoneOf = (g) => { const s = g.spots ?? []; if (s.length > 1 && s.every((q) => /^sit/.test(q.clip)) && s.some((q) => Math.cos(q.ang - s[0].ang) < 0.5)) return 'stolik'; for (const p of Object.values(SPOTS)) if (p.strefa === 'przystanek' && dist(p, g) < 14) return 'przystanek'; return g.y < -3 ? 'metro' : 'ulica'; };
// Jak stoi grupa: para w marszu, ławka, stolik, trawa albo kółko. Rozmowa z polem `miejsce` (jedno z tych słów albo lista) woli takie grupy, ale innym też nie jest zabroniona.
export function kindOf(g) { if (g.walk) return 'spacer'; const s = g.spots ?? []; if (!s.length) return SPOTS[g.stage?.place]?.lawka ? 'lawka' : 'grupka'; if (s.every((q) => /^(lotus|hug|lean)$/.test(q.clip))) return 'trawa'; return s.every((q) => /^sit/.test(q.clip)) ? (zoneOf(g) === 'stolik' ? 'stolik' : 'lawka') : 'grupka'; }
export const suits = (r, kind) => !r.miejsce || [r.miejsce].flat().some((m) => m.replace('ł', 'l') === kind); // „ławka” i „lawka” znaczą to samo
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
// Składy dla grupy n osób: obsada rozmowy, a gdy jest mniejsza, z jedną osobą, która słucha i pozwala na więcej rozmów. Przy każdym lista pasujących rozmów. Liczone raz dla danego zbioru nagrań.
const LISTEN = [22, 30, 45, 68].flatMap((wiek) => [{ plec: 'k', wiek }, { plec: 'm', wiek }]), body = (o) => ({ woman: o.plec === 'k', age: looks(ageOf(o)) }), MANY = 10, FEW = 3, known = new WeakMap();
function sets(talks, n, lang, zone) {
  if (!known.has(talks)) known.set(talks, new Map()); const M = known.get(talks), key = `${n} ${lang} ${zone}`; if (M.has(key)) return M.get(key);
  const all = talks.filter((r) => (r.jezyk === 'en') === (lang === 'en') && r.osoby.length <= n && r.osoby.length >= Math.min(n, 4) - 1 && zoned(r, zone)), out = new Map();
  for (const r of all) for (const more of r.osoby.length < n ? LISTEN : [null]) { const cast = more ? [...r.osoby, more] : r.osoby, id = cast.map((o) => o.plec + Math.round(ageOf(o) / 8)).sort().join(' '); if (out.has(id)) continue; const who = cast.map(body); out.set(id, { id, cast, fit: all.filter((q) => match(q.osoby, who)) }); }
  const l = [...out.values()], day = (k) => l.filter((q) => q.fit.filter((r) => !r.noc).length >= k), best = day(MANY).length ? day(MANY) : day(FEW).length ? day(FEW) : lang === 'en' ? [] : l; M.set(key, best); return best; // po angielsku tylko tam, gdzie są co najmniej trzy rozmowy
}
// Skład grup jest losowy, więc dobieramy go do rozmów, które są: tylko składy z co najmniej 3–4 pasującymi, częściej te z większą liczbą niesłyszanych. heard(r): już słyszana, waży mało. Zwraca grupy ze zmienionym składem.
export function castGroups(groups, talks, heard = () => false) {
  const uses = new Map(), near = [], changed = [], cover = new Map(), old = new Set(talks.filter(heard)), sum = (q) => q.fit.reduce((s, r) => s + ((r.noc ? 0 : old.has(r) ? 0.05 : r.osoby.length === q.cast.length ? 1 : 0.8) * (r.strefy ? 2 : 1)) / (1 + (cover.get(r) ?? 0) / 5), 0.01); // im więcej grup może już daną rozmowę powiedzieć, tym mniej waży; przypisana do strefy waży podwójnie
  for (const g of groups) {
    if (!g.free && g.spots.some((s) => s.opt?.woman !== undefined || s.opt?.age !== undefined)) continue; const zone = (g.strefa ??= zoneOf(g)), n = g.spots.length, adult = g.spots.filter((s) => !/rink|crossed|hip|bag|wait/.test(s.clip)); // dziecko nie stoi z kubkiem ani założonymi rękami
    let abroad = guest(g), l = abroad ? sets(talks, n, 'en', zone) : []; if (!l.length || (g.free && l.every((q) => q.fit.every((r) => old.has(r))))) { abroad = false; l = sets(talks, n, 'pl', zone); } let best = null, low = Infinity;
    for (const q of l) { if (q.cast.filter((o) => ageOf(o) < 14).length > adult.length) continue; let c = ((uses.get(q.id) ?? 0) + 1) / sum(q); for (const v of near) if (v.id === q.id && dist(v, g) < 70) c *= 1.6; if (c < low) { low = c; best = q; } }
    if (!best) continue; uses.set(best.id, (uses.get(best.id) ?? 0) + 1); near.push({ id: best.id, x: g.x, z: g.z }); g.free = true; g.fit = best.fit; for (const r of best.fit) cover.set(r, (cover.get(r) ?? 0) + 1);
    const pick = Math.floor(luck(g.id, 3) * best.cast.length); let k = 0; const left = [...g.spots].sort((a, b) => adult.includes(a) - adult.includes(b)); for (const o of [...best.cast].sort((a, b) => ageOf(a) - ageOf(b))) { const s = ageOf(o) < 14 ? left.pop() : left.shift(); s.opt = { ...s.opt, ...body(o) }; delete s.opt.guest; delete s.opt.shade; if (abroad) { s.opt.guest = true; if (k++ === pick) s.opt.shade = 2; } } g.jezyk = abroad ? 'en' : 'pl'; changed.push(g);
  }
  return changed;
}

const HUM = 10, SEE = 28, LEAVE = 34;
export class Grupy {
  // idlers: people/idlers.js; ready(r): czy rozmowa ma komplet nagrań.
  constructor(idlers, ready, rand = Math.random, heard = undefined) {
    this.idlers = idlers; this.rand = rand; this.list = groupsOf(idlers.spots); this.of = new Map(); this.t = 0; this.live = []; this.hums = new Map(); this.talks = TALKS.filter((r) => anywhere(r) && ready(r)); this.heard = heard ?? (() => false); this.hidden = () => false; this.kept = () => false; this.resting = () => false; this.phone = () => {}; this.tel = null; const set = castGroups(this.list, this.talks, this.heard), fresh = new Set(set.flatMap((g) => g.spots));
    for (const r of TALKS) for (const o of r.osoby) if (o.stala && r.gdzie && SPOTS[r.gdzie]?.stala) { const p = SPOTS[r.gdzie], s = idlers.spots.filter((q) => q.clip === o.stala && dist(q, p) < 4)[0]; if (s && ready(r)) { s.opt = { ...s.opt, woman: o.plec === 'k', age: looks(ageOf(o)) }; fresh.add(s); } } // np. właściciel psa
    for (const g of this.list) for (const s of g.spots) this.of.set(s, g);
    this.undress(fresh); const O = idlers.obsada; if (O) { O.polacz?.(this.list.map((g) => g.spots)); O.wolno = (spots) => { const g = this.of.get(spots[0]); return !g || (!this.kept(g) && !(g.members ?? []).some((a) => a.talk && !a.talk.hum)); }; O.poZmianie?.push((spots) => this.changed(spots)); }
  }
  // Losowa obsada (obsada.js) posadziła tu innych ludzi, może w innym miejscu: nowy skład, strefa i środek grupy.
  changed(spots) { const g = this.of.get(spots[0]); if (!g) return; const n = g.spots.length; g.x = g.spots.reduce((t, s) => t + s.x, 0) / n; g.z = g.spots.reduce((t, s) => t + s.z, 0) / n; g.y = g.spots[0].y; Object.assign(g, { strefa: undefined, jezyk: undefined, next: null, rest: 0, quick: false, spoke: false, until: this.t + 120 }); this.hums.delete(g); castGroups([g], this.talks, this.heard); }
  undress(fresh) { for (const s of fresh) s.who = undefined; for (const p of this.idlers.people) if (fresh.has(p.spot)) { p.talk = null; p.live = false; p.spot = null; } } // kto już stoi, ubiera się od nowa przy najbliższym odświeżeniu
  // Gracz słyszał już wszystko, co pasuje do grupy, i jej teraz nie widzi: stają tu inni ludzie, z nowymi rozmowami. `hidden(p)` i `kept(g)` (czeka na nią przerwana rozmowa) podaje main.js; świeżo wymieniona czeka, żeby skład nie zmieniał się w kółko.
  renew(me, night) {
    const l = this.list.filter((g) => g.free && g.fit && dist(g, me) < 150 && Math.abs(g.y - me.y) < 6 && !(g.until > this.t) && g.fit.every((r) => this.heard(r) || (r.noc && !night)) && !(g.members ?? []).some((a) => a.talk && !a.talk.hum) && !this.kept(g) && this.hidden(g)).slice(0, 4); if (!l.length) return;
    const set = castGroups(l, this.talks, this.heard); for (const g of set) { g.until = this.t + 120; g.rest = 0; g.quick = false; } if (set.length) { this.undress(new Set(set.flatMap((g) => g.spots))); this.idlers.refresh?.(me.x, me.z); }
  }
  // Raz na klatkę: grupy blisko gracza z osobami, które właśnie tam są.
  update(dt, me, night = false) {
    this.t += dt; if ((this.look = (this.look ?? 2) - dt) < 0) { this.look = 2; this.renew(me, night); } this.wait = (this.wait ?? 0) - dt; if (this.wait > 0) return this.live; this.wait = 0.3; const near = new Map();
    for (const p of this.idlers.people) { const g = p.live && p.spot ? this.of.get(p.spot) : null; if (!g || Math.abs(g.y - me.y) > 3 || dist(g, me) > LEAVE) continue; near.has(g) ? near.get(g).push(p) : near.set(g, [p]); }
    this.live = [...near].filter(([, m]) => m.length > 1).map(([g, members]) => Object.assign(g, { members, d: dist(g, me) })).sort((a, b) => a.d - b.d); this.hum(); return this.live;
  }
  // Przerwa po rozmowie z dźwiękiem (`resting` z main.js): nikt nie rusza ustami, ktoś się zaśmieje, rozejrzy albo zerknie w telefon.
  pause(g, on) {
    let h = this.hums.get(g); if (!h?.rest || this.t > h.until || !h.who.live) {
      const u = this.rand(), l = g.members.filter((a) => a !== h?.who); h = { rest: true, who: l[Math.floor(this.rand() * l.length)], until: this.t + 3 + this.rand() * 5, mood: u < 0.2 ? 'smiech' : undefined, what: u < 0.2 ? 'smiech' : u < 0.45 ? 'telefon' : u < 0.75 ? 'dookola' : 'patrzy' }; this.hums.set(g, h);
      if (h.what === 'telefon') { if (this.tel || this.kept(g) || /^(lotus|hug|lean)$/.test(h.who.spot?.clip)) h.what = 'dookola'; else { this.tel = h.who; this.phone(h.who, true); } }
    }
    for (const a of g.members) { on.add(a); const own = a === h.who, mate = own ? (h.what === 'dookola' ? null : g.members.find((b) => b !== a)) : h.who; Object.assign((a.talk ??= { hum: true }), { mate, says: false, open: 0, mood: h.mood, phone: own && h.what === 'telefon' }); }
  }
  // Grupy, których nie słychać, też rozmawiają: jedna osoba mówi, reszta patrzy na nią, co kilka sekund ktoś inny. `hum` odróżnia to od rozmowy z dźwiękiem.
  hum() {
    const on = new Set(); let n = 0; for (const g of this.live) {
      if (n >= HUM || g.d > SEE) break; if (g.members.some((a) => a.talk && !a.talk.hum)) continue; n++; if (this.resting(g)) { this.pause(g, on); continue; } let h = this.hums.get(g); if (!h || h.rest || this.t > h.until || !h.who.live) { const l = g.members.filter((a) => a !== h?.who); h = { who: l[Math.floor(this.rand() * l.length)], until: this.t + 2 + this.rand() * 4, mood: this.rand() < 0.12 ? 'smiech' : undefined }; this.hums.set(g, h); }
      for (const a of g.members) { on.add(a); const says = a === h.who, mate = says ? g.members.find((b) => b !== a) : h.who; if (a.talk) Object.assign(a.talk, { mate, says, open: undefined, mood: h.mood, phone: false }); else a.talk = { mate, says, open: undefined, mood: h.mood, hum: true }; }
    }
    for (const a of this.was ?? []) if (!on.has(a) && a.talk?.hum) a.talk = null; this.was = on; if (this.tel && !this.tel.talk?.phone) { this.phone(this.tel, false); this.tel = null; } if (this.hums.size > 30) for (const g of this.hums.keys()) if (!this.live.includes(g)) this.hums.delete(g);
  }
}
