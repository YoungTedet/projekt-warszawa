// Scenki na stojąco: grupka, kolejka, przystanek i peron metra. Gesty i spojrzenia przypięte do kwestii, a na peronie rozmowa kończy się tuż przed pociągiem i wszyscy wsiadają. Dane: `stoja` w data/scenki.js.
import { ARRIVE, TRACKS, current as metro } from '../underground/metro-sim.js';
import { DOORS } from '../underground/metro-routes.js';
import { ST, P } from '../underground/metro-frame.js';
import { gest, naSwiat, wPore, zeSwiata } from '../data/scenki.js';
import { SLOT } from './rzeczy-siatka.js';
import { gaze } from './crowd.js';
import { CLIPS, rowOf } from './human.js';
import { jest, SPIS } from './nagrania.js';
import { act } from './rozmowa.js';
import { ruch, wDloni } from './scenki-siedza.js';

const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), TELEFON = ['photo', 'phone'];
const jestRuch = (c) => !!CLIPS[c] && (!SPIS.has(c) || jest(c)); // nagrane ruchy doczytują się po starcie
export const zacznie = (s) => !s.S.pociag || s.slowa || wPore(s.S, metro.sim);
export function ustaw(s) { s.osoby.forEach((a, i) => { const o = s.S.osoby[i]; Object.assign(a, { cel: null, kk: 1, clip: o.robi ?? 'listen', play: null, mix: 0, rowA: rowOf(o.robi ?? 'listen', a.shift), rowB: rowOf(o.robi ?? 'listen', a.shift), trasa: null, zniknal: false }); }); s.rusza = null; }
// Pociąg stoi z otwartymi drzwiami i zostało dość czasu, żeby dojść.
function wsiadaja(s, t) {
  const S = s.S, sim = metro.sim, k = S.pociag.tor, q = sim?.trains[k]; if (!q || s.rusza !== null || !q.on || q.v !== 0 || q.door < 0.85 || q.closing || sim.tau(TRACKS[k]) - ARRIVE > 12) return;
  const [s0] = ST(S.x, S.z), d = DOORS.reduce((b, v) => (Math.abs(v - s0) < Math.abs(b - s0) ? v : b)), side = Math.sign(q.t); s.rusza = t; for (const a of s.osoby) { a.trasa = [[d, side * 5.7], [d, side * 3.4]].map((p) => zeSwiata(S, ...P(...p))); a.droga = 0; a.idzie = 0; a.krok = 0; }
}
// Raz na klatkę; true = wszyscy odjechali i scenkę można zdjąć. `idzie(i)` prowadzi odchodzącego (scenki-widok.js).
export function stoja(s, pool, lektor, dt, t, nr, idzie) {
  const S = s.S, koniec = !!s.koniec, mowia = s.osoby.slice(0, S.mowi ?? s.osoby.length); if (koniec && S.pociag) wsiadaja(s, t);
  s.osoby.forEach((a, i) => {
    const o = S.osoby[i]; if (a.zniknal || (a.dodge && a.dodge.stage !== 'wait')) return;
    const od = S.pociag ? s.rusza : koniec && o.wyjscie ? s.koniec : null, zwloka = o.zwloka ?? 0.8 + i * 0.7;
    if (od !== null && t - od > zwloka) { for (const k of [SLOT.phone]) wDloni(pool, lektor, a, k, false); idzie(i); if (S.pociag && Math.abs(ST(a.x, a.z)[1]) < 3.9) { a.live = false; a.zniknal = true; } return; }
    [a.x, a.z] = naSwiat(S, o.q, o.p); a.y = S.y;
    let g = nr >= 0 ? gest(S, nr, i) : null, clip = g?.[3] ?? null, wz = g?.[4] ?? null; if (!g && (nr < 0 || o.robi) && od === null) { const faza = Math.floor(t / 5.5 + o.ziarno * 9) % 5; if (o.robi) clip = o.robi; if (o.cicho && faza < 2) [clip, wz] = [o.cicho[0] ?? clip, o.cicho[1]]; }
    if (od !== null) { clip = 'idle'; wz = null; } if (clip && !jestRuch(clip)) clip = o.robi ?? null;
    wDloni(pool, lektor, a, SLOT.phone, TELEFON.includes(clip));
    // Kierunek spojrzenia: `telefon`, `bok`, numer osoby albo nazwany punkt [x, z, wysokość] z `S.cele`.
    const T = [a.turn, a.nod, a.twist], baza = S.ang + a.kat, C = typeof wz === 'number' ? [s.osoby[wz].x, s.osoby[wz].z, S.y + 1.55] : S.cele?.[wz]; let w = 0, nod = 0, want = baza;
    if (C) { const D = Math.max(0.6, Math.hypot(C[0] - a.x, C[1] - a.z)), k = Math.atan2(C[1] - a.z, C[0] - a.x), r = wrap(k - baza); if (Math.abs(r) > 0.7) want = baza + r - 0.6 * Math.sign(r); w = wrap(k - a.ang); nod = -Math.atan2(C[2] - (S.y + 1.55), D); } else if (wz === 'bok') w = o.bok ?? 0.9; else if (wz === 'telefon') nod = 0.12;
    if (clip) ruch(a, clip, dt, t); else { if (a.cel) { a.cel = null; a.play = null; } if (o.robi === undefined || nr >= 0) act(a, dt, t, i < mowia.length ? mowia : null, { rest: 'listen', still: true }); }
    a.ang += clamp(wrap(want - a.ang), -1.6 * dt, 1.6 * dt); if (wz !== null || clip) { [a.turn, a.nod, a.twist] = T; gaze(a, -clamp(w, -1.1, 1.1), nod, dt, 0.3); }
  });
  return !!S.pociag && s.osoby.every((a) => a.zniknal);
}
