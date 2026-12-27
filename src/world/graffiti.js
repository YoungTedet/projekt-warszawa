// Graffiti i wlepki: kalkomanie z atlasów public/img/graffiti-*.webp, ułożone według listy z data/graffiti.js (generuje ją scripts/graffiti/rozmiesc.mjs).
// Całe miasto to trzy siatki, po jednej na atlas; trzeci atlas to samo krycie prac jednokolorowych, a barwę farby niesie każda kopia (numer pracy + 1000 · numer barwy). Farba wsiąka w tynk: ziarno, przetarcia i wyblaknięcie liczy shader z ziarna pracy, więc dwie kopie nigdy nie wyglądają tak samo.
import * as THREE from 'three';
import { ATLAS, FARBY, PRACE } from '../data/graffiti-atlas.js';
import { GRAFFITI } from '../data/graffiti.js';
import { zachodGraffiti } from '../landmarks/palac-zachod.js';
import { FRAME } from '../landmarks/palac-kultury.js';
import { kongresowaGraffiti } from '../landmarks/kongresowa.js';
import { NOISE } from './noise.js';
import { Porcje } from './porcje.js';

const STICKERS = 1, INKS = 2; // numery atlasów: wlepki i prace jednokolorowe
const FAR = 60; // m, dalej wlepek nie widać, więc znikają w shaderze wierzchołków

function build(sheet, rows) {
  const P = [], N = [], UV = [], G = [], C = [], I = [], S = ATLAS[sheet], tint = new THREE.Color();
  for (let k = 0; k < rows.length; k += 8) {
    const [code, X, Y, Z, A, H, T, R] = rows.slice(k, k + 8), nr = code % 1000, [, at, u0, v0, w, h] = PRACE[nr]; if (at !== sheet) continue;
    if (sheet === INKS) { const [r, g, b] = FARBY[Math.floor(code / 1000)]; tint.setRGB(r / 255, g / 255, b / 255, THREE.SRGBColorSpace); }
    const hh = H / 200, hw = (hh * w) / h, a = A / 1000, t = T / 1000, r = R / 1000, x = X / 100, y = Y / 100, z = Z / 100, o = P.length / 3, n = r ? Math.max(2, Math.ceil(hw / r / 0.3)) : 1, seed = Math.abs(Math.sin(X * 0.37 + Z * 0.71 + nr) * 43758.5) % 1;
    for (let j = 0; j <= 1; j++) for (let i = 0; i <= n; i++) {
      const s = (i / n) * 2 - 1, q = j * 2 - 1, u = s * hw * Math.cos(t) - q * hh * Math.sin(t), v = s * hw * Math.sin(t) + q * hh * Math.cos(t), b = r ? a + u / r : a, nx = Math.sin(b), nz = Math.cos(b);
      if (r) P.push(x + nx * (r + 0.002), y + v, z + nz * (r + 0.002)); else P.push(x + u * nz + nx * 0.004, y + v, z - u * nx + nz * 0.004);
      N.push(nx, 0, nz); UV.push((u0 + (w * i) / n) / S[1], (v0 + h * (1 - j)) / S[2]); G.push(u, v, seed); if (sheet === INKS) C.push(tint.r, tint.g, tint.b);
    }
    for (let i = 0; i < n; i++) { const p = o + i, q = p + n + 1; I.push(p, p + 1, q + 1, p, q + 1, q); }
  }
  if (!I.length) return null; const g = new THREE.BufferGeometry();
  for (const [k, d, s] of [['position', P, 3], ['normal', N, 3], ['uv', UV, 2], ['aFarba', G, 3], ...(C.length ? [['aTusz', C, 3]] : [])]) g.setAttribute(k, new THREE.Float32BufferAttribute(d, s)); g.setIndex(I); g.computeBoundingSphere(); return g;
}

// Atlasy: tekstury bez obrazu, dopóki loadGraffiti() nie wgra ich na kartę; do tego czasu materiały są niewidoczne.
const STRIP = 512; // wierszy na jedną porcję, ok. 8 MB
const sheets = ATLAS.map(([file, w, h], i) => { const map = new THREE.Texture(); Object.assign(map, i === INKS ? { format: THREE.RedFormat } : { colorSpace: THREE.SRGBColorSpace }, { anisotropy: 8, flipY: false }); map.image = { width: w, height: h }; return { file, w, h, map, mats: [], ready: false }; });
const wait = [], works = Promise.all([0, INKS].map((i) => new Promise((ok) => { wait[i] = ok; }))); // obrazy atlasów dla skateparku

/** Woła draw(mury, podpisy) raz, gdy oba atlasy są wczytane; podpisy to jasność = krycie. */
export async function withWorks(draw) { const imgs = await works; draw(...imgs); for (const i of imgs) i.close(); }

