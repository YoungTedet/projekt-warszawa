// Część 1 misji „Człowiek-Ściana”: recepcja, zakradanie się przez zaplecze do maszynowni, szafa sterownicza, alarm i chowanie się przed Januszem. Zasady: skradanie.js i winda.js (bez three.js), wygląd: wnetrze/zaplecze.js i wnetrze/przewody.js, teksty: kwestie.js.
// `M` to misja (mariola.js); wszystko tutaj to generatory jej scenariusza.
import * as THREE from 'three';
import { B, nameOf } from '../../player/gamepad.js';
import { clamp, ease } from '../scena.js';
import { Szafa, KOL, RZ, obroc } from './winda.js';
import { Skradanie, Obchod, KRYJOWKI_Z, KRYJOWKI_M, PUNKTY, RADIO, T as CZULE, X, Z, SZAFA_X, dlugosc } from './skradanie.js';
import { SZAFA } from './hotel.js';
import * as K from './kwestie.js';
const { PI, sin, cos, hypot, min, max, abs, exp, atan2, floor } = Math, los = (l) => l[floor(Math.random() * l.length)], KTO_S = { K1: 'N', K2: 'M' }, kat = (a) => atan2(sin(a), cos(a)), DRZWI_M = [X(4), Z(2)], PRZED = [X(5) + 0.35, Z(2) + 1.3, 0.6];

export function* czescWinda(M) {
  const h = M.hotel, T = M.zapis; yield* M.mrok(1); M.chowaj(); M.doHotelu('hol', -0.6, -0.9, 0.2); M.daj('R', 'hol', 3.5, 0, -7.35, PI / 2, 'idle'); M.daj('G', 'hol', -2.6, 0, -8.9, -PI / 2, 'phone'); M.wlasny = () => h.oko(); yield; yield* M.mrok(0); let gadal = !!T.recepcja, S = null; const E = { klucz: !!T.klucz, S: null };
  for (;;) {
    const w = yield* M.chodz(() => [!gadal && { id: 'R', x: 3.5, z: -6.3, r: 2.4, tekst: 'podejdź do recepcji' }, { id: 'M', x: -6.9, z: -8.6, r: 1.7, tekst: 'drzwi dla personelu' }, { id: 'W', x: -2.9, z: -11, r: 1.8, tekst: 'wezwij windę' }, { id: 'S', x: -6.9, z: -4.9, r: 1.5, tekst: 'schody' }, { id: 'X', x: 0, z: 0.2, r: 1.1, tekst: 'wyjdź z hotelu' }].filter(Boolean), { wypchnij: h.wypchnij('hol'), co: () => { M.ekran.stan(gadal ? 'Zakradnij się do maszynowni: drzwi dla personelu po lewej' : 'Porozmawiaj z panią z recepcji', 'on'); M.osoby.R.wzrok = M.oczyH(); return null; } }); M.ekran.stan(null);
    if (w === 'X') { yield* M.mrok(1); M.naUlice(); yield; yield* M.mrok(0); return; }
    if (w === 'R') { M.rozmawiaZ('R'); yield* M.rozmowa(K.RECEPCJA); gadal = true; continue; }
    if (w === 'W') { M.dlaElizy(5); M.wtrac('O', 'Jeździ. Jeszcze.'); continue; } if (w === 'S') { M.wtrac('O', 'Czterdzieści pięter schodami? Może innym razem.'); continue; }
    if (!gadal) { M.rozmawiaZ('R'); yield* M.kwestia({ kto: 'R', tekst: 'Halo, proszę pana! Najpierw do mnie!' }); yield* M.rozmowa(K.RECEPCJA); gadal = true; }
    S ??= new Szafa(); S.T0 ??= S.T.slice(); E.los = S; const r = yield* zaplecze(M, E); if (r === 'gotowe') break;
    yield* M.mrok(1); posprzataj(M); M.chowaj(); M.doHotelu('hol', -5.6, -8.4, -PI / 2 - 0.3); M.daj('R', 'hol', 3.5, 0, -7.35, PI / 2, 'idle'); M.daj('G', 'hol', -2.6, 0, -8.9, -PI / 2, 'phone'); M.wlasny = () => h.oko(); yield; yield* M.mrok(0);
  }
  yield* M.windaPada(); M.zapisz({ etap: 2, klucz: false }); yield* M.mrok(1); posprzataj(M); M.naUlice([15.5, -5.2], [M.osoby.B ? 13 : 13, -4]); M.wMiescie(); M.z = M.osoby.B; yield; yield* M.mrok(0); M.g.skate.ui.toast('Winda nie działa. Wróć do BTN-a.');
}
function posprzataj(M) { const h = M.hotel; h.latarki([]); h.wzrost = 1.64; h.kogut.visible = false; M.em.czujnosc(null); M.em.oko(null); M.em.szpara(false); M.ekran.stan(null); M.ekran.klawisze(null); M.cicho(); for (const l of M.lampki ?? []) l.visible = false; if (M.puszka) M.puszka.visible = false; }

