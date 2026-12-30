// Teksty pierwszej misji. `id` będzie nazwą pliku z nagraniem (glosy/misje/<id>), dlatego po nagraniu nie zmieniaj numerów. O = Oskar, T = Tentacion X, J = Jonasz, kolega ze spotu.
// Klip i nastrój opisują, jak postać to mówi. Przebieg obu rozmów według słów Tadeusza z 28.12.2026. { wybor: […] } to miejsce, w którym gracz decyduje, co powie Oskar (scena.js, `rozmowa`). To, co pada w trakcie partii, jest w gadka.js.
import { wszystkieGadki } from './gadka.js';
import { wszystkieOszustwa } from './oszustwo.js';
import { NA_POWAZNIE } from './szachy.js';

// Tentacion X streamuje partię z telefonu, który leży obok niego (stream.js), więc połowę rzeczy mówi do widzów. Kwestia o czacie albo live’ie idzie do telefonu: tam wtedy patrzy.
export const doCzatu = (t) => /czat|klip|live/i.test(t);
const O = (id, tekst, o = {}) => ({ id, kto: 'O', tekst, ...o }), T = (id, tekst, o = {}) => ({ id, kto: 'T', tekst, ...(doCzatu(tekst) && { wzrok: 'telefon' }), ...o }), J = (id, tekst, o = {}) => ({ id, kto: 'J', tekst, ...o });
export const IMIE = { O: 'Oskar', T: 'Tentacion X', J: 'Jonasz' };

// ---------- Jonasz ----------
export const WOLA = [J('80', 'Oskaaar! Oskar, chodź tutaj!'), J('81', 'Oskaaar! No chodź na chwilę!')];
const ZALATWIE = O('90', 'Dobra, poczekaj, spróbuję to załatwić.');
export const KOLEGA = [
  J('82', 'No siema, stary. Dawno cię nie widziałem.', { nastroj: 'smiech' }),
  { wybor: [
    O('83', 'Siema! No, trochę mnie nie było.', { dalej: [J('84', 'No trochę? Myślałem, że sprzedałeś deskę. Słuchaj, jest problem. Ktoś zajął nam spot.')] }),
    O('85', 'Siema. Czemu się tak drzesz?', { dalej: [J('86', 'Bo jest problem, stary. Ktoś zajął nam spot.')] }),
    O('87', 'Siema, siema. Jeździmy?', { dalej: [J('88', 'Właśnie nie bardzo. Jest problem. Ktoś zajął nam spot.')] }),
  ] },
  O('89', 'Jak to zajął?'),
  J('91', 'No gościu siedzi na środku murka i streamuje szachy. Gada do telefonu. I mówi, że stąd nie pójdzie, bo ma tu najlepszy kadr.', { klip: 'shrug' }),
  { wybor: [
    { ...ZALATWIE, dalej: [J('92', 'Dzięki, stary. Ja już nie mam do niego siły.')] },
    O('93', 'W szachy? Na naszym murku?', { dalej: [J('94', 'No. Też myślałem, że to żart. Pół godziny z nim gadam i nic.'), ZALATWIE] }),
    O('95', 'A gadałeś z nim normalnie?', { dalej: [J('96', 'Normalnie, grzecznie, niegrzecznie. Nawet mu batona dawałem. Czat kazał mu wziąć i dalej siedzi.'), ZALATWIE] }),
  ] },
  J('118', 'I słuchaj: jak go podpuścisz, to robi wszystko bez myślenia. Tylko go nie wkurzaj, bo wtedy się skupia.'),
];
export const KOLEGA_CZEKA = [J('97', 'I co? Gadałeś z nim?'), O('98', 'Jeszcze nie. Zaraz idę.')];
export const KOLEGA_WIE = [J('99', 'I co, pójdzie sobie?'), O('100', 'Pójdzie, jak go ogram w szachy.'), J('101', 'Ty grasz w szachy?', { nastroj: 'smiech' }), O('102', 'Zaraz się okaże.')];
export const KOLEGA_PO = [J('103', 'Stary, ograłeś go w szachy. Ja dalej w to nie wierzę.', { nastroj: 'smiech' }), O('104', 'Ja też nie. Dobra, jeździmy.')];
export const NASZ = J('105', 'Oskaaar! Murek jest nasz!');

