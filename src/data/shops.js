// Lokale w prawdziwych miejscach i branżach (OSM), ale pod zmyślonymi nazwami. Prawdziwe nazwy nie trafiają do city.json.
import { distToSegment } from '../geo/polygon.js';

// Kolory szyldów: [tło, napis]. Pierwszy należy do Ropuchy.
export const LOOK = [['#2f6b2c', '#f6edc4'], ['#17352b', '#f4ead2'], ['#f3efe6', '#23262b'], ['#7a1f24', '#fff3df'], ['#1f2b45', '#ffffff'], ['#26282c', '#ffd98a'], ['#e9dcc0', '#7a3b1f'], ['#2f5d50', '#ffffff'], ['#b5652a', '#fff8ea'], ['#3f3a63', '#f3e9ff'], ['#f2c14a', '#2b2622'], ['#e7eef0', '#1f5f7a']];
export const ICON = { NONE: 0, TOAD: 1, CUP: 2, CROSS: 3 };
export const SIGN = { w: 3.2, h: 0.6, front: 2.75 };
const SHELF = 0, CAFE = 1, OFFICE = 2; // wnętrze za szybą

// Prawdziwa sieć → jedna zmyślona sieć: [wzorzec, nazwa, kolor, znak]
const CHAINS = [
  [/żabka/i, 'Ropucha', 0, 1], [/caff[eè] nero/i, 'Zielony Cezar', 1, 2], [/gorąco polecam/i, 'Ciepło z Pieca', 8, 0], [/rossmann/i, 'Drogeria Rozmaryn', 3, 0], [/^relay|inmedio/i, 'Kiosk Peron', 4, 0], [/lubaszka/i, 'Piekarnia Lubczyk', 6, 0],
  [/^costa/i, 'Kawa Riviera', 3, 2], [/starbucks/i, 'Kosmiczny Kubek', 7, 2], [/carrefour/i, 'Koszyk Ekspres', 4, 0], [/mcdonald/i, 'Bułka i Spółka', 10, 0], [/biedronka/i, 'Ważka', 11, 0], [/dbam o zdrowie|doz/i, 'Apteka Rumianek', 7, 3],
  [/alior/i, 'Bank Latawiec', 8, 0], [/poczta polska/i, 'Poczta Gołębia', 3, 0], [/^lotto/i, 'Szczęśliwy Traf', 10, 0], [/millennium/i, 'Bank Stulecie', 3, 0], [/subway/i, 'Długa Buła', 7, 0], [/burger king/i, 'Burger Książę', 8, 0], [/loombard|lombard/i, 'Lombard Skarbiec', 5, 0],
  [/flying tiger/i, 'Skaczący Ryś', 2, 0], [/pekao/i, 'Bank Bizon', 3, 0], [/pko/i, 'Bank Skarbonka', 4, 0], [/mbank/i, 'Bank Migotka', 9, 0], [/blikle/i, 'Pączki Pod Różą', 6, 0], [/kfc|popeyes/i, 'Chrupiący Kogut', 3, 0], [/pizza hut/i, 'Chata Placka', 3, 0], [/empik/i, 'Kartka i Nuta', 5, 0],
];
const W = (s) => s.split('|');
const PEOPLE = W('u Zosi|u Romana|Malwina|u Wandy|Pod Lipą|Stokrotka|u Kazia|Jaskółka|Pod Zegarem|Balbina|u Heleny|Wrzos|Pod Kasztanem|Iskra|u Franka|Kalina|Sroka');
// Branża: [znak, wnętrze, człony początkowe, człony końcowe]. Kolejne lokale dostają kolejne pary, więc nazwy rzadko się powtarzają.
const KINDS = {
  cafe: [2, CAFE, W('Kawiarnia|Kawa|Palarnia Kawy|Café|Mała Czarna'), W('i Spokój|Imbryk|Dzień Dobry|Na Rogu|Parzenica|Okruszek|Fusy|Pod Parasolem|Drugi Łyk|Niedziela|Kot i Kubek')],
  restaurant: [0, CAFE, W('Bistro|Kuchnia|Restauracja|Trattoria|Jadłodajnia|Oberża|Ramen'), W('Koper|Szczypta|Mały Smok|Cztery Łyżki|Wesoły Burak|Rozmaryn i Dym|Pod Pokrywką|Bazylia|Złoty Karp|Papryka|Kurka|Trzy Widelce|Czosnek|Pełna Misa|Ognisko|Bambus|Zielony Groszek')],
  fast_food: [0, CAFE, W('Burger|Kebab|Zapiekanki|Pizzeria|Pierogarnia|Wrap'), W('Ruszt|Rożen|Długa Przerwa|Węgielek|Szybki Kęs|Chrupka|Ser i Dym|Pełny Brzuch|Okienko|Smaczek|Kopytko')],
  bar: [0, CAFE, W('Bar|Klub|Koktajle|Piwiarnia|Winiarnia'), W('Pod Neonem|Kontrabas|Ostatni Tramwaj|Szum|Korek|Nocna Zmiana|Bąbelki|Pół Tonu|Kapsel|Fokstrot|Pianka')],
  bakery: [0, SHELF, W('Piekarnia|Cukiernia|Pączkarnia|Lodziarnia'), W('Beza|Chrupiąca Skórka|Kajzerka|Trzy Gałki|Rogalik|Drożdżówka|Zakwas|Kruszonka|Wanilia|Ptyś|Makowiec')],
  food: [0, SHELF, W('Delikatesy|Sklepik|Spiżarnia|Warzywniak'), W('Rzodkiewka|Kosz|Kredens|Smakołyk|Ogórek|Pełna Półka|Słoik|Koperek|Piwnica|Kram|Antonówka')],
  market: [0, SHELF, W('Market|Super'), W('Wózek|Koszyk|Dostatek|Kura')],
  clothes: [0, SHELF, W('Butik|Moda|Atelier|Garderoba'), W('Mgiełka|Len|Szpulka|Kołnierzyk|Falbana|Wieszak|Plisa|Guzik|Tweed|Nitka|Podszewka|Kaszmir|Kratka')],
  shoes: [0, SHELF, W('Obuwie|Buty|Skóra'), W('Obcas|Podeszwa|Sznurówka|Trzewik|Mokasyn')],
  hair: [0, OFFICE, W('Fryzjer|Salon|Barber|Studio Włosów'), [...PEOPLE, 'Grzywka', 'Lok', 'Brzytwa']],
  beauty: [0, OFFICE, W('Gabinet|Salon Urody|Studio|Paznokcie'), W('Rzęsa|Pudrowy Róż|Lakier|Piwonia|Perła|Gładko|Aura|Jaśmin|Migdał|Satyna|Ładna Chwila')],
  health: [3, OFFICE, W('Apteka|Gabinet'), W('Szałwia|Mięta|Uśmiech|Lipowa|Melisa|Zdrówko|Pod Wagą')],
  money: [0, OFFICE, W('Kantor|Wymiana Walut'), W('Talar|Dukat|Złotówka|Grosik|Sakiewka|Moneta|Pod Kursem')],
  bank: [0, OFFICE, W('Bank'), W('Dębowy|Kotwica|Sowa|Filar|Zenit|Latarnia|Granit')],
  books: [0, SHELF, W('Księgarnia|Antykwariat|Papiernia|Prasa'), W('Mól|Zakładka|Bibuła|Rozdział|Trzy Tomy|Kałamarz|Okładka|Przecinek|Szpalta')],
  tech: [0, SHELF, W('Telefony|Serwis|Foto|Ksero'), W('Kabelek|Ekranik|Migawka|Bateria|Piksel|Odbitka|Impuls')],
  flower: [0, SHELF, W('Kwiaty|Kwiaciarnia'), W('Malwina|Piwonia|Pod Wierzbą|Bukiet|Łodyga|Niezapominajka')],
  craft: [0, OFFICE, W('Krawiec|Szewc|Zegarmistrz|Optyk|Jubiler'), W('Fastryga|Podkówka|Wahadło|Soczewka|Bursztyn|Naparstek|Oprawka|Tik Tak|Karat')],
  shop: [0, SHELF, W('Sklep|Skład|Galeria'), W('Różności|Drobiazg|Szuflada|Ramka|Winyle Rysa|Prezent|Pudełko|Latawiec|Kuferek|Bibelot|Strych')],
};
const OF = { cafe: 'cafe', tea: 'cafe', coffee: 'cafe', restaurant: 'restaurant', fast_food: 'fast_food', bar: 'bar', pub: 'bar', ice_cream: 'bakery', bakery: 'bakery', pastry: 'bakery', confectionery: 'bakery', chocolate: 'bakery', convenience: 'food', deli: 'food', greengrocer: 'food', butcher: 'food', alcohol: 'food', wine: 'food', health_food: 'food', tobacco: 'books', kiosk: 'books', newsagent: 'books', supermarket: 'market',
  clothes: 'clothes', fashion_accessories: 'clothes', boutique: 'clothes', bag: 'clothes', shoes: 'shoes', leather: 'shoes', hairdresser: 'hair', beauty: 'beauty', cosmetics: 'beauty', perfumery: 'beauty', chemist: 'beauty', massage: 'beauty', nails: 'beauty', pharmacy: 'health', dentist: 'health', clinic: 'health', medical_supply: 'health', bureau_de_change: 'money', pawnbroker: 'money', bank: 'bank', money_lender: 'bank',
  books: 'books', stationery: 'books', copyshop: 'tech', mobile_phone: 'tech', electronics: 'tech', computer: 'tech', photo: 'tech', repair: 'tech', florist: 'flower', tailor: 'craft', optician: 'craft', jewelry: 'craft', watches: 'craft', craft: 'craft' };
