// Teksty misji „Nagraj mi to”. `id` będzie nazwą pliku z nagraniem, dlatego po nagraniu nie zmieniaj numerów. O = Oskar, R = Radek, skater, który kręci film.
// { wybor: […] } to miejsce, w którym gracz decyduje, co powie Oskar, a `skutek` mówi misji (film.js), co się od tego zmienia.
const O = (id, tekst, o = {}) => ({ id: `f${id}`, kto: 'O', tekst, ...o }), R = (id, tekst, o = {}) => ({ id: `f${id}`, kto: 'R', tekst, ...o }), smiech = { nastroj: 'smiech' };
export const IMIE = { R: 'Radek' };
export const WOLA = [R('01', 'Ej! Umiesz trzymać kamerę?'), R('02', 'Hej, ty z deską! Nagrasz mi coś?'), R('03', 'Szukam operatora! Płacę!')];

export const POCZATEK = [
  R('10', 'Siema! Ty jeździsz, nie? Bo ja mam trzy dni na film, a operator właśnie złamał rękę. Kamera cała, spokojnie.'),
  { wybor: [
    O('11', 'Na desce?', { dalej: [R('12', 'Gorzej. Na schodach ruchomych.', smiech)] }),
    O('13', 'I co ja mam z tym wspólnego?', { dalej: [R('14', 'Masz dwie zdrowe ręce. To dzisiaj duża zaleta.', smiech)] }),
    O('15', 'Dobrze trafiłeś, umiem trzymać kamerę.', { dalej: [R('16', 'Wszyscy tak mówią, a potem oglądam pół godziny chodnika.')] }),
  ] },
  R('17', 'Sprawa jest prosta. Ja jadę i robię triki, a ty jedziesz za mną i trzymasz mnie w kadrze. Trzy ujęcia, tu, na placu.'),
  R('08', 'A kręcimy na tym. Sonia VX-1000, starsza ode mnie. Taśma, rybie oko, wszystkie dobre filmy na desce są z takiej.', { wzrok: 'kamera', patrz: 'kamera' }),
  { wybor: [O('09', 'Przecież mam kamerę w telefonie.', { dalej: [R('07', 'Telefonem to się nagrywa kota. Deskę nagrywa się Sonią.', smiech)] }), O('06', 'O stary, prawdziwa VX! Skąd ją masz?', { dalej: [R('05', 'Od wujka, z wesel. Na pierwszej taśmie dalej jest oczepinowy taniec.', smiech)] })] },
  { wybor: [
    O('18', 'A co ja z tego mam?', { dalej: [R('19', 'Płacę od wyświetleń. Dobry film to dobra kasa, a słaby film to na kebaba.')] }),
    O('20', 'Zrobię to dla sztuki.', { skutek: 'sztuka', dalej: [R('21', 'Szanuję. I tak ci zapłacę, ale teraz mówię o tobie wszystkim znajomym.', smiech)] }),
  ] },
];
export const RYZYKO = [
  R('22', 'To co jeździmy? Mogę spokojnie i czysto, a mogę na ostro. Na ostro lepiej się ogląda, ale jest szybciej i mogę się wyłożyć.'),
  { wybor: [O('23', 'Dawaj na ostro.', { skutek: 'ostro', dalej: [R('24', 'I o to chodzi. Tylko nie zostawaj z tyłu.')] }), O('25', 'Lepiej spokojnie, ale czysto.', { skutek: 'luz', dalej: [R('26', 'Dobra. Będzie ładnie, jak w reklamie wody.')] })] },
];
export const STYL = [
  R('27', 'I jak mnie bierzesz? Z bliska czuć prędkość, ale każdy błąd widać. Szeroko jest łatwiej, za to mniej się dzieje.'),
  { wybor: [O('28', 'Z bliska. Będziesz wielki.', { skutek: 'blisko', dalej: [R('29', 'Tylko nie wjedź mi w nogi.')] }), O('30', 'Szeroko. Niech widać miasto.', { skutek: 'szeroko', dalej: [R('31', 'Może być. Pałac i tak chciał być w filmie.', smiech)] })] },
];
export const START = [R('32', 'Mówię ci przed każdym trikiem, co będzie. Trzymaj kamerę nisko, za uchwyt, a jednym okiem patrz na ludzi.'), O('33', 'Jedziemy.')];
export const NIE_TERAZ = O('34', 'Nie teraz, muszę lecieć.');
export const SZKODA = R('35', 'Spoko. Będę tu stał i udawał, że mam operatora.', smiech);

