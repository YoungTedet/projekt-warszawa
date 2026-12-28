# python3 -I scripts/modele/szachy.py <folder chess_set/1k/textures> <public/modele> → szachy-{biale,czarne,plansza}.webp (barwa z cieniem w zagłębieniach) i …-n.webp (wypukłości, połowa rozmiaru)
import sys
from PIL import Image, ImageChops
src, out = sys.argv[1], sys.argv[2]
for nazwa, plik in (('biale', 'pieces_white'), ('czarne', 'pieces_black'), ('plansza', 'board')):
    d = Image.open(f'{src}/chess_set_{plik}_diff_1k.jpg').convert('RGB'); ao = Image.open(f'{src}/chess_set_{plik}_arm_1k.jpg').convert('RGB').getchannel(0)
    ImageChops.multiply(d, Image.merge('RGB', [ao.point(lambda v: 70 + v * 185 // 255)] * 3)).save(f'{out}/szachy-{nazwa}.webp', quality=86, method=6)
    Image.open(f'{src}/chess_set_{plik}_nor_gl_1k.jpg').convert('RGB').resize((512, 512), Image.LANCZOS).save(f'{out}/szachy-{nazwa}-n.webp', quality=88, method=6)
