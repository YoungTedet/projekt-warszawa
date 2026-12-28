// Ruch rywala liczony w tle, żeby obraz gry nie przycinał, gdy bot rozgrywa partie na próbę (G.bot w zasady.js).
import { G } from './zasady.js';
self.onmessage = ({ data: { nr, s, prob } }) => self.postMessage({ nr, id: G.bot(s, 1, prob) });
