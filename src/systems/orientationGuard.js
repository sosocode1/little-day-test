// 폰은 가로 화면으로 플레이하도록 안내/고정
// - 안드로이드: 첫 터치(또는 안내의 버튼) 때 전체 화면 + 가로 고정을 시도합니다.
// - 아이폰처럼 고정이 안 되는 기기: 세로로 들면 "가로로 돌려 주세요" 안내를 화면 위에 띄웁니다.
// - 태블릿·PC는 아무것도 하지 않습니다. (태블릿은 세로도 허용)

function isPhone() {
  if (typeof window.matchMedia !== 'function') return false;
  const coarse = window.matchMedia('(hover: none) and (pointer: coarse)').matches;
  const shortSide = Math.min(window.screen.width, window.screen.height);
  return coarse && shortSide < 600;
}

export function createOrientationGuard() {
  if (!isPhone()) return { isBlocking: () => false };

  const style = document.createElement('style');
  style.id = 'little-day-orientation-style';
  style.textContent = `
    .rotate-guard {
      position: fixed;
      inset: 0;
      z-index: 2000;
      display: none;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: 18px;
      background: linear-gradient(180deg, #fff6f9 0%, #ffe9f0 100%);
      font-family: "Pretendard", "Segoe UI", sans-serif;
      color: #8c435c;
      user-select: none;
      -webkit-user-select: none;
      touch-action: none;
    }
    .rotate-guard.show { display: flex; }
    .rotate-guard-phone {
      font-size: 64px;
      line-height: 1;
      animation: rotateGuardTurn 2.2s ease-in-out infinite;
    }
    @keyframes rotateGuardTurn {
      0%, 25% { transform: rotate(0deg); }
      55%, 85% { transform: rotate(-90deg); }
      100% { transform: rotate(0deg); }
    }
    .rotate-guard-text { font-size: 16px; font-weight: 800; }
    .rotate-guard-btn {
      display: none;
      height: 46px;
      padding: 0 22px;
      border: none;
      border-radius: 999px;
      background: linear-gradient(135deg, #ff98b2, #ff7297);
      color: #fff;
      font-family: inherit;
      font-size: 15px;
      font-weight: 800;
      box-shadow: 0 6px 18px rgba(240, 100, 135, 0.35);
    }
    .rotate-guard.can-lock .rotate-guard-btn { display: inline-flex; align-items: center; gap: 6px; }
  `;
  document.head.appendChild(style);

  const guard = document.createElement('div');
  guard.className = 'rotate-guard';
  guard.innerHTML = `
    <div class="rotate-guard-phone">📱</div>
    <div class="rotate-guard-text">↻ 가로로 돌려 주세요</div>
    <button type="button" class="rotate-guard-btn">↻ 가로로 보기</button>
  `;
  document.body.appendChild(guard);

  const canLock =
    !!(screen.orientation && typeof screen.orientation.lock === 'function') &&
    typeof document.documentElement.requestFullscreen === 'function';
  guard.classList.toggle('can-lock', canLock);

  let locked = false;
  async function tryLockLandscape() {
    if (!canLock || locked) return;
    try {
      // 앱으로 설치해 실행한 경우엔 전체 화면 없이도 고정될 수 있음
      await screen.orientation.lock('landscape');
      locked = true;
      return;
    } catch (e) {
      // 브라우저에서는 전체 화면이어야 고정 가능 → 아래에서 다시 시도
    }
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen({ navigationUI: 'hide' });
      }
      await screen.orientation.lock('landscape');
      locked = true;
    } catch (e) {
      // 지원하지 않거나 거절되면 안내 화면만 사용
    }
  }

  // 전체 화면을 나가면 가로 고정도 풀리므로 다음 터치 때 다시 시도
  document.addEventListener('fullscreenchange', () => {
    if (!document.fullscreenElement) locked = false;
  });

  // 첫 터치 때 한 번만 자동 시도 (touchend 는 브라우저가 '사용자 동작'으로 인정)
  // 이후 사용자가 전체 화면을 나가도 다시 강제로 들어가지 않고, 세로 안내의 버튼으로만 시도
  window.addEventListener('touchend', () => tryLockLandscape(), { passive: true, capture: true, once: true });
  guard.querySelector('.rotate-guard-btn').addEventListener('click', () => tryLockLandscape());

  const portraitQuery = window.matchMedia('(orientation: portrait)');
  function update() {
    guard.classList.toggle('show', portraitQuery.matches);
  }
  if (typeof portraitQuery.addEventListener === 'function') portraitQuery.addEventListener('change', update);
  else portraitQuery.addListener(update);
  window.addEventListener('resize', update);
  update();

  return {
    isBlocking: () => portraitQuery.matches,
  };
}
