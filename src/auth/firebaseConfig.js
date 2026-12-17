// LITTLE DAY 로그인/클라우드 저장용 Firebase 설정
// - Firebase 콘솔 > 프로젝트 설정 > 내 앱(웹)에 나오는 firebaseConfig 값을 아래 따옴표 안에 붙여 넣으세요.
// - 이 값들은 비밀번호가 아니라 "어느 Firebase 프로젝트로 연결할지" 알려 주는 공개 주소 정보라서
//   GitHub에 올려도 괜찮습니다. (실제 보안은 Firestore 보안 규칙이 지켜 줍니다)
// - 값이 비어 있으면 구글 로그인은 "준비 중"으로 표시되고, 게임은 지금처럼 이 기기에만 저장됩니다.
export const firebaseConfig = {
  apiKey: '',
  authDomain: '',
  projectId: '',
  appId: ''
};

export function isFirebaseConfigured() {
  return Boolean(firebaseConfig.apiKey && firebaseConfig.authDomain && firebaseConfig.projectId && firebaseConfig.appId);
}
