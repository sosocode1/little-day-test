// LITTLE DAY 클라우드 저장 동기화
// - 이 기기의 게임 기록(localStorage 안의 littleday_ 로 시작하는 값 전부)을 계정에 올리고 내려받습니다.
// - 저장 방식(saveSystem.js)은 그대로 두고, 저장이 끝날 때마다 조용히 클라우드에도 올립니다.
import { fetchCloudSave, writeCloudSave } from './authService.js';

const PREFIX = 'littleday_';
// 로그인 정보 자체는 기기마다 따로 두는 값이라 클라우드로 보내지 않음
const AUTH_PREFIX = 'littleday_auth_';
export const AUTH_CHOICE_KEY = 'littleday_auth_choice'; // 'guest' | 'google'
const LINKED_UID_KEY = 'littleday_auth_uid'; // 이 기기의 기록이 어느 계정 것인지
const SAVE_KEY = 'littleday_save_data';
export const SAVED_EVENT = 'littleday:saved';

function isGameKey(key) {
  return key && key.startsWith(PREFIX) && !key.startsWith(AUTH_PREFIX);
}

export function collectLocalSave() {
  const keys = {};
  let savedAt = 0;
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (isGameKey(k)) keys[k] = localStorage.getItem(k);
    }
    if (keys[SAVE_KEY]) savedAt = Number(JSON.parse(keys[SAVE_KEY])?.timestamp) || 0;
  } catch (e) {}
  return { keys, savedAt, hasProgress: Boolean(keys[SAVE_KEY]) };
}

function applyToLocal(keys) {
  const remove = [];
  for (let i = 0; i < localStorage.length; i++) {
    const k = localStorage.key(i);
    if (isGameKey(k)) remove.push(k);
  }
  remove.forEach((k) => localStorage.removeItem(k));
  for (const [k, v] of Object.entries(keys)) {
    if (isGameKey(k) && typeof v === 'string') localStorage.setItem(k, v);
  }
}

export function getLinkedUid() {
  try { return localStorage.getItem(LINKED_UID_KEY); } catch (e) { return null; }
}

function setLinkedUid(uid) {
  try {
    if (uid) localStorage.setItem(LINKED_UID_KEY, uid);
    else localStorage.removeItem(LINKED_UID_KEY);
  } catch (e) {}
}

// 로그인 직후 한 번: 계정 기록과 이 기기 기록 중 무엇을 쓸지 정함
// askConflict(): 이 기기에 '다른 기록(게스트 등)'과 계정 기록이 둘 다 있을 때 고르게 함 → 'cloud' | 'local'
// 결과: 'downloaded'(계정 기록을 이 기기에 내려받음) | 'uploaded'(이 기기 기록을 계정에 올림) | 'same'
export async function syncAfterLogin(user, { askConflict } = {}) {
  const cloud = await fetchCloudSave(user.uid);
  const local = collectLocalSave();
  const sameAccount = getLinkedUid() === user.uid;

  let useCloud;
  if (!cloud) {
    useCloud = false;
  } else if (!local.hasProgress) {
    useCloud = true;
  } else if (sameAccount) {
    // 같은 계정으로 이 기기에서 하던 기록 → 더 최근 것 사용 (인터넷이 끊겼을 때 한 플레이도 지킴)
    useCloud = cloud.savedAt >= local.savedAt;
  } else if (cloud.savedAt === local.savedAt) {
    useCloud = true;
  } else {
    const pick = askConflict ? await askConflict({ cloud, local }) : 'cloud';
    useCloud = pick !== 'local';
  }

  setLinkedUid(user.uid);
  if (useCloud) {
    if (cloud.savedAt === local.savedAt && sameAccount) return 'same';
    applyToLocal(cloud.keys);
    return 'downloaded';
  }
  if (local.hasProgress) {
    await writeCloudSave(user.uid, local);
    lastUploaded = JSON.stringify(local.keys);
  }
  return 'uploaded';
}

// 게임 중 자동 업로드 (저장할 때마다 몇 초 모아서 한 번, 창을 내리거나 닫을 때 바로)
let lastUploaded = '';
let stopAutoUpload = null;

export function startAutoUpload(user) {
  if (stopAutoUpload) stopAutoUpload();
  let timer = null;
  let uploading = false;

  const upload = async () => {
    if (timer) { clearTimeout(timer); timer = null; }
    if (uploading) return;
    const local = collectLocalSave();
    if (!local.hasProgress) return;
    const json = JSON.stringify(local.keys);
    if (json === lastUploaded) return;
    uploading = true;
    try {
      await writeCloudSave(user.uid, local);
      lastUploaded = json;
    } catch (e) {
      console.warn('[CloudSave] 업로드 실패 (다음 저장 때 다시 시도):', e);
    } finally {
      uploading = false;
    }
  };

  const onSaved = () => {
    if (timer) clearTimeout(timer);
    timer = setTimeout(upload, 6000);
  };
  const onHidden = () => {
    if (document.visibilityState === 'hidden') upload();
  };

  window.addEventListener(SAVED_EVENT, onSaved);
  document.addEventListener('visibilitychange', onHidden);
  window.addEventListener('pagehide', upload);

  stopAutoUpload = () => {
    if (timer) clearTimeout(timer);
    window.removeEventListener(SAVED_EVENT, onSaved);
    document.removeEventListener('visibilitychange', onHidden);
    window.removeEventListener('pagehide', upload);
    stopAutoUpload = null;
  };
  return upload;
}

export function stopCloudSync() {
  if (stopAutoUpload) stopAutoUpload();
  lastUploaded = '';
}

// 로그아웃 시: 다음에 이 기기에서 같은 계정으로 들어와도 계정 기록을 기준으로 다시 맞춤
export function unlinkDevice() {
  setLinkedUid(null);
}
