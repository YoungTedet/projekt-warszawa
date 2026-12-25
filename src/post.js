import * as THREE from 'three';
import { ready } from './world/shaders.js';
import { worldUniforms } from './world/shared.js';
import { light, meter, toneBack } from './world/light.js';

// Etap końcowy: zacienienie zakamarków (AO) z głębi, poświata jasnych punktów i lekka korekcja barw.
// Scena trafia do bufora już po mapowaniu tonów i w sRGB (isXRRenderTarget), dokładnie tak jak na ekran, więc materiały się nie zmieniają.
// Alfa bufora niesie udział światła bezpośredniego (kwShare w light.js): AO przyciemnia tylko to, co przychodzi z nieba i odbić, więc w cieniu działa w pełni,
// a na nasłonecznionym chodniku ledwo. Co nie wpisuje udziału (niebo, liście, szkło przezroczyste, świecące), ma alfę 1 i zostaje bez AO.
// Dlatego bufor ma 8 bitów na kanał: połówkowe liczby z czterema próbkami kosztowały pół milisekundy, a niczego nie dodawały.
const VERT = 'varying vec2 vUv; void main(){ vUv = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0., 1.); }';
// Odległość wzdłuż osi kamery. Nawierzchnie nie zapisują głębi, dlatego ziemię (y = 0) liczymy wprost z promienia.
const DEPTH = `precision highp float; varying vec2 vUv; uniform highp sampler2D tDepth; uniform mat3 uCam; uniform vec2 uTan, uAB; uniform float uEye, uRev;
  vec3 ray(vec2 uv){ return uCam * vec3((uv * 2. - 1.) * uTan, -1.); }
  float far(vec2 uv, vec3 r, out float ground){ float d = textureLod(tDepth, uv, 0.).r; d = uRev > 0.5 ? d : d * 2. - 1.; float z = uAB.y / (d + uAB.x), g = r.y < -1e-4 && uEye > 0. ? -uEye / r.y : 1e6;
    if (z <= 0. || (uRev > 0.5 && d <= 0.)) z = 1e6; ground = g < z ? 1. : 0.; return min(z, g); }`;
const AO = (steps) => `${DEPTH} uniform vec2 uPx;
  vec2 snap(vec2 uv){ vec2 s = vec2(textureSize(tDepth, 0)); return (floor(uv * s) + 0.5) / s; } // promień musi iść przez środek teksela głębi: przesunięcie o pół piksela wyginało ściany widziane pod ostrym kątem i rysowało na nich smugi
  vec3 at(vec2 uv){ uv = snap(uv); vec3 r = ray(uv); float g; return r * far(uv, r, g); }
  void main(){
    vec2 o = snap(vUv); vec3 r = ray(o); float g, z = far(o, r, g); if (z > 160.) { gl_FragColor = vec4(1.); return; }
    float R = 1.9 + z * 0.035; vec3 p = r * z, n = vec3(0., 1., 0.); // dalej większy promień, bo mniejszy byłby węższy niż piksel
    if (g < 0.5) { vec3 a = at(vUv + vec2(uPx.x, 0.)) - p, b = p - at(vUv - vec2(uPx.x, 0.)), c = at(vUv + vec2(0., uPx.y)) - p, d = p - at(vUv - vec2(0., uPx.y)); n = normalize(cross(dot(a, a) < dot(b, b) ? a : b, dot(c, c) < dot(d, d) ? c : d)); }
    // Z bliska mocniej (potęga 1,7) i najmocniej na ziemi (g), żeby stopy i koła na niej stały.
    // Horyzont w czterech kierunkach po kilka próbek (4 w pełnym, 2 w oszczędnym), gęściej przy punkcie. Obrót powtarza się co 4 × 4 piksele, czyli tyle, ile wygładza BLUR, więc nie zostaje ziarno.
    vec2 q4 = mod(floor(gl_FragCoord.xy), 4.); float spin = (q4.x * 4. + mod(q4.y * 7. + q4.x * 2., 16.)) / 16., jump = fract(q4.x * 0.25 + q4.y * 0.5625 + 0.125), sum = 0.; vec2 s = min(R / z, 0.7) / (2. * uTan);
    for (int i = 0; i < 4; i++) { float t = (float(i) + spin) * 1.570796, top = 0.; vec2 d = vec2(cos(t), sin(t)) * s;
      for (int j = 0; j < ${steps}; j++) { float k = (float(j) + 0.35 + 0.65 * jump) / ${steps}.; vec2 uv = vUv + d * k * k; if (uv.x < 0. || uv.y < 0. || uv.x > 1. || uv.y > 1.) break;
        vec3 v = at(uv) - p; float q = dot(v, v); top = max(top, max(0., 1. - q / (R * R)) * (dot(v, n) - 0.008 - z * 0.0012) / sqrt(q + 1e-4)); }
      sum += top; }
    // Ściana przy podłodze traci najwyżej połowę nieba, więc ma słabszą potęgę i wyższą granicę niż ziemia; inaczej u dołu murków i w tubach metra wychodziła sadza.
    // Wykładniczo i z dolną granicą: odejmowanie dochodziło do zera, więc kąt pod ławą albo mur za człowiekiem robił się czarny, choć zawsze coś odbija do niego światło.
    gl_FragColor = vec4(mix(mix(0.42, 0.22, g) + mix(0.58, 0.78, g) * pow(exp(-sum * mix(0.85, 1.0, g)), mix(1.2, 1.7, g) - mix(0.2, 0.7, g) * smoothstep(5., 22., z)), 1., smoothstep(90., 160., z)));
  }`;
