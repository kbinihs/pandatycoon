// proposal.js — 제안서 페이지. 판다는 전부 실시간 캔버스이고, 굽기는 매 프레임 조금씩 나눠 한다.
import { Panda } from './panda.js';
import { PRESETS, inherit } from './dna.js';
import { landscape } from './scene.js';
import { puff, spline, resample } from './paint.js';
import { prop } from './icons.js';

const $ = (s, el = document) => el.querySelector(s);
const DPR = Math.min(window.devicePixelRatio || 1, 2);
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const { mom, dad, first, gom, hu } = PRESETS;
const stages = [];

// ---------- 무대: 캔버스 하나 + 판다 몇 마리 ----------
class Stage {
  // size(폭) → 높이, cast(폭, 높이) → 판다 배치, back/front: 판다 앞뒤 그림
  constructor(canvas, { size, cast, bg = null, back = null, front = null, round = false, tappable = true }) {
    Object.assign(this, { c: canvas, g: canvas.getContext('2d'), size, cast, bgMake: bg, back, front, round, seen: false, near: false, actors: [], hearts: [], W: 0, tint: canvas.closest('.stage, .clues, .cover, .grow') ? [255, 250, 238] : [232, 219, 194] });
    this.ro = new ResizeObserver(() => this.fit()); this.ro.observe(canvas);
    this.io = new IntersectionObserver((e) => { this.near = e[e.length - 1].isIntersecting; }, { rootMargin: '500px 0px' }); this.io.observe(canvas);
    this.io2 = new IntersectionObserver((e) => { this.seen = e[e.length - 1].isIntersecting; }); this.io2.observe(canvas);
    if (tappable) {
      canvas.addEventListener('click', (e) => { const b = canvas.getBoundingClientRect(); this.poke(e.clientX - b.left, e.clientY - b.top); });
      canvas.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); this.poke(); } });
    }
    stages.push(this); this.fit();
  }
  fit() {
    const W = this.c.clientWidth; if (!W || Math.abs(W - this.W) < 1) return;
    const H = Math.round(this.size(W)); this.W = W; this.H = H; this.c.style.height = H + 'px'; this.c.width = W * DPR; this.c.height = H * DPR; this.bg = null;
    this.actors = this.cast(W, H).map((s, i) => this.make(s, this.actors[i])); this.dirty = true;
  }
  make(s, old) {
    const res = Math.max(0.5, Math.ceil(s.k * DPR * 1.05 * 4) / 4), p = new Panda(s.dna, { age: s.age ?? 1, pose: s.pose || 'sit', arms: s.arms || 'rest', expr: s.expr, still: s.still, res, shared: s.shared !== false });
    if (s.baby) p.baby = new Panda(first, { age: 0, res: Math.max(0.5, res * 0.8) });
    if (s.dir) p.roomDir = s.dir; for (let i = 0; i < 30; i++) p.update(1 / 60);
    return { ...s, p, fade: old && old.p.ready && old.dna === s.dna ? 1 : 0 };
  }
  bounds(a) { const P = a.p.P, k = a.k * P.scale, flat = ['lounge', 'roll', 'sleep', 'walk'].includes(a.pose) || a.age === 0, w = flat ? P.bodyH * 1.3 : Math.max(118, P.footX + P.footR), h = flat ? P.bodyW * 1.9 : -P.headY + P.crown + P.earR; return { x0: a.x - w * k, x1: a.x + w * k, y0: a.y - h * k, y1: a.y + 12, w: w * k, h: h * k }; }
  poke(x, y) {
    let a = this.actors[0]; if (this.actors.length > 1 && x !== undefined) { a = null; for (const q of this.actors) { const b = this.bounds(q); if (x > b.x0 && x < b.x1 && y > b.y0 && y < b.y1) a = q; } }
    if (!a || !a.p.ready) return;
    const fresh = !a.p.X; a.p.tap(a.react); if (!a.p.X) return; a.count = (a.count || 0) + 1;
    if (fresh && !calm) { const b = this.bounds(a), n = 1 + ((Math.random() * 3) | 0); for (let i = 0; i < n; i++) this.hearts.push({ t: -a.p.X.d - 0.35 - i * 0.18, x: a.x + (Math.random() - 0.5) * b.w * 1.1, y: b.y0 + b.h * 0.12, s: 0.55 + Math.random() * 0.4, d: Math.random() * 6 }); }
  }
  look(cx, cy) { // 화면 좌표의 손가락을 바라본다
    if (!this.seen) return; const b = this.c.getBoundingClientRect(), x = cx - b.left, y = cy - b.top;
    for (const a of this.actors) { if (a.still || a.age === 0) continue; const P = a.p.P, k = a.k * P.scale, lie = a.pose === 'lounge', hx = a.x - (lie ? P.bodyH * 0.8 * k : 0), hy = a.y + (lie ? -90 * k : P.headY * k); let dx = (x - hx) / 190, dy = (y - hy) / 190; if (lie) { const c = Math.cos(0.62), s = Math.sin(0.62);[dx, dy] = [dx * c - dy * s, dx * s + dy * c]; } a.p.lookAt(dx, dy); }
  }
  // 한 조각 굽기. 할 일이 남았으면 true
  bake(ms) {
    if (!this.W) return false;
    if (this.bgMake && !this.bg) { this.bg = this.bgMake(this.W, this.H); this.dirty = true; return true; }
    for (const a of this.actors) { if (!a.p.ready) { a.p.warm(ms); return true; } if (a.p.baby && !a.p.baby.ready) { a.p.baby.warm(ms); return true; } }
    return false;
  }
  frame(dt) {
    const { g } = this, live = !calm || this.dirty || this.actors.some((a) => a.p.X || a.fade < 1); if (!live) return;
    g.setTransform(DPR, 0, 0, DPR, 0, 0); g.clearRect(0, 0, this.W, this.H); if (this.bg) this.bg.draw(g);
    if (this.round) { g.save(); g.beginPath(); g.arc(this.W / 2, this.H / 2, this.W / 2, 0, 7); g.clip(); }
    this.back && this.back(g, this.W, this.H);
    for (const a of this.actors) {
      const ok = a.p.ready && (!a.p.baby || a.p.baby.ready); a.wait = (a.wait || 0) + dt;
      if (a.fade < 1) { const b = this.bounds(a), q = (1 - a.fade) * (0.55 + 0.2 * Math.sin(a.wait * 4)); puff(g, a.x, a.y - b.h * 0.28, b.w * 0.95, b.h * 0.42, this.tint, q); puff(g, a.x, a.y - b.h * 0.68, b.w * 0.85, b.h * 0.4, this.tint, q); }
      if (!ok) continue;
      if (!a.pause) a.p.update(dt); if (a.fade < 1) { a.fade = Math.min(1, a.fade + dt * 2.2); g.save(); g.globalAlpha = a.fade; a.p.draw(g, a.x, a.y, a.k); g.restore(); } else a.p.draw(g, a.x, a.y, a.k);
    }
    this.front && this.front(g, this.W, this.H);
    for (const h of this.hearts) { h.t += dt; if (h.t < 0) continue; g.save(); g.globalAlpha = Math.sin(Math.min(1, h.t / 1.5) * Math.PI); prop(g, 'heart', h.x + Math.sin(h.t * 3 + h.d) * 7, h.y - h.t * 38, h.s, Math.sin(h.t * 2 + h.d) * 0.25, 2); g.restore(); }
    this.hearts = this.hearts.filter((h) => h.t < 1.5);
    if (this.round) g.restore(); this.dirty = false;
  }
}
let last = performance.now();
function loop(t) {
  const dt = Math.min(0.05, Math.max(0, (t - last) / 1000)); last = t;
  const next = stages.find((s) => s.seen && s.todo !== false) || stages.find((s) => s.near && s.todo !== false) || stages.find((s) => s.W && s.todo !== false); // 보이는 것 → 가까운 것 → 나머지 순으로 미리 굽는다
  if (next) next.todo = next.bake(9);
  for (const s of stages) if (s.seen && s.W) s.frame(dt);
  requestAnimationFrame(loop);
}
for (const ev of ['pointermove', 'pointerdown']) addEventListener(ev, (e) => { for (const s of stages) s.look(e.clientX, e.clientY); }, { passive: true });
const refit = Stage.prototype.fit; Stage.prototype.fit = function () { const w = this.W; refit.call(this); if (w !== this.W) this.todo = true; };

