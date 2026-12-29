// Mini samouczek przed pierwszym wyścigiem: sześć rzeczy, każda z jednym przyciskiem. Bez DOM i three.js, więc przechodzi go test.
// ile(J, wejście, stan, dt) → postęp 0–1; stan jest świeży w każdej lekcji.
import { B } from '../../player/gamepad.js';
const { abs, max } = Math, zbiera = (s, tak, dt, ile) => (s.t = tak ? s.t + dt : max(0, s.t - dt * 0.5)) / ile;
export const LEKCJE = [
  { tytul: 'Gaz', pad: [B.RT], klawisze: ['W'], tekst: 'Rozpędź się do 25 km/h.', ile: (J) => (J.v * 3.6) / 25 },
  { tytul: 'Hamulec', pad: [B.LT], klawisze: ['S'], tekst: 'Zatrzymaj się. Im mocniej wciśniesz, tym krócej hamujesz.', ile: (J, w, s) => { s.od ??= max(J.v, 3); if (w.ham > 0.2) s.ham = true; return !s.ham ? 0 : J.v < 1.2 ? 1 : 0.95 * (1 - J.v / s.od); } },
  { tytul: 'Skręt', pad: [B.L3], klawisze: ['A', 'D'], tekst: 'Jedź i wychyl się w bok. Najpierw się kładziesz, potem skręcasz.', ile: (J, w, s, dt) => zbiera(s, J.v > 4 && abs(J.lez) > 0.22, dt, 0.8) },
  { tytul: 'Poślizg', pad: [B.B], klawisze: ['Spacja'], tekst: 'Rozpędź się, skręć i trzymaj. Tył ucieka, a turbo się ładuje.', ile: (J, w, s, dt) => zbiera(s, !!J.slizg, dt, 0.55) },
  { tytul: 'Turbo', pad: [B.X], klawisze: ['Shift'], tekst: 'Masz naładowane. Trzymaj na prostej, a gdy kierownica lata, puść.', start: (J) => J.dodajTurbo(0.6), ile: (J, w, s, dt) => zbiera(s, J.pali, dt, 0.6) },
  { tytul: 'Buch', pad: [B.Y], klawisze: ['Q'], tekst: 'Chmura oślepia tego, kto jedzie za tobą. Po trzecim sam odlatujesz.', ile: (J, w, s) => (J.buchy > s.buchy || J.faza > 0 ? 1 : J.buchT > 0 ? 0.5 : 0) },
];
