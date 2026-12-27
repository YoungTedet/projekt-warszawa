// Wspólny wygląd drobnych modeli: brud, zacieki, rysy i połysk (tworzywo) oraz szkło, w którym odbija się miasto (szyba).
// Bez tego modele malowane kolorem wierzchołków wyglądają jak z gładkiego plastiku. Wzory zanikają z odległością.
import * as THREE from 'three';
import { NOISE } from './noise.js';
import { TEX, TEX_GLSL, texUniforms } from './textures.js';
import { worldUniforms } from './shared.js';
import { GLASS_GLSL, bindGlass, glassUniforms } from './glass.js';

const sky = (sh) => { for (const k of ['uSkyTop', 'uSkyLow', 'uNight']) sh.uniforms[k] = worldUniforms[k]; };
// Woła się to po withMaterial() z przedmioty.js, które dokłada wspólne funkcje i `oK` (kod materiału): części z własnym materiałem zostają bez zmian.
export function brud(sh) {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 tP, tN; varying float tS;').replace('#include <begin_vertex>', `#include <begin_vertex>
      tP = position; tN = normal; tS = 0.;
      #ifdef USE_INSTANCING
        tS = fract(sin(dot(floor(instanceMatrix[3].xz * 20.), vec2(12.9898, 78.233))) * 43758.5453) * 40.;
      #endif`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 tP, tN; varying float tS; float tG = 1.;`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      { vec3 n = normalize(tN); bool top = abs(n.y) > 0.7; vec3 t = top ? vec3(1., 0., 0.) : normalize(vec3(-n.z, 0., n.x)); vec2 p = top ? tP.xz : vec2(dot(tP, t), tP.y), dx = dFdx(p), dy = dFdy(p); float px = max(length(dx), length(dy)), mid = 1. - smoothstep(0.03, 0.16, px), near = 1. - smoothstep(0.004, 0.020, px);
        if (mid > 0. && oK < 0.5 && vColor.r <= 1.) { vec3 c = diffuseColor.rgb; float hi = max(c.r, max(c.g, c.b)), lo = min(c.r, min(c.g, c.b)), grey = 1. - smoothstep(0.10, 0.35, (hi - lo) / max(hi, 0.02)), steel = grey * smoothstep(-0.02, 0.03, (c.b - c.r) / max(hi, 0.02)), rough = 1. - 0.68 * steel; vec2 q = p + tS; // chłodna szarość to metal, ciepła to beton i kamień
          float blot = nFbm(q * 1.7), fine = near > 0. ? nFbm(q * 11. + 5.) : 0.5, k = 1. + ((blot - 0.5) * 0.46 + (fine - 0.5) * 0.30 * near) * rough; tG = (0.55 + 0.9 * blot) * mix(1., 2.6, steel);
          if (!top) { float run = nVal(vec2(q.x * 8., q.y * 0.55)) * 0.6 + nVal(vec2(q.x * 23., q.y * 1.1)) * 0.4; k *= 1. - 0.26 * rough * smoothstep(0.50, 0.82, run) * mix(0.4, 1., near); }
          if (uTexIn > 0. && uTex > 0.) { vec4 m = steel > 0.5 || hi < 0.12 || grey < 0.5 ? texWide(${TEX.stal}, q, dx, dy) : texWide(${TEX['beton-zacieki']}, q, dx, dy); k *= mix(1., m.x, 0.55 * texOn()); if (uTex > 1.5) { vec2 s = m.yz * 0.22 * near; s *= rough; kwBump = t * s.x + (top ? vec3(0., 0., 1.) : vec3(0., 1., 0.)) * s.y; } }
          float chip = smoothstep(0.71, 0.75, nFbm(q * 17. + 60.)) * near * grey * (1. - 0.85 * steel); k *= 1. - 0.28 * chip; tG *= 1. - 0.6 * chip;
          float soil = (top ? 0.10 : 0.42) * smoothstep(0.38 + 0.2 * blot, 0.02, tP.y) * step(-0.01, tP.y);
          diffuseColor.rgb = mix(c * mix(1., k, mid), vec3(0.115, 0.102, 0.086), (soil + (top ? 0.12 * smoothstep(0.4, 0.7, blot) : 0.)) * mid); tG *= 1. - soil; } }`)
      .replace('#include <opaque_fragment>', `
      if (oK < 0.5 && !kwBelow(kwP) && vColor.r <= 1.) { vec3 V = normalize(cameraPosition - kwP), N = kwN; float nv = clamp(dot(V, N), 0., 1.), q = 1. - nv, F = 0.045 + 0.955 * q * q * q * q * q; vec3 R = reflect(-V, N);
        vec3 air = mix(uSkyLow * 0.30, mix(uSkyLow, uSkyTop, smoothstep(0.05, 0.6, R.y)), smoothstep(-0.12, 0.10, R.y)) * mix(0.30, 1., kwSky) * 0.8;
        outgoingLight = mix(outgoingLight, air, clamp(F * 0.60 * tG, 0., 0.7));
        #if NUM_DIR_LIGHTS > 0
          vec3 H = normalize(kwSunDir.xyz + V); outgoingLight += directionalLights[0].color * kwLit * smoothstep(0., 0.08, dot(N, kwSunDir.xyz)) * (1. - kwSunDir.w) * pow(clamp(dot(N, H), 0., 1.), 48.) * 0.055 * tG;
        #endif
      }
      #include <opaque_fragment>`);
}
// Szkło bez ram: barwa i krycie własne, na tym odbicie nieba i zabudowy oraz kurz i smugi po deszczu.
export function szyba({ color, opacity, name = 'szyba' }) {
  const m = bindGlass(new THREE.MeshLambertMaterial({ color, opacity, transparent: true, depthWrite: false, side: THREE.DoubleSide })); m.name = name;
  m.customProgramCacheKey = () => 'szyba';
  m.onBeforeCompile = (sh) => {
    glassUniforms(sh); sky(sh);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\nuniform float uNight; uniform vec3 uSkyTop, uSkyLow; ${NOISE}`).replace('#include <lights_pars_begin>', `#include <lights_pars_begin>\n${GLASS_GLSL}`)
      .replace('#include <opaque_fragment>', `
      { vec3 V = kwP - cameraPosition; float dist = length(V), px = max(length(dFdx(kwP)), length(dFdy(kwP))), near = 1. - smoothstep(0.006, 0.05, px); V /= dist; vec3 N = kwN; if (dot(N, V) > 0.) N = -N;
        vec3 T = normalize(vec3(-N.z, 0., N.x) + vec3(1e-4, 0., 0.)); vec2 at = vec2(dot(kwP, T), kwP.y); vec3 Nb = normalize(N + (T * (nVal(at * 0.9) - 0.5) + vec3(0., nVal(at * 0.8 + 9.) - 0.5, 0.)) * 0.030);
        float c1 = 1. - clamp(-dot(V, N), 0., 1.), F = 0.07 + 0.93 * c1 * c1 * c1 * c1 * c1, film = 0.05 * nFbm(at * 1.4) + 0.10 * smoothstep(0.52, 0.85, nVal(vec2(at.x * 7., at.y * 0.5))) * near;
        vec3 mir = kwBelow(kwP) ? vec3(0.) : gReflect(vec3(0.), kwP, N, Nb, 1., vec4(1., 1., 1., 0.07), px / dist, kwLit, near); if (kwBelow(kwP)) F = 0.;
        float base = clamp(diffuseColor.a * (1. + 0.25 * (nFbm(at * 0.7) - 0.5)) + film, 0., 1.), a = base + (1. - base) * F; outgoingLight = (outgoingLight * base * (1. - F) + mir) / max(a, 0.02); diffuseColor.a = a; }
      #include <opaque_fragment>`);
  };
  return m;
}
// Szkło pod ziemią (szyby wind i peronów, skrzydła drzwi, bramki): odciski, zacieki i odbicie opraw zamiast nieba. Smugi liczą się w osiach modelu, więc jadą razem z drzwiami.
export function szybaPod({ opacity, ...reszta }) {
  const m = new THREE.MeshLambertMaterial({ transparent: true, depthWrite: false, opacity, ...reszta }); m.name = 'szyba pod ziemią'; m.customProgramCacheKey = () => 'szyba pod';
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 sP, sN;').replace('#include <begin_vertex>', `#include <begin_vertex>
      sP = position; sN = normal;
      #ifdef USE_INSTANCING
        sP *= vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz));
      #endif`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 sP, sN; ${NOISE}`).replace('#include <opaque_fragment>', `
      { vec3 V = normalize(cameraPosition - kwP), N = kwN, n = normalize(sN); if (dot(N, V) < 0.) N = -N; float px = length(fwidth(sP)), near = 1. - smoothstep(0.004, 0.03, px), q = 1. - clamp(dot(N, V), 0., 1.), F = 0.04 + 0.96 * q * q * q * q * q;
        vec2 at = abs(n.y) > 0.7 ? sP.xz : vec2(dot(sP, normalize(vec3(-n.z, 0., n.x) + vec3(1e-4, 0., 0.))), sP.y); float film = 0.05 * nVal(at * 1.6);
        if (near > 0.) film += near * (0.09 * smoothstep(0.55, 0.90, nVal(vec2(at.x * 11., at.y * 0.8))) + 0.09 * smoothstep(0.56, 0.80, nFbm(at * 6.)));
        vec3 mir = kwBelow(kwP) ? kwUCol.rgb * (0.10 + 1.9 * kwMirror(kwP, reflect(-V, N), 2.2)) : kwSkyLight.rgb * 0.3 * kwSky;
        float base = clamp(diffuseColor.a + film, 0., 1.), a = base + (1. - base) * F; outgoingLight = (outgoingLight * base * (1. - F) + mir * F) / max(a, 0.02); diffuseColor.a = a; }
      #include <opaque_fragment>`);
  };
  return m;
}
