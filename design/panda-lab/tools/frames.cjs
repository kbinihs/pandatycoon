// idle 움직임 연속 프레임 + 성능 측정: node tools/frames.cjs '<spec>' out.png [frames=12] [stepMs=120]
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'); const root = path.join(__dirname, '..');
(async () => { const srv = http.createServer((q, r) => fs.readFile(path.join(root, q.url.split('?')[0]), (e, b) => { r.writeHead(e ? 404 : 200, { 'content-type': q.url.includes('.js') ? 'text/javascript' : 'text/html' }); r.end(b || ''); })).listen(0);
  const [spec, out, n = 12, ms = 120, tap = 0] = process.argv.slice(2), b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1200, height: 900 } }); p.on('pageerror', (e) => console.log('ERR', e.message));
  await p.goto(`http://localhost:${srv.address().port}/lab.html?w=300&h=300&s=${encodeURIComponent(spec)}`); await p.waitForFunction('window.ready');
  const url = await p.evaluate(([n, ms, tap]) => { const src = document.getElementById('c'), o = document.createElement('canvas'), cols = 6; o.width = 300 * cols; o.height = 300 * Math.ceil(n / cols); const g = o.getContext('2d'); for (let i = 0; i < n; i++) { if (tap && i === 1) window.tap(); go(ms / 1000); g.drawImage(src, (i % cols) * 300, ((i / cols) | 0) * 300); } return o.toDataURL(); }, [+n, +ms, +tap]);
  fs.writeFileSync(out, Buffer.from(url.split(',')[1], 'base64')); await b.close(); srv.close(); })();
