// Zasady wypożyczania hulajnóg, bez three.js (sprawdza je scripts/najem-test.mjs).
export const NAJEM = { cena: 4, V: 8.35, siega: 1.1, potraca: 2.6 }; // zł za jazdę; najwyższa prędkość w m/s (30 km/h); zasięg ręki w metrach; od jakiej prędkości uderzony człowiek się przewraca
// Ogranicznik jak w prawdziwych hulajnogach na wynajem: przy najwyższej prędkości silnik przestaje ciągnąć.
export const ogranicz = (gaz, v) => gaz * Math.min(1, Math.max(0, (NAJEM.V + 0.35 - v) / 0.7));
// Hulajnoga w zasięgu, na którą gracz mniej więcej patrzy, albo null.
export function przyHulajnodze(rzeczy, me, yaw) { const h = rzeczy.najblizsza(me.x, me.z, me.y, NAJEM.siega); if (!h) return null; const dx = h.x - me.x, dz = h.z - me.z; return -Math.sin(yaw) * dx - Math.cos(yaw) * dz > -0.25 ? h : null; }
