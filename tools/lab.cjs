// 판다 실험실 촬영: node tools/lab.cjs still '<specs>' out.png [w h t dpr] | strip '<spec>' '<script>' out.png [n step cell cols walk]
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
(async () => {
  const { createServer } = await import('vite'), srv = await createServer({ root: path.join(__dirname, '..'), server: { port: 0 }, logLevel: 'error' }); await srv.listen();
  const b = await chromium.launch(), p = await b.newPage(); p.on('pageerror', (e) => console.log('ERR', e.message)); p.on('console', (m) => m.type() === 'error' && console.log('CON', m.text()));
  await p.goto(`${srv.resolvedUrls.local[0]}tools/lab/index.html`); await p.waitForFunction('window.ready');
  const a = process.argv.slice(2); let out;
  if (a[0] === 'still') { out = a[2]; console.log(JSON.stringify(await p.evaluate(([s, w, h, t, d]) => api.still(s, w, h, t, d), [JSON.parse(a[1]), +(a[3] ?? 820), +(a[4] ?? 420), +(a[5] ?? 1.2), +(a[6] ?? 1)]))); }
  else { out = a[3]; await p.evaluate(([s, sc, n, st, c, co, w]) => api.strip(s, sc, n, st, c, co, w), [JSON.parse(a[1]), JSON.parse(a[2]), +(a[4] ?? 18), +(a[5] ?? 0.1), +(a[6] ?? 300), +(a[7] ?? 6), +(a[8] ?? 0)]); }
  fs.writeFileSync(out, Buffer.from((await p.evaluate(() => document.querySelector('canvas').toDataURL())).split(',')[1], 'base64')); await b.close(); await srv.close();
})();