// ---------- 표지 ----------
new Stage($('#cover'), {
  size: (W) => (W < 640 ? Math.min(660, Math.max(590, innerHeight * 0.86)) : Math.min(800, Math.max(720, W * 0.9))),
  bg: (W, H) => landscape(W, H, { ground: 0.6, res: 1 }),
  cast: (W, H) => {
    if (W < 640) { const u = Math.min(1.25, W / 390), m = W / 2; return [
      { dna: mom, age: 3, arms: 'eat', x: m - 95 * u, y: H * 0.685, k: 0.60 * u }, { dna: dad, age: 3, x: m + 88 * u, y: H * 0.69, k: 0.57 * u, dir: -1 },
      { dna: gom, x: m - 122 * u, y: H * 0.86, k: 0.74 * u }, { dna: hu, x: m + 122 * u, y: H * 0.86, k: 0.74 * u }, { dna: first, x: m, y: H * 0.875, k: 0.84 * u }]; }
    const u = Math.min(1.1, W / 820), m = W / 2; return [
      { dna: mom, age: 3, arms: 'eat', x: m - 256 * u, y: H * 0.79, k: 0.88 * u }, { dna: dad, age: 3, x: m + 248 * u, y: H * 0.795, k: 0.79 * u, dir: -1 },
      { dna: gom, x: m - 118 * u, y: H * 0.86, k: 0.92 * u }, { dna: hu, x: m + 112 * u, y: H * 0.865, k: 0.92 * u }, { dna: first, x: m - 4 * u, y: H * 0.892, k: 1.08 * u }];
  },
});

