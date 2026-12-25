// Siedem scenek ulicznych: streamer, pieróg, kot na dwa domy, arbuz, urodziny, taniec, dwóch kolegów po upadku gracza. Same dane, bez three.js; dokładane na końcu SCENKI w scenki.js.
// Bez nagrania scenka się nie pojawia (`tylkoNagrane`); wyjątkiem jest podgląd ?scenka=<id>, w którym leci rozmowa zastępcza.
// NUMER ROZMOWY I LICZBA KWESTII SĄ TYLKO TUTAJ. Po zmianie numeru wystarczy poprawić ten wiersz; po zmianie tekstu także gesty niżej, bo są przypięte do kwestii. `gdzie` w rozmowy.json = id scenki.
// KOLEJNOŚĆ OSÓB W `osoby` JEST TAKA JAK W ROZMOWIE: według pierwszej kwestii w tekście (`kto` = imię z tekstu). W rozmowy.json musi być ta sama.
export const ROZMOWY = {
  streamer: { nr: '258', kwestii: 21 },
  pierog: { nr: '276', kwestii: 15 },
  kot: { nr: '287', kwestii: 15 },
  arbuz: { nr: '285', kwestii: 19 }, // milczące „…” taty nie jest nagrane, jest dłuższą pauzą
  urodziny: { nr: '281', kwestii: 13 },
  taniec: { nr: '228', kwestii: 18 },
  gra: { nr: '248', kwestii: 17 },
};
// Gesty: [od kwestii, do kwestii (bez niej), osoba, ruch, wzrok]; kwestie liczone od zera.
const rozmowa = (id, zastepcza) => ({ id, rozmowa: ROZMOWY[id].nr, kwestii: ROZMOWY[id].kwestii, zastepcza, tylkoNagrane: true, y: 0 });
const BEZ = ['tote', 'backpack', 'phones', 'sun', 'cap', 'cross', 'bag', 'phone'], ktos = (kto, model, q, p, patrz, ziarno, woman, age, reszta = {}) => ({ kto, model, q, p, patrz, ziarno, opt: { woman, age, fit: 'jeans', without: BEZ }, ...reszta });
const w = (x) => ({ akty: [[0, 'rozmowa']], ...x });

