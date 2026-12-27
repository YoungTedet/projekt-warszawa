// Widok odskoku: klatki postaci w kolejnych etapach (odskok.js) i przegląd osób stojących w stałych miejscach.
// Postać z polem `dodge` (null albo stan) zgłasza się tym do odskakiwania; kto ją prowadzi, ma ją pominąć, dopóki `dodge` nie wróci do null.
import { CLIPS, rowOf, nagrania } from './human.js';
import { jest } from './nagrania.js';
import { gaze } from './rozmowa.js';
import { FIXED } from './odskok.js';
import { underground } from '../underground/plan.js';

const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), ease = (k) => k * k * (3 - 2 * k), IN = 0.08, DO_STANIA = 0.28;
const FACE = { laugh: [0, 1, 0.5], clap: [0, 1, 0.15], phew: [1, 0, 0.3], gape: [1, 0, 0.35], pick: [1, 0, 0], shoo: [-1, 0, 0.3] }; // brwi, uśmiech, usta przy geście
const KOSCI = new Float32Array(192);

// Zerka przez ramię na deskę, którą słyszy: głowa i barki idą w bliższą stronę, nogi dalej robią swoje.
export function ogladaSie(a, T, dt) { const w = -wrap(Math.atan2(T.z - a.z, T.x - a.x) - a.ang); gaze(a, w, 0.03, dt * 1.7, 0.5); if (!a.talk?.says) a.brow = 0.6; }
// Klatki jednej postaci. (x, z, ang) ustawia wołający; `rest` = ruch, z którego przyszła i do którego wraca, `rate` = jego tempo (dur · rate).
export function leapPose(a, L, dt, t, at, rest, rate = 1, name = L.name) {
  const row = (c) => rowOf(c, t / (CLIPS[c].dur * rate) + a.shift);
  if (L.stage === 'go') {
    if (a.saw !== name + L.x0 || a.sawL !== L) { a.saw = name + L.x0; a.sawL = L; a.from = a.mix > 0.5 ? a.rowB : a.rowA; } // ostatnia klatka sprzed skoku
    const c = CLIPS[name], k = Math.min(1, L.t / IN);
    if (!c) { a.rowA = a.from; a.rowB = row(rest); a.mix = ease(Math.min(1, L.t / DO_STANIA)); } else { const f = c.row + 0.5 + (L.nag ? L.klatka : clamp(L.t / L.dur, 0, 1) * c.n); if (k < 1) { a.rowA = a.from; a.rowB = L.full > 0.5 || !c.low ? f : f + c.low; a.mix = k; } else { a.rowA = f; a.rowB = f + c.low; a.mix = c.low ? 1 - clamp(L.full, 0, 1) : 0; } }
    if (!L.back && !a.talk?.says) { a.open = Math.max(a.open ?? 0, 0.6 * clamp(1 - L.t / L.dur, 0, 1) + 0.1); a.brow = 1; }
  } else {
    const c = CLIPS[name], OUT = L.nag ? 0.42 : DO_STANIA, end = c ? c.row + 0.5 + (L.nag ? L.nag.R.od + L.nag.R.n : c.n + c.low) : row(rest); if (L.t < OUT) { a.rowA = end; a.rowB = row(rest); a.mix = ease(L.t / OUT); }
    else {
      const A = CLIPS[L.act], long = L.act === 'pick' ? 1.7 : 1.35, g = A && !L.back && L.t < OUT + long ? ease(clamp(Math.min((L.t - OUT) / 0.25, (OUT + long - L.t) / 0.3), 0, 1)) : 0; a.rowA = row(rest); a.rowB = !g ? a.rowA : L.act === 'pick' ? A.row + 0.5 + clamp((L.t - OUT) / long, 0, 1) * A.n : row(L.act); a.mix = g;
      if (g > 0.3 && !a.talk?.says) { const M = FACE[L.act] ?? [-1, 0, 0.45]; a.brow = M[0]; a.smile = Math.max(a.smile ?? 0, M[1]); a.open = Math.max(a.open ?? 0, M[2] * Math.abs(Math.sin(t * 11))); }
    }
  }
  // W skoku ciało jest odsunięte od początku układu, a shader obraca tułów i głowę wokół niego: skręt przechyliłby postać, więc na ten czas znika.
  if (L.stage === 'go' && L.d && !L.nag) { const k = Math.exp(-dt * 28); a.turn *= k; a.twist *= k; a.nod *= k; return; }
  const w = -wrap(Math.atan2(at.z - a.z, at.x - a.x) - a.ang); gaze(a, L.back ? 0 : Math.abs(w) < 2.2 ? w : 0, 0.04, dt * 1.6, 0.35);
}

