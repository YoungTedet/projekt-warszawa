// Ruch strażników z zaplecza: nagrane chody, biegi, rozmowy i drobne gesty (nagrane.js), a na nich prawa ręka z latarką, krótkofalówka przy ustach i zaglądanie do kryjówek. Mówi tylko, jak ktoś wygląda; co robi, wie skradanie.js.
import * as THREE from 'three';
import { ruchy, poza } from '../nagrane.js';
import { palm } from '../../people/clips.js';
import { J } from '../../people/rig.js';
import { ease } from '../scena.js';
const { PI, sin, cos, min, max, abs, exp, floor } = Math, clamp = (v, a = 0, b = 1) => min(b, max(a, v)), mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
// Każdy chodzi po swojemu: Stefan wolno i ciężko, Mirek zwyczajnie, Grzesiek krócej i ostrożniej.
const CHOD = { N: ['nLazy', 'nWalk', 'nJog2'], M: ['nNorm', 'nCool', 'rTrucht3'], L: ['nWalk13', 'nWalk', 'rTrucht2'], J: ['nWalk', 'nFast', 'nJog2'] };
const STOI = { N: ['nIdle1', 'sBackS'], M: ['nShift', 'zCzeka4'], L: ['zCzeka10', 'aLook1'], J: ['nIdle1', 'nShift'] }, DROBNE = { N: ['gKark', 'gZegarek', 'gZiewa', 'nStretch'], M: ['gZiewa', 'zZiewa1', 'gZegarek', 'pLaceS'], L: ['nStretch2', 'pLaceS', 'gKark2', 'rLook'] };
const GADA = { N: ['zRozmowa1', 'aTalk4', 'zRozmowa3'], M: ['aTalk1', 'zRozmowa2', 'aTalk5'], L: ['aTalk2', 'zRozmowa4', 'aTalk6'], J: ['aTalk1', 'zRozmowa1'] };
const LISTA = [...new Set([CHOD, STOI, DROBNE, GADA].flatMap((o) => Object.values(o).flat()).concat('aNod', 'gTak', 'nShrug', 'gRamiona', 'nLaugh1', 'gSmiech2', 'gPokazuje', 'aLook1', 'aLook2', 'sLookUpS', 'rStartBieg2', 'zDrzwi1'))];
let R = null, praca = null; export const wczytajRuch = () => (praca ??= ruchy(LISTA).then((r) => (R = r)));

// Prawa ręka: k = 0 latarka nisko przy biodrze, 1 podniesiona do barku jak u policjanta. Ręka idzie łukiem przodem.
const rekaL = (k, bujanie) => { const a = PI * k, e = ease(k), z = 0.23 + 0.03 * e; return { to: [0.1 + 0.13 * e + 0.16 * sin(a) + bujanie * (1 - e), 0.92 + 0.45 * e, z + 0.03 * e], pole: mix([-0.8, -0.45, 0.45], [-0.5, -1, 0.12], e), handM: palm(1, [0.18 + 0.95 * sin(a), -cos(a), 0.04], [0, 0, -1]) }; };
const przyUstach = (P, k) => { P.armL = { to: mix(P.armL?.to ?? [0.05, 0.9, -0.24], [0.235, 1.4, -0.045], ease(k)), pole: [-0.2, -1, -0.45], handM: palm(-1, [0.05, 1, 0.25], [-1, 0.1, 0.1]) }; };
// Zaglądanie: zejście w przysiad i pochylenie (pod stół, do kosza) albo wychylenie (za coś); szafy otwiera nagranie.
const PRZYSIAD = { pod: [0.34, 0.62], kosz: [0.06, 0.75], za: [0.1, 0.3] };
function zaglada(t, jak, bok) { const k = ease(clamp(t / 0.8)) * (1 - 0.6 * ease(clamp((t - 2.3) / 0.6))), [d, p] = PRZYSIAD[jak] ?? PRZYSIAD.za, q = jak === 'za' ? 0.3 * bok * k : 0.05 * sin(t * 2.1) * k; return { hip: [-0.05 - 0.14 * k * (d > 0.2 ? 1 : 0.4), 0.905 - d * k, 0.03 * k], pelvis: [0, p * 0.55 * k, q], spine: [q * 0.6, p * 0.35 * k, q * 0.5], chest: [0.12 * sin(t * 1.7) * k, p * 0.2 * k, 0], head: [0, -p * 0.5 * k, 0], footL: { p: [0.17 * k, 0.085, -0.11], yaw: 0.15, pitch: 0 }, footR: { p: [-0.13 * k, 0.085 + 0.02 * k, 0.12], yaw: -0.25, pitch: 0.3 * k }, armL: { to: jak === 'kosz' ? [0.42, 0.95, -0.2] : [0.05 + 0.2 * k, 0.9 - (d + 0.13) * k, -0.24 + 0.06 * k], pole: [-0.7, -0.5, -0.7] } }; }
const JAK = { szafka: 'szafa', szafaM: 'szafa', szafaH: 'szafa', szafaP: 'szafa', warsztat: 'pod', zbiornik: 'pod', pranie: 'kosz', kosz2: 'kosz' };

