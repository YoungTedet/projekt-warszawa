// Teksty misji „Statysta”. K: Kordian Klaps, reżyser, J: Jagoda z klapsem, B: Bruno, L: Liliana, O: Oskar. Bez długich pauz, bo te teksty będą nagrywane.
// Listy { o, skutek, l } to wybory Oskara: o to całe zdanie z przycisku, l to co pada potem.
export const IMIE = { K: 'Kordian Klaps', J: 'Jagoda', B: 'Bruno', L: 'Liliana' };
const K = (tekst, r = {}) => ({ kto: 'K', tekst, ...r }), J = (tekst, r = {}) => ({ kto: 'J', tekst, ...r }), B = (tekst, r = {}) => ({ kto: 'B', tekst, ...r }), L = (tekst, r = {}) => ({ kto: 'L', tekst, ...r }), O = (tekst, r = {}) => ({ kto: 'O', tekst, ...r });

export const WOLA = [K('Ty! Z tymi lokami! Nie ruszaj się. Albo nie, rusz się, ładnie się ruszasz!'), K('Szukam twarzy, której nikt nie zapamięta! O, Ty!'), K('Halo! Kto chce być w filmie i stać z tyłu?'), J('Potrzebny statysta! Poprzedni poszedł po kawę we wtorek!')];
export const WOLA_ZNOWU = [K('Statysta! Światło ucieka! I operator też!'), J('Czekamy na Ciebie, taśma się nudzi!')];

// ---------- z ulicy na plan ----------
export const POCZATEK = [K('Stój. Obróć się. Jeszcze raz. Tak, to jest to.'), O('Co jest co?'), K('Twarz człowieka, który tędy po prostu przechodzi. Szukałem jej trzy lata.'), O('Bo ja tędy po prostu przechodzę.'), K('I nie zgub tego! Kordian Klaps, reżyser. Kręcę scenę rozstania. Bruno i Liliana z przodu, a Ty w tle.')];
export const KIM = [
  { o: 'Jestem zawodowcem. Grałem już drzewo w podstawówce.', skutek: 'zawodowiec', l: [K('Nareszcie ktoś ze szkołą. Zawodowcowi płacę więcej, ale wymagam co do sekundy.')] },
  { o: 'Nigdy nie grałem. Proszę mówić powoli.', skutek: 'swiezak', l: [K('Surowy talent! Dam Ci trochę luzu, ale stawka jest dla początkujących.')] },
  { o: 'A ile za to płacicie?', skutek: 'kasa', l: [K('Sześćdziesiąt złotych. I dycha premii za każde ujęcie, które wyjdzie za pierwszym razem.'), O('To się dogadamy.')] },
];
export const JAGODA = [J('Jestem Jagoda, robię klaps. Jak klapnę, to gramy, a jak on krzyknie „stop”, to nie gramy.'), O('A często krzyczy?'), J('Dzisiaj dopiero czterdzieści sześć razy.')];

