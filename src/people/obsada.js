// Obsada miasta: kto z 296 osób (obsada-spis.js) gra którego przechodnia, pasażera, siedzącego albo osobę ze scenki. Bez three.js; siatki rysuje miasto.js.
// Postać z `person()` (wardrobe.js) zostaje opisem roli: ziarno, wiek, płeć, język i rzeczy w dłoniach. Wygląd zawsze bierze się z obsady, po numerze w `P.osoba`.
import { OSOBY } from './obsada-spis.js';
import { GRACZ_WPIS } from './gracz-spis.js';
import { SLOT as S } from './rzeczy-siatka.js';
import { hash } from './roles.js';

export { OSOBY, GRACZ_WPIS };
export const NUMER = new Map(OSOBY.map((o, i) => [o.id, i]));
// Rzeczy trzymane i toczone: rysuje je dawna siatka (human.js), reszta postaci pochodzi z obsady.
export const RZECZY = [S.phone, S.cup, S.ice, S.sack, S.trolley, S.glass, S.can, S.butelka, S.paczek, S.vegL, S.vegR, S.mat, S.ballbag, S.latte, S.keys, S.lapclosed, S.book, S.laptop, S.cane, S.wrap, S.guitar, S.box];
const DODATKI = { hat: 'kapelusz', cap: 'czapka', sun: 'przeciwsloneczne', glasses: 'okulary', phones: 'sluchawki', backpack: 'plecak', tote: 'torba', cross: 'ukos', hood: 'kaptur' }; // slot z wardrobe.js → nazwa w `ma` obsady
// Osoby stałe: miejsce na patelni albo imię w scence → ID. Kto ma własne imię w paczce, gra pod nim.
export const STALI = { lessi: 'M166', mowca: 'G01', grazynka: 'H07', kwiaciarka: 'H08', grajek: 'G04', 'bulki': 'H02', Kinga: 'A02', Halina: 'H03', Ola: 'B04', Dziadek: 'G02', skater1: 'A12', skater2: 'C06', skater3: 'B03', skater5: 'A11', skater6: 'B04', skater7: 'B09', skater8: 'B11', Wei: 'I01', Mei: 'I02', Guo: 'I03', szachista: 'B08', kolega: 'A13', rysiek: 'M117', zbyszek: 'M134', waldek: 'M041', sylwek: 'M112', basia: 'M086', widz1: 'M103', widz2: 'M038', widz3: 'M142', gracjan: 'M109', lucja: 'A03', kelner: 'M045', magda: 'M162', piekarz: 'M039', piekarka: 'M105', klaps: 'M191', jagoda: 'M051', bruno: 'M182', liliana: 'M197', filmowiec: 'M057', dzwiekowiec: 'M189', oswietleniowiec: 'M048', charakteryzatorka: 'M165', radek: 'D16', leszek: 'M128', jolanta: 'M146', urzednik: 'M143', oliwier: 'M043', bruno2: 'B06', fabian: 'M108', domino: 'C02', dany: 'D07', majka: 'C09', bolo: 'B05', andrzej: 'C05', zosia: 'A09', kulka: 'D06', gustaw: 'C04', igla: 'B01', pola: 'A05', kluska: 'M011', fela: 'M018', gwozdz: 'M050', rysa: 'M061', mlody: 'M123', pestka: 'M067', hania: 'M163', korba: 'M070', tobiasz: 'M180', lena: 'A10', henryk: 'G07', mela: 'M148', nikodem: 'M091', iza: 'C08', tymon: 'C01', drut: 'M016', btn: 'M126', zenon: 'M194', bozena: 'M059', janusz: 'M172', wrona: 'M009', dariusz: 'M186', gosc: 'M099', spacerowiczka: 'M082', stefan: 'M089', mirek: 'M055', grzegorz: 'M094', pucybut: 'M077', prasa1: 'M161', prasa2: 'M020', prasa3: 'M052', prasa4: 'M200', prasa5: 'M124', prasa6: 'M084', prasa7: 'M069', 'turniej-kuba': 'M183', 'turniej-inga': 'M110', 'turniej-eryk': 'M168', 'turniej-leon': 'M129', 'turniej-eliza': 'M078', 'turniej-szymek': 'M151', 'turniej-toska': 'M100', 'turniej-kapi': 'M196', 'turniej-zyga': 'M104', 'turniej-smok': 'M158', 'turniej-nela': 'M111' };
export const Z_MISJI = ['szachista', 'kolega', 'rysiek', 'zbyszek', 'waldek', 'sylwek', 'basia', 'widz1', 'widz2', 'widz3', 'gracjan', 'lucja', 'kelner', 'magda', 'klaps', 'jagoda', 'bruno', 'liliana', 'filmowiec', 'dzwiekowiec', 'oswietleniowiec', 'charakteryzatorka', 'radek', 'lessi', 'leszek', 'jolanta', 'urzednik', 'oliwier', 'bruno2', 'fabian', 'domino', 'dany', 'majka', 'bolo', 'andrzej', 'zosia', 'kulka', 'gustaw', 'igla', 'pola', 'kluska', 'fela', 'gwozdz', 'rysa', 'mlody', 'pestka', 'hania', 'korba', 'tobiasz', 'lena', 'henryk', 'mela', 'nikodem', 'iza', 'tymon', 'drut', 'btn', 'zenon', 'bozena', 'janusz', 'wrona', 'dariusz', 'gosc', 'spacerowiczka', 'stefan', 'mirek', 'grzegorz', 'pucybut', 'prasa1', 'prasa2', 'prasa3', 'prasa4', 'prasa5', 'prasa6', 'prasa7', 'turniej-kuba', 'turniej-inga', 'turniej-eryk', 'turniej-leon', 'turniej-eliza', 'turniej-szymek', 'turniej-toska', 'turniej-kapi', 'turniej-zyga', 'turniej-smok', 'turniej-nela']; // osoby z misji: w tłumie nikt tak nie wygląda; nową dopisz tutaj
export const GRACZ = GRACZ_WPIS.id; // postać gracza, na desce i pieszo; nie ma jej w OSOBY, więc nikt w tłumie tak nie wygląda
// „Typy z miasta” (typy.js) → style i osoby, które do nich pasują.
const TYP = { 1: ['trening'], 2: ['trening'], 3: ['ulica', 'B09', 'C03'], 4: ['klasyka', 'C02'], 5: ['lato', 'weekend'], 6: ['weekend', 'miasto'], 7: ['klasyka', 'biuro'], 8: ['ulica', 'lato', 'B10'], 9: ['ulica', 'lato'], 10: ['ulica', 'warstwy'] };
const MLODY = 0.4, STARY = 0.72, SIEDZI = /sit|lotus|hug|lie|drive|^car|lap/i;
const przedzial = (w) => (w < MLODY ? 0 : w < STARY ? 1 : 2);

