// Gdzie i jak duże są znaki zadań w świecie gry. Bez three.js, żeby dało się to sprawdzić w Node (scripts/znaki-3d-test.mjs).
export const ZN = { nad: 2.5, d: 1.7, stala: 18, malej: 0.8, blisko: [2.2, 4.2], zasieg: { q: 300, f: 300, s: 190, b: 130 }, znika: 0.12, pietro: 2.2, obok: 2.4 };
export const jestZadaniem = (m) => m.typ in ZN.zasieg && !m.obszar;
// Zadania o prawie tym samym starcie stoją jedno nad drugim, a nie jedno w drugim. Zwraca piętro każdego punktu.
export function pietra(l) { const p = []; l.forEach((a, i) => { const zajete = new Set(); for (let j = 0; j < i; j++) if (Math.hypot(a.x - l[j].x, a.z - l[j].z) < ZN.obok) zajete.add(p[j]); let k = 0; while (zajete.has(k)) k++; p.push(k); }); return p; }
// Do `stala` metrów znak ma prawdziwą wielkość, dalej rośnie prawie tak szybko, jak maleje w perspektywie. Tuż przy graczu i na końcu zasięgu znika, zamiast przeskakiwać.
export function wielkosc(d, typ) { const Z = ZN.zasieg[typ]; if (d >= Z) return 0; const [a, b] = ZN.blisko; return Math.max(1, d / ZN.stala) ** ZN.malej * Math.min(1, Math.max(0, (d - a) / (b - a)), (Z - d) / (Z * ZN.znika)); }
