"""Tekstura gołębia: python3 scripts/modele/golab.py <folder z pigeon.glb> → public/modele/golab.webp. 512 × 512; czarne tło wypełnia sąsiednia barwa (bez ciemnych szwów), biały róg jest dla skrzydeł barwionych wierzchołkami."""
import io, json, struct, sys
import numpy as np
from PIL import Image
b = open(sys.argv[1] + '/pigeon.glb', 'rb').read(); n = struct.unpack('<I', b[12:16])[0]; j = json.loads(b[20:20 + n]); v = j['bufferViews'][j['images'][0]['bufferView']]; o = 28 + n + v.get('byteOffset', 0)
im = Image.open(io.BytesIO(b[o:o + v['byteLength']])).convert('RGB').resize((512, 512), Image.LANCZOS); a = np.asarray(im).astype(float); ok = a.sum(2) > 24
for _ in range(24):
    s = np.zeros_like(a); w = np.zeros(ok.shape)
    for d in ((0, 1), (0, -1), (1, 0), (-1, 0)): r = np.roll(ok, d, (0, 1)); s += np.roll(a, d, (0, 1)) * r[..., None]; w += r
    new = ~ok & (w > 0); a[new] = s[new] / w[new][:, None]; ok |= new
a[~ok] = (90, 85, 80); a[-20:, -20:] = 255
Image.fromarray(a.clip(0, 255).astype('uint8')).save('public/modele/golab.webp', quality=82, method=6)
