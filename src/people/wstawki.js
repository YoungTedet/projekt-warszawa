// Wstawki: nagrania z własną drogą, wplecione w zwykły marsz. Na czas wstawki pozycję i kierunek pieszego prowadzi nagranie (`tor` w spisie), więc stopy się nie ślizgają; wejście i wyjście wypadają w tym samym momencie kroku, w którym jest chód (`faza`).
// Bez three.js: drogę liczy symulacja (walkers.js), pozę rysuje crowd.js. Klip z „~” to lustro: skręca i podaje rękę w drugą stronę.
import { KLIPY_DODATKOW } from './dodatki.js';

// od, do = klatki nagrania, które wchodzą do gry, dobrane tak, żeby przy przejściu z chodu i do chodu stopa podporowa ślizgała się najmniej (mierzy to scripts/wstawki-okna.mjs); zwrot = po wstawce idzie w przeciwną stronę.
export const WSTAWKI = {
  zawraca: { klip: 'rZawraca3', od: 9, do: 51, zwrot: true }, // nawrót w marszu
  waha: { klip: 'rZawraca', od: 8, do: 87, zwrot: true }, // zwalnia, staje, namyśla się i wraca
  piatka: { klip: 'rPiatka', od: 2, do: 22 }, piatka2: { klip: 'rPiatka2', od: 2, do: 18 }, // dwoje idących z naprzeciwka
};
export const wyczysc = () => { gotowe.clear(); fazy.clear(); }; // dla skryptów dobierających klatki
export const WPLYW = 0.3; // sekundy przechodzenia z chodu do nagrania i z powrotem
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), ease = (k) => k * k * (3 - 2 * k), wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));

const KLIPY = new Map(KLIPY_DODATKOW.map((c) => [c.id, c])), gotowe = new Map();
// Droga wstawki liczona od jej pierwszej klatki: trójki [w przód, w prawo, obrót w lewo] w metrach i radianach.
export function wstawka(co, lustro = false) {
  const k = lustro ? `${co}~` : co; if (gotowe.has(k)) return gotowe.get(k); const w = WSTAWKI[co], c = KLIPY.get(w.klip), T = c.tor, z = lustro ? -1 : 1, o = w.od * 3, t0 = T[o + 2] / 100, C = Math.cos(t0), S = Math.sin(t0), n = w.do - w.od, D = new Float32Array((n + 1) * 3);
  for (let i = 0; i <= n; i++) { const p = (T[o + 3 * i] - T[o]) / 100, b = (T[o + 3 * i + 1] - T[o + 1]) / 100; D[3 * i] = p * C - b * S; D[3 * i + 1] = z * (p * S + b * C); D[3 * i + 2] = z * (T[o + 3 * i + 2] / 100 - t0); }
  const fps = c.n / c.dur, v = (i) => Math.hypot(D[3 * i + 3] - D[3 * i], D[3 * i + 4] - D[3 * i + 1]) * fps, sr = (a, b) => { let s = 0; for (let i = a; i < b; i++) s += v(i); return s / (b - a); };
  const W = { co, id: lustro ? `${w.klip}~` : w.klip, od: w.od, n, D, fps, zwrot: !!w.zwrot, v0: sr(0, 4), v1: sr(n - 4, n) }; gotowe.set(k, W); return W;
}
// Nagranie ma własne tempo; przy wejściu i wyjściu przyspiesza do kroku tej osoby, a w środku idzie tak, jak nagrano.
export const zacznij = (W, x, z, a, v, skala = 1, r0 = null) => ({ W, x, z, a, k: 0, t: 0, skala, r0: r0 ?? clamp(v / (W.v0 * skala), 0.85, 1.35), r1: clamp(v / (W.v1 * skala), 0.85, 1.35), do: null });
const tempo = (q) => { const W = q.W, zostalo = (W.n - q.k) / W.fps; return 1 + (q.r0 - 1) * (1 - ease(Math.min(1, q.t / 0.8))) + (q.r1 - 1) * (1 - ease(Math.min(1, zostalo / 0.8))); };
export const zostalo = (q) => (q.W.n - q.k) / q.W.fps / tempo(q); // sekundy do końca
// Gdzie jest osoba w klatce `k` (ułamkowej): wynik w `out` jako x, z, ang.
export function miejsce(q, k, out) {
  const { D, n } = q.W, i = Math.min(n - 1, Math.floor(k)), f = Math.min(1, k - i), o = 3 * i, w = (j) => D[o + j] + (D[o + j + 3] - D[o + j]) * f, p = w(0) * q.skala, b = w(1) * q.skala; let { x, z, a } = q;
  if (q.do) { const s = ease(Math.min(1, k / q.do.n)); x += q.do.x * s; z += q.do.z * s; a += q.do.a * s; } // para: oboje dochodzą do miejsc, w których dłonie się spotkają
  const C = Math.cos(a), S = Math.sin(a); out.x = x + C * p - S * b; out.z = z + S * p + C * b; out.ang = a - w(2); return out;
}
export function krok(q, dt, out) { q.t += dt; q.k = Math.min(q.W.n, q.k + dt * q.W.fps * tempo(q)); miejsce(q, q.k, out); return q.k >= q.W.n; }

