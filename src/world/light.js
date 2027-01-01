import { NEW_LOOK } from '../look.js';
import * as THREE from 'three';
import { ready } from './shaders.js';
import { under, UNDER_GLSL } from '../underground/light.js';

// Wspólny model światła dla wszystkich materiałów Lambert i Phong. Zamiast dopisywać go do każdego shadera osobno,
// podmieniamy tu fragmenty three.js (ShaderChunk), więc moduł musi zostać wczytany przed pierwszym renderowaniem (robi to sky.js).
// Składniki: słońce z półcieniem rosnącym z odległością (dwa okna cieni), niebo przesłaniane zabudową, światło odbite
// od nasłonecznionej ziemi i ścian, latarnie i witryny, mgiełka powietrza oraz krzywa tonalna aparatu.
// Trzy mapy widziane z góry (LightMaps) liczą się raz, po zbudowaniu miasta; odbicia osobno dla pory dnia.
const BOX = { x: -876, z: -766, w: 1620, h: 1620 }; // zasięg map (m); poza nim niebo jest odsłonięte
const NEAR_FAR = 3190; // głębokość okien cieni: near 10, far 3200

// Uniformy wspólne: three kopiuje je dla każdego materiału metodą clone(), więc zwracamy ten sam obiekt.
const shared = (o) => { o.clone = function () { return this; }; return o; }, v4 = (...a) => shared(new THREE.Vector4(...a));
const target = (n, type = THREE.HalfFloatType) => {
  const rt = new THREE.WebGLRenderTarget(n, n, { type, depthBuffer: false, magFilter: THREE.LinearFilter, minFilter: THREE.LinearFilter });
  Object.defineProperty(rt.texture, 'isRenderTargetTexture', { get: () => false, set() {} }); shared(rt.texture); return rt; // inaczej three odmówi udostępnienia tekstury jako uniformu
};
const maps = { open: target(512), bounce: target(512), lamp: target(1024) };
export const light = {
  kwOpen: { value: maps.open.texture }, kwBounce: { value: maps.bounce.texture }, kwLamp: { value: maps.lamp.texture },
  kwBox: { value: v4(BOX.x, BOX.z, 1 / BOX.w, 1 / BOX.h) },
  kwSunDir: { value: v4(0, 1, 0, 0) },      // kierunek słońca w świecie; w = latarnie (0…1)
  kwRight: { value: v4(1, 0, 0, 0) }, kwUp: { value: v4(0, 0, 1, 0) }, // osie okna cieni; w: 1/szerokość okna bliskiego i dalekiego
  kwShade: { value: v4(0.005, 0, 0, 0) },   // tangens promienia tarczy słońca, okno bliskie włączone, teksel bliski i daleki (uv)
  kwSkyLight: { value: v4(1, 1, 1, 1) },    // światło nieba; w = albedo ziemi
  kwGround: { value: v4(0, 0, 0, 1) },      // światło odbite od nasłonecznionych powierzchni; w = udział odbić od ścian
  kwLampCol: { value: v4(0.96, 0.71, 0.44, 1) },
  kwHaze: { value: v4(1, 1, 1, 6000) },     // barwa horyzontu (sRGB, jak na ekranie), zasięg mgiełki w metrach
  kwGlow: { value: v4(1, 1, 1, 0) },        // barwa i siła łuny przy słońcu
  kwMatA: { value: shared(new THREE.Matrix4()) }, kwMatB: { value: shared(new THREE.Matrix4()) }, // świat → okno cieni dalekie i bliskie (sky.js podstawia macierze świateł)
  kwTone: { value: v4(1.2, 1.2, 0, 0) },    // kontrast, nasycenie, ocieplenie i przyciemnienie zieleni krzywej tonalnej
};
for (const s of Object.values(THREE.ShaderLib)) if (s.uniforms?.fogColor) Object.assign(s.uniforms, light, under);

const C = THREE.ShaderChunk;
// ---------- mgiełka ----------
// Nachylenie z tekstury w osiach świata; wpisuje je materiał w <color_fragment> (surface.js, facade.js).
C.common += '\nvec3 kwBump = vec3(0.);';
C.fog_pars_vertex += '\n#ifdef USE_FOG\nvarying vec3 kwRay;\n#endif';
C.fog_vertex += '\n#ifdef USE_FOG\nkwRay = mvPosition.xyz * mat3(viewMatrix);\n#endif';
// Barwa horyzontu w danym kierunku; ta sama funkcja maluje dół kopuły nieba, więc daleki plan wtapia się w niebo.
export const HAZE = `vec3 kwHorizon(vec3 d, vec3 low, vec4 glow, vec3 sun){ float g = max(dot(normalize(d.xz + 1e-5), normalize(sun.xz + 1e-5)), 0.); return mix(low, glow.rgb, glow.a * (0.25 * g + 0.75 * g * g * g * g)); }`;
C.fog_pars_fragment += `\n#ifdef USE_FOG\nvarying vec3 kwRay; uniform vec4 kwHaze, kwGlow;\n${HAZE}\n#endif`;
C.fog_fragment = `#ifdef USE_FOG
  { float d = length(kwRay); vec3 r = kwRay / max(d, 1e-3);
    float s = max(dot(r, kwSunDir.xyz), 0.) * (1. - kwSunDir.w), thin = 1. - exp(-pow(d / (kwHaze.w * mix(1., 0.22, s * s * s * kwGlow.w)), 1.15)), // pod niskie słońce powietrze świeci już po kilkuset metrach
      k = max(thin * mix(1., 0.55, clamp(r.y * 3., 0., 1.)), smoothstep(fogFar * 0.45, fogFar, d)); // wyżej powietrze jest czystsze
    gl_FragColor.rgb = mix(gl_FragColor.rgb, kwHorizon(r, kwHaze.rgb, kwGlow, kwSunDir.xyz), k);
    #ifdef OPAQUE
      gl_FragColor.a = mix(gl_FragColor.a, 1., k);
    #endif
  }
#endif`;
C.fog_pars_fragment = `uniform vec4 kwSunDir;\n${C.fog_pars_fragment}`;

C.opaque_fragment += `
#if defined( OPAQUE ) && ( defined( LAMBERT ) || defined( PHONG ) )
  gl_FragColor.a = kwShare;
#endif`;