// Po ujęciu: co mówi Radek, zanim zobaczy nagranie. Klucz to numer ujęcia.
export const PO = [R('40', 'Dobra, pierwsze za nami! I jak wyszło?'), R('41', 'Uff. Ta linia była długa. Mamy to?'), R('42', 'Nogi mi odpadają. Powiedz, że się nagrało.')];
export const DOBRZE = [
  O('43', 'Mamy to. Lecimy dalej.', { wynik: 'dalej', dalej: [R('44', 'Wiedziałem, że dobrze trafiłem.', smiech)] }),
  O('45', 'Dobre, ale stać mnie na lepsze. Jeszcze raz.', { wynik: 'znowu', dalej: [R('46', 'O, perfekcjonista. No dobra, od początku.')] }),
];
export const SLABO = [
  O('47', 'Szczerze? Nie wyszło mi. Powtórzmy.', { skutek: 'szczery', wynik: 'znowu', dalej: [R('48', 'Dzięki, że mówisz. Będę zwalniał, jak zostaniesz z tyłu, a ty trzymaj kamerę obiema rękami.')] }),
  O('49', 'Wyszło super. Jedziemy dalej.', { skutek: 'sciema', wynik: 'dalej', dalej: [R('50', 'Serio? Ekstra! To nie oglądam, wierzę ci na słowo.', smiech)] }),
  O('51', 'Tak sobie, ale zostawmy.', { wynik: 'dalej', dalej: [R('52', 'Trudno. Przynajmniej jest szczerze.')] }),
];
// Radek się przewrócił.
export const WYWALIL = [
  R('55', 'Ała. Ała, ała. Powiedz, że tego nie nagrałeś.'),
  { wybor: [
    O('56', 'Mam wszystko. To idzie do filmu.', { skutek: 'wpadka', dalej: [R('57', 'Moja mama to zobaczy. No trudno, ludzie lubią, jak ktoś leży.', smiech)] }),
    O('58', 'Już skasowane. Nic ci nie jest?', { skutek: 'kasuje', dalej: [R('59', 'Żyję. Dzięki, stary, to było ładne z twojej strony. Dorzucę ci coś ekstra.')] }),
  ] },
  R('60', 'Dobra, wstaję. Teraz wyląduję, zobaczysz.'),
];
export const POZA_KADREM = [R('61', 'Ała. Nagrałeś to chociaż?'), O('62', 'Nagrałem chodnik.'), R('63', 'Czyli leżałem na darmo. Super. Jeszcze raz.')];
export const TY_LEZYSZ = [R('64', 'Wszystko całe? Kamera cała?'), O('65', 'Ja też cały, dzięki, że pytasz.'), R('66', 'No to od początku.', smiech)];
export const ZGUBIONY = [R('67', 'Halo! Ja tu robiłem triki, a ty gdzie byłeś?'), O('68', 'Zwiedzałem.'), R('69', 'To jeszcze raz, tylko teraz za mną.', smiech)];
export const PRZERWANE = [R('70', 'Co jest? Czemu stoimy?')];
export const PRZERWANE_WYBOR = [O('71', 'Nic, od początku.', { wynik: 'znowu', dalej: [R('72', 'Dobra, wracam na start.')] }), O('73', 'Muszę lecieć. Dokończymy innym razem.', { wynik: 'koniec', dalej: [R('74', 'Szkoda. Będę tu, jakby co.')] })];