// Miejsca (x, z, ang) są wstępne: `node scripts/scenki-test.mjs --miejsca` podaje najbliższe wolne.
export const ULICZNE = [w({
  // Fabian idzie chodnikami w okolicy (x, z) i mówi do telefonu na kiju; trasę układa scenki-spacer.js. Przechodzień idzie tą samą drogą kilka metrów za nim, więc jest w scence od początku. W `staje` Fabian zatrzymuje się i pokazuje widzom Pałac, od `zagaduje` rozmawia z przechodniem, w `koniec` przechodzień wraca, skąd szedł, a Fabian rusza dalej.
  ...rozmowa('streamer', '30'), nazwa: 'Na żywo: Pozdrawiam Mławę', x: 330, z: 40, ang: 0, noc: true, trasa: { zasieg: 70, tempo: 1.05, postoj: [3, 8], co: [14, 30] }, spotkanie: { staje: 4, zagaduje: 5, koniec: 19 },
  osoby: [ktos('Fabian', 'm16', 0, 0, [1, 0], 0.348, false, 0.24, { opt: { woman: false, age: 0.24, fit: 'jeans', with: ['cap'], without: BEZ.filter((k) => k !== 'cap') } }), ktos('Przechodzień', 'm12', -6, 0, [0, 0], 0.571, false, 0.56)],
  rzeczy: [{ co: 'kij', osoba: 0 }], gesty: [[6, 7, 1, 'nShrug'], [12, 13, 1, 'gape'], [14, 15, 1, 'fist'], [16, 17, 1, 'nShrug']],
}), w({
  // Pieróg stoi przodem do kolegów i nie może opuścić rąk; po rozmowie zostaje w pracy, a oni idą.
  ...rozmowa('pierog', '61'), nazwa: 'Wielki pieróg i koledzy z liceum', x: 371, z: 6, ang: 1.23, noc: false, stoja: true, dlugosc: 55,
  osoby: [ktos('Pieróg', 'm09', 0, 0, [1.4, 0], 0.271, false, 0.23, { robi: 'pierog', cicho: ['pierogMacha', 'bok'], bok: 0.5 }), ktos('Adrian', 'm01', 1.5, -0.5, [0, 0], 0.615, false, 0.23, { zwloka: 1.2, wyjscie: [[3, -1.2], [11, -1]] }), ktos('Sławek', 'm08', 1.45, 0.55, [0, 0], 0.842, false, 0.24, { zwloka: 1.8, wyjscie: [[3, 0], [11, 0.2]] })],
  rzeczy: [{ co: 'pierog', osoba: 0 }],
  gesty: [[0, 1, 0, 'pierogMacha', 1], [1, 2, 1, 'nShrug', 0], [2, 3, 0, 'pierogRece', 1], [3, 4, 2, 'nLaugh1', 0], [3, 4, 0, 'pierogMacha', 2], [4, 5, 0, 'pierogRece', 2], [6, 7, 0, 'pierogRece', 1], [7, 8, 2, 'crossed', 0], [8, 9, 1, 'nLaugh4', 2], [10, 11, 0, 'pierogRece', 1], [10, 11, 2, 'laugh', 1], [12, 13, 0, 'pierogMacha', 2], [13, 14, 1, 'nShrug', 0], [14, 15, 0, 'pierog', 1], [14, 15, 2, 'laugh', 1]],
}), w({
  // Transporter stoi między nimi; na koniec on bierze kota i odchodzi. Dopóki rozmawiają, kot się rozgląda.
  ...rozmowa('kot', '68'), nazwa: 'Rozstanie i wspólny kot', x: 405.5, z: -151, ang: 0.46, noc: true, stoja: true, dlugosc: 60, celeQP: { kot: [-0.42, 0.36, 0.2] },
  osoby: [ktos('Alicja', 'k11', 0.75, 0, [0, 0], 0.557, true, 0.31, { zwloka: 3.4, wyjscie: [[2.2, -0.8], [10, -0.6]] }), ktos('Michał', 'm07', -0.75, 0, [0, 0], 0.193, false, 0.33, { zwloka: 1.8, zabiera: 'schylaPrawa', wyjscie: [[-2, 1], [-10, 1.2]] })],
  rzeczy: [{ co: 'transporter', osoba: 1, q: -0.42, p: 0.36 }],
  gesty: [[0, 1, 0, null, 'kot'], [1, 2, 1, null, 'kot'], [2, 4, 0, 'crossed', 1], [3, 4, 1, 'nShrug', 0], [4, 5, 0, 'phone', 'telefon'], [5, 6, 1, 'phone', 'telefon'], [6, 7, 0, null, 'kot'], [8, 9, 0, 'hip', 1], [9, 10, 1, null, 'kot'], [10, 11, 0, 'nShrug', 'bok'], [12, 13, 0, 'hip', 1], [13, 14, 1, null, 'kot'], [14, 15, 0, null, 'kot'], [14, 15, 1, null, 0]],
}), w({
  // Park Świętokrzyski: tata za składanym stołem kroi, Marysia i Szymon stoją naprzeciw. `cisza`: jego gesty trwają tylko, dopóki ktoś mówi, a w długich przerwach nóż pracuje dalej i plastrów przybywa. Na „Trzymaj” podaje Szymonowi środek.
  ...rozmowa('arbuz', '59'), nazwa: 'Tata kroi arbuza', x: 64, z: -238, ang: 0.3, noc: false, stoja: true, dlugosc: 75, celeQP: { arbuz: [0, 0, 0.85] },
  osoby: [ktos('Marysia', 'k08', 1.0, -0.52, [0, 0], 0.702, true, 0.24), ktos('Tata', 'm14', -0.62, 0, [0.6, 0], 0.418, false, 0.58, { robi: 'kroi', cicho: ['kroi', 'arbuz'], cisza: true }), ktos('Szymon', 'm20', 1.02, 0.5, [0, 0], 0.126, false, 0.25, { potem: [16, 'eat'] })],
  rzeczy: [{ co: 'arbuz', q: 0, p: 0, osoba: 1 }, { co: 'noz', osoba: 1 }, { co: 'kawalek', osoba: 1, dla: 2, od: 14, bierze: 15 }],
  gesty: [[0, 1, 0, 'nShrug', 1], [1, 2, 1, 'nozStoi', 2], [2, 3, 2, 'shame', 1], [3, 4, 2, null, 'arbuz'], [5, 6, 0, 'hip', 1], [7, 8, 2, null, 'arbuz'], [8, 9, 1, 'nozStoi', 2], [9, 10, 0, 'crossed', 1], [12, 13, 1, 'nozStoi', 2], [13, 14, 2, 'shame', 1], [14, 15, 1, 'ulotka', 2], [14, 16, 2, 'lapie', 1], [16, 17, 1, 'nozStoi', 2], [16, 19, 2, 'eat', 1], [17, 18, 0, 'hip', 1], [18, 19, 1, 'nozStoi', 0]],
}), w({
  // Hanka trzyma balony z cyframi. Od `luzna` piątka wyrywa się w górę, a od `leci` odlatuje; dwójka zostaje. `dzien: false`: tylko o złotej godzinie i w nocy, bo rozmowa jest o 21:30; podgląd ?scenka=urodziny działa zawsze.
  ...rozmowa('urodziny', '60'), nazwa: 'Jestem już stara: balony 2 i 5', x: 176, z: 84, ang: 0.6, noc: true, dzien: false, stoja: true, dlugosc: 55, celeQP: { niebo: [1.2, 0.4, 6] },
  osoby: [ktos('Hanka', 'k17', -0.75, 0, [0.4, 0], 0.334, true, 0.25, { robi: 'balony', zwloka: 0.6, wyjscie: [[-2, 1.2], [-10, 1.4]] }), ktos('Mela', 'k11', 0.55, -0.6, [-0.7, 0], 0.785, true, 0.25, { zwloka: 1.4, wyjscie: [[-1, -1.6], [-9, -0.6]] }), ktos('Kuba', 'm06', 0.6, 0.6, [-0.7, 0], 0.219, false, 0.26, { zwloka: 2.4, wyjscie: [[-0.6, 2], [-9, 2.4]] })],
  rzeczy: [{ co: 'balony', osoba: 0, cyfry: '25', luzna: 11, leci: 12 }],
  gesty: [[1, 2, 1, 'nLaugh1', 0], [2, 3, 0, 'kolano', null], [3, 4, 2, 'nShrug', 0], [4, 5, 0, 'balonySmiech', 1], [4, 5, 2, 'laugh', 1], [5, 6, 1, 'clap', 0], [7, 8, 2, 'phone', 'telefon'], [8, 9, 0, 'balonySmiech', 2], [9, 10, 1, 'hip', 0], [10, 11, 2, 'laugh', 0], [11, 12, 2, 'shout', 'niebo'], [11, 12, 1, null, 'niebo'], [12, 13, 0, 'balony', 'niebo'], [12, 13, 1, null, 'niebo'], [12, 13, 2, null, 'niebo']],
}), w({
  // Telefon stoi oparty o butelkę, cztery dziewczyny tańczą do niego w rzędzie, Gabi w drugą stronę. Pan z teczką czeka z boku kadru, na „Pan nam wszedł” staje między nimi a telefonem i po swojej kwestii idzie dalej w prawo. Potem butelka się przewraca, Hania podnosi telefon i wszystkie schodzą się do niej.
  // `miejsca`: [od kwestii, q, p, patrzy na q, p]; między nimi osoba przechodzi sama.
  ...rozmowa('taniec', '86'), nazwa: 'Taniec do telefonu: Jeszcze raz od refrenu', x: -101, z: 228, ang: -1.29, noc: true, stoja: true, rowno: true, dlugosc: 60, celeQP: { telefon2: [2.9, 0, 0.1] },
  osoby: [ktos('Hania', 'ks2', 0.25, -0.5, [3, -0.4], 0.476, true, 0.2, { robi: 'taniec', wzrost: 0.96, miejsca: [[11, 2.4, -0.1, 2.9, 0], [13, 2.4, -0.1, 1.2, 0]], zwloka: 1.4, wyjscie: [[1.4, -2.5], [1.4, -10]] }), ktos('Wika', 'k12', 0, -1.65, [3, -1.4], 0.143, true, 0.2, { robi: 'taniec', wzrost: 0.94, miejsca: [[13, 1.6, -0.75, 2.4, -0.1]], zwloka: 0.6, wyjscie: [[0.6, -2.5], [0.6, -10]] }), ktos('Gabi', 'kp1', 0, 1.85, [3, 1.5], 0.928, true, 0.2, { robi: 'taniecLustro', wzrost: 0.95, miejsca: [[14, 2.05, 0.95, 2.4, -0.1]], zwloka: 3, wyjscie: [[0.9, -1.5], [0.7, -10]] }), ktos('Nel', 'k01', 0.25, 0.65, [3, 0.5], 0.691, true, 0.21, { robi: 'taniec', wzrost: 0.93, miejsca: [[13, 1.45, 0.2, 2.4, -0.1]], zwloka: 2.2, wyjscie: [[0.2, -1.8], [0, -10]] }),
    ktos('Pan z teczką', 'm14', 1.6, -4.6, [1.6, 0], 0.274, false, 0.55, { robi: 'idle', cicho: ['idle', 'bok'], miejsca: [[3, 1.55, -0.1, 0, 0.1], [8, 1.7, 6.6, 1.7, 9]] })],
  rzeczy: [{ co: 'telefon', q: 2.9, p: 0, spada: 11, zabiera: 13 }, { co: 'teczka', osoba: 4 }],
  gesty: [[1, 2, 1, 'hip', 2], [2, 3, 2, 'nShrug', 1], [2, 5, 3, 'listen', 2], [2, 5, 0, 'listen', 2], [2, 5, 1, 'hip', 2], [3, 5, 2, 'nShrug', 1], [5, 8, 0, 'listen', 4], [5, 8, 1, 'crossed', 4], [5, 8, 2, 'listen', 4], [5, 8, 3, 'hip', 4], [9, 10, 3, 'hip', 0], [11, 12, 2, 'shame', 0], [11, 13, 1, 'hip', 'telefon2'], [11, 13, 3, 'listen', 'telefon2'], [11, 13, 0, 'schylaPrawa', 'telefon2'], [12, 14, 2, 'listen', 0], [13, 18, 0, 'phone', 'telefon'], [13, 15, 1, 'listen', 0], [13, 14, 3, 'listen', 0], [14, 16, 3, 'laugh', 0], [14, 17, 2, 'listen', 0], [15, 16, 1, 'laugh', 0], [16, 18, 1, 'listen', 2], [16, 18, 3, 'listen', 2], [17, 18, 2, 'nShrug', 'bok']],
}), w({
  // Stoją przy miejscówce i patrzą na jazdę, a na końcu Patryk patrzy prosto na gracza (`gracz`); rozmowa rusza dopiero po glebie gracza w pobliżu (`poGlebie` = promień w metrach).
  ...rozmowa('gra', '30'), nazwa: 'Dwóch kolegów: my chyba żyjemy w grze', x: 160.5, z: -66, ang: 1.24, noc: true, stoja: true, dlugosc: 45, poGlebie: 22,
  osoby: [ktos('Sebastian', 'm09', -0.5, 0, [0.3, 1.2], 0.382, false, 0.25), ktos('Patryk', 'ms4', 0.5, 0.05, [-0.3, 1.2], 0.827, false, 0.26, { cicho: ['phone', 'telefon'] })],
  gesty: [[0, 1, 0, null, 1], [1, 2, 1, 'nShrug', 0], [2, 3, 0, 'nLaugh4', 1], [4, 5, 0, null, 1], [5, 6, 1, null, 'bok'], [6, 7, 0, 'nShrug', 'bok'], [7, 8, 1, 'crossed', 'bok'], [8, 9, 0, 'nShrug', 1], [9, 10, 1, 'temple', 0], [10, 12, 0, 'hip', 1], [12, 13, 0, 'fist', 1], [13, 14, 1, 'temple', null], [14, 15, 0, null, 'gracz'], [15, 16, 1, null, 'bok'], [16, 17, 0, null, 1], [16, 17, 1, null, 'gracz']],
})];
