// 귀 없이 소리 살피기: node tools/sound.cjs [이름 …]
// 게임이 쓰는 합성 코드(src/features/sound)를 헤드리스 Chromium의 OfflineAudioContext로 그대로 돌려
// tools/shots/sounds/ 에 WAV, 스펙트로그램 PNG, 수치(numbers.json)를 남긴다. 예전 먹는 소리(old-*)도 견주려고 함께 만든다.
// 다른 녹음과 견주기: node tools/sound.cjs --file 녹음.wav (16비트 PCM)
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
const OUT = path.join(__dirname, 'shots', 'sounds'), SR = 48000; fs.mkdirSync(OUT, { recursive: true });

// ---------- 셈 ----------
function fft(re, im) { const n = re.length; for (let i = 1, j = 0; i < n; i++) { let b = n >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b; if (i < j) { [re[i], re[j]] = [re[j], re[i]]; [im[i], im[j]] = [im[j], im[i]]; } } for (let l = 2; l <= n; l <<= 1) for (let i = 0, a = (-2 * Math.PI) / l; i < n; i += l) for (let k = 0; k < l / 2; k++) { const c = Math.cos(a * k), s = Math.sin(a * k), p = i + k, q = p + l / 2, x = re[q] * c - im[q] * s, y = re[q] * s + im[q] * c; re[q] = re[p] - x; im[q] = im[p] - y; re[p] += x; im[p] += y; } }
const N = 512, hann = Float64Array.from({ length: N }, (_, i) => 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / N));
const frame = (x, at) => { const re = new Float64Array(N), im = new Float64Array(N); for (let i = 0; i < N; i++) re[i] = (x[at + i - N / 2] ?? 0) * hann[i]; fft(re, im); return Float64Array.from({ length: N / 2 }, (_, k) => re[k] ** 2 + im[k] ** 2); };
const stft = (x, hop) => { const o = []; for (let i = 0; i < x.length; i += hop) o.push(frame(x, i)); return o; };
/** 크기의 겉모양(앞뒤 고르게 다듬음). win 초 */
function envelope(x, win) { const w = Math.max(1, Math.round((win * SR) / 2)), step = Math.round(SR / 2000), n = Math.ceil(x.length / step), e = new Float64Array(n), sum = new Float64Array(x.length + 1); for (let i = 0; i < x.length; i++) sum[i + 1] = sum[i] + x[i] * x[i]; for (let i = 0; i < n; i++) { const a = Math.max(0, i * step - w), b = Math.min(x.length, i * step + w); e[i] = Math.sqrt((sum[b] - sum[a]) / (2 * w)); } return e; } // 0.5ms마다
/** 앞뒤로 drop dB 넘게 꺼지는 봉우리 = 따로 떨어져 들리는 소리 하나 */
function events(e, drop, floor) { const top = Math.max(...e), k = 10 ** (-drop / 20), out = []; let lo = 0, hi = -1; for (let i = 1; i < e.length; i++) { if (hi < 0) { if (e[i] < e[lo]) lo = i; if (e[i] > top * floor && e[i] * k > e[lo]) hi = i; } else { if (e[i] > e[hi]) hi = i; if (e[i] < e[hi] * k || i === e.length - 1) { out.push({ from: lo, at: hi, to: i }); lo = i; hi = -1; } } }
  return out.map((v) => { const p = e[v.at]; let a = v.at, b = v.at; while (a > v.from && e[a] > p * 0.1) a--; while (b < e.length - 1 && e[b] > p * 0.1) b++; return { at: v.at / 2000, rise: (v.at - a) / 2, fall: (b - v.at) / 2 }; }); }
