"""Terkot kółek na płytkach z wypustkami (public/snd/terkot.mp3) z prawdziwych nagrań deski, które gra już ma.
Kółko trafia w rząd wypustek co 6,67 cm, więc przy 4 m/s uderza 60 razy na sekundę; przednia i tylna oś jadą 41 cm od siebie.
Każde uderzenie to krótki wycinek klekotu deski (clatter), a pomiędzy nimi zostaje rwane toczenie po betonie. Uruchom: python3 scripts/terkot.py
"""
import os, subprocess, numpy as np
from scipy.signal import butter, sosfilt
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); SR = 44100; V = 4.0; STEP = 0.0667; T = 3.0; ZAPAS = 0.1; r = np.random.default_rng(7)
def load(n): return np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', f'{ROOT}/public/snd/{n}.mp3', '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout, np.float32).astype(float)
def band(x, lo, hi): return sosfilt(butter(2, [lo, hi], 'band', fs=SR, output='sos'), x)
N = int(T * SR); out = np.zeros(N); hits = []
for i in (1, 2, 3):
    x = band(load(f'clatter-{i}'), 140, 7000); e = np.convolve(np.abs(x), np.ones(200) / 200, 'same')
    for _ in range(4):
        p = int(np.argmax(e)); a = max(0, p - 90); g = x[a:a + int(0.026 * SR)].copy(); g *= np.exp(-np.arange(len(g)) / (0.0065 * SR)); g[:30] *= np.linspace(0, 1, 30); hits.append(g / np.sqrt((g ** 2).sum())); e[max(0, p - 900):p + 900] = 0
ile = round(T * V / STEP)
for os_, late, k in ((0, 0.0, 1.0), (1, 0.41 / V, 0.8)):  # dwie osie
    for j in range(ile):
        at = (j * T / ile + late + r.normal(0, 0.0009)) % T; g = hits[r.integers(len(hits))]; i = (int(at * SR) + np.arange(len(g))) % N; out[i] += g * k * r.uniform(0.55, 1.0)
roll = load('toczenie-beton')[int(0.4 * SR):][:N + SR // 4]; n = SR // 4; w = np.linspace(0, 1, n); roll[:n] = roll[:n] * np.sqrt(w) + roll[N:N + n] * np.sqrt(1 - w); roll = band(roll[:N], 90, 5000); roll /= np.sqrt((roll ** 2).mean())
t = np.arange(N) / N; roll *= 0.35 + 0.65 * (0.5 + 0.5 * np.cos(2 * np.pi * ile * t)) ** 2
out /= np.sqrt((out ** 2).mean()); y = out + 0.55 * roll; y = np.tanh(y / np.sqrt((y ** 2).mean()) * 0.32) ; y *= 0.8 / np.abs(y).max()
z = np.concatenate([y[-int(ZAPAS * SR):], y, y[:int(ZAPAS * SR)]]).astype(np.float32)
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-b:a', '96k', f'{ROOT}/public/snd/terkot.mp3'], input=z.tobytes(), check=True)
print('terkot.mp3', round(len(z) / SR, 2), 's, szczyt', round(float(np.abs(y).max()), 2), 'rms', round(float(np.sqrt((y ** 2).mean())), 3))
