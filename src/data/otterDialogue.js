// LITTLE DAY 수달 NPC '달이' (부두 경비원) 대사·조건 데이터 파일
// 문구를 고치거나 나중에 신분증 퀘스트·암시 대사를 이어 붙일 때는 이 파일만 수정하면 됩니다.
import { ID_CARD_QUEST_DATA, ID_CARD_QUEST_HOOKS } from './idCardQuest.js';

// 첫 만남 대화 (사실 초대장을 보낸 장본인이지만 모르는 척하는 장면)
export const OTTER_FIRST_MEETING_LINES = [
  '어라? 사람이 어떻게 여기까지 왔지?',
  {
    speaker: '나',
    role: '섬의 새 방문객',
    portrait: '👧',
    text: '초대장을 받고 왔어요.'
  },
  '초대장? 음... 처음 보는데? 그래도 섬에 왔으니 일단 환영해!'
];

// 첫 만남 직후 임시 신분증 발급 퀘스트를 시작하는 훅과 연결
export const OTTER_NEXT_QUEST_PLACEHOLDER = ID_CARD_QUEST_HOOKS.START;

// dialogue.js의 NPC_DATA에 그대로 등록되는 수달 NPC 설정
export const OTTER_NPC_DATA = {
  id: 'otter',
  name: '달이 (부두 경비원)',
  displayName: '달이',
  species: 'otter',
  dayRole: '부두 경비원',
  nightRole: '부두 경비원',
  portrait: '🦦',
  portraitType: 'otter',
  color: '#8e5b3e',
  accentColor: '#3c5778',
  talkable: true,
  dialogues: ['어라? 사람이 어떻게 여기까지 왔지?'],

  // 1) 첫 만남 전용 대화 (1회만 재생, 선택지 없음 — 종료 후 임시 신분증 퀘스트 시작)
  firstMeeting: {
    lines: [...OTTER_FIRST_MEETING_LINES, ...ID_CARD_QUEST_DATA.dialogues.offer],
    questHook: OTTER_NEXT_QUEST_PLACEHOLDER
  },

  // 2) 평소 일상 대사 (첫 만남 이후 선택지 없이 랜덤 1개 출력, 직전 대사 연속 제외)
  casualLines: {
    day: [
      '부두 판자는 오늘도 튼튼하네! 경비원으로서 매일 아침 점검하고 있어.',
      '초대장 얘기는 정말 처음 듣는다니까~ 아무튼 섬에 왔으니 편하게 지내!',
      '바닷바람이 꽤 시원하지? 모자가 날아가지 않게 꾹 눌러 써야 해.',
      '오늘 들어올 배는… 음, 아직 없네! 덕분에 나도 잠깐 숨 좀 돌리는 중이야.'
    ],
    night: [
      '밤바다는 조용해서 경비 서기 딱 좋아. 호루라기도 잘 챙겨 뒀지!',
      '파도가 잔잔하네… 어, 혹시 밤산책 나왔어? 부두 끝은 미끄러우니 조심해!',
      '별빛이 물 위에 비치는 걸 보고 있으면 졸음이 싹 달아나더라.',
      '늦은 시간에도 마을은 평화롭네. 이상 무! 오늘 밤도 내가 든든히 지키고 있어.'
    ]
  },

  // 3) 암시 대사 자리 (지금은 비워 둠 — 달이는 아직 아무것도 모르는 척해야 함)
  hints: [],

  // 4) 조건부 이야기 선택지 자리 (추후 이야기가 정해지면 requires 조건과 함께 추가)
  storyChoices: {
    day: [],
    night: []
  },

  laterLines: {
    day: ['그래, 섬 구경 재밌게 해! 부두 쪽은 내가 지켜 보고 있을게.'],
    night: ['조심해서 돌아가! 밤길 미끄러우니까 발밑 잘 보고.']
  }
};