// ---------- przed ujęciem ----------
export const PRZED = {
  spacer: [K('Ujęcie proste jak chodnik. Przechodzisz w tle, od prawej do lewej, i znikasz za Brunonem.'), K('Wchodzisz w kadr na słowo „kaloryfer”. Gdy Liliana mówi, że odchodzi, mijasz krzyżyk z taśmy.')],
  miny: [K('Przejście było prawdziwe. Za prawdziwe. Teraz to samo, tylko że czujesz.'), O('Co czuję?'), K('Będę Ci krzyczał co. Wchodzisz na słowo „czajnik”, stajesz na krzyżyku i robisz miny.')],
  skok: [K('Miałem sen. Śniło mi się, że rozstanie jest za wolne.'), O('I co z tym zrobimy?'), K('Koła. Ona odchodzi, a Ty za jej plecami przelatujesz na desce i robisz trik. Jako smutek.')],
  golab: [K('Deska jest zbyt miejska. Zagrasz gołębia.'), O('Gołębia. Ja. Człowiek.'), K('Kucasz, wchodzisz drobnym krokiem i wydziobujesz okruszki. A gdy Liliana spojrzy, zamierasz. Gołąb nie może wiedzieć, że gra.')],
  sekwencja: [K('Gołąb mnie wzruszył, więc idziemy dalej. Teraz chcę całego baletu na desce.'), K('Trik za trikiem, w tej kolejności, którą ustalimy. Jeden wyleci i całe ujęcie do kosza.')],
  kartony: [K('Ostatnie ujęcie. Zrozumiałem wreszcie, o czym jest ten film.'), O('O rozstaniu?'), K('O kartonach. Wjeżdżasz, skaczesz i wpadasz w nie z całym bagażem emocjonalnym.'), J('Kartony są puste. Sprawdziłam. Większość.')],
};
export const WYBOR = {
  spacer: [
    { o: 'Kim jest mój bohater? Dokąd idzie?', skutek: 'spokojnie', l: [K('Idzie po bułki i nie wie, że mija koniec wielkiej miłości. Czyli idź równo i nie biegnij.')] },
    { o: 'Mam iść i tyle? To idę.', skutek: '', l: [K('Pokora! Zapiszcie to. Nie, nie nagrywajcie, zapiszcie.')] },
  ],
  miny: [
    { o: 'Gram przechodnia z tajemnicą.', skutek: 'tajemnica', l: [K('Tajemnica to trzy miny. Mniej się nie da, próbowałem.')] },
    { o: 'Gram ducha tego kaloryfera.', skutek: 'duch', l: [K('Genialne. Duch czuje więcej, więc cztery miny i dycha za odwagę.')] },
  ],
  skok: [
    { o: 'Zrobię kickflipa albo innego flipa.', skutek: 'flip', l: [K('Nie wiem, co to jest, ale brzmi drogo. Dorzucam dychę.')] },
    { o: 'Zwykłe ollie. Smutek jest prosty.', skutek: 'ollie', l: [K('Prosty i bolesny. Pięknie to powiedziałeś.')] },
  ],
  golab: [
    { o: 'To będzie gołąb głodny. Wszystkie okruszki.', skutek: 'glodny', l: [K('Siedem okruszków. Metoda! Dycha dla gołębia.')] },
    { o: 'To będzie gołąb z godnością. Zje cztery i wystarczy.', skutek: 'godny', l: [K('Arystokrata z rynny. Widzę go. Prawie go słyszę.')] },
  ],
  sekwencja: [
    { o: 'Ślizg po ławie, a potem ollie albo flip.', skutek: 'latwa', l: [K('Klasyka. Babcia zrozumie, festiwal też.')] },
    { o: 'Flip, a po nim manual.', skutek: 'srednia', l: [K('Manual? Jest instrukcja? Nieważne. Dwie dychy więcej.')] },
    { o: 'Ślizg, flip i obrót o sto osiemdziesiąt.', skutek: 'trudna', l: [K('Trzy rzeczy naraz! Cztery dychy więcej i miejsce na plakacie. Z tyłu plakatu.')] },
  ],
  kartony: [
    { o: 'Wskoczę w nie flipem.', skutek: 'zFlipem', l: [K('Dwie dychy za flipa. Kartony gratis.')] },
    { o: 'Po prostu skoczę i niech się dzieje.', skutek: 'bezFlipa', l: [K('Tak właśnie powstało całe moje kino.')] },
  ],
};

