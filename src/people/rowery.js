// Pięć rowerów, które ChatGPT przypisał osobom z obsady (public/miasto/rowery.dat, pakuje scripts/miasto/rowery.mjs). Każdy jest jeden w mieście i jedzie zawsze pod swoim właścicielem.
// Koła, korba i pedały kręcą się w shaderze: `aMeta.y` to część (0 rama, 1 i 2 koła, 3 korba, 4 i 5 pedały), a wymiary są w rowery-dane.js, tych samych, z których poza jeźdźca (`wlasny` w clips.js).
import * as THREE from 'three';
import { otworz, rozwin } from './miasto.js';
import { ROWERY } from './rowery-dane.js';
import { compile } from '../world/shaders.js';
import { tablicaKTX2, wgrajSiatke } from '../world/porcje.js';

const POLA = [['position', 'pos', Int16Array, 4, true], ['normal', 'nor', Int8Array, 4, true], ['uv', 'uv', Int16Array, 2, true], ['aKol', 'kol', Uint8Array, 4, true], ['aMeta', 'meta', Uint8Array, 4, false]];
const DALEJ = 16, KONIEC = 160; // m: od DALEJ rysuje się prostsza siatka, za KONIEC roweru nie widać
const VERT = `attribute vec4 aKol, aMeta; uniform float uUv; uniform vec2 uKat; uniform vec4 uOs, uKola; varying vec3 vPig; varying vec3 vTk; vec3 rN;
  vec2 kreci(vec2 p, vec2 o, float a){ float s = sin(a), c = cos(a); p -= o; return vec2(p.x * c + p.y * s, p.y * c - p.x * s) + o; }
  vec3 rower(vec3 p, vec3 n){
    float k = aMeta.y; p *= 2.; vTk = vec3(uv * uUv, aMeta.x - 1.); vPig = aKol.rgb * aKol.rgb;
    if (k > .5 && k < 1.5) { p.xy = kreci(p.xy, uKola.xy, uKat.x); n.xy = kreci(n.xy, vec2(0.), uKat.x); } else if (k > 1.5 && k < 2.5) { p.xy = kreci(p.xy, uKola.zw, uKat.x); n.xy = kreci(n.xy, vec2(0.), uKat.x); }
    else if (k > 2.5 && k < 3.5) { p.xy = kreci(p.xy, uOs.xy, uKat.y); n.xy = kreci(n.xy, vec2(0.), uKat.y); } else if (k > 3.5) { vec2 r = vec2(0., k < 4.5 ? -uOs.z : uOs.z); p.xy += kreci(r, vec2(0.), uKat.y) - r; } /* pedał zostaje poziomo */
    rN = n; return p; }`;
const FRAG = 'varying vec3 vPig; varying vec3 vTk; uniform highp sampler2DArray tRowery;', KOLOR = '{ vec2 gx = dFdx(vTk.xy), gy = dFdy(vTk.xy); vec4 t = vTk.z < -.5 ? vec4(1.) : textureGrad(tRowery, vec3(vTk.xy, floor(vTk.z + .5)), gx, gy); if (t.a < .4) discard; diffuseColor.rgb *= vPig * t.rgb; }';

function materialy(R, wspolne) {
  const U = { ...wspolne, uKat: { value: new THREE.Vector2() }, uOs: { value: new THREE.Vector4(R.korba[0], R.korba[1], R.ramie, 0) }, uKola: { value: new THREE.Vector4(...R.tyl, ...R.przod) } }, m = new THREE.MeshPhongMaterial({ specular: 0x2a2a2a, shininess: 46, side: THREE.DoubleSide }), d = new THREE.MeshDepthMaterial({ depthPacking: THREE.BasicDepthPacking, side: THREE.DoubleSide });
  const vert = (sh) => { Object.assign(sh.uniforms, U); sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>\n${VERT}`).replace('#include <begin_vertex>', 'vec3 transformed = rower(position, normal);'); };
  m.onBeforeCompile = (sh) => { vert(sh); sh.vertexShader = sh.vertexShader.replace('#include <beginnormal_vertex>', 'rower(position, normal); vec3 objectNormal = rN;'); sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\n${FRAG}`).replace('#include <color_fragment>', KOLOR); };
  d.onBeforeCompile = vert; m.customProgramCacheKey = () => 'rower'; d.customProgramCacheKey = () => 'rower-cien'; return { m, d, U };
}

export class Rowery {
  constructor(scene) { this.scene = scene; this.gdzie = new Map(); this.on = false; }
  static async load({ scene, renderer, camera, target, base, porcje, loader }) {
    const q = new Rowery(scene), { buf, info, P } = await otworz(`${base}rowery.dat`), g = new THREE.BufferGeometry(); if (info.rowery.length !== ROWERY.length || info.rowery.some((r, i) => r.osoba !== ROWERY[i].id)) throw new Error('rowery.dat z innej wersji niż rowery-dane.js');
    for (const [nazwa, k, T, size, norm] of POLA) g.setAttribute(nazwa, new THREE.BufferAttribute(await rozwin(buf, P[k], new T(info.v * size), size, porcje), size, norm)); g.setIndex(new THREE.BufferAttribute(await rozwin(buf, P.idx, new Uint32Array(P.idx[1]), 1, porcje), 1));
    const obrazy = await tablicaKTX2(renderer, loader, Array.from({ length: info.obrazy }, (_, i) => `${base}m/r${i + 1}.ktx2`), { kolor: true, powtarzaj: true, porcje }), wspolne = { tRowery: { value: obrazy }, uUv: { value: info.uv } }; await wgrajSiatke(renderer, g, porcje); const siatki = [];
    info.rowery.forEach((r, i) => { // jedna geometria dla wszystkich; każdy rower i poziom bierze z niej swój zakres indeksów
      const { m, d, U } = materialy(ROWERY[i], wspolne), lods = r.poziomy.map(([od, ile]) => { const h = new THREE.BufferGeometry(); for (const k in g.attributes) h.setAttribute(k, g.attributes[k]); h.setIndex(g.index); h.setDrawRange(od, ile); h.boundingSphere = new THREE.Sphere(new THREE.Vector3(0.05, 0.6, 0), 1.2); const e = new THREE.Mesh(h, m); e.customDepthMaterial = d; e.castShadow = e.receiveShadow = true; e.rotation.order = 'YXZ'; e.visible = false; e.name = `rower ${r.osoba}`; siatki.push(e); return e; });
      q.gdzie.set(r.osoba, { lods, U, kolo: ROWERY[i].kolo });
    });
    await compile(renderer, siatki.slice(0, 1), camera, scene, target); scene.add(...siatki); q.on = true; return q;
  }
  ma(id) { return this.on && this.gdzie.has(id); }
  // Położenie jak u jeźdźca; `korba` to ten sam kąt, który wybiera klatkę pozy (0: lewy pedał z przodu), a w pliku lewy pedał jest na dole.
  put(id, x, z, ang, droga, korba, lean, d) { const R = this.gdzie.get(id), k = d > KONIEC ? -1 : d > DALEJ ? 1 : 0; R.lods.forEach((e, i) => { e.visible = i === k; if (i === k) { e.position.set(x, 0, z); e.rotation.set(lean, -ang, 0); } }); R.U.uKat.value.set((droga / R.kolo) % (Math.PI * 2), korba - Math.PI / 2); }
  schowaj(id) { for (const e of this.gdzie.get(id).lods) e.visible = false; }
}
