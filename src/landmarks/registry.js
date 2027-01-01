// Rejestr landmarków. Ręczny model = jeden plik + jeden wpis w MODELS; zastępuje wskazane grupy z OSM.
import { przerwyFangora } from './fangora.js';
import { autoGrat, zwolnijLokal } from './autograt.js';
import { baked, zwolnijBaked } from './baked.js';
import { Places } from '../audio-places.js';
import { rozlej } from '../data/kaluze.js';
import palacKultury, { clearPalac } from './palac-kultury.js';
import { zachod } from './palac-zachod.js';
import muzeumSztuki from './muzeum-sztuki.js';
import { rotunda, rotundaWall, cepelia, EAST, plantRondo } from './marszalkowska.js';
import zlota44 from './zlota-44.js';
import intercontinental from './intercontinental.js';
import zloteTarasy from './zlote-tarasy.js';
import dworzecCentralny, { furnishDworzec, taxiRank } from './dworzec-centralny.js';
import { WEST, arcadeSolids } from './skorki.js';
import metro from './metro.js';
import { furnishMetro } from './metro-centrum.js';
import { edgeLawns } from '../data/lawns.js';
import { plantCity } from '../data/rabaty.js';
import { digStairs } from './schody.js';
import { settle, freeWalls } from '../data/placement.js';
import { lawkaSzachisty } from '../misje/miejsce.js';
import { dosadzDrzewa } from '../data/drzewa.js';
import { byDoor } from './wejscia.js';
import { PROP } from '../data/props.js';
import ilmet from './ilmet.js';
import { OBWOD, trimObwod } from './obwod.js';
import wiadukt, { deckSolids, deckRails, isDeckRoad } from './wiadukt.js';

import { hasZagroda, LAMPS, toWorld, toLocal } from '../skate/zagroda.js';
import { CANDELABRA, clearTribune } from './muzeum-sztuki.js';
import { digPatelnia } from './patelnia.js';
import { digUnderground } from '../underground/dig.js';
import spotMurek, { clearSpot, spotSolids } from './spot-murek.js';
import { clearSpoty, spotySolids } from './spoty.js';
import { furnishTeatr } from './palac-teatr.js';
import { zbudujZjazd } from './zjazd.js';
import { placGrzybowski } from './plac-grzybowski.js';
import { furnishPlac } from './plac-meble.js';
import { furnishPalacPlac } from './palac-plac.js';
import { furnishSpotyPalacu } from './palac-spoty.js';
import { furnishFilmy } from './filmy.js';
import { ogrodZlota } from './zlota.js';
import { furnishPasaz } from './pasaz-wiecha.js';
import { furnishTarasy } from './tarasy-plac.js';
import { furnishKino } from './kino-odlot.js';
import { furnishZnaki, ustawKamery } from './znaki.js';
import { KWARTAL } from './kwartal.js';
import { furnishYards } from '../data/podworka.js';
import { zielna, vaultSolids } from './zielna.js';
import { SRODMIESCIE, mastSolids } from './srodmiescie.js';
import { masztSolids } from './maszty.js';
import { lessi, lessiSolids } from './lessi.js';
import { pkpSrodmiescie } from './srodmiescie-pkp.js';
import { kosciolGrzybowski, kratySolids } from './kosciol-grzybowski.js';
import { OKOLICA, okolicaGrzybowski } from './okolica-grzybowski.js';
import { PAS, pas100, kosciolLindleya } from './pas100.js';
import { openGates } from '../data/bramy.js';

export const MODELS = [spotMurek, palacKultury, muzeumSztuki, rotunda, cepelia, zlota44, intercontinental, zloteTarasy, dworzecCentralny, wiadukt, ilmet, metro, ...KWARTAL, zielna, ...SRODMIESCIE, lessi, pkpSrodmiescie, kosciolGrzybowski, kosciolLindleya];

// Budynki, których bryła z OSM jest dobra i wymaga tylko materiału. s: 0 szkło, 1 tynk, 2 kamień, 3 handel, −1 gładka.
export const RESTYLE = {
  ...EAST, // Marszałkowska: marszalkowska.js
  ...WEST, // wieże na zachód od Pałacu: skorki.js
  ...OKOLICA, // Bagno i Atelier Residence: okolica-grzybowski.js
  ...PAS, // budynki z pasa dołożonego w styczniu 2027: pas100.js
  ...OBWOD, // ulice okalające kwartał: obwod.js
};

