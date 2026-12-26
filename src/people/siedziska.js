import { benchBack } from '../data/props.js';
import { spod } from './grubosc.js';

// Jak siedzieć na meblach miasta; te same liczby sprawdza scripts/sit-test.mjs na siatkach.
export const CHAIR = { r: 0.735, up: 0.015 }; // krzesło kawiarniane: odległość bioder od środka stolika i podniesienie
// Kąt patrzenia i cofnięcie bioder od osi ławki. Ławka z oparciem ma przód zawsze po stronie lokalnej osi +z; na niskiej siedzi się z dowolnej strony (`flip`).
export function benchSeat(p, flip = false) { const back = benchBack(p.x, p.z, p.len), side = back || !flip ? 1 : -1; return { side, back, a: p.a + (side * Math.PI) / 2, deep: back ? 0.062 : 0.06 }; }
// Podniesienie osoby o wzroście `tall`: biodra na siedzisku 45 cm. Dziecku nogi wiszą; u dorosłych różnicę wzrostu dzielą biodra i stopy, żeby stopy stały na ziemi. Grubsze albo cieńsze spodnie i pośladki (`spod`) wyrównujemy w 40%, reszta to ugięcie ciała i ubrania.
export const seatLift = ({ tall, age, osoba }) => 0.45 * (1 - tall) * (age < 0.2 ? 1 : tall < 1 ? 0.54 : 0.8) - (spod(osoba) - 0.445) * 0.4 * tall;
