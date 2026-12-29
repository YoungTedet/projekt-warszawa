// Szkło paneli interfejsu (Liquid Glass): załamanie na brzegu, rozszczepienie barw, odblask i stapianie się sąsiednich kropli.
// Wzór na podstawie liquid-glass-studio (Copyright (c) 2024 Charles Yin, licencja MIT), opis: docs/szklo.md.
export const ILE = 8; // najwięcej paneli w jednej grupie
// uKadr: rozmiar płótna w pikselach i ile pikseli ma piksel CSS. uR: środek i połowa boków panelu, uQ: promień rogu i widoczność (piksele płótna, y w dół).
export const SZKLO_VERT = 'uniform vec4 uPole; void main(){ vec2 k = position.xy * 0.5 + 0.5; gl_Position = vec4(mix(uPole.xy, uPole.zw, k), 0., 1.); }';
export const SZKLO_FRAG = `precision highp float; uniform sampler2D tA, tB, tC; uniform vec3 uKadr; uniform vec4 uR[${ILE}]; uniform vec2 uQ[${ILE}]; uniform int uN;
  vec2 uv(vec2 p){ return vec2(p.x, uKadr.y - p.y) / uKadr.xy; }
  vec3 mgla(vec2 p, float s){ vec3 c = textureLod(tB, uv(p), 0.).rgb * 2.; for (int i = 0; i < 8; i++) { float a = float(i) * 2.399; c += textureLod(tB, uv(p + vec2(cos(a), sin(a)) * s * sqrt((float(i) + 0.5) / 8.)), 0.).rgb; } return c / 10.; }
  float bok(vec2 p, int i){ vec2 h = uR[i].zw; float k = min(uQ[i].x, min(h.x, h.y)); vec2 d = abs(p - uR[i].xy) - h + k; return min(max(d.x, d.y), 0.) + length(max(d, 0.)) - k; }
  float ksztalt(vec2 p){ float d = 1e4, k = 16. * uKadr.z; for (int i = 0; i < ${ILE}; i++) { if (i >= uN) break; float b = bok(p, i), h = clamp(0.5 + 0.5 * (b - d) / k, 0., 1.); d = mix(b, d, h) - k * h * (1. - h); } return d; }
  void main(){
    vec2 p = vec2(gl_FragCoord.x, uKadr.y - gl_FragCoord.y); float U = uKadr.z, d = ksztalt(p), jest = 0., suma = 0.;
    for (int i = 0; i < ${ILE}; i++) { if (i >= uN) break; float w = exp(-max(bok(p, i), 0.) / (6. * U)); jest += w * uQ[i].y; suma += w; } jest /= max(suma, 1e-4); // panel, który gaśnie, gaśnie razem ze swoim szkłem
    float cien = 0.3 * exp(-max(ksztalt(p - vec2(0., 7. * U)), 0.) / (12. * U)) * smoothstep(34. * U, 20. * U, d), A = clamp(0.5 - d, 0., 1.); vec3 t = vec3(0.);
    if (A > 0.) {
      vec2 e = vec2(1., 0.), N = normalize(vec2(ksztalt(p + e.xy) - ksztalt(p - e.xy), ksztalt(p + e.yx) - ksztalt(p - e.yx)) + 1e-5); const vec3 J = vec3(0.3, 0.59, 0.11);
      float w = max(-d, 0.), x = clamp(1. - w / (19. * U), 0., 1.), srodek = smoothstep(1., 0.25, x); vec3 g = mgla(p, 5. * U);
      if (x > 0.) { float a = asin(x * x), b = asin(x * x / 1.45); vec2 s = -N * tan(a - b) * 34. * U; vec3 r = vec3(textureLod(tA, uv(p + s * 0.9), 0.).r, textureLod(tA, uv(p + s), 0.).g, textureLod(tA, uv(p + s * 1.1), 0.).b); g = mix(g, r, smoothstep(0., 0.45, x)); }
      vec3 sr = textureLod(tC, uv(p), 0.).rgb; t = mix(g, mix(sr, g, 0.62) * min(1., 0.33 / max(dot(sr, J), 0.01)), 0.35 + 0.65 * srodek); // jasne tło ciemnieje, żeby biały napis był czytelny
      t *= mix(1., min(1., 0.42 / max(dot(t, J), 0.01)), srodek); t += 0.045;
      float linia = 1. - smoothstep(0.6 * U, 2. * U + 0.6, w), kier = pow(abs(dot(N, normalize(vec2(-0.55, -0.83)))), 2.5); t += pow(x, 5.) * 0.12 + linia * (0.05 + 0.6 * kier) + pow(x, 2.5) * kier * 0.13;
    }
    gl_FragColor = vec4(min(t, 1.) * A, A + (1. - A) * cien) * jest;
  }`;
