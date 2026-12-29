// Warszawomony: 50 kart. Siły i koszty po partiach bot kontra bot (docs/karty.md). Sama partia działa jeszcze poza grą 3D.
// n nazwa, t klasa, r rzadkość, c koszt w talii (z pomiaru, patrz koszty.cjs), s siła, p pory z premią (0 dzień, 1 złota godzina, 2 noc), o opis, e działania (patrz gwint.js, G.efekt)
// Cechy: odporna (nie można osłabić ani wyrzucić), siedzi (nie można wyrzucić), zostaje (na następną rundę, 'gra' = do końca partii), spada (o tyle słabnie z każdą następną rundą na stole, a z minusem rośnie), wraca (na rękę po rundzie), remis
export const KLASY = { B: 'Budynek', M: 'Miejsce', T: 'Typ', R: 'W ruchu', S: 'Szama', Z: 'Stwór' };
export const KARTY = {
  palac:   { n: 'Pałac Kultury i Nauki', t: 'B', r: 3, c: 8, s: 10, p: [2], o: 'Każdy Twój Żul ma +3, bo tu przesiaduje. Każdy inny Twój Budynek ma +1.', e: [{ co: 'aura', n: 3, karta: ['zul', 'mietek'] }, { co: 'aura', n: 1, klasa: 'B' }] },
  varso:   { n: 'Varso', t: 'B', r: 2, c: 7, s: 9, p: [1], o: 'Najwyższy w mieście: +3, jeśli masz inny Budynek.', e: [{ co: 'licz', n: 3, max: 3, klasa: 'B' }] },
  zlota44: { n: 'Złota 44', t: 'B', r: 2, c: 7, s: 9, p: [1], o: 'Zasłania widok: każdy Budynek rywala ma −2.', e: [{ co: 'aura', n: -2, kto: 'jego', klasa: 'B' }] },
  rotunda: { n: 'Rotunda', t: 'B', r: 1, c: 6, s: 6, p: [0], o: 'Wszyscy umawiają się pod nią: +1 za każdego Twojego Typa.', e: [{ co: 'licz', n: 1, klasa: 'T' }] },
  tarasy:  { n: 'Złote Tarasy', t: 'B', r: 1, c: 5, s: 4, p: [1], o: 'Jedzenie pod szklanym dachem: każda Twoja Szama ma +1.', e: [{ co: 'aura', n: 1, klasa: 'S' }] },
  dworzec: { n: 'Dworzec Centralny', t: 'B', r: 1, c: 6, s: 3, p: [2], o: 'Dobierasz z talii kartę W ruchu.', e: [{ co: 'dobierz', klasa: 'R' }] },
  domy:    { n: 'Domy Centrum', t: 'B', r: 0, c: 4, s: 2, p: [0], o: 'Wyprzedaż: Twój ostatnio zagrany Typ dostaje +2.', e: [{ co: 'dodaj', n: 2, klasa: 'T', ile: 'ost' }] },
  blok:    { n: 'Blok za Żelazną Bramą', t: 'B', r: 0, c: 5, s: 5, p: [2], o: 'Nic nie robi. Po prostu stoi.' },

  schodki: { n: 'Schodki nad Wisłą', t: 'M', r: 2, c: 8, s: 8, p: [2], o: 'Każdy Twój Typ ma +1, a w nocnej rundzie +2.', e: [{ co: 'aura', n: 1, klasa: 'T' }, { co: 'aura', n: 1, klasa: 'T', pora: 2 }] },
  patelnia:{ n: 'Patelnia', t: 'M', r: 1, c: 6, s: 4, p: [0], o: '+1 za każdego Typa na stole, także u rywala.', e: [{ co: 'licz', n: 1, klasa: 'T', kto: 'oba' }] },
  chmielna:{ n: 'Ulica Chmielna', t: 'M', r: 1, c: 7, s: 5, p: [1], o: 'Deptak pełen knajp: +2 za każdą Twoją Szamę.', e: [{ co: 'licz', n: 2, klasa: 'S' }] },
  zbawix:  { n: 'Plac Zbawiciela', t: 'M', r: 1, c: 6, s: 7, p: [1], o: 'Twoja Influencerka ma +3.', e: [{ co: 'aura', n: 3, karta: 'influ' }] },
  mordor:  { n: 'Mordor na Domaniewskiej', t: 'M', r: 1, c: 6, s: 7, p: [0], o: 'Twój Słoik ma +4. W nocnej rundzie Mordor stoi pusty i ma −3.', e: [{ co: 'aura', n: 4, karta: 'sloik' }, { co: 'stale', n: -3, pora: 2 }] },
  palma:   { n: 'Palma na rondzie', t: 'M', r: 1, c: 7, s: 8, p: [1], o: 'Nie można jej osłabić ani wyrzucić.', odporna: true },
  marsz:{ n: 'Rozkopana Marszałkowska', t: 'M', r: 0, c: 5, s: 2, p: [1], o: 'Korek: każda karta W ruchu rywala ma −2.', e: [{ co: 'aura', n: -2, kto: 'jego', klasa: 'R' }] },

  burrito:   { n: 'Raper Burrito Hemingway', t: 'T', r: 3, c: 9, s: 10, p: [1], o: 'Nawija o mieście: każde Twoje Miejsce ma +2. Obok Chmielnej dobierasz kartę.', e: [{ co: 'aura', n: 2, klasa: 'M' }, { co: 'dobierz', gdy: { jest: { karta: 'chmielna' } } }] },
  influ:   { n: 'Influencerka ze Zbawixa', t: 'T', r: 2, c: 8, s: 5, p: [1], o: '+1 za każdą inną odkrytą kartę na stole, najwyżej +6.', e: [{ co: 'licz', n: 1, max: 6, kto: 'oba' }] },
  dewel:   { n: 'Deweloper z Woli', t: 'T', r: 2, c: 8, s: 8, p: [0], o: 'Wyburza najsilniejszy Budynek rywala. Pałacu Kultury nie ruszy.', e: [{ co: 'wyrzuc', kto: 'jego', klasa: 'B', bez: 'palac', ile: 'najs' }] },
  cwaniak: { n: 'Cwaniak z Pragi', t: 'T', r: 2, c: 7, s: 9, p: [2], o: 'Podglądasz jedną zakrytą kartę rywala.', e: [{ co: 'podejrzyj' }] },
  prezydent:    { n: 'Prezydent Drzagowski', t: 'T', r: 2, c: 8, s: 8, p: [0], o: 'Przecina wstęgę: Twój najsilniejszy Budynek albo Miejsce dostaje +4.', e: [{ co: 'dodaj', n: 4, klasa: ['B', 'M'], ile: 'najs' }] },
  mietek:  { n: 'Żul Mietek', t: 'T', r: 1, c: 6, s: 2, p: [2], o: 'Zabiera 2 siły najsilniejszej karcie rywala. Obok drugiego Żula zabiera 3.', e: [{ co: 'zabierz', n: 2, kto: 'jego', ile: 'najs', lub: { n: 3, jest: { karta: 'zul' } } }] },
  kanar:   { n: 'Kanar', t: 'T', r: 1, c: 7, s: 5, p: [0], o: 'Wyrzuca najsłabszego Typa rywala. Bez biletu.', e: [{ co: 'wyrzuc', kto: 'jego', klasa: 'T', ile: 'najsl' }] },
  zul:     { n: 'Żul spod Pałacu', t: 'T', r: 0, c: 4, s: 2, p: [2], o: 'Prosi o złotówkę: najsilniejszy Typ rywala dostaje −2.', e: [{ co: 'dodaj', n: -2, kto: 'jego', klasa: 'T', ile: 'najs' }] },
  sloik:   { n: 'Słoik', t: 'T', r: 0, c: 6, s: 3, p: [0], o: 'Zostaje na stole także w następnej rundzie.', zostaje: true },
  babcia:  { n: 'Babcia z Bazaru Różyckiego', t: 'T', r: 0, c: 5, s: 6, p: [0], o: 'Nie można jej wyrzucić. Ma miejsce siedzące i już.', siedzi: true },
  kibic:   { n: 'Kibic Legionu', t: 'T', r: 0, c: 6, s: 5, p: [1], o: 'Śpiewa do końca: +3, jeśli przegrywasz rundę, gdy go zagrywasz.', e: [{ co: 'sam', n: 3, gdy: { przegrywa: true } }] },
  statysta:{ n: 'Statysta', t: 'T', r: 2, c: 7, s: 7, p: [1], o: 'Wchodzi w cudzą rolę: powtarza działanie Twojego ostatnio zagranego Typa.', e: [{ co: 'powtorz' }], zMisji: 'Statysta' },
  protest: { n: 'Protest o nic', t: 'T', r: 2, c: 7, s: 4, p: [0], o: 'Pochód rośnie: +1 za każdego Typa na stole. Karty W ruchu rywala stoją w korku i mają siłę 0.', e: [{ co: 'licz', n: 1, klasa: 'T', kto: 'oba' }, { co: 'korek', kto: 'jego', klasa: 'R' }], zMisji: 'Ostatnia małpka' },
  tinderowa: { n: 'Tinderówa', t: 'T', r: 2, c: 7, s: 6, p: [0], o: 'W prawo, w lewo: widzisz dwie losowe karty ze swojej talii. Jedną bierzesz na rękę, druga trafia do ręki rywala.', e: [{ co: 'para' }], zMisji: 'Randka w ciemno' },

  kukirin: { n: 'Kukirin', t: 'R', r: 3, c: 9, s: 8, p: [2], o: 'Zostaje na stole do końca gry, ale bateria siada: co rundę ma o 2 siły mniej.', zostaje: 'gra', spada: 2, zMisji: 'Brokuły na Zagrodzie' },
  sciana:  { n: 'Człowiek-Ściana', t: 'T', r: 3, c: 9, s: 5, p: [1], o: 'Zostaje na stole do końca gry i wspina się: co rundę ma o 2 siły więcej.', zostaje: 'gra', spada: -2, zMisji: 'Człowiek-Ściana' },
  oskar:   { n: 'Oskar na desce', t: 'R', r: 3, c: 9, s: 12, p: [2], o: 'Nie można go osłabić ani wyrzucić. +1 za każde Twoje Miejsce, bo wszędzie znajdzie spot.', odporna: true, e: [{ co: 'licz', n: 1, klasa: 'M' }] },
  m2:   { n: 'Druga linia metra', t: 'R', r: 1, c: 6, s: 2, p: [0], o: 'Dobierasz z talii Miejsce.', e: [{ co: 'dobierz', klasa: 'M' }] },
  tram:    { n: 'Tramwaj, który odjechał', t: 'R', r: 1, c: 5, s: 2, p: [0], o: 'Po rundzie wraca Ci na rękę. Zawsze będzie następny.', wraca: true },
  zolt:    { n: 'Kurier Zolt', t: 'R', r: 0, c: 5, s: 1, p: [1, 2], o: 'Przywozi jedzenie: dobierasz z talii Szamę. Obok Kuriera Wlowo ściga się i ma +3.', e: [{ co: 'dobierz', klasa: 'S' }, { co: 'licz', n: 3, max: 3, karta: 'wlowo' }] },
  wlowo:   { n: 'Kurier Wlowo', t: 'R', r: 0, c: 4, s: 2, p: [1, 2], o: 'Twoja ostatnio zagrana Szama dostaje +3, bo dojechała ciepła.', e: [{ co: 'dodaj', n: 3, klasa: 'S', ile: 'ost' }] },
  nocny:   { n: 'Nocny autobus', t: 'R', r: 0, c: 4, s: 3, p: [2], o: 'Odwozi ekipę: Twój najsłabszy Typ dostaje +3.', e: [{ co: 'dodaj', n: 3, klasa: 'T', ile: 'najsl' }] },
  hulaj:{ n: 'Hulajnoga na środku chodnika', t: 'R', r: 0, c: 4, s: 2, p: [1], o: 'Najsilniejszy Typ rywala potyka się i dostaje −3.', e: [{ co: 'dodaj', n: -3, kto: 'jego', klasa: 'T', ile: 'najs' }] },

  kebab:   { n: 'Kebab Lessi', t: 'S', r: 1, c: 4, s: 4, p: [2], o: 'W nocnej rundzie każdy Twój Typ ma +1.', e: [{ co: 'aura', n: 1, klasa: 'T', pora: 2 }] },
  panska:  { n: 'Pańska skórka', t: 'S', r: 1, c: 5, s: 3, p: [0], o: 'Przykleja się: najsilniejsza karta rywala z premią za porę dnia traci tę premię.', e: [{ co: 'sklej', kto: 'jego', zPora: true, ile: 'najs' }] },
  matcha:  { n: 'Matcha za 28 złotych', t: 'S', r: 0, c: 5, s: 3, p: [0], o: 'Obok Influencerki albo Placu Zbawiciela ma +4.', e: [{ co: 'licz', n: 4, max: 4, karta: ['influ', 'zbawix'] }] },
  zapiek:{ n: 'Zapiekanka z przejścia', t: 'S', r: 0, c: 4, s: 2, p: [2], o: 'Twój ostatnio zagrany Typ dostaje +2.', e: [{ co: 'dodaj', n: 2, klasa: 'T', ile: 'ost' }] },
  wuzetka: { n: 'Wuzetka', t: 'S', r: 0, c: 5, s: 2, p: [1], o: 'Twoja najsłabsza karta dostaje +3.', e: [{ co: 'dodaj', n: 3, ile: 'najsl' }] },
  paczek:  { n: 'Pączek z kolejki', t: 'S', r: 0, c: 4, s: 1, p: [0], o: '+1 za każdego Typa na stole, bo wszyscy stoją w kolejce.', e: [{ co: 'licz', n: 1, klasa: 'T', kto: 'oba' }] },
  hotdog:  { n: 'Hot dog z Ropuchy', t: 'S', r: 0, c: 5, s: 2, p: [0, 1, 2], o: 'Ropucha jest zawsze otwarta, więc premię za porę ma w każdej rundzie.' },

  syrenka: { n: 'Syrenka', t: 'Z', r: 3, c: 8, s: 12, p: [2], o: 'Przy remisie rundę wygrywasz Ty.', remis: true },
  bazyl:   { n: 'Bazyliszek', t: 'Z', r: 2, c: 8, s: 8, p: [2], o: 'Najsilniejszy Typ rywala kamienieje i zostaje mu 1 siły.', e: [{ co: 'ustaw', n: 1, kto: 'jego', klasa: 'T', ile: 'najs' }] },
  kaczka:  { n: 'Złota Kaczka', t: 'Z', r: 2, c: 8, s: 3, p: [1], o: 'Dobierasz kartę, ale tylko wtedy, gdy nie masz innego Stwora. Nie lubi się dzielić.', e: [{ co: 'dobierz', gdy: { brak: { klasa: 'Z' } } }] },
  sokol:   { n: 'Sokół z Pałacu', t: 'Z', r: 1, c: 5, s: 3, p: [0], o: 'Przegania gołębie rywala. Obok Pałacu Kultury ma +4, bo ma tam gniazdo.', e: [{ co: 'wyrzuc', kto: 'jego', karta: 'golab' }, { co: 'licz', n: 4, max: 4, karta: 'palac' }] },
  kot:     { n: 'Kot z piwnic Pałacu', t: 'Z', r: 1, c: 6, s: 5, p: [2], o: 'Chodzi swoimi drogami: Twoja zakryta karta z tej rundy ma +3.', e: [{ co: 'aura', n: 3, zakryta: true }] },
  golab:   { n: 'Gołąb z Patelni', t: 'Z', r: 0, c: 5, s: 2, p: [0], o: 'Drugi gołąb siada obok. Z Patelnią przylatuje jeszcze trzeci.', e: [{ co: 'dostaw', karta: 'golab' }, { co: 'dostaw', karta: 'golab', gdy: { jest: { karta: 'patelnia' } } }] },
  dzik:    { n: 'Dzik ze śmietnika', t: 'Z', r: 0, c: 5, s: 3, p: [2], o: 'Zjada najsłabszą Szamę rywala.', e: [{ co: 'wyrzuc', kto: 'jego', klasa: 'S', ile: 'najsl' }] },
};
// Talie startowe: 90–100 punktów, dowolna liczba kart. Bot dostaje inną niż gracz.
export const TALIE = {
  palac:   { n: 'Pod Pałacem', o: 'Budynki wzmacniają się nawzajem, a Pałac pilnuje swoich żuli.', k: ['palac', 'varso', 'zlota44', 'rotunda', 'blok', 'domy', 'zul', 'mietek', 'prezydent', 'cwaniak', 'dewel', 'kibic', 'babcia', 'sokol', 'kot'] },
  zbawix:  { n: 'Zbawix i spółka', o: 'Raper, modne miejsca i matcha. Rządzi o złotej godzinie.', k: ['burrito', 'influ', 'zbawix', 'chmielna', 'schodki', 'palma', 'tarasy', 'matcha', 'kebab', 'wuzetka', 'hotdog', 'panska', 'zolt', 'wlowo', 'zapiek', 'paczek'] },
  patelnia:{ n: 'Ekipa z Patelni', o: 'Tłum Typów: im więcej ich stoi, tym mocniejsze miejsca. Rządzi w dzień.', k: ['patelnia', 'schodki', 'rotunda', 'influ', 'prezydent', 'dewel', 'kanar', 'cwaniak', 'kibic', 'babcia', 'sloik', 'zul', 'nocny', 'paczek', 'golab'] },
  kolka:   { n: 'Miasto w ruchu', o: 'Oskar, komunikacja i stwory. Dobiera karty i osłabia rywala.', k: ['oskar', 'sokol', 'bazyl', 'm2', 'dworzec', 'patelnia', 'chmielna', 'palma', 'hulaj', 'nocny', 'zolt', 'wlowo', 'kebab', 'dzik', 'golab', 'hotdog'] },
  drobne:  { n: 'Za drobne', o: 'Prawie same tanie karty. Każda z nich jest słabsza, ale masz ich na ręce najwięcej.', k: ['zul', 'mietek', 'babcia', 'kibic', 'cwaniak', 'kebab', 'paczek', 'zapiek', 'matcha', 'panska', 'wlowo', 'zolt', 'nocny', 'chmielna', 'domy', 'kot', 'sokol', 'golab', 'dzik'] },
};
