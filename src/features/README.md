# 기능 하나 더하는 법

`src/features/<이름>/index.tsx`를 만들고 `registerFeature`를 부르면 끝이다. 다른 파일은 고치지 않는다. 필요한 것은 모두 `../../kit`에서 가져온다. 본보기: `hand/`(큰 기능), `leaves/`(표시 하나).

```tsx
import { bus, Button, defineSlice, Icon, PRIO, registerFeature, Tray, ui } from '../../kit';

const save = defineSlice('food', { initial: () => ({ eaten: 0 }) }); // 저장 조각. 모양이 바뀌면 version을 올리고 migrate를 쓴다
let picked = 'apple';

registerFeature({
  id: 'food',
  tools: [{
    id: 'food', label: '밥', icon: 'apple', order: 10,          // 밥 10, 놀이 20, 돌봄 30, 꾸미기 40, 수첩 50
    tray: () => <Tray><Button onTap={() => { picked = 'apple'; }}><Icon id="apple" /></Button></Tray>,
    pointer: { down(t, w) {                                     // 도구를 고른 동안 손보다 먼저 받는다
      const a = t.actor; if (!a) return false;                  // false면 손·화면 밀기로 넘어간다
      void a.brain.perform('eat:' + picked, function* (a) {     // 대본: 한 번에 한 가지씩
        yield* a.goSit(a.x, a.y); a.panda.held = null; yield* a.pose('eat'); yield* a.wait(6);
        yield* a.pose('sit'); a.express('happy'); a.hearts(3);
      }, PRIO.asked).then((ok) => { if (!ok) return; save.change((d) => { d.eaten++; }); bus.emit('fed', { panda: a.id, food: picked, taste: 2 }); });
      return true;
    } },
  }],
  setup(world) { bus.on('dayStarted', () => ui.say('배고픈 판다가 있어요')); },
});
```

## 등록할 수 있는 것 (`src/kit/registry.ts`)

| 칸 | 쓰임 |
|---|---|
| `tools` | 아래 도구 줄 버튼. `tray`(쟁반), `window`(창), `pointer`(마을 누르기), `onOpen/onClose` |
| `hud` | 위쪽 표시. `side`: left / center / right. 아이폰 세로에서 center는 둘째 줄 |
| `overlays` | 마을 위에 늘 있는 층. 판다를 따라다니는 버튼은 `<Follow at={() => a.headTop}>` |
| `behaviors` | 판다가 스스로 하는 일 `{ id, weight(a, w), *run(a, w) }` |
| `items` | 마을 자리(`SLOTS` 6곳)에 놓는 물건. `draw`, `want`(스스로 쓰고 싶은 마음 0~1), `use`(쓰는 대본). 놓기는 `game.place('a', 'slide')` |
| `pages` | 수첩의 쪽. 수첩 기능이 `registry.pages`를 읽어 보여 준다 |
| `guardian` | 보호자 메뉴 한 줄(백업이 들어갈 자리) |
| `setup(world)` | 저장을 읽은 뒤 한 번. 이때 판다는 아직 없으므로 `world.actor(id)`는 나중에 부른다 |

## 자주 쓰는 것

- **판다에게 시키기**: `actor.brain.perform(이름, 대본, 우선순위)` → 끝까지 했으면 `true`. 우선순위 `PRIO.idle < social < asked < scene`. 도중에 끊겨도 뒷정리가 되게 `try/finally`를 쓴다.
- **대본 동작**: `walkTo`, `goSit`, `pose`, `react`, `wait`, `until`, `makeRoom`. 바로 하는 것: `say(그림)`, `express`, `hearts`, `lookAt`, `attend(초)`.
- **새 포즈**: `src/panda/poses/`에 파일 하나. 앉은 몸짓은 `gestures.ts`의 `defineSitPose` 한 줄, 새 자세는 `roll.ts`를 본뜬다. 눈으로 보기: `node tools/lab.cjs`.
- **들고 먹는 것**: `actor.panda.held = { draw(ctx) }`. 원점이 쥔 곳, 입에 닿는 끝이 y = -46. `null`이면 대나무.
- **소품 그림**: `defineProp('이름', (g) => brush(g, 'id', () => 도형, COLOR.red))`. 100×100 상자. `<Icon id="이름">`과 `actor.say('이름')`에 그대로 쓴다.
- **마을에 잠깐 놓기**: `world.entities.push({ x, y, draw, update, tap, gone })`. 반짝임은 `world.fx.burst('star', x, y)`.
- **하늘빛**: `world.setTime('day' | 'dusk' | 'night', 초)`. 밤이면 판다들이 알아서 더 잔다.
- **축하·선물 장면**: `const back = ui.hush()`로 도구 줄을 숨기고 `ui.scene((close) => <…/>)`. 끝나면 `back()`. `milestone`은 새 하루가 열릴 때 나오므로 모아 두었다가 `greeted`가 오면 보여 준다.
- **기능끼리**: `bus`로만. 새 사건은 자기 파일에서 `declare module '../../game/events' { interface GameEvents { … } }`.
- **소리**: `bus.emit('sfx', { name })`으로 부탁만 한다. 지금 나오는 이름: tap, pop, purr, found, hug, pat, sleep. 소리 기능이 듣고 `game.state.sound`를 지킨다.
- **조정값**은 `src/game/tuning.ts`, 화면 문장은 짧은 한 문장. 이름 뒤 조사는 `josa(이름, '이/가')`.

## 확인

`npm run typecheck && npm test && npm run build`. 화면은 `tools/village.cjs`의 `open('phone' | 'tall' | 'wide', { day })`로 띄워 찍는다. 주소 뒤에 `?debug`를 붙이면 `__village`와 `__kit`을 쓸 수 있다.
