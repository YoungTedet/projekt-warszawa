// Faza po trzecim buchu: falujący, podwójny obraz z rozjechanymi kolorami, w którym domy się uginają. Bierze gotową klatkę gry i przerabia ją w osobnym WebGL, tak jak taśma w misji z filmem, więc nie dotyka rysowania miasta.
// Bez migotania: wszystko faluje wolniej niż raz na sekundę, a środek obrazu z drogą zostaje czytelny.
const VS = 'attribute vec2 a; varying vec2 u; void main() { u = a * .5 + .5; gl_Position = vec4(a, 0., 1.); }';
const FS = `precision highp float; varying vec2 u; uniform sampler2D teraz; uniform float t, sila;
vec3 tecza(float h) { return .5 + .5 * cos(6.2832 * (h + vec3(0., .33, .67))); }
void main() {
  vec2 c = u - vec2(.5, .42); float r = length(c), brzeg = smoothstep(.08, .6, r), s = sila * brzeg, gora = smoothstep(.45, 1., u.y);
  // Im wyżej w kadrze, tym mocniej się ugina: ulica stoi, a domy i Pałac tańczą.
  vec2 p = u + sila * vec2(gora * gora * .11 * sin(t * 1.3 + u.y * 5.) + s * .012 * sin(u.y * 21. + t * 2.1), s * .012 * sin(u.x * 17. + t * 1.7));
  p = .5 + (p - .5) * (1. - .05 * sila * (1. + sin(t * 1.1)));
  vec2 d = sila * vec2(.020 + .010 * sin(t * .9), .005 * sin(t * 1.6)) * (.25 + brzeg), k = c * s * .035;
  vec3 a = vec3(texture2D(teraz, p + k).r, texture2D(teraz, p).g, texture2D(teraz, p - k).b), b = vec3(texture2D(teraz, p + d + k).r, texture2D(teraz, p + d).g, texture2D(teraz, p + d - k).b), q = mix(a, b, .42 * sila * (.35 + brzeg));
  float y = dot(q, vec3(.299, .587, .114)); q = mix(vec3(y), q, 1. + .75 * sila); q = mix(q, q * (.55 + .9 * tecza(y * .8 + r * .9 - t * .12)), .5 * s); q += tecza(atan(c.y, c.x) / 6.2832 + t * .07) * .13 * s * smoothstep(.3, .75, r);
  gl_FragColor = vec4(q * (1. - .3 * sila * smoothstep(.45, .85, r)), 1.);
}`;
export class Faza {
  constructor(root) { this.root = root; this.sila = 0; this.t = 0; }
  buduj() {
    const c = (this.plotno = document.createElement('canvas')); c.className = 'misja wyscig-faza'; c.width = 1280; c.height = 720; this.root.prepend(c); const g = (this.g = c.getContext('webgl', { alpha: false, antialias: false, depth: false })); if (!g) { this.brak = true; return; } c.addEventListener('webglcontextlost', () => { this.brak = true; c.hidden = true; });
    const p = g.createProgram(); for (const [typ, z] of [[g.VERTEX_SHADER, VS], [g.FRAGMENT_SHADER, FS]]) { const s = g.createShader(typ); g.shaderSource(s, z); g.compileShader(s); if (!g.getShaderParameter(s, g.COMPILE_STATUS)) throw new Error(`Faza: ${g.getShaderInfoLog(s)}`); g.attachShader(p, s); } g.linkProgram(p); g.useProgram(p); g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW); const a = g.getAttribLocation(p, 'a'); g.enableVertexAttribArray(a); g.vertexAttribPointer(a, 2, g.FLOAT, false, 0, 0);
    this.u = Object.fromEntries(['t', 'sila'].map((n) => [n, g.getUniformLocation(p, n)])); g.bindTexture(g.TEXTURE_2D, g.createTexture()); for (const [n, v] of [[g.TEXTURE_MIN_FILTER, g.LINEAR], [g.TEXTURE_MAG_FILTER, g.LINEAR], [g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE], [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE]]) g.texParameteri(g.TEXTURE_2D, n, v); g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL, true); this.maly = document.createElement('canvas'); this.d = this.maly.getContext('2d', { alpha: false });
  }
  krok(dt, sila) { this.t += dt; this.sila = sila; if (sila > 0.01 && !this.plotno && !this.brak) this.buduj(); if (this.plotno && !this.brak) this.plotno.hidden = !(sila > 0.01); }
  po(ekran) { if (!(this.sila > 0.01) || this.brak || !this.plotno) return; const g = this.g, W = Math.min(1440, ekran.width), H = Math.round((W * ekran.height) / ekran.width); if (this.plotno.width !== W || this.plotno.height !== H) { this.plotno.width = this.maly.width = W; this.plotno.height = this.maly.height = H; g.viewport(0, 0, W, H); } if (this.maly.width !== W) { this.maly.width = W; this.maly.height = H; } this.d.drawImage(ekran, 0, 0, W, H); g.texImage2D(g.TEXTURE_2D, 0, g.RGB, g.RGB, g.UNSIGNED_BYTE, this.maly); g.uniform1f(this.u.t, this.t); g.uniform1f(this.u.sila, this.sila); g.drawArrays(g.TRIANGLES, 0, 3); }
  zamknij() { this.sila = 0; if (this.plotno) this.plotno.hidden = true; }
}
