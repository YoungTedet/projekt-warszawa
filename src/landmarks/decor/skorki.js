// Siatki i shader skórek elewacji (dane: ../skorki.js) oraz wspólne szkło landmarków. Jedna siatka na budynek, jeden materiał.
import * as THREE from 'three';
import { NOISE } from '../../world/noise.js';
import { SKINS, MODE } from '../skorki.js';

let shared;
// Atrybuty: color = rama lub płyta, aGlass = szkło, aSkin = (u, v, tryb, ziarno), aSpec = (lo, hi, fx, gap).
export function skinMaterial(worldUniforms) {
  if (shared) return shared;
  const m = shared = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, shadowSide: THREE.DoubleSide });
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, worldUniforms);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>
      attribute vec3 aGlass; attribute vec4 aSkin, aSpec; varying vec3 vGlass, vP, vN; varying vec2 vUv2; flat varying vec2 vKind; flat varying vec4 vSpec;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
      vGlass = aGlass; vP = position; vN = normal; vUv2 = aSkin.xy; vKind = aSkin.zw; vSpec = aSpec;`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vGlass, vP, vN; varying vec2 vUv2; flat varying vec2 vKind; flat varying vec4 vSpec;
      uniform float uNight; uniform vec3 uSkyTop, uSkyLow;
      ${NOISE}
      float h21(vec2 p){ p = fract(p * vec2(0.1031, 0.1173)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x * 7.13); }
      float band(float x, float a, float b, float w){ return smoothstep(a - w, a + w, x) - smoothstep(b - w, b + w, x); }
      float line(float x, float h, float w){ float d = abs(x - floor(x + 0.5)); return clamp((h + w - d) / (2. * w), 0., 1.) * min(1., h / w * 1.6); }
      float gGlassy, gLitUp, gRefl; vec3 gTilt, gRoom; float gRoomOn;
      // Hol za szkłem: promień wzroku trafia w podłogę, sufit albo ścianę tylną; po drodze mija okrągłe słupy. q = (metry wzdłuż ściany, metry od ziemi).
      vec3 hall(vec2 q, vec3 d, float H, vec3 wall, float seed, float px) {
        float D = 7.5 + 3. * fract(seed * 7.1), tb = D / max(d.z, 0.02), ty = d.y > 0. ? (H - q.y) / max(d.y, 1e-3) : q.y / max(-d.y, 1e-3), t = min(tb, ty);
        vec3 p = vec3(q, 0.) + d * t; float soft = 0.02 + px * 1.5; vec3 c;
        if (tb < ty) { // ściana tylna: płyty, ciemniejsze wejścia do wind, jasna recepcja
          float k = p.x / 13. + seed * 3., i = floor(k), f = fract(k); c = wall * (0.72 + 0.3 * h21(vec2(floor(p.x / 1.6), floor(p.y / 1.5)) + seed));
          c *= 1. - 0.25 * band(fract(p.x / 1.6), 0., 0.02, soft * 0.4);
          float lift = band(f, 0.12, 0.42, 0.01) * step(p.y, 2.7) * step(h21(vec2(i, seed)), 0.6); c = mix(c, vec3(0.16, 0.15, 0.14) * (1. + 1.5 * band(fract(f * 10.), 0.1, 0.9, 0.05)), lift);
          float desk = band(f, 0.55, 0.88, 0.01) * step(0.5, h21(vec2(i, seed + 4.))); c = mix(c, vec3(0.85, 0.62, 0.38), desk * band(p.y, 0., 1.15, 0.03)); c += vec3(0.5, 0.36, 0.2) * desk * exp(-pow((p.y - 2.6) / 0.9, 2.)) * 0.6;
          c *= 0.42 + 0.5 * smoothstep(0., H, p.y);
        } else if (d.y > 0.) { // sufit z liniami światła
          vec2 g = vec2(p.x / 3.6, p.z / 3.); c = vec3(0.34, 0.335, 0.32); vec2 gf = abs(fract(g) - 0.5); float s2 = 0.03 + min(0.3, px * t * 0.8);
          c += vec3(1.7, 1.55, 1.3) * (1. - smoothstep(0.045, 0.045 + s2, gf.y)) * (1. - smoothstep(0.36, 0.36 + s2, gf.x)) * (0.045 / (0.045 + s2 * 0.5) + 0.1);
        } else { vec2 g = p.xz / 1.2; c = vec3(0.40, 0.38, 0.35) * (0.86 + 0.22 * h21(floor(g) + seed)); c += vec3(0.55, 0.5, 0.42) * exp(-pow((fract(p.x / 2.4) - 0.5) * 3., 2.)) * 0.22; c *= 0.75 + 0.6 * exp(-p.z * 0.5); }
        float tc = 2.6 / max(d.z, 0.05); if (tc < t) { float cx = (q.x + d.x * tc) / 7.2 + fract(seed * 5.) , cf = (fract(cx) - 0.5) * 7.2, w = 0.42; float on = 1. - smoothstep(w, w + soft, abs(cf)); c = mix(c, vec3(0.40, 0.39, 0.37) * (0.35 + 0.65 * sqrt(max(0., 1. - cf * cf / (w * w)))), on); }
        return c;
      }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      float mode = floor(vKind.x + 0.5), seed = vKind.y;
      vec2 uv = vUv2, cell = floor(uv), f = uv - cell, fw = fwidth(uv), w = clamp(fw * 0.75, vec2(0.0004), vec2(0.25));
      float det = 1. - smoothstep(0.35, 0.95, max(fw.x, fw.y)), detY = 1. - smoothstep(0.35, 0.95, fw.y);
      vec3 panel = diffuseColor.rgb, pane = vGlass; float win = 0., rnd = 0.5, area = 0.5; gTilt = vec3(0.); gRefl = 1.; gLitUp = 0.; gRoomOn = 0.; gRoom = vec3(0.);
      float lo = vSpec.x, hi = vSpec.y, fx = vSpec.z, gap = vSpec.w;
      panel *= 0.90 + 0.18 * nFbm(vec2(vP.x + vP.z, vP.y) * vec2(0.3, 0.12));
      if (mode < 0.5) { // szkło kurtynowe
        rnd = h21(cell + seed * 917.); area = (hi - lo) * (1. - 2. * fx);
        win = mix(mix(area, band(f.y, lo, hi, w.y) * (1. - 2. * fx), detY), band(f.x, fx, 1. - fx, w.x) * band(f.y, lo, hi, w.y), det);
      } else if (mode < 1.5) { // wstęgi okien z pojedynczymi pełnymi polami
        rnd = h21(cell + seed * 917.); float full = step(rnd, gap); area = (hi - lo) * (1. - gap);
        win = mix(mix(area, band(f.y, lo, hi, w.y) * (1. - gap), detY), band(f.y, lo, hi, w.y) * band(f.x, fx, 1. - fx, w.x) * (1. - full), det);
        panel *= 1. - 0.18 * line(uv.x * 0.5, 0.012, w.x) * det - 0.16 * max(band(f.y, lo - 0.05, lo, w.y), band(f.y, hi, hi + 0.04, w.y)) * detY;
      } else if (mode < 2.5) { // pojedyncze okna w płytach
        rnd = h21(cell + seed * 917.); area = (hi - lo) * (1. - 2. * fx);
        float mid = 1. - band(f.x, 0.485, 0.515, w.x);
        win = mix(area, band(f.x, fx, 1. - fx, w.x) * band(f.y, lo, hi, w.y) * mid, det);
        panel *= 1. - 0.16 * max(line(uv.x, 0.012, w.x), line(uv.y, 0.014, w.y)) * det;
      } else if (mode < 3.5) { // Złota 44, żagiel: poziome pasy, okna zmieniają wysokość co kilka pól
        float seg = floor(uv.x * 0.45 + h21(vec2(cell.y, seed)) * 9.), k = h21(vec2(seg, cell.y) + seed * 77.);
        float a = k < 0.33 ? 0.12 : k < 0.66 ? 0.30 : 0.42, b = a + (k < 0.5 ? 0.42 : 0.36); rnd = h21(cell + seed * 917.);
        win = mix(0.40, band(f.y, a, b, w.y), detY); win *= mix(1., 1. - line(uv.x, 0.03, w.x), det);
        panel *= 1. - 0.10 * line(uv.y * 2., 0.012, w.y * 2.) * detY;
      } else if (mode < 4.5) { // Złota 44, trzon: pionowe pasy o skokowo zmiennej długości
        float run = floor(uv.y / 5. + h21(vec2(cell.x, seed)) * 7.), k = h21(vec2(cell.x * 1.7, run) + seed * 31.); rnd = h21(cell + seed * 917.);
        win = mix(0.55, step(0.45, k), 1. - smoothstep(0.5, 1.1, fw.x)); win *= mix(1., 1. - max(line(uv.y, 0.035, w.y), line(uv.x, 0.03, w.x)), det);
        panel *= 1. - 0.10 * line(uv.y, 0.012, w.y) * detY;
      } else if (mode < 5.5) { // płyty kamienne lub blaszane, u dołu witryny do wysokości lo metrów
        float row = floor(uv.y); vec2 q = vec2(uv.x + 0.5 * mod(row, 2.) * gap, uv.y); rnd = h21(floor(q) + seed * 917.);
        panel *= mix(1., (0.90 + 0.20 * rnd) * (1. - 0.30 * max(line(q.x, 0.010, w.x), line(q.y, 0.018, w.y))), det);
        if (vP.y < lo) { float s = uv.x * 0.42, sw = max(fwidth(s) * 0.75, 0.0005); rnd = h21(vec2(floor(s), 5.) + seed * 91.);
          win = band(vP.y, 0.28, lo - 0.45, fwidth(vP.y)) * mix(0.9, 1. - line(s, 0.028, sw), 1. - smoothstep(0.3, 0.9, sw)); panel = mix(vec3(0.10, 0.105, 0.11), panel * 0.55, step(lo - 0.45, vP.y)); }
      } else if (mode > 6.5) { // hol w przyziemiu: lo = wysokość pasa, hi = przęsło w metrach, fx = pół ramy, gap = nadproże w metrach
        float H = lo, y = uv.y, my = max(fw.y * 0.75, 0.002), mx = w.x, u = uv.x * hi; vec3 Nw = normalize(vN), Tw = vec3(-Nw.z, 0., Nw.x), D3 = normalize(vP - cameraPosition);
        float post = 1. - band(f.x, fx, 1. - fx, mx), rail = max(1. - smoothstep(0.035, 0.035 + my, abs(y - 2.55)), 1. - smoothstep(0.03, 0.03 + my, abs(y - 0.12))), half2 = 1. - smoothstep(0.012, 0.012 + mx, abs(f.x - 0.5)) ;
        win = (1. - post) * (1. - max(rail, half2 * 0.8)) * step(y, H - gap);
        gRoom = hall(vec2(u, max(y, 0.)), vec3(dot(D3, Tw), D3.y, max(0.02, -dot(D3, Nw))), H - gap * 0.5, vGlass, seed, fw.x * hi); gRoomOn = 1.;
        panel = mix(panel, vec3(0.06, 0.065, 0.07), max(rail, half2 * 0.8) * (1. - post) * step(y, H - gap)); panel *= 1. - 0.25 * (1. - smoothstep(0., 0.05 + my, abs(y - (H - gap)))) ;
        pane = vec3(0.02); rnd = h21(cell + seed * 91.); gRefl = 0.6;
      } else { // siatka trójkątów dachu Złotych Tarasów (współrzędne w metrach powierzchni rozwiniętej)
        vec2 t = vec2(uv.x - uv.y * 0.57735, uv.y * 1.1547) / 2.15, tc = floor(t), tf = t - tc; float up = step(1., tf.x + tf.y);
        vec2 tw = clamp(fwidth(t) * 0.75, vec2(0.0004), vec2(0.4)); float sw = clamp(fwidth(t.x + t.y) * 0.75, 0.0004, 0.4), fade = 1. - smoothstep(0.25, 0.8, max(sw, max(tw.x, tw.y)));
        float net = max(max(line(t.x, 0.022, tw.x), line(t.y, 0.022, tw.y)), line(t.x + t.y, 0.022, sw));
        rnd = h21(tc * 1.31 + up * 17.); win = 1. - net * mix(0.45, 1., fade) * 0.92; det = fade;
        // węzły z jasnymi okuciami
        vec2 near = abs(t - floor(t + 0.5)); panel = mix(panel, vec3(0.62), (1. - smoothstep(0.035, 0.05 + tw.x, length(near))) * fade);
        gTilt = (vec3(rnd, h21(tc + up * 5. + 9.), h21(tc * 2.3 + up)) - 0.5) * 0.15 * mix(0.35, 1., fade); gRefl = 1.2;
        pane *= 0.55 + 0.9 * nFbm(vP.xz * 0.045); gLitUp = (0.05 + 0.34 * pow(nFbm(vP.xz * 0.11 + 3.), 2.)) * mix(1.5, 0.45, smoothstep(2., 24., vP.y)) * mix(1., 0.55 + 0.9 * rnd, fade);
      }
      pane *= mix(1., 0.72 + 0.56 * rnd, det);
      if (mode < 5.5) {
        gTilt = (vec3(rnd, h21(cell + 7.7), 0.5) - 0.5) * 0.055 * det;
        float zone = h21(vec2(cell.y, floor(cell.x / 6.)) + seed * 431.), on = mode < 1.5 ? step(0.60, zone * 0.65 + rnd * 0.35) : step(0.68, rnd);
        if (mode > 4.5) on = step(0.12, rnd);
        gLitUp = mix(0.24, on * (0.35 + 0.65 * fract(rnd * 17.3)), max(det, step(4.5, mode)));
        pane = mix(pane, vec3(0.42, 0.41, 0.38) * (0.6 + 0.5 * rnd), step(0.86, fract(rnd * 7.7)) * 0.45 * det * (1. - step(4.5, mode))); // rolety
      }
      diffuseColor.rgb = mix(panel, pane, win); gGlassy = win;`)
      .replace('#include <opaque_fragment>', `
      vec3 V = normalize(vP - cameraPosition), N = normalize(vN); if (dot(N, V) > 0.) N = -N;
      vec3 R = reflect(V, normalize(N + gTilt)); float fres = 0.12 + 0.88 * pow(1. - clamp(dot(-V, N), 0., 1.), 4.);
      vec3 refl = mix(uSkyLow, uSkyTop, smoothstep(0., 0.6, R.y));
      refl = mix(refl, vec3(dot(uSkyLow, vec3(0.34))) * 1.05, smoothstep(0.02, 0.22, R.y) * 0.38 * smoothstep(0.46, 0.72, nFbm(R.xz / (abs(R.y) + 0.25) * 1.4)) * (1. - uNight));
      refl = mix(uSkyLow * (0.30 + 0.25 * nVal(vec2(atan(R.z, R.x) * 14., 1.))), refl, smoothstep(-0.05, 0.12, R.y));
      float grey = dot(refl, vec3(0.30, 0.55, 0.15)); // przyciemniane szkło: odbicie chłodne, ale mniej nasycone niż niebo
      float dome = step(5.5, vKind.x) * step(vKind.x, 6.5); refl = mix(refl, vec3(grey), 0.42) * mix(vec3(0.80, 0.86, 0.88), vec3(0.52, 0.67, 0.63), dome) * mix(1., 0.62 + 0.76 * fract(gTilt.x * 91.7), dome * 0.8);
      if (gRoomOn > 0.5) outgoingLight = mix(outgoingLight, gRoom * mix(0.05 + 0.30 * dot(uSkyLow, vec3(0.30, 0.55, 0.15)), 0.62, uNight), gGlassy);
      outgoingLight = mix(outgoingLight, refl, gGlassy * clamp((fres + 0.14) * gRefl, 0., 0.9));
      vec3 warm = mix(vec3(1.0, 0.62, 0.30), vec3(0.95, 0.86, 0.70), step(0.45, fract(seed * 13.7)));
      outgoingLight += gLitUp * gGlassy * uNight * warm * 0.85;
      #include <opaque_fragment>`);
  };
  return m;
}