// Podmienia w danych miasta bryły z OSM na modele. Wywoływane raz, przed kolizjami i siatkami.
export function applyLandmarks(city) {
  const T = city.tileSize, byGroup = new Map(); trimObwod(city);
  for (const t of Object.values(city.tiles)) for (const b of t.buildings) {
    if (!byGroup.has(b.g)) byGroup.set(b.g, []);
    byGroup.get(b.g).push(b);
    const r = RESTYLE[b.g];
    if (r) Object.assign(b, typeof r === 'function' ? r(b) : r);
  }
  for (const m of MODELS) {
    const old = m.osm.flatMap((g) => byGroup.get(g) ?? []);
    if (!old.length) continue; // landmark poza pobranym obszarem
    const solids = m.build(old), gone = new Set(m.osm);
    for (const t of Object.values(city.tiles)) t.buildings = t.buildings.filter((b) => !gone.has(b.g));
    const [x, z] = solids[0].r[0], key = `${Math.floor(x / 100 / T)},${Math.floor(z / 100 / T)}`;
    (city.tiles[key] ||= { buildings: [], roads: [], paths: [], areas: [], rails: [], zebra: [], marks: [], trees: [], squares: [], lamps: [], cars: [], props: [], parkLamps: [], fences: [], slabs: [] }).buildings.push(...solids);
  }
  if (byGroup.has(palacKultury.osm[0])) { dosadzDrzewa(city); clearPalac(city); zachod(city); } // drzewa ze skanu GUGiK, których nie ma w OSM: przed miejscami, które robią sobie wolne pole
  if (byGroup.has(muzeumSztuki.osm[0])) clearTribune(city);
  openGates(city); if (byGroup.has('w463022488')) (city.solids ??= []).push(...mastSolids(), ...vaultSolids()); if (byGroup.has('w30611691')) (city.solids ??= []).push(...masztSolids());
  dress(city); digPatelnia(city); plantRondo(city); furnishPlac(city); furnishYards(city); furnishMetro(city); furnishDworzec(city); digStairs(city);
  if (byGroup.has(lessi.osm[0])) (city.solids ??= []).push(...lessiSolids());
  if (byGroup.has(spotMurek.osm[0])) { clearSpot(city); (city.solids ??= []).push(...spotSolids()); }
  zbudujZjazd(city); // plac z obeliskiem wyżej niż park i droga między ścianami
  if (byGroup.has(palacKultury.osm[0])) { placGrzybowski(city); okolicaGrzybowski(city); pas100(city); (city.solids ??= []).push(...kratySolids()); } // staw ze stopniami, kostki i ławy, kraty w arkadach kościoła
  { const b = spotySolids(city.bounds); if (b.length) { clearSpoty(city); (city.solids ??= []).push(...b); } }
  if (byGroup.has(palacKultury.osm[0])) furnishPalacPlac(city);
  if (byGroup.has(palacKultury.osm[0])) furnishTeatr(city);
  if (byGroup.has(palacKultury.osm[0])) furnishSpotyPalacu(city);
  if (byGroup.has(palacKultury.osm[0])) furnishFilmy(city);
  if (byGroup.has(palacKultury.osm[0])) ogrodZlota(city); // ulica bez samochodów: przed siecią pieszych, krawężnikami deski i settle()
  if (byGroup.has(palacKultury.osm[0])) furnishPasaz(city); // ogródki, budki i zielone ściany Pasażu Wiecha
  if (byGroup.has(zloteTarasy.osm[0])) furnishTarasy(city); // zagłębiony plac przed szklanym dachem
  if (byGroup.has(palacKultury.osm[0])) furnishKino(city); // kino letnie „Odlot” na południe od Pałacu
  if (byGroup.has(palacKultury.osm[0])) furnishZnaki(city); // ławka, drogowskazy i tablice ze spacerów
  if (byGroup.has(palacKultury.osm[0])) przerwyFangora(city); // żywopłoty przy ul. Fangora z przejściami co 3 m
  if (byGroup.has(rotunda.osm[0])) (city.solids ??= []).push(rotundaWall());
  // Jezdnie wiaduktów nie leżą na ziemi (ground.js pomija `up`), a pomost dochodzi tylko do kolizji.
  for (const t of Object.values(city.tiles)) { // przed wejściami wieżowców nie ma lokali ani ogródków
    for (const b of t.buildings) if (b.sh) { const sh = []; for (let i = 0; i < b.sh.length; i += 4) if (!byDoor(b.sh[i] / 100, b.sh[i + 1] / 100, 2)) sh.push(...b.sh.slice(i, i + 4)); b.sh = sh; }
    if (t.props) { const props = []; for (let i = 0; i < t.props.length; i += 5) if (t.props[i] === PROP.METRO || t.props[i] === PROP.UNDERPASS || !byDoor(t.props[i + 1] / 100, t.props[i + 2] / 100)) props.push(...t.props.slice(i, i + 5)); t.props = props; }
  }
  let deck = false; for (const t of Object.values(city.tiles)) for (const r of t.roads) if (isDeckRoad(r.p)) deck = r.up = true;
  if (deck) { (city.solids ??= []).push(...deckSolids(), ...arcadeSolids()); (city.porecze ??= []).push(...deckRails()); }
  digUnderground(city); // usuwa to, co stanęło nad zejściami do przejścia podziemnego
  freeWalls(city); // płotki nie przecinają murków do ślizgu
  if (byGroup.has(palacKultury.osm[0])) lawkaSzachisty(city); // ławka z pierwszej misji (src/misje)
  if (byGroup.has(palacKultury.osm[0])) autoGrat(city); // sklep z misji z zepsutym autem zajmuje lokal przy Świętokrzyskiej
  const jestBaked = byGroup.has(palacKultury.osm[0]) && baked(city); // śniadaniownia z misji „Randka w ciemno” przy Żurawiej
  const { ground } = settle(city); // po wszystkich landmarkach: nic nie stoi na jezdni, torze ani w innym przedmiocie
  taxiRank(city);
  if (byGroup.has(palacKultury.osm[0])) ustawKamery(city); // na latarniach, które settle() już przesunęło
  edgeLawns(city); // na końcu, bo landmarki usuwają trawniki i alejki
  plantCity(city); // rośliny omijają meble, więc dopiero po settle()
  const places = new Places(city); city.kaluze = rozlej(city, ground, (x, z) => places.at(x, z)); // na samym końcu: woda omija wszystko, co stoi
  if (byGroup.has(palacKultury.osm[0])) zwolnijLokal(city);
  if (jestBaked) zwolnijBaked(city);
  return city;
}