// Dwoje idących z naprzeciwka: [b, c, obrót w lewo] = miejsce drugiej osoby względem pierwszej na początku wspólnego ruchu.
const na = (T, [p, b, k]) => { const C = Math.cos(T.a), S = Math.sin(T.a); return { x: T.x + C * p - S * b, z: T.z + S * p + C * b, a: T.a - k }; };
const P = (() => { const A = KLIPY.get('rPiatka'), w = (c, i) => [0, 1, 2].map((j) => c.tor[3 * i + j] / 100), p = na({ x: 0, z: 0, a: 0 }, w(A, WSTAWKI.piatka.od)), o = na(na({ x: 0, z: 0, a: 0 }, A.para.slice(1).map((v) => v / 100)), w(KLIPY.get('rPiatka2'), WSTAWKI.piatka2.od)), C = Math.cos(p.a), S = Math.sin(p.a), x = o.x - p.x, z = o.z - p.z; return [x * C + z * S, z * C - x * S, p.a - o.a]; })();
export const SPOTKANIE = P[0]; // metry przed pierwszą osobą
// Jeśli oboje stoją mniej więcej tak jak w nagraniu, zwraca ich poprawki do dokładnych miejsc, inaczej null.
export function spotkanie(p, o, lustro, skala = 1) {
  const z = lustro ? -1 : 1, cel = [P[0] * skala, z * P[1] * skala, z * P[2]], C = Math.cos(p.ang), S = Math.sin(p.ang), dx = o.x - p.x, dz = o.z - p.z, przod = dx * C + dz * S, bok = dz * C - dx * S;
  if (Math.abs(przod - cel[0]) > 0.16 || Math.abs(bok - cel[1]) > 0.34) return null; const ideal = na({ x: p.x, z: p.z, a: p.ang }, cel), kat = wrap(o.ang - ideal.a); if (Math.abs(kat) > 0.4) return null;
  const A = { x: 0, z: 0, a: p.ang + kat / 2 }, B = na(A, cel), mx = (p.x + o.x - A.x - B.x) / 2, mz = (p.z + o.z - A.z - B.z) / 2; return [{ x: A.x + mx - p.x, z: A.z + mz - p.z, a: kat / 2, n: 9 }, { x: B.x + mx - o.x, z: B.z + mz - o.z, a: wrap(B.a - o.ang), n: 9 }];
}

