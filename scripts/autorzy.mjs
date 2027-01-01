// Strona „Autorzy i licencje” (public/autorzy.html), składana z tabel i opisów w docs/, bo gra pod linkiem musi podawać autorów, a repozytorium jest prywatne. Uruchamia ją `npm run build`.
// Bierze tylko tabele z kolumną autora lub licencji oraz akapity z odnośnikiem; rozdziały robocze (SKIP) i kolumny techniczne (TECH) pomija.
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
const root = new URL('../', import.meta.url), czytaj = (p) => readFileSync(new URL(p, root), 'utf8');
const DOCS = [['modele', 'Modele 3D'], ['modele-aut', 'Pojazdy'], ['spoty-modele', 'Modele na spotach'], ['spoty40-b-modele', 'Posąg'], ['tekstury', 'Tekstury'], ['tekstury-male', 'Tekstury przedmiotów'], ['drzewa', 'Drzewa'], ['szyldy', 'Szyldy i czcionki'], ['witryny', 'Witryny'], ['dzwieki-wyscig', 'Dźwięki wyścigu']];
const SKIP = /odrzucone|^jak |format|krawędzie|odtworzenie|sprawdz|pamięć|co zmieniliśmy/i, TECH = /trójkąty|wymiary|\((KB|MB)\)|punkt|^uwagi$|bok kafla|plików|krawędzie|dlaczego|^klucz$|^id w grze$/i;
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const a = (u, t) => `<a href="${u}" target="_blank" rel="noopener">${t}</a>`;
const md = (s) => esc(s.replace(/<(https?:\/\/[^>]+)>/g, '$1')).replace(/\[([^\]]+)\]\((https?:\/\/(?:[^()\s]|\([^()]*\))+)\)|(https?:\/\/[^\s),;]+)/g, (_, t, u, goly) => (goly ? a(goly, goly.replace(/^https?:\/\//, '')) : a(u, t))).replace(/\[([^\]]+)\]\([^)]*\)/g, '$1').replace(/`([^`]+)`/g, '$1').replace(/\*\*([^*]+)\*\*/g, '$1');
const komorki = (w) => w.trim().replace(/^\||\|$/g, '').split(/(?<!\\)\|/).map((k) => k.trim().replace(/\\\|/g, '|'));
function rozdzial([plik, tytul]) {
  const out = [], W = czytaj(`docs/${plik}.md`).split('\n'); let pomin = false, naglowek = null;
  const daj = (html) => { if (naglowek) { out.push(`<h3>${md(naglowek)}</h3>`); naglowek = null; } out.push(html); };
  for (let i = 0; i < W.length; i++) {
    const w = W[i], h = w.match(/^##+ (.*)/); if (h) { pomin = SKIP.test(h[1]); naglowek = h[1]; continue; } if (pomin || !w.trim() || w.startsWith('#')) continue;
    if (w.startsWith('|')) {
      const t = []; while (i < W.length && W[i].startsWith('|')) t.push(komorki(W[i++])); i--;
      const [g, , ...r] = t; if (!g.some((k) => /^(autor|licencj)/i.test(k))) continue; const K = g.map((k, n) => n).filter((n) => !TECH.test(g[n]));
      daj(`<div class="t"><table><tr>${K.map((n) => `<th>${md(g[n])}</th>`).join('')}</tr>${r.map((x) => `<tr>${K.map((n) => `<td>${md(x[n] ?? '')}</td>`).join('')}</tr>`).join('\n')}</table></div>`);
    } else if (/https?:|CC BY|CC0/.test(w) && !/Tadeusz|\.md/.test(w)) daj(`<p>${md(w.replace(/^[-*] /, ''))}</p>`);
  }
  return `<h2>${tytul}</h2>\n${out.join('\n')}`;
}
const LIC = readdirSync(new URL('docs/licencje/', root)).sort().map((f) => `<details><summary>${f.replace(/\.\w+$/, '')}</summary><pre>${esc(czytaj(`docs/licencje/${f}`))}</pre></details>`).join('\n');
const WSTEP = `<p>Gra powstała z otwartych danych i prac wielu osób. Modele i nagrania zostały na potrzeby gry uproszczone, przycięte i przerobione. Marki, reklamy i postacie w grze są zmyślone.</p>
<h2>Mapa i wysokości</h2><p>${a('https://www.openstreetmap.org/copyright', '© OpenStreetMap contributors')}, licencja ODbL 1.0. Wysokości budynków, dachy, drzewa i teren: ${a('https://www.geoportal.gov.pl', 'GUGiK')}.</p>
<h2>Ruch ludzi</h2><p>The data used in this project was obtained from ${a('http://mocap.cs.cmu.edu', 'mocap.cs.cmu.edu')}. The database was created with funding from NSF EIA-0196217.</p>
<p>100STYLE: Ian Mason, Sebastian Starke, Taku Komura, ${a('https://zenodo.org/records/8127870', 'zenodo.org/records/8127870')}, ${a('https://creativecommons.org/licenses/by/4.0/', 'CC BY 4.0')}, po przeróbce. Universal Animation Library 1 i 2: Quaternius (CC0). Mocap Pack: Anderson Rohr. Microsoft Rocketbox (MIT).</p>
<h2>Nagrania i mieszkańcy</h2><p>${a('/snd/autorzy.txt', 'Autorzy nagrań dźwiękowych')}, ${a('/miasto/licencje.txt', 'modele ludzi i postać gracza')}. Głosy postaci: ElevenLabs. Muzyka akordeonisty na próbkach juskiddink „accordion notes”, ${a('https://freesound.org/s/120715', 'freesound.org/s/120715')}, ${a('https://creativecommons.org/licenses/by/4.0/', 'CC BY 4.0')}, pocięte i przestrojone. Bas: Miles_Thompson (CC0).</p>`;
const html = `<!doctype html>
<html lang="pl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Warszawa 3D: autorzy i licencje</title>
<style>body{margin:0 auto;max-width:1000px;padding:32px 20px 80px;font:16px/1.55 system-ui,sans-serif;color:#1b2430;background:#f7f6f1}h1{font-size:34px;margin:0 0 12px}h2{margin:44px 0 8px}h3{margin:26px 0 6px}a{color:#14397f}.t{overflow-x:auto}table{border-collapse:collapse;width:100%;font-size:14px}th,td{text-align:left;vertical-align:top;padding:6px 12px 6px 0;border-bottom:1px solid #d9d6ca}p{overflow-wrap:anywhere}pre{white-space:pre-wrap;font-size:12px}summary{cursor:pointer;padding:6px 0}</style></head>
<body><p><a href="/">← Wróć do gry</a></p><h1>Autorzy i licencje</h1>
${WSTEP}
${DOCS.map(rozdzial).join('\n')}
<h2>Treści licencji</h2>
${LIC}
</body></html>
`;
writeFileSync(new URL('public/autorzy.html', root), html); console.log(`autorzy.html: ${(html.length / 1024).toFixed(0)} KB, odnośników ${html.match(/<a /g).length}`);
