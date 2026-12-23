// Wspólny szum GLSL dla nawierzchni, elewacji, nieba i drzew.
export const NOISE = `
float nHash(vec2 p){ vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float nVal(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(nHash(i), nHash(i + vec2(1, 0)), f.x), mix(nHash(i + vec2(0, 1)), nHash(i + vec2(1, 1)), f.x), f.y); }
float nFbm(vec2 p){ float a = 0., w = 0.5; for (int i = 0; i < 4; i++) { a += w * nVal(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p; w *= 0.5; } return a / 0.9375; }
float nVal3(vec3 p){ float z = floor(p.z), f = fract(p.z); f = f * f * (3. - 2. * f); return mix(nVal(p.xy + z * 17.3), nVal(p.xy + (z + 1.) * 17.3), f); }
`;