// ---------- krzywa tonalna ----------
// AgX: jasne miejsca tracą nasycenie jak na matrycy, zamiast się wypalać; kontrast i nasycenie dobiera pora dnia.
C.tonemapping_pars_fragment = C.tonemapping_pars_fragment.replace('vec3 CustomToneMapping( vec3 color ) { return color; }', `
uniform vec4 kwTone;
vec3 CustomToneMapping(vec3 color){
  const mat3 I = mat3(vec3(0.856627153315983, 0.137318972929847, 0.11189821299995), vec3(0.0951212405381588, 0.761241990602591, 0.0767994186031903), vec3(0.0482516061458583, 0.101439036467562, 0.811302368396859));
  const mat3 O = mat3(vec3(1.1271005818144368, -0.1413297634984383, -0.14132976349843826), vec3(-0.11060664309660323, 1.157823702216272, -0.11060664309660294), vec3(-0.016493938717834573, -0.016493938717834257, 1.2519364065950405));
  color *= 1. + kwTone.z * vec3(0.10, 0.01, -0.20); // balans bieli: o złotej godzinie aparat zostawia ciepło, a nie wyrównuje go do bieli
  color = I * (LINEAR_SRGB_TO_LINEAR_REC2020 * max(color * toneMappingExposure, vec3(0.)));
  color = agxDefaultContrastApprox(clamp((log2(max(color, 1e-10)) + 12.47393) / 16.5, 0., 1.));
  color = pow(max(color, vec3(0.)), vec3(kwTone.x)); float l = dot(color, vec3(0.2126, 0.7152, 0.0722)); color = max(l + kwTone.y * (color - l), vec3(0.));
  { float g = max(0., color.g - max(color.r, color.b)); g = min(g, 0.22); color = color * (1. - 1.1 * g) + g * vec3(0.16, -0.16, 0.12); } // aparat oddaje zieleń roślin ciemniej, cieplej i mniej jaskrawo
  { float leaf = smoothstep(-0.034, 0.016, color.g - color.r) * smoothstep(0.03, 0.16, color.g - color.b) * kwTone.w; color = mix(color, color * ${NEW_LOOK ? 'vec3(0.83, 0.85, 0.815)' : 'vec3(0.82, 0.835, 0.82)'}, leaf); } // liście w słońcu wychodzą na zdjęciu ciemnozielone, a nie limonkowe; żółte ściany i skóra mają więcej czerwieni niż zieleni, więc zostają
  color = LINEAR_REC2020_TO_LINEAR_SRGB * pow(max(O * color, vec3(0.)), vec3(2.2)); return clamp(color, 0., 1.);
}`);

// Ta sama krzywa dla szarości, policzona w drugą stronę: z jasności piksela (sRGB 0…1) wychodzi jasność sceny przed naświetleniem.
// Korzysta z niej światłomierz: post.js zapisuje pomiar w `meter`, a sky.js dobiera do niego ekspozycję.
export const meter = { log: null }; // średni logarytm jasności sceny w kadrze (bez nieba); null: jeszcze nie zmierzono
export const toneBack = (contrast) => {
  const N = 256, out = new Float32Array(N); let k = 0;
  for (let i = 0; i <= 2000 && k < N; i++) { const x = i / 2000, x2 = x * x, x4 = x2 * x2, y = 15.5 * x4 * x2 - 40.14 * x4 * x + 31.96 * x4 - 6.868 * x2 * x + 0.4298 * x2 + 0.1191 * x - 0.00232, l = Math.max(0, y) ** (contrast * 2.2), s = l < 0.0031308 ? l * 12.92 : 1.055 * l ** (1 / 2.4) - 0.055; while (k < N && s >= k / (N - 1)) out[k++] = 2 ** (x * 16.5 - 12.47393); }
  while (k < N) out[k] = out[k++ - 1]; return out;
};