// ---------- 1. 가족 카드 ----------
const CARDS = [
  { dna: mom, c: '#f9dfc6', who: '엄마 파니', h: '다정하고 꼼꼼한 엄마', li: ['아기를 제일 먼저 챙겨요', '깜짝깜짝 잘 놀라요', '뭐든 골고루 잘 먹어요'], p: [['버릇', '대나무 껍질을 하나하나 벗겨 먹어요']], clue: ['동그란 눈무늬', '등에 U 모양'], act: { age: 3, arms: 'eat', k: 0.98 } },
  { dna: dad, c: '#d3e1ea', who: '아빠 판돌', h: '엉뚱한 장난꾸러기 아빠', li: ['사람을 좋아해서 먼저 다가와요', '맛있는 죽순만 골라 먹어요', '아기들이랑 장난치는 걸 좋아해요'], p: [['버릇', '누워서 배 위에 대나무를 올려놓고 먹어요']], clue: ['축 처진 큰 눈무늬', '등에 V 모양'], act: { age: 3, pose: 'lounge', k: 0.60, dx: 0.075 } },
  { dna: first, c: '#f8d5d2', who: '첫째 판디', h: '세은이를 제일 좋아하는 관심쟁이', li: ['세은이가 오면 제일 먼저 달려와요', '다리에 꼭 매달려요', '더 놀고 싶어서 나무에서 안 내려와요'], p: [['닮은 곳', '삐죽 머리는 아빠, 동그란 눈무늬는 엄마']], clue: ['삐죽 머리', '등에 U 모양'], act: { k: 1.5 } },
  { dna: gom, c: '#f5e8bd', who: '쌍둥이 아기', name: 'gom', later: 1, h: '생각이 많은 신중이', li: ['새 장난감은 멀리서 먼저 구경해요', '놀라면 눈이 동그래져요', '늘 같은 자리를 좋아해요'], p: [['', '이름은 세은이가 지어 주세요']], clue: ['작은 귀', '등에 V 모양'], act: { k: 1.5 } },
  { dna: hu, c: '#d5e8cd', who: '쌍둥이 아기', name: 'hu', later: 1, h: '먼저 뛰어드는 씩씩이', li: ['일단 달려가서 만져 봐요', '청소하면 빗자루를 붙잡아요', '좁은 곳에 쏙 끼어서 자요'], p: [['', '이름은 세은이가 지어 주세요']], clue: ['큰 귀', '등에 U 모양'], act: { k: 1.46 } },
];
$('#cards').innerHTML = CARDS.map((q, i) => `${i === 3 ? '<p class="twins">쌍둥이는 등 무늬로 알아봐요. V랑 U!</p>' : ''}
<article class="card" style="--c:${q.c}"><div class="stage"><canvas id="card-${i}" role="button" tabindex="0" aria-label="${q.who} 판다, 톡 누르면 반응해요"></canvas>${q.later ? '<span class="later">나중에 태어나요</span>' : ''}</div>
<div class="info"><p class="who">${q.who}${q.name ? ` <b data-show="${q.name}"></b>` : ''}</p><h3>${q.h}</h3><ul>${q.li.map((t) => `<li>${t}</li>`).join('')}</ul>${q.p.map(([a, b]) => `<p${!a && q.later ? ` data-ask="${q.name}"` : ''}>${a ? `<strong>${a}</strong>` : ''}${b}</p>`).join('')}
<div class="clue"><h4>이렇게 알아봐요</h4><div class="clues"><div><canvas id="face-${i}" aria-hidden="true"></canvas>${q.clue[0]}</div><div><canvas id="back-${i}" aria-hidden="true"></canvas>${q.clue[1]}</div></div></div></div></article>`).join('');
// 동그라미 안의 얼굴(카드의 알아보기와 고르기 버튼에서 같이 쓴다)
const faceOf = (i, live) => ({ tappable: false, round: true, size: (W) => W, cast: (W) => { const u = W / 104, grown = i < 2; if (live) return [{ dna: CARDS[i].dna, age: grown ? 3 : 1, x: W / 2, y: W * [1.52, 1.62, 1.27, 1.2, 1.2][i], k: [0.43, 0.39, 0.66, 0.66, 0.62][i] * u }]; return [{ dna: CARDS[i].dna, age: grown ? 3 : 1, still: true, expr: 'calm', x: W / 2, y: W * (i === 1 ? 1.93 : grown ? 1.72 : 1.42) + (i === 2 ? 9 : i > 2 ? 4 : 0) * u, k: (grown ? 0.50 : 0.76) * u }]; } });
CARDS.forEach((q, i) => {
  const { k, dx = 0, ...rest } = q.act, grown = rest.age === 3;
  new Stage($('#card-' + i), { size: (W) => (innerWidth < 640 ? W * (rest.pose ? 0.78 : grown ? 1.1 : 0.96) : Math.max(W * 1.12, 430)), cast: (W, H) => { const u = W / 390; return [{ dna: q.dna, ...rest, x: W * (0.5 + dx), y: H - (H > W ? H * 0.12 : 26 * u), k: k * u, dir: 0 }]; } });
  new Stage($('#face-' + i), faceOf(i));
  new Stage($('#back-' + i), { tappable: false, round: true, size: (W) => W, cast: (W) => [{ dna: q.dna, age: grown ? 3 : 1.7, pose: 'back', still: true, x: W / 2, y: W * 0.95, k: grown ? 0.37 / q.dna.size : 0.50 }] });
});

