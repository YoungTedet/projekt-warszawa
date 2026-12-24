"""Wycina dźwięki miasta z wolnych nagrań (docs/dzwieki-zrodla.md) i zapisuje je w public/snd oraz src/audio/files.js.
Źródła leżą poza gitem w robocze/dzwiek/nagrania. Wymaga ffmpeg i numpy: python3 scripts/nagrania.py [nazwa…]"""
import json, subprocess, sys, glob, os
import numpy as np

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC, OUT, SR, LEAD = ROOT + '/robocze/dzwiek/nagrania/', ROOT + '/public/snd/', 44100, 0.1
rng = np.random.default_rng(7)
cache = {}

def load(path):
    p = sorted(q for q in glob.glob(SRC + path) if not q.endswith('.json'))
    if not p: raise SystemExit('brak źródła ' + path)
    if p[0] not in cache:
        raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', p[0], '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
        cache[p[0]] = np.frombuffer(raw, np.float32).astype(float)
    return cache[p[0]]

def band(x, lo=0, hi=0):
    """Łagodny filtr górno- i dolnoprzepustowy bez przesunięcia fazy."""
    n = len(x); F = np.fft.rfft(np.pad(x, (0, SR // 2))); f = np.maximum(np.fft.rfftfreq(n + SR // 2, 1 / SR), 1)
    if lo: F *= 1 / np.sqrt(1 + (lo / f) ** 6)
    if hi: F *= 1 / np.sqrt(1 + (f / hi) ** 6)
    return np.fft.irfft(F, n + SR // 2)[:n]

def cut(path, a, b, lo=60, hi=0, up=0.004, down=0.03):
    x = band(load(path)[max(0, int((a - 0.2) * SR)):int((b + 0.2) * SR)], lo, hi); o = int(min(a, 0.2) * SR); x = x[o:o + int((b - a) * SR)].copy()
    u, d = max(1, int(up * SR)), max(1, int(down * SR)); x[:u] *= np.linspace(0, 1, u); x[-d:] *= np.linspace(1, 0, d) ** 2
    return x

def grains(path, spans, time=8, size=0.9, lo=60, hi=0):
    """Pętla bez szwu: losowe wycinki spokojnego fragmentu nagrania nakładane na siebie po okręgu."""
    parts = [band(load(path)[int(a * SR):int(b * SR)], lo, hi) for a, b in spans]
    level = np.mean([np.sqrt((p ** 2).mean()) for p in parts]); n, hop = int(size * SR), int(size * SR / 2); m = round(time * SR / hop); y = np.zeros(m * hop); w = np.sin(np.pi * (np.arange(n) + 0.5) / n); last = -1
    for i in range(m):
        p = parts[i % len(parts)]
        for _ in range(9):
            s = int(rng.integers(0, max(1, len(p) - n)))
            if abs(s - last) > n * 0.35: break
        last = s; g = p[s:s + n]; g = np.pad(g, (0, n - len(g))); g = g * min(2.5, level / (np.sqrt((g ** 2).mean()) + 1e-9)) ** 0.7
        y[(i * hop + np.arange(n)) % len(y)] += g * w
    return y

def onsets(x, count, length, rise=16, gap=0.28):
    """Najczystsze pojedyncze uderzenia: głośny początek, cisza przed i długi odstęp do następnego."""
    n = SR // 200; y = band(x, 120); m = len(y) // n; d = 20 * np.log10(np.sqrt((y[:m * n].reshape(m, n) ** 2).mean(1)) + 1e-6); found = []; i = 24
    while i < m - 90:
        floor = np.median(d[i - 20:i - 2])
        if d[i] - floor > 12:
            p = i + int(np.argmax(d[i:i + 12])); k = next((k for k in range(p + 30, min(m, p + 160)) if d[k] > d[p] - 9), p + 160)
            if d[p] - floor > rise and (k - i) * 0.005 > gap: found.append((d[p] - floor + 20 * min(0.5, (k - i) * 0.005), (i - 1) * n, min(length, (k - i) * 0.005 - 0.02)))
            i = p + 40
        else: i += 1
    found = sorted(found, reverse=True)[:count]; return [(a / SR, a / SR + t) for _, a, t in sorted(found, key=lambda q: q[1])]

def steps(path, count, length=0.34, **o):
    return [cut(path, max(0, a - 0.004), b, lo=90, up=0.002, down=0.14) for a, b in onsets(load(path), count, length, **o)]

T, F, B, P = 'tramwaj-', 'usc-kroki/', 'wws-autobus/*', 'usc-pojazdy/'
LOOPS = {
    'tramwaj:stary': lambda: grains(T + 'frankfurt/*', [(36.9, 39.3)], 7, 1.1),
    'tramwaj:nowy': lambda: grains(T + 'brest/*', [(15.4, 19.0)], 7, 1.2),
    'tramwaj:daleko': lambda: grains(T + 'frankfurt/*', [(29.5, 35.5)], 8, 1.4, lo=120),
    'tramwaj:luk': lambda: grains(T + 'poczdam/*', [(211.4, 216.2)], 7, 1.6, lo=420),
    'tramwaj:hamulec': lambda: grains(T + 'praga/*', [(2.5, 9.5)], 6, 1.4, lo=250),
    'auto:1': lambda: grains('ruch-kopenhaga/*', [(78.0, 80.0)], 5, 0.6),
    'auto:2': lambda: grains(P + '*Car_by*', [(4.3, 6.8)], 5, 0.7),
    'auto:3': lambda: grains(P + '*Citroen*', [(8.3, 11.0)], 5, 0.7),
    'dostawczy': lambda: grains(P + '*Van*', [(10.2, 13.8)], 6, 0.9),
    'autobus:stoi': lambda: grains(B + 'engine*', [(14.5, 22.5)], 6, 1.2, lo=45),
    'walizka': lambda: grains('walizka-erfurt/*3.flac', [(103.0, 109.0)], 6, 1.5, lo=380),
    'wroble': lambda: grains('wroble/*', [(60, 86)], 16, 4, lo=1100),
    'ulica': lambda: grains('ruch-berlin2/*', [(86, 104)], 18, 5),
    'woda': lambda: grains('fontanna-warszawa/*', [(10, 30)], 10, 2, lo=150),
}
K = 'wws-klaksony/*'
HITS = {
    'klakson': lambda: [cut(K + 'NSU*', 0.29, 0.81), cut(K + 'NSU*', 2.85, 3.53), cut(K + 'NSU*', 13.22, 14.44), cut(K + 'CITROEN*', 2.73, 3.27), cut(K + 'CITROEN*', 13.51, 14.33), cut(K + 'Horn.wav', 0.53, 0.84), cut(K + 'Horn.wav', 1.92, 2.3), cut('usc-klaksony/R12-45*', 0.27, 1.57), cut('usc-klaksony/R04-22*', 0.4, 1.35)],
    'klaksonBus': lambda: [cut(B + 'horn*', a, b) for a, b in [(0.42, 1.57), (4.72, 5.55), (11.41, 11.74), (3.97, 4.6), (12.0, 13.46)]],
    'klaksonDaleko': lambda: [cut(P + '*jam*', 2.0, 7.0, up=0.3, down=0.6), cut(P + '*jam*', 12.0, 14.2, up=0.1, down=0.4), cut(P + '*drive_by_with_horn*', 5.0, 11.0, up=0.5, down=0.8), cut('usc-klaksony/R12-48*', 0.6, 4.6, down=0.5)],
    'syrena': lambda: [cut(K + 'Police*', 0.1, 15.6, up=4, down=6), cut(P + '*siren*', 0.2, 8.9, up=0.5, down=0.6)],
    'dzwonekTramwaju': lambda: [cut('usc-klaksony/R04-39*', 0.27, 3.4, down=0.4)],
    'stukot': lambda: [cut(T + 'berlin/*', max(0, a - 0.01), a + 0.42, lo=70, down=0.25) for a, _ in onsets(load(T + 'berlin/*')[:int(60 * SR)], 7, 0.4, rise=9, gap=0.1)],
    'drzwiTramwaju': lambda: [cut('wws-tramwaj/*Type4Ntramdoors*', 0.6, 2.75, down=0.3), cut('wws-tramwaj/*Type4Ntramdoors*', 5.3, 8.1, down=0.3)],
    'drzwiAutobusu': lambda: [cut(B + 'door*', a, b, down=0.3) for a, b in [(0.35, 3.95), (6.05, 9.6), (16.15, 19.9)]],
    'autobus:rusza': lambda: [cut(B + 'engine*', a, b, lo=45, up=0.4, down=1.6) for a, b in [(26.3, 33.5), (52.5, 59.5)]],
    'przechodzien:twardy': lambda: steps(F + 'R10-53*', 5) + steps(F + 'R10-55*', 5) + steps(F + 'R27-45*', 4),
    'przechodzien:miekki': lambda: steps(F + 'R11-07*', 8, 0.28) + steps(F + 'R10-05*', 5, 0.28),
    'przechodzien:obcas': lambda: steps(F + 'R10-19*', 7, 0.3) + steps(F + 'R11-35*', 7, 0.26),
    'dzwonek': lambda: [cut('dzwonki/Bell-ring*', 0.03, 1.6, lo=500, down=0.6), cut('dzwonki/Bicycle-bell-1*', 0, 1.35, lo=500, down=0.3), cut('dzwonki/Bicycle-bell-3*', 0.03, 0.78, lo=500, down=0.2), cut('dzwonki/Bsum*', 0.05, 1.75, lo=500, down=0.3), cut('usc-klaksony/R04-61*', 0.3, 2.2, lo=500, down=0.3)],
    'golebieStart': lambda: [cut('golebie/*', 52.7, 54.6, lo=250, up=0.05, down=0.5), cut('golebie/*', 58.9, 61.2, lo=250, up=0.05, down=0.6)],
}

def save(name, x):
    os.makedirs(OUT, exist_ok=True); subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-map_metadata', '-1', '-c:a', 'libmp3lame', '-b:a', '96k', OUT + name], input=x.astype(np.float32).tobytes(), check=True)

only, files = sys.argv[1:], {}
listing = ROOT + '/scripts/nagrania.json'
if os.path.exists(listing): files = json.load(open(listing))
for name, make in {**LOOPS, **HITS}.items():
    if only and name not in only: continue
    base, x = name.replace(':', '-'), make()
    if name in LOOPS:
        x = x * 0.16 / np.sqrt((x ** 2).mean()); a = np.abs(x); x = np.where(a > 0.6, np.sign(x) * (0.6 + 0.36 * np.tanh((a - 0.6) / 0.36)), x)
        save(base + '.mp3', np.concatenate([x[-int(LEAD * SR):], x, x[:int(0.4 * SR)]])); files[name] = {'list': [base + '.mp3'], 'dl': round(len(x) / SR, 4)}
    else:
        for i, y in enumerate(x): save(f'{base}-{i + 1}.mp3', y * 0.9 / np.abs(y).max())
        files[name] = {'list': [f'{base}-{i + 1}.mp3' for i in range(len(x))]}
    print(name, len(files[name]['list']), files[name].get('dl', ''))
json.dump(files, open(listing, 'w'), indent=1)
with open(ROOT + '/src/audio/files.js', 'w') as f:
    f.write("// Nagrania z public/snd. Plik tworzy scripts/nagrania.py; źródła i licencje: docs/dzwieki-zrodla.md.\n// nazwa → { list: pliki, dl: długość pętli w s (plik ma 0,1 s zapasu na początku), gain, v: prędkość w m/s, przy której nagrano pętlę }\nexport const FILES = {\n" + ''.join(f"  '{k}': {json.dumps(v)},\n" for k, v in files.items()) + '};\n')