const mean = (l) => l.reduce((a, b) => a + b, 0) / (l.length || 1), cv = (l) => { const m = mean(l); return l.length > 1 ? Math.sqrt(mean(l.map((v) => (v - m) ** 2))) / m : 0; }, r1 = (v, n = 1) => +v.toFixed(n);
const BANDS = [[0, 200], [200, 500], [500, 1500], [1500, 4000], [4000, 8000], [8000, 20000]];
function measure(x, scene) {
  const peak = x.reduce((a, v) => Math.max(a, Math.abs(v)), 0), e = envelope(x, 0.004), top = Math.max(...e); let a = 0, b = e.length - 1; while (e[a] < top * 0.05) a++; while (e[b] < top * 0.05) b--; const from = a * SR / 2000, to = (b + 1) * SR / 2000, body = x.slice(from, to);
  const P = new Float64Array(N / 2); for (const f of stft(x, N / 4)) f.forEach((v, k) => { P[k] += v; }); const all = P.reduce((p, q) => p + q, 0) || 1, hz = SR / N, mid = P.reduce((s, v, k) => s + v * k * hz, 0) / all, band = BANDS.map(([l, h]) => Math.round((100 * P.reduce((s, v, k) => s + (k * hz >= l && k * hz < h ? v : 0), 0)) / all));
  const ev = events(envelope(x, scene ? 0.05 : 0.006), 6, scene ? 0.12 : 0.2), gaps = ev.slice(1).map((v, i) => v.at - ev[i].at), rms = Math.sqrt(mean([...body].map((v) => v * v)));
  // 잔알갱이: 1.5ms 창에서 주변(25ms)보다 도드라진 곳의 수
  const f1 = envelope(x, 0.0015), f2 = envelope(x, 0.025); let grains = 0; for (let i = 1; i < f1.length - 1; i++) if (f1[i] > f1[i - 1] && f1[i] >= f1[i + 1] && f1[i] > f2[i] * 1.15 && f1[i] > Math.max(...f1) * 0.06) grains++;
  return { 길이ms: Math.round((b - a) / 2), 최대: r1(peak, 3), 평균세기dB: r1(20 * Math.log10(rms || 1e-9)), 뾰족함dB: r1(20 * Math.log10(peak / (rms || 1e-9))), 중심Hz: Math.round(mid), 대역: band, 따로들리는소리: ev.length, 간격ms: gaps.map((g) => Math.round(g * 1000)), 간격고르지않음: r1(cv(gaps), 2), 커짐ms: r1(mean(ev.map((v) => v.rise))), 사라짐ms: r1(mean(ev.map((v) => v.fall))), 알갱이: grains };
}
/** 두 파형이 얼마나 같은가(-1~1에서 가장 큰 값) */
function alike(a, b) { let best = 0; const q = (x) => { const o = []; for (let i = 0; i < x.length; i += 2) o.push(x[i]); return o; }, p = q(a), r = q(b), na = Math.sqrt(p.reduce((s, v) => s + v * v, 0)), nb = Math.sqrt(r.reduce((s, v) => s + v * v, 0)); for (let l = -480; l <= 480; l++) { let s = 0; for (let i = Math.max(0, -l); i < p.length && i + l < r.length; i++) s += p[i] * r[i + l]; best = Math.max(best, Math.abs(s) / (na * nb || 1)); } return r1(best, 2); }
function wav(file, x) { const b = Buffer.alloc(44 + x.length * 2); b.write('RIFF', 0); b.writeUInt32LE(36 + x.length * 2, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(SR, 24); b.writeUInt32LE(SR * 2, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(x.length * 2, 40); x.forEach((v, i) => b.writeInt16LE(Math.round(Math.max(-1, Math.min(1, v)) * 32767), 44 + i * 2)); fs.writeFileSync(path.join(OUT, file + '.wav'), b); }
function readWav(file) { const b = fs.readFileSync(file), ch = b.readUInt16LE(22), sr = b.readUInt32LE(24); let p = 12; while (b.toString('latin1', p, p + 4) !== 'data') p += 8 + b.readUInt32LE(p + 4); const n = Math.floor(Math.min(b.readUInt32LE(p + 4), b.length - p - 8) / 2 / ch), o = new Float32Array(Math.floor((n * SR) / sr)); for (let i = 0; i < o.length; i++) o[i] = b.readInt16LE(p + 8 + Math.min(n - 1, Math.floor((i * sr) / SR)) * 2 * ch) / 32768; return o; }

// ---------- 그림 ----------
/** 여러 소리를 같은 시간·높이 눈금으로 나란히. 위는 파형, 아래는 스펙트로그램(0~10kHz) */
async function picture(page, file, rows, sec, cols = 3) {
  const hop = Math.max(24, Math.round((sec * SR) / 420)), data = rows.map(([name, x]) => { const s = stft(x.slice(0, sec * SR), hop), H = Math.round(10000 / (SR / N)); return { name, wave: Array.from({ length: 420 }, (_, i) => { let m = 0; for (let j = Math.floor((i * sec * SR) / 420); j < ((i + 1) * sec * SR) / 420; j++) m = Math.max(m, Math.abs(x[j] ?? 0)); return m; }), spec: s.map((f) => Array.from(f.slice(0, H), (v) => Math.max(0, Math.min(1, 1 + (10 * Math.log10(v + 1e-12) - 30) / 65)))) }; });
  const url = await page.evaluate(({ data, sec, cols }) => {
    const W = 470, H = 330, c = Object.assign(document.createElement('canvas'), { width: W * cols, height: H * Math.ceil(data.length / cols) }), g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.font = '13px sans-serif';
    data.forEach((d, n) => { const x0 = (n % cols) * W + 40, y0 = Math.floor(n / cols) * H + 22; g.fillStyle = '#222'; g.fillText(d.name, x0, y0 - 7); d.wave.forEach((m, i) => { g.fillStyle = '#4a6'; g.fillRect(x0 + i, y0 + 25 - m * 45, 1, Math.max(1, m * 90)); });
      const h = d.spec[0].length, sh = 220, sy = y0 + 58; d.spec.forEach((f, i) => { const x = x0 + (i * 420) / d.spec.length; f.forEach((v, k) => { g.fillStyle = `hsl(${260 - v * 220} 80% ${v * 62}%)`; g.fillRect(x, sy + sh - ((k + 1) * sh) / h, 420 / d.spec.length + 1, sh / h + 1); }); }); g.fillStyle = '#555'; for (const k of [0.5, 1.5, 4, 8]) { const y = sy + sh - (k / 10) * sh; g.fillText(k + 'k', x0 - 32, y + 4); g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(x0, y, 420, 1); g.fillStyle = '#555'; } for (let i = 0; i <= 4; i++) g.fillText(((sec * 1000 * i) / 4).toFixed(0), x0 + i * 100, sy + sh + 14); });
    return c.toDataURL();
  }, { data, sec, cols }); fs.writeFileSync(path.join(OUT, file + '.png'), Buffer.from(url.split(',')[1], 'base64'));
}
/** 고치기 전의 먹는 소리(비교용) */
const n = (f, d, g, o) => ({ w: 'noise', f, d, g, ...o }), s = (f, d, g, o) => ({ w: 'sine', f, d, g, ...o });
const OLD = { crunch: { voices: [n(1900, 0.07, 0.3, { q: 1.2 }), n(1400, 0.08, 0.26, { t: 0.09, q: 1.2 }), n(1100, 0.1, 0.2, { t: 0.19, q: 1.2 })], length: 0.29 }, munch: { voices: [n(720, 0.1, 0.26, { q: 1.4 }), s(180, 0.09, 0.14), n(620, 0.11, 0.24, { t: 0.2, q: 1.4 }), s(165, 0.09, 0.13, { t: 0.2 })], length: 0.31 }, gulp: { voices: [s(240, 0.11, 0.36, { to: 150 }), s(170, 0.16, 0.36, { t: 0.12, to: 330 })], length: 0.28 } };

(async () => {
  const { createServer } = await import('vite'), srv = await createServer({ root: path.join(__dirname, '..'), server: { port: 0, hmr: false, watch: null }, logLevel: 'error' }); await srv.listen(); const b = await chromium.launch(), page = await b.newPage(), only = process.argv.slice(2);
  page.on('pageerror', (e) => { console.log('ERR', e.message); process.exitCode = 1; }); await page.goto(srv.resolvedUrls.local[0] + 'tools/lab/index.html');
  if (only[0] === '--file') { const x = readWav(only[1]), sec = Math.min(6, x.length / SR); console.log(measure(x, true)); await picture(page, 'file-' + path.basename(only[1], '.wav'), [[path.basename(only[1]), x]], sec, 1); await b.close(); await srv.close(); return; }
  /** list: [이름 또는 조리법, 때, 반음][] 를 게임과 같은 길로 낸다. 먹는 소리는 seed 로 다른 분량을 고른다 */
  const render = async (list, sec, seed = 1) => { const x = await page.evaluate(async ({ list, sec, SR, seed }) => {
    const P = await import('/src/features/sound/player.ts'), E = await import('/src/features/sound/eating.ts'), R = await import('/src/features/sound/recipes.ts'), ctx = new OfflineAudioContext(1, Math.ceil(sec * SR), SR), out = P.master(ctx), bank = new P.Bank(ctx, seed), used = {};
    for (const [name] of list) { const e = typeof name === 'string' && E.eatSound(name); if (e && !used[e.key]) { used[e.key] = 1; for (let i = 0; i < 6; i++) bank.make(e); } } const reps = {};
    for (const [name, at, voice = 0] of list) { const e = typeof name === 'string' && E.eatSound(name); if (e) bank.play(out, e, at, voice); else { const k = JSON.stringify(name), i = (reps[k] = (reps[k] ?? -1) + 1); P.schedule(ctx, out, name, at, R.pitchOf('munch', i, voice), R.softer(i)); } }
    const d = (await ctx.startRendering()).getChannelData(0); let s = ''; const u = new Uint8Array(d.buffer); for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode(...u.subarray(i, i + 8192)); return btoa(s);
  }, { list, sec, SR, seed }); const q = Buffer.from(x, 'base64'); return new Float32Array(q.buffer.slice(q.byteOffset, q.byteOffset + q.length)); };
  const info = await page.evaluate(async () => { const E = await import('/src/features/sound/eating.ts'), R = await import('/src/features/sound/recipes.ts'), C = await import('/src/features/sound/crush.ts'); const cost = {}; for (const f of Object.keys(E.SOUNDS)) for (const p of ['bite', 'chew', 'swallow']) { const r = C.seeded(3); C.crush(E.SOUNDS[f][p], r); const t = performance.now(); for (let i = 0; i < 20; i++) C.crush(E.SOUNDS[f][p], r); cost[p + '-' + f] = +((performance.now() - t) / 20).toFixed(2); } return { cost, foods: Object.keys(E.SOUNDS), plain: Object.keys(R.RECIPES), lens: Object.fromEntries(Object.entries(R.RECIPES).map(([k, v]) => [k, v.length])), meals: Object.fromEntries(Object.keys(E.SOUNDS).map((f) => [f, E.mealTimes(f)])) }; });
  const numbers = {}, want = (k) => !only.length || only.some((o) => k.includes(o)), show = (k, m) => { numbers[k] = m; console.log(k.padEnd(18), `${String(m.길이ms).padStart(5)}ms 최대 ${m.최대} 세기 ${m.평균세기dB}dB 뾰족 ${m.뾰족함dB} 중심 ${m.중심Hz}Hz 대역% ${m.대역.join('/')} 따로 ${m.따로들리는소리} 간격 ${m.간격ms.join(',')} 흔들림 ${m.간격고르지않음} 커짐 ${m.커짐ms} 사라짐 ${m.사라짐ms} 알갱이 ${m.알갱이}${m.닮음 === undefined ? '' : ' 닮음 ' + m.닮음}`); };
  const old = []; for (const k of Object.keys(OLD)) { const x = await render([[OLD[k], 0.02]], 0.5); wav('old-' + k, x); show('old-' + k, measure(x)); old.push(['예전 ' + k, x]); }
  const oldMeal = await render([[OLD.crunch, 0.02], ...[1, 2, 3, 4].map((i) => [OLD.munch, 0.02 + 0.42 * i]), [OLD.gulp, 2.3]], 3); wav('old-meal', oldMeal); const cut = (x, at, d = 0.3) => x.slice(Math.round(at * SR), Math.round((at + d) * SR)); show('old-meal', { ...measure(oldMeal, true), 닮음: alike(cut(oldMeal, 0.44, 0.1), cut(oldMeal, 1.28, 0.1)) });
  const meals = [['예전 한 끼', oldMeal]];
  for (const f of info.foods) {
    if (!want(f)) continue; const rows = f.startsWith('bamboo') ? [...old] : [];
    for (const p of ['bite', 'chew', 'swallow']) { const takes = []; for (let i = 1; i <= (p === 'chew' ? 3 : 1); i++) { const x = await render([[`${p}-${f}`, 0.02]], 0.5, i * 7); wav(`${p}-${f}${i > 1 ? '-' + i : ''}`, x); takes.push(x); rows.push([`${p}-${f} (${i})`, x]); } show(`${p}-${f}`, { ...measure(takes[0]), ...(takes[1] ? { 닮음: alike(takes[0], takes[1]) } : {}), 만드는ms: info.cost[`${p}-${f}`] }); }
    await picture(page, 'spec-' + f, rows, 0.4); const m = await render(info.meals[f].map(([k, at]) => [k, at + 0.02]), 3.4, 5); wav('meal-' + f, m); show('meal-' + f, measure(m, true)); meals.push([`${f} 한 끼`, m]);
  }
  await picture(page, 'spec-meals', meals, 3.4, 2);
  if (!only.length) { const rows = []; for (const k of info.plain) { const x = await render([[k, 0.02]], info.lens[k] + 0.15); wav(k, x); show(k, measure(x)); rows.push([k, x]); } await picture(page, 'spec-others', rows, 1, 5); }
  console.log('하나 만드는 시간(ms) 가장 긴 것', Object.entries(info.cost).sort((a, c) => c[1] - a[1]).slice(0, 3)); fs.writeFileSync(path.join(OUT, 'numbers.json'), JSON.stringify(numbers, null, 1)); console.log('→', OUT); await b.close(); await srv.close();
})();
