// Sieci w całym mieście: prawdziwa marka (wzorzec) → nazwa w grze. Ta sama nazwa i znak na szyldzie, w witrynie i na plakacie; znaki rysuje scripts/grafiki/parodie.py.
// [wzorzec z OSM, nazwa, tło szyldu, napis, pole atlasu ze znakiem ('' = zwykły napis), znak ICON]. Wpisy z `nowa: 1` nie zmieniają kolejności losowanych nazw.
export const SIECI = [
  [/caff[eè] nero/i, 'Caffè Zero', '#14202b', '#f4ead2', 'zn_zero', 2], [/gorąco polecam/i, 'Zimno Odradzam', '#dceef5', '#175a7a', 'zn_zimno', 0], [/rossmann/i, 'Rozmaz', '#f5f3f0', '#c1121f', 'zn_rozmaz', 0], [/^relay/i, 'Delay', '#17202e', '#ffb52e', 'zn_delay', 0], [/inmedio/i, 'Outmedio', '#d9261c', '#ffffff', 'zn_outmedio', 0],
  [/^costa/i, 'Cośtam', '#6d1a2a', '#fff3df', 'zn_costam', 2], [/starbucks/i, 'Starbąk', '#17382a', '#f6efe0', 'zn_starbak', 2], [/carrefour/i, 'Kalafour', '#f4f6f8', '#12408c', 'zn_kalafour', 0], [/mcdonald/i, 'MakDonica', '#b3121c', '#ffcf4a', 'zn_makdonica', 0], [/biedronka/i, 'Bożenka', '#f2c230', '#c1121f', 'zn_bozenka', 0],
  [/dbam o zdrowie|doz/i, 'Apteka Doza', '#1c6a62', '#f2fbf6', 'zn_doza', 3], [/alior/i, 'Aligator Bank', '#22452f', '#f0dc8a', 'zn_aligator', 0], [/poczta polska/i, 'Poczta Wolska', '#c4161c', '#ffe9a8', 'zn_poczta', 0], [/^lotto/i, 'Motto', '#ffd21f', '#1d3f8a', 'zn_motto', 0], [/millennium/i, 'Bank Minimum', '#a5174a', '#ffffff', 'zn_minimum', 0],
  [/subway/i, 'Upway', '#0f6b3a', '#ffd21f', 'zn_upway', 0], [/burger king/i, 'Burger Queen', '#7a2a10', '#ffe2b0', 'zn_queen', 0], [/pekao/i, 'Bank Kakao', '#5a2f1c', '#f6e3bf', 'zn_kakao', 0], [/pko/i, 'Bank OKO', '#1c2f5c', '#ffffff', 'zn_oko', 0], [/mbank/i, 'mBanan', '#f1f1ef', '#1c1c1c', 'zn_mbanan', 0],
  [/blikle/i, 'Pączki Blisko', '#e9dcc0', '#7a3b1f', 'zn_blisko', 0], [/kfc/i, 'KFK', '#b3121c', '#ffffff', 'zn_kfk', 0], [/pizza hut/i, 'Pizza But', '#1d1d1b', '#ffb52e', 'zn_but', 0], [/empik/i, 'Epik', '#111111', '#ffffff', 'zn_epik', 0],
  [/^t-mobile/i, 'T-Meble', '#d4006e', '#ffffff', 'zn_tmeble', 0, 1], [/^orange/i, 'grapefruit', '#0b0b0b', '#ff6b3d', 'zn_grapefruit', 0, 1], [/^h&m/i, 'Hmm…', '#efe8dc', '#c4152c', 'zn_hmm', 0, 1], [/^zara/i, 'ZARAZ', '#f3f3f1', '#111111', 'zn_zaraz', 0, 1],
].map(([re, name, bg, ink, znak, icon, nowa]) => ({ re, name, bg, ink, znak, icon, nowa }));
export const SIEC_ZNAK = Object.fromEntries(SIECI.map((s) => [s.name, s.znak]));
// Nazwy budynków z OSM, które są markami: zamieniane przy budowaniu danych (normalize.js).
export const INNA_NAZWA = { Lussi: 'Kebab Lessi' };