// ---------- co grają Bruno i Liliana ----------
// slowo: hasło, na które Oskar wchodzi; znak: w tej kwestii ma minąć krzyżyk; patrzy: Liliana się rozgląda; przerwa: cisza przed kwestią (s).
// b, l: ruch Brunona i Liliany w tej kwestii (nagrania z ../nagrane.js albo pozy z RUCHY w plan.js), mina: jak patrzą [Bruno, Liliana] (MIMIKA w plan.js); odchodzi, wraca: Liliana wychodzi z kadru i wraca.
export const FILM = {
  spacer: [B('Liliano, między nami już nic nie grzeje.', { b: 'zKlotnia1', l: 'sFoldS', mina: ['smutek', 'zlosc'] }), L('Nawet stary kaloryfer?', { slowo: 'kaloryfer', b: 'nWaitE', l: 'zKlotnia4', mina: ['duma', 'zlosc'] }), B('Kaloryfer zabieram ze sobą.', { b: 'aTalk5', l: 'nTalkB', mina: ['duma', 'szok'] }), L('W takim razie odchodzę. Naprawdę odchodzę.', { znak: true, b: 'nArgue', l: 'aTalk4', odchodzi: true, mina: ['szok', 'zlosc'] }), B('Idź. Klucze zostaw pod wycieraczką.', { b: 'zKlotnia3', mina: ['smutek', 'smutek'] }), L('Wycieraczka jest moja.', { b: 'zKlotnia1', l: 'zKlotnia4', wraca: true, mina: ['szok', 'zlosc'] })],
  miny: [L('Wróciłam tylko po czajnik.', { slowo: 'czajnik', b: 'broni', l: 'siega', mina: ['szok', 'zlosc'] }), B('Czajnik wybrał mnie.', { b: 'tuli', l: 'sFoldS', mina: ['duma', 'szok'] })],
  minyDalej: [L('Kiedyś na mnie tak patrzyłeś.', { b: 'tuli', l: 'aTalk4', mina: ['duma', 'smutek'] }), B('Patrzyłem na zegar za Tobą.', { b: 'tuli', l: 'nWaitE', mina: ['smutek', 'zlosc'] }), L('Na Pałacu jest zegar, Bruno. Zawsze jest zegar.', { b: 'tuli', l: 'zKlotnia4', mina: ['smutek', 'zlosc'] }), B('I zawsze jest za późno, Liliano.', { b: 'tuli', l: 'sFoldS', mina: ['smutek', 'smutek'] }), L('Oddaj chociaż pokrywkę.', { b: 'broni', l: 'siega', mina: ['szok', 'zlosc'] }), B('Pokrywka nie wróci.', { b: 'broni', l: 'nWaitE', mina: ['duma', 'smutek'] })],
  jazda: [B('Nic mnie już w życiu nie zaskoczy.', { b: 'zKlotnia1', l: 'sFoldS', mina: ['smutek', 'zlosc'] }), L('Naprawdę nic nie widzisz?', { b: 'nWaitE', l: 'zKlotnia4', mina: ['duma', 'szok'] }), B('Widzę pustkę, Liliano.', { b: 'aTalk4', l: 'nWaitE', mina: ['smutek', 'zlosc'] }), L('A ja widzę chłopaka na desce.', { b: 'sFoldS', l: 'aTalk5', mina: ['duma', 'szok'] }), B('Tak nazywasz swoje wątpliwości?', { b: 'zKlotnia3', l: 'sFoldS', mina: ['zlosc', 'szok'] }), L('Nie. On tam naprawdę jest.', { b: 'nWaitE', l: 'zKlotnia4', mina: ['duma', 'zlosc'] })],
  golab: [B('Zostaliśmy zupełnie sami.', { b: 'aTalk4', l: 'nTalkB', mina: ['smutek', 'smutek'] }), L('Czekaj. Coś tam dziobie.', { patrzy: true, przerwa: 1.6, b: 'nWaitE', l: 'nWaitE', mina: ['duma', 'szok'] }), B('To tylko moje sumienie.', { b: 'zKlotnia1', l: 'sFoldS', mina: ['smutek', 'zlosc'] }), B('Od rana nic nie jadło.', { b: 'zKlotnia1', l: 'sFoldS', mina: ['smutek', 'zlosc'] }), L('Czy ten gołąb ma kurtkę?', { patrzy: true, przerwa: 1.4, b: 'nWaitE', l: 'nWaitE', mina: ['duma', 'szok'] }), B('Gołębie noszą to, co my zgubimy.', { b: 'aTalk5', l: 'nTalkB', mina: ['duma', 'szok'] }), B('Kiedyś zgubiłem przy Tobie szalik.', { b: 'aTalk5', l: 'sFoldS', mina: ['smutek', 'zlosc'] }), L('On się na mnie patrzy, Bruno.', { patrzy: true, przerwa: 1.4, b: 'nWaitE', l: 'nWaitE', mina: ['zlosc', 'szok'] }), B('Wszyscy się na Ciebie patrzą.', { b: 'aTalk4', l: 'nTalkB', mina: ['duma', 'szok'] }), B('Dlatego zasłoniłem okna.', { b: 'aTalk4', l: 'sFoldS', mina: ['smutek', 'zlosc'] }), L('Przysięgam, że on ma metr osiemdziesiąt.', { patrzy: true, przerwa: 1.4, b: 'nWaitE', l: 'nWaitE', mina: ['zlosc', 'szok'] }), B('W tym mieście wszystko rośnie.', { b: 'nArgue', l: 'sFoldS', mina: ['zlosc', 'szok'] }), B('Czynsze, bloki i gołębie.', { b: 'nArgue', l: 'nTalkB', mina: ['smutek', 'szok'] })],
};
// Miny: reżyser krzyczy sytuację, gracz wybiera jedną z czterech.
export const MINY = {
  radosc: { nazwa: 'radość', l: ['Znajdujesz dwie dychy w zimowej kurtce!', 'Odwołali pierwszą lekcję!', 'W kebabie dali Ci podwójne mięso!', 'Dostałeś piątkę ze sprawdzianu, na który nie poszedłeś!'] },
  strach: { nazwa: 'strach', l: ['Kanar w wagonie, a bilet w drugich spodniach!', 'Dzwoni nieznany numer. Trzeci raz!', 'Mama pisze: musimy porozmawiać!', 'Wysłałeś to na grupę klasową!'] },
  rozpacz: { nazwa: 'rozpacz', l: ['Tramwaj odjechał Ci sprzed nosa!', 'Lody spadły na chodnik. Obie gałki!', 'Pękła deska. Ta ulubiona!', 'Ktoś zjadł Twoją ostatnią zapiekankę!'] },
  zdziwienie: { nazwa: 'zdziwienie', l: ['Gołąb mówi Ci dzień dobry!', 'Autobus przyjechał przed czasem!', 'Kawa na mieście za pięć złotych!', 'Pani w urzędzie się uśmiechnęła!'] },
};

