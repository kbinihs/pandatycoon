// 네 화면 크기를 한 바퀴 돌며 찍고 콘솔 오류를 센다: node tools/tour.cjs [돌본 날]
const { open, done } = require('./village.cjs');
(async () => {
  const day = +(process.argv[2] ?? 1); let bad = 0;
  for (const size of ['phone', 'tall', 'wide', 'phonewide']) {
    const v = await open(size, { dpr: size === 'phone' ? 2 : 1, day }), m = v.page.mouse; await v.sleep(6500); await v.shot(`tour-${size}-1`); let q = await v.where('first'); await m.click(q.x, q.y); await v.sleep(900); await v.shot(`tour-${size}-2`);
    q = await v.where('first'); await m.move(q.x, q.y); await m.down(); await v.sleep(900); await m.up(); await v.sleep(1800); await v.shot(`tour-${size}-3`); await v.page.locator('.btn.bottom').click(); await v.sleep(1500); bad += v.errors.length; await v.close();
  }
  await done(); console.log('콘솔 오류', bad); process.exitCode = bad ? 1 : 0;
})();
