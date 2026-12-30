// Uniform boya z szatni (przed dwunastym piętrem), prośby gości i wyjście głównymi drzwiami w tłumie dziennikarzy. Zasady: pietro.js i prasa.js, tutaj sceny.
import { clamp } from '../scena.js';
import { Skradanie } from './skradanie.js';
import { Prasa } from './prasa.js';
import { Mundur, PRASA } from './sprzet.js';
import * as K from './kwestie.js';
const { PI, atan2, sin, cos, exp, hypot, min } = Math, los = (l) => l[Math.floor(Math.random() * l.length)];

// Hol po wspinaczce: schodami od razu na górę albo najpierw po uniform. Zwraca 'dalej' albo 'przerwa'.
export function* poUniform(M) {
  const h = M.hotel; let p = [-0.6, -0.9, 0.2]; yield* M.mrok(1);
  for (;;) {
    M.chowaj(); M.doHotelu('hol', ...p); M.daj('R', 'hol', 3.5, 0, -7.35, PI / 2, 'phone'); M.wlasny = () => h.oko(); yield; yield* M.mrok(0);
    if (!M.razy('uniform')) { M.proba('uniform'); yield* M.telefon(K.UNIFORM_START); }
    const w = yield* M.chodz(() => [{ id: 'S', x: -6.9, z: -4.9, r: 1.7, tekst: 'schodami na dwunaste piętro' }, { id: 'M', x: -6.9, z: -8.6, r: 1.7, tekst: 'na zaplecze, po uniform boya' }, { id: 'X', x: 0, z: 0.2, r: 1.1, tekst: 'wyjdź z hotelu' }], { wypchnij: h.wypchnij('hol'), co: (dt) => { M.tyka(dt); M.ekran.stan('Idź na dwunaste piętro. Uniform boya wisi w szatni.', 'on'); return null; } }); M.ekran.stan(null);
    if (w === 'X') return 'przerwa'; if (w === 'S') { M.zapisz({ uniform: false }); return 'dalej'; }
    yield* M.mrok(1); M.chowaj(); M.doHotelu('zaplecze', 0, -1.4, 0); h.kluczG.visible = false; h.kogut.visible = false; h.drzwiM.rotation.y = 0; h.uniform.visible = true; M.wlasny = () => h.oko(); yield; yield* M.mrok(0); M.wtrac('O', K.PUSTO);
    const r = yield* M.chodz(() => [{ id: 'U', x: -10.9, z: -6.5, r: 1.9, tekst: 'załóż uniform boya' }, { id: 'X', x: 0, z: -0.3, r: 1.0, tekst: 'wróć do holu' }], { wypchnij: (x, z) => Skradanie.wypchnij(x, z, 0.26, true), co: (dt) => { M.tyka(dt); M.ekran.stan('Szatnia personelu jest po lewej, za rogiem', 'on'); return null; } }); M.ekran.stan(null);
    if (r === 'U') { yield* M.mrok(1, 0.2); h.uniform.visible = false; M.stuk(900, 0.3, 0.2, 1); M.stuk(600, 0.3, 0.2, 1, 0.3); yield* M.czekaj(0.8); yield* M.telefon(K.UNIFORM_MA); M.zapisz({ uniform: true }); return 'dalej'; }
    yield* M.mrok(1); p = [-5.6, -8.4, -PI / 2 - 0.3];
  }
}

// Gość wychyla się z drzwi i czegoś chce. Zwraca { sk: ile sekund mniej ma BTN, halas: czy będzie wołał }.
export function* prosba(M, d, l, SZ) {
  const h = M.hotel, k = l[0].kto; M.stuk(300, 0.15, 0.3, 1.5); yield* M.mrok(1, 0.12); M.daj(k, 'pietro', d.s * (SZ - 0.2), 0, d.z, d.s > 0 ? PI : 0, 'listen'); h.x = clamp(h.x, -0.55, 0.55) - d.s * 0.2; M.staje(); M.rozmawiaZ(k); yield; yield* M.mrok(0, 0.12); const w = yield* M.rozmowa(l); yield* M.mrok(1, 0.12); M.chowaj(k); M.staje(); M.ekran.tryb('gra'); M.klasa('nisko'); yield; yield* M.mrok(0, 0.12);
  return { niesie: { sk: 7, zl: 5 }, zaraz: { sk: 0, halas: true }, recepcja: { sk: 3 } }[w] ?? { sk: 0 };
}

