# Atlas barw gotowych mebli ulicznych: python3 scripts/modele/atlas.py <folder z modelami Poly Haven> → public/modele/ulica.webp
# Osiem pól 512 px (kolejność = CELLS w ulica.mjs), pod nimi biały pas dla części barwionych wierzchołkami. Barwa jest pomnożona przez zacienienie z tekstury ARM.
import sys, os
from PIL import Image, ImageChops, ImageDraw, ImageFont, ImageStat
R = sys.argv[1]; S = 512
CELLS = [('outdoor_table_chair_set_01', 'outdoor_table_chair_set_01_chair'), ('outdoor_table_chair_set_01', 'outdoor_table_chair_set_01_table'), ('modular_street_seating', 'modular_street_seating_timber'), ('modular_street_seating', 'modular_street_seating_supports'),
         ('modular_street_seating', 'modular_street_seating_armrests'), ('standing_chalkboard_01', 'standing_chalkboard_01_frame'), ('standing_chalkboard_01', 'standing_chalkboard_01_board'), ('planter_box_01', 'planter_box_01')]
A = Image.new('RGB', (S * 4, S * 2 + 16), 'white')
for i, (d, n) in enumerate(CELLS):
    t = lambda k: Image.open(f'{R}/{d}/textures/{n}_{k}_1k.jpg').convert('RGB')
    ao = t('arm').split()[0]; im = t('diff')
    if ImageStat.Stat(ao).mean[0] > 30: im = ImageChops.multiply(im, Image.merge('RGB', [ao] * 3))  # ławka ma pusty kanał zacienienia
    im = im.resize((S, S), Image.LANCZOS)
    if n.endswith('_board'):  # wypisane kredą, zmyślone menu
        f = lambda s: ImageFont.truetype('/System/Library/Fonts/Supplemental/Chalkduster.ttf', s); D = ImageDraw.Draw(im); im.paste((38, 41, 40), (0, 0, S, S)); chalk = (214, 212, 200)
        D.text((256, 74), 'Dziś', font=f(76), fill=chalk, anchor='mm'); D.line((90, 130, 422, 126), fill=(217, 164, 65), width=5)
        for k, (a, b) in enumerate([('kawa', '12'), ('sernik', '18'), ('zupa dnia', '19'), ('lemoniada', '14')]): D.text((44, 190 + k * 66), a, font=f(38), fill=chalk, anchor='lm'); D.text((468, 190 + k * 66), b, font=f(38), fill=(226, 180, 96), anchor='rm')
        D.text((256, 464), 'zapraszamy!', font=f(36), fill=(190, 120, 110), anchor='mm')
    A.paste(im, (i % 4 * S, i // 4 * S))
o = os.path.join(os.path.dirname(__file__), '../../public/modele/ulica.webp'); A.save(o, quality=82, method=6); print(os.path.getsize(o))
