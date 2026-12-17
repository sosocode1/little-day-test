// 폰·태블릿용 터치 조작: 왼쪽 아래 가상 조이스틱(이동) + 오른쪽 아래 상호작용 버튼(E 키 역할)
// - 터치 전용 기기이거나, 화면을 손가락으로 처음 만졌을 때만 나타납니다. (PC 마우스·키보드 화면에는 보이지 않음)
// - 라이브러리 없이 Pointer Events(마우스·터치 공통 입력 이벤트)만 사용합니다.

const JOYSTICK_RADIUS = 46; // 조이스틱 손잡이가 움직일 수 있는 최대 거리(px)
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

    /* 조이스틱: 손가락이 닿는 영역은 보이는 원보다 넓게 잡아 누르기 쉽게 함 */
    .touch-joystick-zone {
      position: absolute;
      left: calc(8px + env(safe-area-inset-left, 0px));
      bottom: calc(8px + env(safe-area-inset-bottom, 0px));
      width: 168px;
      height: 168px;
      pointer-events: auto;
      touch-action: none;
    }
    .touch-joystick-base {
      position: absolute;
      left: 50%;
      top: 50%;
      width: 124px;
      height: 124px;
      margin: -62px 0 0 -62px;
      border-radius: 50%;
      background: rgba(255, 253, 250, 0.55);
      border: 2.5px solid rgba(255, 214, 226, 0.95);
      box-shadow: 0 6px 18px rgba(180, 130, 150, 0.22), inset 0 0 0 8px rgba(255, 230, 239, 0.45);
      backdrop-filter: blur(6px);
      -webkit-backdrop-filter: blur(6px);
      transition: background 0.15s ease;
    }
    .touch-joystick-zone.active .touch-joystick-base {
      background: rgba(255, 253, 250, 0.75);
    }
    .touch-joystick-knob {
      position: absolute;
      left: 50%;
      top: 50%;
      width: 56px;
      height: 56px;
      margin: -28px 0 0 -28px;
      border-radius: 50%;
      background: linear-gradient(145deg, #ffb3c7, #ff86a6);
      border: 3px solid #ffffff;
      box-shadow: 0 4px 12px rgba(240, 100, 135, 0.38);
      will-change: transform;
    }

    /* 상호작용 버튼 (E 역할): 가방 버튼 바로 위 */
    .touch-action-btn {
      position: absolute;
      right: calc(24px + env(safe-area-inset-right, 0px));
      bottom: calc(92px + env(safe-area-inset-bottom, 0px));
      width: 76px;
      height: 76px;
      border-radius: 50%;
      border: 3px solid #ffd6e2;
      background: rgba(255, 253, 250, 0.94);
      box-shadow: 0 6px 18px rgba(180, 130, 150, 0.28);
      color: #8c435c;
      font-family: inherit;
      font-weight: 800;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: 1px;
      padding: 0;
      pointer-events: auto;
      touch-action: none;
      -webkit-tap-highlight-color: transparent;
      transition: transform 0.12s ease, background 0.2s ease, border-color 0.2s ease;
    }
    .touch-action-btn .touch-action-icon { font-size: 26px; line-height: 1; }
    .touch-action-btn .touch-action-label { font-size: 10.5px; line-height: 1.1; }
    .touch-action-btn.pressed { transform: scale(0.92); }
    /* 근처에 대화·상호작용할 대상이 있을 때 분홍색으로 반짝임 */
    .touch-action-btn.ready {
      background: linear-gradient(145deg, #ff98b2, #ff7297);
      border-color: #ffffff;
      color: #ffffff;
      animation: touchActionPulse 1.4s ease-in-out infinite;
    }
    @keyframes touchActionPulse {
      0%, 100% { box-shadow: 0 6px 18px rgba(240, 100, 135, 0.35); }
      50% { box-shadow: 0 6px 26px rgba(240, 100, 135, 0.6); }
    }

    /* 폰 세로: 화면 아래 "터치하여 대화하기" 안내가 조이스틱·가방과 겹치지 않도록 위로 올림 */
    @media (max-width: 560px) {
      body.touch-ui .interaction-prompt { bottom: calc(196px + env(safe-area-inset-bottom, 0px)); }
    }

    /* 낮은 가로 화면(폰 가로)에서는 조금 작게 */
    @media (max-height: 480px) {
      .touch-joystick-zone { width: 144px; height: 144px; }
      .touch-joystick-base { width: 108px; height: 108px; margin: -54px 0 0 -54px; }
      .touch-action-btn { width: 66px; height: 66px; bottom: calc(84px + env(safe-area-inset-bottom, 0px)); }
      .touch-action-btn .touch-action-icon { font-size: 22px; }
    }
    /* 태블릿처럼 넓은 화면에서는 조금 크게 */
    @media (min-width: 768px) and (min-height: 700px) {
      .touch-joystick-zone { left: calc(20px + env(safe-area-inset-left, 0px)); bottom: calc(20px + env(safe-area-inset-bottom, 0px)); }
      .touch-joystick-base { width: 136px; height: 136px; margin: -68px 0 0 -68px; }
      .touch-action-btn { width: 84px; height: 84px; }
    }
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
      <span class="touch-action-label">상호작용</span>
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

  zone.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    e.stopPropagation();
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
    e.stopPropagation();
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
