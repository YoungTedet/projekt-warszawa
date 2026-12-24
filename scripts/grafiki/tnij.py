import numpy as np, sys
from PIL import Image
from pathlib import Path
G = Path(__file__).parent
def runs(b, m):
    out, s = [], None
    for i, v in enumerate(list(b) + [False]):
        if v and s is None: s = i
        if not v and s is not None:
            if i - s >= m: out.append((s, i))
            s = None
    return out
def cut(name, src):
    im = Image.open(G / 'raw' / src).convert('RGB'); a = np.asarray(im).astype(int)
    mag = (a[..., 0] > 190) & (a[..., 1] < 95) & (a[..., 2] > 190) & (abs(a[..., 0] - a[..., 2]) < 70)
    out = []
    for y0, y1 in runs((mag.mean(1) < 0.6), 60):
        for x0, x1 in runs(mag[y0:y1].mean(0) < 0.5, 60):
            sub = mag[y0:y1, x0:x1]; r = runs(sub.mean(1) < 0.3, 60)[0]; e = 5
            out.append(im.crop((x0 + e, y0 + r[0] + e, x1 - e, y0 + r[1] - e)))
    for i, o in enumerate(out): o.save(G / 'ciecie' / f'{name}{i+1}.png')
    print(name, [o.size + (round(o.width / o.height, 3),) for o in out])
for j in sys.argv[1:]: cut(*j.split('='))
