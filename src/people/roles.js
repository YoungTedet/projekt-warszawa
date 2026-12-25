// Kim jest pieszy: rola, wiek, tempo i ile miejsca zajmuje. Bez three.js, bo to samo czyta symulacja (walkers.js) i widok (crowd.js).
export const hash = (s, k) => { const v = Math.sin(s * 9127.1 + k * 78.233) * 43758.5453; return v - Math.floor(v); };
const SHARE = [['pair', 0.25], ['kid', 0.04], ['stroller', 0.045], ['dog', 0.06], ['trolley', 0.06], ['sack', 0.08], ['solo', 1]];
// Co trzeci samotny poniżej sześćdziesiątki idzie w parze, żeby na ulicy było z kim rozmawiać. Osób nie przybywa: Walkers ma o tyle mniej wpisów (PAIRED = średnia osób na wpis dawniej / teraz).
const TWO = 0.36, BEFORE = 1.29; export const PAIRED = BEFORE / (BEFORE + SHARE.reduce((s, q) => s - (q[0] === 'solo' ? 0 : q[1]), 1) * 0.85 * TWO); // starszych (0,15) nie łączy, bo mają jeszcze mało rozmów
// r – promień zajętego miejsca, gap – odstęp między idącymi razem (lider i towarzysz stoją po obu stronach punktu z symulacji).
export function roleOf(seed) {
  let q = hash(seed, 3), i = 0; while (q >= SHARE[i][1] && i < SHARE.length - 1) q -= SHARE[i++][1];
  const role = SHARE[i][0] === 'solo' && hash(seed, 2) >= 0.15 && hash(seed, 61) < TWO ? 'pair' : SHARE[i][0], woman = hash(seed, 6) < 0.52, u = hash(seed, 21), v = (hash(seed, 22) + hash(seed, 23)) / 2, family = role === 'kid' || role === 'stroller', old = !family && role !== 'sack' && hash(seed, 2) < 0.15;
  const age = old ? 0.75 + hash(seed, 4) * 0.25 : 0.24 + hash(seed, 5) * (family ? 0.22 : 0.46), hold = role === 'pair' && !old && hash(seed, 16) < 0.35;
  // Prędkość swobodna w m/s: starsi 0,8–1,05, pary i rodziny wolniej niż samotni, kilka osób się spieszy.
  const pace = old ? 0.78 + u * 0.28 : role === 'kid' ? 0.92 + u * 0.2 : role === 'pair' ? 1.02 + v * 0.34 : role === 'stroller' ? 1.02 + v * 0.26 : u < 0.12 ? 1.62 + v * 0.2 : 1.12 + v * 0.44;
  const gap = role === 'pair' ? (hold ? 0.54 : 0.66) : role === 'kid' ? 0.46 : 0;
  return { role, woman, age, old, hold, pace, gap, r: 0.27 + gap / 2 + (role === 'dog' ? 0.2 : role === 'trolley' ? 0.08 : 0), front: role === 'stroller' ? 0.9 : 0 };
}
