# Tekstury wnętrz hotelu Mariola (CC0, Poly Haven): python3 -I scripts/modele/hotel-tekstury.py <folder z klonami polyhaven-textures-*> → public/img/mariola/tex/<nazwa>-{b,n,r}.webp (barwa, wypukłość, szorstkość)
import sys
from pathlib import Path
from PIL import Image, ImageEnhance
zrodlo = Path(sys.argv[1]); cel = Path(__file__).parents[2] / 'public/img/mariola/tex'; cel.mkdir(parents=True, exist_ok=True)
LISTA = {'trawertyn': ('marble_01', 1024), 'marmur': ('slab_tiles', 1024), 'orzech': ('sapele_veneer', 1024), 'wisnia': ('lacquered_cherry_wood', 512), 'wykladzina': ('dirty_carpet', 512), 'aksamit': ('velour_velvet', 512), 'frotte': ('terry_cloth', 512), 'len': ('rough_linen', 512), 'kafle': ('long_white_tiles', 1024), 'gres': ('terrazzo_tiles', 1024), 'lamperia': ('painted_concrete', 1024), 'tynk': ('white_plaster_02', 1024), 'gips': ('white_stucco', 512), 'posadzka': ('garage_floor', 1024), 'skora': ('brown_leather', 512), 'blacha': ('green_metal_rust', 1024), 'beton': ('dirty_concrete', 1024), 'ryfel': ('metal_plate', 512), 'odrapana': ('peeling_painted_wall', 1024)}
for na, (skad, bok) in LISTA.items():
    if len(sys.argv) > 2 and na not in sys.argv[2:]: continue # drugi i dalsze argumenty: tylko te tekstury
    d = next(zrodlo.glob(f'polyhaven-textures-*/{skad}/1k'))
    for co, k, b, q in (('diff', 'b', bok, 80), ('nor_gl', 'n', min(bok, 512), 78), ('rough', 'r', 512 if bok > 512 else 256, 70)):
        im = Image.open(next(f for n in ((co, 'albedo', 'col_01', 'coll1') if co == 'diff' else (co,)) for f in d.glob(f'*_{n}_1k.*')))
        im = im.convert('RGB') if im.mode != 'I;16' else im.point(lambda v: v / 256).convert('RGB')
        if k == 'b' and na in ('aksamit', 'frotte', 'len', 'wykladzina', 'orzech', 'gips', 'blacha', 'beton', 'odrapana', 'ryfel'): # barwę nadaje gra, tu zostaje sam splot albo słoje
            sz = im.convert('L'); m = sum(i * n for i, n in enumerate(sz.histogram())) / (sz.width * sz.height); im = (sz if na != 'orzech' else im).point(lambda v: min(255, int(v * (205 / m if na != 'orzech' else 1.0)))).convert('RGB')
        if k == 'b' and na == 'beton': im = Image.blend(Image.new('RGB', im.size, (205, 205, 205)), im, 0.42) # plamy łagodniejsze, bo na dużej ścianie robiły cętki
        if k == 'b' and na == 'orzech': im = ImageEnhance.Color(im).enhance(0.55)
        im.resize((b, b), Image.LANCZOS).save(cel / f'{na}-{k}.webp', quality=q, method=6)
