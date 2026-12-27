// Test dźwięku. Bez argumentów: logika i przepisy w Node, na atrapie WebAudio.
// `--deska` pomija długi test miasta.
// `node scripts/audio-test.mjs --chrome PORT`: prawdziwe brzmienie przez OfflineAudioContext w Chrome z robocze/narzedzia/chrome.mjs (serwer deweloperski na 5199).
import './ziarno.mjs'; // stałe losowanie, musi być pierwsze
import { HITS, LOOPS, makeHit, makeLoop, rms, peak, band } from '../src/audio/recipes.js';
import { Mixer, bend, volume, volumeItems, curve } from '../src/audio/mixer.js';
import { Bank } from '../src/audio/bank.js';
import { murmur, PLACES } from '../src/audio/gwar.js';
import { Board, JOINT, pace } from '../src/audio/board.js';
import { Body } from '../src/audio/body.js';
import { FILES } from '../src/audio/files.js';
import { mood } from '../src/audio/street.js';
import { Ekipa } from '../src/audio/skaterzy.js';
import { Sound } from '../src/audio.js';
import { StationTraffic } from '../src/underground/dworzec-ruch.js';
import { toWorld as stationAt } from '../src/underground/dworzec-plan.js';
import { readFile } from 'node:fs/promises';

let bad = 0; const ok = (name, good, info = '') => { console.log(`${good ? 'ok  ' : 'BŁĄD'} ${name}${info ? `: ${info}` : ''}`); if (!good) bad++; };
const seeded = (s) => () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

// Środek ciężkości widma z energii w pasmach tercjowych (Hz) i czas do spadku o 20 dB.
const center = (x, sr) => { let a = 0, b = 0; for (let f = 50; f < Math.min(12000, sr * 0.44); f *= 1.26) { const e = rms(band(x, sr, f, 4.3)) ** 2; a += e * Math.log2(f); b += e; } return 2 ** (a / b); };
const fall = (x, sr) => { const w = Math.floor(sr * 0.005), e = []; for (let i = 0; i + w < x.length; i += w) e.push(rms(x.subarray(i, i + w))); const top = Math.max(...e); return (e.findLastIndex((v) => v > top * 0.1) + 1) * 0.005; };


// Koszt liczymy czasem procesora tego wątku i przeliczamy na spokojny Mac: obok, w tym samym procesie, biegnie pętla wzorcowa,
// która na wolnym procesorze trwa QUIET ms. Gdy Mac jest zajęty, oba czasy rosną razem, więc ich stosunek mówi o samym kodzie.
const QUIET = 0.18, cpu = () => { const u = process.threadCpuUsage(); return (u.user + u.system) / 1000; };
class Cost {
  constructor() { this.spent = 0; this.n = 0; this.base = 0; this.loops = 0; for (let i = 0; i < 300; i++) this.ref(); }
  ref() { let a = 0; const m = new Map(); for (let i = 0; i < 4000; i++) { a += Math.sin(i) * Math.hypot(i, a); m.set(i & 255, a); } return a + m.size; }
  run(f) { const t = cpu(); f(); this.spent += cpu() - t; if (++this.n % 40 === 0) { const q = cpu(); this.ref(); this.base += cpu() - q; this.loops++; } }
  get slow() { return this.loops ? this.base / this.loops / QUIET : 1; } // ile razy wolniej niż na spokojnym Macu
  get ms() { return this.spent / this.n / this.slow; }
  get info() { return `${this.ms.toFixed(3)} ms na klatkę, procesor ${this.slow.toFixed(2)} raza wolniejszy niż wzorzec`; }
}

// ---------- atrapa WebAudio ----------
class Fake {
  constructor() { this.currentTime = 0; this.sampleRate = 44100; this.made = 0; this.live = new Set(); this.bad = []; this.destination = this.node('cel'); }
  param(v) {
    const c = this, p = { now: v }, set = (n) => { if (!Number.isFinite(n)) c.bad.push(`zła wartość ${n} ${new Error().stack.split('\n')[3]}`); p.now = n; return p; };
    p.setTargetAtTime = set; p.setValueAtTime = set; p.linearRampToValueAtTime = set; p.exponentialRampToValueAtTime = (n) => { if (!(n > 0)) c.bad.push(`rampa do ${n}`); return set(n); }; p.cancelScheduledValues = () => p; Object.defineProperty(p, 'value', { get: () => p.now, set }); return p;
  }
  node(kind, params = {}) { const c = this, n = { kind, outs: [] }; for (const [k, v] of Object.entries(params)) n[k] = c.param(v); n.connect = (to) => { if (!to) c.bad.push(`${kind}: podłączony do niczego`); n.outs.push(to); return to; }; n.disconnect = () => { n.outs = []; }; this.made++; return n; }
  source(kind, params) {
    const c = this, n = this.node(kind, params);
    n.start = (t = 0, off = 0, len = undefined) => { if (!Number.isFinite(t) || !Number.isFinite(off)) c.bad.push(`start ${t}`); if (kind === 'bufor' && !n.buffer) c.bad.push('brak bufora'); n.end = n.loop ? Infinity : t + (len ?? (n.buffer ? n.buffer.duration / Math.max(0.05, n.playbackRate.value) : Infinity)); c.live.add(n); };
    n.stop = (t = 0) => { n.end = Math.max(t, c.currentTime); }; return n;
  }
  createGain() { return this.node('gain', { gain: 1 }); }
  createStereoPanner() { return this.node('pan', { pan: 0 }); }
  createBiquadFilter() { return this.node('filtr', { frequency: 350, Q: 1, gain: 0 }); }
  createWaveShaper() { return this.node('krzywa'); }
  createDynamicsCompressor() { return this.node('kompresor', { threshold: 0, knee: 0, ratio: 1, attack: 0, release: 0 }); }
  createOscillator() { return this.source('oscylator', { frequency: 440, detune: 0 }); }
  createBufferSource() { return this.source('bufor', { playbackRate: 1, detune: 0 }); }
  createBuffer(ch, n, rate) { const d = Array.from({ length: ch }, () => new Float32Array(n)); return { duration: n / rate, length: n, sampleRate: rate, getChannelData: (i) => d[i] }; }
  resume() {}
  tick(dt) { this.currentTime += dt; for (const n of this.live) if (n.end <= this.currentTime) { this.live.delete(n); n.onended?.(); } }
}

