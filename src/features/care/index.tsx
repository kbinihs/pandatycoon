// 돌봄 — 체중계, 빗자루, 빗, 청진기. 판다는 늘 튼튼하다. 돌보는 동안의 얼굴이 재미다.
import { useEffect, useReducer, useState } from 'preact/hooks';
import { bus, Button, Follow, game, Icon, PandaFace, registerFeature, Tray, ui, useGame, type Actor, type PandaId, type World } from '../../kit';
import { makeWay, near } from '../food/place';
import './art';
import { Combing } from './comb';
import { Hearing } from './heart';
import { gainText, showKg } from './rules';
import { Sweeping } from './sweep';
import { save, Weighing } from './weigh';
import './care.css';

type Kit = 'scale' | 'broom' | 'comb' | 'steth';
const KIT: { id: Kit; label: string; hint: string }[] = [{ id: 'scale', label: '체중계', hint: '몸무게를 잴 판다를 눌러요' }, { id: 'broom', label: '빗자루', hint: '치울 곳을 눌러요' }, { id: 'comb', label: '빗', hint: '판다를 슥슥 문질러요' }, { id: 'steth', label: '청진기', hint: '판다의 가슴을 눌러요' }];
let kit: Kit = 'scale', weigh: Weighing | null = null, sweep: Sweeping | null = null, comb: Combing | null = null, heart: Hearing | null = null; const subs = new Set<() => void>(), told = new Set<Kit>();
function take(k: Kit, on = true) { if (!weigh || !sweep) return; kit = k; weigh.closed = !(on && k === 'scale'); if (weigh.closed) weigh.away(); else weigh.put(); sweep.holding = on && k === 'broom'; if (on && !told.has(k)) { told.add(k); ui.say(KIT.find((o) => o.id === k)!.hint); } }

function Bag() { const [now, set] = useState(kit); return <Tray>{KIT.map(({ id, label }) => <Button key={id} class={`care ${now === id ? 'on' : ''}`} aria-pressed={now === id} onTap={() => { set(id); take(id); }}><Icon id={'care-' + id} size={48} /><span>{label}</span></Button>)}</Tray>; }
/** 숫자가 또르르 올라간다 */
function Count({ kg }: { kg: number }) { const [u, set] = useState(0); useEffect(() => { let id = 0; const t0 = performance.now(), step = () => { const n = Math.min(1, (performance.now() - t0) / 700); set(1 - (1 - n) ** 3); if (n < 1) id = requestAnimationFrame(step); }; step(); return () => cancelAnimationFrame(id); }, []); return <b>{showKg(u >= 1 ? kg : kg < 1 ? kg * u : Math.max(1, kg * u))}</b>; }
function WeightCard() {
  const [, f] = useReducer((n: number) => n + 1, 0); useEffect(() => { const g = () => f(undefined as never); subs.add(g); return () => { subs.delete(g); }; }, []); const c = weigh?.card; if (!c) return null;
  return <Follow key={c.key} at={() => (c.a.newborn ? c.at : c.a.headTop)} dy={-6} margin={120}><div class="weight-card"><Count kg={c.kg} /><span>{gainText(c.up, game.stage(c.a.id) === 'adult')}</span></div></Follow>;
}
/** 수첩: 몸무게 기록. 얼굴이 자란 만큼 커진다 */
function Weights({ panda }: { panda: PandaId }) {
  useGame(); const log = (save.get().log[panda] ?? []).slice(-6); if (!log.length) return <p class="weigh-none"><Icon id="care-scale" size={44} />아직 안 재 봤어요</p>; const top = log[log.length - 1].kg;
  return <ol class="weigh-log">{log.map((q) => <li key={q.d}><PandaFace id={panda} size={Math.round(26 + 30 * Math.cbrt(q.kg / top))} /><b>{showKg(q.kg)}</b><span>{q.d}일째</span></li>)}</ol>;
}
let rub = false;
registerFeature({
  id: 'care', overlays: [{ id: 'weight', view: WeightCard }], pages: [{ id: 'weight', order: 30, label: '몸무게', icon: 'care-scale', per: 'panda', view: Weights }],
  tools: [{
    id: 'care', label: '돌봄', icon: 'care-steth', order: 30, tray: Bag, onOpen: (w) => { makeWay(w); take(kit); }, onClose: () => take(kit, false),
    pointer: {
      down(t, w) {
        rub = false; if (w.busy) return false; if (kit === 'broom') { const m = sweep!.at(t.x, t.y); if (m) { sweep!.sweep(m); return true; } } const a: Actor | null = t.actor ?? near(w, t.x, t.y); if (!a) return false;
        if (kit === 'scale') weigh!.ask(a); else if (kit === 'broom') sweep!.tickle(a); else if (kit === 'steth') heart!.ask(a); else { rub = true; comb!.down(a, t); } return true;
      },
      move(t) { if (rub) comb!.move(t); }, up() { if (rub) comb!.up(); rub = false; }, cancel() { if (rub) comb!.up(); rub = false; },
    },
  }],
  setup(w: World) {
    weigh = new Weighing(w, () => { for (const f of [...subs]) f(); }); sweep = new Sweeping(w); comb = new Combing(w); heart = new Hearing(w); bus.on('replaced', (e) => save.change((d) => { delete d.log[e.panda]; }));
    for (const id of ['mom', 'dad', 'first', 'gom', 'hu'] as PandaId[]) w.entities.push({ x: 0, y: 0, get sortY() { const a = w.actor(id); return a ? (a.sortY ?? a.y) - 0.5 : 0; }, draw(g) { const a = w.actor(id); if (a) comb!.halo(g, a); } });
  },
});
if (import.meta.env.DEV) (window as unknown as { __care: unknown }).__care = { get sweep() { return sweep; }, get weigh() { return weigh; }, get comb() { return comb; }, get heart() { return heart; } };
