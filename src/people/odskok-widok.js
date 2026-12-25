// Widok odskoku: klatki postaci w kolejnych etapach (odskok.js) i przegląd osób stojących w stałych miejscach.
// Postać z polem `dodge` (null albo stan) zgłasza się tym do odskakiwania; kto ją prowadzi, ma ją pominąć, dopóki `dodge` nie wróci do null.
import { CLIPS, rowOf } from './human.js';
import { gaze } from './rozmowa.js';
import { underground } from '../underground/plan.js';

const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), ease = (k) => k * k * (3 - 2 * k), IN = 0.08, OUT = 0.28;
const FACE = { laugh: [0, 1, 0.5], clap: [0, 1, 0.15], phew: [1, 0, 0.3], gape: [1, 0, 0.35], pick: [1, 0, 0], shoo: [-1, 0, 0.3] }; // brwi, uśmiech, usta przy geście
const FIXED = /^(lotus|lean|hug|lie|guitar|barista|ride|scoot|drive|car)/;

// Klatki jednej postaci. (x, z, ang) ustawia wołający; `rest` = ruch, z którego przyszła i do którego wraca, `rate` = jego tempo (dur · rate).
export function leapPose(a, L, dt, t, at, rest, rate = 1, name = L.name) {
  const row = (c) => rowOf(c, t / (CLIPS[c].dur * rate) + a.shift);
  if (L.stage === 'go') {
    if (a.saw !== name + L.x0 || a.sawL !== L) { a.saw = name + L.x0; a.sawL = L; a.from = a.mix > 0.5 ? a.rowB : a.rowA; } // ostatnia klatka sprzed skoku
    const c = CLIPS[name], k = Math.min(1, L.t / IN);
    if (!c) { a.rowA = a.from; a.rowB = row(rest); a.mix = ease(Math.min(1, L.t / OUT)); } else { const f = c.row + 0.5 + clamp(L.t / L.dur, 0, 1) * c.n; if (k < 1) { a.rowA = a.from; a.rowB = L.full > 0.5 || !c.low ? f : f + c.low; a.mix = k; } else { a.rowA = f; a.rowB = f + c.low; a.mix = c.low ? 1 - clamp(L.full, 0, 1) : 0; } }
    if (!L.back && !a.talk?.says) { a.open = Math.max(a.open ?? 0, 0.6 * clamp(1 - L.t / L.dur, 0, 1) + 0.1); a.brow = 1; }
  } else {
    const c = CLIPS[name], end = c ? c.row + 0.5 + c.n + c.low : row(rest); if (L.t < OUT) { a.rowA = end; a.rowB = row(rest); a.mix = ease(L.t / OUT); }
    else {
      const A = CLIPS[L.act], long = L.act === 'pick' ? 1.7 : 1.35, g = A && !L.back && L.t < OUT + long ? ease(clamp(Math.min((L.t - OUT) / 0.25, (OUT + long - L.t) / 0.3), 0, 1)) : 0; a.rowA = row(rest); a.rowB = !g ? a.rowA : L.act === 'pick' ? A.row + 0.5 + clamp((L.t - OUT) / long, 0, 1) * A.n : row(L.act); a.mix = g;
      if (g > 0.3 && !a.talk?.says) { const M = FACE[L.act] ?? [-1, 0, 0.45]; a.brow = M[0]; a.smile = Math.max(a.smile ?? 0, M[1]); a.open = Math.max(a.open ?? 0, M[2] * Math.abs(Math.sin(t * 11))); }
    }
  }
  // W skoku ciało jest odsunięte od początku układu, a shader obraca tułów i głowę wokół niego: skręt przechyliłby postać, więc na ten czas znika.
  if (L.stage === 'go' && L.d) { const k = Math.exp(-dt * 28); a.turn *= k; a.twist *= k; a.nod *= k; return; }
  const w = -wrap(Math.atan2(at.z - a.z, at.x - a.x) - a.ang); gaze(a, L.back ? 0 : Math.abs(w) < 2.2 ? w : 0, 0.04, dt * 1.6, 0.35);
}

// Stojący i siedzący w stałych miejscach: goście ogródków, obsada rozmów. Woła Crowd raz na klatkę.
export function startle(pool, F, dt, t, hosts) {
  F.still.length = 0; if (!F.list.length && !pool.startled) return; pool.startled = 0; const P = F.at;
  for (const a of pool.actors) if (a.dodge !== undefined && a.live && !a.inside && (a.dodge || F.near(a) || (Math.abs(a.x - P.x) < 20 && Math.abs(a.z - P.z) < 20))) { a.r = 0.25; F.still.push(a); if (a.dodge) pool.startled++; }
  for (const a of F.still) {
    const c = a.dodge ? a.rest : a.clip; if (!c || FIXED.test(c)) continue; if (a.y < -1) { const l = underground().levels; a.floor = (x, z) => l.floor(x, z, a.y + 0.45); } else a.floor = null;
    if (!a.dodge) { if (!a.wlasny) { a.rest = CLIPS[c]?.low ? 'idle' : a.play ? a.play.own : c; a.v = 0; } a.age = a.who?.age; a.old = a.age > 0.74; }
    const sits = /^sit/.test(a.rest), on = F.step(a, 'dodge', dt, 0.27, { home: true, sits, led: a.grip === 8 }), L = a.dodge; if (L) pool.startled++; if (!L || L.stage === 'wait') { if (on) { a.play = null; a.clip = a.rest; a.rowA = a.rowB = rowOf(a.rest, t / (CLIPS[a.rest].dur * L_RATE(a)) + a.shift); a.mix = 0; } continue; }
    const x = a.x, z = a.z; leapPose(a, L, dt, t, P, a.rest, L_RATE(a)); if (L.stage === 'go' && L.d) L.view = [L.ox, L.oz]; else L.view = null; if (a.grip === 8) for (const h of hosts) if (h.spot === a.spot) { h.x = x; h.z = z; h.ang = a.ang; }
  }
}
const L_RATE = (a) => 0.9 + 0.2 * (((a.shift % 1) + 1) % 1);