/** Wczytuje atlasy po uruchomieniu miasta. Obraz rozpakowuje się poza głównym wątkiem, a na kartę idzie pasami, więc gra się nie zacina. */
export async function loadGraffiti(renderer) {
  const load = new Porcje(renderer), raw = { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }, at = new THREE.Vector2();
  for (const [i, s] of sheets.entries()) try {
    const res = await fetch(`${import.meta.env?.BASE_URL ?? '/'}img/${s.file}`); if (!res.ok) throw new Error(res.status);
    const img = await createImageBitmap(await res.blob(), raw), t = s.map; t.source.dataReady = false; t.needsUpdate = true; renderer.initTexture(t); t.source.dataReady = true; await load.krok(Infinity);
    for (let y = 0; y < s.h; y += STRIP) {
      const h = Math.min(STRIP, s.h - y), part = new THREE.Texture(await createImageBitmap(img, 0, y, s.w, h, raw)); part.format = t.format; t.mipmapsAutoUpdate = y + h >= s.h;
      renderer.copyTextureToTexture(part, t, null, at.set(0, y)); part.image.close(); await load.krok(Infinity);
    }
    s.ready = true; for (const m of s.mats) m.visible = true; if (wait[i]) wait[i](img); else img.close();
  } catch (e) { console.warn(`Graffiti ${s.file}:`, e.message); }
}

function paint(sheet) {
  const s = sheets[sheet], m = new THREE.MeshLambertMaterial({ map: s.map, transparent: true, depthWrite: false }), tag = ['mury', 'wlepki', 'podpisy'][sheet], ink = sheet === INKS; m.name = `graffiti ${tag}`; m.visible = s.ready; s.mats.push(m);
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>\nattribute vec3 aFarba; varying vec3 vFarba;${ink ? ' attribute vec3 aTusz; varying vec3 vTusz;' : ''}`)
      // Przybliżenie do oka o 0,15% nie zmienia obrazu, a z daleka chroni przed migotaniem ze ścianą.
      .replace('#include <project_vertex>', `#include <project_vertex>\nvFarba = aFarba;${ink ? ' vTusz = aTusz;' : ''} gl_Position = projectionMatrix * vec4(mvPosition.xyz * 0.9985, 1.);${sheet === STICKERS ? ` if (mvPosition.z < -${FAR}.) gl_Position = vec4(2., 2., 2., 1.);` : ''}`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vFarba;${ink ? ' varying vec3 vTusz;' : ''} ${NOISE}`).replace('#include <map_fragment>', `${ink ? 'diffuseColor = vec4(vTusz, texture2D(map, vMapUv).r);' : '#include <map_fragment>'}
      { vec2 p = vFarba.xy + vFarba.z * 37.; float px = max(fwidth(vFarba.x), fwidth(vFarba.y)), near = 1. - smoothstep(0.004, 0.016, px), age = fract(vFarba.z * 7.31);
        ${sheet === STICKERS ? `
        float dirt = nVal(p * 34.), scratch = nVal(p * vec2(160., 22.)); // papier: zabrudzenie i zdarte paski
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(dot(diffuseColor.rgb, vec3(0.3, 0.6, 0.1))) * vec3(1., 0.97, 0.9), 0.10 + 0.30 * age) * (0.70 + 0.12 * dirt);
        diffuseColor.a *= 1. - near * step(0.55, age) * smoothstep(0.93 - 0.24 * (age - 0.55), 0.97 - 0.24 * (age - 0.55), scratch) * 0.8;` : `
        float grain = mix(0.5, nVal(p * 130.) * 0.6 + nVal(p * 310.) * 0.4, near), blot = nFbm(p * 2.3), rub = nVal(p * 21.) * 0.6 + nVal(p * 57.) * 0.4; // tynk przebija przez farbę
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(dot(diffuseColor.rgb, vec3(0.3, 0.6, 0.1))), 0.05 + 0.22 * age * blot) * (0.68 + 0.16 * grain + 0.06 * blot);
        diffuseColor.a *= (0.97 - 0.16 * age * blot) * (1. - 0.75 * smoothstep(0.80 - 0.24 * age, 0.95 - 0.16 * age, rub * 0.75 + grain * 0.35)); // starsze prace mają przetarcia`}
      }
      if (diffuseColor.a < 0.004) discard;`);
  };
  m.customProgramCacheKey = () => `graffiti ${tag}`; return m;
}

export function graffiti() {
  return ATLAS.flatMap((_, sheet) => { const g = build(sheet, [...GRAFFITI, ...zachodGraffiti(), ...kongresowaGraffiti(FRAME)]); if (!g) return []; const m = new THREE.Mesh(g, paint(sheet)); m.name = ['graffiti', 'wlepki', 'podpisy'][sheet]; m.receiveShadow = true; m.renderOrder = 2 + sheet * 0.1; return [m]; });
}
