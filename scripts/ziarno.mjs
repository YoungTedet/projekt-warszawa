// Stałe losowanie w testach dźwięku. Musi być pierwszym importem, bo część modułów zapamiętuje Math.random przy wczytaniu.
// Bez tego ten sam kod raz przechodził, raz nie: przy ziarnie 4 auto nie staje przed graczem i nie ma na co trąbić, z nagraniami metra i bez nich.
// `ZIARNO=4 node scripts/audio-test.mjs` sprawdza inny przebieg, `ZIARNO=los` prawdziwie losowy.
const z = process.env.ZIARNO ?? '1'; let a = ((Number(z) || 1) * 0x9e3779b1) >>> 0;
if (z !== 'los') Math.random = () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