// Prowadzi jedną osobę. k: litera, s: strażnik z zasad, bylo: ile przeszedł w tej klatce, mowa: null albo { tekst, fala }, ciemno.
export function ruszaj(k, o, s, bylo, dt, { mowa = null, ciemno = false, praca: robota = null } = {}) {
  if (!R) return; const Q = (o.R ??= { faza: Math.random(), pod: 0, fala: 0, t: 0, co: null, f: {}, los: Math.random() * 9 }); Q.t += dt; const kleja = (n, f, czas) => { if (Q.co === n) return; Q.co = n; Q.t = 0; o.robi((Q.f[n] ??= (t) => naloz(f(t))), czas); };
  const swieci = k !== 'J', naloz = (P) => { const e = Q.pod; if (swieci) P.armR = rekaL(e, Q.buja ?? 0); else if (robota === null && Q.idzie) P.armR = { to: [0.02 + (Q.buja ?? 0), 0.86, 0.27], pole: [-0.8, -0.3, 0.6], handM: palm(1, [0.05, -1, 0.05], [0, 0, -1]) }; if (Q.fala > 0.01) przyUstach(P, Q.fala); return P; };
  const szuka = ['idzie', 'szuka', 'pilnuje', 'zaglada', 'goni', 'zasadzka'].includes(s.stan), chcePod = s.stan === 'rozmawia' || s.stan === 'przy radiu' || s.mrok ? 0 : szuka ? 1 : ciemno ? 0.62 : 0; Q.pod += clamp(chcePod - Q.pod, -dt * 2.4, dt * 3.4); Q.fala += clamp((mowa?.fala ? 1 : 0) - Q.fala, -dt * 3.5, dt * 5); Q.idzie = bylo > 1e-4 && bylo < 0.4;
  if (Q.idzie) { Q.stoi = 0; const v = s.v, i = v > 2.5 ? 2 : v > 1.35 ? 1 : 0, id = CHOD[k][i], K = R[id].klip; Q.faza = (Q.faza + bylo / K.stride) % 1; Q.buja = (i === 2 ? 0.06 : 0.045) * sin(Q.faza * 2 * PI); kleja(`idzie${i}`, () => poza(K, Q.faza), i === 2 ? 0.18 : 0.28); return; }
  Q.stoi = (Q.stoi ?? 0) + dt; if (Q.stoi < 0.1) return; Q.buja = 0; const klip = (id, tempo = 1, do_ = 1) => { const K = R[id].klip; return () => { const u = (Q.t * tempo) / K.dur; return poza(K, K.once ? min(do_, u) : u - floor(u)); }; };
  if (robota) return kleja('praca', robota, 0.3);
  if (s.stan === 'zaglada' && s.kryj && !s.sciezka?.length) { const jak = JAK[s.kryj.id] ?? 'za'; return kleja(`zagl${s.kryj.id}`, jak === 'szafa' ? klip('zDrzwi1', 1.5, 0.75) : () => zaglada(Q.t, jak, s.kryj.id === 'transf' ? 1 : -1), 0.3); }
  if (s.stan === 'oglada') return kleja('oglada', () => zaglada(Q.t, s.slad === 'puszka' ? 'pod' : 'kosz', 1), 0.35);
  if (s.stan === 'rozmawia') {
    if (mowa) { if (Q.linia !== mowa.tekst) { Q.linia = mowa.tekst; Q.nr = (Q.nr ?? 0) + 1; Q.gest = /^(Nie wiem|A bo ja|Nie mam|Skąd|Może|Ja nie|Mogę|Dam)/.test(mowa.tekst) ? los2(['nShrug', 'gRamiona'], Q.nr) : /^(Tak|Dobra|Jasne|No[ ,.]|Liczy)/.test(mowa.tekst) ? 'gTak' : /(Haha|Serio\?|sernik|komunijnych|ślubnych)/.test(mowa.tekst) ? 'gSmiech2' : los2(GADA[k], Q.nr); } return kleja(`mowi${Q.nr % 2}${Q.gest}`, klip(Q.gest), 0.35); }
    Q.linia = null; return kleja('slucha', klip('aNod', 0.8), 0.45);
  }
  if (s.stan === 'goni') return kleja('zryw', klip('rStartBieg2', 1.2), 0.15);
  if (s.stan === 'szuka' || s.stan === 'idzie') return kleja(`szuka${floor(Q.los) % 2}`, klip(floor(Q.los) % 2 ? 'aLook1' : 'aLook2', 1.25), 0.3);
  if (s.stan === 'pilnuje' || s.stan === 'zasadzka') return kleja('pilnuje', klip(STOI[k][0], 0.8), 0.4);
  // na posterunku: najpierw stoi, a przy dłuższym postoju czasem coś zrobi
  if (Q.stoi > 0.1 && Q.co?.startsWith('idzie')) { Q.los = (Q.los * 7.13 + 1.7) % 9; Q.drobne = !ciemno && s.stoi > 1.8 && Q.los > 3.6 && DROBNE[k] ? DROBNE[k][floor(Q.los * 3.3) % DROBNE[k].length] : null; } if (Q.drobne) { const d = Q.drobne; return kleja(`d${d}`, klip(d, d === 'pLaceS' ? 1.6 : 1.25), 0.45); } kleja(ciemno ? 'czuwa' : 'stoi', klip(ciemno ? 'aLook1' : STOI[k][floor(Q.los) % 2]), 0.45);
}
const los2 = (l, n) => l[n % l.length];

