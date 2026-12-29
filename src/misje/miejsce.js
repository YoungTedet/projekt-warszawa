// Miejsce pierwszej misji: obelisk na placu przed Pałacem („iglica”). Bez three.js, wspólne dla danych miasta, kolizji, deski i obrazu.
// Osie: u od środka obelisku w stronę otwartego placu, w wzdłuż stopnia. Najlepszy murek to dolny stopień od strony placu: przed nim jest najwięcej rozbiegu.
import { OBELISKS, STOPNIE, AXIS } from '../landmarks/pomniki.js';
import { PROP } from '../data/props.js';

const [CX, CZ] = OBELISKS[1], C = Math.cos((AXIS * Math.PI) / 180), S = Math.sin((AXIS * Math.PI) / 180), cm = (v) => Math.round(v * 100), TILE = 200;
export const punkt = (u, w) => [CX + C * u + S * w, CZ + S * u - C * w];
export const naOsie = (x, z) => [(x - CX) * C + (z - CZ) * S, (x - CX) * S - (z - CZ) * C];
export const KAT_W = Math.atan2(-C, S); // kąt patrzenia wzdłuż stopnia (x = cos, z = sin)
export const WYS = STOPNIE[0][1], BRZEG = STOPNIE[0][0]; // wierzch stopnia i odległość jego krawędzi od środka

// Plansza leży na stopniu, gracze siedzą po turecku po jej bokach: Tentacion X od strony ulicy, Oskar naprzeciwko. `u` jest bliżej krawędzi niż ściany, żeby kamera miała miejsce.
export const PLANSZA = { u: 3.56, w: 0 }, SIEDZI = 0.79, ON = { u: PLANSZA.u, w: -SIEDZI }, MY = { u: PLANSZA.u, w: SIEDZI };
export const TELEFON = { u: 3.12, w: -0.36 }; // telefon ze streamem leży obok Tentaciona X, od strony wyższego stopnia
export const STOI = { u: BRZEG + 0.62, w: -0.2 }; // tu staje Oskar, gdy rozmawiają
export const KOLEGA = { u: 6.6, w: 5.6 }; // Jonasz: przy rogu iglicy, poza rozbiegami na murki
export const START = { u: 27, w: 9, yaw: (Math.atan2(-C, S) * 180) / Math.PI }; // ?misja=szachista: na placu, przodem do obelisku
// Ławka, na którą Tentacion X przenosi się po przegranej: na skraju placu, 6 m od murka.
export const LAWKA = { x: 70.56, z: -203.02, a: 2.794 + Math.PI / 2 - Math.PI * 2 };
export const BRYLA = [[PLANSZA.u - 0.45, ON.w - 0.4], [PLANSZA.u + 0.42, ON.w - 0.4], [PLANSZA.u + 0.42, 0.32], [PLANSZA.u - 0.45, 0.32]].map(([u, w]) => punkt(u, w)); // on i plansza dla kolizji

// Krawędź deski, której nie da się jechać, dopóki tam siedzi: oba stopnie od strony placu.
export const zajety = (e) => { const [a, p] = naOsie(e.ax, e.az), [b, q] = naOsie(e.bx, e.bz); return e.y > 0.3 && e.y < 1.2 && Math.abs(a - b) < 0.1 && a > 2.6 && a < 4.4 && Math.max(Math.abs(p), Math.abs(q)) < 4.4; };

// Ławka w danych miasta; musi stanąć przed settle(). `kat` w danych to kierunek długiego boku, przód ławki jest o 90° dalej.
export function lawkaSzachisty(city) {
  const t = city.tiles[`${Math.floor(LAWKA.x / TILE)},${Math.floor(LAWKA.z / TILE)}`]; if (t) (t.props ??= []).push(PROP.BENCH, cm(LAWKA.x), cm(LAWKA.z), Math.round((LAWKA.a - Math.PI / 2) * 1000), 200);
}
export const naszaLawka = (x, z) => Math.hypot(x - LAWKA.x, z - LAWKA.z) < 1.2; // nikt inny na niej nie siada
