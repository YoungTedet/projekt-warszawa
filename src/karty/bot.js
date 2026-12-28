// Ruch rywala liczony w tle, żeby obraz gry nie przycinał, gdy bot rozgrywa partie na próbę (ruchRywala w zasady.js).
import { ruchRywala } from './zasady.js';
self.onmessage = ({ data: { nr, s, poziom } }) => self.postMessage({ nr, id: ruchRywala(s, poziom) });
