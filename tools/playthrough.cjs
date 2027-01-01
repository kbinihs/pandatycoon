// 1일째부터 아이처럼 손으로만 이어서 논다: 부탁 넷 → 선물 → 가게 → 10시의 새 부탁(홀숫날은 넷 다, 짝숫날은 둘만 하고 1시까지) → 해질녘 → 밤 → 일기 → 아침 버튼. 시각은 __day.setHour 로 넘긴다. 못 찍는 도장이나 막히는 곳이 있으면 실패로 끝난다.
// 날은 아이가 밤에 누르는 '다음 날 아침으로'로 넘긴다. 끝까지 가면 그동안 나오지 않은 종류의 부탁도 하나씩 만들어 손으로 들어준다.
//   node tools/playthrough.cjs [며칠째까지=16] [phone|tall|wide|phonewide] [--shots] [--from=며칠째부터] [--rest: 날은 건너뛰고 종류마다 하나씩만]
const { open, done } = require('./village.cjs');
const args = process.argv.slice(2), DAYS = +(args.find((a) => /^\d+$/.test(a)) ?? 16), SIZE = args.find((a) => /^(phone|tall|wide|phonewide)$/.test(a)) ?? 'phone', SHOTS = args.includes('--shots'), REST = args.includes('--rest'), FROM = +(args.find((a) => a.startsWith('--from='))?.slice(7) ?? 1);
const WISH = ['꽃밭', '울타리', '해먹', '등불', '하늘색 지붕', '그네', '연못', '미끄럼틀', '풀색 지붕', '보라색 지붕'];
const NAME = { pet: '쓰다듬기', spot: '좋아하는 곳', hug: '안기', hello: '찾아 누르기', lull: '재우기', feed: '밥', ball: '공놀이', bubble: '비눗방울', ride: '타기', play: '놀이', weigh: '몸무게', brush: '빗질', clean: '청소', check: '진찰', place: '놓기', move: '꾸미기', twins: '쌍둥이' };
const FOOD = { bamboo: '대나무', shoot: '죽순', carrot: '당근', apple: '사과', bread: '판다빵', milk: '우유' }, WHO = { mom: '파니', dad: '판돌', first: '판디', gom: '누누', hu: '누룽지' };
/** 부탁 하나를 한 낱말로: 누가 무엇을. ~ 는 누구에게 해 주어도 되는 부탁 */
const say = (t) => `${t.who.length > 1 ? '모두' : t.by ? WHO[t.by] + (t.who.length ? '' : '~') : '아무나'} ${NAME[t.what]}${t.x ? `(${FOOD[t.x] ?? t.x})` : ''}`;