// ---------- słońce, niebo, odbicia, latarnie ----------
// Jaśniejszy cień (dla porównania wyłącza go ?cien=ciemny): o złotej godzinie cień dostaje też światło rozproszone przez rozświetlone powietrze, korony i ściany. Bez niego
// zostaje samo niebo, więc pnie i trawa pod drzewami są granatowe albo prawie czarne. Barwa jest w połowie drogi do szarości, bo cień ma zostać chłodniejszy
// od słońca. W dzień to kilka procent, nocą zero. kwFillK.x = siła 0–1. Bez parametru w adresie tekst shaderów się nie zmienia.
const FILL = typeof location !== 'undefined' && new URLSearchParams(location.search).get('cien') !== 'ciemny';
if (FILL) for (const s of Object.values(THREE.ShaderLib)) if (s.uniforms?.fogColor) s.uniforms.kwFillK = (light.kwFillK ??= { value: v4(1, 0, 0, 0) });
const FILL_GLSL = FILL ? `
uniform vec4 kwFillK;
vec3 kwFill(float o){ float low = pow(1. - clamp(kwSunDir.y, 0., 1.), 2.) * (1. - kwSunDir.w); return kwFillK.x * mix(vec3(dot(kwGround.rgb, vec3(0.333))), kwGround.rgb, 0.6) * low * (0.525 + 0.975 * o); }` : '', fill = FILL ? ' + kwFill(o)' : '';
C.lights_pars_begin += `
uniform sampler2D kwOpen, kwBounce, kwLamp; float kwShare = 1.; // udział światła bezpośredniego w jasności piksela; trafia do alfy, bo zacienienie zakamarków (post.js) dotyczy tylko reszty
float kwUnder = 0.; // ile punktu jest pod dachem (0…1), z kwOpenness
float kwSky = 1.; // odsłonięcie nieba policzone przez kwAmbient, do użycia w odblaskach
uniform vec4 kwBox, kwRight, kwUp, kwShade, kwSkyLight, kwGround, kwLampCol;
float kwEdge(vec2 uv){ vec2 e = min(uv, 1. - uv); return smoothstep(0., 0.03, min(e.x, e.y)); }
// Światło z boku pod dachem: ile z czterech stron w odległości 3,5 m jest już poza dachem. Przy krawędzi daszka jest jasno, przy witrynie ciemniej.
float kwAside(vec2 uv, float y){ vec4 d = vec4(3.31, 1.14, -1.14, 3.31) * kwBox.zwzw; float a = 0.;
  { vec4 t = textureLod(kwOpen, uv + d.xy, 0.); a += t.x * (1. - smoothstep(y + 0.6, y + 2.4, t.w)); } { vec4 t = textureLod(kwOpen, uv - d.xy, 0.); a += t.x * (1. - smoothstep(y + 0.6, y + 2.4, t.w)); }
  { vec4 t = textureLod(kwOpen, uv + d.zw, 0.); a += t.x * (1. - smoothstep(y + 0.6, y + 2.4, t.w)); } { vec4 t = textureLod(kwOpen, uv - d.zw, 0.); a += t.x * (1. - smoothstep(y + 0.6, y + 2.4, t.w)); } return a * 0.25; }
// Odsłonięcie nieba nad punktem: x, y, z – udział nieba na 0, 12 i 35 m, w – wysokość dachu w tym miejscu.
float kwOpenness(vec3 p, vec3 n){
  vec2 uv = (p.xz + n.xz * 3.5 - kwBox.xy) * kwBox.zw; float e = kwEdge(uv); if (e <= 0.) return 1.;
  vec4 s = textureLod(kwOpen, uv, 0.); float o;
  if (s.w > 2. && p.y > s.w - 1.5) o = s.y;
  else o = p.y < 12. ? mix(s.x, s.y, p.y / 12.) : p.y < 35. ? mix(s.y, s.z, (p.y - 12.) / 23.) : mix(s.z, 1., smoothstep(35., 130., p.y));
  kwUnder = s.w > 2. && s.w > p.y + 1.5 ? 1. : 0.;
  ${NEW_LOOK ? `if (kwUnder > 0.) { float side = 0.40, low = 1. - smoothstep(6., 11., s.w - p.y); if (low > 0.) side = mix(0.40, 0.17 + 0.85 * kwAside(uv, p.y), low); o = max(o, side * mix(1., 0.33, smoothstep(0.3, 0.9, -n.y))); }` : 'o = max(o, 0.12 * kwUnder);'} // pod dachem (podcień, wiata) światło wpada z boku, czego mapa z góry nie widzi
  return mix(1., o / (1. - 0.55 * (1. - o)) * 0.94 + 0.06, e); // światło odbija się między ścianami kilka razy, więc wąska ulica nie jest czarna
}
${FILL_GLSL}
// Światło pośrednie: niebo widoczne z punktu oraz ziemia i ściany oświetlone słońcem.
vec3 kwAmbient(vec3 p, vec3 n){
  float o = kwSky = kwOpenness(p, n), up = 0.5 + 0.5 * n.y;
  if (abs(n.y) < 0.7) { // ściana (i wszystko, co na niej wisi) sama zasłania pół nieba, które już odjęła mapa, więc nie liczymy tego drugi raz
    float behind = textureLod(kwOpen, (p.xz - n.xz * 2.5 - kwBox.xy) * kwBox.zw, 0.).w; o = mix(o, min(1., 1.75 * o), smoothstep(-1., 1.5, behind - p.y) * (1. - abs(n.y))); }
  vec2 uv = (p.xz + n.xz * 3.5 - kwBox.xy) * kwBox.zw; float e = kwEdge(uv); vec4 b = mix(vec4(1., 0., 0., 0.), textureLod(kwBounce, uv, 0.), e);
  float az = dot(n.xz, kwSunDir.xz) * (1. - kwSunDir.w); vec3 sky = kwSkyLight.rgb * (1. + az * vec3(0.42, 0.26, 0.05)) * o * up, // niebo wokół słońca jest jaśniejsze i cieplejsze, więc bryły mają kształt także w cieniu
    ground = (kwSkyLight.rgb * o * kwSkyLight.w + kwGround.rgb * b.x * mix(0.85, 1.9, exp(-max(p.y, 0.) / 5.))) * (1. - up); // słoneczny chodnik rozjaśnia przede wszystkim dół ścian, spody markiz i podcienie
  ${NEW_LOOK ? 'if (kwUnder > 0.) sky = mix(sky, dot(sky, vec3(0.33)) * (0.45 + 0.55 * kwGround.rgb / max(dot(kwGround.rgb, vec3(0.33)), 1e-3)), 0.75);' : ''} // pod daszek zagląda horyzont i słoneczny chodnik, a nie błękit z góry, więc cień jest tam cieplejszy
  sky *= 1. + ${NEW_LOOK ? '0.18' : '0.6'} * smoothstep(0.35, 0.8, o) * max(n.y, 0.) * smoothstep(0.4, 0.7, kwSunDir.y) * (1. - kwSunDir.w); // przy wysokim słońcu otwarty plac w cieniu dostaje więcej nieba, zakamarki zostają ciemne
  float side = max(0., b.w * 0.5 + dot(n.xz, b.yz)) * kwGround.w * (1. - 0.5 * smoothstep(20., 60., p.y));
  return sky + ground + kwGround.rgb * vec3(1.45, 1.36, 1.20) * side${fill};
}
// To samo dla liści, taniej: kierunek liścia prawie się nie liczy, więc wystarczą dwa odczyty map. Liczyć w pikselach: drzewa mają 10 mln wierzchołków.
vec3 kwFoliage(vec3 p){
  vec2 uv = (p.xz - kwBox.xy) * kwBox.zw; float o = kwSky = kwOpenness(p, vec3(0.)); vec4 b = mix(vec4(1., 0., 0., 0.), textureLod(kwBounce, uv, 0.), kwEdge(uv));
  float low = pow(1. - clamp(kwSunDir.y, 0., 1.), 2.) * (1. - kwSunDir.w); // niskie słońce rozprasza się w koronach i ociepla też ich cień
  o *= 1. - ${NEW_LOOK ? '0.62' : '0.42'} * (1. - kwSunDir.w) * (1. - smoothstep(2.5, 11., p.y)); // spód korony widzi już tylko liście nad sobą
  return kwSkyLight.rgb * (1.5 - 0.5 * kwSunDir.w) * mix(vec3(1.), vec3(1.30, 1.0, 0.80), low) * o * (0.72 + 0.28 * kwSkyLight.w) + kwGround.rgb * (0.28 * b.x + 0.5 * b.w * kwGround.w) + kwGround.rgb * low * 0.32 * o * o${fill};
}
// Barwa lampy zależy od wysokości oprawy: wysokie latarnie ulic świecą prawie biało, niskie latarnie parków, Chmielnej i Starego Miasta żółto, a witryny pośrednio (docs/referencje-filmy-2.md, rozdział o nocy).
vec3 kwTon(float h){ return mix(mix(kwLampCol.rgb, vec3(1.04, 0.68, 0.30), smoothstep(2.4, 3.4, h)), vec3(0.80, 0.745, 0.665), smoothstep(5., 7.5, h)); }
// Latarnie i witryny: x natężenie, yz przesunięcie do źródła, w jego wysokość (wszystko ważone natężeniem).
vec3 kwLamps(vec3 p, vec3 n, out vec3 dir){
  dir = vec3(0., 1., 0.); if (kwSunDir.w < 0.01) return vec3(0.); vec3 stray = kwTon(6.) * 0.12 * mix(exp(-max(p.y, 0.) / 20.), 1., 0.38 * (1. - max(n.y, 0.))) * kwSunDir.w; // poświata całej ulicy: okna, auta, dalsze lampy; wyżej łuna miasta, która świeci od dołu i z boku, więc widać ją na ścianach, a nie na dachach
  vec2 uv = (p.xz + n.xz * 0.7 - kwBox.xy) * kwBox.zw; vec4 s = textureLod(kwLamp, uv, 0.) * kwEdge(uv); if (s.x < 1e-4) return stray;
  vec2 to = s.yz / s.x; float H = s.w / s.x, r2 = dot(to, to) + 1., dy = H - p.y; dir = normalize(vec3(to.x, max(dy, 0.4), to.y));
  float gain = min((r2 + H * H) / (r2 + dy * dy), 3.2) * smoothstep(-0.2, 2.2, dy); // wyżej bliżej oprawy, nad oprawą ciemno
  vec3 ton = kwTon(H); stray += ton * s.x * 0.16 * max(-n.y, 0.) * exp(-max(p.y, 0.) / 14.) * kwSunDir.w; // spód nadwieszenia: światło odbite od oświetlonego chodnika
  return stray + ton * s.x * gain * (0.09 + 0.91 * max(dot(n, dir), 0.)) * kwSunDir.w;
}
${UNDER_GLSL}`;