const BLUR = `${DEPTH} uniform sampler2D tAo; uniform vec2 uPx;
  void main(){ float g, z = far(vUv, ray(vUv), g), s = 0., w = 0.;
    for (int y = 0; y < 4; y++) for (int x = 0; x < 4; x++) { vec2 uv = vUv + (vec2(float(x), float(y)) - 1.5) * uPx; float h, q = far(uv, ray(uv), h), k = max(0.001, 1. - abs(q - z) / (0.25 + z * 0.03)); s += k * textureLod(tAo, uv, 0.).r; w += k; }
    gl_FragColor = vec4(s / w); }`;
// Światło odbite: ta sama próba horyzontu co w AO, ale zapamiętuje też barwę tego, co zasłania. Kąt pod parasolem robi się pomarańczowy, a dół ściany przy słonecznym chodniku jasny,
// zamiast po prostu ciemnieć. Zasada: Jimenez i in. 2016 („Practical Real-Time Strategies for Accurate Indirect Occlusion”) i Mayaux, HBIL 2018; kod własny. Źródła: docs/referencje-swiatlo.md.
// rgb: pierwiastek średniej barwy zasłaniających powierzchni, a: ile otoczenia widać z punktu. Dwa zasięgi: bliski (połowa rozdzielczości) i szeroki (ćwiartka).
const GI = (steps, wide) => `${DEPTH} uniform sampler2D tSmall; uniform vec2 uPx;
  vec2 snap(vec2 uv){ vec2 s = vec2(textureSize(tDepth, 0)); return (floor(uv * s) + 0.5) / s; }
  vec3 at(vec2 uv){ uv = snap(uv); vec3 r = ray(uv); float g; return r * far(uv, r, g); }
  void main(){
    vec2 o = snap(vUv); vec3 r = ray(o); float g, z = far(o, r, g); if (z > ${wide ? '260.' : '160.'}) { gl_FragColor = vec4(0., 0., 0., 1.); return; }
    float R = ${wide ? '6.5 + z * 0.05' : '1.9 + z * 0.035'}, cut = ${wide ? '0.03 + z * 0.002' : '0.008 + z * 0.0012'}; vec3 p = r * z, n = vec3(0., 1., 0.); vec2 e = ${wide ? 'uPx * 0.25' : 'uPx'};
    if (g < 0.5) { vec3 a = at(vUv + vec2(e.x, 0.)) - p, b = p - at(vUv - vec2(e.x, 0.)), c = at(vUv + vec2(0., e.y)) - p, d = p - at(vUv - vec2(0., e.y)); n = normalize(cross(dot(a, a) < dot(b, b) ? a : b, dot(c, c) < dot(d, d) ? c : d)); }
    vec2 q4 = mod(floor(gl_FragCoord.xy), 4.); float spin = (q4.x * 4. + mod(q4.y * 7. + q4.x * 2., 16.)) / 16., jump = fract(q4.x * 0.25 + q4.y * 0.5625 + 0.125), sum = 0.; vec2 s = min(R / z, 0.7) / (2. * uTan); vec3 col = vec3(0.);
    for (int i = 0; i < 4; i++) { float t = (float(i) + spin) * 1.570796, top = 0.; vec2 d = vec2(cos(t), sin(t)) * s;
      for (int j = 0; j < ${steps}; j++) { float k = (float(j) + 0.35 + 0.65 * jump) / ${steps}.; vec2 uv = vUv + d * k * k; if (uv.x < 0. || uv.y < 0. || uv.x > 1. || uv.y > 1.) break;
        vec3 v = at(uv) - p; float q = dot(v, v), h = max(0., 1. - q / (R * R)) * (dot(v, n) - cut) / sqrt(q + 1e-4); if (h > top) { vec3 c = textureLod(tSmall, uv, 0.).rgb; col += (h - top) * c * c; top = h; } }
      sum += top; }
    float fade = ${wide ? 'smoothstep(150., 260., z)' : 'smoothstep(90., 160., z)'}; gl_FragColor = vec4(sqrt(col / max(sum, 1e-3)), mix(exp(-sum * ${wide ? '0.75' : 'mix(1.0, 1.35, g)'}), 1., fade));
  }`;
