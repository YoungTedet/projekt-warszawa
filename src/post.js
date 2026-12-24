import * as THREE from 'three';
import { worldUniforms } from './world/shared.js';

// Etap końcowy: zacienienie zakamarków (AO) z głębi, poświata jasnych punktów i lekka korekcja barw.
// Scena trafia do bufora już po mapowaniu tonów i w sRGB (isXRRenderTarget), dokładnie tak jak na ekran, więc materiały się nie zmieniają.
// Dlatego bufor ma 8 bitów na kanał: połówkowe liczby z czterema próbkami kosztowały pół milisekundy, a niczego nie dodawały.
const VERT = 'varying vec2 vUv; void main(){ vUv = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0., 1.); }';
// Odległość wzdłuż osi kamery. Nawierzchnie nie zapisują głębi, dlatego ziemię (y = 0) liczymy wprost z promienia.
const DEPTH = `precision highp float; varying vec2 vUv; uniform highp sampler2D tDepth; uniform mat3 uCam; uniform vec2 uTan, uAB; uniform float uEye, uRev;
  vec3 ray(vec2 uv){ return uCam * vec3((uv * 2. - 1.) * uTan, -1.); }
  float far(vec2 uv, vec3 r, out float ground){ float d = textureLod(tDepth, uv, 0.).r; d = uRev > 0.5 ? d : d * 2. - 1.; float z = uAB.y / (d + uAB.x), g = r.y < -1e-4 && uEye > 0. ? -uEye / r.y : 1e6;
    if (z <= 0. || (uRev > 0.5 && d <= 0.)) z = 1e6; ground = g < z ? 1. : 0.; return min(z, g); }`;
const AO = `${DEPTH} uniform vec2 uPx; const float R = 1.6;
  vec3 at(vec2 uv){ vec3 r = ray(uv); float g; return r * far(uv, r, g); }
  void main(){
    vec3 r = ray(vUv); float g, z = far(vUv, r, g); if (z > 110.) { gl_FragColor = vec4(1.); return; }
    vec3 p = r * z, n = vec3(0., 1., 0.);
    if (g < 0.5) { vec3 a = at(vUv + vec2(uPx.x, 0.)) - p, b = p - at(vUv - vec2(uPx.x, 0.)), c = at(vUv + vec2(0., uPx.y)) - p, d = p - at(vUv - vec2(0., uPx.y)); n = normalize(cross(dot(a, a) < dot(b, b) ? a : b, dot(c, c) < dot(d, d) ? c : d)); }
    float spin = 6.2832 * fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))), sum = 0.; vec2 s = min(R / z, 0.6) / (2. * uTan);
    for (int i = 0; i < 12; i++) { float k = (float(i) + 0.5) / 12., t = spin + float(i) * 2.399963; vec2 uv = vUv + vec2(cos(t), sin(t)) * k * s; if (uv.x < 0. || uv.y < 0. || uv.x > 1. || uv.y > 1.) continue;
      vec3 v = at(uv) - p; float q = dot(v, v), f = max(0., 1. - q / (R * R)); sum += f * max(0., dot(v, n) - 0.012 - z * 0.0015) / sqrt(q + 0.01); }
    gl_FragColor = vec4(mix(clamp(1. - sum / 12. * 2.1, 0., 1.), 1., smoothstep(60., 110., z)));
  }`;
const BLUR = `${DEPTH} uniform sampler2D tAo; uniform vec2 uPx;
  void main(){ float g, z = far(vUv, ray(vUv), g), s = 0., w = 0.;
    for (int y = 0; y < 4; y++) for (int x = 0; x < 4; x++) { vec2 uv = vUv + (vec2(float(x), float(y)) - 1.5) * uPx; float h, q = far(uv, ray(uv), h), k = max(0.001, 1. - abs(q - z) / (0.25 + z * 0.03)); s += k * textureLod(tAo, uv, 0.).r; w += k; }
    gl_FragColor = vec4(s / w); }`;
const DOWN = `varying vec2 vUv; uniform sampler2D tMap; uniform vec2 uPx; uniform float uCut;
  vec3 s(vec2 o){ vec3 c = texture2D(tMap, vUv + o * uPx).rgb; if (uCut > 0.) { c = min(c, 1.5); c *= c; c *= smoothstep(uCut, 1., max(c.r, max(c.g, c.b))); } return c; }
  void main(){ gl_FragColor = vec4((s(vec2(0.)) * 4. + s(vec2(-1., -1.)) + s(vec2(1., -1.)) + s(vec2(-1., 1.)) + s(vec2(1., 1.))) / 8., 1.); }`;
const UP = `varying vec2 vUv; uniform sampler2D tMap; uniform vec2 uPx;
  vec3 s(float x, float y){ return texture2D(tMap, vUv + vec2(x, y) * uPx).rgb; }
  void main(){ gl_FragColor = vec4((s(-1., 0.) + s(1., 0.) + s(0., -1.) + s(0., 1.) + 2. * (s(-.5, -.5) + s(.5, -.5) + s(-.5, .5) + s(.5, .5))) / 12., 1.); }`;
