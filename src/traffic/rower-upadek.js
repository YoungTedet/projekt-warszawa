// Wywrotka kogoś, kto jedzie na rowerze albo hulajnodze i w kogo wjechał gracz. Sama logika, bez three.js (scripts/rower-upadek-test.mjs).
// Wspólna dla ruchu ulicznego (`sim.bikes`), chłopaka „na brokuła” i scenki 204: wszystkie te pojazdy są w `sim.kolowe` i mają pola z BIKE.
// Ciało, wstawanie i złość daje odskok.js (`knock`, `lezy`), tak jak u pieszych; tutaj jest tylko pojazd i to, co człowiek robi z nim potem.
// Etapy (`b.upadek.etap`): `pada` (leży, wstaje, złości się), `idzie` (do pojazdu), `podnosi`, `ustawia` (obraca go wzdłuż drogi), `wsiada`; potem `b.upadek` wraca do null i jedzie dalej.
import { hash } from '../people/roles.js';
import { turn } from './network.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), ease = (t) => { const k = clamp(t, 0, 1); return k * k * (3 - 2 * k); };
// lezy: przechył leżącego [rower, hulajnoga] (opiera się na kierownicy i pedale albo podeście, więc nie leży płasko); up: o ile podest podnosi hulajnogę [zwykłą, dużą]; tarcie m/s²; pieszo, deska: najmniejsza prędkość gracza, od której przewraca; zblizenie: najmniejsza prędkość zderzenia; daleko: stąd stan się czyści
export const WYWROTKA = { lezy: [1.2, 1.15], up: [0.035, 0.065], tarcie: 5, pieszo: 2.3, deska: 1, zblizenie: 1.2, daleko: 120, podnosi: 1.75, wsiada: 0.9, bok: 0.5 };
// Rowerzysta dla odskok.js i siatki pieszych. `dress` (postać na ekranie) i `tall` ustawia widok.
const jezdziec = (seed) => ({ id: -1, seed, x: 1e6, y: 0, z: 1e6, ang: 0, v: 0, live: true, gap: 0, wide: 0, r: 0.3, go: false, old: false, tall: 1, leap: null, dress: null, carry: null, scared: 0, zgubil: false });
// Wszystkie pola od razu. `kto` = jeździec, `luz` = po wywrotce wraca na swój tor bez szarpnięcia, `up` = uniesienie leżącego, `y` = wysokość podłoża.
const BIKE = { id: 0, scooter: false, seed: 0.5, pace: 0.5, x: 1e6, y: 0, z: 1e6, edge: null, next: null, s: 0.5, ang: 0.5, v: 0.5, off: 0.5, roll: 0.5, crank: 0.5, stuck: 0.5, onRoad: false, lean: 0, steer: 0, up: 0, luz: false, upadek: null, kto: null, brokul: false, wlasny: false, size: 1, stand: 0, debt: 0, look: 0, sight: false };
export const pojazd = (o) => ({ ...BIKE, ...o, kto: jezdziec(o.seed) });
// Jezdnia albo tor razem z pasami i przejazdem: `walkers.wet()` uważa pasy za suche, a auta muszą tu poczekać.
export const naJezdni = (sim, x, z) => sim.walkers.ground.at(x, z, 0.2, false) !== 0;
const strefa = (b) => ({ x: 1e6, z: 1e6, y: b.y, ang: 0, v: 0, r: 0.45, spot: true, host: b, id: -1, gap: 0, wide: 0, go: false, live: true });