// Wygładza bliski zasięg i dokłada szeroki, pilnując głębi, żeby jasność nie przeciekała przez krawędzie.
const GI_BLUR = `${DEPTH} uniform sampler2D tAo, tWide; uniform vec2 uPx, uPw;
  void main(){ float g, z = far(vUv, ray(vUv), g), w = 0., W = 1e-3, tol = 0.25 + z * 0.03; vec3 c = vec3(0.), C = vec3(0.); float a = 0., A = 1e-3;
    for (int y = 0; y < 4; y++) for (int x = 0; x < 4; x++) { vec2 uv = vUv + (vec2(float(x), float(y)) - 1.5) * uPx; float h, q = far(uv, ray(uv), h), k = max(0.001, 1. - abs(q - z) / tol); vec4 t = textureLod(tAo, uv, 0.); c += k * t.rgb * t.rgb * (1. - t.a); a += k * t.a; w += k; }
    vec2 b = (floor(vUv / uPw - 0.5) + 0.5) * uPw; for (int y = -1; y < 3; y++) for (int x = -1; x < 3; x++) { vec2 uv = b + vec2(float(x), float(y)) * uPw; float h, q = far(uv, ray(uv), h), k = max(0.001, 1. - abs(q - z) / (tol * 3.)); vec4 t = textureLod(tWide, uv, 0.); C += k * t.rgb * t.rgb * (1. - t.a); A += k * t.a; W += k; }
    a /= w; A /= W; c /= w; C /= W; float o = 1. - a, O = (1. - A) * 0.8; vec3 n = (c + C * 0.8) / max(o + O, 1e-3); gl_FragColor = vec4(sqrt(n), a * mix(1., A, 0.45)); }`;
const SMALL = `varying vec2 vUv; uniform sampler2D tMap; uniform vec2 uPx; void main(){ gl_FragColor = (texture2D(tMap, vUv + uPx * vec2(-1., -1.)) + texture2D(tMap, vUv + uPx * vec2(1., -1.)) + texture2D(tMap, vUv + uPx * vec2(-1., 1.)) + texture2D(tMap, vUv + uPx)) * 0.25; }`;
const TENT = `varying vec2 vUv; uniform sampler2D tMap; uniform vec2 uPx; vec3 s(float x, float y){ return texture2D(tMap, vUv + vec2(x, y) * uPx).rgb; }
  void main(){ gl_FragColor = vec4((s(-1., -1.) + s(1., -1.) + s(-1., 1.) + s(1., 1.) + 2. * (s(-1., 0.) + s(1., 0.) + s(0., -1.) + s(0., 1.)) + 4. * s(0., 0.)) / 16., 1.); }`;
const DOWN = `varying vec2 vUv; uniform sampler2D tMap; uniform vec2 uPx; uniform float uCut;
  vec3 s(vec2 o){ vec3 c = texture2D(tMap, vUv + o * uPx).rgb; if (uCut > 0.) { c = min(c, 1.5); c *= c; c *= 1.25 * smoothstep(uCut, 1., max(c.r, max(c.g, c.b))); } return c; }
  void main(){ gl_FragColor = vec4((s(vec2(0.)) * 4. + s(vec2(-1., -1.)) + s(vec2(1., -1.)) + s(vec2(-1., 1.)) + s(vec2(1., 1.))) / 8., 1.); }`;