function recipes() {
  const sr = 44100;
  for (const [name, [n]] of Object.entries(HITS)) {
    const all = Array.from({ length: n }, (_, i) => makeHit(name, sr, seeded(i + 1))), p = all.map(peak), fine = all.every((x) => x.every(Number.isFinite)), end = Math.max(...all.map((x) => Math.abs(x.at(-1)))), start = Math.max(...all.map((x) => Math.abs(x[0]))), c = all.map((x) => center(x, sr));
    // Warianty muszą się różnić: podobieństwo (korelacja) dowolnych dwóch poniżej 0,97.
    let same = 0; for (let a = 0; a < n; a++) for (let b = 0; b < a; b++) { const m = Math.min(all[a].length, all[b].length); let s = 0; for (let i = 0; i < m; i++) s += all[a][i] * all[b][i]; same = Math.max(same, Math.abs(s / m / (rms(all[a]) * rms(all[b])))); }
    ok(`uderzenie ${name}`, n >= 4 && fine && p.every((v) => v > 0.85 && v <= 0.95) && end < 1e-3 && start < 0.05 && same < 0.97, `${n} war., środek widma ${Math.round(Math.min(...c))}–${Math.round(Math.max(...c))} Hz, do −20 dB ${Math.round(1000 * fall(all[0], sr))} ms, podobieństwo do ${same.toFixed(2)}`);
  }
  const C = {};
  for (const name of Object.keys(LOOPS)) {
    const x = makeLoop(name, 32000, seeded(7)); let step = 0; for (let i = 1; i < x.length; i++) step = Math.max(step, Math.abs(x[i] - x[i - 1])); C[name] = center(x, 32000);
    const w = 1600, e = []; for (let i = 0; i + w <= x.length; i += w) e.push(rms(x.subarray(i, i + w))); const m = e.reduce((a, b) => a + b) / e.length, dev = Math.sqrt(e.reduce((a, b) => a + (b - m) ** 2, 0) / e.length) / m; // równy szum brzmi jak radio
    ok(`pętla ${name}`, x.every(Number.isFinite) && peak(x) < 1 && Math.abs(x[0] - x.at(-1)) <= step && rms(x) > 0.1, `środek ${Math.round(C[name])} Hz, szczyt ${peak(x).toFixed(2)}, zmienność ${(dev * 100).toFixed(0)}%`);
  }
  ok('metal jaśniejszy od kamienia, a oś od blatu', C['osie:metal'] > C['osie:kamien'] && C['osie:metal'] > C['blat:metal'] * 1.3 && C['osie:kamien'] > C['blat:kamien']);
  ok('asfalt, kostka i płyty bez syntezy', !['asfalt', 'kostka', 'plyty'].some((n) => LOOPS[`toczenie:${n}`]) && !!FILES['toczenie:asfalt'] && !FILES['toczenie:plyty'] && !FILES['toczenie:kostka']);
}

function mixer() {
  const store = {}, KEY = 'warszawa3d.dzwiek', works = { getItem: (k) => store[k] ?? null, setItem: (k, v) => { store[k] = v; } }, use = (s) => Object.defineProperty(globalThis, 'localStorage', { value: s, configurable: true }), full = { całość: 1, deska: 1, miasto: 1, ludzie: 1, gwar: 1, glosy: 1, radio: 1 }, eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  use(works); const junk = ['{', 'null', '[]', '5', '{"deska":"x","miasto":7,"ludzie":null}', '{"całość":-1}'].filter((v) => { store[KEY] = v; return !eq(volume.load(), full); }); ok('uszkodzony zapis daje 100%', !junk.length, junk.join(' '));
  store[KEY] = '{"deska":0.3,"miasto":"zło"}'; ok('dobra wartość przeżywa obok złej', eq(volume.load(), { ...full, deska: 0.3 }));
  use({ getItem() { throw new Error('zablokowane'); }, setItem() { throw new Error('zablokowane'); } }); const m = new Mixer().build(new Fake()); m.set('deska', 0.5); ok('działa bez dostępu do localStorage', m.vol.deska === 0.5); use(works);
  const push = (i, d, n) => { while (n--) volumeItems(m)[i].adjust(d); };
  push(1, -1, 14); ok('suwak zatrzymuje się na 0%', m.vol.deska === 0 && m.bus.deska.gain.value === 0); push(1, 1, 14); ok('suwak zatrzymuje się na 100% i zapisuje', m.vol.deska === 1 && m.bus.deska.gain.value === 1 && JSON.parse(store[KEY]).deska === 1);
  push(0, -1, 1); const before = m.main.gain.value; m.mute(); const q = m.main.gain.value; push(2, -1, 1); const still = m.main.gain.value; m.mute(); ok('M wycisza, suwak nie włącza dźwięku, M przywraca poziom', q === 0 && still === 0 && Math.abs(m.main.gain.value - before) < 1e-9 && Math.abs(before - 0.7 * curve(0.9)) < 1e-9);
  const labels = () => volumeItems(m).map((q) => q.label), quiet = labels(); m.voices = true; m.crowd = true; ok('suwaki głosów i gwaru są tylko wtedy, gdy są nagrania', !quiet.includes('Głosy') && !quiet.includes('Gwar') && labels().includes('Głosy') && labels().includes('Gwar') && labels().length === quiet.length + 2 && m.bus.glosy.gain.value === 1); ok('Ustawienia podają autorów nagrań i muzyki', quiet.includes('Autorzy nagrań') && quiet.includes('Muzyka akordeonisty'));
  m.set('miasto', 1); m.talk = 1; const low = m.bus.miasto.gain.value; m.set('miasto', 0.5); const both = m.bus.miasto.gain.value; m.talk = NaN; ok('rozmowa blisko ścisza miasto o 4 dB i nie psuje suwaka', Math.abs(20 * Math.log10(low) + 4) < 0.01 && Math.abs(both - 0.25 * low) < 1e-9 && m.bus.miasto.gain.value === 0.25); m.set('miasto', 1);
  { m.set('całość', 1); m.gra = true; const db = (n) => 20 * Math.log10(m.bus[n].gain.value); ok('radio gra: miasto cichnie o 9 dB, radio ma zapas i nie przekracza 100% filmu', Math.abs(db('miasto') + 9) < 0.01 && db('ludzie') < -4 && db('radio') > 4 && m.radio === 1); m.set('radio', 0.7); ok('film przy 70% suwaka gra głośniej niż dotąd', m.radio > 0.75 && m.radio < 0.8); m.set('radio', 1); m.gra = false; ok('po wyłączeniu radia miasto wraca', m.bus.miasto.gain.value === 1 && m.bus.ludzie.gain.value === 1); m.set('całość', 0.9); }
  { const at = (n, d = 6) => Array(n).fill(d), all = Object.keys(PLACES); ok('gwar: pusto to cisza, więcej ludzi głośniej, zawsze ciszej od rozmów, przycicha przy mówiącym', all.every((p) => murmur(p, []) === 0 && murmur(p, at(1)) === 0 && murmur(p, at(4)) < murmur(p, at(12)) && murmur(p, at(900, 0)) < 0.3 && murmur(p, at(12), 1) < murmur(p, at(12)) * 0.4 && murmur(p, at(50, 99)) === 0 && Number.isFinite(murmur(p, at(5), NaN))) && murmur('las', at(9)) === 0); }
  { const g = [2, 5, 7, 10, 14].map(pace); ok('toczenie rośnie aż do 14 m/s', g.every((v, i) => !i || v > g[i - 1] * 1.15) && g[4] < 2.6, g.map((v) => v.toFixed(2)).join(' ')); }
  let top = 0, grows = true, was = -9; for (let v = -8; v <= 8; v += 0.01) { const b = bend(v); top = Math.max(top, Math.abs(b)); if (b < was) grows = false; was = b; } ok('ogranicznik nie przekracza 0,95', top <= 0.9501 && grows && bend(0.5) === 0.5, top.toFixed(3));
}