// Gracz dotknął pojazdu `b`. `v` = { x, z } prędkość gracza, `rag` = bezwładny upadek skatera albo null. Zwraca true, gdy jadący się przewrócił.
export function przewroc(sim, b, me, v, deska, rag = null) {
  const F = sim.walkers.fright, P = b.kto; if (b.upadek || !b.edge || b.x > 9e5 || !F.swiat) return false;
  const c = Math.cos(b.ang), s = Math.sin(b.ang), sp = Math.hypot(v.x, v.z), k = clamp((me.x - b.x) * c + (me.z - b.z) * s, -0.75, 0.75); let nx = b.x + c * k - me.x, nz = b.z + s * k - me.z; const d = Math.hypot(nx, nz); if (d > 0.05) { nx /= d; nz /= d; } else { nx = sp > 0.1 ? v.x / sp : c; nz = sp > 0.1 ? v.z / sp : s; }
  const moc = (v.x - c * b.v) * nx + (v.z - s * b.v) * nz; if (sp < (deska ? WYWROTKA.deska : WYWROTKA.pieszo) || moc < WYWROTKA.zblizenie) return false;
  const u = hash(b.seed, 81 + Math.floor(sim.time)), hv = clamp(moc, 1.5, 9), ux = v.x / sp, uz = v.z / sp, bok = uz * c - ux * s, strona = Math.abs(bok) > 0.15 ? Math.sign(bok) : Math.abs(b.lean) > 0.05 ? Math.sign(b.lean) : u < 0.5 ? -1 : 1;
  Object.assign(P, { x: b.x, y: b.y, z: b.z, ang: b.ang, v: b.v, leap: null }); const L = F.knock(P, { v: hv, ux, uz, x: me.x, z: me.z, rag }); if (!L) return false;
  if (naJezdni(sim, b.x, b.z)) { L.zly = Math.min(L.zly, 2.6); L.acts = L.acts.filter((q) => q[1] < 1.6).map(([n, a, e]) => [n, a, Math.min(e, 2.4)]); } // na jezdni złości się krótko
  b.upadek = { etap: 'pada', t: 0, et: 0, L, strona, lv: 1.2 + 0.3 * Math.abs(bok) * hv, vx: c * b.v * 0.5 + ux * hv * 0.18, vz: s * b.v * 0.5 + uz * hv * 0.18, om: (u < 0.5 ? -1 : 1) * (0.5 + 0.28 * hv), kolo: Math.max(b.v, 1.5), droga: [], cel: 0, z0: null, kola: [strefa(b), strefa(b)] };
  b.v = 0; b.stuck = 0; b.onRoad = false; F.goscie.push(P, ...b.upadek.kola); miejsce(b); return true;
}
// Dwa koła zajętego miejsca: leżący pojazd sięga w bok, stojący nie.
function miejsce(b) { const c = Math.cos(b.ang), s = Math.sin(b.ang), h = 0.5 * Math.sin(b.lean); b.upadek.kola.forEach((q, i) => { const u = i ? 0.5 : -0.45; q.x = b.x + c * u - s * h; q.z = b.z + s * u + c * h; q.ang = b.ang; }); }
// Punkt w osiach pojazdu: u do przodu, w w prawo.
const punkt = (b, u, w) => [b.x + Math.cos(b.ang) * u - Math.sin(b.ang) * w, b.z + Math.sin(b.ang) * u + Math.cos(b.ang) * w];
const wolny = (sim, b, x, z, ang) => { const c = Math.cos(ang) * 0.6, s = Math.sin(ang) * 0.6; return !sim.blocked(x + c, z + s, b.y) && !sim.blocked(x - c, z - s, b.y) && !sim.blocked(x, z, b.y); };

// Najbliższy punkt drogi (tego samego odcinka albo następnego): stąd rusza dalej.
export function naDrodze(b) {
  let best = null, top = 1e9; const q = {}; for (const e of [b.edge, b.next]) if (e) for (let i = 0, n = Math.max(1, Math.ceil(e.length / 0.25)); i <= n; i++) { const s = (i / n) * e.length; e.point(s, e.off, q); const d = Math.hypot(q.x - b.x, q.z - b.z); if (d < top - 1e-6) { top = d; best = { e, s, ang: q.ang, x: q.x, z: q.z }; } }
  best.s = clamp(best.s + (b.x - best.x) * Math.cos(best.ang) + (b.z - best.z) * Math.sin(best.ang), 0, best.e.length); return best;
}
// Koniec wywrotki. `daleko` = nikt nie patrzy: pojazd od razu staje na swoim torze.
export function koniec(sim, b, daleko) {
  if (!b.upadek) return; const P = b.kto, F = sim.walkers.fright, D = naDrodze(b); F.goscie = F.goscie.filter((o) => o !== P && o.host !== b); b.upadek = null; P.leap = null; P.x = P.z = 1e6; if (D.e !== b.edge) { b.edge = D.e; b.next = sim.nextLane(D.e); }
  const a = D.e.point(D.s, 0), o = D.e.point(D.s, 1); b.s = D.s; if (daleko) { b.x = D.x; b.z = D.z; b.ang = D.ang; b.off = D.e.off; b.crank = 0; } else { b.off = (b.x - a.x) * (o.x - a.x) + (b.z - a.z) * (o.z - a.z); b.luz = true; }
  b.v = 0; b.stuck = 0; b.lean = b.up = b.steer = 0;
}

