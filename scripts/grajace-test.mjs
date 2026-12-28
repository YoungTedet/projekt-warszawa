// Krawędzie, które grają pod ślizgiem (src/audio/grajace.js): klawisze po kolei, dzwon raz na końcu belki. node scripts/grajace-test.mjs
import { Grajace, grajace, ton } from '../src/audio/grajace.js';
let zle = 0; const ok = (n, w, i = '') => { console.log(w ? 'OK  ' : 'BŁĄD', n, i); if (!w) zle++; };
const linie = grajace([{ x: 10, z: 20, angle: 90, parts: [{ t: 'wlasny', u: 0, v: 0, rot: 0, linie: [[[-2, 0, 0.5], [2, 0, 0.5], 'klawisze'], [[-2, 3, 0.4], [2, 3, 0.4], 'dzwon'], [[-2, 6, 0.4], [2, 6, 0.4]]] }] }]);
ok('dwie grające krawędzie z trzech', linie.length === 2);
const jazda = (v, bok, od = -2.2, kier = 1) => { const G = new Grajace(linie), l = []; for (let u = od; Math.abs(u) <= 2.2; u += (kier * v) / 60) G.frame({ state: 'grind', x: 10 - bok, z: 20 + u }, (n, g, o = {}) => l.push([n, g, o.rate ?? 1])); G.frame({ state: 'roll' }); return l; };
const wolno = jazda(3, 0), szybko = jazda(9, 0), wstecz = jazda(3, 0, 2.2, -1);
ok('klawisze rosną w stronę końca', wolno.length > 20 && wolno.every((q, i) => !i || q[2] >= wolno[i - 1][2]), `${wolno.length} dźwięków, ${wolno[0][2].toFixed(2)}–${wolno.at(-1)[2].toFixed(2)}`);
ok('w drugą stronę opadają', wstecz.every((q, i) => !i || q[2] <= wstecz[i - 1][2]));
ok('szybki ślizg nie jest głośniejszy niż pojedynczy klawisz', szybko.every((q) => q[1] <= 0.34) && szybko.length > 15, `${szybko.length}`);
ok('dzwon bije raz', jazda(4, 3).length === 1 && jazda(4, 3)[0][0] === 'dzwon'); ok('zwykła krawędź milczy', jazda(4, 6).length === 0); ok('stroi do pentatoniki', Math.abs(ton(5) - 1) < 1e-9);
console.log(`w grze: ${grajace().length} grających krawędzi`); process.exit(zle ? 1 : 0);