// Strażnicy na planie: postać, latarka, kroki słyszane z odległości.
function straznicy(M, S, dt) {
  const h = M.hotel, L = []; M.lampki ??= [0, 1].map(() => { const o = new THREE.Mesh(new THREE.SphereGeometry(0.028, 12, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color('#fff2d0').multiplyScalar(5) })); h.scene.add(o); return o; });
  S.S.forEach((s, i) => { const o = M.osoby[KTO_S[s.id]], [x, , z] = h.swiat('zaplecze', s.x, 0, s.z), bylo = o.sx === undefined ? 0 : hypot(s.x - o.sx, s.z - o.sz); o.sx = s.x; o.sz = s.z; o.x = x; o.y = 0; o.z = z; const a = atan2(-cos(s.ang), -sin(s.ang)); o.ang += kat(a - o.ang) * (1 - exp(-dt * 12)); if (bylo > 1e-4 && bylo < 0.4) { M.idzie(o, bylo); o.dr = (o.dr ?? 0) + bylo; if (o.dr > 0.72) { o.dr = 0; const d = dlugosc(s.x, s.z, h.x, h.z), dx = s.x - h.x, dz = s.z - h.z; if (d < 14) M.stuk(190, 0.07, 0.42 / (1 + (d / 4) ** 2), 1.2); void dx; void dz; } } else o.robi(s.stan === 'przy radiu' ? 'listen' : 'idle', 0.3); o.wzrok = s.widzi ? M.oczyH() : null;
    const wych = s.stan === 'szuka' ? sin(S.t * 2.6) * 0.3 : sin(S.t * 1.1 + i * 2) * 0.08, k = [-sin(s.ang + wych), -0.16, -cos(s.ang + wych)], n = hypot(...k), p = [s.x - sin(s.ang) * 0.32 + cos(s.ang) * 0.2, 1.12, s.z - cos(s.ang) * 0.32 - sin(s.ang) * 0.2]; L.push({ p, k: k.map((v) => v / n), zasieg: 11, kat: 0.4 }); M.lampki[i].visible = true; M.lampki[i].position.set(...h.swiat('zaplecze', ...p)); });
  h.latarki(L);
}
const zegar = (s) => `${max(0, Math.ceil(s))} s`;

// Całe zaplecze: od drzwi z holu do udanego zepsucia windy. Zwraca 'gotowe' albo 'wyszedl'.
function* zaplecze(M, E) {
  const h = M.hotel, Zp = M.zapis, wpadki0 = M.razy('skradanie'); const S = (E.S = new Skradanie({ czujni: Zp.recepcja === 'kontrola' ? 1.2 : 1, latwiej: wpadki0 })); if (import.meta.env?.DEV) M.SK = S; let punkt = PUNKTY.start, wymowka = 0, pierwszy = !M.razy('zaplecze'); M.proba('zaplecze');
  const stan = (p) => { M.chowaj(); M.doHotelu('zaplecze', ...p); h.kluczG.visible = !E.klucz; h.drzwiM.rotation.y = 0; h.przewody.rysuj(E.los, 0, null); h.kogut.visible = false; S.S.forEach((s) => { M.daj(KTO_S[s.id], 'zaplecze', s.x, 0, s.z, 0); }); straznicy(M, S, 1); M.wlasny = () => h.oko(); M.ekran.tryb('gra'); M.klasa('nisko'); };
  yield* M.mrok(1); stan(punkt); yield; yield* M.mrok(0); M.stuk(150, 0.2, 0.3, 1);
  if (pierwszy) { yield* M.telefon(K.ZAPLECZE); if (Zp.recepcja === 'serwis') M.zapisz({ janusz: true }); }
  for (;;) {
    const w = yield* skradaj(M, S, E); if (w === 'hol') return 'wyszedl';
    if (w === 'zlapal') {
      const kto = KTO_S[S.zlapal]; M.zapisz({ zlapani: (Zp.zlapani ?? 0) + 1 }); M.drga(0.9, 250); M.em.czujnosc(null); M.em.szpara(false); h.wzrost = 1.64; M.staje(); M.rozmawiaZ(kto); yield; const r = yield* M.rozmowa(zamien(wymowka ? K.ZNOWU_K : K.ZLAPANY_K, kto)); wymowka++; if (r === 'puszcza') { S.odNowa(); yield* M.mrok(1, 0.2); stan([h.x, h.z, h.yaw]); yield; yield* M.mrok(0, 0.2); continue; } M.proba('skradanie'); S.wpadki++; S.odNowa(); S.czujni *= 0.82; yield* M.mrok(1); stan(punkt); yield; yield* M.mrok(0); M.wtrac('O', los(K.OD_NOWA).tekst); continue;
    }
    if (w === 'maszynownia') {
      yield* drzwiM(M, true); const r = yield* maszynownia(M, E); if (r === 'gotowe') return r; M.em.szpara(false); S.odNowa(); punkt = PRZED; yield* M.mrok(1); stan(punkt); yield; yield* M.mrok(0); if (r === 'wyrzucony') M.wtrac('O', los(K.OD_NOWA).tekst);
    }
  }
}
const zamien = (l, kto) => l.map((q) => (q.wybor ? { wybor: q.wybor.map((p) => ({ ...p, dalej: p.dalej && zamien(p.dalej, kto) })) } : { ...q, kto: q.kto === 'N' ? kto : q.kto }));
function* drzwiM(M, otw) { const h = M.hotel, a = h.drzwiM.rotation.y, b = otw ? -1.7 : 0; M.stuk(otw ? 700 : 170, 0.12, 0.4, 2); for (let t = 0; t < 1; ) { t = min(1, t + (yield) / 0.45); h.drzwiM.rotation.y = a + (b - a) * ease(t); } if (!otw) M.stuk(120, 0.15, 0.4, 1); }

