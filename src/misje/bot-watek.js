// Ruch przeciwnika liczony w osobnym wątku, żeby nie zatrzymać klatki (najwyżej kilkadziesiąt ms).
import { ruchBota } from './szachy.js';

self.onmessage = ({ data }) => { self.postMessage({ nr: data.nr, ruch: ruchBota(data.fen) }); };
