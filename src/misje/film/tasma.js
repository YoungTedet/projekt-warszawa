// Obraz z kamery „Sonia VX-1000”, odpowiednika kamery, którą od lat 90. kręci się filmy na desce: format 4:3, rybie oko z ciemnymi rogami, półobrazy z przeplotem, rozmyty kolor i mocne barwy taśmy DV (życzenie Tadeusza z 28.12.2026).
// Bierze wycinek narysowanej klatki gry i przerabia go w małym, osobnym WebGL. To samo płótno widać w wizjerze i ono trafia do nagrania, więc film wygląda dokładnie tak, jak to, co widział gracz.
export const W = 768, H = 576, FPS = 30;
const VS = 'attribute vec2 a; varying vec2 u; void main() { u = a; gl_Position = vec4(a, 0., 1.); }';
const FS = `precision highp float; varying vec2 u; uniform sampler2D teraz, przed; uniform float K, czas, noc; const vec2 PX = vec2(1. / ${W}., 1. / ${H}.);
float los(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
float luma(vec3 c) { return dot(c, vec3(.299, .587, .114)); }
void main() {
  // Rybie oko: środek powiększony, brzegi ściśnięte. Ten sam wzór co soczewka() w ocena.js.
  float r2 = (u.x * u.x * 16. + u.y * u.y * 9.) / 25.; vec2 s = u * (1. + K * r2) / (1. + K) * .5 + .5; float linia = mod(floor(gl_FragCoord.y), 2.);
  // Dwa półobrazy: co druga linia jest z poprzedniej klatki, więc szybki ruch ma „grzebień”.
  vec3 a = texture2D(teraz, s).rgb, b = texture2D(przed, s).rgb, c = mix(a, b, linia * .75); float y = luma(c);
  // Taśma zapisuje kolor cztery razy rzadziej niż jasność.
  vec3 k = vec3(0.); for (int i = -2; i <= 2; i++) k += texture2D(teraz, s + vec2(float(i) * 2.4 * PX.x, 0.)).rgb; k /= 5.;
  // Wyostrzanie w kamerze: jasna i ciemna obwódka przy krawędziach.
  float o = luma(texture2D(teraz, s + vec2(1.6 * PX.x, 0.)).rgb) + luma(texture2D(teraz, s - vec2(1.6 * PX.x, 0.)).rgb) + luma(texture2D(teraz, s + vec2(0., 1.6 * PX.y)).rgb) + luma(texture2D(teraz, s - vec2(0., 1.6 * PX.y)).rgb); float yy = y + (y - o * .25) * .55;
  vec3 q = vec3(yy) + (k - luma(k)) * (1.32 - .5 * noc); q = mix(q, q * q * (3. - 2. * q), .55 - .25 * noc); q = q * vec3(1.05, 1.0, .95) + vec3(.012, .016, .034); q = mix(q, vec3(1.0, .985, .95), smoothstep(.86, 1.05, luma(q)) * .7); // kontrast, ciepłe światła, chłodne cienie, łatwo przepalone niebo
  q += (los(floor(gl_FragCoord.xy) + fract(czas) * 91.7) - .5) * (.022 + .075 * noc * (1. - yy)); q *= .985 + .015 * linia;
  float w = K / .6; q *= mix(1., 1. - smoothstep(.70, .93, r2 + .012 * sin(atan(u.y, u.x) * 3.)), w); // brzeg nakręcanego obiektywu wchodzi w kadr
  gl_FragColor = vec4(q, 1.);
}`;
export class Tasma {
  constructor() {
    this.wej = Object.assign(document.createElement('canvas'), { width: W, height: H }); this.c = this.wej.getContext('2d', { alpha: false }); this.plotno = Object.assign(document.createElement('canvas'), { width: W, height: H }); this.g = this.plotno.getContext('webgl', { alpha: false, antialias: false, depth: false, preserveDrawingBuffer: true });
    this.plotno.addEventListener('webglcontextlost', (e) => { e.preventDefault(); this.brak = true; }); this.plotno.addEventListener('webglcontextrestored', () => { this.brak = false; this.buduj(); }); this.buduj();
  }
  // Od nowa także wtedy, gdy przeglądarka odbierze karcie obraz i odda go później.
  buduj() {
    const g = this.g, p = g.createProgram(); for (const [t, z] of [[g.VERTEX_SHADER, VS], [g.FRAGMENT_SHADER, FS]]) { const s = g.createShader(t); g.shaderSource(s, z); g.compileShader(s); if (!g.getShaderParameter(s, g.COMPILE_STATUS)) throw new Error(`Taśma: ${g.getShaderInfoLog(s)}`); g.attachShader(p, s); } g.linkProgram(p); g.useProgram(p);
    g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW); const a = g.getAttribLocation(p, 'a'); g.enableVertexAttribArray(a); g.vertexAttribPointer(a, 2, g.FLOAT, false, 0, 0); this.u = Object.fromEntries(['teraz', 'przed', 'K', 'czas', 'noc'].map((n) => [n, g.getUniformLocation(p, n)]));
    this.tex = [0, 1].map(() => { const t = g.createTexture(); g.bindTexture(g.TEXTURE_2D, t); for (const [n, v] of [[g.TEXTURE_MIN_FILTER, g.LINEAR], [g.TEXTURE_MAG_FILTER, g.LINEAR], [g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE], [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE]]) g.texParameteri(g.TEXTURE_2D, n, v); g.texImage2D(g.TEXTURE_2D, 0, g.RGB, W, H, 0, g.RGB, g.UNSIGNED_BYTE, null); return t; }); g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL, true); this.zeruj();
  }
  zeruj() { this.czeka = 0; this.n = 0; this.t = 0; }
  // Tuż po narysowaniu klatki gry. k: wycinek okna w ułamkach, K: siła rybiego oka, noc 0–1: ziarno. Zwraca true, gdy powstała nowa klatka taśmy.
  klatka(plotno, k, K, noc, dt) {
    if (this.brak || (this.czeka -= dt) > 0) return false; this.czeka = Math.max(0, this.czeka + 1 / FPS); this.t += 1 / FPS; const g = this.g, a = plotno.width, b = plotno.height; this.c.drawImage(plotno, k.x * a, k.y * b, k.w * a, k.h * b, 0, 0, W, H); const i = this.n++ % 2;
    g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_2D, this.tex[i]); g.texImage2D(g.TEXTURE_2D, 0, g.RGB, g.RGB, g.UNSIGNED_BYTE, this.wej); g.uniform1i(this.u.teraz, 0); g.activeTexture(g.TEXTURE1); g.bindTexture(g.TEXTURE_2D, this.tex[this.n > 1 ? 1 - i : i]); g.uniform1i(this.u.przed, 1); g.uniform1f(this.u.K, K); g.uniform1f(this.u.czas, this.t); g.uniform1f(this.u.noc, noc); g.drawArrays(g.TRIANGLES, 0, 3); return true;
  }
}
