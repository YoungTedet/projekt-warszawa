// Teksty misji „Trzy kubki”. O: Oskar, W: Waldek (cwaniak), S: Sylwek (wspólnik, udaje obcego), B: Basia (przyjechała z Krakowa). Numer to nazwa przyszłego nagrania.
export const IMIE = { W: 'Waldek', S: 'Sylwek', B: 'Basia' };
const q = (nr, kto, tekst, o = {}) => ({ nr: `kubki-${String(nr).padStart(2, '0')}`, kto, tekst, ...o });
export const WOLA = [q(1, 'W', 'Tu jest, tu jej nie ma! Gdzie kulka, tam kasa!'), q(2, 'W', 'Podchodzimy, nie gapimy się! Oczy masz? To masz i pieniądze!'), q(3, 'W', 'Trzy kubki, jedna kulka! Prościej się nie da, panie kochany!')];
export const POCZATEK = [
  q(4, 'B', 'Ale ja patrzyłam cały czas! Była pod środkowym!'), q(5, 'W', 'Była, była, i się zmyła. Dwieście złotych, proszę pani. Dziękuję za wizytę w stolicy.'),
  q(6, 'S', 'Ja przed chwilą wygrałem stówę! Obcy człowiek jestem, pierwszy raz go widzę!', { nastroj: 'smiech' }), q(7, 'W', 'O, młodzież! Kolega ma bystre oko, od razu widać. Zagramy?'),
];
// Co Oskar powie na wejściu, to zostaje: naiwny = Waldek się rozluźnia, czujny = tłum staje za Oskarem, ale Waldek jest szybszy, cynk = Basia szturcha, gdy coś zobaczy.
export const WEJSCIE = { wybor: [
  q(8, 'O', 'Ale fajne! To jakaś magia? Nigdy w to nie grałem.', { skutek: 'naiwny', dalej: [q(9, 'W', 'Sama magia, synku. Rozluźnij się, ja też się rozluźnię.', { nastroj: 'smiech' })] }),
  q(10, 'O', 'Znam ten numer. Ten pan obok to pana kolega.', { skutek: 'czujny', dalej: [q(11, 'S', 'Ja? Ja tu na tramwaj czekam!'), q(12, 'W', 'Tu nie ma tramwaju, Sylw... proszę pana. No dobra, mądrala. To zagramy szybciej.')] }),
  q(13, 'O', 'Proszę pani, co się stało?', { skutek: 'cynk', dalej: [q(14, 'B', 'On coś robi z ręką, ale nie wiem kiedy. Będę patrzeć razem z tobą. Szturchnę cię, jak zobaczę!'), q(15, 'W', 'Szeptać to w kościele. Grasz czy zasłaniasz słońce?')] }),
] };
export const WRACA = [[q(16, 'W', 'O, wrócił! Ciągnie wilka do kubka.')], [q(17, 'W', 'Znowu ty? Dobra, ale ręce trzymaj przy sobie.')]];
export const STAWIAJ = [q(18, 'W', 'To ile kładziesz?'), q(19, 'W', 'Kasa na karton. Ile?'), q(20, 'W', 'Odważnie czy po studencku?')];
export const ZA_BASIE = q(21, 'B', 'Graj za moje. Mam jeszcze dziesięć złotych i zero godności.'), PATRZ = [q(22, 'W', 'Kulka jest tu. Patrz na kulkę, nie na mnie.'), q(23, 'W', 'Widzisz? Tu siedzi. No to jedziemy.'), q(24, 'W', 'Kulka wchodzi, kubek schodzi. Uwaga!')];
export const GADA = [q(25, 'W', 'Tu była, tam była, babcia ją zgubiła.'), q(26, 'W', 'Patrzy, patrzy i nic nie widzi.'), q(27, 'W', 'Raz na lewo, raz na Pragę.'), q(28, 'W', 'Ręka szybsza niż dziewiętnastka na Marszałkowskiej.'), q(29, 'S', 'Ja bym stawiał na środkowy! Tak tylko mówię, obcy jestem.')];
export const UWAGA = [q(30, 'S', 'O kurczę! Lewandowski! Tam, przy schodach!'), q(31, 'S', 'Straż miejska idzie! Tam, na górze!'), q(32, 'S', 'Ludzie, gołąb kradnie zapiekankę!')];
export const GDZIE = [q(33, 'W', 'I stop. Gdzie kulka?'), q(34, 'W', 'No, bystrzaku. Który?')];
export const WYGRANA = [q(35, 'W', 'No proszę! Ma chłopak oko. Szczęście początkującego.'), q(36, 'W', 'Trafił. Zdarza się nawet zepsutemu zegarowi.'), q(37, 'S', 'Widzicie? Każdy może wygrać! Zupełnie każdy!', { nastroj: 'smiech' })];
export const PRZEGRANA = [q(38, 'W', 'Ojej, pusto. Kulka była tutaj, o. Dziękuję bardzo.', { nastroj: 'smiech' }), q(39, 'W', 'Pudło! A tak dobrze ci szło, aż do końca.', { nastroj: 'smiech' }), q(40, 'S', 'Oj, prawie! Teraz to już na pewno trafisz!')];
export const PODPOWIEDZ = { dlon: q(41, 'B', 'Uniósł kubek od swojej strony! Kulka wyszła tyłem, prosto do ręki!'), przerzut: q(42, 'B', 'Dwa kubki się stuknęły i kulka przeskoczyła! Jestem pewna!'), uwaga: q(43, 'B', 'Jak ten drugi krzyknął, wszyscy się odwrócili. Nie patrz na niego, patrz na kubki!') };
export const FALSZ = [[q(44, 'O', 'Mam cię! Pokaż rękę!'), q(45, 'W', 'Proszę. Pięć palców, zero kulek. A kolejka przepadła, bo przerwałeś.')], [q(46, 'O', 'Stop! Oszukujesz!'), q(47, 'W', 'Kulka leży pod kubkiem, jak Pan Bóg przykazał. Za nerwy się płaci.')]];
export const FALSZ_TLUM = q(48, 'B', 'Dajcie mu spokój, chłopak pilnuje! Oddaj mu pieniądze!');
// Trzy wpadki. Po dwóch pierwszych Waldek się wykręca, a odpowiedź Oskara zmienia następne rozdania.
export const WPADKA = {
  dlon: [q(49, 'O', 'Mam cię! Otwórz rękę!'), q(50, 'W', 'Jaką rękę? A, tę rękę. No popatrz, przykleiła się. Lato, dłonie się pocą.')],
  przerzut: [q(51, 'O', 'Stop! Kulka przeskoczyła pod drugi kubek!'), q(52, 'W', 'Przeskoczyła, bo wiatr. Tu na Patelni strasznie ciągnie od metra.')],
  uwaga: [q(53, 'O', 'Nikogo tam nie ma! A kulkę masz w ręce!'), q(54, 'W', 'Sylwek, miałeś krzyczeć głośniej... znaczy, kto to w ogóle jest?')],
};
export const PO_WPADCE = [
  { wybor: [q(55, 'O', 'Spoko, każdemu się zdarza. Gramy dalej?', { skutek: 'naiwny', dalej: [q(56, 'W', 'I to jest kultura! Uczcie się od młodzieży.')] }), q(57, 'O', 'Ludzie, widzieliście to? Patrzcie mu na ręce!', { skutek: 'czujny', dalej: [q(58, 'B', 'Ja już patrzę! Wszyscy patrzymy!')] })] },
  { wybor: [q(59, 'O', 'Drugi wiatr dzisiaj. Trzeciego nie będzie, co?', { skutek: 'czujny', dalej: [q(60, 'W', 'Prognoza jest zmienna, kolego.')] }), q(61, 'O', 'Proszę pani, niech pani pilnuje tego obok.', { skutek: 'cynk', dalej: [q(62, 'B', 'Z przyjemnością. Mam z nim rachunki do wyrównania.'), q(63, 'S', 'Ale ja naprawdę na tramwaj...')] })] },
];
export const FINAL = [q(64, 'B', 'Trzeci raz! To nie gra, to kradzież! W Krakowie by to nie przeszło!'), q(65, 'W', 'Spokojnie, spokojnie! Dogadamy się. Jesteśmy przecież kulturalni ludzie.')];
export const WYROK = { wybor: [
  q(66, 'O', 'Szanowni państwo, wielkie brawa dla magika! Kulka była w rękawie!', { skrot: 'Brawa dla magika! (zawstydź go przed wszystkimi)', wynik: 'zostaje', dalej: [q(67, 'W', 'Nie klaszczcie... no nie klaszczcie, matka tędy na bazar chodzi.', { wzrok: 'ziemia' }), q(68, 'B', 'Oddaj pieniądze, to przestaniemy.'), q(69, 'W', 'Oddaję, oddaję. Od dziś gram uczciwie i za darmo. Zobaczycie, jaki to wstyd.')] }),
  q(70, 'O', 'Oddawaj ludziom kasę, bo dzwonię po straż miejską. Tę prawdziwą.', { skrot: 'Oddaj kasę, bo dzwonię po straż! (przegoń go)', wynik: 'uciekl', dalej: [q(71, 'W', 'Bierzcie, bierzcie! Sylwek, karton! Zostaw karton! Nogi!'), q(72, 'S', 'Ja go nie znam! Waldek, czekaj na mnie!')] }),
] };
export const NAGRODA = { zostaje: [q(73, 'B', 'Dziękuję! Odzyskałam wszystko. To dla ciebie, za dobre oko.'), q(74, 'O', 'Nie ma sprawy. Następnym razem polecam muzeum.')], uciekl: [q(75, 'B', 'Uciekł i zostawił całą kasę! Połowa jest twoja, bohaterze.'), q(76, 'O', 'Welcome to Warsaw.')] };
export const UCZCIWY = [[q(77, 'W', 'O, mój kat. Uczciwie i za darmo, jak kazałeś. Rekord chcesz pobić?')], [q(78, 'W', 'Wiesz, że ludzie teraz biją mi brawo? Mama jest dumna. Gramy?')]];
export const REKORD = { trafia: [q(79, 'W', 'Jest! To teraz szybciej.'), q(80, 'W', 'Znowu! Ty masz oczy czy kamery?')], pudlo: [q(81, 'W', 'Pudło! I tym razem naprawdę uczciwe, zobacz.')], nowy: [q(82, 'W', 'Nowy rekord! Zapisuję na kartonie.')] };
export const PA = [q(83, 'W', 'Idź, idź. Kubki nie uciekną.'), q(84, 'W', 'Pieniądz nie lubi czekać, ale ja poczekam.')];
