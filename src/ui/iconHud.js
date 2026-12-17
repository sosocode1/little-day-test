// HUD 버튼을 글자 없이 아이콘만 있는 둥근 버튼으로 (PC·폰·태블릿 공통)
// - PC: 단축키는 버튼 오른쪽 아래 작은 칩으로 표시 (가방 I, 월드맵 M), 마우스를 올리면 이름이 나옴
// - 터치 화면(body.touch-ui): 단축키 칩 없이 아이콘만, 버튼 위치를 화면 가장자리에 조금 더 붙임
// 각 버튼은 원래 파일(inventoryUI, worldMapUI, questUI, welcomeGuideUI, aboutUpdateUI, loginGate)이 만들고,
// 여기서는 모양만 덮어씁니다. (body 를 붙여 원래 스타일보다 우선)

export function applyIconHud() {
  const style = document.createElement('style');
  style.id = 'little-day-icon-hud-style';
  style.textContent = `
    body .welcome-help-trigger,
    body .worldmap-open-pill,
    body .quest-journal-pill,
    body .bag-hud-btn,
    body .about-open-pill,
    body .ld-account-btn {
      width: 44px;
      height: 44px;
      padding: 0;
      gap: 0;
      justify-content: center;
      border-radius: 50%;
      font-size: 20px;
      box-sizing: border-box;
    }
    body .quest-journal-pill { position: relative; }
    body .welcome-help-trigger > span:nth-child(2),
    body .worldmap-open-pill > span:nth-child(2),
    body .quest-journal-pill > span:nth-child(2),
    body .bag-hud-label,
    body .about-open-pill .about-label,
    body .ld-account-btn .ld-account-label {
      display: none;
    }
    body .bag-hud-icon { font-size: 22px; }
    body .ld-account-btn .ld-account-ico { font-size: 20px; }
    body .about-open-pill .about-new-dot { position: absolute; top: 2px; right: 2px; }

    /* 숫자는 버튼 오른쪽 위 작은 배지로 */
    body .quest-hud-count,
    body .bag-hud-count {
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
    body .quest-hud-count:not(.has-active) { display: none; }

    /* PC: 단축키 작은 칩 (오른쪽 아래) */
    body .bag-hud-key,
    body .worldmap-open-pill::after {
      position: absolute;
      right: -6px;
      bottom: -5px;
      min-width: 16px;
      height: 16px;
      padding: 0 3px;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      box-sizing: border-box;
      background: #ffffff;
      border: 1.5px solid #ffccd9;
      border-radius: 5px;
      color: #a8667e;
      font: 800 9.5px "Pretendard", "Segoe UI", sans-serif;
      line-height: 1;
      margin: 0;
    }
    body .worldmap-open-pill::after { content: 'M'; }
    body.touch-ui .bag-hud-key,
    body.touch-ui .worldmap-open-pill::after { display: none; }

    /* 시간·날씨: 시계만 남기고 날씨는 아이콘 동그라미 */
    body .time-badge-pill .time-mode-badge,
    body .weather-badge-text { display: none; }
    body .time-badge-pill { height: 44px; padding: 0 12px; gap: 6px; box-sizing: border-box; }
    body .weather-badge-pill { width: 44px; height: 44px; padding: 0; justify-content: center; border-radius: 50%; box-sizing: border-box; }

    /* PC 위치 */
    body .time-widget-container { top: 24px; left: 24px; }
    body .welcome-help-trigger { top: 78px; left: 24px; }
    body .about-open-pill { top: 78px; left: 78px; }
    body .worldmap-open-pill { top: 24px; right: 24px; }
    body .quest-hud-container { top: 78px; right: 24px; }
    body .bag-hud-btn { bottom: 24px; right: 24px; }

    /* 터치 화면 위치 (가장자리에 조금 더 붙임) */
    body.touch-ui .time-widget-container { top: 16px; left: 14px; }
    body.touch-ui .welcome-help-trigger { top: 68px; left: 14px; }
    body.touch-ui .about-open-pill { top: 68px; left: 66px; }
    body.touch-ui .worldmap-open-pill { top: 16px; right: 14px; }
    body.touch-ui .quest-hud-container { top: 68px; right: 14px; }
    body.touch-ui .bag-hud-btn {
      right: calc(18px + env(safe-area-inset-right, 0px));
      bottom: calc(18px + env(safe-area-inset-bottom, 0px));
    }
  `;
  document.head.appendChild(style);

  // 마우스를 올렸을 때 나오는 이름 (글자가 없어졌으니 PC에서 뜻을 알 수 있게)
  const titles = [
    ['.welcome-help-trigger', '조작 안내'],
    ['.worldmap-open-pill', '월드맵 (M)'],
    ['.quest-journal-pill', '퀘스트 저널'],
    ['.bag-hud-btn', '내 가방 (I)'],
    ['.about-open-pill', '정보'],
  ];
  for (const [sel, title] of titles) {
    const el = document.querySelector(sel);
    if (el && !el.title) el.title = title;
  }
}
