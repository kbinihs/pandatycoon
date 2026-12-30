// player.ts — 조리법을 Web Audio 로 낸다. 첫 터치 뒤에 켜지고, 앱을 가리면 쉰다.
import { EATING, SOUND } from '../../game/tuning';
import { crush, RATE, seeded } from './crush';
import { BAMBOO_FIRST, eatSound, mealTimes, type EatSound } from './eating';
import { pitchOf, recipeOf, softer, type Recipe, type Voice } from './recipes';

/** 소리 하나를 ctx 의 when 초에 예약한다. 시험에서는 OfflineAudioContext 로 그대로 부른다 */
export function schedule(ctx: BaseAudioContext, out: AudioNode, name: string | Recipe, when: number, pitch = 1, gain = 1): number { const r = typeof name === 'string' ? recipeOf(name) : name; for (const v of r.voices) voice(ctx, out, v, when, pitch, gain); return r.length; }
const noises = new WeakMap<BaseAudioContext, AudioBuffer>();
function noise(ctx: BaseAudioContext) { let b = noises.get(ctx); if (!b) { b = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate); const d = b.getChannelData(0); let s = 7; for (let i = 0; i < d.length; i++) { s = (s * 16807) % 2147483647; d[i] = (s / 2147483647) * 2 - 1; } noises.set(ctx, b); } return b; }
function voice(ctx: BaseAudioContext, out: AudioNode, v: Voice, at: number, pitch: number, gain: number) {
  const t0 = at + (v.t ?? 0), t1 = t0 + v.d, a = Math.min(v.a ?? 0.006, v.d * 0.6), env = ctx.createGain(), g = env.gain; let src: AudioScheduledSourceNode, tone: AudioParam;
  g.setValueAtTime(0.0001, t0); g.linearRampToValueAtTime(v.g * gain * (v.w === 'noise' ? 2.4 : 1), t0 + a); /* 거른 바람 소리는 힘이 많이 빠진다 */ g.exponentialRampToValueAtTime(0.0008, t1 - 0.012); g.linearRampToValueAtTime(0, t1); // 끝을 0으로 내려 톡 튀는 잡음을 막는다
  if (v.w === 'noise') { const n = ctx.createBufferSource(), f = ctx.createBiquadFilter(); n.buffer = noise(ctx); n.loop = true; f.type = 'bandpass'; f.Q.value = v.q ?? 1; tone = f.frequency; n.connect(f).connect(env); src = n; }
  else { const o = ctx.createOscillator(); o.type = v.w; tone = o.frequency; o.connect(env); src = o; }
  tone.setValueAtTime(v.f * pitch, t0); if (v.to) tone.exponentialRampToValueAtTime(v.to * pitch, t1);
  if (v.vib) { const l = ctx.createOscillator(), k = ctx.createGain(); l.frequency.value = v.vib[0]; k.gain.value = v.f * pitch * v.vib[1]; l.connect(k).connect(tone); l.start(t0); l.stop(t1); }
  env.connect(out); src.start(t0); src.stop(t1 + 0.01);
}

