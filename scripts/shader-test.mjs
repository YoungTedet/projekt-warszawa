// Komentarz // w tekście shadera kasuje resztę swojej linii. Gdy po sklejeniu linii stoi za nim kod, shader się kompiluje, ale liczy bez tego kodu
// (tak skater z bliska zrobił się czarny). Test przegląda napisy z GLSL we wszystkich plikach src, bez karty graficznej.
import { readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const SRC = fileURLToPath(new URL('../src/', import.meta.url)), GLSL = /\b(vec[234]|mat[34]|varying|uniform|gl_[A-Z]\w+|#include <|smoothstep|texelFetch)\b/;

// Napisy z pliku: [treść, numer linii]. `${…}` zostaje w treści jako §, a napisy zagnieżdżone w nim są osobnymi pozycjami.
export function napisy(js) {
  const out = []; let i = 0, line = 1, last = '';
  const nl = (c) => { if (c === '\n') line++; };
  function text(q) {
    const at = line; let s = ''; i++;
    while (i < js.length && js[i] !== q) {
      if (js[i] === '\\') { s += js[i + 1] === 'n' ? '\n' : js[i + 1]; nl(js[i + 1]); i += 2; continue; }
      if (q === '`' && js[i] === '$' && js[i + 1] === '{') { i += 2; code(true); s += '§'; continue; }
      if (q !== '`' && js[i] === '\n') break;
      nl(js[i]); s += js[i++];
    }
    i++; out.push([s, at]); last = 'x';
  }
  function code(inner) {
    let depth = 0;
    while (i < js.length) {
      const c = js[i];
      if (c === '/' && js[i + 1] === '/') { while (i < js.length && js[i] !== '\n') i++; continue; }
      if (c === '/' && js[i + 1] === '*') { while (i < js.length && !(js[i] === '*' && js[i + 1] === '/')) nl(js[i++]); i += 2; continue; }
      if (c === '"' || c === "'" || c === '`') { text(c); continue; }
      if (c === '/' && (/[=(,:;!&|?{}[+\-*%<>~^]/.test(last) || !last || /\b(return|typeof|case)\s*$/.test(js.slice(Math.max(0, i - 12), i)))) { // wyrażenie regularne
        let set = false; i++; while (i < js.length && js[i] !== '\n' && (set || js[i] !== '/')) { if (js[i] === '\\') i++; else if (js[i] === '[') set = true; else if (js[i] === ']') set = false; i++; } i++; last = 'x'; continue;
      }
      if (inner) { if (c === '{') depth++; else if (c === '}' && depth-- === 0) { i++; return; } }
      nl(c); if (!/\s/.test(c)) last = c; i++;
    }
  }
  code(false); return out;
}

// Kod za komentarzem: przypisanie do varyingu albo instrukcja zakończona średnikiem. Zdanie ze średnikiem lub znakiem równości przechodzi, bo po = ma polskie słowa albo nie kończy się średnikiem.
const KOD = [/\bv[A-Z]\w*(\.\w+)?\s*[-+*/]?=\s*[\w.-]+\s*[;(.*+-]/, /\b[A-Za-z_][\w.[\]]*\s*[-+*/]?=(?!=)[\x20-\x3a\x3c-\x7e]+;/, /\b(discard|break|continue)\s*;/, /\breturn\b[^;]*;/, /\b[A-Za-z_]\w*\([^;]*\)\s*;/, /;\s*\}/];
export function polkniete(js) {
  const zle = [];
  for (const [s, at] of napisy(js)) if (GLSL.test(s)) s.replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, ' ')).split('\n').forEach((l, k) => { const p = l.indexOf('//'); if (p >= 0 && KOD.some((r) => r.test(l.slice(p + 2)))) zle.push([at + k, l.slice(p, p + 150).trim()]); });
  return zle;
}

let bad = 0; const ok = (name, good, info = '') => { console.log(`${good ? 'OK  ' : 'BŁĄD'} ${name}${info ? `: ${info}` : ''}`); if (!good) bad++; };
// Najpierw sam test: ma złapać prawdziwy błąd z wyglad.js, a przepuścić zwykły komentarz.
const wzor = (x) => `const V = \`varying vec2 vMapa; void f(){ float a = 1.; ${x} }\`;`;
ok('łapie połknięte przypisanie', polkniete(wzor('} // materiał się wybrzusza vMapa = uv; vMeta = aMeta.xyz;')).length === 1);
ok('łapie połknięty kod w apostrofach', polkniete("const V = 'uniform float u; // siła c *= u; d = 2.;';").length === 1);
ok('przepuszcza zdanie ze średnikiem', polkniete(wzor('// brzegi rzedną; końce też (0, 1, 0)\n')).length === 0);
ok('przepuszcza komentarz blokowy i nową linię', polkniete(wzor('/* wybrzuszenie */ vMapa = uv; // opis\n vMapa = uv;')).length === 0);
ok('przepuszcza opis ze znakiem równości', polkniete(wzor('// zw = położenie na nośniku; ułamek w vMat.w = koło)\n')).length === 0);
let n = 0, ile = 0;
for (const f of readdirSync(SRC, { recursive: true }).filter((p) => p.endsWith('.js')).sort()) {
  const js = readFileSync(SRC + f, 'utf8'); n++; ile += napisy(js).filter(([s]) => GLSL.test(s)).length; for (const [l, t] of polkniete(js)) ok(`src/${f}:${l}`, false, t);
}
ok('shadery przejrzane', n > 100 && ile > 100, `${n} plików, ${ile} napisów z GLSL`);
if (bad) { console.log(`Błędów: ${bad}`); process.exit(1); }
console.log('Żaden komentarz nie połyka kodu shadera.');

// Dodatki three.js, których nie ma na liście w vite.config.js, serwer deweloperski przygotowuje w trakcie gry i strona przeładowuje się w połowie wczytywania.
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const lista = readFileSync(new URL('../vite.config.js', import.meta.url), 'utf8'), brak = new Set();
  for (const f of readdirSync(SRC, { recursive: true })) if (f.endsWith('.js')) for (const [, p] of readFileSync(SRC + f, 'utf8').matchAll(/['"]three\/addons\/([\w/.-]+)['"]/g)) if (!lista.includes(`'${p}'`)) brak.add(`${p} (${f})`);
  if (brak.size) { console.log(`Dopisz do DODATKI w vite.config.js: ${[...brak].join(', ')}`); process.exitCode = 1; } else console.log('Dodatki three.js są na liście w vite.config.js.');
}
