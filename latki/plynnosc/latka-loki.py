# Nowy wygląd deskorolkarza najpierw idzie na kartę i kompiluje shader, dopiero potem się pokazuje; miasto nie przechodzi próby drugi raz. Plik agenta 5 (src/main.js). Po latka-porcje.
import sys
p=f'{sys.argv[1]}/src/main.js'; s=open(p).read()
a="const f = await wyglad('loki'); skate.rider.wear(f); body.wear(f.blizniak(), f.blizniak()); await world.warm(renderer, camera, post.enabled ? post.main : null);"
b="const [f, { Porcje, wgrajSiatke }, { compile }] = await Promise.all([wyglad('loki'), import('./world/porcje.js'), import('./world/shaders.js')]), cel = post.enabled ? post.main : null, porcje = new Porcje(renderer); for (const u of Object.values(f.uniforms)) if (u.value?.isTexture) { renderer.initTexture(u.value); await porcje.krok(Infinity); } await wgrajSiatke(renderer, f.mesh.geometry, porcje); await compile(renderer, [f.mesh], camera, scene, cel); await world.prime(renderer, camera, cel, 4, [f.mesh]); skate.rider.wear(f); body.wear(f.blizniak(), f.blizniak());"
assert s.count(a)==1; open(p,'w').write(s.replace(a,b))
