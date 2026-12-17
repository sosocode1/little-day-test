// LITTLE DAY '모험가 로그인' 창
// - 브랜드 사이트의 로그인 화면 디자인을 게임 안으로 옮긴 창입니다.
// - 실제로 동작: 구글 로그인, 게스트로 바로 게임하기, 로그인 상태 유지
// - 아직 준비 중: 아이디/비밀번호 로그인, 카카오, 네이버, 비밀번호 찾기 (누르면 안내만 표시)
import { isFirebaseConfigured } from '../auth/firebaseConfig.js';
import { signInWithGoogle, describeAuthError } from '../auth/authService.js';

const STYLE_ID = 'little-day-login-style';
const LOGO_URL = `${import.meta.env.BASE_URL}favicon.svg`;

function injectStyle() {
  if (document.getElementById(STYLE_ID)) return;
  const style = document.createElement('style');
  style.id = STYLE_ID;
  style.textContent = `
    .ld-login-overlay {
      position: fixed; inset: 0; z-index: 400;
      display: flex; align-items: center; justify-content: center;
      padding: 16px;
      background: rgba(28, 29, 48, 0.75);
      backdrop-filter: blur(12px); -webkit-backdrop-filter: blur(12px);
      font-family: "Pretendard", "Segoe UI", -apple-system, BlinkMacSystemFont, "Apple SD Gothic Neo", sans-serif;
      animation: ldLoginFade 0.25s ease;
    }
    @keyframes ldLoginFade { from { opacity: 0; } to { opacity: 1; } }
    .ld-login-card {
      position: relative;
      width: min(440px, 100%);
      max-height: calc(100dvh - 32px);
      overflow-y: auto;
      background: #FFFDF9;
      border: 2px solid #EBDCCB;
      border-radius: 36px;
      padding: 34px 30px 26px;
      box-shadow: 0 12px 32px rgba(28, 29, 48, 0.22);
      color: #3E291C;
      box-sizing: border-box;
    }
    .ld-login-close {
      position: absolute; top: 16px; right: 16px;
      width: 38px; height: 38px; border-radius: 50%;
      border: 1.5px solid #E6D5C0; background: #FBF0DD;
      color: #573E2C; font-size: 20px; line-height: 1; cursor: pointer;
    }
    .ld-login-logo { display: block; width: 64px; height: 64px; margin: 0 auto 10px; }
    .ld-login-title { text-align: center; font-size: 26px; font-weight: 700; margin: 4px 0 6px; letter-spacing: -0.02em; color: #3E291C; }
    .ld-login-sub { text-align: center; font-size: 13.5px; color: #786548; margin: 0 0 20px; }
    .ld-login-label { display: block; font-size: 13px; font-weight: 700; margin: 0 0 6px; color: #573E2C; }
    .ld-login-field {
      display: flex; align-items: center; gap: 10px;
      height: 48px; padding: 0 14px; margin-bottom: 16px;
      background: #FFF9EF; border: 2px solid #E6D7C3; border-radius: 16px;
      box-sizing: border-box; transition: border-color 0.15s ease, box-shadow 0.15s ease;
    }
    .ld-login-field:focus-within { border-color: #E76A3B; box-shadow: 0 0 0 3px rgba(231, 106, 59, 0.15); background: #fff; }
    .ld-login-field svg { flex: none; width: 18px; height: 18px; color: #8C735E; }
    .ld-login-field input {
      flex: 1; min-width: 0; border: 0; outline: 0; background: transparent;
      font: inherit; font-size: 14.5px; color: #3a2a22;
    }
    .ld-login-field input::placeholder { color: #a8968b; }
    .ld-login-eye { border: 0; background: none; padding: 0; cursor: pointer; display: flex; color: #8C735E; }
    .ld-login-row { display: flex; align-items: center; justify-content: space-between; margin: -2px 0 16px; font-size: 13px; }
    .ld-login-keep { display: flex; align-items: center; gap: 6px; cursor: pointer; color: #573E2C; }
    .ld-login-keep input { width: 17px; height: 17px; accent-color: #E76A3B; margin: 0; }
    .ld-login-find { border: 0; background: none; padding: 0; color: #E76A3B; text-decoration: underline; font: inherit; font-size: 13px; font-weight: 600; cursor: pointer; }
    .ld-login-btn {
      width: 100%; height: 50px; border-radius: 999px; border: 0;
      display: flex; align-items: center; justify-content: center; gap: 9px;
      font: inherit; font-size: 15px; font-weight: 600; cursor: pointer;
      margin-bottom: 10px; transition: transform 0.12s ease, filter 0.12s ease;
      box-sizing: border-box;
    }
    .ld-login-btn:active { transform: scale(0.98); }
    .ld-login-btn:disabled { filter: grayscale(0.3) opacity(0.7); cursor: wait; }
    .ld-login-btn svg { width: 20px; height: 20px; flex: none; }
    .ld-login-main { height: 54px; font-size: 16px; font-weight: 700; color: #fff; background: linear-gradient(135deg, #E76A3B, #D05324); border: 1.5px solid #D05324; box-shadow: 0 3px 10px rgba(208, 83, 36, 0.18); margin-bottom: 18px; }
    .ld-login-divider { display: flex; align-items: center; gap: 12px; font-size: 12.5px; font-weight: 700; color: #8C735E; margin: 2px 0 12px; }
    .ld-login-divider::before, .ld-login-divider::after { content: ''; flex: 1; height: 1px; background: #E6D7C3; }
    .ld-login-kakao { background: #FEE500; color: #191919; border: 1px solid #F2D900; border-radius: 14px; height: 48px; }
    .ld-login-naver { background: #03C75A; color: #fff; border: 1px solid #02B350; border-radius: 14px; height: 48px; }
    .ld-login-google { background: #fff; color: #3C4043; border: 1.5px solid #DADCE0; border-radius: 14px; height: 48px; }
    .ld-login-guest { background: #FEF3D6; color: #3E291C; border: 1.5px solid #E6CFA8; height: 52px; margin-top: 10px; }
    .ld-login-soon { font-size: 11px; font-weight: 800; padding: 2px 7px; border-radius: 999px; background: rgba(0,0,0,0.12); }
    .ld-login-note {
      margin-top: 8px; padding: 10px 14px; border: 1px dashed #B89B7A; border-radius: 12px;
      background: #FBF0DD; font-size: 12.5px; line-height: 1.5; color: #573E2C; text-align: center;
    }
    .ld-login-note b { color: #3E291C; }
    .ld-login-msg { min-height: 18px; margin: 4px 0 6px; font-size: 12.5px; font-weight: 700; text-align: center; color: #c4561f; }
    .ld-login-choice { display: none; }
    .ld-login-card.is-choice .ld-login-form { display: none; }
    .ld-login-card.is-choice .ld-login-choice { display: block; }
    .ld-login-choice p { font-size: 14px; line-height: 1.6; color: #5a4840; text-align: center; margin: 0 0 18px; }
    /* 폰 가로 화면: 왼쪽(아이디·비밀번호) / 오른쪽(소셜·게스트) 두 칸으로 나눠 스크롤 없이 보이게 */
    @media (max-height: 520px) and (orientation: landscape) {
      .ld-login-overlay { padding: 8px; }
      .ld-login-card { width: min(760px, 100%); max-height: calc(100dvh - 16px); padding: 14px 22px 12px; border-radius: 26px; }
      .ld-login-close { top: 10px; right: 10px; width: 32px; height: 32px; font-size: 17px; }
      .ld-login-logo { display: none; }
      .ld-login-title { font-size: 19px; margin: 0 0 2px; }
      .ld-login-sub { font-size: 12px; margin-bottom: 10px; }
      .ld-login-form { display: grid; grid-template-columns: 1fr 1fr; gap: 0 22px; align-items: start; }
      .ld-login-card.is-choice .ld-login-form { display: none; }
      .ld-login-label { font-size: 12px; margin-bottom: 4px; }
      .ld-login-field { height: 40px; margin-bottom: 9px; border-radius: 13px; }
      .ld-login-row { margin: 0 0 9px; font-size: 12px; }
      .ld-login-btn { height: 38px; font-size: 13.5px; margin-bottom: 6px; }
      .ld-login-main { height: 42px; font-size: 14.5px; margin-bottom: 0; }
      .ld-login-divider { margin: 0 0 7px; font-size: 11.5px; }
      .ld-login-kakao, .ld-login-naver, .ld-login-google { height: 36px; }
      .ld-login-guest { height: 40px; margin-top: 2px; }
      .ld-login-msg { min-height: 0; margin: 0 0 4px; font-size: 11.5px; }
      .ld-login-note { display: none; }
    }
  `;
  document.head.appendChild(style);
}

