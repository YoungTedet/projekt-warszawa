// Wygląd Starego Miasta: kolory kamienic, dachy z dachówki, mury obronne. Bez three.js; woła to applyZamek.
import { teren } from '../obszar.js';
const pary = (f) => { const o = []; for (let i = 0; i < f.length; i += 2) o.push([f[i] / 100, f[i + 1] / 100]); return o; };
const los = (s) => { let h = 2166136261; for (const c of String(s)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d); h = Math.imul(h ^ (h >>> 12), 0x297a2d39); h ^= h >>> 15; return (h >>> 0) / 4294967296; };
const TYNK = [0xd8b26a, 0xc68a62, 0xa9ad85, 0xe3d5b2, 0xcf9d86, 0xc8bb9d, 0xdcc283, 0xb87f63, 0xd9cdb4, 0xb9a98a, 0xc9a46c, 0xa8b0a0], DACH = [0x93523b, 0x884b37, 0x9c5a42, 0x82493a];
export const CEGLA = 0x86503c, WLASNE = new Set(['r64436', 'w249395313', 'w404052334', 'w1567703393', 'w35010594']); // Zamek, Barbakan, katedra, Pałac Pod Blachą, Arkady Kubickiego
export const stare = (x, z) => x > -300 && x < 66 && z > -470 && z < -14 && !(x > 40 && z > -150);
export const KOLUMNA = [0, 0], SYRENKA = [-82, -282], KILINSKI = [-171, -108.5], WIEZA = [53.1, -54.2];
export const kolor = (g) => TYNK[Math.floor(los(g) * TYNK.length)], dachowka = (g) => DACH[Math.floor(los('d' + g) * DACH.length)];
const obrys = (r) => { let best = 0, a = 0; r.forEach((p, i) => { const q = r[(i + 1) % r.length], L = Math.hypot(q[0] - p[0], q[1] - p[1]); if (L > best) { best = L; a = Math.atan2(q[1] - p[1], q[0] - p[0]); } }); const c = Math.cos(a), s = Math.sin(a), U = r.map(([x, z]) => x * c + z * s), V = r.map(([x, z]) => z * c - x * s); return Math.min(Math.max(...U) - Math.min(...U), Math.max(...V) - Math.min(...V)); };
export function starowka(city) {
  city.solids ??= []; const kam = [], mury = [], polacie = [], barb = [], kated = []; for (const t of Object.values(city.tiles)) {
    t.buildings = t.buildings.filter((b) => { const r = pary(b.r[0]), x = r.reduce((s, p) => s + p[0], 0) / r.length, z = r.reduce((s, p) => s + p[1], 0) / r.length;
      if (Math.abs(x) < 4 && Math.abs(z) < 4 && b.y1 < 2600) { if (b.y0 < 60) city.solids.push({ id: 'kolumna', rings: [r], y0: b.y0 / 100, y1: b.y1 / 100 }); return false; } // Kolumna Zygmunta: własny model
      if (b.g === 'r64436') { if (POLACIE.has(b.id)) polacie.push(r); return zamek(b); }
      if (b.g === 'w249395313') { b.s = -1; b.c = CEGLA; if (b.rs) b.rc = 0x884b37; if (!b.rs || b.y0 < 500) barb.push({ r, y0: b.y0 / 100, y1: (b.y1 - (b.rh || 0)) / 100 }); return true; }
      if (b.g === 'w404052334') { b.s = -1; b.c = CEGLA; b.rc = 0x7a4433; const w = (b.y1 - (b.rh || 0)) / 100; if (b.y0 < 60) kated.push({ r, y0: b.y0 / 100, y1: w, okna: w > 3.5 && !!b.rs }); return true; } // archikatedra: ceglany gotyk angielski, ostrołuki
      if (WLASNE.has(b.g) || !stare(x, z) || b.y0 > 50 || b.y1 < 550 || b.s < 0) return true;
      b.s = 1; b.e = 1; b.x = { ...b.x, bal: 0 }; b.c ??= kolor(b.id); b.f = b.f?.replace(/y/g, 's'); /* na Starówce każda ściana od placu i uliczki jest reprezentacyjna */ delete b.w; const w = obrys(r); if (!b.rs) { b.rc = dachowka(b.g); b.rm = 4; if (b.r.length === 1 && r.length <= 14 && w > 4.5 && w < 20) { const rh = Math.round(Math.min(5.2, w * 0.4) * 100); b.rs = 'g'; b.rh = rh; b.y1 += rh; } } else { b.rm = 4; b.rc ??= dachowka(b.g); }
      kam.push({ x, z, r, y: (b.y1 - (b.rh || 0)) / 100, g: b.g }); return true; });
    for (const m of t.mury ?? []) { const p = pary(m.p), h = m.h / 100, w = h > 2 ? 0.7 : 0.35; for (let i = 1; i < p.length; i++) { const [a, b] = [p[i - 1], p[i]], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 0.3) continue; const nx = (-(b[1] - a[1]) / L) * w, nz = ((b[0] - a[0]) / L) * w; mury.push({ a, b, L, h, w }); city.solids.push({ id: 'mur obronny', rings: [[[a[0] - nx, a[1] - nz], [b[0] - nx, b[1] - nz], [b[0] + nx, b[1] + nz], [a[0] + nx, a[1] + nz]]], y0: 0, y1: h }); } } }
  for (const [x, z, r] of [[...SYRENKA, 1.6], [...KILINSKI, 1.7]]) city.solids.push({ id: 'pomnik', rings: [[0, 1, 2, 3, 4, 5, 6, 7].map((k) => [x + Math.cos((k * Math.PI) / 4) * r, z + Math.sin((k * Math.PI) / 4) * r])], y0: 0, y1: 3 });
  // Portale: domy przy Rynku, środek ściany zwróconej do Syrenki.
  const portale = []; for (const k of kam) if (Math.hypot(k.x - SYRENKA[0], k.z - SYRENKA[1]) < 75 && los('p' + k.x) < 0.45) { let naj = null; k.r.forEach((a, i) => { const b = k.r[(i + 1) % k.r.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 7) return; const nx = (b[1] - a[1]) / L, nz = -(b[0] - a[0]) / L, x = (a[0] + b[0]) / 2, z = (a[1] + b[1]) / 2, D = Math.hypot(SYRENKA[0] - x, SYRENKA[1] - z), c = (nx * (SYRENKA[0] - x) + nz * (SYRENKA[1] - z)) / D; if (c > 0.6 && (!naj || D < naj.D)) naj = { D, p: [x + nx * 0.55, z + nz * 0.55, Math.atan2(nx, nz)] }; }); if (naj) portale.push(naj.p); }
  city.starowka = { portale, kam, mury, polacie, barbakan: barb, kated, lat: [], powozy: [[-20, 14, 0.6], [-104, -300, 2.3], [-46, -276, -0.8]] }; return city;
}
// Zamek: ściany skrzydeł sięgają okapu, a płaskie połówki dachu z OSM zastępuje dach dwuspadowy z decor/zamek.js.
const POLACIE = new Set(['w249083901', 'w1111811038', 'w1112121705', 'w1571455277', 'w249083904', 'w1112484276']), HELM = new Set(['w1109014792', 'w1109014791', 'w249083894']);
export const OKAP = 17.4, KALENICA = 23.2;
function zamek(b) { if (POLACIE.has(b.id) || HELM.has(b.id)) return false; b.x = { ...b.x, bal: 0 }; b.e = 1; b.rm = 4; b.rc = 0x93523b; if (b.id === 'w1565617003') { b.y1 = OKAP * 100; delete b.w; b.fl = 4; b.c = 0xcf9a86; } return true; }
// Po ustawieniu mebli: nowoczesne latarnie Starówki zamieniają się na stylowe.
export function latarnie(city) { for (const t of Object.values(city.tiles)) for (const k of ['lamps', 'parkLamps']) { const o = [], L = t[k] ?? []; for (let i = 0; i < L.length; i += 3) if (stare(L[i] / 100, L[i + 1] / 100)) city.starowka.lat.push([L[i] / 100, L[i + 1] / 100, L[i + 2] / 1000]); else o.push(L[i], L[i + 1], L[i + 2]); if (t[k]) t[k] = o; } return city; }
