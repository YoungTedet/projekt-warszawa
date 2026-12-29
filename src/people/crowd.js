import { SLOT } from './rzeczy-siatka.js';
import * as THREE from 'three';
import { worldUniforms } from '../world/shared.js';
import { wrap as obrot, miejsce, dojdz } from './para.js';
import { CLIPS, rowOf, nagrania, clipTexture, lookTexture, materialRzeczy, siatkaWDloniach, contactMesh, MAX_PEOPLE } from './human.js';
import { SHORT } from './clips.js';
import { person, writeLook } from './wardrobe.js';
import { hash } from './roles.js';
import { Extras } from './extras.js';
import { act, gaze, mouth, wDloni } from './rozmowa.js';
import { clipOf, wantOf, styleOf, traits } from './chody.js';
import { jest, SPIS } from './nagrania.js';
import { siadanie } from './siadanie.js';
import { postoj } from './zachowania.js';
import { palce, wczytajPalce, ZASIEG as PALCE } from './palce.js';
import { stylOsoby } from './typy.js';
import { Dropped } from './upuszczone.js';
import { gestykuluj, kolej, telefon, wolne, ZASIEG, NIESIE } from './gesty.js';
import { seatLift } from './siedziska.js';
import { Obsada, RZECZY as TRZYMANE } from './obsada.js';
import { leapPose, startle, lezyPose, wstal, ogladaSie } from './odskok-widok.js';
import { WSTAWKI, WPLYW, wstawka, zacznij, zostalo, spotkanie, faza, doWejscia, odstep, SPOTKANIE } from './wstawki.js';
export { gaze };

// Tłum: gdzie kto stoi, jak daleko jest i jaki ruch gra. Samych ludzi rysuje miasto.js; tutejsze siatki (płeć × dokładność) dorysowują tylko rzeczy trzymane w dłoniach.
const W_PRAWEJ = [SLOT.phone, SLOT.cup, SLOT.ice, SLOT.glass, SLOT.latte, SLOT.can, SLOT.keys, SLOT.butelka, SLOT.paczek, SLOT.wrap, SLOT.book];
const NEAR = 7.2, MID = 36, CAP = [70, 420, 640];
const ease = (k) => k * k * (3 - 2 * k), wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)), clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export class People {
  static of(scene) { return (scene.userData.people ??= new People(scene)); }
  constructor(scene) {
    this.scene = scene; this.roof = Infinity; this.out = null; this.look = lookTexture(); this.free = 0; this.actors = new Set(); this.hooks = []; this.cam = { x: 0, y: 1.7, z: 0, fx: 0, fz: -1, k: 1, ready: false }; this.time = 0; this.obsada = new Obsada(); this.kto = new Int16Array(MAX_PEOPLE).fill(-1); this.gole = new Uint8Array(MAX_PEOPLE).fill(1); this.miasto = null; // miasto.js, gdy się wczyta; do tego czasu ludzi nie widać
    const near = materialRzeczy(clipTexture(), this.look), far = materialRzeczy(clipTexture(), this.look, true);
    this.sets = [0, 1, 2].map((lod) => [false, true].map((w) => { const m = siatkaWDloniach(w, lod, lod === 2 ? far : near, CAP[lod]); scene.add(m); return m; }));
    for (const m of this.sets[0]) m.castShadow = false; for (const m of this.sets[1]) { m.onBeforeShadow = () => { m.geometry.instanceCount = m.own + m.extra; }; m.onAfterShadow = () => { m.geometry.instanceCount = m.own; }; }
    this.contact = contactMesh(256); this.contact.userData.place = 'both'; scene.add(this.contact);
    this.extras = new Extras(scene);
    this.sets[2][0].onBeforeRender = (r, s, c) => { this.gl = r; const e = c.matrixWorld.elements, L = Math.hypot(e[8], e[10]) || 1; Object.assign(this.cam, { x: e[12], y: e[13], z: e[14], fx: -e[8] / L, fz: -e[10] / L, flat: L, k: Math.tan((c.fov * Math.PI) / 360) * c.aspect, ready: true }); };
  }
  // Wolny wiersz wyglądu. Gdy puli zabraknie, nowe osoby dzielą ostatni wiersz: wyglądają jednakowo, ale gra idzie dalej (błąd w tym miejscu zatrzymywał obraz).
  wiersz() { if (this.free < MAX_PEOPLE) return this.free++; if (!this.pelna) { this.pelna = true; console.warn('Pula postaci jest pełna'); } return MAX_PEOPLE - 1; }
  add(a) { a.row = this.wiersz(); this.actors.add(a); return a; }
  // Postać z cudzym wierszem wyglądu: pasażerowie dzielą wspólną garderobę i nie zajmują miejsca w teksturze.
  borrow(a) { this.actors.add(a); return a; }
  // Wygląd osoby bierze się z obsady (obsada.js); dawna siatka dorysowuje tylko rzeczy trzymane w dłoniach (`gole` = 1, gdy ich nie ma).
  dress(a, P, co) { this.ubierz(a.row, P, a, co); a.who = P; a.woman = P.woman; a.tall = P.tall; }
  ubierz(row, P, a = null, co) { this.kto[row] = this.obsada.obsadz(P, a, co); const slots = new Set(TRZYMANE.filter((s) => P.slots.has(s))); this.gole[row] = slots.size ? 0 : 1; writeLook(this.look, row, { slots, look: P.look }); }
  // Ta sama osoba z innym zestawem rzeczy w dłoniach (`slots`).
  rzeczy(a, slots) { const stary = a.who, P = { ...stary, slots }; this.dress(a, P); this.zmiana?.(stary, P); }
  // Rzecz, o której mowa w rozmowie: na ten czas zastępuje to, co osoba miała w prawej dłoni.
  rozmowna(a, t) {
    const co = wDloni(a, t), R = a.naRozmowe; if (R && a.who !== R.who) a.naRozmowe = null; else if (R && R.co !== co) { a.naRozmowe = null; this.rzeczy(a, R.bylo); } if (!co || a.naRozmowe || a.who.slots.has(SLOT[co])) return;
    const bylo = a.who.slots, q = new Set(bylo); for (const s of W_PRAWEJ) q.delete(s); q.add(SLOT[co]); this.rzeczy(a, q); a.naRozmowe = { co, bylo, who: a.who };
  }
  trzyma(a, slot, tak) { if (a.who.slots.has(slot) === tak) return; const q = new Set(a.who.slots); if (tak) q.add(slot); else q.delete(slot); this.rzeczy(a, q); }
  // Dwie takie same osoby obok siebie: ta, której od 5 s nie widać w kadrze, zmienia wygląd. Dotyczy tylko przechodniów (`mija`), nie osób w stałych miejscach.
  sobowtory(t) {
    if (t < (this.nastepni ?? 0)) return; this.nastepni = t + 0.6; const M = new Map(); let do_ = null;
    for (const a of this.actors) { if (!a.live || a.inside || !a.who || a.widac === undefined) continue; if (a.widac) a.widziany = t; if (Math.hypot(a.x - this.cam.x, a.z - this.cam.z) > 70) continue; const nr = this.kto[a.row], b = M.get(nr); if (b === undefined) M.set(nr, a); else do_ ??= [a, b].find((q) => q.mija && !q.widac && t - (q.widziany ?? -9) > 5); }
    if (do_ && this.obsada.zamien(do_.who, new Set(M.keys()))) { this.ubierz(do_.row, do_.who, null); do_.tall = do_.who.tall; if (do_.mija.mate === do_) do_.mija.p.wzrost2 = do_.tall; else do_.mija.p.wzrost = do_.tall; }
  }
  // Raz na klatkę: ruch własny (hooki), wybór dokładności i zapis buforów.
  update() {
    const t = worldUniforms.uTime.value, dt = Math.min(0.1, Math.max(0, t - this.time)); this.time = t; this.dt = dt; const C = this.cam; this.extras.begin(); nagrania().tick(this.gl);
    for (const h of this.hooks) h(dt, t, C); nagrania().dosun(this.gl); /* pozy leżących */ this.sobowtory(t);
    const far = this.far ?? 1, n = [[0, 0], [0, 0], [0, 0]], wide = C.k * 1.15 + 0.1, G = this.contact, gA = G.iA.array, gB = G.iB.array, N = this.miasto; let g = 0; N?.begin();
    for (const a of this.actors) {
      if (!a.live || a.y > this.roof || (this.out && this.out(a.x, a.y, a.z))) { a.widac = false; continue; } /* z podziemi i hali dworca ulicy nie widać; `roof` i `out(x, y, z)` ustawia underground/index.js */ const dx = a.x - C.x, dz = a.z - C.z, d = Math.hypot(dx, dz, a.y - C.y + 1);
      a.d = d; if (d > 260 * far) { a.widac = false; continue; } if (C.ready && C.flat > 0.75 && d > 16) { const u = dx * C.fx + dz * C.fz, v = Math.abs(dz * C.fx - dx * C.fz); if (v > Math.max(0, u) * wide + 14) { a.widac = false; continue; } } // poza kadrem (z zapasem na cień)
      a.widac = true; if (!N) continue; if (a.talk?.trzyma || a.naRozmowe || a.play?.daj) this.rozmowna(a, t); const w = a.woman ? 1 : 0; let l = d < NEAR * far ? 0 : d < MID * far ? 1 : 2; /* pool.far: mnożnik zasięgów z opcji graficznych */ const V = a.dodge?.view /* w odskoku stałej postaci a.x to miejsce ciała, a siatka ma inny początek */, face = (a.talk || a.open || a.smile || a.brow) && d < 40 && mouth(a, dt, t); // usta i mimika rozmówcy
      if (d < PALCE && !a.wiotko) palce(a, dt, { CLIPS, NIESIE, d, t, wiersze: true }); else if (a.palce) a.palce = null;
      const own = N.take(a, this.kto[a.row]); if (own) this.put(own, own.n++, a, V, face); if (!this.gole[a.row]) { while (n[l][w] >= CAP[l] && l < 2) l++; if (n[l][w] < CAP[l]) this.put(this.sets[l][w], n[l][w]++, a, V, false); }
      if (d < 34 && g < 256 && !a.inside && !a.lean) { gA[g * 4] = V ? V[0] : a.x; gA[g * 4 + 1] = a.y; gA[g * 4 + 2] = V ? V[1] : a.z; gA[g * 4 + 3] = a.ang; gB[g * 4] = a.rowA; gB[g * 4 + 1] = a.rowB; gB[g * 4 + 2] = a.mix; gB[g * 4 + 3] = -a.tall; g++; } // plamy pod stopami
    }
    // Cień z bliska rzuca siatka średnia: ma ósmą część wierzchołków, a w mapie cieni wygląda tak samo.
    for (const w of [0, 1]) { const a = this.sets[0][w], m = this.sets[1][w], k = Math.min(n[0][w], CAP[1] - n[1][w]), o = n[1][w]; m.extra = k; for (const b of ['iA', 'iB', 'iId', 'iFx', 'iTurn', 'iUp']) { const z = a[b].itemSize; m[b].array.set(a[b].array.subarray(0, k * z), o * z); } }
    G.geometry.instanceCount = g; G.visible = g > 0; if (g) for (const b of [G.iA, G.iB]) { b.clearUpdateRanges(); b.addUpdateRange(0, g * 4); b.needsUpdate = true; }
    this.count = n; this.sets.forEach((s, l) => s.forEach((m, w) => { const all = n[l][w] + (m.extra ?? 0); m.geometry.instanceCount = m.own = n[l][w]; m.visible = all > 0 || (l === 2 && w === 0); if (!all) return; for (const b of [m.iA, m.iB, m.iId, m.iFx, m.iTurn, m.iUp]) { b.clearUpdateRanges(); b.addUpdateRange(0, all * b.itemSize); b.needsUpdate = true; } }));
    N?.end(); this.extras.end();
  }
  // Jedna osoba w buforach siatki.
  put(m, i, a, V, face) {
    const A = m.iA.array, B = m.iB.array, T = m.iTurn.array, F = m.iFx.array, j = i * 4; A[j] = V ? V[0] : a.x; A[j + 1] = a.y; A[j + 2] = V ? V[1] : a.z; A[j + 3] = a.ang; B[j] = a.rowA; B[j + 1] = a.rowB; B[j + 2] = a.mix; B[j + 3] = a.tall; m.iId.array[i] = a.row; F[j] = (a.inside ?? 0) + (a.grip ?? 0); F[j + 1] = a.lean ?? 0; T[j] = a.turn ?? 0; T[j + 1] = a.nod ?? 0; T[j + 2] = a.twist ?? 0; { const U = m.iUp.array, g = a.gest; if (g && (g.w > 0.004 || g.stale > 0.004)) { U[j] = g.row; U[j + 1] = g.w * g.w * (3 - 2 * g.w); U[j + 2] = g.maska; U[j + 3] = (g.lustro ? -1 : 1) * (1 + g.stale); } else U[j + 1] = U[j + 3] = 0; }
    if (face) { F[j + 2] = a.smile; F[j + 3] = a.brow; T[j + 3] = a.open; } else F[j + 2] = F[j + 3] = T[j + 3] = 0;
  }
}

