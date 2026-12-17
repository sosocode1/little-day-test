// LITTLE DAY 첫 번째 메인 퀘스트: 달이(부두 경비원)의 '임시 신분증 발급'

export const ID_CARD_STORY_FLAGS = {
  STARTED: 'id_card_started',
  STAMP_RABBIT: 'id_card_stamp_rabbit',
  STAMP_FOX: 'id_card_stamp_fox',
  COMPLETED: 'id_card_completed',
  // 신분증 발급과 함께 받는 집 열쇠 (이 플래그가 있어야 집 문이 열림)
  HOUSE_KEY: 'house_key_received'
};

export const ID_CARD_QUEST_HOOKS = {
  START: 'start_id_card_quest',
  STAMP_RABBIT: 'stamp_id_card_rabbit',
  STAMP_FOX: 'stamp_id_card_fox',
  COMPLETE: 'complete_id_card_quest'
};

export const TEMP_ID_CARD_ITEM = {
  id: 'temp_id_card',
  name: '임시 신분증',
  type: 'collectible',
  categoryName: '수집품',
  icon: '🪪',
  stackable: false,
  deliverable: false,
  description: '달이가 발급해 준 달맞이 마을 임시 신분증이다. 이상하게도 처음부터 내 이름이 적혀 있다.',
  source: '임시 신분증 발급 퀘스트 완료 보상'
};

// 신분증 퀘스트 완료 시 달이가 함께 건네주는 집 열쇠
export const HOUSE_KEY_ITEM = {
  id: 'house_key',
  name: '집 열쇠',
  type: 'collectible',
  categoryName: '수집품',
  icon: '🔑',
  stackable: false,
  deliverable: false,
  description: '달이가 건네준 작은 빌라 열쇠다. 섬에서 지낼 내 집 문을 열 수 있다.',
  source: '임시 신분증 발급 퀘스트 완료 보상'
};

export const ID_CARD_QUEST_DATA = {
  id: 'temp_id_card_issue',
  category: 'main',
  title: '임시 신분증 발급',
  icon: '🪪',
  giverNpcId: 'otter',
  giverNpcName: '달이 (부두 경비원)',
  description:
    '섬에서 지내기 위해 임시 신분증을 발급받아야 합니다. 광장 근처의 버니와 폭시에게 인사하고 확인 도장을 받은 뒤 부두의 달이에게 돌아가세요.',
  targetStamps: 2,
  steps: [
    { id: 'collect_stamps', label: '주민 도장 받기' },
    { id: 'return_to_otter', label: '달이에게 돌아가기' }
  ],
  rewards: [
    {
      itemId: TEMP_ID_CARD_ITEM.id,
      name: TEMP_ID_CARD_ITEM.name,
      icon: TEMP_ID_CARD_ITEM.icon,
      count: 1,
      description: TEMP_ID_CARD_ITEM.description
    },
    {
      itemId: HOUSE_KEY_ITEM.id,
      name: HOUSE_KEY_ITEM.name,
      icon: HOUSE_KEY_ITEM.icon,
      count: 1,
      description: HOUSE_KEY_ITEM.description
    }
  ],
  dialogues: {
    offer: [
      '아, 그런데 섬에서 지내려면 임시 신분증이 있어야 해.',
      '마을 주민 두 명한테 인사하고 확인 도장을 받아 와! 버니랑 폭시가 광장 근처에 있을 거야.'
    ],
    inProgress: (count) => [
      `버니랑 폭시가 광장 근처에 있을 거야! 둘 다 만나서 확인 도장을 받아 와! (${count}/2)`
    ],
    stamps: {
      rabbit: ['새로 온 친구구나! 반가워~ 여기 도장 꾹!'],
      fox: ['어머, 신분증 만드는 중이야? 내 도장은 꽃 모양이야!']
    },
    complete: [
      '도장 두 개 다 받아 왔구나! 그럼 이름 칸에... 어? 벌써 적혀 있네?',
      '아, 아, 아무것도 아니야! 자, 임시 신분증 완성!',
      '그리고 이건 네가 지낼 집 열쇠야! 광장 옆 작은 빌라, 이제 들어가 봐도 돼!'
    ],
    // 열쇠 없이 집 문 앞에서 E를 눌렀을 때 토스트 문구
    doorLocked: '아직 열쇠가 없어요. 달이의 신분증 퀘스트를 끝내 보세요!'
  }
};

export function getIdCardQuestProgress(storyFlags) {
  const flagSet =
    storyFlags instanceof Set
      ? storyFlags
      : new Set(Array.isArray(storyFlags) ? storyFlags : []);

  const started = flagSet.has(ID_CARD_STORY_FLAGS.STARTED);
  const completed = flagSet.has(ID_CARD_STORY_FLAGS.COMPLETED);
  const hasRabbitStamp = flagSet.has(ID_CARD_STORY_FLAGS.STAMP_RABBIT);
  const hasFoxStamp = flagSet.has(ID_CARD_STORY_FLAGS.STAMP_FOX);
  const stampCount = (hasRabbitStamp ? 1 : 0) + (hasFoxStamp ? 1 : 0);
  const readyToComplete = started && !completed && stampCount >= ID_CARD_QUEST_DATA.targetStamps;

  return {
    started,
    completed,
    hasRabbitStamp,
    hasFoxStamp,
    stampCount,
    readyToComplete
  };
}
