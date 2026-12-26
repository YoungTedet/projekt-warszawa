import { FALE } from './world/kaluze.js';
// Dodatki etapu końcowego (post.js): odbicia w kałużach przy pełnych odbiciach szyb i klisza włączana w menu grafiki; bez nich działa zwykły, lżejszy shader.
// Odbicia: przebieg promienia po głębi obrazu jak w SSRNode.js z three.js (MIT). Klisza: w stylu FilmShader i TechnicolorShader z three.js (MIT).
// Trzeci sprawdzony efekt, odbite światło (SSGINode.js, MIT), zmieniał jasność obrazu o ok. 1%, więc nie wszedł.
export const LOOK_GLSL = `uniform float uFilm, uTime; uniform vec3 uAt; uniform highp sampler2D tKal, tKalList; uniform vec4 uKal;
  float h2(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); } float ns(vec2 p){ vec2 i = floor(p), f = fract(p); f *= f * (3. - 2. * f); return mix(mix(h2(i), h2(i + vec2(1., 0.)), f.x), mix(h2(i + vec2(0., 1.)), h2(i + 1.), f.x), f.y); }
  float nVal(vec2 p){ return ns(p); } ${FALE}
  vec2 onScreen(vec3 q, out float z){ vec3 l = transpose(uCam) * q; z = -l.z; return l.xy / max(z, 1e-3) / uTan * 0.5 + 0.5; }
  // Kałuże: ludzie, auta, słupy i lampy odbite z obrazu. Które piksele są wodą, mówi lista z world/kaluze.js; niebo i dalekie budynki odbija już sama tafla.
  vec3 kaluza(vec3 c){
    vec3 r = ray(vUv); if (r.y > -1e-3 || uEye <= 0.) return c; float z0 = uEye / -r.y; if (z0 > 70.) return c; vec2 w = r.xz * z0 + uAt.xz; ivec2 i = ivec2(floor((w - uKal.xy) * uKal.z)), n = textureSize(tKal, 0); if (i.x < 0 || i.y < 0 || i.x >= n.x || i.y >= n.y) return c;
    vec4 id = texelFetch(tKal, i, 0); if (id.x < 0.5) return c; float d = -1., g, z = far(vUv, r, g); if (g < 0.5) return c;
    for (int k = 0; k < 4; k++) { if (id[k] < 0.5) break; vec4 a = texelFetch(tKalList, ivec2(0, int(id[k]) - 1), 0), b = texelFetch(tKalList, ivec2(1, int(id[k]) - 1), 0); vec2 e = w - a.xy, u = vec2(e.x * cos(a.z) + e.y * sin(a.z), -e.x * sin(a.z) + e.y * cos(a.z)); if (b.z < 0.5 && u.y < 0.) continue; vec2 U = u / b.xy; d = max(d, (kBrzeg(atan(U.y, U.x), a.w) - length(U)) * b.y); }
    float s = smoothstep(0.01, 0.07, d); if (s <= 0.) return c;
    vec3 p = r * z, V = normalize(p); vec2 f = kFala(w, 1. - smoothstep(6., 40., z), uTime) * smoothstep(0., 0.10, d) / (1. + z * 0.03); vec3 N = normalize(vec3(-f.x, 1., -f.y)), R = reflect(V, N); R.y = abs(R.y);
    float F = 0.10 + 0.90 * pow(1. - clamp(-dot(V, N), 0., 1.), 3.5), t = 0.12, last = 0.; vec3 hit = vec3(-1.);
    for (int k = 0; k < 34; k++) {
      float q, h; vec2 uv = onScreen(p + R * t, q); if (uv.x < 0. || uv.y < 0. || uv.x > 1. || uv.y > 1. || q < 0.1) break; vec3 v = ray(uv); float e = far(uv, v, h);
      if (uEye + v.y * e > 0.03 && e < 1e5 && q > e && q - e < 0.35 + t * 0.15) {
        float a = last, b = t; for (int j = 0; j < 5; j++) { float m = (a + b) * 0.5, q2, h2; vec2 u2 = onScreen(p + R * m, q2); if (q2 > far(u2, ray(u2), h2)) { b = m; uv = u2; } else a = m; }
        hit = textureLod(tMap, uv, 0.).rgb; s *= smoothstep(0., 0.06, min(min(uv.x, uv.y), min(1. - uv.x, 1. - uv.y))); break; }
      last = t; t = t * 1.2 + 0.05; }
    return hit.x < 0. ? c : mix(c, hit, min(1., F * 1.25) * s * smoothstep(70., 50., z)); }
  // Klisza: chłodne cienie, ciepłe światła, miękki dół krzywej, czerwonawa poświata jasnych krawędzi i ziarno.
  vec3 film(vec3 c){
    c += vec3(0.10, 0.028, 0.) * sqrt(max(texture2D(tBloom, vUv).rgb, 0.)) * (1. - c) * 1.6; float l = dot(c, vec3(0.3, 0.59, 0.11)); vec3 t = c + (c - (c.gbr + c.brg) * 0.5) * 0.1;
    t = mix(t * vec3(0.93, 1., 1.07) + vec3(0.012, 0.016, 0.026), t * vec3(1.05, 1., 0.92), smoothstep(0.08, 0.75, l)); t = clamp(t, 0., 1.); t = mix(t, t * t * (3. - 2. * t), 0.38);
    return t + (fract(sin(dot(floor(gl_FragCoord.xy / 1.3) + uT, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) * 0.035 * (1. - l * 0.6); }`;