// 다른 아기도 볼래요
let seed = 6;
const mixStage = new Stage($('#mixbaby'), { size: (W) => W * 0.92, cast: (W, H) => [{ dna: inherit(mom, dad, seed), shared: false, x: W / 2, y: H - 26, k: 1.45 * W / 380 }] });
$('#another').addEventListener('click', () => { seed = 1 + ((seed + 6 + Math.random() * 900) | 0) % 9973; const [o] = mixStage.actors; if (!o) return; mixStage.actors = [mixStage.make({ dna: inherit(mom, dad, seed), shared: false, x: o.x, y: o.y, k: o.k })]; mixStage.todo = true; mixStage.greet = true; });
const mixFrame = mixStage.frame; mixStage.frame = function (dt) { mixFrame.call(this, dt); if (this.greet && this.actors[0].fade >= 1) { this.greet = false; this.poke(); } };

// ---------- 2. 성장 ----------
new Stage($('#cradle'), { size: (W) => W * 0.62, cast: (W, H) => [{ dna: mom, age: 3, arms: 'cradle', expr: 'tender', baby: 1, still: true, react: 'nuzzle', x: W / 2, y: H - 18 * W / 600, k: 0.98 * W / 600 }] });
$('#growth').innerHTML = ['갓난아기', '아기', '어린이', '어른'].map((t, i) => `<figure><canvas id="grow-${i}" role="button" tabindex="0" aria-label="${t}"></canvas><figcaption>${t}</figcaption></figure>`).join('');
[[0, 0.86], [1, 0.88], [2, 0.80], [3, 0.70]].forEach(([age, k], i) => new Stage($('#grow-' + i), { size: (W) => W * (innerWidth < 640 ? 1.32 : 1.36), cast: (W, H) => [{ dna: first, age, x: W / 2 + (age ? 0 : 4), y: H - 14, k: k * W / 240, expr: age > 1 ? 'calm' : undefined }] }));
const FIRSTS = [['눈 뜬 날', 'eye'], ['첫 걸음마', 'paws'], ['이름 짓는 날', 'tag'], ['첫 나무 타기', 'tree'], ['첫 대나무', 'sprout'], ['돌잔치', 'cake']];
$('#firsts').innerHTML = FIRSTS.map(([t, n]) => `<li><canvas id="first-${n}" aria-hidden="true"></canvas>${t}</li>`).join('');
for (const [, n] of FIRSTS) new Stage($('#first-' + n), { tappable: false, size: (W) => W, cast: () => [], front: (g, W) => prop(g, n, W * 0.16, W * 0.15, W * 0.0068) });

