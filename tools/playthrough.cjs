// 1일째부터 아이처럼 손으로만 이어서 논다: 도장 넷 → 선물 → 가게 → 밤 → 일기 → 다음 날. 못 찍는 도장이나 막히는 곳이 있으면 실패로 끝난다.
//   node tools/playthrough.cjs [며칠째까지=12] [phone|tall|wide|phonewide] [--shots]
const { open, done } = require('./village.cjs');
const args = process.argv.slice(2), DAYS = +(args.find((a) => /^\d+$/.test(a)) ?? 12), SIZE = args.find((a) => /^(phone|tall|wide|phonewide)$/.test(a)) ?? 'phone', SHOTS = args.includes('--shots');
const WISH = ['꽃밭', '울타리', '해먹', '등불', '하늘색 지붕', '그네', '연못', '미끄럼틀', '풀색 지붕', '보라색 지붕'];
const NAME = { pet: '쓰다듬기', feed: '밥', hug: '안기', play: '놀이', weigh: '몸무게', brush: '빗질', clean: '청소', check: '청진기', twins: '쌍둥이' };

(async () => {
  const v = await open(SIZE, { dpr: 1 }), { page } = v, m = page.mouse, sleep = v.sleep, rows = []; let step = '';
  const now = () => page.evaluate(() => __village.world.t), day = () => page.evaluate(() => { const g = __kit.game.state, d = g.slices.day.data; return { day: g.day, tasks: d.tasks, done: d.done, phase: d.phase, gifts: d.gifts, diary: d.diary.map((e) => e.day), leaves: g.leaves, placed: { ...g.placed }, owned: g.slices.decor?.data.owned ?? [] }; });
  const until = async (what, fn, arg, sec = 60) => { try { return await page.waitForFunction(fn, arg, { timeout: sec * 1000, polling: 150 }); } catch { throw new Error(`${step}: ${what} — ${sec}초를 기다려도 되지 않음`); } };
  const click = async (sel, what = sel) => { try { await page.locator(sel).first().click({ timeout: 8000 }); } catch (e) { throw new Error(`${step}: ${what}을(를) 누를 수 없음 — ${String(e.message).split('\n').slice(0, 14).join(' / ')}`); } };
  const tool = async (label) => { const b = page.locator('.tools .tool', { hasText: label }); if ((await b.getAttribute('aria-pressed')) !== 'true') await click(`.tools .tool:has-text("${label}")`, label); await sleep(450); };
  const hand = async () => { const on = page.locator('.tools .tool.on'); if (await on.count()) { await on.first().click(); await sleep(400); } };
  /** 화면에 얼굴이 보이고 누를 수 있는 판다. 없으면 화면 끝의 얼굴 버튼이나 밀기로 찾는다 */
  const find = async (ids) => {
    for (let i = 0; i < 24; i++) {
      const q = await page.evaluate((ids) => { const w = __village.world, c = w.camera, out = [];
        for (const a of w.actors) { if (ids && !ids.includes(a.id)) continue; if (a.hidden || a.carrier || (a.newborn && !ids)) continue; const h = a.head, p = a.newborn ? { x: a.x, y: a.y - 26 } : { x: h.x, y: h.y + h.r * 0.2 }, s = c.toScreen(p.x, p.y); if (s.x < 24 || s.x > c.w - 24 || w.actorAt(p.x, p.y)?.actor !== a || document.elementFromPoint(s.x, s.y)?.id !== 'village') continue; out.push({ id: a.id, x: s.x, y: s.y, r: h.r * c.zoom, busy: a.brain.prio >= 2 || a.asleep ? 1 : 0 }); }
        return out.sort((a, b) => a.busy - b.busy || Math.abs(a.x - c.w / 2) - Math.abs(b.x - c.w / 2))[0] ?? null; }, ids);
      if (q) return q; const f = page.locator('.finder .btn'); if (i % 4 === 3 && (await f.count())) await f.first().click().catch(() => {}); await sleep(500);
    } return null;
  };
  const rub = async (q, n = 26) => { const r = Math.max(16, q.r * 0.5); await m.move(q.x, q.y); await m.down(); for (let i = 0; i < n; i++) { await m.move(q.x + Math.sin(i * 1.1) * r, q.y + Math.cos(i * 0.7) * r * 0.3, { steps: 3 }); await sleep(18); } await m.up(); };
  const DO = {
    async pet() { await hand(); const q = await find(); if (q) await rub(q); },
    async feed() { await tool('밥'); await click('.btn.food:has-text("사과")'); const q = await find(); if (q) await m.click(q.x, q.y); },
    async hug() { await hand(); const q = await find(); if (!q) return; await m.click(q.x, q.y); await sleep(500); const b = page.locator('.btn.hug', { hasText: '안아' }); if (!(await b.count())) return; await b.click({ timeout: 4000 }).catch(() => {}); await sleep(3200); await click('.btn.bottom', '내려 주기'); await sleep(1300); },
    async play() { await tool('놀이'); const q = await find(); if (q) await m.click(q.x, q.y); },
    async weigh() { await tool('돌봄'); await click('.btn.care:has-text("체중계")'); await sleep(900); const q = await find(); if (q) await m.click(q.x, q.y); },
    async brush() { await tool('돌봄'); await click('.btn.care:has-text("빗"):not(:has-text("빗자루"))'); const q = await find(); if (q) await rub(q, 60); },
    async check() { await tool('돌봄'); await click('.btn.care:has-text("청진기")'); const q = await find(); if (q) await m.click(q.x, q.y); },
    async clean() { await tool('돌봄'); await click('.btn.care:has-text("빗자루")'); const p = await page.evaluate(() => { const w = __village.world, e = w.entities.find((o) => o.kind === 'mess' && o.swept < 0 && w.camera.sees(o.x, 20)); return e ? w.camera.toScreen(e.x, e.y - 12) : null; }); if (p) await m.click(p.x, p.y); else await sleep(700); },
    async twins() { await hand(); { const b = await page.locator('.day-slot .btn[aria-label^="쌍둥이"]').first().boundingBox(); await m.click(b.x + b.width / 2, b.y + b.height / 2); } // 살랑살랑 움직이는 버튼이라 자리를 눌러 준다
      await sleep(2200); const q = await find(['gom', 'hu']); if (q) await rub(q); },
  };
  /** 그 일을 했다고 저장될 때까지. 한 번에 안 되면 아이처럼 다시 해 본다 */
  const perform = async (t) => {
    for (let i = 1; i <= 6; i++) { await DO[t](); const t0 = Date.now(); while (Date.now() - t0 < (['feed', 'play', 'weigh', 'check'].includes(t) ? 24000 : 5000)) { if ((await day()).done.includes(t)) return i; await sleep(250); } }
    await v.shot(`play-stuck-${t}`); throw new Error(`${step}: '${NAME[t]}' 도장을 찍을 수 없음`);
  };
  const shop = async () => {
    const got = []; for (let n = 0; n < 3; n++) {
      await tool('꾸미기'); const can = await page.locator('.btn.good.buy').evaluateAll((l) => l.map((b) => b.getAttribute('aria-label'))), want = WISH.find((w) => can.includes(w)); if (!want) { await click('.shop .close', '가게 닫기'); break; }
      const before = await day(); await click(`.btn.good[aria-label="${want}"]`); if (SHOTS) { await sleep(350); await v.shot(`play-${before.day}-shop`); } await click('.shop .acts .btn.wide', '사기'); await sleep(900);
      if (!want.includes('지붕')) { if (SHOTS) await v.shot(`play-${before.day}-place`); const pins = page.locator('.btn.spot:not(.taken):not([disabled])'); if (await page.locator('.map').count()) await ((await pins.count()) ? pins.first() : page.locator('.btn.spot:not([disabled])').first()).click({ timeout: 5000 }); else { const p = await page.evaluate(() => { const { game, SLOTS } = __kit, w = __village.world, s = SLOTS.find((q) => !game.state.placed[q.id]) ?? SLOTS[0]; return w.camera.toScreen(s.x, s.y - 20); }); await m.click(p.x, p.y); } }
      await until(`${want} 놓기`, (n) => Object.values(__kit.game.state.placed).filter(Boolean).length !== n || __kit.ui.tool === null, Object.values(before.placed).filter(Boolean).length, 10); const after = await day(); if (after.leaves >= before.leaves) throw new Error(`${step}: ${want} 값을 치르지 않음`); got.push(want);
      const used = await page.waitForFunction(() => [...__village.world.placed.values()].find((p) => p.user)?.def.id, null, { timeout: 16000, polling: 200 }).then((h) => h.jsonValue(), () => ''); if (used && SHOTS) { await sleep(2500); await v.shot(`play-${before.day}-used-${used}`); } await sleep(400);
    } return got;
  };
  let bad = '';
  try {
    for (let d = 1; d <= DAYS; d++) {
      step = `${d}일째`; const w0 = Date.now(); let s = await day(); if (s.day !== d) throw new Error(`${step}: 날이 ${s.day}일째로 되어 있음`);
      await until('도구 줄이 나오기', () => !__kit.ui.quiet && !__kit.ui.scenes.length && !!document.querySelector('.bars:not(.away) .tools'), null, 90); const ready = (Date.now() - w0) / 1000; if (SHOTS) { await sleep(800); await v.shot(`play-${d}-1`); }
      const tries = {}; for (const t of s.tasks) if (!(await day()).done.includes(t)) tries[t] = await perform(t); const stamped = (Date.now() - w0) / 1000;
      await until('선물 상자', () => !!document.querySelector('.day-openit'), null, 60); await sleep(500); if (SHOTS) await v.shot(`play-${d}-2-gift`); const had = (await day()).leaves; await click('.day-openit', '열어 보기'); await until('잎 받기', (n) => __kit.game.state.leaves > n, had, 12); const leaves = (await day()).leaves - had;
      const bought = await shop(); await until('밤과 일기', () => !!document.querySelector('.day-open .btn.wide'), null, 150); s = await day(); if (s.phase !== 'night' || !s.diary.includes(d)) throw new Error(`${step}: 일기가 없음`); if (SHOTS) { await sleep(900); await v.shot(`play-${d}-3-diary`); } await click('.day-open .btn.wide', '잘 자요'); await sleep(900); if (SHOTS) await v.shot(`play-${d}-4-night`);
      rows.push({ 날: d, 할일: s.tasks.map((t) => NAME[t] + (tries[t] > 1 ? `(${tries[t]}번째)` : '')).join(' '), '도구까지(초)': Math.round(ready), '도장 넷(초)': Math.round(stamped), '하루(초)': Math.round((Date.now() - w0) / 1000), 받은잎: leaves, 산것: bought.join(', ') || '-', 남은잎: s.leaves }); console.log(JSON.stringify(rows.at(-1)));
      if (d < DAYS) { const b = await page.locator('.hold').boundingBox(); await m.move(b.x + b.width / 2, b.y + b.height / 2); await m.down(); await sleep(1300); await m.up(); await click('.window .btn:has-text("다음 날로 넘기기")'); await click('.window .btn:has-text("정말 넘기기")'); await until('새 아침', (n) => __kit.game.day === n && !__village.curtain, d + 1, 60); }
    }
  } catch (e) { bad = e.message; await v.shot('play-failed'); }
  console.table(rows); if (bad) console.log('막힘:', bad); console.log('콘솔 오류', v.errors.length); await v.close(); await done(); process.exitCode = bad || v.errors.length ? 1 : 0;
})();