// Rzecz w prawej dłoni: latarka świeci tam, gdzie kieruje ją strażnik; skrzynka Janusza wisi pionowo. Ustawiane po ruchu kości (Mariola.zyje).
const DLON = { M: [[1, 0, 0], [0, 1, 0], [0, 0, 1]], p: [0.012, J.wristY - 0.088, J.shoulderZ - 0.034] }, OS = new THREE.Vector3(0, 0, 1), V = new THREE.Vector3(), Qt = new THREE.Quaternion(), GORA = new THREE.Vector3(0, 1, 0), M4 = new THREE.Matrix4(), ZERO = new THREE.Vector3();
export class WDloni {
  constructor(osoba, siatka, { os = 1, wisi = false } = {}) { this.o = osoba; this.s = siatka; this.os = os; this.wisi = wisi; this.kier = null; this.widac = true; osoba.chwyt = 0.8; }
  krok(dt = 0.016) { const { o, s } = this; s.visible = this.widac && o.grupa.visible; if (!s.visible) return; o.wDloni(s, DLON); if (this.wisi) { s.quaternion.setFromAxisAngle(GORA, -o.ang + PI / 2); s.position.y -= 0.23; return; } if (this.kier) { M4.lookAt(V.set(...this.kier), ZERO, GORA); s.quaternion.setFromRotationMatrix(M4); if (this.os < 0) s.quaternion.multiply(Qt.setFromAxisAngle(GORA, PI)); } }
}