// Po przegranej: Jonasz ma cztery piwa i pomysł (życzenie Tadeusza z 28.12.2026).
export const POMYSL = J('119', 'Oskaaar! Chodź tu, mam pomysł!');
export const PIWO = [
  J('120', 'I co, ograł cię?'),
  { wybor: [
    O('121', 'Nic nie mów.', { dalej: [J('122', 'Nic nie mówię. Ale wszystko widziałem.')] }),
    O('123', 'Miał farta.', { dalej: [J('124', 'No. Długo miał tego farta.')] }),
    O('125', 'Ten gość to maszyna.', { dalej: [J('126', 'Maszynę też da się zepsuć.')] }),
  ] },
  J('127', 'Dobra, mam rozwiązanie. Cztery piwa. Miały być na wieczór, ale sytuacja jest poważna.', { wzrok: 'piwo', patrz: 'piwo' }),
  O('128', 'I co mam z nimi zrobić?'),
  J('129', 'Dwa dajesz jemu, dwa pijesz sam. Po dwóch piwach nikt nie gra dobrze w szachy.'),
  { wybor: [
    O('130', 'To ja też nie będę grał dobrze.', { dalej: [J('131', 'Ty i tak nie grasz dobrze. Nie masz nic do stracenia.', { nastroj: 'smiech' })] }),
    O('132', 'Stary, to jest genialne.', { dalej: [J('133', 'Wiem. Czasem sam się siebie boję.', { nastroj: 'smiech' })] }),
    O('134', 'To nie jest trochę nie fair?', { dalej: [J('135', 'A zajmowanie murka deskorolkowcom jest fair?', { klip: 'shrug' })] }),
  ] },
  J('136', 'Tylko zapytaj go, czy ma osiemnaście lat. Małolatów nie rozpijamy.'),
  O('137', 'Jasne. Dzięki, stary.'),
];
export const PIWO_CZEKA = [J('138', 'I co, wypił?'), O('139', 'Jeszcze nie. Zaraz idę.')];
export const PIWO_WIE = [J('140', 'I jak, działa?'), O('141', 'Gada do gońca. Chyba działa.', { nastroj: 'smiech' }), J('158', 'To pokaż mu coś z boku i przestaw sobie figurę. Tylko pogadaj z nim potem, bo ten jego czat wszystko widzi.')];

