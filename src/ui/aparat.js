// Aparat w telefonie: celownik na całym ekranie, przybliżenie i galeria. Zdjęcia zostają w przeglądarce (IndexedDB), na dysk trafiają dopiero po „Zapisz na dysku”.
import { B, nameOf } from '../player/gamepad.js';
const BAZA = 'warszawa3d.zdjecia', ILE = 36, BOK = 1920, ZOOM = [0.6, 1, 1.5, 2, 3, 5];
const baza = () => new Promise((ok, zle) => { const r = indexedDB.open(BAZA, 1); r.onupgradeneeded = () => r.result.createObjectStore('zdjecia', { keyPath: 'id' }); r.onsuccess = () => ok(r.result); r.onerror = () => zle(r.error); });
const wBazie = async (tryb, fn) => { const b = await baza(); try { return await new Promise((ok, zle) => { const r = fn(b.transaction('zdjecia', tryb).objectStore('zdjecia')); r.onsuccess = () => ok(r.result); r.onerror = () => zle(r.error); }); } finally { b.close(); } };
const DATA = new Intl.DateTimeFormat('pl-PL', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' });

export class Aparat {
  constructor(root, { miejsce = () => 'Warszawa', dzwiek = () => {}, rodzaj = () => null }) {
    Object.assign(this, { root, miejsce, dzwiek, rodzaj }); this.on = false; this.z = 1; this.k = 1; this.zdjecia = []; this.zrob = false;
    const el = (this.el = document.createElement('div')); el.className = 'celownik'; el.hidden = true; el.innerHTML = `<div class="siatka"></div><i class="ostrosc"></i><div class="zoomy">${ZOOM.map((v, i) => `<b data-z="${i}"></b>`).join('')}</div><div class="pasek"><span class="tryb">ZDJĘCIE</span><button class="spust" aria-label="Zrób zdjęcie"></button><img class="ostatnie" alt="" hidden></div><p></p><div class="blysk"></div>`; root.append(el);
    el.addEventListener('click', (e) => { if (document.pointerLockElement) return; const z = e.target.closest('[data-z]'); document.activeElement?.blur?.(); if (z) { this.z = Number(z.dataset.z); this.napis(); } else if (e.target.closest('.spust')) this.zdjecie(); });
    addEventListener('mousedown', (e) => { if (this.on && document.pointerLockElement && e.button === 0) this.zdjecie(); });
    addEventListener('wheel', (e) => { if (this.on) this.zoom(-Math.sign(e.deltaY)); }, { passive: true });
    wBazie('readonly', (s) => s.getAll()).then((l) => { this.zdjecia = [...this.zdjecia, ...l.reverse().map((q) => ({ ...q, url: URL.createObjectURL(q.blob) }))]; }).catch(() => { /* bez bazy zdjęcia żyją do zamknięcia karty */ });
  }
  otworz() { this.on = true; this.z = 1; this.k = 1; this.el.hidden = false; this.root.classList.add('fotografuje'); this.napis(); this.ozyw('.ostrosc'); }
  zamknij() { this.on = false; this.el.hidden = true; this.root.classList.remove('fotografuje'); }
  zoom(d) { this.z = Math.min(ZOOM.length - 1, Math.max(0, this.z + d)); this.napis(); this.ozyw('.ostrosc'); }
  // Puszcza animację CSS od początku.
  ozyw(co) { const e = this.el.querySelector(co); e.classList.remove('on'); void e.offsetWidth; e.classList.add('on'); }
  napis() { const r = this.rodzaj(); this.el.querySelectorAll('.zoomy b').forEach((b, i) => { const v = String(ZOOM[i]).replace('.', ','); b.textContent = i === this.z ? `${v}×` : v; b.classList.toggle('on', i === this.z); }); this.el.querySelector('p').textContent = r ? `${nameOf(r, B.A)}: zdjęcie, krzyżak w górę i w dół: zbliżenie, w lewo: zdjęcia, ${nameOf(r, B.B)}: wróć` : 'Enter lub klik: zdjęcie, strzałki w górę i w dół: zbliżenie, w lewo: zdjęcia, Esc: wróć'; const o = this.el.querySelector('.ostatnie'), z = this.zdjecia[0]; o.hidden = !z; if (z) o.src = z.url; }
  // Pole widzenia na czas celowania; zwraca true, gdy zmieniło kamerę.
  kadr(dt, camera, fov) { if (!this.on) return false; this.k += (ZOOM[this.z] - this.k) * Math.min(1, dt * 9); camera.fov = (Math.atan(Math.tan((fov * Math.PI) / 360) / this.k) * 360) / Math.PI; camera.updateProjectionMatrix(); return true; }
  zdjecie() { if (this.on) this.zrob = true; }
  // Tuż po narysowaniu klatki, w tym samym zadaniu, bo potem przeglądarka czyści obraz.
  po(plotno) {
    if (!this.zrob) return; this.zrob = false; const s = Math.min(1, BOK / plotno.width), c = document.createElement('canvas'); c.width = Math.round(plotno.width * s); c.height = Math.round(plotno.height * s); c.getContext('2d').drawImage(plotno, 0, 0, c.width, c.height); this.dzwiek();
    this.ozyw('.blysk'); const sp = this.el.querySelector('.spust'); sp.classList.add('on'); setTimeout(() => sp.classList.remove('on'), 160); const teraz = new Date();
    c.toBlob((blob) => { if (!blob) return; const q = { id: teraz.getTime(), blob, kiedy: `${DATA.format(teraz)}, ${this.miejsce()}` }; this.zdjecia.unshift({ ...q, url: URL.createObjectURL(blob) }); wBazie('readwrite', (st) => st.put(q)).catch(() => {}); while (this.zdjecia.length > ILE) this.usun(this.zdjecia.at(-1)); this.napis(); this.ozyw('.ostatnie'); }, 'image/jpeg', 0.92);
  }
  usun(z) { this.zdjecia = this.zdjecia.filter((q) => q !== z); URL.revokeObjectURL(z.url); wBazie('readwrite', (s) => s.delete(z.id)).catch(() => {}); }
  zapisz(z) { const a = document.createElement('a'), d = new Date(z.id), n = (v) => String(v).padStart(2, '0'); a.href = z.url; a.download = `Warszawa ${d.getFullYear()}-${n(d.getMonth() + 1)}-${n(d.getDate())} ${n(d.getHours())}.${n(d.getMinutes())}.${n(d.getSeconds())}.jpg`; a.click(); }
}
