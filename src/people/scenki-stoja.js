// Scenki na stojąco: grupka, kolejka, przystanek i peron metra. Gesty i spojrzenia przypięte do kwestii, a na peronie rozmowa kończy się tuż przed pociągiem i wszyscy wsiadają. Dane: `stoja` w data/scenki.js.
import { ARRIVE, TRACKS, current as metro } from '../underground/metro-sim.js';
import { DOORS } from '../underground/metro-routes.js';
import { ST, P } from '../underground/metro-frame.js';
import { gest, naSwiat, wPore, zeSwiata } from '../data/scenki.js';
import { SLOT } from './body.js';
import { gaze } from './crowd.js';
import { CLIPS, rowOf } from './human.js';
import { jest, SPIS } from './nagrania.js';
import { act } from './rozmowa.js';
import { ruch, wDloni } from './scenki-siedza.js';

const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), TELEFON = ['photo', 'phone'];
export const jestRuch = (c) => !!CLIPS[c] && (!SPIS.has(c) || jest(c)); // nagrane ruchy doczytują się po starcie
export const zacznie = (s) => s.slowa || (s.S.pociag ? wPore(s.S, metro.sim) : !s.S.poGlebie || s.gleba > 0); // `poGlebie`: tylko chwilę po upadku gracza
export function ustaw(s) { s.osoby.forEach((a, i) => { const o = s.S.osoby[i]; Object.assign(a, { cel: null, kk: 1, clip: o.robi ?? 'listen', play: null, mix: 0, rowA: rowOf(o.robi ?? 'listen', a.shift), rowB: rowOf(o.robi ?? 'listen', a.shift), trasa: null, zniknal: false, idzie: 0, krok: 0, mie: null }); if (s.S.rowno) { a.shift = 0; a.rowA = a.rowB = rowOf(a.clip, 0); } }); s.rusza = null; }
// Pociąg stoi z otwartymi drzwiami i zostało dość czasu, żeby dojść.
function wsiadaja(s, t) {
  const S = s.S, sim = metro.sim, k = S.pociag.tor, q = sim?.trains[k]; if (!q || s.rusza !== null || !q.on || q.v !== 0 || q.door < 0.85 || q.closing || sim.tau(TRACKS[k]) - ARRIVE > 12) return;
  const [s0] = ST(S.x, S.z), d = DOORS.reduce((b, v) => (Math.abs(v - s0) < Math.abs(b - s0) ? v : b)), side = Math.sign(q.t); s.rusza = t; for (const a of s.osoby) { a.trasa = [[d, side * 5.7], [d, side * 3.4]].map((p) => zeSwiata(S, ...P(...p))); a.droga = 0; a.idzie = 0; a.krok = 0; }
}
// Osoba z `miejsca` ([od kwestii, q, p, patrzy na q, p]) przechodzi sama tam, gdzie ma stać przy tej kwestii. Zwraca true, dopóki idzie. Numer kwestii zostaje po przerwanej rozmowie, więc nikt się nie cofa.
export function chodzi(s, a, o, dt, t) {
  const S = s.S; let m = null; for (const k of o.miejsca) if (s.nr >= k[0]) m = k; const [, q, p, u, v] = m ?? [0, o.q, o.p, ...o.patrz], [x, z] = naSwiat(S, q, p); a.kat = Math.atan2(v - p, u - q); a.stale = !m;
  const L = Math.hypot(x - a.x, z - a.z); if (L < 0.06 && a.idzie < 0.35) { a.x = x; a.z = z; a.idzie = 0; if (a.mie) { a.mie = null; a.cel = null; a.rowA = rowOf('idle', t / CLIPS.idle.dur + a.shift); a.mix = 0; } return false; }
  const r = wrap(Math.atan2(z - a.z, x - a.x) - a.ang); if (L > 0.08) a.ang += clamp(r, -3.4 * dt, 3.4 * dt); const chce = 1.35 * clamp(L / 0.5, 0.22, 1) * clamp(Math.cos(r) * 1.5, 0, 1); a.idzie += clamp(chce - a.idzie, -3 * dt, 2.2 * dt); const v1 = Math.min(L, Math.max(0, a.idzie) * dt); a.x += ((x - a.x) / (L || 1)) * v1; a.z += ((z - a.z) / (L || 1)) * v1; a.mie = true;
  const chod = a.woman ? 'walkW' : 'walkM'; a.krok += v1 / ((CLIPS[chod].stride ?? 1.3) * a.tall); a.rowA = rowOf('idle', t / CLIPS.idle.dur + a.shift); a.rowB = rowOf(chod, a.krok); a.mix = clamp(a.idzie / 0.7, 0, 1); a.clip = 'idle'; a.play = null; a.cel = null; gaze(a, 0, 0.05, dt, 0.1); return true;
}
// Raz na klatkę; true = wszyscy odjechali i scenkę można zdjąć. `idzie(i)` prowadzi odchodzącego (scenki-widok.js).
export function stoja(s, pool, lektor, dt, t, nr, idzie) {
  const S = s.S, koniec = !!s.koniec, mowia = s.osoby.slice(0, S.mowi ?? s.osoby.length), milczy = !s.osoby.some((a) => a.talk?.says); if (koniec && S.pociag) wsiadaja(s, t);
  s.osoby.forEach((a, i) => {
    const o = S.osoby[i]; if (a.zniknal || (a.dodge && a.dodge.stage !== 'wait')) return;
    const od = S.pociag ? s.rusza : koniec && o.wyjscie ? s.koniec : null, zwloka = o.zwloka ?? 0.8 + i * 0.7;
    if (od !== null && t - od > zwloka) { for (const k of [SLOT.phone]) wDloni(pool, lektor, a, k, false); idzie(i); if (S.pociag && Math.abs(ST(a.x, a.z)[1]) < 3.9) { a.live = false; a.zniknal = true; } return; }
    a.y = S.y; if (o.miejsca) { if (chodzi(s, a, o, dt, t)) { wDloni(pool, lektor, a, SLOT.phone, false); return; } } else [a.x, a.z] = naSwiat(S, o.q, o.p);
    let g = nr >= 0 && !(o.cisza && milczy) ? gest(S, nr, i) : null, clip = g?.[3] ?? null, wz = g?.[4] ?? null; if (!g && (nr < 0 || o.robi) && od === null) { const faza = Math.floor(t / 5.5 + o.ziarno * 9) % 5; if (o.robi) clip = o.robi; if (o.cicho && faza < 2) [clip, wz] = [o.cicho[0] ?? clip, o.cicho[1]]; }
    if (!g && o.potem && s.nr >= o.potem[0]) clip = o.potem[1]; if (!g && o.miejsca && !a.stale && o.robi !== 'idle') clip = 'listen'; /* zeszła z miejsca, więc już nie tańczy */
    if (od !== null) { clip = o.zabiera ?? 'idle'; wz = null; } if (clip && !jestRuch(clip)) clip = o.miejsca ? 'listen' : o.robi ?? null;
    wDloni(pool, lektor, a, SLOT.phone, TELEFON.includes(clip));
    // Kierunek spojrzenia: `telefon`, `bok`, `gracz`, numer osoby albo nazwany punkt [x, z, wysokość] z `S.cele` lub [q, p, wysokość] z `S.celeQP`.
    const T = [a.turn, a.nod, a.twist], baza = S.ang + a.kat, C = wz === 'gracz' ? s.gracz : typeof wz === 'number' ? [s.osoby[wz].x, s.osoby[wz].z, S.y + 1.55] : S.celeQP?.[wz] ? [...naSwiat(S, S.celeQP[wz][0], S.celeQP[wz][1]), S.y + S.celeQP[wz][2]] : S.cele?.[wz]; let w = 0, nod = 0, want = baza;
    if (C) { const D = Math.max(0.6, Math.hypot(C[0] - a.x, C[1] - a.z)), k = Math.atan2(C[1] - a.z, C[0] - a.x), r = wrap(k - baza); if (Math.abs(r) > 0.7) want = baza + r - 0.6 * Math.sign(r); w = wrap(k - a.ang); nod = -Math.atan2(C[2] - (S.y + 1.55), D); } else if (wz === 'bok') w = o.bok ?? 0.9; else if (wz === 'telefon') nod = 0.12;
    if (clip) ruch(a, clip, dt, t); else { if (a.cel) { a.cel = null; a.play = null; } if (o.robi === undefined || nr >= 0) act(a, dt, t, i < mowia.length ? mowia : null, { rest: 'listen', still: true }); }
    a.ang += clamp(wrap(want - a.ang), -1.6 * dt, 1.6 * dt); if (wz !== null || clip) { [a.turn, a.nod, a.twist] = T; gaze(a, -clamp(w, -1.1, 1.1), nod, dt, 0.3); }
  });
  return !!S.pociag && s.osoby.every((a) => a.zniknal);
}
