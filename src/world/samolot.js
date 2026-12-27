import * as THREE from 'three';
import { worldUniforms } from './shared.js';

// Samolot pasażerski wysoko nad miastem i smuga kondensacyjna, która rośnie za nim, rozszerza się i powoli niknie. W nocy widać tylko światła pozycyjne.
// Liczymy w prawdziwej skali (5 km nad ziemią), a wierzchołki przyciągamy do kuli o promieniu R wokół kamery, bo kamera widzi najwyżej 6 km. Dzięki temu dachy zasłaniają niebo jak zwykle.
const H = 5200, V = 235, R = 5400, DL = 26000, rnd = Math.random, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const KROKI = 150; // odcinki smugi, gęściej przy samolocie
const NIEBO = `uniform vec3 uA, uDir; uniform float uS, uKoniec; varying vec2 vP; varying float vWiek, vCienka;
  vec4 naNiebo(vec3 p) { vec3 r = p - cameraPosition; return projectionMatrix * viewMatrix * vec4(cameraPosition + r * (${R.toFixed(1)} / length(r)), 1.); }`;

export class Samolot {
  constructor(scene) {
    const u = (this.u = { uA: { value: new THREE.Vector3() }, uDir: { value: new THREE.Vector3(1, 0, 0) }, uS: { value: 0 }, uKoniec: { value: 0 }, uBarwa: { value: new THREE.Color('#fff') }, uSila: { value: 0 }, uNight: worldUniforms.uNight, uTime: worldUniforms.uTime, uZiarno: { value: 0 } });
    const smuga = new THREE.BufferGeometry(), a = [], ix = []; for (let i = 0; i <= KROKI; i++) { const k = (i / KROKI) ** 1.7; a.push(k, -1, 0, k, 1, 0); if (i < KROKI) ix.push(2 * i, 2 * i + 1, 2 * i + 2, 2 * i + 1, 2 * i + 3, 2 * i + 2); } smuga.setAttribute('position', new THREE.Float32BufferAttribute(a, 3)); smuga.setIndex(ix);
    const opt = { uniforms: u, transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false };
    this.smuga = new THREE.Mesh(smuga, new THREE.ShaderMaterial({ ...opt, vertexShader: `${NIEBO}
      void main() { float s = max(uS - 70. - position.x * ${DL.toFixed(1)}, 0.), w = (uS - s) / ${V.toFixed(1)}; vec3 p = uA + uDir * s; vec3 side = normalize(cross(uDir, p - cameraPosition));
        float szer = 13. + 2.6 * pow(w, 0.86), nic = length(p - cameraPosition) * 0.0013; vCienka = min(1., szer / nic); szer = max(szer, nic); /* nie węziej niż ok. 1,5 piksela, bo cienka wstęga rozpada się na kropki */ p += side * position.y * szer; p.y -= 0.25 * w; vP = vec2(s, position.y); vWiek = w; gl_Position = naNiebo(p); }`,
      fragmentShader: `uniform vec3 uBarwa; uniform float uSila, uKoniec, uZiarno; varying vec2 vP; varying float vWiek, vCienka;
      float h(vec2 p) { p = fract(p * vec2(.1031, .1030) + uZiarno); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
      float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
      void main() { if (vP.x <= 0.5) discard; float y = vP.y, q = clamp(vWiek / 45., 0., 1.);
        float fala = (n(vec2(vP.x / 420., 3.)) - .5) * .7 * q, a2 = abs(y - fala), dwie = smoothstep(.34, .0, abs(a2 - .36)), jedna = pow(max(0., 1. - a2 * a2), 1.6), k = mix(dwie, jedna, max(smoothstep(1.5, 7., vWiek), 1. - smoothstep(.6, 1., vCienka))); // tuż za silnikami dwa pasma, które po kilku sekundach łączą się w jedno
        float strzep = mix(1., .25 + 1.25 * n(vec2(vP.x / 150., y * 1.6 + vP.x / 900.)) * (.55 + .9 * n(vec2(vP.x / 47., y * 3.))), q); float a = k * strzep * smoothstep(.0, .5, vWiek) * exp(-vWiek / 62.) * uSila * smoothstep(0., 900., vP.x) * mix(vCienka, 1., .35);
        gl_FragColor = vec4(uBarwa, clamp(a, 0., .92));
        #include <colorspace_fragment>
      }` }));
    // Sylwetka z dołu: kadłub, skośne skrzydła, stateczniki. Trzecia liczba: 1 na końcach skrzydeł (światła).
    const K = [], T = (...p) => K.push(...p); const B = (x0, x1, w) => { T(x0, -w, 0, x1, -w, 0, x1, w, 0, x0, -w, 0, x1, w, 0, x0, w, 0); }; B(-24, 24, 2.6); T(24, -2.6, 0, 31, 0, 0, 24, 2.6, 0, -24, -2.6, 0, -24, 2.6, 0, -33, 0, 0);
    for (const s of [-1, 1]) { T(9, 2 * s, 0, -4, 2 * s, 0, -10, 29 * s, 1, 9, 2 * s, 0, -10, 29 * s, 1, -7, 29 * s, 1); T(-24, 1.5 * s, 0, -31, 1.5 * s, 0, -34, 11 * s, 0, -24, 1.5 * s, 0, -34, 11 * s, 0, -31.5, 11 * s, 0); T(6, 9 * s, 0, -1, 9 * s, 0, 6, 12 * s, 0, 6, 12 * s, 0, -1, 9 * s, 0, -1, 12 * s, 0); }
    const kadlub = new THREE.BufferGeometry(); kadlub.setAttribute('position', new THREE.Float32BufferAttribute(K, 3));
    this.kadlub = new THREE.Mesh(kadlub, new THREE.ShaderMaterial({ ...opt, vertexShader: `${NIEBO}
      void main() { vec3 side = normalize(cross(uDir, vec3(0, 1, 0))), p = uA + uDir * (uS + position.x * 2.2) + side * position.y * 2.2; vP = position.xy; vWiek = position.z; gl_Position = naNiebo(p); }`,
      fragmentShader: `uniform vec3 uBarwa; uniform float uNight, uTime, uKoniec; varying vec2 vP; varying float vWiek;
      void main() { float blysk = step(fract(uTime * .85), .07) + step(fract(uTime * .85 + .14), .05); vec3 dzien = mix(vec3(.62, .66, .72), uBarwa, .55), noc = vec3(.10, .10, .11) + vec3(.95, .93, .9) * blysk + (vWiek > .55 ? (vP.y > 0. ? vec3(.1, .9, .3) : vec3(1., .12, .1)) : vec3(0.)); gl_FragColor = vec4(mix(dzien, noc, step(.5, uNight)), uKoniec * .95);
        #include <colorspace_fragment>
      }` }));
    for (const m of [this.smuga, this.kadlub]) { m.frustumCulled = false; m.renderOrder = -150; m.castShadow = m.receiveShadow = false; scene.add(m); } // zaraz po niebie, przed resztą miasta
    this.leci = false; this.czekaj = 35 + rnd() * 30; this.glos = 0; this.x = this.z = 0;
  }
  // Tor przechodzi przed kamerą: najwyższy punkt leży mniej więcej tam, gdzie gracz teraz patrzy.
  start(C, yaw) {
    const el = 0.42 + rnd() * 0.5, D = H / Math.tan(el), az = yaw + (rnd() - 0.5) * 0.8, sx = -Math.sin(az), sz = -Math.cos(az), s = rnd() < 0.5 ? 1 : -1, sk = (rnd() - 0.5) * 0.7, dx = -sz * s, dz = sx * s, c = Math.cos(sk), q = Math.sin(sk);
    const u = this.u; u.uDir.value.set(dx * c - dz * q, 0, dx * q + dz * c); this.pol = D * 1.15 + 5200; u.uA.value.set(C.x + sx * D, H, C.z + sz * D).addScaledVector(u.uDir.value, -this.pol); u.uS.value = 0; u.uZiarno.value = rnd() * 7; this.t = 0; this.leci = true;
  }
  update(dt, camera, barwa, yaw, y) {
    const u = this.u; if (!this.leci) { this.smuga.visible = this.kadlub.visible = false; this.glos = 0; if (y > -1 && (this.czekaj -= dt) < 0) { this.czekaj = 130 + rnd() * 170; this.start(camera.position, yaw); } return; }
    this.t += dt; const S = (u.uS.value = V * this.t), koniec = 2 * this.pol, po = (S - koniec) / V; // po przelocie smuga jeszcze przez minutę się rozwiewa
    u.uBarwa.value.set(barwa).lerp(BIEL, 0.45); u.uSila.value = 0.95 * (1 - clamp(po / 55)) * (u.uNight.value > 0.5 ? 0.05 : 1); u.uKoniec.value = clamp(this.t / 4) * clamp(1 - po / 3); this.smuga.visible = u.uSila.value > 0.01; this.kadlub.visible = u.uKoniec.value > 0;
    const zw = (S - this.pol) / V - 9; this.glos = Math.exp(-((zw / 26) ** 2)); const p = u.uA.value, d = u.uDir.value, q = Math.max(0, S - 9 * V); this.x = p.x + d.x * q; this.z = p.z + d.z * q; // dźwięk idzie za samolotem, bo biegnie do ziemi kilkanaście sekund
    if (po > 55) this.leci = false;
  }
}
const BIEL = new THREE.Color('#fff');
