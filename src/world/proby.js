// Próbne zmiany obrazu, domyślnie wyłączone. Włącza je adres, np. ?proby=tynk,asfalt,szyby,liscie,tkaniny,witryny,mokre,jezdnia,cien.
// „wszystko” to komplet bez „mokre” (opcja) oraz bez „jezdnia” i „cien”, które zmieniają jasność dnia i trzeba je oceniać osobno.
const chosen = new Set(typeof location === 'undefined' ? [] : (new URLSearchParams(location.search).get('proby') ?? '').split(',').filter(Boolean));
export const proba = (name) => chosen.has(name) || (chosen.has('wszystko') && !['mokre', 'jezdnia', 'cien'].includes(name));
