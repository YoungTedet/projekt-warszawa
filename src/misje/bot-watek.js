// Ruch przeciwnika i ocena pozycji liczone w osobnym wątku, żeby nie zatrzymać klatki (najwyżej kilkadziesiąt ms).
import { mysli } from './szachy.js';

self.onmessage = ({ data }) => { self.postMessage({ nr: data.nr, ...mysli(data.fen, data.elo) }); };
