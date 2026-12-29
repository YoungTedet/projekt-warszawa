"""Dźwięki wyścigu na hulajnogach z gotowych nagrań CC0. Zapisuje public/snd/wyscig-*.mp3, src/misje/wyscig/nagrania.js i docs/dzwieki-wyscig.md.
Źródła (poza gitem): rozpakowane paczki npm `game-sound-effects` (Kenney, OpenGameArt, Freesound z FSD50K) i `@fastmotion/sfx` (SFX Kit, Wyzowl).
python3 -I scripts/wyscig/dzwieki.py <game-sound-effects/package/public/sounds> <@fastmotion/sfx/package>"""
import glob, json, os, subprocess, sys
import numpy as np
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))); GSE, FM = sys.argv[1:3]; SR, LEAD = 44100, 0.1; rng = np.random.default_rng(5); uzyte = {}

def wez(p, rate=1, a=0, b=None):
    """Nagranie jako mono; rate zmienia wysokość i tempo razem, a i b to wycinek w sekundach."""
    f = f'{GSE}/{p}.mp3' if '/' in p else glob.glob(f'{FM}/**/{p}.flac', recursive=True)[0]
    x = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout, np.float32).astype(float); uzyte.setdefault(teraz, []).append(p)
    x = x[int(a * SR):int(b * SR) if b else None]; n = int(len(x) / rate); x = np.interp(np.arange(n) * rate, np.arange(len(x)), x); return x / (np.abs(x).max() + 1e-9)
