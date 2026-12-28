// Co Tentacion X mówi w trakcie partii i co może mu odpowiedzieć Oskar. Kiedy co pada: gadanie.js. Numery (nazwy przyszłych nagrań) idą od 200 w kolejności pliku; po nagraniu niczego nie wstawiaj w środek, nowe tematy dopisz na końcu.
// Temat to kwestia T, a pod nią do trzech odpowiedzi Oskara. `skutek`: 'podpusc' (zaczyna grać od ręki), 'wkurz' (skupia się), 'spokoj' (wraca do siebie); `dalej`: co T na to.
let nr = 200; const id = () => String(nr++);
const t = (tekst, o) => ({ id: id(), kto: 'T', tekst, ...o });
// temat(kwestia, [odpowiedź, riposta] ×3): kolejno podpuszczenie, wkurzenie i spokojna rozmowa; na ekranie idą w losowej kolejności.
const temat = (tekst, p, w, s, o) => { const q = t(tekst, o); q.odp = [['podpusc', p], ['wkurz', w], ['spokoj', s]].map(([skutek, [mowi, riposta]]) => ({ id: id(), kto: 'O', tekst: mowi, skutek, dalej: t(riposta) })); return q; };

export const TEMATY = {
  start: [
    temat('Zaczynasz. Białe zawsze zaczynają, jakby co.', ['Wiem. Ty pewnie i tak masz już wszystko policzone?', 'No raczej. Ja to gram z pamięci.'], ['Dzięki, panie profesorze.', 'Nie ma za co. Za lekcje zwykle biorę pieniądze.'], ['Spokojnie, gram od dziecka.', 'To ile już, trzy lata?']),
    temat('Pierwsze dziesięć ruchów znam na pamięć. Każde otwarcie.', ['To po co w ogóle myślisz? Graj od ręki.', 'W sumie racja.'], ['Na pamięć to się zna numer do pizzerii.', 'Numer do pizzerii też znam.'], ['Szacun. Ja znam dwa.', 'To o dwa więcej niż większość tutaj.']),
  ],
  spokoj: [
    temat('Wiesz, że gołębie przychodzą tu patrzeć? Serio. Jeden zawsze kibicuje czarnym.', ['Bo widzi, jak szybko grasz.', 'Fakt. On lubi szybkie partie.'], ['Bo tylko gołębie chcą cię słuchać.', 'I słuchają uważniej niż ty.'], ['Ten gruby? Znam go.', 'Gruby to Andrzej. On tu sędziuje.']),
    temat('Ile razy dziennie spadasz z tej deski?', ['Rzadziej, niż ty się zastanawiasz.', 'Ja? Ja prawie w ogóle się nie zastanawiam.'], ['Rzadziej, niż ty tracisz figury.', 'Zapamiętam to sobie.'], ['Z dziesięć. W dobry dzień.', 'To w szachach masz podobnie.']),
    temat('Ten kamień jest z pięćdziesiątego piątego. Najlepsze siedzisko w mieście.', ['Ile ty na nim siedzisz nad jednym ruchem?', 'Krótko. Patrz, jak krótko.'], ['Siedzisz na nim, jakbyś go kupił.', 'Zasiedziałem. Jest na to przepis.'], ['Do ślizgu też najlepszy.', 'Widzisz? Jednak coś nas łączy.']),
    temat('Grał tu ze mną turysta z Islandii. Oddał mi hetmana i czapkę.', ['W ile ruchów go zrobiłeś?', 'W dwanaście. Nawet nie usiadłem.'], ['Pewnie się nad tobą zlitował.', 'Islandczycy nie znają litości. Ja też nie.'], ['Ciepłą chociaż?', 'Bardzo. Noszę w styczniu.']),
    temat('Ty w ogóle wiesz, jak chodzi skoczek, czy zgadujesz?', ['Wiem. A ty umiesz grać szybciej?', 'Ja? Mogę grać z zamkniętymi oczami.'], ['Wiem. Dlatego zaraz zje ci wieżę.', 'Zobaczymy, kto komu co zje.'], ['Jak na desce. Trochę prosto, trochę w bok.', 'Dobre. Ukradnę to.']),
    temat('Jadłeś coś? Ja przed partią zawsze zapiekanka.', ['Po zapiekance myśli się wolniej.', 'Chyba ty. Patrz na to.'], ['Czuć.', 'Bardzo śmieszne. Bardzo.'], ['Kebab Lessi. Klasyka.', 'Dobra, masz u mnie plusa.']),
  ],
  wygrywa: [
    temat('Nie chcę nic mówić, ale to już słabo wygląda. Dla ciebie.', ['To kończ szybko, skoro wygrywasz.', 'Masz rację. Nie ma co przeciągać.'], ['Kto naprawdę wygrywa, ten tyle nie gada.', 'Ja wygrywam i gadam. Patrz i ucz się.'], ['Spokojnie, ja się dopiero rozgrzewam.', 'To się grzej. Mamy czas.']),
    temat('Chcesz chusteczkę?', ['Chcę, żebyś ruszał się szybciej.', 'Proszę bardzo. Mogę nawet nie patrzeć.'], ['Zostaw sobie. Przyda ci się po partii.', 'Dobra. To teraz będzie bolało.'], ['Dzięki. Jeszcze dam radę.', 'Lubię to. Ambicja.']),
    temat('Mógłbym teraz zagrać cokolwiek i dalej bym wygrywał.', ['To zagraj cokolwiek. Pokaż.', 'A żebyś wiedział, że zagram.'], ['Mówisz tak, bo się boisz, że się odkuję.', 'Ja się niczego nie boję. Oprócz os.'], ['Możliwe. Ale jeszcze gramy.', 'Gramy, gramy.']),
  ],
  przegrywa: [
    temat('To jest taki mój plan. Teraz wygląda źle, potem będzie dobrze.', ['Genialne. To nie myśl, tylko graj ten plan.', 'Właśnie. Plan jest gotowy, po co czekać.'], ['Plan, żeby przegrać?', 'Śmiej się, śmiej. Ja teraz liczę.'], ['Zobaczymy. Fajnie się gra.', 'Fajnie. Nie spodziewałem się.']),
    temat('Rozpraszają mnie te wasze deski. Stuk, stuk, stuk.', ['Arcymistrz by nawet nie zauważył.', 'Ja też nie zauważam. Gram dalej, od ręki.'], ['To idź na ławkę. Tam jest cicho.', 'Nie pójdę. I teraz się skupię.'], ['Dla mnie to najlepszy dźwięk na świecie.', 'Każdy ma swoje szachy, co?']),
    temat('Ty gdzieś trenujesz? Przyznaj się.', ['Nie. Gram szybko i nie kombinuję.', 'To ja też tak potrafię.'], ['Żeby z tobą wygrać, nie trzeba trenować.', 'Dobra. Koniec żartów.'], ['Dziadek mnie nauczył.', 'Dziadkowie są najgorsi. Wszystko widzą.']),
  ],
  bladO: [
    temat('Jesteś pewien? Bo ja na twoim miejscu bym nie był.', ['To bierz od razu, na co czekasz?', 'Biorę, biorę.'], ['Zajmij się swoją stroną planszy.', 'Oj, zajmę się. Zobaczysz.'], ['Nie jestem. Trudno.', 'Szczerość cenię.']),
    temat('To był prezent czy pułapka?', ['Pułapka. Boisz się?', 'Ja się nie boję. Nawet nie sprawdzam.'], ['Zgadnij, geniuszu.', 'Nie muszę zgadywać. Umiem liczyć.'], ['Prezent. Masz dziś urodziny?', 'W lutym. Ale dziękuję.']),
  ],
  bladT: [
    temat('Dobra, tego ruchu nie było.', ['Zdarza się, jak się gra tak szybko. Graj tak dalej.', 'Będę. Taki mam styl.'], ['Był, był. Cała Warszawa widziała.', 'Cała Warszawa zaraz zobaczy coś innego.'], ['Był. Ale ładnie postawiłeś.', 'Dzięki. Styl to podstawa.']),
    temat('To było celowo. Żebyś poczuł się pewnie.', ['To oddaj jeszcze coś. Śmiało.', 'Mogę. Stać mnie.'], ['Jasne. A ja celowo spadam z deski.', 'Dobra, śmieszku. Teraz patrzę uważnie.'], ['Dziękuję, czuję się świetnie.', 'Ciesz się, póki możesz.']),
  ],
  szach: [temat('Szach. Możesz się poddać, nikomu nie powiem.', ['Szach jak szach. Dawaj następny, szybko.', 'Zaraz będzie następny.'], ['Nie strasz, nie strasz.', 'Wiem, jak to się kończy. Nie kończ.'], ['Poddam się, jak skończą mi się figury.', 'To już niedługo.'])],
  szachOskara: [temat('Szach, szach. Każdy umie powiedzieć szach.', ['Uciekaj, byle szybko.', 'Król nie ucieka. Król spaceruje.'], ['Twój król ucieka jak ty od roboty.', 'Ja pracuję. Zdalnie.'], ['Ale ładnie stoi, co?', 'Ładnie. Niestety.'])],
  koncowka: [temat('Końcówka. Teraz wychodzi, kto naprawdę umie grać.', ['W końcówce liczy się tempo.', 'To patrz na tempo.'], ['To już po tobie.', 'Po mnie? Dobra, siadam do tego porządnie.'], ['Ja umiem tylko pionkiem do przodu.', 'Czasem to wystarczy.'])],
  dlugo: [temat('Myślisz czy śpisz?', ['Ty byś ruszył od razu?', 'Od razu. Zobaczysz przy następnym.'], ['Myślę, jak cię wykurzyć z murka.', 'To dużo myślenia przed tobą.'], ['Myślę. Daj mi chwilę.', 'Dobra. Popatrzę na gołębie.'])],
  piwo: [
    temat('Ten goniec. On zawsze był taki krzywy?', ['Nie patrz na niego, graj.', 'Racja. Kto by patrzył.'], ['Krzywy to ty jesteś.', 'Ej. Bo wytrzeźwieję ze złości.'], ['On zawsze chodzi krzywo.', 'Czyli jak ja do domu.']),
    temat('Ty w sumie jesteś w porządku. Deska też jest w porządku. Wszystko jest w porządku.', ['To co, gramy na luzie, bez myślenia?', 'Na luzie. Nic nie liczę.'], ['To oddaj murek.', 'Aż tak w porządku nie jesteś.'], ['Ty też jesteś w porządku.', 'Nie mów tak, bo oddam ci wieżę.']),
    temat('Policzyłem ten ruch i wyszło mi siedem. Czego siedem, to nie wiem.', ['Siedem to dobry znak. Ruszaj.', 'Też tak czuję.'], ['Siedem porażek z rzędu.', 'Policzę jeszcze raz. Powoli.'], ['Siedem przystanków do domu.', 'Nocnym. Z przesiadką.']),
  ],
};
// Krótkie uwagi bez odpowiedzi. Te z pierwszej wersji misji (50–61) zostały pod swoimi numerami.
const u = (nr, tekst) => ({ id: nr, kto: 'T', tekst });
export const UWAGI = {
  szachOskara: [u('50', 'Widzę, widzę.'), u('51', 'Spokojnie, mam gdzie uciec.')], szach: [u('52', 'Szach.'), u('53', 'Szach. Myśl, myśl.')],
  bije: [u('54', 'To sobie wezmę.'), u('55', 'Dzięki, przyda się.')], traci: [u('56', 'Tego nie widziałem.'), u('57', 'Ej, ja tu miałem plan.')], tracihetmana: [u('58', 'Nie, nie, nie. Tylko nie hetman.')],
  cofa: [u('59', 'Cofasz? Dobra, niech ci będzie.')], dlugo: [u('60', 'Nie śpiesz się. Ja mam czas do wieczora.'), u('61', 'To nie jest partia korespondencyjna, stary.')],
  spokoj: [t('Hmm. Ciekawe.'), t('Myślałem, że pójdziesz tam.'), t('Ładnie ci to wyszło. Prawie.'), t('Ja nic nie mówię. Ja tylko patrzę.')],
  wygrywa: [t('Powoli domykam sprawę.'), t('Widzisz to co ja? Bo ja widzę mata.')], przegrywa: [t('Spokojnie. Jeszcze nic się nie stało.'), t('Mam cię dokładnie tam, gdzie chciałem.')],
  przegapil: [t('Uff. Nic nie mówię.'), t('Nie zauważyłeś. I bardzo dobrze.')], milczy: [t('Cisza. Też jakaś odpowiedź.'), t('Dobra, nie przeszkadzam.')],
  szybko: [t('Bum. Następny.'), t('Raz, dwa, jest.'), t('Nawet nie patrzę.')], zly: [t('Cicho teraz. Liczę.'), t('Tego ci nie daruję.')], piwo: [t('Te figury przed chwilą się nie ruszały?'), t('Dobre to piwo. Skąd on je miał?')],
};
// Gdy od słów Oskara zmienia się jego gra, mówi to na głos.
export const ZMIANA = {
  szybko: [t('Ja mam się zastanawiać? Patrz. Od teraz gram od ręki.', { nastroj: 'smiech' }), t('Wiesz co? Bez myślenia też cię ogram. Patrz.', { nastroj: 'smiech' })],
  zly: [t('Dobra, wkurzyłeś mnie. Teraz gram na poważnie.'), t('Przegiąłeś. Koniec zabawy, teraz liczę wszystko.')],
  spokoj: [t('Dobra, chwila. Grajmy normalnie.')],
};
export const wszystkieGadki = () => [...Object.values(TEMATY).flat().flatMap((q) => [q, ...q.odp.flatMap((o) => [o, o.dalej])]), ...Object.values(UWAGI).flat(), ...Object.values(ZMIANA).flat()];
