import { NEW_LOOK } from '../look.js';
import * as THREE from 'three';
import { NOISE } from './noise.js';
import { worldUniforms } from './shared.js';
import { light, LightMaps, HAZE, meter } from './light.js';
import { ready } from './shaders.js';

// Pory dnia przełączane klawiszem N: Warszawa (52,2° N) w połowie czerwca. Azymut od północy zgodnie z zegarem.
// fog: początek i koniec mgły w metrach; kończy się przed skrajem dalekiego tła (config/far.js), więc horyzont nie ma krawędzi. haze: zasięg mgiełki powietrza.
// top/mid/low: zenit, ok. 12° nad horyzontem, horyzont (= mgła). glow: łuna przy słońcu, w nocy jasny północny horyzont.
// sunI i skyI: natężenie słońca i nieba na poziomej płaszczyźnie (w czerwcowe popołudnie słońce daje ok. 4 razy więcej światła niż niebo).
// disk: tangens promienia tarczy (z mgiełką wokół), od niego zależy półcień. ev: ekspozycja, tone: kontrast, nasycenie i ocieplenie (balans bieli). see: jasność kadru (logarytm), przy której aparat naświetla zwyczajnie, roof: o ile jaśniej celuje pod dachem i w wąskich miejscach, lift: największe rozjaśnienie; bloom: poświata.
const UNDER_EV = 1.9, UNDER_SEE = -1.95; // naświetlenie przy świetle opraw
export const TIMES = [
  { id: 'day', label: 'Dzień', az: 212, el: 48, sun: '#fff0d8', sunI: 5.4, sky: '#d0ddf6', skyI: 1.72, disk: 0.0055, ev: 1.45, lift: 2.6, tone: [1.38, 1.02], leaf: 0.8, see: -2.6, roof: 0.6, bloom: 0.06, top: '#2b5d9f', mid: '#6d9aca', low: '#c0cedb', glow: '#ffffff', glowI: 0.16, night: 0, disc: 1, fog: [350, 5600], haze: 2400, cover: 0.0, lit: '#e9ecef', dark: '#8596ac' },
  { id: 'golden', label: 'Złota godzina', az: 278, el: 20, sun: '#ffa95c', sunI: 6.6, sky: '#d9cfcd', skyI: 1.50, disk: 0.008, ev: 2.55, tone: [1.28, 1.18, 0.5], leaf: 0.5, see: -2.3, bloom: 0.12, top: '#4b7ab8', mid: '#a3bfd8', low: '#f3d8b2', glow: '#ffc77f', glowI: 0.85, night: 0.14, disc: 1, fog: [250, 5200], haze: 3300, cover: -0.09, lit: '#ffdcae', dark: '#9d9fb4' },
  { id: 'night', label: 'Noc', az: 165, el: 38, sun: '#a3b7e6', sunI: 0, sky: '#9794a8', skyI: 0.29, disk: 0.02, ev: 2.2, tone: [1.31, 1.12], see: -2.95, bloom: 0.50, top: '#0a0d19', mid: '#221f28', low: '#5a4b44', glow: '#978a88', glowI: 0.35, night: 1, disc: 0, fog: [200, 5200], haze: 5000, cover: -0.16, lit: '#574c49', dark: '#3b3534' },
];
// Nowy wygląd (look.js): ciepłe słońce, chłodny cień, mocniejszy kontrast.
if (NEW_LOOK) Object.assign(TIMES[0], { az: 153, el: 39, sun: '#ffdfb6', sunI: 7.4, disk: 0.0052, sky: '#c4d3f2', skyI: 1.95, ev: 2.2, see: -1.80, tone: [1.44, 1.02], haze: 1200, bloom: 0.16, leaf: 1.9, lift: 2.2, low: '#bccde2', mid: '#6695cc', top: '#2b5d9f' });
if (NEW_LOOK) { // Złota godzina: ciepłe jest tylko słońce, cień zostaje chłodny. Noc: łuna miasta nad dachami, wyżej niebo prawie czarne i szarobrunatne (docs/referencje-swiatlo.md), chłodny półmrok między ciepłymi plamami lamp.
  Object.assign(TIMES[1], { az: 257, el: 13, sun: '#ffa45a', sunI: 11.5, sky: '#9db4ec', skyI: 1.22, tone: [1.68, 1.10, 0.10], leaf: 1.2, see: -2.35, bloom: 0.22, haze: 2200, top: '#38649f', mid: '#86a8cf', low: '#f0bf8c', glow: '#ffae5c', glowI: 1.0, lit: '#ffcb94', dark: '#868ba8' }); // słońce nisko i prawie w osi Złotej, Chmielnej i Alej, jak na początku jesieni: długie cienie wzdłuż ulic
  Object.assign(TIMES[2], { sky: '#98a0b8', skyI: 0.42, see: -2.72, tone: [1.40, 1.08], leaf: 0.8, top: '#0b0d16', mid: '#25252d', low: '#735c4c', glow: '#a88c78', glowI: 0.42, lit: '#63564f', dark: '#2f2c30' });
}
const LOOKS = { // wywołanie zdjęcia, opis w light.js
  day: { cool: [0.96, 0.985, 1.05, 0.20], warm: [1.03, 1.01, 0.97, 0] },
  golden: { cool: [0.95, 0.98, 1.06, 0.18], warm: [1.03, 1.0, 0.96, 0.06] },
  night: { cool: [0.97, 0.99, 1.05, 0.14], warm: [1.02, 1.0, 0.98, 0.10] },
};
const GROUND_ALBEDO = 0.22, WALL_ALBEDO = 0.40, NEAR = 46;
const SHADOWS = [[1024, 512], [2048, 1024], [3072, 2048], [4096, 3072], [6144, 4096]]; // boki map cieni [daleka, bliska] dla poziomów jakości; 0 = bez cieni
// Niebo ze zdjęcia, osobno dla pory dnia: { file, az, gain }. file: górna połowa panoramy równoodległościowej (360° × 90°) w public/; az: azymut słońca na zdjęciu
// w stopniach, licząc od środka obrazu w prawo (obracamy zdjęcie do słońca z TIMES); gain: jasność. Tarczę i poświatę słońca rysuje kopuła, więc na zdjęciu słońca
// ma nie być (inaczej świeciłoby podwójnie, też w szybach). Bez wpisu albo bez pliku zostaje niebo liczone poniżej. Źródło zdjęcia dnia: docs/tekstury.md.
const PHOTOS = { day: { file: 'img/niebo-dzien.jpg', az: 34.26, gain: NEW_LOOK ? 1.38 : 1, vivid: NEW_LOOK ? 1.28 : 1 } };
const PHOTO = `varying vec2 vUv; uniform sampler2D tPhoto; uniform float turn, power, vivid;
  void main(){ float e = pow(vUv.y, 1. / 0.62); vec3 c = textureLod(tPhoto, vec2(vUv.x + turn, e), 0.).rgb * power; c = max(mix(vec3(dot(c, vec3(0.2126, 0.7152, 0.0722))), c, vivid), 0.); gl_FragColor = vec4(sqrt(clamp(c, 0., 1.)), smoothstep(0., 0.075, e)); }`; // przy horyzoncie zdjęcie przechodzi w mgiełkę, z którą zlewa się daleki plan
