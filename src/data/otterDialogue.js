// LITTLE DAY 수달 NPC '달이' (부두 경비원) 대화 문구 모음
// 문구를 고치거나 나중에 신분증 퀘스트 대화를 이어 붙일 때는 이 파일만 수정하면 됩니다.

// 첫 만남 대화 (사실 초대장을 보낸 장본인이지만 모르는 척하는 장면)
export const OTTER_FIRST_MEETING_LINES = [
  '어라? 사람이 어떻게 여기까지 왔지?',
  {
    speaker: '나',
    role: '섬의 새 방문객',
    portrait: '👧',
    text: '초대장을 받고 왔어요.'
  },
  '초대장? 음... 처음 보는데? 그래도 섬에 왔으니 일단 환영해!',
  {
    speaker: '안내',
    role: '다음 이야기 예고',
    portrait: '✨',
    text: '다음에 이어짐 — 곧 달이와 함께하는 섬 생활 이야기가 이어질 예정이에요!'
  }
];

// 첫 대화 이후 다시 말을 걸었을 때의 짧은 반응
export const OTTER_REPEAT_LINES = [
  '초대장 이야기는 정말 처음 듣는다니까~ 아무튼 섬에 온 걸 환영해!',
  {
    speaker: '안내',
    role: '다음 이야기 예고',
    portrait: '✨',
    text: '다음에 이어짐 — 곧 달이와 함께하는 섬 생활 이야기가 이어질 예정이에요!'
  }
];

// 추후 신분증 퀘스트를 붙일 때 이 훅 이름을 quest.js와 연결하면 됩니다.
export const OTTER_NEXT_QUEST_PLACEHOLDER = null;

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
  dialogueTrees: {
    day: {
      startNode: 'first_meeting',
      repeatStartNode: 'repeat_chat',
      nodes: {
        first_meeting: {
          lines: OTTER_FIRST_MEETING_LINES,
          next: null,
          // 추후 신분증 퀘스트 연결 자리
          questHook: OTTER_NEXT_QUEST_PLACEHOLDER
        },
        repeat_chat: {
          lines: OTTER_REPEAT_LINES,
          next: null
        }
      }
    },
    night: {
      startNode: 'first_meeting',
      repeatStartNode: 'repeat_chat',
      nodes: {
        first_meeting: {
          lines: OTTER_FIRST_MEETING_LINES,
          next: null,
          questHook: OTTER_NEXT_QUEST_PLACEHOLDER
        },
        repeat_chat: {
          lines: OTTER_REPEAT_LINES,
          next: null
        }
      }
    }
  }
};
