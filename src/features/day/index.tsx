// 하루 — 하루 시계, 판다의 부탁과 도장, 선물 상자, 해질녘, 그림 일기, 축하 장면
import { registerFeature, type World } from '../../kit';
import './art';
import './day.css';
import { ClockButton, DayCard, Speeds } from './clock';
import { DiaryPage } from './diary';
import { Flow } from './flow';
import { Guide } from './guide';
import { GiftLayer, Stamps } from './stamps';

let flow: Flow | null = null;
registerFeature({
  id: 'day',
  hud: [{ id: 'clock', order: 5, side: 'left', view: ClockButton }, { id: 'speed', order: 6, side: 'left', view: () => (flow ? <Speeds flow={flow} /> : null) }, { id: 'stamps', order: 10, side: 'center', view: () => (flow ? <Stamps flow={flow} /> : null) }],
  overlays: [{ id: 'day-gift', view: () => (flow ? <GiftLayer flow={flow} /> : null) }, { id: 'day-guide', view: Guide }, { id: 'day-card', view: () => (flow ? <DayCard flow={flow} /> : null) }],
  pages: [{ id: 'diary', order: 90, label: '그림 일기', icon: 'day-diary', per: 'book', view: DiaryPage }],
  setup(w: World) {
    const f = (flow = new Flow(w)); if (new URLSearchParams(location.search).has('debug')) Object.assign(window, { __day: { setHour: (h: number) => f.setHour(h), setSpeed: (n: number) => f.setSpeed(n) } }); // 시험용: 시계를 앞으로 돌린다. 예: __day.setHour(17.9)
    let mine = false; // 선물은 도구를 들고 있어도 열 수 있다
    w.pointer.add({ id: 'gift', priority: 150, down: (t) => (mine = f.touches(t.x, t.y)), up: () => { if (mine) f.openGift(); mine = false; }, cancel: () => { mine = false; } });
  },
});
