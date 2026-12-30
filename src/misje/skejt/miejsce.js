// Miejsca gry w S.K.A.T.E. na betonie Zagrody. Bez three.js. Osie skateparku (u wzdłuż, v w poprzek): src/skate/zagroda.js.
import { toWorld } from '../../skate/zagroda.js';
const { atan2, PI } = Math, kat = (a, b) => atan2(b[1] - a[1], b[0] - a[0]);
export const V = 0.2, OD = -35, DO = -7; // pas do trików: 28 m równego betonu
export const PAS = [toWorld(OD, V), toWorld(DO, V)], [KX, KZ] = [(PAS[1][0] - PAS[0][0]) / (DO - OD), (PAS[1][1] - PAS[0][1]) / (DO - OD)]; // kierunek jazdy
export const RUSZA = OD + 1.5, TRIK = -20.5, STOP = -10.5; // start, środek triku rywala i koniec przejazdu
export const naPasie = (u, v = V) => toWorld(u, v), KURS = atan2(-KX, -KZ); // kierunek jak w fizyce deski
export const metr = (x, z) => (x - PAS[0][0]) * KX + (z - PAS[0][1]) * KZ + OD; // ile metrów wzdłuż pasa
export const HOST = toWorld(-14.5, 3.2), RYWAL = toWorld(-14, 1.75), ROZMOWA = toWorld(-15.3, 1.55), DESKA = toWorld(-16.9, 1.2); // Bolo, rywal obok niego, Oskar i jego deska
export const PATRZY = toWorld(-18.2, 1.25); // gdzie Oskar czeka, gdy jedzie rywal
export const ANG_H = kat(HOST, ROZMOWA), ANG_R = kat(RYWAL, ROZMOWA), WIDOK = toWorld(-20.5, -2);
export const startSkejt = () => { const [x, z] = toWorld(-15.5, -1.2); return [x, z, ((atan2(HOST[0] - x, z - HOST[1]) * 180) / PI + 360) % 360, -2]; };
// Trasa pilota (src/misje/film/pilot.js) z jednym trikiem. ok: ustoi albo nie.
const GLEBY = ['Obrót niedokręcony', 'Deska niezłapana', 'Złapana bokiem'];
export function trasa(t, { ok = true, tempo = 4.4, moc = 0.95, los = Math.random } = {}) {
  return { droga: [naPasie(RUSZA), naPasie(STOP)], tempo, sw: t.sw, triki: [{ s: TRIK - RUSZA, co: t.flip ?? 'ollie', obrot: t.half * (t.sw ? -1 : 1), nollie: t.nollie, moc, gleba: !ok, powod: ok ? null : t.flip ? GLEBY[Math.floor(los() * GLEBY.length)] : GLEBY[0], trik: t }] };
}
