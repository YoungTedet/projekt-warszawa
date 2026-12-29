// Co Tentacion X mówi w trakcie partii i co może mu odpowiedzieć Oskar. Kiedy co pada: gadanie.js. Numery (nazwy przyszłych nagrań) idą od 200 w kolejności pliku; po nagraniu niczego nie wstawiaj w środek, nowe tematy dopisz na końcu.
// Temat to kwestia T, a pod nią do trzech odpowiedzi Oskara. `skutek`: 'podpusc' (zaczyna grać od ręki), 'wkurz' (skupia się), 'spokoj' (wraca do siebie); `dalej`: co T na to.
let nr = 200; const id = () => String(nr++);
const t = (tekst, o) => ({ id: id(), kto: 'T', tekst, ...o });
// temat(kwestia, [odpowiedź, riposta] ×3): kolejno podpuszczenie, wkurzenie i spokojna rozmowa; na ekranie idą w losowej kolejności.
const temat = (tekst, p, w, s, o) => { const q = t(tekst, o); q.odp = [['podpusc', p], ['wkurz', w], ['spokoj', s]].map(([skutek, [mowi, riposta]]) => ({ id: id(), kto: 'O', tekst: mowi, skutek, dalej: t(riposta) })); return q; };

export const TEMATY = {
  start: [
    temat('Dobra, czat, zaczynamy. On ma białe, żeby nie było, że go skrzywdziłem.', ['To pewnie masz już wszystko policzone?', 'No raczej. Ja to gram z pamięci. Czat wie.'], ['Tysiąc osób zobaczy, jak przegrywasz.', 'Tysiąc sto. I zobaczą co innego.'], ['Spokojnie, gram od dziecka.', 'Czat, on gra od dziecka. Czyli ze trzy lata.']),
    temat('Czat pyta o twój ranking. Co mam im napisać?', ['Napisz, że nie nadążysz ruszać.', 'Ja? Ja ruszam, zanim ty pomyślisz.'], ['Napisz, że wyższy od twojego.', 'Napisałem. Śmieją się. Ja już nie.'], ['Nie mam. Gram z dziadkiem.', 'Czat, uwaga, dziadkowy styl. To jest groźne.']),
  ],
  spokoj: [
    temat('Czat, widzicie tego gołębia? To jest nasz moderator.', ['On też czeka, aż wreszcie ruszysz.', 'Fakt. Modowi się nie każe czekać.'], ['Jedyny widz, który nie wyszedł.', 'Zapamiętam to. I on też.'], ['Ten gruby? Znam go.', 'Gruby to Andrzej. Banuje bez ostrzeżenia.']),
    temat('Czat pyta, ile razy dziennie spadasz z tej deski.', ['Rzadziej, niż ty się zastanawiasz.', 'Ja? Ja się prawie w ogóle nie zastanawiam.'], ['Rzadziej, niż ty tracisz figury.', 'Czat, nie klipujcie tego.'], ['Z dziesięć. W dobry dzień.', 'Szanuję. Ja tyle razy dziennie mam laga.']),
    temat('Ten kamień jest z pięćdziesiątego piątego. Najlepszy fotel gamingowy w mieście.', ['Ile ty na nim siedzisz nad jednym ruchem?', 'Krótko. Czat, liczcie, jak krótko.'], ['Siedzisz na nim, jakbyś go kupił.', 'Zasiedziałem. Jest na to przepis.'], ['Do ślizgu też najlepszy.', 'Widzisz? Jednak coś nas łączy.']),
    temat('Czat pyta, czemu z tobą gadam, zamiast grać. Bo umiem jedno i drugie.', ['To rób jedno i drugie szybciej.', 'Mówisz i masz.'], ['Na razie widzę tylko to pierwsze.', 'Oj. To teraz zobaczysz drugie.'], ['Fajnie się gada, w sumie.', 'Czat, on jest miły. Co my teraz zrobimy?']),
    temat('Ty w ogóle wiesz, jak chodzi skoczek? Czat, nie podpowiadać.', ['Wiem. A ty umiesz grać szybciej?', 'Ja? Mogę grać tyłem do planszy.'], ['Wiem. Dlatego zaraz zje ci wieżę.', 'Zobaczymy, kto komu co zje.'], ['Jak na desce. Trochę prosto, trochę w bok.', 'Dobre. Ukradnę to na tytuł streama.']),
    temat('Czat głosuje, co jem po streamie. Wygrywa zapiekanka.', ['Po zapiekance myśli się wolniej.', 'Chyba ty. Patrz na to.'], ['Ją też oddasz za darmo, jak figury?', 'Bardzo śmieszne. Czat się śmieje, ja nie.'], ['Kebab Lessi. Klasyka.', 'Czat, zmiana głosowania. Ma rację.']),
  ],
  wygrywa: [
    temat('I co teraz? No co teraz? Czat, on nie widzi. On tego nie widzi.', ['To kończ szybko, skoro wygrywasz.', 'Masz rację. Nie ma co przeciągać.'], ['Kto naprawdę wygrywa, ten tyle nie gada.', 'Ja wygrywam i gadam. To się nazywa format.'], ['Nie widzę. Ale szukam.', 'Czat, szanujemy. Szuka.']),
    temat('Czat, komu dajemy chusteczkę? Bo ja mam jedną.', ['Chcę, żebyś ruszał się szybciej.', 'Proszę bardzo. Mogę nawet nie patrzeć.'], ['Zostaw sobie. Przyda ci się po partii.', 'Dobra. To teraz będzie bolało.'], ['Dzięki. Jeszcze dam radę.', 'Lubię to. Czat też lubi.']),
    temat('Czat, mogę teraz zagrać cokolwiek i dalej wygrywam. Cokolwiek.', ['To zagraj cokolwiek. Pokaż.', 'A żebyś wiedział. Czat, wybierajcie.'], ['Mówisz tak, bo się boisz, że się odkuję.', 'Ja się niczego nie boję. Oprócz os.'], ['Możliwe. Ale jeszcze gramy.', 'Gramy, gramy.']),
  ],
  przegrywa: [
    temat('Czat, spokojnie. To jest plan. Teraz wygląda źle, potem będzie dobrze.', ['Genialne. To nie myśl, tylko graj ten plan.', 'Właśnie. Plan jest gotowy, po co czekać.'], ['Plan, żeby przegrać?', 'Śmiej się, śmiej. Ja teraz liczę.'], ['Zobaczymy. Fajnie się gra.', 'Fajnie. Nie spodziewałem się.']),
    temat('Czat, ja go teraz wpuszczam. Oglądalność rośnie, jak przegrywam.', ['To przegrywaj szybciej, będzie rekord.', 'Rekord mówisz? Dobra, tempo.'], ['Czyli masz największy kanał w kraju?', 'Koniec żartów. Kamera na planszę.'], ['To wpuszczaj dalej, dobrze ci idzie.', 'Dzięki. Staram się.']),
    temat('Czat pisze, że ktoś ci podpowiada. Gołąb? Gołąb ci podpowiada?', ['Nie. Gram szybko i nie kombinuję.', 'To ja też tak potrafię.'], ['Żeby z tobą wygrać, nie trzeba.', 'Dobra. Koniec żartów.'], ['Andrzej jest po mojej stronie.', 'Andrzej, tracisz moda.']),
  ],
  bladO: [
    temat('Czat, wy to widzieliście? Bo ja to widziałem.', ['To bierz od razu, na co czekasz?', 'Biorę, biorę.'], ['Zajmij się swoją stroną planszy.', 'Oj, zajmę się. Zobaczysz.'], ['Ja też widziałem. Trochę za późno.', 'Szczerość. Czat, uczcie się.']),
    temat('To był prezent czy pułapka? Czat, głosujemy.', ['Pułapka. Boisz się?', 'Ja się nie boję. Nawet nie sprawdzam.'], ['Zgadnij, geniuszu.', 'Nie muszę zgadywać. Umiem liczyć.'], ['Prezent. Masz dziś urodziny?', 'W lutym. Ale dziękuję.']),
  ],
  bladT: [
    temat('To był gambit. Czat, nie piszcie, że podstawiłem. To był gambit.', ['Super gambit. Graj tak dalej, od ręki.', 'Będę. Taki mam styl.'], ['Gambit to jest wtedy, jak się go planuje.', 'Czat, wycisz go. Teraz liczę.'], ['Ładny gambit. Jak się nazywa?', 'Warszawski. Właśnie powstał.']),
    temat('Czat, to było dla was. Żeby były emocje.', ['To oddaj jeszcze coś. Śmiało.', 'Mogę. Stać mnie.'], ['Jasne. A ja celowo spadam z deski.', 'Dobra, śmieszku. Teraz patrzę uważnie.'], ['Dziękuję, czuję emocje.', 'Ciesz się, póki możesz.']),
  ],
  szach: [temat('Szach. Czat, piszcie szach. Niech to widzi.', ['Szach jak szach. Dawaj następny, szybko.', 'Zaraz będzie następny.'], ['Nie strasz, nie strasz.', 'Wiem, jak to się kończy. Nie kończ.'], ['Widzę. Pozdrawiam czat.', 'Czat pozdrawia. Dalej jest szach.'])],
  szachOskara: [temat('Szach? Czat, każdy umie powiedzieć szach.', ['Uciekaj, byle szybko.', 'Król nie ucieka. Król zmienia lokalizację.'], ['Twój król ucieka jak ty od roboty.', 'Stary, ja jestem w robocie.'], ['Ale ładnie stoi, co?', 'Ładnie. Niestety.'])],
  koncowka: [temat('Końcówka. Czat, teraz nikt nie wychodzi, teraz się dzieje.', ['W końcówce liczy się tempo.', 'To patrz na tempo.'], ['Wyjdą, bo nie chcą na to patrzeć.', 'Na co? Dobra, siadam do tego porządnie.'], ['Ja umiem tylko pionkiem do przodu.', 'Czasem to wystarczy.'])],
  dlugo: [temat('Czat, idę po herbatę, on tu jeszcze będzie.', ['Ty byś ruszył od razu?', 'Od razu. Zobaczysz przy następnym.'], ['Idź. Najlepiej z całym telefonem.', 'Nie pójdę. I teraz się skupię.'], ['Mnie też weź. Z cytryną.', 'Czat, zamówienie. Jedna z cytryną.'])],
  piwo: [
    temat('Nie licz, czuj. Czat, ja już nic nie liczę, ja czuję.', ['To nie licz, tylko czuj.', 'Nic nie liczę. Czuję.'], ['Czuć to od ciebie to piwo.', 'Ej. Bo wytrzeźwieję ze złości.'], ['I co czujesz?', 'Że goniec jest krzywy. Albo ja.']),
    temat('Czat, wy jesteście w porządku. On jest w porządku. Deska jest w porządku.', ['To co, gramy na luzie, bez myślenia?', 'Na luzie. Nic nie liczę.'], ['To oddaj murek.', 'Aż tak w porządku nie jesteś.'], ['Ty też jesteś w porządku.', 'Nie mów tak, bo oddam ci wieżę.']),
    temat('Czat, czemu was jest dwa? Jeden czat proszę.', ['Nie czytaj, ruszaj.', 'Racja. Kto by czytał.'], ['Bo jeden już poszedł spać.', 'Który? Powoli. Policzę ich.'], ['U mnie też są dwie plansze.', 'To graj na tej lepszej.']),
  ],
};
// Krótkie uwagi bez odpowiedzi. Te z pierwszej wersji misji (50–61) zostały pod swoimi numerami.
const u = (nr, tekst) => ({ id: nr, kto: 'T', tekst });
export const UWAGI = {
  szachOskara: [u('50', 'Widzę, widzę. Czat, nie krzyczcie.'), u('51', 'Spokojnie, mam gdzie uciec.')], szach: [u('52', 'Szach.'), u('53', 'Szach. Myśl, myśl.')],
  bije: [u('54', 'To sobie wezmę. Dzięki za donejt.'), u('55', 'Czat, mamy prezent.')], traci: [u('56', 'Tego nie widziałem. Czat, czemu nic nie mówicie?'), u('57', 'Oddałem, bo chciałem. Czat, chciałem.')], tracihetmana: [u('58', '…Dobra. Kto to klipuje, ma bana.')],
  cofa: [u('59', 'Czat, on cofa. Zapiszcie, że cofa.')], dlugo: [u('60', 'Nie śpiesz się. Mam baterii do wieczora.'), u('61', 'Czat, to nie jest zdjęcie. On myśli.')],
  spokoj: [t('Hmm. Ciekawe.'), t('Kto dołączył, ten dołączył. Gramy o murek.'), t('Ładnie ci to wyszło. Prawie.'), t('Czat, cisza. Czytam planszę.')],
  wygrywa: [t('Powoli domykam temat.'), t('Czat, widzicie to co ja? Bo ja widzę mata.')], przegrywa: [t('Spokojnie, czat. Jeszcze nic się nie stało.'), t('Mam go dokładnie tam, gdzie chciałem.')],
  przegapil: [t('Czat, ani słowa. Ani słowa.'), t('Nie zauważył. Kocham was, czat.')], milczy: [t('Cisza. Czat, on mnie ignoruje.'), t('Dobra, gadam z czatem.')],
  szybko: [t('Bum. Następny.'), t('Raz, dwa, jest.'), t('Czat, nawet nie patrzę.')], zly: [t('Cicho teraz. Liczę.'), t('Czat, bez emotek. Pracuję.')], piwo: [t('Czat, te figury się ruszały?'), t('Dobre to piwo. To nie jest reklama.')],
};
// Gdy od słów Oskara zmienia się jego gra, mówi to na głos.
export const ZMIANA = {
  szybko: [t('Ja mam się zastanawiać? Czat, patrzcie. Od teraz gram od ręki.', { nastroj: 'smiech' }), t('Czat, nowe wyzwanie. Ogrywam go bez myślenia.', { nastroj: 'smiech' })],
  zly: [t('Dobra, czat, wyciszam was. Teraz gram na poważnie.'), t('Przegiąłeś. Koniec zabawy, teraz liczę wszystko.')],
  spokoj: [t('Dobra, chwila. Czat, wracamy do normalnego grania.')],
};
export const wszystkieGadki = () => [...Object.values(TEMATY).flat().flatMap((q) => [q, ...q.odp.flatMap((o) => [o, o.dalej])]), ...Object.values(UWAGI).flat(), ...Object.values(ZMIANA).flat()];
