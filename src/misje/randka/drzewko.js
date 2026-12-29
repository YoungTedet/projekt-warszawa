// czas: sekundy na podpowiedź, po nich dzieje się auto.
// B Magda, szefowa Łucji. min/e2: gdy po wyborze Rizz jest niższy niż min, kończy się e2.
// Randka w Baked. G Gracjan, P Łucja, K kelner, S Oskar, * opis. r: Rizz, p: Przypał. ryz: od ilu Rizzu tekst siada (i Przypał <= 50).
const START={r:30,p:0};
const N={
sms:{t:'Początek: SMS do Oskara',l:['G:stary jesteś??','G:mam randkę w baked i już jestem spóźniony','G:nic nie ogarniam'],o:[
 {t:'jaką randkę xd',l:['G:normalną. ty zawsze ogarniałeś takie podrywanie'],n:'sms2'},
 {t:'no i co ja mam zrobić',l:['G:ty zawsze ogarniałeś takie podrywanie, pomóż'],n:'sms2'},
 {t:'nie teraz, jeżdżę',l:['G:stary błagam'],n:'sms2'}]},
sms2:{t:'Umowa',l:['G:będę miał słuchawkę w uchu a ty mi mów co mam gadać','G:ćwiczyłem z gemini ale on mi nie odpowiada','S:jak nie odpowiada, on zawsze odpowiada','G:no nie w tym sensie','G:dawaj szybko żurawia 6','*Oskar jedzie na desce do Baked i siada w ogródku dwa stoliki dalej. Łucja już czeka. Gracjan przychodzi 20 minut po czasie.'],o:[{t:'Zaczynamy',n:'r1'}]},
r1:{q:1,t:'Wejście',l:['*Co Gracjan ma powiedzieć?'],o:[
 {t:'Starsza pani',l:['G:Hej, przepraszam za spóźnienie. Jakaś starsza pani wywróciła się na przejściu i jej pomagałem.','P:O Boże, jasne, rozumiem. I co z nią?'],f:'pani',n:'r2a'},
 {t:'Zwykłe przeprosiny',l:['G:Hej, długo czekałaś? Przepraszam za spóźnienie.','P:No trochę. Już miałam boltem wracać na Mokotów. Mogłeś napisać.'],n:'r2b'},
 {t:'Udaje, że nic się nie stało',l:['G:Hej! Co tam, zamówiłaś już coś?','P:Wodę. Dwadzieścia minut temu.'],r:-5,n:'r2c'}]},
r2a:{q:2,t:'Starsza pani: i co z nią?',o:[
 {t:'Kończy temat',l:['G:Już okej, trochę się potłukła. Poczekałem z nią, aż przyszła po nią córka.','P:Oooo, mega słodko. Dobra, siadaj, bo umieram z głodu.'],r:10,n:'r3luz'},
 {t:'Przesadza',l:['G:No słabo, karetka ją zabrała. Pojechałem z nią jeszcze do szpitala.','P:Czekaj, do szpitala? W dwadzieścia minut? W Warszawie?'],p:20,n:'r3szp'},
 {t:'Przyznaje się',l:['G:Wiesz co, nie było żadnej pani. Po prostu późno wyszedłem i głupio mi było.','P:Okej… doceniam szczerość, ale trochę słabo.'],r:-5,x:'pani',n:'r3cisza'}]},
r2b:{q:2,t:'Zwykłe przeprosiny: mogłeś napisać',o:[
 {t:'Przyznaje jej rację',l:['G:No mogłem, sorry. Głupio wyszło.','P:Dobra, luz. Dobrze, że jesteś.'],r:10,n:'r3luz'},
 {t:'Zwala na telefon',l:['G:Chciałem, ale telefon mi padł.','P:A, okej. Literalnie mam tak codziennie.'],p:10,f:'padl',n:'r3tel'},
 {t:'Bagatelizuje',l:['G:No ale już jestem, nie?','P:No jesteś. Super.'],r:-15,n:'r3cisza'}]},
r2c:{q:2,nowe:1,t:'Udaje, że nic się nie stało: woda',o:[
 {t:'Jednak przeprasza',l:['G:Dobra, spóźniłem się. Sorry, serio.','P:No. Miło, że zauważyłeś.'],r:10,n:'r3luz'},
 {t:'Dalej udaje',l:['G:I co, dobra ta woda?','P:Przepyszna.'],r:-10,n:'r3cisza'},
 {t:'Udaje zdziwionego',l:['G:Jak dwadzieścia? Myślałem, że byliśmy na wpół do.','P:Byliśmy na dziesiątą. Sam pisałeś.'],p:15,n:'r3cisza'}]},
r3szp:{q:3,t:'Szpital: Łucja nie dowierza',o:[
 {t:'Brnie dalej',l:['G:No bo to blisko było. Na sygnale to moment.','P:Aha. A do którego?','*Gracjan wyciąga telefon pod stołem. Łucja zerka na jego ręce, bierze łyk wody i nic nie mówi.'],p:10,n:'r3szpt'},
 {t:'Kręci',l:['G:Znaczy nie do samego szpitala. Wsadziłem ją do karetki i tyle.','P:Mhm, okej.'],p:10,n:'r4'},
 {t:'Pęka',l:['G:Dobra, nie. Nie było żadnej pani. Zasiedziałem się w domu i spanikowałem.','P:Serio? A ja już się wczułam w tę panią.'],r:-5,p:-10,x:'pani',n:'r4'}]},
r3szpt:{t:'Telefon pod stołem',l:['*Oskar może krzyknąć w słuchawkę: „Stary, schowaj ten telefon”. Liczy się, jak szybko.'],o:[
 {t:'Schował od razu',l:['G:Na… kurczę, nie pamiętam. Zestresowałem się tym wszystkim.','P:No, wyobrażam sobie. Dobra, weź usiądź na spokojnie.'],p:5,n:'r4'},
 {t:'Schował za późno',l:['G:Sorry. Na Solec chyba.','P:Chyba?'],p:15,n:'r4'},
 {t:'Nie schował',l:['G:Na Solec. Szpital Solec, ulica Solec 93.','P:Okej… dokładny jesteś.'],p:30,n:'r4'}]},
r3tel:{q:3,nowe:1,t:'Padł telefon: Łucja drąży',l:['P:Czekaj, to jak tu trafiłeś bez mapy?'],o:[
 {t:'Zna drogę',l:['G:Normalnie, na pamięć. Pracuję niedaleko.','P:A, okej. To szacun, ja bez mapy nie wyjdę z własnej klatki.'],r:5,p:5,n:'r4'},
 {t:'Pytał ludzi',l:['G:Zapytałem jakiegoś gościa na desce.','P:Jak w dziewięćdziesiątym ósmym. Trochę urocze.','*Oskar słyszy to dwa stoliki dalej.'],r:15,n:'r4'},
 {t:'Przyznaje się',l:['G:Dobra, nie padł. Po prostu głupio mi było napisać, że się spóźnię.','P:Wiesz, że napisanie „spóźnię się” trwa trzy sekundy?'],r:5,p:-10,x:'padl',n:'r4'}]},
r3luz:{q:3,nowe:1,t:'Dobry początek: Łucja sama zagaduje',l:['P:To powiedz, często tak chodzisz na randki z apki?'],o:[
 {t:'Szczerze',l:['G:Drugi raz w tym roku. I trochę się stresuję.','P:O, to dobrze. Bałam się, że tylko ja.'],r:10,n:'r4'},
 {t:'Mocny tekst',ryz:40,l:['G:Miałem ją już usuwać i wtedy wyskoczyłaś ty.'],ok:['P:Okej, gładko. Zapiszę to sobie.'],zle:['P:Mhm. Każdy tak mówi.'],r:20,rz:-10,n:'r4'},
 {t:'Chwali się',l:['G:No, tak co tydzień.','P:Aha. To który mam numerek?'],r:-15,n:'r4'}]},
r3cisza:{q:3,nowe:1,t:'Cisza przy stole',l:['*Łucja czyta kartę. Robi się cicho.'],o:[
 {t:'Zaczyna od nowa',l:['G:Dobra, zacznijmy jeszcze raz. Cześć, jestem Gracjan.','P:Cześć. Łucja. Punktualna.'],r:20,n:'r4'},
 {t:'Pogoda',l:['G:Ładna dziś pogoda, nie?','P:No. Jest pogoda.'],r:-5,n:'r4'},
 {t:'Mocny tekst',ryz:25,l:['G:Jesteś zła czy zawsze tak patrzysz?'],ok:['P:Hahaha, zawsze. Niestety. Mama też mi to mówi.'],zle:['P:A jak myślisz?'],r:20,rz:-10,n:'r4'}]},
r4:{q:4,t:'Kelner u Gracjana i Łucji',l:['G:Przepraszam, możemy zamówić?','K:Hej, co dla was?','P:Ty pierwszy, ja jeszcze myślę. Muszę sobie przypomnieć, co ostatnio tu brałam.'],o:[
 {t:'Pyta ją',l:['G:A co tu jest dobre?','P:Byłam z besties z pracy. Bierz jajecznicę, jest mega.'],r:15,n:'r5'},
 {t:'Zgaduje za nią',l:['G:Czekaj, niech zgadnę, co byś wzięła.','P:Slayy, dawaj.'],n:'r4z'},
 {t:'Mocny tekst',ryz:40,l:['G:Bierz, co chcesz, ja stawiam. Ale na koniec bierzemy naleśniki.'],ok:['P:A skąd wiesz, że zostanę do naleśników?','G:Nie wiem. Ale wezmę dwa widelce.'],zle:['P:Spoko, ja sama za siebie zapłacę.'],r:25,rz:-20,f:'nal',n:'r5'}]},
r4z:{t:'Co by wzięła?',o:[
 {t:'Jajecznicę',l:['P:Ej, to brałam ostatnio! Skąd wiedziałeś?'],r:25,n:'r5'},
 {t:'Tost z awokado',l:['P:Trochę basic. No może być, ale nie.'],r:5,n:'r5'},
 {t:'Jarmuż',l:['P:Jarmuż? Sorry, ty mi coś sugerujesz?'],r:-15,n:'r5'}]},
r5:{q:5,t:'Czekają na jedzenie',l:['P:Dobra, to teraz przesłuchanie. Co ty w ogóle robisz w życiu?'],o:[
 {t:'Z dystansem',l:['G:Jestem programistą w korpo. Wiem, stypa.','P:Haha, dobra, przynajmniej masz tego świadomość. Mordor?','G:Mordor. Ale mamy owocowe czwartki.','P:U nas też są. Jeden banan na dwanaście osób.'],r:15,n:'os'},
 {t:'Na poważnie',l:['G:Jestem programistą. Backend, głównie Java.','P:Aha. Okej. Stypa.','G:Czemu stypa?','P:Bo jesteś trzecim programistą w tym miesiącu.'],r:-10,n:'os'},
 {t:'Ściemnia o startupie',l:['G:Mam swój startup.','P:Boże, każdy ma startup. A co robicie?'],p:20,n:'r5s'}]},
r5s:{t:'A co robicie?',o:[
 {t:'NDA',ryz:40,l:['G:Nie mogę powiedzieć. NDA.','P:Weź, serio?','G:Serio. Mówię dopiero na drugiej randce.'],ok:['P:Hahaha, okej, sprytne. A tak serio?','G:A tak serio to klepię kod w korpo.','P:Wiedziałam.'],zle:['P:Czyli się nie dowiem.'],r:30,rz:-15,n:'os'},
 {t:'Śmieje się z siebie',l:['G:Na razie nic. Mamy nazwę i dwie bluzy z logo.','P:Hahaha, czyli normalny startup.','G:No. A na życie zarabiam w korpo.','P:Okej, szanuję, że się przyznałeś.'],r:20,p:-10,n:'os'},
 {t:'Czyta z telefonu',l:['G:Yyy… Łączymy ludzi z rozwiązaniami, które realnie odpowiadają na ich potrzeby.','P:…Co ty właśnie powiedziałeś?'],p:30,n:'os'}]},
os:{nowe:1,t:'Kelner podchodzi do Oskara',l:['K:Hej, co dla ciebie?','*Oskar musi odpowiedzieć. W tym czasie nie słyszy Gracjana i nie może mu podpowiadać.'],o:[
 {t:'Na razie tylko czekam na kogoś',l:['K:Kurczę, sorry, ale jest mega kolejka. Jak nic nie zamawiasz, to muszę cię poprosić o zwolnienie stolika.','*Oskar wychodzi, a Gracjan zostaje sam.'],e:'wyprosili'},
 {t:'Czarną kawę, dzięki',l:['K:Jasne, już robię.','*Szybko poszło.'],p:10,n:'cr'},
 {t:'A co polecasz?',l:['K:Jajecznica schodzi najlepiej, ale mamy też świetne naleśniki ze śliwką, a chleb pieczemy sami, bo wiesz…','S:Jajecznicę. Dzięki.','*Trwało to wieki.'],p:25,n:'cr'}]},
cr:{nowe:1,los:1,t:'Tymczasem Gracjan sam (losuje się jedno)',l:['*Oskar wraca na słuchawkę i słyszy tylko końcówkę.'],o:[
 {t:'Arkusz',l:['G:…bo ja prowadzę arkusz ze wszystkimi randkami. Jesteś w wierszu dwunastym.','P:W wierszu.'],n:'r6'},
 {t:'Dłonie',l:['G:…i mama mówi, że mam ładne dłonie.','P:Okej. Pozdrów mamę.'],n:'r6'},
 {t:'Była',l:['G:…bo masz oczy zupełnie jak moja była. Ale spoko, ona też była ładna.','P:Wow. Dzięki.'],n:'r6'},
 {t:'Jajko',l:['G:…a wiesz, że żółtko to technicznie jedna komórka?','P:Super. Właśnie je zamówiłam.'],n:'r6'}]},
r6:{q:6,nowe:1,t:'Ratunek po przypale',l:['G:(szeptem) Stary, gdzie ty byłeś?','*Łucja patrzy na Gracjana i czeka, co dalej.'],o:[
 {t:'Przyznaje, że to było słabe',l:['G:Sorry, to brzmiało lepiej w głowie.','P:Mam nadzieję.','P:Dobra, jedziemy dalej.'],r:10,p:-10,n:'r7'},
 {t:'Mocny tekst',ryz:50,l:['G:To był test. Dalej siedzisz, więc zdałaś.'],ok:['P:Haha, jezu. Siedzę, bo czekam na jajecznicę.'],zle:['P:A ty na razie nie zdajesz.'],r:20,rz:-15,n:'r7'},
 {t:'Tłumaczy, że to komplement',l:['G:Ale to był komplement.','P:Okej, to było dziwne dwa razy.'],r:-10,p:10,n:'r7'}]},
r7:{q:7,nowe:1,t:'Łucja mówi o sobie',l:['G:A ty gdzie mieszkasz?','P:Na Mokotowie, ale tym tańszym. Płacę trzy koła za kawalerkę z widokiem na śmietnik.'],o:[
 {t:'Dopytuje',l:['G:To czemu się nie wyprowadzisz?','P:Bo mam dziesięć minut do pracy i kota, który kocha ten śmietnik.'],r:8,n:'kot'},
 {t:'Mocny tekst',ryz:50,l:['G:To następne śniadanie u ciebie. Chcę zobaczyć ten widok.'],ok:['P:Hahaha. Śmietnik najlepszy jest rano, fakt.'],zle:['P:Spokojnie, kolego.'],r:12,rz:-20,n:'kot'},
 {t:'Chwali się',l:['G:Ja mam swoje. Dwa pokoje na Woli.','P:Gratuluję. Kredytu też?'],r:-10,n:'kot'}]},
kot:{q:8,nowe:1,t:'Kot',l:['P:Kot nazywa się Faktura. Nie pytaj.'],o:[
 {t:'Pyta mimo to',l:['G:Muszę zapytać.','P:Bo pojawia się raz w miesiącu i coś chce. Resztę czasu śpi pod łóżkiem.'],r:8,n:'sloik'},
 {t:'Mocny tekst',ryz:50,l:['G:To kiedy mogę ją uregulować?'],ok:['P:Boże, jaki suchar. Czemu ja się śmieję?'],zle:['P:Okej. Suchar.'],r:12,rz:-10,n:'sloik'},
 {t:'Mówi, że woli psy',l:['G:Ja to w sumie wolę psy.','P:Faktura też by ciebie nie polubiła.'],r:-8,n:'sloik'}]},
sloik:{q:9,nowe:1,t:'Skąd jesteś',l:['P:A ty z Warszawy czy słoik?'],o:[
 {t:'Przyznaje się',l:['G:Słoik. Radom.','P:Haha, szanuję. Ja Siedlce. Ale mówię, że Mokotów.'],r:10,f:'radom',n:'muza'},
 {t:'Ściemnia',l:['G:Z Warszawy. Z dziada pradziada.','P:O, a z której dzielnicy dziadek?','G:Z… centralnej.','P:Aha. Z centralnej.'],p:12,n:'muza'},
 {t:'Odbija piłkę',l:['G:A na kogo wyglądam?','P:Na kogoś, komu mama pakuje pierogi do pociągu.','G:Ruskie.','P:Wiedziałam.'],r:8,n:'muza'}]},
muza:{q:10,nowe:1,t:'Muzyka',l:['*Z głośnika nad ogródkiem leci Burrito Hemingway.','P:O, uwielbiam to. Znasz?'],o:[
 {t:'Zna i lubi',l:['G:No jasne. Byłem na koncercie, stałem za gościem, który miał dwa metry.','P:Czyli słyszałeś koncert. Ja zawsze stoję za takim samym.'],r:8,n:'zodiak'},
 {t:'Nie zna, ale mówi szczerze',l:['G:Nie bardzo. Ja się zatrzymałem na tym, co leciało w gimnazjum.','P:Dobra, wyślę ci playlistę. Masz zadanie domowe.'],r:10,f:'play',n:'zodiak'},
 {t:'Udaje znawcę',l:['G:Znam, znam. Najlepsza ta druga płyta, ta… czerwona.','P:Nie ma czerwonej.'],r:-5,p:12,n:'zodiak'}]},
zodiak:{q:11,nowe:1,t:'Znak zodiaku',l:['P:Dobra, najważniejsze pytanie. Jaki masz znak?'],o:[
 {t:'Mówi po prostu',l:['G:Koziorożec.','P:No tak. To wyjaśnia korpo, Excela, wszystko.'],r:5,n:'eks'},
 {t:'Mocny tekst',ryz:55,l:['G:A który do ciebie pasuje? Bo mogę być ten.'],ok:['P:Byk. Ale nie przeginaj.'],zle:['P:To tak nie działa.'],r:12,rz:-10,n:'eks'},
 {t:'Wyśmiewa',l:['G:Ty serio w to wierzysz?','P:Nie. Ale lubię wiedzieć, kto się o to przyczepi.'],r:-12,n:'eks'}]},
eks:{q:12,nowe:1,t:'Byli',l:['P:A czemu w ogóle jesteś sam? Bez spiny, z ciekawości.'],o:[
 {t:'Normalnie',l:['G:Rozeszliśmy się w zeszłym roku. Nic strasznego, po prostu się skończyło.','P:No, znam to. U mnie skończyło się przez wspólny kredyt na kanapę.'],r:10,n:'kinga'},
 {t:'Obgaduje byłą',l:['G:Bo moja była była nienormalna.','P:Aha. Każdy facet ma jedną taką, nie?'],r:-15,n:'kinga'},
 {t:'Unika tematu',l:['G:Tak wyszło. Dużo pracuję.','P:Mhm. Java.'],r:-5,n:'kinga'}]},
kinga:{q:13,nowe:1,t:'Dzwoni Kinga',l:['*Telefon Łucji dzwoni. Na ekranie: „Kinga RATUNEK”.','P:Sorry, koleżanka.','*Każdy wie, o co chodzi z takim telefonem.'],o:[
 {t:'Daje jej luz',l:['G:Odbierz, spoko.','P:(do telefonu) Halo? No. Nie, nie, wszystko okej.'],r:8,min:25,e2:'kinga',n:'r8'},
 {t:'Mocny tekst',ryz:45,l:['G:Jak trzeba mnie ratować, to też może przyjść.'],ok:['P:Haha, dobra, przejrzałeś mnie. (odrzuca połączenie)'],zle:['P:Co? Nie, to… normalna koleżanka.'],r:15,rz:-12,min:25,e2:'kinga',n:'r8'},
 {t:'Robi minę',l:['G:Musisz teraz?','P:No muszę. (do telefonu) Halo? Zaraz ci powiem.'],r:-12,min:30,e2:'kinga',n:'r8'}]},
r8:{q:14,nowe:1,t:'Czy on jej słucha',l:['*Gracjana znowu ciągnie do telefonu.','P:Halo. Sprawdzam, czy słuchasz. Co mam za oknem?'],o:[
 {t:'Śmietnik',l:['G:Śmietnik. Trzy koła miesięcznie.','P:Dobra, masz punkt.'],r:15,n:'r9'},
 {t:'Park',l:['G:No… park?','P:Chciałabym.'],r:-15,n:'r9'},
 {t:'Zerka w telefon',l:['G:Mokotów oferuje liczne tereny zielone, w tym Pole Mokotowskie.','P:Ktoś ważny tam pisze?'],r:-5,p:25,n:'r9'}]},
r9:{q:15,t:'Wpadka z Geminim',l:['*Kelner przynosi jedzenie. Gracjan robi miejsce na talerze i odkłada telefon na stół, ekranem do góry.','?padl:P:O, ożył. Cud.','P:(czyta) „Co odpowiedzieć, gdy dziewczyna pyta o pracę”. Ej. Czemu ty gadasz z Geminim?'],o:[
 {t:'Mówi prawdę',l:['G:Bo się stresowałem. Zależało mi, a na żywo gadam jak na daily.'],max:70,ok:['P:No i to było lepsze niż wszystko, co on ci napisał.'],zle:['P:Szkoda, że nie powiedziałeś tego wcześniej.'],r:20,rz:-10,p:-30,n:'umowa'},
 {t:'Mocny tekst: oddaje jej telefon',ryz:55,l:['G:Masz, napisz mu, że dalej radzę sobie sam.'],ok:['P:(pisze) Dobra. Napisałam, że radzisz sobie średnio.'],zle:['P:Nie, dzięki. Sam mu napisz.'],r:25,rz:-20,n:'umowa'},
 {t:'Brnie',l:['G:A, to do pracy.','P:Do pracy. „Gdy dziewczyna pyta o pracę”.','G:…'],e:'wychodzi'}]},
umowa:{q:16,czas:4,auto:{t:'Nie zdążyłeś, Gracjan brnie',l:['G:Znaczy… mój to jest służbowy. I on musi leżeć przy mnie, bo się… przegrzewa.','P:Przegrzewa się na stole?','G:Na środku stołu tak.','P:Okej, to bardzo dziwny telefon.'],r:-5,p:18,n:'widelec'},nowe:1,t:'Umowa o telefony',l:['P:Dobra, telefony na środek. Kto pierwszy dotknie, ten płaci.'],o:[
 {t:'Zgadza się',l:['G:Stoi.','*Dwa telefony leżą jeden na drugim. Gracjan patrzy na swój jak na ostatnią frytkę.','P:Widzę to.'],r:8,p:-10,f:'umowa',n:'widelec'},
 {t:'Kombinuje',l:['G:A mogę zostawić sobie zegarek?','P:Gracjan.','G:Dobra, dobra.'],p:8,f:'umowa',n:'widelec'},
 {t:'Odmawia',l:['G:Wolę mieć przy sobie, jakby praca dzwoniła.','P:W wolny dzień. Jasne.'],r:-10,p:10,n:'widelec'}]},
widelec:{q:17,nowe:1,t:'Widelec na cudzym talerzu',l:['*Łucja bez pytania bierze kawałek jajecznicy z talerza Gracjana.','P:Sorry, musiałam sprawdzić, czy twoja jest lepsza.'],o:[
 {t:'Podsuwa talerz',l:['G:I co?','P:Ta sama. Ale cudza zawsze lepsza.'],r:8,n:'szczyp'},
 {t:'Mocny tekst',ryz:55,l:['G:Okej, ale teraz ja próbuję twojej kawy. Takie są zasady.'],ok:['P:Uuu, odważny. Dwa łyki, liczę.'],zle:['P:Yyy, wolałabym nie. Jestem przeziębiona.'],r:12,rz:-10,n:'szczyp'},
 {t:'Pilnuje swojego',l:['G:Ej, to moje.','P:Spokojnie, Joey.'],r:-8,n:'szczyp'}]},
szczyp:{q:18,nowe:1,t:'Szczypiorek',l:['*Łucja się uśmiecha. Ma szczypiorek na zębie. Oskar widzi go z dwóch stolików.'],o:[
 {t:'Mówi jej dyskretnie',l:['G:Masz tu… szczypiorek. Na zębie.','P:O nie. Dzięki. Serio, dzięki. Nikt nigdy nie mówi.'],r:12,n:'szefowa'},
 {t:'Nic nie mówi',l:['G:(do słuchawki) Mam jej powiedzieć?','P:Co powiedzieć?','G:Nic, nic.'],p:8,f:'szczyp',n:'szefowa'},
 {t:'Śmieje się',l:['G:Hahaha, masz pół ogródka na zębach.','P:Super. Dzięki za subtelność.'],r:-10,n:'szefowa'}]},
szefowa:{q:19,nowe:1,t:'Szefowa Łucji',l:['*Do stolika podchodzi kobieta z kawą na wynos.','B:Łucja? No hej! A to kto?','P:O, hej, Magda. Moja szefowa.','?szczyp:P:(zasłania usta) Czy ja mam coś na zębie? Od kiedy?!'],o:[
 {t:'Normalnie się wita',l:['G:Hej, Gracjan. Miło poznać.','B:Miło, miło. To nie przeszkadzam. Do poniedziałku!','P:Dzięki, że byłeś normalny.'],r:8,n:'klient'},
 {t:'Mocny tekst',ryz:60,l:['G:Gracjan. A kto, to się jeszcze ustala.'],ok:['B:Uuu, dobry. Trzymaj go.','P:Idź już, Magda.'],zle:['P:Znajomy. To znajomy.'],r:15,rz:-15,n:'klient'},
 {t:'Chce pracy',l:['G:O, a nie szukacie programisty?','B:Wyślij CV.','P:Serio? Teraz?'],r:-12,n:'klient'}]},
klient:{q:20,nowe:1,t:'Klient Łucji',l:['P:Boże, w poniedziałek znowu ten klient. Chce, żeby logo było większe, ale żeby nie rzucało się w oczy.'],o:[
 {t:'Słucha',l:['G:I co mu odpisałaś?','P:„Jasne, działamy!”. I poszłam płakać do kuchni.','G:Jest tam chociaż wino?','P:Jest banan. Jeden.'],r:10,n:'migi'},
 {t:'Daje rady',l:['G:Powinnaś mu po prostu wytłumaczyć, że to bez sensu.','P:Wow. Nie wpadłam na to.'],r:-10,n:'migi'},
 {t:'Dorzuca swoje',l:['G:U nas chcieli, żeby przycisk był „bardziej klikalny”.','P:I co zrobiłeś?','G:Dałem cień. Podobno teraz klika się super.'],r:10,n:'migi'}]},
migi:{q:21,nowe:1,t:'Słuchawka się rozładowuje',l:['*Pik, pik. Słuchawka Gracjana pada. Zostają gesty z dwóch stolików.','P:A ty lubisz gdzieś wyjeżdżać?','*Gracjan patrzy na Oskara. Co mu pokazujesz?'],o:[
 {t:'Samolot z rąk',l:['G:Tak, lubię… ptaki. Znaczy latać. Samolotem!','P:Ty masz lęk wysokości czy co?','G:Trochę. Ale do Lizbony bym poleciał.','P:O, Lizbona. Okej.'],r:8,p:8,n:'ucho'},
 {t:'Kciuk w górę',l:['G:Tak.','P:…Tak i co dalej?','G:Tak, bardzo.'],r:-5,n:'ucho'},
 {t:'„Mów sam!”',l:['G:Lubię, ale najbardziej na Mazury. Zero zasięgu i nikt nie dzwoni.','P:To brzmi jak raj. Serio.','*To był pierwszy tekst, który wymyślił całkiem sam.'],r:15,f:'sam',n:'ucho'}]},
ucho:{q:22,nowe:1,t:'Co ty masz w uchu?',l:['*Słuchawka łapie resztkę baterii i piszczy.','P:Czekaj, co ty masz w uchu?'],o:[
 {t:'Bagatelizuje',l:['G:A, słuchawka. Zapomniałem wyjąć po drodze.','P:I piszczy tak przez całe śniadanie?'],p:12,n:'szuka'},
 {t:'Aparat słuchowy',l:['G:Aparat słuchowy.','P:O Boże, sorry, nie wiedziałam. (głośniej) A DOBRZE MNIE SŁYSZYSZ?','*Cały ogródek się odwraca.'],p:25,f:'aparat',n:'szuka'},
 {t:'Mówi prawie prawdę',l:['G:Kumpel mi doradzał. Na wszelki wypadek.','P:Na wszelki wypadek czego?','G:Ciebie.','P:…Dobra, to jest głupie i trochę urocze.'],r:8,p:5,f:'kumpel',n:'szuka'}]},
szuka:{q:23,nowe:1,t:'Czego ty szukasz?',l:['?aparat:P:(bardzo głośno) TO MOŻE CICHSZE PYTANIE.','P:A ty czego w sumie szukasz? Bo ja już nie mam siły na pisanie przez trzy tygodnie o niczym.'],o:[
 {t:'Szczerze',l:['G:Kogoś, z kim fajnie się siedzi. Tak jak teraz, tylko bez spóźnienia.','P:No. To mamy podobnie.'],r:12,n:'wc'},
 {t:'Mocny tekst',ryz:65,l:['G:Do dzisiaj nie wiedziałem.'],ok:['P:Ej. To było dobre. Nienawidzę, że to było dobre.'],zle:['P:Mhm. A bez tekstów?'],r:15,rz:-15,n:'wc'},
 {t:'Asekuruje się',l:['G:Zobaczymy, co wyjdzie. Bez ciśnienia.','P:Czyli niczego. Okej.'],r:-12,n:'wc'}]},
wc:{q:24,nowe:1,t:'Łucja idzie do toalety',l:['P:Zaraz wracam, pilnuj mi kawy.','*Gracjan odwraca się do Oskara i szepcze przez dwa stoliki.','G:Stary, jak mi idzie?'],o:[
 {t:'Uspokaja go',l:['S:Dobrze. Oddychaj i nie patrz na mnie.','G:Oddycham.'],p:-10,n:'wraca'},
 {t:'Mówi mu prawdę',l:['S:Średnio. Pytaj o nią, a nie gadaj o sobie.','G:Okej. O nią. Okej.'],r:5,n:'wraca'},
 {t:'Nakręca go',l:['S:Zaproś ją od razu na wesele.','G:Na czyje?','S:Żartuję. Gracjan, żartuję.'],p:12,f:'wesele',n:'wraca'}]},
wraca:{q:25,nowe:1,t:'Łucja wraca',l:['P:Z kim ty gadałeś?','?wesele:G:Bo ja mam w czerwcu wesele. Kuzyna. Znaczy… nieważne.'],o:[
 {t:'Sam do siebie',l:['G:Sam ze sobą. Powtarzałem, o co cię zapytać.','P:I o co?','G:Czy siedzi ci się tak fajnie jak mnie.','P:No. Siedzi się fajnie.'],r:10,n:'niedziela'},
 {t:'Z gościem obok',l:['G:Z tamtym gościem. Pytał, czy wolne krzesło.','*Oskar musi teraz wstać i zabrać krzesło.','P:Ma już trzy.'],p:10,n:'niedziela'},
 {t:'Zaprzecza',l:['G:Z nikim.','P:Widziałam przez szybę.'],r:-5,p:15,n:'niedziela'}]},
niedziela:{q:26,nowe:1,t:'Niedziele',l:['P:A co robisz w niedziele? Tak normalnie.'],o:[
 {t:'Szczerze',l:['G:Robię pranie, a potem siedzę nad Wisłą i udaję, że czytam.','P:Ja też udaję, że czytam! Od maja mam tę samą książkę.'],r:10,n:'nalesniki'},
 {t:'Udaje sportowca',l:['G:Rano biegam, potem siłownia, potem morsowanie.','P:We wrześniu?'],p:12,n:'nalesniki'},
 {t:'Pyta o nią',l:['G:Nic ciekawego. A ty?','P:Targ na Mokotowie, a potem narzekam, że wydałam sto złotych na ser.'],r:8,n:'nalesniki'}]},
nalesniki:{q:27,nowe:1,t:'Naleśniki',l:['K:Coś jeszcze dla was? Zostały ostatnie naleśniki.','?nal:P:No i proszę. Naleśniki.'],o:[
 {t:'Dwa widelce',l:['G:Poprosimy. I dwa widelce.','P:Jeden. Ja mam szybszą rękę.'],r:10,n:'foto'},
 {t:'Pyta, czy ma czas',l:['G:Masz jeszcze chwilę?','P:Mam. Miałam uciec godzinę temu, a dalej tu siedzę.'],r:10,n:'foto'},
 {t:'Oszczędza',l:['G:Trochę drogie, nie? Czterdzieści dwa złote za naleśniki.','P:To je zjem sama.'],r:-12,n:'foto'}]},
foto:{q:28,nowe:1,t:'Zdjęcie',l:['P:Czekaj, nie ruszaj! Zrobisz mi zdjęcie z naleśnikami?'],o:[
 {t:'Przykłada się',l:['G:Czekaj, tu masz lepsze światło. Broda trochę niżej.','P:O, wow. Skąd ty to umiesz?','G:Kumpel jeździ na desce i ciągle każe się nagrywać.'],r:12,n:'r10'},
 {t:'Pstryka jedno',l:['G:Masz.','P:Mam zamknięte oczy.','G:Naturalnie wyszło.'],r:-8,n:'r10'},
 {t:'Bierze swój telefon',l:['*Gracjan bierze swój telefon. Na ekranie dalej otwarty Gemini.','?umowa:P:Dotknąłeś pierwszy. Płacisz.','P:On dalej tam jest?'],p:20,n:'r10'}]},
r10:{q:29,nowe:1,t:'Rachunek',l:['K:Razem czy osobno?'],o:[
 {t:'Ja stawiam',l:['G:Razem. I tak się spóźniłem.','P:No dobra, należało mi się.'],r:10,n:'final'},
 {t:'Na pół',l:['G:Na pół?','P:Spoko, na pół.'],n:'final'},
 {t:'Mocny tekst',ryz:60,l:['G:Razem. A ona płaci następnym razem.'],ok:['P:Ooo, czyli jest następny raz? Okej.'],zle:['P:Osobno, poproszę.'],r:20,rz:-20,n:'final'}]},
gada:{q:30,t:'Łucja się rozgaduje (Rizz od 80, Przypał do 50)',l:['P:Dobra, jeszcze jedna kawa, bo nie opowiedziałam ci najlepszego. Kinga zamawia bolta, wsiada nie do tego auta, gość rusza…','G:I co?','P:I nic! Pojechali na lody! Czekaj, bo to nie koniec…','*Łucja mówi już sama. Gracjan tylko kiwa głową i się uśmiecha.'],o:[
 {t:'Pusta bramka, zawijamy',l:['S:Stary, grasz już do pustej bramki. My zawijamy.','G:(cicho) Dzięki, stary.','*Oskar dopija kawę, bierze deskę i wychodzi. Łucja nawet nie zauważa.'],e:'druga'},
 {t:'Jeszcze jedna podpowiedź',l:['S:Powiedz jej coś miłego.','G:Masz oczy.','P:…Mam. Na czym ja skończyłam? A, lody!'],r:-5,p:15,n:'gada'}]},
pa:{q:30,nowe:1,t:'Przed Baked (gdy Rizz lub Przypał nie pozwala na więcej)',l:['*Wstają od stolika. Obok kolejka na pół Żurawiej. Oskar udaje, że wiąże but.','P:No to… fajnie było.'],o:[
 {t:'Przytula na pożegnanie',ryz:50,l:['G:No. Bardzo.','*Otwiera ręce.'],ok:['*Łucja go przytula. Trochę dłużej, niż wypada.'],zle:['*Łucja podaje mu rękę. Wychodzi z tego dziwny pół uścisk.'],r:10,rz:-10,n:'koniec'},
 {t:'Mówi, co myśli',l:['G:Chciałbym to powtórzyć. Tylko już bez spóźnienia.','P:I bez historii z telefonem.'],r:8,n:'koniec'},
 {t:'Żegna się jak w pracy',l:['G:To jesteśmy w kontakcie.','P:„W kontakcie”. Wyślesz mi podsumowanie mailem?'],r:-10,n:'koniec'}]}
};
const K={
druga:{t:'Będzie druga randka',w:'Rizz od 80, Przypał do 50 i zostawiasz ich samych',wyn:'wygrana',l:['*10 minut później Oskar jedzie na desce i dostaje SMS-y.','G:STARY','G:było super','G:będzie druga randka, w niedzielę','?play:G:mam playlistę do odsłuchania, potem z niej przepytuje','?pani:G:kazała pozdrowić starszą panią. chyba wie','?aparat:G:dalej na mnie krzyczy xd','G:masz u mnie śniadanie','*Dostajesz 150 zł i kartę „Tinderówa”.']},
napisz:{t:'Napisz do mnie',w:'Rizz od 45',wyn:'prawie',l:['P:Fajnie było. Dziwnie, ale fajnie.','G:To napiszę?','P:Napisz. Tylko sam, a nie on.','P:A tamten dwa stoliki dalej, co całe śniadanie gada do siebie, to twój kolega?']},
nie:{t:'Miły jesteś, ale nie',w:'Rizz poniżej 45',wyn:'przegrana',l:['P:Wiesz co, jesteś miły, ale chyba nic z tego.','G:Jasne. Rozumiem.','P:Jajecznica za to mega.']},
wychodzi:{t:'Łucja wychodzi',w:'Przypał dochodzi do 100 albo Gracjan brnie przy Geminim',wyn:'przegrana',l:['P:Wiesz co, ja lecę. Smacznego.','G:Stary… i co teraz?','S:Zjedz tę jajecznicę.']},
kinga:{t:'Kinga ma awarię',w:'Łucja odbiera telefon od Kingi, a Rizz jest za niski',wyn:'przegrana',l:['P:Co? Zalało cię? O nie. Już jadę.','P:Sorry, muszę lecieć. Kinga ma… zalanie.','G:Przekaż jej, że współczuję.','S:Stary. Nikogo nie zalało.']},
wyprosili:{t:'Oskar wyproszony',w:'Oskar nic nie zamówił',wyn:'przegrana',l:['G:(w słuchawce) Stary? Stary, co mam mówić? Halo?']}
};
// Limit czasu na podpowiedź (sekundy). Po nim Gracjan sam robi przypał: [kwestie, dokąd dalej, Przypał].
const AUTO={
r1:[['G:Hej. Jestem. No. Korki. W metrze.','P:Korki w metrze. Okej. Ja zdążyłam wypić całą wodę.'],'r2c'],
r2a:[['G:Umarła. Znaczy nie! Chyba nie. Nie sprawdzałem.','P:…Słucham?'],'r3cisza',20],
r2b:[['G:Napisałem. W myślach.','P:Nie doszło.'],'r3cisza'],
r2c:[['G:Ja to w ogóle rzadko piję wodę.','P:Super.'],'r3cisza'],
r3szp:[['G:Kierowca karetki to mój wujek.','P:Wujek. Okej.'],'r4'],
r3tel:[['G:Po gwiazdach.','P:O dziesiątej rano.'],'r4'],
r3luz:[['G:Raz przyszła moja kuzynka. Nie wiedzieliśmy.','P:O nie.'],'r4'],
r3cisza:[['*Gracjan zaczyna nucić dżingiel z metra.','P:Czy ty nucisz?'],'r4'],
r4:[['G:Dla mnie to samo, co dla niej, ale mniej.','P:Ja jeszcze nic nie zamówiłam.'],'r5'],
r4z:[['G:Coś… do jedzenia?','P:Blisko.'],'r5'],
r5:[['G:Żyję głównie z oszczędności mamy.','P:Mamy?','G:Żartuję. Trochę. Jestem programistą.'],'os'],
r5s:[['G:Pieniądze. Głównie je robimy. Drukujemy. Znaczy nie drukujemy!','P:Okej, tego nie słyszałam.'],'os',20],
os:[['K:Halo? To co, czarna kawa?','S:Co? Tak. Kawa.','*Zanim Oskar się ogarnął, minęła wieczność.'],'cr',20],
r6:[['G:Mam tego więcej. Chcesz posłuchać?','P:Nie.'],'r7'],
r7:[['G:Trzy koła? Za śmietnik?','P:Za kawalerkę, Gracjan.'],'kot'],
kot:[['G:Ja jestem uczulony na faktury.','P:…To kot.'],'sloik'],
sloik:[['G:Z domu.','P:Bardzo konkretnie.'],'muza'],
muza:[['*Gracjan zaczyna rapować razem z głośnikiem. Nie zna słów.','P:Proszę, nie.'],'zodiak'],
zodiak:[['G:Zakaz skrętu w lewo.','P:Znak zodiaku.'],'eks'],
eks:[['G:Mama mówi, że to przejściowe.','P:Często cytujesz mamę?'],'kinga'],
kinga:[['*Gracjan zagląda jej w ekran.','G:Czemu „ratunek”?','P:Bo tak ma na nazwisko.'],'r8'],
r8:[['G:Szybę.','P:Technicznie tak.'],'r9'],
r9:[['G:To nie jest Gemini. To jest… mój brat. Ma na imię Gemini.','P:Twój brat Gemini.'],'umowa',30],
widelec:[['G:Ja już to lizałem.','P:Co lizałeś?','G:Widelec. Swój. Nieważne.'],'szczyp'],
szczyp:[['*Gracjan gapi się na jej zęby i nic nie mówi.','P:Czemu tak patrzysz?','G:Ładne masz… te… wszystkie.'],'szefowa'],
szefowa:[['G:Dzień dobry, ja do Łucji. Prywatnie.','B:No widzę.'],'klient'],
klient:[['G:To może niech dadzą logo z tyłu.','P:Z tyłu czego?','G:No… internetu.'],'migi'],
migi:[['G:Zależy. A dokąd?','P:Gdziekolwiek.','G:A, to nie, tam jeszcze nie byłem.'],'ucho'],
ucho:[['*Gracjan wyrywa słuchawkę z ucha i upuszcza ją do kawy.','P:Czy coś ci właśnie wpadło do kawy?','G:Cukier.'],'szuka',20],
szuka:[['G:Miejsca parkingowego.','P:Przyszedłeś pieszo.'],'wc'],
wc:[['G:Stary? Mrugnij, jeśli jest źle.','*Oskar właśnie mruga.','G:O nie.'],'wraca',10],
wraca:[['G:Tęskniłem.','P:Nie było mnie dwie minuty.'],'niedziela'],
niedziela:[['G:W niedziele to ja głównie czekam na poniedziałek.','P:To najsmutniejsze, co dziś słyszałam.'],'nalesniki'],
nalesniki:[['G:Ja poproszę samo ciasto. Bez naleśnika.','K:Czyli… nic?'],'foto'],
foto:[['*Gracjan robi selfie. Sobie. Jej telefonem.','P:To ja miałam być na tym zdjęciu.'],'r10'],
r10:[['G:A można na raty?','K:Za jajecznicę?'],'final'],
pa:[['*Gracjan wyciąga rękę, potem dwie, potem robi żółwika w powietrzu.','P:Co to było?'],'koniec']};
for(const k in AUTO)N[k].auto={t:'Nie zdążyłeś, Gracjan robi przypał',l:AUTO[k][0],n:AUTO[k][1],r:-5,p:AUTO[k][2]||12};
N.r3szpt.auto={...N.r3szpt.o[2],t:'Nie zdążyłeś, czyta z telefonu'};
const SZYBKO={r3szpt:4,umowa:4,r9:6,ucho:6};
for(const k in N)if(N[k].auto)N[k].czas=SZYBKO[k]||10;

if(typeof module!=='undefined')module.exports={START,N,K};
export { START, N, K, AUTO, SZYBKO };
