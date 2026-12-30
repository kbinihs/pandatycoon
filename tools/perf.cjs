// 성능 재기: node tools/perf.cjs [돌본 날=31]. 다섯 마리가 있는 1180×820(화소 배율 2)에서 CPU 1배와 4배 감속
const { open, done } = require('./village.cjs');
(async () => {
  for (const [size, rate] of [['wide', 1], ['wide', 4], ['phone', 4]]) {
    const v = await open(size, { day: +(process.argv[2] ?? 31), rate, query: process.argv.includes('adapt') ? '&adapt' : '' }); const rest = await v.page.evaluate(() => { const t = performance.now(); while (!__village.world.warm(100, true)); return Math.round(performance.now() - t); }); await v.sleep(1500);
    await v.page.evaluate(() => { __village.perf.frames.length = __village.perf.work.length = 0; }); await v.sleep(8000);
    const r = await v.page.evaluate(() => { const P = __village.perf, q = (a, p) => +[...a].sort((x, y) => x - y)[Math.floor(a.length * p)].toFixed(1), b = __village.world.bytes; return { frames: P.frames.length, 간격중앙: q(P.frames, 0.5), 간격95: q(P.frames, 0.95), 셈중앙: q(P.work, 0.5), 셈95: q(P.work, 0.95), 첫굽기ms: Math.round(P.bakeMs), 첫화면ms: Math.round(P.readyMs), 배경MB: +(b.scene / 1e6).toFixed(1), 판다MB: +(b.pandas / 1e6).toFixed(1) }; });
    console.log(size, `화소 ${await v.page.evaluate(() => __village.world.camera.dpr)}`, `나머지 포즈 굽기 ${rest}ms`, `CPU ${rate}배 감속`, JSON.stringify(r)); await v.close();
  }
  await done();
})();
