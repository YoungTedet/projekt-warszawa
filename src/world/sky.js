import * as THREE from 'three';
import { NOISE } from './noise.js';
import { worldUniforms } from './shared.js';

// Pory dnia przełączane klawiszem N. Azymut liczony od północy zgodnie z zegarem.
export const TIMES = [
  { id: 'day', label: 'Dzień', az: 215, el: 46, sun: '#fff4e0', sunI: 3.1, sky: '#c9dcf0', ground: '#a19a8a', hemiI: 1.55, top: '#4f8cc9', low: '#cfdfec', night: 0, disc: 1, fog: [450, 2600] },
  { id: 'golden', label: 'Złota godzina', az: 262, el: 19, sun: '#ffb876', sunI: 4.2, sky: '#c4cbe6', ground: '#b0967c', hemiI: 1.9, top: '#5f83b8', low: '#f3c79a', night: 0.14, disc: 1, fog: [350, 2300] },
  { id: 'night', label: 'Noc', az: 150, el: 40, sun: '#9fb2de', sunI: 1.1, sky: '#7d86ad', ground: '#8a6f52', hemiI: 1.9, top: '#0c1430', low: '#3b3d55', night: 1, disc: 0, fog: [250, 2200] },
];

export class Sky {
  constructor(scene, renderer) {
    this.scene = scene; this.renderer = renderer; this.index = 0;
    renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
    renderer.shadowMap.autoUpdate = false; // świat jest statyczny, mapę cieni liczymy tylko po przesunięciu
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.hemi = new THREE.HemisphereLight();
    this.sun = new THREE.DirectionalLight(); this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(4096, 4096); this.sun.shadow.normalBias = 0.12; this.sun.shadow.bias = -0.0001;
    scene.add(this.hemi, this.sun, this.sun.target);
    scene.fog = new THREE.Fog('#fff', 400, 3000);
    this.uniforms = { top: { value: new THREE.Color() }, low: { value: new THREE.Color() }, sunDir: { value: new THREE.Vector3() }, sunCol: { value: new THREE.Color() }, disc: { value: 1 }, night: { value: 0 } };
    this.dome = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 24), new THREE.ShaderMaterial({
      uniforms: this.uniforms, side: THREE.BackSide, toneMapped: false, // mgła też omija mapowanie tonów, więc horyzont się zgadza
      depthTest: false, depthWrite: false, fog: false,
      vertexShader: 'varying vec3 d; void main(){ d = position; vec4 p = projectionMatrix * vec4(mat3(viewMatrix) * position * 100., 1.); gl_Position = p; }',
      fragmentShader: `varying vec3 d; uniform vec3 top, low, sunDir, sunCol; uniform float disc, night; ${NOISE}
        float h(vec3 p){ return fract(sin(dot(p, vec3(12.99, 78.23, 37.72))) * 43758.5453); }
        void main(){ vec3 n = normalize(d); float y = max(n.y, 0.);
          vec3 c = mix(low, top, pow(smoothstep(0., 0.75, y), 0.6));
          float s = max(dot(n, sunDir), 0.);
          c += sunCol * disc * smoothstep(0.0, 0.12, n.y) * (smoothstep(0.9994, 0.9997, s) * 3. + pow(s, 60.) * 0.25 + pow(s, 6.) * 0.10);
          vec3 q = n * 150., g = floor(q); c += night * step(0.997, h(g)) * (1. - smoothstep(0.05, 0.22, length(q - g - 0.5))) * smoothstep(0.08, 0.4, y) * 0.8;
          // Chmury kłębiaste na płaskim pułapie; od strony słońca jaśniejsze, od spodu szare.
          if (n.y > 0.01) {
            vec2 q2 = n.xz / (n.y + 0.10) * 0.95 + 3.7;
            float d0 = nFbm(q2), d1 = nFbm(q2 + sunDir.xz * 0.16), cover = smoothstep(0.50, 0.72, d0) * smoothstep(0.01, 0.16, n.y);
            float lit = clamp(0.62 + (d0 - d1) * 2.6, 0., 1.);
            vec3 cloud = mix(mix(low, top, 0.35) * 0.72, mix(vec3(1.), sunCol, 0.45) * 1.02, lit);
            cloud = mix(cloud, low * (0.7 + 0.5 * lit), night);
            c = mix(c, cloud, cover * mix(0.88, 0.55, night));
          }
          gl_FragColor = vec4(c, 1.);
          #include <colorspace_fragment>
        }` }));
    this.dome.renderOrder = -200; this.dome.frustumCulled = false; scene.add(this.dome);
    this.at = new THREE.Vector3(Infinity, 0, 0); this.range = 0;
    this.set(0);
  }
  get current() { return TIMES[this.index]; }
  next() { this.set((this.index + 1) % TIMES.length); return this.current; }
  set(i) {
    this.index = i;
    const t = TIMES[i], az = (t.az * Math.PI) / 180, el = (t.el * Math.PI) / 180;
    this.dir = new THREE.Vector3(Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el));
    this.sun.color.set(t.sun); this.sun.intensity = t.sunI;
    this.hemi.color.set(t.sky); this.hemi.groundColor.set(t.ground); this.hemi.intensity = t.hemiI;
    const u = this.uniforms;
    u.top.value.set(t.top); u.low.value.set(t.low); u.sunCol.value.set(t.sun); u.sunDir.value.copy(this.dir); u.disc.value = t.disc; u.night.value = t.id === 'night' ? 1 : 0;
    this.scene.fog.color.set(t.low); [this.scene.fog.near, this.scene.fog.far] = t.fog;
    worldUniforms.uNight.value = t.night; worldUniforms.uLamps.value = t.id === 'night' ? 1 : 0; worldUniforms.uSkyTop.value.set(t.top); worldUniforms.uSkyLow.value.set(t.low);
    this.refresh();
  }
  refresh() { this.at.x = Infinity; }
  touch() { this.renderer.shadowMap.needsUpdate = true; }
  // Przesuwa okno cieni za graczem skokami, żeby krawędzie cieni nie pływały.
  update(x, y, z) {
    const range = y > 60 ? 900 : 320, step = range / 8;
    if (range === this.range && Math.hypot(x - this.at.x, z - this.at.z) < step) return;
    this.range = range; this.at.set(Math.round(x / step) * step, 0, Math.round(z / step) * step);
    const cam = this.sun.shadow.camera;
    cam.left = cam.bottom = -range; cam.right = cam.top = range; cam.near = 10; cam.far = 3200; cam.updateProjectionMatrix();
    this.sun.target.position.copy(this.at); this.sun.position.copy(this.at).addScaledVector(this.dir, 1600);
    this.sun.updateMatrixWorld(); this.sun.target.updateMatrixWorld();
    this.renderer.shadowMap.needsUpdate = true;
  }
}
