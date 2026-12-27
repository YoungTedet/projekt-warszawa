// Światła na skrzyżowaniach: zgaszone soczewki są ciemne, zapalona świeci i ma poświatę widoczną z daleka. Stan bierze z tej samej funkcji, której słuchają auta, tramwaje i piesi.
import * as THREE from 'three';
import { lampy } from './traffic.js';
import { readProps, signalLenses, PROP } from '../data/props.js';
import { worldUniforms } from '../world/shared.js';

const ZGASZONE = ['#07170c', '#1a1404', '#1d0504'], ZAPALONE = ['#35ff86', '#ffb81f', '#ff2a1c'], barwa = (l) => l.map((c) => new THREE.Color(c)), OFF = barwa(ZGASZONE), ON = barwa(ZAPALONE); // 0 zielone, 1 żółte, 2 czerwone
const poswiata = () => new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uNight: worldUniforms.uNight },
  vertexShader: `attribute vec3 aBarwa; attribute vec4 aGdzie; attribute float aR; uniform float uNight; varying vec2 vP; varying vec3 vC;
    void main() { vec4 p = viewMatrix * vec4(aGdzie.xyz, 1.); vec3 ku = cameraPosition - aGdzie.xyz; float d = length(ku), przod = smoothstep(0.02, 0.35, dot(ku / d, vec3(-cos(aGdzie.w), 0., -sin(aGdzie.w))));
      float r = max(aR * 4.6, min(d * 0.0115, 1.2)); p.xyz += normalize(-p.xyz) * 0.16; p.xy += position.xy * r; gl_Position = projectionMatrix * p; vP = position.xy; vC = aBarwa * przod * mix(0.9, 1.15, uNight) * (1. - smoothstep(350., 520., d)); if (przod * (aBarwa.r + aBarwa.g) < 0.01) gl_Position = vec4(2., 2., 2., 1.); }`,
  fragmentShader: `varying vec2 vP; varying vec3 vC; void main() { float q = length(vP); if (q > 1.) discard; float k = 1. - q; gl_FragColor = vec4(vC * (k * k * k * 1.25 + smoothstep(0.7, 1., k) * 0.5), 1.); }`,
});

export class Swiatla {
  constructor(city) {
    this.list = Object.values(city.tiles).flatMap((t) => readProps(t.props)).filter((p) => p.type === PROP.SIGNAL || p.type === PROP.PEDSIG).flatMap((p) => signalLenses(p).map((l) => ({ ...l, p, pieszy: p.type === PROP.PEDSIG }))); this.group = new THREE.Group(); this.group.name = 'światła'; this.stan = '';
    const n = this.list.length, o = new THREE.Object3D(), gdzie = new Float32Array(n * 4), r = new Float32Array(n); this.barwy = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3);
    this.lens = new THREE.InstancedMesh(new THREE.CircleGeometry(0.095, 14).rotateY(-Math.PI / 2), new THREE.MeshBasicMaterial({ toneMapped: false }), n);
    this.list.forEach(({ p, v, y, r: R }, i) => { const c = Math.cos(p.a), q = Math.sin(p.a), x = p.x - c * 0.112 - q * v, z = p.z - q * 0.112 + c * v; o.position.set(x, y, z); o.rotation.set(0, -p.a, 0); o.scale.setScalar(R / 0.095); o.updateMatrix(); this.lens.setMatrixAt(i, o.matrix); gdzie.set([x, y, z, p.a], i * 4); r[i] = R; });
    this.lens.computeBoundingSphere(); const g = new THREE.InstancedBufferGeometry(), kwad = new THREE.PlaneGeometry(2, 2); g.index = kwad.index; g.setAttribute('position', kwad.attributes.position); g.setAttribute('aGdzie', new THREE.InstancedBufferAttribute(gdzie, 4)); g.setAttribute('aR', new THREE.InstancedBufferAttribute(r, 1)); g.setAttribute('aBarwa', this.barwy); g.instanceCount = n;
    this.glow = new THREE.Mesh(g, poswiata()); this.glow.frustumCulled = false; this.glow.renderOrder = 5; this.group.add(this.lens, this.glow);
  }
  update(time) {
    const A = lampy(0, time), B = lampy(1, time), stan = `${A.auta}${A.piesi}${B.auta}${B.piesi}`; if (stan === this.stan) return; this.stan = stan;
    this.list.forEach((l, i) => { const L = (l.klasa ??= lampy.klasa(l.p.a)) ? B : A, on = ((l.pieszy ? L.piesi : L.auta) >> l.s) & 1, c = on ? ON[l.s] : OFF[l.s]; this.lens.setColorAt(i, c); this.barwy.setXYZ(i, on ? c.r : 0, on ? c.g : 0, on ? c.b : 0); }); this.lens.instanceColor.needsUpdate = true; this.barwy.needsUpdate = true;
  }
}
