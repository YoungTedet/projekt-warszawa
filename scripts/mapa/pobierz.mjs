// Dane do powiększenia mapy, których nie da się pobrać z chmury: OSM, lokale, wysokości (NMPT) i teren GUGiK, zdjęcia poglądowe z Wikimedia Commons.
// node scripts/mapa/pobierz.mjs <folder>   (folder poza gitem; przerwane pobieranie można wznowić)
// Zdjęcia służą tylko do oglądania przy odtwarzaniu miejsc, nie trafiają do gry.
import { execFile, execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { promisify } from 'node:util';
import { AREA } from '../../config/area.js';
import { createProjection } from '../../src/geo/projection.js';
const F = process.argv[2]?.replace(/\/?$/, '/'), co = process.argv[3]; if (!F) { console.log('użycie: node scripts/mapa/pobierz.mjs <folder> [osm|wysokosci|zdjecia]'); process.exit(1); }
const run = promisify(execFile), root = new URL('../../', import.meta.url), proj = createProjection(AREA.origin), czekaj = (ms) => new Promise((r) => setTimeout(r, ms));
for (const d of ['osm', 'nmpt', 'zdjecia']) mkdirSync(F + d, { recursive: true });
const kolejka = async (L, ile, f) => { const l = [...L.entries()]; await Promise.all(Array.from({ length: ile }, async () => { for (let q; (q = l.shift());) await f(...q); })); };

async function osm() {
  if (existsSync(F + 'osm/osm.json') && existsSync(F + 'osm/shops.json')) return 'osm: już jest';
  execFileSync('node', ['scripts/fetch-osm.mjs'], { cwd: root, stdio: 'inherit' });
  for (const n of ['osm', 'shops']) writeFileSync(`${F}osm/${n}.json`, readFileSync(new URL(`data/raw/${n}.json`, root)));
  return 'osm: gotowe';
}
async function wysokosci() {
  const WCS = 'https://mapy.geoportal.gov.pl/wss/service/PZGIK/', okna = JSON.parse(readFileSync(new URL('scripts/budynki/okna-100.json', root)));
  const url = (usluga, warstwa, b, w, h, format) => `${WCS}${usluga}?SERVICE=WCS&VERSION=1.0.0&REQUEST=GetCoverage&COVERAGE=${warstwa}&CRS=EPSG:2180&BBOX=${b.join()}&WIDTH=${w}&HEIGHT=${h}&FORMAT=${format}`;
  const zad = [['nmt-100.tif', url('NMT/GRID1/WCS/DigitalTerrainModelFormatTIFF', 'DTM_PL-KRON86-NH_TIFF', [636000, 486080, 637800, 487880], 225, 225, 'image/tiff')], ...okna.map((o) => [o.join('_') + '.asc', url('NMPT/GRID1/WCS/DigitalSurfaceModel', 'DSM_PL-EVRF2007-NH', o, 60, 60, 'image/x-aaigrid')])];
  let zle = []; await kolejka(zad, 4, async (i, [plik, u]) => {
    const p = `${F}nmpt/${plik}`; if (existsSync(p)) return;
    for (let k = 0; k < 3; k++) try { await run('curl', ['-sf', '-m', '200', '-o', p + '.tmp', u]); renameSync(p + '.tmp', p); return; } catch { await czekaj(4000); }
    zle.push(plik);
  });
  return `wysokości: ${zad.length - zle.length} z ${zad.length}${zle.length ? ', brak: ' + zle.join(' ') : ''}`;
}
// [id, x, z, promień, zapytanie tekstowe]
const MIEJSCA = [
  ['jablkowscy', 632, -32, 60, 'Dom Towarowy Braci Jabłkowskich Bracka 25'], ['piec-rogow', 625, -75, 60, 'Plac Pięciu Rogów Warszawa'], ['wedel', 613, -169, 50, 'Kamienica Wedla Szpitalna 8 Warszawa'],
  ['chmielna-wsch', 640, -70, 60, 'ulica Chmielna Warszawa Bracka Szpitalna'], ['gorskiego', 665, -215, 60, 'ulica Górskiego Warszawa'], ['warecka', 650, -340, 80, 'ulica Warecka Warszawa'], ['min-finansow', 650, -600, 90, 'Ministerstwo Finansów Świętokrzyska 12 Warszawa'],
  ['mazowiecka', 490, -645, 70, 'ulica Mazowiecka Warszawa kamienice'], ['czackiego', 586, -640, 60, 'ulica Czackiego Warszawa'], ['dabrowskiego', 240, -625, 80, 'Plac Dąbrowskiego Warszawa'], ['ambasada-wloch', 292, -608, 50, 'Ambasada Włoch Warszawa Pałac Szlenkierów plac Dąbrowskiego'],
  ['kredytowa', 350, -660, 70, 'ulica Kredytowa Warszawa'], ['krolewska', 94, -678, 80, 'Centrum Królewska Marszałkowska 142 Warszawa'], ['janasz', -27, -611, 60, 'Pałac Janasza Zielna 49 Warszawa'], ['saski-crescent', -91, -669, 70, 'Saski Crescent Królewska 16'],
  ['graniczna', -200, -652, 80, 'osiedle Za Żelazną Bramą Graniczna Grzybowska Warszawa'], ['grzybowska-pn', -385, -640, 80, 'ulica Grzybowska Warszawa Za Żelazną Bramą'], ['atrium', -697, -646, 80, 'Atrium Centrum Aleja Jana Pawła II 27 Warszawa'], ['krochmalna', -790, -560, 90, 'ulica Krochmalna Warszawa bloki'],
  ['pereca', -800, -160, 80, 'ulica Pereca Warszawa'], ['zelazna', -790, 370, 80, 'ulica Żelazna Warszawa kamienice Chmielna Złota'], ['krongold', -768, 319, 50, 'Kamienica Wolfa Krongolda Złota 83 Warszawa'], ['holiday-inn', -790, 245, 60, 'Holiday Inn Warszawa City Centre Twarda 52'], ['feniks', -795, 150, 70, 'Żelazna 32 Feniks Warszawa Sienna Center'],
  ['starynkiewicza', -740, 680, 90, 'Plac Starynkiewicza Warszawa'], ['dzieciatko', -595, 737, 60, 'Kościół Dzieciątka Jezus Lindleya Warszawa'], ['szpital', -480, 720, 90, 'Szpital Dzieciątka Jezus Lindleya Warszawa'], ['anatomicum', -222, 717, 70, 'Collegium Anatomicum Chałubińskiego 5 Warszawa'], ['hampton', -127, 725, 60, 'Hampton by Hilton Warsaw City Centre Wspólna 72'],
  ['emilii-plater-pd', 70, 720, 80, 'ulica Emilii Plater Warszawa kamienice Hoża Wspólna'], ['hoza-zach', 200, 720, 80, 'ulica Hoża Warszawa kamienice'], ['hoza-srodek', 340, 715, 80, 'ulica Hoża Warszawa Poznańska'], ['poznanska', 430, 715, 60, 'ulica Poznańska Warszawa kamienice'], ['marszalkowska-pd', 575, 710, 80, 'ulica Marszałkowska 72 66 81 Warszawa'],
  ['skorupki', 650, 690, 60, 'ulica Skorupki Warszawa'], ['hoza-wsch', 645, 600, 60, 'ulica Hoża 27 29 Warszawa'], ['wspolna-min', 635, 440, 80, 'Żurawia Wspólna 30 Ministerstwo Rolnictwa Warszawa'], ['zurawia', 635, 335, 60, 'ulica Żurawia Warszawa kamienice'], ['nowogrodzka-wsch', 640, 260, 70, 'ulica Nowogrodzka Warszawa Krucza'], ['jerozolimskie-wsch', 640, 175, 70, 'Aleje Jerozolimskie 25 27 23 Warszawa'], ['widok', 620, 45, 60, 'ulica Widok Warszawa Bracka Puro hotel'],
];
const API = 'https://commons.wikimedia.org/w/api.php', UA = { headers: { 'User-Agent': 'osm-city-sim/1.0' } };
async function pytaj(par) { for (let k = 0; k < 4; k++) try { const r = await fetch(`${API}?${new URLSearchParams({ format: 'json', formatversion: '2', action: 'query', prop: 'imageinfo', iiprop: 'url|extmetadata|size|mime', iiurlwidth: '1000', ...par })}`, UA); if (!r.ok) throw new Error(r.status); return (await r.json()).query?.pages ?? []; } catch { await czekaj(3000 * (k + 1)); } return []; }
async function zdjecia() {
  const spis = {}, czysty = (s) => String(s ?? '').replace(/<[^>]+>/g, '').trim().slice(0, 120); let n = 0;
  for (const [id, x, z, r, q] of MIEJSCA) {
    const g = proj.toGeo(x, z), A = await pytaj({ generator: 'geosearch', ggsnamespace: '6', ggscoord: `${g.lat.toFixed(6)}|${g.lon.toFixed(6)}`, ggsradius: String(r), ggslimit: '40' }), T = await pytaj({ generator: 'search', gsrnamespace: '6', gsrsearch: `${q} filetype:bitmap`, gsrlimit: '12' });
    const rok = (p) => +(/(19|20)\d\d/.exec(p.imageinfo?.[0]?.extmetadata?.DateTimeOriginal?.value ?? '')?.[0] ?? 0), ok = (p) => /jpeg|png/.test(p.imageinfo?.[0]?.mime ?? '') && p.imageinfo[0].width >= 800;
    const ge = A.filter(ok).filter((p) => rok(p) > 2004).sort((a, b) => rok(b) - rok(a)).slice(0, 7), te = T.filter(ok).filter((p) => !rok(p) || rok(p) > 2004).filter((p) => !ge.some((o) => o.title === p.title)).slice(0, 5); spis[id] = [];
    for (const [i, p] of [...ge, ...te].entries()) {
      const w = p.imageinfo[0], m = w.extmetadata ?? {}, plik = `${id}-${i}.jpg`, cel = `${F}zdjecia/${plik}`;
      if (!existsSync(cel)) { for (let k = 0; k < 3; k++) { const res = await fetch(w.thumburl ?? w.url, UA).catch(() => null); if (res?.ok) { writeFileSync(cel, Buffer.from(await res.arrayBuffer())); n++; break; } await czekaj(4000 * (k + 1)); } await czekaj(350); }
      spis[id].push({ plik, skad: i < ge.length ? 'miejsce' : 'szukanie', tytul: p.title, rok: rok(p), autor: czysty(m.Artist?.value), licencja: czysty(m.LicenseShortName?.value), strona: w.descriptionurl });
    }
    writeFileSync(F + 'zdjecia/spis.json', JSON.stringify(spis, null, 1));
  }
  return `zdjęcia: pobrane ${n}`;
}
const Z = { osm, wysokosci, zdjecia }; const wyn = await Promise.allSettled(Object.entries(Z).filter(([k]) => !co || k === co).map(([, f]) => f())); for (const w of wyn) console.log(w.status === 'fulfilled' ? w.value : `BŁĄD: ${w.reason}`);