// Drobiazgi wokół ręcznych modeli: bez latarni z OSM tam, gdzie stoją kandelabry; latarnie i czysty plac w Zagrodzie.
function dress(city) {
  const T = city.tileSize, zag = hasZagroda(city.bounds);
  const inside = (x, z) => { const [u, v] = toLocal(x, z); return zag && Math.abs(u) < 40 && v > -10.5 && v < 8.8; };
  const keep = (list, bad, gone = []) => { const out = []; for (let i = 0; i < (list?.length ?? 0); i += 3) (bad(list[i] / 100, list[i + 1] / 100) ? gone : out).push(list[i], list[i + 1], list[i + 2]); return out; };
  for (const t of Object.values(city.tiles)) t.parkLamps = keep(t.parkLamps, (x, z) => inside(x, z) || CANDELABRA.some(([a, b]) => Math.hypot(a - x, b - z) < 3));
  // Parking na południu placu Defilad jest dziś prawie pusty (zdjęcie z tarasu PKiN, lipiec 2025): zostaje co siódme auto.
  let n = 0;
  for (const t of Object.values(city.tiles)) { const bays = t.bays = []; t.cars = keep(t.cars, (x, z) => x > 195 && x < 300 && z > 5 && z < 135 && x * 0.342 + z * 0.94 < 200 && n++ % 7 !== 0, bays); } // puste stanowiska zachowują linie
  // Murek z OSM biegnie dokładnie tam, gdzie stoi drewniany płot skateparku.
  if (zag) for (const t of Object.values(city.tiles)) t.fences = (t.fences ?? []).filter((f) => { for (let i = 0; i < f.p.length; i += 2) { const [u, v] = toLocal(f.p[i] / 100, f.p[i + 1] / 100); if (Math.abs(u) > 42 || v < 7 || v > 10) return true; } return false; });
  if (zag) for (const [u, v] of LAMPS) { const [x, z] = toWorld(u, v); city.tiles[`${Math.floor(x / T)},${Math.floor(z / T)}`]?.parkLamps.push(Math.round(x * 100), Math.round(z * 100), 0); }
}
