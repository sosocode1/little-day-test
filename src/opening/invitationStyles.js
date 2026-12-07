// LITTLE DAY 오프닝 1단계 - 초대장 컷신 화면 꾸미기(CSS)
// 기존 UI(캐릭터 선택, 대화창)와 같은 분홍 계열 색감 · 둥근 모서리 · Pretendard 폰트를 사용합니다.
// 다른 화면과 이름이 겹치지 않도록 모든 이름 앞에 "ld-invite-"를 붙였습니다.
// z-index 800: 대화창(180), 로딩 화면(600), 캐릭터 선택(700)보다 항상 위에 보입니다.

export const INVITATION_STYLE_ID = 'little-day-invitation-style';

export const INVITATION_CSS = `
  .ld-invite-overlay {
    position: fixed;
    inset: 0;
    z-index: 800;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 16px;
    box-sizing: border-box;
    background:
      radial-gradient(circle at 50% 42%, rgba(255, 236, 244, 0.35) 0%, rgba(54, 38, 48, 0) 60%),
      rgba(54, 38, 48, 0.5);
    backdrop-filter: blur(6px);
    -webkit-backdrop-filter: blur(6px);
    font-family: "Pretendard", "Segoe UI", -apple-system, BlinkMacSystemFont, sans-serif;
    color: #5a3848;
    user-select: none;
    opacity: 0;
    transition: opacity 0.4s ease;
  }
  .ld-invite-overlay.visible { opacity: 1; }
  .ld-invite-overlay.closing { opacity: 0; pointer-events: none; }

  /* 반짝이 장식 */
  .ld-invite-sparkle {
    position: absolute;
    color: #fff3c4;
    font-size: 16px;
    pointer-events: none;
    animation: ld-invite-twinkle 2.4s ease-in-out infinite;
  }
  @keyframes ld-invite-twinkle {
    0%, 100% { opacity: 0.25; transform: scale(0.8); }
    50% { opacity: 1; transform: scale(1.15); }
  }

  /* 우측 상단 건너뛰기 버튼 (모든 단계에서 보임) */
  .ld-invite-skip {
    position: absolute;
    top: 18px;
    right: 18px;
    z-index: 5;
    padding: 8px 16px;
    border: 2px solid #ffd6e2;
    border-radius: 999px;
    background: rgba(255, 253, 250, 0.92);
    color: #9e4866;
    font-family: inherit;
    font-size: 13px;
    font-weight: 800;
    cursor: pointer;
    box-shadow: 0 4px 12px rgba(130, 82, 102, 0.22);
    transition: transform 0.15s ease, background 0.15s ease;
  }
  .ld-invite-skip:hover { transform: translateY(-2px); background: #fff0f6; }

  /* 단계(장면) 전환: 봉투 → 편지 → 대사 */
  .ld-invite-scene {
    position: absolute;
    inset: 0;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 18px;
    padding: 16px;
    box-sizing: border-box;
    opacity: 0;
    visibility: hidden;
    transform: scale(0.96);
    transition: opacity 0.45s ease, transform 0.45s cubic-bezier(0.22, 1, 0.36, 1), visibility 0.45s;
  }
  .ld-invite-scene.active {
    opacity: 1;
    visibility: visible;
    transform: scale(1);
  }

  /* ---------------- 1) 편지 봉투 (CSS로만 그림) ---------------- */
  .ld-invite-envelope {
    position: relative;
    width: 280px;
    height: 180px;
    padding: 0;
    border: none;
    background: none;
    cursor: pointer;
    perspective: 800px;
    animation: ld-invite-float 2.6s ease-in-out infinite;
  }
  .ld-invite-envelope:focus-visible { outline: 3px solid #ff98b2; outline-offset: 8px; border-radius: 20px; }
  .ld-invite-envelope.opened { animation: none; cursor: default; }
  @keyframes ld-invite-float {
    0%, 100% { transform: translateY(0) rotate(-2deg); }
    50% { transform: translateY(-10px) rotate(2deg); }
  }

  .ld-invite-env-back,
  .ld-invite-env-front,
  .ld-invite-env-flap,
  .ld-invite-env-paper {
    position: absolute;
    left: 0;
    width: 100%;
    display: block;
  }
  .ld-invite-env-back {
    top: 0;
    height: 100%;
    border-radius: 18px;
    background: #ffd2df;
    box-shadow: 0 18px 36px rgba(110, 60, 84, 0.35);
    z-index: 1;
  }
  .ld-invite-env-paper {
    left: 8%;
    width: 84%;
    top: 12px;
    height: 80%;
    border-radius: 12px;
    background: #fffdf8;
    box-shadow: 0 2px 6px rgba(160, 110, 130, 0.2);
    z-index: 2;
    transition: transform 0.6s cubic-bezier(0.22, 1, 0.36, 1) 0.35s;
  }
  .ld-invite-env-paper::before,
  .ld-invite-env-paper::after {
    content: '';
    position: absolute;
    left: 14%;
    right: 14%;
    height: 4px;
    border-radius: 4px;
    background: #ffe1ea;
  }
  .ld-invite-env-paper::before { top: 22px; }
  .ld-invite-env-paper::after { top: 34px; right: 30%; }
  .ld-invite-envelope.opened .ld-invite-env-paper { transform: translateY(-70px); }

  /* 봉투 앞주머니: 위쪽이 V자로 파인 모양 */
  .ld-invite-env-front {
    bottom: 0;
    height: 100%;
    border-radius: 18px;
    background: linear-gradient(180deg, #ffe4ec 0%, #ffd9e4 100%);
    clip-path: polygon(0 0, 50% 56%, 100% 0, 100% 100%, 0 100%);
    z-index: 3;
  }
  /* 봉투 뚜껑: 위에서 아래로 내려오는 삼각형, 열리면 뒤로 넘어감 */
  .ld-invite-env-flap {
    top: 0;
    height: 62%;
    background: linear-gradient(180deg, #ffc2d3 0%, #ffb3c8 100%);
    clip-path: polygon(0 0, 100% 0, 50% 100%);
    border-radius: 18px 18px 0 0;
    transform-origin: top center;
    z-index: 4;
    transition: transform 0.5s ease, z-index 0s linear 0.25s;
  }
  .ld-invite-envelope.opened .ld-invite-env-flap {
    transform: rotateX(180deg);
    z-index: 1;
  }
  /* 하트 봉인 스티커 */
  .ld-invite-env-seal {
    position: absolute;
    left: 50%;
    top: 52%;
    width: 46px;
    height: 46px;
    margin: -23px 0 0 -23px;
    border-radius: 999px;
    background: linear-gradient(135deg, #ff98b2, #ff7297);
    color: #ffffff;
    font-size: 20px;
    line-height: 46px;
    text-align: center;
    box-shadow: 0 4px 10px rgba(240, 100, 135, 0.45), inset 0 -3px 0 rgba(170, 50, 90, 0.25);
    z-index: 5;
    transition: opacity 0.25s ease, transform 0.25s ease;
  }
  .ld-invite-envelope.opened .ld-invite-env-seal { opacity: 0; transform: scale(0.5); }

  .ld-invite-hint {
    padding: 6px 16px;
    border-radius: 999px;
    background: rgba(255, 253, 250, 0.9);
    color: #9e4866;
    font-size: 14px;
    font-weight: 800;
    box-shadow: 0 4px 12px rgba(130, 82, 102, 0.2);
    animation: ld-invite-blink 1.6s ease-in-out infinite;
  }
  @keyframes ld-invite-blink {
    0%, 100% { opacity: 1; }
    50% { opacity: 0.55; }
  }

  /* ---------------- 2) 초대장 편지 ---------------- */
  .ld-invite-letter {
    position: relative;
    width: 420px;
    max-width: 100%;
    box-sizing: border-box;
    padding: 30px 30px 24px;
    border-radius: 28px;
    background: #fffdf8;
    border: 2.5px solid #ffd6e2;
    box-shadow: 0 20px 50px rgba(110, 60, 84, 0.35);
    text-align: center;
    transition: transform 0.45s ease, opacity 0.45s ease;
  }
  /* 안쪽 점선 테두리 */
  .ld-invite-letter::before {
    content: '';
    position: absolute;
    inset: 10px;
    border: 2px dashed #ffe1ea;
    border-radius: 20px;
    pointer-events: none;
  }
  .ld-invite-letter-badge {
    display: inline-block;
    padding: 4px 14px;
    margin-bottom: 12px;
    border-radius: 999px;
    background: #ffe6ef;
    color: #b04e70;
    font-size: 12px;
    font-weight: 800;
    letter-spacing: 0.08em;
  }
  .ld-invite-letter-greeting {
    margin: 0 0 12px;
    font-size: 16px;
    font-weight: 900;
    color: #883d58;
  }
  .ld-invite-line {
    margin: 0 0 8px;
    font-size: 16px;
    font-weight: 700;
    line-height: 1.6;
    color: #5a3848;
    word-break: keep-all;
    opacity: 0;
    transform: translateY(8px);
    transition: opacity 0.6s ease, transform 0.6s ease;
  }
  .ld-invite-line.show { opacity: 1; transform: translateY(0); }
  .ld-invite-sender {
    margin: 16px 0 0;
    text-align: right;
    font-size: 14px;
    font-weight: 800;
    color: #b04e70;
  }

  /* 공통 둥근 분홍 버튼 (계속하기 / 출발하기) */
  .ld-invite-btn {
    min-width: 180px;
    height: 46px;
    padding: 0 26px;
    border: none;
    border-radius: 999px;
    background: linear-gradient(135deg, #ff98b2, #ff7297);
    color: #ffffff;
    font-family: inherit;
    font-size: 16px;
    font-weight: 800;
    cursor: pointer;
    box-shadow: 0 6px 18px rgba(240, 100, 135, 0.35);
    opacity: 0;
    visibility: hidden;
    transform: translateY(8px);
    transition: opacity 0.35s ease, transform 0.35s ease, visibility 0.35s, box-shadow 0.15s ease;
  }
  .ld-invite-btn.show { opacity: 1; visibility: visible; transform: translateY(0); }
  .ld-invite-btn.show:hover { transform: translateY(-2px); box-shadow: 0 8px 24px rgba(240, 100, 135, 0.45); }
  .ld-invite-btn.show:active { transform: scale(0.98); }

  /* ---------------- 3) 주인공 대사창 ---------------- */
  /* 같은 장면 안에서 편지를 위로 작게 올리고, 아래에 대사창을 띄웁니다 */
  .ld-invite-dialogue,
  .ld-invite-depart { display: none; }
  .ld-invite-scene.dialogue { justify-content: flex-end; padding-bottom: 28px; }
  .ld-invite-scene.dialogue .ld-invite-continue { display: none; }
  .ld-invite-scene.dialogue .ld-invite-dialogue { display: block; }
  .ld-invite-scene.dialogue .ld-invite-depart { display: inline-block; }
  .ld-invite-scene.dialogue .ld-invite-letter.mini {
    position: absolute;
    top: 50%;
    left: 50%;
    width: 320px;
    padding: 20px 20px 16px;
    transform: translate(-50%, -78%) scale(0.85);
    opacity: 0.85;
  }
  .ld-invite-scene.dialogue .ld-invite-letter.mini .ld-invite-line { font-size: 13.5px; margin-bottom: 4px; }
  .ld-invite-dialogue {
    position: relative;
    width: min(94vw, 760px);
    min-height: 120px;
    box-sizing: border-box;
    padding: 18px 24px 16px;
    border-radius: 30px;
    background: linear-gradient(180deg, rgba(255, 253, 250, 0.98) 0%, rgba(255, 246, 244, 0.97) 100%);
    border: 3.5px solid #ffd6e2;
    box-shadow:
      0 20px 48px rgba(130, 82, 102, 0.28),
      inset 0 4px 10px rgba(255, 255, 255, 0.95),
      inset 0 -5px 12px rgba(240, 198, 212, 0.34);
    cursor: pointer;
    text-align: left;
  }
  .ld-invite-name {
    display: inline-block;
    padding: 4px 16px;
    margin-bottom: 10px;
    border-radius: 999px;
    background: linear-gradient(135deg, #ffeaf0 0%, #ffd9e5 100%);
    border: 1.8px solid #ffbfd2;
    color: #883d58;
    font-size: 15px;
    font-weight: 900;
  }
  .ld-invite-dialogue-text {
    margin: 0;
    min-height: 1.6em;
    font-size: 17px;
    font-weight: 700;
    line-height: 1.6;
    color: #4a343e;
    word-break: keep-all;
  }
  .ld-invite-dialogue-next {
    position: absolute;
    right: 22px;
    bottom: 12px;
    color: #ff7fa3;
    font-size: 14px;
    animation: ld-invite-bounce 1s ease-in-out infinite;
  }
  .ld-invite-dialogue-next.hidden { visibility: hidden; }
  @keyframes ld-invite-bounce {
    0%, 100% { transform: translateY(0); }
    50% { transform: translateY(4px); }
  }

  /* 작은 화면(휴대폰) */
  @media (max-width: 440px) {
    .ld-invite-envelope { width: 230px; height: 150px; }
    .ld-invite-letter { padding: 24px 18px 18px; border-radius: 22px; }
    .ld-invite-line { font-size: 14.5px; }
    .ld-invite-dialogue { padding: 14px 18px 14px; border-radius: 22px; }
    .ld-invite-dialogue-text { font-size: 15px; }
    .ld-invite-scene.dialogue .ld-invite-letter.mini { width: 260px; }
  }

  /* 움직임 줄이기 설정을 켠 사용자 배려 */
  @media (prefers-reduced-motion: reduce) {
    .ld-invite-envelope, .ld-invite-hint, .ld-invite-sparkle, .ld-invite-dialogue-next { animation: none; }
  }
`;
