// 폰·태블릿용 터치 조작: 왼쪽 아래 가상 조이스틱(이동) + 오른쪽 아래 상호작용 버튼(E 키 역할)
// - 터치 전용 기기이거나, 화면을 손가락으로 처음 만졌을 때만 나타납니다. (PC 마우스·키보드 화면에는 보이지 않음)
// - 라이브러리 없이 Pointer Events(마우스·터치 공통 입력 이벤트)만 사용합니다.

const JOYSTICK_RADIUS = 32; // 조이스틱 손잡이가 움직일 수 있는 최대 거리(px)
const DEAD_ZONE = 0.18; // 살짝만 닿았을 때는 움직이지 않도록 하는 범위(0~1)

export function createTouchControls(input) {
  const style = document.createElement('style');
  style.id = 'little-day-touch-controls-style';
  style.textContent = `
    .touch-controls {
      display: none;
      position: fixed;
      inset: 0;
      pointer-events: none;
      z-index: 110;
      font-family: "Pretendard", "Segoe UI", sans-serif;
      user-select: none;
      -webkit-user-select: none;
      -webkit-touch-callout: none;
    }
    body.touch-ui .touch-controls { display: block; }
    .touch-controls.is-hidden { visibility: hidden; }

    /* 조이스틱: 평소엔 거의 투명하게, 손가락이 닿아 있는 동안만 조금 진하게 */
    .touch-joystick-zone {
      position: absolute;
      left: calc(10px + env(safe-area-inset-left, 0px));
      bottom: calc(10px + env(safe-area-inset-bottom, 0px));
      width: 124px;
      height: 124px;
      pointer-events: auto;
      touch-action: none;
      opacity: 0.32;
      transition: opacity 0.18s ease;
    }
    .touch-joystick-zone.active { opacity: 0.75; }
    .touch-joystick-base {
      position: absolute;
      left: 50%;
      top: 50%;
      width: 88px;
      height: 88px;
      margin: -44px 0 0 -44px;
      border-radius: 50%;
      background: rgba(255, 253, 250, 0.5);
      border: 2px solid rgba(255, 214, 226, 0.95);
      box-shadow: 0 4px 12px rgba(180, 130, 150, 0.18);
    }
    .touch-joystick-knob {
      position: absolute;
      left: 50%;
      top: 50%;
      width: 40px;
      height: 40px;
      margin: -20px 0 0 -20px;
      border-radius: 50%;
      background: linear-gradient(145deg, #ffb3c7, #ff86a6);
      border: 2.5px solid #ffffff;
      box-shadow: 0 3px 8px rgba(240, 100, 135, 0.3);
      will-change: transform;
    }

    /* 상호작용 버튼 (E 역할): 가방 버튼 바로 위, 조이스틱과 같은 옅은 톤 */
    .touch-action-btn {
      position: absolute;
      right: calc(18px + env(safe-area-inset-right, 0px));
      bottom: calc(80px + env(safe-area-inset-bottom, 0px));
      width: 56px;
      height: 56px;
      border-radius: 50%;
      border: 2px solid #ffd6e2;
      background: rgba(255, 253, 250, 0.9);
      box-shadow: 0 4px 12px rgba(180, 130, 150, 0.2);
      font-family: inherit;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 0;
      pointer-events: auto;
      touch-action: none;
      -webkit-tap-highlight-color: transparent;
      opacity: 0.4;
      transition: transform 0.12s ease, opacity 0.18s ease, background 0.2s ease, border-color 0.2s ease;
    }
    .touch-action-btn .touch-action-icon { font-size: 24px; line-height: 1; }
    .touch-action-btn.pressed { transform: scale(0.92); opacity: 1; }
    /* 근처에 대화·상호작용할 대상이 있을 때만 분홍색으로 또렷하게 */
    .touch-action-btn.ready {
      opacity: 0.92;
      background: linear-gradient(145deg, #ff98b2, #ff7297);
      border-color: #ffffff;
      animation: touchActionPulse 1.4s ease-in-out infinite;
    }
    @keyframes touchActionPulse {
      0%, 100% { box-shadow: 0 4px 12px rgba(240, 100, 135, 0.3); }
      50% { box-shadow: 0 4px 20px rgba(240, 100, 135, 0.55); }
    }

    /* 폰 세로: 화면 아래 "터치하여 대화하기" 안내가 조이스틱·가방과 겹치지 않도록 위로 올림 */
    @media (max-width: 560px) {
      body.touch-ui .interaction-prompt { bottom: calc(142px + env(safe-area-inset-bottom, 0px)); }
    }

    /* ---------- 터치 화면 HUD: 글자 없이 아이콘만 있는 둥근 버튼 (PC 화면은 그대로) ---------- */
    body.touch-ui .welcome-help-trigger,
    body.touch-ui .worldmap-open-pill,
    body.touch-ui .quest-journal-pill,
    body.touch-ui .bag-hud-btn {
      width: 44px;
      height: 44px;
      padding: 0;
      gap: 0;
      justify-content: center;
      border-radius: 50%;
      font-size: 20px;
      position: fixed;
      box-sizing: border-box;
    }
    body.touch-ui .quest-journal-pill { position: relative; }
    body.touch-ui .welcome-help-trigger > span:nth-child(2),
    body.touch-ui .worldmap-open-pill > span:nth-child(2),
    body.touch-ui .quest-journal-pill > span:nth-child(2),
    body.touch-ui .bag-hud-label,
    body.touch-ui .bag-hud-key {
      display: none;
    }
    body.touch-ui .bag-hud-icon { font-size: 22px; }
    /* 숫자는 버튼 오른쪽 위 작은 배지로 */
    body.touch-ui .quest-hud-count,
    body.touch-ui .bag-hud-count {
      position: absolute;
      top: -5px;
      right: -5px;
      min-width: 18px;
      height: 18px;
      padding: 0 4px;
      font-size: 10px;
      box-sizing: border-box;
    }
    /* 진행 중인 퀘스트가 없으면(0) 배지 숨김 */
    body.touch-ui .quest-hud-count:not(.has-active) { display: none; }
    body.touch-ui .bag-hud-btn {
      right: calc(18px + env(safe-area-inset-right, 0px));
      bottom: calc(18px + env(safe-area-inset-bottom, 0px));
    }
    body.touch-ui .worldmap-open-pill { top: 16px; right: 14px; }
    body.touch-ui .quest-hud-container { top: 68px; right: 14px; }
    body.touch-ui .welcome-help-trigger { top: 68px; left: 14px; }
    body.touch-ui .time-widget-container { top: 16px; left: 14px; }
    body.touch-ui .time-badge-pill .time-mode-badge,
    body.touch-ui .weather-badge-text { display: none; }
    body.touch-ui .time-badge-pill { height: 44px; padding: 0 12px; gap: 6px; }
    body.touch-ui .weather-badge-pill { width: 44px; height: 44px; padding: 0; justify-content: center; border-radius: 50%; box-sizing: border-box; }
  `;
  document.head.appendChild(style);

  const root = document.createElement('div');
  root.className = 'touch-controls';
  root.innerHTML = `
    <div class="touch-joystick-zone" aria-hidden="true">
      <div class="touch-joystick-base"></div>
      <div class="touch-joystick-knob"></div>
    </div>
    <button type="button" class="touch-action-btn" aria-label="상호작용 (E)">
      <span class="touch-action-icon">👋</span>
    </button>
  `;
  document.body.appendChild(root);

  const zone = root.querySelector('.touch-joystick-zone');
  const base = root.querySelector('.touch-joystick-base');
  const knob = root.querySelector('.touch-joystick-knob');
  const actionBtn = root.querySelector('.touch-action-btn');
  const actionIcon = root.querySelector('.touch-action-icon');

  // ---------------- 터치 모드 켜기/끄기 ----------------
  let enabled = false;
  function setEnabled(on) {
    if (enabled === on) return;
    enabled = on;
    document.body.classList.toggle('touch-ui', on);
    if (!on) releaseStick();
  }

  const isTouchOnlyDevice =
    typeof window.matchMedia === 'function' && window.matchMedia('(hover: none) and (pointer: coarse)').matches;
  if (isTouchOnlyDevice) setEnabled(true);

  // 터치 노트북 등: 화면을 손가락으로 만지면 켜고, 키보드를 쓰면 다시 숨김
  window.addEventListener(
    'pointerdown',
    (e) => {
      if (e.pointerType === 'touch') setEnabled(true);
    },
    { passive: true, capture: true }
  );
  window.addEventListener(
    'keydown',
    () => {
      if (enabled && !isTouchOnlyDevice) setEnabled(false);
    },
    { passive: true }
  );

  // ---------------- 조이스틱 ----------------
  let stickPointerId = null;
  let centerX = 0;
  let centerY = 0;

  function updateStick(clientX, clientY) {
    let dx = clientX - centerX;
    let dy = clientY - centerY;
    const dist = Math.hypot(dx, dy);
    if (dist > JOYSTICK_RADIUS) {
      dx = (dx / dist) * JOYSTICK_RADIUS;
      dy = (dy / dist) * JOYSTICK_RADIUS;
    }
    knob.style.transform = `translate(${dx}px, ${dy}px)`;
    const strength = Math.min(dist / JOYSTICK_RADIUS, 1);
    if (strength < DEAD_ZONE) {
      input.setTouchMoveAxis(0, 0);
    } else {
      // 화면 위쪽(-y)이 캐릭터 앞(+y)
      input.setTouchMoveAxis(dx / JOYSTICK_RADIUS, -dy / JOYSTICK_RADIUS);
    }
  }

  function releaseStick() {
    stickPointerId = null;
    zone.classList.remove('active');
    knob.style.transform = '';
    input.setTouchMoveAxis(0, 0);
  }

  // (stopPropagation 하지 않음: 대화 안내가 '터치' 모드로 바뀌도록 window 의 pointerdown 이 받아야 함)
  zone.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    if (stickPointerId !== null) return;
    stickPointerId = e.pointerId;
    try {
      zone.setPointerCapture(e.pointerId);
    } catch (err) {
      // 일부 브라우저에서 캡처 실패 시에도 이동은 동작
    }
    const rect = base.getBoundingClientRect();
    centerX = rect.left + rect.width / 2;
    centerY = rect.top + rect.height / 2;
    zone.classList.add('active');
    updateStick(e.clientX, e.clientY);
  });
  zone.addEventListener('pointermove', (e) => {
    if (e.pointerId !== stickPointerId) return;
    e.preventDefault();
    updateStick(e.clientX, e.clientY);
  });
  const endStick = (e) => {
    if (e.pointerId === stickPointerId) releaseStick();
  };
  zone.addEventListener('pointerup', endStick);
  zone.addEventListener('pointercancel', endStick);
  zone.addEventListener('lostpointercapture', endStick);

  // ---------------- 상호작용 버튼 ----------------
  actionBtn.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    actionBtn.classList.add('pressed');
    input.triggerInteract();
  });
  const unpress = () => actionBtn.classList.remove('pressed');
  actionBtn.addEventListener('pointerup', unpress);
  actionBtn.addEventListener('pointercancel', unpress);
  actionBtn.addEventListener('pointerleave', unpress);
  actionBtn.addEventListener('contextmenu', (e) => e.preventDefault());
  zone.addEventListener('contextmenu', (e) => e.preventDefault());

  // ---------------- 매 프레임 갱신 ----------------
  let promptEl = null;
  let hidden = false;
  let wasReady = false;
  let lastIcon = '👋';

  return {
    // hide: 대화창·가방 등 창이 열려 있으면 조작 버튼 숨김
    update(hide) {
      if (!enabled) return;
      if (hide !== hidden) {
        hidden = hide;
        root.classList.toggle('is-hidden', hide);
        if (hide) {
          releaseStick();
          unpress();
        }
      }
      if (hide) return;
      // 화면 아래 "대화하기" 안내가 떠 있으면 버튼을 분홍색으로 강조
      if (!promptEl) promptEl = document.querySelector('.interaction-prompt');
      const ready = !!(promptEl && promptEl.classList.contains('visible'));
      if (ready !== wasReady) {
        wasReady = ready;
        actionBtn.classList.toggle('ready', ready);
      }
      // 안내에 나온 아이콘(💬 대화, 🪑 앉기 등)을 버튼에도 똑같이 보여 줌
      const icon = ready ? (promptEl.querySelector('.prompt-icon')?.textContent || '👋') : '👋';
      if (icon !== lastIcon) {
        lastIcon = icon;
        actionIcon.textContent = icon;
      }
    },
    isEnabled() {
      return enabled;
    },
  };
}
