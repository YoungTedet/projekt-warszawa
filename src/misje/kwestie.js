// Teksty pierwszej misji. `id` będzie nazwą pliku z nagraniem (glosy/misje/<id>), dlatego po nagraniu nie zmieniaj numerów. O = Oskar, T = Tentacion X, J = Jonasz, kolega ze spotu.
// Klip i nastrój opisują, jak postać to mówi. Przebieg obu rozmów według słów Tadeusza z 28.12.2026. { wybor: […] } to miejsce, w którym gracz decyduje, co powie Oskar (scena.js, `rozmowa`). To, co pada w trakcie partii, jest w gadka.js.
import { wszystkieGadki } from './gadka.js';

const O = (id, tekst, o = {}) => ({ id, kto: 'O', tekst, ...o }), T = (id, tekst, o = {}) => ({ id, kto: 'T', tekst, ...o }), J = (id, tekst, o = {}) => ({ id, kto: 'J', tekst, ...o });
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
  J('91', 'No gościu siedzi na środku murka i gra w szachy. I mówi, że stąd nie pójdzie, bo tu mu się gra najlepiej.', { klip: 'shrug' }),
  { wybor: [
    { ...ZALATWIE, dalej: [J('92', 'Dzięki, stary. Ja już nie mam do niego siły.')] },
    O('93', 'W szachy? Na naszym murku?', { dalej: [J('94', 'No. Też myślałem, że to żart. Pół godziny z nim gadam i nic.'), ZALATWIE] }),
    O('95', 'A gadałeś z nim normalnie?', { dalej: [J('96', 'Normalnie, grzecznie, niegrzecznie. Nawet mu batona dawałem.'), ZALATWIE] }),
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
export const PIWO_WIE = [J('140', 'I jak, działa?'), O('141', 'Gada do gońca. Chyba działa.', { nastroj: 'smiech' })];

// ---------- Tentacion X ----------
export const POCZATEK = [
  O('01', 'Siemano, stary, słuchaj, bo Iglica to jeden z najbardziej klasycznych spotów deskorolkowych w Warszawie i wszyscy tutaj jeżdżą. Mógłbyś iść usiąść gdzieś indziej?'),
  T('02', 'Stary, nie ma opcji. To moje ulubione miejsce w Warszawie do grania w szachy. We wszystkich innych gra mi się źle.'),
  { wybor: [
    O('03', 'Ale jak to, stary? Przecież w szachy możesz grać w każdym miejscu na ziemi.', { klip: 'shrug', dalej: [T('04', 'Wiem, ale tu gra mi się najlepiej i tyle. Zostaw mnie już w spokoju. Nie pójdę stąd, będę grał.', { wzrok: 'plansza' })] }),
    O('110', 'Tam masz ławkę. Oparcie, trochę cienia, pełen luksus.', { dalej: [T('111', 'Na ławce co chwilę ktoś się dosiada i pyta, kto wygrywa. Tu mam spokój. To znaczy miałem.', { wzrok: 'plansza' })] }),
    O('112', 'My tu jeździmy od lat. To jest nasz drugi dom.', { dalej: [T('113', 'To dobrze, że macie pierwszy. Ja stąd nie idę, będę grał.', { wzrok: 'plansza' })] }),
  ] },
  { wybor: [
    O('05', 'A co, ty niby jesteś jakimś dobrym szachistą?', { skutek: 'podpusc', dalej: [T('06', 'No, w sumie to jednym z najlepszych.', { nastroj: 'smiech' })] }),
    O('114', 'Grasz sam ze sobą. To kto właściwie wygrywa?', { skutek: 'wkurz', dalej: [T('115', 'Ja. Zawsze ja. W sumie to jestem jednym z najlepszych.', { nastroj: 'smiech' })] }),
    O('116', 'A ktoś cię tu kiedyś ograł?', { dalej: [T('117', 'Tu? Nikt. W sumie to jestem jednym z najlepszych.', { nastroj: 'smiech' })] }),
  ] },
  O('07', 'Ta? A jakbym cię pokonał w szachy, to poszedłbyś stąd?'),
  T('08', 'Tak. Ale nie ma opcji, żebyś mnie pokonał.', { nastroj: 'smiech' }),
];
export const ZNOWU = [T('10', 'I co, znowu ty? Siadasz do gry czy dalej będziesz mi stał w świetle?')];
// Cztery piwa od Jonasza. Tentacion X jest dorosły i mówi to wprost.
export const CZESTUJE = [
  O('142', 'Słuchaj, bez spiny. Mam cztery piwa. Dwa są dla ciebie.'),
  T('143', 'Dla mnie? A z jakiej okazji?'),
  { wybor: [
    O('144', 'Bo po piwie pewnie nie dasz rady grać.', { skutek: 'podpusc', dalej: [T('145', 'Ja? Ja po piwie gram jeszcze lepiej.', { nastroj: 'smiech' })] }),
    O('146', 'Bo na trzeźwo nie da się ciebie słuchać.', { skutek: 'wkurz', dalej: [T('147', 'Uważaj, bo wypiję i dalej będę gadał.')] }),
    O('148', 'Na zgodę. W końcu siedzimy tu razem.', { skutek: 'spokoj', dalej: [T('149', 'No dobra. To miłe. Podejrzane, ale miłe.')] }),
  ] },
  O('150', 'Tylko powiedz, że masz osiemnaście lat.'),
  T('151', 'Stary, mam dwadzieścia dwa. Pokazać ci dowód?', { nastroj: 'smiech' }),
  O('152', 'Wierzę. Trzymaj.'),
];
export const TOAST = [T('153', 'No to zdrowie.', { nastroj: 'smiech' }), O('154', 'Za murek.')];
export const PO_PIWIE = [T('155', 'Dobre. Czekaj, ja gram czarnymi, tak?'), O('156', 'Czarnymi.', { nastroj: 'smiech' }), T('157', 'No przecież wiem. Sprawdzam cię. Ruszaj.')];
export const SIADAJ = [T('11', 'Siadaj. Grasz białymi, żebyś potem nie marudził.')];
export const DOKONCZ = [T('12', 'Siadaj, nic nie ruszałem. Twój ruch.')];
export const NIE_TERAZ = [O('13', 'Dobra, wrócę tu.'), T('14', 'Wiem. Wszyscy wracają.', { wzrok: 'plansza' })];
export const WYCHODZI = [O('15', 'Muszę lecieć. Dokończymy.'), T('16', 'Partia poczeka. Murek też jest dalej mój.')];
export const WYGRANA = {
  mat: [T('20', 'Czekaj, czekaj… mat?'), O('21', 'Mat.', { nastroj: 'smiech' })],
  poddanie: [T('22', 'Dobra, nie ma sensu tego ciągnąć. Poddaję się.'), O('23', 'Serio?', { nastroj: 'smiech' })],
  dalej: [T('24', 'Stary. Nikt mnie tu jeszcze nie ograł.'), O('25', 'To jak, słowo to słowo?'), T('26', 'Słowo to słowo. Zbieram szachy, murek jest wasz.'), O('27', 'Dzięki. A na ławce też się dobrze gra, serio.', { nastroj: 'smiech' }), T('28', 'Zobaczymy. Ale rewanż będzie.')],
};
export const PRZEGRANA = { mat: [T('30', 'I mat. Mówiłem.', { nastroj: 'smiech' }), O('31', 'Miałeś farta.')], poddanie: [O('32', 'Dobra, poddaję się.'), T('33', 'Mówiłem. Murek zostaje mój.', { nastroj: 'smiech' })] };
export const REMIS = [T('35', 'Remis. Czyli nigdzie się nie ruszam.'), O('36', 'Remis to nie przegrana. Jeszcze raz.')];
export const NA_LAWCE = [T('40', 'I jak się jeździ? Muszę przyznać, na ławce też da się grać. Rewanż?')];
export const REWANZ = [T('41', 'Dobra, ale na murku. Jedna partia i potem wam go oddaję.')];
export const PO_REWANZU = { w: [T('42', 'Znowu? Dobra, muszę poćwiczyć.')], b: [T('43', 'No, wreszcie. Wracam na ławkę, murek dalej wasz.', { nastroj: 'smiech' })], r: [T('44', 'Remis. Uczciwie. Murek dalej wasz.')] };
export const EJ = [T('70', 'Ej! Uważaj na szachy!'), T('71', 'Stary, ten murek jest zajęty!'), T('72', 'Patrz, jak jeździsz, tu się gra!')]; // gdy ktoś przejeżdża tuż obok
// Wszystkie kwestie po jednym razie, także te z wyborów: do testu, nagrań i strony z tekstem.
const zbierz = (l) => l.flatMap((q) => q.wybor ? zbierz(q.wybor) : [q, ...zbierz([q.dalej ?? []].flat())]);
export const wszystkie = () => [...new Map(zbierz([WOLA, KOLEGA, KOLEGA_CZEKA, KOLEGA_WIE, KOLEGA_PO, NASZ, POMYSL, PIWO, PIWO_CZEKA, PIWO_WIE, CZESTUJE, TOAST, PO_PIWIE, POCZATEK, ZNOWU, SIADAJ, DOKONCZ, NIE_TERAZ, WYCHODZI, ...Object.values(WYGRANA), ...Object.values(PRZEGRANA), REMIS, NA_LAWCE, REWANZ, ...Object.values(PO_REWANZU), EJ, wszystkieGadki()].flat()).map((q) => [`${q.id} ${q.tekst}`, q])).values()];
