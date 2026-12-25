// Wątek syntezy: dostaje nazwę dźwięku, oddaje gotowe próbki. Przepisy to same obliczenia (recipes.js), więc nie potrzebują karty dźwiękowej.
import { makeHit, makeLoop } from './recipes.js';
onmessage = ({ data: q }) => { const x = q.i === null ? makeLoop(q.name, q.rate) : makeHit(q.name, q.rate); postMessage({ ...q, x }, [x.buffer]); };
