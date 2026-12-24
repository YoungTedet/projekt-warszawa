// Styl chodu: kto jak chodzi. Bez three.js; same ruchy są w clips.js, a tempo i wiek w roles.js.
// Styl wynika z ziarna, wieku, tempa, ubrania i tego, co osoba niesie, więc jest stały dla osoby.
import { hash } from './roles.js';

// Styl → ruch w clips.js. Rzeczy w rękach (telefon, kubek, walizka, wózek, smycz, siatki) mają własne ruchy, wybiera je crowd.js przed ubraniem.
export const STYLES = {
  zwykły: ['walkM', 'walkW'], energiczny: ['brisk', 'brisk'], spieszący: ['rush', 'rush'], spacerowy: ['stroll', 'stroll'], zmęczony: ['tired', 'tired'], luźny: ['loose', 'loose'], szeroki: ['wide', 'loose'],
  drobny: ['prim', 'prim'], obcasy: ['walkW', 'heels'], kieszeń: ['pocketOne', 'pocketOne'], plecak: ['straps', 'straps'], turysta: ['tourist', 'tourist'], starszy: ['old', 'old'], 'ręce z tyłu': ['oldBack', 'oldBack'], sztywny: ['stiff', 'stiff'],
};
const roll = (q, list) => { let sum = 0; for (const [, w] of list) sum += w; q *= sum; for (const [k, w] of list) { if ((q -= w) < 0) return k; } return list[0][0]; };

// `not` = styl osoby idącej obok; para nie dostaje dwóch takich samych.
export function styleOf(seed, { woman = false, age = 0.4, old = false, pace = 1.3, pack = false, bag = false, dressy = false, not = null }) {
  const young = age < 0.42, w = woman ? 1 : 0, L = old
    ? [['starszy', 3], ['ręce z tyłu', bag || pack ? 0 : w ? 0.8 : 2], ['sztywny', 1.6], ['spacerowy', age < 0.86 ? 1 : 0]]
    : pace > 1.55 ? [['spieszący', 3], ['energiczny', 2]]
    : [['zwykły', 2], ['energiczny', pace > 1.32 ? 2.2 : 0.2], ['spacerowy', pace < 1.28 ? 2 : 0.4], ['zmęczony', pace < 1.34 ? 1.2 : 0.2], ['luźny', young ? 2 : 0.5], ['szeroki', w ? 0 : 1.1], ['drobny', w ? 1.2 : 0.35], ['obcasy', w ? (dressy ? 3.5 : 0.7) : 0], ['kieszeń', bag ? 0 : 1.2], ['plecak', pack ? 3.5 : 0], ['turysta', pace < 1.4 && (pack || bag) ? 1.4 : 0]];
  return roll(hash(seed, 31), L.filter(([k]) => k !== not));
}
export const clipOf = (style, woman) => STYLES[style][woman ? 1 : 0];

// Drobne różnice w obrębie stylu. `bit` = o ile krok i wymach są krótsze (udział wersji `low`, stopy dalej się nie ślizgają), `slouch` = pochylenie głowy, `look` = jak często się rozgląda.
export function traits(seed, style) { return { bit: 0.24 * hash(seed, 32) ** 1.3, slouch: (hash(seed, 33) - 0.5) * 0.11 + (style === 'zmęczony' ? 0.05 : 0), look: style === 'turysta' ? 1 : style === 'spieszący' ? 0.15 : 0.3 + 0.4 * hash(seed, 34) }; }
