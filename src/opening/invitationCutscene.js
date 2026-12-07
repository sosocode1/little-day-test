// LITTLE DAY 오프닝 1단계 - 신비한 초대장 컷신
//
// 진행 순서
//   1) 편지 봉투 등장 → 클릭하면 열림
//   2) 초대장 글씨가 한 줄씩 나타남
//   3) 대사창에 주인공(나)의 반응 대사
//   4) "출발하기" 버튼 → 컷신이 닫히고 마을로 입장
// 화면 오른쪽 위 "건너뛰기" 버튼은 언제든 누를 수 있습니다.
// 한 번 끝까지 보거나 건너뛰면 localStorage에 기록해서 다음부터는 보이지 않습니다.
//
// 사용법 (main.js):
//   await playInvitationCutscene();   // 컷신이 끝날 때까지 기다린 뒤 다음 코드 실행

import { INVITATION_SEEN_KEY, INVITATION_LETTER, PLAYER_REACTION, INVITATION_UI_TEXT } from './invitationScript.js';
import { INVITATION_STYLE_ID, INVITATION_CSS } from './invitationStyles.js';

// 시간 설정 (밀리초, 1000 = 1초)
const TIMING = {
  envelopeOpen: 1100, // 봉투가 열리고 편지 화면으로 넘어가기까지
  lineGap: 900, // 초대장 한 줄과 다음 줄 사이
  typeSpeed: 45, // 대사 한 글자가 찍히는 간격
  fadeOut: 420 // 마지막에 화면이 사라지는 시간
};

// 이미 컷신을 본 적이 있는지 확인
export function hasSeenInvitation() {
  try {
    return localStorage.getItem(INVITATION_SEEN_KEY) === '1';
  } catch (e) {
    return false; // localStorage를 쓸 수 없는 환경이면 "안 봤음"으로 처리
  }
}

export function markInvitationSeen() {
  try {
    localStorage.setItem(INVITATION_SEEN_KEY, '1');
  } catch (e) {
    // localStorage를 쓸 수 없는 환경이면 기록만 건너뜀
  }
}

