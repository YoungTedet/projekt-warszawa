import { readdirSync } from 'node:fs';
import { defineConfig } from 'vite';
// Spis nagrań akordeonistów, które naprawdę są na dysku: gra nie pyta wtedy o brakujące i nie ma błędów 404 (src/people/grajkowie.js). Po dodaniu pliku uruchom serwer od nowa.
const muzyka = () => { try { return readdirSync(new URL('./public/snd/grajek', import.meta.url)); } catch { return []; } };
export default defineConfig({ define: { __MUZYKA__: JSON.stringify(muzyka()) }, build: { target: 'esnext', chunkSizeWarningLimit: 900 } });
