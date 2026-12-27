// Dodatkowe pliki z ruchami, wczytywane po klipy.bin i skaterzy.bin (nagrania.js). Klatki nie są zmieniane na dysku: lustro i dojście liczy gra przy wczytywaniu.
import { NAGRANIA } from './nagrania-spis.js';
import { ZYCIE, WIERSZE_ZYCIE } from './zycie-spis.js';
import { PACZKA, WIERSZE_PACZKI } from './paczka-spis.js';
import { ODSKOKI, WIERSZE_ODSKOK } from './odskok-spis.js';

export const DODATKI = [{ plik: 'odskok', wierszy: WIERSZE_ODSKOK, klipy: ODSKOKI }, { plik: 'zycie', wierszy: WIERSZE_ZYCIE, klipy: ZYCIE }, { plik: 'paczka', wierszy: WIERSZE_PACZKI, klipy: PACZKA }];
// Rzeczy w dłoni (telefon, kubek) postacie trzymają w prawej ręce. Te nagrania mają je w lewej, więc wchodzą do gry odbite, pod własną nazwą.
export const ODBITE = new Set(['zTelefon3', 'zTelefon4', 'zTelefon5', 'zTelefon6', 'zTelefon8', 'zTelefon9', 'zSiedzi4', 'zSiedzi5', 'zSiedzi6', 'zSiedzi7', 'zSiedzi8', 'zSiedzi18', 'zPije4', 'zPije5', 'zRozmowa1', 'zRozmowa2']);
// Drugi egzemplarz w lustrze, nazwa z „~” na końcu: rzecz trafia do prawej ręki albo z jednego nagrania są dwa różne ruchy.
export const LUSTRA = ['aText', 'aSelfie', 'aDrink', 'aCup', 'aSitCafe', 'aSitText', 'aTalk1', 'aTalk2', 'aTalk3', 'aTalk4', 'aTalk5', 'aTalk6', 'aLook1', 'aLook2', 'nIdle1', 'nShift', 'nWaitA', 'nWaitE', 'nWalk82', 'sFoldS', 'aSitTalk1', 'aSitTalk2', 'nSit2', 'nSit3', 'nSit10', 'nSit11', 'zRozmowa3', 'zCzeka10', 'zCzeka11', 'zSiedzi1', 'zSiedzi3', 'zSiedzi9', 'zSiedzi19', 'zSiedzi24', 'rZawraca', 'rZawraca3', 'rPiatka', 'rPiatka2', ...ODSKOKI.filter((c) => c.lustro && c.id !== 'oWraca').map((c) => c.id)];
// Nagrania, w których ktoś przestępuje i kręci się w miejscu. Dostają na początku i na końcu krok ze zwykłego stania, więc można je wstawić jako epizod bez ślizgania stóp.
export const Z_KROKIEM = ['zCzeka1', 'zCzeka2', 'zCzeka3', 'zCzeka4', 'zCzeka5', 'zCzeka8', 'zCzeka9', 'zRozmowa4', 'zSmiech2', 'zSmiech3', 'zKlotnia1', 'zTelefon8', 'rCzekaB', 'rZadyszka', 'rDroga', 'rDroga2', 'rDroga3', 'rRozgrzewka', 'rRozgrzewka2', 'rRozgrzewka3'], KROK = 0.8; // sekundy

export const STOI = NAGRANIA.find((c) => c.id === 'nIdle1'); // poza, z której i do której idzie dojście
const lustro = (c) => (c.id.endsWith('~') ? c.id.slice(0, -1) : `${c.id}~`);
const zPliku = (plik) => (c) => {
  const w = { ...c, plik, z: plik, odbij: ODBITE.has(c.id) }; if (!Z_KROKIEM.includes(c.id)) return w;
  const pre = Math.round((KROK * c.n) / c.dur); return { ...w, pre, zn: c.n, wypal: c.tor ?? null /* droga nagrania wchodzi w pozę, bo osoba stoi w stałym miejscu */, n: c.n + 2 * pre, dur: c.dur * (1 + (2 * pre) / c.n), fixed: true, once: true };
};
// Dwoje stojących twarzą w twarz co ODSTEP m (scenes.js, `para`) robi coś razem: [osoba 0, osoba 1]. Pole `para` w spisie mówi, jak stali względem siebie aktorzy; tu zamienia się w kroki od własnych miejsc do spotkania i z powrotem. Klipy mają nazwy z „@”.
export const RAZEM = [['rDlon', 'rDlon2', 2], ['rPociesza2', 'rPociesza', 0.6]].map(([a, b, waga]) => [`${a}@`, `${b}@`, waga]);
const ODSTEP = 1.15, zloz = ([p, b, k], [q, c, l]) => [p + q * Math.cos(k) + c * Math.sin(k), b + c * Math.cos(k) - q * Math.sin(k), k + l], odwroc = ([p, b, k]) => { const [x, z] = zloz([0, 0, -k], [-p, -b, 0]); return [x, z, -k]; };
const razem = (klipy) => RAZEM.flatMap(([a, b]) => {
  const A = klipy.get(a.slice(0, -1)), C = klipy.get(b.slice(0, -1)), P = A.para.slice(1).map((v) => v / 100), baza = [-(Math.hypot(P[0], P[1]) - ODSTEP) / 2, 0, Math.atan2(P[1], P[0])], druga = zloz(odwroc([ODSTEP, 0, Math.PI]), zloz(baza, P));
  return [[a, A, baza], [b, C, druga]].map(([id, c, T]) => { const tor = []; for (let i = 0; i < c.tor.length; i += 3) tor.push(...zloz(T, [c.tor[i] / 100, c.tor[i + 1] / 100, c.tor[i + 2] / 100]).map((v) => v * 100)); const pre = Math.round((KROK * c.n) / c.dur); return { ...c, id, odbij: false, pre, zn: c.n, wypal: tor, n: c.n + 2 * pre, dur: c.dur * (1 + (2 * pre) / c.n), fixed: true, once: true }; });
});
const nowe = DODATKI.flatMap((d) => d.klipy.map(zPliku(d.plik))), wszystkie = new Map([...NAGRANIA, ...nowe].map((c) => [c.id, c]));
// Kolejność = kolejność wczytywania: najpierw to, co widać najczęściej (chody i gesty), potem lustra starszych ruchów, na końcu reszta.
export const KLIPY_DODATKOW = [...nowe.filter((c) => c.stride > 0), ...LUSTRA.map((id) => wszystkie.get(id)).map((c) => ({ ...c, id: lustro(c), odbij: !c.odbij, z: c.plik ?? 'zycie' })) /* `tor` zostaje bez zmian: odwraca go wstawki.js */, ...nowe.filter((c) => !(c.stride > 0)), ...razem(wszystkie)];
