// LITTLE DAY 오프닝 1단계 - 초대장 컷신에 나오는 글(문구) 모음
// 글을 바꾸고 싶을 때는 이 파일만 고치면 됩니다.

// 처음 한 번만 보여 주기 위해 localStorage에 기록하는 이름(키)
export const INVITATION_SEEN_KEY = 'littleday_opening_invitation_seen';

// 초대장 편지 내용
export const INVITATION_LETTER = {
  badge: '✉ INVITATION',
  greeting: '당신에게',
  // 한 줄씩 차례대로 나타나는 본문
  lines: [
    '바람이 꽃향기를 싣고 오는 계절,',
    '작은 하루가 기다리는 섬으로',
    '당신을 초대합니다.',
    '꽃길을 따라오면 길을 잃지 않을 거예요.'
  ],
  sender: '보낸 이: ???'
};

// 초대장을 읽은 뒤 주인공(나)의 반응 대사
export const PLAYER_REACTION = {
  speaker: '나',
  lines: [
    '누가 보낸 거지…?',
    '작은 하루가 기다리는 섬이라… 한번 가 볼까?'
  ]
};

// 화면에 보이는 버튼/안내 글
export const INVITATION_UI_TEXT = {
  envelopeHint: '봉투를 눌러 열어 보세요 💌',
  letterNext: '계속하기 ▶',
  dialogueNext: '▼',
  depart: '출발하기 🌿',
  adventureStart: '모험하러 가볼까요? ⛵',
  voyageLoading: '달맞이 섬으로 향하는 중… ⛵',
  skip: '건너뛰기 ⏭'
};
