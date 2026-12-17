// LITTLE DAY 로그인 서비스 (Firebase Authentication + Firestore)
// - Firebase 라이브러리는 로그인이 필요할 때만 따로 불러옵니다(게스트는 내려받지 않음 → 첫 로딩 가벼움).
// - 저장 데이터는 Firestore의 saves/{사용자ID} 문서 하나에 보관합니다.
import { firebaseConfig, isFirebaseConfigured } from './firebaseConfig.js';

let firebasePromise = null;

function loadFirebase() {
  if (!isFirebaseConfigured()) {
    return Promise.reject(new Error('firebase-not-configured'));
  }
  if (!firebasePromise) {
    firebasePromise = Promise.all([
      import('firebase/app'),
      import('firebase/auth'),
      import('firebase/firestore/lite')
    ]).then(([appMod, authMod, fsMod]) => {
      const app = appMod.initializeApp(firebaseConfig);
      return {
        auth: authMod.getAuth(app),
        db: fsMod.getFirestore(app),
        authMod,
        fsMod
      };
    }).catch((err) => {
      firebasePromise = null;
      throw err;
    });
  }
  return firebasePromise;
}

// 이전에 로그인해 둔 계정이 있으면 돌려줌 (없으면 null)
export async function getCurrentUser() {
  const { auth } = await loadFirebase();
  await auth.authStateReady();
  return auth.currentUser;
}

// 구글 로그인 팝업. keepSignedIn=false 이면 브라우저를 닫을 때 로그아웃됨
export async function signInWithGoogle(keepSignedIn = true) {
  const { auth, authMod } = await loadFirebase();
  await authMod.setPersistence(
    auth,
    keepSignedIn ? authMod.browserLocalPersistence : authMod.browserSessionPersistence
  );
  const provider = new authMod.GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  const result = await authMod.signInWithPopup(auth, provider);
  return result.user;
}

export async function signOutUser() {
  const { auth, authMod } = await loadFirebase();
  await authMod.signOut(auth);
}

// 클라우드 저장 읽기: { keys: {...}, savedAt: 숫자 } 또는 null
export async function fetchCloudSave(uid) {
  const { db, fsMod } = await loadFirebase();
  const snap = await fsMod.getDoc(fsMod.doc(db, 'saves', uid));
  if (!snap.exists()) return null;
  const data = snap.data();
  if (!data || typeof data.keys !== 'object' || data.keys === null) return null;
  return { keys: data.keys, savedAt: Number(data.savedAt) || 0 };
}

// 클라우드 저장 쓰기
export async function writeCloudSave(uid, payload) {
  const { db, fsMod } = await loadFirebase();
  await fsMod.setDoc(fsMod.doc(db, 'saves', uid), {
    keys: payload.keys,
    savedAt: payload.savedAt,
    updatedAt: fsMod.serverTimestamp()
  });
}

// 로그인 실패 이유를 쉬운 말로
export function describeAuthError(err) {
  const code = err?.code || err?.message || '';
  if (code === 'firebase-not-configured') return '구글 로그인은 아직 준비 중이에요. 게스트로 먼저 즐겨 주세요!';
  if (code.includes('popup-closed-by-user') || code.includes('cancelled-popup-request')) return '로그인 창이 닫혔어요. 다시 눌러 주세요.';
  if (code.includes('popup-blocked')) return '팝업이 막혔어요. 브라우저 주소창 옆에서 팝업을 허용해 주세요.';
  if (code.includes('unauthorized-domain')) return '이 주소는 아직 로그인 허용 목록에 없어요. (Firebase 승인된 도메인 확인)';
  if (code.includes('network-request-failed')) return '인터넷 연결을 확인해 주세요.';
  return '로그인 중 문제가 생겼어요. 잠시 후 다시 시도해 주세요.';
}