const SKIP = /^(vacant|mall|erotic|theatre|cinema|yes|no|department_store|car|car_repair|lottery)$/;

export function placeShops({ pois, project, solids, onRoad, box }) {
  const names = [], index = new Map(), used = {}, taken = new Map(), out = [], tables = [], stats = { all: pois.length, toads: 0, toadsAll: 0, indoor: 0, far: 0, full: 0 };
  const walls = [];
  for (const s of solids) if (!s.canopy && s.base < 0.5 && s.top > 3.5) s.rings.forEach((r, ri) => r.forEach((p, i) => {
    const q = r[(i + 1) % r.length], dx = q[0] - p[0], dz = q[1] - p[1], L = Math.hypot(dx, dz), iv = s.walls?.[`${ri}:${i}`];
    if (L >= SIGN.w + 0.5 && !(iv && !(iv[0] <= 50 && iv[1] >= 360))) walls.push({ s, p, q, L, dx: dx / L, dz: dz / L, key: `${s.id}|${ri}|${i}` });
  }));
  const free = (w, t) => { const x = w.p[0] + w.dx * t + w.dz * 1.3, z = w.p[1] + w.dz * t - w.dx * 1.3; return !solids.some((o) => !o.canopy && x > o.bb[0] && x < o.bb[2] && z > o.bb[1] && z < o.bb[3] && o.hit(x, z)); };
  const nameOf = (t, kind) => {
    const chain = CHAINS.find((c) => c[0].test(t.brand ?? '') || c[0].test(t.name ?? '')), k = KINDS[kind];
    let text, look, icon;
    if (chain) [, text, look, icon] = chain; else { const n = (used[kind] = (used[kind] ?? -1) + 1), A = k[2], B = k[3]; text = `${A[n % A.length]} ${B[(n + Math.floor(n / A.length)) % B.length]}`; look = 1 + ((n * 7 + kind.length * 3) % (LOOK.length - 1)); icon = k[0]; }
    if (!index.has(text)) { index.set(text, names.length); names.push([text, look, icon, k[1]]); }
    return index.get(text);
  };
  for (const e of [...pois].sort((a, b) => a.id - b.id)) {
    const t = e.tags ?? {}, raw = t.shop ?? t.amenity, c = e.center ?? e;
    if (SKIP.test(raw) || c.lat === undefined) continue;
    const toad = /żabka/i.test(`${t.brand} ${t.name}`); if (toad) stats.toadsAll++;
    const levels = t.level?.split(/[;,]/).map(Number); // tylko lokale z poziomu ulicy
    if ((levels && !levels.some((l) => Math.abs(l) < 0.6)) || t.location === 'underground' || Number(t.layer) < 0) { stats.indoor++; continue; }
    const [x, z] = project(c.lat, c.lon), reach = t.indoor === 'yes' ? 4 : e.type === 'node' ? 14 : 18, cand = [];
    if (x < box.minX + 4 || x > box.maxX - 4 || z < box.minZ + 4 || z > box.maxZ - 4) continue;
    for (const w of walls) {
      if (Math.min(w.p[0], w.q[0]) > x + reach || Math.max(w.p[0], w.q[0]) < x - reach) continue;
      const d = distToSegment(x, z, w.p[0], w.p[1], w.q[0], w.q[1]); if (d > reach) continue;
      const side = (x - w.p[0]) * w.dz - (z - w.p[1]) * w.dx; if (side > 5) continue; // punkt daleko przed ścianą należy do kogo innego
      const m = SIGN.w / 2 + 0.25, along = Math.max(m, Math.min(w.L - m, (x - w.p[0]) * w.dx + (z - w.p[1]) * w.dz)), wx = w.p[0] + w.dx * along + w.dz * 6, wz = w.p[1] + w.dz * along - w.dx * 6;
      cand.push({ w, along, m, cost: d + (onRoad(wx, wz, 9) ? 0 : 7) });
    }
    if (!cand.length) { stats.far++; continue; }
    let spot = null;
    for (const { w, along, m } of cand.sort((a, b) => a.cost - b.cost).slice(0, 4)) {
      const busy = taken.get(w.key) ?? [], ok = (v) => v >= m - 0.01 && v <= w.L - m + 0.01 && busy.every((b) => Math.abs(b - v) >= SIGN.w + 0.35) && free(w, v);
      const v = [0, 1.8, -1.8, 3.6, -3.6, 5.4, -5.4, 7.2, -7.2].map((o) => along + o).find(ok);
      if (v !== undefined) { spot = { w, v }; taken.set(w.key, [...busy, v]); break; }
    }
    if (!spot) { stats.full++; continue; }
    const kind = OF[raw] ?? 'shop', { w, v } = spot, X = w.p[0] + w.dx * v, Z = w.p[1] + w.dz * v, a = Math.atan2(w.dz, w.dx), name = nameOf(t, kind);
    out.push({ s: w.s, x: X, z: Z, a, name }); if (toad) stats.toads++;
    if (names[name][3] === CAFE && t.outdoor_seating !== 'no' && (t.outdoor_seating || e.id % 5 < 3)) tables.push({ x: X, z: Z, a });
  }
  return { shops: out, names, tables, stats };
}
