// LITTLE DAY 오프닝 - 3D 방 장면 바로 위에 띄우는 초대장 편지 & 주인공 대사 UI
// 화면 전환 없이 3D 방이 뒤에서 은은하게 흐리게 보인 채로 편지가 펼쳐집니다.
// 기존 invitationScript.js의 문구를 그대로 재사용합니다.

import { INVITATION_LETTER, PLAYER_REACTION, INVITATION_UI_TEXT } from './invitationScript.js';

const STYLE_ID = 'little-day-room-letter-style';

const TIMING = {
  firstLineDelay: 380,
  lineGap: 850,
  typeSpeed: 45,
  fadeOut: 320
};

const CSS = `
  .ld-rletter-backdrop {
    position: fixed;
    inset: 0;
    z-index: 805;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 18px;
    padding: 20px 16px 28px;
    box-sizing: border-box;
    background: rgba(42, 30, 44, 0.34);
    backdrop-filter: blur(5px);
    -webkit-backdrop-filter: blur(5px);
    font-family: "Pretendard", "Segoe UI", -apple-system, BlinkMacSystemFont, sans-serif;
    color: #5a3848;
    user-select: none;
    opacity: 0;
    transition: opacity 0.45s ease;
  }
  .ld-rletter-backdrop.visible { opacity: 1; }
  .ld-rletter-backdrop.closing { opacity: 0; pointer-events: none; }

  /* 편지 카드 (3D 봉투 위에서 부드럽게 펼쳐지는 느낌) */
  .ld-rletter-card {
    position: relative;
    width: 420px;
    max-width: 100%;
    box-sizing: border-box;
    padding: 30px 30px 24px;
    border-radius: 28px;
    background: rgba(255, 253, 248, 0.96);
    border: 2.5px solid #ffd6e2;
    box-shadow: 0 20px 50px rgba(90, 52, 74, 0.34);
    text-align: center;
    cursor: pointer;
    transform: translateY(18px) scale(0.88);
    transition: transform 0.55s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.45s ease, width 0.45s ease, padding 0.45s ease;
  }
  .ld-rletter-backdrop.visible .ld-rletter-card {
    transform: translateY(0) scale(1);
  }
  .ld-rletter-card::before {
    content: '';
    position: absolute;
    inset: 10px;
    border: 2px dashed #ffe1ea;
    border-radius: 20px;
    pointer-events: none;
  }

  .ld-rletter-badge {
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
  .ld-rletter-greeting {
    margin: 0 0 12px;
    font-size: 16px;
    font-weight: 900;
    color: #883d58;
  }
  .ld-rletter-line {
    margin: 0 0 8px;
    font-size: 16px;
    font-weight: 700;
    line-height: 1.6;
    color: #5a3848;
    word-break: keep-all;
    opacity: 0;
    transform: translateY(8px);
    transition: opacity 0.55s ease, transform 0.55s ease;
  }
  .ld-rletter-line.show { opacity: 1; transform: translateY(0); }
  .ld-rletter-sender {
    margin: 16px 0 0;
    text-align: right;
    font-size: 14px;
    font-weight: 800;
    color: #b04e70;
  }

  /* 분홍 둥근 버튼 (계속하기 / 모험하러 가볼까요?) */
  .ld-rletter-btn {
    min-width: 190px;
    height: 46px;
    padding: 0 28px;
    border: none;
    border-radius: 999px;
    background: linear-gradient(135deg, #ff98b2, #ff7297);
    color: #ffffff;
    font-family: inherit;
    font-size: 16px;
    font-weight: 800;
    cursor: pointer;
    box-shadow: 0 6px 18px rgba(240, 100, 135, 0.38);
    opacity: 0;
    visibility: hidden;
    transform: translateY(8px);
    transition: opacity 0.35s ease, transform 0.35s ease, visibility 0.35s, box-shadow 0.15s ease;
  }
  .ld-rletter-btn.show { opacity: 1; visibility: visible; transform: translateY(0); }
  .ld-rletter-btn.show:hover { transform: translateY(-2px); box-shadow: 0 8px 24px rgba(240, 100, 135, 0.48); }
  .ld-rletter-btn.show:active { transform: scale(0.98); }

  /* 주인공 반응 대사 단계: 편지를 위로 작게 올리고 하단에 대사창 표시 */
  .ld-rletter-dialogue,
  .ld-rletter-adventure { display: none; }

  .ld-rletter-backdrop.dialogue-mode { justify-content: flex-end; }
  .ld-rletter-backdrop.dialogue-mode .ld-rletter-continue { display: none; }
  .ld-rletter-backdrop.dialogue-mode .ld-rletter-dialogue { display: block; }
  .ld-rletter-backdrop.dialogue-mode .ld-rletter-adventure { display: inline-block; }

  .ld-rletter-backdrop.dialogue-mode .ld-rletter-card {
    position: absolute;
    top: 46%;
    left: 50%;
    width: 320px;
    padding: 20px 20px 16px;
    transform: translate(-50%, -76%) scale(0.85);
    opacity: 0.9;
    cursor: default;
  }
  .ld-rletter-backdrop.dialogue-mode .ld-rletter-line {
    font-size: 13.5px;
    margin-bottom: 4px;
  }

  .ld-rletter-dialogue {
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
  .ld-rletter-name {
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
  .ld-rletter-dialogue-text {
    margin: 0;
    min-height: 1.6em;
    font-size: 17px;
    font-weight: 700;
    line-height: 1.6;
    color: #4a343e;
    word-break: keep-all;
  }
  .ld-rletter-next-icon {
    position: absolute;
    right: 22px;
    bottom: 12px;
    color: #ff7fa3;
    font-size: 14px;
    animation: ld-rletter-bounce 1s ease-in-out infinite;
  }
  .ld-rletter-next-icon.hidden { visibility: hidden; }
  @keyframes ld-rletter-bounce {
    0%, 100% { transform: translateY(0); }
    50% { transform: translateY(4px); }
  }

  @media (max-width: 440px) {
    .ld-rletter-card { padding: 24px 18px 18px; border-radius: 22px; }
    .ld-rletter-line { font-size: 14.5px; }
    .ld-rletter-dialogue { padding: 14px 18px 14px; border-radius: 22px; }
    .ld-rletter-dialogue-text { font-size: 15px; }
    .ld-rletter-backdrop.dialogue-mode .ld-rletter-card { width: 260px; }
  }

  @media (prefers-reduced-motion: reduce) {
    .ld-rletter-next-icon { animation: none; }
  }
`;

