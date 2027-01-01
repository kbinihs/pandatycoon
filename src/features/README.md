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
- **하루가 넘어가는 순간**(선물, 잠자리, 밤의 일기): 창을 보거나 자리를 고르거나 손이 닿아 있으면 기다리고, 열린 쟁반은 접는다(`day/flow.ts`의 `turn`). 축하할 일이 있는 날은 장면이 끝날 때까지 도구 줄이 나오지 않는다.
- **할 일의 준비**: `dayTasks`(`{ day, tasks }`)를 들으면 지금 남은 부탁을 알 수 있다. 아침마다, 그리고 새 부탁이 올 때마다(`CLOCK.wishes`의 시각, 또는 다 들어주고 `CLOCK.soon`초 뒤) 온다. `tasks`는 부탁의 종류 이름(`day/rules.ts`의 `What`)이다. 그 일에 필요한 것이 마을에 없으면 곧바로 놓는다(예: `clean`이면 치울 것 하나).
- **판다의 부탁**: 새 종류는 `day/rules.ts`의 `What`·`KINDS`·`factsOf`, `day/wishes.ts`의 `able`·`wants`, `day/words.ts`의 `wishText`에 더한다. 부탁한 먹이와 놀이기구는 `wantedFood`·`wantedRide`로 알린다. 다음 날로 넘기려면 `bus.emit('skipDay', {})`.
- **기능끼리**: `bus`로만. 새 사건은 자기 파일에서 `declare module '../../game/events' { interface GameEvents { … } }`.
- **소리**: `bus.emit('sfx', { name })`으로 부탁만 한다. 이름은 `sound/recipes.ts`에 있고, 먹는 소리는 `bite-`·`chew-`·`nibble-`·`swallow-` 뒤에 먹이 이름을 붙인다(`chew-apple`). 귀 없이 살피려면 `node tools/sound.cjs`. 소리 기능이 듣고 `game.state.sound`를 지킨다.
- **판다의 성격·취향**: `traitsOf(actor.rec)`이나 `traitsOf(game.panda(id))`로 묻는다. `FAMILY`는 처음 식구의 표일 뿐이다. 쌍둥이 자리(`gom`·`hu`)에는 때마다 다른 판다가 살고 비어 있는 날도 있다. 판다마다 적어 두는 조각은 `replaced`(`{ panda }`)를 듣고 비운다. 지난날의 이름은 `game.nameOn(id, day)`.
- **조정값**은 `src/game/tuning.ts`, 화면 문장은 짧은 한 문장. 이름 뒤 조사는 `josa(이름, '이/가')`.

## 확인

`npm run typecheck && npm test && npm run build`. 화면은 `tools/village.cjs`의 `open('phone' | 'tall' | 'wide', { day })`로 띄워 찍는다. 주소 뒤에 `?debug`를 붙이면 `__village`와 `__kit`을 쓸 수 있다. `__day.setHour(17.9)`는 하루 시계를 그 시각으로 앞당기고(뒤로는 안 간다), `__day.setSpeed(4)`는 빠르기를 바꾼다.

## 마을을 다듬으며 더해진 것

- `actor.goSit(x, y)`: `walkTo` + `pose('sit')` 대신 쓴다. 걷던 머리 자리로 당겨 앉아 옆 판다 얼굴을 가리지 않는다.
- `actor.perch = () => ({ x, y, lift }) | null`: 다른 판다나 물건 위에 올라앉기. 매 순간 불러 따라 움직이고, `null`이 오면 폴짝 내려온다. 그만둘 때는 `actor.climbDown()`.
- `world.touched(actor)`: 화면이 이 판다를 몇 초 따라간다. `camera.panTo`를 부르면 따라가기가 끝난다.
- `world.crowded(actor)`: 얼굴이 서로 가려진 정도 0~1. `world.freeSpot`은 얼굴을 가리는 자리를 알아서 피한다.
- `camera.bar`: 아래 도구 줄과 쟁반의 높이(px). 쟁반이 열리면 마을이 알아서 올라간다.
- 표정 `blank`, `sniff`, `dizzy`, 반응 `bigyawn`, `sneeze`, `hiccup`, `shimmy`, `dizzy`, 포즈 `idle-*`를 `express`·`react`·`pose`에 쓸 수 있다.
- `?debug`로 열면 속도 표시가 뜬다(자동 시험에서는 `&fps`를 붙여야 보인다). 시험에서 `__behaviors()`로 행동 목록을 꺼낸다.
