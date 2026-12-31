// Teren w obrazie: symulacja jest płaska (y = wysokość nad gruntem), a wysokość gruntu dodaje karta, w jednym miejscu dla wszystkich shaderów.
// Opis: docs/zamek/plan.md. W okolicach Zamku podnosi wszystko, w centrum tylko plac z obeliskiem, staw na placu Grzybowskim i niższą część placu Centralnego (T.miejscowy, geo/wzgorze.js): poza ich siatkami wysokość to zero.
import * as THREE from 'three';
const JEDN = 31, BLOK = 23; // jednostka tekstury i wiązanie bloku uniformów, których three.js nie zajmuje
const GLSL = `
uniform highp sampler2D kwTeren; layout(std140) uniform KwTeren { vec4 kwT; vec4 kwT0; }; in float aBaza; out float kwLift;
float kwWys(vec2 p) { vec2 q = clamp((p - kwT0.xy) / kwT0.z, vec2(0.), vec2(textureSize(kwTeren, 0)) - 1.001), f = fract(q); ivec2 i = ivec2(q); float a = texelFetch(kwTeren, i, 0).r, c = texelFetch(kwTeren, i + 1, 0).r, b;
  if (f.x > f.y) { b = texelFetch(kwTeren, i + ivec2(1, 0), 0).r; return a + (b - a) * f.x + (c - b) * f.y; } b = texelFetch(kwTeren, i + ivec2(0, 1), 0).r; return a + (c - b) * f.x + (b - a) * f.y; }
void main() { kwPrzed(); bool rown = projectionMatrix[2][3] == 0.; vec4 g = gl_Position;
  // Punkt w osiach kamery odczytany z gl_Position, a potem punkt świata.
  vec3 v = rown ? vec3((g.xy - projectionMatrix[3].xy) / vec2(projectionMatrix[0][0], projectionMatrix[1][1]), (g.z - projectionMatrix[3].z) / projectionMatrix[2][2]) : vec3((g.xy + projectionMatrix[2].xy * g.w) / vec2(projectionMatrix[0][0], projectionMatrix[1][1]), -g.w);
  vec3 w = (v - viewMatrix[3].xyz) * mat3(viewMatrix); float h = aBaza > 0. ? aBaza : kwWys(w.xz); kwLift = h - kwT.y;
  if (abs(g.x) < 1e9) gl_Position += projectionMatrix * vec4(viewMatrix[1].xyz * (h - (rown ? kwT.y : kwT.x)), 0.); }
`;
// Miejscowe łaty leżą w teksturze jedna pod drugą. Na każdą dwie liczby po cztery: narożnik, krok, pierwszy wiersz oraz rozmiar i przeciwległy narożnik.
const miejscowy = (n) => { const o = GLSL.replace('in float aBaza; ', '').replace('aBaza > 0. ? aBaza : kwWys(w.xz)', 'kwWys(w.xz)').replace('vec4 kwT0; }', `vec4 kwT0; vec4 kwL[${2 * n}]; }`)
  .replace('{ vec2 q = clamp((p - kwT0.xy) / kwT0.z, vec2(0.), vec2(textureSize(kwTeren, 0)) - 1.001), f = fract(q); ivec2 i = ivec2(q); float a',
    `{ vec4 t, r; ${Array.from({ length: n }, (_, i) => `if (all(greaterThan(p, kwL[${2 * i}].xy)) && all(lessThan(p, kwL[${2 * i + 1}].zw))) { t = kwL[${2 * i}]; r = kwL[${2 * i + 1}]; } else `).join('')}return 0.; vec2 q = clamp((p - t.xy) / t.z, vec2(0.), r.xy - 1.001), f = fract(q); ivec2 i = ivec2(q) + ivec2(0, int(t.w)); float a`);
  if (!o.includes('vec4 t, r;') || !o.includes('kwL[0];')) throw new Error('teren-gl.js: zmienił się wzór funkcji kwWys'); return o; };
