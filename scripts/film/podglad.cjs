const { chromium } = require('playwright'); const http = require('http');
const port = +process.argv[2] || 7001, base = process.argv[3] || 'http://localhost:5300';
(async () => {
  const b = globalThis.B = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 320, height: 180 } }); const t0 = Date.now(); const T = () => ((Date.now() - t0) / 1000).toFixed(1);
  const seen = new Set(); p.on('console', m => { const x = m.text(); if (/GPU stall|willReadFreq|non-indexed/.test(x)) return; const k = x.slice(0, 80); if (seen.has(k)) return; seen.add(k); console.log(T(), '[' + m.type() + ']', x.slice(0, 1500)); });
  p.on('pageerror', e => console.log(T(), 'PAGEERR', e.message.slice(0, 500)));
  await p.addInitScript(() => { try { localStorage.setItem('warszawa3d.grafika', JSON.stringify({ preset: 'wysoka', own: { limit: 0 } })); } catch {} 
    let app; Object.defineProperty(window, '__app', { configurable: true, get: () => app, set(v) { app = v; const R = v.renderer.render.bind(v.renderer); window.__go = false; v.renderer.render = (s, c) => { if (s === v.scene && !window.__go && s.matrixWorldAutoUpdate) return; R(s, c); }; const D = v.sky.castShadows.bind(v.sky); v.sky.castShadows = (...a) => { if (window.__go) D(...a); }; } }); });
  await p.goto(`${base}/?x=352&z=262&y=0&yaw=305&pitch=6&pora=day`, { timeout: 120000, waitUntil: 'commit' });
  await p.waitForFunction(() => window.__app, null, { timeout: 300000, polling: 500 }); console.log(T(), 'app');
  p.waitForFunction(() => window.__app.far?.ready, null, { timeout: 900000, polling: 1000 }).then(() => { console.log(T(), 'far ready'); });
  http.createServer((q, r) => { let s = ''; q.on('data', d => s += d); q.on('end', async () => { try { const o = await p.evaluate(new Function('return (' + s + ')')()); r.end(typeof o === 'string' ? o : JSON.stringify(o)); } catch (e) { r.statusCode = 500; r.end(String(e.message || e).slice(0, 2000)); } }); }).listen(port, () => console.log('listen', port));
})();
