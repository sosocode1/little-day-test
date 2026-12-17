// keylil.com 전용 구글 로그인 (홈페이지 서버의 PHP 로그인 사용)
// - keylil.com 에서는 Firebase 팝업 대신 /auth/social.php 로 이동해서 로그인
// - 로그인이 끝나면 서버가 /mvp/?login=success 로 돌려보냄
// - 이 방식은 클라우드 저장이 없어서 기록은 지금 기기에만 저장됨
export const KEYLIL_CHOICE = 'keylil';

export function isKeylilHost() {
  if (typeof location === 'undefined') return false;
  return location.hostname === 'keylil.com' || location.hostname === 'www.keylil.com';
}

export function startKeylilGoogleLogin() {
  location.href = '/auth/social.php?provider=google';
}

// 로그인 후 돌아온 주소(?login=success)인지 확인하고, 주소창은 깔끔하게 정리
export function consumeKeylilLoginReturn() {
  if (!isKeylilHost()) return false;
  const params = new URLSearchParams(location.search);
  if (params.get('login') !== 'success') return false;
  params.delete('login');
  params.delete('provider');
  const query = params.toString();
  try {
    history.replaceState(null, '', location.pathname + (query ? `?${query}` : '') + location.hash);
  } catch (e) {}
  return true;
}
