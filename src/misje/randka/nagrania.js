// Nagrania randki z katalogu glosy/randka (Gracjan, Łucja, kelner, Oskar i Magda). Spis powstaje przy budowaniu; bez plików misja idzie na samych napisach.
export const URLS = import.meta.glob('/glosy/randka/*.mp3', { eager: true, query: '?url', import: 'default' });