// Potrącony (odskok.js, stan z ciałem w `L.c`): bezwładne ciało idzie do wiersza liczonego na żywo, potem złość i powrót na miejsce. Ustawia też (x, y, z, ang) obrazu.
// `krok(a, dt)` = stride z crowd.js: obrót w miejscu i dojście drobią nogami, a stopy się nie ślizgają.
export function lezyPose(a, L, dt, t, at, rest, krok) {
  const c = L.c, U = L.pad, N = nagrania(); a.y = c.y; a.play = null; a.inside = 0; a.sit = 0; if (a.gest) a.gest.w = a.gest.stale = 0;
  if (a.padl !== L) { wstal(a); a.padl = L; a.from = a.mix > 0.5 ? a.rowB : a.rowA; a.dx = a.x - (U?.root ?? c).x; a.dz = a.z - (U?.root ?? c).z; if (Math.hypot(a.dx, a.dz) > 0.6) a.dx = a.dz = 0; if (U) a.wiersz = N.wez(); Object.assign(a, { px: c.x, pz: c.z, speed: 0, was: 0, acc: 0, gait: 2, f: a.f ?? 0, pace: a.pace ?? 1.3, ox: 0, oz: 0, zlosc: 0 }); }
  const k = Math.exp(-dt * 6); a.dx *= k; a.dz *= k; const row = (n) => rowOf(n, t / CLIPS[n].dur + a.shift), zywy = a.wiersz >= 0 ? N.wiersz(a.wiersz) : row(rest);
  if (L.stage === 'pad') {
    const R = U.root; a.x = R.x + a.dx; a.z = R.z + a.dz; a.y = R.y; a.ang = R.ang; if (a.wiersz >= 0) N.wpisz(a.wiersz, U.kosci(KOSCI, 0, R, a.tall)); a.rowA = a.from; a.rowB = zywy; a.mix = Math.min(1, L.t / 0.1); const q = Math.exp(-dt * 20); a.turn *= q; a.twist *= q; a.nod *= q; a.wiotko = true;
    if (!a.talk?.says) { a.brow = U.etap === 'leci' ? 1 : -1; a.smile = 0; a.open = U.etap === 'leci' && L.t < 0.8 ? 0.8 : 0.15; } return;
  }
  a.wiotko = false; a.ang = c.ang; const v0 = a.clip; if (!(CLIPS[a.clip]?.stride > 0)) a.clip = a.woman ? 'walkW' : 'walkM'; a.x = c.x + a.dx; a.z = c.z + a.dz; a.rest = rest; a.swing = L.skret; krok(a, dt); a.clip = v0; const stoi = a.gait >= 1.98;
  if (L.stage === 'zly') {
    if (L.t < 0.3 && a.wiersz >= 0) { a.rowB = a.mix > 0.5 ? a.rowB : a.rowA; a.rowA = zywy; a.mix = ease(L.t / 0.3); } else if (a.wiersz >= 0) { N.oddaj(a.wiersz); a.wiersz = -1; }
    const g = L.acts.find((q) => L.t > q[1] && L.t < q[2] && CLIPS[q[0]] && (!/^z/.test(q[0]) || jest(q[0]))), w = g && !L.obraca && !(L.v > 0.4) ? 1 : 0; if (g) a.gestZ = g; a.zlosc = clamp(a.zlosc + (w ? 1 : -1) * dt * 3.6, 0, 1);
    if (a.zlosc > 0 && stoi && L.t > 0.3) { // kolejny gest wychodzi wprost z poprzedniego
      const q = a.gestZ, j = L.acts.indexOf(q), p = j > 0 && L.t - q[1] < 0.4 && a.zlosc > 0.99 ? L.acts[j - 1] : null, faza = (e) => rowOf(e[0], (L.t - e[1]) / CLIPS[e[0]].dur);
      a.rowA = p ? faza(p) : row(rest); a.rowB = faza(q); a.mix = p ? ease((L.t - q[1]) / 0.4) : ease(a.zlosc) * (j === L.acts.length - 1 ? clamp((q[2] - L.t) / 0.35, 0, 1) : 1);
    }
    a.brow = -1; a.smile = 0; if (!a.talk?.says) a.open = 0.5 * a.zlosc * Math.abs(Math.sin(t * 9.5) * Math.sin(t * 3.1)); const b = -wrap(Math.atan2(at.z - a.z, at.x - a.x) - a.ang); gaze(a, Math.abs(b) < 1.9 ? b : 0, 0.02, dt * 1.6, 0.4); return;
  }
  if (a.wiersz >= 0) { N.oddaj(a.wiersz); a.wiersz = -1; } a.brow = -0.5; gaze(a, 0, 0, dt, 0.3);
}
// Koniec upadku: wiersz wraca do puli, a mimika się wygładza. Można wołać zawsze.
export function wstal(a) { if (!a.padl) return; if (a.wiersz >= 0) nagrania().oddaj(a.wiersz); a.wiersz = -1; a.padl = null; a.wiotko = false; a.zlosc = 0; a.brow = 0; a.open = 0; }

