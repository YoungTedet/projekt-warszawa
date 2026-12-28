// Miejsca misji z zepsutym autem: wolne stanowisko na parkingu od północnej strony Pałacu (jego sąsiednie miejsca też są puste) i lokal przy Świętokrzyskiej, ok. 190 m dalej. Bez three.js, wspólne dla gry, map i testu.
const { cos, sin } = Math;
export const AUTO = { x: -111.8, z: -117.85, a: 4.36, L: 4.13, W: 1.62 }; // a: kierunek przodu (cos, sin), maska patrzy na chodnik przy fontannie
export const LOKAL = [-168.1, -294.72]; // lokal z OSM, który zajmuje sklep; front stoi 1,3 m dalej, bo na lewo jest daszek i numer klatki schodowej
export const SKLEP = { x: -166.87, z: -295.13, n: [0.318, 0.948] }; // środek witryny przy ścianie i jej normalna w stronę chodnika
// Osie auta: x do przodu, z w prawo.
export const zAuta = (x, z) => [AUTO.x + x * cos(AUTO.a) - z * sin(AUTO.a), AUTO.z + x * sin(AUTO.a) + z * cos(AUTO.a)];
export const zeSklepu = (u, v) => [SKLEP.x + SKLEP.n[1] * u + SKLEP.n[0] * v, SKLEP.z - SKLEP.n[0] * u + SKLEP.n[1] * v]; // u w prawo dla patrzącego na witrynę, v od ściany
export const RYSIEK = { p: [1.36, 1.03], ang: AUTO.a - Math.PI / 2 }; // stoi przy prawym błotniku, twarzą do silnika
export const ROZMOWA = [2.8, 1.12]; // tu staje gracz do rozmowy (osie auta), widzi Ryśka i otwartą maskę
export const DRZWI = [1.05, 1.0]; // przed wejściem do sklepu
export const OKOLICA = { x: -141, z: -297, r: 42 }; // tu na mapach „mniej więcej jest sklep”: koło na chodniku, sklep leży w nim z boku, więc szyld trzeba wypatrzyć samemu
export const startAuta = () => { const [x, z] = zAuta(7, 1.6); return [x, z, (Math.atan2(AUTO.x - x, z - AUTO.z) * 180) / Math.PI, 0]; }; // [x, z, kierunek, pochylenie]: początek dla ?misja=auto, menu i Map
export const BRYLA = [[-2.05, -0.8], [2.05, -0.8], [2.05, 0.8], [-2.05, 0.8]].map(([x, z]) => zAuta(x, z));
export const BRYLA_R = [[0.95, 0.82], [1.75, 0.82], [1.75, 1.4], [0.95, 1.4]].map(([x, z]) => zAuta(x, z));
