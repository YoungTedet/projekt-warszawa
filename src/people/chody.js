// Styl chodu: kto jak chodzi. Bez three.js; same ruchy są w clips.js, a tempo i wiek w roles.js.
// Styl wynika z ziarna, wieku, tempa, ubrania i tego, co osoba niesie, więc jest stały dla osoby.
import { hash } from './roles.js';
import { jest, SPIS } from './nagrania.js';

// Styl → ruch w clips.js. Rzeczy w rękach (telefon, kubek, walizka, wózek, smycz, siatki) mają własne ruchy, wybiera je crowd.js przed ubraniem.
export const STYLES = {
  zwykły: ['walkM', 'walkW'], energiczny: ['brisk', 'brisk'], spieszący: ['rush', 'rush'], spacerowy: ['stroll', 'stroll'], zmęczony: ['tired', 'tired'], luźny: ['loose', 'loose'], szeroki: ['wide', 'loose'],
  // Nagrane chody (CMU): [mężczyzna, kobieta, ruch zastępczy do czasu wczytania nagrań].
  nagrany: ['nWalk', 'nPairB', 'walkM'], nagrany2: ['nNorm', 'nWalk13', 'walkM'], nagrany3: ['nCasQ', 'nBrisk', 'brisk'], nagranySpacer: ['nSlow', 'nSlow', 'stroll'], nagranySpacer2: ['nSlow2', 'nSlow2', 'stroll'],
  pewny: ['nAttitude', 'nAttitude', 'loose'], luzak: ['nCool2', 'nCool2', 'loose'], przygnębiony: ['nLazy', 'nSad2', 'tired'], pośpiech: ['nFast', 'nFast', 'rush'], nerwowy: ['nQuick2', 'nQuick2', 'rush'], utykający: ['nHurt', 'nHurt', 'old'], radosny: ['n132b', 'n132b', 'brisk'],
  kieszenie: ['sPocket', 'sPocket', 'stroll'], zaPlecami: ['sBack', 'sBack', 'stroll'], założone: ['sFold', 'sFold', 'stroll'], staruszek: ['sOld', 'sOld', 'old'], ciężki: ['sHeavy', 'sHeavy', 'loose'], dumny: ['sProud', 'sProud', 'loose'], pędzący: ['sRushed', 'sRushed', 'rush'],
  zLaską: ['pCane', 'pCane', 'old'], zamaszysty: ['nLavish', 'nLavish', 'loose'], kobiecy: ['n137b', 'n137b', 'stroll'], nastolatek: ['n137a', 'n137a', 'loose'], luzak2: ['nCool', 'nCool', 'loose'], ostrożny: ['nCare', 'nCare', 'stroll'], bujany: ['nShoulders', 'nShoulders', 'wide'],
  drobny: ['prim', 'prim'], obcasy: ['walkW', 'heels'], kieszeń: ['pocketOne', 'pocketOne'], plecak: ['straps', 'straps'], turysta: ['tourist', 'tourist'], starszy: ['old', 'old'], 'ręce z tyłu': ['oldBack', 'oldBack'], sztywny: ['stiff', 'stiff'],
};
const roll = (q, list) => { let sum = 0; for (const [, w] of list) sum += w; q *= sum; for (const [k, w] of list) { if ((q -= w) < 0) return k; } return list[0][0]; };

// `not` = styl osoby idącej obok; para nie dostaje dwóch takich samych.
export function styleOf(seed, { woman = false, age = 0.4, old = false, pace = 1.3, pack = false, bag = false, dressy = false, not = null }) {
  const young = age < 0.42, w = woman ? 1 : 0, free = !pack && !bag, L = old
    ? [['starszy', 3], ['ręce z tyłu', bag || pack ? 0 : w ? 0.8 : 2], ['sztywny', 1.6], ['staruszek', 2.5], ['utykający', free && pace < 0.95 ? 0.3 : 0], ['zaPlecami', free ? (w ? 0.5 : 1.8) : 0], ['nagranySpacer2', 1], ['spacerowy', age < 0.86 ? 1 : 0], ['zLaską', free && pace < 1.1 ? 0.8 + 2.2 * Math.max(0, age - 0.72) / 0.28 : 0]]
    : pace > 1.55 ? [['spieszący', 1.5], ['energiczny', 1], ['pośpiech', 2], ['nerwowy', free ? 1.5 : 0], ['pędzący', 1.2], ['nagrany3', 1]]
    : [['nagrany', 2.4], ['nagrany2', 2.2], ['nagrany3', pace > 1.3 ? 2 : 0.4], ['nagranySpacer', pace < 1.28 ? 1.8 : 0.3], ['nagranySpacer2', pace < 1.28 ? 1.8 : 0], ['pewny', free ? 1 : 0.2], ['luzak', young && free ? 1.2 : 0], ['przygnębiony', pace < 1.3 && free ? 0.6 : 0], ['radosny', young && free && pace > 1.3 ? 0.5 : 0], ['kieszenie', bag || pace > 1.45 ? 0 : w ? 0.7 : 1.3], ['zaPlecami', free && !young && pace < 1.3 ? 1 : 0], ['założone', free && pace < 1.25 ? 0.6 : 0], ['ciężki', free && !w && !young ? 0.7 : 0], ['dumny', free ? 0.8 : 0.2], ['zamaszysty', young && free ? 0.4 : 0], ['kobiecy', w && pace < 1.35 ? 1.2 : 0], ['nastolatek', age < 0.32 && free ? 0.9 : 0], ['luzak2', young && free && !w ? 0.7 : 0], ['ostrożny', pace < 1.15 ? 0.5 : 0], ['bujany', free && !w ? 0.5 : 0], ['zwykły', 1.2], ['energiczny', pace > 1.32 ? 2.2 : 0.2], ['spacerowy', pace < 1.28 ? 2 : 0.4], ['zmęczony', pace < 1.34 ? 1.2 : 0.2], ['luźny', young ? 2 : 0.5], ['szeroki', w ? 0 : 1.1], ['drobny', w ? 1.2 : 0.35], ['obcasy', w ? (dressy ? 3.5 : 0.7) : 0], ['kieszeń', bag ? 0 : 1.2], ['plecak', pack ? 3.5 : 0], ['turysta', pace < 1.4 && (pack || bag) ? 1.4 : 0]];
  return roll(hash(seed, 31), L.filter(([k]) => k !== not && (!STYLES[k][2] || SPIS.has(STYLES[k][w]))) /* styl bez swojego nagrania w grze odpada */);
}
export const wantOf = (style, woman) => { const S = STYLES[style]; return S[2] ? S[woman ? 1 : 0] : null; }; // docelowy nagrany ruch stylu
export const clipOf = (style, woman) => { const S = STYLES[style], c = S[woman ? 1 : 0]; return S[2] && !jest(c) ? S[2] : c; };

// Drobne różnice w obrębie stylu. `bit` = o ile krok i wymach są krótsze (udział wersji `low`, stopy dalej się nie ślizgają), `slouch` = pochylenie głowy, `look` = jak często się rozgląda.
export function traits(seed, style) { return { bit: 0.24 * hash(seed, 32) ** 1.3, slouch: (hash(seed, 33) - 0.5) * 0.11 + (style === 'zmęczony' ? 0.05 : 0), look: style === 'turysta' ? 1 : style === 'spieszący' ? 0.15 : 0.3 + 0.4 * hash(seed, 34) }; }