// Położenia stóp względem bioder w klatkach chodów i wstawek; zapisuje je nagrania.js przy wczytywaniu, bo potem klatek już nie ma.
export const STOPY = new Map(), SLEDZONE = new Set(Object.values(WSTAWKI).flatMap((w) => [w.klip, `${w.klip}~`]));
export function zapisz(c, k, J) { if (k > c.n) return; let S = STOPY.get(c.id); if (!S) STOPY.set(c.id, (S = new Float32Array((c.n + 1) * 4))); S[4 * k] = J.footL[0]; S[4 * k + 1] = J.footL[2]; S[4 * k + 2] = J.footR[0]; S[4 * k + 3] = J.footR[2]; }
const fazy = new Map(), proba = (S, n, f, j) => { const k = (f - Math.floor(f)) * n, i = Math.min(n - 1, Math.floor(k)), u = k - i; return S[4 * i + j] + (S[4 * i + 4 + j] - S[4 * i + j]) * u; };
// Która stopa stoi na ziemi w klatce `i` wstawki (0 lewa, 1 prawa): ta, która między klatkami przesuwa się mniej.
export function podpora(W, i) {
  const B = STOPY.get(W.id), D = W.D, na = (k, s) => { const C = Math.cos(D[3 * k + 2]), S = Math.sin(D[3 * k + 2]), o = 4 * (W.od + k) + 2 * s, x = B[o], z = B[o + 1]; return [D[3 * k] + C * x + S * z, D[3 * k + 1] + C * z - S * x]; }, d = (s) => { const a = na(i, s), b = na(i + 1, s); return Math.hypot(a[0] - b[0], a[1] - b[1]); }; return d(0) < d(1) ? 0 : 1;
}
// O ile w metrach biodra chodu w fazie `f` są przesunięte względem bioder wstawki, gdy stopa podporowa stoi w tym samym miejscu: [w przód, w prawo]. Dzięki temu przy przejściu stopa się nie ślizga, a przesuwa się tylko tułów.
export function odstep(id, c, W, f, koniec = false) { const A = STOPY.get(id), B = STOPY.get(W.id), i = koniec ? W.n - 1 : 0, s = 2 * podpora(W, i), k = 4 * (W.od + (koniec ? W.n : 0)), g = f / (c.cykle ?? 1); return [0, 1].map((j) => B[k + s + j] - proba(A, c.n, g, s + j)); }
// Faza chodu najbliższa początkowi (albo końcowi) wstawki, osobno dla każdego kroku nagrania (`cykle`), i odległość stóp w tym momencie w metrach. null = klatek jeszcze nie ma. `c` = wpis chodu z CLIPS.
export function faza(id, c, W, koniec = false) {
  const kl = `${id} ${W.id} ${koniec}`; if (fazy.has(kl)) return fazy.get(kl); const A = STOPY.get(id), B = STOPY.get(W.id); if (!A || !B) return null;
  const i = W.od + (koniec ? W.n - 1 : 0), cykle = c.cykle ?? 1, df = (koniec ? W.v1 : W.v0) / W.fps / c.stride, r = [];
  const st = 2 * podpora(W, koniec ? W.n - 1 : 0), ru = 2 - st; // liczy się położenie drugiej stopy względem podporowej
  for (let y = 0; y < cykle; y++) { let best = 1e9, f0 = 0; for (let q = 0; q < 48; q++) { const f = y + q / 48; let s = 0; for (const m of [0, 1]) for (const j of [0, 1]) { const g = (f + m * df) / cykle, o = 4 * (i + m) + j, u = proba(A, c.n, g, st + j) - B[o + st]; s += 0.4 * u ** 2 + (proba(A, c.n, g, ru + j) - B[o + ru] - u) ** 2; } if (s < best) { best = s; f0 = f; } } r.push({ f: f0 + (koniec ? df : 0), blad: Math.sqrt(best / 2) }); }
  fazy.set(kl, r); return r;
}
// Ile brakuje fazie `f` do momentu wejścia: od −0,5 (minął) do 0,5 kroku.
export function doWejscia(id, c, W, f) { const F = faza(id, c, W); if (!F) return null; const n = F.length, y = ((Math.floor(f) % n) + n) % n; let d = F[y].f - y - (f - Math.floor(f)); d -= Math.round(d); return d; }
