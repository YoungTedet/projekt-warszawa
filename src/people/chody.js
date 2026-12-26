// Styl chodu: kto jak chodzi. Bez three.js; same ruchy są w clips.js, a tempo i wiek w roles.js.
// Styl wynika z ziarna, wieku, tempa, ubrania i tego, co osoba niesie, więc jest stały dla osoby.
import { hash } from './roles.js';
import { jest, SPIS } from './nagrania.js';

// Styl → ruch w clips.js. Rzeczy w rękach (telefon, kubek, walizka, wózek, smycz, siatki) mają własne ruchy, wybiera je crowd.js przed ubraniem.
export const STYLES = {
  zwykły: ['walkM', 'walkW'], energiczny: ['brisk', 'brisk'], spieszący: ['rush', 'rush'], spacerowy: ['stroll', 'stroll'], zmęczony: ['tired', 'tired'], luźny: ['loose', 'loose'], szeroki: ['wide', 'loose'],
  // Nagrane chody (CMU): [mężczyzna, kobieta, ruch zastępczy do czasu wczytania nagrań].
  nagrany: ['nWalk', 'k07', 'walkM'], nagrany2: ['nNorm', 'nWalk13', 'walkM'], nagrany3: ['nCasQ', 'nBrisk', 'brisk'], nagranySpacer: ['nSlow', 'nSlow', 'stroll'], nagranySpacer2: ['nSlow2', 'nSlow2', 'stroll'],
  pewny: ['nAttitude', 'nAttitude', 'loose'], luzak: ['nCool2', 'nCool2', 'loose'], przygnębiony: ['nLazy', 'nSad2', 'tired'], pośpiech: ['nFast', 'nFast', 'rush'], nerwowy: ['nQuick2', 'nQuick2', 'rush'], utykający: ['nHurt', 'nHurt', 'old'], radosny: ['n132b', 'n132b', 'brisk'],
  kieszenie: ['sPocket', 'sPocket', 'stroll'], zaPlecami: ['sBack', 'sBack', 'stroll'], założone: ['sFold', 'sFold', 'stroll'], staruszek: ['sOld', 'sOld', 'old'], ciężki: ['sHeavy', 'sHeavy', 'loose'], dumny: ['sProud', 'sProud', 'loose'], pędzący: ['sRushed', 'sRushed', 'rush'],
  zLaską: ['pCane', 'pCane', 'old'], zamaszysty: ['nLavish', 'nLavish', 'loose'], kobiecy: ['n137b', 'n137b', 'stroll'], nastolatek: ['n137a', 'n137a', 'loose'], luzak2: ['nCool', 'nCool', 'loose'], ostrożny: ['nCare', 'nCare', 'stroll'], bujany: ['nShoulders', 'nShoulders', 'wide'],
  nagrany4: ['nBrisk', 'nWalk', 'walkM'], nagrany5: ['k39', 'nCasQ', 'walkM'], nagrany6: ['sProud', 'sProud', 'walkM'],
  // Zwykli ludzie z CMU w naturalnym tempie, po kilka różnych kroków w pętli (docs/ruch-zrodla.md).
  k07: ['k07', 'k07', 'walkM'], k16: ['k16', 'k16', 'walkM'], k16b: ['k16b', 'k16b', 'walkM'], k35: ['k35', 'k35', 'walkM'], k38: ['k38', 'k38', 'walkM'], k38b: ['k38b', 'k38b', 'walkM'], k39: ['k39', 'k39', 'brisk'], k39b: ['k39b', 'k39b', 'brisk'], k43: ['k43', 'k43', 'brisk'], k02: ['k02', 'k02', 'brisk'], k82: ['k82', 'k82', 'brisk'],
  k35b: ['k35b', 'k35b', 'stroll'], k10: ['k10', 'k10', 'stroll'], k16c: ['k16c', 'k16c', 'stroll'], k55: ['k55', 'k55', 'stroll'], k06: ['k06', 'k06', 'stroll'], k39c: ['k39c', 'k39c', 'rush'], k08: ['k08', 'k08', 'rush'], k16d: ['k16d', 'k16d', 'rush'],
  przybity: ['zIdzie11', 'zIdzie11', 'tired'], szybki: ['zIdzie15', 'zIdzie15', 'rush'],
  // Kolejne osoby z CMU (paczka-spis.js): przeważnie wolniejsi, bo tych brakowało.
  r05: ['rIdzie05', 'rIdzie05', 'walkM'], r07: ['rIdzie07', 'rIdzie07', 'walkM'], r08: ['rIdzie08', 'rIdzie08', 'walkM'], r12: ['rIdzie12', 'rIdzie12', 'walkM'], r26: ['rIdzie26', 'rIdzie26', 'walkM'], r29: ['rIdzie29', 'rIdzie29', 'walkM'], r32: ['rIdzie32', 'rIdzie32', 'walkM'], r37: ['rIdzie37', 'rIdzie37', 'walkM'], r45: ['rIdzie45', 'rIdzie45', 'walkM'], r49: ['rIdzie49', 'rIdzie49', 'walkM'], r91: ['rIdzie91', 'rIdzie91', 'walkM'], r105: ['rIdzie105', 'rIdzie105', 'walkM'], r136: ['rIdzie136', 'rIdzie136', 'walkM'],
  smutny: ['rIdzie91s', 'rIdzie91s', 'tired'], kołyszący: ['rIdzie91d', 'rIdzie91d', 'stroll'], nieśmiały: ['rIdzie105n', 'rIdzie105n', 'stroll'], kuleje: ['rIdzie105k', 'rIdzie105k', 'old'],
  drobny: ['prim', 'prim'], obcasy: ['walkW', 'heels'], kieszeń: ['pocketOne', 'pocketOne'], plecak: ['straps', 'straps'], turysta: ['tourist', 'tourist'], starszy: ['old', 'old'], 'ręce z tyłu': ['oldBack', 'oldBack'], sztywny: ['stiff', 'stiff'],
};
const ZWYKLE = ['k07', 'k16', 'k16b', 'k35', 'k38', 'k38b', 'k39', 'k39b', 'k43', 'k02', 'k82', 'k35b', 'k10', 'k16c', 'k55', 'k06', 'r05', 'r07', 'r08', 'r12', 'r26', 'r29', 'r32', 'r37', 'r45', 'r49', 'r91', 'r105', 'r136'];
const RZADKIE = { k82: 0.45, k38b: 0.4, k06: 0.35, k10: 0.6 }; // ręce prawie nie pracują (k38b, k06, k10) albo krok jest zbyt wesoły na co drugą osobę
const ZAJMUJE = ['zaPlecami', 'założone', 'zLaską', 'kieszenie', 'utykający', 'zamaszysty', 'przygnębiony']; // chody, w których ręce są już zajęte albo grają główną rolę
const roll = (q, list) => { let sum = 0; for (const [, w] of list) sum += w; q *= sum; for (const [k, w] of list) { if ((q -= w) < 0) return k; } return list[0][0]; };