export function krok(sim, b, dt) {
  const U = b.upadek, P = b.kto, F = sim.walkers.fright, G = sim.player, W = WYWROTKA; U.t += dt; U.et += dt;
  if (U.t > 1 && Math.hypot(b.x - G.x, b.z - G.z) > W.daleko && !sim.seen(b.x, b.z)) { koniec(sim, b, true); return; }
  if (P.leap && P.leap !== U.L) { U.L = P.leap; etap(U, 'pada'); U.lv = Math.max(U.lv, 1); } // gracz wjechał w niego drugi raz: pojazd znów upada
  if (U.etap === 'pada') { lezacy(sim, b, U, dt); F.lezy(P, 'leap', U.L, dt); if (!P.leap) { U.L.stage = 'wraca'; U.L.t = 0; etap(U, 'idzie'); U.droga = trasa(b, U); } }
  else {
    const M = U.L.c, m = -U.strona; U.L.t += dt; U.L.v = U.L.skret = 0; M.y += (b.y - M.y) * Math.min(1, dt * 3); toczy(b, U, dt); if (U.etap !== 'idzie') b.crank += clamp(turn(b.crank, 0), -2.5 * dt, 2.5 * dt); // lewy pedał do przodu, jak na postoju
    if (U.etap === 'idzie') { const c = U.droga[0]; if (!c || U.et > 14) etap(U, 'podnosi'); else if (idz(U, M, c[0], c[1], G, dt)) U.droga.shift(); }
    else if (U.etap === 'podnosi') { // staje od strony kół, schyla się i ciągnie pojazd do siebie
      obroc(U, M, b.ang + (U.strona * Math.PI) / 2, 3.2, dt); const k = ease((U.et - 0.8) / 0.8); b.lean = U.strona * (W.lezy[+b.scooter] * (1 - k) - 0.05 * k); b.up = b.scooter ? W.up[+b.brokul] * (1 - k) : 0; b.steer *= Math.exp(-dt * 4 * k); if (U.et > W.podnosi) { U.cel = naDrodze(b).ang; etap(U, 'ustawia'); }
    } else if (U.etap === 'ustawia') { // prowadzi pojazd dookoła i staje obok, twarzą w kierunku jazdy
      const a = turn(b.ang, U.cel), v = clamp(a * 3, -1.3, 1.3) * Math.min(1, U.et * 2) * dt; b.ang += v; obroc(U, M, b.ang, 3.4, dt); const [x, z] = punkt(b, 0.05, 0.42 * m), k = 1 - Math.exp(-dt * 6), dx = (x - M.x) * k, dz = (z - M.z) * k; M.x += dx; M.z += dz; U.L.v = Math.hypot(dx, dz) / Math.max(dt, 1e-3);
      if ((Math.abs(a) < 0.03 && Math.abs(turn(M.ang, b.ang)) < 0.06 && U.et > 0.6) || U.et > 5) { etap(U, 'wsiada'); U.z0 = [M.x, M.z, M.ang]; }
    } else { const k = ease(U.et / W.wsiada); M.x = U.z0[0] + (b.x - U.z0[0]) * k; M.z = U.z0[1] + (b.z - U.z0[1]) * k; M.ang = U.z0[2] + turn(U.z0[2], b.ang) * k; b.lean = -0.05 * U.strona * (1 - k); if (U.et >= W.wsiada) { koniec(sim, b, false); return; } }
    Object.assign(P, { x: M.x, y: M.y, z: M.z, ang: M.ang, v: U.L.v });
  }
  miejsce(b);
}
const etap = (U, e) => { U.etap = e; U.et = 0; };
const toczy = (b, U, dt) => { U.kolo *= Math.exp(-dt * (U.etap === 'pada' ? 0.55 : 1.6)); if (U.kolo > 0.03) b.roll = (b.roll + (U.kolo * dt) / (b.scooter ? 0.113 : 0.345)) % 6283.1853; }; // koła kręcą się jeszcze w powietrzu
// Pojazd przewraca się, sunie z tarciem i obraca; ściana go zatrzymuje.
function lezacy(sim, b, U, dt) {
  const max = WYWROTKA.lezy[+b.scooter]; toczy(b, U, dt); let q = b.lean * U.strona; U.lv += 9 * Math.sin(Math.max(0.12, q + 0.12)) * dt; q += U.lv * dt; if (q >= max) { q = max; U.lv = U.lv > 0.7 ? -0.22 * U.lv : 0; } b.lean = q * U.strona; const lezy = clamp(q / max, 0, 1); b.up = b.scooter ? WYWROTKA.up[+b.brokul] * ease(lezy) : 0; b.steer += (0.35 * U.strona - b.steer) * Math.min(1, dt * 5);
  b.crank += clamp(turn(b.crank, U.strona > 0 ? Math.PI / 2 : -Math.PI / 2), -6 * dt, 6 * dt); // pedał od strony ziemi idzie w górę, bo inaczej wbiłby się w chodnik
  // Ciało, które upadło na pojazd, odsuwa go na bok, żeby człowiek nie leżał w ramie.
  if (U.et < 2.5 && U.et > 0.35) { const c = Math.cos(b.ang), s = Math.sin(b.ang), dx = U.L.c.x - b.x, dz = U.L.c.z - b.z, u = dx * c + dz * s, w = (dz * c - dx * s) * U.strona; if (Math.abs(u) < 1.1 && w > -0.35 && w < 1.35) { const k = 5 * dt * U.strona; U.vx += s * k; U.vz -= c * k; } }
  let v = Math.hypot(U.vx, U.vz); if (v > 0) { const w = Math.max(0, v - WYWROTKA.tarcie * (0.35 + 0.65 * lezy) * dt) / v; U.vx *= w; U.vz *= w; v *= w; } U.om *= Math.exp(-dt * (0.8 + 2.4 * lezy)); if (v < 0.05 && Math.abs(U.om) < 0.05) { U.vx = U.vz = U.om = 0; return; }
  const x = b.x + U.vx * dt, z = b.z + U.vz * dt, a = b.ang + U.om * dt; if (wolny(sim, b, x, z, a) || !wolny(sim, b, b.x, b.z, b.ang)) { b.x = x; b.z = z; b.ang = a; } else { U.vx *= -0.2; U.vz *= -0.2; U.om *= -0.3; }
}
// Droga do pojazdu: z drugiej strony niż ta, na której leży kierownica, a jeśli trzeba, dookoła koła.
function trasa(b, U) {
  const M = U.L.c, m = -U.strona, c = Math.cos(b.ang), s = Math.sin(b.ang), dx = M.x - b.x, dz = M.z - b.z, u = dx * c + dz * s, w = (dz * c - dx * s) * m, out = [], k = u < 0 ? -1.2 : 1.3; if (w < 0.25) { if (Math.abs(u) < 1.15 && w < -0.1) out.push(punkt(b, k, w * m)); out.push(punkt(b, k, 0.4 * m)); } out.push(punkt(b, 0.1, WYWROTKA.bok * m)); return out;
}
function obroc(U, M, ku, tempo, dt) { const w = turn(M.ang, ku), v = clamp(w * 5, -tempo, tempo) * dt; M.ang += v; U.L.skret = v / Math.max(dt, 1e-3); return w; }
function idz(U, M, x, z, G, dt) {
  const dx = x - M.x, dz = z - M.z, d = Math.hypot(dx, dz); if (d < 0.05) return true; const w = obroc(U, M, Math.atan2(dz, dx), 3.4, dt); if (U.et < 6 && Math.abs((G.y || 0) - M.y) < 1.5 && Math.hypot(M.x + (dx / d) * 0.45 - G.x, M.z + (dz / d) * 0.45 - G.z) < 0.5) return false; // gracz stoi na drodze: chwilę czeka
  const v = Math.min(1.35, 0.25 + d * 2.4, d / Math.max(dt, 1e-3)) * clamp(Math.cos(w) * 1.3, 0, 1); M.x += (dx / d) * v * dt; M.z += (dz / d) * v * dt; U.L.v = v; return d < 0.06;
}
