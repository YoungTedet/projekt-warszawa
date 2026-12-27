import * as THREE from 'three';
import { SLOT as S } from './rzeczy-siatka.js';
import { LOOK_W } from './human.js';

// Szafa: z ziarna 0…1 losuje osobę (wiek, budowa, karnacja, włosy) i ubranie na ciepły dzień w czerwcu.
const lin = new Map(), col = (c) => { if (!lin.has(c)) lin.set(c, new THREE.Color(c).toArray()); return lin.get(c); };
const TOPS = ['#eeece6', '#eeece6', '#f4f2ec', '#23262b', '#2b3240', '#8fa9bd', '#6f8fae', '#a8433a', '#c9a24c', '#66775a', '#c98672', '#b9c3c9', '#6b5068', '#dcc7ab', '#3c5a50', '#d8b6b0', '#7e8186', '#c8d2c4'];
const SOFT = ['#f3efe6', '#e8d8c4', '#c96f5d', '#d9b45c', '#87a08b', '#a9bccb', '#d7a7a5', '#30384a', '#7d4a4c', '#efe3d0', '#5f7f8c', '#1f2126'], SHIRTS = ['#f1f1ee', '#f1f1ee', '#c3d3e3', '#a9c1d8', '#e6dccb', '#8aa0b0', '#ccd6c8', '#3a4557'];
const JEANS = ['#2c3a52', '#384a66', '#51688a', '#7990ab', '#1d2027', '#23262c'], CHINO = ['#b9a98a', '#a39576', '#5a6150', '#3a4150', '#8b8a84', '#d2c8b4', '#2a2c31'], SHORT = ['#b9a98a', '#5a6150', '#2f3746', '#6b7f95', '#25272c', '#d2c8b4', '#8a5a48'];
const BRIGHT = ['#e2574c', '#f0b429', '#2f7d6d', '#3f6fb5', '#e58aa0', '#8ec5c1', '#f2e2a8', '#7a4fa0', '#e8793a'];
const SUITS = ['#2a303c', '#23252b', '#3c4654', '#5b616a', '#38415a'], SKIN = ['#dfb8a3', '#d9ae97', '#e5c5b4', '#cfa288', '#dcb39e', '#c4926f', '#b07a54', '#8a5c3e', '#5d3d2a'], HAIR = ['#241b15', '#33271e', '#43352a', '#574535', '#6e5a45', '#8c765a', '#16120f', '#b09a78', '#57331f'], GREY = ['#7b7772', '#9b9792', '#b4b0aa'];
const BAGS = ['#23262b', '#3a4337', '#5f4431', '#7b2d2d', '#2f425f', '#b8a88c', '#c9b48c'], SHOES = ['#e6e4de', '#e6e4de', '#d9d6cd', '#26272a', '#5b5f66', '#8a5f42', '#c9b79c', '#3c5273'], CAPS = ['#22262d', '#d8d2c4', '#7a2f2c', '#31465e', '#5c6349', '#c8a765'];