// ---------- Tentacion X ----------
export const POCZATEK = [
  O('01', 'Siemano, stary, słuchaj, bo Iglica to jeden z najbardziej klasycznych spotów deskorolkowych w Warszawie i wszyscy tutaj jeżdżą. Mógłbyś iść usiąść gdzieś indziej?'),
  T('02', 'Czat, mamy gościa. Chłop z deską. Stary, ja tu mam live’a, nie wstanę.'),
  { wybor: [
    O('03', 'Ale jak to, stary? Przecież w szachy możesz grać w każdym miejscu na ziemi.', { klip: 'shrug', dalej: [T('04', 'Mogę wszędzie, ale tu mam zasięg, światło i Pałac w kadrze. Nie idę. Czat, piszcie mu, że nie idę.')] }),
    O('110', 'Tam masz ławkę. Oparcie, trochę cienia, pełen luksus.', { dalej: [T('111', 'Na ławce mam słońce w obiektyw i wyglądam jak świadek koronny. Tu gram, tu streamuję.')] }),
    O('112', 'My tu jeździmy od lat. To jest nasz drugi dom.', { dalej: [T('113', 'To dobrze, że macie pierwszy. A ja tu mam ustawiony kadr. Czat, ruszamy kadr? No właśnie. Nie ruszamy.')] }),
  ] },
  { wybor: [
    O('05', 'A co, ty niby jesteś jakimś dobrym szachistą?', { skutek: 'podpusc', dalej: [T('06', 'Czat, on pyta, czy ja jestem dobry. Stary, jednym z najlepszych.', { nastroj: 'smiech' })] }),
    O('114', 'Grasz sam ze sobą. To kto właściwie wygrywa?', { skutek: 'wkurz', dalej: [T('115', 'Ja. Za każdym razem ja. Czat świadkiem, że to żaden przypadek.', { nastroj: 'smiech' })] }),
    O('116', 'A ktoś cię tu kiedyś ograł?', { dalej: [T('117', 'Na streamie? Nikt. Były lagi, ale to się nie liczy.', { nastroj: 'smiech' })] }),
  ] },
  O('07', 'Ta? A jakbym cię pokonał w szachy, to poszedłbyś stąd?'),
  T('08', 'Ty? Ze mną? Dobra, jak przegram, to wstaję. Czat, robimy głosowanie, w ilu ruchach.', { nastroj: 'smiech' }),
];
export const ZNOWU = [T('10', 'Czat, wrócił. Mówiłem, że wróci. Siadasz do gry czy dalej będziesz mi stał w świetle?')];
// Cztery piwa od Jonasza. Tentacion X jest dorosły i mówi to wprost.
export const CZESTUJE = [
  O('142', 'Słuchaj, bez spiny. Mam cztery piwa. Dwa są dla ciebie.'),
  T('143', 'Czat, sponsor przyszedł. A z jakiej okazji?'),
  { wybor: [
    O('144', 'Bo po piwie pewnie nie dasz rady grać.', { skutek: 'podpusc', dalej: [T('145', 'Ja? Ja po piwie gram jeszcze lepiej. Czat, zapiszcie to.', { nastroj: 'smiech' })] }),
    O('146', 'Bo na trzeźwo nie da się ciebie słuchać.', { skutek: 'wkurz', dalej: [T('147', 'Tysiąc osób słucha i nikt nie narzeka. Dobra, dwie osoby narzekają.')] }),
    O('148', 'Na zgodę. W końcu siedzimy tu razem.', { skutek: 'spokoj', dalej: [T('149', 'Czat, to jest miłe. Podejrzane, ale miłe.')] }),
  ] },
  O('150', 'Tylko powiedz, że masz osiemnaście lat.'),
  T('151', 'Stary, mam dwadzieścia dwa. Mam pokazać dowód na live? Nie pokażę dowodu na live.', { nastroj: 'smiech' }),
  O('152', 'Wierzę. Trzymaj.'),
];
export const TOAST = [T('153', 'No to zdrowie. Czat, wy bierzecie wodę.', { nastroj: 'smiech' }), O('154', 'Za murek.')];
export const PO_PIWIE = [T('155', 'Dobre. Teraz gram na czuja. Szachy to jest czucie. Czekaj, ja mam czarne, tak?'), O('156', 'Czarnymi.', { nastroj: 'smiech' }), T('157', 'No przecież wiem. Sprawdzałem cię. Czat też wiedział. Ruszaj.')];
export const SIADAJ = [T('11', 'Siadaj. Bierzesz białe, żebyś potem nie marudził. Czat, startujemy.')];
// „Gramy na poważnie”: `wynik` to siła przeciwnika w tej partii (życzenie Tadeusza z 30.12.2026).
export const POWAZNIE = [
  O('159', 'Tylko tym razem gramy na poważnie.'),
  T('160', 'Na poważnie? A jak bardzo?'),
  { wybor: [
    O('161', 'Poważnie.', { skrot: `Poważnie (${NA_POWAZNIE[0]} elo)`, wynik: NA_POWAZNIE[0], dalej: [T('162', 'Dobra. Czat, przez chwilę was nie czytam. Bierz białe.')] }),
    O('163', 'Bardzo poważnie.', { skrot: `Bardzo poważnie (${NA_POWAZNIE[1]} elo)`, wynik: NA_POWAZNIE[1], dalej: [T('164', 'Uuu. Czat, cisza na sali. Bierz białe i nie marudź potem.')] }),
    O('165', 'Bardzo, bardzo poważnie.', { skrot: `Bardzo, bardzo poważnie (${NA_POWAZNIE[2]} elo)`, wynik: NA_POWAZNIE[2], dalej: [T('166', 'Czat, klipujcie od teraz. Stary, sam tego chciałeś.', { nastroj: 'smiech' })] }),
    O('167', 'Najpoważniej, jak się da. Tryb pro.', { skrot: `Tryb pro (${NA_POWAZNIE[3]} elo)`, wynik: NA_POWAZNIE[3], dalej: [T('168', 'Tryb pro? Dobra. Czat, od teraz to nie są żarty.')] }),
  ] },
];
export const DOKONCZ = [T('12', 'Siadaj, nic nie ruszałem. Czat pilnował. Twój ruch.')];
export const NIE_TERAZ = [O('13', 'Dobra, wrócę tu.'), T('14', 'Czat, uciekł. Wróci. Wszyscy wracają.')];
export const WYCHODZI = [O('15', 'Muszę lecieć. Dokończymy.'), T('16', 'Czat, gość wychodzi w trakcie. Partia poczeka, murek dalej jest mój.')];
export const WYGRANA = {
  mat: [T('20', 'Czekaj, czekaj… Czat, to jest mat?'), O('21', 'Mat.', { nastroj: 'smiech' })],
  poddanie: [T('22', 'Dobra, poddaję się. Czat, to się nazywa klasa.'), O('23', 'Serio?', { nastroj: 'smiech' })],
  dalej: [T('24', 'Laga miałem.', { wzrok: 'telefon' }), O('25', 'Na żywo?'), T('26', 'No, na żywo miałem laga.'), O('27', 'To jak, słowo to słowo?', { nastroj: 'smiech' }), T('28', 'Słowo to słowo. Czat, przenosimy studio na ławkę. Murek jest wasz.'), O('29', 'Dzięki. Tam też jest zasięg, serio.', { nastroj: 'smiech' }), T('34', 'Zobaczymy. Ale rewanż będzie. I będzie zapowiedziany.')],
};
export const PRZEGRANA = { mat: [T('30', 'I mat. Czat, co ja mówiłem? No co ja mówiłem?', { nastroj: 'smiech' }), O('31', 'Miałeś farta.')], poddanie: [O('32', 'Dobra, poddaję się.'), T('33', 'Czat, poddał się. Murek zostaje w studiu.', { nastroj: 'smiech' })] };
export const REMIS = [T('35', 'Remis. Czat, remis z czarnych to jest wygrana. Nigdzie się nie ruszam.'), O('36', 'Remis to nie przegrana. Jeszcze raz.')];
export const NA_LAWCE = [T('40', 'Czat, patrzcie, kto przyszedł. Studio na ławce, dzień kolejny. Muszę przyznać, da się. Rewanż?')];
export const REWANZ = [T('41', 'Dobra, ale na murku, bo tam lepszy kadr. Jedna partia i wam go oddaję.')];
export const PO_REWANZU = { w: [T('42', 'Czat, on to wcześniej ćwiczył. Ja nic nie ćwiczyłem. Tyle powiem.')], b: [T('43', 'Wreszcie! Klipujcie to! Dobra, wracam na ławkę, murek dalej wasz.', { nastroj: 'smiech' })], r: [T('44', 'Remis. Czat jest podzielony. Murek dalej wasz.')] };
export const EJ = [T('70', 'Ej! Live jest! Uważaj na telefon!'), T('71', 'Czat, znowu jeden. Stary, murek zajęty!'), T('72', 'Patrz, jak jeździsz! Tu tysiąc osób patrzy!')]; // gdy ktoś przejeżdża tuż obok
// Wszystkie kwestie po jednym razie, także te z wyborów: do testu, nagrań i strony z tekstem.
const zbierz = (l) => l.flatMap((q) => q.wybor ? zbierz(q.wybor) : [q, ...zbierz([q.dalej ?? []].flat())]);
export const wszystkie = () => [...new Map(zbierz([WOLA, KOLEGA, KOLEGA_CZEKA, KOLEGA_WIE, KOLEGA_PO, NASZ, POMYSL, PIWO, PIWO_CZEKA, PIWO_WIE, CZESTUJE, TOAST, PO_PIWIE, POCZATEK, ZNOWU, SIADAJ, POWAZNIE, DOKONCZ, NIE_TERAZ, WYCHODZI, ...Object.values(WYGRANA), ...Object.values(PRZEGRANA), REMIS, NA_LAWCE, REWANZ, ...Object.values(PO_REWANZU), EJ, wszystkieGadki(), wszystkieOszustwa()].flat()).map((q) => [`${q.id} ${q.tekst}`, q])).values()];