// Montaż i premiera.
export const MONTAZ = [
  R('80', 'Mamy trzy ujęcia! Składam to teraz, na kolanie. Potrzebuję tylko tytułu.'),
  { wybor: [O('81', 'Radek kontra Pałac.', { skutek: 't0', dalej: [R('82', 'Mocne. Tylko musi się coś dziać, bo inaczej Pałac wygra.')] }), O('83', 'Spokojna niedziela.', { skutek: 't1', dalej: [R('84', 'Ładne. Pod spokojną jazdę będzie jak znalazł.')] }), O('85', 'Warszawa z chodnika.', { skutek: 't2', dalej: [R('86', 'Klasyka. Pasuje do wszystkiego.')] })] },
  R('114', 'I muzyka. Bez muzyki to jest monitoring, nie film.'),
  { wybor: [O('115', 'Punk. Szybko i brudno.', { skutek: 'punk', dalej: [R('116', 'Trzy akordy i do przodu. Do ostrej jazdy idealne.')] }), O('117', 'Spokojny bit, taki do kiwania głową.', { skutek: 'bity', dalej: [R('118', 'O, na luzie. Jak ktoś spokojnie płynie, to siada elegancko.')] }), O('119', 'Bez muzyki. Niech słychać deskę.', { skutek: 'cisza', dalej: [R('120', 'Szanuję. Same kółka i beton.')] })] },
  R('87', 'Dobra, oglądamy.'),
];
export const TYTULY = ['Radek kontra Pałac', 'Spokojna niedziela', 'Warszawa z chodnika'];
export const SCIEMA_WYSZLA = [
  R('90', 'Moment. Mówiłeś, że wyszło super. Tu w ogóle nie widać, co robię.'),
  { wybor: [O('91', 'Głupio mi było powiedzieć. Sorry.', { skutek: 'przeprosil', dalej: [R('92', 'No dobra. Następnym razem mów od razu, mogliśmy to powtórzyć.')] }), O('93', 'To jest styl artystyczny.', { skutek: 'styl', dalej: [R('94', 'To w takim razie zapłata też będzie artystyczna.')] })] },
];
export const OCENY = { swietny: [R('95', 'Stary. Wyglądam lepiej niż na żywo. Wrzucam to w tej chwili!', smiech)], dobry: [R('96', 'No i elegancko! Da się to oglądać. Wrzucam.', smiech)], sredni: [R('97', 'Bywało gorzej. Bywało też lepiej. Wrzucam, zobaczymy.')], slaby: [R('98', 'Hm. Chodnik wyszedł bardzo ładnie. Wrzucam, może ktoś lubi chodniki.')] };
export const FINAL = { swietny: [R('100', 'Patrz, jak to rośnie! Bierz kasę, zasłużyłeś.', smiech)], dobry: [R('101', 'Całkiem nieźle idzie! Trzymaj, to dla ciebie.')], sredni: [R('102', 'Szału nie ma, ale umowa to umowa. Trzymaj.')], slaby: [R('103', 'Mama dała serduszko. Trzymaj, na kebaba starczy.')] };
export const KONIEC = [{ wybor: [O('104', 'Dzięki. Jak coś, to dzwoń.', { dalej: [R('105', 'Będę dzwonił. Znam sporo ludzi, którzy szukają operatora.')] }), O('106', 'Następnym razem ja robię triki.', { dalej: [R('107', 'Umowa. Tylko ja nie umiem trzymać kamery.', smiech)] })] }];
export const ZNOWU = [R('110', 'O, mój operator! Kręcimy drugą część? Płacę, jeśli wyjdzie lepiej niż ostatnio.'), { wybor: [O('111', 'Kręcimy.', { wynik: 'tak' }), O('112', 'Nie dzisiaj.', { wynik: 'nie', dalej: [R('113', 'Spoko, ja tu mieszkam. Prawie.', smiech)] })] }];

// Komentarze pod filmem, zależne od tego, co na nim jest: [kto, tekst].
export const KOMENTARZE = {
  swietny: [['zuza.na.kolkach', 'kto to nagrywał?? operator goat'], ['deska_ochota', 'czuję, jakbym jechał obok'], ['pan_marek_58', 'Za moich czasów też tak skakaliśmy, tylko z trzepaka.']],
  dobry: [['deska_ochota', 'czyste, szanuję'], ['kasia.w', 'ładny ten plac, gdzie to?'], ['mokotow_crew', 'więcej takich']],
  sredni: [['mokotow_crew', 'triki spoko, kamera mniej'], ['kasia.w', 'trochę mi się zakręciło w głowie']],
  slaby: [['mokotow_crew', 'fajny chodnik'], ['mama_radka', 'Synku, a gdzie ty tu jesteś?']],
  daleko: ['bartek_bmx', 'podjedź bliżej, potrzebuję lornetki'], blisko: ['bartek_bmx', 'widzę tylko sznurówki'], kadr: ['bartek_bmx', 'kamera szukała go częściej niż ja kluczy'], trzesie: ['bartek_bmx', 'nagrywane w pralce?'], zaslona: ['bartek_bmx', 'najlepsza rola drzewa w tym roku'],
  wpadka: ['fail_kompilacja', 'oglądam tę glebę ósmy raz'], ostro: ['zuza.na.kolkach', 'wrzuciłam to w pętlę'], luz: ['kasia.w', 'włączam to sobie do snu'],
};