// ---------- 3. 하는 일 ----------
const JOBS = [
  { t: '밥 주기', d: '대나무·죽순·당근·사과·판다 빵', front: (g, W, H) => { const k = H / 118; g.save(); g.translate(W / 2 - 57 * k, 4 * k); for (const n of ['bamboo', 'carrot', 'apple', 'bowl']) prop(g, n, 0, n === 'bowl' ? 6 * k : n === 'carrot' ? -8 * k : 0, k); g.restore(); } },
  { t: '쓰다듬고 안아 주기', d: '', cast: (W, H) => [{ dna: first, expr: 'happy', x: W / 2, y: H * 0.97, k: H / 192 }], front: (g, W, H) => { const k = H / 150; prop(g, 'heart', W / 2 - H * 0.56, H * 0.40, k * 0.9, -0.25); prop(g, 'heart', W / 2 + H * 0.57, H * 0.28, k * 1.15, 0.2); } },
  { t: '같이 놀기', d: '공·미끄럼틀·나무·얼음·눈', cast: (W, H) => [{ dna: hu, x: W / 2 + H * 0.20, y: H * 0.95, k: H / 240 }], back: (g, W, H) => { const k = H / 112; prop(g, 'slide', W / 2 - 88 * k, 5 * k, k); }, front: (g, W, H) => prop(g, 'ball', W / 2 + H * 0.60, H * 0.83, H / 170, 0.3) },
  { t: '건강 살피기', d: '몸무게 재기·응가 치우기', cast: (W, H) => [{ dna: gom, x: W / 2, y: H * 0.72, k: H / 260 }], back: (g, W, H) => { const k = H / 104; prop(g, 'scale', W / 2 - 50 * k, 2 * k, k); } },
  { t: '사진 찍기', d: '판다 사진첩', cast: (W, H) => [{ dna: first, expr: 'cheery', x: W / 2 + H * 0.22, y: H * 0.86, k: H / 330, clip: 1 }], back: (g, W, H) => { const k = H / 100; prop(g, 'frame', W / 2 + H * 0.22 - 38 * k, 5 * k, k); }, front: (g, W, H) => { const k = H / 100; prop(g, 'frameLip', W / 2 + H * 0.22 - 38 * k, 5 * k, k); prop(g, 'camera', W / 2 - 78 * k, 34 * k, k * 0.86, -0.08); } },
  { t: '브이로그 찍기', d: '관람객 친구들이 그림 편지를 보내 줘요', front: (g, W, H) => { const k = H / 112; prop(g, 'video', W / 2 - 92 * k, 2 * k, k); prop(g, 'letter', W / 2 + 14 * k, 18 * k, k, -0.1); prop(g, 'letter', W / 2 + 34 * k, 58 * k, k * 0.92, 0.12); } },
  { t: '판다 집 꾸미기', d: '', cast: (W, H) => [{ dna: gom, x: W / 2 + H * 0.52, y: H * 0.95, k: H / 330 }, { dna: hu, x: W / 2 - H * 0.56, y: H * 0.96, k: H / 330 }], back: (g, W, H) => { const k = H / 104; prop(g, 'house', W / 2 - 51 * k, 1 * k, k); } },
];
$('#tiles').innerHTML = JOBS.map((q, i) => `<div class="tile"><canvas id="job-${i}" aria-hidden="true"></canvas><h3>${q.t}</h3>${q.d ? `<p>${q.d.replace(/[^·]+·?/g, '<span>$&</span>')}</p>` : ''}</div>`).join('');
JOBS.forEach((q, i) => new Stage($('#job-' + i), { size: (W) => Math.min(W * 0.66, 190), cast: q.cast || (() => []), back: q.back, front: q.front }));