// `not` = styl osoby idącej obok; para nie dostaje dwóch takich samych.
export function styleOf(seed, { woman = false, age = 0.4, old = false, pace = 1.3, pack = false, bag = false, dressy = false, not = null, nagrane = false }) {
  const young = age < 0.42, w = woman ? 1 : 0, free = !pack && !bag, L = old
    ? [['starszy', 0.5], ['ręce z tyłu', bag || pack ? 0 : w ? 0.2 : 0.5], ['sztywny', 0.3], ['staruszek', 4], ['nagranySpacer', 1.2], ['ostrożny', 1], ['k06', 0.8], ['k16c', 0.6], ['utykający', free && pace < 0.95 ? 0.3 : 0], ['r29', 0.8], ['r49', 0.8], ['r32', 0.8], ['zaPlecami', free ? (w ? 0.5 : 1.8) : 0], ['nagranySpacer2', 1], ['spacerowy', age < 0.86 ? 0.2 : 0], ['zLaską', free && pace < 1.1 ? 0.8 + 2.2 * Math.max(0, age - 0.72) / 0.28 : 0]]
    : pace > 1.55 ? [['spieszący', 0.2], ['energiczny', 0.2], ['k39c', 2], ['k08', 2], ['k16d', 2], ['k39b', 1], ['pośpiech', 2], ['nerwowy', free ? 1.5 : 0], ['pędzący', 1.2], ['szybki', 2.4], ['nagrany3', 1]]
    : [['nagrany', 2.4], ['nagrany2', 2.2], ['nagrany3', pace > 1.3 ? 2 : 0.4], ['nagranySpacer', pace < 1.28 ? 1.8 : 0.3], ['nagranySpacer2', pace < 1.28 ? 1.8 : 0], ['pewny', free ? 1 : 0.2], ['luzak', young && free ? 1.2 : 0], ['przygnębiony', pace < 1.3 && free ? 0.6 : 0], ['przybity', pace < 1.25 ? 0.7 : 0], ['smutny', pace < 0.9 ? 0.6 : 0], ['kołyszący', w && pace < 1 ? 1 : 0], ['nieśmiały', pace < 1.1 ? 0.8 : 0], ['kuleje', free && !young && hash(seed, 77) < 0.12 ? 1.5 : 0], ['radosny', young && free && pace > 1.3 ? 0.5 : 0], ['kieszenie', bag || pace > 1.45 ? 0 : w ? 0.7 : 1.3], ['zaPlecami', free && !young && pace < 1.3 ? 1 : 0], ['założone', free && pace < 1.25 ? 0.6 : 0], ['ciężki', free && !w && !young ? 0.7 : 0], ['dumny', free ? 0.8 : 0.2], ['zamaszysty', young && free ? 0.4 : 0], ['kobiecy', w && pace < 1.35 ? 1.2 : 0], ['nastolatek', age < 0.32 && free ? 0.9 : 0], ['luzak2', young && free && !w ? 0.7 : 0], ['ostrożny', pace < 1.15 ? 0.5 : 0], ['bujany', free && !w ? 0.5 : 0], ['nagrany4', 1.6], ['nagrany5', 1.6], ['nagrany6', 0.8], ...ZWYKLE.map((k) => [k, 1.6 * (RZADKIE[k] ?? 1)]), ['zwykły', 0.1], ['energiczny', 0.1], ['spacerowy', 0.1], ['luźny', young ? 0.15 : 0], ['szeroki', w ? 0 : 0.15], ['drobny', w ? 0.2 : 0], ['obcasy', w ? (dressy ? 0.9 : 0.2) : 0], ['kieszeń', bag ? 0 : 0.8], ['plecak', pack ? 3 : 0], ['turysta', pace < 1.4 && (pack || bag) ? 0.8 : 0]];
  // Styl bez swojego nagrania w grze odpada. Nagranie dużo wolniejsze albo szybsze od tempa osoby wypada rzadko, bo przyspieszone wygląda jak nakręcana zabawka.
  const pasuje = (k) => { const c = STYLES[k][2] && SPIS.get(STYLES[k][w]); if (!c) return 1; const r = pace / (c.stride / c.dur), z = r > 1 ? Math.max(0, r - 1.12) : Math.max(0, 0.85 - r); return Math.exp(-((z / 0.14) ** 2)); };
  return roll(hash(seed, 31), L.filter(([k, q]) => q > 0 && k !== not && (STYLES[k][2] ? SPIS.has(STYLES[k][w]) && !(nagrane && ZAJMUJE.includes(k)) : !nagrane)).map(([k, q]) => [k, q * pasuje(k)]));
}
export const wantOf = (style, woman) => { const S = STYLES[style]; return S[2] ? S[woman ? 1 : 0] : null; }; // docelowy nagrany ruch stylu
export const clipOf = (style, woman) => { const S = STYLES[style], c = S[woman ? 1 : 0]; return S[2] && !jest(c) ? S[2] : c; };

// Drobne różnice w obrębie stylu. `bit` = o ile krok i wymach są krótsze (udział wersji `low`, stopy dalej się nie ślizgają), `slouch` = pochylenie głowy, `look` = jak często się rozgląda.
export function traits(seed, style) { return { bit: 0.24 * hash(seed, 32) ** 1.3, slouch: (hash(seed, 33) - 0.5) * 0.11 + (style === 'zmęczony' ? 0.05 : 0), look: style === 'turysta' ? 1 : style === 'spieszący' ? 0.15 : 0.3 + 0.4 * hash(seed, 34) }; }
