// Narzędzia partii f: gładkie powłoki (kadłuby, poduchy) z miękkimi normalnymi i własnym połyskiem oraz kadłub kajaka dnem do góry.
import * as THREE from 'three';

let polysk = null;
// Zbiera siatki punktów i oddaje jedną siatkę w osiach świata. dodaj: rzędy punktów [u, y, v] zamknięte w pętlę (petla: false = otwarty arkusz, gora = widać go z wierzchu), c(j, i) = barwa.
export class Gladkie {
  constructor() { this.p = []; this.c = []; this.i = []; this.n = []; }
  dodaj(q, P, c, { petla = true, gora = false } = {}) {
    const k = this.p.length / 3, N = P[0].length, K = petla ? N : N - 1, p = [], I = [], S = [0, 0, 0]; P.forEach((r, j) => r.forEach(([u, y, v], i) => { const [x, z] = q.world(u, v); p.push(x, y + q.y, z); S[0] += x; S[1] += y + q.y; S[2] += z; this.c.push(...new THREE.Color(c(j, i)).toArray()); })); for (let a = 0; a < 3; a++) S[a] /= p.length / 3;
    for (let j = 0; j < P.length - 1; j++) for (let i = 0; i < K; i++) { const a = j * N + i, b = j * N + ((i + 1) % N); I.push(a, a + N, b, b, a + N, b + N); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(I); g.computeVertexNormals(); let n = g.attributes.normal.array, z = 0; for (let i = 0; i < p.length; i++) z += gora ? (i % 3 === 1 ? n[i] : 0) : n[i] * (p[i] - S[i % 3]); if (z < 0) { n = n.map((x) => -x); for (let i = 0; i < I.length; i += 3) [I[i + 1], I[i + 2]] = [I[i + 2], I[i + 1]]; }
    this.p.push(...p); this.n.push(...n); this.i.push(...I.map((x) => x + k));
  }
  siatka(nazwa, at = 130) { const g = new THREE.BufferGeometry(), f = (a) => new THREE.Float32BufferAttribute(a, 3); g.setAttribute('position', f(this.p)); g.setAttribute('normal', f(this.n)); g.setAttribute('color', f(this.c)); g.setIndex(this.i); polysk ??= new THREE.MeshPhongMaterial({ vertexColors: true, specular: 0x55565a, shininess: 48 }); const m = new THREE.Mesh(g, polysk); m.name = nazwa; m.userData.lod = { at, near: g, far: null }; return m; }
}
// Kadłub dnem do góry: L = pół długości, U = pół prostej stępki na wysokości h, w = pół szerokości; J × I = gęstość. y podnosi całość.
export function kadlub(G, q, { L, U, w, h, y = 0, v = 0, c = 0xe3a81a, dno = c, poklad = 0x23282c, J = 22, I = 18 }) {
  const P = Array.from({ length: J + 1 }, (_, j) => { const s = (j / J) * 2 - 1, u = L * Math.sign(s) * Math.abs(s) ** 0.8, t = Math.abs(u) / L, W = w * Math.max(0, 1 - t ** 2.4) ** 0.8 + 0.012, k = Math.abs(u) <= U ? h : h - (h - 0.25) * ((Math.abs(u) - U) / (L - U)) ** 1.6, g = 0.17 + 0.06 * t * t, d = 0.075 + 0.14 * t * t; return Array.from({ length: I }, (_, i) => { const a = (i / I) * Math.PI * 2, C = Math.cos(a), S = Math.sin(a); return [u, y + (S >= 0 ? g + (k - g) * S ** 0.8 : g + (g - d) * S), v + W * Math.sign(C) * Math.abs(C) ** 0.75]; }); });
  G.dodaj(q, P, (j, i) => { const S = Math.sin((i / I) * Math.PI * 2); return S < -0.1 ? poklad : S > 0.93 ? dno : c; });
}
