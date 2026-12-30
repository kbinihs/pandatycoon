// 앱을 띄워 만지고 찍는 도우미. const { open, SIZES } = require('./village.cjs')
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
const SHOTS = path.join(__dirname, 'shots'); fs.mkdirSync(SHOTS, { recursive: true });
const SIZES = { phone: [390, 844], tall: [820, 1180], wide: [1180, 820], phonewide: [844, 390] };
let srv, browser, starting;
/** save: 미리 넣어 둘 저장(function (game) {...} 문자열). day: 며칠째로 시작할지 */
async function open(size, { dpr = 2, keeper = '하늘', day = 1, ua, wait = true, prod = false, rate = 1, query = '' } = {}) {
  await (starting ??= (async () => { const v = await import('vite'), root = path.join(__dirname, '..'); srv = prod ? await v.preview({ root, preview: { port: 0 }, logLevel: 'error' }) : await v.createServer({ root, server: { port: 0, hmr: false, watch: null }, logLevel: 'error' }); if (!prod) await srv.listen(); browser = await chromium.launch(); })()); // 여러 화면을 한꺼번에 띄워도 서버와 브라우저는 하나
  const [width, height] = SIZES[size] ?? size, ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: dpr, hasTouch: true, userAgent: ua, locale: 'ko-KR' }), page = await ctx.newPage(), errors = [];
  page.on('pageerror', (e) => { errors.push(e.message); console.log('PAGE ERROR', e.stack); }); page.on('console', (m) => { if (['error', 'warning'].includes(m.type())) { errors.push(m.text()); console.log('CONSOLE', m.text()); } });
  const url = srv.resolvedUrls.local[0] + '?debug' + query; const cdp = await ctx.newCDPSession(page); if (rate > 1) await cdp.send('Emulation.setCPUThrottlingRate', { rate }); await page.goto(url); if (wait) { await page.waitForFunction(() => window.__village && __village.stage !== 'loading', null, { timeout: 60000 }); if (day > 1) await page.evaluate((d) => { const { game } = __kit; while (game.day < d) game.advanceDay(); __village.world.syncActors(); while (!__village.world.warm(50)); }, day); if (keeper) await page.evaluate((k) => { if (__village.stage === 'name') __village.named(k); }, keeper); }
  const api = {
    page, errors, url, shot: async (name, clip) => { await page.screenshot({ path: path.join(SHOTS, name + '.png'), clip }); return path.join(SHOTS, name + '.png'); }, sleep: (ms) => page.waitForTimeout(ms),
    /** 판다가 화면 어디 있는지 */ where: (id) => page.evaluate((i) => { const w = __village.world, a = w.actor(i), h = a.head, s = w.camera.toScreen(h.x, h.y), f = w.camera.toScreen(a.x, a.y); return { x: s.x, y: s.y, r: h.r * w.camera.zoom, fx: f.x, fy: f.y, pose: a.panda.showing, doing: a.brain.doing }; }, id),
    /** 연속 장면을 한 장에. clip 은 화면 px */ strip: async (name, n, ms, { clip, cols = 6, scale = 0.5 } = {}) => { const c = clip ?? { x: 0, y: 0, width, height }, list = []; for (let i = 0; i < n; i++) { const t = Date.now(); list.push((await page.screenshot({ clip: c, type: 'jpeg', quality: 80 })).toString('base64')); await page.waitForTimeout(Math.max(0, ms - (Date.now() - t))); } const p2 = await ctx.newPage(); await p2.setContent(`<body style="margin:0;width:${cols * c.width * scale}px;display:grid;grid-template-columns:repeat(${cols},1fr);gap:2px;background:#fff">${list.map((b) => `<img style="width:100%" src="data:image/jpeg;base64,${b}">`).join('')}`); await p2.setViewportSize({ width: Math.round(cols * c.width * scale), height: 100 }); await p2.screenshot({ path: path.join(SHOTS, name + '.png'), fullPage: true, scale: 'css' }); await p2.close(); },
    close: () => ctx.close(),
  };
  return api;
}
const done = async () => { await browser?.close(); await srv?.close?.(); };
module.exports = { open, done, SIZES, SHOTS };
