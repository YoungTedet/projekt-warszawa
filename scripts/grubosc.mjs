// Grubość ciała z ubraniem u każdej osoby z obsady: o ile milimetrów siatka odstaje od brył ragdolla (PKT w ragdoll.js).  node scripts/grubosc.mjs → src/people/grubosc.js
// Kolejność: miednica, brzuch, klatka, głowa, ramię, przedramię, udo, łydka, stopa. Luźny materiał się ugina, więc bierzemy 85. centyl i odejmujemy 1 cm.
import { writeFileSync } from 'node:fs'; import { plik, miasto, spodSiedzenia } from './osoba.mjs'; import { bakeClips } from '../src/people/clips.js'; import { rozwin, opusc } from '../src/people/miasto.js'; import { OSOBY } from '../src/people/obsada.js'; import { PKT, KOSC, CZESC } from '../src/people/ragdoll.js';
const por = { krok: async () => {} }, w = [];
for (const o of OSOBY) {
  const { buf, info, P } = plik(`m/${o.id}.dat`), pole = (k, T, n) => rozwin(buf, P[k], new T(info.v * n), n, por), [pos, bone, wag] = await Promise.all([pole('pos', Int16Array, 4), pole('bone', Uint8Array, 4), pole('wag', Uint8Array, 4)]), out = Array.from({ length: 9 }, () => []);
  for (let i = 0; i < info.v; i++) {
    const j = i * 4; let kto = 0, m = 0; for (let n = 0; n < 4; n++) if (wag[j + n] > m) { m = wag[j + n]; kto = bone[j + n]; } let p = [0, 1, 2].map((k) => pos[j + k] / 16383.5); if (kto > 3 && kto < 10) p = opusc(p); if (kto === 3 && p[1] < 1.5) continue;
    const b = KOSC[kto]; let d = 9; for (const [k, c, r] of PKT) if ((k === b || (b < 3 && k < 3)) && Math.abs(p[1] - c[1]) < 0.05) d = Math.min(d, b > 11 ? c[1] - p[1] - r : Math.hypot(p[0] - c[0], p[2] - c[2]) - r); if (d < 9) out[CZESC[b]].push(d);
  }
  w.push(out.map((l) => { l.sort((a, b) => a - b); return Math.round(Math.max(0, Math.min(0.09, (l[Math.floor(l.length * 0.85)] ?? 0) - 0.01)) * 1000); }));
}
const baked = bakeClips(), { cialo } = await miasto(), spody = OSOBY.map((_, nr) => Math.round(spodSiedzenia(nr, cialo, baked) * 1000));
writeFileSync(new URL('../src/people/grubosc.js', import.meta.url), `// Plik generowany: node scripts/grubosc.mjs. O ile mm ciało z ubraniem odstaje od brył ragdolla; wiersze jak w obsada-spis.js, kolumny: miednica, brzuch, klatka, głowa, ramię, przedramię, udo, łydka, stopa.\nconst MM = [${w.map((l) => `[${l}]`).join(',')}];\nexport const grubosc = (nr) => MM[nr]?.map((v) => v / 1000) ?? 0.03;\n// Wysokość spodu ud i pośladków w pozie siedzącej, mm przy wzroście 1 (średnio 445): poprawka w siedziska.js.\nconst SPOD = [${spody}];\nexport const spod = (nr) => (SPOD[nr] ?? 445) / 1000;\n`);
const sr = w[0].map((_, i) => Math.round(w.reduce((s, l) => s + l[i], 0) / w.length)); console.log(w.length, 'osób, średnio mm:', sr.join(' '));
