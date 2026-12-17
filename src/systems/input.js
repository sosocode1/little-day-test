// 키보드 입력과 마우스·터치 드래그(카메라 회전), 휠 줌, 터치 조이스틱 상태 관리
export function createInput(domElement) {
  const keys = new Set();
  const look = { dx: 0, dy: 0 };
  let zoomDelta = 0;
  let dragging = false;
  let interactTriggered = false;
  let inventoryTriggered = false;

  window.addEventListener('keydown', (e) => {
    if (!keys.has(e.code)) {
      if (e.code === 'KeyE' || e.code === 'Space') {
        interactTriggered = true;
      }
      if (e.code === 'KeyI') {
        inventoryTriggered = true;
      }
    }
    keys.add(e.code);
  });
  window.addEventListener('keyup', (e) => keys.delete(e.code));
  window.addEventListener('blur', () => keys.clear());

  // 화면 드래그로 카메라 회전 (마우스·손가락 공통)
  // movementX 는 아이폰 등 일부 터치 브라우저에서 0으로 나오므로 직접 이전 위치와의 차이를 계산
  // 손가락이 여러 개일 때는 처음 닿은 손가락 하나만 사용
  let dragPointerId = null;
  let lastX = 0;
  let lastY = 0;
  domElement.style.touchAction = 'none'; // 손가락 드래그 시 브라우저 스크롤·확대 대신 카메라 회전
  domElement.addEventListener('pointerdown', (e) => {
    if (dragging) return;
    dragging = true;
    dragPointerId = e.pointerId;
    lastX = e.clientX;
    lastY = e.clientY;
    domElement.setPointerCapture(e.pointerId);
  });
  const endDrag = (e) => {
    if (e.pointerId !== dragPointerId) return;
    dragging = false;
    dragPointerId = null;
  };
  domElement.addEventListener('pointerup', endDrag);
  domElement.addEventListener('pointercancel', endDrag);
  domElement.addEventListener('pointermove', (e) => {
    if (!dragging || e.pointerId !== dragPointerId) return;
    look.dx += e.clientX - lastX;
    look.dy += e.clientY - lastY;
    lastX = e.clientX;
    lastY = e.clientY;
  });

  // 마우스 휠 줌 (위로 굴리면 줌 인, 아래로 굴리면 줌 아웃)
  // 스크롤 가능한 UI 모달 및 오버레이 상단에 마우스가 있을 때는 카메라 줌 제외
  window.addEventListener(
    'wheel',
    (e) => {
      const isOverUI =
        e.target &&
        typeof e.target.closest === 'function' &&
        e.target.closest(
          '.inv-overlay, .inv-modal, .wardrobe-overlay, .wardrobe-card, .vanity-overlay, .vanity-card, .time-control-panel, .dialogue-stage, .dialogue-modal, .dialogue-choices-panel, .quest-panel, .quest-stack, .quest-hud-container, .quest-journal-backdrop, .worldmap-overlay, .worldmap-modal, .reward-modal-backdrop, .delivery-modal-backdrop, .clue-modal-backdrop, .lighthouse-puzzle-backdrop, .notice-board-backdrop'
        );
      if (isOverUI) return;

      e.preventDefault();
      zoomDelta += e.deltaY;
    },
    { passive: false }
  );

  const down = (...codes) => codes.some((c) => keys.has(c));

  // 터치 조이스틱 이동 축 (touchControls.js 가 채움)
  const touchAxis = { x: 0, y: 0 };

  return {
    // 이동 축: x = 좌(-1)/우(+1), y = 앞(+1)/뒤(-1)
    getMoveAxis() {
      const kx = (down('KeyD', 'ArrowRight') ? 1 : 0) - (down('KeyA', 'ArrowLeft') ? 1 : 0);
      const ky = (down('KeyW', 'ArrowUp') ? 1 : 0) - (down('KeyS', 'ArrowDown') ? 1 : 0);
      // 키보드를 누르고 있으면 키보드 우선, 아니면 터치 조이스틱 값 사용
      if (kx !== 0 || ky !== 0) return { x: kx, y: ky };
      return { x: touchAxis.x, y: touchAxis.y };
    },
    // 터치 조이스틱 이동 축 설정 (x: 좌우, y: 앞뒤, -1~1)
    setTouchMoveAxis(x, y) {
      touchAxis.x = x;
      touchAxis.y = y;
    },
    // 터치 상호작용 버튼: E 키를 한 번 누른 것과 같음
    triggerInteract() {
      interactTriggered = true;
    },
    // 마지막 호출 이후 누적된 마우스 이동량
    consumeLook() {
      const out = { dx: look.dx, dy: look.dy };
      look.dx = look.dy = 0;
      return out;
    },
    // 마지막 호출 이후 누적된 마우스 휠 줌 델타 소모
    consumeZoom() {
      const val = zoomDelta;
      zoomDelta = 0;
      return val;
    },
    // 상호작용 키(E) 한 번 눌림 소모
    consumeInteract() {
      const val = interactTriggered;
      interactTriggered = false;
      return val;
    },
    // 인벤토리 키(I) 한 번 눌림 소모
    consumeInventoryToggle() {
      const val = inventoryTriggered;
      inventoryTriggered = false;
      return val;
    },
    isDown(...codes) {
      return down(...codes);
    }
  };
}
