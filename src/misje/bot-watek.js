// Ruch przeciwnika i ocena pozycji liczone w osobnym wątku, żeby nie zatrzymać klatki (zwykle kilkadziesiąt ms, w trybie pro do ok. 0,2 s).
import { mysli } from './szachy.js';

self.onmessage = ({ data }) => { self.postMessage({ nr: data.nr, ...mysli(data.fen, data.elo, Math.random, data.przed) }); };
