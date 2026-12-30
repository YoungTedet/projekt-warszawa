# Obrazy do sklepu z częściami (misja z autem): python3 scripts/modele/warsztat.py <folder z klonami polyhaven-models-*> <folder z klonem polyhaven-textures-concrete> <folder roboczy>
# Każdy model: <nazwa>-{b,n,a}.webp (barwa, wypukłość, ARM). Listę modeli trzyma warsztat.mjs, potem robi z tego jeden plik GLB.
import json, re, sys
from pathlib import Path
from PIL import Image

modele, faktury, out = map(Path, sys.argv[1:4]); out.mkdir(parents=True, exist_ok=True)
plan = sys.argv[4] if len(sys.argv) > 4 else '' # sprzęt i scenografia filmu: czwarty argument „plan” „scenografia” albo „baked”, folder z betonem nieużywany
tekst = re.split(r'\}, (?=\w+: \{\n)', (Path(__file__).parent / 'warsztat.mjs').read_text())[['', 'plan', 'scenografia', 'baked', 'hotel', 'zaplecze'].index(plan)]
lista = re.findall(r"^  (\w+): \{ bok: (\d+)(?:, z: '(\w+)')?(?:, m: (\d))?", tekst, re.M)
def zapisz(src, cel, bok, q): Image.open(src).convert('RGB').resize((bok, bok), Image.LANCZOS).save(out / cel, quality=q, method=6)
for nazwa, bok, z, nr in lista:
    d = next(modele.glob(f'*/{z or nazwa}/1k/textures')); bok = int(bok); G = json.loads(next(d.parent.glob('*.gltf')).read_text())
    m = G['materials'][int(nr or 0)]; obraz = lambda t: d.parent / G['images'][G['textures'][t['index']]['source']]['uri']
    P = m['pbrMetallicRoughness']; F = [round(255 * v) for v in P.get('baseColorFactor', [1, 1, 1, 1])[:3]]
    for t, k, b, q, gladki in ((P.get('baseColorTexture'), 'b', bok, 82, tuple(F)), (m.get('normalTexture'), 'n', bok, 80, (128, 128, 255)), (P.get('metallicRoughnessTexture'), 'a', bok // 2, 78, (255, round(255 * P.get('roughnessFactor', 1)), round(255 * P.get('metallicFactor', 1))))):
        if t: zapisz(obraz(t), f'{nazwa}-{k}.webp', b, q)
        else: Image.new('RGB', (8, 8), gladki).save(out / f'{nazwa}-{k}.webp') # materiał bez obrazu: jedna barwa
if plan: sys.exit()
kraj = Path(__file__).parents[2] / 'public/img/warsztat'; kraj.mkdir(parents=True, exist_ok=True)
for skad, na in (('concrete_floor_worn_001', 'podloga'), ('beige_wall_001', 'sciana')):
    for co, k, bok, q in (('diff', 'b', 1024, 80), ('nor_gl', 'n', 512, 78), ('arm', 'a', 512, 76)):
        Image.open(faktury / skad / '1k' / f'{skad}_{co}_1k.jpg').convert('RGB').resize((bok, bok), Image.LANCZOS).save(kraj / f'{na}-{k}.webp', quality=q, method=6)
