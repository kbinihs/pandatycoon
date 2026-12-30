import '@fontsource/jua';
import './app/style.css';
import { render } from 'preact';
import './behavior';
import * as kit from './kit';
import { App, needsInstallGuide } from './app/App';
import { calmBrowser } from './app/platform';
import { village } from './app/village';

import.meta.glob('./features/*/index.{ts,tsx}', { eager: true }); // 기능은 폴더를 두기만 하면 등록된다

calmBrowser();
void village.boot(document.querySelector<HTMLCanvasElement>('#village')!, { install: needsInstallGuide() });
render(<App />, document.querySelector('#ui')!);
if (new URLSearchParams(location.search).has('debug')) Object.assign(window, { __village: village, __kit: kit }); // 시험과 보호자 점검용
if (import.meta.env.PROD && 'serviceWorker' in navigator) addEventListener('load', () => { navigator.serviceWorker.register('./sw.js').catch((e) => console.warn('오프라인 준비 실패', e)); });
