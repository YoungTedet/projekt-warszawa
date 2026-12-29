// Materiały wnętrz hotelu: tekstury CC0 (docs/modele.md), światło wypieczone w wierzchołkach i odbicia pokoju. Światło liczy scripts/mariola/wypiek.js, tu jest tylko odczyt.
import * as THREE from 'three';
export const BASE = import.meta.env?.BASE_URL ?? '/', ZAKRES = 16, SONDA = 0.8; // największe natężenie, jakie mieści się w bajcie (pierwiastek), i odstęp punktów pomiaru światła dla rzeczy ruchomych
// Wspólne dla wszystkich materiałów: pudełko pokoju (odbicia biegną po jego ścianach), latarki strażników i ogólna jasność.
export const U = { uB0: { value: new THREE.Vector3() }, uB1: { value: new THREE.Vector3() }, uBC: { value: new THREE.Vector3() }, uSr: { value: 1 }, uMoc: { value: new THREE.Vector3(1, 1, 1) }, uLatP: { value: [0, 1, 2].map(() => new THREE.Vector4(0, 0, 0, 0)) }, uLatK: { value: [0, 1, 2].map(() => new THREE.Vector4(0, 0, 1, 1)) } };
export function wypieczone(m, dodatek = '') {
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U); sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aS, aK; varying vec3 vSw, vKi, vWP;').replace('#include <project_vertex>', `#include <project_vertex>\nvSw = aS * aS * ${ZAKRES}.; vKi = aK; vWP = (modelMatrix * vec4(transformed, 1.)).xyz;`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vSw, vKi, vWP; uniform vec3 uB0, uB1, uBC, uMoc; uniform float uSr; uniform vec4 uLatP[3], uLatK[3];').replace('#include <lights_fragment_end>', `{
      vec3 nW = normalize((vec4(normal, 0.) * viewMatrix).xyz), gW = normalize((vec4(nonPerturbedNormal, 0.) * viewMatrix).xyz), kW = normalize(vKi + 1e-4); vec3 sw = max(vSw, 0.) * uMoc;
      irradiance = sw * clamp((0.3 + 0.7 * max(dot(nW, kW), 0.)) / (0.3 + 0.7 * max(dot(gW, kW), 0.)), 0.35, 2.2);
      for (int i = 0; i < 3; i++) if (uLatP[i].w > 0.) { vec3 d = uLatP[i].xyz - vWP; float r = length(d); d /= r; float k = smoothstep(uLatK[i].w, uLatK[i].w + 0.09, -dot(d, uLatK[i].xyz)) + 0.10 * smoothstep(uLatK[i].w - 0.35, uLatK[i].w, -dot(d, uLatK[i].xyz)); irradiance += vec3(1., 0.93, 0.78) * k * (0.15 + 0.85 * max(dot(nW, d), 0.)) * 26. / (1.2 + r * r * 0.42) * smoothstep(uLatP[i].w, uLatP[i].w * 0.8, r); }
      ${dodatek}
      #if defined( USE_ENVMAP ) && defined( ENVMAP_TYPE_PMREM )
        vec3 vW = normalize(cameraPosition - vWP), rf = reflect(-vW, nW); rf = normalize(mix(rf, nW, pow4(material.roughness))); vec3 q = max((uB1 - vWP) / rf, (uB0 - vWP) / rf); float dl = clamp(min(min(q.x, q.y), q.z), 0., 60.); vec3 kier = normalize(vWP + rf * dl - uBC);
        radiance = textureLod(envMap, kier, roughnessToMip(material.roughness)).rgb * envMapIntensity * clamp(0.25 + 0.75 * dot(irradiance, vec3(0.3, 0.6, 0.1)) / uSr, 0.05, 1.6);
      #endif
      clearcoatRadiance = vec3(0.); }
      #include <lights_fragment_end>
      reflectedLight.directDiffuse = vec3(0.); reflectedLight.directSpecular = vec3(0.);`);
  }; m.customProgramCacheKey = () => `hotel-wypiek${dodatek}`; return m;
}
// Nazwa: [bok kafla w metrach, szorstkość, wypukłość]
const TEX = { trawertyn: [2.2, 0.55, 0.5], marmur: [2.4, 0.42, 0.5], orzech: [1.5, 0.62, 0.5], wisnia: [0.9, 0.5, 0.5], wykladzina: [0.9, 1, 1], aksamit: [0.6, 0.9, 0.7], frotte: [0.28, 1, 1], len: [0.35, 1, 0.8], kafle: [1.3, 0.55, 0.8], gres: [2, 0.75, 0.4], lamperia: [2.6, 0.7, 0.7], tynk: [2, 0.95, 0.6], gips: [1.4, 1, 0.5], posadzka: [3, 0.62, 0.6], skora: [0.7, 0.8, 0.8] };
export const WSZYSTKIE = Object.keys(TEX);
export const bok = (n) => TEX[n.replace(/\d$/, '')]?.[0] ?? 1;
const PROSTE = { lak: { roughness: 0.42 }, mat: { roughness: 0.88 }, plastik: { roughness: 0.3 }, mosiadz: { roughness: 0.24, metalness: 1 }, stal: { roughness: 0.36, metalness: 1 }, chrom: { roughness: 0.09, metalness: 1 } };
export class Materialy {
  constructor() { this.m = {}; this.ld = new THREE.TextureLoader(); this.pliki = []; }
  tex(n, k) { const t = this.ld.load(`${BASE}img/mariola/tex/${n}-${k}.webp`, () => gotowe(), undefined, () => gotowe()); let gotowe; this.pliki.push(new Promise((r) => { gotowe = r; })); if (k === 'b') t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t; }
  get(n) {
    if (this.m[n]) return this.m[n]; let m; if (TEX[n]) { const [, r, w] = TEX[n]; m = new THREE.MeshStandardMaterial({ map: this.tex(n, 'b'), normalMap: this.tex(n, 'n'), roughnessMap: this.tex(n, 'r'), vertexColors: true, roughness: r, metalness: 0, normalScale: new THREE.Vector2(w, w) }); wypieczone(m); }
    else if (n === 'swieci') m = new THREE.MeshBasicMaterial({ vertexColors: true }); else if (n === 'szklo') m = wypieczone(new THREE.MeshStandardMaterial({ vertexColors: true, transparent: true, opacity: 0.16, roughness: 0.04, metalness: 0, depthWrite: false }));
    else m = wypieczone(new THREE.MeshStandardMaterial({ vertexColors: true, ...PROSTE[n] })); m.name = `hotel ${n}`; return (this.m[n] = m);
  }
  // Wzór rysowany na płótnie (dywan, tapeta) na splocie z istniejącej tekstury.
  wzor(n, splot, plotno, bokM) { const t = new THREE.CanvasTexture(plotno); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; const nm = this.tex(splot, 'n'), k = bokM / TEX[splot][0]; nm.repeat.set(k, k); const m = wypieczone(new THREE.MeshStandardMaterial({ map: t, normalMap: nm, vertexColors: true, roughness: splot === 'len' ? 0.8 : 0.97, normalScale: new THREE.Vector2(0.8, 0.8) })); m.name = `hotel ${n}`; TEX[n] = [bokM, 1, 1]; return (this.m[n] = m); }
  czekaj() { return Promise.all(this.pliki); }
}