// ---------- STOP! ----------
export const STOP = {
  zaWczesnie: ['Za wcześnie! Jeszcze się nawet nie pokłócili!', 'Wszedłeś przed hasłem. Kino to czekanie!'],
  zaPozno: ['Hasło padło, a statysty nie ma! Gdzie jest moje tło?', 'Za późno! Tło spóźniło się na własny film!'],
  bieg: ['Nie biegnij! Bułki nie uciekną!', 'To jest rozstanie, nie sztafeta!'],
  stoi: ['Nie stój tak! Wyglądasz, jakbyś znał scenariusz!', 'Przechodzień przechodzi! Stąd nazwa!'],
  minal: ['Minąłeś krzyżyk, zanim zdążyła odejść! Wolniej!', 'Za szybko na krzyżyku! Ona dopiero nabiera powietrza!'],
  niedoszedl: ['Ona już odeszła, a Ty dalej idziesz do krzyżyka! Żwawiej!', 'Krzyżyk! Miałeś minąć krzyżyk, gdy ona odchodzi!'],
  nieWyszedl: ['Skończyła się scena, a Ty nadal w niej jesteś! Trzeba zniknąć za Brunonem!'],
  nieNaZnaku: ['Mina jest, ale nie na krzyżyku! Ostrość mam na krzyżyku!', 'Stań na krzyżyku i stój. Taśmę kleiła Jagoda, z sercem!'],
  zlaMina: ['Nie ta twarz! Masz ich kilka, użyj właściwej!', 'To była zupełnie inna mina! Liliana się przestraszyła!'],
  bezMiny: ['A mina? Zapomniałeś włożyć minę!', 'Pusta twarz! Pustkę gra Bruno, Ty grasz uczucia!'],
  zdradzil: ['Ruszyłeś się, gdy patrzyła! Gołąb by zamarł!', 'Widziała Cię! Teraz wie, że płacę gołębiom!'],
  glodny: ['Scena się skończyła, a na chodniku zostały okruszki! Gołąb tak nie robi!'],
  gleba: ['Upadek ładny, ale nie w tym filmie! To znaczy jeszcze nie!', 'Smutek się wywrócił! Jeszcze raz!'],
  czas: ['Taśma się skończyła! Wiesz, ile kosztuje taśma? Ja nie wiem i się boję!'],
  minalPlan: ['Pojechałeś dalej niż mój budżet! Wracaj na początek!', 'Przejechałeś cały plan i nie zrobiłeś wszystkiego! Od nowa!'],
  bezSkoku: ['W kartony, ale z wyskokiem! Samo wjechanie to dostawa!'],
  zszedl: ['Kto zszedł z deski? To ujęcie jest na kołach!'],
};
export const STOP_J = ['Ujęcie {n}, to samo, tylko dobrze!', 'Ujęcie {n}! Bruno pyta, czy zdąży na obiad.', 'Ujęcie {n}! Operator się obudził.', 'Ujęcie {n}! Wierzymy w Ciebie. Umiarkowanie.'];

