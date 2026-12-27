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

def crowd(path, spans, time, size, lo=90, hi=1700, layers=3):
    """Gwar bez zrozumiałych słów: kilka warstw z różnych chwil nagrania naraz i bez wysokich tonów, na których opierają się głoski."""
    return sum(np.roll(grains(path, spans, time, size, lo, hi), int(k * time * SR / layers)) for k in range(layers)) / layers ** 0.5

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

def clean(path, count, length=0.34, skip=(), rise=12, gap=0.24, every=(0, 1), lo=70, hi=0, down=0.16):
    """Pojedyncze kroki z pominięciem miejsc z zapowiedzią lektora (skip: pary sekund); every = (od którego, co ile) dzieli jedno nagranie na dwa zestawy."""
    x = load(path).copy()
    for a, b in skip: x[int(a * SR):int(b * SR)] = 0
    spots = [q for q in onsets(x, 60, length, rise, gap) if not any(a - 0.4 < q[0] < b + 0.4 for a, b in skip)][every[0]::every[1]]
    k = max(1, len(spots) // count); return [cut(path, max(0, a - 0.004), b, lo=lo, hi=hi, up=0.002, down=min(down, (b - a) * 0.6)) for a, b in spots[::k][:count]]

def even(x):
    """Kroki jednej osoby: różnica głośności między nagranymi krokami (mikrofon stał w miejscu) maleje do jednej czwartej."""
    e = [np.sqrt((band(y, 300) ** 2).sum()) for y in x]; y = [q * (min(e) / k) ** 0.75 for q, k in zip(x, e)]; top = max(np.abs(q).max() for q in y); return [q / top for q in y]

def both(x, y, late):
    """Dwie stopy prawie razem: drugi krok spóźniony o `late` sekund."""
    d = int(late * SR); o = np.zeros(max(len(x), len(y) + d)); o[:len(x)] += x / np.abs(x).max(); o[d:d + len(y)] += 0.8 * y / np.abs(y).max(); return o

def scuffs(path, count, length=0.3, lo=250):
    """Najbardziej szumiące pojedyncze szurnięcia: wzgórek głośności z dołkami po bokach, bez pisku i mowy."""
    x = load(path); n = SR // 50; y = band(x, lo); m = len(y) // n; d = 20 * np.log10(np.sqrt((y[:m * n].reshape(m, n) ** 2).mean(1)) + 1e-6); found = []
    for i in range(8, m - 14):
        if d[i] < d[i - 4:i + 5].max(): continue
        a = i - int(np.argmin(d[i:i - 8:-1])); b = i + int(np.argmin(d[i:i + 14]))
        if min(d[i] - d[a], d[i] - d[b]) < 5 or b - a < 5: continue
        w = y[a * n:b * n]; h = np.abs(np.fft.rfft(w * np.hanning(len(w)))) ** 2; f = np.fft.rfftfreq(len(w), 1 / SR); k = max(3, int(300 / f[1])); q = (f > 300) & (f < 6000)
        found.append((10 * np.log10((h / (np.convolve(h, np.ones(k) / k, 'same') + 1e-12))[q].max()), a * n / SR, min(length, (b - a) * n / SR)))
    found = sorted(found)[:count]; return [cut(path, a, a + t, lo=lo, up=0.012, down=min(0.12, t * 0.5)) for _, a, t in sorted(found, key=lambda q: q[1])]

D, M1, M2 = 'usc-rozne/', 'deska-marsylia-blisko/*', 'deska-marsylia-pociagi/*'
def strike(path, a, b, length, lo=60, down=0.4):
    """Wycinek zaczynający się dokładnie w chwili uderzenia, które leży gdzieś między a i b."""
    n = SR // 200; y = band(load(path)[int(a * SR):int(b * SR)], 120); d = 20 * np.log10(np.sqrt((y[:len(y) // n * n].reshape(-1, n) ** 2).mean(1)) + 1e-6)
    t = a + int(np.argmax(d > d.max() - 9)) * n / SR - 0.006; return cut(path, t, t + length, lo=lo, up=0.003, down=down)

def board(spots, length=0.3, lo=110, hi=0):
    """Uderzenia deski z nagrań ze skateparków: (plik, początek w s). Wygaszanie chowa tło miejsca."""
    return [cut(p, a - 0.004, a + length, lo=lo, hi=hi, up=0.002, down=length * 0.75) for p, a in spots]

T, F, B, P = 'tramwaj-', 'usc-kroki/', 'wws-autobus/*', 'usc-pojazdy/'
Q, A, S = 'usc-auta/', 'commons-auta/', 'bsb/bsb-'
LOOPS = {
    'tramwaj:stary': lambda: grains(T + 'frankfurt/*', [(36.9, 39.3)], 7, 1.1),
    'tramwaj:nowy': lambda: grains(T + 'brest/*', [(15.4, 19.0)], 7, 1.2),
    'tramwaj:daleko': lambda: grains(T + 'frankfurt/*', [(29.5, 35.5)], 8, 1.4, lo=120),
    'tramwaj:luk': lambda: grains(T + 'poczdam/*', [(211.4, 216.2)], 7, 1.6, lo=420),
    'tramwaj:hamulec': lambda: grains(T + 'praga/*', [(2.5, 9.5)], 6, 1.4, lo=250),
    'auto:1': lambda: grains('ruch-kopenhaga/*', [(78.0, 80.0)], 5, 0.6),
    'auto:2': lambda: grains(P + '*Car_by*', [(4.3, 6.8)], 5, 0.7),
    'auto:3': lambda: grains(P + '*Citroen*', [(8.3, 11.0)], 5, 0.7),
    'auto:4': lambda: grains(Q + 'Red_Library_Cars*/R03-10*', [(9.0, 12.4)], 5, 0.8),
    'auto:5': lambda: grains(Q + 'Red_Library_Cars*/R03-50*', [(10.4, 12.4)], 5, 0.7),
    'auto:stoi': lambda: grains(Q + 'SSE*/VEHCar_Car_engine_start*', [(56.0, 84.0)], 7, 1.4, lo=45),
    'budowa': lambda: grains(A + 'Construction.ogg', [(70.0, 118.0)], 20, 5, lo=70),
    'restauracja': lambda: crowd(S + '3376*', [(6.0, 55.0), (96.0, 152.0)], 24, 1.6),
    'kawiarnia': lambda: crowd(S + '2561*', [(4.0, 28.0), (33.0, 118.0), (150.0, 236.0)], 24, 1.6),
    'deptak': lambda: crowd(S + '0526*', [(3.0, 88.0)], 24, 1.8, hi=1900),
    'skrzyzowanie': lambda: grains(S + '3031*', [(3.0, 88.0), (99.0, 168.0)], 24, 6, lo=45),
    'skatepark': lambda: grains(S + '3544*', [(3.0, 90.0)], 36, 8, lo=90),
    'dostawczy': lambda: grains(P + '*Van*', [(10.2, 13.8)], 6, 0.9),
    'autobus:stoi': lambda: grains(B + 'engine*', [(14.5, 22.5)], 6, 1.2, lo=45),
    'walizka': lambda: grains('walizka-erfurt/*3.flac', [(103.0, 109.0)], 6, 1.5, lo=380),
    'wroble': lambda: grains('wroble/*', [(60, 86)], 16, 4, lo=1100),
    'ulica': lambda: grains('ruch-berlin2/*', [(86, 104)], 18, 5),
    'toczenie:beton': lambda: grains(M1, [(275.4, 276.6), (85.6, 86.8), (208.0, 209.2), (17.8, 19.0)], 7, 0.5, lo=70),
    'toczenie:granit': lambda: grains(M1, [(85.6, 86.8), (208.0, 209.2)], 6, 0.6, lo=70),
    'toczenie:asfalt': lambda: grains('deska-boulder/*', [(150.95, 152.55), (140.2, 141.8), (147.8, 149.4), (143.65, 145.25)], 7, 0.7, lo=120),
    'metro:jazda': lambda: grains('metro-wws/WWS_Metro.ogg', [(16.5, 23.0)], 8, 1.4, lo=40),
    'metro:stoi': lambda: grains('metro-kabaty/*', [(37.0, 50.0)], 8, 1.6, lo=50),
    'schody': lambda: grains('metro-wws/WWS_Escalator.ogg', [(2.0, 38.0)], 12, 2.5, lo=50),
    'pociag:jazda': lambda: grains('dworzec-peron/*', [(15.0, 22.0)], 8, 1.5, lo=45),
    'pociag:hamulec': lambda: grains('dworzec-peron/*', [(24.5, 29.4)], 6, 1.3, lo=1500),
    'wiatr': lambda: grains(D + 'WIND_Steady*', [(1.0, 15.4)], 11, 2.5, lo=70),
    'liscie': lambda: grains('ap-13863_30109/*', [(88.0, 116.0)], 14, 3, lo=300),
    'opony': lambda: grains('ap-68329_79118/*', [(65.0, 82.0)], 10, 2.5, lo=350),
    'woda': lambda: grains('fontanna-warszawa/*', [(10, 30)], 10, 2, lo=150),
}
K = 'wws-klaksony/*'
J, G, X = 'usc-kroki2/', 'usc-kawiarnia/', [(0, 2.4)]  # kroki gracza: nagrania studyjne zaczynają się zapowiedzią lektora
HITS = {
    'krok:plyty': lambda: clean(J + 'R11-06*', 8, skip=[(0, 1), (2.6, 4.4)]),
    'krok:asfalt': lambda: clean(J + 'R10-48*', 6),
    'krok:kostka': lambda: clean(F + 'R10-39*', 8, rise=10),
    'krok:granit': lambda: clean(F + 'R10-50*', 8),
    'krok:drewno': lambda: clean(J + 'R19-07*', 8, skip=[(0, 1), (9.5, 12.3), (18.7, 22.3)]),
    'krok:trawa': lambda: clean(J + 'R11-22*', 6, 0.4, skip=[(0, 3.3)], rise=9, down=0.2),
    'krok:metal': lambda: clean(J + 'R10-56*', 8, 0.42, down=0.25),
    'bieg:plyty': lambda: clean(J + 'R11-09*', 7, skip=X, rise=9, gap=0.18, every=(0, 2)),
    'bieg:asfalt': lambda: clean(J + 'R11-09*', 7, skip=X, rise=9, gap=0.18, every=(1, 2)),
    'bieg:drewno': lambda: clean(J + 'R11-08*', 8, skip=X, rise=9, gap=0.18),
    'bieg:trawa': lambda: clean(J + 'R10-18*', 6, 0.36, rise=8, gap=0.18),
    'zeskok': lambda: [both(a, b, t) for a, b, t in zip(clean(J + 'R11-09*', 5, skip=X, rise=9, gap=0.18, lo=45), clean(J + 'R11-08*', 5, skip=X, rise=9, gap=0.18, lo=45), (0.012, 0.028, 0.019, 0.034, 0.009))],
    'odbicie': lambda: clean(J + 'R10-48*', 4, 0.2, down=0.12, every=(1, 1)),
    'gruchanie': lambda: [cut(D + 'R01-28*', a, b, lo=150, up=0.02, down=0.12) for a, b in ((3.35, 5.4), (5.85, 8.1), (8.55, 10.4), (12.05, 13.9))],
    'krzeslo': lambda: [cut(G + 'R21-40a*', a, b, lo=120, up=0.03, down=0.2) for a, b in ((4.2, 5.05), (10.95, 11.7), (13.1, 13.8))],
    'naczynia': lambda: [strike(G + 'R19-11*', a, b, 0.4, lo=120, down=0.25) for a, b in ((5.3, 5.8), (7.1, 7.6), (11.2, 11.8), (12.6, 13.2))] + clean(G + 'R17-08*', 6, 0.45, skip=[(2.4, 4.5)], lo=200, down=0.25) + clean(G + 'R16-12*', 4, 0.4, lo=200, down=0.22),
    'metro:odjazd': lambda: [cut('metro-wws/WWS_Metro.ogg', 47.0, 58.0, lo=45, up=0.6, down=4)],
    # Sygnał i trzask zamykanych drzwi: stary skład na stacji Centrum oraz piski nowszego składu nagrane w wagonie (bez dudnienia).
    'sygnalMetra:seria81': lambda: [cut('metro-centrum-drzwi/*', 0.15, 5.6, lo=110, up=0.05, down=0.5)],
    'sygnalMetra': lambda: [cut('metro-wagon-sygnal/*', 53.1, 57.05, lo=1500, up=0.01, down=0.08)],
    'drzwiPociagu': lambda: [cut('metro-kabaty/*', 51.9, 53.8, lo=90, up=0.03, down=0.5), cut('metro-kabaty/*', 64.4, 66.6, lo=90, up=0.03, down=0.6)],
    'drzwiWindy': lambda: [cut('usc-rozne/MACHElev*', 0.4, 4.4, lo=70, up=0.02, down=0.5)],
    'pop': lambda: board([(M1, 151.959), (M1, 213.688), (M1, 293.731), (M1, 60.556), (M1, 65.823), (M2, 284.896), (M2, 616.718), (M2, 436.482)], 0.26),
    'land': lambda: board([(M1, 152.572), (M1, 214.280), (M1, 294.359), (M1, 61.691), (M1, 233.544), (M1, 298.255), (M2, 285.389), (M2, 617.247), ('deska-montreal/*', 486.623)], 0.34),
    'catch': lambda: board([('deska-antwerpia/*', 84.542), ('deska-antwerpia/*', 73.692), (M2, 250.544)], 0.14, lo=200),
    'clatter': lambda: [cut('deska-antwerpia/*', 16.785, 17.56, lo=110, up=0.002, down=0.25), cut('usc-szur/WOOD*', 0, 0.8, lo=90, up=0.002, down=0.4), cut(M1, 298.25, 298.95, lo=110, up=0.002, down=0.35)],
    'thud': lambda: [cut(D + 'R15-19*', a, b, lo=40, hi=900, up=0.004, down=0.25) for a, b in ((1.85, 2.2), (2.55, 3.0), (6.15, 6.5))],
    'bail': lambda: [strike(D + 'FGHT*', a, b, 0.7) for a, b in ((4.25, 4.9), (8.05, 8.7), (15.9, 16.5), (18.35, 19.0))],
    'push': lambda: scuffs('usc-szur/R23-04*', 7, 0.3),
    'brush': lambda: scuffs('usc-szur/R19-01*', 5, 0.34, 300)[1:],
    'klakson': lambda: [cut(K + 'NSU*', 0.29, 0.81), cut(K + 'NSU*', 2.85, 3.53), cut(K + 'NSU*', 13.22, 14.44), cut(K + 'CITROEN*', 2.73, 3.27), cut(K + 'CITROEN*', 13.51, 14.33), cut(K + 'Horn.wav', 0.53, 0.84), cut(K + 'Horn.wav', 1.92, 2.3), cut('usc-klaksony/R12-45*', 0.27, 1.57), cut('usc-klaksony/R04-22*', 0.4, 1.35)],
    'klaksonBus': lambda: [cut(B + 'horn*', a, b) for a, b in [(0.42, 1.57), (4.72, 5.55), (11.41, 11.74), (3.97, 4.6), (12.0, 13.46)]],
    'klaksonDaleko': lambda: [cut(P + '*jam*', 2.0, 7.0, up=0.3, down=0.6), cut(P + '*jam*', 12.0, 14.2, up=0.1, down=0.4), cut(P + '*drive_by_with_horn*', 5.0, 11.0, up=0.5, down=0.8), cut('usc-klaksony/R12-48*', 0.6, 4.6, down=0.5)],
    'syrena': lambda: [cut(K + 'Police*', 0.1, 15.6, up=4, down=6), cut(P + '*siren*', 0.2, 8.9, up=0.5, down=0.6), cut('ap-28673_33035/*', 34.0, 52.0, lo=300, up=4, down=6)],
    'dzwonekTramwaju': lambda: [cut('usc-klaksony/R04-39*', 0.27, 3.4, down=0.4)],
    'stukot': lambda: [cut(T + 'berlin/*', max(0, a - 0.01), a + 0.42, lo=70, down=0.25) for a, _ in onsets(load(T + 'berlin/*')[:int(60 * SR)], 7, 0.4, rise=9, gap=0.1)],
    'drzwiTramwaju': lambda: [cut('wws-tramwaj/*Type4Ntramdoors*', 0.6, 2.75, down=0.3), cut('wws-tramwaj/*Type4Ntramdoors*', 5.3, 8.1, down=0.3)],
    'drzwiAutobusu': lambda: [cut(B + 'door*', a, b, down=0.3) for a, b in [(0.35, 3.95), (6.05, 9.6), (16.15, 19.9)]],
    'autobus:rusza': lambda: [cut(B + 'engine*', a, b, lo=45, up=0.4, down=1.6) for a, b in [(26.3, 33.5), (52.5, 59.5)]],
    'auto:rusza': lambda: [cut(A + '255122*', 9.6, 16.4, lo=50, up=0.5, down=3), cut(Q + 'Red_Library_Cars*/R03-17*', 4.4, 9.0, lo=50, up=0.4, down=1.8), cut(Q + 'Red_Library_Cars*/R03-17*', 13.0, 18.2, lo=50, up=0.4, down=2)],
    'hamulec': lambda: [cut(Q + 'Red_Library_Cars*/R04-08*', 7.95, 8.75, lo=1500, up=0.12, down=0.3), cut(Q + 'SSE*/VEHSkid_Car_drives_in*', 9.3, 10.35, lo=1500, up=0.15, down=0.3), cut(A + 'Auto_jede*', 4.3, 5.8, lo=1800, up=0.2, down=0.4)],
    'pisk': lambda: [cut(Q + 'Red_Library_Cars*/R04-05*', 10.5, 12.4, lo=400, up=0.08, down=0.3)],
    'drzwiAuta': lambda: [strike(Q + 'SSE*/VEHDoor*', 2.1, 2.7, 0.7), strike(Q + 'SSE*/VEHDoor*', 8.1, 8.6, 0.6), strike(Q + 'Red_Library_Cars*/R03-17*', 1.5, 1.9, 0.5)],
    'motocykl': lambda: [cut(Q + 'SSE*/VEHMoto_Yamaha*', 4.0, 17.0, up=2, down=4), cut(Q + 'Red_Library_Motorcycles/R16-50*', 5.0, 20.0, up=3, down=3), cut(S + '0906*', 0.3, 9.1, up=1, down=2)],
    'smieciarka': lambda: [cut(S + '3578*', 14.0, 34.0, lo=45, up=4, down=6), cut(S + '3578*', 78.0, 94.0, lo=45, up=3, down=5)],
    'skuter': lambda: [cut(Q + 'SSE*/VEHMoto_Vespa*', 9.0, 26.0, up=2.5, down=4), cut(Q + 'SSE*/VEHMoto_Vespa*', 27.8, 41.0, up=1, down=4)],
    'szczek:duzy': lambda: [cut('usc-psy/R29-51*', a, b, lo=120, down=0.25) for a, b in [(0.7, 1.1), (24.55, 26.1)]],
    'szczek': lambda: [cut('usc-psy/R01-53*', a, b, lo=180, down=0.25) for a, b in [(0.5, 1.45), (3.3, 4.0), (4.2, 4.75), (8.3, 9.5)]] + [cut('usc-psy/R29-50*', a, b, lo=180, down=0.25) for a, b in [(1.05, 1.75), (4.6, 6.1)]],
    'szczek:maly': lambda: [cut('usc-psy/R29-52*', a, b, lo=220, down=0.25) for a, b in [(0.0, 0.8), (2.6, 3.4), (4.3, 4.75), (7.3, 8.2)]],
    'wrona': lambda: [cut('ogrod-saski-wrony/*', 74.6, 79.4, lo=500, up=0.1, down=0.5)],
    'dzwony': lambda: [cut('krakowskie-dzwony/*', 14.0, 52.0, lo=300, hi=5000, up=4, down=8)],
    'mlot': lambda: [cut(Q + 'SSE*/TOOLPneu_Pneumatic*', a, b, up=0.05, down=0.25) for a, b in [(3.5, 6.4), (7.3, 10.1), (14.6, 17.6)]],
    'cofanie': lambda: [cut(A + 'Back-up*', 1.9, 4.6, lo=900, hi=4000, up=0.05, down=0.1)],
    'przechodzien:twardy': lambda: steps(F + 'R10-53*', 5) + steps(F + 'R10-55*', 5) + steps(F + 'R27-45*', 4),
    'przechodzien:miekki': lambda: steps(F + 'R11-07*', 8, 0.28) + steps(F + 'R10-05*', 5, 0.28),
    'przechodzien:obcas': lambda: steps(F + 'R10-19*', 7, 0.3) + steps(F + 'R11-35*', 7, 0.26),
    'dzwonek': lambda: [cut('dzwonki/Bell-ring*', 0.03, 1.6, lo=500, down=0.6), cut('dzwonki/Bicycle-bell-1*', 0, 1.35, lo=500, down=0.3), cut('dzwonki/Bicycle-bell-3*', 0.03, 0.78, lo=500, down=0.2), cut('dzwonki/Bsum*', 0.05, 1.75, lo=500, down=0.3), cut('usc-klaksony/R04-61*', 0.3, 2.2, lo=500, down=0.3)],
    'kaluza:kola': lambda: [cut('kaluze/baradari/splash/splash1*', 0.08, 0.86, lo=120, up=0.02, down=0.35), cut('kaluze/baradari/splash/splash2*', 0.03, 1.0, lo=120, up=0.02, down=0.45), cut('kaluze/rubberduck/splash_13*', 0.0, 0.56, lo=120, up=0.01, down=0.2), cut('kaluze/rubberduck/splash_08*', 0.05, 0.6, lo=120, up=0.01, down=0.25)],
    'kaluza:krok': lambda: [cut('kaluze/frankie/sfx_step_water_l*', 0, 0.5, lo=120, up=0.002, down=0.3), cut('kaluze/frankie/sfx_step_water_r*', 0, 0.5, lo=120, up=0.002, down=0.3), cut('kaluze/rubberduck/splash_02*', 0.0, 0.5, lo=120, up=0.002, down=0.2)],
    'golebieStart': lambda: [cut('golebie/*', 52.7, 54.6, lo=250, up=0.05, down=0.5), cut('golebie/*', 58.9, 61.2, lo=250, up=0.05, down=0.6)],
}

def save(name, x):
    os.makedirs(OUT, exist_ok=True); subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-map_metadata', '-1', '-c:a', 'libmp3lame', '-b:a', '96k', OUT + name], input=x.astype(np.float32).tobytes(), check=True)

# Prędkość przejazdu w nagraniach toczenia nie jest znana: 5 m/s to szacunek. Głośność (gain) dobrana pomiarem do poprzednich dźwięków.
MORE = {**{k: {'v': 5, 'gain': 1.0} for k in ('toczenie:beton', 'toczenie:granit', 'toczenie:asfalt')},
    'pop': {'gain': 1.15}, 'land': {'gain': 1.25}, 'catch': {'gain': 1.1}, 'clatter': {'gain': 0.8}, 'thud': {'gain': 0.3}, 'bail': {'gain': 0.5}, 'push': {'gain': 0.85}, 'opony': {'v': 4.5}, 'cofanie': {'gain': 0.5}, 'hamulec': {'gain': 0.6},
    'wiatr': {'gain': 1.5}, 'gruchanie': {'gain': 0.5}, 'naczynia': {'gain': 1.3},
    **{k: {'gain': g} for k, g in {'krok:plyty': 0.56, 'krok:kostka': 1.2, 'krok:asfalt': 1, 'krok:granit': 0.6, 'krok:drewno': 0.77, 'krok:trawa': 1, 'krok:metal': 0.85,
       'bieg:plyty': 0.55, 'bieg:asfalt': 0.9, 'bieg:drewno': 0.55, 'bieg:trawa': 0.67, 'zeskok': 0.4, 'odbicie': 0.75}.items()}}
DROP = {'krok:plyty': [0], 'krok:kostka': [4], 'krok:drewno': [0], 'bieg:asfalt': [1], 'krzeslo': [0], 'naczynia': [5]}  # wycinki, w których wykrywacz mowy (Silero) dał ponad 0,35
only, files = sys.argv[1:], {}
listing = ROOT + '/scripts/nagrania.json'
if os.path.exists(listing): files = json.load(open(listing))
for name, make in {**LOOPS, **HITS}.items():
    if only and name not in only: continue
    base, x = name.replace(':', '-'), make()
    if name in DROP: x = [y for i, y in enumerate(x) if i not in DROP[name]]
    if name in LOOPS:
        x = x * 0.16 / np.sqrt((x ** 2).mean()); a = np.abs(x); x = np.where(a > 0.6, np.sign(x) * (0.6 + 0.36 * np.tanh((a - 0.6) / 0.36)), x)
        save(base + '.mp3', np.concatenate([x[-int(LEAD * SR):], x, x[:int(0.4 * SR)]])); files[name] = {'list': [base + '.mp3'], 'dl': round(len(x) / SR, 4)}
    else:
        x = [y / np.abs(y).max() for y in x]
        if name[:5] in ('krok:', 'bieg:', 'zesko'): x = even(x)
        for i, y in enumerate(x): save(f'{base}-{i + 1}.mp3', y * 0.9)
        files[name] = {'list': [f'{base}-{i + 1}.mp3' for i in range(len(x))]}
    files[name].update(MORE.get(name, {}))
    print(name, len(files[name]['list']), files[name].get('dl', ''))
for a, b in {'bieg:kostka': 'krok:kostka', 'bieg:granit': 'krok:granit', 'bieg:metal': 'krok:metal'}.items():  # te same nagrania, bo osobnego biegu nie mamy
    if b in files: files[a] = {**files[b]}
json.dump(files, open(listing, 'w'), indent=1)
with open(ROOT + '/src/audio/files.js', 'w') as f:
    f.write("// Nagrania z public/snd. Plik tworzy scripts/nagrania.py; źródła i licencje: docs/dzwieki-zrodla.md.\n// nazwa → { list: pliki, dl: długość pętli w s (plik ma 0,1 s zapasu na początku), gain, v: prędkość w m/s, przy której nagrano pętlę }\nexport const FILES = {\n" + ''.join(f"  '{k}': {json.dumps(v)},\n" for k, v in files.items()) + '};\n')
