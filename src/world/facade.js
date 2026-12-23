import * as THREE from 'three';

// Jeden materiał na wszystkie budynki. Okna powstają w shaderze z atrybutu aWall.
export const facadeUniforms = {
  uNight: { value: 0 },                                  // 0 dzień … 1 noc
  uSkyTop: { value: new THREE.Color('#6fa3d0') }, uSkyLow: { value: new THREE.Color('#cfdde8') },
};

export function createFacadeMaterial() {
  const m = new THREE.MeshLambertMaterial({ vertexColors: true });
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, facadeUniforms);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', `#include <common>
        attribute vec4 aWall; varying vec2 vBay; flat varying vec2 vKind; varying vec3 vWPos; varying vec3 vWNor;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vBay = aWall.xy; vKind = aWall.zw; vWPos = position; vWNor = normal;`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>
        varying vec2 vBay; flat varying vec2 vKind; varying vec3 vWPos; varying vec3 vWNor;
        uniform float uNight; uniform vec3 uSkyTop; uniform vec3 uSkyLow;
        float h21(vec2 p){ p = fract(p * vec2(0.1031, 0.1173)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x * 7.13); }
        // Pas [a,b] w komórce, wygładzony do szerokości piksela.
        float band(float x, float a, float b, float w){ return smoothstep(a - w, a + w, x) - smoothstep(b - w, b + w, x); }
        float gWin; float gLit; float gGlass;`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        gWin = 0.; gLit = 0.; gGlass = 0.;
        float style = floor(vKind.x + 0.5);
        if (style > -0.5) {
          vec2 cell = floor(vBay), f = vBay - cell, w = max(fwidth(vBay) * 0.75, vec2(0.0005));
          vec4 r = style < 0.5 ? vec4(0.05, 0.95, 0.20, 0.97) : style < 1.5 ? vec4(0.27, 0.73, 0.30, 0.78)
                 : style < 2.5 ? vec4(0.30, 0.70, 0.20, 0.84) : vec4(0.06, 0.94, 0.16, 0.80);
          float area = (r.y - r.x) * (r.w - r.z);
          float detail = 1. - smoothstep(0.35, 0.9, max(w.x, w.y));    // z daleka wzór przechodzi w średnią
          float win = band(f.x, r.x, r.y, min(w.x, 0.2)) * band(f.y, r.z, r.w, min(w.y, 0.2));
          gWin = mix(area, win, detail);
          float rnd = h21(cell + vKind.y * 917.);
          float tone = mix(0.5, rnd, detail);
          gGlass = style < 0.5 ? 1. : 0.55;
          vec3 wall = diffuseColor.rgb;
          if (style > 0.5 && style < 1.5) wall *= mix(1., 0.94, band(f.y, 0., 0.05, w.y) * detail);        // gzyms między piętrami
          if (style > 1.5 && style < 2.5) wall *= mix(1., 1.07, band(f.x, 0.86, 1.14, w.x) * detail);       // lizeny
          if (vWPos.y < 4.0 && style > 0.5) wall *= 0.86;
          vec3 pane = style < 0.5 ? diffuseColor.rgb * (0.50 + 0.10 * tone) : mix(vec3(0.075, 0.095, 0.115), vec3(0.17, 0.19, 0.20), tone);
          diffuseColor.rgb = mix(style < 0.5 ? wall * 0.72 : wall, pane, gWin);
          // Nocą świeci część okien; w biurowcach częściej całe fragmenty pięter.
          float floorOn = h21(vec2(cell.y, floor(cell.x / 7.)) + vKind.y * 431.);
          float on = style < 0.5 ? step(0.60, floorOn * 0.7 + rnd * 0.3) : step(style > 2.5 ? 0.52 : 0.66, rnd);
          gLit = mix(0.22, on * (0.30 + 0.70 * fract(rnd * 17.3)) * mix(0.6, 1., f.y), detail) * gWin;
        } else if (style < -1.5) { gLit = 1.; }`)
      .replace('#include <opaque_fragment>', `
        vec3 V = normalize(vWPos - cameraPosition), N = normalize(vWNor), R = reflect(V, N);
        float fres = 0.10 + 0.90 * pow(1. - clamp(dot(-V, N), 0., 1.), 4.);
        // Odbicie: niebo u góry, ciemny pas zabudowy poniżej horyzontu.
        vec3 refl = R.y > 0. ? mix(uSkyLow, uSkyTop, smoothstep(0., 0.6, R.y)) : uSkyLow * 0.45;
        refl = mix(uSkyLow * 0.45, refl, smoothstep(-0.05, 0.12, R.y));
        outgoingLight = mix(outgoingLight, refl, gWin * gGlass * clamp(fres + (gGlass > 0.9 ? 0.22 : 0.05), 0., 0.85));
        vec3 warm = mix(vec3(1.0, 0.56, 0.22), vec3(0.95, 0.82, 0.62), step(0.6, fract(vKind.y * 13.7)));
        outgoingLight += gLit * uNight * warm * 0.95;
        #include <opaque_fragment>`);
  };
  return m;
}