// ---------- po ujęciu ----------
export const PO = {
  spacer: [K('Stop! Mamy to! Przeszedłeś tak, że prawie Cię nie zauważyłem!'), O('Czyli dobrze?'), K('Najwyższa pochwała w tym zawodzie.')],
  miny: [K('Stop! Mamy to! Bruno, tak się gra! Patrz na chłopaka z tyłu!'), B('Jestem po szkole teatralnej.'), K('Właśnie widać.')],
  skok: [K('Stop! Mamy to! Ten smutek miał cztery koła!'), L('Trochę mi wiało po karku.'), K('Wiatr historii, Liliano.')],
  golab: [K('Stop! Mamy to! Zapomniałem, że jesteś człowiekiem.'), O('Ja też. Zjadłem okruszka z chodnika.'), J('Były z mojej kanapki. Smacznego.')],
  sekwencja: [K('Stop! Mamy to! Balet, asfalt, łzy! Operator płacze! Albo ma alergię!'), B('Czy ktoś jeszcze pamięta, że tu się rozstajemy?'), K('Bruno, nie przeszkadzaj tłu.')],
  kartony: [K('Stop! Mamy to! Wszystko mamy! Nie wstawaj, ładnie leżysz!'), O('Jeden karton nie był pusty.'), J('Mówiłam, że większość.')],
};
export const PIERWSZE = [K('I to w pierwszym ujęciu! Premia dla tła!')];

// ---------- przerwa i finał ----------
export const WRACA = [K('Wróciłeś! Światło prawie to samo. Bruno też prawie ten sam. Gramy dalej?')];
export const WRACA_WYBOR = [{ o: 'Gramy. Gdzie mam stać?', tak: true }, { o: 'Jeszcze nie, zaraz wracam.', l: [K('Artyści. Zawsze zaraz.')] }];
export const TYTUL = [K('Zmontowałem w głowie. Został mi tylko tytuł. Ty wymyśl, bo ja już się wzruszyłem.')];
export const TYTULY = [
  { o: '„Kaloryfer stygnie ostatni”', tytul: 'Kaloryfer stygnie ostatni', l: [K('Zimno mi się zrobiło. Bierzemy!')] },
  { o: '„Gołąb, który wiedział”', tytul: 'Gołąb, który wiedział', l: [K('Trzy festiwale. Co najmniej jeden w Radomiu.')] },
  { o: '„Szybcy i rozstani”', tytul: 'Szybcy i rozstani', l: [K('Na to pójdą ludzie. Na to nawet ja pójdę!')] },
];
export const PREMIERA = [K('Po premierze byłem na rozmowach. Wszyscy pytali tylko o jedno.'), O('O Brunona?'), K('Kto to jest ten z tyłu.')];
export const NAGRODA = [
  { o: 'Dzięki. To kiedy druga część?', l: [K('Jak ktoś się znowu rozstanie. Masz, zarobione, i karta na pamiątkę.')] },
  { o: 'Od teraz jestem gwiazdą?', l: [K('Jesteś tłem. Gwiazdy gasną, a tło zostaje. Masz, zarobione, i karta na pamiątkę.')] },
];
export const PO_WSZYSTKIM = [K('Mój najlepszy statysta! Nie patrz tak, bo ludzie Cię rozpoznają.'), O('Kiedy film będzie w kinach?'), K('Jak kino znajdzie krzesła dla tylu wzruszonych.')];
export const NAPISY = (tytul, ujec) => [['w rolach głównych', 'Bruno i Liliana'], ['przechodzień, duch, gołąb i kaskader', 'Oskar'], ['klaps i okruszki', 'Jagoda i jej kanapka'], ['mikrofon, blenda i puder', 'Zenon, Heniek i Pola'], ['wszystkie ujęcia, także te złe', String(ujec)], ['scenariusz, reżyseria, wzruszenie', 'Kordian Klaps']];