(async () => {
  const v = await open(SIZE, { dpr: 1, day: REST ? 12 : FROM }), { page } = v, m = page.mouse, sleep = v.sleep, rows = []; let step = '';
  const now = () => page.evaluate(() => __village.world.t), day = () => page.evaluate(() => { const g = __kit.game.state, d = g.slices.day.data; return { day: g.day, tasks: d.tasks, done: d.done, phase: d.phase, hour: d.hour, wave: d.wave, told: !!d.told, gifts: d.gifts, theme: d.theme, diary: d.diary.map((e) => e.day), leaves: g.leaves, placed: { ...g.placed }, owned: g.slices.decor?.data.owned ?? [] }; });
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
  /** 1초에 두 번 반 왕복. 답을 기다리지 않고 제때 보낸다: 기다리면 느린 화면에서 첫 움직임이 늦어 길게 누르기(안기)가 된다 */
  const rub = async (q, n = 26) => { const r = Math.max(16, q.r * 0.5), list = []; await m.move(q.x, q.y); const t0 = Date.now(); list.push(m.down()); for (let t = 0; t < n * 0.08; t = (Date.now() - t0) / 1000) { list.push(m.move(q.x + Math.sin(t * 15.7) * r, q.y + Math.sin(t * 9) * r * 0.3)); await sleep(16); } list.push(m.up()); await Promise.all(list); };
  /** 도장을 누르면 그 판다 쪽으로 화면이 간다. 통통 튀는 버튼이라 자리를 눌러 준다 */
  const stamp = async (i) => { const b = await page.locator('.day-slot .btn').nth(i).boundingBox(); if (!b) return; await m.click(b.x + b.width / 2, b.y + b.height / 2); await sleep(1500); };
  const pickToy = async (label) => { await tool('놀이'); await click(`.btn.toy[aria-label="${label}"]`, label); await sleep(300); }, care = async (label) => { await tool('돌봄'); await click(`.tray .btn.care:has(span:text-is("${label}"))`, label); await sleep(label === '체중계' ? 900 : 300); };
  const tap = async (ids) => { const q = await find(ids); if (q) await m.click(q.x, q.y); return q; }, press = (sel) => page.locator(sel).first().click({ timeout: 4000 }).catch(() => {});
  /** 가게에서 물건 하나를 골라 놓는다 */
  const decorate = async (label) => {
    await tool('꾸미기'); const b = page.locator(label ? `.btn.good[aria-label="${label}"]` : '.btn.good.placed:not([aria-label*="지붕"]), .btn.good.home, .btn.good.buy').first(); if (!(await b.count())) { await click('.shop .close'); return; } const name = await b.getAttribute('aria-label'); await b.click(); await sleep(350); if (SHOTS) await v.shot('play-shop'); await click('.shop .acts .btn.wide', `${name} 놓기`); await sleep(900); if (name.includes('지붕')) return;
    const pins = page.locator('.btn.spot:not(.taken):not([disabled])'); if (await page.locator('.map').count()) await ((await pins.count()) ? pins.first() : page.locator('.btn.spot:not([disabled])').first()).click({ timeout: 5000 }); else { const p = await page.evaluate(() => { const { game, SLOTS } = __kit, w = __village.world, s = SLOTS.find((q) => !game.state.placed[q.id]) ?? SLOTS[0]; return w.camera.toScreen(s.x, s.y - 20); }); await m.click(p.x, p.y); }
    await sleep(1200);
  };
  const embrace = async (ids, pats) => { await hand(); if (!(await tap(ids))) return; await sleep(500); const b = page.locator('.btn.hug', { hasText: '안아' }); if (!(await b.count())) return; await b.click({ timeout: 4000 }).catch(() => {}); await sleep(1600); const c = page.viewportSize(); for (let i = 0; i < pats; i++) { await m.click(c.width / 2, c.height * 0.5); await sleep(330); } await sleep(1600); if (SHOTS && pats) await v.shot('play-lull'); await click('.btn.bottom', '내려 주기'); await sleep(1300); };
  /** 종류마다 아이의 손놀림. ids: 해 줄 판다 */
  const DO = {
    async pet(ids) { await hand(); const q = await find(ids); if (q) await rub(q); }, hug: (ids) => embrace(ids, 0), lull: (ids) => embrace(ids, 9), async hello(ids) { await hand(); await tap(ids); },
    /* 버튼을 누를 때마다 손이 다른 곳을 쓰다듬는다 */ async spot(ids) { await hand(); if (!(await tap(ids))) return; await sleep(500); await press('.btn.hug:has-text("쓰다듬기")'); },
    async feed(ids, t) { await tool('밥'); await click(`.btn.food:has-text("${FOOD[t.x] ?? '사과'}")`); await tap(ids); },
    async ball(ids) { await pickToy('공놀이'); await tap(ids); }, play: (ids) => DO.ball(ids), async bubble(ids) { await pickToy('비눗방울'); const q = await find(ids); if (!q) return; /* 판다가 화면 위쪽에 있으면 머리 위는 도장 칸이다. 마을이 눌리는 자리만 고른다 */ const pts = await page.evaluate((q) => [-1.5, 0.2, 1.2].flatMap((k) => [-30, 34].map((dx) => ({ x: Math.max(20, q.x + dx), y: q.y + q.r * k }))).filter((p) => document.elementFromPoint(p.x, p.y)?.tagName === 'CANVAS').slice(0, 2), q); for (const p of pts) { await m.click(p.x, p.y); await sleep(700); } },
    async ride(ids, t) { const label = await page.evaluate((x) => __kit.TOY_NAME[x], t.x); await pickToy(label); await sleep(1500); }, // 부탁한 판다가 스스로 간다
    async weigh(ids) { await care('체중계'); await tap(ids); }, async check(ids) { await care('청진기'); await tap(ids); }, async brush(ids) { await care('빗'); const q = await find(ids); if (q) await rub(q, 60); },
    async clean() { await care('빗자루'); const p = await page.evaluate(() => { const w = __village.world, e = w.entities.find((o) => o.kind === 'mess' && o.swept < 0 && w.camera.sees(o.x, 20)); return e ? w.camera.toScreen(e.x, e.y - 12) : null; }); if (p) await m.click(p.x, p.y); else await sleep(700); },
    async place(ids, t) { const label = await page.evaluate((x) => ({ 'roof-blue': '하늘색 지붕', 'roof-green': '풀색 지붕', 'roof-plum': '보라색 지붕', hammock: '해먹', slide: '미끄럼틀', swing: '그네', pond: '연못', flowers: '꽃밭', lantern: '등불', fence: '울타리' })[x], t.x); await decorate(label); }, move: () => decorate(), twins: (ids) => DO.pet(ids),
  };
  const LONG = ['feed', 'play', 'ball', 'bubble', 'weigh', 'check', 'ride'];
  /** 그 일을 했다고 저장될 때까지. 한 번에 안 되면 아이처럼 다시 해 본다. "모두"는 한 마리씩 */
  const perform = async (id) => {
    let n = 0; const read = async () => { const d = await day(), i = d.tasks.findIndex((q) => q.id === id); return { i, t: d.tasks[i], done: d.done.includes(id) }; };
    for (let i = 1; i <= 6; i++) {
      const { i: at, t, done } = await read(); if (done) return n; if (!t) throw new Error(`${step}: 부탁 ${id}이(가) 바뀜`); n++; const left = t.who.length ? t.who.filter((p) => !t.got.includes(p)) : t.by ? [t.by] : t.what === 'twins' ? ['gom', 'hu'] : null; if (t.by || t.what === 'twins') { await hand(); await stamp(at); if (SHOTS && i === 1) await v.shot(`play-hint-${t.what}`); }
      await DO[t.what](left, t); const t0 = Date.now(); while (Date.now() - t0 < (LONG.includes(t.what) ? 26000 : 6000)) { const q = await read(); if (q.done) return n; if (!q.t) break; if (q.t.got.length > t.got.length) { i = 0; break; } await sleep(250); }
    }
    await v.shot('play-stuck'); throw new Error(`${step}: '${say((await read()).t)}' 도장을 찍을 수 없음`);
  };
  /** 선물로 받은 잎으로 하루에 하나씩 산다 */
  const shop = async () => {
    await tool('꾸미기'); const can = await page.locator('.btn.good.buy').evaluateAll((l) => l.map((b) => b.getAttribute('aria-label'))), want = WISH.find((w) => can.includes(w)); await click('.shop .close', '가게 닫기'); if (!want) return []; const before = await day(); await decorate(want);
    await until(`${want} 놓기`, () => __kit.ui.tool === null, null, 10); if ((await day()).leaves >= before.leaves) throw new Error(`${step}: ${want} 값을 치르지 않음`); return [want];
  };
  const seen = new Set(), morning = async (d) => { await click('.day-dawn', '다음 날 아침으로'); await until('새 아침', (n) => __kit.game.day === n && !__village.curtain, d + 1, 60); };
  const ready = () => until('도구 줄이 나오기', () => !__kit.ui.quiet && !__kit.ui.scenes.length && !!document.querySelector('.bars:not(.away) .tools') && __village.world.actors.every((a) => a.brain.doing !== 'greet'), null, 90);
  let bad = '';
  try {
    for (let d = FROM; !REST && d <= DAYS; d++) {
      step = `${d}일째`; const w0 = Date.now(); let s = await day(); if (s.tasks.length !== 4) throw new Error(`${step}: 부탁이 ${s.tasks.length}개`); if (s.day !== d) throw new Error(`${step}: 날이 ${s.day}일째로 되어 있음`);
      await ready(); const open = (Date.now() - w0) / 1000; if (SHOTS) { await sleep(800); await v.shot(`play-${d}-1`); }
      const tries = {}, all = [...s.tasks], meet = (t) => { seen.add(t.what); if (t.x) seen.add(t.what + ':' + t.x); };
      const grant = async (list) => { for (const t of list) { meet(t); if (!(await day()).done.includes(t.id)) tries[t.id] = await perform(t.id); } };
      const gift = async (want, name) => { if ((await day()).done.length !== 4) throw new Error(`${step}: 도장이 4개가 아님`); await until('선물 상자', () => !!document.querySelector('.day-openit'), null, 60); await sleep(500); if (SHOTS) await v.shot(`play-${d}-${name}`); const had = (await day()).leaves; await click('.day-openit', '열어 보기'); await until('잎 받기', (n) => __kit.game.state.leaves > n, had, 12); const got = (await day()).leaves - had; if (got !== want) throw new Error(`${step}: 선물의 잎이 ${got}개`); if ((await day()).phase !== 'care') throw new Error(`${step}: 선물을 열었더니 해가 짐`); };
      /** 그 시각으로 넘겨 새 부탁을 기다린다. 들어준 칸만 바뀌어야 한다 */
      const renew = async (hour) => { const old = await day(), kept = old.tasks.filter((t) => !old.done.includes(t.id)).map((t) => t.id); await hand(); await page.evaluate((h) => __day.setHour(h), hour); await until(`${hour}시의 새 부탁`, (h) => __kit.game.state.slices.day.data.wave === h, hour, 40); const now = await day(), ids = now.tasks.map((t) => t.id), fresh = now.tasks.filter((t) => !kept.includes(t.id)); if (ids.length !== 4 || new Set(ids).size !== 4 || now.done.length || kept.some((id) => ids.indexOf(id) !== old.tasks.findIndex((t) => t.id === id)) || fresh.length !== old.done.length || fresh.some((t) => all.some((o) => o.id === t.id))) throw new Error(`${step}: ${hour}시의 부탁이 이상함 ${old.tasks.map((t) => t.id)} → ${ids}`); all.push(...fresh); if (SHOTS) { await sleep(600); await v.shot(`play-${d}-new-${hour}`); } return now.tasks; };
      await grant(s.tasks); const stamped = (Date.now() - w0) / 1000, told = (await day()).told; await gift(5, '2-gift');
      if (!told) { await until('시계 안내', () => !!document.querySelector('.day-card-hint.tip'), null, 12); await sleep(1500); if (SHOTS) await v.shot(`play-${d}-tip-1`); await sleep(3500); if (SHOTS) await v.shot(`play-${d}-tip-2`); await until('안내가 사라지기', () => !document.querySelector('.day-card-hint.tip'), null, 20); } else await until('선물이 사라지기', () => !__village.world.entities.some((e) => e.opened), null, 12);
      const bought = await shop(), second = await renew(10); if (d % 2) { await grant(second); await gift(2, 'gift2'); } else { await grant(second.slice(0, 2)); await renew(13); }
      await hand(); await page.evaluate(() => { __day.setHour(17.98); __day.setSpeed(4); }); await until('해질녘', () => __kit.game.state.slices.day.data.phase === 'dusk', null, 40); await sleep(6000); if (SHOTS) await v.shot(`play-${d}-dusk`); await page.evaluate(() => { __day.setHour(18.98); __day.setSpeed(1); });
      await until('밤과 일기', () => !!document.querySelector('.day-open .btn.wide'), null, 150); s = await day(); if (s.phase !== 'night' || s.hour !== 19 || !s.diary.includes(d)) throw new Error(`${step}: 일기가 없음`); if (SHOTS) { await sleep(900); await v.shot(`play-${d}-3-diary`); } await click('.day-open .btn.wide', '잘 자요'); await sleep(900); if (SHOTS) await v.shot(`play-${d}-4-night`);
      rows.push({ 날: d, 이름: s.theme ?? '-', 부탁: all.map((t) => say(t) + (tries[t.id] > t.who.length && tries[t.id] > 1 ? `[${tries[t.id]}번째]` : '')).join(' / '), '도구까지(초)': Math.round(open), '도장 넷(초)': Math.round(stamped), '하루(초)': Math.round((Date.now() - w0) / 1000), 산것: bought.join(', ') || '-', 남은잎: s.leaves }); console.log(JSON.stringify(rows.at(-1)));
      await morning(d);
    }
    // 그동안 나오지 않은 종류
    step = '나머지 종류'; await ready(); if (REST) await page.evaluate(() => { const { game, SLOTS } = __kit; game.change((s) => { ['hammock', 'slide', 'swing', 'pond'].forEach((g, i) => { s.placed[SLOTS[i].id] = g; }); }); }); await sleep(500);
    const RIDE = ['hammock', 'slide', 'swing', 'pond', 'flowers', 'lantern', 'fence'], has = Object.values((await day()).placed), rest = [...Object.keys(NAME).filter((k) => !['feed', 'ride'].includes(k)), ...Object.keys(FOOD).map((x) => 'feed:' + x), ...RIDE.filter((x) => has.includes(x)).map((x) => 'ride:' + x)].filter((k) => !seen.has(k)).map((k) => k.split(':'));
    for (const [what, x0] of rest) {
      step = `나머지 ${NAME[what]} ${x0 ?? ''}`;
      const t = await page.evaluate(([what, x0]) => {
        const { game } = __kit, by = what === 'lull' && game.day >= 9 ? 'gom' : 'first', free = ['clean', 'place', 'move', 'twins', 'play'].includes(what), x = x0 ?? (what === 'place' ? ['fence', 'lantern', 'flowers', 'pond', 'swing', 'hammock', 'slide', 'roof-blue', 'roof-green', 'roof-plum'].find((g) => !Object.values(game.state.placed).includes(g)) : undefined), t = { id: `${by}:${what}${x ? ':' + x : ''}`, ...(what === 'twins' || what === 'play' ? {} : { by }), who: free ? [] : [by], what, ...(x ? { x } : {}), got: [] };
        game.change((s) => { s.leaves = 30; Object.assign(s.slices.day.data, { phase: 'care', done: [], tasks: [t, { id: 'dad:hello', by: 'dad', who: ['dad'], what: 'hello', got: [] }] }); }); return t;
      }, [what, x0]); await sleep(600);
      const n = await perform(t.id); console.log(`따로 해 본 것: ${say(t)} (${n}번 만에)`); seen.add(what); await sleep(1500);
    }
    console.log('해 본 종류', [...seen].filter((k) => NAME[k]).map((k) => NAME[k]).join(', '));
  } catch (e) { bad = e.message; await v.shot('play-failed'); }
  console.table(rows); if (bad) console.log('막힘:', bad); console.log('콘솔 오류', v.errors.length); await v.close(); await done(); process.exitCode = bad || v.errors.length ? 1 : 0;
})();
