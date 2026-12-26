# Film z przechodniami klatka po klatce: kamera idzie przed wybraną osobą.
# python3 film.py port katalog W H fps klatki '<ujęcie JSON>'; na porcie nasłuchuje podglad.cjs, który wykonuje kod w stronie gry.
# Ujęcie: co = solo | para | clip (id nagrania, np. wTelefon) | niesie (id rzeczy, np. walkPhone); d = metry przed osobą, bok = metry w bok,
# kobieta | facet, ktory = który z kolei, albo widok = [x, z, yaw, pitch, y] dla nieruchomej kamery; pora 0 dzień, 1 złota godzina.
import sys,urllib.error,urllib.request,base64,json,os,time
port,kat,W,H,fps,n,op=sys.argv[1:8]; W,H,fps,n=int(W),int(H),int(fps),int(n); O=json.loads(op); os.makedirs(kat,exist_ok=True)
u=f'http://localhost:{port}'
def r(s):
  try: return urllib.request.urlopen(urllib.request.Request(u,data=s.encode()),timeout=280).read()
  except urllib.error.HTTPError as e: print(e.read().decode()[:1200]); sys.exit(1)
START='''async () => { const a = window.__app, O = %s, W = %d, H = %d; a.renderer.setAnimationLoop(null); let t = window.__t ?? performance.now(); a.sky.set(O.pora ?? 0);
 const M = await import('/src/people/gesty.js'), crowd = a.traffic.crowd, pool = crowd.pool, N = pool.nowe, S = N.setka, F = (window.__F = { O }), uz = (window.__uz ??= new Set());
 const step = (n, go, dt) => { window.__go = go; window.__ms = false; for (let i = 0; i < n; i++) { t += dt; a.frame(t); } window.__t = t; };
 const size = (w, h) => { a.renderer.setPixelRatio(1); a.renderer.setSize(w, h, false); a.camera.aspect = w / h; a.camera.fov = O.fov ?? 32; a.camera.updateProjectionMatrix(); };
 const nowy = (q) => (S?.by.get(N.kto(q.who)) ?? -1) >= 0; F.step = step; F.size = size;
 if (O.widok) { const [x, z, yaw, p, y] = O.widok; F.kam = () => a.goTo(x, z, yaw, p ?? 0, y ?? 0); size(160, 90); F.kam(); step(O.czekaj ?? 60, false, 33); size(W, H); F.kam(); step(4, true, 2); return 'widok'; }
 const ok = (q) => q.live && !uz.has(q) && nowy(q) && !q.p.stoi && !q.want && q.p.mode === 'walk' && q.p.v > 0.9 && Math.abs(q.y) < 0.2 && q.p.edge && !q.p.edge.crossing && (q.p.edge.length > 45) && (!O.kobieta || q.woman) && (!O.facet || !q.woman) && ({ solo: () => q.role === 'solo' && !q.mate && !q.niesie && !q.tel && /^[nsk]/.test(q.clip), para: () => q.mate && q.rozm && nowy(q.mate), clip: () => q.clip === O.id, niesie: () => q.niesie === O.id })[O.co]();
 size(160, 90); let q = null; for (let k = 0; k < 80 && !q; k++) { const P = a.camera.position; q = crowd.walkers.filter(ok).sort((x, y) => Math.hypot(x.x - P.x, x.z - P.z) - Math.hypot(y.x - P.x, y.z - P.z))[O.ktory ?? 0]; if (!q) step(10, false, 33); } if (!q) return 'BRAK';
 uz.add(q); F.q = q; const sr = () => q.mate && O.co === 'para' ? [(q.x + (q.mate.x ?? q.x)) / 2, (q.z + (q.mate.z ?? q.z)) / 2] : [q.x, q.z]; let [mx, mz] = sr(), an = q.ang; const d = O.d ?? 4.6, bok = O.bok ?? 1.8, dy = O.y ?? 0;
 F.kam = (dt = 0.04) => { const [x, z] = sr(), k = 1 - Math.exp(-dt * 6), w = Math.atan2(Math.sin(q.ang - an), Math.cos(q.ang - an)); mx += (x - mx) * k; mz += (z - mz) * k; an += w * (1 - Math.exp(-dt * 1.5)); const vx = Math.cos(an), vz = Math.sin(an); const L = q.p.v / 6; const px = mx + vx * L, pz = mz + vz * L, cx = px + vx * d - vz * bok, cz = pz + vz * d + vx * bok, yaw = (Math.atan2(px - cx, -(pz - cz)) * 180 / Math.PI + 360) %% 360; a.goTo(cx, cz, yaw, O.p ?? -9, dy); };
 F.kam(); for (let i = 0; i < (O.czekaj ?? 45); i++) { step(1, false, 33); F.kam(0.033); }
 if (O.gest) { const G = [...M.GESTY, ...M.MOWA, ...M.TEL, ...M.SLUCHA].find((e) => e.c === O.gest), C = (await import('/src/people/human.js')).CLIPS[G.c]; q.gra = { g: G, t: 0, D: C.dur * (G.do - G.od), na: 0.5, mowa: false }; q.gest.lustro = false; q.gest.maska = G.m; }
 size(W, H); F.kam(); step(4, true, 2); return [q.clip, q.niesie ?? '', q.role, q.woman ? 'k' : 'm', q.p.v.toFixed(2)].join(' '); }''' % (json.dumps(O),W,H)
KL='''async () => { const F = window.__F, a = window.__app, o = []; for (let i = 0; i < %d; i++) { F.kam(%f); F.step(1, true, %f); o.push(a.renderer.domElement.toDataURL('image/jpeg', 0.93).split(',')[1]); await new Promise((r) => setTimeout(r, 2)); } return JSON.stringify(o); }'''
t0=time.time(); s=r(START).decode(); print(kat,s,round(time.time()-t0,1),flush=True)
if s=='BRAK': sys.exit(2)
i=0; t0=time.time()
while i<n:
  m=min(15,n-i)
  for b in json.loads(r(KL%(m,1/fps,1000/fps))): open(f'{kat}/{i:04d}.jpg','wb').write(base64.b64decode(b)); i+=1
print(i,'klatek',round(time.time()-t0,1),'s',flush=True)
