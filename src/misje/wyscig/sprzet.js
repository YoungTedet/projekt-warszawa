// Rzeczy do misji z wyścigiem: duża hulajnoga (ta sama co w scence z miasta, bez logo), puszka „Hard Boost”, e-papieros, brokuł, chmury, iskry, strzałki trasy, szyba, kartony i rampa.
import * as THREE from 'three';
import { rama, kolo, brokul, siatka } from '../../people/scenki-hulajnoga.js';
import { siatkaR } from './material.js';
import { Kierownica } from './kierownica.js';
import { box, cyl, paint } from '../../world/parts.js';
import { mat } from '../../world/przedmioty.js';
import { worldUniforms } from '../../world/shared.js';

export const KOLO = 0.125, OSIE = [-0.52, 0.5];
const R0 = new Map(); let K0 = null;
// Hulajnoga: przód w +x, stoi na y = 0. `krec(m)` obraca koła o przejechane metry.
export class Hulajka {
  constructor(barwa = '#d4471f') { const G = (this.root = new THREE.Group()), N = (this.nad = new THREE.Group()); G.rotation.order = 'YXZ'; if (!R0.has(barwa)) R0.set(barwa, rama(true, barwa)); K0 ??= kolo(); this.kola = OSIE.map((x) => { const k = siatkaR(K0, 'koło'); k.position.set(x, KOLO, 0); return k; }); G.add(this.kola[0], N); N.add(siatkaR(R0.get(barwa), 'hulajnoga')); this.kier = new Kierownica(this.kola[1], barwa); N.add(this.kier.root); }
  staw(x, y, z, ang, pochyl = 0, zadarcie = 0) { this.root.position.set(x, y, z); this.root.rotation.set(pochyl, -ang, zadarcie); }
  // Ugięcie zawieszenia (m, minus = w dół), nurkowanie przodu (m) i skręt kierownicy; koła zostają na ziemi.
  resor(ug, nurt, skret) { const N = this.nad; N.position.y = ug; N.rotation.z = nurt / 1.02; this.kola[1].position.y = KOLO - ug - nurt / 2; this.kier.skrec(skret); }
  krec(m) { for (const k of this.kola) k.rotation.z -= m / KOLO; }
}
export const fryzura = (kolor) => { const m = siatka(brokul(kolor), 'brokuł na głowie'); m.matrixAutoUpdate = false; return m; };
let zielony = null; export const warzywo = () => (zielony ??= brokul('#3f7d2c', 44, 1));
export function puszka() {
  const c = document.createElement('canvas'); c.width = 512; c.height = 256; const g = c.getContext('2d'), l = g.createLinearGradient(0, 0, 0, 256); l.addColorStop(0, '#16161a'); l.addColorStop(0.62, '#23232b'); l.addColorStop(1, '#c8ff2e'); g.fillStyle = l; g.fillRect(0, 0, 512, 256);
  for (const x of [0, 256]) { g.save(); g.translate(x + 128, 118); g.rotate(-0.1); g.textAlign = 'center'; g.fillStyle = '#c8ff2e'; g.font = 'italic 900 62px Arial, sans-serif'; g.fillText('HARD', 0, -8); g.fillStyle = '#fff'; g.font = 'italic 900 54px Arial, sans-serif'; g.fillText('BOOST', 0, 42); g.restore(); g.fillStyle = '#ff4d2e'; g.beginPath(); g.moveTo(x + 214, 40); g.lineTo(x + 190, 96); g.lineTo(x + 210, 96); g.lineTo(x + 196, 146); g.lineTo(x + 234, 82); g.lineTo(x + 214, 82); g.closePath(); g.fill(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const G = new THREE.Group(), bok = new THREE.Mesh(new THREE.CylinderGeometry(0.0285, 0.0285, 0.142, 24, 1, true), new THREE.MeshPhongMaterial({ map: t, shininess: 60 })), stal = new THREE.MeshPhongMaterial({ color: 0xb9bcc2, shininess: 80 }); G.add(bok); for (const k of [1, -1]) { const d = new THREE.Mesh(new THREE.CylinderGeometry(k > 0 ? 0.024 : 0.0285, k > 0 ? 0.0285 : 0.022, 0.012, 24), stal); d.position.y = k * 0.077; G.add(d); } G.name = 'Hard Boost'; G.traverse((o) => { o.castShadow = true; }); return G;
}
export function epapieros(kolor = '#ff5fa8') { const g = siatka(mergeP([paint(box(0.07, 0.022, 0.016, 0, 0, 0), ...mat('plastik', kolor)), paint(cyl(0.006, 0.008, 0.022, 10, 0, 0, 0).rotateZ(Math.PI / 2).translate(0.045, 0, 0), ...mat('plastik', '#f2f2f2'))]), 'e-papieros'); return g; } // ustnik w +x
const mergeP = (l) => { const P = [], N = [], C = []; for (const q of l) { const g = q.index ? q.toNonIndexed() : q; P.push(...g.attributes.position.array); N.push(...g.attributes.normal.array); C.push(...g.attributes.color.array); } const o = new THREE.BufferGeometry(); for (const [k, a] of [['position', P], ['normal', N], ['color', C]]) o.setAttribute(k, new THREE.Float32BufferAttribute(a, 3)); return o; };

// Kłęby: para z e-papierosa, dym spod opon, iskry i konfetti w jednej siatce (ten sam pomysł co traffic/spaliny.js).
const N = 260, V = new THREE.Vector3();
export class Kleby {
  constructor(parent) {
    const g = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(1, 1); g.index = q.index; g.setAttribute('position', q.attributes.position); this.at = new THREE.InstancedBufferAttribute(new Float32Array(N * 4), 4); this.how = new THREE.InstancedBufferAttribute(new Float32Array(N * 4), 4); for (const b of [this.at, this.how]) b.setUsage(THREE.DynamicDrawUsage); g.setAttribute('iAt', this.at); g.setAttribute('iHow', this.how); g.instanceCount = N;
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uLamps: worldUniforms.uLamps }, vertexShader: 'attribute vec4 iAt; attribute vec4 iHow; varying vec2 vQ; varying vec4 vH; void main(){ vQ = position.xy * 2.; vH = iHow; vec4 p = viewMatrix * vec4(iAt.xyz, 1.); p.xy += position.xy * iAt.w; gl_Position = projectionMatrix * p; }',
      fragmentShader: 'uniform float uLamps; varying vec2 vQ; varying vec4 vH; void main(){ float r = dot(vQ, vQ); if (r > 1. || abs(vH.w) < 0.004) discard; float ostre = step(vH.w, 0.), a = mix((1. - r) * (1. - r), 1., ostre) * abs(vH.w); gl_FragColor = vec4(vH.rgb * mix(1. - 0.55 * uLamps, 1., ostre) * (0.86 + 0.14 * vQ.y), a); }' });
    this.mesh = new THREE.Mesh(g, m); this.mesh.name = 'kłęby'; this.mesh.frustumCulled = false; this.mesh.visible = false; this.mesh.renderOrder = 5; parent.add(this.mesh); this.bits = Array.from({ length: N }, () => ({ t: 1, len: 1 })); this.i = 0;
  }
  // kolor: [r, g, b] liniowo; ostre: iskra albo konfetti (bez rozmycia); rosnie: m na życie; ciezkie: spada
  dodaj(x, y, z, { v = [0, 0, 0], len = 1, r = 0.3, rosnie = 1, k = 0.5, kolor = [0.9, 0.92, 0.95], ostre = false, ciezkie = 0 } = {}) { Object.assign(this.bits[this.i++ % N], { t: 0, len, x, y, z, vx: v[0], vy: v[1], vz: v[2], r, rosnie, k, kolor, ostre, ciezkie }); }
  chmura(x, y, z, ang, v, ile = 26, zyje = 5) { const c = Math.cos(ang), s = Math.sin(ang); for (let i = 0; i < ile; i++) { const a = Math.random() * 6.28, w = Math.random(); this.dodaj(x + (Math.random() - 0.5) * 0.7, y + (Math.random() - 0.4) * 0.5, z + (Math.random() - 0.5) * 0.7, { v: [c * v * (0.15 + 0.3 * w) + Math.cos(a) * 0.5, 0.12 + Math.random() * 0.3, s * v * (0.15 + 0.3 * w) + Math.sin(a) * 0.5], len: zyje * (0.6 + 0.4 * Math.random()), r: 0.5, rosnie: 1.9 + Math.random(), k: 0.5, kolor: [0.9, 0.92, 0.95] }); } }
  krok(dt) { let n = 0; this.bits.forEach((b, i) => { if (b.t < b.len) { b.t += dt; const u = Math.min(1, b.t / b.len), h = 1 - Math.min(1, dt * (b.ostre ? 0.6 : 1.8)); b.vx *= h; b.vz *= h; b.vy = b.vy * h - b.ciezkie * dt; b.x += b.vx * dt; b.y = Math.max(0.03, b.y + b.vy * dt); b.z += b.vz * dt; this.at.setXYZW(i, b.x, b.y, b.z, b.r + b.rosnie * Math.sqrt(u)); this.how.setXYZW(i, ...b.kolor, (b.ostre ? -1 : 1) * b.k * (1 - u) * Math.min(1, b.t * 10 + (b.ostre ? 1 : 0))); n++; } else this.how.setW(i, 0); }); this.mesh.visible = n > 0; if (n) this.at.needsUpdate = this.how.needsUpdate = true; }
}

