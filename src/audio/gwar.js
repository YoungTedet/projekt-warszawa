// Gwar z nagranych głosów: skąd i jak głośno. NIEPODŁĄCZONY: czeka na wybór wariantów przez Tadeusza.
// Pętle robi robocze/dzwiek/gwar/gwar.py; plik ma 0,4 s zapasu, więc loopStart = LEAD, loopEnd = LEAD + długość z gwar.json i szwu nie słychać mimo opóźnienia dekodera.
export const LEAD = 0.1;
// Najgłośniej jak wolno (rozmowy grają z siłą ok. 1), zasięg w metrach i ilu ludzi blisko daje połowę tej siły.
export const PLACES = { ulica: { top: 0.16, reach: 28, half: 9 }, lessi: { top: 0.24, reach: 12, half: 3 }, przejscie: { top: 0.22, reach: 32, half: 10 }, dworzec: { top: 0.28, reach: 45, half: 18 } };
// people: odległości do ludzi w metrach; talk: 0–1, ktoś mówi blisko (to samo co mixer.talk). Pusto = cisza, jedna osoba to jeszcze nie gwar.
export function murmur(place, people, talk = 0) {
  const P = PLACES[place]; if (!P) return 0; let n = 0; for (const d of people) if (d < P.reach) n += (1 - d / P.reach) ** 0.7;
  return n < 1.5 ? 0 : P.top * ((n - 1.5) / (n - 1.5 + P.half)) * (1 - 0.65 * Math.min(1, Math.max(0, talk || 0)));
}