// Bufor wierzchołków skórki. quad(): cztery narożniki [x, y, z] w kolejności lewy dół, lewa góra, prawa góra, prawy dół (patrząc z zewnątrz).
export class SkinMesh {
  constructor() { this.p = []; this.n = []; this.c = []; this.g = []; this.s = []; this.k = []; this.i = []; }
  vert(p, n, u, v, o) { this.p.push(...p); this.n.push(...n); this.c.push(o.pc.r, o.pc.g, o.pc.b); this.g.push(o.gc.r, o.gc.g, o.gc.b); this.s.push(u, v, o.mode, o.seed ?? 0); this.k.push(o.lo ?? 0.1, o.hi ?? 0.95, o.fx ?? 0.03, o.gap ?? 0); return this.p.length / 3 - 1; }
  tri(a, b, c) { this.i.push(a, b, c); }
  build(mat, name) {
    const g = new THREE.BufferGeometry(), F = THREE.Float32BufferAttribute;
    g.setAttribute('position', new F(this.p, 3)); g.setAttribute('normal', new F(this.n, 3)); g.setAttribute('color', new F(this.c, 3));
    g.setAttribute('aGlass', new F(this.g, 3)); g.setAttribute('aSkin', new F(this.s, 4)); g.setAttribute('aSpec', new F(this.k, 4)); g.setIndex(this.i); g.computeBoundingSphere();
    const m = new THREE.Mesh(g, mat); m.name = name; m.receiveShadow = true; return m;
  }
}
export const look = (o) => ({ ...o, pc: new THREE.Color(o.panel), gc: new THREE.Color(o.glass ?? 0x304050) });

