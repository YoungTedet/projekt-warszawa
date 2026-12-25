# Mniej pamięci w przeglądarce: po wysłaniu na kartę gra oddaje tablice dużych nieruchomych siatek i płótna atlasów. Nakładać po latka-porcje(.py lub -szafa.py).
# Powód: gdy strona zajmuje ponad 1,5 GB, Safari co 30 s kasuje skompilowany kod i sprząta pamięć, a jedna klatka trwa wtedy 90–280 ms.
import sys
D=sys.argv[1]
def zmien(plik, pary):
    p=f'{D}/{plik}'; s=open(p).read()
    for a,b in pary:
        assert s.count(a)==1,(plik,s.count(a),a[:90]); s=s.replace(a,b)
    open(p,'w').write(s)
zmien('src/world/world.js',[
("    stage.children = []; probe.shadow.dispose();\n  }\n","""    stage.children = []; probe.shadow.dispose(); if (!only) this.zwolnij(renderer, jobs);
  }
  // Wierzchołki dużych nieruchomych siatek są już na karcie, a kopia w pamięci strony zajmowała ok. 400 MB. Kto potrzebuje ich później, musi czytać je przed warm().
  zwolnij(renderer, jobs) {
    zwolnijPlotna(renderer, new Set(jobs.flatMap(([o]) => o.material))); const puste = new Map(), DUZE = /^(blok |nawierzchnie |ulica$|dalekie tło|drobiazgi|krawężniki|głębia|boki Pałacu|lokale|skórki miasto|fontanny)/;
    for (const [o, g] of jobs) {
      if (o.isInstancedMesh || g.isInstancedBufferGeometry || !(DUZE.test(o.name) || (!o.name && /^dalekie tło/.test(o.parent?.name ?? '')))) continue; if (!g.boundingSphere) g.computeBoundingSphere(); if (!g.boundingBox) g.computeBoundingBox();
      for (const a of [g.index, ...Object.values(g.attributes)]) if (a?.isBufferAttribute && !a.isInstancedBufferAttribute && a.usage === THREE.StaticDrawUsage && a.array.length) { const T = a.array.constructor; if (!puste.has(T)) puste.set(T, new T(0)); a.array = puste.get(T); }
    }
    renderer.domElement.addEventListener('webglcontextrestored', () => location.reload(), { once: true }); // po utracie karty nie ma z czego odtworzyć siatek
  }
"""),
])
p=f'{D}/src/world/world.js'; s=open(p).read(); assert s.count('wgrajPlotna }')+s.count('wgrajPlotna,')==1; s=s.replace('wgrajPlotna','wgrajPlotna, zwolnijPlotna',1); open(p,'w').write(s)
zmien('src/world/porcje.js',[
("// Pytania o rozszerzenia czekają","""// Płótna, które są już na karcie, oddają pamięć: ok. 50 atlasów to prawie 500 MB. Płótno, na którym coś się jeszcze rysuje, musi mieć `texture.userData.zmienna = true`.
export function zwolnijPlotna(renderer, materialy) {
  if (typeof HTMLCanvasElement === 'undefined') return; const P = renderer.properties, dla = new Map(), dodaj = (t) => { const c = t?.isTexture && t.image; if (c instanceof HTMLCanvasElement && c.width * c.height >= 3e5) { if (!dla.has(c)) dla.set(c, new Set()); dla.get(c).add(t); } };
  for (const m of materialy) { for (const k in m) dodaj(m[k]); const U = P.get(m).uniforms ?? m.uniforms; for (const k in U) dodaj(U[k]?.value); }
  for (const [c, l] of dla) if (!c.isConnected && [...l].every((t) => !t.userData.zmienna && P.get(t).__version === t.version)) { const wymiary = { width: c.width, height: c.height }; for (const t of l) t.source.data = wymiary; c.width = c.height = 0; }
}
// Pytania o rozszerzenia czekają"""),
])
zmien('src/world/signs.js',[("plates.t.format = THREE.RedFormat;","plates.t.format = THREE.RedFormat; plates.t.userData.zmienna = true;")])
zmien('src/underground/okna.js',[("|| !a.array?.length) {","|| (!a.array?.length && !g.boundingBox)) {")])
for plik in ('src/underground/dworzec-druk.js','src/underground/metro-print.js'):
    p=f'{D}/{plik}'; s=open(p).read(); a="this.t = new THREE.CanvasTexture(this.cv);"; assert a in s,plik; s=s.replace(a,a+" this.t.userData.zmienna = true;"); open(p,'w').write(s)
