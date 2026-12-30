import.meta.glob('./library/*.ts', { eager: true }); // 행동은 파일을 두기만 하면 등록된다
export { defineBehavior, allBehaviors, choose, Brain, PRIO, type Behavior, type Script } from './brain';
export { asleep, greet } from './greet';