// Krok zgodny z przebytą drogą. `gait` od 0 (pełny krok) przez 1 (krótki) do 2 (postój): długość kroku maleje z prędkością, a faza rośnie o drogę podzieloną przez tę długość.
// Stopa podporowa stoi w miejscu także wtedy, gdy krok się wydłuża albo skraca: faza bierze poprawkę na zmianę `gait`. Przy zatrzymaniu to tułów dochodzi nad stopę
// (`ox`, `oz`: przesunięcie samego obrazu, do 22 cm), a w marszu ta różnica powoli znika. Włącza je `glide`, a dodaje ten, kto rysuje: w metrze a.x to stan ruchu. Rusza się z fazy PASS, w której jedna noga stoi pod biodrem, a druga ją mija.
const PASS = 0.275, REACH = 0.22;
export function stride(a, dt) {
  const c = CLIPS[a.clip], dx = a.x - a.px, dz = a.z - a.pz, d = Math.hypot(dx, dz), C = Math.cos(a.ang), Q = Math.sin(a.ang); a.px = a.x; a.pz = a.z; a.ox ??= 0; a.oz ??= 0; if (d >= 2) a.ox = a.oz = 0;
  if (d < 2 && dt > 0) { let f = dx * C + dz * Q; a.speed += (f / dt - a.speed) * Math.min(1, dt * 9);
    const v = Math.max(0, a.speed); a.acc = (a.acc ?? 0) + (clamp((v - (a.was ?? v)) / dt, -6, 6) - (a.acc ?? 0)) * Math.min(1, dt * 14); a.was = v;
    const Z = a.zm; if (Z && a.gait < 0.03) Z.k += dt / 0.7; const full = (Z ? c.stride + (CLIPS[Z.c].stride - c.stride) * ease(Math.min(1, Z.k)) : c.stride) * a.tall, g = Math.min(1, a.gait), S = full * (1 - (1 - SHORT) * g), ahead = S * (PASS - (((a.f % 0.5) + 0.5) % 0.5)); // ahead = jak daleko przed biodrem stoi stopa podporowa
    let goal = v > 0.25 || (a.acc > 0.3 && v > 0.02) ? clamp((1 - (v / a.pace) ** 0.65) / (1 - SHORT), 0, 1) : clamp(1 + (0.25 - v) / 0.2, 1, 2); if (goal < 1 && a.bit) { const b = a.bit * (1 + 0.45 * Math.sin(worldUniforms.uTime.value * 0.31 + a.shift * 50)); goal = b + goal * (1 - b); } if (Z || a.prosto) goal = 0; // prosto = czeka na wstawkę; bit = krótszy krok tej osoby, raz trochę dłuższy, raz krótszy; w przejściu na inny chód krok jest pełny
    if (a.fix || v > 0.45) { const k = Math.min(1, dt * (a.fix ? 4 : 0.9)), x = -a.ox * k, z = -a.oz * k; a.ox += x; a.oz += z; f += x * C + z * Q; }
    else if (a.glide && goal > 1 && a.gait < 1.1 && Math.abs(ahead) > 0.015) { const k = clamp(ahead, -dt * 0.45, dt * 0.45), x = a.ox + k * C, z = a.oz + k * Q; if (Math.hypot(x, z) < REACH) { a.ox = x; a.oz = z; f += k; goal = 1; } }
    const was = a.gait; a.gait += clamp((goal - was) * Math.min(1, dt * 7) + Math.sign(goal - was) * Math.min(Math.abs(goal - was), dt * 0.12), -dt * 4, dt * 4); // długość kroku dochodzi płynnie: skoki `goal` cofały fazę i nogi drżały
    { const df = (f - (Math.min(1, a.gait) - g) * (1 - SHORT) * (full / S) * ahead) / S; a.f += v > 0.3 ? Math.max(f > 0 ? (f / S) * 0.35 : 0, df) : df; } // w marszu noga nigdy się nie cofa
    if (a.gait >= 2 && v < 0.05) a.f = Math.round((a.f - PASS) * 2) / 2 + PASS;
    if (v < 0.3 && Math.abs(a.swing ?? 0) > 0.7) { a.gait = Math.min(a.gait, 1.45); a.f += dt * 0.55; } } // obrót w miejscu: drobi nogami
  if (a.zm && a.gait < 0.03) { const Z = a.zm; if (Z.k < 1) { a.rowA = rowOf(a.clip, a.f); a.rowB = rowOf(Z.c, a.f); a.mix = ease(Math.max(0, Z.k)); return; } Z.koniec(); a.zm = null; return stride(a, 0); }
  const full = rowOf(a.clip, a.f); if (a.gait <= 1) { a.rowA = full; a.rowB = full + c.low; a.mix = a.gait; } else { a.rowA = full + c.low; a.rowB = rowOf(a.rest, worldUniforms.uTime.value / CLIPS[a.rest].dur + a.shift); a.mix = a.gait - 1; }
}
// Nagrany chód zastępuje ruch z clips.js, gdy klatki już doszły: z daleka i na postoju od razu, z bliska w marszu płynnie (`zm` w stride: krok wydłuża się do pełnego, potem 0,7 s mieszania w tym samym momencie cyklu).
const zmien = (a, chce, pool) => { if (!a.lost) { a.clip = chce; if (chce === 'pCane') { a.calm = 'pCaneS'; a.postoj = null; pool.trzyma(a, SLOT.cane, true); } if (chce === 'pLapW') { a.calm = 'pLapS'; a.postoj = null; for (const q of [SLOT.tote, SLOT.cross, SLOT.phone, SLOT.cup, SLOT.glass]) pool.trzyma(a, q, false); pool.trzyma(a, SLOT.lapclosed, true); } } };
const swap = (a, d, pool) => {
  if (a.want && !a.zm && jest(a.want)) { const c = a.want, nies = a.nies ?? null; if (d > 70 || a.gait >= 2) { zmien(a, c, pool); a.niesie = nies; a.want = null; } else if (a.gait < 1 && a.speed > 0.6 && !a.lost && c !== 'pCane' && c !== 'pLapW') { a.zm = { c, k: 0, koniec: () => zmien(a, c, pool) }; a.niesie = nies; a.want = null; } }
  if (a.postoj && a.gait < 1 && jest(a.postoj) && !a.talk && !a.play) { a.okno = a.calm; a.calm = a.postoj; a.postoj = null; } // postawa na postoju zmienia się w marszu, bo wtedy jej nie widać
};
// Kto ma coś w dłoniach albo dłonie na szelkach: nogi z nagranego chodu, ręka z NIESIE (gesty.js). Do czasu wczytania nagrań idzie zwykłym ruchem z clips.js.
const RZECZY = ['walkPhone', 'walkCall', 'walkCup', 'walkBag', 'walkSack', 'push', 'leash', 'trolley'], CALE = { walkCall: 'wTelefon', push: 'wWozek', leash: 'wSmycz', trolley: 'wWalizka' }, // CALE: nagrany cały chód razem z rękami
  SZELKI = { plecak: 'straps', turysta: 'tourist', kieszeń: 'pocketOne' };
