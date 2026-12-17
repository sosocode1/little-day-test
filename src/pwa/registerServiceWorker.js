// PWA(앱처럼 설치) 서비스 워커 등록
// 개발 중(npm run dev)에는 등록하지 않는다. 저장본 때문에 수정이 안 보이는 혼란을 막기 위해서다.
export function registerServiceWorker() {
  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return;
  window.addEventListener('load', () => {
    const base = import.meta.env.BASE_URL; // '/mvp/' 또는 GitHub Pages 에선 '/little-day-test/'
    navigator.serviceWorker
      .register(`${base}sw.js`, { scope: base })
      .catch((err) => console.warn('[PWA] 서비스 워커 등록 실패:', err));
  });
}
