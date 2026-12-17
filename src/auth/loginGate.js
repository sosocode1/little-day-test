// LITTLE DAY 게임 시작 전 로그인 단계 + 게임 중 계정 버튼
// - Firebase 설정이 비어 있으면 지금처럼 바로 게임 시작 (주소 끝에 ?login=1 을 붙이면 창 미리보기 가능)
// - 구글로 로그인했던 기기는 다음부터 창 없이 계정 기록을 맞추고 바로 시작
// - 게스트를 고른 기기는 다음부터 바로 시작 (게임 중 👤 버튼으로 언제든 로그인 가능)
import { isFirebaseConfigured } from './firebaseConfig.js';
import { getCurrentUser, signOutUser } from './authService.js';
import { syncAfterLogin, startAutoUpload, stopCloudSync, unlinkDevice, AUTH_CHOICE_KEY } from './cloudSave.js';
import { showLoginUI } from '../ui/loginUI.js';
import { isKeylilHost, consumeKeylilLoginReturn, KEYLIL_CHOICE } from './keylilLogin.js';

let currentUser = null;
let currentUploadNow = null; // 지금 바로 클라우드에 올리는 함수

function getChoice() {
  try { return localStorage.getItem(AUTH_CHOICE_KEY); } catch (e) { return null; }
}
function setChoice(value) {
  try {
    if (value) localStorage.setItem(AUTH_CHOICE_KEY, value);
    else localStorage.removeItem(AUTH_CHOICE_KEY);
  } catch (e) {}
}

function withTimeout(promise, ms) {
  return Promise.race([
    promise,
    new Promise((_, reject) => setTimeout(() => reject(new Error('timeout')), ms))
  ]);
}

export function getSignedInUser() {
  return currentUser;
}

// 게임을 만들기 전에 한 번 호출 (저장 데이터를 읽기 전에 계정 기록을 이 기기에 맞춰 둠)
export async function runLoginGate() {
  // keylil.com 홈페이지 로그인(PHP)을 마치고 돌아온 경우: 창 없이 바로 시작
  if (consumeKeylilLoginReturn()) {
    setChoice(KEYLIL_CHOICE);
    return { mode: KEYLIL_CHOICE };
  }

  const configured = isFirebaseConfigured();
  const forceShow = new URLSearchParams(location.search).get('login') === '1';
  const choice = getChoice();

  if (!forceShow) {
    if (choice === KEYLIL_CHOICE && isKeylilHost()) return { mode: KEYLIL_CHOICE };
    if (!configured) return { mode: 'local' };
    if (choice === 'guest') return { mode: 'guest' };
    if (choice === 'google') {
      try {
        const user = await withTimeout(getCurrentUser(), 10000);
        if (user) {
          await withTimeout(syncAfterLogin(user), 10000);
          currentUser = user;
          currentUploadNow = startAutoUpload(user);
          return { mode: 'google', user };
        }
      } catch (e) {
        // 인터넷이 끊겼거나 느릴 때: 이 기기 기록으로 먼저 시작 (다음 접속 때 다시 맞춤)
        console.warn('[LoginGate] 계정 확인 실패, 이 기기 기록으로 시작:', e);
        return { mode: 'offline' };
      }
    }
  }

  const result = await showLoginUI({
    onGoogleUser: (user, ui) => syncAfterLogin(user, ui)
  });
  setChoice(result.mode);
  if (result.mode === 'google') {
    currentUser = result.user;
    currentUploadNow = startAutoUpload(result.user);
  }
  return result;
}

// 게임 중 왼쪽 아래 작은 계정 버튼 (로그인 / 로그아웃)
// lockSaving: 계정 기록을 내려받은 뒤 새로고침할 때, 지금 화면의 옛 기록이 덮어쓰지 않도록 저장을 멈추는 함수
export function createAccountButton({ lockSaving, showToast }) {
  if (!isFirebaseConfigured()) return null;
  // keylil.com 에서 홈페이지 로그인으로 들어온 경우에는 계정 버튼을 띄우지 않음
  if (isKeylilHost() && getChoice() === KEYLIL_CHOICE) return null;

  const style = document.createElement('style');
  style.textContent = `
    .ld-account-btn {
      position: fixed; left: 24px; bottom: 24px; z-index: 120;
      height: 40px; padding: 0 14px 0 11px; border-radius: 999px;
      display: inline-flex; align-items: center; gap: 6px;
      background: rgba(255, 253, 249, 0.94); border: 2px solid #E6D7C3;
      box-shadow: 0 4px 14px rgba(155, 105, 92, 0.2);
      color: #573E2C; font: 800 12.5px "Pretendard", "Segoe UI", sans-serif; cursor: pointer;
    }
    .ld-account-btn .ld-account-ico { font-size: 17px; line-height: 1; }
    body.touch-ui .ld-account-btn .ld-account-label { display: none; }
    body.touch-ui .ld-account-btn { padding: 0; width: 44px; height: 44px; justify-content: center; left: 14px; bottom: auto; top: 120px; }
  `;
  document.head.appendChild(style);

  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'ld-account-btn';
  document.body.appendChild(btn);

  const render = () => {
    const signed = Boolean(currentUser);
    btn.innerHTML = `<span class="ld-account-ico">${signed ? '☁️' : '👤'}</span><span class="ld-account-label">${signed ? '저장 중' : '로그인'}</span>`;
    btn.title = signed ? `${currentUser.email || '구글 계정'}으로 클라우드 저장 중 (누르면 로그아웃)` : '구글로 로그인하면 다른 기기에서도 이어서 할 수 있어요';
    btn.setAttribute('aria-label', btn.title);
  };
  render();

  btn.addEventListener('click', async () => {
    if (currentUser) {
      if (!window.confirm('로그아웃할까요?\n이 기기의 기록은 그대로 남고, 계정에 저장된 기록도 안전하게 남아 있어요.')) return;
      try {
        // 로그아웃 직전 마지막 기록을 올림
        if (currentUploadNow) await currentUploadNow();
        await signOutUser();
      } catch (e) {}
      stopCloudSync();
      unlinkDevice();
      currentUser = null;
      setChoice(null);
      render();
      showToast?.('로그아웃했어요. 이제 이 기기에만 저장돼요.', '👋');
      return;
    }

    const result = await showLoginUI({
      onGoogleUser: (user, ui) => syncAfterLogin(user, ui)
    });
    if (result.mode !== 'google') return;
    setChoice('google');
    currentUser = result.user;
    if (result.syncResult === 'downloaded') {
      // 계정 기록을 이 기기에 받았으니, 지금 화면 기록이 덮어쓰기 전에 저장을 멈추고 새로 시작
      lockSaving?.();
      location.reload();
      return;
    }
    currentUploadNow = startAutoUpload(result.user);
    render();
    showToast?.('로그인했어요! 이제 다른 기기에서도 이어서 할 수 있어요.', '☁️');
  });

  return { render };
}

