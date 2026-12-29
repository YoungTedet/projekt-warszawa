#!/usr/bin/env python3
"""Modele do misji z kebabem → public/modele/kebab.json: bułki, deska i cebula (Poly Haven, CC0), ścierka (Google Scanned Objects, CC BY 4.0), ręka z kośćmi palców (MakeHuman, CC0).
Użycie: python3 -I kebab.py <food-and-kitchen z Poly Haven> <models ze Scanned Objects> <makehuman/data> <plik.json>, potem node kebab.mjs <plik.json> (upraszcza siatki). Tekstury: kebab-atlas.py."""
import json, struct, sys, pathlib
import numpy as np
PH, GSO, MH, OUT = map(pathlib.Path, sys.argv[1:5]); wynik = {}
TYP = {5126: np.float32, 5123: np.uint16, 5125: np.uint32}; ILE = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4}
def gltf(nazwa, uchwyt):
    d = PH / nazwa / '1k'; g = json.loads((d / f'{nazwa}_1k.gltf').read_text()); bufor = (d / g['buffers'][0]['uri']).read_bytes()
    def czytaj(i): a = g['accessors'][i]; v = g['bufferViews'][a['bufferView']]; n = ILE[a['type']]; return np.frombuffer(bufor, TYP[a['componentType']], a['count'] * n, v.get('byteOffset', 0) + a.get('byteOffset', 0)).reshape(-1, n)
    for k, m in enumerate(g['meshes']):
        A = m['primitives'][0]['attributes']; P = czytaj(A['POSITION']).copy(); P[:, 0] -= (P[:, 0].max() + P[:, 0].min()) / 2; P[:, 2] -= (P[:, 2].max() + P[:, 2].min()) / 2; P[:, 1] -= P[:, 1].min()
        wynik[uchwyt(k)] = {'p': P, 'n': czytaj(A['NORMAL']), 'u': czytaj(A['TEXCOORD_0']), 'i': czytaj(m['primitives'][0]['indices']).ravel()}
gltf('hamburger_buns', lambda k: f'bulka{k}'); gltf('wooden_cutting_board', lambda k: 'deska'); gltf('yellow_onion', lambda k: 'cebula')
def normalne(P, T):
    n = np.zeros_like(P); f = np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]])
    for k in range(3): np.add.at(n, T[:, k], f)
    return n / np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-12)
# Ścierka ze skanu: OBJ ma oś z w górę.
V, U, F = [], [], []
for l in (GSO / 'Cole_Hardware_Dishtowel_Red/model.obj').read_text().splitlines():
    q = l.split()
    if not q: continue
    if q[0] == 'v': V.append([float(x) for x in q[1:4]])
    elif q[0] == 'vt': U.append([float(x) for x in q[1:3]])
    elif q[0] == 'f': w = [[int(x) for x in t.split('/')[:2]] for t in q[1:]]; F += [[w[0], w[i], w[i + 1]] for i in range(1, len(w) - 1)]
V = np.array(V); U = np.array(U); klucz = {}; T = [[klucz.setdefault((a, b), len(klucz)) for a, b in t] for t in F]; k = np.array(list(klucz)) - 1; P = V[k[:, 0]][:, [0, 2, 1]] * [1, 1, -1]; P -= [(P[:, 0].max() + P[:, 0].min()) / 2, P[:, 1].min(), (P[:, 2].max() + P[:, 2].min()) / 2]; T = np.array(T)
Vn = V[:, [0, 2, 1]] * [1, 1, -1]; n = normalne(Vn, k[:, 0][T])[k[:, 0]]; u = U[k[:, 1]].copy(); u[:, 1] = 1 - u[:, 1]; wynik['recznik'] = {'p': P, 'n': n, 'u': u, 'i': T.ravel()}
# Ręka: prawe przedramię z dłonią, raz wygładzone (Catmull-Clark), wagi z domyślnego szkieletu.
V, Q, grupa = [], [], ''
for l in (MH / '3dobjs/base.obj').read_text().splitlines():
    q = l.split()
    if not q: continue
    if q[0] == 'v': V.append([float(x) * .1 for x in q[1:4]])
    elif q[0] == 'g': grupa = q[1]
    elif q[0] == 'f' and grupa == 'body': Q.append([int(x.split('/')[0]) - 1 for x in q[1:]])
V = np.array(V); sk = json.loads((MH / 'rigs/default.mhskel').read_text()); W0 = json.loads((MH / 'rigs/default_weights.mhw').read_text())['weights']; st = lambda n: V[sk['joints'][n]].mean(0)
KOSCI = ['ramie', 'nadgarstek'] + [f'finger{i}-{j}.R' for i in range(1, 6) for j in range(1, 4)]
gdzie = lambda b: 0 if b.startswith('lowerarm') or b.startswith('upperarm') else 1 if b == 'wrist.R' or b.startswith('metacarpal') else KOSCI.index(b)
W = np.zeros((len(V), len(KOSCI)))
for b, l in W0.items():
    if b.endswith('.R') and b.split('0')[0].split('.')[0].rstrip('1234') in ('lowerarm', 'upperarm', 'wrist', 'metacarpal', 'finger') or b.endswith('.R') and b.startswith('finger'):
        for v, w in l: W[int(v), gdzie(b)] += w
