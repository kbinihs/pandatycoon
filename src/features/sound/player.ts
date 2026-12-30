// player.ts — 조리법을 Web Audio 로 낸다. 첫 터치 뒤에 켜지고, 앱을 가리면 쉰다.
import { SOUND } from '../../game/tuning';
import { pitchOf, recipeOf, softer, type Voice } from './recipes';

/** 소리 하나를 ctx 의 when 초에 예약한다. 시험에서는 OfflineAudioContext 로 그대로 부른다 */
export function schedule(ctx: BaseAudioContext, out: AudioNode, name: string, when: number, pitch = 1, gain = 1): number { const r = recipeOf(name); for (const v of r.voices) voice(ctx, out, v, when, pitch, gain); return r.length; }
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
type WebkitWindow = Window & { webkitAudioContext?: typeof AudioContext };
export class Player {
  private ctx: AudioContext | null = null; private out: GainNode | null = null; private last = new Map<string, { t: number; n: number }>(); private ends: number[] = [];
  /** 실제로 낸 소리(시험용) */ readonly log: string[] = [];
  constructor(private allowed: () => boolean) {}
  get state() { return this.ctx?.state ?? 'off'; }
  /** 손가락이 닿을 때마다 부른다. 브라우저는 손길이 있어야 소리를 켜 준다. iOS는 전화·잠금 뒤에 다시 멈추므로 그때마다 깨운다 */
  wake() {
    if (!this.allowed()) return;
    try {
      if (!this.ctx) { const C = window.AudioContext ?? (window as WebkitWindow).webkitAudioContext; if (!C) return; const c = (this.ctx = new C()), g = (this.out = c.createGain()), lim = c.createDynamicsCompressor(); g.gain.value = SOUND.volume; lim.threshold.value = -14; lim.ratio.value = 5; g.connect(lim).connect(c.destination); }
      if (this.ctx.state !== 'running') void this.ctx.resume().catch(() => {});
    } catch (e) { console.warn('소리를 켜지 못했습니다', e); this.ctx = null; }
  }
  rest() { if (this.ctx?.state === 'running') void this.ctx.suspend().catch(() => {}); }
  play(name: string, voicePitch = 0) {
    const c = this.ctx; if (!c || !this.out || !this.allowed() || c.state !== 'running') return; const now = c.currentTime, old = this.last.get(name); if (old && now - old.t < SOUND.gap) return;
    const n = old && now - old.t < SOUND.again ? old.n + 1 : 0; this.last.set(name, { t: now, n }); this.ends = this.ends.filter((e) => e > now); if (this.ends.length >= SOUND.voices) return;
    this.ends.push(now + schedule(c, this.out, name, now + 0.005, pitchOf(name, n, voicePitch), softer(n))); this.log.push(name); if (this.log.length > 200) this.log.shift();
  }
}