const UP = `varying vec2 vUv; uniform sampler2D tMap; uniform vec2 uPx;
  vec3 s(float x, float y){ return texture2D(tMap, vUv + vec2(x, y) * uPx).rgb; }
  void main(){ gl_FragColor = vec4((s(-1., 0.) + s(1., 0.) + s(0., -1.) + s(0., 1.) + 2. * (s(-.5, -.5) + s(.5, -.5) + s(-.5, .5) + s(.5, .5))) / 12., 1.); }`;
// Smugi słońca: jasność nieba wokół tarczy rozciągnięta od słońca ku brzegom. Dwa przejścia po 8 próbek dają razem 64, więc nie widać pasków.
const SHAFT = `${DEPTH} uniform sampler2D tMap; uniform vec3 uSun; uniform float uStep, uAspect;
  void main(){ vec2 d = (uSun.xy - vUv) * uStep; float s = 0.;
    for (int i = 0; i < 8; i++) { vec2 uv = vUv + d * float(i); if (uStep > 0.05) { s += texture2D(tMap, uv).r; continue; }
      float g, z = far(uv, ray(uv), g); vec2 q = (uv - uSun.xy) * vec2(uAspect, 1.); if (z > 1e5) s += dot(texture2D(tMap, uv).rgb, vec3(0.3, 0.5, 0.2)) / (1. + 9. * dot(q, q)); }
    gl_FragColor = vec4(s / 8.); }`;
// Światłomierz: kadr w 16 × 9 polach, w każdym średnia jasność i udział tego, co nie jest niebem.
const METER = `${DEPTH} uniform sampler2D tMap;
  void main(){ float s = 0., n = 0.; for (int y = 0; y < 4; y++) for (int x = 0; x < 4; x++) { vec2 uv = vUv + (vec2(float(x), float(y)) - 1.5) / vec2(64., 36.); float g; if (far(uv, ray(uv), g) > 1e5) continue; s += dot(textureLod(tMap, uv, 0.).rgb, vec3(0.3, 0.6, 0.1)); n++; }
    gl_FragColor = vec4(s / max(n, 1.), n / 16., 0., 1.); }`;
// Średni logarytm jasności z tych pól, liczony na karcie. Odczyt pikseli zatrzymywał grę na kilkadziesiąt milisekund (karta musi najpierw dokończyć kolejkę),
// a odpowiedź na pytanie „czy coś się narysowało” przychodzi bez czekania. Shader zostawia więc piksel tylko wtedy, gdy bit nr uBit wyniku jest zapalony.
const BITS = 11, LOG0 = -9, LOG1 = 3.5; // 10 bitów wyniku i jeden: czy w kadrze jest dość czegoś poza niebem
const TALLY = `precision highp float; uniform highp sampler2D tMap, tBack; uniform float uBit;
  void main(){ float s = 0., w = 0.; for (int j = 0; j < 9; j++) for (int i = 0; i < 16; i++) { vec2 t = texelFetch(tMap, ivec2(i, j), 0).rg; float q = t.g * (1. - 0.6 * abs(float(i) - 7.5) / 8.) * (j < 6 ? 1. : 0.6); s += q * texelFetch(tBack, ivec2(int(t.r * 255. + 0.5), 0), 0).r; w += q; }
    int n = int(uBit + 0.5), v = int(clamp((s / max(w, 1e-3) - (${LOG0.toFixed(1)})) / ${(LOG1 - LOG0).toFixed(1)}, 0., 1.) * 1023. + 0.5), on = n == 10 ? (w > 4. ? 1 : 0) : (v >> n) & 1; if (on == 0) discard; gl_FragColor = vec4(1.); }`;