// ---------- Oskar widziany własnymi oczami ----------
// Ciało pod kamerą: idzie, kuca, a prawa ręka sięga po rzecz, rzuca albo przytrzymuje. M.reka = { co, t, dl }.
export function pozaOskara(o, h, Q) {
  return () => { const k = Q.kuca, f = Q.faza * 2 * PI, a = Q.a, st = (s, z) => { const u = f + (s > 0 ? 0 : PI); return { p: [0.02 + 0.2 * a * sin(u) + 0.05 * k * -s, 0.085 + 0.07 * a * max(0, cos(u)), z], yaw: s * -0.12, pitch: 0.35 * a * max(0, -sin(u)) + 0.2 * k * (s > 0 ? 1 : 0) }; }, r = Q.reka, P = { hip: [-0.02 - 0.12 * k, 0.905 - 0.4 * k + 0.012 * a * cos(f * 2), 0], pelvis: [0, 0.06 + 0.34 * k, 0], spine: [0, 0.04 + 0.12 * k, 0], chest: [0.05 * a * sin(f), 0.03 + 0.06 * k, 0], head: [0, 0, 0], footL: st(-1, -0.1 - 0.03 * k), footR: st(1, 0.1 + 0.03 * k), armL: { swing: 0.35 * a * sin(f) + 0.5 * k, elbow: 0.35 + 0.9 * k, out: 0.1 }, armR: { swing: -0.35 * a * sin(f) + 0.5 * k, elbow: 0.35 + 0.9 * k, out: 0.1 } };
    if (r) { const u = clamp(r.t / r.dl), e = r.co === 'rzut' ? 1 : ease(min(1, u / 0.35)) * (1 - ease(clamp((u - 0.62) / 0.38))), g = sin(h.pitch) * 0.5, b = 1.5 - 0.62 * k; let to, dl; if (r.co === 'rzut') { const q = u < 0.45 ? ease(u / 0.45) : 1 - ease((u - 0.45) / 0.25), w = clamp((u - 0.45) / 0.25); to = u < 0.45 ? mix([0.25, b - 0.35, 0.22], [0.08, b + 0.12, 0.3], q) : mix([0.08, b + 0.12, 0.3], [0.52, b - 0.02, 0.08], ease(w)); if (u > 0.7) to = mix(to, [0.2, b - 0.6, 0.24], ease((u - 0.7) / 0.3)); dl = palm(1, [0.5, 0.85, 0], [0.8, -0.4, -0.2]); } else { to = mix([0.12, b - 0.55, 0.24], [0.48, b - 0.13 + g, 0.09], e); dl = r.co === 'drzwi' ? palm(1, [1, 0.1, -0.1], [0, -0.2, -1]) : palm(1, [1, 0.12, -0.2], [0, -1, -0.15]); } P.armR = { to, pole: [-0.4, -0.9, 0.7], handM: dl }; }
    if (Q.oslona > 0.01) { const e = ease(Q.oslona), b = 1.5 - 0.62 * k; P.armL = { to: mix([0.1, b - 0.6, -0.24], [0.36, b - 0.24, -0.27], e), pole: [-0.5, -0.8, -0.8], handM: palm(-1, [0.35, 0.9, 0.1], [0.5, 0, -1]) }; } return P; };
}
// Ustawia ciało tak, żeby jego oczy były w kamerze. Wołane, gdy kości są już policzone.
export function podKamere(o, root, p) { const q = o.oczy(); o.x += p[0] - q[0]; o.y += p[1] - 0.02 - q[1]; o.z += p[2] - q[2]; o.naScene(root); }