// Powtarzany model (drzewo, ławka, auto) podnosi się w całości według swojego środka, inaczej uskok przy ścianie rozrywałby korony drzew.
const sztywno = (t) => t.replace('kwWys(w.xz)', 'kwWys((modelMatrix * instanceMatrix * vec4(0., 0., 0., 1.)).xz)');
export class TerenGL {
  constructor(renderer, T, stale) {
    this.T = T; this.stale = stale; const doklejka = T.miejscowy ? miejscowy(T.laty.length) : GLSL, SZTYWNO = sztywno(doklejka), gl = (this.gl = renderer.getContext()), src = gl.shaderSource.bind(gl), use = gl.useProgram.bind(gl), znane = new WeakSet();
    if (gl.getParameter(gl.MAX_COMBINED_TEXTURE_IMAGE_UNITS) <= JEDN) throw new Error('Za mało jednostek tekstur na teren');
    const tex = (this.tex = gl.createTexture()), akt = gl.getParameter(gl.ACTIVE_TEXTURE); gl.activeTexture(gl.TEXTURE0 + JEDN); gl.bindTexture(gl.TEXTURE_2D, tex); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
    const L = T.laty ?? [T], W = Math.max(...L.map((q) => q.nx)), H = L.reduce((n, q) => n + q.nz, 0), opis = []; let h = T.h;
    if (T.miejscowy) { h = new Float32Array(W * H); let od = 0; for (const q of L) { for (let j = 0; j < q.nz; j++) h.set(q.h.subarray(j * q.nx, (j + 1) * q.nx), (od + j) * W); opis.push(q.x0, q.z0, q.krok, od, q.nx, q.nz, q.x1, q.z1); od += q.nz; } }
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.R32F, W, H, 0, gl.RED, gl.FLOAT, h); for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.NEAREST); for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE); gl.activeTexture(akt);
    this.dane = new Float32Array([stale, stale, 0, 0, T.x0, T.z0, T.krok, 0, ...opis]); this.buf = gl.createBuffer(); gl.bindBuffer(gl.UNIFORM_BUFFER, this.buf); gl.bufferData(gl.UNIFORM_BUFFER, this.dane, gl.DYNAMIC_DRAW); gl.bindBufferBase(gl.UNIFORM_BUFFER, BLOK, this.buf);
    gl.shaderSource = (sh, t) => {
      const main = /void\s+main\s*\(\s*(void)?\s*\)/; let i;
      if (t.includes('gl_FragColor') || t.includes('pc_fragColor')) { if (t.includes('kwMatA * vec4(kwP')) t = t.replace('kwMatA * vec4(kwP', 'kwMatA * vec4(kwP + vec3(0., kwLift, 0.)').replace('kwMatB * vec4(kwP', 'kwMatB * vec4(kwP + vec3(0., kwLift, 0.)').replace(main, 'in float kwLift;\nvoid main()'); }
      else if (t.includes('gl_Position') && (i = t.search(main)) >= 0 && t.indexOf('projectionMatrix', i) > 0 && !/mat3\s*\(\s*viewMatrix\s*\)\s*\*\s*position/.test(t) && !t.includes('naNiebo')) t = t.replace(main, 'void kwPrzed()') + (T.miejscowy && t.includes('#define USE_INSTANCING\n') && t.includes('uniform mat4 modelMatrix') ? SZTYWNO : doklejka);
      return src(sh, t);
    };
    // Tekstura i blok podpinają się przy pierwszym użyciu programu, gdy jest już połączony.
    gl.useProgram = (p) => { use(p); if (!p || znane.has(p)) return; znane.add(p); const l = gl.getUniformLocation(p, 'kwTeren'); if (l) gl.uniform1i(l, JEDN); const b = gl.getUniformBlockIndex(p, 'KwTeren'); if (b !== gl.INVALID_INDEX) gl.uniformBlockBinding(p, b, BLOK); };
    // Kula obiektu nie zna wysokości gruntu, więc przy odrzucaniu poza kadrem powiększa się o zakres terenu.
    const kula = new THREE.Sphere(), stara = THREE.Frustum.prototype.intersectsSphere, self = this;
    THREE.Frustum.prototype.intersectsSphere = function (s) { kula.center.copy(s.center); kula.center.y += T.y(s.center.x, s.center.z) - self.dane[0]; kula.radius = s.radius + (T.miejscowy ? 1.5 : Math.min(33, 3 + s.radius * 0.6)); return stara.call(this, kula); };
  }
  // Raz na klatkę, przed rysowaniem: poziom odniesienia = grunt pod kamerą. W locie zmienia się wolniej, żeby obraz nie falował nad zboczem. `poziom` ustawia mapa w telefonie, bo jej pinezki muszą trafiać w obraz.
  klatka(cam, dt = 0.016) { const y = this.T.y(cam.x, cam.z), h = cam.y; this.dane[0] = this.poziom ?? (h < 3 ? y : this.dane[0] + (y - this.dane[0]) * Math.min(1, dt * 30 / Math.max(3, h))); const gl = this.gl, akt = gl.getParameter(gl.ACTIVE_TEXTURE); gl.activeTexture(gl.TEXTURE0 + JEDN); gl.bindTexture(gl.TEXTURE_2D, this.tex); gl.activeTexture(akt); /* renderer.resetState() przy wczytywaniu odpina wszystko */ gl.bindBuffer(gl.UNIFORM_BUFFER, this.buf); gl.bindBufferBase(gl.UNIFORM_BUFFER, BLOK, this.buf); gl.bufferSubData(gl.UNIFORM_BUFFER, 0, this.dane, 0, 4); }
}
