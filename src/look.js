// Wygląd miasta: światło, niebo, barwy i nawierzchnie. Nowy jest domyślny, poprzedni zostaje pod adresem ?wyglad=stary (do porównań).
export const NEW_LOOK = typeof location === 'undefined' || new URLSearchParams(location.search).get('wyglad') !== 'stary';