async function board() {
  const x = new Fake(), bank = new Bank(x), m = new Mixer({ całość: 1, deska: 1, miasto: 1, ludzie: 1 }).build(x), b = new Board(bank, m.bus.deska), s = { state: 'roll', v: 0, y: 0, peak: 0, lean: 0, slide: 0, grind: null };
  const heard = [], play = bank.play.bind(bank); bank.play = (n, o) => { heard.push([n, o]); return play(n, o); }; const get = (f) => { heard.length = 0; f(); return Object.fromEntries(heard); };
  b.ground = 'kostka'; s.v = 3; b.frame(s); ok('przed wczytaniem nagrania asfaltu kółka milczą', !b.roll.now && !x.bad.length); bank.loops.set('toczenie:asfalt', { v: 5, gain: 1, buffer: x.createBuffer(1, 4410, 44100) }); // zastępuje nagranie
  s.v = 1; b.ground = 'asfalt'; b.frame(s); const g1 = b.roll.g.gain.value, r1 = b.roll.now.s.playbackRate.value; s.v = 6; b.frame(s); ok('szybciej = głośniej i wyżej', b.roll.g.gain.value > g1 * 3 && b.roll.now.s.playbackRate.value > r1 * 3, `tempo ${r1.toFixed(2)} → ${b.roll.now.s.playbackRate.value.toFixed(2)}`);
  const names = new Set(); for (const g of ['asfalt', 'plyty', 'chodnik', 'kostka', 'granit', 'beton', 'drewno', 'trawa', 'szyna', 'nieznana']) { b.ground = g; b.frame(s); names.add(b.roll.name); } ok('każda nawierzchnia ma pętlę, a kostka, płyty i chodnik grają asfalt', names.size === 6 && ['kostka', 'plyty', 'chodnik'].every((g) => { b.ground = g; b.frame(s); return b.roll.name === 'toczenie:asfalt' && !JOINT[g]; }), [...names].map((n) => n.slice(9)).join(', '));
  b.ground = 'plyty'; const steps = [0.2, 0.5, 1, 2, 4, 6].map((h) => { s.peak = h; const o = get(() => b.event('touch', { k: 0.5 })); return +(o.land.gain + o.thud.gain).toFixed(2); }); ok('lądowanie rośnie z wysokością 0,2–6 m', steps.every((v, i) => !i || v >= steps[i - 1]) && steps.at(-1) > steps[0] * 2.5, steps.join(' ≤ '));
  s.state = 'grind'; s.grind = { rail: true, kind: '5050', e: {} }; const rail = get(() => b.event('grind', {})); b.frame(s); const n1 = b.edge.name; s.grind = { rail: false, kind: 'slide', e: {} }; const stone = get(() => b.event('grind', {})); b.frame(s); ok('metal i kamień brzmią inaczej', !!rail.rail && !stone.rail && n1 === 'osie:metal' && b.edge.name === 'blat:kamien');
  s.state = 'air'; s.grabbing = true; get(() => { b.frame(s); b.frame(s); }); const once = heard.filter(([n]) => n === 'grab').length; s.grabbing = false; const off = get(() => b.frame(s)); ok('chwyt słychać raz, puszczenie też', once === 1 && !!off.flick);
  for (const t of ['pop', 'flip', 'catch', 'missCatch', 'kerb', 'push', 'bail', 'clatter', 'slide', 'revert', 'manual', 'link', 'fakie', 'land', 'commit', 'recover', 'wrocil', 'grind', 'touch']) for (const st of [null, {}, s]) { b.s = st; b.event(t); b.event(t, { power: 1, k: 1, perfect: true }); } b.s = s;
  s.state = 'roll'; s.v = 6; b.frame(s); const rolls = b.roll.g.gain.value; s.state = 'air'; b.frame(s); ok('w locie nie słychać kółek', rolls > 0.1 && b.roll.g.gain.value === 0);
  { const air = (v, state = 'roll') => { s.state = state; s.v = v; b.frame(s); return b.wind.g.gain.value; }, w = [4, 6, 9, 13].map((v) => air(v)); ok('wiatr na desce: cisza przy 4 m/s, wyraźny przy 9, mocny przy 13, także w locie', w[0] === 0 && w[1] > 0 && w[2] > 0.15 && w[3] > w[2] * 1.8 && air(13, 'air') === w[3], w.map((v) => v.toFixed(2)).join(' '));
    s.state = 'roll'; b.ground = 'granit'; heard.length = 0; s.v = 12; for (let i = 0; i < 300; i++) b.joints(12 / 60); const n = heard.filter((h) => h[0] === 'joint').length / 5; ok('fugi przy 12 m/s nie zlewają się w terkot', n > 4 && n <= 12, `${n.toFixed(1)} na sekundę`); s.v = 5; }
  let twice = 0, was; for (let i = 0; i < 400; i++) { const v = bank.pick('pop'); if (v === was) twice++; was = v; } ok('ten sam wariant nie gra dwa razy z rzędu', twice === 0);
  // Pięć minut jazdy z trikami, zmianą nawierzchni i przerwami.
  const r = seeded(3), kinds = ['asfalt', 'plyty', 'kostka', 'granit', 'beton', 'drewno', 'trawa', 'szyna']; for (const n of Object.keys(LOOPS)) bank.loop(n); const cost = new Cost(); let most = 0;
  for (let t = 0; t < 300; t += 1 / 60) cost.run(() => {
    if (r() < 0.02) b.ground = kinds[Math.floor(r() * 8)]; if (r() < 0.02) { s.state = ['roll', 'air', 'grind', 'roll', 'bail'][Math.floor(r() * 5)]; s.grind = s.state === 'grind' ? { rail: r() < 0.5, kind: r() < 0.5 ? 'slide' : '5050', e: { kerb: r() < 0.3 } } : null; }
    s.v = 5 + 4 * Math.sin(t / 3); s.slide = r() < 0.1 ? r() : 0; s.peak = s.y + r() * 3; if (r() < 0.03) b.event(['pop', 'touch', 'grind', 'bail', 'push', 'clatter', 'catch', 'kerb'][Math.floor(r() * 8)], { k: r(), power: r() });
    b.frame(r() < 0.002 ? null : s); b.joints(s.v / 60); x.tick(1 / 60); most = Math.max(most, x.live.size);
  });
  // Zdarzenia deski trafiają w dźwięki, a szurnięcie kończy się razem z odepchnięciem.
  { const names = [], play = bank.play; bank.play = function (n, o) { names.push([n, o.long]); return play.call(this, n, o); }; b.frame({ ...s, state: 'roll', v: 2, grind: null }); const has = bank.has('brush'); if (!has) bank.hits.set('brush', { gain: 1, list: [x.createBuffer(1, 4410, 44100)] });
    b.event('brush', { side: 1 }); b.event('push', {}); b.frame({ ...s, state: 'roll', v: 6, grind: null }); b.event('push', {}); bank.play = play; const L = names.filter((q) => q[0] === 'push').map((q) => q[1]);
    ok('otarcie o przechodnia i szurnięcie stopy', names[0][0] === 'brush' && L.length === 2 && L[0] > L[1] && L[1] > 0.08 && L[0] < 0.36, `szurnięcie ${L.map((q) => q.toFixed(2)).join(' → ')} s`); if (!has) { x.tick(1); bank.hits.delete('brush'); } }
  b.frame(null); x.tick(3); ok('źródła nie narastają przez 5 minut', most < 60 && x.live.size === 0 && bank.live === 0, `najwięcej naraz ${most}, po zejściu z deski ${x.live.size}`); ok('koszt logiki na klatkę', cost.ms < 0.2, cost.info);
  // Nagrania: dobre zastępują syntezę, brak pliku i uszkodzony plik nic nie psują.
  x.decodeAudioData = async (a) => { if (a === 'zły') throw new Error('format'); return x.createBuffer(1, 4410, 44100); }; const files = { pop: { list: ['a', 'b', 'c'], gain: 0.8 }, land: { list: ['brak'] }, thud: { list: ['zły'] }, 'toczenie:asfalt': { list: ['a'], v: 3, dl: 0.05 }, nieznane: { list: ['a'] } };
  await bank.load(files, async (f) => { if (f === 'c') throw new Error('sieć'); return { ok: f !== 'brak', arrayBuffer: async () => f }; }); ok('nagrania zastępują syntezę, a braki zostają syntezą', bank.hit('pop').list.length === 2 && bank.hit('land').list.length === HITS.land[0] && bank.hit('thud').list.length === HITS.thud[0] && bank.loop('toczenie:asfalt').v === 3);
  s.state = 'roll'; b.ground = 'asfalt'; b.frame(s); b.event('pop', { power: 1 }); ok('żadnych złych wartości', x.bad.length === 0, x.bad.slice(0, 2).join(' | '));
}