const UP = 0.62; // tekstura chmur: v = (wysokość / 90°)^UP, gęściej przy horyzoncie

// Chmury kłębiaste: przejście promienia przez warstwę 1,5–2,4 km, liczone raz dla pory dnia do tekstury dookoła nieba.
const CLOUDS = `varying vec2 vUv; uniform vec3 sunDir, lit, dark, low; uniform float cover; ${NOISE}
  const float B = 1500., H = 900.;
  // Pojedyncze chmury na siatce co 2,3 km, każda w swoim miejscu i rozmiarze; ciągła warstwa wyglądała z ulicy jak płyta nad miastem. Prosto nad głową jest ich mniej.
  float puff(vec2 p){ vec2 i = floor(p), f = fract(p); float m = 0.; for (int y = -1; y < 2; y++) for (int x = -1; x < 2; x++) { vec2 g = vec2(float(x), float(y)), c = g + 0.5 + (vec2(nHash(i + g), nHash(i + g + 31.7)) - 0.5) * 0.9 - f; float r = 0.42 + 0.42 * nHash(i + g + 71.3); m = max(m, 1. - dot(c, c) / (r * r)); } return max(m, 0.); }
  float field(vec2 p){ vec2 w = p + (vec2(nVal(p / 520.), nVal(p / 520. + 9.)) - 0.5) * 620., u = w / 2300. + 3.7, i = floor(u), f = fract(u); float e = 0.;
    for (int y = -1; y < 2; y++) for (int x = -1; x < 2; x++) { vec2 g = vec2(float(x), float(y)), k = i + g, o = g + 0.5 + (vec2(nHash(k + 5.1), nHash(k + 17.3)) - 0.5) * 0.8, c = o - f; float far = length((o + i - 3.7) * 2300.);
      if (nHash(k + 43.9) > (0.62 + cover * 1.5) * smoothstep(900., 5200., far)) continue; float r = 0.27 + 0.27 * nHash(k + 61.2), a = nHash(k + 83.) * 3.14; c = vec2(c.x * cos(a) + c.y * sin(a), (c.y * cos(a) - c.x * sin(a)) * 1.5); e = max(e, (1. - dot(c, c) / (r * r)) * min(1., r * 2.3)); }
    if (e < 0.01) return 0.; e = e * (1.7 - 0.7 * e); return clamp(e * 0.85 + (puff(w / 460.) - 0.45) * 0.55 * smoothstep(0., 0.25, e) + (puff(w / 210. + 5.) - 0.4) * 0.20, 0., 1.); }
  float dens(vec3 p, float m, bool fine){ float h = (p.y - B) / H; if (h < 0. || h > 1.) return 0.;
    float n = nVal3(p / 260.) * 0.55 + nVal3(p / 120.) * 0.45; if (fine) n = n * 0.66 + nVal3(p / 55.) * 0.22 + nVal3(p / 25.) * 0.12;
    float d = m - h * 1.02 - (0.80 - n) * (0.46 + 0.46 * h); return clamp(d * 4.2, 0., 1.) * smoothstep(0., 0.05, h); }
  void main(){
    float el = pow(vUv.y, 1. / ${UP.toFixed(2)}) * 1.5708, az = (vUv.x - 0.5) * 6.28319; vec3 n = vec3(sin(az) * cos(el), sin(el), -cos(az) * cos(el));
    float s = max(n.y, 0.035), t0 = B / s, t1 = min((B + H) / s, t0 + 5200.), dt = (t1 - t0) / 44., tr = 1.; vec3 c = vec3(0.);
    float mu = dot(n, sunDir), rim = pow(max(mu, 0.), 12.), jit = nHash(gl_FragCoord.xy);
    for (int i = 0; i < 44; i++) {
      vec3 p = n * (t0 + dt * (float(i) + jit)); float m = field(p.xz); if (m < 0.02) continue;
      float d = dens(p, m, true); if (d < 0.01) continue;
      float od = 0.; for (int j = 1; j < 6; j++) { vec3 q = p + sunDir * (float(j * j) * 26.); od += dens(q, field(q.xz), false) * float(2 * j - 1) * 26.; }
      float a = 1. - exp(-d * dt * 0.011), sun = exp(-od * 0.0075) * 0.75 + exp(-od * 0.0016) * 0.25, h = (p.y - B) / H;
      vec3 e = mix(dark * (0.62 + 0.62 * h + 0.30 * (1. - m)), lit * (1. + 0.5 * rim), sun * (0.55 + 0.45 * smoothstep(0., 0.5, h)) + 0.12 * h);
      c += tr * a * e; tr *= 1. - a; if (tr < 0.02) break;
    }
    // Pierzaste: cienkie smugi wysoko.
    vec2 q = n.xz / s * 9.; q = vec2(q.x * 0.35 + q.y * 0.12, q.y - q.x * 0.3); float ci = smoothstep(0.52, 0.85, nFbm(q * 0.30 + nFbm(q * 0.12) * 2.)) * 0.22 * smoothstep(0.12, 0.45, n.y);
    c += tr * ci * lit * 0.97; tr *= 1. - ci;
    float far = smoothstep(0.035, 0.24, n.y), a = 1. - tr; c = mix(low * a, c, far); a *= smoothstep(0.012, 0.09, n.y); // przy horyzoncie toną w mgiełce
    gl_FragColor = vec4(sqrt(max(c / max(1. - tr, 1e-3), 0.)), a);
  }`;

