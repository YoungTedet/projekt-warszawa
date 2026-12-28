import * as THREE from 'three';
import { worldUniforms } from './shared.js';
import { KINDS } from './glass-kinds.js';
export { GLASS } from './glass-kinds.js';

// Wspólne szkło miasta (GLSL): odbicia, wnętrza za szybą i rodzaje szyb. Używają go facade.js i landmarks/decor/skorki.js.
// Odbicie: promień idzie po mapie wysokości z light.js (kwOpen.w), więc w szybach widać prawdziwy zarys sąsiednich budynków, a nad nimi
// to samo niebo i te same chmury co na kopule. Wnętrze: promień przecina prostopadłościan pokoju; geometrii nie przybywa.

const f3 = (v) => v.toFixed(4), list = (type, f) => `${type}[${KINDS.length}](${KINDS.map(f).join(', ')})`;

// Kolory i chmury kopuły nieba bierzemy wprost z jej uniformów (sky.js), więc zmiana pory dnia przechodzi do odbić sama.
const u = { tClouds: { value: null }, gsMid: { value: new THREE.Color('#8db8e0') }, gsGlow: { value: new THREE.Color('#fff') }, gsGlowDir: { value: new THREE.Vector3(0, 0, 1) }, gsGlowI: { value: 0 } };
let dome = null;
export function bindGlass(material) {
  material.onBeforeRender = (r, scene) => {
    if (!dome) { dome = scene.children.find((o) => o.material?.uniforms?.tClouds)?.material.uniforms ?? null; if (!dome) return; u.gsMid.value = dome.mid.value; u.gsGlow.value = dome.glow.value; u.gsGlowDir.value = dome.glowDir.value; }
    u.tClouds.value = dome.tClouds.value; u.gsGlowI.value = dome.glowI.value;
  };
  return material;
}
export const glassUniforms = (sh) => Object.assign(sh.uniforms, worldUniforms, u);

