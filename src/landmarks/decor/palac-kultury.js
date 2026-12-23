// Detale Pałacu Kultury: siatka okien, lizeny, loggie, attyki z obeliskami, zegar, kapitele, posągi i nocna iluminacja.
import { createFacadeMaterial } from '../../world/facade.js';
import * as THREE from 'three';
import { buildBuildings } from '../../world/buildings.js';
import { Carver } from './rzezbiarz.js';
import { iglica } from './iglica.js';
import { FRAME, U, V, Y, PORTICOS, SIDE, BUILT } from '../palac-kultury.js';

const RIB = 0xd2c7b1, TRIM = 0xdad0bb, DARK = 0x2b2723, GOLD = 0xb8995a, GREY = 0xa79a82;
const M = (d) => (d === 'S' || d === 'W' ? 1 : -1), alongU = (d) => d === 'E' || d === 'W', DIRS = ['E', 'N', 'W', 'S'];
const AXIS = (d) => (alongU(d) ? U : V), PLANE = (d, r) => (alongU(d) ? V : U) + M(d) * r;

// Fasada wieży z oświetleniem nocnym: fiolet na trzonie, ciepłe światło na dole i na koronie.
function litFacade() {
  const m = createFacadeMaterial(), base = m.onBeforeCompile;
  m.customProgramCacheKey = () => 'pkin-iluminacja';
  m.onBeforeCompile = (sh) => {
    base(sh);
    sh.fragmentShader = sh.fragmentShader.replace('#include <opaque_fragment>', `
      { float h = vWPos.y; vec3 warmL = vec3(1.0, 0.72, 0.42), violet = vec3(0.50, 0.40, 1.0);
        vec3 tint = mix(warmL * 0.55, violet, smoothstep(19., 30., h)); tint = mix(tint, warmL * 1.2, smoothstep(156., 164., h));
        // Reflektory stoją na dachach kolejnych pięter: jasno tuż nad nimi, ciemniej wyżej.
        float up = 0.26 + 0.55 * exp(-max(0., h - 20.) / 28.) + 0.45 * smoothstep(64., 67., h) * exp(-max(0., h - 66.) / 26.) + 0.6 * smoothstep(104., 114., h);
        float side = 0.72 + 0.28 * abs(vWNor.x);
        outgoingLight += uNight * uNight * uNight * tint * diffuseColor.rgb * up * side * (1. - 0.8 * gWin) * (vWNor.y > 0.6 ? 0.3 : 1.) * 0.62; }
      #include <opaque_fragment>`);
  };
  return m;
}