// Współrzędne cienia liczymy w pikselach: scena ma ponad 10 mln wierzchołków, więc dwie macierze i dwa interpolowane wektory na wierzchołek kosztowały więcej niż same cienie.
const VARY = 'varying vec4 vDirectionalShadowCoord[ NUM_DIR_LIGHT_SHADOWS ];';
if (!C.shadowmap_pars_fragment.includes(VARY)) throw new Error('light.js: inna wersja three.js, brak deklaracji vDirectionalShadowCoord');
C.shadowmap_pars_vertex = ''; C.shadowmap_vertex = '';
C.shadowmap_pars_fragment = C.shadowmap_pars_fragment.replace(VARY, 'uniform mat4 kwMatA, kwMatB; vec4 vDirectionalShadowCoord[ NUM_DIR_LIGHT_SHADOWS ];') + `
#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 1 && defined( SHADOWMAP_TYPE_PCF )
  #ifdef USE_REVERSED_DEPTH_BUFFER
    #define KW_Z ${(1 / NEAR_FAR).toFixed(9)}
  #else
    #define KW_Z -${(1 / NEAR_FAR).toFixed(9)}
  #endif
  // o: przesunięcie w metrach w płaszczyźnie prostopadłej do promieni; slope: o ile metrów bliżej słońca leży tam powierzchnia odbierająca cień.
  float kwTap(sampler2DShadow m, vec3 c, vec2 o, float k, vec2 slope, float lift){ return texture(m, vec3(c.xy + o * k, c.z + (clamp(dot(o, slope), -4., 4.) + lift) * KW_Z)); }
  // Półcień bez losowania, więc bez ziarna i prążków. Porównanie z zapasem L widzi tylko przeszkody dalsze niż L metrów, dlatego cień dzieli się
  // na trzy pasma: powyżej 45 m (rozmyty), 4,5–45 m i do 4,5 m (ostry, z okna bliskiego). Szerokie rozmycie czyta rzadką mapę daleką: jej duży teksel
  // sam wygładza przejście i wystarcza kilka stałych próbek.
  float kwThree(sampler2DShadow m, vec3 c, float r, float k, vec2 slope, float lift){ return (kwTap(m, c, vec2(0.26, 0.97) * r, k, slope, lift) + kwTap(m, c, vec2(0.71, -0.71) * r, k, slope, lift) + kwTap(m, c, vec2(-0.97, -0.26) * r, k, slope, lift)) / 3.; }
  float kwSunFull(vec3 n){
    if (kwSunDir.w > 0.5 || kwShade.y < -0.5) return 1.; // w nocy nie ma cieni słońca, a ustawienie „bez cieni” daje kwShade.y = −1
    float face = dot(n, kwSunDir.xyz); if (face < -0.02) return 0.; // powierzchnia odwrócona od słońca
    vec2 slope = clamp(-vec2(dot(n, kwRight.xyz), dot(n, kwUp.xyz)) / max(face, 0.12), -6., 6.); float t = kwShade.x;
    vec3 a = vDirectionalShadowCoord[0].xyz, b = vDirectionalShadowCoord[1].xyz; vec2 q = abs(b.xy - 0.5); bool close = kwShade.y > 0.5 && max(q.x, q.y) < 0.48;
    #ifdef ALPHA_TO_COVERAGE
      if (close) return 0.5 * (kwTap(directionalShadowMap[1], b, vec2(0.05, 0.02), kwRight.w, slope, 0.08) + kwTap(directionalShadowMap[1], b, vec2(-0.04, -0.03), kwRight.w, slope, 0.08)); // trawa i krzewy: krawędź cienia i tak ginie między źdźbłami
    #endif
    if (min(min(a.x, a.y), min(1. - a.x, 1. - a.y)) < 0.) return 1.;
    float texel = kwShade.w / kwUp.w, la = 0.22, lb = 0.05, wide = 0.8; // teksel mapy dalekiej w metrach i zapasy głębi
    #ifdef KW_WALL
      { float tn = 1.9 * sqrt(max(1. - face * face, 0.)) / max(face, 0.06), tb = kwShade.z / kwRight.w; la += texel * min(tn, 9.); lb += tb * min(tn, 9.) * mix(0.25, 1., smoothstep(2.5, 7., tn)); wide = 1.5; } // ściana prawie równoległa do promieni zacieniałaby samą siebie w schodki; przy zwykłym kącie duży zapas zostawiał jasną szczelinę pod parapetem, a wąski filtr ząbki
    #endif
    if (dot(vViewPosition, vViewPosition) > 6400.) { vec2 d = vec2(0.6, 0.35) * texel; return 0.5 * (kwTap(directionalShadowMap[0], a, d, kwUp.w, slope, la) + kwTap(directionalShadowMap[0], a, -d, kwUp.w, slope, la)); } // daleko półcień jest węższy niż piksel
    if (!close && t < 0.007) return kwThree(directionalShadowMap[0], a, texel * 1.1, kwUp.w, slope, la); // za oknem bliskim, przy wysokim słońcu, wystarcza jedno pasmo
    float R = max(${NEW_LOOK ? '115.' : '65.'} * t, texel * 0.7), r = max(18. * t, texel * (t > 0.007 ? 1.35 : 0.55)), hi = kwThree(directionalShadowMap[0], a, R, kwUp.w, slope, 45.);
    if (t > 0.007) hi = 0.5 * (hi + kwThree(directionalShadowMap[0], a, -R * 0.9, kwUp.w, slope, 45.)); // szeroki półcień niskiego słońca
    if (hi < 0.01) return 0.;
    float low = close ? 3.6 : la, mid = kwThree(directionalShadowMap[0], a, r, kwUp.w, slope, low); if (mid < 0.99 && hi < 0.99) mid = 1. - max(0., kwThree(directionalShadowMap[0], a, r, kwUp.w, slope, 49.) - mid); // pasma zachodzą na siebie, bo mapy różnią się o teksel i na styku świeciła szpara
    if (hi < 0.99) { // brzeg cienia dalekiego domu: bez drugiej szerokiej próby daleki dach wycinał w półcieniu ząbki
      float w2 = kwThree(directionalShadowMap[0], a, R, kwUp.w, slope, low);
      if (t > 0.007) w2 = 0.5 * (w2 + kwThree(directionalShadowMap[0], a, -R * 0.9, kwUp.w, slope, low));
      mid = min(mid, w2 / hi);
    }
    if (!close) return hi * mid;
    float w = max(3. * t, kwShade.z / kwRight.w * wide), all = kwThree(directionalShadowMap[1], b, w, kwRight.w, slope, lb), lo = 1.;
    // Okno bliskie zna drobiazgi (rury, latarnie, ludzi), których nie ma w dalekim. Rura po słonecznej stronie domu przykrywała w nim ścianę, a dalekie okno nic o rurze nie wie,
    // więc w cieniu domu zostawała biała kreska. Gdy okno dalekie świeci pełnym światłem, a bliskie widzi przeszkodę w dowolnej odległości, rację ma bliskie.
    if (all < 0.99) lo = min(1. - max(0., kwThree(directionalShadowMap[1], b, w, kwRight.w, slope, 4.5) - all), mix(1., all, smoothstep(0.55, 0.9, hi * mid)));
    return hi * mid * lo;
  }
  // Ściana prawie równoległa do promieni dostaje ułamek światła, a mapa cieni rysuje na niej pasy; dlatego słońce gaśnie tam płynnie.
  float kwSun(vec3 n){ if (kwSunDir.w > 0.5 || kwShade.y < -0.5) return 1.; float graze = smoothstep(0.01, 0.12, dot(n, kwSunDir.xyz)); return graze > 0. ? graze * kwSunFull(n) : 0.; }
#endif`;

