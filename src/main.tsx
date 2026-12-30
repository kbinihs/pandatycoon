import '@fontsource/jua';
import './app/style.css';
import { render } from 'preact';
import './behavior';
import { allBehaviors } from './behavior/brain';
import * as kit from './kit';
import { App, needsInstallGuide } from './app/App';
import { calmBrowser } from './app/platform';
import { village } from './app/village';

import.meta.glob('./features/*/index.{ts,tsx}', { eager: true }); // 기능은 폴더를 두기만 하면 등록된다

calmBrowser();
void village.boot(document.querySelector<HTMLCanvasElement>('#village')!, { install: needsInstallGuide() });
render(<App />, document.querySelector('#ui')!);
const query = new URLSearchParams(location.search);
if (query.has('debug')) { Object.assign(window, { __village: village, __kit: kit, __behaviors: allBehaviors }); village.adaptive = query.has('adapt'); } // 시험용: 화면을 찍는 동안 화질이 바뀌지 않게
if (import.meta.env.PROD && 'serviceWorker' in navigator) addEventListener('load', () => { navigator.serviceWorker.register('./sw.js').catch((e) => console.warn('오프라인 준비 실패', e)); });