// Karnacje: większość jasna, w odcieniach z `x(50)`; MIX to udział wszystkich pozostałych (założenie, nie statystyka), `opt.mix` go mnoży, np. 1.8 na dworcu. Ubranie, wiek i rola nie zależą od karnacji.
const MIX = 0.05, GUEST = 0.12, TONES = ['#a97a58', '#a97a58', '#9a6b4a', '#9a6b4a', '#8a5c3e', '#74492f', '#5d3d2a'];
export function person(seed, opt = {}) {
  let q = Math.floor(seed * 233280) + 7; const r = () => (q = (q * 9301 + 49297) % 233280) / 233280, pick = (l) => l[Math.floor(r() * l.length)]; r(); r();
  const x = (k) => { const v = Math.sin(seed * 7919.7 + k * 57.31) * 43758.5453; return v - Math.floor(v); }, one = (l, k) => l[Math.floor(x(k) * l.length)]; // osobne losy dla szczegółów: dopisanie nowego nie zmienia reszty osoby
  const P = { woman: opt.woman ?? r() < 0.52, seed, ...opt }, W = P.woman, a = r(), slots = new Set([S.base]);
  P.age ??= a < 0.05 ? 0.1 : a < 0.62 ? 0.25 + r() * 0.2 : a < 0.86 ? 0.45 + r() * 0.2 : 0.75 + r() * 0.25; // 0,1 dziecko … 1 starość
  const kid = P.age < 0.2, old = P.age > 0.72, light = r();
  const n = () => (r() + r() + r()) / 1.5 - 1; // −1…1, skupione przy zerze
  P.tall = kid ? 0.66 + r() * 0.16 : ((W ? 0.945 : 1.015) + n() * 0.065) * (old ? 0.965 : 1); P.head = kid ? 1.24 : 1 / (0.35 + 0.65 * (P.tall / 1)) ** 0.7;
  P.girth = kid ? 0.92 : 1 + n() * 0.13 + (P.age > 0.5 ? 0.07 : 0) + (r() < 0.1 ? 0.16 : 0) - (P.age < 0.4 ? 0.03 : 0);
  if (!kid && !P.top) { const b = x(52); P.girth += b < 0.11 ? 0.10 + 0.9 * b : b > 0.88 ? -0.09 : 0; } // więcej osób tęgich i szczupłych
  let skin = col(P.skin ?? (light < 0.86 ? SKIN[Math.floor(r() * 6)] : SKIN[6 + Math.floor(r() * 3)])), dark = skin[0] < 0.35, tone = 0.52 + 0.30 * x(50), warm = x(51) - 0.5, hair = col(P.hair ?? (old ? pick(GREY) : P.age > 0.55 && r() < 0.35 ? GREY[0] : dark ? HAIR[6] : pick(HAIR)));
  const mix = P.mix ?? 1, ton = P.shade === 2 ? 4 + Math.floor(x(54) * 3) : Math.floor(x(54) * TONES.length), other = !P.skin && (P.shade != null ? P.shade > 0 : x(53) < MIX * mix); // `r()` wyżej losuje jak dawniej, a karnację ustalają osobne losy
  if (!P.skin) { skin = col(other ? TONES[ton] : SKIN[Math.floor(x(55) * 5)]); if (!P.hair && !old && hair !== col(GREY[0])) { if (other) hair = col(one([HAIR[0], HAIR[1], HAIR[6]], 56)); else if (dark) hair = col(one(HAIR, 56)); } }
  const own = !!P.skin; if (other) tone = 0.85 + 0.15 * x(50); P.shade = P.skin ? null : !other ? 0 : ton >= 4 ? 2 : 1; /* 0 jasna, 1 śniada lub brązowa, 2 czarnoskóra; można podać w opcjach */ P.guest ??= x(57) < (P.shade === 2 ? 0.65 : GUEST * mix); // guest: przyjezdny, np. turysta, student albo pracownik z zagranicy; tylko po tym polu dobiera się język rozmowy
  // Fryzura.
  let paint = 1, h = W ? (old ? (r() < 0.6 ? 'curly' : 'bob') : kid ? 'tail' : pick(['long', 'long', 'long', 'tail', 'tail', 'bob', 'bun', 'bun', 'curly'])) : r() < (P.age > 0.5 ? 0.22 : 0.05) ? 'bald' : r() < 0.16 ? 'buzz' : r() < 0.14 ? 'curly' : r() < 0.05 ? 'bun' : 'short'; h = P.style ?? (kid && !W ? 'short' : h);
  if (h === 'bald') paint = 0; else if (h === 'short') { if (P.age > 0.5 && r() < 0.4) paint = 0.6; slots.add(!kid && P.style !== 'short' ? [S.short, S.side, S.crop][Math.floor(x(20) * (old ? 2 : 3))] : S.short); } else if (h === 'curly') slots.add(S.curly); else if (h !== 'buzz') { slots.add(S.crown); slots.add(S[h]); if (x(1) < (kid ? 0.5 : old ? 0.2 : 0.3)) slots.add(S.fringe); }
  // Ubranie.
  const fit = P.fit ?? (kid ? pick(W ? ['dress', 'shorts', 'tankskirt', 'skirt', 'jeans'] : ['shorts', 'shorts', 'jeans']) : W ? (old ? pick(['dress', 'blouse', 'skirt', 'blouse']) : pick(['dress', 'dress', 'dress', 'jeans', 'jeans', 'tankjeans', 'tankshorts', 'shorts', 'skirt', 'skirt', 'tankskirt', 'blouse', 'linen', 'camp', 'blazer'])) : old ? pick(['shirt', 'camp', 'polo', 'shirtshorts', 'jeans']) : pick(['jeans', 'jeans', 'jeans', 'shorts', 'shorts', 'shorts', 'shirt', 'shirt', 'suit', 'polo', 'shirtshorts', 'polo', 'camp', 'camp', 'linen']));
  let top = col(P.top ?? (W ? pick([...TOPS, ...SOFT]) : pick(TOPS))), bottom = col(pick(CHINO)), pat = 0, denim = 0, second = col(pick(['#f0ede4', '#2a2f3a', '#b04a3c', '#d6b45a', '#7d97ae'])), jacket = top;
  const sleeves = () => { slots.add(S.tee); slots.add(S.arms); }, bare = () => { slots.add(S.tank); slots.add(S.bust); slots.add(S.arms); }, jeans = () => { slots.add(S.trousers); bottom = col(pick(JEANS)); denim = 1; }, knees = () => { slots.add(S.shorts); slots.add(S.legs); bottom = col(pick(SHORT)); if (r() < 0.35) { bottom = col(pick(JEANS)); denim = 1; } };
  const shirt = () => { slots.add(S.shirt); slots.add(S.collar); slots.add(S.open); if (x(2) < 0.68) { P.rolled = true; slots.add(S.arms); } if (!P.top) top = col(pick(SHIRTS)); second = top; pat = 5; if (r() < 0.3) { pat = 2; second = col(pick(['#f0ede4', '#2a2f3a', '#a5534a', '#5f7a94'])); } };
  if (fit === 'polo') { sleeves(); slots.add(S.collar); slots.add(S.open); second = top; pat = 6; x(3) < 0.5 ? knees() : jeans(); }
  else if (fit === 'camp') { shirt(); slots.delete(S.shirt); P.rolled = false; sleeves(); if (x(4) < 0.4) { pat = 4; second = col(one(['#f0ede4', '#2a4a42', '#d9b45c', '#23344f'], 5)); } x(3) < 0.6 ? knees() : (slots.add(S.trousers), (bottom = col(one([...CHINO, ...JEANS], 6)))); } // koszula z krótkim rękawem
  else if (fit === 'linen') { x(3) < 0.5 ? sleeves() : W ? bare() : shirt(); slots.add(S.trousers); bottom = col(one(['#e4dccb', '#cdbfa4', '#8d9a86', '#3b4350', '#b98a6a', '#f0ebe0'], 6)); }
  else if (fit === 'jeans') { sleeves(); jeans(); } else if (fit === 'shorts') { sleeves(); knees(); } else if (fit === 'tankjeans') { bare(); jeans(); } else if (fit === 'tankshorts') { bare(); knees(); }
  else if (fit === 'dress') { bare(); slots.add(S.dress); slots.add(S.legs); if (!P.top) top = col(pick(SOFT)); bottom = top; if (r() < 0.55) pat = r() < 0.75 ? 4 : 1; }
  else if (fit === 'skirt' || fit === 'tankskirt') { fit === 'skirt' ? sleeves() : bare(); slots.add(S.skirt); slots.add(S.legs); bottom = col(pick([...SOFT, ...JEANS])); }
  else if (fit === 'blouse') { shirt(); slots.add(S.trousers); bottom = col(pick([...CHINO, ...JEANS])); } else if (fit === 'shirt') { shirt(); slots.add(S.trousers); bottom = col(pick(r() < 0.5 ? CHINO : JEANS)); }
  else if (fit === 'shirtshorts') { shirt(); pat = r() < 0.5 ? 2 : 5; knees(); } else { slots.add(S.jacket); slots.add(S.collar); slots.add(S.trousers); jacket = col(pick(W ? [...SUITS, ...CHINO] : SUITS)); bottom = W && r() < 0.5 ? col(pick(JEANS)) : jacket; second = col(pick(SHIRTS.slice(0, 5))); }
  if (!pat && (slots.has(S.tee) || (slots.has(S.tank) && !slots.has(S.dress)))) { const t = r(); pat = t < 0.13 ? 1 : t < 0.42 ? 3 : 0; if (pat === 3) second = col(top[0] + top[1] + top[2] > 1 ? '#23262b' : '#efece4'); }
  if (slots.has(S.tee) && !slots.has(S.collar) && x(7) < (W ? 0.42 : 0.12)) slots.add(S.vee);
  // Los osobny od `r()`, więc osoba zachowuje wiek, karnację i fryzurę: żywsze barwy, wzory, bluzy, krój.
  const suit = slots.has(S.jacket), plain = pat === 0 && !P.top, pale = (c) => c[0] + c[1] + c[2] > 1; if (plain && !suit && x(30) < 0.24) { top = col(one(BRIGHT, 31)); if (slots.has(S.dress)) bottom = top; }
  if (plain && slots.has(S.tee) && !slots.has(S.collar)) { const u = x(32); if (u < 0.1) { pat = 7; second = col(one(['#efece4', '#23262b', '#a8433a', '#2b3240'], 33)); } else if (u < 0.22) { pat = 10; second = col(pale(top) ? one(['#23262b', '#a8433a', '#2b3240', '#66775a'], 33) : '#dcd6c8'); } }
  if (plain && W && (slots.has(S.dress) || slots.has(S.tank))) { const u = x(34); if (u < 0.16) { pat = 8; second = col(pale(top) ? one(['#23262b', '#a8433a', '#2b3240'], 35) : '#f0ede4'); } else if (u < 0.32) { pat = 11; second = col(one(['#5b7d5a', '#c96f5d', '#d9b45c', '#30486b', '#e9dfca'], 35)); } }
  if (!P.top && slots.has(S.shirt) && pat === 5 && x(36) < 0.28) { pat = 9; second = col(pale(top) ? one(['#5f7fa6', '#2b3240', '#a5534a', '#7a8f7c'], 37) : '#e6e2d8'); }
  if (plain && !kid && !old && !W && slots.has(S.tee) && !slots.has(S.collar) && x(38) < 0.07) { pat = 11; second = col(one(['#3c5a50', '#2b3240', '#c96f5d'], 39)); }
  if (!P.top && !old && ['jeans', 'shorts', 'tankjeans', 'tankshorts'].includes(fit) && x(40) < 0.11) { for (const k of [S.tee, S.tank, S.bust, S.vee, S.arms, S.collar, S.open]) slots.delete(k); slots.add(S.shirt); slots.add(S.hood); P.rolled = x(41) < 0.4; if (P.rolled) slots.add(S.arms); pat = 12; top = col(one(['#8d9096', '#23262b', '#2b3240', '#5c6349', '#c9bda6', '#7a2f2c', '#b9a6c9'], 42)); } // bluza z kapturem
  if (!P.top && slots.has(S.trousers) && !denim && !suit) { const u = x(43); if (u < 0.12) denim = 2; else if (u < 0.24 && !old && !['shirt', 'blouse', 'linen'].includes(fit)) { denim = 3; bottom = col(one(['#1d2027', '#2b3240', '#3c3f45'], 44)); } }
  // Dodatki.
  const formal = slots.has(S.jacket), busy = P.clip && P.clip !== 'walkBag'; let shoes = col(formal ? pick(['#1d1a19', '#3a261b', '#1d1a19']) : pick(SHOES));
  if (!old && r() < (W ? 0.05 : 0.17) && !formal && ['short', 'buzz', 'bald', 'tail', 'long'].includes(h)) { slots.add(S.cap); for (const k of [S.short, S.side, S.crop]) slots.delete(k); } else if (r() < (old ? 0.22 : W ? 0.1 : 0.03) && !formal && h !== 'curly' && h !== 'bun') { slots.add(S.hat); for (const k of [S.short, S.side, S.crop]) slots.delete(k); }
  const low = slots.has(S.skirt), up = slots.has(S.trousers) || slots.has(S.shorts); P.tuck = !slots.has(S.jacket) && !slots.has(S.dress) && !kid && (low || (up && x(21) < (fit === 'shirt' || fit === 'blouse' ? 0.55 : fit === 'polo' ? 0.4 : W ? 0.4 : 0.1))); // góra wpuszczona w pas
  const g = r(); if (g < 0.17) slots.add(S.sun); else if (g < (old ? 0.6 : 0.31)) slots.add(S.glasses); if (!old && !kid && r() < 0.1 && !slots.has(S.cap) && !slots.has(S.hat)) slots.add(S.phones);
  const carry = r(); if (carry < (formal ? 0.12 : 0.24) && h !== 'long') slots.add(S.backpack); else if (W ? carry < 0.52 : carry < 0.3) slots.add(S.tote); else if (carry < 0.72 && W) slots.add(S.cross);
  if (!kid && !old && !formal && !P.top && !slots.has(S.dress) && !slots.has(S.cross) && !slots.has(S.guitar) && x(45) < 0.12) slots.add(S.belt); if (!kid && x(8) < 0.38) slots.add(S.watch); const bareLeg = slots.has(S.legs), sandals = !formal && bareLeg && x(9) < (W ? 0.5 : 0.16) || (W && fit === 'linen' && x(9) < 0.6); if (sandals) shoes = col(one(['#8a5f42', '#3a2a20', '#c9a878', '#1f1d1c', '#d9d0be'], 10));
  for (const k of P.with ?? []) slots.add(S[k]); for (const k of P.without ?? []) slots.delete(S[k]);
  // Porządki: nakrycie głowy zastępuje włosy na czubku, a na plecach i ramieniu wisi jedna rzecz.
  if (slots.has(S.box)) { slots.delete(S.backpack); slots.delete(S.tote); slots.delete(S.cross); } if (slots.has(S.helmet)) { slots.add(S.cap); slots.delete(S.hat); }
  if (slots.has(S.cap) || slots.has(S.hat)) { for (const k of [S.short, S.side, S.crop, S.crown, S.curly, S.phones, S.fringe]) slots.delete(k); if (slots.has(S.bun)) { slots.delete(S.bun); slots.add(S.tail); } if (slots.has(S.cap)) slots.delete(S.hat); } if (slots.has(S.helmet)) slots.delete(S.cap);
  if (slots.has(S.backpack)) { slots.delete(S.tote); slots.delete(S.cross); } else if (slots.has(S.tote)) slots.delete(S.cross);
  if (slots.has(S.backpack) || slots.has(S.box)) slots.delete(S.hood);
  const luz = x(46), mid = (a, b, k) => a + (b - a) * x(k); // figura: barki, biodra, rękaw (z luzem), dół koszulki
  const figure = P.figure ?? (P.top ? [0, 0, 0, 0] : kid ? [-0.02, 0, 0.1, 0] : W ? [mid(-0.05, 0.05, 47), mid(-0.05, 0.13, 48) + Math.max(0, P.girth - 1) * 0.3, luz < 0.35 ? -0.45 : luz < 0.75 ? 0 : 0.35, P.tuck ? 0 : luz < 0.22 ? -0.75 : luz > 0.8 ? 0.35 : 0] : [mid(-0.05, 0.11, 47) - (old ? 0.03 : 0), mid(-0.04, 0.04, 48), luz < 0.55 ? 0 : luz < 0.8 ? 0.2 : 0.45, luz > 0.8 ? 0.35 : mid(-0.1, 0.12, 49)]);
  Object.assign(P, { slots, kid, old, fit });
  P.look = { figure, top, pat, bottom, denim, skin: own ? skin : [skin[0] * tone * (1 + 0.05 * warm), skin[1] * tone * (1 - 0.05 * warm) * 0.97, skin[2] * tone * (1 - 0.14 * warm) * 0.93], beard: W || kid ? 0 : r() < 0.28 ? 0.75 + r() * 0.25 : r() < 0.4 ? 0.28 : 0.06, hair, paint, bag: col(P.bag ?? pick(BAGS)), girth: P.girth, shoes, head: P.head, second, seed: r(), cap: col(P.cap ?? pick(CAPS)), age: P.age > 0.5 ? (P.age - 0.45) * 1.7 : 0, jacket, lips: W && !kid ? 0.2 + r() * 0.5 : 0,
    flags: (P.rolled ? 1 : 0) + (sandals ? 2 : 0) + (slots.has(S.vee) ? 16 : 0) + (slots.has(S.open) ? 32 : 0) + (P.tuck || (kid && slots.has(S.skirt)) ? 8 : 0) + (formal || x(15) < (W ? 0.4 : 0.16) ? 4 : 0), belly: kid ? 0 : P.belly ?? Math.max(0, x(16) * (0.35 + P.age) - 0.42) * (W ? 0.75 : 1.25), recede: W || kid || slots.has(S.curly) ? 0 : Math.max(0, x(11) * 1.3 - 0.3) * Math.min(1, Math.max(0.15, (P.age - 0.25) * 2.2)), volume: x(12),
    cut: fit === 'linen' ? (W ? 0.35 : 0.16) + x(13) * (W ? 0.3 : 0.16) : formal ? 0 : W ? one([-0.08, 0.04, 0.26, 0.5], 13) : one([-0.1, -0.03, 0.04, 0.15], 13), length: slots.has(S.dress) ? 0.82 + x(14) * 0.36 : 0.85 + x(14) ** 1.5 * 0.7 };
  return P;
}

const bitsOf = (slots) => { const o = [0, 0, 0, 0]; for (const s of slots) o[s >> 4] += 2 ** (s & 15); return o; };
export function writeLook(tex, row, { slots, look: L }) {
  const far = new Set(slots); if (far.delete(S.shirt)) far.add(L.flags & 1 ? S.tee : S.jacket); if (far.delete(S.tank)) far.add(S.tee); for (const k of [S.curly, S.side, S.crop]) if (far.delete(k)) far.add(S.short); if (far.delete(S.hat)) far.add(S.cap); for (const s of [S.bust, S.collar]) far.delete(s);
  const a = bitsOf(slots), b = bitsOf(far); tex.image.data.set([...L.top, L.pat, ...L.bottom, L.denim, ...L.skin, L.beard, ...L.hair, L.paint, ...L.bag, L.girth, ...L.shoes, L.head, ...L.second, L.seed, ...L.cap, L.age, a[0], a[1], b[0], b[1], ...L.jacket, L.lips, a[2], b[2], L.flags, L.recede, L.cut, L.length, L.belly ?? 0, L.volume, ...L.figure, a[3], b[3], 0, 0], row * LOOK_W * 4); tex.needsUpdate = true;
}
