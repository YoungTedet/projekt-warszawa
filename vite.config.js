import { readdirSync } from 'node:fs';
import { defineConfig } from 'vite';
// Spis nagrań akordeonistów, które naprawdę są na dysku: gra nie pyta wtedy o brakujące i nie ma błędów 404 (src/people/grajkowie.js). Po dodaniu pliku uruchom serwer od nowa.
const muzyka = () => { try { return readdirSync(new URL('./public/snd/grajek', import.meta.url)); } catch { return []; } };
// Dodatki three.js wczytywane dopiero przez misje. Bez tej listy serwer przygotowuje je w trakcie gry i strona przeładowuje się w połowie wczytywania. Nowy import z `three/addons` dopisz tutaj.
const DODATKI = ['geometries/TextGeometry.js', 'loaders/FontLoader.js', 'loaders/GLTFLoader.js', 'loaders/KTX2Loader.js', 'loaders/SVGLoader.js', 'utils/BufferGeometryUtils.js'].map((p) => `three/addons/${p}`);
export default defineConfig({ optimizeDeps: { include: ['three', ...DODATKI] }, define: { __MUZYKA__: JSON.stringify(muzyka()) }, build: { target: 'esnext', chunkSizeWarningLimit: 900 } });