function escapeHtml(text) {
  return String(text)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/**
 * 3D 방 장면 위에서 초대장 편지와 주인공 반응 대사를 진행합니다.
 * 반환 객체:
 *  - promise: 사용자가 "모험하러 가볼까요?"를 눌러 끝날 때 resolve({ skipped: false })
 *  - cancel(): 바깥에서 건너뛰기 버튼을 눌렀을 때 즉시 화면과 타이머를 정리
 */
export function openRoomLetterOverlay() {
  let cancelFn = () => {};

  const promise = new Promise((resolve) => {
    const prevStyle = document.getElementById(STYLE_ID);
    if (prevStyle) prevStyle.remove();
    const style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent = CSS;
    document.head.appendChild(style);

    const linesHtml = INVITATION_LETTER.lines
      .map((line) => `<p class="ld-rletter-line">${escapeHtml(line)}</p>`)
      .join('');

    const backdrop = document.createElement('div');
    backdrop.className = 'ld-rletter-backdrop';
    backdrop.setAttribute('role', 'dialog');
    backdrop.setAttribute('aria-modal', 'true');
    backdrop.setAttribute('aria-label', '신비한 초대장');
    backdrop.innerHTML = `
      <article class="ld-rletter-card">
        <div class="ld-rletter-badge">${escapeHtml(INVITATION_LETTER.badge)}</div>
        <p class="ld-rletter-line ld-rletter-greeting">${escapeHtml(INVITATION_LETTER.greeting)}</p>
        ${linesHtml}
        <p class="ld-rletter-line ld-rletter-sender">${escapeHtml(INVITATION_LETTER.sender)}</p>
      </article>
      <button type="button" class="ld-rletter-btn ld-rletter-continue">${escapeHtml(INVITATION_UI_TEXT.letterNext)}</button>

      <div class="ld-rletter-dialogue" role="button" tabindex="0" aria-label="다음 대사">
        <span class="ld-rletter-name">${escapeHtml(PLAYER_REACTION.speaker)}</span>
        <p class="ld-rletter-dialogue-text"></p>
        <span class="ld-rletter-next-icon">${escapeHtml(INVITATION_UI_TEXT.dialogueNext)}</span>
      </div>
      <button type="button" class="ld-rletter-btn ld-rletter-adventure">${escapeHtml(INVITATION_UI_TEXT.adventureStart)}</button>
    `;
    document.body.appendChild(backdrop);

    const card = backdrop.querySelector('.ld-rletter-card');
    const lines = Array.from(card.querySelectorAll('.ld-rletter-line'));
    const continueBtn = backdrop.querySelector('.ld-rletter-continue');
    const dialogueBox = backdrop.querySelector('.ld-rletter-dialogue');
    const dialogueText = backdrop.querySelector('.ld-rletter-dialogue-text');
    const nextIcon = backdrop.querySelector('.ld-rletter-next-icon');
    const adventureBtn = backdrop.querySelector('.ld-rletter-adventure');

    let step = 'letter'; // 'letter' -> 'dialogue' -> 'ready'
    let letterDone = false;
    let closed = false;
    let lineIndex = 0;
    let typingTimer = null;
    let isTyping = false;

    const timers = [];
    function later(fn, ms) {
      const id = setTimeout(fn, ms);
      timers.push(id);
      return id;
    }

    function clearAllTimers() {
      timers.forEach((id) => clearTimeout(id));
      clearInterval(typingTimer);
      window.removeEventListener('keydown', onKeyDown, true);
    }

    // 1) 편지가 부드럽게 펼쳐지며 한 줄씩 표시
    requestAnimationFrame(() => {
      backdrop.classList.add('visible');
      lines.forEach((el, idx) => {
        later(() => el.classList.add('show'), TIMING.firstLineDelay + idx * TIMING.lineGap);
      });
      later(finishLetterLines, TIMING.firstLineDelay + lines.length * TIMING.lineGap);
    });

    function finishLetterLines() {
      if (letterDone || closed) return;
      letterDone = true;
      lines.forEach((el) => el.classList.add('show'));
      continueBtn.classList.add('show');
      continueBtn.focus({ preventScroll: true });
    }

    // 2) 주인공 반응 대사 2줄
    function startDialogue() {
      if (step !== 'letter' || closed) return;
      step = 'dialogue';
      backdrop.classList.add('dialogue-mode');
      lineIndex = 0;
      typeLine(PLAYER_REACTION.lines[lineIndex]);
      dialogueBox.focus({ preventScroll: true });
    }

    function typeLine(text) {
      clearInterval(typingTimer);
      isTyping = true;
      nextIcon.classList.add('hidden');
      dialogueText.textContent = '';
      const chars = Array.from(text);
      let count = 0;
      typingTimer = setInterval(() => {
        count += 1;
        dialogueText.textContent = chars.slice(0, count).join('');
        if (count >= chars.length) finishTyping(text);
      }, TIMING.typeSpeed);
    }

    function finishTyping(text) {
      clearInterval(typingTimer);
      isTyping = false;
      dialogueText.textContent = text;
      const isLast = lineIndex >= PLAYER_REACTION.lines.length - 1;
      if (isLast) {
        step = 'ready';
        adventureBtn.classList.add('show');
        adventureBtn.focus({ preventScroll: true });
      } else {
        nextIcon.classList.remove('hidden');
      }
    }

    function advanceDialogue() {
      if (step !== 'dialogue' || closed) return;
      const currentText = PLAYER_REACTION.lines[lineIndex];
      if (isTyping) {
        finishTyping(currentText);
        return;
      }
      lineIndex += 1;
      typeLine(PLAYER_REACTION.lines[lineIndex]);
    }

    // 3) "모험하러 가볼까요?" 클릭 시 정리 후 종료
    function complete() {
      if (closed) return;
      closed = true;
      clearAllTimers();
      backdrop.classList.add('closing');
      setTimeout(() => {
        backdrop.remove();
        style.remove();
        resolve({ skipped: false });
      }, TIMING.fadeOut);
    }

    // 바깥 건너뛰기 버튼용 즉시 정리
    cancelFn = () => {
      if (closed) return;
      closed = true;
      clearAllTimers();
      backdrop.remove();
      style.remove();
      resolve({ skipped: true });
    };

    card.addEventListener('click', () => {
      if (step === 'letter') finishLetterLines();
    });
    continueBtn.addEventListener('click', startDialogue);
    dialogueBox.addEventListener('click', advanceDialogue);
    adventureBtn.addEventListener('click', complete);

    function onKeyDown(e) {
      if (e.code !== 'Enter' && e.code !== 'Space' && e.code !== 'NumpadEnter') return;
      e.stopPropagation();
      if (document.activeElement && document.activeElement.tagName === 'BUTTON' && backdrop.contains(document.activeElement)) {
        return;
      }
      e.preventDefault();
      if (step === 'letter') {
        if (letterDone) startDialogue();
        else finishLetterLines();
      } else if (step === 'dialogue') {
        advanceDialogue();
      }
    }
    window.addEventListener('keydown', onKeyDown, true);
  });

  return {
    promise,
    cancel: () => cancelFn()
  };
}