const FINAL = `varying vec2 vUv; uniform sampler2D tMap, tAo, tBloom, tShaft; uniform float uAo, uBloom, uLamps, uT, uSharp; uniform vec2 uPx; uniform vec4 uRays; uniform sampler2D tSoft; uniform float uGi; uniform vec4 uCool, uWarm;
  void main(){
    vec4 m = texture2D(tMap, vUv); vec3 c = m.rgb;
    if (uSharp > 0.) { // ostrość zależna od kontrastu: miękkie faktury zyskują, a ostre krawędzie nie dostają obwódek
      vec3 a = texture2D(tMap, vUv + vec2(uPx.x, 0.)).rgb, b = texture2D(tMap, vUv - vec2(uPx.x, 0.)).rgb, d = texture2D(tMap, vUv + vec2(0., uPx.y)).rgb, e = texture2D(tMap, vUv - vec2(0., uPx.y)).rgb;
      vec3 lo = min(c, min(min(a, b), min(d, e))), up = max(c, max(max(a, b), max(d, e))), w = -0.2 * uSharp * sqrt(clamp(min(lo, 1. - up) / max(up, 1e-3), 0., 1.)); c = clamp((c + (a + b + d + e) * w) / (1. + 4. * w), lo, up); }
    float hi = max(c.r, max(c.g, c.b)); if (uGi > 0.) { // światło odbite: zasłoniętą część nieba zastępuje barwa tego, co zasłania
      vec4 t = texture2D(tAo, vUv); vec3 q = c * c, near = t.rgb * t.rgb; float l = dot(q, vec3(0.25, 0.65, 0.10)), part = uGi * (1. - 0.8 * m.a) * smoothstep(0., 0.05, 1. - m.a) * (1. - uLamps * smoothstep(0.55, 1., hi));
      vec3 k = t.a + (1. - t.a) * min(near * 0.38 / max(l, 0.012), vec3(2.2)); c = sqrt(q * mix(vec3(1.), k, part)); }
    float ao = uGi > 0. ? 1. : mix(1., texture2D(tAo, vUv).r, uAo * (1. - 0.85 * m.a) * smoothstep(0., 0.05, 1. - m.a) * (1. - uLamps * smoothstep(0.55, 1., hi))); // świecące okna bez zacienienia
    c *= pow(vec3(ao), 1.1 - 0.85 * c); // jasna powierzchnia odbija światło wewnątrz zakamarka, więc ciemnieje słabiej
    if (uCool.w > 0.) { // wyrazistość: różnica wobec rozmytego otoczenia, jak suwak „clarity” w programach do zdjęć
      vec3 f = texture2D(tSoft, vUv).rgb; const vec3 lum = vec3(0.25, 0.65, 0.10); float l = dot(c, lum), g = clamp(pow((l + 0.05) / (dot(f, lum) + 0.05), uCool.w), 0.78, 1.28); c *= g; }
    vec3 b = sqrt(max(texture2D(tBloom, vUv).rgb, 0.)) * uBloom; c = 1. - (1. - min(c, 1.)) * (1. - min(b, 1.));
    if (uRays.w > 0.) c = 1. - (1. - c) * (1. - min(uRays.rgb * uRays.w * texture2D(tShaft, vUv).r, 1.));
    { float l = dot(c, vec3(0.25, 0.65, 0.10)); c *= mix(uCool.rgb, uWarm.rgb, smoothstep(0.08, 0.72, l)); c = mix(c, c * c * (3. - 2. * c), uWarm.w); } // chłodny cień, ciepłe światło i odrobina kontrastu
    vec2 v = vUv - 0.5; c *= 1. - dot(v, v) * 0.15; // kontrast i nasycenie ustawia krzywa tonalna (light.js)
    c += (fract(sin(dot(gl_FragCoord.xy + uT, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) / 255.;
    gl_FragColor = vec4(c, 1.);
  }`;

