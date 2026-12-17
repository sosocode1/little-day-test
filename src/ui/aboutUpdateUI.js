// 제작자 정보 & 업데이트 확인 UI
// - 좌측 상단 'ℹ️ 정보' 버튼 → 작은 정보 창 (게임 이름, 만든 사람, 현재 버전, 업데이트 확인 버튼)
// - 게임 시작 때 자동으로 한 번 업데이트를 확인하고, 새 버전이 있을 때만 화면 위쪽에 안내를 띄운다
// - 서버 연결에 실패해도 게임은 그대로 진행된다 (자동 확인 실패 시에는 아무것도 띄우지 않음)

import { checkForUpdate, CURRENT_VERSION } from '../systems/updateCheck.js';

const GAME_INFO = {
  name: 'LITTLE DAY',
  tagline: '귀여운 마을을 탐험하는 힐링 라이프 게임',
  maker: 'BAE'
};

export function createAboutUpdateUI() {
  document.querySelectorAll('.about-open-pill, .about-panel, .update-banner').forEach((el) => el.remove());

  const style = document.createElement('style');
  style.id = 'little-day-about-style';
  style.textContent = `
    /* 좌측 상단 '조작 안내' 버튼 아래 '정보' 버튼 */
    .about-open-pill {
      position: fixed;
      top: 122px;
      left: 24px;
      height: 38px;
      padding: 0 16px;
      background: rgba(255, 253, 250, 0.94);
      backdrop-filter: blur(10px);
      border-radius: 999px;
      border: 2px solid #ffd6e2;
      box-shadow: 0 6px 18px rgba(180, 130, 150, 0.22);
      color: #8c435c;
      font-family: "Segoe UI", sans-serif;
      font-size: 13.5px;
      font-weight: 800;
      cursor: pointer;
      display: flex;
      align-items: center;
      gap: 6px;
      z-index: 120;
      transition: transform 0.15s ease, box-shadow 0.15s ease, background 0.15s ease, opacity 0.15s ease;
      user-select: none;
    }
    .about-open-pill * { pointer-events: none; }
    .about-open-pill:hover {
      transform: translateY(-2px);
      box-shadow: 0 8px 22px rgba(180, 130, 150, 0.32);
      background: #ffffff;
    }
    .about-open-pill:active { transform: scale(0.97); }
    .about-open-pill .about-new-dot {
      display: none;
      width: 8px; height: 8px; border-radius: 50%;
      background: #f0648a;
      box-shadow: 0 0 0 2px #fff;
    }
    .about-open-pill.has-update .about-new-dot { display: inline-block; }
    @media (max-width: 560px) {
      .about-open-pill { top: 112px; left: 12px; }
    }
    /* 시간 설정 창이 열리면 '조작 안내'처럼 잠시 숨김 (겹침 방지) */
    :has(.time-widget-container.open) .about-open-pill,
    body.time-panel-open .about-open-pill {
      opacity: 0 !important;
      pointer-events: none !important;
    }

    /* 정보 창 */
    .about-panel {
      position: fixed;
      top: 170px;
      left: 24px;
      width: 260px;
      max-width: calc(100vw - 28px);
      box-sizing: border-box;
      padding: 18px 18px 16px;
      background: rgba(255, 253, 250, 0.98);
      border: 2.5px solid #ffd6e2;
      border-radius: 22px;
      box-shadow: 0 14px 36px rgba(160, 100, 130, 0.3);
      font-family: "Segoe UI", sans-serif;
      color: #5a3848;
      z-index: 125;
      opacity: 0;
      transform: translateY(-6px) scale(0.97);
      pointer-events: none;
      transition: opacity 0.18s ease, transform 0.18s ease;
    }
    .about-panel.open {
      opacity: 1;
      transform: translateY(0) scale(1);
      pointer-events: auto;
    }
    @media (max-width: 560px) {
      .about-panel { top: 158px; left: 12px; }
    }
    .about-close {
      position: absolute; top: 10px; right: 10px;
      width: 28px; height: 28px; border-radius: 50%;
      border: none; background: #fff0f5; color: #b04e70;
      font-size: 14px; font-weight: 900; cursor: pointer;
    }
    .about-title { margin: 0; font-size: 18px; font-weight: 900; letter-spacing: 0.08em; }
    .about-tagline { margin: 4px 0 12px; font-size: 12px; color: #8a6878; word-break: keep-all; }
    .about-rows {
      background: #fff8fb; border: 1.5px solid #ffe1ec; border-radius: 14px;
      padding: 10px 12px; display: flex; flex-direction: column; gap: 7px;
      font-size: 13px;
    }
    .about-row { display: flex; justify-content: space-between; gap: 10px; }
    .about-row span:first-child { color: #a07888; font-weight: 700; }
    .about-row span:last-child { font-weight: 800; }
    .about-check-btn, .about-reload-btn {
      width: 100%; margin-top: 12px; height: 38px; border-radius: 999px;
      font-family: inherit; font-size: 13.5px; font-weight: 800; cursor: pointer;
      transition: transform 0.12s ease, filter 0.12s ease;
    }
    .about-check-btn { border: 2px solid #ffd6e2; background: #fff; color: #8c435c; }
    .about-check-btn:disabled { opacity: 0.6; cursor: default; }
    .about-reload-btn {
      display: none; border: none; color: #fff;
      background: linear-gradient(135deg, #f58aa8, #e9658c);
      box-shadow: 0 6px 14px rgba(233, 101, 140, 0.3);
    }
    .about-reload-btn.show { display: block; }
    .about-check-btn:active, .about-reload-btn:active { transform: scale(0.97); }
    .about-status {
      margin: 10px 2px 0; min-height: 16px; font-size: 12px; line-height: 1.45;
      color: #8a6878; text-align: center; word-break: keep-all;
    }
    .about-status.is-new { color: #c4436c; font-weight: 800; }

    /* 새 버전 안내 (화면 위쪽 가운데) */
    .update-banner {
      position: fixed;
      top: 64px;
      left: 50%;
      transform: translate(-50%, -12px);
      max-width: calc(100vw - 28px);
      box-sizing: border-box;
      display: flex; align-items: center; gap: 10px; flex-wrap: wrap; justify-content: center;
      padding: 10px 12px 10px 16px;
      background: rgba(255, 253, 250, 0.98);
      border: 2.5px solid #ffb8cc;
      border-radius: 18px;
      box-shadow: 0 10px 26px rgba(160, 100, 130, 0.28);
      font-family: "Segoe UI", sans-serif;
      font-size: 13px; font-weight: 800; color: #5a3848;
      z-index: 130;
      opacity: 0; pointer-events: none;
      transition: opacity 0.2s ease, transform 0.2s ease;
    }
    .update-banner.show { opacity: 1; pointer-events: auto; transform: translate(-50%, 0); }
    .update-banner button {
      height: 32px; padding: 0 12px; border-radius: 999px; cursor: pointer;
      font-family: inherit; font-size: 12.5px; font-weight: 800;
    }
    .update-banner .ub-reload { border: none; color: #fff; background: linear-gradient(135deg, #f58aa8, #e9658c); }
    .update-banner .ub-later { border: 2px solid #ffd6e2; background: #fff; color: #8c435c; }

    /* 터치 화면: 다른 HUD 버튼처럼 글자 없는 둥근 아이콘 버튼, '조작 안내' 오른쪽 */
    body.touch-ui .about-open-pill {
      top: 68px; left: 66px;
      width: 44px; height: 44px; padding: 0; gap: 0;
      justify-content: center; border-radius: 50%;
      font-size: 20px; box-sizing: border-box;
    }
    body.touch-ui .about-open-pill .about-label { display: none; }
    body.touch-ui .about-open-pill .about-new-dot { position: absolute; top: 2px; right: 2px; }
    /* 가로 폰은 세로 공간이 좁아서, 창을 '정보' 버튼 오른쪽에 붙이고 넘치면 스크롤 */
    body.touch-ui .about-panel {
      top: 16px; left: 118px;
      max-width: calc(100vw - 132px);
      max-height: calc(100vh - 32px);
      max-height: calc(100dvh - 32px);
      overflow-y: auto;
      padding: 14px 16px 12px;
    }
    body.touch-ui .about-tagline { margin-bottom: 8px; }
    body.touch-ui .about-check-btn, body.touch-ui .about-reload-btn { margin-top: 8px; }
  `;
  document.head.appendChild(style);

  // 1. 정보 버튼
  const openBtn = document.createElement('button');
  openBtn.type = 'button';
  openBtn.className = 'about-open-pill';
  openBtn.setAttribute('aria-label', '제작자 정보 · 업데이트 확인');
  openBtn.title = '제작자 정보 · 업데이트 확인';
  openBtn.innerHTML = `<span>ℹ️</span><span class="about-label">정보</span><span class="about-new-dot"></span>`;
  document.body.appendChild(openBtn);

  // 2. 정보 창
  const panel = document.createElement('div');
  panel.className = 'about-panel';
  panel.setAttribute('role', 'dialog');
  panel.setAttribute('aria-label', '제작자 정보');
  panel.innerHTML = `
    <button type="button" class="about-close" aria-label="닫기">✕</button>
    <h2 class="about-title">${GAME_INFO.name}</h2>
    <p class="about-tagline">${GAME_INFO.tagline}</p>
    <div class="about-rows">
      <div class="about-row"><span>만든 사람</span><span>${GAME_INFO.maker}</span></div>
      <div class="about-row"><span>현재 버전</span><span>v${CURRENT_VERSION}</span></div>
      <div class="about-row"><span>최신 버전</span><span class="about-latest">-</span></div>
    </div>
    <button type="button" class="about-check-btn">🔄 업데이트 확인</button>
    <button type="button" class="about-reload-btn">✨ 새 버전으로 새로고침</button>
    <p class="about-status"></p>
  `;
  document.body.appendChild(panel);

  // 3. 새 버전 안내 배너
  const banner = document.createElement('div');
  banner.className = 'update-banner';
  banner.setAttribute('role', 'status');
  banner.innerHTML = `
    <span class="ub-text"></span>
    <button type="button" class="ub-reload">새로고침</button>
    <button type="button" class="ub-later">나중에</button>
  `;
  document.body.appendChild(banner);

  const latestEl = panel.querySelector('.about-latest');
  const checkBtn = panel.querySelector('.about-check-btn');
  const reloadBtn = panel.querySelector('.about-reload-btn');
  const statusEl = panel.querySelector('.about-status');
  const bannerText = banner.querySelector('.ub-text');

  // 버튼/창을 누를 때 게임 화면(카메라 드래그, 조이스틱)으로 터치가 넘어가지 않게 막음
  [openBtn, panel, banner].forEach((el) => el.addEventListener('pointerdown', (e) => e.stopPropagation()));

  let isOpen = false;
  let checking = false;

  function open() {
    isOpen = true;
    panel.classList.add('open');
  }
  function close() {
    isOpen = false;
    panel.classList.remove('open');
  }

  function showResult(result, { fromAuto = false } = {}) {
    if (result.status === 'new') {
      latestEl.textContent = `v${result.latest}`;
      statusEl.textContent = `새 버전 v${result.latest}이 나왔어요!${result.notes ? ` ${result.notes}` : ''}`;
      statusEl.classList.add('is-new');
      reloadBtn.classList.add('show');
      openBtn.classList.add('has-update');
      if (fromAuto) {
        bannerText.textContent = `🎁 새 버전 v${result.latest}이 나왔어요!`;
        banner.classList.add('show');
      }
    } else if (result.status === 'latest') {
      latestEl.textContent = `v${result.latest}`;
      statusEl.textContent = '지금 최신 버전으로 플레이하고 있어요 🌷';
      statusEl.classList.remove('is-new');
      reloadBtn.classList.remove('show');
      openBtn.classList.remove('has-update');
    } else if (!fromAuto) {
      // 자동 확인 실패는 조용히 넘어가고, 직접 눌렀을 때만 알려 준다
      latestEl.textContent = '-';
      statusEl.textContent = '업데이트 서버에 연결하지 못했어요. 잠시 뒤 다시 눌러 주세요.';
      statusEl.classList.remove('is-new');
    }
  }

  async function runCheck({ fromAuto = false } = {}) {
    if (checking) return null;
    checking = true;
    checkBtn.disabled = true;
    if (!fromAuto) {
      checkBtn.textContent = '🔄 확인하는 중...';
      statusEl.textContent = '';
      statusEl.classList.remove('is-new');
    }
    const result = await checkForUpdate();
    checking = false;
    checkBtn.disabled = false;
    checkBtn.textContent = '🔄 업데이트 확인';
    showResult(result, { fromAuto });
    return result;
  }

  // 새로고침: index.html 은 항상 인터넷에서 새로 받으므로(sw.js) 새로고침만 하면 새 버전이 열린다
  const reloadPage = () => window.location.reload();

  openBtn.addEventListener('click', () => {
    openBtn.blur();
    if (isOpen) close();
    else open();
  });
  panel.querySelector('.about-close').addEventListener('click', close);
  checkBtn.addEventListener('click', () => runCheck());
  reloadBtn.addEventListener('click', reloadPage);
  banner.querySelector('.ub-reload').addEventListener('click', reloadPage);
  banner.querySelector('.ub-later').addEventListener('click', () => banner.classList.remove('show'));

  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && isOpen) close();
  });

  return {
    open,
    close,
    isOpen: () => isOpen,
    // 게임 시작 때 한 번 호출: 새 버전이 있을 때만 배너가 뜬다
    autoCheck: () => runCheck({ fromAuto: true }),
    checkNow: () => runCheck()
  };
}