function body() {
  const x = new Fake(), bank = new Bank(x), m = new Mixer({}).build(x), b = new Body(bank, m.bus.ludzie), heard = [], play = bank.play.bind(bank); bank.play = (n, o) => { heard.push([n, o]); return play(n, o); }; const get = (f) => { heard.length = 0; f(); return heard.map(([n]) => n); };
  ok('kroki, skok i oddech idą na szynę ludzi', get(() => { b.step('plyty', 0.8); b.jump(); b.land('plyty', 5); }).length > 3 && heard.every(([, o]) => o.to === m.bus.ludzie));
  const kinds = ['plyty', 'chodnik', 'kostka', 'asfalt', 'beton', 'drewno', 'trawa', 'szyna', 'granit', 'nieznana'], names = kinds.map((g) => [get(() => b.step(g, 0.75))[0], get(() => b.step(g, 1.5))[0]]); ok('każda nawierzchnia ma chód i bieg', names.every(([a, c]) => a?.startsWith('krok:') && c === a.replace('krok', 'bieg') && HITS[a]) && new Set(names.map((n) => n[0])).size === 7);
  const f = (e) => get(() => b.frame(e, 'plyty')); const j = [f({ jumped: true }), f({ jumped: true }), f({ jumped: false, land: 2.6, step: 0.9 })]; ok('skok słychać raz, a zeskok zastępuje krok', j[0].includes('odbicie') && !j[1].length && j[2].includes('zeskok') && !j[2].some((n) => n.startsWith('krok')));
  const g = [1.5, 3, 5, 8].map((v) => { get(() => b.land('plyty', v)); return heard[0][1].gain; }); ok('twardszy zeskok jest głośniejszy', g.every((v, i) => !i || v > g[i - 1]) && !b.land('plyty', 0.8), g.map((v) => v.toFixed(2)).join(' < '));
  const air = (effort) => { const o = []; for (let p = 0; p < 5; p += 0.01) o.push(...f({ effort, breath: p % 1 })); return o; }; const calm = air(0.2), tired = air(0.9); ok('oddech: cisza bez zmęczenia, potem na zmianę wdech i wydech', !calm.length && tired.length >= 9 && tired.every((n, i) => !i || n !== tired[i - 1]), `${tired.length} w 5 cyklach`); ok('ciało: żadnych złych wartości', !x.bad.length, x.bad[0]);
}

