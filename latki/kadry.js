// Kadry skatera gracza z bliska. Strona: npm run dev, adres ?deska&pora=golden, po wczytaniu miasta wklej w konsoli, potem: await KADR('wlosy') itd.
// Każde wywołanie zatrzymuje grę i zostawia na ekranie jeden kadr do zrzutu. Powrót do gry: odśwież stronę.
window.KADR = await (async () => {
  const A = window.__app, r = A.skate.rider; while (!A.far?.ready) await new Promise((q) => setTimeout(q, 500)); A.graphics.use('wysoka'); await new Promise((q) => setTimeout(q, 3000)); window.requestAnimationFrame = () => 0; await new Promise((q) => setTimeout(q, 200));
  const b0 = { p: r.board.position.clone(), q: r.board.quaternion.clone() }, V = A.camera.position.constructor;
  // [odległość, kąt od przodu w radianach, wysokość kamery, wysokość celu, fov, ustawienie deski, pęd włosów w metrach]
  const K = { wlosy: [0.9, 0.5, 1.72, 1.66, 30], tyl: [0.9, 2.6, 1.78, 1.66, 30], ped: [0.9, 1.4, 1.72, 1.66, 30, null, [-0.018, 0, 0]], postac: [2.6, 0.5, 1.3, 0.92, 40], ucho: [0.55, 1.5, 1.66, 1.63, 26], rekaw: [0.95, 0.7, 1.25, 1.12, 32], kolana: [1.1, 2.5, 0.75, 0.5, 34], buty: [0.75, 0.9, 0.45, 0.14, 34], wiatr: [1.7, 0.7, 1.2, 1.05, 38, null, [0, 0, 0.014], [0, 0, 0.026]], wierzch: [0.85, 1.2, 1.35, 0.9, 40, 'wierzch'], spod: [0.85, 1.2, 1.0, 0.9, 40, 'spod'], wozek: [0.42, 0.9, 1.0, 0.9, 40, 'spod'] };
  return (name) => {
    const [d, ang, up, aim, fov, deska, ped, wiatr] = K[name], m = r.turn.matrixWorld.elements, y = r.root.position.y, yaw = Math.atan2(m[2], m[0]) + ang, C = A.camera; r.root.visible = true; r.fig.mesh.visible = !deska; r.board.position.copy(b0.p); r.board.quaternion.copy(b0.q);
    if (deska) { r.board.position.set(0, 0.9, 0); r.board.rotation.set(deska === 'spod' ? Math.PI / 2 : 0, 0.3, 0, 'YXZ'); if (deska === 'spod') { const c = new V(m[12] + Math.cos(yaw) * d, y + up, m[14] + Math.sin(yaw) * d); r.root.updateMatrixWorld(true); const o = r.board.getWorldPosition(new V()), dir = c.sub(o).normalize(), q = r.root.getWorldQuaternion(r.board.quaternion.clone()).invert(); r.board.quaternion.copy(q.multiply(r.board.quaternion.clone().setFromUnitVectors(new V(0, -1, 0), dir))); } }
    r.fig.uniforms?.uPed?.value.set(...(ped ?? [0, 0, 0])); r.fig.uniforms?.uWiatr?.value.set(...(wiatr ?? [0, 0, 0])); r.root.updateMatrixWorld(true); C.position.set(m[12] + Math.cos(yaw) * d, y + up, m[14] + Math.sin(yaw) * d); C.fov = fov; C.near = 0.05; C.updateProjectionMatrix(); C.lookAt(m[12], y + aim, m[14]); C.updateMatrixWorld(true); A.sky.refresh?.(); A.post.render(A.scene, C); A.post.render(A.scene, C); return name;
  };
})();
