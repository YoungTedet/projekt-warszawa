// Podjazd i rampa z desek na kantówkach, płyty ze sklejki na trawie i rurka na dachu murka; opis w ../spot-murek.js.
import { Carver } from './rzezbiarz.js';
import { SPOT, boardY, toWorld } from '../spot-murek.js';
import { markGround } from '../../world/grass.js';

const WOOD = [0xb08d5e, 0xa88457, 0xb99868, 0x9d7a4f, 0xb39161, 0xa6865c], BEAM = 0x7d6242, SCREW = 0x4b4a47;
export function spotMurek({ propMaterial }) {
  const q = new Carver(SPOT), { L, W, h, half, up, down, mat, rail } = SPOT, H = half, pick = (i) => WOOD[Math.abs(Math.floor(Math.sin(i * 12.9898) * 43758.5)) % WOOD.length];
  for (const [a, b] of [[L, up], [-L, down]]) {
    const dir = Math.sign(b - a), run = Math.abs(b - a), n = Math.round(run / 0.147), nx = [(dir * h) / Math.hypot(run, h), run / Math.hypot(run, h), 0];
    for (let i = 0; i < n; i++) { const u0 = a + (dir * run * i) / n, u1 = a + dir * ((run * (i + 1)) / n - 0.006), e = 0.012 * Math.sin(i * 7.7); q.face([[u0, boardY(u0) + 0.004, -H + e], [u1, boardY(u1) + 0.004, -H + e], [u1, boardY(u1) + 0.004, H + e], [u0, boardY(u0) + 0.004, H + e]], pick(i + a * 9), nx);
      for (const v of [-H + 0.12, 0, H - 0.12]) { const m = (u0 + u1) / 2, y = boardY(m) + 0.006; q.face([[m - 0.008, y, v - 0.008], [m + 0.008, y, v - 0.008], [m + 0.008, y, v + 0.008], [m - 0.008, y, v + 0.008]], SCREW, nx); } }
    for (const s of [-1, 1]) { // bok: krawędź desek, belka pod nimi, słupki i ciemne wnętrze
      const v = s * H, w = s * (H - 0.06), low = (u, d) => Math.max(0, boardY(u) - d), at = (t) => a + dir * run * t;
      q.face([[a, h - 0.035, v], [a, h, v], [b, 0, v]], 0x9a7a50, [0, 0, s]); q.face([[a, h - 0.035, w], [at(0.965), low(at(0.965), 0.035), w], [at(0.87), 0, w], [a, h - 0.16, w]], BEAM, [0, 0, s]);
      q.face([[a, h - 0.16, w - s * 0.05], [at(0.84), 0, w - s * 0.05], [a, 0, w - s * 0.05]], 0x2b241b, [0, 0, s]);
      for (const t of [0.03, 0.3, 0.57]) { const u = at(t); q.box(u - 0.045, u + 0.045, Math.min(w, w - s * 0.045), Math.max(w, w - s * 0.045), 0, low(u, 0.08), BEAM); }
    }
  }
  // Płyty ze sklejki na trawie: miękkie lądowanie nie hamuje kół.
  for (let i = 0; i < 2; i++) { const l = (down - mat) / 2, u0 = mat + i * l, c = i ? 0xa88a5f : 0x9c7f57; for (const [v0, v1] of [[-H, -0.006], [0.006, H]]) q.box(u0 + 0.005, u0 + l - 0.005, v0, v1, 0, 0.014, c); }
  // Blacha na styku desek z płytą i chodnikiem oraz rurka na trzech nogach.
  for (const s of [-1, 1]) q.box(Math.min(s * (L - 0.1), s * (L + 0.02)), Math.max(s * (L - 0.1), s * (L + 0.02)), -H, H, h, h + 0.006, 0x8f9496);
  const R = 0xb4b8b9, y = h + rail.h; q.bar([rail.a, y - 0.03, rail.v], [rail.b, y - 0.03, rail.v], 0.032, R);
  for (const u of [rail.a + 0.12, 0, rail.b - 0.12]) { q.bar([u, h, rail.v], [u, y - 0.04, rail.v], 0.026, R); q.box(u - 0.08, u + 0.08, rail.v - 0.08, rail.v + 0.08, h, h + 0.012, 0x8f9496); }
  // Ślad po technicznym przeznaczeniu: żaluzja i rewizja na boku murka.
  for (const s of [-1, 1]) { const f = s * (W - 0.07); q.box(-1.7, -0.7, Math.min(f, f + s * 0.02), Math.max(f, f + s * 0.02), 0.25, 0.68, 0x5f6362); for (let i = 0; i < 6; i++) q.box(-1.66, -0.74, Math.min(f, f + s * 0.032), Math.max(f, f + s * 0.032), 0.28 + i * 0.066, 0.31 + i * 0.066, 0x858a88); }
  markGround({ grass: [], lines: [], beds: [], cover: [[[[mat, -H], [up, -H], [up, H], [mat, H]].map(([u, v]) => toWorld(u, v))]] }); // źdźbła nie przebijają desek
  const m = q.mesh(propMaterial); m.name = 'spot przy Marszałkowskiej'; m.userData.lod = { at: 180, near: m.geometry, far: null }; return [m];
}