def pasmo(x, lo=0, hi=0):
    F = np.fft.rfft(np.pad(x, (0, SR // 2))); f = np.maximum(np.fft.rfftfreq(len(x) + SR // 2, 1 / SR), 1)
    if lo: F *= 1 / np.sqrt(1 + (lo / f) ** 6)
    if hi: F *= 1 / np.sqrt(1 + (f / hi) ** 6)
    return np.fft.irfft(F, len(x) + SR // 2)[:len(x)]
def zanik(x, do=0.05, od=0.002): x = x.copy(); u, d = max(1, int(od * SR)), min(len(x), int(do * SR)); x[:u] *= np.linspace(0, 1, u); x[-d:] *= np.linspace(1, 0, d) ** 2; return x
def razem(*l):
    """Warstwy: (sygnał, głośność, opóźnienie w s)."""
    y = np.zeros(max(len(x) + int(t * SR) for x, _, t in l))
    for x, g, t in l: i = int(t * SR); y[i:i + len(x)] += x * g
    return y
def petla(x, czas, ziarno=0.9):
    """Pętla bez szwu z losowych wycinków nakładanych po okręgu."""
    n = int(ziarno * SR); hop = n // 2; m = round(czas * SR / hop); y = np.zeros(m * hop); w = np.sin(np.pi * (np.arange(n) + .5) / n); lv = np.sqrt((x ** 2).mean())
    for i in range(m): s = int(rng.integers(0, len(x) - n)); g = x[s:s + n]; y[(i * hop + np.arange(n)) % len(y)] += g * min(2.5, lv / (np.sqrt((g ** 2).mean()) + 1e-9)) * w
    return y

I, O, S = 'impact-sounds/', 'opengameart/', 'freesound/'
def szklo(i): return zanik(razem((wez(f'{I}impactGlass_heavy_00{i}'), 1, 0), (wez(f'{I}impactPlate_heavy_00{i}', .8), .5, 0), *[(wez(f'{I}impactGlass_{("medium", "light")[j % 2]}_00{(i + j) % 5}', rng.uniform(.9, 1.9)), .62 * .86 ** j, .05 + j * .055 + rng.uniform(0, .04)) for j in range(13)]), .2)
def karton(i): return zanik(razem((wez(f'{I}impactSoft_heavy_00{i}', .9), 1, 0), (wez(f'{I}impactPlank_medium_00{i}', .62), .35, .012), (wez(f'rpg-audio/bookPlace{i % 3 + 1}', .7), .6, .05), (wez(f'{O}paper-{i + 1}', .6), .4, .03)), .1)
def pacholek(i): return zanik(razem((wez(f'{I}impactPlate_light_00{i}', .7), .5, 0), (wez(f'{I}impactSoft_medium_00{i}', 1.2), 1, 0), (wez(f'{I}impactGeneric_light_00{i}', .8), .6, .16 + .02 * i), (wez(f'{I}impactGeneric_light_00{(i + 1) % 5}', .9), .35, .3 + .03 * i)), .1)
def gleba(i): return zanik(razem((wez(f'{I}impactPunch_heavy_00{i}', .85), 1, 0), (wez(f'{I}impactMetal_heavy_00{i}'), .7, .03), (wez(f'{I}impactTin_medium_00{i}', .8), .5, .2), (wez(f'{I}impactMetal_light_00{i}', .8), .45, .38), (wez(f'{O}chain-1'), .35, .16), (pasmo(wez(f'{S}tire_skid-1', .7), 500), .28, .02)), .3)
def hak(i): return zanik(razem((wez(f'{I}impactPunch_medium_00{i}', .8), 1, 0), (wez(f'{I}impactMetal_light_00{i}', 1.1), .4, .01), (wez(f'{O}chain-{i % 3 + 2}', 1.2), .22, .03)), .08)
def puszka(i): return zanik(razem((wez(f'rpg-audio/metalClick', (1.25, 1.1, 1.4)[i]), 1, 0), (wez(f'{I}impactTin_medium_00{i}', 1.7), .4, .03), (pasmo(wez(f'{O}hiss-{i + 1}'), 2500), .55, .05)), .25)
DOL = {'szklo': 260, 'karton': 105, 'pacholek': 130, 'gleba': 80, 'hak': 65, 'tarcza': 120}  # Hz: niżej jest tylko dudnienie, które zabiera głośność
HITS = {
    'szklo': (4, szklo, 'Pęka niesiona szyba'), 'karton': (5, karton, 'Wjazd w kartony'), 'pacholek': (5, pacholek, 'Trącony pachołek'), 'gleba': (5, gleba, 'Gleba z hulajnogą'), 'hak': (5, hak, 'Dziura i krawężnik: łoskot zawieszenia'), 'puszka': (3, puszka, 'Otwierana puszka'),
    'pisniecie': (3, lambda i: zanik(pasmo(wez(f'{S}tire_skid-{i + 1}', 1.12), 300), .12), 'Krótki pisk opony przy zerwaniu i ostrym hamowaniu'),
    'tarcza': (4, lambda i: zanik(razem((wez(f'{I}impactMetal_medium_00{i}', 1.3), .8, 0), (wez(f'{I}impactPlate_light_00{i}'), .5, .01)), .1), 'Zderzenie dwóch hulajnóg'),
    'mija': (4, lambda i: zanik(pasmo(wez(('whoosh-fast-medium', 'whoosh-fast-hard', 'whoosh-medium-medium', 'whoosh-medium-hard')[i], .85), 90), .1, .01), 'Świst mijanego słupa, auta, człowieka'),
    'turbo': (2, lambda i: zanik(razem((wez(('whoosh-medium-hard', 'whoosh-slow-hard')[i], .8), 1, 0), (pasmo(wez('digital-power-up', 1 + .1 * i), 150), .45, 0)), .3), 'Start turbo'),
    'wydech': (3, lambda i: zanik(pasmo(wez(f'{O}breath-1', (.42, .5, .37)[i]), 200, 3800), .3, .03), 'Wydech po buchu'),
    'oj': (2, lambda i: zanik(wez(f'{S}gasp-{i + 1}'), .08), 'Zaskoczony przechodzień'),
    'konfetti': (1, lambda i: zanik(razem((wez('celebration-popper'), 1, 0), (wez('celebration-popper', .9), .7, .22), (wez('celebration-confetti'), .6, .1)), .3), 'Konfetti na mecie'),
    'brawa': (1, lambda i: zanik(razem((pasmo(wez(f'{O}applause-1', 1, 1, 7.5), 120), 1, 0), (pasmo(wez(f'{O}crowd-1', 1, 2, 8.5), 200, 2600), .6, 0)), 2.4, .25), 'Brawa na mecie'),
}
LOOPS = {
    'pisk': (lambda: petla(pasmo(wez(f'{S}tire_skid-4', 1.35, 1.6, 4.4), 350), 4, .6), 'Opona w poślizgu', {'v': 9}),
    'serce': (lambda: np.pad(razem((pasmo(wez(f'{O}heartbeat-1', 1.45), 0, 500), 1, 0)), (0, int(.3 * SR))), 'Serce w fazie', {}),
    'tlum': (lambda: petla(pasmo(wez(f'{O}crowd-1', 1, .5, 14), 180, 2200), 9, 1.4), 'Gwar przy starcie i mecie', {}),
}
def zapisz(nazwa, x): subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-map_metadata', '-1', '-c:a', 'libmp3lame', '-b:a', '96k', f'{ROOT}/public/snd/{nazwa}'], input=x.astype(np.float32).tobytes(), check=True)
spis, opis = {}, {}
for k, (n, f, co) in HITS.items():
    teraz = k; l = []
    for i in range(n): x = pasmo(f(i), DOL[k]) if k in DOL else f(i); zapisz(f'wyscig-{k}-{i + 1}.mp3', x / np.abs(x).max() * .9); l.append(f'wyscig-{k}-{i + 1}.mp3')
    spis[f'w:{k}'] = {'list': l}; opis[k] = co
for k, (f, co, wiecej) in LOOPS.items():
    teraz = k; x = f(); x = np.clip(x * .16 / np.sqrt((x ** 2).mean()), -.95, .95); zapisz(f'wyscig-{k}.mp3', np.concatenate([x[-int(LEAD * SR):], x, x[:int(.4 * SR)]])); spis[f'w:{k}'] = {'list': [f'wyscig-{k}.mp3'], 'dl': round(len(x) / SR, 4), **wiecej}; opis[k] = co + ' (pętla)'
with open(f'{ROOT}/src/misje/wyscig/nagrania.js', 'w') as f: f.write('// Nagrania wyścigu, wczytywane dopiero przed startem. Plik tworzy scripts/wyscig/dzwieki.py; źródła: docs/dzwieki-wyscig.md.\nexport const NAGRANIA = {\n' + ''.join(f"  '{k}': {json.dumps(v)},\n" for k, v in spis.items()) + '};\n')
ZR = {'freesound': 'Freesound (zbiór FSD50K, tylko klipy CC0)', 'opengameart': 'OpenGameArt'}
def skad(p): return ZR.get(p.split('/')[0], 'Kenney') if '/' in p else 'SFX Kit, Wyzowl'
with open(f'{ROOT}/docs/dzwieki-wyscig.md', 'w') as f:
    f.write('# Dźwięki wyścigu na hulajnogach\n\nTabelę tworzy `scripts/wyscig/dzwieki.py`. Wszystkie nagrania mają licencję [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/), pobrano je 29 grudnia 2026 z dwóch paczek npm:\n\n- [`game-sound-effects`](https://www.npmjs.com/package/game-sound-effects): nagrania Kenneya, OpenGameArt i Freesound. Autorów pojedynczych plików wymienia `more-sounds.json` w repozytorium paczki.\n- [`@fastmotion/sfx`](https://www.npmjs.com/package/@fastmotion/sfx): SFX Kit firmy Wyzowl.\n\nSilnik w kole jest syntezowany, bo wolnego nagrania hulajnogi elektrycznej nie znaleziono. Wiatr, opony, dzwonek, klaksony, gołębie i silniki aut to nagrania miasta z `dzwieki-zrodla.md`.\n\n| Dźwięk | Nazwa | Plików | Z czego złożony |\n|---|---|---|---|\n')
    for k in opis: f.write(f"| {opis[k]} | `w:{k}` | {len(spis['w:' + k]['list'])} | {'; '.join(f'{z}: ' + ', '.join(sorted({p.split('/')[-1] for p in uzyte[k] if skad(p) == z})) for z in sorted({skad(p) for p in uzyte[k]}))} |\n")