C.lights_fragment_begin = `#if defined( LAMBERT ) || defined( PHONG )
vec3 geometryPosition = -vViewPosition, geometryNormal = normal, geometryViewDir = normalize(vViewPosition), geometryClearcoatNormal = vec3(0.);
vec3 kwP = cameraPosition - vViewPosition * mat3(viewMatrix), kwN = normalize(normal * mat3(viewMatrix));
IncidentLight directLight; directLight.color = vec3(0.); directLight.direction = vec3(0., 1., 0.); directLight.visible = true; float kwLit = 1.;
#if NUM_DIR_LIGHTS > 0
  directLight.direction = directionalLights[0].direction; directLight.color = directionalLights[0].color;
  #if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 1 && defined( SHADOWMAP_TYPE_PCF )
    if (receiveShadow && kwSunDir.w < 0.5) { vDirectionalShadowCoord[0] = kwMatA * vec4(kwP + kwN * 0.10, 1.); vDirectionalShadowCoord[1] = kwMatB * vec4(kwP + kwN * 0.025, 1.); kwLit = kwSun(kwN); }
  #endif
  if (dot(kwBump, kwBump) > 0.) { kwN = normalize(kwN + kwBump * mix(0.55, 1., max(kwSunDir.w, smoothstep(0.2, 0.6, kwSunDir.y)))); geometryNormal = normalize(mat3(viewMatrix) * kwN); } // po cieniach: na nachyleniu z tekstury mapa cieni zacieniałaby samą siebie
  #ifndef KW_NAD_ZIEMIA
    if (kwBelow(kwP)) kwLit *= kwShaft(kwP, kwSunDir.xyz); // pod ziemią: underground/light.js
  #endif
  directLight.color *= kwLit; RE_Direct(directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight);
#endif
vec3 kwLampDir; 
vec3 irradiance = kwAmbient(kwP, kwN); if (kwSunDir.w < 0.5) irradiance *= 0.80 + 0.20 * kwLit; // co zasłania słońce, zasłania też najjaśniejszą część nieba wokół niego
vec3 kwLampLight = kwLamps(kwP, kwN, kwLampDir); irradiance += kwLampLight;
#ifndef KW_NAD_ZIEMIA // materiał, który nigdy nie leży pod ziemią, oszczędza dwie tekstury (limit 16 na shader)
  if (kwBelow(kwP)) irradiance = kwDeep(kwP, kwN, irradiance);
#endif
{ const vec3 lum = vec3(0.3, 0.6, 0.1); float sun = dot(directLight.color, lum) * max(dot(geometryNormal, directLight.direction), 0.), lamp = 0.3 * dot(kwLampLight, lum); kwShare = clamp((sun + lamp) / (sun + dot(irradiance, lum) + 1e-4), 0., 1.); }
#else
${C.lights_fragment_begin}
#endif`;