// Wstawiać po <lights_pars_begin>: korzysta z map i uniformów światła. Wymaga wcześniej NOISE i deklaracji uNight, uSkyTop, uSkyLow.
export const GLASS_GLSL = `
  uniform sampler2D tClouds; uniform vec3 gsMid, gsGlow, gsGlowDir; uniform float gsGlowI;
  const vec4 GK_A[${KINDS.length}] = ${list('vec4', (k) => `vec4(${k.tint.map(f3).join(', ')}, ${f3(k.r0)})`)};
  const vec2 GK_B[${KINDS.length}] = ${list('vec2', (k) => `vec2(${f3(k.wave)}, ${f3(k.room)})`)};
  float gBox(vec2 p, vec2 c, vec2 h, vec2 w){ vec2 d = (abs(p - c) - h) / w; return (1. - smoothstep(-0.5, 0.5, d.x)) * (1. - smoothstep(-0.5, 0.5, d.y)); }

  // ---------- odbicia ----------
  float gDark(){ return smoothstep(0.6, 1., uNight); } // 1 tylko nocą
  vec3 gSky(vec3 d){ // jak kopuła w sky.js, bez tarczy słońca
    float y = max(d.y, 0.), g = max(dot(normalize(d.xz + 1e-5), gsGlowDir.xz), 0.);
    vec3 c = mix(mix(mix(uSkyLow, gsGlow, gsGlowI * (0.25 * g + 0.75 * g * g * g * g)), gsMid, smoothstep(0., 0.22, y)), uSkyTop, smoothstep(0.10, 0.85, y));
    c = mix(c, gsGlow, gsGlowI * g * g * g * exp(-y * 5.5) * 0.8);
    vec4 k = textureLod(tClouds, vec2(atan(d.x, -d.z) / 6.28319 + 0.5, pow(asin(min(y, 1.)) / 1.5708, 0.62)), 0.);
    return mix(c, k.rgb * k.rgb, k.a) * 0.72; // kopuła omija krzywą tonalną, a szyba nie: mnożnik zrównuje ich jasność na ekranie
  }
  uniform float uGlass; // opcje graficzne: 0 odbicie samego nieba, 1 także pokoje, 2 pełne odbicia
  float gRoofAt(vec2 p){ return textureLod(kwOpen, (p - kwBox.xy) * kwBox.zw, 0.).w; }
  // Ściana trafiona przez odbity promień: barwa z wysokości bryły, światło słońca i nieba, okna.
  vec3 gFacade(vec2 q, vec2 dir, float slope, float y, float px){
    float dk = gDark(), e = mix(3., 5., dk), hin = gRoofAt(q + dir * 5.); vec2 g = vec2(gRoofAt(q + vec2(e, 0.)) - gRoofAt(q - vec2(e, 0.)), gRoofAt(q + vec2(0., e)) - gRoofAt(q - vec2(0., e)));
    vec2 n = dot(g, g) > 0.5 ? -normalize(g) : -dir, A = vec2(0.9455, 0.3256); float id = dk > 0. ? 0.37 : nHash(vec2(floor(hin * 1.7), 3.)); bool palace = distance(q, vec2(40., 10.)) < 75., tower = hin > 90. && !palace;
    vec3 alb = tower ? vec3(0.13, 0.17, 0.19) : palace ? vec3(0.42, 0.37, 0.29) : mix(vec3(0.44, 0.41, 0.36), vec3(0.32, 0.33, 0.33), id);
    bool side = abs(dot(n, A)) > 0.7; float u1 = side ? dot(q, vec2(-A.y, A.x)) : dot(q, A); vec2 k = vec2(u1 / 3.1, y / 3.5), f = fract(k), w = clamp(vec2(px / 3.1, px / 3.5), 0.03, 0.5); float fd = 1. - smoothstep(0.25, 0.6, w.y), fx = 1.;
    if (dk > 0.) { // mapa wysokości ma teksel 2,8 m: okna rozmywają się o tyle, o ile niepewne jest trafienie (skos do ściany), więc zamiast strzępów są ciągłe rzędy, a z daleka poświata
      float across = abs(dot(dir, A)), along = sqrt(max(1. - across * across, 0.)); if (!side) { float z = across; across = along; along = z; }
      w = clamp(vec2(px / max(across, 0.12) * 1.6 + 0.9 * along, px * 1.6 + 0.6 * abs(slope)) / vec2(3.1, 3.5), 0.09, 0.6); fd = 1. - smoothstep(0.16, 0.50, w.y); fx = 1. - smoothstep(0.14, 0.40, w.x); }
    float row = gBox(vec2(0.5, f.y), vec2(0.5, 0.52), vec2(0.5, 0.27), vec2(0.01, w.y)), win = mix(0.26, row * mix(0.5, gBox(vec2(f.x, 0.5), vec2(0.5), vec2(0.25, 0.5), vec2(w.x, 0.01)), fx), fd);
    vec3 E = kwSkyLight.rgb * (0.45 + 0.35 * smoothstep(0., 40., y));
    #if NUM_DIR_LIGHTS > 0
      E += directionalLights[0].color * max(dot(vec3(n.x, 0., n.y), kwSunDir.xyz), 0.) * mix(smoothstep(6., 45., y), 1., smoothstep(0.25, 0.75, kwSunDir.y));
    #endif
    vec3 c = alb * E * (1. - 0.62 * win) * 0.3183; float on = step(0.70, nHash(floor(k) + id * 40.));
    if (dk > 0. && fx < 1.) { float g = k.x / 3.2 + 9. * nHash(vec2(floor(k.y), id * 7.)), i = floor(g), h = fract(g); // rząd świateł bez pojedynczych okien: jaśniejsze i ciemniejsze odcinki przechodzą płynnie
      on = mix(smoothstep(0.42, 0.92, mix(nHash(vec2(i, floor(k.y)) + id * 40.), nHash(vec2(i + 1., floor(k.y)) + id * 40.), h * h * (3. - 2. * h))), on, fx); }
    on = mix(0.30, on, fd); float white = dk > 0. ? smoothstep(0.45, 0.85, nHash(vec2(floor(k.y), floor(u1 / 25.)))) * fd : step(0.5, id); // nocą barwa zależy od piętra, nie od wysokości dachu, bo ta zmienia się w obrębie budynku
    return c + uNight * uNight * win * on * mix(vec3(0.34, 0.20, 0.09), vec3(0.26, 0.25, 0.22), white) + kwLampCol.rgb * kwSunDir.w * 0.05 * exp(-y / 9.) * (1. - win);
  }
  vec3 gGround(vec2 q){
    vec2 uv = (q - kwBox.xy) * kwBox.zw; float n = nVal(q * 0.09), b = textureLod(kwBounce, uv, 0.).x; vec3 alb = mix(vec3(0.17, 0.17, 0.17), vec3(0.11, 0.15, 0.06), smoothstep(0.45, 0.7, n));
    vec3 c = alb * (kwSkyLight.rgb * 0.8 + kwGround.rgb * b * 4.) * 0.3183; if (kwSunDir.w > 0.01) { vec4 l = textureLod(kwLamp, uv, 0.); c += kwTon(l.w / max(l.x, 1e-4)) * min(l.x, 4.) * 0.06 * kwSunDir.w; } return c;
  }
  vec3 gBack(vec3 R, float k){ // niebo, a poza mapą zamglona zabudowa i ziemia
    return mix(mix(uSkyLow * 0.34, vec3(0.10, 0.11, 0.10) * dot(uSkyLow, vec3(0.6)), smoothstep(0.02, -0.25, k)), gSky(R), smoothstep(-0.04, 0.10, k));
  }
  // P punkt na szybie, R kierunek odbicia, pa kąt piksela, dist odległość od oka, need waga odbicia w obrazie (słabe odbicie nie dostaje zabudowy).
  vec3 gMirror(vec3 P, vec3 R, float pa, float dist, float need, out float open){
    float len = max(length(R.xz), 1e-3), k = R.y / len; vec2 d = R.xz / len; open = smoothstep(-0.02, 0.05, k);
    if (uGlass < 1.5) return gBack(R, k);
    float lim = mix(0.035, 0.10, smoothstep(50., 220., dist)), on = smoothstep(lim, lim * 1.8, need) * kwEdge((P.xz - kwBox.xy) * kwBox.zw);
    if (on <= 0.) return gBack(R, k);
    float t = 4., was = 1.5, e0 = -1., e1 = 1., tg = k < -1e-3 ? P.y / -k : 1e6; bool hit = false;
    for (int i = 0; i < 15; i++) { // krok rośnie z odległością: 4 m … 60 m, zasięg 350 m
      float y = P.y + k * t; if (y > 236. || was > tg) break;
      vec2 q = P.xz + d * t, uv = (q - kwBox.xy) * kwBox.zw; if (min(min(uv.x, uv.y), min(1. - uv.x, 1. - uv.y)) < 0.) break;
      e1 = gRoofAt(q) - max(y, 2.5); if (e1 > 0.) { hit = true; break; }
      e0 = e1; was = t; t = t * 1.2 + 5.;
    }
    vec3 s = vec3(0.); float a = 0.;
    if (hit) {
      for (int i = 0; i < 5; i++) { float m = 0.5 * (was + t), e = gRoofAt(P.xz + d * m) - max(P.y + k * m, 2.5); if (e > 0.) { t = m; e1 = e; } else { was = m; e0 = e; } } // stała liczba kroków: zmienna kosztowała kilka ms
      t = mix(t, mix(was, t, clamp(e0 / min(e0 - e1, -1e-3), 0., 1.)), gDark()); // nocą dokładniej, z wysokości na końcach ostatniego odcinka
      if (t > tg) { hit = false; } else { s = gFacade(P.xz + d * t, d, k, P.y + k * t, pa * (dist + t * len)); a = 1.; open = 0.; }
    }
    if (!hit && tg < 340.) { s = gGround(P.xz + d * tg); a = 1. - smoothstep(200., 340., tg); t = tg; open = 0.; }
    a *= on; s = mix(s, uSkyLow * 0.55, 1. - exp(-t / 1400.)); return a > 0.999 ? s : mix(gBack(R, k), s, a); // niebo tylko tam, gdzie je widać
  }

  // Szyba nie jest płaska: każda tafla ma własne odchylenie, lekko się wybrzusza (poduszka szyby zespolonej) i faluje. f położenie w tafli 0…1, at metry na ścianie.
  vec3 gBend(vec3 N, vec2 f, vec2 at, float r, float wave, float det, float fine){
    vec3 T = vec3(-N.z, 0., N.x); float r2 = fract(r * 71.3), r3 = fract(r * 317.7), calm = 1. - gDark(); // nocą jasne okna na czarnym tle zdradzają każde wygięcie, więc tafla jest prawie płaska
    vec2 b = (vec2(r, r2) - 0.5) * 1.5 * wave * det + (f - 0.5) * (r3 * 1.6 - 0.4) * wave * 2.4 * det * mix(0.08, 1., calm);
    b += wave * 0.55 * fine * mix(0.04, 1., calm) * vec2(sin(at.y * 2.3 + r * 40.) + 0.5 * sin(at.y * 5.1 + at.x * 1.3), sin(at.x * 1.7 + r2 * 40.) + 0.5 * sin(at.x * 4.3 - at.y));
    return normalize(N + T * b.x + vec3(0., b.y, 0.));
  }
  // Nakłada odbicie na to, co widać przez szybę. win pokrycie szkłem, lit oświetlenie słońcem (kwLit), det 1 gdy tafle są większe niż piksel.
  vec3 gReflect(vec3 below, vec3 P, vec3 N, vec3 Nb, float win, vec4 kind, float pa, float lit, float det){
    vec3 V = P - cameraPosition; float dist = length(V); V /= dist; float c = clamp(-dot(V, N), 0., 1.), c1 = 1. - c, F = kind.w + (1. - kind.w) * c1 * c1 * c1 * c1 * c1;
    float need = win * F; if (need < 0.012) return below;
    vec3 R = reflect(V, Nb); if (dot(R, N) < 0.01) R = normalize(R - N * (dot(R, N) - 0.01)); vec3 tint = mix(kind.rgb, vec3(1.), c1 * c1 * c1); float open;
    vec3 o = mix(below, gMirror(P, R, pa, dist, need, open) * tint, need);
    #if NUM_DIR_LIGHTS > 0
      float s = max(dot(R, kwSunDir.xyz), 0.); if (s > 0.9) { float disc = mix(pow(s, 220.) * 1.8, smoothstep(0.99990, 0.99997, s) * 26. + pow(s, 1000.) * 7. + pow(s, 170.) * 1.1, det); // z bliska tarcza w tafli, z daleka rozmyty blask
        o += directionalLights[0].color * lit * open * need * tint * (disc + pow(s, 40.) * 0.14); }
    #endif
    return o;
  }

  // ---------- światła w oknach ----------
  // Które okno świeci i jak mocno: x natężenie, y losowa barwa. Najemcy zajmują po kilka pięter, strefy mają różną szerokość, a część pięter jest pusta.
  vec2 gLights(vec2 cell, float seed, float room){
    float r = nHash(cell + seed * 613.);
    if (room < 0.5 || room > 1.5) { // mieszkania i pokoje: światło w grupach po 1–3 okna
      float w = 1. + floor(nHash(vec2(cell.y, seed * 91.)) * 3.), id = floor((cell.x + floor(nHash(vec2(cell.y, seed * 17.)) * 5.)) / w); float a = nHash(vec2(id, cell.y) + seed * 377.);
      return vec2(step(room > 1.5 ? 0.70 : 0.64, a) * (0.30 + 0.70 * fract(a * 91.7)), fract(a * 53.1)); }
    float tenant = floor((cell.y + floor(seed * 7.)) / (2. + floor(3. * nHash(vec2(floor(cell.y / 9.), seed * 41.))))), busy = nHash(vec2(tenant, seed * 77.)), w = 2. + floor(11. * nHash(vec2(cell.y, seed * 131.))), z = nHash(vec2(floor((cell.x + 40. * busy) / w), cell.y) + seed * 219.);
    float on = step(1. - (0.09 + 0.60 * busy * busy), z); on = max(on * step(0.06, r), 0.35 * step(0.965, r)); // pojedyncze lampki na ciemnych piętrach
    float dim = step(0.35, nHash(vec2(cell.y, seed * 23.))) * (0.03 + 0.065 * nHash(vec2(floor(cell.x / 5.), cell.y) + seed * 71.)); // korytarz albo światło awaryjne w głębi zgaszonego piętra
    return vec2(max(on * (0.25 + 0.75 * fract(z * 57.)), dim), fract(busy * 19. + step(0.85, fract(z * 7.)) * 0.4));
  }
  vec3 gLampTone(float r, float room){
    if (room > 0.5 && room < 1.5) return r < 0.34 ? vec3(0.92, 0.96, 1.0) : r < 0.76 ? vec3(1.0, 0.84, 0.62) : r < 0.93 ? vec3(1.0, 0.93, 0.82) : vec3(0.80, 0.92, 1.0);
    return r < 0.34 ? vec3(1.0, 0.56, 0.24) : r < 0.62 ? vec3(1.0, 0.70, 0.40) : r < 0.78 ? vec3(0.98, 0.86, 0.66) : r < 0.86 ? vec3(0.82, 0.90, 1.0) : r < 0.92 ? vec3(1.0, 0.44, 0.24) : r < 0.95 ? vec3(0.72, 0.80, 0.46) : vec3(0.46, 0.58, 1.0);
  }

  // ---------- wnętrza ----------
  // Średnia z wnętrza, gdy pokoi już nie widać; f.y w kondygnacji, bo z dołu widać przede wszystkim sufit.
  vec3 gRoomMean(float room, vec3 lamp, float y){ return kwSkyLight.rgb * 0.022 * (1. - uNight) + lamp * (room > 0.5 && room < 1.5 ? 0.34 + 0.30 * y : 0.30 + 0.12 * y); }
  // at: metry od lewej ściany pokoju i od podłogi, S: szerokość i wysokość pokoju, D: kierunek wzroku (wzdłuż ściany, w górę, w głąb), id: losy pokoju,
  // lamp: barwa · natężenie światła w środku, px: piksel w metrach na szybie. Zwraca luminancję.
  vec3 gRoomView(vec2 at, vec2 S, vec3 D, float room, vec2 id, vec3 lamp, float px){
    if (uGlass < 0.5) return gRoomMean(room, lamp, clamp(at.y / S.y, 0., 1.));
    float r1 = nHash(id), r2 = fract(r1 * 57.3), r3 = fract(r1 * 171.7), r4 = fract(r1 * 913.1); bool office = room > 0.5 && room < 1.5;
    float Z = office ? 6. + 5. * r2 : 3.4 + 1.8 * r2; vec3 a = max(abs(D), vec3(2e-3)); at = clamp(at, vec2(0.01), S - 0.01);
    float tx = (D.x > 0. ? S.x - at.x : at.x) / a.x, ty = (D.y > 0. ? S.y - at.y : at.y) / a.y, tz = Z / a.z, t = min(tx, min(ty, tz));
    vec3 p = vec3(at, 0.) + D * t, c, e = vec3(0.), paint = r3 < 0.45 ? vec3(0.66, 0.64, 0.60) : r3 < 0.65 ? vec3(0.62, 0.56, 0.45) : r3 < 0.78 ? vec3(0.42, 0.48, 0.42) : r3 < 0.88 ? vec3(0.40, 0.46, 0.54) : vec3(0.56, 0.37, 0.28);
    float w = px * (1. + t * 0.35) + 0.004, fd = 1. - smoothstep(0.05, 0.32, w);
    if (office) paint = mix(vec3(0.58, 0.58, 0.57), paint, 0.25);
    if (t == ty) {
      if (D.y > 0.) { c = vec3(0.70); // sufit; w biurze podwieszany, z rzędami opraw
        if (office) { vec2 g = vec2(p.x / 1.8, p.z / 1.5), q = abs(fract(p.xz / 0.6) - 0.5); c *= 1. - 0.20 * step(0.47, max(q.x, q.y)) * (1. - smoothstep(0.006, 0.04, w)); e = lamp * 3.4 * mix(0.093, gBox(fract(g), vec2(0.5), r4 > 0.5 ? vec2(0.33, 0.07) : vec2(0.166, 0.14), vec2(w / 1.8, w / 1.5)), fd); }
      } else { // podłoga: deski, dywan albo wykładzina
        c = office ? mix(vec3(0.20, 0.21, 0.23), vec3(0.30, 0.27, 0.23), step(0.6, r4)) : mix(vec3(0.34, 0.21, 0.12), vec3(0.46, 0.34, 0.22), r4) * (0.88 + 0.24 * mix(0.5, nHash(vec2(floor(p.x / 0.14), floor(p.z / 1.1 + 0.5 * floor(p.x / 0.14)))), fd));
        if (!office) c = mix(c, mix(vec3(0.42, 0.40, 0.36), vec3(0.30, 0.11, 0.10), step(0.6, r2)), gBox(p.xz, vec2(S.x * 0.5, Z * 0.5), vec2(S.x * 0.28, 0.9), vec2(w)) * fd); }
    } else if (t == tz) { // ściana tylna: drzwi, szafa lub regał, obraz
      c = paint; float dx = S.x * (0.18 + 0.64 * r4);
      if (office) { float i = floor(p.x / 2.7), n = nHash(vec2(i, r1 * 91.)); vec2 g = vec2(fract(p.x / 2.7), p.y); c = mix(c, n < 0.4 ? vec3(0.17, 0.20, 0.22) : n < 0.6 ? vec3(0.42, 0.28, 0.16) : n < 0.72 ? vec3(0.16, 0.30, 0.42) : c, gBox(g, vec2(0.5, 1.15), vec2(0.42, 1.15), vec2(w / 2.7, w)) * fd); }
      else { c = mix(c, r2 > 0.5 ? vec3(0.60, 0.58, 0.54) : vec3(0.27, 0.17, 0.10), gBox(p.xy, vec2(dx, 1.02), vec2(0.45, 1.02), vec2(w)) * fd);
        float sx = dx > S.x * 0.5 ? S.x * 0.24 : S.x * 0.76; vec2 q = p.xy - vec2(sx, 0.); float n = nHash(floor(q / vec2(0.07, 0.34)) + r1 * 37.);
        if (r1 < 0.45) c = mix(c, mix(vec3(0.30, 0.20, 0.13), mix(vec3(0.42, 0.14, 0.10), vec3(0.14, 0.22, 0.34), step(0.5, fract(n * 7.))) * (0.6 + 0.9 * n), step(0.12, fract(q.y / 0.34)) * step(fract(q.y / 0.34), 0.5 + 0.4 * n) * (1. - smoothstep(0.02, 0.07, w))), gBox(q, vec2(0., 0.98), vec2(0.6, 0.98), vec2(w)) * fd); // regał z książkami
        else c = mix(c, mix(vec3(0.16, 0.24, 0.30), vec3(0.55, 0.36, 0.16), n * 0.5 + 0.5 * step(0.5, r3)), gBox(q, vec2(0., 1.62), vec2(0.42, 0.30), vec2(w)) * fd); }
    } else c = paint * 0.90 * (1. - (office ? 0. : 0.55 * gBox(p.zy, vec2(Z * 0.55, 1.6), vec2(0.34, 0.26), vec2(w)) * fd));
    // Meble stoją w połowie pokoju jako płaska sylwetka: kanapa i stół albo rząd biurek z ekranami.
    float tf = (office ? 1.7 + 1.2 * r2 : Z * 0.52) / a.z; vec3 light = vec3(0.);
    if (tf < t && fd > 0.) { vec2 q = at + D.xy * tf; float wf = px * (1. + tf * 0.35) + 0.004, on = 0.; vec3 m = vec3(0.);
      if (office) { float i = floor(q.x / 1.6), n = nHash(vec2(i, r1 * 53.)); vec2 g = vec2((fract(q.x / 1.6) - 0.5) * 1.6, q.y); on = step(0.16, n);
        float desk = gBox(g, vec2(0., 0.71), vec2(0.72, 0.025), vec2(wf)) , scr = gBox(g, vec2(0.18 * (n - 0.5), 1.02), vec2(0.27, 0.17), vec2(wf)), chair = gBox(g, vec2(0.30 * (n - 0.4), 0.62), vec2(0.23, 0.40), vec2(wf)), body = step(0.72, n) * max(gBox(g, vec2(-0.34, 0.98), vec2(0.20, 0.30), vec2(wf + 0.05)), 1. - smoothstep(0.10, 0.10 + wf, length(g - vec2(-0.34, 1.42))));
        m = mix(vec3(0.06), vec3(0.55, 0.52, 0.47), desk); m = mix(m, mix(vec3(0.20, 0.22, 0.27), vec3(0.42, 0.32, 0.26), step(1.3, g.y)), body); on *= max(max(desk, scr), max(chair, body)) * fd; light = scr * vec3(0.05, 0.08, 0.11) * step(0.3, fract(n * 9.)) * (1. - body); }
      else { float cx = S.x * (0.30 + 0.4 * r4), sofa = max(gBox(q, vec2(cx, 0.36), vec2(0.85, 0.36), vec2(wf + 0.03)), gBox(q, vec2(cx, 0.62), vec2(0.72, 0.24), vec2(wf + 0.06))), plant = r2 > 0.6 ? 1. - smoothstep(0.30, 0.34 + wf, length((q - vec2(S.x - 0.45, 1.05)) * vec2(1., 0.62)) + 0.12 * sin(q.x * 31. + q.y * 19.)) : 0.;
        m = mix(r3 < 0.5 ? vec3(0.26, 0.27, 0.29) : r3 < 0.75 ? vec3(0.18, 0.26, 0.24) : vec3(0.44, 0.33, 0.22), vec3(0.06, 0.13, 0.04), plant); on = max(sofa * step(0.25, r1), plant) * fd; }
      c = mix(c, m, on); e *= 1. - on; p = mix(p, vec3(q, tf * D.z), on); }
    float k; if (office) k = 0.75; else { // lampa pod sufitem: oświetla ściany i sama świeci
      vec3 O = vec3(S.x * 0.5, S.y - 0.55 - 0.25 * r2, Z * (0.40 + 0.15 * r4)); vec3 v = p - O; k = 0.30 + 0.85 / (1. + 0.45 * dot(v, v)); vec3 s = O - vec3(at, 0.); float tl = dot(s, D); if (tl > 0. && tl < t + 0.1) { float d = length(s - D * tl), rr = 0.13 + 0.10 * r3; e += lamp * (2.6 * (1. - smoothstep(rr, rr + w, d)) * min(1., rr / w) + 0.05 / (d * d + 0.09)); } }
    vec3 day = kwSkyLight.rgb * (0.11 * exp(-p.z * 0.30) + 0.008) * (1. - uNight); // w głębi pokoju dzień szybko gaśnie
    return c * (day + lamp * k * 0.62) + e + light * mix(0.7, 1., uNight);
  }`;