export class Obsada {
  constructor() { this.uzyte = new Uint16Array(OSOBY.length); this.stoja = []; this.jada = new Set(); for (const k of Z_MISJI) this.uzyte[NUMER.get(STALI[k])] = 5000; /* osoby z misji (src/misje) są jedne: w tłumie nikt tak nie wygląda */ } // jada: właściciele rowerów, którzy już jadą na swoim; drugi raz na rower nie wsiadają
  // Im mniej, tym lepiej pasuje. `clip` = ruch stałego miejsca, `rower` = osoba jedzie, `obok` = numery osób w pobliżu.
  koszt(i, P, { clip = '', rower = false, obok = null } = {}) {
    const o = OSOBY[i], dziecko = P.age < 0.2; if (o.w !== +!!P.woman) return Infinity; let k = this.uzyte[i] * 10 + hash(P.seed ?? 0.5, 300 + i) * 6;
    if (dziecko) k += (o.wiek > 0.3 ? 80 : 0) + (o.rola || o.id[0] !== 'M' ? 80 : 0); /* zmniejszony dorosły z zarostem albo w stroju z pracy nie wygląda na dziecko */ else { k += Math.abs(o.wiek - P.age) * 20; if (przedzial(o.wiek) !== przedzial(P.age)) k += (P.age > STARY) !== (o.wiek > STARY) ? 200 : 14; }
    k += Math.abs((o.karnacja ?? 0) - (P.shade ?? 0)) * 45; if ((o.dluga || o.id === 'A11') && SIEDZI.test(clip)) k += 60; /* A11 ma długą, luźną bluzę: na betonowej ławie wchodzi w siedzisko */ if (o.dluga && rower) k += 200;
    if (rower) k += (o.rower ? (this.jada.has(i) ? 1000 : -400) : o.kask ? -30 : 0) + (o.skala < 0.9 || o.skala > 1.08 ? 40 : 0) + (o.styl === 'biuro' || o.styl === 'klasyka' ? 25 : 0); else if (o.kask) k += 60; else if (o.rower) k += 60; // pieszo tylko wtedy, gdy nikt inny nie pasuje, bo ta sama osoba jeździ na rowerze
    if (P.typ) k += TYP[P.typ]?.some((t) => t === o.styl || t === o.id) ? -25 : 0; if (P.rola) k += o.rola === P.rola ? -80 : 0; else if (o.rola && o.rola !== 'rowerzysta') k += 8;
    for (const n of P.with ?? []) if (DODATKI[n]) k += o.ma?.includes(DODATKI[n]) ? -18 : 4; if (obok?.has(i)) k += 500; return k;
  }
  dobierz(P, co = {}) {
    if (P.kto && NUMER.has(STALI[P.kto])) { const i = NUMER.get(STALI[P.kto]); if (OSOBY[i].w === +!!P.woman) { this.uzyte[i]++; return i; } }
    let best = -1, low = Infinity; for (let i = 0; i < OSOBY.length; i++) { const k = this.koszt(i, P, co); if (k < low) { low = k; best = i; } } if (best >= 0) { this.uzyte[best]++; if (co.rower && OSOBY[best].rower) this.jada.add(best); } return best;
  }
  // Osoby w stałych miejscach zapisujemy z położeniem, żeby obok siebie nie stały dwie takie same.
  obok(x, z, r = 45) { const l = new Set(); for (const q of this.stoja) if (Math.abs(q[0] - x) < r && Math.hypot(q[0] - x, q[1] - z) < r) l.add(q[2]); return l; }
  // Wpisuje osobę do opisu `P`: numer, wzrost i to, co naprawdę na sobie ma, bo z `slots` korzystają rozmowy i wybór chodu.
  obsadz(P, a = null, co = {}) {
    if (P.osoba === undefined) {
      const s = a?.spot, q = s ? { clip: s.clip, obok: this.obok(s.x, s.z), ...co } : co; if (s?.id) P.kto ??= s.id; P.osoba = this.dobierz(P, q); if (s) this.stoja.push([s.x, s.z, P.osoba]);
    }
    if (!P.wObsadzie) {
      const o = OSOBY[P.osoba], slots = new Set(RZECZY.filter((k) => P.slots.has(k))); slots.add(S.base); for (const [n, ma] of Object.entries(DODATKI)) if (o.ma?.includes(ma)) slots.add(S[n]); if (o.dluga) slots.add(S.dress); if (o.styl === 'biuro') slots.add(S.jacket);
      P.slots = slots; P.wObsadzie = true; P.kid = P.age < 0.2; if (!P.kid) P.tall = Math.min(P.miara?.[1] ?? 2, Math.max(P.miara?.[0] ?? 0, o.skala)); /* miara: najniższy i najwyższy wzrost, jaki mieści się w danym miejscu */ }
    return P.osoba;
  }
  // Zamiana sobowtóra: przechodzień, którego nikt nie widzi, dostaje inny wygląd, gdy w pobliżu chodzi ktoś taki sam. Bagaż zostaje tego samego rodzaju, bo zależy od niego chód.
  zamien(P, obok) {
    const byl = P.osoba, bagaz = (i) => ['plecak', 'torba', 'ukos'].map((k) => +!!OSOBY[i].ma?.includes(k)).join(''), wzor = bagaz(byl); let best = -1, low = Infinity;
    for (let i = 0; i < OSOBY.length; i++) { if (i === byl || obok.has(i) || bagaz(i) !== wzor) continue; const k = this.koszt(i, P); if (k < low) { low = k; best = i; } } if (best < 0 || low > 180) return false;
    this.uzyte[byl]--; this.uzyte[best]++; P.osoba = best; P.wObsadzie = false; return true;
  }
}