// Prawdziwe miasto i ruch uliczny, atrapa WebAudio: co i kiedy słychać.
// Części są niezależne i mogą iść równolegle: --czesc miasto-1 (światła, przystanek, klaksony), --czesc miasto-2 (Dworzec, budka, nagrania, długi spacer).
async function city(part) {
  const { Traffic } = await import('../src/traffic/traffic.js'), { applyLandmarks } = await import('../src/landmarks/registry.js'), { CollisionWorld } = await import('../src/player/collision.js');
  const map = applyLandmarks(JSON.parse(await readFile(new URL('../public/data/city.json', import.meta.url)))), w = CollisionWorld.fromCity(map), T = new Traffic(map, { blocked: (a, b, y = 0) => w.hits(a, b, y, 0.15, 1.7), wall: (a, b, r, y = 0) => w.hits(a, b, y + 0.4, r, 1) });
  const x = new Fake(), s = new Sound(); Object.assign(s.mixer.vol, { całość: 1, deska: 1, miasto: 1, ludzie: 1 }); s.start(x); for (const n of Object.keys(LOOPS)) s.bank.loop(n); const heard = [], play = s.bank.play.bind(s.bank); s.bank.play = (n, o) => { const r = play(n, o); heard.push({ n, t: x.currentTime + (o.delay ?? 0), gain: o.gain, r }); return r; };
  const view = { sim: T, loudness: () => 0.4, idlers: null }; const cost = new Cost(); let most = 0; const e = { city: map, traffic: view, x: 0, y: 0, z: 0, yaw: 0, step: 0, land: 0, effort: 0, breath: 0 };
  const go = (sec, at, each, after) => { heard.length = 0; for (let t = 0; t < sec; t += 0.05) { Object.assign(e, at); T.update(0.05, { x: e.x, z: e.z, y: e.y, v: 0 }); each?.(t); cost.run(() => s.world(0.05, e)); after?.(t); x.tick(0.05); most = Math.max(most, x.live.size); } return heard; }, count = (n) => heard.filter((h) => h.n === n).length;
  if (part !== 2) {
  // Przejście ze światłami: gęste tykanie tylko przy zielonym dla pieszych.
  const lit = T.walks.find((k) => k.crossing && k.lit && k.length > 8), p = lit.point(0), log = []; go(100, { x: p.x + 1, z: p.z + 1 }, () => log.push([x.currentTime, T.greenFor(lit)]));
  const post = s.street.posts.find((q) => q.w === lit), other = s.street.posts.filter((q) => q.w !== lit && Math.hypot(q.x - post.x, q.z - post.z) < 22).length, rate = (test) => { const sec = log.filter(([, g]) => test(g)).length * 0.05, n = heard.filter((h) => h.n === 'tyk' && h.gain > 0.1 && log.some(([t, g], i) => test(g) && h.t >= t && h.t < (log[i + 1]?.[0] ?? t))).length; return n / Math.max(sec, 0.1); };
  const green = rate((g) => g > 0), red = rate((g) => g === 0); ok('sygnalizator: gęste tykanie przy zielonym dla pieszych', green > 7 && (other > 1 || red < 1), `${green.toFixed(1)}/s przy zielonym, ${red.toFixed(1)}/s przy czerwonym, sąsiednich słupków ${other}`); ok('sygnalizator gra tylko blisko', (go(10, { x: p.x + 60, z: p.z + 200 }), !heard.some((h) => h.n === 'tyk') || s.street.posts.some((q) => Math.hypot(q.x - e.x, q.z - e.z) < 20)));
  // Przystanek autobusowy: przyklęk, drzwi, sygnał i odjazd w tej kolejności.
  let halt = null; for (let i = 0; i < 12000 && !halt; i++) { T.update(0.05, { x: 230, y: 0, z: 70, v: 0 }); const bus = T.cars.find((c) => c.kind.big && !c.away && c.halt && c.halt.d > 25 && !(c.dwell > 0)); if (bus) halt = T.roads.find((q) => q.halts.includes(bus.halt.h)).point(bus.halt.h.s, 12); } // 12 m na prawo od osi pasa, więc na chodniku: na jezdni gracz zatrzymałby autobus przed przystankiem
  let stops = 0; const was = new Map(); go(420, { x: halt.x, z: halt.z }, () => { for (const v of [...T.cars.filter((c) => c.kind.big), ...T.trams]) { const l = v.kind ? v.dwell : v.wait, a = v.kind ? v.fx : v.x, b = v.kind ? v.fz : v.z; if (l > 0 && !(was.get(v) > 0) && Math.hypot(a - e.x, b - e.z) < 25) stops++; was.set(v, l); } });
  const order = heard.filter((h) => ['syk', 'drzwi', 'sygnalDrzwi'].includes(h.n)).map((h) => h.n); ok('przystanek: drzwi i sygnał przy każdym postoju', stops > 0 && count('drzwi') >= stops * 2 && count('sygnalDrzwi') >= stops && order.indexOf('drzwi') < order.indexOf('sygnalDrzwi'), `postojów ${stops}, drzwi ${count('drzwi')}, sygnał ${count('sygnalDrzwi')}, powietrze ${count('syk')}`);
  const horns = heard.filter((h) => h.n === 'klakson').map((h) => h.t), gaps = horns.slice(1).map((t, i) => t - horns[i]).filter((g) => g > 1); ok('klaksony słychać często, ale nie bez przerwy (podwójny liczy się raz)', gaps.length + 1 >= 8 && gaps.length + 1 <= 45, `${gaps.length + 1} w 7 minut`);
  // Gracz stoi przed maską auta: po chwili słychać klakson.
  // Auto z poziomu ulicy: gracz stoi tu na y = 0, więc auto z wiaduktu przejechałoby nad nim i słusznie nie zatrąbiło.
  heard.length = 0; const tried = new Set(); for (let k = 0; k < 4 && !count('klakson'); k++) { /* auto może skręcić, zanim dojedzie do gracza: wtedy próbuje następne */ s.street.hornAt = 0; const c = T.cars.find((q) => !q.away && !q.kind.big && q.v > 4 && !(q.y > 0) && !tried.has(q)); if (!c) break; tried.add(c); for (let t = 0; t < 14 && !count('klakson'); t += 0.05) { if (t === 0) Object.assign(e, { x: c.fx + Math.cos(c.ang) * 14, z: c.fz + Math.sin(c.ang) * 14 }); T.update(0.05, { x: e.x, z: e.z, y: 0, v: 0 }); if (c.v < 0.3) Object.assign(e, { x: c.fx + Math.cos(c.ang) * (c.kind.length / 2 + 2), z: c.fz + Math.sin(c.ang) * (c.kind.length / 2 + 2) }); s.world(0.05, e); x.tick(0.05); } } ok('auto trąbi na gracza na jezdni', count('klakson') > 0);
  }
  if (part !== 1) {
  // Dworzec: zdarzenia pociągów i pętle tylko na peronach.
  const S = new StationTraffic(0), [dx, dz] = stationAt(-45, 10.5), kinds = new Set(); go(320, { x: dx, z: dz, y: -9.4 }, () => { S.update?.(0.05); if (!S.update) { S.clock += 0.05; S.settle(); } for (const v of S.events) kinds.add(v.kind); }); ok('Dworzec: pociągi mają drzwi, sygnał i powietrze', kinds.has('stop') && count('drzwi') > 0 && count('sygnalDrzwi') > 0 && count('syk') > 0 && S.events.length === 0, `zdarzenia: ${[...kinds].join(', ')}; drzwi ${count('drzwi')}, stuk wózków ${count('joint')}`);
  const loud = s.loops.dwAir.g.value; go(3, { x: dx, z: dz + 5, y: 0 }); ok('na ulicy nie słychać peronów', loud > 0.05 && s.loops.dwAir.g.value === 0);
  // Budka z kebabem i fontanna.
  go(3, { x: 118.7, z: 286, y: 0 }); const near = s.street.grill.track.g.gain.value; go(3, { x: 118.7, z: 330 }); ok('skwierczenie tylko przy budce', near > 0.15 && s.street.grill.track.g.gain.value === 0, near.toFixed(2)); const f = s.pools[0]; go(3, { x: f.x + f.r + 1, z: f.z }); ok('woda słyszalna przy fontannie', s.street.water.track.g.gain.value > 0.1, s.street.water.track.g.gain.value.toFixed(2));
  go(3, { x: 0, z: -40, y: 120, flying: true }); const high = s.street.wind.track.g.gain.value; go(3, { y: 0, flying: false }); ok('wiatr rośnie w locie', high > s.street.wind.track.g.gain.value * 4 && high < 0.6, `${s.street.wind.track.g.gain.value.toFixed(3)} → ${high.toFixed(3)}`);
  const M = (o) => mood({ near: 0.2, green: 0, y: 0, deep: 0, ...o }); ok('tło: noc cichsza i ciemniejsza, ruch głośniejszy, park spokojniejszy', M({ night: true }).city < M({}).city * 0.6 && M({ night: true }).cityF < M({}).cityF && M({ near: 0.9 }).hum > M({}).hum * 1.5 && M({ green: 1 }).city < M({}).city * 0.7 && M({ deep: 1 }).city < 0.1);
  // Nagrania (atrapy buforów): tramwaj z daleka, stukot, auta, kroki przechodniów, walizka i gwar.
  for (const [n, f] of Object.entries(FILES)) { const buf = x.createBuffer(1, Math.round(44100 * ((f.dl ?? 0.5) + 0.5)), 44100); if (f.dl) s.bank.loops.set(n, { v: 1, gain: 1, buffer: buf, from: 0.1, to: 0.1 + f.dl }); else s.bank.hits.set(n, { gain: 1, list: f.list.map(() => buf) }); }
  let rail, ride, q0, autoGra = 0; const tried = new Set();
  /* Trasę na rozjeździe losuje symulacja: gdy tramwaj skręci, zanim minie słuchacza, bierzemy następny (najwyżej cztery). */
  for (let n = 0; n < 4 && !(ride?.some((r) => r[1] < 25) && ride.some((r) => r[1] > 80)); n++) {
  rail = T.trams.find((t) => t.poses?.length && t.v > 3 && !tried.has(t)) ?? T.trams.find((t) => !tried.has(t)) ?? T.trams[0]; tried.add(rail); ride = []; for (let i = 0; i < 6000 && !(rail.v > 5); i++) T.update(0.05, { x: 0, y: 0, z: 0, v: 0 }); q0 = { x: rail.x + Math.cos(rail.ang) * 120 - Math.sin(rail.ang) * 8, z: rail.z + Math.sin(rail.ang) * 120 + Math.cos(rail.ang) * 8 };
  // Głośność czytamy zaraz po klatce dźwięku, a chwilę po przeniesieniu gracza lub tramwaju pomijamy: wtedy głośność jest jeszcze z poprzedniego miejsca.
  let was2 = null, calm = 0; go(60, { x: q0.x, z: q0.z, y: 0 }, null, () => { if (s.vehicles.cars.some((c) => c.t.roll.name)) autoGra++; const k = s.vehicles.trams.find((q) => q.who === rail), d = Math.min(...rail.poses.map((q) => Math.hypot(q.x - q0.x, q.z - q0.z))); calm = was2 !== null && Math.abs(d - was2) < 2 ? calm + 1 : 0; was2 = d; if (k && calm > 4) ride.push([x.currentTime, d, k.g.gain.value]); });
  }
  { const L = s.me, said = [], at = s.street.at, tryb = (o) => ({ x: L.x, z: L.z, y: 0, night: false, ...o }), pies = (h) => ({ crowd: { pack: { list: [{ live: true, x: L.x + 8, y: 0, z: L.z, size: { h } }] } } }); s.street.at = (n) => (said.push(n), true); for (const h of [0.25, 0.45, 0.65]) { s.street.barkAt = 0; s.street.nature(tryb(), pies(h), 0, 0.1); } s.street.crowAt = s.street.bellsAt = 0; s.street.nature(tryb(), null, 0.6, 0.1); const day = said.join(); said.length = 0; s.street.crowAt = s.street.bellsAt = 0; s.street.nature(tryb({ night: true }), null, 0.6, 0.1); s.street.at = at; ok('psy szczekają według wielkości, wrona i dzwony tylko w dzień', day === 'szczek:maly,szczek,szczek:duzy,wrona,dzwony' && !said.length, day); }
  const far = ride.filter((r) => r[1] > 80).map((r) => r[2]), nearBy = ride.filter((r) => r[1] < 25).map((r) => r[2]), top = (l) => Math.max(0, ...l); ok('tramwaj słychać z ponad 80 m, a z bliska wyraźnie głośniej', top(far) > 0.02 && top(nearBy) > top(far) * 3, `${top(far).toFixed(2)} → ${top(nearBy).toFixed(2)}, stukotów ${count('stukot')}`);
  { const B = s.street.site.track.g.gain, day = (go(3, { x: 99, z: -144, y: 0, night: false }), B.value), away = (go(4, { x: 99, z: 200 }), B.value), night = (go(3, { x: 99, z: -144, night: true }), B.value); go(3, { night: false }); ok('budowa słyszalna w dzień przy parkanie, a nocą i z daleka cicho', day > 0.1 && away === 0 && night === 0, `${day.toFixed(2)}, ${away.toFixed(2)}, ${night.toFixed(2)}`); ok('nowe nagrania samochodów są w grze', ['auto:stoi', 'auto:4', 'auto:5', 'auto:rusza', 'hamulec', 'drzwiAuta', 'motocykl', 'skuter', 'szczek', 'szczek:duzy', 'szczek:maly', 'wrona', 'dzwony'].every((k) => FILES[k])); go(3, { x: q0.x, z: q0.z }); }
  { const S = s.street, lvl = (q) => q.track.g.gain.value, at = (o) => (go(3, { y: 0, night: false, ...o }), { ogrodek: lvl(S.lokal.spot), rondo: lvl(S.rondo), park: lvl(S.park) }), stol = S.tables(e)[0], cafe = at({ x: stol.x, z: stol.z }), Z = at({ x: 127, z: -258 }), far = at({ x: 127, z: -420 }), sig = e.city.signals.map((a) => [a, e.city.signals.filter((b) => Math.hypot(a[0] - b[0], a[1] - b[1]) < 6000).length]).sort((a, b) => b[1] - a[1])[0][0], big = at({ x: sig[0] / 100, z: sig[1] / 100 }), n = at({ x: sig[0] / 100, z: sig[1] / 100, night: true });
    ok('ogródek słychać przy stolikach, ale cicho', cafe.ogrodek > 0.03 && cafe.ogrodek < 0.18, cafe.ogrodek.toFixed(3)); ok('skatepark gra przy Zagrodzie, a daleko nie', Z.park > 0.15 && far.park === 0, `${Z.park.toFixed(2)}, ${far.park.toFixed(2)}`); ok('duże skrzyżowanie słychać przy światłach, nocą ciszej', big.rondo > 0.15 && n.rondo < big.rondo * 0.6, `${big.rondo.toFixed(2)}, nocą ${n.rondo.toFixed(2)}`);
    const said = [], was = S.at; S.at = (k) => (said.push(k), true); for (const night of [true, false]) { S.truckAt = 0; S.truck({ ...e, x: S.auta[0][0] + 100, z: S.auta[0][1], y: 0, night }, 0.1); } S.at = was; ok('śmieciarka tylko w dzień', said.join() === 'smieciarka', said.join()); go(3, { x: q0.x, z: q0.z, night: false }); }
  ok('auta mają nagrane pętle', autoGra > 0, `słyszalne w ${autoGra} klatkach minuty`); // w ostatniej klatce obok może akurat nie być auta
  const folk = [0, 1, 2].map((i) => ({ live: true, row: i, x: e.x + 2 + i, z: e.z, y: 0, f: i * 0.3, speed: 1.4, gait: 0, clip: i ? 'walkM' : 'trolley', who: { woman: i === 1, slots: new Set([8]) } })); view.crowd = { pool: { actors: new Set(folk) } }; const none = go(1, { y: 0 }).length >= 0; let steps = 0; go(10, { y: 0 }, () => { for (const a of folk) { const f = a.f; a.f += 0.05; if (Math.floor(f * 2) !== Math.floor(a.f * 2)) steps++; } });
  const did = heard.filter((h) => h.n.startsWith('przechodzien')).length; ok('krok przechodnia przypada na każde postawienie stopy', none && Math.abs(did - steps) <= 6, `${did} dźwięków na ${steps} kroków`); ok('walizka turkocze przy idącym', s.walkers.wheels.track.g.gain.value > 0.03); view.crowd = null;
  ok('gwar: cisza przy jednej osobie, rośnie z tłumem, cichnie przy rozmowie', murmur('ulica', [3]) === 0 && murmur('ulica', Array(12).fill(6)) > murmur('ulica', Array(4).fill(6)) && murmur('ulica', Array(12).fill(6), 1) < murmur('ulica', Array(12).fill(6)) * 0.5);
  // Rowery i hulajnogi: szum opon najwyżej dwóch, tylko z bliska i w ruchu; głos nie przeskakuje między osobami.
  { const R = s.street, at = (dx, v, o = {}) => ({ x: s.me.x + dx, z: s.me.z, v, ang: 0, ...o }), l = [at(3, 5), at(6, 5, { scooter: true }), at(9, 5), at(4, 0)], g = () => R.tyres.map((q) => q.spot.track.g.gain.value), who = () => R.tyres.map((q) => q.b), E = { y: 0 }; for (const q of R.tyres) q.b = null; // zapomina rowery z wcześniejszych prób
    R.rolling({ bikes: l }, E); x.tick(0.1); const one = g(), a = who(); l[2].x = s.me.x + 1; R.rolling({ bikes: l }, E); const same = who().every((b, i) => b === a[i]); l[0].v = 0; R.rolling({ bikes: l }, E); const next = who(); R.rolling({ bikes: l }, { y: 60 }); x.tick(1);
    ok('szum opon: dwaj najbliżsi w ruchu, bliższy głośniej, bez przeskoków', one[0] > one[1] && one[1] > 0.02 && a[0] === l[0] && a[1] === l[1] && same && next[0] === l[2] && next[1] === l[1] && g().every((v) => v === 0), one.map((v) => v.toFixed(2)).join(' > ')); }
  // Deski innych skaterów: przejazd z odepchnięciem, ollie, ślizgiem i glebą; każde zdarzenie raz, z daleka cisza.
  { const me = s.me, D = { x: me.x + 4, y: 0.08, z: me.z }, r = { a: { v: 4 }, D, K: { stan: 0 }, id: 't_x', stan: 'jazda' }, ek = { miejsca: [{ live: true, jazda: [r] }] }, E = new Ekipa(s), f = (stan, t, y = () => 0.08) => { for (let i = 0; i < t * 60; i++) { D.y = y(i / 60); r.K.stan = stan; E.frame(ek, s.places, 1 / 60, 1); x.tick(1 / 60); } }, ile = () => ['push', 'pop', 'stone', 'land', 'bail'].map((n) => count(n)).join(' '), kola = () => E.glosy[0].kola.track.g.gain.value;
    heard.length = 0; f(0, 0.5); const jazda = kola(); f(4, 0.3); f(0, 0.5); f(1, 0.6, (t) => 0.08 + 2.9 * t - 4.7 * t * t); const lot = kola(); f(0, 0.3); const ollie = ile(); f(1, 0.3, (t) => 0.08 + 2.2 * t - 3 * t * t); f(1, 0.8, () => 0.47); const slizg = E.glosy[0].slizg.track.g.gain.value; f(1, 0.25, (t) => 0.47 - 1.5 * t); f(0, 0.4); f(2, 0.5); const calosc = ile(), cisza = kola();
    heard.length = 0; D.x = me.x + 40; f(4, 0.5); f(1, 0.5, (t) => 0.08 + 2 * t); ok('deski skaterów: każde zdarzenie raz, w locie bez kółek, z daleka cisza', jazda > 0.02 && jazda < 0.2 && lot === 0 && slizg > 0.02 && ollie === '1 1 0 1 0' && calosc === '1 2 1 2 1' && cisza === 0 && !heard.length && !E.byl.size, `kółka ${jazda.toFixed(3)}, ślizg ${slizg.toFixed(3)}; odepchnięcia, wybicia, krawędź, lądowania, gleby: ${calosc}`); }
  // Wiadukt: auto stojące przed graczem trąbi tylko wtedy, gdy oboje są na tym samym poziomie.
  { const me = s.me, deck = 7, c = { id: 3, kind: { big: false, length: 4.5 }, v: 0, stuck: 5, dwell: 0, ang: 0, fx: me.x - 3, fz: me.z, y: 6 }, sim = { cars: [c], bikes: [], level: (y) => Math.abs(y - deck) < 2.5, held: () => false }, honk = (y) => { heard.length = 0; s.street.hornAt = s.street.farAt = 0; s.street.farAt = s.street.sirenAt = 99; s.street.horns(sim, { y, x: me.x, z: me.z }, 0.1); return count('klakson'); }, up = honk(7), down = honk(0);
    ok('klakson na wiadukcie: gracz na pomoście tak, gracz pod nim nie', up > 0 && down === 0, `${up} i ${down}`); }
  // Długi spacer: nic nie narasta. Musi iść przed metrem: pod ziemią pętle aut są wyłączone, więc zaraz po nim punkt odniesienia byłby o kilkanaście stałych pętli za niski.
  // Pętle aut i tramwajów mają stałą liczbę miejsc, ale zajętych jest raz mniej, raz więcej (tor aut różni się między Makiem a Linuksem), więc liczymy je osobno.
  const wozy = () => [...s.vehicles.trams, ...s.vehicles.cars].reduce((n, q) => n + Object.values(q.t).filter((t) => t.now).length, 0);
  let a = 0; const start = x.live.size - wozy(); go(300, { y: 0 }, (t) => { a += 0.0125; e.x = 230 + Math.cos(a) * 160; e.z = 70 + Math.sin(a) * 160; e.step = Math.round(t * 20) % 10 === 0 ? 0.8 : 0; }); e.step = 0; for (let i = 0; i < 100; i++) x.tick(0.05); ok('5 minut spaceru: źródła nie narastają', x.live.size - wozy() <= start + 6 && s.bank.live <= 2, `najwięcej naraz ${most}, na końcu ${x.live.size}, z tego pętle pojazdów ${wozy()}; bez nich na początku ${start}`);
  // Metro z nagrań: jazda głośna przy wjeździe, cicha między pociągami, rozruch raz na odjazd, a na ulicy cisza.
  const { MetroSim, current: line } = await import('../src/underground/metro-sim.js'), { P: under } = await import('../src/underground/metro-frame.js'), sub = (line.sim = new MetroSim()), [mx, mz] = under(0, 0), drive = [], doors = { drzwi: 0, 'sygnał': 0 }, gone = [0, 0], still = [false, false];
  // Zdarzenia liczymy w chwili zgłoszenia, bo dźwięk zabiera je z listy co drugi krok i przeglądanie listy liczyło część dwa razy. Każde otwarcie i zamknięcie drzwi musi mieć swój dźwięk.
  const add = sub.events.push.bind(sub.events); sub.events.push = (q) => { if (q.kind in doors) doors[q.kind]++; return add(q); };
  go(320, { x: mx, z: mz, y: -14.5 }, () => { sub.update(0.05, e); sub.trains.forEach((q, i) => { if (q.on && q.v < 0.05) still[i] = true; else if (q.v > 0.3) { if (still[i]) gone[i]++; still[i] = false; } }); drive.push(s.rails.t.jazda.g.gain.value); });
  const peak = Math.max(...drive), rest = drive.filter((g) => g < 0.01).length / drive.length; ok('metro: nagrana jazda zamiast szumu, rozruch raz na odjazd', peak > 0.4 && peak < 1 && rest > 0.2 && s.loops.metroLow.g.value === 0 && Math.abs(count('metro:odjazd') - gone[0] - gone[1]) <= 1 && count('metro:odjazd') > 2 && doors.drzwi > 2 && count('drzwiPociagu') + count('sygnalMetra:seria81') >= doors.drzwi + doors['sygnał'] && count('sygnalMetra') + count('sygnalMetra:seria81') === doors['sygnał'], `najgłośniej ${peak.toFixed(2)}, cisza przez ${Math.round(rest * 100)}% czasu, odjazdy ${gone[0] + gone[1]}, rozruchy ${count('metro:odjazd')}, drzwi: otwarcia ${doors.drzwi}, zamknięcia ${doors['sygnał']}, dźwięki ${count('drzwiPociagu')}, sygnały ${count('sygnalMetra')} + ${count('sygnalMetra:seria81')}`);
  go(4, { x: 230, z: 70, y: 0 }); ok('na ulicy nie słychać metra', Object.values(s.rails.t).every((t) => t.g.gain.value < 0.001 && t.name === null)); line.sim = null;
  }
  ok('miasto: koszt na klatkę', cost.ms < 0.6, cost.info); ok('miasto: żadnych złych wartości', !x.bad.length, x.bad.slice(0, 2).join(' | '));
}

