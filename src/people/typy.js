// „Typy z miasta”: kto ma styl z robocze/typy/SPIS.md i gdzie rozgrywają się ich scenki. Bez three.js; osobę dobiera obsada.js według `opt.typ`, scenki prowadzi typy-widok.js.
// Styl ubioru jest częsty (ok. 40% dorosłych, 60% w ruchliwych miejscach), a pełna scenka rzadka: dwie takie same dzieli co najmniej ODSTEP metrów.
const los = (s, k) => { const v = Math.sin(s * 5171.3 + k * 91.17) * 43758.5453; return v - Math.floor(v); }, TAU = Math.PI * 2;
export const GORACE = [[330, 215, 85], [311, 145, 45], [425, -10, 95]], UDZIAL = 0.4, UDZIAL_GORACE = 0.6; // Domy Centrum, Patelnia, przejście w stronę Chmielnej; kawiarnie dochodzą z danych
// [typ, waga, od wieku, do wieku, płeć: 1 kobieta, 0 mężczyzna, null każda]
const TYPY = [[1, 1.2, 0.2, 0.6, 0], [2, 1.1, 0.2, 0.62, 1], [3, 1.3, 0.3, 0.7, 0], [4, 0.6, 0.35, 0.72, 0], [5, 0.5, 0.25, 0.65, null], [6, 1.3, 0.22, 0.6, 0], [7, 0.8, 0.3, 0.65, null], [8, 1.4, 0.2, 0.5, 1], [9, 0.6, 0.25, 0.6, 0], [10, 0.7, 0.2, 0.42, 1]];
let stoliki = []; export const ustawKawiarnie = (l) => { stoliki = l; };
export const goraco = (x, z) => GORACE.some(([a, b, r]) => Math.hypot(x - a, z - b) < r) || stoliki.some((k) => Math.abs(x - k.x) < 14 && Math.hypot(x - k.x, z - k.z) < 14);
// Zwraca { typ } albo null; bez `wariant`, więc strój, kolory i dodatki postać losuje sama z ziarna.
export function stylOsoby(seed, wiek, kobieta, x, z) {
  if (wiek < 0.2 || wiek > 0.72) return null; const u0 = los(seed, 1); if (u0 > UDZIAL_GORACE || (u0 > UDZIAL && !(x !== undefined && goraco(x, z)))) return null;
  const L = TYPY.filter(([, , a, b, w]) => wiek >= a && wiek <= b && (w === null || w === (kobieta ? 1 : 0))); let sum = 0; for (const q of L) sum += q[1]; let u = los(seed, 2) * sum; for (const q of L) if ((u -= q[1]) < 0) return { typ: q[0] }; return null;
}

