// Wyraźna mimika jednej osoby (Osoba z people/miasto.js): kąciki ust i brwi. Zwykły tłum ma tylko rozwarcie ust i lekki uśmiech, a w tej misji gracz czyta z twarzy.
// Dokładamy cztery liczby do shadera tej jednej postaci, więc tłum nic nie kosztuje. Miejsce brwi liczy się ze środka oczu w siatce, kąciki ust z atrybutu aUsta.
const ZNACZNIK = 'p *= 2.; {';

// Środek oka w pozycji wyjściowej: x przód, y wysokość, z połowa rozstawu (m).
export function oczySiatki(g, obraz) {
  const { position: p, aMeta: m } = g.attributes; let n = 0, x = -1, y = 0, z = 0; for (let i = 0; i < p.count; i++) if (m.getW(i) === 2 && m.getX(i) === obraz) { n++; x = Math.max(x, p.getX(i) * 2); y += p.getY(i) * 2; z += Math.abs(p.getZ(i) * 2); } return n ? [x, y / n, z / n] : null;
}

// Kącik ust: tam siatka najbardziej rozchodzi się na boki przy mówieniu. [połowa szerokości ust, wysokość] w metrach.
export function kaciki(g) {
  const { position: p, aUsta: u } = g.attributes; let m = 0, n = 0, z = 0, y = 0; for (let i = 0; i < p.count; i++) m = Math.max(m, Math.abs(u.getY(i))); for (let i = 0; i < p.count; i++) if (Math.abs(u.getY(i)) > m * 0.8) { n++; z += Math.abs(p.getZ(i) * 2); y += p.getY(i) * 2; } return [z / n, y / n];
}

// Środek ust przed szyją: [x przód, y wysokość] w metrach. Każda osoba ma je gdzie indziej (Łucja 11 cm od osi, Gracjan 16), a kubek musi trafić.
export function srodekUst(g) { const { position: p, aUsta: u } = g.attributes; let w = 0, x = 0, y = 0; for (let i = 0; i < p.count; i++) { const q = Math.abs(u.getX(i)); w += q; x += q * p.getX(i) * 2; y += q * p.getY(i) * 2; } return [x / w, y / w]; }

// Wywołaj zaraz po wczytaniu, przed pierwszym rysowaniem. Zwraca wektor do ustawiania: [kąciki ust, brwi w górę, środek brwi (+ zmartwienie, − złość), jedna brew wyżej], każda od −1 do 1.
export function dajMine(osoba) {
  const v = [0, 0, 0, 0], e = oczySiatki(osoba.mesh.geometry, osoba.U.tOsoby.value.image.data[2] + 1); if (!e) return v; const uMina = { value: v }, uOko = { value: e }, uUsta = { value: kaciki(osoba.mesh.geometry) };
  for (const m of [osoba.mesh.material]) {
    const stare = m.onBeforeCompile, klucz = m.customProgramCacheKey(); m.customProgramCacheKey = () => `${klucz}-mina`;
    m.onBeforeCompile = (sh, r) => {
      stare(sh, r); if (!sh.vertexShader.includes(ZNACZNIK)) throw new Error('mina: zmienił się shader ludzi'); Object.assign(sh.uniforms, { uMina, uOko, uUsta });
      sh.vertexShader = sh.vertexShader.replace('attribute vec4 aBone', 'uniform vec4 uMina; uniform vec3 uOko; uniform vec2 uUsta;\n  attribute vec4 aBone').replace(ZNACZNIK, `p *= 2.; if (p.x > uOko.x - .035 && p.y < uOko.y + .055 && aMeta.w > -.5) {
      float zc = abs(p.z) / uUsta.x, dy = (p.y - uUsta.y) / .021, kacik = min(zc * zc, 1.) * smoothstep(2.4, 1., zc) * exp(-dy * dy); p.y += kacik * uMina.x * .0062; p.z += sign(p.z) * kacik * max(0., uMina.x) * .0028; p.x -= kacik * abs(uMina.x) * .0012;
      float policzek = smoothstep(.6, 1.5, zc) * smoothstep(2.9, 1.8, zc) * smoothstep(.008, .02, p.y - uUsta.y) * smoothstep(.05, .03, p.y - uUsta.y); p.xy += policzek * max(0., uMina.x) * vec2(.0018, .0022);
      float bok = abs(p.z) / uOko.z, brew = smoothstep(.006, .016, p.y - uOko.y) * smoothstep(.055, .030, p.y - uOko.y) * smoothstep(2.1, 1.5, bok);
      float srodek = smoothstep(1.35, .45, bok), prawa = step(0., p.z); p.y += brew * (uMina.y * .0075 + uMina.z * mix(-.0022, .0085, srodek) + uMina.w * prawa * .009); p.z -= brew * srodek * max(0., -uMina.z) * sign(p.z) * .003; } {`);
    };
  }
  return v;
}