const walker = (x) => ({ live: false, x: 0, y: 0, z: 0, ang: 0, f: x, shift: x, speed: 1, pace: 1.3, gait: 0, mix: 0, rowA: 1, rowB: 1, px: 0, pz: 0, rest: 'idle', turn: 0, nod: 0, twist: 0, eye: 0, eyeY: 0, until: 0, talk: null, play: null, walk: null, open: 0, smile: 0, brow: 0 });

const GRIP = { push: 4, leash: 8, trolley: 8 }, CALM = { push: 'pushStand', trolley: 'tow', leash: 'leashStand', walkPhone: 'phone', walkCall: 'call', walkBag: 'bag' };
export class Crowd {
  constructor(scene, people) {
    this.pool = People.of(scene); this.dropped = new Dropped(scene); this.dropped.pool = this.pool; this.walkers = people.map((p) => {
      const s = p.seed, a = this.pool.add(walker(hash(s, 1))), role = p.role, solo = !p.gap && role === 'solo', slow = p.pace < 1.2, fast = p.pace > 1.55, w = p.woman, old = p.old; a.p = p; a.role = role; a.pace = p.pace;
      let clip = old ? 'old' : fast ? 'brisk' : slow ? 'stroll' : w ? 'walkW' : 'walkM'; const q = hash(s, 7);
      if (p.bieg) clip = 'rush'; else if (role === 'stroller') clip = 'push'; else if (role === 'dog') clip = 'leash'; else if (role === 'trolley') clip = 'trolley'; else if (role === 'sack') clip = 'walkSack'; else if (role === 'kid' || p.razem) clip = 'hands';
      else if (solo && !old) clip = fast ? (q < 0.12 ? 'walkCall' : clip) : q < 0.13 ? 'walkPhone' : q < 0.2 ? 'walkCall' : q < 0.28 ? 'walkCup' : q < 0.42 ? (w ? 'walkBag' : 'walkPocket') : clip; else if (role === 'pair' && !old && q < 0.4) clip = 'walkTalk';
      const opt = { age: p.age, woman: w }; opt.with = clip === 'walkPhone' || clip === 'walkCall' ? ['phone'] : clip === 'walkCup' ? [hash(s, 8) < 0.45 ? 'ice' : 'cup'] : clip === 'walkBag' ? ['tote'] : role === 'trolley' ? ['trolley'] : role === 'sack' ? ['sack'] : [];
      opt.without = ['hands', 'push', 'leash', 'walkPocket', 'trolley', 'walkTalk'].includes(clip) ? ['tote'] : clip === 'walkBag' ? ['backpack', 'cross'] : []; if (role === 'sack') opt.without = ['cross'];
      // Styl z miasta (typy.js) i drobne rzeczy, które do niego pasują.
      const typ = p.bieg ? 1 : role === 'kid' || old ? null : stylOsoby(s, p.age, w, p.x, p.z)?.typ; if (typ) opt.typ = typ; if (typ && clip === 'walkCup' && hash(s, 41) < 0.6) opt.with = [typ === 4 ? 'latte' : 'glass'];
      const luzem = solo && typ && !opt.with.length, los = hash(s, 43); let torby = false; // rekwizyty typów: tylko dla idących bez niczego w rękach
      if (luzem && typ === 2 && los < 0.65) { opt.with = [los < 0.35 ? 'mat' : 'ballbag']; opt.without = ['tote', 'backpack', 'cross']; } else if (luzem && typ === 4 && los < 0.4 && clip !== 'walkPocket') opt.with = ['keys'];
      else if (typ === 5 && (solo || (role === 'pair' && !p.razem)) && !opt.with.length && los < 0.6 && SPIS.has('pBagsW')) { torby = true; opt.with = ['vegL', 'vegR']; opt.without = ['tote', 'backpack', 'cross', 'phone', 'cup', 'ice', 'glass']; clip = 'walkSack'; }
      a.clip = clip; { const q = hash(s, 17); a.calm = a.rest = CALM[clip] ?? (['walkCup', 'walkSack', 'hands', 'walkTalk'].includes(clip) || old ? 'idle' : q < 0.2 ? 'hip' : q < 0.4 ? 'wait' : q < 0.52 ? 'crossed' : 'idle'); } a.grip = GRIP[clip] ?? 0; this.pool.dress(a, p.bieg ? { ...person(hash(s, 9), opt), rola: 'sportowiec' } : person(hash(s, 9), opt)); a.style = null; if (clip === 'walkBag' && !a.who.slots.has(SLOT.tote)) a.clip = clip = w ? 'walkW' : 'walkM'; /* z ręką na torbie idzie tylko ten, kto ma torbę */ p.carry = clip === 'walkPhone' ? 'phone' : clip === 'walkCup' ? 'cup' : null;
      const nogi = (b, seed, nies) => { const w = CALE[nies] && SPIS.has(CALE[nies]) ? CALE[nies] : wantOf(styleOf(hash(seed, 36), { woman: !!b.who.woman, age: b.who.age, old, pace: p.pace, bag: true, nagrane: true }), b.who.woman); if (w) { b.want = w; b.nies = w === CALE[nies] ? null : nies; } };
      const manner = (b, seed, own, not = null) => { const k = b.who.slots, st = styleOf(seed, { woman: !!b.who.woman, age: own ? p.age : b.who.age, old, pace: p.pace, pack: k.has(SLOT.backpack), bag: k.has(SLOT.tote) || k.has(SLOT.cross), dressy: k.has(SLOT.dress) || k.has(SLOT.skirt) || k.has(SLOT.jacket), not }); b.clip = clipOf(st, b.who.woman); b.want = wantOf(st, b.who.woman); b.style = st; if (SZELKI[st]) nogi(b, seed, SZELKI[st]); b.postoj = postoj(seed, { woman: !!b.who.woman, old, age: own ? p.age : b.who.age, bag: k.has(SLOT.backpack) || k.has(SLOT.tote) || k.has(SLOT.cross) }, b.want); };
      if (['old', 'brisk', 'stroll', 'walkW', 'walkM', 'walkTalk', 'walkPocket'].includes(a.clip)) manner(a, s, true); else if (RZECZY.includes(clip)) nogi(a, s, clip); else if (p.bieg) Object.assign(a, { want: 'nJog2', calm: 'hip', rest: 'hip' }); else if (clip === 'hands') nogi(a, s, role === 'kid' ? 'zaDziecko' : 'zaPrawa'); if (solo && typ === 8 && a.clip === 'walkPhone' && SPIS.has('pSelfW')) { a.want = 'pSelfW'; a.nies = null; a.postoj = 'pSelfS'; } if (solo && typ === 6 && !p.carry && !a.grip && !/walkCall|walkBag/.test(clip) && hash(s, 42) < 0.3 && SPIS.has('pLapW')) a.want = 'pLapW'; if (torby) { a.nies = null; a.want = SPIS.has('wSiatki') ? 'wSiatki' : 'pBagsW'; a.postoj = 'pBagsS'; } else if (opt.with.includes('keys')) a.want = a.postoj = null; /* klucze w dłoni, nie w kieszeni */ Object.assign(a, traits(s, a.style)); if (a.style === 'plecak' || a.style === 'turysta') a.grip = 0;
      if (p.gap) {
        const m = (a.mate = this.pool.add(walker(hash(s, 11)))), kid = role === 'kid', left = p.razem || kid; m.right = left || hash(s, 18) < 0.5; p.prawa = m.right; m.pace = p.pace; m.clip = kid ? 'kid' : p.razem ? 'handsL' : old ? 'old' : slow ? 'stroll' : hash(s, 12) < 0.5 ? 'walkW' : 'walkM'; m.calm = m.rest = 'idle';
        this.pool.dress(m, person(hash(s, 13), kid ? { age: 0.1, without: ['tote'] } : { age: clamp(p.age + (hash(s, 14) - 0.5) * 0.08, 0.24, 1), woman: hash(s, 15) < 0.75 ? !w : w, ...(old ? null : stylOsoby(hash(s, 13), clamp(p.age + (hash(s, 14) - 0.5) * 0.08, 0.24, 1), hash(s, 15) < 0.75 ? !w : w, p.x, p.z)), without: left ? ['tote', 'cross'] : [] }));
        const s2 = hash(s, 35); if (!kid && !p.razem) manner(m, s2, false, a.style); else if (!kid) nogi(m, s2, 'zaLewa'); Object.assign(m, traits(s2, m.style)); if (Math.abs(m.bit - a.bit) < 0.08) m.bit = a.bit > 0.12 ? a.bit - 0.1 : a.bit + 0.1; // obok siebie różny krok, więc nie idą równo
      }
      return a;
    });
    // Pasażer w pojeździe wygląda tak jak na przystanku: miejsca w pojazdach dostają numer wiersza wyglądu pieszego (crew.js).
    for (const a of this.walkers) { a.mija = a; if (a.mate) a.mate.mija = a; a.p.wzrost = a.tall; a.p.wzrost2 = a.mate?.tall ?? 1; a.p.dress = { row: a.row, who: a.who }; if (a.mate) a.p.dress2 = { row: a.mate.row, who: a.mate.who }; }
    this.ludzie = people.board?.W; this.pack = people.board?.W.pack; this.fright = people.board?.W.fright; this.hand = [0, 0, 0];
    const S = people.board?.W.sim, buses = S?.cars.filter((c) => c.kind.big); if (S) people.board.crew = (v, unit) => { const l = this.pool.crew?.lists; return l?.get(v.kind ? `bus${buses.indexOf(v) + 32 * unit}` : `tram${S.trams.indexOf(v) + 31 * unit}`); };
    this.pool.hooks.push((dt, t, C) => this.step(dt, C));
  }
  step(dt, C) {
    const X = this.pool.extras, now = this.pool.time; this.zdarzenia(C, dt);
    for (const a of this.walkers) {
      const p = a.p; a.live = p.live && p.x < 9e5; if (a.mate && !a.live) a.mate.live = false; if (!a.live) continue; const deep = p.trip?.state === 'inside'; a.inside = deep ? 2 : 0; if (a.mate) a.mate.inside = a.inside;
      if (p.leap && p.leap.stage !== 'wait') { this.leaping(a, p, p.leap, dt, now, X); this.drop(a, p, p.leap); continue; } a.saw = null; if (a.padl) wstal(a); if (a.mate?.padl) wstal(a.mate); if (a.lost === 'phone' && !p.leap) this.dropped.back(a);
      // Dalsi i niewidoczni są liczeni co kilka klatek (`p.owe` = czas od ostatniego kroku symulacji), więc między krokami obraz idzie dalej tym samym tempem; bez tego stali dwie klatki i przeskakiwali.
      const po = p.leap || deep ? 0 : Math.min(0.1, p.owe || 0), pa = p.ang + (p.turn || 0) * po, c = Math.cos(pa), s = Math.sin(pa), m = a.mate, wx = p.x + c * p.v * po, wz = p.z + s * p.v * po; a.swing = p.turn;
      // Lider i towarzysz idą po obu stronach punktu z symulacji; w ciasnym miejscu jedno chowa się za drugim. Na pogawędkę obracają się do siebie.
      const chat = p.mode === 'go' && p.arrived && p.goal?.what === 'chat', look = p.mode === 'go' && p.arrived && p.goal?.what === 'window', foto = p.mode === 'go' && p.goal?.what === 'foto', half = p.wide / 2, side = p.prawa ? 1 : -1;
      if (m) { a.half = half; a.back = 0.85 * (1 - (p.wide - 0.2) / Math.max(0.05, p.gap - 0.2)); } // gęsiego, gdy brakuje miejsca
      const face = m && chat ? 1.05 : 0; a.face = (a.face ?? 0) + (face - (a.face ?? 0)) * Math.min(1, dt * 2.5);
      a.x = wx; a.z = wz; a.y = p.y || 0; a.ang = pa; if (m) { // osoby w parze: para.js; na sztywno tylko w pojeździe i na ławce
        const O = this.para ??= [0, 0], razem = deep || !!p.goal?.seat || !!a.sit, patrz = a.face / 1.05, baza = pa + obrot(p.szyk - pa) * patrz; if (razem || !m.live) a.qx = m.qx = undefined;
        for (const [b, k] of [[a, 1], [m, -1]]) { miejsce(p, k, a.half, a.back, wx, wz, O); dojdz(b, O[0], O[1], p.v, pa, baza + k * side * a.face, dt); }
        a.x = a.qx; a.z = a.qz; a.ang = a.kat; a.swing = a.obrot; } if (deep) { a.px = a.x - c * p.v * dt; a.pz = a.z - s * p.v * dt; } // krok po podłodze, bez drogi pojazdu
       const fresh = Math.hypot(a.x - a.px, a.z - a.pz) > 2; if (fresh) { a.px = a.x; a.pz = a.z; a.speed = p.v; a.gait = 0; }
      a.fix = !!(p.goal?.seat || a.sit); this.fotka(a, p, foto); a.rest = a.foto ?? (chat && m ? 'talk' : look && (a.okno ?? a.calm) === 'idle' ? 'window' : a.calm); a.glide = true; if (p.wst) this.wstawiony(a, p, dt); else { stride(a, dt); if (p.chce) this.prosba(a, p); else if (!p.znaj) a.prosto = 0; } a.x += a.ox; a.z += a.oz; const d = Math.hypot(a.x - C.x, a.z - C.z); if (p.wst) continue; if (a.want || a.postoj) swap(a, d, this.pool); if (m && (m.want || m.postoj)) swap(m, d, this.pool);
      if (p.goal?.seat || a.sit) this.sitting(a, p, c, s, dt);
      if (m) {
        if (d > 170) { m.live = false; continue; } m.swing = m.obrot; m.ang = m.kat; m.x = m.qx; m.z = m.qz; m.y = a.y; if (deep) { m.px = m.x - c * p.v * dt; m.pz = m.z - s * p.v * dt; } m.rest = chat ? 'listen' : look ? 'hip' : m.calm; if (fresh || !m.live) { m.px = m.x; m.pz = m.z; m.speed = p.v; m.gait = 0; } m.live = true; m.fix = a.fix; m.glide = true; stride(m, dt); m.x += m.ox; m.z += m.oz;
      } else if (d < 90) {
        if (a.role === 'stroller') { const r = 0.94 * a.tall; X.stroller(a.x + c * r, a.y, a.z + s * r, a.ang, p.seed); }
else if (p.pet) p.pet.tall = a.tall;
      }
      this.rece(a, m, p, dt, now, d); if (this.talking(a, m, p, dt, now)) continue;
      if (p.leap?.slyszy) { ogladaSie(a, this.fright.at, dt); if (m) ogladaSie(m, this.fright.at, dt); continue; } // słyszy deskę za plecami
      if (a.foto) { gaze(a, 0, 0, dt, 0.3); if (m) gaze(m, p.goal?.selfie ? 0.35 * side : 0, 0, dt, 0.3); continue; }
      if (d < 50) { this.glance(a, m, p, C, d, now, dt, 1); if (m) this.glance(m, a, p, C, d, now, dt, -1); }
    }
    if (this.fright?.at) startle(this.pool, this.fright, dt, now, this.pack.hosts, stride); this.dropped.update(dt); this.walkDogs(dt, C, X);
  }
  // Wstawki (wstawki.js): nagranie prowadzi osobę po ziemi, a tu dostaje pozę; na początku i na końcu miesza się z chodem w tej samej fazie kroku.
  wstawiony(a, p, dt) {
    const q = p.wst, W = q.W, c = CLIPS[W.id], S = CLIPS[a.clip].stride * a.tall, zost = zostalo(q), k = Math.exp(-dt * 5), C = Math.cos(a.ang), Q = Math.sin(a.ang); if (zost < WPLYW + 0.1 && !q.wyjscie) { q.wyjscie = true; const F = faza(a.clip, CLIPS[a.clip], W, true); if (F) { const f = F.reduce((x, y) => (y.blad < x.blad ? y : x)).f, d = odstep(a.clip, CLIPS[a.clip], W, f, true); a.f = f - (zost * p.v) / S; q.za = [d[0] * a.tall, d[1] * a.tall]; } } else a.f += (p.v * dt) / S;
    a.px = a.x; a.pz = a.z; a.speed = a.was = p.v; a.acc = 0; a.gait = 0; a.prosto = 0; a.swing = 0; const przed = 1 - ease(Math.min(1, q.t / WPLYW)), po = q.za ? 1 - ease(Math.min(1, zost / WPLYW)) : 0; a.rowA = c.row + 0.5 + W.od + q.k; a.rowB = rowOf(a.clip, a.f); a.mix = Math.max(przed, po);
    q.ox *= k; q.oz *= k; a.ox = q.ox + q.dx * przed; a.oz = q.oz + q.dz * przed; if (po) { a.ox += (C * q.za[0] - Q * q.za[1]) * po; a.oz += (Q * q.za[0] + C * q.za[1]) * po; } // tułów dochodzi nad stopę, która już stoi
    if (a.gest) a.gest.w = a.gest.stale = 0; gaze(a, 0, 0, dt, 0.3);
  }
  // Początek wstawki ustawia się tak, żeby stopa podporowa została w miejscu, a nie pod biodrem z symulacji.
  wejdz(a, p, q) { const d = odstep(a.clip, CLIPS[a.clip], q.W, a.f), C = Math.cos(p.ang), S = Math.sin(p.ang), x = (C * d[0] - S * d[1]) * a.tall, z = (S * d[0] + C * d[1]) * a.tall; q.x -= x; q.z -= z; if (q.do) { q.do.x += x; q.do.z += z; } q.dx = x; q.dz = z; q.ox = a.ox ?? 0; q.oz = a.oz ?? 0; p.x = q.x; p.z = q.z; p.wst = q; p.chce = null; a.prosto = 0; }
  // Kto może wejść we wstawkę: idzie nagranym chodem, niczego nie trzyma, nie rozmawia i nie jest akurat w trakcie zmiany chodu.
  gotow(a, p) { return !a.mate && !a.tel && !a.talk && !a.play && !a.niesie && !a.grip && !a.zm && !a.lost && !a.sit && jest(a.clip) && !!faza(a.clip, CLIPS[a.clip], wstawka('zawraca')) && !p.wst; }
  // Prośba z symulacji: krok wydłuża się do pełnego, a gdy noga trafi w początek nagrania i droga jest wolna, zaczyna się wstawka.
  prosba(a, p) {
    if (!this.gotow(a, p)) { p.chce.t = 0; a.prosto = 0; return; } a.prosto = 1; if (a.gait > 0.06) return; const S = CLIPS[a.clip];
    for (const l of p.seed < 0.5 ? [false, true] : [true, false]) { const W = wstawka(p.chce.co, l), d = jest(W.id) ? doWejscia(a.clip, S, W, a.f) : null; if (d === null || Math.abs(d) > 0.045) continue; const q = zacznij(W, p.x, p.z, p.ang, p.v, a.tall); if (!this.ludzie.wolne(p, q)) continue; q.nowy = p.chce.nowy; this.wejdz(a, p, q); return; }
  }
  // Co jakiś czas ktoś w pobliżu zmienia zdanie i zawraca, a dwoje mijających się znajomych przybija piątkę.
  zdarzenia(C, dt) {
    const L = this.ludzie; if (!L || C.y > 12) return; L.nagrane = jest(`${WSTAWKI.piatka2.klip}~`) && jest(WSTAWKI.piatka2.klip); if (!L.nagrane) return; this.namysl = (this.namysl ?? 15) - dt; this.znajomi = (this.znajomi ?? 6) - dt; if (this.namysl > 0 && this.znajomi > 0 && !this.umowieni) return;
    const n = this.walkers.length, i = (this.kolejny = ((this.kolejny ?? 0) + 1) % n); if (this.namysl <= 0) { const a = this.walkers[i], p = a.p, d = Math.hypot(p.x - C.x, p.z - C.z); if (a.live && d > 5 && d < 32 && (p.x - C.x) * C.fx + (p.z - C.z) * C.fz > d * 0.6 && p.edge?.twin && L.moze(p) && this.gotow(a, p)) { p.chce = { co: Math.random() < 0.45 ? 'zawraca' : 'waha', t: 2.4, zwrot: false, nowy: true }; this.namysl = 25 + 45 * Math.random(); } }
    if (this.umowieni) return this.podchodza(dt); if (this.znajomi > 0) return;
    const a = this.walkers[i], p = a.p, e = p.edge; if (!a.live || !e?.twin || Math.hypot(p.x - C.x, p.z - C.z) > 26 || !L.moze(p) || !this.gotow(a, p)) return;
    for (const b of this.walkers) {
      const o = b.p; if (!b.live || o.edge !== e.twin || !L.moze(o)) continue; const D = e.length - p.s - o.s; if (D < 6 || D > 15 || e.length - p.s < D / 2 + 3 || e.length - o.s < D / 2 + 3 || !this.gotow(b, o)) continue;
      const x = L.side(p), y = -L.side(o), l = y < x, m = (x + y) / 2, r = l ? -0.2 : 0.2; if (Math.abs(x - y) > 1.8) continue; p.znaj = { kto: o, off: m - r, slow: 1 }; o.znaj = { kto: p, off: -(m + r), slow: 1 }; this.umowieni = { a, b, l, t: 12 }; return;
    }
  }
  // Dwoje znajomych idzie sobie naprzeciw: schodzą na wspólną linię i lekko zmieniają tempo, żeby w chwili spotkania oboje byli w tym kroku, od którego zaczyna się piątka.
  podchodza(dt) {
    const U = this.umowieni, { a, b, l } = U, p = a.p, o = b.p, L = this.ludzie, koniec = (s) => { a.prosto = b.prosto = 0; p.znaj = o.znaj = null; this.umowieni = null; this.znajomi = s; }; if ((U.t -= dt) < 0 || !a.live || !b.live || !L.moze(p) || !L.moze(o) || !this.gotow(a, p) || !this.gotow(b, o)) return koniec(4);
    a.prosto = b.prosto = 1; const A = wstawka('piatka', l), B = wstawka('piatka2', l), t = (a.tall + b.tall) / 2, S = CLIPS[a.clip], Z = CLIPS[b.clip], D = (o.x - p.x) * Math.cos(p.ang) + (o.z - p.z) * Math.sin(p.ang) - SPOTKANIE * t, x = doWejscia(a.clip, S, A, a.f), y = doWejscia(b.clip, Z, B, b.f); if (x === null || y === null || D < -0.2) return koniec(4);
    if (D < 0.16 && Math.abs(x) < 0.15 && Math.abs(y) < 0.15) {
      const s = spotkanie(p, o, l, t); if (s) { const r = Math.max(0.85, Math.min(1.35, (p.v + o.v) / (A.v0 + B.v0))), q = zacznij(A, p.x, p.z, p.ang, p.v, a.tall, r), w = zacznij(B, o.x, o.z, o.ang, o.v, b.tall, r); q.r1 = w.r1 = (q.r1 + w.r1) / 2; q.do = s[0]; w.do = s[1]; q.z2 = o; w.z2 = p; if (!L.wolne(p, q) || !L.wolne(o, w)) return koniec(6); this.wejdz(a, p, q); this.wejdz(b, o, w); this.piatek = (this.piatek ?? 0) + 1; return koniec(30 + 50 * Math.random()); }
    }
    // Ile kto ma przejść do spotkania: całkowita liczba kroków plus brakująca część, najbliżej równego podziału; resztę różnicy dzielą po równo.
    const s = S.stride * a.tall, z = Z.stride * b.tall, dl = (d) => (d < -0.1 ? d + 1 : d); let naj = 1e9, X = D / 2, Y = D / 2; for (let i = 0; i < 9; i++) for (let j = 0; j < 9; j++) { const u = (dl(x) + i) * s, v = (dl(y) + j) * z, r = u + v - D, c = Math.abs(r) + 0.5 * Math.abs(u / p.pace - v / o.pace); if (c < naj) { naj = c; X = u - r / 3; Y = v - r / 3; } }
    const T = D / (p.pace + o.pace); if (D > 0.3) { p.znaj.slow = clamp(X / T / p.pace, 0.78, 1.22); o.znaj.slow = clamp(Y / T / o.pace, 0.78, 1.22); }
  }
  // Robi zdjęcie: poza wchodzi razem z zatrzymaniem i schodzi dopiero, gdy rusza; telefon jest w dłoni tylko wtedy, gdy ręka jest już w górze.
  fotka(a, p, foto) {
    if (foto && !a.foto && a.gait < 1.05 && !a.tel && !a.niesie) a.foto = p.goal.selfie && jest('aSelfie~') ? 'aSelfie~' : 'photo'; if (!a.foto) return;
    if (foto && p.arrived && !a.zTel && a.gait > 1.3) { a.zTel = a.who.slots.has(SLOT.phone) ? 'swój' : 'wyjęty'; this.pool.trzyma(a, SLOT.phone, true); }
    if (!foto && a.gait < 1.3) { if (a.zTel === 'wyjęty') this.pool.trzyma(a, SLOT.phone, false); a.zTel = null; if (a.gait < 1.05) a.foto = null; }
  }
  // Gesty w marszu, rzeczy w dłoniach, telefon z kieszeni i rozmowa pary (gesty.js).
  rece(a, m, p, dt, now, d) {
    if (p.marsz) { for (const b of m ? [a, m] : [a]) if (this.wPochodzie(b, p, dt, now, b === m)) gestykuluj(b, dt, now, d, { ruch: false }); return; }
    const idzie = p.mode === 'walk' && !a.inside && !a.sit && !p.goal?.seat && p.v > 0.35; let kto = -1; if (m && a.role === 'pair' && d < ZASIEG) { a.rozm ??= { kto: -1, t: Math.random() * 4 }; kto = kolej(a.rozm, dt, a.talk?.says ? 0 : m.talk?.says ? 1 : -1); }
    if (!m && a.role === 'solo' && (a.tel || !p.stoi)) telefon(a, dt, now, d, idzie, (tak) => { this.pool.trzyma(a, SLOT.phone, tak); p.carry = tak ? 'phone' : null; });
    const czeka = (b) => !b.inside && !b.sit && !b.talk && !b.play && !b.foto && !p.goal?.seat && p.v < 0.05 && b.gait >= 2; // na światłach i na przystanku też się drapią, ziewają i zerkają na zegarek
    gestykuluj(a, dt, now, d, { ruch: idzie || czeka(a), mowi: kto === 0, slucha: kto === 1, para: !!m }); if (m) gestykuluj(m, dt, now, d, { ruch: idzie || czeka(m), mowi: kto === 1, slucha: kto === 0, para: true });
    if (kto >= 0 && idzie) { const s = kto ? a : m; if (s.at !== 'gracz') s.at = 'para'; } // kto słucha, zerka na mówiącego
  }
  // Misja „Ostatnia małpka”: w marszu ręce niosą baner albo tabliczkę, a przy okrzyku klaszczą i wygrażają. Kto coś trzyma, zostaje przy swoim (true).
  wPochodzie(a, p, dt, now, drugi) {
    const M = p.marsz, wolny = (wolne(a) & 6) === 6 && !a.tel && !a.niesie; if (!drugi) { M.plakat = wolny && !p.gap && (M.tryb === 'stoi' ? p.id % 2 === 0 : M.tryb === 'idzie' && M.rzad > 0 && (p.seed * 389) % 1 < 0.42); M.hej = M.P.glosno > 0; } if (!wolny) return true;
    const T = (a.gest ??= { row: 0, w: 0, maska: 0, lustro: false, stale: 0 }), hej = M.P.glosno > 0, s = (p.seed * 57 + (drugi ? 0.37 : 0)) % 1, clip = M.tryb === 'odchodzi' ? null : M.plakat ? 'plakat' : M.tryb === 'idzie' && M.rzad === 0 ? 'transparent' : hej ? (s < 0.55 ? 'fist' : 'clap') : null; a.gra = null; T.stale = 0; T.lustro = false;
    if (clip !== a.wRece) { if (T.w > 0.02 && a.wRece) { T.w = Math.max(0, T.w - dt * 4); if (T.w > 0.02) { T.row = rowOf(a.wRece, now / CLIPS[a.wRece].dur + p.seed); return false; } } a.wRece = clip; } if (!clip) { T.w = 0; return false; }
    const c = hej && (clip === 'plakat' || clip === 'transparent') ? `${clip}Hej` : clip; T.maska = clip === 'fist' ? 4 : 6; T.row = rowOf(c, now / CLIPS[c].dur + p.seed); T.w = Math.min(1, T.w + dt * 3); return false;
  }
  // Kawa albo telefon wypada z ręki na początku skoku; telefon wraca do dłoni w połowie podnoszenia.
  drop(a, p, L) {
    if (L.back) return; if (L.c) { if (L.stage === 'pad' && L.pad && L.kto <= 0 && !a.lost && p.carry && L.t > 0.1) { const f = this.fright.floor(p, L.c.x, L.c.z), v = 0.35 * L.T.v; this.dropped.let(a, p.carry, f, { ang1: a.ang, x1: L.c.x + L.T.ux * v, z1: L.c.z + L.T.uz * v }); } else if (a.lost === 'phone' && L.stage === 'pad' && L.pad?.etap === 'wstaje' && L.pad.t1 > 0.8) this.dropped.back(a); return; } /* telefon zabiera, wstając */ if (L.stage === 'go') { if (L.kind === 'drop' && L.d && !a.lost && p.carry && L.t > 0.14 * L.dur) this.dropped.let(a, p.carry, this.fright.floor(p, L.x1, L.z1), L); } else if (a.lost === 'phone' && L.act === 'pick' && L.t > 1.1) this.dropped.back(a);
  }
  // Odskok pieszego i jego towarzysza: oboje robią to samo o tyle samo, więc odstęp zostaje.
  leaping(a, p, L, dt, now, X) {
    if (L.c) { // potrącony: jedna osoba leży, a ta, która szła obok, stoi i patrzy na nią
      const m = a.mate, side = p.prawa ? 1 : -1, c = Math.cos(p.ang), s = Math.sin(p.ang), kto = !m || L.kto === -side ? a : m, o = kto === a ? m : a; kto.live = true; lezyPose(kto, L, dt, now, this.fright.at, kto.calm ?? 'idle', stride); kto.px = kto.x; kto.pz = kto.z; if (kto === a && a.role === 'stroller') { const r = 0.94 * a.tall; X.stroller(p.x + c * r, a.y, p.z + s * r, p.ang, p.seed); }
      if (o) { const h = (o === a ? 1 : -1) * side * (p.wide / 2); o.live = true; o.x = p.x + Math.sin(p.szyk) * h; o.z = p.z - Math.cos(p.szyk) * h; o.qx = o.x; o.qz = o.z; o.kat = p.ang; kto.qx = kto.x; kto.qz = kto.z; kto.kat = kto.ang; o.y = p.y || 0; o.ang = p.ang; o.px = o.x; o.pz = o.z; o.gait = 2; o.speed = o.was = o.acc = 0; const r = o.calm ?? 'idle', g = CLIPS.gape && L.stage === 'pad' && L.t > 0.4 ? 1 : 0; o.zlosc = clamp((o.zlosc ?? 0) + (g ? 1 : -1) * dt * 3, 0, 1); o.rowA = rowOf(r, now / CLIPS[r].dur + o.shift); o.rowB = rowOf('gape', now / CLIPS.gape.dur + o.shift); o.mix = ease(o.zlosc); gaze(o, clamp(-wrap(Math.atan2(L.c.z - o.z, L.c.x - o.x) - o.ang), -1.5, 1.5), L.stage === 'pad' ? 0.35 : 0, dt, 0.35); if (!o.talk?.says) { o.brow = g; o.open = 0.3 * o.zlosc; } }
      return;
    }
    for (const b of [a, a.mate]) if (b?.gest) { b.gest.w = b.gest.stale = 0; b.gra = null; } const m = a.mate, c = Math.cos(p.ang), s = Math.sin(p.ang), go = L.stage === 'go' && L.d > 0, ox = go ? L.ox : p.x, oz = go ? L.oz : p.z, side = p.prawa ? 1 : -1, h = m ? (a.half ?? p.wide / 2) * side : 0, k = Math.max(0, 1 - dt * 7), sc = m ? Math.cos(p.szyk) : c, ss = m ? Math.sin(p.szyk) : s, tyl = m ? p.tyl * (a.back ?? 0) * 0.5 : 0; a.face = (a.face ?? 0) * k;
    if (a.role === 'stroller') { const r = 0.94 * a.tall; X.stroller(p.x + c * r, a.y, p.z + s * r, p.ang, p.seed); } else if (p.pet) p.pet.tall = a.tall;
    for (const [b, j, back] of m ? [[a, h, -tyl], [m, -h, tyl]] : [[a, 0, 0]]) {
      b.ox = (b.ox ?? 0) * k; b.oz = (b.oz ?? 0) * k; if (m && b.skok !== L) { b.skok = L; if (b.qx !== undefined && !L.back) { const dx = b.qx - (ox + ss * j - sc * back), dz = b.qz - (oz - sc * j - ss * back); if (Math.hypot(dx, dz) < 1.2) { b.ox += dx; b.oz += dz; } } } /* zaczyna tam, gdzie właśnie stał */ b.live = true; b.inside = 0; b.y = p.y || 0; b.x = ox + ss * j - sc * back + b.ox; b.z = oz - sc * j - ss * back + b.oz; b.ang = p.ang + (b === a ? 1 : -1) * side * a.face; if (m) { b.qx = b.x; b.qz = b.z; b.kat = b.ang; } b.play = null; if (L.name === 'sitFlinch') { const o = 0.4 * b.tall; b.x -= c * o; b.z -= s * o; b.y += 0.45 * (1 - b.tall); }
      leapPose(b, L, dt, now, this.fright.at, L.name === 'sitFlinch' ? 'sit' : b.calm ?? 'idle', 1, L.kind === 'pull' && L.d && !L.back && (b === a) !== (p.prawa !== false) ? L.name.replace('pull', 'pulled') : L.name); b.px = b.x - b.ox; b.pz = b.z - b.oz; b.gait = 2; b.speed = b.was = b.acc = 0; b.rest = b.calm ?? 'idle';
    }
    a.half = h * side || a.half;
  }
  // Rozmowa z dźwiękiem (`talk` z lektor.js): kto stoi, dostaje gesty i zwraca się do mówiącego, kto idzie, zerka na niego. `p.talks` trzyma go na miejscu: 1 = para w marszu, 2 = stoi z obcymi.
  talking(a, m, p, dt, now) {
    const on = !!(a.talk || m?.talk); if (!on && !a.play && !m?.play) { p.talks = 0; return false; }
    if (on) { const o = (a.talk ?? m.talk).mate, own = !o || o === a || o === m; if (!own) p.face = Math.atan2(o.z - p.z, o.x - p.x); p.talks = own && p.talks !== 2 ? 1 : 2; } else { p.talks = 0; p.face = null; }
    for (const b of m ? [a, m] : [a]) {
      if (!b.talk && !b.play) continue;
      if (b.gait >= 1.9 && p.v < 0.05 && !b.sit) { b.walk = b.clip; b.clip = b.rest; act(b, dt, now, null, { rest: b.rest, rate: 1, still: true }); b.clip = b.walk; if (!b.talk && b.play.from === b.rest && b.play.to === b.rest) b.play = null; } // wrócił do zwykłego stania
      else { b.play = null; const o = b.talk?.mate, w = o && o !== b ? clamp(-wrap(Math.atan2(o.z - b.z, o.x - b.x) - b.ang), -1, 1) * (0.55 + 0.45 * Math.sin(now * 0.9 + b.shift)) : 0; gaze(b, w, w ? 0.05 : 0, dt, p.v > 0.3 ? 0.14 : 0.3); }
    }
    return true;
  }
  // Psy pieszych i ludzi stojących w stałych miejscach (te zgłasza idlers.js przez `pool.dogs`).
  walkDogs(dt, C, X) {
    const K = this.pack; if (!K) return; if (this.pool.dogs) { K.settle(this.pool.dogs); this.pool.dogs = null; }
    for (const d of K.list) { if (!d.live || d.y > this.pool.roof || this.pool.out?.(d.x, d.y, d.z)) continue; const h = d.host, r = Math.hypot(d.x - C.x, d.z - C.z); if (r > 90 || (r > 12 && (d.x - C.x) * C.fx + (d.z - C.z) * C.fz < -4)) continue; if (h.spot) d.tall = h.spot.who?.tall ?? 1; X.dog(d, K.hand(h, d.tall, this.hand), (x, z) => K.floor(h, x, z), dt, r > 30); }
  }
  // Siadanie na ławce i wstawanie: siadanie.js.
  sitting(a, p, c, s, dt) { siadanie(a, p.arrived && p.goal?.what === 'sit' && Math.abs(wrap(p.goal.ang - p.ang)) < 0.2, c, s, dt, CLIPS); }
  // Dokąd patrzy idący: przed siebie, w bok, na rozmówcę, na jezdnię przed przejściem, w stronę skrętu, a z bliska czasem na gracza.
  glance(a, mate, p, C, d, now, dt, lead) {
    if (now > a.until) {
      const u = Math.random(), busy = a.clip === 'walkPhone' || a.niesie === 'walkPhone'; a.until = now + 0.8 + Math.random() * 2.6; a.eyeY = 0; a.at = null;
      if (busy) { a.eye = u < 0.3 ? (Math.random() - 0.5) * 0.5 : 0; if (u < 0.3) { a.eyeY = -0.4; a.until = now + 0.7 + Math.random(); } } /* zerka przed siebie znad telefonu */ else if (p.hold) a.eye = u < 0.4 ? 1 : u < 0.7 ? -1 : 0; else if (d < 7 && u < 0.35) a.at = 'gracz'; else if (mate && u < 0.6 && a.clip !== 'kid') a.at = 'para'; else if (a.clip === 'kid') { a.eye = (Math.random() - 0.5) * 1.8; a.eyeY = -0.25 * Math.random(); } else if (u < 0.75) { a.eye = 0; a.eyeY = 0.1 * Math.random(); } else a.eye = Math.random() < (a.look ?? 0.5) + 0.3 ? (Math.random() - 0.5) * (a.style === 'turysta' ? 2.2 : 1.7) : 0; if (a.style === 'turysta') a.eyeY = -0.22 * Math.random();
    }
    let want = a.eye, nod = a.eyeY; if (a.at === 'gracz') { const b = -wrap(Math.atan2(C.z - a.z, C.x - a.x) - a.ang); if (Math.abs(b) < 1.3) want = b; else a.at = null; } else if (a.at === 'para' && mate) { const b = -wrap(Math.atan2(mate.z - a.z, mate.x - a.x) - a.ang); want = clamp(b, -1, 1) * 0.8; nod = clamp((a.tall - mate.tall) * 0.9, -0.2, 0.35); }
    { const F = this.sport?.on; if (F && Math.abs(F.fx - p.x) < 45 && Math.abs(F.fz - p.z) < 45 && (p.seed * 7919) % 1 < 0.8) want = clamp(-wrap(Math.atan2(F.fz - p.z, F.fx - p.x) - p.ang), -1, 1); } /* głowy obracają się za rykiem */ if (p.v > 0.3) want -= clamp(p.turn * 0.22, -0.5, 0.5); gaze(a, want, nod + (a.slouch ?? 0) + (a.pije ? -0.16 : 0), dt, p.v > 0.3 ? 0.14 : 0.3);
  }
  update() { this.pool.update(); }
}
