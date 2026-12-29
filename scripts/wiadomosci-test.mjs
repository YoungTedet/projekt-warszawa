// Aplikacja „Wiadomości”: wątki, licznik, odpowiedzi i zapis, bez przeglądarki. npm run test:wiadomosci
import assert from 'node:assert/strict';
import { Wiadomosci } from '../src/gracz/wiadomosci.js';
import { N } from '../src/misje/randka/drzewko.js';
const pamiec = () => { const m = {}; return { getItem: (k) => m[k] ?? null, setItem: (k, v) => { m[k] = v; } }; }, M = pamiec(), szybko = () => Promise.resolve();
const W = new Wiadomosci(M, szybko), slyszane = []; W.sluchaj((id, t) => t && slyszane.push(t));
assert.equal(await W.pisz('gracjan', [['on', 'raz'], ['ja', 'co'], ['on', 'dwa']]), true); assert.deepEqual(slyszane, ['raz', 'dwa'], 'dzwonek tylko przy cudzych'); assert.equal(W.ile, 2); assert.equal(W.pisza.gracjan, undefined, 'kropki znikają');
let wybrana = null; W.zapytaj('gracjan', { o: ['a', 'b'], zrob: (i) => { wybrana = i; } }); assert.equal(W.odpowiedz('gracjan', 5), false); assert.equal(W.odpowiedz('gracjan', 1), true); assert.equal(wybrana, 1); assert.equal(W.odpowiedz('gracjan', 1), false, 'odpowiedzieć można raz');
W.przeczytane('gracjan'); assert.equal(W.ile, 0); W.przypomnij('gracjan'); assert.equal(W.ile, 1); assert.equal(slyszane.at(-1), 'dwa');
const po = new Wiadomosci(M, szybko); assert.deepEqual(po.watek('gracjan').l, W.watek('gracjan').l, 'rozmowa przeżywa odświeżenie strony'); assert.equal(po.ile, 1);
const stara = W.pisz('gracjan', [['on', 'x'], ['on', 'y']]); W.ustaw('gracjan', []); assert.equal(await stara, false, 'zaczęcie od nowa przerywa pisanie'); assert.equal(W.watek('gracjan').l.length, 0);
W.dopisz('heniek', [['on', 'halo']]); assert.equal(W.lista[0].id, 'heniek', 'najświeższy wątek na górze'); assert.equal(W.lista[0].imie, 'Heniek, mechanik');
const zly = pamiec(); zly.setItem('warszawa3d.wiadomosci', '{zepsute'); assert.equal(new Wiadomosci(zly).ile, 0);
assert.equal(N.sms.o.length, 3); for (const o of N.sms.o) assert.ok(N[o.n]?.l.length, 'każda odpowiedź prowadzi dalej'); assert.ok(N.sms2.o[0].t);
console.log('Wiadomości: wątki, licznik, odpowiedzi i zapis działają.');