export function palacKultury() {
  const c = new Carver(FRAME);
  const box = (d, r, t0, t1, y0, y1, out, col) => { const p = PLANE(d, r), q = p + M(d) * out, a = AXIS(d); alongU(d) ? c.box(a + t0, a + t1, p - M(d) * 0.3, q, y0, y1, col, { bottom: out > 0.5 }) : c.box(p - M(d) * 0.3, q, a + t0, a + t1, y0, y1, col, { bottom: out > 0.5 }); };
  const win = (d, r, t, y0, y1, w, o) => c.win(d, PLANE(d, r), AXIS(d) + t, y0, y1, w, { out: 0.12, ...o });
  const dark = (d, r, t0, t1, y0, y1, out = 0.1) => c.panel(d, PLANE(d, r), AXIS(d) + t0, AXIS(d) + t1, y0, y1, DARK, null, out);
  const obelisk = (u, v, y, h, r = 0.55) => { c.box(u - r * 1.5, u + r * 1.5, v - r * 1.5, v + r * 1.5, y, y + h * 0.2, TRIM); c.taper(u, v, r, r * 0.34, y + h * 0.2, y + h * 0.86, TRIM); c.taper(u, v, r * 0.6, 0, y + h * 0.86, y + h, TRIM); };
  // Kartusz w attyce: schodkowe półkole ze zwieńczeniem, równoległe do ściany d.
  const crest = (d, r, t, y, w, h) => {
    const p = PLANE(d, r), a = AXIS(d) + t, P = (x, yy, o) => (alongU(d) ? [a + x, yy, p + o] : [p + o, yy, a + x]), n = 10;
    for (const s of [0.3, -0.3]) c.face(Array.from({ length: n + 1 }, (_, i) => { const q = Math.PI * (i / n), k = i % 2 ? 1 : 0.88; return P(-Math.cos(q) * (w / 2) * k, y + Math.sin(q) * h * k, s); }), TRIM, alongU(d) ? [0, 0, s] : [s, 0, 0]);
    for (let i = 0; i < n; i++) { const q = (j) => { const g = Math.PI * (j / n), k = j % 2 ? 1 : 0.88; return [-Math.cos(g) * (w / 2) * k, y + Math.sin(g) * h * k]; }, [x0, y0] = q(i), [x1, y1] = q(i + 1); c.face([P(x0, y0, -0.3), P(x1, y1, -0.3), P(x1, y1, 0.3), P(x0, y0, 0.3)], TRIM, alongU(d) ? [x0 + x1, 1, 0] : [0, 1, x0 + x1]); }
    const [cu, , cv] = P(0, 0, 0); c.taper(cu, cv, 0.45, 0.1, y + h * 0.9, y + h * 1.45, TRIM);
  };
  // Rząd palmet na krawędzi dachu od a do b.
  const palmettes = (a, b, y, step = 2.1, h = 1.25) => {
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.round(L / step), du = (b[0] - a[0]) / L, dv = (b[1] - a[1]) / L;
    for (let i = 0; i <= n; i++) {
      const u = a[0] + (b[0] - a[0]) * (i / n), v = a[1] + (b[1] - a[1]) * (i / n), big = i % 4 === 0 ? 1.45 : 1, w = 0.5 * big, H = h * big, P = (x, yy, o) => [u + du * x - dv * o, y + yy, v + dv * x + du * o];
      for (const s of [0.13, -0.13]) c.face([P(-w * 0.55, 0, s), P(w * 0.55, 0, s), P(w, H * 0.5, s), P(0, H, s), P(-w, H * 0.5, s)], TRIM, [-dv * s, 0, du * s]);
    }
  };
  const loop = (u0, u1, v0, v1, y, step, h) => { const P = [[u0, v0], [u1, v0], [u1, v1], [u0, v1]]; P.forEach((p, i) => palmettes(p, P[(i + 1) % 4], y, step, h)); };
  // Gzyms z konsolkami: rząd kostek pod wysuniętą płytą.
  const consoles = (d, r, t0, t1, y, step = 1.15) => { for (let t = t0 + step / 2; t < t1; t += step) box(d, r, t - 0.24, t + 0.24, y - 0.62, y, 0.62, TRIM); };

  // --- trzon ---
  const FL = 3.9, H = 21.6, MID = H - 1.3;
  for (const d of DIRS) {
    // Kondygnacje od 21 do 104 m: pięć osi w środku i po jednej w narożach.
    for (let y = 22; y < 103; y += FL) for (const t of [-16.6, -9.83, -4.92, 0, 4.92, 9.83, 16.6]) {
      const r = Math.abs(t) > 12 ? H : MID;
      win(d, r, t, y, y + 2.45, 1.9, { cols: 2 }); box(d, r, t - 1.15, t + 1.15, y - 0.24, y, 0.2, TRIM);
    }
    // Lizeny na całą wysokość oraz półkolumny z kulistymi zwieńczeniami do 55 m.
    for (const t of [-7.38, -2.46, 2.46, 7.38]) {
      box(d, MID, t - 0.78, t + 0.78, 20.9, 105, 0.42, RIB);
      const p = PLANE(d, MID + 0.5), a = AXIS(d) + t, [u, v] = alongU(d) ? [a, p] : [p, a];
      c.lathe(u, v, [[0.78, 20.9], [0.78, 53], [1.05, 53.4], [1.05, 54], [0.8, 54.5], [0.85, 55.2], [0.55, 56], [0, 56.3]], 10, TRIM);
    }
    for (const t of [-20.3, -12.6, 12.6, 20.3]) box(d, H, t - 0.75, t + 0.75, 20.9, 105, 0.24, RIB);
    // Pas pośredni i mała kondygnacja nad nim.
    box(d, H, -21.9, -10.6, 105, 105.9, 0.6, TRIM); box(d, H, 10.6, 21.9, 105, 105.9, 0.6, TRIM); box(d, MID, -11, 11, 105, 105.9, 0.8, TRIM);
    for (const t of [-16.6, -9.83, -4.92, 0, 4.92, 9.83, 16.6]) win(d, Math.abs(t) > 12 ? H : MID, t, 107.2, 109.4, 1.2);
    for (let t = -10.2; t <= 10.3; t += 1.02) box(d, MID, t - 0.16, t + 0.16, 106.2, 110.6, 0.2, RIB);
    box(d, H, -21.9, -10.6, 110.8, 111.8, 0.7, TRIM); box(d, H, 10.6, 21.9, 110.8, 111.8, 0.7, TRIM); box(d, MID, -11, 11, 110.8, 111.8, 0.9, TRIM);
    // Loggia tarasu widokowego (30. piętro, 114 m) i okna nad nią.
    for (const t of [-9.83, -4.92, 0, 4.92, 9.83]) {
      dark(d, MID, t - 1.45, t + 1.45, 112.4, 119.6); dark(d, MID, t - 1.2, t + 1.2, 120.8, 123.6);
      box(d, MID, t - 1.45, t + 1.45, 112.4, 113.6, 0.22, TRIM);
    }
    for (const t of [-7.38, -2.46, 2.46, 7.38]) box(d, MID, t - 0.75, t + 0.75, 111.8, 125, 0.45, RIB);
    for (const t of [-16.6, 16.6]) { // okna arkadowe w narożach
      dark(d, H, t - 1.1, t + 1.1, 113, 118.4);
      const p = PLANE(d, H) + M(d) * 0.1, a = AXIS(d) + t;
      c.face(Array.from({ length: 9 }, (_, i) => { const q = Math.PI * (i / 8), x = a - Math.cos(q) * 1.1, y = 118.4 + Math.sin(q) * 1.1; return alongU(d) ? [x, y, p] : [p, y, x]; }), DARK, alongU(d) ? [0, 0, M(d)] : [M(d), 0, 0]);
      dark(d, H, t - 0.7, t + 0.7, 121.6, 123);
      for (const o of [-3.2, -1.9, 1.9, 3.2]) box(d, H, t + o - 0.35, t + o + 0.35, 111.8, 125, 0.28, RIB);
    }
    // Gzyms główny z konsolkami, balustrada, kartusze i obeliski w narożach.
    box(d, H, -22, -10.6, 125, 126, 0.5, TRIM); box(d, H, 10.6, 22, 125, 126, 0.5, TRIM); box(d, MID, -11, 11, 125, 126, 0.7, TRIM);
    consoles(d, H, -22, -10.6, Y.main); consoles(d, H, 10.6, 22, Y.main); consoles(d, MID, -10.6, 10.6, Y.main);
    const yt = Y.main + 1.3;
    box(d, MID + 0.6, -12, 12, yt + 1.05, yt + 1.3, 0, TRIM); for (let t = -11.6; t <= 11.7; t += 0.8) box(d, MID + 0.6, t - 0.13, t + 0.13, yt, yt + 1.05, 0, TRIM);
    for (const t of [-16.6, 16.6]) { crest(d, H + 0.2, t, yt, 6.2, 3.6); box(d, H + 0.2, t - 4.6, t + 4.6, yt, yt + 1.1, 0.1, TRIM); }
  }
  for (const a of [-1, 1]) for (const b of [-1, 1]) for (const [p, q] of [[21.4, 21.4], [11.8, 21.4], [21.4, 11.8]]) obelisk(U + a * p, V + b * q, Y.main + 1.3, 8, 0.62);

  // --- baszty narożne ---
  for (const a of [-1, 1]) for (const b of [-1, 1]) {
    const cu = U + a * 26.45, cv = V + b * 23.1, hu = 8.85, hv = 8.9;
    for (const d of DIRS) {
      const mid = alongU(d) ? cu : cv, plane = alongU(d) ? cv + M(d) * hv : cu + M(d) * hu, inner = alongU(d) ? Math.sign(M(d)) !== b : Math.sign(M(d)) !== a;
      const seg = (t0, t1, y0, y1, out, col) => { const q0 = plane - M(d) * 0.2, q1 = plane + M(d) * out; alongU(d) ? c.box(mid + t0, mid + t1, q0, q1, y0, y1, col) : c.box(q0, q1, mid + t0, mid + t1, y0, y1, col); };
      for (const t of [-4.1, 0, 4.1]) {
        if (inner && t * (alongU(d) ? a : b) < 0) continue; // część schowana w trzonie
        for (let y = 22; y < 51; y += FL) { c.win(d, plane, mid + t, y, y + 2.45, 1.8, { cols: 2, out: 0.1 }); seg(t - 1.1, t + 1.1, y - 0.24, y, 0.2, TRIM); }
        c.win(d, plane, mid + t, 54, 55.3, 0.9, { out: 0.1 });
        c.panel(d, plane, mid + t - 1.15, mid + t + 1.15, 57.6, 62.2, DARK, null, 0.1); seg(t - 1.15, t + 1.15, 57.6, 58.6, 0.2, TRIM);
      }
      for (const t of [-2.05, 2.05]) { seg(t - 0.6, t + 0.6, 20.9, 52.4, 0.25, RIB); seg(t - 0.55, t + 0.55, 57.4, 63, 0.3, RIB); }
      seg(-8.9, 8.9, 52.6, 53.3, 0.4, TRIM); seg(-8.9, 8.9, 56.4, 57.2, 0.45, TRIM); seg(-8.9, 8.9, 63, 63.6, 0.35, TRIM);
      for (let t = -8.6; t < 8.7; t += 1.15) seg(t - 0.22, t + 0.22, Y.wing - 0.6, Y.wing, 0.6, TRIM);
      // attyka baszty
      const top = Y.wing + 1.2, off = plane + M(d) * 0.2, P = (x, yy, o) => (alongU(d) ? [mid + x, yy, off + o] : [off + o, yy, mid + x]);
      for (const s of [0.28, -0.28]) c.face(Array.from({ length: 11 }, (_, i) => { const q = Math.PI * (i / 10), k = i % 2 ? 1 : 0.86; return P(-Math.cos(q) * 3 * k, top + Math.sin(q) * 3.7 * k, s); }), TRIM, alongU(d) ? [0, 0, s] : [s, 0, 0]);
      seg(-5.2, 5.2, top, top + 1, 0.4, TRIM);
      for (const t of [-7.9, -6, -4.3, 4.3, 6, 7.9]) { const [u, , v] = P(t, 0, -0.3); obelisk(u, v, top, Math.abs(t) > 7 ? 5 : Math.abs(t) > 5 ? 3.4 : 4.6, 0.42); }
    }
  }

  // --- arkadowa kondygnacja, zegar, latarnia ---
  for (const d of DIRS) {
    const r = 8.7;
    for (const t of [-5.4, -2.7, 0, 2.7, 5.4]) {
      dark(d, r, t - 0.85, t + 0.85, 145.6, 150.4);
      const p = PLANE(d, r) + M(d) * 0.1, a = AXIS(d) + t;
      c.face(Array.from({ length: 9 }, (_, i) => { const q = Math.PI * (i / 8), x = a - Math.cos(q) * 0.85, y = 150.4 + Math.sin(q) * 0.85; return alongU(d) ? [x, y, p] : [p, y, x]; }), DARK, alongU(d) ? [0, 0, M(d)] : [M(d), 0, 0]);
      box(d, r, t - 0.85, t + 0.85, 145.6, 146.5, 0.3, TRIM);
      box(d, r, t - 0.55, t + 0.55, 133.5, 141.5, 0.14, RIB);
    }
    for (const t of [-8, 8]) box(d, r, t - 0.95, t + 0.95, 130.1, 155.4, 0.5, RIB);
    for (const [y, h, o] of [[142.6, 0.8, 0.7], [144.6, 0.6, 0.5], [153, 0.7, 0.6], [155.6, 0.6, 0.9]]) box(d, r, -8.9, 8.9, y, y + h, o, TRIM);
    for (let t = -8; t <= 8.1; t += 1.6) box(d, r, t - 0.3, t + 0.3, 153.7, 155.6, 0.45, TRIM);
    // Zegar o średnicy 6,3 m na wysokości 165 m.
    const q = 5.8, pl = (o) => PLANE(d, q) + M(d) * o, a = AXIS(d), at = (x, y, o) => (alongU(d) ? [a + x * -M(d), y, pl(o)] : [pl(o), y, a + x * M(d)]), out = alongU(d) ? [0, 0, M(d)] : [M(d), 0, 0];
    const disc = (R, o, col, wall) => c.face(Array.from({ length: 32 }, (_, i) => at(Math.cos((i / 32) * 6.2832) * R, 165 + Math.sin((i / 32) * 6.2832) * R, o)), col, out, wall && Array(32).fill(wall));
    disc(3.5, 0.12, 0x5b5145); disc(3.15, 0.18, 0xf1ead8, [0, 0, -2, 0.4]); disc(2.05, 0.22, 0xe4dcc8, [0, 0, -2, 0.4]);
    const hand = (ang, r0, r1, w, o, col = 0x221d18) => { const s = Math.sin(ang), k = Math.cos(ang); c.face([at(s * r0 - k * w, 165 + k * r0 + s * w, o), at(s * r0 + k * w, 165 + k * r0 - s * w, o), at(s * r1 + k * w * 0.6, 165 + k * r1 - s * w * 0.6, o), at(s * r1 - k * w * 0.6, 165 + k * r1 + s * w * 0.6, o)], col, out); };
    for (let i = 0; i < 12; i++) hand((i / 12) * 6.2832, 2.2, 2.95, 0.13, 0.26);
    const now = new Date(), min = now.getMinutes() / 60, hr = ((now.getHours() % 12) + min) / 12;
    hand(hr * 6.2832, -0.4, 1.75, 0.19, 0.3); hand(min * 6.2832, -0.5, 2.75, 0.13, 0.34);
    box(d, q, -6, 6, 169.6, 170.2, 0.35, TRIM); for (let t = -4.8; t <= 4.9; t += 1.2) box(d, q, t - 0.38, t + 0.38, 170.4, 174.4, 0.3, GREY);
    for (const t of [-5.2, 5.2]) box(d, q, t - 0.6, t + 0.6, Y.arcade, 170, 0.25, RIB);
  }
  for (const a of [-1, 1]) for (const b of [-1, 1]) { obelisk(U + a * 8.6, V + b * 8.6, Y.arcade, 6, 0.55); obelisk(U + a * 6.2, V + b * 6.2, Y.clock, 2.6, 0.22); }
  iglica(c, U, V);

  // --- niskie skrzydła i pawilony ---
  const wall = (d, plane, t0, t1, pitch = 5.4) => { // dwie kondygnacje: wysokie okna i małe pod gzymsem
    const n = Math.max(1, Math.round((t1 - t0) / pitch));
    for (let i = 0; i < n; i++) {
      const t = t0 + ((i + 0.5) * (t1 - t0)) / n;
      c.win(d, plane, t, 3, 11.4, 2.1, { rows: 3, cols: 2, out: 0.12 }); c.win(d, plane, t, 13.8, 15.5, 1.5, { cols: 2, out: 0.12 });
      const f = (x0, x1, y0, y1, o) => (alongU(d) ? c.box(x0, x1, plane - M(d) * 0.1, plane + M(d) * o, y0, y1, TRIM) : c.box(plane - M(d) * 0.1, plane + M(d) * o, x0, x1, y0, y1, TRIM));
      f(t - 1.5, t + 1.5, 11.5, 12, 0.35); f(t - 1.4, t + 1.4, 2.6, 2.95, 0.25);
    }
    const f = (y0, y1, o) => (alongU(d) ? c.box(t0 - 1, t1 + 1, plane - M(d) * 0.1, plane + M(d) * o, y0, y1, TRIM) : c.box(plane - M(d) * 0.1, plane + M(d) * o, t0 - 1, t1 + 1, y0, y1, TRIM));
    f(12.7, 13, 0.14); f(17.2, 18.35, 0.75);
    for (let t = t0; t <= t1; t += 1.2) alongU(d) ? c.box(t - 0.22, t + 0.22, plane, plane + M(d) * 0.55, 16.6, 17.2, TRIM) : c.box(plane, plane + M(d) * 0.55, t - 0.22, t + 0.22, 16.6, 17.2, TRIM);
  };
  for (const [a, b] of [[-112.4, -81.6], [76.6, 107.4]]) { wall('E', -85.6, a, b); wall('W', 85.3, a, b); }
  wall('E', -35.4, -60, -26); wall('E', -35.4, 25, 61); wall('W', 48, -111, -79); wall('W', 48.1, 74, 108);
  wall('E', -49.4, -111, -79); wall('E', -50.2, 75, 107.5);
  wall('N', -77.9, -47, -20); wall('N', -77.9, 19, 46); wall('S', 73.7, -47, -20); wall('S', 72.95, 19, 46);
  for (const [u0, u1] of [[-122, -73], [68, 118]]) for (const [v0, v1] of [[-81, -56], [53, 79]]) loop(u0, u1, v0, v1, 23.5);
  loop(-70, -36, -16, 15, 30); loop(33, 64, -16, 15, 30);
  for (const [t0, t1] of [[-66, -38], [37, 61]]) for (const d of ['E', 'W']) for (let t = t0; t <= t1; t += 4.6) { c.win(d, d === 'E' ? -16 : 15, t, 19.6, 22, 1.6, { cols: 2, out: 0.1 }); c.win(d, d === 'E' ? -16 : 15, t, 24, 26, 1.4, { cols: 2, out: 0.1 }); }

  // --- portyk główny, małe portyki, kapitele ---
  const capital = (u, v, r, y) => { c.lathe(u, v, [[r * 0.98, y - 1.5], [r * 1.02, y - 1.3], [r * 1.12, y - 0.9], [r * 1.38, y - 0.3]], 14, TRIM); c.box(u - r * 1.4, u + r * 1.4, v - r * 1.4, v + r * 1.4, y - 0.32, y, TRIM, { bottom: true }); };
  const plinth = (u, v, r, y) => { c.box(u - r * 1.35, u + r * 1.35, v - r * 1.35, v + r * 1.35, y, y + 0.3, TRIM); c.lathe(u, v, [[r * 1.3, y + 0.3], [r * 1.3, y + 0.5], [r * 1.05, y + 0.72]], 14, TRIM); };
  for (let i = 0; i < 10; i++) { capital(-20.9 + i * 4, -51.2, 0.78, 14.2); plinth(-20.9 + i * 4, -51.2, 0.78, 1.1); }
  for (let i = 0; i < 9; i++) { const t = -18.9 + i * 4; c.win('E', -45.4, t, 1.1, 5.2, 2.4, { cols: 2, out: 0.1 }); c.win('E', -45.4, t, 6.2, 12.6, 2.4, { rows: 2, cols: 2, out: 0.1 }); }
  c.box(-23.9, 18.1, -53.35, -52.8, 15.1, 15.4, TRIM);
  for (let t = -23; t < 17.6; t += 1.1) c.box(t - 0.2, t + 0.2, -53.4, -52.8, 17.9, 18.6, TRIM);
  palmettes([-13.5, -46.5], [10.6, -46.5], 25.2, 1.9, 1.4);
  { // herb nad wejściem
    const y = 19.4, uu = -2.9, vv = -52.6; c.taper(uu, vv, 2.6, 1.4, y, y + 2.6, TRIM, 0.5, 0.35); c.taper(uu, vv, 1.4, 0.3, y + 2.6, y + 3.6, TRIM, 0.35, 0.2);
    for (const s of [-1, 1]) c.taper(uu + s * 3.6, vv, 1.4, 0.3, y, y + 1.4, TRIM, 0.4, 0.2);
  }
  for (const [u, v, d] of PORTICOS) {
    for (const o of [-4.7, -1.75, 1.75, 4.7]) { capital(u + o, v - d * 1.1, 0.6, 9.6); plinth(u + o, v - d * 1.1, 0.6, 0.36); }
    for (const o of [-3.2, 0, 3.2]) c.win(d < 0 ? 'E' : 'W', v - d * 5, u + o, 0.4, 7.6, 2, { rows: 2, cols: 2, out: 0.14 });
  }
  for (const [u, d] of SIDE) for (let i = 0; i < 7; i++) {
    const v = -76.4 + i * 3.1; capital(u - d, v, 0.62, 9.6); plinth(u - d, v, 0.62, 0.36);
    if (i < 6) c.win(d > 0 ? 'S' : 'N', u - d * 4, v + 1.55, 0.4, 7.6, 1.7, { rows: 2, cols: 2, out: 0.14 });
  }
  // Siedzące posągi po bokach schodów: cokół jest bryłą, postać zwartą masą.
  for (const u of [-26.2, 20.4]) {
    c.box(u - 1.05, u + 1.05, -55.4, -53.6, 2.2, 4.1, GREY); c.box(u - 1.15, u + 1.15, -53.9, -53.3, 2.2, 5.4, GREY);
    c.taper(u, -54.5, 0.95, 0.62, 4, 6, GREY, 0.7, 0.42); c.box(u - 0.72, u + 0.72, -56.4, -54.6, 3.5, 4.3, GREY); c.box(u - 0.7, u + 0.7, -56.5, -55.8, 2.2, 4.2, GREY);
    c.lathe(u, -54.5, [[0.18, 5.9], [0.36, 6.2], [0.42, 6.6], [0.34, 7], [0, 7.2]], 10, GREY);
  }
  // Ściany brył jeszcze raz, w tych samych punktach, z materiałem iluminacji (LessEqual: wygrywa siatka rysowana później).
  const mat = litFacade(), out = [c.mesh(mat)], skin = BUILT.length && buildBuildings({ buildings: BUILT }).geometry;
  if (skin) { const m = new THREE.Mesh(skin, mat); m.renderOrder = 1; m.receiveShadow = true; out.push(m); }
  return out;
}
