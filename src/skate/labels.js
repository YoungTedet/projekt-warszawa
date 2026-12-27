// Nazwy klawiszy i przycisków dla używanego urządzenia, żeby podpowiedzi mówiły o tym, co gracz trzyma w ręku.
import { nameOf, B } from '../player/gamepad.js';
export function labels(device, scheme, kind = 'xbox') {
  if (device === 'pad') {
    const n = (i) => nameOf(kind, i);
    return { gest: true, pad: true, feet: 'Prawa gałka', feetAcc: 'prawą gałkę', feetGen: 'prawej gałki', body: 'lewa gałka', bodyAcc: 'lewą gałkę', left: 'lewą gałkę w lewo', right: 'lewą gałkę w prawo', soft: 'do połowy wychylenia', push: n(B.A), push2: n(B.X), brake: n(B.B), off: n(B.Y), gl: n(B.LT), gr: n(B.RT), over: 'Lewa gałka w górę', mark: `${n(B.LB)} i krzyżak w dół`, back: `${n(B.LB)} i krzyżak w górę`, menu: n(B.MENU), revert: 'lewa gałka w dół i na bok' };
  }
  if (scheme === 'proste') return { gest: false, push: 'W', brake: 'S', left: 'A', right: 'D', body: 'A D', off: 'B', mark: 'T', back: 'R', menu: 'Enter', revert: 'C', over: 'W' };
  return { gest: true, feet: 'Mysz albo strzałki', feetAcc: 'mysz lub strzałkę', feetGen: 'myszy lub strzałek', body: 'A D', bodyAcc: 'A lub D', left: 'A', right: 'D', soft: 'krótki ruch myszą albo Shift i strzałka', push: 'Spacja', push2: 'X', brake: 'S', off: 'B', gl: 'Q', gr: 'E', over: 'W', mark: 'T', back: 'R', menu: 'Enter', revert: 'C albo S z A lub D' };
}
// Wiersze tabel na ekranie sterowania (i w README).
export const TABLE = {
  gesty: [['feet', 'stopy i deska: triki, manuale, w ślizgu na nos, na ogon albo w bok'], ['body', 'skręt i balans, w locie obrót'], ['push', 'odepchnięcie; przytrzymane: sprint'], ['push2', 'odepchnięcie drugą nogą'], ['brake', 'hamowanie; ze skrętem powerslide'], ['revert', 'revert tuż po lądowaniu'], ['gl', 'chwyt lewą ręką, na ziemi pompowanie rampy'], ['gr', 'chwyt prawą ręką, oba naraz: double grab'], ['over', 'pompowanie, a na krawędzi rampy przelot na podest'], ['mark', 'postaw znacznik startu'], ['back', 'wróć do znacznika'], ['off', 'zejdź z deski lub wejdź'], ['menu', 'menu: miejsca, wyzwania, ustawienia']],
  proste: [['W', 'odpychanie, ze Shiftem sprint'], ['S', 'hamowanie, z A lub D powerslide'], ['A D', 'skręt, w locie obrót'], ['Spacja', 'przytrzymaj i puść: ollie'], ['J K L U O', 'kickflip, heelflip, shove-it, varial kickflip, 360 flip; drugi raz: złap deskę'], ['G', 'chwyt w locie'], ['W / S', 'w ślizgu lub w locie nad krawędzią: na nos albo na ogon'], ['E lub I', 'w ślizgu obraca deskę wzdłuż lub w poprzek; sam ślizg klawisza nie potrzebuje'], ['Q', 'manual, balans W i S'], ['C', 'revert tuż po lądowaniu'], ['T / R', 'postaw znacznik / wróć do niego'], ['B', 'zejdź z deski'], ['mysz', 'rozglądanie się'], ['Enter', 'menu']],
  pieszo: [['Lewa gałka', 'chodzenie'], ['Prawa gałka', 'rozglądanie się'], [B.A, 'bieg (przytrzymaj)'], [B.X, 'skok'], [B.Y, 'wejdź na deskę'], [B.LT, 'w locie w dół'], [B.RT, 'w locie w górę'], ['Krzyżak w lewo', 'telefon: mapy, radio i aparat, także na desce'], [B.MENU, 'menu: mapa, pora dnia, lot, dźwięk']],
};