const ICONS = {
  user: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/></svg>',
  lock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/><circle cx="12" cy="16" r="1"/></svg>',
  eye: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>',
  enter: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 4h4a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-4"/><path d="M10 17l5-5-5-5"/><path d="M15 12H3"/></svg>',
  kakao: '<svg viewBox="0 0 24 24"><path fill="#191600" d="M12 3C6.5 3 2 6.6 2 11c0 2.8 1.9 5.3 4.7 6.7l-1 3.6c-.1.3.3.6.6.4l4.2-2.8c.5.1 1 .1 1.5.1 5.5 0 10-3.6 10-8S17.5 3 12 3z"/></svg>',
  naver: '<svg viewBox="0 0 24 24"><path fill="#fff" d="M15.6 12.8 8.1 2H2v20h6.4V11.2L15.9 22H22V2h-6.4z"/></svg>',
  google: '<svg viewBox="0 0 24 24"><path fill="#4285F4" d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.5h6.5c-.3 1.5-1.1 2.7-2.4 3.6v3h3.9c2.2-2.1 3.5-5.1 3.5-8.8z"/><path fill="#34A853" d="M12 24c3.2 0 6-1.1 7.9-2.9l-3.9-3c-1.1.7-2.4 1.2-4 1.2-3.1 0-5.7-2.1-6.7-4.9h-4v3.1C3.3 21.4 7.3 24 12 24z"/><path fill="#FBBC05" d="M5.3 14.4c-.2-.7-.4-1.5-.4-2.4s.1-1.6.4-2.4V6.5h-4C.5 8.2 0 10 0 12s.5 3.8 1.3 5.5l4-3.1z"/><path fill="#EA4335" d="M12 4.8c1.8 0 3.3.6 4.6 1.8l3.4-3.4C17.9 1.2 15.2 0 12 0 7.3 0 3.3 2.6 1.3 6.5l4 3.1c1-2.8 3.6-4.8 6.7-4.8z"/></svg>',
  pad: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 8h12a4 4 0 0 1 4 4v1a4 4 0 0 1-7 2.6L14 14h-4l-1 1.6A4 4 0 0 1 2 13v-1a4 4 0 0 1 4-4z"/><path d="M7 11v3M5.5 12.5h3"/><circle cx="16" cy="11.5" r=".6" fill="currentColor"/><circle cx="18" cy="13.5" r=".6" fill="currentColor"/></svg>'
};