/** 먹는 소리 창고. 소리마다 조금씩 다른 것을 몇 개 만들어 두고 돌려 쓴다. 하나씩, 화면이 쉬는 틈에 만들어 움직임을 끊지 않는다 */
export class Bank {
  private made = new Map<string, AudioBuffer[]>(); private turn = new Map<string, number>(); private todo: EatSound[] = []; private timer: ReturnType<typeof setTimeout> | undefined; private r: () => number;
  /** seed 를 주면 늘 같은 소리가 나온다(시험용) */ constructor(private ctx: BaseAudioContext, seed?: number) { this.r = seed ? seeded(seed) : Math.random; }
  /** 씹기는 여러 번 이어 나므로 많이, 나머지는 적게 */
  private many(s: EatSound) { return s.part === 'chew' ? EATING.takes : Math.ceil(EATING.takes / 2); }
  private make(s: EatSound) { const d = crush(s.spec, this.r), b = this.ctx.createBuffer(1, d.length, RATE), l = this.made.get(s.key) ?? []; b.copyToChannel(d, 0); l.push(b); this.made.set(s.key, l); }
  /** 곧 쓸 소리를 틈틈이 만들어 둔다 */
  ready(...list: (EatSound | null)[]) { for (const s of list) if (s && !this.todo.some((q) => q.key === s.key)) this.todo.push(s); this.timer ??= setTimeout(() => this.work(), EATING.restMs); }
  private work() { this.timer = undefined; while (this.todo.length && (this.made.get(this.todo[0].key)?.length ?? 0) >= this.many(this.todo[0])) this.todo.shift(); if (!this.todo.length) return; this.make(this.todo[0]); this.todo.push(this.todo.shift()!); /* 종류마다 하나씩 돌아가며 */ this.timer = setTimeout(() => this.work(), EATING.restMs); }
  /** 바로 앞에 난 것과 다른 것을 준다 */
  take(s: EatSound): AudioBuffer { if (!this.made.has(s.key)) this.make(s); const l = this.made.get(s.key)!, n = ((this.turn.get(s.key) ?? -1) + 1) % l.length; this.turn.set(s.key, n); return l[n]; }
  /** 먹는 소리 하나를 when 초에 낸다. 같은 조각도 빠르기와 크기를 조금씩 바꾼다 */
  play(out: AudioNode, s: EatSound, when: number, voicePitch = 0): { src: AudioBufferSourceNode; length: number } {
    const src = this.ctx.createBufferSource(), g = this.ctx.createGain(), k = 2 ** ((voicePitch * s.voice + (this.r() - 0.5) * 1.8 + (s.small ? 2 : 0)) / 12); src.buffer = this.take(s); src.playbackRate.value = k; g.gain.value = (s.small ? 0.6 : 1) * (0.78 + this.r() * 0.22); src.connect(g).connect(out); src.start(when); return { src, length: src.buffer.duration / k };
  }
}
/** 모든 소리가 지나는 마지막 길: 전체 음량과, 겹쳐도 찢어지지 않게 누르는 것 */
export function master(c: BaseAudioContext): GainNode { const g = c.createGain(), lim = c.createDynamicsCompressor(); g.gain.value = SOUND.volume; lim.threshold.value = -14; lim.ratio.value = 5; g.connect(lim).connect(c.destination); return g; }
type WebkitWindow = Window & { webkitAudioContext?: typeof AudioContext };
export class Player {
  private ctx: AudioContext | null = null; private out: GainNode | null = null; private bank: Bank | null = null; private last = new Map<string, { t: number; n: number }>(); private ends: number[] = []; private demo: AudioBufferSourceNode[] = [];
  /** 실제로 낸 소리(시험용) */ readonly log: string[] = [];
  /** 고른 대나무 소리를 물어볼 곳 */ bamboo: () => number = () => BAMBOO_FIRST;
  constructor(private allowed: () => boolean) {}
  get state() { return this.ctx?.state ?? 'off'; }
  /** 손가락이 닿을 때마다 부른다. 브라우저는 손길이 있어야 소리를 켜 준다. iOS는 전화·잠금 뒤에 다시 멈추므로 그때마다 깨운다 */
  wake() {
    if (!this.allowed()) return;
    try {
      if (!this.ctx) { const C = window.AudioContext ?? (window as WebkitWindow).webkitAudioContext; if (!C) return; const c = (this.ctx = new C()); this.out = master(c); this.bank = new Bank(c); }
      if (this.ctx.state !== 'running') void this.ctx.resume().catch(() => {});
    } catch (e) { console.warn('소리를 켜지 못했습니다', e); this.ctx = null; }
  }
  rest() { if (this.ctx?.state === 'running') void this.ctx.suspend().catch(() => {}); }
  private note(name: string) { this.log.push(name); if (this.log.length > 200) this.log.shift(); }
  play(name: string, voicePitch = 0) {
    const c = this.ctx; if (!c || !this.out || !this.allowed() || c.state !== 'running') return; const now = c.currentTime, old = this.last.get(name); if (old && now - old.t < SOUND.gap) return;
    const n = old && now - old.t < SOUND.again ? old.n + 1 : 0, eat = eatSound(name, this.bamboo()); this.last.set(name, { t: now, n }); this.ends = this.ends.filter((e) => e > now); if (this.ends.length >= SOUND.voices) return;
    if (eat) { this.ends.push(now + this.bank!.play(this.out, eat, now + 0.005, voicePitch).length); if (eat.part !== 'swallow') this.bank!.ready(eat, eatSound('chew-' + eat.food), eatSound('swallow-' + eat.food)); }
    else this.ends.push(now + schedule(c, this.out, name, now + 0.005, pitchOf(name, n, voicePitch), softer(n))); this.note(name);
  }
  /** 들어 보기: 한 입 먹고, 씹고, 삼키는 장면을 이어서 들려준다. 앞에 듣던 것은 멈춘다 */
  meal(food: string) {
    for (const s of this.demo) try { s.stop(); } catch { /* 이미 끝났다 */ } this.demo = []; const c = this.ctx; if (!c || !this.out || !this.allowed() || c.state !== 'running') return;
    for (const [name, at] of mealTimes(food)) { const s = eatSound(name, this.bamboo()); if (s) this.demo.push(this.bank!.play(this.out, s, c.currentTime + 0.05 + at).src); } this.note('meal-' + food);
  }
}
