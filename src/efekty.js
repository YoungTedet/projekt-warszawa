// Dwa dodatkowe efekty etapu końcowego (post.js), włączane w menu grafiki; bez nich działa zwykły, lżejszy shader.
// Mokre ulice: przebieg promienia po głębi obrazu jak w SSRNode.js z three.js (MIT). Klisza: w stylu FilmShader i TechnicolorShader z three.js (MIT).
// Trzeci sprawdzony efekt, odbite światło (SSGINode.js, MIT), zmieniał jasność obrazu o ok. 1%, więc nie wszedł.
export const LOOK_GLSL = `uniform float uWet, uFilm; uniform vec3 uAt; uniform sampler2D kwOpen; uniform vec4 kwBox;
  float h2(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); } float ns(vec2 p){ vec2 i = floor(p), f = fract(p); f *= f * (3. - 2. * f); return mix(mix(h2(i), h2(i + vec2(1., 0.)), f.x), mix(h2(i + vec2(0., 1.)), h2(i + 1.), f.x), f.y); }
  vec2 onScreen(vec3 q, out float z){ vec3 l = transpose(uCam) * q; z = -l.z; return l.xy / max(z, 1e-3) / uTan * 0.5 + 0.5; }
  // Mokra nawierzchnia: ciemniejsza, z kałużami w zagłębieniach. Pod dachem (wysokość z mapy światła) zostaje sucho, trawa się nie zmienia.
  vec3 wet(vec3 c){
    vec3 r = ray(vUv); float g, z = far(vUv, r, g); if (uEye <= 0. || uEye + r.y * z > 0.03 || z > 240. || c.g > max(c.r, c.b) * 1.12) return c;
    vec3 p = r * z, V = normalize(p); vec2 w = p.xz + uAt.xz, m = (w - kwBox.xy) * kwBox.zw; float dry = step(0., min(min(m.x, m.y), min(1. - m.x, 1. - m.y))) * smoothstep(2., 2.8, textureLod(kwOpen, m, 0.).w), k = (1. - dry) * (1. - smoothstep(150., 240., z)); if (k < 0.01) return c;
    float pud = smoothstep(0.46, 0.62, ns(w * 0.33) * 0.65 + ns(w * 1.1) * 0.35), rough = mix(0.035, 0.004, pud); vec3 n = normalize(vec3((ns(w * 9.) - 0.5) * rough * 2., 1., (ns(w * 9. + 31.) - 0.5) * rough * 2.)), R = reflect(V, n); R.y = abs(R.y);
    float F = 0.02 + 0.98 * pow(1. - max(0., dot(-V, n)), 5.), t = 0.25, last = 0.; vec3 hit = vec3(-1.); vec2 keep = vUv;
    for (int i = 0; i < 40; i++) {
      float q, h; vec2 uv = onScreen(p + R * t, q); if (uv.x < 0. || uv.y < 0. || uv.x > 1. || uv.y > 1. || q < 0.1) break; keep = uv; vec3 s = ray(uv); float d = far(uv, s, h);
      if (uEye + s.y * d > 0.05 && d < 1e5 && q > d && q - d < 0.5 + t * 0.17) {
        float a = last, b = t; for (int j = 0; j < 5; j++) { float e = (a + b) * 0.5, q2, h3; vec2 u2 = onScreen(p + R * e, q2); if (q2 > far(u2, ray(u2), h3)) { b = e; uv = u2; } else a = e; }
        hit = textureLod(tMap, uv, 0.).rgb; break; }
      last = t; t = t * 1.18 + 0.06; }
    if (hit.x < 0.) { vec2 e = clamp(onScreen(R * 1e4, t), vec2(0.01), vec2(0.99)); hit = textureLod(tMap, vec2(e.x, max(e.y, keep.y)), 0.).rgb; } // promień uciekł z kadru: niebo z jego kierunku
    hit *= hit; vec3 l = c * c * mix(0.62, 0.4, pud); return mix(c, sqrt(mix(l, hit, clamp(F * mix(0.75, 1.1, pud) + 0.05 * pud, 0., 1.))), k); }
  // Klisza: chłodne cienie, ciepłe światła, miękki dół krzywej, czerwonawa poświata jasnych krawędzi i ziarno.
  vec3 film(vec3 c){
    c += vec3(0.10, 0.028, 0.) * sqrt(max(texture2D(tBloom, vUv).rgb, 0.)) * (1. - c) * 1.6; float l = dot(c, vec3(0.3, 0.59, 0.11)); vec3 t = c + (c - (c.gbr + c.brg) * 0.5) * 0.1;
    t = mix(t * vec3(0.93, 1., 1.07) + vec3(0.012, 0.016, 0.026), t * vec3(1.05, 1., 0.92), smoothstep(0.08, 0.75, l)); t = clamp(t, 0., 1.); t = mix(t, t * t * (3. - 2. * t), 0.38);
    return t + (fract(sin(dot(floor(gl_FragCoord.xy / 1.3) + uT, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) * 0.035 * (1. - l * 0.6); }`;
