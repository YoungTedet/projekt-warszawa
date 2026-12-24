// Adresy nagrań z katalogu glosy/. Spis powstaje przy budowaniu i starcie serwera; bez nagrań jest pusty.
export const URLS = import.meta.glob('/glosy/*.{mp3,m4a,ogg}', { eager: true, query: '?url', import: 'default' });
