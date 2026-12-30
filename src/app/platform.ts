// platform.ts — 아이폰·아이패드 사파리의 버릇을 다스린다
interface IosNavigator extends Navigator { standalone?: boolean }
export const isIos = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.userAgent.includes('Macintosh') && navigator.maxTouchPoints > 1); // 아이패드는 맥이라고 말한다
export const isInstalled = () => (navigator as IosNavigator).standalone === true || matchMedia('(display-mode: standalone)').matches;
/** 화면이 당겨지거나 커지거나, 길게 눌러 메뉴가 뜨지 않게 */
export function calmBrowser() {
  const stop = (e: Event) => e.preventDefault(), typing = (e: Event) => (e.target as HTMLElement | null)?.closest?.('input, textarea');
  for (const n of ['gesturestart', 'gesturechange', 'dblclick']) document.addEventListener(n, stop, { passive: false });
  for (const n of ['contextmenu', 'selectstart', 'dragstart']) document.addEventListener(n, (e) => { if (!typing(e)) e.preventDefault(); });
  document.addEventListener('touchmove', (e) => { if (e.touches.length > 1 || !(e.target as HTMLElement | null)?.closest?.('.scroll, input')) e.preventDefault(); }, { passive: false });
  document.addEventListener('focusout', () => setTimeout(() => window.scrollTo(0, 0), 50)); // 글자판이 닫힌 뒤 밀려 올라간 화면을 되돌린다
}
/** 저장소를 지워지지 않게 해 달라고 부탁한다 */
export const keepStorage = () => { void navigator.storage?.persist?.().catch(() => false); };
