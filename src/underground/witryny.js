// Witryny lokali w przejściach: jeden prostokąt na lokal, a ramy, drzwi, szybę i wnętrze z głębią liczy ten sam shader co na ulicy (world/shopfront.js).
import * as THREE from 'three';
import { NOISE } from '../world/noise.js';
import { FOTO_GLSL, fotoUniforms } from '../world/grafiki.js';
import { WNETRZE_GLSL, INSIDE } from '../world/shopfront.js';
import { TOWARY, KARTKI as WSZYSTKIE, towarOf } from '../data/grafiki.js';

const KARTKI = ['z2', 'z6', 'z9', 'z5', 'z8', 'z13'].map((n) => WSZYSTKIE.indexOf(n)); // bez wyprzedaży, urlopów i nowości: sprzedawca stoi za ladą
const RODZAJ = { odziez: INSIDE.CLOTHES, kurtki: INSIDE.CLOTHES, apteka: INSIDE.SERVICE, biuro: INSIDE.SERVICE, fryzjer: INSIDE.SERVICE, owoce: INSIDE.BAKERY, pieczywo: INSIDE.BAKERY, ciastka: INSIDE.BAKERY, kawiarnia: INSIDE.BAKERY, grill: INSIDE.BAKERY };
export class Witryny {
  constructor() { this.p = []; this.n = []; this.c = []; this.a = []; this.b = []; this.i = []; }
  // a → b od lewej do prawej, patrząc z korytarza; name decyduje o towarze, door = numer kwatery z drzwiami (z `parts`), nr = ziarno.
  add([ax, az], [bx, bz], y0, y1, name, { parts, door, nr, frame, closed }) {
    const L = Math.hypot(bx - ax, bz - az), n = [-(bz - az) / L, 0, (bx - ax) / L], k = this.p.length / 3, tw = towarOf(name, INSIDE.GIFTS), kind = RODZAJ[TOWARY[tw]?.slice(3)] ?? INSIDE.GIFTS, c = new THREE.Color(frame);
    const H = y1 - y0, seed = Math.floor((((Math.sin(nr * 12.9898 + 4.1) * 43758.5453) % 1) + 1) % 1 * 4096);
    for (const [x, z, y, u] of [[ax, az, 0, L / 2], [bx, bz, 0, -L / 2], [bx, bz, H, -L / 2], [ax, az, H, L / 2]]) { this.p.push(x + n[0] * 0.03, y0 + y, z + n[2] * 0.03); this.n.push(...n); this.c.push(c.r, c.g, c.b); this.a.push(u, y, KARTKI[nr % KARTKI.length], closed ? 1 : 0); this.b.push(L / 2, H, parts + 8 * door, kind + 8 * tw + 256 * seed); }
    this.i.push(k, k + 1, k + 2, k, k + 2, k + 3);
  }
  mesh() {
    const g = new THREE.BufferGeometry(), A = (l, n) => new THREE.Float32BufferAttribute(l, n); g.setAttribute('position', A(this.p, 3)); g.setAttribute('normal', A(this.n, 3)); g.setAttribute('color', A(this.c, 3)); g.setAttribute('aA', A(this.a, 4)); g.setAttribute('aB', A(this.b, 4)); g.setIndex(this.i); g.computeBoundingSphere();
    return new THREE.Mesh(g, (Witryny.material ??= material()));
  }
}
function material() {
  const m = new THREE.MeshLambertMaterial({ vertexColors: true }); m.customProgramCacheKey = () => 'podziemia-witryny';
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, fotoUniforms, { uLamps: { value: 1 } }); // pod ziemią światło w lokalach pali się zawsze
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aA, aB; varying vec4 vA; flat varying vec4 vB; varying vec3 vP, vNw;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvA = aA; vB = aB; vP = position; vNw = normal;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec4 vA; flat varying vec4 vB; varying vec3 vP, vNw; uniform float uLamps;\n${NOISE}\n${FOTO_GLSL}\n${WNETRZE_GLSL}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec3 sN = normalize(vNw), sV = normalize(vP - cameraPosition), inner = vec3(0.); float W = vB.x, H = vB.y, parts = mod(vB.z, 8.), door = floor(vB.z / 8.), kind = mod(vB.w, 8.), s = floor(vB.w / 256.) / 4096., glassy = 0.;
        vec2 p = vA.xy, sw = fwidth(p); float w = max(sw.x, sw.y); gX = dFdx(p); gY = dFdy(p); gF1 = gF2 = 0.; gF3 = floor(vA.z + 0.5); gTw = mod(floor(vB.w / 8.), 32.); gDeep = 1.7 + 1.1 * fract(s * 17.3);
        float seg = 2. * W / parts, k = (W - p.x) / seg, id = clamp(floor(k), 0., parts - 1.), f = (k - id) * seg, inD = step(abs(id - door), 0.5);
        if (vA.w > 0.5) { float rib = abs(fract(p.y / 0.09) - 0.5); diffuseColor.rgb = vec3(0.36, 0.37, 0.37) * (0.70 + 0.45 * mix(smoothstep(0., 0.5, rib), 0.6, clamp(w * 12., 0., 1.))) * (0.85 + 0.25 * nFbm(p * vec2(1.3, 0.6) + s * 40.)); }
        else {
          vec3 D = vec3(dot(sV, vec3(-sN.z, 0., sN.x)), sV.y, max(-dot(sV, sN), 0.04));
          float bar = max(sL(min(f, seg - f), 0.022, w), max(sL(p.y, 0.05, w), sL(H - p.y, 0.035, w))), steel = 0.;
          if (inD > 0.5) { bar = max(bar, max(sL(min(f, seg - f) - 0.03, 0.032, w), 1. - smoothstep(0.13, 0.13 + w, p.y))); steel = sL(f - seg + 0.13, 0.013, w) * sIn(p.y, 0.72, 1.35, w); }
          bar = clamp(bar, 0., 1.); inner = sInside(p, D, W, H, kind, s, w, 0.80, inD > 0.5 ? -9. : 0.06);
          vec2 kd = vec2(0.22, 0.308), kc = vec2(f - seg * 0.42, p.y - 1.36); float tl = (fract(s * 37.7) - 0.5) * 0.12; kc = vec2(kc.x + kc.y * tl, kc.y - kc.x * tl); // kartka na drzwiach
          if (inD > 0.5 && uFoto > 0.5 && max(abs(kc.x) - kd.x * 0.5, abs(kc.y) - kd.y * 0.5) < 0.) inner = sKartka(kc / kd + 0.5, gF3, kd) * 0.62;
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.62), steel) * (1. - 0.3 * sL(min(f, seg - f) - 0.026, 0.004, w)); glassy = 1. - max(bar, steel);
          float rn = bar * (1. - steel) * (1. - smoothstep(0.004, 0.02, w)); if (rn > 0.) { float od = nFbm(p * 9. + s * 90.), rys = smoothstep(0.62, 0.70, nFbm(p * vec2(34., 11.) + s * 50.)); diffuseColor.rgb *= 1. + rn * (0.5 * (od - 0.5) + 0.35 * rys); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.10, 0.09, 0.075), rn * 0.5 * smoothstep(0.30 + 0.25 * od, 0.02, p.y)); } /* rama: otarcia i brud od posadzki */
        }`)
      .replace('#include <opaque_fragment>', `if (glassy > 0.004) { float a = 1. - max(-dot(sV, sN), 0.), F = 0.04 + 0.60 * a * a * a * a; vec3 R = reflect(sV, sN); // w szybie odbija się jasny strop z pasami świetlówek i ciemna posadzka
          vec3 mir = mix(vec3(0.20, 0.19, 0.17), vec3(0.42, 0.41, 0.38), smoothstep(-0.1, 0.25, R.y)); outgoingLight = mix(outgoingLight, mix(inner, mir, F), glassy); }
        #include <opaque_fragment>`);
  };
  return m;
}