// ---------- 4. 고르기 ----------
const FAVS = ['파니', '판돌', '판디', '신중이 쌍둥이', '씩씩이 쌍둥이'], KEY = 'panda-village-choice-v2';
const state = { gom: '', hu: '', fav: '', play: [], wish: '' };
for (const [id, dna] of [['gom', gom], ['hu', hu]]) {
  const face = new Stage($('#ask-' + id), { size: (W) => W * 1.08, cast: (W, H) => [{ dna, x: W / 2, y: H - W * 0.06, k: 0.0048 * W }] });
  $('#name-' + id).addEventListener('input', (e) => { state[id] = e.target.value; sync(); });
  $('#name-' + id).addEventListener('change', () => { if (state[id].trim()) face.poke(); }); // 이름을 불러 주면 반응한다
}
const favBox = $('#opts-fav');
favBox.innerHTML = FAVS.map((n, i) => `<button type="button" role="radio" data-v="${n}"><canvas id="fav-${i}" aria-hidden="true"></canvas>${n}</button>`).join('');
const favFaces = FAVS.map((_, i) => new Stage($('#fav-' + i), faceOf(i, true)));
const pickFav = (b) => { state.fav = b.dataset.v; sync(); favFaces[FAVS.indexOf(state.fav)].poke(); };
favBox.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) pickFav(b); });
favBox.addEventListener('keydown', (e) => { const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (!d) return; e.preventDefault(); const all = [...favBox.children], n = all[(all.indexOf(document.activeElement) + d + all.length) % all.length]; pickFav(n); n.focus(); });
$('#opts-play').innerHTML = JOBS.map((q) => `<button type="button" role="checkbox" data-v="${q.t}">${q.t}</button>`).join('');
$('#opts-play').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; const v = b.dataset.v, i = state.play.indexOf(v); i < 0 ? state.play.push(v) : state.play.splice(i, 1); sync(); });
$('#wish').addEventListener('input', (e) => { state.wish = e.target.value; sync(); });

function sync() {
  const none = '아직 안 정했어요', twins = [state.gom.trim(), state.hu.trim()];
  for (const id of ['gom', 'hu']) { const el = $('#name-' + id); if (el.value !== state[id]) el.value = state[id]; $(`[data-show=${id}]`).textContent = state[id].trim(); $(`[data-ask=${id}]`).hidden = !!state[id].trim(); }
  [...favBox.children].forEach((b, i) => { const on = b.dataset.v === state.fav; b.setAttribute('aria-checked', on); b.tabIndex = on || (!state.fav && i === 0) ? 0 : -1; });
  for (const b of $('#opts-play').children) b.setAttribute('aria-checked', state.play.includes(b.dataset.v));
  if ($('#wish').value !== state.wish) $('#wish').value = state.wish;
  $('#result').value = ['세은이의 선택', `쌍둥이 이름: ${twins.some(Boolean) ? `신중이는 ${twins[0] || none}, 씩씩이는 ${twins[1] || none}` : none}`, `제일 마음에 드는 판다: ${state.fav || none}`, `제일 먼저 해 보고 싶은 것: ${JOBS.map((q) => q.t).filter((t) => state.play.includes(t)).join(', ') || none}`, `판다 마을에 있었으면 하는 것: ${state.wish.trim() || none}`].join('\n');
  const r = $('#result'); r.style.height = 'auto'; r.style.height = r.scrollHeight + 8 + 'px'; $('#copied').textContent = '';
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* 저장이 막혀도 괜찮다 */ }
}
$('#copy').addEventListener('click', async () => {
  const r = $('#result'); try { await navigator.clipboard.writeText(r.value); $('#copied').textContent = '복사했어요!'; } catch { r.focus(); r.select(); $('#copied').textContent = '위 글을 길게 눌러 복사해 주세요'; }
});

function start(data) {
  let d = data && typeof data === 'object' && 'play' in data ? data : null;
  if (!d) try { d = JSON.parse(localStorage.getItem(KEY)); } catch { d = null; }
  if (d) { for (const k of ['gom', 'hu', 'wish']) if (typeof d[k] === 'string') state[k] = d[k]; if (FAVS.includes(d.fav)) state.fav = d.fav; if (Array.isArray(d.play)) state.play = d.play.filter((v) => JOBS.some((q) => q.t === v)); }
  sync(); requestAnimationFrame(loop);
}
window.claude?.hot?.snapshot(() => state);
window.claude?.hot?.ready ? window.claude.hot.ready(start) : start(window.claude?.hot?.data ?? {});
export { stages }; // 검증 도구에서 상태를 읽을 때 사용