// HTML 특수문자(<, > 등)를 안전한 글자로 바꿔 줌
function escapeHtml(text) {
  return String(text)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function playInvitationCutscene() {
  // 이미 봤다면 아무것도 보여 주지 않고 바로 끝냄
  if (hasSeenInvitation()) return Promise.resolve();

  return new Promise((resolve) => {
    // ---------- 1. CSS 넣기 ----------
    const prevStyle = document.getElementById(INVITATION_STYLE_ID);
    if (prevStyle) prevStyle.remove();
    const style = document.createElement('style');
    style.id = INVITATION_STYLE_ID;
    style.textContent = INVITATION_CSS;
    document.head.appendChild(style);

    // ---------- 2. 화면(HTML) 만들기 ----------
    const letterLinesHtml = INVITATION_LETTER.lines
      .map((line) => `<p class="ld-invite-line">${escapeHtml(line)}</p>`)
      .join('');

    const overlay = document.createElement('div');
    overlay.className = 'ld-invite-overlay';
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');
    overlay.setAttribute('aria-label', '신비한 초대장');
    overlay.innerHTML = `
      <span class="ld-invite-sparkle" style="top:14%;left:18%;">✦</span>
      <span class="ld-invite-sparkle" style="top:24%;right:20%;animation-delay:0.8s;">✧</span>
      <span class="ld-invite-sparkle" style="bottom:22%;left:24%;animation-delay:1.4s;">✧</span>
      <span class="ld-invite-sparkle" style="bottom:30%;right:16%;animation-delay:0.4s;">✦</span>

      <button type="button" class="ld-invite-skip">${escapeHtml(INVITATION_UI_TEXT.skip)}</button>

      <section class="ld-invite-scene ld-invite-scene-envelope">
        <button type="button" class="ld-invite-envelope" aria-label="초대장 봉투 열기">
          <span class="ld-invite-env-back"></span>
          <span class="ld-invite-env-paper"></span>
          <span class="ld-invite-env-front"></span>
          <span class="ld-invite-env-flap"></span>
          <span class="ld-invite-env-seal">♥</span>
        </button>
        <div class="ld-invite-hint">${escapeHtml(INVITATION_UI_TEXT.envelopeHint)}</div>
      </section>

      <section class="ld-invite-scene ld-invite-scene-letter">
        <article class="ld-invite-letter">
          <div class="ld-invite-letter-badge">${escapeHtml(INVITATION_LETTER.badge)}</div>
          <p class="ld-invite-line ld-invite-letter-greeting">${escapeHtml(INVITATION_LETTER.greeting)}</p>
          ${letterLinesHtml}
          <p class="ld-invite-line ld-invite-sender">${escapeHtml(INVITATION_LETTER.sender)}</p>
        </article>
        <button type="button" class="ld-invite-btn ld-invite-continue">${escapeHtml(INVITATION_UI_TEXT.letterNext)}</button>

        <div class="ld-invite-dialogue" role="button" tabindex="0" aria-label="다음 대사">
          <span class="ld-invite-name">${escapeHtml(PLAYER_REACTION.speaker)}</span>
          <p class="ld-invite-dialogue-text"></p>
          <span class="ld-invite-dialogue-next">${escapeHtml(INVITATION_UI_TEXT.dialogueNext)}</span>
        </div>
        <button type="button" class="ld-invite-btn ld-invite-depart">${escapeHtml(INVITATION_UI_TEXT.depart)}</button>
      </section>
    `;
    document.body.appendChild(overlay);

    // 자주 쓰는 요소 찾아 두기
    const skipBtn = overlay.querySelector('.ld-invite-skip');
    const envelopeScene = overlay.querySelector('.ld-invite-scene-envelope');
    const envelopeBtn = overlay.querySelector('.ld-invite-envelope');
    const letterScene = overlay.querySelector('.ld-invite-scene-letter');
    const letter = overlay.querySelector('.ld-invite-letter');
    const letterLines = Array.from(letter.querySelectorAll('.ld-invite-line'));
    const continueBtn = overlay.querySelector('.ld-invite-continue');
    const dialogueBox = overlay.querySelector('.ld-invite-dialogue');
    const dialogueText = overlay.querySelector('.ld-invite-dialogue-text');
    const dialogueNext = overlay.querySelector('.ld-invite-dialogue-next');
    const departBtn = overlay.querySelector('.ld-invite-depart');

    // 지금 어느 단계인지: 'envelope' → 'letter' → 'dialogue' → 'done'
    let step = 'envelope';
    let finished = false;

    // 예약해 둔 타이머들 (건너뛰기 시 한꺼번에 취소하기 위해 모아 둠)
    const timers = [];
    function later(fn, ms) {
      const id = setTimeout(fn, ms);
      timers.push(id);
      return id;
    }

    // ---------- 3. 각 단계 ----------

    // 1단계: 봉투 등장
    requestAnimationFrame(() => {
      overlay.classList.add('visible');
      envelopeScene.classList.add('active');
      envelopeBtn.focus({ preventScroll: true });
    });

    function openEnvelope() {
      if (step !== 'envelope') return;
      step = 'letter';
      envelopeBtn.classList.add('opened');
      later(showLetter, TIMING.envelopeOpen);
    }

    // 2단계: 초대장 글씨가 한 줄씩
    let letterLinesDone = false;
    function showLetter() {
      envelopeScene.classList.remove('active');
      letterScene.classList.add('active');
      letterLines.forEach((line, i) => {
        later(() => line.classList.add('show'), 400 + i * TIMING.lineGap);
      });
      later(finishLetterLines, 400 + letterLines.length * TIMING.lineGap);
    }

    function finishLetterLines() {
      if (letterLinesDone) return;
      if (!letterScene.classList.contains('active')) return; // 봉투가 아직 열리는 중이면 무시
      letterLinesDone = true;
      letterLines.forEach((line) => line.classList.add('show'));
      continueBtn.classList.add('show');
      continueBtn.focus({ preventScroll: true });
    }

    // 3단계: 주인공 대사 (한 글자씩 찍히는 효과)
    let lineIndex = 0;
    let typingTimer = null;
    let isTyping = false;

    function startDialogue() {
      if (step !== 'letter') return;
      step = 'dialogue';
      letter.classList.add('mini');
      letterScene.classList.add('dialogue');
      lineIndex = 0;
      typeLine(PLAYER_REACTION.lines[lineIndex]);
      dialogueBox.focus({ preventScroll: true });
    }

    function typeLine(text) {
      clearInterval(typingTimer);
      isTyping = true;
      dialogueNext.classList.add('hidden');
      dialogueText.textContent = '';
      const chars = Array.from(text); // 한글도 한 글자씩 안전하게 나누기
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
      const isLastLine = lineIndex >= PLAYER_REACTION.lines.length - 1;
      if (isLastLine) {
        step = 'done';
        departBtn.classList.add('show');
        departBtn.focus({ preventScroll: true });
      } else {
        dialogueNext.classList.remove('hidden');
      }
    }

    function advanceDialogue() {
      if (step !== 'dialogue') return;
      const currentText = PLAYER_REACTION.lines[lineIndex];
      if (isTyping) {
        finishTyping(currentText); // 글자가 찍히는 중에 누르면 문장을 한 번에 보여 줌
        return;
      }
      lineIndex += 1;
      typeLine(PLAYER_REACTION.lines[lineIndex]);
    }

    // 4단계: 끝내기 (출발하기 또는 건너뛰기)
    function finish() {
      if (finished) return;
      finished = true;
      markInvitationSeen();
      timers.forEach((id) => clearTimeout(id));
      clearInterval(typingTimer);
      window.removeEventListener('keydown', onKeyDown, true);
      overlay.classList.add('closing');
      setTimeout(() => {
        overlay.remove();
        style.remove();
        resolve();
      }, TIMING.fadeOut);
    }

    // ---------- 4. 클릭 / 키보드 연결 ----------
    envelopeBtn.addEventListener('click', openEnvelope);
    // 편지 글씨가 나오는 중에 편지를 누르면 남은 줄을 한 번에 보여 줌
    letter.addEventListener('click', () => {
      if (step === 'letter') finishLetterLines();
    });
    continueBtn.addEventListener('click', startDialogue);
    dialogueBox.addEventListener('click', advanceDialogue);
    departBtn.addEventListener('click', finish);
    skipBtn.addEventListener('click', finish);

    // Enter / Space 키로도 진행 가능 (버튼에 포커스가 있으면 버튼 자체 동작에 맡김)
    function onKeyDown(e) {
      if (e.code !== 'Enter' && e.code !== 'Space' && e.code !== 'NumpadEnter') return;
      e.stopPropagation();
      if (document.activeElement && document.activeElement.tagName === 'BUTTON' && overlay.contains(document.activeElement)) {
        return;
      }
      e.preventDefault();
      if (step === 'envelope') openEnvelope();
      else if (step === 'letter') {
        if (letterLinesDone) startDialogue();
        else finishLetterLines();
      } else if (step === 'dialogue') advanceDialogue();
    }
    window.addEventListener('keydown', onKeyDown, true);
  });
}