export class Post {
  constructor(renderer, scene, camera) {
    Object.assign(this, { r: renderer, scene, camera, enabled: true, lazy: true, samples: 4, ao: 2, gi: true, grade: true, bloom: true, shafts: true, sharp: 0.6, w: 0, h: 0, size: new THREE.Vector2(), levels: [] });
    this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this.quad = new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3))); this.quad.frustumCulled = false;
    const mat = (fragmentShader, uniforms, extra) => new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader, uniforms, depthTest: false, depthWrite: false, toneMapped: false, ...extra }), v = (value) => ({ value });
    const eye = { tDepth: v(null), uCam: v(new THREE.Matrix3()), uTan: v(new THREE.Vector2()), uAB: v(new THREE.Vector2()), uEye: v(0), uRev: v(0) }; this.eye = eye;
    const px = v(new THREE.Vector2()); this.mAo = [2, 4].map((n) => mat(AO(n), { ...eye, uPx: px })); this.mBlur = mat(BLUR, { ...eye, tAo: v(null), uPx: px });
    const pw = v(new THREE.Vector2()), small = v(null); this.mGi = [2, 4].map((n) => mat(GI(n, false), { ...eye, uPx: px, tSmall: small })); this.mWide = mat(GI(3, true), { ...eye, uPx: pw, tSmall: small }); this.mGiBlur = mat(GI_BLUR, { ...eye, tAo: v(null), tWide: v(null), uPx: px, uPw: pw });
    this.mSmall = mat(SMALL, { tMap: v(null), uPx: v(new THREE.Vector2()) }); this.mTent = mat(TENT, { tMap: v(null), uPx: v(new THREE.Vector2()) });
    this.mDown = mat(DOWN, { tMap: v(null), uPx: v(new THREE.Vector2()), uCut: v(0) });
    this.mUp = mat(UP, { tMap: v(null), uPx: v(new THREE.Vector2()) }, { blending: THREE.AdditiveBlending, transparent: true });
    this.mShaft = mat(SHAFT, { ...eye, tMap: v(null), uSun: v(new THREE.Vector3()), uStep: v(0), uAspect: v(1) }); this.sun = new THREE.Vector4();
    this.mMeter = mat(METER, { ...eye, tMap: v(null) }); this.tiles = new THREE.WebGLRenderTarget(16, 9, { depthBuffer: false }); this.tick = 0;
    this.back = new THREE.DataTexture(new Float32Array(256), 256, 1, THREE.RedFormat, THREE.FloatType); this.mTally = mat(TALLY, { tMap: v(this.tiles.texture), tBack: v(this.back), uBit: v(0) }); this.dot = new THREE.WebGLRenderTarget(1, 1, { depthBuffer: false }); this.asked = [];
    this.mFinal = mat(FINAL, { tSoft: v(null), uGi: v(0), uCool: v(new THREE.Vector4(1, 1, 1, 0)), uWarm: v(new THREE.Vector4(1, 1, 1, 0)), tShaft: v(null), uRays: v(new THREE.Vector4()), uSharp: v(0), uPx: v(new THREE.Vector2()), tMap: v(null), tAo: v(null), tBloom: v(null), uAo: v(1), uBloom: v(0), uLamps: worldUniforms.uLamps, uT: v(0) });
  }
  resize(w, h) {
    this.w = w; this.h = h; this.was = this.samples; [this.main, this.aoA, this.aoB, this.rayA, this.rayB, this.giA, this.giB, this.wide, ...(this.soft ?? []), ...this.levels].forEach((t) => t?.dispose());
    const rt = (W, H, type = THREE.HalfFloatType, format = THREE.RGBAFormat) => new THREE.WebGLRenderTarget(Math.max(1, W), Math.max(1, H), { type, format, depthBuffer: false });
    const depthTexture = new THREE.DepthTexture(w, h, THREE.FloatType);
    this.main = new THREE.WebGLRenderTarget(w, h, { type: THREE.UnsignedByteType, samples: this.samples, depthTexture, colorSpace: THREE.SRGBColorSpace }); this.main.isXRRenderTarget = true; this.main.texture.internalFormat = 'RGBA8'; // jawnie, bo three dałoby teksturze SRGB8, a próbkom RGBA8, i kopiowanie by zawiodło
    const W = w >> 1, H = h >> 1; this.aoA = rt(W, H, THREE.UnsignedByteType, THREE.RedFormat); this.aoB = rt(W, H, THREE.UnsignedByteType, THREE.RedFormat);
    this.levels = [2, 3, 4, 5].map((k) => rt(w >> k, h >> k)); // poświata od ćwiartki: pierwszy poziom w połowie rozdzielczości kosztował najwięcej, a rozmycia nie było widać
    [this.rayA, this.rayB] = [0, 1].map(() => rt(w >> 2, h >> 2, THREE.UnsignedByteType, THREE.RedFormat)); this.mFinal.uniforms.uPx.value.set(1 / w, 1 / h); this.mFinal.uniforms.tShaft.value = this.rayB.texture;
    const B = THREE.UnsignedByteType; this.giA = rt(W, H, B); this.giB = rt(W, H, B); this.wide = rt(w >> 2, h >> 2, B); this.soft = [2, 3, 4, 5, 3].map((k) => rt(w >> k, h >> k, B)); this.mWide.uniforms.uPx.value.set(1 / this.wide.width, 1 / this.wide.height); this.mWide.uniforms.tSmall.value = this.soft[0].texture;
    this.mGiBlur.uniforms.tAo.value = this.giA.texture; this.mGiBlur.uniforms.tWide.value = this.wide.texture; this.mFinal.uniforms.tSoft.value = this.soft[4].texture;
    this.eye.tDepth.value = depthTexture; this.mAo[0].uniforms.uPx.value.set(1 / W, 1 / H); this.mBlur.uniforms.tAo.value = this.aoA.texture;
    Object.assign(this.mFinal.uniforms, { tMap: { value: this.main.texture }, tAo: { value: this.aoB.texture }, tBloom: { value: this.levels[0].texture } });
  }
  // Programy przejść wysłane razem, zanim któreś zostanie użyte. `lazy` gaśnie, gdy obraz jest już widoczny: wtedy przejścia rysują się zawsze.
  prepare() {
    this.hold = true; const { r } = this, old = r.getRenderTarget(), list = [...(this.gi && this.ao ? [[this.mWide, this.wide], [this.mGi[this.ao === 1 ? 0 : 1], this.giA], [this.mGiBlur, this.giB]] : [[this.mAo[this.ao === 1 ? 0 : 1], this.aoA], [this.mBlur, this.aoB]]), [this.mSmall, this.soft[0]], [this.mTent, this.soft[4]], [this.mDown, this.levels[0]], [this.mUp, this.levels[0]], [this.mShaft, this.rayA], [this.mMeter, this.tiles], [this.mTally, this.dot], [this.mFinal, null]];
    try { for (const [m, target] of list) { this.quad.material = m; r.setRenderTarget(target); r.compile(this.quad, this.cam); } } catch (e) { console.warn('Shadery obrazu przygotują się przy użyciu:', e.message); } finally { r.setRenderTarget(old); }
    ready(r, 15000).finally(() => { this.hold = false; });
  }
  pass(material, target) { this.quad.material = material; this.r.setRenderTarget(target); this.r.render(this.quad, this.cam); }
  // Siła smug: tylko za dnia, gdy słońce jest w kadrze lub tuż obok, najmocniej przy niskim słońcu; pod ziemią ich nie ma.
  rays() {
    const d = light.kwSunDir.value, p = this.sun, y = this.camera.matrixWorld.elements[13]; if (!this.shafts || d.w > 0.5 || y < -0.5) return 0;
    p.set(d.x, d.y, d.z, 0).applyMatrix4(this.camera.matrixWorldInverse); if (p.z > -0.05) return 0; p.applyMatrix4(this.camera.projectionMatrix); const x = p.x / p.w, v = p.y / p.w;
    this.mShaft.uniforms.uSun.value.set(x * 0.5 + 0.5, v * 0.5 + 0.5, 0); const out = Math.max(Math.abs(x), Math.abs(v)); return (0.25 + light.kwGlow.value.w) * 0.55 * (1 - THREE.MathUtils.smoothstep(out, 1, 1.8));
  }
  // Co 18 klatek mierzy jasność kadru. Pytania o wszystkie bity idą w jednej klatce (rozłożone na kilka kosztowały więcej), a odpowiedzi czyta 6 klatek później,
  // gdy już czekają. Liczy się środek i dół obrazu, jak w aparacie.
  measure() {
    const gl = this.r.getContext(), A = this.asked, n = this.tick;
    if (!n) {
      const k = light.kwTone.value.x; if (this.backOf !== k) { this.backOf = k; toneBack(k).forEach((x, i) => { this.back.image.data[i] = Math.log(x); }); this.back.needsUpdate = true; }
      this.mMeter.uniforms.tMap.value = this.main.texture; this.pass(this.mMeter, this.tiles); this.evAt = Math.log(this.r.toneMappingExposure); meter.stale = false; this.wait = true;
      for (let i = 0; i < BITS; i++) { const q = (A[i] ??= gl.createQuery()); this.mTally.uniforms.uBit.value = i; gl.beginQuery(gl.ANY_SAMPLES_PASSED, q); this.pass(this.mTally, this.dot); gl.endQuery(gl.ANY_SAMPLES_PASSED); }
    } else if (this.wait && n >= 6 && gl.getQueryParameter(A[BITS - 1], gl.QUERY_RESULT_AVAILABLE)) {
      let v = 0; for (let i = 0; i < BITS - 1; i++) if (gl.getQueryParameter(A[i], gl.QUERY_RESULT)) v += 2 ** i;
      if (!meter.stale) meter.log = gl.getQueryParameter(A[BITS - 1], gl.QUERY_RESULT) ? LOG0 + (v / 1023) * (LOG1 - LOG0) - this.evAt : null; // stale: w trakcie pomiaru zmieniła się pora dnia
      this.wait = false;
    }
    this.tick = this.wait || n < 17 ? n + 1 : 0;
  }
  render() {
    const { r, camera, eye } = this;
    if (!this.enabled) { this.hold = false; r.setRenderTarget(null); r.render(this.scene, camera); return; }
    r.getDrawingBufferSize(this.size); if (this.size.x !== this.w || this.size.y !== this.h || this.samples !== this.was) this.resize(this.size.x, this.size.y);
    if (this.hold === undefined) this.prepare(); r.setRenderTarget(this.main); r.render(this.scene, camera); if (this.hold && this.lazy) return; // płótno jest jeszcze zasłonięte (World.veil)
    const auto = r.autoClear, info = r.info.autoReset; r.autoClear = false; r.info.autoReset = false;
    const e = camera.projectionMatrix.elements; eye.uCam.value.setFromMatrix4(camera.matrixWorld); eye.uTan.value.set(1 / e[0], 1 / e[5]); eye.uAB.value.set(e[10], e[14]); eye.uEye.value = camera.matrixWorld.elements[13]; eye.uRev.value = camera.reversedDepth ? 1 : 0;
    this.measure();
    const gi = this.gi && this.ao; if (gi || this.grade) { // pomniejszony obraz: źródło barw dla światła odbitego i tło dla wyrazistości
      const S = this.soft, q = this.mSmall.uniforms; for (let i = 0; i < (this.grade ? 4 : 1); i++) { const m = i ? S[i - 1] : this.main; q.tMap.value = m.texture; q.uPx.value.set(1 / m.width, 1 / m.height); this.pass(this.mSmall, S[i]); }
      if (this.grade) { const u = this.mTent.uniforms; u.tMap.value = S[3].texture; u.uPx.value.set(1 / S[3].width, 1 / S[3].height); this.pass(this.mTent, S[4]); } }
    if (gi) { this.pass(this.mWide, this.wide); this.pass(this.mGi[this.ao === 1 ? 0 : 1], this.giA); this.pass(this.mGiBlur, this.giB); }
    else if (this.ao) { this.pass(this.mAo[this.ao === 1 ? 0 : 1], this.aoA); this.pass(this.mBlur, this.aoB); }
    const L = this.levels, d = this.mDown.uniforms, u = this.mUp.uniforms;
    if (this.bloom) {
      L.forEach((t, i) => { const s = i ? L[i - 1] : this.main; d.tMap.value = s.texture; d.uPx.value.set(1 / s.width, 1 / s.height); d.uCut.value = i ? 0 : 0.62; this.pass(this.mDown, t); });
      for (let i = L.length - 1; i > 0; i--) { u.tMap.value = L[i].texture; u.uPx.value.set(1 / L[i].width, 1 / L[i].height); this.pass(this.mUp, L[i - 1]); }
    }
    const rays = this.rays();
    if (rays || (this.shafts && !this.ready)) { this.ready = true; const q = this.mShaft.uniforms; /* pierwszy raz na próbę: inaczej shader kompilowałby się przy pierwszym spojrzeniu w słońce */ q.uAspect.value = camera.aspect; q.tMap.value = this.main.texture; q.uStep.value = 0.6 / 64; this.pass(this.mShaft, this.rayA); q.tMap.value = this.rayA.texture; q.uStep.value = 0.6 / 8; this.pass(this.mShaft, this.rayB); }
    const f = this.mFinal.uniforms, look = this.grade ? light.look : null; f.uGi.value = gi ? 1 : 0; f.tAo.value = (gi ? this.giB : this.aoB).texture; f.uCool.value.set(...(look?.cool ?? [1, 1, 1, 0])); f.uWarm.value.set(...(look?.warm ?? [1, 1, 1, 0])); f.uAo.value = this.ao ? 1 : 0; f.uBloom.value = this.bloom ? worldUniforms.uBloom.value : 0; f.uSharp.value = this.sharp; f.uRays.value.w = rays; if (rays) { const g = light.kwGlow.value; f.uRays.value.set(g.x, g.y, g.z, rays); } f.uT.value = (f.uT.value + 7.3) % 97; this.pass(this.mFinal, null);
    r.autoClear = auto; r.info.autoReset = info;
  }
}
