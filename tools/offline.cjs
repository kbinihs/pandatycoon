// 빌드한 앱이 오프라인에서 열리고 저장이 이어지는지: npm run build && node tools/offline.cjs
const { open, done } = require('./village.cjs');
(async () => {
  const v = await open('phone', { prod: true, dpr: 1 }), ctx = v.page.context(); await v.page.evaluate(() => { __kit.game.addLeaves(7); __kit.game.rename('first', '콩이'); }); await v.page.waitForFunction(() => navigator.serviceWorker.controller, null, { timeout: 20000 }); await v.sleep(2500);
  await ctx.setOffline(true); await v.page.reload(); await v.page.waitForFunction(() => window.__village?.stage === 'play', null, { timeout: 30000 }); await v.sleep(800);
  console.log('오프라인으로 다시 열기:', JSON.stringify(await v.page.evaluate(async () => { await document.fonts.ready; const g = __kit.game; return { day: g.day, leaves: g.state.leaves, name: g.panda('first').name, keeper: g.state.keeper, font: document.fonts.check('20px Jua', '판다') }; })), '오류', v.errors.length);
  await v.shot('offline'); await v.close(); await done();
})();