lok, nad = st('upperarm02.R____tail'), st('wrist.R____head'); os_ = (nad - lok) / np.linalg.norm(nad - lok); wz = (V - lok) @ os_; dl = np.linalg.norm(nad - lok); blisko = np.linalg.norm(V - lok - wz[:, None] * os_, axis=1) < .16
Q = [q for q in Q if all(W[v].sum() > .2 and wz[v] > .02 and blisko[v] for v in q)]
def catmull(V, W, Q):
    n = len(V); kraw = {}; fp = np.array([V[q].mean(0) for q in Q]); fw = np.array([W[q].mean(0) for q in Q])
    for i, q in enumerate(Q):
        for a, b in zip(q, q[1:] + q[:1]): kraw.setdefault((min(a, b), max(a, b)), []).append(i)
    ek = {e: n + len(Q) + i for i, e in enumerate(kraw)}; E = list(kraw.items()); ep = np.array([(V[a] + V[b] + fp[f[0]] + fp[f[1]]) / 4 if len(f) == 2 else (V[a] + V[b]) / 2 for (a, b), f in E]); ew = np.array([(W[a] + W[b]) / 2 for (a, b), f in E]); Vn = V.copy(); sF = np.zeros_like(V); nF = np.zeros(n); sE = np.zeros_like(V); nE = np.zeros(n); brz = {}
    for i, q in enumerate(Q):
        for a in q: sF[a] += fp[i]; nF[a] += 1
    for (a, b), f in E:
        m = (V[a] + V[b]) / 2
        for x in (a, b): sE[x] += m; nE[x] += 1
        if len(f) == 1: brz.setdefault(a, []).append(m); brz.setdefault(b, []).append(m)
    for v in np.nonzero(nF)[0]: k = nF[v]; Vn[v] = (sum(brz[v]) / len(brz[v]) + V[v]) / 2 if v in brz else (sF[v] / k + 2 * sE[v] / nE[v] + (k - 3) * V[v]) / k
    N = [[a, ek[(min(a, b), max(a, b))], n + i, ek[(min(d, a), max(d, a))]] for i, q in enumerate(Q) for d, a, b in zip(q[-1:] + q[:-1], q, q[1:] + q[:1])]; return np.vstack([Vn, fp, ep]), np.vstack([W, fw, ew]), N
S, Ws, Qs = catmull(V, W, Q)
# Osie dłoni: x do palców, y od wewnętrznej strony do grzbietu, z w prawo; początek w nadgarstku.
kn = [st(f'finger{i}-1.R____head') for i in range(2, 6)]; ox = np.mean(kn, 0) - nad; ox /= np.linalg.norm(ox); bok = kn[0] - kn[3]; oz = np.cross(ox, bok); oz /= np.linalg.norm(oz); czubki = np.mean([st(f'finger{i}-3.R____tail') for i in range(2, 6)], 0); gora = oz if (czubki - np.mean(kn, 0)) @ oz < 0 else -oz; M = np.stack([ox, gora, np.cross(ox, gora)]); do = lambda p: (np.asarray(p) - nad) @ M.T
uz = sorted({v for q in Qs for v in q}); nr = {v: i for i, v in enumerate(uz)}; P = do(S[uz]); T = np.array([[nr[q[a]] for a in t] for q in Qs for t in ((0, 1, 2), (0, 2, 3))]); w = Ws[uz]; o4 = np.argsort(-w, 1)[:, :4]; w4 = np.take_along_axis(w, o4, 1); w4 /= w4.sum(1, keepdims=True); n = normalne(P, T)
wynik['reka'] = {'p': P, 'n': n, 'i': T.ravel(), 'k': o4, 'w': w4, 'kosci': [[round(float(x), 5) for x in do(lok if i == 0 else nad if i == 1 else st(f'{k}____head'))] for i, k in enumerate(KOSCI)], 'czubki': [[round(float(x), 5) for x in do(st(f'finger{i}-3.R____tail'))] for i in range(1, 6)]}
print('ręka', len(P), len(T), 'z kciuka', do(st('finger1-3.R____tail')), 'objętość', float((np.cross(P[T[:, 0]], P[T[:, 1]]) * P[T[:, 2]]).sum() / 6)); print(wynik['reka']['kosci'])
OUT.write_text(json.dumps({k: {a: (b if isinstance(b, list) else np.asarray(b).ravel().tolist()) for a, b in m.items()} for k, m in wynik.items()})); print({k: len(m['i']) // 3 for k, m in wynik.items()})
