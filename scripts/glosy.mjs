// Spis kwestii z src/data/glosy → docs/glosy.md (tabela między znacznikami). `node scripts/glosy.mjs --sprawdz` tylko porównuje.
import { readFileSync, writeFileSync } from 'node:fs';
import { LINES, count } from '../src/audio/glosy.js';

const FILE = new URL('../docs/glosy.md', import.meta.url), A = '<!-- spis: początek -->', B = '<!-- spis: koniec -->';
const NAMES = { 'metro.wjazd': 'Metro: wjazd pociągu', 'metro.stacja': 'Metro: stacja', 'metro.nastepna': 'Metro: następna stacja', 'metro.ogolne': 'Metro: komunikaty', 'metro.deska': 'Metro: do deskorolkarza', 'dworzec.pociag': 'Dworzec, część: rodzaj pociągu', 'dworzec.do': 'Dworzec, część: stacja docelowa', 'dworzec.przez': 'Dworzec, część: stacje po drodze', 'dworzec.wjezdza': 'Dworzec, część: wjazd na tor', 'dworzec.odjedzie': 'Dworzec, część: odjazd z toru', 'dworzec.godzina': 'Dworzec, część: godzina', 'dworzec.minuta': 'Dworzec, część: minuty', 'dworzec.krawedz': 'Dworzec, część: krawędź peronu', 'dworzec.wsiadac': 'Dworzec, część: zakończenie odjazdu', 'dworzec.planowo': 'Dworzec, część: planowy odjazd', 'dworzec.opozniony': 'Dworzec, część: opóźnienie', 'dworzec.przepraszamy': 'Dworzec, część: przeprosiny', 'dworzec.ogolne': 'Dworzec: komunikaty', 'pojazd.linia': 'Tramwaje i autobusy, część: linia', 'pojazd.kierunek': 'Tramwaje i autobusy, część: kierunek', 'pojazd.przystanek': 'Tramwaje i autobusy: przystanek', 'pojazd.nastepny': 'Tramwaje i autobusy: następny przystanek', rozmowa: 'Rozmowy', 'reakcja.gleba': 'Reakcje na upadek deskorolkarza', 'reakcja.trik': 'Reakcje na udany trik', 'reakcja.blisko': 'Reakcje na przejazd blisko' };
const cell = (s) => String(s).replace(/\|/g, '\\|'), size = (l) => [...l.mowa].length, all = [...LINES.values()], fmt = (n) => n.toLocaleString('pl-PL');
export function table() {
  const groups = [...new Set(all.map((l) => l.grupa))], out = [];
  for (const g of groups) { const list = all.filter((l) => l.grupa === g); out.push(`### ${NAMES[g] ?? g}`, '', '| Plik | Tekst | Mówca | Wiek | Ton | Znaki |', '|---|---|---|---:|---|---:|', ...list.map((l) => `| \`${l.id}\` | ${cell(l.tekst)}${l.stan === 'szkic' ? ' (szkic)' : ''}${l.mowa !== l.tekst ? `<br>czytaj: ${cell(l.mowa)}` : ''}${l.pl ? `<br>${cell(l.pl)}` : ''} | ${l.kto} | ${[l.wiek].flat().join('–')} | ${l.ton} | ${size(l)} |`), '', `Razem: ${list.length} plików, ${fmt(count(list))} znaków.`, ''); }
  const draft = all.filter((l) => l.stan === 'szkic'), sum = (name, f) => { const l = all.filter((q) => f(q.grupa)); return `| ${name} | ${l.length} | ${fmt(count(l))} |`; };
  out.push('### Suma znaków', '', '| Część | Pliki | Znaki |', '|---|---:|---:|', sum('Metro', (g) => g.startsWith('metro')), sum('Dworzec', (g) => g.startsWith('dworzec')), sum('Tramwaje i autobusy', (g) => g.startsWith('pojazd')), sum('Rozmowy i reakcje', (g) => /^(rozmowa|reakcja)/.test(g)), `| W tym niezatwierdzone szkice | ${draft.length} | ${fmt(count(draft))} |`, `| **Razem** | **${all.length}** | **${fmt(count(all))}** |`);
  return out.join('\n');
}
if (process.argv[1]?.endsWith('glosy.mjs')) {
  const old = readFileSync(FILE, 'utf8'), now = `${old.slice(0, old.indexOf(A) + A.length)}\n\n${table()}\n\n${old.slice(old.indexOf(B))}`;
  if (process.argv.includes('--sprawdz')) { if (now !== old) { console.error('BŁĄD: docs/glosy.md nie zgadza się z danymi; uruchom node scripts/glosy.mjs'); process.exit(1); } console.log('ok  docs/glosy.md zgodne z danymi'); } else { writeFileSync(FILE, now); console.log(`docs/glosy.md: ${all.length} kwestii, ${count()} znaków`); }
}