// Stojący i siedzący w stałych miejscach: goście ogródków, obsada rozmów. Woła Crowd raz na klatkę.
export function startle(pool, F, dt, t, hosts, krok) {
  F.still.length = 0; if (!F.list.length && !pool.startled) return; pool.startled = 0; const P = F.at;
  for (const a of pool.actors) if (a.dodge !== undefined && a.live && !a.inside && (a.dodge || F.near(a) || (Math.abs(a.x - P.x) < 20 && Math.abs(a.z - P.z) < 20))) { a.r = 0.25; F.still.push(a); if (a.dodge) pool.startled++; }
  for (const a of F.still) {
    const c = a.dodge ? a.rest : a.clip; if (!c || FIXED.test(c)) continue; if (a.y < -1) { const l = underground().levels; a.floor = (x, z) => l.floor(x, z, a.y + 0.45); } else a.floor = null;
    if (!a.dodge) { if (!a.wlasny) { a.rest = CLIPS[c]?.low ? 'idle' : a.play ? a.play.own : c; a.v = 0; } a.age = a.who?.age; a.old = a.age > 0.74; }
    const sits = /^sit/.test(a.rest), on = F.step(a, 'dodge', dt, 0.27, { home: true, sits, led: a.grip === 8 }), L = a.dodge; if (L) pool.startled++; if (!L || L.stage === 'wait') { if (on) { a.play = null; a.clip = a.rest; a.rowA = a.rowB = rowOf(a.rest, t / (CLIPS[a.rest].dur * L_RATE(a)) + a.shift); a.mix = 0; } if (L?.slyszy) ogladaSie(a, P, dt); continue; }
    if (L.c) { a.v = 0; lezyPose(a, L, dt, t, P, a.rest, krok); L.view = [a.x, a.z]; a.x = L.c.x; a.z = L.c.z; continue; }
    const x = a.x, z = a.z; leapPose(a, L, dt, t, P, a.rest, L_RATE(a)); if (L.stage === 'go' && L.d) L.view = [L.ox, L.oz]; else L.view = null; if (a.grip === 8) for (const h of hosts) if (h.spot === a.spot) { h.x = x; h.z = z; h.ang = a.ang; }
  }
}
const L_RATE = (a) => 0.9 + 0.2 * (((a.shift % 1) + 1) % 1);
