// Mini samouczek przed pierwszym wyścigiem: siedem prób, każda z jednym przyciskiem. Bez DOM i three.js, więc przechodzi go test.
// ile(J, wejście, stan, dt) → postęp 0–1; stan jest świeży w każdej lekcji. pokaz: co widać po zaliczeniu i jak długo, koniec(J) sprząta.
import { B } from '../../player/gamepad.js';
import { BUCH } from './jazda.js';
const { abs, max, min } = Math, zbiera = (s, tak, dt, ile) => (s.t = tak ? s.t + dt : max(0, s.t - dt * 0.5)) / ile;
export const LEKCJE = [
  { tytul: 'Gaz', pad: [B.RT], klawisze: ['W'], tekst: 'Rozpędź się do 25 km/h.', ile: (J) => (J.v * 3.6) / 25 },
  { tytul: 'Hamulec', pad: [B.LT], klawisze: ['S'], tekst: 'Zatrzymaj się. Im mocniej wciśniesz, tym krócej hamujesz.', ile: (J, w, s) => { s.od ??= max(J.v, 3); if (w.ham > 0.2) s.ham = true; return !s.ham ? 0 : J.v < 1.2 ? 1 : 0.95 * (1 - J.v / s.od); } },
  { tytul: 'Skręt', pad: [B.L3], klawisze: ['A', 'D'], tekst: 'Jedź i wychyl się w bok. Najpierw się kładziesz, potem skręcasz.', ile: (J, w, s, dt) => zbiera(s, J.v > 4 && abs(J.lez) > 0.22, dt, 0.8) },
  { tytul: 'Poślizg', pad: [B.B], klawisze: ['Spacja'], tekst: 'Rozpędź się, skręć i trzymaj. Tył ucieka, a turbo się ładuje.', ile: (J, w, s, dt) => zbiera(s, !!J.slizg, dt, 0.55) },
  { tytul: 'Turbo', pad: [B.X], klawisze: ['Shift'], tekst: 'Masz naładowane. Trzymaj na prostej, a gdy kierownica lata, puść.', start: (J) => J.dodajTurbo(0.6), ile: (J, w, s, dt) => zbiera(s, J.pali, dt, 0.6) },
  // Buch ma dwie próby: najpierw widać, co robi temu z tyłu (podglad: kamera patrzy wstecz, a Oliwier wjeżdża w chmurę), potem faza po trzecim na własnej skórze.
  { tytul: 'Buch', pad: [B.Y], klawisze: ['Q'], tekst: 'Weź bucha w czasie jazdy. Doładuje turbo, ale przez chwilę trzymasz kierownicę jedną ręką.', start: (J) => { J.buchPo = 0; }, ile: (J, w, s) => (J.buchy > s.buchy || J.faza > 0 ? 1 : J.buchT > 0 ? 0.5 : 0), pokaz: { sek: 3.8, podglad: true, tekst: 'Zostawiasz chmurę. Kto w nią wjedzie, nic nie widzi i zwalnia. Oliwier robi to samo tobie.' } },
  { tytul: 'Trzeci buch', pad: [B.Y], klawisze: ['Q'], tekst: 'Bierz dalej, aż będą trzy. Po trzecim masz fazę: obraz pływa, a kierownica słucha z opóźnieniem.', start: (J) => { J.buchPo = 0; }, ile: (J) => (J.faza > 0 ? 0.7 + (BUCH.faza - J.faza) / 12 : (0.7 * (J.buchy + (J.buchT > 0 ? 0.5 : 0))) / BUCH.doFazy), pokaz: { sek: 4, tekst: 'Majka: „W wyścigu dwa buchy pomagają. Trzeci bierz tylko, jak masz duży zapas”.' }, koniec: (J) => { J.faza = min(J.faza, 1.6); J.buchy = 0; } },
];