// ---------- mapy z góry ----------
const QUAD = 'varying vec2 vUv; void main(){ vUv = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0., 1.); }';
const HEAD = `varying vec2 vUv; uniform sampler2D tH; const vec2 B0 = vec2(${BOX.x}., ${BOX.z}.), BS = vec2(${BOX.w}., ${BOX.h}.);
  float H(vec2 p){ vec2 uv = (p - B0) / BS; return any(lessThan(uv, vec2(0.))) || any(greaterThan(uv, vec2(1.))) ? 0. : textureLod(tH, uv, 0.).r; }`;
const OPEN = `${HEAD} void main(){ vec2 p = B0 + vUv * BS; float b = H(p); bool roof = b > 2.; vec3 y = roof ? vec3(b + 1.2) : vec3(1.2, 12., 35.), sum = vec3(0.);
  for (int i = 0; i < 16; i++) { float a = (float(i) + 0.5) * 0.392699; vec2 d = vec2(cos(a), sin(a)); vec3 m = vec3(0.); float r = 3.;
    for (int k = 0; k < 16; k++) { float h = H(p + d * r); m = max(m, (vec3(h) - y) / r); r *= 1.31; }
    sum += 1. / (1. + m * m); }
  sum /= 16.; gl_FragColor = roof ? vec4(0.22, sum.y, sum.y, b) : vec4(sum, b); }`;
// Wysokość, od której w danym miejscu świeci słońce (0: słońce dochodzi do ziemi).
const SHADE = `${HEAD} uniform vec4 uSun; void main(){ vec2 p = B0 + vUv * BS; vec2 d = normalize(uSun.xz); float t = uSun.y / length(uSun.xz), m = 0., r = 1.5; for (int k = 0; k < 90; k++) { m = max(m, H(p + d * r) - r * t); r += 1.4 + r * 0.03; } gl_FragColor = vec4(m, H(p), 0., 1.); }`;
const BOUNCE = `varying vec2 vUv; uniform sampler2D tS; uniform vec4 uSun; const vec2 B0 = vec2(${BOX.x}., ${BOX.z}.), BS = vec2(${BOX.w}., ${BOX.h}.);
  void main(){ vec2 p = B0 + vUv * BS, s2 = uSun.xz, g = vec2(0.), dir = vec2(0.); float wall = 0.;
    for (int i = 0; i < 24; i++) { float a = (float(i) + 0.5) * 0.261799; vec2 d = vec2(cos(a), sin(a)); float r = 1.2;
      for (int k = 0; k < 16; k++) { vec2 q = p + d * r, uv = (q - B0) / BS; vec2 s = textureLod(tS, uv, 0.).rg;
        if (s.g > 3. && r > 2.) { vec2 f = textureLod(tS, (q - d * 4. - B0) / BS, 0.).rg; float lit = clamp((s.g - f.r) / s.g, 0., 1.) * max(0., dot(-d, s2)), e = lit * s.g / (s.g + r * 0.7); wall += e; dir += d * e; break; }
        float w = r / (1. + r * r * 0.012); g += vec2(1. - smoothstep(0., 2.5, s.r), 1.) * w; r *= 1.27; } }
    gl_FragColor = vec4(g.x / max(g.y, 1e-3), dir / 24. * 2., wall / 24. * 2.); }`;
// Oprawy uliczne świecą szeroko na boki, dlatego jezdnia między słupami i dół elewacji nie są czarne.
// Jedna latarnia lub witryna = kwadrat dodawany do mapy; budynki rzucają cień (marsz po mapie wysokości).
const LAMP_V = `attribute vec4 iAt; attribute vec4 iDir; varying vec2 w; varying vec4 vAt, vDir; void main(){ w = iAt.xz + position.xy * iAt.w; vAt = iAt; vDir = iDir; gl_Position = vec4((w - vec2(${BOX.x}., ${BOX.z}.)) / vec2(${BOX.w}., ${BOX.h}.) * 2. - 1., 0., 1.); }`;
const LAMP_F = `varying vec2 w; varying vec4 vAt, vDir; ${HEAD.replace('varying vec2 vUv;', '')}
  void main(){ vec2 to = vAt.xz - w; float r = length(to), k = 1. - smoothstep(0.35, 1., r / vAt.w); if (k <= 0.) discard; float own = H(w), hidden = 0.;
    for (int i = 1; i < 10; i++) { float t = float(i) / 10.; if (H(w + to * t) > max(1.5, vAt.y * t + 0.6)) hidden = 1.; } if (vDir.z < 0.5 && (own > 2.5 || hidden > 0.5 && r > 1.5)) discard; // witryna świeci też pod podcień i markizę, których mapa z góry nie odróżnia od bryły
    float front = vDir.z > 0.5 && vDir.z < 1.5 ? smoothstep(-0.15, 0.5, dot(-to / max(r, 0.01), vDir.xy) + (r < 0.6 ? 0.4 : 0.)) : 1., E = vDir.w * k * front / (r * r + vAt.y * vAt.y) * (vDir.z > 0.5 && vDir.z < 1.5 ? 1. : pow(vAt.y / sqrt(r * r + vAt.y * vAt.y), vAt.y > 6. ? 1.5 : 2.4) * 1.25);
    gl_FragColor = vec4(E, to * E, vAt.y * E); }`;

// Szklane hole wieżowców i hoteli: czwórki x, z, nx, nz dopisuje decor/skorki.js.
export const hallSpots = [];
// Reflektory bez własnej latarni (Zagroda): piątki x, y, z, zasięg, siła.
export const floodSpots = [];
// Materiał opraw (lampMaterial w furniture.js) poznajemy po shaderze, bo import stamtąd zamknąłby pętlę modułów.
const GLOWING = new WeakMap(), glowing = (m) => { if (!m?.isMaterial) return false; let g = GLOWING.get(m); if (g === undefined) GLOWING.set(m, g = String(m.onBeforeCompile).includes('bool head = vColor.r > 2.')); return g; };

