// Teksty misji „Brokuły na Zagrodzie”. O: Oskar, D: Domino, N: Dany, J: Majka (skejci), V: Oliwier 67km/h 9cm, B: Bruno, E: Fabian (reszta brokułów). `lag`: wersja bez przekleństw. Numer to nazwa przyszłego nagrania.
export const IMIE = { D: 'Domino', N: 'Dany', J: 'Majka', V: 'Oliwier 67km/h 9cm', B: 'Bruno', E: 'Fabian' };
let n = 0; const q = (kto, tekst, o = {}) => ({ nr: `wyscig-${String(++n).padStart(2, '0')}`, kto, tekst, ...o });
export const WOLA = [q('D', 'Oskar! Oskaaar! Chodź no tu!'), q('J', 'Oskar, ratuj! Zagrodę nam zabrali!'), q('N', 'Ej, Oskar! Mamy problem!')];
export const SKEJCI = [
  q('D', 'O, Oskar! Długo cię nie było, a my, stary, problem mamy.'),
  { wybor: [
    q('O', 'Siema. Co jest?', { dalej: [q('N', 'Brokuły zajęły Zagrodę. Przyjechali na Kukirinach i nie chcą wyjść.')] }),
    q('O', 'Kto umarł?', { dalej: [q('N', 'Skatepark. Brokuły na Kukirinach go zajęły i nie chcą wyjść.')] }),
    q('O', 'Beze mnie to wy nawet deski nie znajdziecie.', { dalej: [q('N', 'Deski mamy. Skateparku nie mamy. Zajęły go brokuły na Kukirinach.', { nastroj: 'smiech' })] }),
  ] },
  q('J', 'Siedzą tam od rana, piją Hard Boosty i dymią e-papierosami. Quartera nie widać spod tej chmury.'),
  { wybor: [
    q('O', 'A gadaliście z nimi?', { dalej: [q('D', 'Gadaliśmy. Powiedzieli, że deska to hulajnoga dla biednych.')] }),
    q('O', 'Czemu ich nie wywaliliście?', { dalej: [q('D', 'Bo mają silniki, a my mamy kolana.')] }),
  ] },
  { wybor: [
    { ...q('O', 'Dobra. Idę im powiedzieć, żeby wypierdalali.', { lag: 'Dobra. Idę im powiedzieć, żeby spadali.' }), skutek: 'ostro', dalej: [q('J', 'I to jest Oskar, którego pamiętam. Rozpędź się, będziemy krzyczeć!')] },
    { ...q('O', 'Załatwię to na spokojnie.'), skutek: 'spokojnie', dalej: [q('J', 'Tylko uważaj na tego w środku. On ma prędkość w ksywie.')] },
  ] },
];
export const SKEJCI_CZEKAJA = [[q('D', 'Stoją tam, na środku. Ten najbardziej puszysty to szef.')], [q('J', 'No idź do nich. My cię stąd ubezpieczamy. Wzrokiem.')]];
export const BROKULY = [
  q('V', 'Siema, zgubiłeś rower?'),
  { wybor: [
    { ...q('O', 'Wypierdalać mi stąd. To jest skatepark.', { lag: 'Spadać mi stąd. To jest skatepark.' }), skutek: 'ostro', dalej: [q('V', 'Nie. I co nam zrobisz?', { nastroj: 'smiech' })] },
    { ...q('O', 'Chłopaki, tu się jeździ na desce. Zwijajcie się.'), skutek: 'spokojnie', dalej: [q('V', 'Nie. I co nam zrobisz? Napiszesz na nas wiersz?', { nastroj: 'smiech' })] },
  ] },
  q('B', 'Myśmy tu już Hard Boosty otworzyli. Otwartych się nie przenosi.'),
  q('E', 'Poza tym tu jest najlepszy beton do driftu. Sprawdzaliśmy trzy dni.'),
  q('O', 'Jebać Kukirina.', { lag: 'Walić Kukirina.' }),
  q('V', 'Hejtujesz Kukirina? Mama ci nie pozwoliła?', { nastroj: 'smiech' }),
  { wybor: [
    q('O', 'Na bank jestem lepszy od was w jeździe na tym Kukirinie.', { dalej: [q('V', 'Ty? Na Kukirinie? Człowieku, ja mam odblokowany licznik. Pięćdziesiąt na prostej.')] }),
    q('O', 'Na waszym Kukirinie też bym was objechał.', { dalej: [q('V', 'Odblokowany licznik, pięćdziesiąt na prostej. Ty się na tym nawet nie złożysz.')] }),
  ] },
  q('O', 'To się ścigamy. Wygrywam, a wy znikacie z Zagrody.'),
  q('V', 'A jak ja wygram, to zostajemy do zimy, a ty dajesz pięć dych na Hard Boosty.'),
  q('O', 'Pięć dych? Stoi.'),
];
export const HULAJKA = [
  q('B', 'Masz, bierz mojego. Bateria pełna, hamulec opcjonalny.'),
  q('E', 'I e-papierosa weź. Tylko nie trzy buchy pod rząd, bo to arbuz z czymś jeszcze.'),
  { wybor: [
    { ...q('O', 'Lecimy na maksa. Bez litości.'), skrot: 'Bez litości (Oliwier jedzie ostrzej, wyższa stawka)', wynik: 'ostro', dalej: [q('V', 'O, i to rozumiem. Zapnij kask, którego nie masz.')] },
    { ...q('O', 'Czysty wyścig. Kto pierwszy, ten lepszy.'), skrot: 'Czysty wyścig (Oliwier jedzie spokojniej)', wynik: 'spokojnie', dalej: [q('V', 'Czysty to jest mój Kukirin. Dawaj.')] },
  ] },
];
export const ZNOWU = [q('V', 'Znowu ty? Stawka ta sama, pięć dych. Zapraszam za moje tylne światło.'), { wybor: [{ ...q('O', 'Rewanż. Teraz.'), wynik: 'tak' }, { ...q('O', 'Zaraz wracam.'), wynik: 'nie' }] }];
export const WYGRANA = [
  q('V', 'To była wina wiatru. I opony. I tej babci z gołębiami.'),
  { wybor: [
    { ...q('O', 'Umowa to umowa. Wypad z Zagrody.'), dalej: [q('B', 'Dobra, zwijamy się. Bateria i tak mi padła.')] },
    { ...q('O', 'Dobrze jeździsz. Ale nie tutaj.'), dalej: [q('V', 'No... dzięki, stary. To najmilsze, co ktoś mi dziś powiedział.')] },
  ] },
  q('V', 'Masz moją kartę. Legendarna. Mama mi kupiła całe pudełko i była jedna.'),
  q('E', 'Panowie, z buta. Prądu nie ma.'),
];
export const PO_WYGRANEJ = [q('D', 'Poszli! Zagroda wolna! Oskar, jesteś królem betonu!'), q('J', 'Widziałam te gołębie. Szacunek.')];
export const PRZEGRANA = [
  q('V', 'I tak się jeździ. Pięć dych się należy. Hard Boosty same się nie kupią.', { nastroj: 'smiech' }),
  { wybor: [{ ...q('O', 'Jeszcze raz. Już wiem, jak to się prowadzi.'), wynik: 'tak', dalej: [q('V', 'Twoje pięć dych, twoja sprawa. Ustawiaj się.')] }, { ...q('O', 'Muszę to rozchodzić.'), wynik: 'nie', dalej: [q('V', 'Rozchodź. My tu będziemy. Długo.')] }] },
];
export const TOWARZYSKI = [q('D', 'Oskar! Oliwier zostawił Kukirina i numer. Mówi, że chce rewanżu dla zabawy.'), { wybor: [{ ...q('O', 'Dawaj go tu.'), wynik: 'tak' }, { ...q('O', 'Innym razem.'), wynik: 'nie' }] }];
// W trakcie jazdy, dymki nad głową.
export const JAZDA = { prowadzi: ['I co, gdzie jesteś?', 'Pomachaj mojemu tyłowi!', 'Mama ci pozwoliła tak szybko?'], traci: ['Ej! Tak nie wolno!', 'To mój tor!', 'Zaraz cię mam!'], chmura: ['Arbuz mrożony, na zdrowie!'], slepy: ['Nic nie widzę!', 'Kto tu nadymił?!'], sport: ['TRYB SPORT! NARA!'], chwieje: ['O nie, nie, nie, kierownica!'], gleba: ['Hahaha! Leży!'], obok: ['Z drogi, deskarzu!'] };
export const lagodna = (q, tak) => (tak && q.lag ? { ...q, tekst: q.lag } : q);
export const wszystkie = () => [SKEJCI, SKEJCI_CZEKAJA, BROKULY, HULAJKA, ZNOWU, WYGRANA, PO_WYGRANEJ, PRZEGRANA, TOWARZYSKI, WOLA].flat(3);
