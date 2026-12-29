// Drugi krok po kebab.py: upraszcza siatki i zapisuje public/modele/kebab.json (liczby całkowite: położenia w 0,1 mm, normalne ×127, uv ×4096, wagi ×255).
import { readFileSync, writeFileSync } from 'node:fs';
import { MeshoptSimplifier as S } from 'meshoptimizer';
await S.ready; const M = JSON.parse(readFileSync(process.argv[2])), ILE = { bulka0: 1100, bulka1: 1100, bulka2: 1100, deska: 700, cebula: 900, recznik: 1500, reka: 7600 }, wynik = {}, z = (l, k) => l.map((v) => Math.round(v * k));
for (const [n, m] of Object.entries(M)) {
  let i = new Uint32Array(m.i); const P = new Float32Array(m.p); if (ILE[n]) { const A = new Float32Array((P.length / 3) * 5); for (let v = 0; v < P.length / 3; v++) A.set([...m.n.slice(v * 3, v * 3 + 3), m.u?.[v * 2] ?? 0, m.u?.[v * 2 + 1] ?? 0], v * 5); [i] = S.simplifyWithAttributes(i, P, 3, A, 5, [0.3, 0.3, 0.3, 1, 1], null, ILE[n] * 3, 0.05); }
  const nr = new Map(), l = []; for (const v of i) if (!nr.has(v)) { nr.set(v, l.length); l.push(v); } const b = (t, k) => l.flatMap((v) => t.slice(v * k, v * k + k)); wynik[n] = { p: z(b(m.p, 3), 1e4), n: z(b(m.n, 3), 127), ...(m.u && { u: z(b(m.u, 2), 4096) }), ...(m.k && { k: b(m.k, 4), w: z(b(m.w, 4), 255), kosci: m.kosci, czubki: m.czubki }), i: [...i].map((v) => nr.get(v)) }; console.log(n, i.length / 3, l.length);
}
const t = JSON.stringify(wynik); writeFileSync(new URL('../../public/modele/kebab.json', import.meta.url), t); console.log(t.length);