const sunAt = (t) => { const az = (t.az * Math.PI) / 180, el = (t.el * Math.PI) / 180; return new THREE.Vector3(Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el)); };

export class Sky {
  constructor(scene, renderer) {
    this.scene = scene; this.renderer = renderer; this.index = 0;
    renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
    renderer.shadowMap.autoUpdate = false; // mapę cieni liczymy po przesunięciu gracza albo na życzenie (touch)
    renderer.toneMapping = THREE.CustomToneMapping; // krzywa z light.js
    // Dwa okna cieni jednego słońca: dalekie na całą okolicę i bliskie, gęste, wokół gracza. Świeci tylko pierwsze światło (light.js),
    // drugie niesie samą mapę cieni. Kolejność ma znaczenie: shader bierze okna po numerach.
    this.sun = new THREE.DirectionalLight(); this.near = new THREE.DirectionalLight('#000', 0);
    this.quality = 3; this.reach = 320; this.sizes = SHADOWS[3]; this.wide = true; // opcje graficzne: setShadows() i setFar()
    for (const [l, size, bias] of [[this.sun, this.sizes[0], 0.10], [this.near, this.sizes[1], 0.025]]) { l.castShadow = true; l.shadow.mapSize.set(size, size); l.shadow.normalBias = bias; l.shadow.bias = 0; l.shadow.autoUpdate = false; l.shadow.camera.layers.enable(1); scene.add(l, l.target); } // warstwa 1: siatki kafli rysowane tylko do cieni (World.gather)
    for (const [k, l] of [['kwMatA', this.sun], ['kwMatB', this.near]]) { const m = l.shadow.matrix; m.clone = () => m; light[k].value = m; }
    const sm = renderer.shadowMap, draw = sm.render.bind(sm); sm.render = (lights, s, camera) => { if (sm.needsUpdate && s === scene) this.castShadows(draw, camera); else draw(lights, s, camera); };
    this.kinds = new WeakMap(); this.stage = new THREE.Object3D(); this.cache = new Map();
    this.hemi = new THREE.HemisphereLight(); // poza sceną: barwa światła w cieniu dla dalekiego tła (far.js)
    this.maps = new LightMaps(renderer, scene); this.frames = 0; this.ev = 0;
    scene.fog = new THREE.Fog('#fff', 400, 3000);
    const col = () => ({ value: new THREE.Color() });
    this.uniforms = { top: col(), mid: col(), low: col(), glow: col(), sunCol: col(), sunDir: { value: new THREE.Vector3() }, glowDir: { value: new THREE.Vector3() }, glowI: { value: 0 }, disc: { value: 1 }, night: { value: 0 }, tClouds: { value: null }, photo: { value: 0 }, gain: { value: 1 } };
    this.dome = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 24), new THREE.ShaderMaterial({
      uniforms: this.uniforms, side: THREE.BackSide, toneMapped: false, // mgła też omija mapowanie tonów, więc horyzont się zgadza
      depthTest: false, depthWrite: false, fog: false,
      vertexShader: 'varying vec3 d; void main(){ d = position; vec4 p = projectionMatrix * vec4(mat3(viewMatrix) * position * 100., 1.); gl_Position = p; }',
      fragmentShader: `varying vec3 d; uniform vec3 top, mid, low, glow, sunDir, sunCol, glowDir; uniform float disc, night, glowI, gain, photo; uniform sampler2D tClouds; ${NOISE} ${HAZE}
        float h(vec3 p){ return fract(sin(dot(p, vec3(12.99, 78.23, 37.72))) * 43758.5453); }
        void main(){ vec3 n = normalize(d); float y = max(n.y, 0.);
          vec3 c = mix(mix(kwHorizon(n, low, vec4(glow, glowI), glowDir), mid, smoothstep(0., 0.22, y)), top, smoothstep(0.10, 0.85, y));
          float s = max(dot(n, sunDir), 0.), g = max(dot(normalize(vec3(n.x, 0., n.z) + 1e-5), glowDir), 0.);
          // Łuna nisko nad horyzontem po stronie słońca oraz aureola i tarcza.
          c = mix(c, glow, glowI * pow(g, 3.) * exp(-y * 5.5) * smoothstep(0.03, 0.12, n.y) * 0.8);
          c += sunCol * disc * smoothstep(0., 0.10, n.y) * (pow(s, 350.) * 0.45 + pow(s, 24.) * 0.10 + pow(s, 5.) * 0.05);
          vec3 q = n * 150., k = floor(q); c += night * step(0.9975, h(k)) * (1. - smoothstep(0.05, 0.22, length(q - k - 0.5))) * smoothstep(0.12, 0.5, y) * (0.3 + 0.7 * h(k + 3.)) * 0.8;
          float e = asin(min(y, 1.)) / 1.5708; vec4 cl = vec4(0.);
          if (n.y > 0.) {
            vec2 uv = vec2(atan(n.x, -n.z) / 6.28319 + 0.5, pow(e, ${UP.toFixed(2)}));
            cl = textureLod(tClouds, uv, 0.); float r = photo > 0.5 ? 0.5 : nFbm(n.xz / (n.y + 0.08) * 26.); // drobne postrzępienie brzegów
            cl.a = clamp(cl.a + (r - 0.5) * 1.1 * cl.a * (1. - cl.a) * 2., 0., 1.); cl.rgb *= cl.rgb * (0.95 + 0.1 * r);
          }
          c += sunCol * disc * smoothstep(0., 0.10, n.y) * smoothstep(0.99986, 0.99992, s) * 3.;
          c = mix(c, cl.rgb, cl.a); if (photo > 0.5) c = 1. - (1. - min(c, 1.)) * (1. - min(sunCol * disc * (pow(s, 3000.) * 1.2 + pow(s, 300.) * 0.45 + pow(s, 30.) * 0.16 + 3. * smoothstep(0.99986, 0.99992, s)), 1.)); // na zdjęciu słońce jest wycięte
          if (gain != 1.) c = 1. - pow(max(1. - c, 0.), vec3(gain)); // dłuższe naświetlenie rozjaśnia też niebo, ale go nie wypala
          gl_FragColor = vec4(c, 1.);
          #include <colorspace_fragment>
          gl_FragColor.rgb += (h(vec3(gl_FragCoord.xy, 1.)) - 0.5) / 255.; // bez tego w 8 bitach widać stopnie na gładkim niebie
        }` }));
    this.dome.renderOrder = -200; this.dome.frustumCulled = false; scene.add(this.dome);
    this.clouds = {}; this.baking = {}; this.photos = {}; this.blank = new THREE.DataTexture(new Uint8Array(4), 1, 1); this.blank.needsUpdate = true; this.at = new THREE.Vector3(Infinity, 0, 0); this.range = 0;
    this.set(0);
  }
  get current() { return TIMES[this.index]; }
  next() { this.set((this.index + 1) % TIMES.length); return this.current; }
  // Tekstura chmur dla pory dnia zostaje w pamięci karty. Liczenie jej naraz zajmuje karcie około 0,2 s, dlatego pozostałe pory powstają po wczytaniu
  // miasta wąskimi paskami, po jednym na dwie klatki (prepare). Kto przełączy porę wcześniej, dolicza od razu tylko brakujące paski.
  bake(t) {
    if (this.clouds[t.id]) return this.clouds[t.id];
    const j = this.baking[t.id] ?? this.begin(t);
    this.strip(t, j, j.rt.width); return this.clouds[t.id];
  }
  begin(t, material) {
    const c = (v) => ({ value: new THREE.Color(v) });
    material ??= new THREE.ShaderMaterial({ uniforms: { sunDir: { value: sunAt(t) }, lit: c(t.lit), dark: c(t.dark), low: c(t.low), cover: { value: t.cover } }, fragmentShader: CLOUDS });
    Object.assign(material, { depthTest: false, depthWrite: false, toneMapped: false, blending: THREE.NoBlending, vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }' });
    const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material);
    quad.frustumCulled = false; const j = (this.baking[t.id] = { quad, scene: new THREE.Scene(), x: 0, rt: new THREE.WebGLRenderTarget(4096, 1024, { depthBuffer: false, wrapS: THREE.RepeatWrapping }) }); j.scene.add(quad); return j;
  }
  // Shader nieba kompiluje się obok gry; dopóki nie jest gotowy, paski czekają.
  fit(j) {
    const r = this.renderer, old = r.getRenderTarget(); try { r.setRenderTarget(j.rt); r.compile(j.scene, (this.flat ??= new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1))); } catch (e) { console.warn('Shader nieba przygotuje się przy użyciu:', e.message); } finally { r.setRenderTarget(old); }
    return ready(r, 15000).finally(() => { j.fit = true; });
  }
  strip(t, j, width) {
    const r = this.renderer, { rt } = j, old = r.getRenderTarget(), shadows = r.shadowMap.needsUpdate;
    rt.scissor.set(j.x, 0, Math.min(width, rt.width - j.x), rt.height); rt.scissorTest = true; j.x += width;
    r.setRenderTarget(rt); r.render(j.scene, (this.flat ??= new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1))); r.setRenderTarget(old); r.shadowMap.needsUpdate = shadows;
    if (j.x >= rt.width) { rt.scissorTest = false; j.quad.geometry.dispose(); j.quad.material.dispose(); delete this.baking[t.id]; this.clouds[t.id] = rt.texture; }
  }
  // Wczytuje panoramę i wpieka ją w miejsce chmur, więc kopuła i odbicia w szybach biorą ją tak samo. Do tego czasu niebo jest gładkie, a przy błędzie powstają chmury liczone.
  photo(t) {
    const p = PHOTOS[t.id]; if (!p || t.id in this.photos) return; this.photos[t.id] = 'czeka';
    new THREE.TextureLoader().loadAsync(`${import.meta.env?.BASE_URL ?? '/'}${p.file}`).then((map) => {
      map.colorSpace = THREE.SRGBColorSpace; map.wrapS = THREE.RepeatWrapping; map.generateMipmaps = false; map.minFilter = THREE.LinearFilter;
      const j = this.begin(t, new THREE.ShaderMaterial({ uniforms: { tPhoto: { value: map }, turn: { value: (p.az - t.az) / 360 }, power: { value: p.gain }, vivid: { value: p.vivid } }, fragmentShader: PHOTO }));
      return this.fit(j).then(() => { if (!this.clouds[t.id]) this.strip(t, j, j.rt.width); map.dispose(); this.photos[t.id] = 'jest'; });
    }).catch((e) => { console.warn('Niebo ze zdjęcia nie wczytało się, zostaje liczone:', e?.message ?? p.file); this.photos[t.id] = 'brak'; delete this.baking[t.id]; }).finally(() => { if (this.tone === t) this.show(t); });
  }
  show(t) { const wait = this.photos[t.id] === 'czeka'; this.uniforms.tClouds.value = wait ? this.blank : this.bake(t); this.uniforms.photo.value = this.photos[t.id] === 'jest' ? 1 : 0; }
  prepare() {
    const t = TIMES.find((q) => !this.clouds[q.id] && this.photos[q.id] !== 'czeka' && !(PHOTOS[q.id] && !(q.id in this.photos))); if (!t) { this.prepared = true; return; }
    if (!this.baking[t.id]) { this.fit(this.begin(t)); return; } if (!this.baking[t.id].fit) return;
    this.strip(t, this.baking[t.id], 16);
  }
  set(i) {
    this.index = i;
    const t = TIMES[i], el = (t.el * Math.PI) / 180;
    this.dir = sunAt(t);
    this.sun.color.set(t.sun); this.sun.intensity = t.sunI;
    this.hemi.color.set(t.sky); this.hemi.intensity = t.skyI * 1.2;
    const u = this.uniforms;
    for (const k of ['top', 'mid', 'low', 'glow']) u[k].value.set(t[k]);
    u.sunCol.value.set(t.sun); u.sunDir.value.copy(this.dir); u.disc.value = t.disc; u.night.value = t.id === 'night' ? 1 : 0; u.glowI.value = t.glowI;
    if (t.disc) u.glowDir.value.set(this.dir.x, 0, this.dir.z).normalize(); else u.glowDir.value.set(-0.17, 0, -0.985); // czerwcowa noc: jasno nad północą
    this.photo(t); this.show(t);
    this.scene.fog.color.set(t.low); [this.scene.fog.near, this.scene.fog.far] = this.wide ? t.fog : [200, 1100]; // bez dalekiego tła mgła zakrywa skraj mapy
    // Wspólny model światła (light.js).
    const S = new THREE.Color(t.sky).multiplyScalar(t.skyI), G = new THREE.Color(t.sun).multiplyScalar(t.sunI * Math.sin(el) * GROUND_ALBEDO), right = new THREE.Vector3(0, 1, 0).cross(this.dir).normalize(), up = this.dir.clone().cross(right), srgb = (c) => new THREE.Color(c).convertLinearToSRGB();
    this.right = right; this.up = up; this.tone = t; if (NEW_LOOK) light.look = LOOKS[t.id]; this.ev = 0; u.gain.value = 1; meter.log = null; meter.stale = true;
    light.kwSunDir.value.set(this.dir.x, this.dir.y, this.dir.z, t.id === 'night' ? 1 : 0); light.kwSkyLight.value.set(S.r, S.g, S.b, GROUND_ALBEDO); light.kwGround.value.set(G.r, G.g, G.b, WALL_ALBEDO / (GROUND_ALBEDO * Math.sin(el)));
    const h = srgb(t.low), g = srgb(t.glow); light.kwHaze.value.set(h.r, h.g, h.b, this.wide ? t.haze : Math.min(t.haze, 3000)); light.kwGlow.value.set(g.r, g.g, g.b, t.glowI); light.kwTone.value.set(t.tone[0], t.tone[1], t.tone[2] ?? 0, t.leaf ?? 0);
    light.kwRight.value.set(right.x, right.y, right.z, 1 / (2 * NEAR)); light.kwUp.value.set(up.x, up.y, up.z, 1 / (2 * this.reach)); light.kwShade.value.set(t.disk, this.quality ? 1 : -1, 1 / this.sizes[1], 1 / this.sizes[0]);
    this.maps.setSun(this.dir, t.id === 'night');
    worldUniforms.uBloom.value = t.bloom; worldUniforms.uNight.value = t.night; worldUniforms.uLamps.value = t.id === 'night' ? 1 : 0; worldUniforms.uSkyTop.value.set(t.top); worldUniforms.uSkyLow.value.set(t.low);
    this.refresh();
  }
  refresh() { this.at.x = Infinity; this.nearAt = null; }
  // Opcje graficzne. quality 0 = bez cieni (kwShade.y = −1 mówi o tym shaderom), range = zasięg okna dalekiego nad ziemią w metrach.
  setShadows({ quality = this.quality, range = this.reach }) {
    const sizes = SHADOWS[quality].map((n) => Math.min(n, this.renderer.capabilities.maxTextureSize)), other = sizes.join() !== this.sizes.join(); Object.assign(this, { quality, reach: range, sizes });
    if (other) for (const [l, n] of [[this.sun, sizes[0]], [this.near, sizes[1]]]) { // mapy o nowym boku powstaną przy najbliższym rysowaniu
      const S = l.shadow, c = this.cache.get(l); for (const rt of [S.map, c?.rt]) if (rt) { rt.depthTexture?.dispose(); rt.dispose(); } S.map = null; this.cache.delete(l); S.mapSize.set(n, n); }
    const k = light.kwShade.value; k.y = quality ? 1 : -1; k.z = 1 / sizes[1]; k.w = 1 / sizes[0]; this.range = 0; for (const l of [this.sun, this.near]) l.shadow.needsUpdate = false; this.nearDue = false; this.refresh();
  }
  setFar(on) { if (on === this.wide) return; this.wide = on; const t = this.tone; [this.scene.fog.near, this.scene.fog.far] = on ? t.fog : [200, 1100]; light.kwHaze.value.w = on ? t.haze : Math.min(t.haze, 3000); }
  // Pod ziemią (World.setLevel('down')) map cieni słońca nie liczymy; po wyjściu oba okna powstają od nowa.
  close(on) { if (on === !!this.closed) return; this.closed = on; if (on) this.nearDue = this.sun.shadow.needsUpdate = this.near.shadow.needsUpdate = this.renderer.shadowMap.needsUpdate = false; else this.refresh(); }
  // Ruchome obiekty są tylko w oknie bliskim, liczonym co drugą klatkę. Z lotu bliskiego nie ma, więc wtedy odświeża się dalekie. W nocy cieni nie liczymy.
  touch() { if (this.quality && this.tone.id !== 'night' && !this.closed) (light.kwShade.value.y > 0 ? this.near : this.sun).shadow.needsUpdate = this.renderer.shadowMap.needsUpdate = true; }
  // Rodzaj obiektu rzucającego cień: ruchomy (postacie, pojazdy, deska, ptaki), drzewo, zaparkowane auto, drobiazg albo zwykła bryła.
  kind(o) {
    let k = this.kinds.get(o); if (k) return k; const lod = o.userData.lod, g = o.geometry;
    k = /^drzewa/.test(o.name) ? 'tree' : o.parent?.name === 'zaparkowane auta' ? 'parked' : g.isInstancedBufferGeometry || o.matrixAutoUpdate || (o.isInstancedMesh && o.instanceMatrix.usage === THREE.DynamicDrawUsage) ? 'move' : lod && lod.at <= 300 ? 'small' : 'solid';
    this.kinds.set(o, k); return k;
  }
  // Rysuje okna cieni, które czekają na odświeżenie. To, co stoi, trafia do osobnej mapy i zostaje w niej, dopóki okno się nie przesunie albo coś się
  // nie zmieni (sign); co drugą klatkę wystarczy ją skopiować i dorysować ruchome. Drzewa się kołyszą, więc z bliska są ruchome; z lotu to mniej niż teksel.
  // Okno dalekie nad ziemią powstaje rzadko (co 40 m drogi), dlatego nie zawiera ruchomych: ich cienie zostałyby w miejscu. Drobiazgi pomija, bo teksel ma 16 cm.
  castShadows(draw, camera) {
    const r = this.renderer, sm = r.shadowMap;
    for (const l of [this.sun, this.near]) {
      const S = l.shadow; if (!S.needsUpdate) continue;
      if (l === this.near && !this.nearAt) { S.needsUpdate = false; continue; } // z lotu okna bliskiego nie ma
      const near = l === this.near, low = light.kwShade.value.y > 0, still = [], move = [], R = (NEAR * 1.42 + 8) ** 2, at = this.nearAt; let sign = near ? 1 : low ? 2 : 3;
      this.scene.traverseVisible((o) => {
        if (!o.castShadow || !o.isMesh) return; const k = this.kind(o);
        if (k === 'move' || (near && k === 'tree')) {
          if (!near && low) return;
          if (near && k === 'move') { // dalecy ludzie i pule bez pojazdu w zasięgu nie rzucają cienia w tym oknie
            if (/^ludzie .2$/.test(o.name)) return;
            if (o.isInstancedMesh && !o.frustumCulled) { const e = o.instanceMatrix.array; let i = 12; const n = (o.total ?? o.count) * 16; while (i < n && (e[i] - at.x) ** 2 + (e[i + 2] - at.z) ** 2 >= R) i += 16; if (i >= n) return; }
          }
          if ((o.total ?? o.count) !== 0) move.push(o); return;
        }
        if (!near && k === 'small') return;
        still.push(o); if (near && !S._frustum.intersectsObject(o)) return;
        sign = (Math.imul(sign, 31) + o.id * 7 + (k === 'tree' ? 0 : o.geometry.id) + (k === 'parked' && near ? o.parent.userData.stamp : 0)) | 0;
      });
      const pass = (list) => { this.stage.children = list; S.needsUpdate = sm.needsUpdate = true; draw([l], this.stage, camera); };
      if (!near && low) { pass(still); continue; }
      if (!S.map) pass([]);
      let c = this.cache.get(l);
      if (!c) { const rt = new THREE.WebGLRenderTarget(S.map.width, S.map.height, { format: THREE.RedFormat }), d = (rt.depthTexture = new THREE.DepthTexture(S.map.width, S.map.height, S.map.depthTexture.type)); d.format = S.map.depthTexture.format; this.cache.set(l, (c = { rt })); }
      if (c.sign !== sign || !c.at?.equals(S.matrix) || l.userData.moved) { const live = S.map; S.map = c.rt; pass(still); S.map = live; c.sign = sign; c.at = (c.at ?? new THREE.Matrix4()).copy(S.matrix); l.userData.moved = false; }
      r.copyTextureToTexture(c.rt.depthTexture, S.map.depthTexture);
      const clear = r.clear; r.clear = () => {}; try { pass(move); } finally { r.clear = clear; }
    }
    this.stage.children = []; sm.needsUpdate = false;
  }
  // Ustawia okno cieni wokół punktu, wyrównane do tekseli mapy, żeby krawędzie cieni nie pływały.
  frame(l, range, step, size, p) {
    const texel = (2 * range) / size, q = Math.max(1, Math.round(step / texel)) * texel, at = (v) => Math.round(p.dot(v) / q) * q, c = l.shadow.camera;
    l.target.position.copy(this.dir).multiplyScalar(p.dot(this.dir)).addScaledVector(this.right, at(this.right)).addScaledVector(this.up, at(this.up)); l.position.copy(l.target.position).addScaledVector(this.dir, 1600);
    c.left = c.bottom = -range; c.right = c.top = range; c.near = 10; c.far = 3200; c.updateProjectionMatrix(); l.updateMatrixWorld(); l.target.updateMatrixWorld();
    l.shadow.needsUpdate = this.renderer.shadowMap.needsUpdate = l.userData.moved = true;
  }
  // Niebo i mgiełka omijają krzywą tonalną, więc zmianę naświetlenia dostają osobno i łagodniej.
  shine(g) {
    if (this.under) g = 1; if (Math.abs(g - this.uniforms.gain.value) < 0.002) return; this.uniforms.gain.value = g; const c = (this.tint ??= new THREE.Color());
    for (const [k, v] of [['kwHaze', this.tone.low], ['kwGlow', this.tone.glow]]) { c.set(v); c.setRGB(1 - (1 - c.r) ** g, 1 - (1 - c.g) ** g, 1 - (1 - c.b) ** g).convertLinearToSRGB(); Object.assign(light[k].value, { x: c.r, y: c.g, z: c.b }); }
  }
  // Przesuwa okna cieni za graczem i dostraja ekspozycję.
  update(x, y, z) {
    this.maps.step(this.frames++); if (!this.prepared && this.maps.ready && this.frames % 2) this.prepare();
    // Automat aparatu: w cieniu ulicy, pod drzewami i nocą naświetla dłużej. Wyrównuje tylko część różnicy, więc cień dalej jest cieniem. Bez pomiaru (wyłączony etap końcowy) wystarcza mapa z góry.
    const t = this.tone, u = this.under ?? 0, shut = 1 - Math.min(1, Math.max(0, (this.maps.openAt(x, y, z) - 0.2) / 0.55)), see = t.see + (t.roof ?? 0) * shut + (UNDER_SEE - t.see) * u, night = t.id === 'night', gain = meter.log === null ? 1 + (night ? 0.25 : 0.7) * shut * (1 - u) : Math.min(t.lift ?? 1.8, Math.max(0.88, Math.exp((see - meter.log) * 0.58)));
    const want = (t.ev + (UNDER_EV - t.ev) * u) * gain; // pod ziemią (underground/index.js) naświetlenie nie zależy od pory dnia
    this.ev = this.ev ? this.ev + (want - this.ev) * 0.04 : want; this.renderer.toneMappingExposure = this.ev; this.shine((this.ev / t.ev) ** 0.5);
    if (this.closed || !this.quality) return;
    const range = y > 60 ? 900 : this.reach, step = range / 8, p = this.p ??= new THREE.Vector3(), k = light.kwShade.value, close = y < 25 ? 1 : 0;
    if (close !== k.y) { k.y = close; this.nearAt = null; this.at.x = Infinity; } // dalekie okno po lądowaniu nie może zatrzymać cieni pojazdów
    if (range !== this.range || Math.hypot(x - this.at.x, z - this.at.z) >= step) { this.range = range; this.at.set(x, 0, z); light.kwUp.value.w = 1 / (2 * range); if (this.tone.id !== 'night') this.frame(this.sun, range, step, this.sizes[0], this.at); }
    if (close && this.tone.id !== 'night' && (!this.nearAt || Math.hypot(x - this.nearAt.x, y - this.nearAt.y, z - this.nearAt.z) > 5)) { this.nearAt ??= new THREE.Vector3(); this.nearAt.set(x, y, z); this.frame(this.near, NEAR, 5, this.sizes[1], p.copy(this.nearAt)); }
    if (this.nearDue) { this.nearDue = false; this.near.shadow.needsUpdate = this.renderer.shadowMap.needsUpdate = true; }
    if (this.sun.shadow.needsUpdate) { this.nearDue = this.near.shadow.needsUpdate; this.near.shadow.needsUpdate = false; } // oba okna nigdy w jednej klatce
  }
}
