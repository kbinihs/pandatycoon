// 제안서 검증: node tools/proposal.cjs <http 주소> <출력 폴더>   (서버는 따로 띄운다)
const { chromium } = require('playwright');
(async () => {
  const [base, out] = process.argv.slice(2), br = await chromium.launch(); let bad = 0;
  for (const [name, w, h, dpr] of [['tablet', 820, 1180, 2], ['phone', 390, 844, 2]]) {
    const cx = await br.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: dpr, hasTouch: true }), p = await cx.newPage();
    p.on('pageerror', (e) => { bad++; console.log(name, 'ERR', e.message); }); p.on('console', (m) => { if (['error', 'warning'].includes(m.type())) { bad++; console.log(name, m.type(), m.text(), m.location().url); } });
    await p.goto(base + '/proposal.html'); const t0 = Date.now();
    await p.evaluate(async () => { window.__st = (await import('./proposal.js')).stages; });
    await p.waitForFunction(() => window.__st[0].todo === false, null, { timeout: 60000 }); console.log(name, 'cover ready ms', Date.now() - t0);
    const H = await p.evaluate(() => document.body.scrollHeight); for (let y = 0; y < H; y += h * 0.6) { await p.evaluate((y) => scrollTo(0, y), y); await p.waitForTimeout(300); await p.waitForFunction(() => window.__st.every((s) => !s.seen || (s.todo === false && s.actors.every((a) => a.fade >= 1))), null, { timeout: 60000 }); }
    await p.evaluate(() => scrollTo(0, 0)); await p.waitForTimeout(500); console.log(name, 'all ready ms', Date.now() - t0, await p.evaluate(async () => JSON.stringify((await import('./paint.js')).stats)));
    console.log(name, await p.evaluate(() => JSON.stringify({ h: document.body.scrollHeight, overflowX: document.documentElement.scrollWidth - innerWidth, small: [...document.querySelectorAll('button,summary,input:not([hidden])')].filter((e) => { const b = e.getBoundingClientRect(); return b.height && b.height < 48; }).length })));
    await p.screenshot({ path: `${out}/proposal-${name}.png`, fullPage: true }); await cx.close();
  }
  console.log('console problems:', bad); await br.close();
})();
