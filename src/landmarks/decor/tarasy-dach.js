// Szkło falistego dachu Złotych Tarasów: ciemna siatka trójkątów, odbicia miasta i wnętrze pasażu liczone w shaderze (galerie, witryny, drewniana „beczka”).
import * as THREE from 'three';
import { NOISE } from '../../world/noise.js';
import { GLASS_GLSL, bindGlass, glassUniforms } from '../../world/glass.js';

export function tarasyMaterial() {
  const m = bindGlass(new THREE.MeshLambertMaterial({ vertexColors: false, color: 0x2a3338, side: THREE.DoubleSide, shadowSide: THREE.DoubleSide }));
  m.customProgramCacheKey = () => 'dach-tarasow';
  m.onBeforeCompile = (sh) => {
    glassUniforms(sh);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 aNet; varying vec2 vNet; varying vec3 vP, vNo;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvNet = aNet; vP = position; vNo = normal;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
      varying vec2 vNet; varying vec3 vP, vNo; uniform float uNight; uniform vec3 uSkyTop, uSkyLow; ${NOISE}
      float net1(float x, float h, float w){ float d = abs(x - floor(x + 0.5)); return clamp((h + w - d) / (2. * w), 0., 1.) * min(1., h / w * 1.6); }
      // Odległość od osi pasażu: poniżej 1 pustka nad parterem, powyżej galerie. Kontur jest falisty jak w budynku.
      float hollow(vec2 p){ vec2 q = (p - vec2(-233., 183.)) / vec2(39., 36.); float a = atan(q.y, q.x); return length(q) * (1. + 0.10 * sin(a * 3. + 0.6) + 0.06 * sin(a * 5.)); }
      // Fasada pasażu: kamienne pasy galerii, balustrady i ciepłe witryny. s metry wzdłuż ściany, y wysokość.
      vec3 mall(float s, float y, float px){
        float lv = floor(y / 5.5), f = y / 5.5 - lv, w = 0.012 + px / 5.5; vec2 c = vec2(floor(s / 5.2), lv); float r = nHash(c + 3.), r2 = nHash(c + 17.), x = fract(s / 5.2);
        vec3 shop = mix(vec3(1.0, 0.72, 0.42), mix(vec3(0.85, 0.86, 0.90), vec3(0.95, 0.45, 0.35), step(0.8, r2)), step(0.55, r)) * (0.35 + 0.55 * r2); shop *= 0.65 + 0.5 * nHash(floor(vec2(s / 0.55, y / 0.7))) * (1. - smoothstep(0.2, 0.7, px));
        float pier = 1. - smoothstep(0.07, 0.07 + w, min(x, 1. - x)), band = smoothstep(0.66 - w, 0.66 + w, f); vec3 stone = vec3(0.56, 0.45, 0.30) * (0.9 + 0.2 * nHash(floor(vec2(s / 1.2, y / 0.7))));
        vec3 col = mix(shop, stone * 0.62, max(pier, band)); col = mix(col, vec3(0.12, 0.13, 0.14), smoothstep(0.02, 0.0, abs(f - 0.20) - 0.004 - w * 0.4) * step(0.5, lv)); return y > 18. ? vec3(0.42, 0.48, 0.50) : col; }
      float gShine = 0.; // opcja „Szyby”: 2 = posadzki w środku odbijają światło z dachu
      vec3 inside(vec3 P, vec3 D, float dist){
        float px = dist * 0.0012, t = 1e4; vec3 col = vec3(0.3); vec2 hd = D.xz / max(length(D.xz), 1e-3); float hl = max(length(D.xz), 1e-3);
        for (int k = 0; k < 4; k++) { float y = 16.5 - 5.5 * float(k); if (D.y > -1e-3 || P.y < y + 0.3) continue; float tk = (P.y - y) / -D.y; vec2 q = P.xz + D.xz * tk; float h = hollow(q), lim = 0.86 - 0.07 * float(k), g = smoothstep(lim - 0.012 - px * 0.01, lim + 0.012 + px * 0.01, h);
          float br = 1. - smoothstep(1.9, 2.0 + px, abs(dot(q - vec2(-233., 183.), vec2(0.86, 0.51)) + (k == 1 ? 9. : -7.))); if (k == 0) br = 0.; if (k == 3) { g = 1.; br = 0.; } g = max(g, br); if (g < 0.5) continue;
          vec2 tile = floor(q / 1.2); float rim = 1. - smoothstep(0.03, 0.05 + px * 0.02, h - lim); col = (k == 3 ? vec3(0.22, 0.21, 0.20) : vec3(0.44, 0.38, 0.30)) * (0.86 + 0.24 * nHash(tile)); if (gShine > 1.5) { vec2 tj = abs(fract(q / 1.2) - 0.5); col += mix(vec3(0.75, 0.80, 0.82), vec3(0.62, 0.50, 0.36), uNight) * (0.05 + 0.8 * pow(1. + D.y, 5.)) * (0.7 + 0.6 * nHash(tile + 9.)) * (1. - smoothstep(0.485 - min(0.1, px), 0.5, max(tj.x, tj.y))); } /* polerowany kamień: światło z dachu, z boku mocniej */ col += vec3(0.55, 0.36, 0.18) * smoothstep(lim + 0.10, lim + 0.30, h) * (0.5 + 0.7 * nHash(floor(vec2(atan(q.y - 183., q.x + 233.) * 9., float(k)))));
          if (k < 3) col = mix(col, vec3(0.62, 0.64, 0.62), rim * (1. - br) * 0.8); vec2 pc = floor(q / 1.7); vec2 po = (vec2(nHash(pc + 2.), nHash(pc + 8.)) - 0.5) * 0.9; if (nHash(pc + 31. * float(k)) > 0.86) col = mix(col, vec3(0.10, 0.09, 0.10) + 0.4 * nHash(pc + 5.) * vec3(1., 0.6, 0.5), 1. - smoothstep(0.22, 0.30 + px, length(q - (pc + 0.5) * 1.7 - po)));
          t = tk; break; }
        { vec2 o = P.xz - vec2(-243., 192.); float R = 8.6, b = dot(o, hd), c = dot(o, o) - R * R, e = b * b - c; if (e > 0.) { float s = -b - sqrt(e), y = P.y + D.y * s / hl; if (c < 0.) s = 1e5; if (s > 0. && s / hl < t && y < 15.5 && y > 0.) { t = s / hl; vec2 n = (o + hd * s) / R; col = vec3(0.55, 0.33, 0.15) * (0.55 + 0.45 * sin(y * 9.) * (1. - smoothstep(0.1, 0.5, px)) * 0.5 + 0.25 * n.x) + vec3(0.5, 0.3, 0.1) * step(abs(y - 8.), 1.) * 0.6; }
          else if (D.y < 0. && P.y > 15.5) { float tk = (P.y - 15.5) / -D.y; if (tk < t && length(P.xz + D.xz * tk - vec2(-243., 192.)) < R) { t = tk; col = vec3(0.36, 0.33, 0.30); } } } }
        float tw = 26. / hl; if (tw < t) { t = tw; vec3 p = P + D * tw; if (p.y < 0.) p.y = 0.05; col = mall(atan(p.z - 183., p.x + 233.) * 44., p.y, px * 1.6); if (p.y > 17.) col = mix(uSkyLow * 0.45, col, 0.25); }
        float day = 1. - uNight; return col * (vec3(0.16, 0.18, 0.19) * day + mix(vec3(1.0, 0.82, 0.58) * 0.22, vec3(1.0, 0.94, 0.46) * 0.62, uNight)) * exp(-t * mix(0.016, 0.012, uNight)); }`)
      .replace('#include <lights_pars_begin>', `#include <lights_pars_begin>\n${GLASS_GLSL}`)
      .replace('#include <opaque_fragment>', `{
        vec2 t = vec2(vNet.x - vNet.y * 0.57735, vNet.y * 1.1547) / 2.35, tc = floor(t), tf = t - tc; float up = step(1., tf.x + tf.y);
        vec2 tw = clamp(fwidth(t) * 0.75, vec2(0.0004), vec2(0.4)); float sw = clamp(fwidth(t.x + t.y) * 0.75, 0.0004, 0.4), det = 1. - smoothstep(0.25, 0.8, max(sw, max(tw.x, tw.y)));
        float bars = max(max(net1(t.x, 0.021, tw.x), net1(t.y, 0.021, tw.y)), net1(t.x + t.y, 0.021, sw)), rnd = nHash(tc * 1.31 + up * 17.), win = 1. - bars * mix(0.55, 1., det);
        vec3 V = vP - cameraPosition; float dist = length(V); V /= dist; vec3 N = normalize(vNo); if (dot(N, V) > 0.) N = -N;
        vec3 tilt = (vec3(rnd, nHash(tc + up * 5. + 9.), nHash(tc * 2.3 + up)) - 0.5) * 0.06 * mix(0.35, 1., det);
        gShine = uGlass; vec3 room = inside(vP, normalize(V + tilt * 0.12), dist) * mix(vec3(0.27, 0.48, 0.67), vec3(0.86, 0.94, 0.96), uNight) * (0.92 + 0.16 * rnd);
        outgoingLight = mix(outgoingLight * 0.9 + vec3(0.30, 0.20, 0.10) * uNight * 0.10, room, win);
        outgoingLight = gReflect(outgoingLight, vP, N, normalize(N + tilt), win, vec4(0.40, 0.66, 0.90, 0.13), length(fwidth(V)) * 0.7, kwLit, det); }
      #include <opaque_fragment>`);
  };
  return m;
}
