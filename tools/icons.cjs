// 앱 아이콘을 판다 렌더러로 그려 public/icons 에 뽑는다: npm run icons
const { open, done } = require('./village.cjs'), fs = require('fs'), path = require('path');
(async () => {
  const v = await open('wide', { dpr: 1 }), dir = path.join(__dirname, '../public/icons'); fs.mkdirSync(dir, { recursive: true });
  const make = (size, pad) => v.page.evaluate(([size, pad]) => { // pad: 가장자리 여백 비율(maskable은 넉넉히)
    const c = document.createElement('canvas'); c.width = c.height = size; const g = c.getContext('2d'), k = size / 100, bg = g.createLinearGradient(0, 0, 0, size); bg.addColorStop(0, '#cfe6ee'); bg.addColorStop(0.62, '#fbeed6'); bg.addColorStop(0.63, '#c4dba0'); bg.addColorStop(1, '#a9ca84'); g.fillStyle = bg; g.fillRect(0, 0, size, size);
    __kit.puff(g, size * 0.5, size * 0.62, size * 0.7, size * 0.1, [218, 228, 178], 0.9); for (const [x, y, a, q] of [[4, 34, -0.5, 0.42], [96, 30, Math.PI + 0.5, 0.42], [2, 52, 0.1, 0.34], [98, 50, Math.PI - 0.1, 0.34]]) { g.save(); g.translate(x * k, y * k); g.rotate(a); g.scale(k * q, k * q); __kit.prop(g, 'leaf', -20, -80, 1, 0, k * q); g.restore(); }
    const px = Math.round(size * (1 - pad * 2)); const f = __kit.faceCanvas('first', px, 'happy'); g.drawImage(f, size * pad, size - px + size * 0.005); return c.toDataURL('image/png');
  }, [size, pad]);
  for (const [name, size, pad] of [['icon-192', 192, 0.03], ['icon-512', 512, 0.03], ['maskable-512', 512, 0.08], ['apple-touch-icon', 180, 0.03]]) fs.writeFileSync(path.join(dir, name + '.png'), Buffer.from((await make(size, pad)).split(',')[1], 'base64'));
  await v.close(); await done(); console.log('아이콘 4장을 만들었습니다');
})();