// Droga wymalowana sprayem: duże strzałki co 5,5 m wzdłuż trasy, widoczne na 100 m; przed zakrętem pomarańczowe. Im dalej od osi jedzie gracz, tym są mocniejsze.
const S = 20, D = 5.5, ZIELEN = new THREE.Color(0x9dff00), POMARANCZ = new THREE.Color(0xff5a00);
function spray() {
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); g.lineWidth = 44; g.lineCap = g.lineJoin = 'round'; g.strokeStyle = '#fff'; g.shadowColor = '#fff'; g.shadowBlur = 9; for (const x of [66, 142]) { g.beginPath(); g.moveTo(x - 22, 46); g.lineTo(x + 52, 128); g.lineTo(x - 22, 210); g.stroke(); } g.shadowBlur = 0;
  let z = 7; const r = () => (z = (z * 16807) % 2147483647) / 2147483647; g.fillStyle = '#fff'; for (let i = 0; i < 260; i++) { const a = r() * 256, b = r() * 256; g.globalAlpha = 0.25 + r() * 0.5; g.beginPath(); g.arc(a, b, 0.5 + r() * 1.5, 0, 7); g.fill(); } g.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 900; i++) { g.globalAlpha = 0.1 + r() * 0.35; g.beginPath(); g.arc(r() * 256, r() * 256, 0.6 + r() * 1.8, 0, 7); g.fill(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 16; return t;
}
export class Strzalki {
  constructor(parent) { this.m = new THREE.InstancedMesh(new THREE.PlaneGeometry(2.1, 1.75).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: spray(), color: 0xffffff, transparent: true, opacity: 0.95, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }), S); this.m.frustumCulled = false; this.m.name = 'strzałki trasy'; this.m.renderOrder = 4; this.m.setColorAt(0, ZIELEN); this.o = new THREE.Object3D(); parent.add(this.m); }
  krok(punkt, nastepny, s, meta, ostrzej = 0) { const o = this.o, od = Math.ceil((s + 1.5) / D) * D; let n = 0; for (let i = 0; i < S; i++) { const q = od + i * D; if (q > meta) break; const p = punkt(q), z = nastepny(q, 16), k = Math.min(1, (S - i) / 5); o.position.set(p.x, 0.035, p.z); o.rotation.set(0, -p.ang, 0); o.scale.setScalar((z ? 1.18 : 0.95) + ostrzej * 0.3); o.scale.multiplyScalar(0.4 + 0.6 * k); o.updateMatrix(); this.m.setColorAt(n, z ? POMARANCZ : ZIELEN); this.m.setMatrixAt(n++, o.matrix); } this.m.count = n; this.m.instanceMatrix.needsUpdate = this.m.instanceColor.needsUpdate = true; }
}
// Pachołek i tablica ze strzałkami na zakręcie.
export const pacholek = () => { const l = [paint(box(0.36, 0.035, 0.36, 0, 0.018, 0), ...mat('guma', '#1c1c1e')), paint(cyl(0.028, 0.135, 0.62, 18, 0, 0.345, 0), ...mat('plastik', '#ff5a14'))]; for (const [y, h] of [[0.4, 0.1], [0.23, 0.07]]) { const r = (v) => 0.137 - (0.107 * (v - 0.035)) / 0.62; l.push(paint(cyl(r(y + h / 2), r(y - h / 2), h, 18, 0, y, 0), ...mat('plastik', '#f4f4f2'))); } return mergeP(l); };
export function tablica(strona) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 256; const g = c.getContext('2d'); g.fillStyle = '#15161a'; g.fillRect(0, 0, 512, 256); g.strokeStyle = '#ff8a1f'; g.lineWidth = 46; g.lineJoin = 'miter'; for (const x of [70, 210, 350]) { g.beginPath(); const a = strona > 0 ? x : 512 - x, d = strona * 84; g.moveTo(a, 34); g.lineTo(a + d, 128); g.lineTo(a, 222); g.stroke(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; const G = new THREE.Group(), m = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.75), new THREE.MeshBasicMaterial({ map: t })); m.position.set(0, 0.86, 0.021); G.add(m, siatka(mergeP([paint(box(1.56, 0.81, 0.036, 0, 0.86, 0), ...mat('plastik', '#f2f2ee')), ...[-0.6, 0.6].flatMap((x) => [paint(box(0.05, 0.5, 0.04, x, 0.24, 0), ...mat('ocynk', '#8f9498')), paint(box(0.22, 0.07, 0.42, x, 0.035, 0), ...mat('guma', '#1c1c1e'))])]), 'tablica zakrętu')); G.name = 'tablica'; return G; // przód w +z
}
export function meta() {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 160; const g = c.getContext('2d'); g.fillStyle = '#f4f4f0'; g.fillRect(0, 0, 1024, 160); g.fillStyle = '#111'; for (let i = 0; i < 32; i++) for (const j of [0, 4]) if ((i + (j ? 1 : 0)) % 2) g.fillRect(i * 32, j ? 136 : 0, 32, 24); g.font = '900 96px Arial, sans-serif'; g.textAlign = 'center'; g.fillText('META', 512, 114); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const G = new THREE.Group(), b = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 0.88), new THREE.MeshLambertMaterial({ map: t, side: THREE.DoubleSide })); b.position.y = 2.85; b.rotation.y = -Math.PI / 2; G.add(b); for (const z of [-2.8, 2.8]) { const p = siatka(paint(cyl(0.03, 0.035, 3.3, 12, 0, 1.65, z), ...mat('drewno', '#a9793f')), 'tyczka mety'); G.add(p); } G.name = 'meta'; return G; // prześcieradło na dwóch tyczkach
}
export const karton = () => { const G = paint(box(1, 1, 1, 0, 0, 0), ...mat('papier', '#a97a48')), t = paint(box(1.004, 0.004, 0.12, 0, 0.5, 0), ...mat('papier', '#d9c49a')); return mergeP([G, t]); };
export function szyba() { const G = new THREE.Group(), s = new THREE.Mesh(new THREE.BoxGeometry(2.5, 1.55, 0.02), new THREE.MeshPhongMaterial({ color: 0xbfe6f2, transparent: true, opacity: 0.3, shininess: 140, specular: 0xffffff, depthWrite: false })); s.position.y = 1.05; G.add(s); for (const [w, h, x, y] of [[2.52, 0.03, 0, 0.27], [2.52, 0.03, 0, 1.83], [0.03, 1.58, -1.25, 1.05], [0.03, 1.58, 1.25, 1.05]]) { const m = siatka(paint(box(w, h, 0.035, x, y, 0), ...mat('plastik', '#2f86c9')), 'ramka szyby'); G.add(m); } G.name = 'szyba'; return G; }
export function rampa(L, w, h) { const d = Math.hypot(L, h), a = Math.atan2(h, L), l = [paint(box(d, 0.035, w, 0, 0, 0).rotateZ(a).translate(L / 2, h / 2, 0), ...mat('sklejka', '#c79a5e'))]; for (const [x, k] of [[L - 0.12, h - 0.05], [L * 0.55, h * 0.5]]) for (const z of [-w / 2 + 0.25, 0, w / 2 - 0.25]) l.push(paint(box(0.3, k, 0.36, x, k / 2, z), ...mat('plastik', '#c23b2a'))); const m = siatka(mergeP(l), 'rampa ze sklejki'); return m; }
// Kładzie przedmiot w prawej dłoni postaci (kość 9). pion: puszka stoi, inaczej przedmiot celuje ustnikiem w usta.
export function wPalcach(P, o, pion = true, przechyl = 0) { const D = P.f.data, k = 9 * 12, q = [0.035, 0.79, 0.172], h = [0, 4, 8].map((r) => D[k + r] * q[0] + D[k + r + 1] * q[1] + D[k + r + 2] * q[2] + D[k + r + 3]), s = P.swiat(h); o.position.set(...s); if (pion) o.rotation.set(0, -P.ang, przechyl, 'YXZ'); else { const u = P.usta(); V.set(...u); o.up.set(0, 1, 0); const a = Math.atan2(u[2] - s[2], u[0] - s[0]), w = Math.atan2(u[1] - s[1], Math.hypot(u[0] - s[0], u[2] - s[2])); o.rotation.set(0, -a, w, 'YXZ'); } }
