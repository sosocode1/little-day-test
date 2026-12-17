// 업데이트 확인 시스템
// keylil 서버의 down 폴더에 있는 version.json(최신 버전 정보)을 version.php 를 통해 읽어 와서
// 지금 실행 중인 게임 버전(package.json 의 version)과 비교한다.
// 서버가 꺼져 있거나 인터넷이 끊겨도 게임에는 아무 영향이 없도록, 실패하면 조용히 'error' 만 돌려준다.

// version.php 는 같은 폴더의 version.json 을 그대로 돌려주면서 다른 주소에서도 읽을 수 있게 허용해 준다
export const UPDATE_URL = 'https://keylil.com/down/version.php';

// 지금 실행 중인 게임 버전 (vite.config.js 가 빌드할 때 package.json 의 version 을 넣어 준다)
export const CURRENT_VERSION = typeof __APP_VERSION__ !== 'undefined' ? __APP_VERSION__ : '0.0.0';

// '1.2.10' 과 '1.2.9' 처럼 점으로 나뉜 숫자를 앞에서부터 비교 (a 가 크면 1, 같으면 0, 작으면 -1)
export function compareVersions(a, b) {
  const pa = String(a).split('.').map((n) => parseInt(n, 10) || 0);
  const pb = String(b).split('.').map((n) => parseInt(n, 10) || 0);
  const len = Math.max(pa.length, pb.length);
  for (let i = 0; i < len; i++) {
    const x = pa[i] || 0;
    const y = pb[i] || 0;
    if (x !== y) return x > y ? 1 : -1;
  }
  return 0;
}

// 결과: { status: 'new' | 'latest' | 'error', current, latest, notes, date }
export async function checkForUpdate({ timeoutMs = 6000 } = {}) {
  const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timer = controller ? setTimeout(() => controller.abort(), timeoutMs) : null;
  try {
    // ?t= 를 붙여 브라우저가 예전에 받아 둔 파일을 쓰지 않게 한다
    const res = await fetch(`${UPDATE_URL}?t=${Date.now()}`, {
      cache: 'no-store',
      signal: controller ? controller.signal : undefined
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    if (!data || typeof data.version !== 'string') throw new Error('version.json 형식이 달라요');
    const isNew = compareVersions(data.version, CURRENT_VERSION) > 0;
    return {
      status: isNew ? 'new' : 'latest',
      current: CURRENT_VERSION,
      latest: data.version,
      notes: typeof data.notes === 'string' ? data.notes : '',
      date: typeof data.date === 'string' ? data.date : ''
    };
  } catch (e) {
    console.info('[업데이트 확인] 서버에 연결하지 못해 건너뜀:', e && e.message ? e.message : e);
    return { status: 'error', current: CURRENT_VERSION, latest: null, notes: '', date: '' };
  } finally {
    if (timer) clearTimeout(timer);
  }
}
