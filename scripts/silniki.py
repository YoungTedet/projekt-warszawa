# Składa pętle silników trzech szybkich aut: nagrania na wolnej licencji (docs/dzwieki-zrodla.md) i dopisane do nich wybuchy cylindrów, z których słychać rodzaj silnika.
# Wejście: folder z honda.ogg i loop_*.wav; wyjście: public/snd/silnik-<auto>-<1..3>.mp3, stałe obroty, bez słyszalnego szwu. Użycie: python3 scripts/silniki.py <folder>
import subprocess, sys, numpy as np
SR, OUT, IN, D = 44100, 'public/snd', sys.argv[1], 3.0
rng = np.random.default_rng(5)
def load(f): return np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', f'{IN}/{f}', '-ac', '1', '-ar', str(SR), '-f', 's16le', '-'], capture_output=True, check=True).stdout, np.int16) / 32768
honda = load('honda.ogg')
def pitch(x, lo, hi):  # podstawowa częstotliwość z autokorelacji
    x = x - x.mean(); F = np.fft.rfft(x * np.hanning(len(x)), 2 * len(x)); a = np.fft.irfft(abs(F) ** 2); i = np.arange(int(SR / hi), int(SR / lo)); return SR / i[np.argmax(a[i])]
def steady(sec, dur, lo, hi):  # fragment nagrania rozciągnięty do stałych obrotów
    x = honda[int(sec * SR):int((sec + dur) * SR)]; n = 2048; t = np.arange(0, len(x) - 2 * n, n // 2); f = np.array([pitch(x[i:i + 2 * n], lo, hi) for i in t]); f = np.convolve(np.pad(np.array([np.median(f[max(0, k - 3):k + 4]) for k in range(len(f))]), 3, 'edge'), np.ones(7) / 7, 'valid')
    fi = np.interp(np.arange(len(x)), t + n, f); ph = np.cumsum(fi) / SR; m = np.median(f); y = np.interp(np.arange(0, ph[-1], m / SR), ph, x); return y, m
def fit(y, f, target, n):  # powtarza fragment z przenikaniem, aż wypełni n próbek przy żądanej częstotliwości
    y = np.interp(np.arange(0, len(y) - 1, target / f), np.arange(len(y)), y); fade = min(len(y) // 4, 6000); step = len(y) - fade; w = np.ones(len(y)); r = np.sqrt(np.linspace(0, 1, fade)); w[:fade] = r; w[-fade:] = r[::-1]; o = np.zeros(n); 
    for s in range(0, n, step): np.add.at(o, (s + np.arange(len(y))) % n, y * w)
    return o
def blasts(rpm, cyl, n, rough, dead=None, uneven=0.12, tube=(90, 220, 480), q=6):  # kolejne wybuchy cylindrów przez rurę wydechu
    cycles = round(n / SR * rpm / 120); per = n / cycles / cyl; a = 1 + uneven * np.array([0.9, -0.7, 0.3, -1, 0.6, -0.2, 0.8, -0.5])[:cyl]; x = np.zeros(n)
    for k in range(cycles * cyl):
        c = k % cyl; g = a[c] * (0.12 if c == dead else 1) * (1 + rough * rng.normal()); L = int(per * 0.9); t = np.arange(L) / L; p = g * np.exp(-t * 7) * np.sin(np.pi * np.minimum(1, t * 5)) - 0.35 * g * np.exp(-((t - 0.45) / 0.12) ** 2); i = (int(k * per + rough * per * 0.12 * rng.normal()) + np.arange(L)) % n; np.add.at(x, i, p + 0.10 * g * rng.normal(size=L) * np.exp(-t * 5))
    F = np.fft.rfft(x); f = np.fft.rfftfreq(n, 1 / SR); H = 0.35 + sum(1 / (1 + ((f - c) / (c / q * 1.5)) ** 2) for c in tube); H *= 1 / (1 + (f / 5200) ** 2); F[0] = 0; return np.fft.irfft(F * H, n)
def norm(x): return x / (np.sqrt((x ** 2).mean()) + 1e-9)
def save(name, x, drive):
    x = np.tanh(norm(x) * drive); x = norm(x) * 0.2; x = np.clip(x, -0.95, 0.95); pad = 1152 * 4; y = np.concatenate([x[-pad:], x, x[:pad]]); raw = (y * 32767).astype(np.int16).tobytes()  # zapas z obu stron: mp3 dokłada ciszę na początku
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 's16le', '-ar', str(SR), '-ac', '1', '-i', '-', '-b:a', '112k', f'{OUT}/{name}.mp3'], input=raw, check=True)
low, mid, high = steady(9, 1.6, 70, 150), steady(50.5, 1.5, 150, 330), steady(123, 1.6, 200, 420)
loops = {k: load(f) for k, f in (('a', 'loop_1_0.wav'), ('b', 'loop_3_0.wav'), ('c', 'loop_5_0.wav'))}
print('nagranie: częstotliwości wybuchów', [round(v[1]) for v in (low, mid, high)])
# auto: cylindry, trzy obroty, ile nagrania, nierówność, przester, rury
CARS = {'gruchot': (6, (1500, 3200, 5400), 0.55, 0.16, 1.9, dict(dead=4, uneven=0.3, tube=(70, 150, 330, 900), q=4)), 'bawaria': (6, (1800, 4000, 6500), 0.6, 0.05, 1.5, dict(uneven=0.16, tube=(110, 260, 620, 1500), q=6)), 'ferrati': (8, (2200, 5000, 8200), 0.75, 0.03, 1.25, dict(uneven=0.07, tube=(240, 700, 1500, 2700), q=5))}
for name, (cyl, revs, real, rough, drive, kw) in CARS.items():
    for i, rpm in enumerate(revs):
        n = round(round(D * rpm / 120) * 120 / rpm * SR); f = rpm * cyl / 120; src = (low, mid, high)[i]; rec = fit(src[0], src[1], f if f < src[1] * 2.1 else f / 2, n)
        if name != 'ferrati': rec = norm(rec) + 0.7 * norm(fit(loops['abc'[i]], 1, 1.0 + 0.25 * i, n))
        save(f'silnik-{name}-{i + 1}', norm(blasts(rpm, cyl, n, rough, **kw)) + real * norm(rec), drive)
# Strzał z wydechu: krótki huk z ogonem w rurze.
n = int(0.7 * SR); t = np.arange(n) / SR
for i, (f, d) in enumerate(((95, 26), (130, 34), (75, 20))):
    x = rng.normal(size=n) * np.exp(-t * d * 2.4) + 1.6 * np.sin(2 * np.pi * f * t * np.exp(-t * 3)) * np.exp(-t * d) + 0.35 * rng.normal(size=n) * np.exp(-((t - 0.05 - 0.02 * i) / 0.012) ** 2); x = np.tanh(x * 2.2); x[-2000:] *= np.linspace(1, 0, 2000)
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 's16le', '-ar', str(SR), '-ac', '1', '-i', '-', '-b:a', '112k', f'{OUT}/strzal-{i + 1}.mp3'], input=(x * 0.8 * 32767).astype(np.int16).tobytes(), check=True)