export class LightMaps {
  constructor(renderer, scene) {
    this.r = renderer; this.scene = scene; this.sign = ''; this.jobs = []; this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.ready = false; this.calm = 0; this.glows = new Set();
    this.h = target(1024); this.s = target(512);
    this.quad = new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3))); this.quad.frustumCulled = false;
    const mat = (fragmentShader, uniforms) => new THREE.ShaderMaterial({ vertexShader: QUAD, fragmentShader, uniforms, depthTest: false, depthWrite: false, toneMapped: false, blending: THREE.NoBlending }), tH = { value: this.h.texture }; this.sun = { value: new THREE.Vector4(0, 1, 0, 0) };
    this.mOpen = mat(OPEN, { tH }); this.mShade = mat(SHADE, { tH, uSun: this.sun }); this.mBounce = mat(BOUNCE, { tS: { value: this.s.texture }, uSun: this.sun });
    this.mHeight = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, toneMapped: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendEquation: THREE.MaxEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor,
      vertexShader: `varying float y; void main(){ vec4 p = vec4(position, 1.);\n#ifdef USE_INSTANCING\n p = instanceMatrix * p;\n#endif\n p = modelMatrix * p; y = p.y; gl_Position = vec4((p.xz - vec2(${BOX.x}., ${BOX.z}.)) / vec2(${BOX.w}., ${BOX.h}.) * 2. - 1., 0., 1.); }`, fragmentShader: 'varying float y; void main(){ gl_FragColor = vec4(max(y, 0.)); }' });
    // Zanim powstaną mapy: niebo odsłonięte, ziemia w słońcu, bez latarni.
    for (const [rt, v] of [[maps.open, '1., 1., 1., 0.'], [maps.bounce, '1., 0., 0., 0.'], [maps.lamp, '0.']]) this.pass(mat(`void main(){ gl_FragColor = vec4(${v}); }`, {}), rt);
    this.mLamp = new THREE.ShaderMaterial({ vertexShader: LAMP_V, fragmentShader: LAMP_F, uniforms: { tH }, depthTest: false, depthWrite: false, toneMapped: false, transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor });
  }
  draw(object, rt, clear) {
    const r = this.r, old = r.getRenderTarget(), auto = r.autoClear, shadows = r.shadowMap.needsUpdate, c = r.getClearColor(new THREE.Color()), a = r.getClearAlpha();
    r.shadowMap.needsUpdate = false; r.setRenderTarget(rt); if (clear) { r.setClearColor(0x000000, 0); r.clear(true, false, false); } r.autoClear = false; r.render(object, this.cam);
    r.setRenderTarget(old); r.autoClear = auto; r.setClearColor(c, a); r.shadowMap.needsUpdate = shadows;
  }
  pass(material, rt) { this.quad.material = material; this.draw(this.quad, rt, false); }
  // Raz na kilkanaście klatek sprawdza, czy doszły budynki lub latarnie; jeśli tak, przelicza mapy, po jednym kroku na klatkę.
  step(n) {
    if (this.wait) return; if (this.jobs.length) { const f = this.jobs.shift(); if (f()) this.jobs.unshift(f); return; } // zadanie, które oddaje true, ma jeszcze coś na następną klatkę
    if (n % (this.calm > 8 ? 300 : 30)) return; // po zbudowaniu miasta zagląda rzadko
    const solid = [], heads = [], shops = [], fixed = []; let k = 0;
    this.scene.traverse((o) => {
      const at = o.geometry?.attributes, m = o.material; if (!at) return;
      if (m?.blending === THREE.AdditiveBlending && m.uniforms?.uLamps) { m.visible = m.uniforms.uLamps.value > 0; this.glows.add(m); } // plamy światła lamp w dzień nie zajmują wywołań rysowania
      if (o.isMesh && !o.isInstancedMesh && at.color && glowing(m)) { fixed.push(o); k += at.position.count; }
      if (o.isMesh && at.aWall && o.castShadow) { solid.push(o); k += at.position.count; }
      else if (o.isPoints && o.renderOrder === 6) { heads.push(o); k += at.position.count; }
      else if (o.isInstancedMesh && at.iShop) { shops.push(o); k += o.count; }
    });
    k += hallSpots.length + floodSpots.length; const sign = `${solid.length}|${heads.length}|${shops.length}|${k}`; if (!solid.length) return;
    if (sign === this.sign) { this.calm++; return; } this.calm = 0;
    if (sign !== this.seen) { this.seen = sign; return; } // czekamy, aż przestanie przybywać
    this.sign = sign; if (!this.fitted) this.fit(solid);
    // Mapa wysokości powstaje porcjami po ok. 400 tys. wierzchołków, a źródła światła po 3 ms na klatkę, bo gracz już jeździ i całość naraz szarpała obrazem.
    const parts = []; let room = 0; for (const o of solid) { if (room <= 0) { parts.push([]); room = 4e5; } parts.at(-1).push(o); room -= o.geometry.attributes.position.count; }
    const lamps = this.lamps(heads, shops, fixed), slice = () => { const t = performance.now(); while (performance.now() - t < 3) if (lamps.next().done) return false; return true; };
    this.jobs = [...parts.map((l, i) => () => this.heights(l, !i)), () => this.pass(this.mOpen, maps.open), slice, ...this.bounceJobs(), () => this.readBack()];
  }
  // Shadery map kompilują się obok gry, a liczenie rusza, gdy są gotowe (najpóźniej po 15 s).
  fit(solid) {
    this.fitted = this.wait = true;
    this.mCopy ??= new THREE.ShaderMaterial({ vertexShader: QUAD, fragmentShader: 'varying vec2 vUv; uniform sampler2D t; void main(){ gl_FragColor = vec4(clamp(textureLod(t, vUv, 0.).xyz, 0., 1.), 1.); }', uniforms: { t: { value: maps.open.texture } }, depthTest: false, depthWrite: false, toneMapped: false, blending: THREE.NoBlending });
    const r = this.r, old = r.getRenderTarget(), { geometry } = solid[0], list = [[this.quad, this.mOpen, maps.open], [this.quad, this.mShade, this.s], [this.quad, this.mBounce, maps.bounce], [this.quad, this.mCopy, maps.open], [this.quad, this.mLamp, maps.lamp], [new THREE.Mesh(geometry), this.mHeight, this.h], [new THREE.InstancedMesh(geometry, this.mHeight, 1), this.mHeight, this.h]];
    try { for (const [o, m, rt] of list) { o.material = m; r.setRenderTarget(rt); r.compile(o, this.cam); } } catch (e) { console.warn('Shadery map światła przygotują się przy użyciu:', e.message); } finally { r.setRenderTarget(old); }
    ready(r, 15000).finally(() => { this.wait = false; });
  }
  bounceJobs() { return [() => this.pass(this.mShade, this.s), () => this.pass(this.mBounce, maps.bounce)]; }
  setSun(dir, lamps) { for (const m of this.glows) m.visible = lamps; this.sun.value.set(dir.x, dir.y, dir.z, 0); if (this.sign) this.jobs.push(...this.bounceJobs()); }
  heights(list, first = true) {
    const g = new THREE.Group(); g.matrixWorldAutoUpdate = false;
    for (const o of list) { const m = o.isInstancedMesh ? new THREE.InstancedMesh(o.geometry, this.mHeight, 0) : new THREE.Mesh(o.geometry, this.mHeight); if (o.isInstancedMesh) { m.instanceMatrix = o.instanceMatrix; m.count = o.count; } m.matrixAutoUpdate = false; m.matrixWorldAutoUpdate = false; m.matrixWorld.copy(o.matrixWorld); m.frustumCulled = false; g.add(m); }
    this.draw(g, this.h, first);
  }
  * lamps(heads, shops, fixed = []) { // yield: tu można przerwać do następnej klatki
    const at = [], dir = [], M = new THREE.Matrix4();
    for (const p of heads) { const a = p.geometry.attributes.position; for (let i = 0; i < a.count; i++) { const y = a.getY(i); const age = 0.72 + 0.5 * ((Math.abs(Math.sin(a.getX(i) * 12.9898 + a.getZ(i) * 78.233)) * 43758.5453) % 1); at.push(a.getX(i), y, a.getZ(i), y > 6 ? 42 : 23); dir.push(0, 0, 0, (y > 6 ? 540 : 145) * age); } yield; }
    for (const s of shops) for (let i = 0; i < s.count; i++) { s.getMatrixAt(i, M); const e = M.elements, nx = -e[8], nz = -e[10]; at.push(e[12] + nx * 0.3, 1.9, e[14] + nz * 0.3, 11); dir.push(nx, nz, 1, 13); if (i % 64 === 63) yield; }
    for (let i = 0; i < hallSpots.length; i += 4) { const [x, z, nx, nz] = hallSpots.slice(i, i + 4); at.push(x + nx * 0.4, 2, z + nz * 0.4, 12); dir.push(nx, nz, 1, 9); }
    for (let i = 0; i < floodSpots.length; i += 5) { at.push(...floodSpots.slice(i, i + 4)); dir.push(0, 0, 0, floodSpots[i + 4]); }
    // Oprawy landmarków (maszty placu, podcienie, wejścia): ich świecące wierzchołki łączymy w źródła co 2,6 m. Źródła leżą w siatce, bo przeglądanie wszystkich przy każdym wierzchołku zatrzymywało grę.
    const C = 2.6, cells = new Map(), key = (x, z) => Math.floor(x / C) * 100003 + Math.floor(z / C); let n = 0;
    const index = () => { for (; n < at.length; n += 4) if (dir[n + 2] !== 1) { const k = key(at[n], at[n + 2]); cells.get(k)?.push(n) ?? cells.set(k, [n]); } }; index();
    for (const o of fixed) {
      const p = o.geometry.attributes.position, c = o.geometry.attributes.color; o.updateWorldMatrix(true, false); const v = new THREE.Vector3();
      for (let i = 0; i < p.count; i++) {
        if (i % 512 === 511) yield; if (c.getX(i) <= 2) continue; v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld); if (!(v.y > 2.2 && v.y < 13)) continue;
        let near = false; for (let a = -1; a < 2 && !near; a++) for (let b = -1; b < 2 && !near; b++) for (const j of cells.get(key(v.x, v.z) + a * 100003 + b) ?? []) if (Math.abs(at[j] - v.x) < C && Math.abs(at[j + 2] - v.z) < C && Math.abs(at[j + 1] - v.y) < 3) { near = true; break; }
        if (near) continue; const mast = v.y > 7.5; at.push(v.x, v.y, v.z, mast ? 28 : 11); dir.push(0, 0, mast ? 0 : 2, mast ? 330 : 2.6 * v.y);
        if (!mast && v.y > 5.5) { at.push(v.x, v.y, v.z, 24); dir.push(0, 0, 0, 210); } index(); // kandelabry placu Defilad: niższe od masztów, ale świecą na całą okolicę; pod dachem to źródło gasi mapa wysokości
      }
    }
    if (!at.length) return;
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.instanceCount = at.length / 4;
    g.setAttribute('iAt', new THREE.InstancedBufferAttribute(new Float32Array(at), 4)); g.setAttribute('iDir', new THREE.InstancedBufferAttribute(new Float32Array(dir), 4));
    const m = new THREE.Mesh(g, this.mLamp); m.frustumCulled = false; this.draw(m, maps.lamp, true); g.dispose();
  }
  // Zgrubna kopia odsłonięcia nieba dla procesora: na jej podstawie sky.js dobiera ekspozycję jak automat aparatu.
  readBack() {
    const n = 128, rt = new THREE.WebGLRenderTarget(n, n, { type: THREE.UnsignedByteType, depthBuffer: false }), buf = new Uint8Array(n * n * 4);
    this.pass(this.mCopy, rt); this.r.readRenderTargetPixelsAsync(rt, 0, 0, n, n, buf).then(() => { this.cpu = { n, buf }; this.ready = true; rt.dispose(); }).catch(() => rt.dispose());
  }
  openAt(x, y, z) {
    if (!this.cpu) return 1; const { n, buf } = this.cpu, i = Math.floor(((x - BOX.x) / BOX.w) * n), j = Math.floor(((z - BOX.z) / BOX.h) * n); if (i < 0 || j < 0 || i >= n || j >= n || y > 35) return 1;
    return buf[(j * n + i) * 4 + (y > 12 ? 2 : 0)] / 255;
  }
}
