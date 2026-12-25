// Wspólna szafa: z części (public/postacie/szafa.dat) składa zestawy ubrań na głowy z postacie-spis.js i dobiera im barwy. Bez three.js.
// Zestaw = głowa + sylwetka + części; to gotowa lista trójkątów, więc osoba dalej jest jednym rysowaniem. Barwy i zarost są osobno dla każdej osoby (tekstura tStroj), dlatego ten sam zestaw może wyglądać różnie.
import { hash } from './roles.js';
import { MODELE } from './postacie-spis.js';
import { STROJE_SKATEROW } from './skaterzy-stroje.js';

export const KANAL = { skora: 0, gora: 1, dol: 2, buty: 3, dodatek: 4, wlosy: 5, wierzch: 7 };
// Zarost (liczony na skórze głowy w shaderze): 0 brak, 1 kilkudniowy, 2 wąs, 3 wąs i krótka broda, 4 gęsta broda, 5 wąs i bródka.
const lin = (h) => [1, 3, 5].map((i) => { const v = parseInt(h.slice(i, i + 2), 16) / 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; });
const CZERN = ['#1d1e21', '#232428', '#2a2b2f'], BIEL = ['#efece4', '#e6e2d8', '#f3f1ec'], SPOKOJNE = ['#cdbda1', '#8b8f7a', '#59626f', '#7b4a3c', '#b9b4aa', '#3d4a3f', '#98a7b5', '#c98f7c'], DZINS = ['#8ea3bb', '#5f7694', '#35445c', '#b9c4cf', '#26282d', '#77705f'], WLOSY = { tlenione: ['#efe3bd'], czarne: ['#17120f'], ciemne: ['#2a1f19', '#1d1714', '#3a2a20'], braz: ['#5c4333', '#4e3a2c', '#6b5242'], neon: ['#c98aa8', '#8fae6a', '#7a8fc0'], blond: ['#c9a26a', '#d8b67e', '#b98f5c'] };
// Typy (robocze/typy/SPIS.md): głowy, części i barwy; `barwy` = lista kompletów [góra, dół, buty, dodatek].
// Wpis w `czesci` to lista albo { c: lista, … } z polami, które w tym wariancie zastępują wspólne (głowy, barwy, włosy).
export const TYPY = {
  1: { w: false, wiek: [0.2, 0.55], glowy: ['m08', 'm06', 'm20'], czesci: [['tech_m2', 'spodenki_m', 'skarpety', 'buty_run', 'czapka_bieg', 'ok_sport']], barwy: [['#1c1d20', '#1b1c1f', '#c4655f', '#1a1b1e'], ['#39424e', '#1f2024', '#8f3440', '#2a3550'], ['#5d6b58', '#26282c', '#d98a78', '#26282c']], zarost: [0, 1, 3] },
  3: { w: false, wiek: [0.3, 0.65], glowy: ['m20', 'm01', 'm03'], czesci: [['tee_m', 'jeans_m1', 'buty_run', 'beanie', 'ok_kwadrat', 'lancuszek']], barwy: [['#efece4', '#2b2d33', '#6e6a63', '#1f2c44'], ['#e9e3d4', '#6f665a', '#3a3b3f', '#26344f'], ['#26272b', '#8ea3bb', '#c9c2b4', '#4a5243']], zarost: [4], siwe: 0.35, wlosy: 'braz', tatuaz: 1 },
  6: { w: false, wiek: [0.24, 0.55], glowy: ['m02', 'm20', 'm09'], czesci: [['crew_m2', 'jeans_m1', 'buty_run', 'czapka'], ['tee_m', 'jeans_m1', 'buty_run', 'czapka']], barwy: [['#cbb899', '#33353b', '#e2ddd0', '#1b1c1f'], ['#8f9a86', '#c2b295', '#5a4a3e', '#2a3550'], ['#a9adb3', '#5f7694', '#26272b', '#6b2f2a']], zarost: [3, 3, 1] },
  2: { w: true, wiek: [0.2, 0.62], glowy: ['k09', 'k08', 'ks2'], wlosy: 'braz', czesci: [['crop_k', 'leginsy_k2', 'skarpety', 'buty_run', 'wl_kok'], ['crew_k2', 'leginsy_k2', 'skarpety', 'buty_run', 'wl_kok'], ['tank_k', 'leginsy_k2', 'skarpety', 'buty_run']], barwy: [['#4a3429', '#4a3429', '#efece4', '#4a3429'], ['#e6ddcf', '#4a3429', '#efece4', '#26272b'], ['#8f9a86', '#33402f', '#efece4', '#26272b'], ['#9c8a94', '#3a3540', '#e9e4d8', '#26272b']] },
  4: { w: false, wiek: [0.3, 0.75], glowy: ['mb6', 'm14', 'm07'], czesci: [['kurtka_m', 'jeans_m1', 'polbuty'], ['koszula_m2', 'jeans_m1', 'polbuty'], ['koszula_m2', 'jeans_m1', 'polbuty', 'czapka']], barwy: [['#6e4a30', '#3d5070', '#4a3429', '#6b2f2a'], ['#cdb892', '#2f3d55', '#5a4a3e', '#6b2f2a'], ['#5d5a48', '#6f665a', '#3a2a22', '#33402f']], zarost: [2], siwe: 0.4 },
  '5k': { w: true, wiek: [0.25, 0.65], glowy: ['k13', 'k14', 'k01'], wlosy: 'blond', czesci: [['off_shoulder_k', 'jeans_szer_k', 'polbuty', 'wl_dlugie', 'ok_kwadrat'], ['sweter_k', 'sp_midi', 'polbuty', 'ok_kwadrat']], barwy: [['#26272b', '#8ea3bb', '#6b4a35', '#c79a3a'], ['#b98a4a', '#5a4632', '#3a2a22', '#c79a3a'], ['#c9b58f', '#4a5540', '#8a6a48', '#6b2f2a']] },
  '5m': { w: false, wiek: [0.25, 0.65], glowy: ['m11', 'mb3', 'm16'], czesci: [['kurtka_m', 'jeans_szer_m', 'polbuty', 'ok_kwadrat', 'lancuszek'], ['sweter_m', 'spodnie_m', 'polbuty', 'ok_kwadrat']], barwy: [['#3a3029', '#8ea3bb', '#5a4a3e', '#c79a3a'], ['#8a5a3a', '#5a4a3e', '#3a2a22', '#c79a3a'], ['#5d6b58', '#cfc3aa', '#8a6a48', '#6b2f2a']], zarost: [0, 1, 3] },
  '7k': { w: true, wiek: [0.3, 0.6], glowy: ['kb4', 'k17', 'k05'], czesci: [['koszula_k2', 'szwedy_k', 'balerinki', 'torebka', 'ok_waskie'], ['koszula_k2', 'sp_midi', 'balerinki', 'torebka']], barwy: [['#f1ede4', '#cdb892', '#b08a5e', '#cdb892'], ['#e9e3d6', '#e6dfd0', '#6b4a35', '#cdb892'], ['#dfe4e6', '#c2b295', '#6b4a35', '#cdb892']] },
  '7m': { w: false, wiek: [0.3, 0.6], glowy: ['mb3', 'm07', 'mb6'], czesci: [['koszula_m2', 'spodnie_m', 'polbuty', 'ok_waskie'], ['polo_m', 'spodnie_m', 'polbuty', 'ok_waskie']], barwy: [['#f1ede4', '#cdb892', '#6b4a35', '#cdb892'], ['#e6ecef', '#c2b295', '#8a6a48', '#cdb892'], ['#d9d2c0', '#e6dfd0', '#5a4a3e', '#cdb892']], zarost: [0, 1] },
  9: { w: false, wiek: [0.25, 0.6], glowy: ['m09', 'm06', 'ms4'], czesci: [['tank_m2', 'jeans_szer_m', 'buty_run', 'ok_czerw', 'lancuszek'], ['tank_m2', 'spodenki_m', 'skarpety', 'buty_run', 'ok_czerw', 'lancuszek']], barwy: [['#d9752e', '#26272b', '#26272b', '#26272b'], ['#efece4', '#5f7694', '#e2ddd0', '#26272b'], ['#2b2d33', '#77705f', '#c9c2b4', '#26272b']], zarost: [5] },
  10: { w: true, wiek: [0.2, 0.42], glowy: ['kp1', 'k12', 'k08'], wlosy: 'neon', czesci: [['top_k', 'jeans_szer_k', 'buty_run', 'wl_loki', 'ok_sport', 'kola', 'lancuszek'], ['crop_k', 'sp_jeans', 'skarpety', 'buty_run', 'wl_loki', 'ok_sport', 'kola']], barwy: [['#1c1d20', '#33353b', '#26272b', '#a02c3a'], ['#c9d05a', '#26272b', '#efece4', '#a02c3a'], ['#b89ad8', '#8ea3bb', '#efece4', '#a02c3a']] },
  // 11: zwykli przechodnie w dzisiejszych ubraniach; bez mocnych rekwizytów, więc może ich być dużo.
  '11k': { w: true, wiek: [0.2, 0.7], glowy: ['k01', 'k12', 'k05'], czesci: [['tee_k2', 'jeans_szer_k', 'buty_run'], ['koszula_k2', 'jeans_k2', 'buty_run'], ['crew_k2', 'jeans_szer_k', 'buty_run'], ['crew_k2', 'sp_midi', 'buty_run'], ['tank_k', 'sp_a', 'balerinki'], { c: ['suk_a', 'balerinki', 'wl_bob'], glowy: ['k13', 'k17'], wlosy: 'ciemne' }, { c: ['suk_c', 'balerinki', 'wl_dlugie'], glowy: ['k08', 'kb4'], wlosy: 'braz' }, { c: ['sweter_k', 'szwedy_k', 'buty_run', 'wl_bob'], glowy: ['k14', 'k17'], wlosy: 'braz' }], barwy: [['#efece4', '#8ea3bb', '#efece4', '#cdb892'], ['#a8b4a2', '#35445c', '#5a4a3e', '#6b4a35'], ['#7b8ea6', '#cfc3aa', '#e2ddd0', '#26272b'], ['#a4574a', '#26282d', '#26272b', '#26272b'], ['#33402f', '#b9c4cf', '#c9c2b4', '#4a3429'], ['#c9a9b4', '#77705f', '#6b4a35', '#cdb892']] },
  '11m': { w: false, wiek: [0.2, 0.7], glowy: ['m01', 'm16', 'm09'], czesci: [['tee_m', 'jeans_szer_m', 'buty_run'], ['kaptur_m', 'jeans_szer_m', 'buty_run'], ['koszula_m2', 'jeans_m1', 'buty_run'], ['polo_m', 'jeans_m1', 'buty_run'], { c: ['sweter_m', 'jeans_szer_m', 'buty_run'], glowy: ['m07', 'm11'] }, { c: ['kurtka_m', 'spodnie_m', 'polbuty'], glowy: ['mb6', 'mb3'] }, { c: ['crew_m2', 'jeans_szer_m', 'buty_run'], glowy: ['m06', 'm08'] }], barwy: [['#efece4', '#8ea3bb', '#efece4', '#26272b'], ['#4f5a49', '#cfc3aa', '#5a4a3e', '#26272b'], ['#2f3a4d', '#77705f', '#c9c2b4', '#6b2f2a'], ['#b9b4aa', '#26282d', '#26272b', '#33402f'], ['#7b4a3c', '#b9c4cf', '#8a6a48', '#26272b'], ['#8fa2b0', '#4a4f44', '#e2ddd0', '#26272b']], zarost: [0, 0, 1, 3] },
  8: { w: true, wiek: [0.2, 0.42], glowy: ['kp1', 'k01'], czesci: [['jersey_k2', 'jeans_k2', 'buty_run', 'bandana', 'ok_waskie', 'kola', 'torebka'], ['jersey_k2', 'szorty_dzins_k', 'skarpety', 'buty_run', 'bandana', 'ok_waskie', 'kola', 'torebka'], { c: ['top_k', 'jeans_szer_k', 'buty_run', 'wl_dlugie', 'ok_waskie', 'kola'], glowy: ['k01', 'k12'], barwy: [['#efece4', '#5f7694', '#26272b', '#26272b'], ['#26272b', '#b9c4cf', '#efece4', '#26272b'], ['#a4574a', '#e9e4d8', '#6b4a35', '#26272b']] }], barwy: [['#e79ab0', '#9fb1c4', '#efece4', '#6b4a35'], ['#a9c3dd', '#e9e4d8', '#e9e4d8', '#7a2f2c'], ['#d9c1e2', '#5f7694', '#26272b', '#26272b']], wlosy: 'blond' },
  '12s': STROJE_SKATEROW, // skaterzy: osoba na stałe po P.skater; klucz tekstowy, żeby był na końcu (liczbowe JS daje na początek), bo numery wcześniejszych zestawów są używane w scenach
};
// Wszystkie zestawy, w stałej kolejności. `ma(id)` = czy część jest w pliku.
export function zestawy(ma) {
  const L = []; for (const [typ, T] of Object.entries(TYPY)) for (const [w, c] of T.czesci.entries()) { const q = Array.isArray(c) ? T : { ...T, ...c }, cz = c.c ?? c; if (!cz.every(ma)) continue; /* zestaw bez którejś części czeka na następną wersję pliku */ for (const g of q.glowy) L.push({ typ: parseInt(typ), wariant: w, w: q.w, wiek: T.wiek, glowa: MODELE.findIndex((m) => m.id === g), czesci: cz, T: q }); } return L;
}
// Komplet barw numer `nr`; po wyczerpaniu kompletów góra, dół, buty i dodatek mieszają się.
export const komplet = (z, nr) => { const B = z.T.barwy; return B[0].map((_, i) => B[(nr + i * Math.floor(nr / B.length)) % B.length][i]); };
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
export const podobne = (a, b) => { const p = rgb(a), q = rgb(b); return Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]) < 48; }; // ciemna zieleń i granat z daleka też wyglądają tak samo
export const OBOK = 15, GRUPA = 3; // m: w grupie (para albo osoby do 3 m) inna góra i inny kolor góry, a do 15 m inny zestaw i nie ta sama góra w podobnym kolorze
// Kara za powtórkę wobec sąsiadów { z: zestaw, nr, d: odległość w m }.
export function powtorka(z, nr, obok) {
  let k = 0; const c = komplet(z, nr)[0]; for (const o of obok) { if (o.d > OBOK) continue; const g = o.z.czesci[0] === z.czesci[0], b = podobne(komplet(o.z, o.nr)[0], c); k += o.d <= GRUPA ? (g ? 1000 : 0) + (b ? 1000 : 0) : (o.z === z ? 100 : 0) + (g && b ? 100 : 0) + (b ? 4 : 0) + (g ? 2 : 0); } return k;
}
// Zestaw dla osoby: ta sama płeć, wiek i karnacja, najpierw bez powtórki obok, potem najrzadziej używany. Zwraca [numer zestawu, numer barw] albo null.
export function dobierz(zest, uzyte, P, typ, wariant, obok = []) {
  let low = Infinity, l = []; zest.forEach((z, i) => {
    if ((typ && z.typ !== typ) || (wariant !== undefined && z.wariant !== wariant) || (P.shade !== undefined && MODELE[z.glowa].shade !== P.shade) || z.w !== !!P.woman || P.age < z.wiek[0] || P.age > z.wiek[1]) return;
    for (let j = 0; j < z.T.barwy.length; j++) { const nr = uzyte[i] + j, p = powtorka(z, nr, obok), k = (p >= 100 ? p * 1e6 : p) + uzyte[i] * 20 + j * 0.01; if (k < low - 1e-6) { low = k; l = []; } if (Math.abs(k - low) < 1e-6) l.push([i, nr]); }
  });
  if (low >= 1e8 && typ !== 11 && wariant === undefined) { const w = dobierz(zest, uzyte, P, 11, undefined, obok); if (w) return w; } // typ nie ma innej góry niż sąsiad: strój zwykły
  return l.length ? l[Math.floor(hash(P.seed, 62) * l.length)] : null;
}
// Wiersz tekstury tStroj (8 punktów RGBA): 0 skóra + tatuaż, 1 góra, 2 dół, 3 buty, 4 dodatek, 5 włosy i zarost + rodzaj zarostu, 6 siwizna, 7 wierzch.
export function wiersz(z, P, nr, skora) {
  const o = new Float32Array(32), b = komplet(z, nr), h = (k) => hash(P.seed ?? 0.5, 200 + k), put = (k, c, a = 0) => { o.set(c, k * 4); o[k * 4 + 3] = a; }, drg = (c, k) => c.map((v, i) => Math.min(1, v * (1 + (h(k + i * 0) - 0.5) * 0.16)));
  const zr = z.T.zarost ? z.T.zarost[Math.floor(h(1) * z.T.zarost.length)] : 0, wl = WLOSY[z.T.wlosy ?? 'ciemne'], kol = lin(wl[Math.floor(h(2) * wl.length)]);
  put(0, skora, z.T.tatuaz ?? 0); b.forEach((c, i) => put(i + 1, drg(lin(c), 10 + i))); put(5, kol, zr); put(6, [z.T.siwe ?? (P.age > 0.6 ? 0.6 : 0), z.T.farbowane?.includes(MODELE[z.glowa].id) ? 1 : 0 /* włosy modelu dostają nowy kolor */, 0]); put(7, drg(lin(SPOKOJNE[Math.floor(h(3) * SPOKOJNE.length)]), 14)); return o;
}
// Trójkąt sylwetki schowany pod ubraniem? Miejsca: 0 dłoń, 1 ręka, 2 tułów, 3 noga, 4 stopa.
export function schowany(gdzie, kryje, P, a, b, c) {
  if (!gdzie) return false; const y0 = Math.min(P(a, 1), P(b, 1), P(c, 1)), y1 = Math.max(P(a, 1), P(b, 1), P(c, 1)), x = Math.max(P(a, 0), P(b, 0), P(c, 0));
  for (const K of kryje) { if (gdzie === 4 && K.stopa) return true; const r = gdzie === 1 ? K.reka : gdzie === 2 ? K.tulow : gdzie === 3 ? K.noga : null; if (r && y0 >= r[0] && y1 <= r[1] - (r[2] ? r[2] * x : 0)) return true; } return false;
}
export { CZERN, BIEL, SPOKOJNE, DZINS };
