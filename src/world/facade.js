import * as THREE from 'three';
import { NOISE } from './noise.js';
import { worldUniforms } from './shared.js';

// Jeden materiał na wszystkie budynki. Okna powstają w shaderze z atrybutu aWall.
export function createFacadeMaterial() {
  const m = new THREE.MeshLambertMaterial({ vertexColors: true });
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, worldUniforms);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', `#include <common>
        attribute vec4 aWall; varying vec2 vBay; flat varying vec2 vKind; varying vec3 vWPos; varying vec3 vWNor;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vBay = aWall.xy; vKind = aWall.zw; vWPos = position; vWNor = normal;`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>
        varying vec2 vBay; flat varying vec2 vKind; varying vec3 vWPos; varying vec3 vWNor;
        uniform float uNight; uniform vec3 uSkyTop; uniform vec3 uSkyLow;
        ${NOISE}
        float h21(vec2 p){ p = fract(p * vec2(0.1031, 0.1173)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x * 7.13); }
        // Pas [a,b] w komórce, wygładzony do szerokości piksela.
        float band(float x, float a, float b, float w){ return smoothstep(a - w, a + w, x) - smoothstep(b - w, b + w, x); }
        float gWin; float gLit; float gGlass; float gTilt;`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        gWin = 0.; gLit = 0.; gGlass = 0.; gTilt = 0.;
        float style = floor(vKind.x + 0.5);
        // Zacieki i nierówności tynku; przy ziemi ściana ciemnieje.
        vec2 wp = vec2(vWPos.x + vWPos.z, vWPos.y);
        float grime = nFbm(wp * vec2(0.35, 0.12)), streak = nVal(wp * vec2(2.2, 0.10));
        diffuseColor.rgb *= 0.86 + 0.20 * grime + 0.06 * streak;
        if (vWNor.y < 0.5) diffuseColor.rgb *= mix(0.72, 1., smoothstep(0., 5., vWPos.y));
        else { diffuseColor.rgb *= 0.80 + 0.34 * nFbm(vWPos.xz * 0.35); }
        if (style > -0.5) {
          vec2 cell = floor(vBay), f = vBay - cell, w = max(fwidth(vBay) * 0.75, vec2(0.0005));
          vec4 r = style < 0.5 ? vec4(0.05, 0.95, 0.20, 0.97) : style < 1.5 ? vec4(0.27, 0.73, 0.30, 0.78)
                 : style < 2.5 ? vec4(0.30, 0.70, 0.20, 0.84) : vec4(0.06, 0.94, 0.16, 0.80);
          // Partery kamienic i bloków: witryny sklepowe zamiast okien.
          bool shop = style > 0.5 && style < 1.5 && cell.y < 0.5 && vWPos.y < 4.4 && fract(vKind.y * 57.3) > 0.35;
          if (shop) r = vec4(0.07, 0.93, 0.10, 0.76);
          // Brama wejściowa w co ósmym mniej więcej przęśle parteru.
          bool door = !shop && style > 0.5 && style < 2.5 && cell.y < 0.5 && vWPos.y < 4.4 && h21(vec2(cell.x, 3.) + vKind.y * 517.) > 0.87;
          if (door) r = vec4(0.24, 0.76, -0.05, 0.74);
          float area = (r.y - r.x) * (r.w - r.z);
          float detail = 1. - smoothstep(0.35, 0.9, max(w.x, w.y));    // z daleka wzór przechodzi w średnią
          float win = band(f.x, r.x, r.y, min(w.x, 0.2)) * band(f.y, r.z, r.w, min(w.y, 0.2));
          gWin = mix(area, win, detail);
          float rnd = h21(cell + vKind.y * 917.);
          float tone = mix(0.5, rnd, detail);
          gGlass = style < 0.5 ? 1. : 0.55;
          vec3 wall = diffuseColor.rgb;
          // Cegła na części kamienic, boniowanie parterów kamiennych.
          vec2 mt = vec2(dot(vWPos.xz, vec2(-vWNor.z, vWNor.x)), vWPos.y); float mw = max(fwidth(mt.x), fwidth(mt.y));
          if (style > 0.5 && style < 1.5 && fract(vKind.y * 41.9) > 0.86) {
            vec2 q = mt / vec2(0.26, 0.075); q.x += 0.5 * mod(floor(q.y), 2.); vec2 bf = abs(fract(q) - 0.5); float fd = 1. - smoothstep(0.008, 0.035, mw);
            wall = mix(wall, vec3(0.36, 0.17, 0.115), 0.82) * (1. + (nHash(floor(q)) - 0.5) * 0.36 * fd); wall = mix(wall, vec3(0.42, 0.38, 0.33), max(step(0.44, bf.y), step(0.475, bf.x)) * 0.55 * fd);
          }
          if (style > 1.5 && style < 2.5) {
            vec2 q = mt / (vWPos.y < 4.2 ? vec2(1.1, 0.52) : vec2(1.5, 0.75)); q.x += 0.5 * mod(floor(q.y), 2.); vec2 bf = abs(fract(q) - 0.5); float fd = 1. - smoothstep(0.02, 0.10, mw);
            wall *= 1. + (nHash(floor(q)) - 0.5) * 0.10 * fd; wall *= 1. - (vWPos.y < 4.2 ? 0.34 : 0.16) * max(smoothstep(0.465, 0.485, bf.y), smoothstep(0.48, 0.49, bf.x)) * fd;
          }
          if (style > 0.5 && style < 1.5) wall *= mix(1., 0.94, band(f.y, 0., 0.05, w.y) * detail);        // gzyms między piętrami
          if (style > 1.5 && style < 2.5) wall *= mix(1., 1.07, band(f.x, 0.86, 1.14, w.x) * detail);       // lizeny
          if (vWPos.y < 4.0 && style > 0.5) wall *= shop ? 0.74 : 0.88;
          vec2 lp = (f - r.xz) / (r.yw - r.xz);                                  // położenie w oknie 0…1
          if (style > 0.5) {
            float sill = band(f.y, r.z - 0.07, r.z - 0.01, w.y) * band(f.x, r.x - 0.05, r.y + 0.05, w.x);
            wall *= 1. + 0.16 * sill * detail;                                    // parapet
            wall *= 1. - 0.22 * band(f.y, r.z - 0.13, r.z - 0.07, w.y) * band(f.x, r.x - 0.05, r.y + 0.05, w.x) * detail;
            if (style < 1.5 && !shop && fract(vKind.y * 31.7) > 0.6 && vKind.y > 0.) { // płyta: spoiny między panelami
              float joint = max(1. - smoothstep(0.004, 0.012 + w.x, min(f.x, 1. - f.x)), 1. - smoothstep(0.004, 0.012 + w.y, min(f.y, 1. - f.y)));
              wall *= 1. - 0.22 * joint * detail;
            }
          }
          vec3 pane = style < 0.5 ? diffuseColor.rgb * (0.50 + 0.10 * tone) : mix(vec3(0.075, 0.095, 0.115), vec3(0.17, 0.19, 0.20), tone);
          if (style > 0.5 && win > 0.) {
            // Zasłony i rolety w części okien, rama i szczeblina, cień ościeża u góry i z boku.
            float blind = step(0.55, fract(rnd * 7.7)) * (0.25 + 0.6 * fract(rnd * 23.1));
            if (!shop && !door && style < 2.5) pane = mix(pane, vec3(0.50, 0.48, 0.44) * (0.7 + 0.3 * tone), step(1. - blind, lp.y) * 0.75 * detail);
            vec2 fr = vec2(0.055, 0.045) * (shop || style > 2.5 ? 0.45 : 1.); vec2 lw = w / (r.yw - r.xz);
            float frame = 1. - band(lp.x, fr.x, 1. - fr.x, lw.x) * band(lp.y, fr.y, 1. - fr.y, lw.y);
            frame = max(frame, band(lp.x, 0.5 - fr.x * 0.5, 0.5 + fr.x * 0.5, lw.x));
            vec3 frameCol = shop || style > 2.5 ? vec3(0.10, 0.11, 0.12) : fract(vKind.y * 11.9) > 0.35 ? vec3(0.72, 0.71, 0.68) : vec3(0.24, 0.17, 0.12);
            if (door) { // drewniane skrzydła, przeszklony nadświetle
              vec3 wood = fract(vKind.y * 5.3) > 0.5 ? vec3(0.20, 0.11, 0.06) : vec3(0.07, 0.11, 0.09);
              float panel = band(fract(lp.x * 2.), 0.2, 0.8, lw.x * 2.) * band(fract(lp.y * 3.2), 0.14, 0.86, lw.y * 3.2);
              pane = mix(pane, wood * (1. - 0.25 * panel), step(lp.y, 0.78)); gGlass *= step(0.78, lp.y);
            }
            pane = mix(pane, frameCol, frame * detail);
            pane *= 1. - 0.55 * detail * max(smoothstep(0.86, 0.95, lp.y), 1. - smoothstep(0.03, 0.10, lp.x));
            gGlass *= 1. - frame * detail;
          }
          gTilt = (rnd - 0.5) * detail;
          diffuseColor.rgb = mix(style < 0.5 ? wall * 0.72 : wall, pane, gWin);
          // Nocą świeci część okien; w biurowcach częściej całe fragmenty pięter.
          float floorOn = h21(vec2(cell.y, floor(cell.x / 7.)) + vKind.y * 431.);
          float on = shop ? step(0.25, fract(vKind.y * 91.) * 0.5 + rnd * 0.5) : style < 0.5 ? step(0.60, floorOn * 0.7 + rnd * 0.3) : step(style > 2.5 ? 0.52 : 0.66, rnd);
          gLit = mix(0.22, on * (0.30 + 0.70 * fract(rnd * 17.3)) * mix(0.6, 1., f.y), detail) * gWin;
        } else if (style < -1.5) { gLit = 1.; }`)
      .replace('#include <opaque_fragment>', `
        vec3 V = normalize(vWPos - cameraPosition), N = normalize(vWNor), R = reflect(V, normalize(N + vec3(gTilt, gTilt * 0.7, -gTilt) * 0.09)); // szyby nigdy nie są idealnie równe
        float fres = 0.10 + 0.90 * pow(1. - clamp(dot(-V, N), 0., 1.), 4.);
        // Odbicie: niebo u góry, ciemny pas zabudowy poniżej horyzontu.
        vec3 refl = R.y > 0. ? mix(uSkyLow, uSkyTop, smoothstep(0., 0.6, R.y)) : uSkyLow * 0.45;
        refl = mix(refl, vec3(dot(uSkyLow, vec3(0.34))) * 1.25, smoothstep(0.02, 0.22, R.y) * 0.55 * smoothstep(0.48, 0.74, nFbm(R.xz / (R.y + 0.25) * 1.4)) * (1. - uNight));
        refl = mix(uSkyLow * (0.35 + 0.25 * nVal(vec2(atan(R.z, R.x) * 14., 1.))), refl, smoothstep(-0.05, 0.12, R.y));
        outgoingLight = mix(outgoingLight, refl, gWin * gGlass * clamp(fres + (gGlass > 0.9 ? 0.22 : 0.05), 0., 0.85));
        vec3 warm = mix(vec3(1.0, 0.56, 0.22), vec3(0.95, 0.82, 0.62), step(0.6, fract(vKind.y * 13.7)));
        outgoingLight += gLit * uNight * warm * 0.95;
        #include <opaque_fragment>`);
  };
  return m;
}