// showLoginUI(): 사용자가 고를 때까지 기다림
// 결과: { mode: 'guest' } | { mode: 'google', user }
// options.onGoogleUser(user, ui): 로그인 성공 직후 호출 (클라우드 기록 맞추기). ui.askConflict 로 선택 화면 사용 가능
export function showLoginUI({ onGoogleUser = null, allowClose = true } = {}) {
  injectStyle();
  const configured = isFirebaseConfigured();

  return new Promise((resolve) => {
    const overlay = document.createElement('div');
    overlay.className = 'ld-login-overlay';
    overlay.innerHTML = `
      <div class="ld-login-card" role="dialog" aria-modal="true" aria-labelledby="ld-login-title">
        ${allowClose ? '<button type="button" class="ld-login-close" aria-label="닫기">×</button>' : ''}
        <img class="ld-login-logo" src="${LOGO_URL}" alt="LITTLE DAY">
        <h2 class="ld-login-title" id="ld-login-title">모험가 로그인</h2>
        <p class="ld-login-sub">동화 같은 작은 마을로 떠날 준비가 되셨나요?</p>
        <div class="ld-login-form">
          <div class="ld-login-col-a">
          <label class="ld-login-label" for="ld-login-id">아이디 또는 이메일</label>
          <div class="ld-login-field">${ICONS.user}<input id="ld-login-id" type="text" placeholder="모험가 아이디 입력" autocomplete="username"></div>
          <label class="ld-login-label" for="ld-login-pw">비밀번호</label>
          <div class="ld-login-field">${ICONS.lock}<input id="ld-login-pw" type="password" placeholder="비밀번호 입력" autocomplete="current-password"><button type="button" class="ld-login-eye" aria-label="비밀번호 보기">${ICONS.eye}</button></div>
          <div class="ld-login-row">
            <label class="ld-login-keep"><input type="checkbox" class="ld-login-keep-box" checked> 로그인 상태 유지</label>
            <button type="button" class="ld-login-find">비밀번호 찾기</button>
          </div>
          <button type="button" class="ld-login-btn ld-login-main">${ICONS.enter} 로그인하기</button>
          </div>
          <div class="ld-login-col-b">
          <div class="ld-login-divider">또는 간편 소셜 로그인</div>
          <button type="button" class="ld-login-btn ld-login-kakao">${ICONS.kakao} 카카오 로그인 <span class="ld-login-soon">준비 중</span></button>
          <button type="button" class="ld-login-btn ld-login-naver">${ICONS.naver} 네이버 로그인 <span class="ld-login-soon">준비 중</span></button>
          <button type="button" class="ld-login-btn ld-login-google">${ICONS.google} Google 로그인${configured ? '' : ' <span class="ld-login-soon">준비 중</span>'}</button>
          <div class="ld-login-msg" aria-live="polite"></div>
          <button type="button" class="ld-login-btn ld-login-guest">${ICONS.pad} 게스트로 바로 게임하기</button>
          <div class="ld-login-note">💡 <b>안내</b>: 구글로 로그인하면 다른 PC나 폰에서도 이어서 할 수 있어요. 게스트는 지금 이 기기에만 저장돼요.</div>
          </div>
        </div>
        <div class="ld-login-choice">
          <p class="ld-login-choice-text"></p>
          <button type="button" class="ld-login-btn ld-login-main ld-login-pick-cloud">계정에 저장된 기록으로 하기</button>
          <button type="button" class="ld-login-btn ld-login-google ld-login-pick-local">이 기기 기록을 계정에 저장하기</button>
        </div>
      </div>
    `;
    document.body.appendChild(overlay);

    const card = overlay.querySelector('.ld-login-card');
    const msg = overlay.querySelector('.ld-login-msg');
    const keepBox = overlay.querySelector('.ld-login-keep-box');
    const pwInput = overlay.querySelector('#ld-login-pw');
    const googleBtn = overlay.querySelector('.ld-login-google');
    let busy = false;

    // 키보드 입력이 게임 조작(WASD 등)으로 새지 않게 막음
    overlay.addEventListener('keydown', (e) => e.stopPropagation());

    const say = (text) => { msg.textContent = text; };
    const soon = (what) => say(`${what}은 아직 준비 중이에요. ${configured ? '구글 로그인이나 ' : ''}게스트로 먼저 즐겨 주세요!`);

    const finish = (result) => {
      overlay.remove();
      resolve(result);
    };

    overlay.querySelector('.ld-login-eye').addEventListener('click', () => {
      pwInput.type = pwInput.type === 'password' ? 'text' : 'password';
    });
    overlay.querySelector('.ld-login-find').addEventListener('click', () => soon('비밀번호 찾기 기능'));
    overlay.querySelector('.ld-login-main').addEventListener('click', () => soon('아이디 로그인'));
    overlay.querySelector('.ld-login-kakao').addEventListener('click', () => soon('카카오 로그인'));
    overlay.querySelector('.ld-login-naver').addEventListener('click', () => soon('네이버 로그인'));
    overlay.querySelector('.ld-login-guest').addEventListener('click', () => { if (!busy) finish({ mode: 'guest' }); });
    const closeBtn = overlay.querySelector('.ld-login-close');
    if (closeBtn) closeBtn.addEventListener('click', () => { if (!busy) finish({ mode: 'guest', closed: true }); });

    // 계정 기록과 이 기기 기록이 다를 때 고르는 화면
    const askConflict = ({ cloud, local }) => new Promise((pick) => {
      const fmt = (t) => (t ? new Date(t).toLocaleString('ko-KR', { month: 'long', day: 'numeric', hour: 'numeric', minute: '2-digit' }) : '알 수 없음');
      overlay.querySelector('.ld-login-choice-text').innerHTML =
        `이 기기에도 게임 기록이 있어요.<br>계정 기록: <b>${fmt(cloud.savedAt)}</b><br>이 기기 기록: <b>${fmt(local.savedAt)}</b><br>어느 기록으로 이어 할까요?`;
      card.classList.add('is-choice');
      overlay.querySelector('.ld-login-pick-cloud').onclick = () => pick('cloud');
      overlay.querySelector('.ld-login-pick-local').onclick = () => pick('local');
    });

    googleBtn.addEventListener('click', async () => {
      if (busy) return;
      if (!configured) { soon('구글 로그인'); return; }
      busy = true;
      googleBtn.disabled = true;
      say('구글 로그인 창을 여는 중...');
      try {
        const user = await signInWithGoogle(keepBox.checked);
        say('계정 기록을 확인하는 중...');
        let syncResult = null;
        if (onGoogleUser) syncResult = await onGoogleUser(user, { askConflict });
        finish({ mode: 'google', user, syncResult });
      } catch (err) {
        console.warn('[Login] 실패:', err);
        card.classList.remove('is-choice');
        say(describeAuthError(err));
        busy = false;
        googleBtn.disabled = false;
      }
    });
  });
}
