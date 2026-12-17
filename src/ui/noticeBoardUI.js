// 광장 의뢰 게시판 창 (코르크판 + 메모지 카드)
// 퀘스트 데이터는 questSystem.getNoticeBoardData() 결과를 그대로 받아 그리기만 합니다.

const STATUS_STICKER = {
  available: { icon: '✨', label: '새 의뢰' },
  in_progress: { icon: '⏳', label: '진행 중' },
  ready: { icon: '🎁', label: '전달 가능' },
  completed: { icon: '✅', label: '완료' }
};

// 3D 게시판 메모지와 같은 색
const PAPER_COLORS = ['#fffaf2', '#fff1b8', '#ffe2eb', '#e3f2ff'];
const MAX_COMPLETED = 3;

function escapeHtml(text) {
  return String(text ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function createNoticeBoardUI() {
  // HMR 등 중복 방지
  document.getElementById('little-day-notice-board-style')?.remove();
  document.querySelectorAll('.notice-board-backdrop').forEach((el) => el.remove());

  const style = document.createElement('style');
  style.id = 'little-day-notice-board-style';
  style.textContent = `
    .notice-board-backdrop {
      position: fixed;
      inset: 0;
      background: rgba(54, 36, 44, 0.36);
      backdrop-filter: blur(5px);
      -webkit-backdrop-filter: blur(5px);
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 16px;
      box-sizing: border-box;
      z-index: 375;
      opacity: 0;
      visibility: hidden;
      pointer-events: none;
      transition: opacity 0.22s ease, visibility 0.22s ease;
      font-family: "Pretendard", "Segoe UI", -apple-system, BlinkMacSystemFont, "Apple SD Gothic Neo", sans-serif;
      user-select: none;
    }
    .notice-board-backdrop.open {
      opacity: 1;
      visibility: visible;
      pointer-events: auto;
    }
    .notice-board-frame {
      position: relative;
      width: min(92vw, 620px);
      max-height: 84vh;
      display: flex;
      flex-direction: column;
      background: #c98f5f;
      border: 6px solid #9c6c4c;
      border-radius: 26px;
      box-shadow:
        0 22px 50px rgba(90, 55, 35, 0.38),
        inset 0 4px 10px rgba(255, 230, 200, 0.45),
        inset 0 -6px 12px rgba(110, 70, 40, 0.35);
      transform: scale(0.93) translateY(14px);
      transition: transform 0.26s cubic-bezier(0.22, 1, 0.36, 1);
      overflow: hidden;
    }
    .notice-board-backdrop.open .notice-board-frame {
      transform: scale(1) translateY(0);
    }
    .notice-board-roof {
      height: 18px;
      background: #e8604c;
      border-bottom: 4px solid #c8503c;
      flex-shrink: 0;
    }
    .notice-board-header {
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 12px 52px 4px;
      font-size: 30px;
      line-height: 1;
      flex-shrink: 0;
    }
    .notice-board-close {
      position: absolute;
      top: 26px;
      right: 14px;
      width: 36px;
      height: 36px;
      border-radius: 50%;
      border: 3px solid #fff6e6;
      background: #e8604c;
      color: #fff;
      font-size: 17px;
      font-weight: 800;
      cursor: pointer;
      box-shadow: 0 3px 0 #b84634;
    }
    .notice-board-close:active { transform: translateY(2px); box-shadow: 0 1px 0 #b84634; }
    .notice-board-cards {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(170px, 1fr));
      gap: 16px;
      padding: 14px 18px 18px;
      overflow-y: auto;
      background:
        radial-gradient(circle at 20% 30%, rgba(150, 95, 55, 0.25) 1.5px, transparent 2px),
        radial-gradient(circle at 70% 60%, rgba(150, 95, 55, 0.22) 1.5px, transparent 2px),
        #d9a574;
      background-size: 22px 22px, 28px 28px, auto;
      margin: 0 14px;
      border-radius: 16px;
      box-shadow: inset 0 3px 8px rgba(110, 70, 40, 0.35);
    }
    .notice-board-card {
      position: relative;
      padding: 20px 14px 14px;
      border-radius: 10px;
      color: #4f3540;
      box-shadow: 0 6px 12px rgba(90, 55, 35, 0.28);
      min-height: 120px;
      display: flex;
      flex-direction: column;
      gap: 5px;
    }
    .notice-board-card::before {
      content: '';
      position: absolute;
      top: 7px;
      left: 50%;
      width: 13px;
      height: 13px;
      margin-left: -6.5px;
      border-radius: 50%;
      background: #e8604c;
      box-shadow: inset -2px -2px 0 rgba(0, 0, 0, 0.18), 0 2px 2px rgba(0, 0, 0, 0.2);
    }
    .notice-board-card.is-completed { opacity: 0.6; }
    .notice-board-card-top {
      display: flex;
      align-items: center;
      justify-content: space-between;
    }
    .notice-board-card-icon { font-size: 30px; line-height: 1; }
    .notice-board-sticker {
      font-size: 20px;
      width: 32px;
      height: 32px;
      display: flex;
      align-items: center;
      justify-content: center;
      border-radius: 50%;
      background: rgba(255, 255, 255, 0.85);
      box-shadow: 0 2px 0 rgba(150, 100, 80, 0.25);
    }
    .notice-board-card-title { font-size: 15px; font-weight: 800; }
    .notice-board-card-giver { font-size: 12px; color: #8a6a74; }
    .notice-board-card-text { font-size: 13px; line-height: 1.4; font-weight: 600; }
    .notice-board-card-progress {
      margin-top: auto;
      align-self: flex-start;
      font-size: 11.5px;
      font-weight: 700;
      padding: 2px 9px;
      border-radius: 999px;
      background: rgba(255, 255, 255, 0.8);
      color: #a0566a;
    }
    .notice-board-empty {
      grid-column: 1 / -1;
      text-align: center;
      padding: 30px 10px;
      color: #5a3a2a;
      font-size: 15px;
      font-weight: 700;
    }
    .notice-board-empty span { display: block; font-size: 34px; margin-bottom: 8px; }
    .notice-board-footer {
      display: flex;
      justify-content: center;
      padding: 12px 0 14px;
      flex-shrink: 0;
    }
    .notice-board-journal-btn {
      border: 3px solid #fff6e6;
      background: #fff1b8;
      color: #6b4a2a;
      font-size: 22px;
      padding: 6px 22px;
      border-radius: 999px;
      cursor: pointer;
      box-shadow: 0 3px 0 #b27a4c;
    }
    .notice-board-journal-btn:active { transform: translateY(2px); box-shadow: 0 1px 0 #b27a4c; }
    /* 폰 가로처럼 낮은 화면: 위아래 여백을 줄여 쪽지가 더 많이 보이게 */
    @media (max-height: 480px) {
      .notice-board-frame { max-height: calc(100vh - 16px); max-height: calc(100dvh - 16px); }
      .notice-board-backdrop { padding: 8px 16px; }
      .notice-board-roof { height: 10px; }
      .notice-board-header { padding-top: 6px; font-size: 24px; }
      .notice-board-footer { padding: 6px 0 8px; }
    }
    @media (max-width: 480px) {
      .notice-board-cards { grid-template-columns: 1fr; padding: 12px; margin: 0 10px; }
      .notice-board-header { font-size: 26px; }
    }
  `;
  document.head.appendChild(style);

  const backdrop = document.createElement('div');
  backdrop.className = 'notice-board-backdrop';
  backdrop.innerHTML = `
    <div class="notice-board-frame" role="dialog" aria-modal="true" aria-label="의뢰 게시판">
      <div class="notice-board-roof"></div>
      <div class="notice-board-header" aria-hidden="true">📋</div>
      <button type="button" class="notice-board-close" aria-label="닫기">✕</button>
      <div class="notice-board-cards"></div>
      <div class="notice-board-footer">
        <button type="button" class="notice-board-journal-btn" aria-label="퀘스트 저널 열기" title="퀘스트 저널">📖</button>
      </div>
    </div>
  `;
  document.body.appendChild(backdrop);

  const cardsEl = backdrop.querySelector('.notice-board-cards');
  const closeBtn = backdrop.querySelector('.notice-board-close');
  const journalBtn = backdrop.querySelector('.notice-board-journal-btn');
  let isOpenFlag = false;
  let openJournalHandler = null;

  function renderCard(card, index) {
    const sticker = STATUS_STICKER[card.status] || STATUS_STICKER.in_progress;
    const color = PAPER_COLORS[index % PAPER_COLORS.length];
    const tilt = ((index % 3) - 1) * 1.6;
    return `
      <div class="notice-board-card ${card.status === 'completed' ? 'is-completed' : ''}"
           style="background:${color}; transform: rotate(${tilt}deg);">
        <div class="notice-board-card-top">
          <span class="notice-board-card-icon">${escapeHtml(card.icon || '📜')}</span>
          <span class="notice-board-sticker" title="${sticker.label}" aria-label="${sticker.label}">${sticker.icon}</span>
        </div>
        <div class="notice-board-card-title">${escapeHtml(card.title)}</div>
        ${card.giverNpcName ? `<div class="notice-board-card-giver">${escapeHtml(card.giverNpcName)}</div>` : ''}
        <div class="notice-board-card-text">${escapeHtml(card.text)}</div>
        ${card.progressText ? `<div class="notice-board-card-progress">${escapeHtml(card.progressText)}</div>` : ''}
      </div>
    `;
  }

  function render(data = {}) {
    const available = Array.isArray(data.available) ? data.available : [];
    const active = Array.isArray(data.active) ? data.active : [];
    const completed = (Array.isArray(data.completed) ? data.completed : []).slice(0, MAX_COMPLETED);
    const cards = [...available, ...active, ...completed];
    if (available.length === 0 && active.length === 0) {
      cardsEl.innerHTML =
        `<div class="notice-board-empty"><span>🌿</span>지금은 새 의뢰가 없어요</div>` +
        completed.map((c, i) => renderCard(c, i)).join('');
      return;
    }
    cardsEl.innerHTML = cards.map((c, i) => renderCard(c, i)).join('');
  }

  function open(data) {
    render(data);
    isOpenFlag = true;
    backdrop.classList.add('open');
  }

  function close() {
    if (!isOpenFlag) return;
    isOpenFlag = false;
    backdrop.classList.remove('open');
  }

  // 게임 화면으로 클릭이 새어 나가 캐릭터가 움직이지 않도록
  backdrop.addEventListener('pointerdown', (e) => e.stopPropagation());
  backdrop.addEventListener('click', (e) => {
    if (e.target === backdrop) close();
  });
  closeBtn.addEventListener('click', () => close());
  journalBtn.addEventListener('click', () => {
    close();
    if (typeof openJournalHandler === 'function') openJournalHandler();
  });

  window.addEventListener(
    'keydown',
    (e) => {
      if (isOpenFlag && e.code === 'Escape') {
        e.preventDefault();
        e.stopImmediatePropagation();
        close();
      }
    },
    true
  );

  return {
    open,
    close,
    isOpen() {
      return isOpenFlag;
    },
    onOpenJournal(fn) {
      openJournalHandler = typeof fn === 'function' ? fn : null;
    }
  };
}
