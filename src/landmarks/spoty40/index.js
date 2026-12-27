// Czterdzieści spotów zatwierdzonych przez Tadeusza 27.12.2026. Numer w grze = 40 + numer z listy. Każda partia to osobny plik, żeby dało się nad nimi pracować równolegle.
import { PARTIA as a } from './a.js';
import { PARTIA as b } from './b.js';
import { PARTIA as c } from './c.js';
import { PARTIA as d } from './d.js';
import { PARTIA as e } from './e.js';
import { PARTIA as f } from './f.js';

export const SPOTY40 = [...a, ...b, ...c, ...d, ...e, ...f].sort((p, q) => p.nr - q.nr);