// ---------- prawdziwe brzmienie w Chrome ----------
// Ten sam scenariusz w OfflineAudioContext: sam dźwięk deski, tło ulicy i wszystko naraz. Zwraca liczby, nie pliki.
const PAGE = `(async () => {
  const { Sound } = await import(SOURCE), { LOOPS, band } = await import('/src/audio/recipes.js'), { FILES } = await import('/src/audio/files.js'), SR = 44100;
  const later = window.setTimeout, run = async (time, act, vol = {}) => {
    const x = new OfflineAudioContext(1, SR * time, SR), s = new Sound(); Object.assign(s.mixer.vol, { całość: 1, deska: 1, miasto: 1, ludzie: 1 }, vol);
    window.setTimeout = () => 0; try { s.start(x); } finally { window.setTimeout = later; } for (const n of Object.keys(LOOPS)) s.bank.loop(n); await s.bank.load({ 'toczenie:asfalt': FILES['toczenie:asfalt'] }); s.me = { x: 0, y: 0, z: 0, yaw: 0, vx: 0, vz: 0 }; s.ground = s.board.ground = 'plyty';
    const S = { state: 'roll', v: 0, y: 0, peak: 0, lean: 0, slide: 0, grind: null }; act(s, S, 0); const step = 0.02; for (let t = step; t < time - 0.01; t += step) { const u = t; x.suspend(u).then(() => { try { act(s, S, u); } catch (e) { fail = String(e.stack); } x.resume(); }); }
    const d = (await x.startRendering()).getChannelData(0); return d;
  }; let fail = null;
  const db = (v) => +(20 * Math.log10(v || 1e-9)).toFixed(1), rms = (d, a, b) => { let q = 0; for (let i = a; i < b; i++) q += d[i] * d[i]; return Math.sqrt(q / (b - a)); }, peak = (d) => d.reduce((p, v) => Math.max(p, Math.abs(v)), 0), jump = (d) => { let p = 0; for (let i = 1; i < d.length; i++) p = Math.max(p, Math.abs(d[i] - d[i - 1])); return +p.toFixed(3); };
  const tone = (d) => { let a = 0, b = 0; for (let f = 50; f < 12000; f *= 1.26) { const e = band(d, SR, f, 4.3).reduce((q, v) => q + v * v, 0); a += e * Math.log2(f); b += e; } return Math.round(2 ** (a / b)); }; // środek widma
  const out = {};
  const city = (s) => { s.set('city', 0.8, 220, 0.01); s.set('hum', 0.09, 430, 0.01); s.set('people', 0.3); };
  { const d = await run(2, (s, S, t) => t === 0 && city(s)); out['tło ulicy'] = [db(rms(d, SR, SR * 2)), db(peak(d))]; }
  for (const g of ['asfalt', 'plyty', 'kostka', 'granit', 'beton', 'drewno', 'trawa']) for (const v of [2, 7]) { const d = await run(2, (s, S) => { S.v = v; s.board.ground = g; s.skate(S); s.board.joints(v * 0.02); }); out[g + ' ' + v + ' m/s'] = [db(rms(d, SR, SR * 2)), db(peak(d)), tone(d.subarray(SR))]; }
  for (const [n, grind] of [['ślizg osie, metal', { rail: true, kind: '5050', e: {} }], ['ślizg osie, kamień', { rail: false, kind: '5050', e: {} }], ['ślizg blat, metal', { rail: true, kind: 'slide', e: {} }], ['ślizg blat, kamień', { rail: false, kind: 'slide', e: {} }]]) { const d = await run(2, (s, S) => { S.v = 5; S.state = 'grind'; S.grind = grind; s.skate(S); }); out[n] = [db(rms(d, SR, SR * 2)), db(peak(d))]; }
  const at = (type, info, set = {}) => run(1.2, (s, S, t) => { if (t === 0) { Object.assign(S, { state: 'air', v: 4 }, set); s.skate(null); s.rider = s.board.s = S; } if (Math.abs(t - 0.1) < 0.005) s.event(type, info); });
  for (const [n, type, info, set] of [['tail słabo', 'pop', { power: 0.2 }], ['tail mocno', 'pop', { power: 1 }], ['lądowanie 0,3 m', 'touch', {}, { peak: 0.3 }], ['lądowanie 1 m', 'touch', {}, { peak: 1 }], ['lądowanie 4 m', 'touch', {}, { peak: 4 }], ['złapanie', 'catch', { perfect: true }], ['odepchnięcie', 'push', {}], ['gleba', 'bail', {}], ['wejście na metal', 'grind', {}, { grind: { rail: true, kind: '5050', e: {} } }], ['wejście na kamień', 'grind', {}, { grind: { rail: false, kind: '5050', e: {} } }]]) { const d = await at(type, info, set); let top = 0; for (let i = 0; i + 882 < d.length; i += 441) top = Math.max(top, rms(d, i, i + 882)); out[n] = [db(top), db(peak(d))]; } // uderzenia: najgłośniejsze 20 ms
  { let i = 0; const d = await run(4, (s, S, t) => { if (t === 0) city(s); for (const n of Object.keys(s.loops)) s.set(n, 0.8); S.v = 9; S.state = i % 40 < 20 ? 'roll' : 'grind'; S.grind = { rail: i % 80 < 40, kind: '5050', e: {} }; S.slide = 1; S.peak = 6; s.skate(S); if (i % 5 === 0) for (const e of ['pop', 'touch', 'bail', 'grind', 'clatter', 'kerb']) s.event(e, { power: 1, k: 1 }); if (i % 20 === 0) { s.bell(2, 2, 4); s.strike(1); } i++; }); out['WSZYSTKO NARAZ'] = [db(rms(d, SR, SR * 4)), db(peak(d))]; out.nieskończone = d.some((v) => !Number.isFinite(v)); }
  // Trzaski: suwaki, wyciszenie i zmiana nawierzchni w trakcie jazdy. Porównanie największego skoku próbki ze spokojną jazdą.
  const ride = (extra) => { let i = 0; return run(3, (s, S, t) => { S.v = 5; s.board.ground = 'beton'; extra?.(s, i, t); s.skate(S); i++; }); };
  out.skok = { spokój: jump(await ride()), suwaki: jump(await ride((s, i) => i % 10 === 5 && s.mixer.set('deska', i % 20 === 5 ? 0 : 1))), M: jump(await ride((s, i) => i % 15 === 7 && s.toggle())), nawierzchnia: jump(await ride((s, i) => { s.board.ground = i % 20 < 10 ? 'beton' : 'granit'; })) };
  { const d = await run(1.5, (s, S, t) => { S.v = 7; s.board.ground = 'asfalt'; if (t === 0) s.mixer.mute(); s.skate(S); city(s); }); out['wyciszone (M)'] = [db(rms(d, SR, SR * 1.5)), db(peak(d.subarray(SR)))]; }
  localStorage.removeItem('warszawa3d.dzwiek'); out.błąd = fail; return out;
})()`;
// Trzeci argument: inny plik z klasą Sound, do porównania ze starszą wersją.
async function chrome(port, source = '/src/audio.js') {
  const ask = (path, body = '') => fetch(`http://127.0.0.1:${port}${path}`, { method: 'POST', body }).then((r) => r.text()), text = await ask('/js', PAGE.replace('SOURCE', JSON.stringify(source))); let o; try { o = JSON.parse(text); } catch { ok('render w Chrome', false, text.slice(0, 600)); return; }
  for (const [k, v] of Object.entries(o)) if (Array.isArray(v)) console.log(`     ${k.padEnd(22)} RMS ${String(v[0]).padStart(6)} dB, szczyt ${String(v[1]).padStart(6)} dB${v[2] ? `, środek widma ${v[2]} Hz` : ''}`);
  const R = (k) => o[k][0]; ok('bez błędów i NaN', !o.błąd && !o.nieskończone, o.błąd ?? ''); ok('wszystko naraz nie przesterowuje', o['WSZYSTKO NARAZ'][1] <= -0.4, `szczyt ${o['WSZYSTKO NARAZ'][1]} dB`);
  for (const g of ['asfalt', 'plyty', 'kostka', 'granit', 'beton', 'drewno', 'trawa']) ok(`${g}: 7 m/s głośniej i wyżej niż 2 m/s`, R(`${g} 7 m/s`) > R(`${g} 2 m/s`) + 5 && o[`${g} 7 m/s`][2] > o[`${g} 2 m/s`][2] * 1.3);
  ok('gładkie nawierzchnie cichsze od szorstkich', R('granit 7 m/s') < R('asfalt 7 m/s') - 3 && R('beton 7 m/s') < R('kostka 7 m/s') - 3); ok('mocny tail i wysokie lądowanie są głośniejsze', R('tail mocno') > R('tail słabo') + 3 && R('lądowanie 4 m') > R('lądowanie 0,3 m') + 5);
  ok('deska przebija się przez tło ulicy, a toczenie nie zagłusza uderzeń', R('asfalt 7 m/s') > R('tło ulicy') && R('asfalt 7 m/s') < R('lądowanie 4 m') - 5 && R('tail mocno') > R('tło ulicy')); ok('M wycisza do zera', o['wyciszone (M)'][1] < -80, `${o['wyciszone (M)'][1]} dB`);
  ok('bez trzasków', Math.max(o.skok.suwaki, o.skok.M, o.skok.nawierzchnia) < o.skok.spokój * 1.6, JSON.stringify(o.skok));
}

const i = process.argv.indexOf('--chrome'); if (i > 0) await chrome(process.argv[i + 1] ?? 9619, process.argv[i + 2]); else {
  const c = process.argv.indexOf('--czesc'), part = c > 0 ? process.argv[c + 1] : process.argv.includes('--deska') ? 'deska' : ''; if (part && !['deska', 'miasto-1', 'miasto-2'].includes(part)) throw new Error(`nieznana część ${part}`);
  if (!part || part === 'deska') { recipes(); mixer(); body(); await board(); } if (!part) await city(); else if (part !== 'deska') await city(Number(part.at(-1)));
}
console.log(bad ? `\nBłędy: ${bad}` : '\nDźwięk: wszystko w porządku'); process.exit(bad ? 1 : 0);
