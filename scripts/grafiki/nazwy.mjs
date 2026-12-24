// Szuka w src/ nazw grafik, których nie ma już w atlasie: gra nie zgłasza błędu, tylko wiesza losowy plakat. Uruchom po usunięciu pola: node scripts/grafiki/nazwy.mjs
// Usuniętą nazwę dopisz do DAWNE. Wyjątki to słowa użyte w innym znaczeniu.
import fs from 'node:fs'; import { fileURLToPath } from 'node:url';
const D = await import('../../src/data/grafiki.js'), DAWNE = new Set('jazz lalka beton bieg neony cien hamlet stacja szklanka krzeslo koncert sasiedzi parawan dlaczego skarpa lipowa sasiad kot nocjazda bistro spritz rzeczy lody2 pizza2 warzywa2 filizanki urlop wesele meble dzialka karp opony szynka gala piwnica nocny szum krew katar patrza repertuar pietro pieczywo telefonistka tramwaj piwonie zakole edzialka eplaza enoc noc echo wiatr projektor liscie oko rogalik bursztyn wisla teatr laka tatry opera baltyk rower ksiazki krem2 buty2 wlosy2 kwiaty2 zegary warzywa kawa2 moda2 gazetka'.split(' ')), WYJATKI = ['underground/druk.js pieczywo', 'world/facade.js ksiazki'], SRC = fileURLToPath(new URL('../../src/', import.meta.url)); // pieczywo = rodzaj sklepu, ksiazki w facade.js = zdjęcie tw_ksiazki
let zle = 0; const blad = (...a) => { zle++; console.log(...a); };
for (const f of fs.readdirSync(SRC, { recursive: true })) {
  if (!f.endsWith('.js') || f.endsWith('data/grafiki.js')) continue; const t = fs.readFileSync(SRC + f, 'utf8'); if (!/foto|data\/grafiki/.test(t)) continue;
  for (const m of t.matchAll(/'([a-z]+\d?)'/g)) if (DAWNE.has(m[1]) && !D.CELLS[m[1]] && !WYJATKI.includes(`${f} ${m[1]}`)) blad(f, t.slice(0, m.index).split('\n').length, m[1]);
  for (const m of t.matchAll(/'((?:pa|ps|wi|hi|bn|bz|le|dc|zn)_[a-z]+\d?)'/g)) if (!D.CELLS[m[1]]) blad(f, m[1]);
}
const uzyte = [...D.PINS.map((p) => p[2]), ...D.DOL.map((p) => p[2]), ...Object.values(D.MIEJSCA), ...D.DOMY, ...D.PODOBNE.flat(), ...Object.keys(D.STRIP), ...Object.keys(D.SIDE), ...Object.keys(D.MID), ...Object.keys(D.TYLKO_TU), ...Object.keys(D.KARTKI_TYLKO ?? {})];
for (const n of new Set(uzyte)) if (!D.CELLS[n]) blad('src/data/grafiki.js', n);
console.log(zle ? `nieznane nazwy: ${zle}` : 'Grafiki: wszystkie nazwy są w atlasie'); process.exitCode = zle ? 1 : 0;