const NAPISY = { schody: 'do schodów', windy: 'do wind', recepcja: 'do recepcji', drzwi: 'do wyjścia' };
// Hol pełen dziennikarzy. Zwraca 'dalej' albo 'przerwa'.
export function* glownymiDrzwiami(M) {
  const h = M.hotel, pcha = h.wypchnij('hol'); yield* M.mrok(1); for (const k of PRASA) yield* M.poczekajNa(k);
  for (;;) {
    const n = M.razy('prasa'), S = new Prasa({ widok: M.zapis.uniform ? 0.8 : 1, zenon: (M.zapis.lubi ?? 0) < 2, latwiej: min(3, n) + (M.policja.przewaga > 1 ? 1 : 0) }); if (import.meta.env?.DEV) M.PS = S; M.chowaj(); M.doHotelu('hol', -5.95, -5.35, -PI / 2); const b = M.daj('B', 'hol', -6.3, 0, -5.0, 0, 'idle'), os = Object.fromEntries(S.S.map((s) => [s.id, M.daj(s.id, 'hol', s.x, 0, s.z, s.kat, 'idle')])), J = [...PRASA].map((k, i) => M.daj(k, 'hol', S.J[i].x, 0, S.J[i].z, 0, 'phone')); M.daj('R', 'hol', 3.5, 0, -7.35, PI / 2, 'phone'); M.czapkaB ??= new Mundur(b, b.grupa, { kolor: '#7d1f2b', pas: '#d8b24a', tekst: 'PRASA' }); M.czapkaB.widac(true); b.mundur = M.czapkaB; if (!S.S.some((s) => s.id === 'Z')) M.daj('Z', 'hol', -1.9, 0, -3.9, PI, 'idle').nastroj = 'smiech';
    M.wlasny = () => h.oko(); M.ekran.tryb('gra'); M.klasa('nisko'); yield; yield* M.mrok(0, 0.5); if (!n) { yield* M.telefon(K.PRASA_START); if (!S.S.some((s) => s.id === 'Z')) M.wtrac('Z', K.ZENON_MRUGA); }
    S.nauka = n ? 0 : 1; let opc = null, slad = [], krok = 0, gada = 2; const pad = () => M.urzadzenie === 'pad'; M.chodzi = true; M.g.controls.lock?.();
    for (; !S.koniec; ) {
      const dt = min(0.05, yield); h.rozejrzyj(M.we, dt); const d = h.idz(M.we, dt, pcha); if ((krok += d) > 0.78) { krok = 0; M.stuk(520, 0.05, 0.12, 1); } M.tyka(dt); gada -= dt;
      if (S.nauka === 1 && S.schowany(h.x, h.z) && !S.naSchodach(h.x, h.z)) { S.nauka = 2; opc = null; M.nuta(880, 0.25, 0.14); M.drga(0.3, 100); }
      const o = S.nauka === 1 ? [] : S.opcje; if (!opc || o.join() !== opc.join()) { opc = o; M.ekran.odpowiedzi(!o.length ? null : o.map((m, i) => [M.klawO(i), `„${K.PLOTKI[m][(S.uzyte[m] ?? 0) % 2]}” (${NAPISY[m]})`]), 999); } if (o.length) M.ekran.odpKlawisze([0, 1, 2].map((i) => M.klawO(i)));
      const w = M.we.odp || M.we.nr || M.ekran.odpKlik; M.ekran.odpKlik = 0; if (w >= 1 && w <= o.length) { const m = o[w - 1], t = K.PLOTKI[m][(S.uzyte[m] ?? 0) % 2], r = S.plotka(m); if (r) { S.nauka = 0; M.wtrac('O', t); gada = 2.2; if (r === 'niewierza') M.kolejkuj([{ kto: 'A', tekst: K.NIE_WIERZA }], 1.8); else M.drga(0.3, 120); } }
      for (const z of S.krok(dt, { x: h.x, z: h.z }, pcha)) { if (z.co === 'nudza') M.wtrac(los('AEFK'), los(K.NUDZA)); else if (z.co === 'hej') { M.wtrac(S.S.find((s) => s.widzi)?.id ?? 'W', K.HEJ_PRASA); M.drga(0.6, 200); } else if (z.co === 'pilnuje') M.wtrac('B', K.PILNUJE); else if (z.co === 'doszli' && gada < 0) { M.wtrac(los('AEFK'), los(K.PYTAJA)); gada = 3; } }
      const [ox, , oz] = h.swiat('hol', 0, 0, 0), kladz = (p, s, kat, spoczynek) => { const v = hypot(s.x - s.bx, s.z - s.bz); p.x = ox + s.x; p.z = oz + s.z; p.ang += atan2(sin(kat - p.ang), cos(kat - p.ang)) * (1 - exp(-dt * 8)); if (v / dt > 0.25) M.idzie(p, v); else p.robi(spoczynek, 0.3); };
      S.S.forEach((s) => { kladz(os[s.id], s, s.kat, s.id === 'D' ? 'crossed' : 'idle'); os[s.id].wzrok = s.widzi && S.podejrz > 0.15 ? M.oczyH() : null; }); S.J.forEach((j, i) => { const v = hypot(j.x - j.bx, j.z - j.bz) / dt; kladz(J[i], j, v > 0.25 ? atan2(j.z - j.bz, j.x - j.bx) : atan2(S.c[1] - j.z, S.c[0] - j.x) + (i % 2 ? PI * 0.8 : 0), i % 2 ? 'phone' : 'talk'); });
      // BTN trzyma się pół kroku za Oskarem: idzie po jego śladzie.
      slad.push([h.x, h.z]); if (slad.length > 400) slad.shift(); let c = slad[0], s = 0; for (let i = slad.length - 1; i > 0; i--) { s += hypot(slad[i][0] - slad[i - 1][0], slad[i][1] - slad[i - 1][1]); if (s > 0.85) { c = slad[i - 1]; break; } } const B0 = (M.bB ??= { x: -6.3, z: -5.0 }); if (slad.length === 1) Object.assign(B0, { x: -6.3, z: -5.0 }); B0.bx = B0.x; B0.bz = B0.z; if (s > 0.85) { const q = hypot(c[0] - B0.x, c[1] - B0.z) || 1, e = min(q, 2.6 * dt); B0.x += ((c[0] - B0.x) / q) * e; B0.z += ((c[1] - B0.z) / q) * e; } kladz(b, B0, hypot(B0.x - B0.bx, B0.z - B0.bz) / dt > 0.25 ? atan2(B0.z - B0.bz, B0.x - B0.bx) : atan2(h.z - B0.z, h.x - B0.x), 'idle');
      const wrap = (a) => atan2(sin(a), cos(a)); M.em.czujnosc(S.S.filter((q) => q.widzi).map((q) => ({ kat: wrap(atan2(-(q.x - h.x), -(q.z - h.z)) - h.yaw), p: S.podejrz, widzi: q.widzi }))); const p = S.podejrz; M.em.oko(S.nauka === 1 ? 'Podejdź do dziennikarzy i stań między nimi' : S.nauka ? 'Teraz krzyknij plotkę. Wszyscy tam pobiegną, a Wrona za nimi' : S.naSchodach(h.x, h.z) ? 'Na schodach nikt Was nie widzi' : S.kryty ? 'Jesteście schowani w tłumie' : p > 0.55 ? 'Wejdź między dziennikarzy!' : S.znudzeni ? 'Dziennikarze się rozchodzą. Rzuć nową plotkę!' : p > 0.12 ? 'Ktoś na Was patrzy' : null, S.nauka ? '' : S.kryty ? '' : p > 0.55 ? 'zle' : 'uwaga'); M.ekran.stan('Wyjdźcie schowani w grupie', 'on'); M.ekran.klawisze([[pad() ? 'lewa gałka' : 'WASD', 'idź'], [[0, 1, 2].map((i) => M.klawO(i)).join(' '), 'krzyknij plotkę']]);
    }
    M.chodzi = false; document.exitPointerLock?.(); M.ekran.odpowiedzi(null); M.ekran.klawisze(null); M.ekran.stan(null); M.em.oko(null); M.em.czujnosc(null); M.cicho(); if (S.koniec === 'wyszli') { M.brawa(); yield* M.mrok(1, 0.5); M.czapkaB.widac(false); return 'dalej'; }
    const kto = S.S.find((s) => s.widzi)?.id ?? 'W'; M.staje(); M.rozmawiaZ(kto); M.proba('prasa'); M.zapisz({ zlapany: (M.zapis.zlapany ?? 0) + 1 }); yield* M.rozmowa(K.ZLAPANI_PRASA.map((q) => (q.kto === 'W' ? { ...q, kto } : q))); const r = yield* M.wybor(['Jeszcze raz', 'Przerwa'], 1); M.czapkaB.widac(false); if (r === 1) return 'przerwa'; yield* M.mrok(1);
  }
}
