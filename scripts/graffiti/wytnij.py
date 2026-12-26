"""Wycina prace graffiti z arkuszy Kie.ai: usuwa zielone lub białe tło i dzieli arkusz według siatki. Wymaga numpy, scipy i Pillow."""
import json, os
import numpy as np
from PIL import Image
from scipy import ndimage as nd

GRID = {'tagi': (2, 4), 'bąble': (2, 2), 'duża praca': (1, 1), 'postać': (1, 1), 'miłość': (2, 2), 'pierdoły': (2, 2), 'polityka': (2, 2), 'szablon': (2, 2), 'wlepki': (4, 3)}
DROP = {'w2-skate': {1, 7, 10}}  # powtórki i zbyt bliskie prawdziwym naklejkom


def spis(folder):
    out = {}
    for f in ('lista.json', 'lista-2.json', 'lista-3.json'):
        if not os.path.exists(os.path.join(folder, f)): continue
        j = json.load(open(os.path.join(folder, f)))
        for x in j if isinstance(j, list) else j['arkusze']: out[x['id']] = x
    return out


def zielone(im, prog=6):
    """Kolor i krycie z zielonego tła: krawędź bierze barwę z najbliższego pewnego punktu pracy, a ciemne cienie są odmieszane.
    prog: od jakiej przewagi zieleni to już tło; wyższy przy cytrynowych i turkusowych obrysach."""
    g, m = im[..., 1], np.maximum(im[..., 0], im[..., 2]); d = g - m
    lab, _ = nd.label(d > prog); st = np.unique(lab[d > 110]); band = nd.binary_dilation(np.isin(lab, st[st > 0]), iterations=2)
    G = np.median(im[d > 170], 0); ix = nd.distance_transform_edt(nd.binary_dilation(band, iterations=4), return_distances=False, return_indices=True); F = im[ix[0], ix[1]]
    F = np.stack([nd.uniform_filter(F[..., k], 3) for k in range(3)], -1); v = F - G; p = np.clip(((im - G) * v).sum(2) / np.maximum((v * v).sum(2), 1), 0, 1)
    a = np.where(band, np.clip((p - .06) / .9, 0, 1), 1.); c = np.where(band[..., None], F, im)
    a1 = np.clip(1 - d / (G[1] - max(G[0], G[2])), 0, 1); q = np.maximum(a1, .08)[..., None]; c1 = np.clip((im - (1 - q) * G) / q, 0, 255); mx = c1.max(2)
    use = band & (a1 > .1) & ((mx < 100) | (mx - c1.min(2) < 45))
    return np.where(use[..., None], c1, c), np.where(use, a1, a)


def prace(x, folder):
    """Lista prac z arkusza x jako obrazy RGBA, wierszami."""
    im = np.asarray(Image.open(os.path.join(folder, x['id'] + '.webp')).convert('RGB')).astype(np.float32); H, W, _ = im.shape
    if x['tlo'] == 'białe':  # generator czasem dorysowuje cienkie linie siatki przez cały arkusz
        for ax in (0, 1):
            t = (im.min(2) < 247).mean(1 - ax) > .8; t = nd.binary_dilation(t, iterations=3)
            if t.any(): im[t if ax == 0 else np.s_[:, t]] = 255
    gx, gy = (x['siatka']['kolumny'], x['siatka']['wiersze']) if 'siatka' in x else GRID[x['rodzaj']]; a = None; c = im
    if x['tlo'] == 'zielone': c, a = zielone(im, 95 if x['id'].startswith(('s3-bable', 's3-wild')) else 6); fg = a > .35
    elif x['tlo'] == 'magenta': c, a = zielone(255 - im); c = 255 - c; fg = a > .35  # negatyw magenty to zieleń
    else:
        lo = im.min(2); fg = lo < 225
        if x['rodzaj'] == 'duża praca':
            lab, _ = nd.label(lo > 238); ids = set(np.unique(np.r_[lab[0], lab[-1], lab[:, 0], lab[:, -1]])) - {0}
            a = np.where(nd.binary_dilation(np.isin(lab, list(ids)), iterations=2), np.clip((250 - lo) / 30, 0, 1), 1.)
    lab, n = nd.label(nd.binary_dilation(fg, iterations=2)); obj = nd.find_objects(lab); com = nd.center_of_mass(fg, lab, range(1, n + 1)); cell = {}
    for i in range(n):
        if (lab[obj[i]] == i + 1).sum() < 60: continue
        cy, cx = com[i]; cell.setdefault((min(int(cy / H * gy), gy - 1), min(int(cx / W * gx), gx - 1)), []).append(i + 1)
    out = []
    for q in sorted(cell):
        mk = nd.binary_dilation(np.isin(lab, cell[q]), iterations=6); ys, xs = np.where(mk); s = np.s_[ys.min():ys.max() + 1, xs.min():xs.max() + 1]; I, M = c[s], mk[s]
        if a is None:  # jeden kolor farby na białym: krycie z jasności, barwa bez domieszki tła
            d = 255 - I.min(2); ink = np.percentile(d[M & (d > 40)], 80); A = np.clip((d - 5) / max(ink - 5, 20), 0, 1); aa = np.maximum(A, .05)[..., None]; C = np.clip((I - (1 - aa) * 255) / aa, 0, 255)
        else: A, C = a[s], I
        out.append(Image.fromarray(np.dstack([C, A * M * 255]).astype(np.uint8), 'RGBA'))
    assert len(out) == gx * gy, (x['id'], len(out))
    return [o for i, o in enumerate(out) if i + 1 not in DROP.get(x['id'], x.get('pomin') or ())]