const FINAL = `varying vec2 vUv; uniform sampler2D tMap, tAo, tBloom; uniform float uAo, uBloom, uLamps, uT;
  void main(){
    vec3 c = texture2D(tMap, vUv).rgb; float ao = mix(1., texture2D(tAo, vUv).r, uAo), hi = max(c.r, max(c.g, c.b));
    c *= mix(vec3(ao), vec3(1.), smoothstep(0.55, 1., hi) * mix(0.45, 1., uLamps)); // w pełnym słońcu zakamarki ciemnieją słabiej, świecące okna wcale
    vec3 b = sqrt(max(texture2D(tBloom, vUv).rgb, 0.)) * uBloom; c = 1. - (1. - min(c, 1.)) * (1. - min(b, 1.));
    vec2 v = vUv - 0.5; c *= 1. - dot(v, v) * 0.15; // kontrast i nasycenie ustawia krzywa tonalna (light.js)
    c += (fract(sin(dot(gl_FragCoord.xy + uT, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) / 255.;
    gl_FragColor = vec4(c, 1.);
  }`;

export class Post {
  constructor(renderer, scene, camera) {
    Object.assign(this, { r: renderer, scene, camera, enabled: true, ao: true, w: 0, h: 0, size: new THREE.Vector2(), levels: [] });
    this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this.quad = new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3))); this.quad.frustumCulled = false;
    const mat = (fragmentShader, uniforms, extra) => new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader, uniforms, depthTest: false, depthWrite: false, toneMapped: false, ...extra }), v = (value) => ({ value });
    const eye = { tDepth: v(null), uCam: v(new THREE.Matrix3()), uTan: v(new THREE.Vector2()), uAB: v(new THREE.Vector2()), uEye: v(0), uRev: v(0) }; this.eye = eye;
    this.mAo = mat(AO, { ...eye, uPx: v(new THREE.Vector2()) }); this.mBlur = mat(BLUR, { ...eye, tAo: v(null), uPx: this.mAo.uniforms.uPx });
    this.mDown = mat(DOWN, { tMap: v(null), uPx: v(new THREE.Vector2()), uCut: v(0) });
    this.mUp = mat(UP, { tMap: v(null), uPx: v(new THREE.Vector2()) }, { blending: THREE.AdditiveBlending, transparent: true });
    this.mFinal = mat(FINAL, { tMap: v(null), tAo: v(null), tBloom: v(null), uAo: v(1), uBloom: v(0), uLamps: worldUniforms.uLamps, uT: v(0) });
  }
  resize(w, h) {
    this.w = w; this.h = h; [this.main, this.aoA, this.aoB, ...this.levels].forEach((t) => t?.dispose());
    const rt = (W, H, type = THREE.HalfFloatType, format = THREE.RGBAFormat) => new THREE.WebGLRenderTarget(Math.max(1, W), Math.max(1, H), { type, format, depthBuffer: false });
    const depthTexture = new THREE.DepthTexture(w, h, THREE.FloatType);
    this.main = new THREE.WebGLRenderTarget(w, h, { type: THREE.UnsignedByteType, samples: 4, depthTexture, colorSpace: THREE.SRGBColorSpace }); this.main.isXRRenderTarget = true; this.main.texture.internalFormat = 'RGBA8'; // jawnie, bo three dałoby teksturze SRGB8, a próbkom RGBA8, i kopiowanie by zawiodło
    const W = w >> 1, H = h >> 1; this.aoA = rt(W, H, THREE.UnsignedByteType, THREE.RedFormat); this.aoB = rt(W, H, THREE.UnsignedByteType, THREE.RedFormat);
    this.levels = [1, 2, 3, 4, 5].map((k) => rt(w >> k, h >> k));
    this.eye.tDepth.value = depthTexture; this.mAo.uniforms.uPx.value.set(1 / W, 1 / H); this.mBlur.uniforms.tAo.value = this.aoA.texture;
    Object.assign(this.mFinal.uniforms, { tMap: { value: this.main.texture }, tAo: { value: this.aoB.texture }, tBloom: { value: this.levels[0].texture } });
  }
  pass(material, target) { this.quad.material = material; this.r.setRenderTarget(target); this.r.render(this.quad, this.cam); }
  render() {
    const { r, camera, eye } = this;
    if (!this.enabled) { r.setRenderTarget(null); r.render(this.scene, camera); return; }
    r.getDrawingBufferSize(this.size); if (this.size.x !== this.w || this.size.y !== this.h) this.resize(this.size.x, this.size.y);
    r.setRenderTarget(this.main); r.render(this.scene, camera);
    const auto = r.autoClear, info = r.info.autoReset; r.autoClear = false; r.info.autoReset = false;
    const e = camera.projectionMatrix.elements; eye.uCam.value.setFromMatrix4(camera.matrixWorld); eye.uTan.value.set(1 / e[0], 1 / e[5]); eye.uAB.value.set(e[10], e[14]); eye.uEye.value = camera.matrixWorld.elements[13]; eye.uRev.value = camera.reversedDepth ? 1 : 0;
    if (this.ao) { this.pass(this.mAo, this.aoA); this.pass(this.mBlur, this.aoB); }
    const L = this.levels, d = this.mDown.uniforms, u = this.mUp.uniforms;
    L.forEach((t, i) => { const s = i ? L[i - 1] : this.main; d.tMap.value = s.texture; d.uPx.value.set(1 / s.width, 1 / s.height); d.uCut.value = i ? 0 : 0.62; this.pass(this.mDown, t); });
    for (let i = L.length - 1; i > 0; i--) { u.tMap.value = L[i].texture; u.uPx.value.set(1 / L[i].width, 1 / L[i].height); this.pass(this.mUp, L[i - 1]); }
    const f = this.mFinal.uniforms; f.uAo.value = this.ao ? 1 : 0; f.uBloom.value = worldUniforms.uBloom.value; f.uT.value = (f.uT.value + 7.3) % 97; this.pass(this.mFinal, null);
    r.autoClear = auto; r.info.autoReset = info;
  }
}
