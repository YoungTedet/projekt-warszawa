// Projekt każdego szyldu: układ, czcionki, barwy, tło, wymiary. Ten sam spis lokali daje zawsze te same szyldy, bo wszystko wynika z nazwy i miejsca.
// Sąsiedzi nie mogą wyglądać podobnie: z kilkunastu losowań wygrywa to, które najmniej przypomina szyldy obok i najrzadsze w mieście.
import { NAZWY, nazwa } from '../../src/data/nazwy-lokali.js';

const skrot = (t) => { let h = 2166136261; for (const c of t) h = Math.imul(h ^ c.codePointAt(0), 16777619); return h >>> 0; };
const ziarno = (n) => () => { n = (n + 0x6d2b79f5) | 0; let t = Math.imul(n ^ (n >>> 15), 1 | n); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const S = (t) => t.trim().split(/\s+/);

// --- czcionki (wszystkie z polskimi znakami, licencje OFL i Apache; docs/szyldy.md) ---
export const KROJE = {
  pismo: S('pacifico lobster damion yellowtail grand-hotel norican kaushan-script parisienne playball marck-script courgette dancing-script sacramento allura berkshire-swash sansita-swashed merienda great-vibes'),
  szeryf: S('playfair-display-sc yeseva-one abril-fatface dm-serif-display bodoni-moda gilda-display forum marcellus-sc cinzel cormorant-sc rozha-one'),
  slab: S('alfa-slab-one rokkitt zilla-slab bevan holtwood-one-sc ultra sancreek wellfleet'),
  grotesk: S('montserrat poppins outfit league-spartan space-grotesk syne unbounded archivo-black paytone-one quicksand comfortaa varela-round josefin-sans red-rose'),
  waski: S('bebas-neue anton oswald league-gothic fjalla-one antonio barlow-condensed big-shoulders-display staatliches saira-extra-condensed'),
  zabawa: S('bangers luckiest-guy titan-one lemon rammetto-one sigmar-one spicy-rice shrikhand baloo-2 ranchers sonsie-one bungee dela-gothic-one margarine'),
  retro: S('righteous limelight unica-one audiowide purple-purse amarante racing-sans-one bungee-inline'),
  dawne: S('grenze-gotisch uncial-antiqua texturina fondamento holtwood-one-sc sancreek ribeye metamorphous'),
  reka: S('amatic-sc caveat-brush kalam sriracha marck-script'),
  neon: S('tilt-neon pacifico damion yellowtail comfortaa grand-hotel varela-round'),
  deco: S('limelight poiret-one unica-one cinzel marcellus-sc forum josefin-sans'),
};
const MALE = { pismo: S('josefin-sans montserrat'), szeryf: S('josefin-sans marcellus-sc'), slab: S('oswald zilla-slab'), grotesk: S('poppins montserrat outfit'), waski: S('barlow-condensed oswald'), zabawa: S('poppins barlow-condensed'), retro: S('josefin-sans outfit'), dawne: S('marcellus-sc oswald'), reka: S('caveat-brush amatic-sc'), neon: S('tilt-neon'), deco: S('josefin-sans') };
export const WAGI = { rokkitt: 800, 'zilla-slab': 700, montserrat: 700, poppins: 600, outfit: 700, 'league-spartan': 800, 'space-grotesk': 700, syne: 800, unbounded: 700, quicksand: 700, comfortaa: 700, 'josefin-sans': 600, 'red-rose': 700, oswald: 600, antonio: 700, 'barlow-condensed': 700, 'big-shoulders-display': 800, 'saira-extra-condensed': 700, 'baloo-2': 800, 'grenze-gotisch': 700, texturina: 700, 'amatic-sc': 700, kalam: 700, 'dancing-script': 700, 'sansita-swashed': 700, merienda: 800, 'bodoni-moda': 700, cinzel: 700, 'cormorant-sc': 700, 'playfair-display-sc': 700 };
export const CZCIONKI = [...new Set([...Object.values(KROJE), ...Object.values(MALE)].flat())];

// --- palety: [nastroje, tło, napis, dodatek, drugi dodatek] ---
export const PALETY = `
c z #14302a #f4ead2 #d9a441 #8fb59a|c z #1d3b2f #f7efdc #e07a5f #c9d8b6|c n #16263f #f5f1e6 #e9b44c #7fa6c9|c n #1b2a49 #ffffff #ff7a59 #9fd3c7|c b #4a1420 #fbe9d7 #e0a458 #d97b8b|c b #5c1a1b #fff3df #f2c14a #e88d67
c k #17171a #f4f2ec #e3b23c #8c8c8c|c k #1c1c1e #ffffff #ff5a36 #ffd166|c k #202124 #f1ede4 #7fd1ae #f28482|c k #2b2622 #f3e7d3 #c98a4b #a3b18a|c b #3b1f2b #ffe8ee #ff8fa3 #ffd6a5|c z #0f3d3e #fdf6e3 #f2a65a #83c5be
j k #f6f2e9 #1d1d1f #c8102e #1f4e8c|j k #f4f1ea #26282c #e07a1f #2f6f5e|j z #eef3e6 #1f4a34 #7a9e3f #d98a3d|j b #fbefe9 #6b1f35 #d86a7c #f0b7a4|j n #edf3f7 #17375e #2f86c4 #f2a541|j k #ffffff #111111 #111111 #d6452b
j b #f7e8dc #4b2a20 #c0653a #7b8f5a|j z #f3efe0 #2d4a3e #c25b3f #e2b34d|j n #f2f4f3 #22384d #e4572e #76b0a7|j b #fff6ee #8a2f4f #f28aa6 #ffc9a3
p b #f8d9df #7a2140 #c93f68 #ffffff|p z #cfe5d6 #1c4a3b #ef7b5a #ffffff|p n #cfe0ef #1b3a63 #f07f5a #ffffff|p k #e4dbf2 #3a2a63 #f2a03d #7a5bd0|p b #fbe0c3 #7a3215 #e4572e #3f7d6e|p z #dfe9c4 #33501c #e07a3a #5f8f3a
m c #c8102e #ffffff #ffd21f #7a0a1c|m c #d6361f #fff6e0 #ffcf3f #1d1d1f|m z #0f7a4a #ffffff #ffd21f #0a4a2e|m n #1650a8 #ffffff #ffcf24 #0c2f66|m o #f07a1a #ffffff #3a1a0a #ffe08a|m o #ffc21a #1d1d1f #d6241f #0f5aa8|m r #e5386d #ffffff #ffe14d #4a1a6b
m f #5b2a86 #ffffff #ffb627 #e14d7b|m t #0b8f92 #ffffff #ffd166 #0a4f5c|m o #ee5a36 #fff4e2 #1f3b57 #ffd08a|m n #1f6fd6 #ffffff #ff9f1c #0b2b57|m t #12a5a0 #0f2a33 #fff3d6 #ff6b4a|m r #ff8fab #3a0f22 #ffffff #c9184a|m o #f2b705 #2b1b0e #ffffff #b3261e`.trim().split(/[|\n]/).map((v) => { const [m, b, t, i, a, c] = v.trim().split(' '); return { m, b, k: { t, i, a, b: c } }; });
const NEONY = [['#ff3d8b', '#3de0ff'], ['#ff6a3d', '#ffd93d'], ['#4dff9a', '#ff5ad1'], ['#5ab0ff', '#ff4d6d'], ['#ffd23d', '#ff5a3d'], ['#c77dff', '#5cf0c8']].map(([a, b]) => ({ m: 'c', b: 'x', k: { t: '#121216', i: '#ffffff', a, b } }));
const KREDY = [['#ffd166', '#8fd3c1'], ['#ff9f8a', '#ffe08a'], ['#a8e0a0', '#f7b2cc']].map(([a, b]) => ({ m: 'c', b: 'x', k: { t: '#23292a', i: '#f3efe4', a, b } }));

// --- układy: czcionki, nastroje palet, typ szyldu i jego waga (P płyta, K kaseton, L litery na murze, R portal, M markiza), wysokość w cm ---
const UK = {
  rzemieslnik: { f: 'szeryf slab dawne pismo', m: 'c', t: { P: 3, R: 5 }, h: [44, 58] },
  skrypt: { f: 'pismo', m: 'cjpm', t: { P: 4, K: 2 }, h: [46, 66] },
  blok: { f: 'grotesk szeryf waski', m: 'cjpm', t: { P: 5, K: 2 }, h: [44, 64], duze: 0.4 },
  kondens: { f: 'waski', m: 'cjm', t: { P: 5, K: 1 }, h: [46, 66] },
  baner: { f: 'zabawa waski', m: 'm', t: { P: 3, K: 2 }, h: [54, 66] },
  neon: { f: 'neon', p: NEONY, t: { P: 1 }, h: [48, 64] },
  prl: { f: 'pismo', m: 'cm', t: { P: 3, K: 1 }, h: [50, 66] },
  dawny: { f: 'slab dawne szeryf', m: 'c', t: { P: 4, R: 1 }, h: [50, 66] },
  minimal: { f: 'grotesk szeryf', m: 'cjp', t: { P: 5, K: 1 }, h: [38, 54] },
  pasy: { f: 'szeryf pismo retro slab', m: 'cjp', t: { P: 1 }, h: [48, 64] },
  kafelki: { f: 'waski', m: 'cjm', t: { P: 2, K: 3 }, h: [44, 60] },
  szachy: { f: 'zabawa retro pismo', m: 'cm', t: { P: 3, K: 2 }, h: [50, 66] },
  memfis: { f: 'zabawa grotesk retro', m: 'jpm', t: { P: 1 }, h: [48, 64] },
  fala: { f: 'grotesk zabawa pismo', m: 'jpm', t: { P: 2, K: 3 }, h: [46, 62] },
  emalia: { f: 'waski slab grotesk', m: 'cj', t: { P: 1 }, h: [42, 56] },
  deco: { f: 'deco', m: 'c', t: { P: 3, R: 3 }, h: [46, 60] },
  kreda: { f: 'reka', p: KREDY, t: { P: 1 }, h: [46, 62] },
  dwa: { f: 'grotesk waski', m: 'cjm', t: { P: 3, K: 3 }, h: [44, 60], duze: 0.5 },
  firma: { f: 'grotesk szeryf', m: 'cjm', t: { P: 2, K: 3 }, h: [42, 56] },
  pasy70: { f: 'retro zabawa pismo', m: 'cjp', t: { P: 3, K: 1 }, h: [48, 64] },
  ramka: { f: 'szeryf pismo', m: 'jp', t: { P: 1 }, h: [44, 58] },
  farba: { f: 'reka zabawa pismo', m: 'jpc', t: { P: 1 }, h: [48, 64] },
  obraz: { f: 'szeryf pismo grotesk slab', t: { P: 5, K: 2 }, h: [52, 66] },
  pieczec: { f: 'slab szeryf waski grotesk', m: 'cjp', t: { P: 1 }, h: [50, 66] },
  komiks: { f: 'zabawa', m: 'm', t: { P: 2, K: 1 }, h: [52, 66] },
  uslugi: { f: 'waski grotesk', m: 'jm', t: { P: 3, K: 2 }, h: [46, 62] },
  litery: { f: 'grotesk szeryf slab waski pismo', m: 'cjm', t: { L: 1 }, h: [30, 50], duze: 0.45 },
  markiza: { f: 'szeryf grotesk pismo', m: 'cm', t: { M: 1 }, h: [18, 18], duze: 0.6 },
};
// --- branże: wagi układów, nastroje, hasła, kolorowe rysunki (Fluent Emoji), lista usług ---
const W = (t) => Object.fromEntries(S(t).map((v) => { const [a, b] = v.split(':'); return [a, +b]; }));
const BR = {
  flower: { u: W('skrypt:3 ramka:2 obraz:4 litery:2 pieczec:2 markiza:1 minimal:1 fala:1 dawny:1 pasy:1 farba:1'), h: ['bukiety i wiązanki', 'świeże codziennie', 'od 1987'], e: S('tulip sunflower rose hibiscus') },
  cafe: { u: W('skrypt:2 pieczec:4 obraz:3 litery:3 kreda:3 minimal:2 rzemieslnik:2 pasy70:2 markiza:2 neon:1 blok:2 prl:1 deco:1 dawny:1'), h: ['ziarno i chwila', 'palimy na miejscu', 'Warszawa', 'na miejscu i na wynos'], e: S('hot-beverage croissant cookie teapot') },
  restaurant: { u: W('rzemieslnik:3 litery:4 obraz:3 deco:2 kreda:3 dawny:3 pieczec:2 markiza:2 skrypt:2 minimal:2 pasy:2 emalia:2 farba:1 prl:2 neon:1'), h: ['kuchnia domowa', 'od 1994', 'obiady dnia', 'gotujemy codziennie'], e: S('pot-of-food fork-and-knife-with-plate steaming-bowl shallow-pan-of-food') },
  fast_food: { u: W('baner:5 szachy:4 komiks:3 neon:3 obraz:3 blok:1 kondens:1 pasy70:2 fala:1 dwa:1 kafelki:1'), h: ['na miejscu i na wynos', 'do późna', 'świeże i duże'], e: S('hamburger french-fries') },
  bar: { u: W('neon:5 rzemieslnik:2 dawny:2 obraz:3 kondens:2 deco:2 prl:2 litery:2 pieczec:1 kafelki:1'), h: ['do ostatniego gościa', 'od 17:00', 'na Śródmieściu'], e: S('clinking-beer-mugs cocktail-glass') },
  bakery: { u: W('dawny:3 skrypt:3 obraz:4 pasy:3 pieczec:3 markiza:2 pasy70:2 kreda:1 litery:2 rzemieslnik:1 emalia:1 fala:1'), h: ['z własnego pieca', 'od świtu', 'od 1961'], e: S('baguette-bread croissant bagel pretzel') },
  food: { u: W('obraz:4 emalia:3 markiza:2 kreda:3 baner:2 blok:2 pasy:3 uslugi:2 dawny:2 farba:1 kafelki:1'), h: ['prosto od rolnika', 'codziennie świeże', 'od poniedziałku do soboty'], e: S('red-apple cheese-wedge tomato leafy-green') },
  market: { u: W('baner:3 blok:3 dwa:2'), h: ['czynne do 23:00'], e: S('shopping-cart red-apple') },
  clothes: { u: W('litery:6 minimal:5 ramka:3 deco:2 skrypt:2 memfis:2 markiza:2 kondens:2 obraz:1 blok:1 pasy70:1 neon:1'), h: ['Warszawa', 'szyte w Polsce', 'nowa kolekcja'], e: S('dress coat') },
  shoes: { u: W('litery:3 obraz:3 rzemieslnik:2 kondens:2 minimal:3 emalia:2 pasy70:2 pieczec:2 dwa:1 dawny:1'), h: ['od pięty po czubek', 'od 1978', 'skóra i zamsz'], e: S('high-heeled-shoe running-shoe') },
  hair: { u: W('skrypt:2 pasy:3 obraz:2 litery:3 memfis:3 minimal:2 neon:2 pieczec:2 ramka:2 kondens:2 prl:2 fala:1 blok:1 dawny:1'), h: ['damsko-męski', 'bez zapisów', 'strzyżenie i broda'], e: S('scissors barber-pole') },
  beauty: { u: W('ramka:4 skrypt:3 obraz:3 litery:3 minimal:3 fala:3 memfis:1 deco:1 blok:1 neon:1'), h: ['pielęgnacja i relaks', 'manicure i pedicure', 'umów wizytę'], e: S('nail-polish lipstick') },
  health: { u: W('firma:5 blok:3 fala:2 kafelki:2 litery:2 emalia:2 obraz:2 dwa:2 rzemieslnik:1'), h: ['leki i porady', 'dyżur do 22:00', 'recepty'], e: S('pill herb'), z: 'ztn' },
  money: { u: W('kafelki:4 uslugi:4 dwa:2 baner:1 kondens:1 emalia:1'), h: ['kupno i sprzedaż', 'bez prowizji'], e: S('money-bag coin'), l: ['EUR', 'USD', 'GBP', 'CHF', 'CZK', 'NOK'] },
  bank: { u: W('firma:5 blok:3 litery:3 dwa:2 fala:1'), h: ['oddział i bankomat'], e: S('bank coin') },
  books: { u: W('dawny:3 rzemieslnik:3 obraz:4 emalia:2 litery:3 minimal:2 kreda:1 pieczec:2 deco:1 uslugi:1 markiza:1'), h: ['stare i nowe', 'od 1956', 'druk, papier, atrament'], e: S('books open-book') },
  tech: { u: W('uslugi:5 dwa:3 blok:2 kondens:2 fala:1 baner:2 firma:2 neon:1 obraz:2 kafelki:1'), h: ['naprawa od ręki', 'gwarancja', 'w 30 minut'], e: S('mobile-phone camera'), l: ['wymiana szybek', 'baterie', 'odzysk danych', 'etui', 'szkła', 'zdjęcia do dokumentów', 'wydruki', 'oprawa prac', 'skany', 'kable'] },
  craft: { u: W('rzemieslnik:4 emalia:4 dawny:3 obraz:4 uslugi:2 prl:3 pieczec:2 litery:1 ramka:1'), h: ['od 1949', 'zakład rodzinny', 'naprawa na miejscu'], e: S('scissors sewing-needle') },
  shop: { u: W('memfis:3 farba:2 litery:3 pieczec:2 pasy70:3 obraz:2 blok:2 skrypt:2 minimal:2 kreda:1 deco:1 fala:1 prl:1 dawny:1 kondens:1 markiza:1'), h: ['rzeczy z charakterem', 'od podłogi po sufit', 'Warszawa'], e: S('wrapped-gift') },
};
// Barwy, które coś znaczą: apteka zielona lub morska, reszta dowolnie.
const DOZWOLONE = { health: 'ztnk', bank: 'nztk' };
// Rysunki dokładniejsze niż sama branża.
const RYS = { Pizzeria: 'pizza', Kebab: 'stuffed-flatbread hot-pepper', Zapiekanki: 'baguette-bread hot-dog', Pierogarnia: 'dumpling', Wrap: 'burrito taco', Burger: 'hamburger french-fries', Ksero: 'printer page-facing-up', Telefony: 'mobile-phone battery', Foto: 'camera camera-with-flash', Serwis: 'laptop wrench', Warzywniak: 'carrot tomato', Delikatesy: 'cheese-wedge grapes', 'Spiżarnia': 'honey-pot grapes', Sklepik: 'red-apple banana', Kantor: 'money-bag coin', 'Wymiana Walut': 'money-bag coin' };
// --- obrazy tła (Kie.ai): [plik, strona napisu, ciemny lub jasny, wzorzec nazwy] ---
const OB = [
  [1, 'j', /Kwiaty/], [2, 'c', /Kwiaciarnia/], [3, 'j', /Kwia/], [4, 'c', /Piekarnia/], [5, 'j', /Cukiernia|Pączk/], [6, 'j', /Lodziarnia/], [7, 'c', /Palarnia|Kawa|Mała Czarna/], [8, 'o', /Kawiarnia|Café/], [9, 'm', /Kebab|Wrap/], [10, 'c', /Pizzeria|Trattoria/], [11, 'm', /Burger|Zapiekanki/], [12, 'c', /Pierogarnia|Jadłodajnia|Kuchnia/], [13, 'j', /Ramen/],
  [14, 'j', /Warzywniak|Sklepik/], [15, 'j', /Spiżarnia|Warzywniak/], [16, 'c', /Winiarnia|Oberża|Delikatesy/], [17, 'j', /Piwiarnia/], [18, 'c', /Koktajle|Klub/], [19, 'j', /Barber|Fryzjer/], [20, 'j', /Paznokcie/], [21, 'j', /Salon Urody|Gabinet|Studio$/], [22, 'c', /Krawiec/], [23, 'c', /Garderoba|Atelier|Krawiec/], [24, 'j', /Obuwie|Buty|Szewc/], [25, 'c', /Antykwariat|Księgarnia/], [26, 'j', /Papiernia|Księgarnia/],
  [27, 'j', /Zegarmistrz/], [28, 'j', /Optyk/], [29, 'c', /Jubiler/], [30, 'j', /Kantor|Wymiana/], [31, 'o', /Foto/], [32, 'n', /Telefony|Serwis/], [33, 'j', /Apteka/], [34, 'm', /Sklep Płyt|Winyl/], [35, 'j', /Galeria|Skład/], [36, 'n', /Sklep/], [37, 'n', /Bistro|Trattoria/], [38, 'c', /Kuchnia|Bistro/], [39, 'j', /Salon Urody|Studio$|Ramen/], [40, 'j', /Sklep Rower/],
];
// Barwy napisu na obrazie: [tło pod napisem, napis, dodatek]
const NA_OBRAZIE = { 1: ['#fbfaf6', '#6b1f45', '#4d7a4a'], 2: ['#0d0a0a', '#fbe3e6', '#e08a9c'], 3: ['#f7edd6', '#1c2f52', '#b5542f'], 4: ['#2a1a10', '#fdf0d8', '#e8b765'], 5: ['#f3dcb6', '#5a2a14', '#b5542f'], 6: ['#fdf1dd', '#8a3a5a', '#3f8f86'], 7: ['#150f0c', '#f7ead6', '#d9a05c'], 8: ['#cf9a45', '#1a1410', '#5a1f10'], 9: ['#d8330f', '#ffffff', '#ffe14a'], 10: ['#22242a', '#ffffff', '#ff7a4a'], 11: ['#fbdf9a', '#7a1a10', '#c8381a'], 12: ['#5a4632', '#fff8ea', '#ffe1a0'], 13: ['#e2cfa4', '#17324d', '#b3261e'], 14: ['#fbfdf8', '#24502c', '#c2452d'], 15: ['#ece0bd', '#5a1f2a', '#6a7a2a'], 16: ['#17110c', '#f5e6c8', '#c9a24a'], 17: ['#f3ecd8', '#2a241c', '#a8641a'], 18: ['#140a3a', '#ffffff', '#ff5ad1'], 19: ['#f5eedd', '#16304d', '#b3261e'], 20: ['#efe2ee', '#5a2a55', '#c2547f'], 21: ['#f3f6ee', '#2f4a3a', '#a8883a'], 22: ['#6f5f4d', '#fffaf0', '#ffe0a3'], 23: ['#4a443c', '#fbf3e4', '#e0b36a'], 24: ['#f3ead2', '#2a211a', '#9a4a24'], 25: ['#2b1a10', '#f7e4bd', '#d9a24a'], 26: ['#efe0c0', '#33241a', '#7a3a1c'], 27: ['#efe7d2', '#2b2a28', '#8a6a2a'], 28: ['#fdf3dd', '#26264a', '#e0386a'], 29: ['#0c0c12', '#f3dda0', '#cfa552'], 30: ['#eef0e2', '#1f4a3a', '#8a6a2a'], 31: ['#f0c48a', '#5a2410', '#a83a12'], 32: ['#15447a', '#ffffff', '#8fd0ff'], 33: ['#f1e8cf', '#2c4a2a', '#8a5a2a'], 34: ['#e0702a', '#ffffff', '#ffe6a8'], 35: ['#f1dca8', '#234a4a', '#b5542f'], 36: ['#bfe0ee', '#1f3f6a', '#d65a3a'], 37: ['#e9f0f5', '#1b3f7a', '#d9a01a'], 38: ['#b98a66', '#5a120c', '#fff3dc'], 39: ['#f1efe8', '#1f1f1d', '#b3261e'], 40: ['#eef0dd', '#1f4a34', '#b5542f'] };

// Nazwy spoza list branżowych (sieci bez własnego znaku, stałe miejsca).
const OSOBNE = {
  'Lombard Skarbiec': { br: 'money', czlon: 'Lombard', nazwa: 'Skarbiec', god: 'mdi:treasure-chest', u: 'uslugi', k: { t: '#1c1c1e', i: '#ffd23d', a: '#c8102e', b: '#ffffff' }, f: ['anton', 'barlow-condensed'], t: 'K', lista: ['pożyczki pod zastaw', 'skup złota', 'telefony', 'zegarki'] },
  'Piekarnia Lubczyk': { br: 'bakery', czlon: 'Piekarnia', nazwa: 'Lubczyk', god: 'wheat', u: 'skrypt', k: { t: '#f1e2c2', i: '#6e2f14', a: '#b5642a', b: '#7a8f3a' }, f: ['berkshire-swash', 'josefin-sans'], t: 'P' },
};
const los = (R, l) => l[Math.floor(R() * l.length)], wazone = (R, o) => { const e = Object.entries(o), s = e.reduce((a, [, v]) => a + v, 0); let r = R() * s; for (const [k, v] of e) if ((r -= v) < 0) return k; return e[0][0]; };

// miejsca: [{ n, x, z, W, H, F, lid, era, row }]; oddaje opisy dla rysuj.js.
export function projektuj(miejsca) {
  const M = new Map(); for (const m of miejsca) M.has(m.n) ? M.get(m.n).push(m) : M.set(m.n, [m]);
  const spis = []; for (const br in NAZWY) for (const [czlon, nz, god] of NAZWY[br]) { const n = nazwa([czlon, nz]); if (M.has(n)) spis.push({ n, br, czlon, nazwa: nz, god }); }
  for (const n in OSOBNE) if (M.has(n)) spis.push({ n, ...OSOBNE[n], stale: true });
  const gotowe = [], ile = {}, plus = (k) => { ile[k] = (ile[k] ?? 0) + 1; }, uzyte = {};
  spis.sort((a, b) => (b.stale ? 1 : 0) - (a.stale ? 1 : 0) || skrot(a.n) - skrot(b.n));
  for (const s of spis) {
    const ms = M.get(s.n), B = BR[s.br], h0 = skrot(s.n), obok = gotowe.filter((g) => g.ms.some((a) => ms.some((b) => Math.hypot(a.x - b.x, a.z - b.z) < 26))); let naj = null;
    for (let i = 0; i < (s.stale ? 1 : 14); i++) {
      const R = ziarno(h0 + i * 7919), era = ms[0].era, row = ms[0].row, wagi = { ...B.u }; if (era === 1 || era === 2) { for (const k of ['litery', 'rzemieslnik', 'deco', 'markiza']) if (wagi[k]) wagi[k] *= 1.5; if (wagi.baner) wagi.baner *= 0.6; } if (row) { delete wagi.markiza; if (wagi.litery) wagi.litery *= 0.35; }
      const obrazy = OB.filter(([id, , re]) => re.test(s.czlon) && !(id === 34) && !(id === 40)); if (/rower/i.test(s.nazwa)) obrazy.push(OB[39]); if (/płyt|winyl/i.test(s.nazwa)) obrazy.push(OB[33]); if (!obrazy.length) delete wagi.obraz;
      const u = s.u ?? wazone(R, wagi), U = UK[u] ?? UK.blok, gr = los(R, S(U.f)), f = s.f ?? [los(R, KROJE[gr]), los(R, MALE[gr])]; let pal, obraz = null, kob = 0;
      if (s.k) pal = { b: 'x', k: s.k }; else if (u === 'obraz') { const [id, , ] = los(R, obrazy); obraz = String(id).padStart(2, '0'); const [t, ink, a] = NA_OBRAZIE[id]; pal = { b: 'o' + id, k: { t, i: ink, a, b: a } }; kob = (uzyte[obraz] ?? 0) * 3; }
      else { const p = U.p ?? PALETY.filter((q) => U.m.includes(q.m) && (!DOZWOLONE[s.br] || DOZWOLONE[s.br].includes(q.b))); pal = los(R, p); }
      const t = s.t ?? wazone(R, row ? { ...U.t, ...(U.t.R ? { R: 0.01 } : {}) } : U.t), W0 = Math.min(...ms.map((m) => m.W)) * 200, wys = Math.round((U.h[0] + (U.h[1] - U.h[0]) * R()) * 10) / 10;
      const kara = kob + obok.reduce((q, g) => q + (g.u === u ? 5 : 0) + (g.pal === pal ? 5 : g.pal.b === pal.b && g.pal.m === pal.m ? 2 : 0) + (g.f[0] === f[0] ? 4 : 0), 0) + (ile[u] ?? 0) / (B.u[u] ?? 1) * 0.10 + (ile[f[0]] ?? 0) * 0.16 + (ile[pal.k.t] ?? 0) * 0.10 + i * 0.05;
      if (!naj || kara < naj.kara) naj = { kara, u, U, f, pal, obraz, t, W0, wys, R, seed: h0 + i * 7919 };
    }
    const { u, U, f, pal, obraz, t, W0, wys, R } = naj; plus(u); plus(f[0]); plus(pal.k.t); if (obraz) uzyte[obraz] = (uzyte[obraz] ?? 0) + 1;
    // Szerokość: płyta na całą witrynę, krótsza tablica albo sam napis. Dłuższe witryny dostają jednolite przedłużenie w barwie tła.
    const pelna = t === 'K' ? R() < 0.45 : t === 'R' || t === 'M' || R() < 0.62, dl = [...s.nazwa].length, naturalna = wys * (2.2 + dl * 0.42), cala = W0 + 10;
    const w = t === 'L' ? Math.min(cala * 0.95, 420) : t === 'M' ? Math.min(cala, 300) : pelna ? Math.min(cala, 430, Math.max(naturalna, 300)) : Math.max(150, Math.min(cala, naturalna, 400));
    const jasneTlo = t === 'K', emo = RYS[s.czlon] ? S(RYS[s.czlon]) : B.e, e0 = Math.floor(R() * emo.length), swiatlo = R();
    gotowe.push({ n: s.n, ms, u, t, f, pal, br: s.br, czlon: s.czlon, nazwa: s.nazwa, god: s.god, w: Math.round(w), h: Math.min(wys, t === 'M' ? 18 : 66), pelna: pelna ? 1 : 0, los: skrot(s.n + u) & 0x7fffffff, dop: los(R, B.h), emo: [emo[e0], emo[(e0 + 1) % emo.length]], k: pal.k, obraz, lista: s.lista ?? (B.l ? [0, 1, 2].map((j) => B.l[(e0 * 3 + j * 2 + (h0 % 5)) % B.l.length]).filter((v, j, a) => a.indexOf(v) === j) : undefined),
      sw: jasneTlo ? 0.55 : 0, sl: jasneTlo ? 0.95 : t === 'L' ? [0, 0.7, 1][Math.floor(swiatlo * 3)] : swiatlo < 0.45 ? 0.75 : 0.06, duze: R() < (U.duze ?? 0) ? 1 : 0, met: R() < 0.35, pod: R() < 0.55, okr: R() < 0.5, sem: R() < (ms[0].era ? 0.5 : 0.3) ? 1 : 0 });
  }
  return gotowe;
}
