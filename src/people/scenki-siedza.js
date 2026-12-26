// Scenki na siedząco (dwie osoby przy stoliku, para przy schodach): gesty przypięte do kwestii, telefon i kubek w dłoni, wstawanie. Dane: `siedza` w data/scenki.js.
import { gest, naSwiat } from '../data/scenki.js';
import { SLOT } from './rzeczy-siatka.js';
import { gaze } from './crowd.js';
import { CLIPS, rowOf } from './human.js';
import { act } from './rozmowa.js';
import { seatLift } from './siedziska.js';

const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), ease = (v) => v * v * (3 - 2 * v), WSTAJE = 1.1; // s
export function usiadz(s) { s.osoby.forEach((a, i) => { const o = s.S.osoby[i]; Object.assign(a, { stoi: 0, cel: null, kk: 1, clip: 'sit', play: null, mix: 0, rowA: rowOf('sit', a.shift), rowB: rowOf('sit', a.shift), kat: Math.atan2(o.patrz[1] - o.p, o.patrz[0] - o.q) }); }); s.max = -1; }
// Ruch `clip` wchodzi płynnie z tego, co osoba robiła.
export function ruch(a, clip, dt, t, tempo = 2.2) { if (a.cel !== clip) { a.rz = a.mix > 0.5 ? a.rowB : a.rowA; a.cel = clip; a.kk = 0; } a.kk = Math.min(1, a.kk + dt * tempo); a.rowA = a.rz; a.rowB = rowOf(clip, t / CLIPS[clip].dur + a.shift); a.mix = ease(a.kk); a.clip = clip; a.play = null; }
// Telefon lub kubek w dłoni. `trzyma` tworzy osobie nowe `who`, a lektor po nim poznaje mówiących, więc bez podmiany przerwałby rozmowę.
export function wDloni(pool, lektor, a, slot, tak) {
  const old = a.who; pool.trzyma(a, slot, tak); if (a.who === old || !lektor) return;
  for (const q of [...lektor.live, ...lektor.queue, ...lektor.held.values()]) { const i = q.who?.indexOf(old) ?? -1; if (i >= 0) q.who[i] = a.who; }
}
// Raz na klatkę. `nr` = kwestia albo −1. `idzie(i)` prowadzi osobę, która wstała i odchodzi (scenki-widok.js).
export function siedza(s, pool, lektor, dt, t, nr, idzie) {
  const S = s.S, koniec = !!s.koniec; if (nr >= 0) s.max = nr < s.max - 3 ? nr : Math.max(s.max, nr);
  s.osoby.forEach((a, i) => {
    const o = S.osoby[i], wstal = o.wstaje !== undefined && (koniec || s.max >= o.wstaje); if (wstal && a.stoi >= 1 && koniec) { wDloni(pool, lektor, a, SLOT.phone, false); a.y = S.y; return idzie(i); }
    a.stoi = clamp(a.stoi + (wstal ? dt : -dt) / WSTAJE); const k = ease(a.stoi); [a.x, a.z] = naSwiat(S, o.q + (o.krok ?? 0.5) * k, o.p + (o.blizej ?? 0) * k); a.y = S.y + (1 - k) * ((S.siedza.wys ?? 0) + seatLift(a.who)); a.ang = S.ang + a.kat + (o.zwrot ?? 0) * k;
    const g = nr >= 0 ? gest(S, nr, i) : null, wz = g?.[4]; let clip = g?.[3] ?? null; if (wstal) clip = a.stoi < 1 ? 'listen' : nr >= 0 && nr < (o.ciagnie ?? 0) ? 'ciagnie' : null; /* ciągnie siedzącego za rękaw */ /* samo wstawanie: postawa zmienia się razem z położeniem */
    wDloni(pool, lektor, a, SLOT.phone, clip === 'sitPhone'); if (S.siedza.stolik) wDloni(pool, lektor, a, SLOT.cup, clip === 'sitDrink');
    const T = [a.turn, a.nod, a.twist]; if (clip) ruch(a, clip, dt, t, wstal ? 1 / WSTAJE : 2.2); else { if (a.cel) { a.cel = null; a.play = null; } act(a, dt, t, s.osoby, { rest: a.stoi > 0.02 ? 'listen' : 'sit', still: true }); if (!wz) return; }
    // Wzrok: `bok` = w bok od rozmówcy, `on` = na niego, `telefon` = na ekran, `ekran` = na telefon drugiej osoby.
    [a.turn, a.nod, a.twist] = T; const b = s.osoby[1 - i], r = Math.atan2(b.z - a.z, b.x - a.x) - a.ang, w = Math.atan2(Math.sin(r), Math.cos(r));
    gaze(a, wz === 'telefon' ? 0 : wz === 'bok' ? (o.bok ?? 0.9) : -clamp(w, -1.1, 1.1), wz === 'telefon' ? 0.12 : wz === 'ekran' ? 0.4 : 0.03, dt, 0.25);
  });
}
