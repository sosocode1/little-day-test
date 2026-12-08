// LITTLE DAY 오프닝 3D 인트로 - 화면 위 연출(밝아짐 / 하얀 전환 / 건너뛰기) CSS
// 다른 UI와 이름이 겹치지 않도록 모두 "ld-intro-"로 시작합니다.
// z-index 810: 초대장 컷신(800)과 대화창(180)보다 위에 올라갑니다.

export const INTRO_STYLE_ID = 'little-day-opening-intro-style';

export const INTRO_CSS = `
  .ld-intro-layer {
    position: fixed;
    inset: 0;
    z-index: 810;
    pointer-events: none;
    font-family: "Pretendard", "Segoe UI", -apple-system, BlinkMacSystemFont, sans-serif;
    user-select: none;
  }

  /* 처음에 검은 화면에서 서서히 밝아지는 막 */
  .ld-intro-fade-dark {
    position: fixed;
    inset: 0;
    background: #1b1626;
    opacity: 1;
    transition: opacity 1.5s ease;
    pointer-events: none;
  }
  .ld-intro-fade-dark.clear {
    opacity: 0;
  }

  /* 마지막에 하얗게 전환되어 초대장 컷신으로 이어 주는 막 */
  .ld-intro-fade-white {
    position: fixed;
    inset: 0;
    z-index: 820;
    background: #fff8fb;
    opacity: 0;
    transition: opacity 0.45s ease;
    pointer-events: none;
  }
  .ld-intro-fade-white.show {
    opacity: 1;
  }
  .ld-intro-fade-white.reveal {
    opacity: 0;
    transition: opacity 0.55s ease;
  }

  /* 우측 상단 건너뛰기 버튼 (초대장 컷신 버튼과 같은 위치·모양) */
  .ld-intro-skip {
    position: fixed;
    top: 18px;
    right: 18px;
    z-index: 825;
    padding: 8px 16px;
    border: 2px solid #ffd6e2;
    border-radius: 999px;
    background: rgba(255, 253, 250, 0.92);
    color: #9e4866;
    font-family: inherit;
    font-size: 13px;
    font-weight: 800;
    cursor: pointer;
    pointer-events: auto;
    box-shadow: 0 4px 12px rgba(130, 82, 102, 0.22);
    transition: transform 0.15s ease, background 0.15s ease, opacity 0.25s ease;
  }
  .ld-intro-skip:hover {
    transform: translateY(-2px);
    background: #fff0f6;
  }
  .ld-intro-skip:active {
    transform: scale(0.97);
  }
`;