const pts = (f) => { const o = []; for (let i = 0; i < f.length; i += 2) o.push([f[i] / 100, f[i + 1] / 100]); return o; };
const OFF = 0.06;

export default function skorki({ worldUniforms }) {
  const mat = skinMaterial(worldUniforms), meshes = new Map();
  for (const s of SKINS) {
    if (!meshes.has(s.g)) meshes.set(s.g, new SkinMesh());
    const mb = meshes.get(s.g), base = look({ seed: 0.37, ...s.o });
    s.r.map(pts).forEach((r, ri) => {
      const n = r.length, N = r.map((p, i) => { const q = r[(i + 1) % n], L = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1; return [(q[1] - p[1]) / L, -(q[0] - p[0]) / L, L]; });
      const bend = (i) => N[(i + n - 1) % n][0] * N[i][0] + N[(i + n - 1) % n][1] * N[i][1];
      const out = r.map((p, i) => { const a = N[(i + n - 1) % n], b = N[i], k = OFF * Math.min(3, 1 / Math.max(0.3, 1 + bend(i))); return [p[0] + (a[0] + b[0]) * k, p[1] + (a[1] + b[1]) * k]; });
      let start = 0; while (start < n - 1 && bend(start) > 0.9) start++;
      let u = 0;
      for (let k = 0; k < n;) { // odcinki bez ostrych narożników dostają całkowitą liczbę pól
        let e = k + 1, L = N[(start + k) % n][2]; while (e < n && bend((start + e) % n) > 0.9) L += N[(start + e++) % n][2];
        const bays = Math.max(1, Math.round(L / (s.o.bay ?? 1.5))); let c = 0; u = Math.ceil(u) + 3;
        const u0 = u;
        for (; k < e; k++) {
          const i = (start + k) % n, j = (i + 1) % n, l = N[i][2], ov = s.o.edge?.(l, (r[i][0] + r[j][0]) / 2, (r[i][1] + r[j][1]) / 2, i, L, N[i][0], N[i][1]), o = ov ? look({ ...base, ...ov }) : base;
          const ua = u0 + (c / L) * bays, ub = u0 + ((c += l) / L) * bays, fl = o.floor ?? 3.6, b0 = o.base ?? 0, scale = ov?.bay ? (s.o.bay ?? 1.5) / ov.bay : 1;
          u = Math.max(u, ub);
          if (l < 0.05) continue;
          const smooth = (t) => (bend(t) > 0.9 ? [(N[(t + n - 1) % n][0] + N[t][0]) / 2, 0, (N[(t + n - 1) % n][1] + N[t][1]) / 2] : null), na = smooth(i) ?? [N[i][0], 0, N[i][1]], nb = smooth(j) ?? [N[i][0], 0, N[i][1]];
          const iv = s.w?.[`${ri}:${i}`] ?? [s.y0, s.y1];
          const hall = o.lobby && s.y0 < 60 ? look({ seed: base.seed, mode: MODE.LOBBY, panel: o.lobby.panel ?? o.panel, glass: o.lobby.wall ?? 0x8f8676, lo: o.lobby.h, hi: L / Math.max(1, Math.round(L / (o.lobby.bay ?? 3))), fx: o.lobby.fx ?? 0.022, gap: o.lobby.head ?? 0.35 }) : null, from = s.o.from ?? -1;
          const spans = []; for (let q = 0; q < iv.length; q += 2) { const a = Math.max(from, iv[q] / 100), b = Math.min(iv[q + 1], s.y1) / 100; if (hall && a < hall.lo) { spans.push([a, Math.min(b, hall.lo), hall]); if (b > hall.lo) spans.push([hall.lo, b, null]); } else spans.push([a, b, null]); }
          for (const [a, b, H] of spans) {
            if (b - a < 0.02) continue;
            const A = out[i], B = out[j], n = H ? L / H.hi : 0, v = (P, y, nn, uu) => (H ? mb.vert([P[0], y, P[1]], nn, ((uu - u0) / bays) * n, y, H) : mb.vert([P[0], y, P[1]], nn, uu * scale, (y - b0) / fl, o));
            const a0 = v(A, a, na, ua), a1 = v(A, b, na, ua), b1 = v(B, b, nb, ub), c0 = v(B, a, nb, ub);
            mb.tri(a0, a1, b1); mb.tri(a0, b1, c0);
          }
        }
      }
    });
  }
  return [...meshes].map(([g, mb]) => mb.build(mat, `skórka ${g}`));
}
export { MODE };
