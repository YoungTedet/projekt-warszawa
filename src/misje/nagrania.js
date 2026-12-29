// Nagrania misji z szachami z katalogu glosy/szachista (Tentacion X, Jonasz, Oskar). Spis powstaje przy budowaniu; kwestia bez pliku idzie na samych napisach. Co nagrać: node scripts/szachista-nagrania.mjs
export const URLS = import.meta.glob('/glosy/szachista/*.mp3', { eager: true, query: '?url', import: 'default' });