const ODSTEP = { biegacz: 110, freelancer: 75, story: 45, matcha: 40, rodzina: 150 }, ILE = { biegacz: 5, freelancer: 8, rodzina: 4 }, KRZESLO = 0.735, SIAD = 0.4; // odległość bioder od środka stolika; od miejsca stania do siedzenia (SEAT w clips.js)
const krzeslo = (p, k) => { const f = p.a - (k * Math.PI) / 2 - Math.PI / 4; return { x: p.x + Math.cos(f) * KRZESLO, z: p.z + Math.sin(f) * KRZESLO, ang: f + Math.PI, f }; };
// `free(x, z, r)`: nic tam nie stoi i to nie jezdnia; `miejsca`: stojący i siedzący, których scenki nie mogą potrącić.
export function planTypow({ kawiarnie, miejsca, free, floor }) {
  const blisko = (p) => Math.min(...GORACE.map(([x, z]) => Math.hypot(p.x - x, p.z - z))); kawiarnie = [...kawiarnie].sort((a, b) => blisko(a) - blisko(b)); // najpierw kawiarnie w ruchliwej części miasta
  const out = [], daleko = (co, x, z) => !out.some((o) => o.co === co && Math.hypot(o.x - x, o.z - z) < ODSTEP[co]), pusto = (x, z, r) => !miejsca.some((s) => Math.abs(s.x - x) < r && Math.hypot(s.x - x, s.z - z) < r), ile = (co) => out.filter((o) => o.co === co).length;
  const prosto = (a, b, r = 0.4) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.ceil(L / 0.4)); for (let i = 0; i <= n; i++) { const x = a[0] + ((b[0] - a[0]) * i) / n, z = a[1] + ((b[1] - a[1]) * i) / n; if (!free(x, z, r) || !pusto(x, z, 0.65)) return false; } return true; };
  // Freelancer: dwa wolne krzesła przy różnych stolikach. Siada bokiem do stolika i obraca się przodem, więc staje obok krzesła, a nie w blacie.
  const wolne = kawiarnie.map((p) => ({ p, l: [0, 1, 2, 3].map((k) => krzeslo(p, k)).filter((q) => pusto(q.x, q.z, 0.35)).flatMap((q) => [1, -1].map((s) => { const a = q.f + (s * Math.PI) / 2; return { ...q, bok: a, stoi: [q.x + Math.cos(a) * SIAD, q.z + Math.sin(a) * SIAD], od: [q.x + Math.cos(a) * 0.75 + Math.cos(q.f) * 0.55, q.z + Math.sin(a) * 0.75 + Math.sin(q.f) * 0.55] }; })).filter((q) => free(...q.od, 0.3) && pusto(...q.stoi, 0.5)) }));
  for (const A of wolne) { if (ile('freelancer') >= ILE.freelancer) break; if (!A.l.length || !daleko('freelancer', A.p.x, A.p.z)) continue;
    szukaj: for (const B of wolne) { const d = Math.hypot(B.p.x - A.p.x, B.p.z - A.p.z); if (B === A || d < 2.2 || d > 16 || floor(B.p.x, B.p.z) !== floor(A.p.x, A.p.z)) continue; for (const a of A.l) for (const b of B.l) {
      let droga = prosto(a.od, b.od, 0.3) ? [a.od, b.od] : null; if (!droga) for (let k = 0; k < 10 && !droga; k++) { const t = (k / 10) * TAU, m = [(a.od[0] + b.od[0]) / 2 + Math.cos(t) * 3, (a.od[1] + b.od[1]) / 2 + Math.sin(t) * 3]; if (prosto(a.od, m, 0.3) && prosto(m, b.od, 0.3)) droga = [a.od, m, b.od]; } if (!droga) continue;
      out.push({ co: 'freelancer', typ: 6, x: A.p.x, z: A.p.z, y: floor(A.p.x, A.p.z), seed: los(A.p.x + A.p.z, 5), krzesla: [a, b], droga }); miejsca.push({ x: a.x, z: a.z }, { x: b.x, z: b.z }); break szukaj; } } }
  // Biegacz: 20 m prostego, pustego chodnika przy kawiarni.
  for (const p of kawiarnie) { if (ile('biegacz') >= ILE.biegacz) break; if (!daleko('biegacz', p.x, p.z)) continue;
    szukaj: for (const r of [2.6, 3.6]) for (let k = 0; k < 12; k++) { const t = (k / 12) * TAU, s = [p.x + Math.cos(t) * r, p.z + Math.sin(t) * r]; if (!free(...s, 0.5) || !pusto(...s, 1)) continue; for (let j = 0; j < 16; j++) { const q = (j / 16) * TAU, e = [s[0] + Math.cos(q) * 20, s[1] + Math.sin(q) * 20]; if (floor(...e) === floor(...s) && prosto(s, e, 0.5)) { out.push({ co: 'biegacz', typ: 1, x: s[0], z: s[1], y: floor(...s), seed: los(p.x - p.z, 6), od: s, do: e, ang: Math.atan2(p.z - s[1], p.x - s[0]) }); miejsca.push({ x: s[0], z: s[1] }); break szukaj; } } } }
  // Rodzina czworga: szeroki, prosty odcinek, na którym jest miejsce na obejście kogoś łukiem.
  for (const p of kawiarnie) { if (ile('rodzina') >= ILE.rodzina) break; if (!daleko('rodzina', p.x, p.z)) continue;
    szukaj: for (const r of [4, 6, 9]) for (let k = 0; k < 12; k++) { const t = (k / 12) * TAU, s = [p.x + Math.cos(t) * r, p.z + Math.sin(t) * r]; if (!free(...s, 1.4) || !pusto(...s, 1.8) || out.some((o) => Math.hypot(o.x - s[0], o.z - s[1]) < 35)) continue; for (let j = 0; j < 16; j++) { const q = (j / 16) * TAU, e = [s[0] + Math.cos(q) * 22, s[1] + Math.sin(q) * 22]; if (floor(...e) === floor(...s) && prosto(s, e, 1.9)) { out.push({ co: 'rodzina', typ: 7, x: s[0], z: s[1], y: floor(...s), seed: los(p.x + 2 * p.z, 7), od: s, do: e, ang: q }); break szukaj; } } } }
  return out;
}
// „Chodźmy bliżej” na patelni: wchodzi w półkole słuchaczy wiecu i kończy za najwyższym w tłumie. Punkty w osiach muru (p wzdłuż, q w stronę placu).
export function planZiomka(mur, naSwiat, y, obrot) {
  const T = (p, q) => naSwiat(...mur.uv(p, q)), scena = mur.uv(0, 2.3), od = mur.uv(0.2, 7.4), ang = Math.atan2(scena[1] - od[1], scena[0] - od[0]) + obrot; const [x, z] = T(6.3, 5.7), W = T(0.15, 6.7);
  return { co: 'ziomek', typ: 9, x, z, y, seed: 0.41, ang, droga: [T(6.3, 5.7), T(4.4, 5.45), T(2.85, 5.4), T(1.75, 6.75), T(0.2, 7.4)], wysoki: { x: W[0], z: W[1] } };
}
// Stojący i siedzący w stałych miejscach: drobne rzeczy często, scenki z odstępem. Zmienia gotowe miejsca po ułożeniu planu, więc reszta miasta zostaje taka sama.
export function ubierzMiejsca(miejsca, osoba) {
  const sceny = []; for (const s of miejsca) {
    if (s.rola || s.dog || s.para || s.opt?.inside || s.opt?.fit || s.opt?.age < 0.2 || /^(barista|guitar|board|lie|lotus|hug|lean)/.test(s.clip)) continue; const { woman, age } = osoba(s), styl = stylOsoby(s.seed, age, woman, s.x, s.z); if (!styl) continue; const { typ } = styl;
    s.opt = { ...s.opt, typ, woman, age }; if (s.rzecz || /^sit/.test(s.clip)) { if (!s.rzecz && s.clip === 'sitDrink' && los(s.seed, 8) < 0.6) szklanka(s); continue; }
    const wolno = (co) => !sceny.some((q) => q.co === co && Math.hypot(q.x - s.x, q.z - s.z) < ODSTEP[co]), wez = (co) => sceny.push({ co, x: s.x, z: s.z });
    if (typ === 8 && /^(phone|wait|idle|photo)$/.test(s.clip) && wolno('story')) { wez('story'); s.clip = 'phone'; s.rzecz = 'story'; s.opt = { ...s.opt, clip: 'phone', with: ['phone'] }; }
    else if (typ === 3 && /^(wait|idle|drink|crossed)$/.test(s.clip) && wolno('matcha')) { wez('matcha'); s.clip = 'drink'; szklanka(s); } else if (s.clip === 'drink' && los(s.seed, 8) < 0.45) szklanka(s);
  }
}
const szklanka = (s) => { s.opt = { ...s.opt, clip: s.clip, with: [...(s.opt.with ?? []).filter((q) => q !== 'cup'), 'glass'], without: [...(s.opt.without ?? []), 'cup', 'ice'] }; };