function* skradaj(M, S, E) {
  const h = M.hotel, C = M.g.controls, pad = () => M.urzadzenie === 'pad', wyp = (x, z, r = 0.27) => Skradanie.wypchnij(x, z, r, true); let kuca = false, kryj = null, leci = null, gra = 0; M.chodzi = true; C.lock?.(); M.wlasny = () => h.oko(); const dod = (id, x, z, r, tekst) => ({ id, x, z, r, tekst });
  const wyjdz = (w) => { M.em.celownik(false); M.em.czujnosc(null); M.em.oko(null); M.em.szpara(false); M.ekran.klawisze(null); M.ekran.stan(null); M.chodzi = false; document.exitPointerLock?.(); M.cicho(); h.wzrost = 1.64; if (kryj) { h.x = kryj.x; h.z = kryj.z; } if (w !== 'zlapal') M.wlasny = null; return w; };
  for (;;) {
    const dt = min(0.05, yield), we = M.we; h.rozejrzyj(we, dt); if ((pad() ? we.b : we.y) && !kryj) { kuca = !kuca; M.stuk(260, 0.08, 0.08, 1); } const nisko = kuca && !we.bieg; if (we.bieg) kuca = false; h.wzrost += ((kryj ? kryj.w[1] : nisko ? 0.98 : 1.64) - h.wzrost) * (1 - exp(-dt * 9));
    if (kryj) { h.x = kryj.w[0]; h.z = kryj.w[2]; h.v = 0; const b = kryj.kier; h.yaw = b + clamp(kat(h.yaw - b), -0.8, 0.8); h.pitch = clamp(h.pitch, -0.4, 0.3); } else { const d = h.idz(we, dt, wyp, nisko ? 0.52 : 1); M.krokow = (M.krokow ?? 0) + d; if (M.krokow > (nisko ? 0.6 : 0.78)) { M.krokow = 0; M.stuk(nisko ? 320 : 420, 0.05, nisko ? 0.03 : we.bieg ? 0.34 : 0.12, 1); } }
    const cele = kryj ? [] : [!E.klucz && dod('klucz', PUNKTY.klucz[0] - 0.55, PUNKTY.klucz[1], 1.35, 'weź klucz Janusza'), dod('M', ...DRZWI_M, 1.7, E.klucz ? 'otwórz maszynownię' : 'zamknięte'), dod('hol', 0, 0.1, 1.5, 'wróć do holu'), S.radio <= 0 && dod('radio', ...RADIO, 1.3, 'włącz radio na cały regulator'), ...KRYJOWKI_Z.map((k) => dod(k.id, k.w[0], k.w[2], 1.5, k.id === 'spizarnia' ? 'schowaj się za lodówką' : `schowaj się: ${k.n}`))].filter(Boolean); let best = null, bd = 9; for (const c of cele) { const dx = c.x - h.x, dz = c.z - h.z, e = hypot(dx, dz), p = (-sin(h.yaw) * dx - cos(h.yaw) * dz) / (e || 1); if (e < c.r && p > 0.35 && e < bd) { bd = e; best = c; } }
    M.em.celownik(true, kryj ? `${M.przycisk(B.A, 'E')}: wyjdź z ukrycia` : best && `${M.przycisk(B.A, 'E')}: ${best.tekst}`); const a = we.a || (M.mysz.klik && M.urzadzenie === 'mysz');
    if (a && kryj) { h.x = kryj.x; h.z = kryj.z; kryj = null; h.vx = h.vz = 0; M.em.szpara(false); M.stuk(300, 0.12, 0.12, 1); } else if (a && best) {
      if (best.id === 'hol') return wyjdz('hol'); if (best.id === 'M') { if (E.klucz) return wyjdz('maszynownia'); M.stuk(900, 0.08, 0.2, 3); M.wtrac('O', K.BEZ_KLUCZA.tekst); } else if (best.id === 'klucz') { E.klucz = true; M.zapisz({ klucz: true }); h.kluczG.visible = false; M.nuta(1318, 0.12, 0.12); M.nuta(1760, 0.18, 0.12, 0.08); M.wtrac('O', K.MAM_KLUCZ.tekst); } else if (best.id === 'radio') { S.wlaczRadio(); gra = 16; M.wtrac('O', K.RADIO_GLOSNO.tekst); } else { const k = KRYJOWKI_Z.find((q) => q.id === best.id); kryj = { ...k, kier: atan2(-(k.x - k.w[0]), -(k.z - k.w[2])) }; h.yaw = kryj.kier; h.pitch = 0; M.em.szpara(true); M.stuk(300, 0.12, 0.12, 1); }
    }
    if (we.x && !kryj && !leci) { const r = S.rzuc(h.x, h.z, h.yaw); if (r) { M.puszka ??= (() => { const o = new THREE.Mesh(new THREE.CylinderGeometry(0.033, 0.033, 0.115, 16), new THREE.MeshStandardMaterial({ color: '#c0392b', metalness: 0.5, roughness: 0.3 })); h.scene.add(o); return o; })(); leci = { ...r, t: 0, od: [h.x, h.z], y: h.wzrost - 0.2 }; M.stuk(500, 0.08, 0.1, 1); } else M.wtrac('O', K.BRAK_PUSZEK.tekst); }
    if (leci) { leci.t += dt / 0.62; const t = min(1, leci.t), o = M.puszka, x = leci.od[0] + (leci.p[0] - leci.od[0]) * t, z = leci.od[1] + (leci.p[1] - leci.od[1]) * t; o.visible = true; o.position.set(...h.swiat('zaplecze', x, leci.y * (1 - t * t) + 0.9 * t * (1 - t) * 2 + 0.035, z)); o.rotation.set(t * 11, 0, PI / 2 + t * 5); if (leci.t >= 1) { o.rotation.set(0, 0.6, PI / 2); [2100, 1700, 2400].forEach((f, i) => M.stuk(f, 0.08, 0.5 / (1 + i), 7, i * 0.13)); const k = S.halas(...leci.p, CZULE.puszka, 'puszka'); if (k) M.wtrac(KTO_S[k.id], los(K.PUSZKA_K).tekst); leci = null; } }
    if (gra > 0) { gra = min(gra, S.radio + 0.2); if ((M.takt = (M.takt ?? 0) - dt) < 0) { M.takt = 0.24; const i = (M.nutaN = ((M.nutaN ?? 0) + 1) % 16), d = hypot(RADIO[0] - h.x, RADIO[1] - h.z), g = 0.12 / (1 + (d / 6) ** 2); M.nuta([523, 0, 659, 659, 784, 0, 659, 587, 523, 0, 440, 523, 587, 0, 494, 0][i] || 262, 0.16, g); if (!(i % 4)) M.stuk(90, 0.1, g * 2.4, 1); } gra -= dt; }
    const zd = S.krok(dt, { x: h.x, z: h.z, kuca: nisko, biegnie: we.bieg && h.v > 2.6, v: h.v ?? 0, ukryty: !!kryj }); straznicy(M, S, dt);
    for (const z of zd) { const k = KTO_S[z.id]; if (z.co === 'hej') { M.wtrac(k, los(K.HEJ_K).tekst); M.drga(0.5, 160); M.nuta(330, 0.25, 0.12); } else if (z.co === 'spokoj') M.wtrac(k, los(K.SPOKOJ_K).tekst); else if (z.co === 'radio') M.wtrac(k, los(K.RADIO_K).tekst); else if (z.co === 'zlapal') return wyjdz('zlapal'); }
    M.em.czujnosc(S.S.map((s) => ({ kat: kat(atan2(-(s.x - h.x), -(s.z - h.z)) - h.yaw), p: s.podejrz, widzi: s.widzi }))); const p = S.maks; M.em.oko(kryj ? 'Nikt Cię nie widzi' : p > 0.6 ? 'Schowaj się!' : p > 0.12 ? (S.S.some((q) => q.widzi) ? 'Ktoś Cię widzi' : 'Ktoś coś usłyszał') : null, p > 0.6 && !kryj ? 'zle' : kryj ? '' : 'uwaga'); M.ekran.stan(E.klucz ? 'Idź do maszynowni: czerwone drzwi na końcu zaplecza' : 'Znajdź klucz: Janusz zostawił go w kuchni', 'on');
    M.ekran.klawisze([[pad() ? nameOf(C.pad.kind, B.B) : 'C', kuca ? 'wstań' : 'kucnij'], [pad() ? nameOf(C.pad.kind, B.L3) : 'Shift', 'bieg (głośny)'], [M.przycisk(B.X, 'Z'), `rzuć puszkę (${S.puszki})`]]);
  }
}

