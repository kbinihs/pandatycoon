// 사용: node tools/shoot.cjs lab '<specs json>' out.png [w h dpr]  |  node tools/shoot.cjs page out.png [dpr] [행별 저장 접두사]
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..'), mime = { '.html': 'text/html', '.js': 'text/javascript', '.png': 'image/png' };
(async () => {
  const srv = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(q.url.split('?')[0])); fs.readFile(f, (e, b) => { r.writeHead(e ? 404 : 200, { 'content-type': mime[path.extname(f)] || 'text/plain' }); r.end(b || ''); }); }).listen(0);
  const base = `http://localhost:${srv.address().port}/`, a = process.argv.slice(2), br = await chromium.launch();
  const err = (p) => { p.on('pageerror', (e) => console.log('ERR', e.message)); p.on('console', (m) => ['error', 'warning'].includes(m.type()) && console.log('CON', m.text())); };
  if (a[0] === 'lab') {
    const [, s, out, w = 820, h = 420, d = 1] = a, p = await br.newPage({ viewport: { width: +w, height: +h }, deviceScaleFactor: +d }); err(p);
    await p.goto(`${base}lab.html?w=${w}&h=${h}&s=${encodeURIComponent(s)}`); await p.waitForFunction('window.ready', null, { timeout: 60000 }); await p.screenshot({ path: out }); console.log(await p.evaluate('JSON.stringify(stats)'));
  } else {
    const [, out, d = 1] = a, p = await br.newPage({ viewport: { width: 820, height: 1180 }, deviceScaleFactor: +d }); err(p);
    await p.goto(base + 'index.html?shot=1'); await p.waitForFunction('window.ready', null, { timeout: 120000 }); await p.screenshot({ path: out, fullPage: true }); console.log(await p.evaluate('JSON.stringify(stats)'));
    if (a[3]) for (const id of ['family', 'growth', 'faces', 'poses1', 'poses2']) await p.locator('#' + id).screenshot({ path: `${a[3]}-${id}.png` });
  }
  await br.close(); srv.close();
})();