// ---------- maszynownia ----------
function* maszynownia(M, E) {
  const h = M.hotel, R = E.los, O = (E.O ??= new Obchod()); if (import.meta.env?.DEV) { M.OB = O; M.SZ = R; } M.chowaj(); h.latarki([]); for (const l of M.lampki ?? []) l.visible = false; h.x = PUNKTY.maszynownia[0]; h.z = PUNKTY.maszynownia[1]; h.yaw = 0.9; h.pitch = -0.05; h.vx = h.vz = 0; M.wlasny = () => h.oko(); M.ekran.tryb('gra'); M.klasa('nisko'); yield* drzwiM(M, false); let raz = !M.razy('szafa'); M.proba('szafa');
  for (;;) {
    const w = yield* wPokoju(M, () => [{ id: 'S', x: SZAFA_X, z: -12.95, r: 1.9, tekst: 'zajmij się szafą' }, { id: 'D', x: DRZWI_M[0], z: DRZWI_M[1], r: 1.4, tekst: 'wyjdź na korytarz' }], { stan: R.pewne?.size ? 'Janusz sam ustawił część kabli. Dokończ.' : 'Szafa sterownicza jest na ścianie' });
    if (w === 'D') { yield* drzwiM(M, true); return 'wyszedl'; } if (raz) { raz = false; yield* M.telefon(K.SZAFA); }
    const s = yield* przySzafie(M, R); if (s === 'odszedl') continue; if (s === 'gotowe') return 'gotowe';
    O.alarm(); M.zapisz({ alarmy: M.zapis.alarmy + 1 }); const a = yield* alarm(M, R, O); if (a === 'wyrzucony') return a;
  }
}
// Chodzenie po maszynowni. `co(dt)` może przerwać i zwrócić własny wynik.
function* wPokoju(M, cele, { stan, co = null }) { return yield* M.chodz(cele, { wypchnij: (x, z, r = 0.24) => { [x, z] = Skradanie.wypchnij(x, z, r, true); return [min(x, DRZWI_M[0] - 0.75), z]; }, co: (dt) => { if (typeof stan === 'string') M.ekran.stan(stan, 'on'); return co?.(dt) ?? null; } }); }
const doSzafy = (M) => { const h = M.hotel; return { p: h.swiat('zaplecze', SZAFA_X + 0.16, 1.45, SZAFA.z + 1.3), c: h.swiat('zaplecze', SZAFA_X + 0.16, 1.44, SZAFA.z), fov: 56, obrot: [0, 0], bliska: 0.05 }; };
function kostka(M) { const c = M.g.camera, d = new THREE.Vector3(M.mysz.x, M.mysz.y, 0.5).unproject(c).sub(c.position), z = M.hotel.swiat('zaplecze', 0, 0, SZAFA.z), k = (z[2] - c.position.z) / d.z, x = floor((c.position.x + d.x * k - z[0] - SZAFA.x0) / SZAFA.q), y = floor((SZAFA.y0 - c.position.y - d.y * k) / SZAFA.q); return x >= 0 && y >= 0 && x < KOL && y < RZ ? [x, y] : null; }
function* najazd(M, na, czas = 0.5) { const h = M.hotel, od = h.oko(); for (let t = 0; t < 1; ) { t = min(1, t + (yield) / czas); const k = ease(t); M.wlasny = () => ({ p: od.p.map((v, i) => v + (na.p[i] - v) * k), c: od.c.map((v, i) => v + (na.c[i] - v) * k), fov: od.fov + (na.fov - od.fov) * k, obrot: [0, 0], bliska: 0.05 }); } }
// Kable: zwraca 'gotowe', 'odszedl' albo 'alarm'.
function* przySzafie(M, R) {
  const h = M.hotel, kadr = doSzafy(M); M.przySzafie = true; h.blisko = true; yield* najazd(M, kadr); M.wlasny = () => kadr; M.ekran.tryb('gra'); M.klasa('nisko'); let t = 0, obrot = null, wyje = 0; const koniec = (w) => { M.przySzafie = false; h.blisko = false; M.ekran.stan(null); M.ekran.klawisze(null); M.cicho(); h.x = SZAFA_X; h.z = -12.05; h.yaw = 0; h.pitch = 0; M.staje(); return w; };
  for (;;) {
    const dt = min(0.05, yield), w = M.we; t += dt; if (obrot && (obrot.t += dt / 0.15) >= 1) obrot = null; if (w.dx || w.dy) { R.idz(w.dx, -w.dy); M.stuk(1400, 0.03, 0.1, 3); } let n = w.a ? 1 : w.x ? 3 : 0; if (M.urzadzenie === 'mysz') { const k = kostka(M); if (k) { [R.x, R.y] = k; if (M.mysz.klik) n = 1; } }
    if (n) { const k = R.y * KOL + R.x; if (R.pewne?.has(k)) { M.stuk(200, 0.06, 0.2, 2); M.wtrac('O', K.PEWNY.tekst); } else { const q = R.kreci(n); obrot = { k, n: n === 3 ? -1 : 1, t: 0 }; M.stuk(900, 0.05, 0.3, 4); M.drga(0.25, 40); if (q.nowe) { M.nuta(784, 0.18, 0.2); M.nuta(1047, 0.25, 0.2, 0.09); } if (q.gotowe) break; } }
    wyje = R.alarm ? wyje + dt : 0; if (R.alarm && (M.bzT = (M.bzT ?? 0) - dt) < 0) { M.bzT = 0.12; M.nuta(140, 0.1, 0.14, 0, 'sawtooth'); } h.rysujSzafe(R, t, obrot); if (wyje > 0.9) return koniec('alarm');
    M.ekran.stan(R.alarm ? 'Prąd idzie do alarmu! Szybko, obróć z powrotem!' : `Podłączone: ${R.ile} z 3`, R.alarm ? 'szach' : 'on'); M.ekran.klawisze(M.urzadzenie === 'mysz' ? [['klik', 'obróć kabel'], ['Esc', 'odejdź od szafy']] : [[M.urzadzenie === 'pad' ? 'krzyżak' : 'strzałki', 'wybierz'], [M.przycisk(B.A, 'Spacja'), 'obróć'], [M.przycisk(B.X, 'Z'), 'w drugą stronę'], [M.przycisk(B.B, 'Esc'), 'odejdź od szafy']]); if (w.b) return koniec('odszedl');
  }
  M.ekran.stan('Podłączone: 3 z 3', 'on'); R.bezRamki = true; for (let i = 0; i < 1.5; ) { const dt = yield; i += dt; t += dt; h.rysujSzafe(R, t, null); } return koniec('gotowe');
}
// Alarm: Oskar szuka kryjówki, Janusz przychodzi, ustawia kable od nowa i wychodzi. Kto patrzy mu na ręce, widzi, które kostki ustawił dobrze.
function* alarm(M, R, O) {
  const h = M.hotel; let gdzie = null, tw = 0; const syrena = (dt) => { h.kogut.visible = floor(M.hotel.t * 5) % 2 === 0; h.t += dt; if ((tw -= dt) < 0) { tw = 0.62; M.nuta(880, 0.28, 0.13, 0, 'square'); M.nuta(622, 0.28, 0.13, 0.31, 'square'); } }; M.drga(1, 500); M.wtrac('O', K.ALARM_O[min(O.n - 1, 2)].tekst); let zapow = false;
  const w = yield* wPokoju(M, () => KRYJOWKI_M.map((k) => ({ id: k.id, x: k.w[0], z: k.w[2], r: 1.7, tekst: `schowaj się: ${k.n}` })), { stan: null, co: (dt) => { O.t -= dt; syrena(dt); h.rysujSzafe(R, h.t, null); M.ekran.stan(`Schowaj się! Ktoś idzie: ${zegar(O.t)}${O.sprawdzi.length ? `. Zajrzy ${O.sprawdzi.map((k) => K.GDZIE_J[k]).join(' i ')}` : ''}`, 'szach'); if (!zapow && O.t < 3.2) { zapow = true; M.wtrac('J', los(K.JANUSZ_IDZIE_A).tekst); } return O.t <= 0 ? 'pozno' : null; } });
  if (w !== 'pozno') gdzie = KRYJOWKI_M.find((k) => k.id === w); let kier = 0; if (gdzie) { kier = atan2(-(gdzie.c[0] - gdzie.w[0]), -(gdzie.c[2] - gdzie.w[2])); M.stuk(260, 0.2, 0.2, 1); h.yaw = kier; h.pitch = 0; M.em.szpara(true); const p = h.swiat('zaplecze', ...gdzie.w); M.wlasny = () => { const c = cos(h.pitch); return { p, c: [p[0] - sin(h.yaw) * c, p[1] + sin(h.pitch), p[2] - cos(h.yaw) * c], fov: 60, obrot: [0, 0], bliska: 0.04 }; }; }
  M.ekran.tryb('gra'); M.klasa('nisko'); const patrz = (dt) => { if (gdzie) { h.rozejrzyj(M.we, dt); h.yaw = kier + clamp(kat(h.yaw - kier), -0.75, 0.75); h.pitch = clamp(h.pitch, -0.35, 0.3); } h.rysujSzafe(R, h.t, null); };
  while (O.t > 0) { const dt = min(0.05, yield); O.t -= dt * 1.8; syrena(dt); patrz(dt); M.ekran.stan(`Ktoś idzie: ${zegar(O.t)}`, 'szach'); }
  yield* drzwiM(M, true); const J = M.daj('J', 'zaplecze', DRZWI_M[0] + 0.4, 0, DRZWI_M[1], PI, 'idle'), jp = { x: DRZWI_M[0] + 0.4, z: DRZWI_M[1] };
  const idz = function* (cele, v = 1.45) { for (const [x, z] of cele) for (;;) { const dt = min(0.05, yield), dx = x - jp.x, dz = z - jp.z, d = hypot(dx, dz); if (d < 0.05) break; const k = min(d, v * dt); jp.x += (dx / d) * k; jp.z += (dz / d) * k; const a = atan2(dz, dx); J.ang += kat(a - J.ang) * (1 - exp(-dt * 9)); [J.x, , J.z] = h.swiat('zaplecze', jp.x, 0, jp.z); M.idzie(J, k); M.krJ = (M.krJ ?? 0) + k; if (M.krJ > 0.72) { M.krJ = 0; M.stuk(180, 0.07, 0.3, 1.2); } if (gdzie) { patrz(dt); } if (O.wyje) syrena(dt); } };
  const obroc_ = function* (x, z, s = 0.35) { const a = atan2(z - jp.z, x - jp.x); for (let t = 0; t < s; ) { const dt = min(0.05, yield); t += dt; J.ang += kat(a - J.ang) * (1 - exp(-dt * 10)); if (gdzie) patrz(dt); if (O.wyje) syrena(dt); } };
  const zlapal = function* () { M.em.szpara(false); O.wyje = false; h.kogut.visible = false; M.drga(0.9, 250); if (gdzie) { h.x = gdzie.x; h.z = gdzie.z; } h.yaw = atan2(-(jp.x - h.x), -(jp.z - h.z)); M.staje(); M.wlasny = null; M.ekran.stan(null); M.rozmawiaZ('J'); if (gdzie) yield* M.kwestia(los(K.JANUSZ_ZNALAZL)); const r = O.pomogl ? yield* M.rozmowa(K.JANUSZ_DOSC) : yield* M.rozmowa(K.JANUSZ_LAPIE); O.faza = 'praca'; O.zapowiedz = []; if (r === 'pomaga') { O.pomogl = true; ustawSam(R, 4, true); M.stuk(900, 0.05, 0.3, 4); M.stuk(900, 0.05, 0.3, 4, 0.2); h.rysujSzafe(R, h.t, null); yield* M.mrok(1, 0.25); M.chowaj('J'); h.x = SZAFA_X; h.z = -11.9; h.yaw = 0; M.wlasny = () => h.oko(); h.drzwiM.rotation.y = 0; yield; yield* M.mrok(0, 0.25); return 'praca'; } R.T.set(R.T0); R.pewne = new Set(); R.licz(); R.bezRamki = false; return 'wyrzucony'; };
  O.wyje = true; if (!gdzie) return yield* zlapal(); yield* idz([[-8.9, -11.25]]);
  for (const id of O.sprawdzi) { const k = KRYJOWKI_M.find((q) => q.id === id); yield* idz([[k.x + (id === 'warsztat' ? 0.45 : 0.35), k.z + (id === 'warsztat' ? 0 : -0.45)]]); yield* obroc_(k.w[0], k.w[2]); J.robi('listen', 0.3); if (id === gdzie.id) return yield* zlapal(); M.wtrac('J', los(K.JANUSZ_PUSTO).tekst); yield* obroc_(k.w[0], k.w[2], 0.7); }
  yield* idz([[SZAFA_X + 0.35, -12.4]]); yield* obroc_(SZAFA_X + 0.1, -13.1); O.wyje = false; h.kogut.visible = false; M.stuk(500, 0.12, 0.5, 2); M.ekran.stan('Patrz, które kable ustawia', 'on'); M.wtrac('J', K.JANUSZ_RESET[(O.n - 1) % K.JANUSZ_RESET.length].tekst); J.robi(praca, 0.4);
  // ustawia od nowa: najpierw wszystko jak na początku, a potem kilka kostek dobrze
  R.x = -1; let widzial = 0; const cel = R.T0.slice(), pewne = new Set(R.pewne ?? []), kand = R.drzewo.filter((k) => !pewne.has(k)).sort(() => Math.random() - 0.5).slice(0, 3); for (const k of kand) pewne.add(k); for (const k of pewne) cel[k] = R.wzor[k]; const kolej = [...Array(30).keys()].filter((k) => R.T[k] !== cel[k] && !kand.includes(k)).concat(kand);
  for (const k of kolej) { const dobra = kand.includes(k), n = [1, 2, 3].find((q) => obroc(R.T[k], q) === cel[k]) ?? 0, czas = dobra ? 0.95 : 0.13; if (n) R.T[k] = obroc(R.T[k], n); R.licz(); R.x = k % KOL; R.y = floor(k / KOL); if (dobra) R.pewne = new Set([...(R.pewne ?? []), k]); M.stuk(900, 0.05, dobra ? 0.4 : 0.16, 4); for (let t = 0; t < czas; ) { const dt = min(0.05, yield); t += dt; h.t += dt; h.rozejrzyj(M.we, dt); h.yaw = kier + clamp(kat(h.yaw - kier), -0.75, 0.75); h.pitch = clamp(h.pitch, -0.35, 0.3); h.rysujSzafe(R, h.t, n ? { k, n: n === 3 ? -1 : n, t: min(1, t / min(czas, 0.4)) } : null); if (abs(kat(h.yaw - kier)) < 0.35) widzial += dt; } }
  if (widzial < 1.5) R.pewne = new Set([...R.pewne].filter((k) => !kand.includes(k))); else O.podpatrzyl++; for (let n = 0; R.alarm && n < 60; n++) { const l = [...R.prad.keys()].filter((k) => R.prad[k] && !R.pewne.has(k) && !kand.includes(k)); if (!l.length) break; R.kreci(1, los(l)); } R.x = 0; R.y = 2; h.rysujSzafe(R, h.t, null);
  const gd = O.zapowie(); J.robi('listen', 0.3); yield* obroc_(DRZWI_M[0], DRZWI_M[1], 0.4); M.wtrac('J', K.JANUSZ_ZAPOWIEDZ.tekst.replace('{gdzie}', gd.map((k) => K.GDZIE_J[k]).join(' i '))); M.ekran.stan(null); yield* idz([[-8.6, -11.25], [DRZWI_M[0] + 0.5, DRZWI_M[1]]]); M.chowaj('J'); yield* drzwiM(M, false); O.faza = 'praca'; M.em.szpara(false); h.x = gdzie.x; h.z = gdzie.z; h.yaw = kier; h.wzrost = 1.64; M.wtrac('O', (widzial >= 1.5 ? K.PODPATRZYL : K.NIE_PATRZYL).tekst); return 'praca';
}
function ustawSam(R, n, zaznacz) { R.pewne ??= new Set(); for (let i = 0; i < n; i++) { const k = R.drzewo.find((q) => R.T[q] !== R.wzor[q] && !R.pewne.has(q)); if (k === undefined) break; R.T[k] = R.wzor[k]; if (zaznacz) R.pewne.add(k); } R.licz(); for (let q = 0; (R.alarm || R.gotowe) && q < 60; q++) { const l = [...R.prad.keys()].filter((k) => R.prad[k] && !R.pewne.has(k)); if (!l.length) break; R.kreci(1, los(l)); } }
// Janusz przy szafie: obie ręce pracują przy kablach.
const praca = (t) => ({ hip: [0, 0.93, 0.02 * sin(t * 0.9)], pelvis: [0, 0, 0], spine: [0, 0.08, 0], chest: [0, 0.06, 0.05 * sin(t * 1.3)], head: [0, 0.05, 0.12 * sin(t * 1.1)], footL: { p: [0.02, 0.0, -0.13], yaw: 0.15, pitch: 0 }, footR: { p: [-0.03, 0.0, 0.13], yaw: -0.15, pitch: 0 }, armL: { to: [0.44, 1.36 + 0.05 * sin(t * 2.1), -0.16 + 0.05 * sin(t * 1.3)], pole: [-0.3, -1, -0.5] }, armR: { to: [0.45, 1.44 + 0.06 * sin(t * 1.7 + 1), 0.12 + 0.07 * cos(t * 1.5)], pole: [-0.3, -1, 0.5] } });
