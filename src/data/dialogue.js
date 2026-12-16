// LITTLE DAY 동물 NPC 대화 레지스트리 & 공통 대화 해석 엔진
// 주민별 대사·조건을 수정할 때는 각 주민 파일만 고치면 됩니다:
// - 토끼(버니): src/data/rabbitDialogue.js
// - 여우(폭시): src/data/foxDialogue.js
// - 수달(달이): src/data/otterDialogue.js

import { QuestState } from './quest.js';
import { RABBIT_NPC_DATA } from './rabbitDialogue.js';
import { FOX_NPC_DATA } from './foxDialogue.js';
import { OTTER_NPC_DATA } from './otterDialogue.js';
import { ID_CARD_QUEST_DATA, ID_CARD_QUEST_HOOKS, getIdCardQuestProgress } from './idCardQuest.js';

export const NPC_DATA = {
  rabbit: RABBIT_NPC_DATA,
  fox: FOX_NPC_DATA,
  otter: OTTER_NPC_DATA
};

// 직전에 출력한 일상 대사 인덱스 기억 (방금 나온 대사가 연속으로 나오지 않게 방지)
const lastCasualIndexMap = new Map();

export function resetCasualDialogueHistory() {
  lastCasualIndexMap.clear();
}

export function getNpcData(npcId) {
  return NPC_DATA[npcId] || null;
}

function checkSingleCondition(cond, context = {}) {
  if (!cond) return true;
  if (typeof cond === 'function') {
    return Boolean(cond(context));
  }

  switch (cond) {
    case 'flower_quest_done':
      return (
        context.foxQuestState === QuestState.COMPLETED ||
        context.foxQuestState === QuestState.DELIVERED
      );
    case 'flower_quest_in_progress':
      return (
        context.foxQuestState === QuestState.IN_PROGRESS ||
        context.foxQuestState === QuestState.READY_TO_COMPLETE
      );
    case 'flower_quest_not_started':
      return context.foxQuestState === QuestState.NOT_STARTED;
    case 'lighthouse_quest_active':
      return Boolean(context.lighthouseQuestActive);
    case 'lighthouse_quest_done':
      return Boolean(context.lighthouseQuestDone);
    case 'is_night':
      return Boolean(context.isNight);
    case 'is_day':
      return !context.isNight;
    default: {
      const flags =
        context.storyFlags instanceof Set
          ? context.storyFlags
          : new Set(Array.isArray(context.storyFlags) ? context.storyFlags : []);
      return flags.has(cond);
    }
  }
}

/**
 * 대사·선택지의 requires 조건을 평가합니다.
 * 예: { requires: 'flower_quest_done' } 또는 { requires: ['flower_quest_done', 'is_night'] }
 */
export function checkDialogueCondition(requires, context = {}) {
  if (!requires) return true;
  if (Array.isArray(requires)) {
    return requires.every((cond) => checkSingleCondition(cond, context));
  }
  return checkSingleCondition(requires, context);
}

function pickCasualLine(npcId, period, pool = []) {
  if (!Array.isArray(pool) || pool.length === 0) {
    return { index: 0, entry: '안녕! 오늘도 좋은 하루 보내!' };
  }
  if (pool.length === 1) {
    lastCasualIndexMap.set(`${npcId}:${period}`, 0);
    return { index: 0, entry: pool[0] };
  }

  const key = `${npcId}:${period}`;
  const prevIdx = lastCasualIndexMap.has(key) ? lastCasualIndexMap.get(key) : -1;
  const candidateIndices = [];
  for (let i = 0; i < pool.length; i++) {
    if (i !== prevIdx) candidateIndices.push(i);
  }
  const chosenIdx =
    candidateIndices[Math.floor(Math.random() * candidateIndices.length)] ?? 0;
  lastCasualIndexMap.set(key, chosenIdx);
  return { index: chosenIdx, entry: pool[chosenIdx] };
}

function buildIdCardQuestTree(npcId, context, isNight, period) {
  const progress = getIdCardQuestProgress(context.storyFlags);
  if (progress.completed) return null;

  if (npcId === 'otter') {
    if (!progress.started) {
      return {
        period,
        isNight,
        mode: 'quest',
        startNode: 'id_card_offer',
        nodes: {
          id_card_offer: {
            lines: [...ID_CARD_QUEST_DATA.dialogues.offer],
            next: null,
            questHook: ID_CARD_QUEST_HOOKS.START
          }
        }
      };
    }

    if (progress.readyToComplete) {
      return {
        period,
        isNight,
        mode: 'quest',
        startNode: 'id_card_complete',
        nodes: {
          id_card_complete: {
            lines: [...ID_CARD_QUEST_DATA.dialogues.complete],
            next: null,
            questHook: ID_CARD_QUEST_HOOKS.COMPLETE
          }
        }
      };
    }

    return {
      period,
      isNight,
      mode: 'quest',
      startNode: 'id_card_progress',
      nodes: {
        id_card_progress: {
          lines: ID_CARD_QUEST_DATA.dialogues.inProgress(progress.stampCount),
          next: null
        }
      }
    };
  }

  if (progress.started) {
    if (npcId === 'rabbit' && !progress.hasRabbitStamp) {
      return {
        period,
        isNight,
        mode: 'quest',
        startNode: 'id_card_stamp_rabbit',
        nodes: {
          id_card_stamp_rabbit: {
            lines: [...ID_CARD_QUEST_DATA.dialogues.stamps.rabbit],
            next: null,
            questHook: ID_CARD_QUEST_HOOKS.STAMP_RABBIT
          }
        }
      };
    }

    if (npcId === 'fox' && !progress.hasFoxStamp) {
      return {
        period,
        isNight,
        mode: 'quest',
        startNode: 'id_card_stamp_fox',
        nodes: {
          id_card_stamp_fox: {
            lines: [...ID_CARD_QUEST_DATA.dialogues.stamps.fox],
            next: null,
            questHook: ID_CARD_QUEST_HOOKS.STAMP_FOX
          }
        }
      };
    }
  }

  return null;
}

function buildFoxQuestTree(npcData, context, isNight, period) {
  const qd = npcData.questDialogues;
  const qState = context.foxQuestState;
  if (!qd || !qState) return null;

  const cur = context.foxInventoryCount ?? context.foxCollectedCount ?? 0;
  const target = context.foxTargetCount ?? 3;

  // 1) 꽃 3개 수집 완료 -> 전달 선택지 + '다음에 이야기하자.'
  if (qState === QuestState.READY_TO_COMPLETE && qd.readyToComplete) {
    const cfg = qd.readyToComplete;
    const prompt = isNight ? cfg.promptNight : cfg.promptDay;
    const deliverLines = isNight ? cfg.deliverPromptNight : cfg.deliverPromptDay;
    return {
      period,
      isNight,
      mode: 'quest',
      startNode: 'quest_start',
      nodes: {
        quest_start: {
          lines: [prompt],
          choices: [
            {
              id: 'fox_quest_deliver',
              text: cfg.choiceText,
              next: cur >= target ? 'quest_deliver_prompt' : 'quest_shortage'
            },
            { id: 'later', text: cfg.laterText, next: 'quest_later' }
          ]
        },
        quest_deliver_prompt: {
          lines: [...deliverLines],
          next: null,
          questHook: 'request_fox_pink_flower_delivery'
        },
        quest_shortage: {
          lines: cfg.shortageLines(cur, target),
          next: null
        },
        quest_later: {
          lines: [...cfg.laterLines],
          next: null
        }
      }
    };
  }

  // 2) 꽃 수집 진행 중 -> 퀘스트 확인 선택지 + '다음에 이야기하자.'
  if (qState === QuestState.IN_PROGRESS && qd.inProgress) {
    const cfg = qd.inProgress;
    return {
      period,
      isNight,
      mode: 'quest',
      startNode: 'quest_start',
      nodes: {
        quest_start: {
          lines: [cfg.prompt(cur, target)],
          choices: [
            { id: 'fox_quest_status', text: cfg.choiceText, next: 'quest_status' },
            { id: 'later', text: cfg.laterText, next: 'quest_later' }
          ]
        },
        quest_status: {
          lines: cfg.statusLines(cur, target),
          next: null
        },
        quest_later: {
          lines: [...cfg.laterLines],
          next: null
        }
      }
    };
  }

  // 3) 꽃 퀘스트 수락 전 -> 부탁 수락 선택지 + '다음에 이야기하자.'
  if (qState === QuestState.NOT_STARTED && qd.notStarted) {
    const cfg = qd.notStarted;
    return {
      period,
      isNight,
      mode: 'quest',
      startNode: 'quest_start',
      nodes: {
        quest_start: {
          lines: [cfg.prompt],
          choices: [
            { id: 'fox_quest_offer', text: cfg.choiceText, next: 'quest_offer' },
            { id: 'later', text: cfg.laterText, next: 'quest_later' }
          ]
        },
        quest_offer: {
          lines: [...cfg.offerLines],
          next: null,
          questHook: 'start_fox_pink_flower'
        },
        quest_later: {
          lines: [...cfg.laterLines],
          next: null
        }
      }
    };
  }

  return null;
}

/**
 * NPC ID, 낮/밤 시간대, 퀘스트 상태, 이미 본 암시 대사 등을 종합하여
 * 현재 상황에 맞는 대화 트리(dialogueTree)를 생성합니다.
 *
 * 우선순위:
 * 1. 첫 만남 전용 대사 (예: 달이 부두 첫 대면, 1회)
 * 2. 진행 중/수락 가능/전달 가능한 퀘스트 대화 (관련 선택지 1개 + '다음에 이야기하자.')
 * 3. 조건 충족 + 미열람 암시 대사 (1회성, 후속 선택지 포함)
 * 4. 조건이 채워진 이야기 선택지 (기본 숨김, requires 충족 시 표시)
 * 5. 평소 랜덤 일상 대사 (선택지 없음, 직전 대사 연속 제외)
 */
export function resolveNpcDialogueTree(npcId, context = {}) {
  const npcData = NPC_DATA[npcId];
  if (!npcData) return null;

  const isNight = Boolean(context.isNight);
  const period = isNight ? 'night' : 'day';
  const hasMet = Boolean(context.hasMet ?? context.hasCompleted);

  // 1) 첫 만남 전용 대화 (예: 달이)
  if (npcData.firstMeeting && !hasMet) {
    return {
      period,
      isNight,
      mode: 'first_meeting',
      startNode: 'first_meeting',
      nodes: {
        first_meeting: {
          lines: [...npcData.firstMeeting.lines],
          next: null,
          questHook: npcData.firstMeeting.questHook || null
        }
      }
    };
  }

  // 2) 임시 신분증 발급 메인 퀘스트 대화 (폭시 도장 대화는 분홍색 꽃 부탁보다 먼저 1회 출력)
  const idCardTree = buildIdCardQuestTree(npcId, context, isNight, period);
  if (idCardTree) return idCardTree;

  // 3) 진행 중인 퀘스트 대화 (예: 폭시 분홍색 꽃 퀘스트)
  if (npcId === 'fox') {
    const questTree = buildFoxQuestTree(npcData, context, isNight, period);
    if (questTree) return questTree;
  }

  // 3) 조건 충족 + 아직 안 본 암시 대사 (1회성)
  const seenHints =
    context.seenHints instanceof Set
      ? context.seenHints
      : new Set(Array.isArray(context.seenHints) ? context.seenHints : []);

  for (const hint of npcData.hints || []) {
    if (!hint || !hint.id || seenHints.has(hint.id)) continue;
    if (hint.period && hint.period !== period) continue;
    if (!checkDialogueCondition(hint.requires, context)) continue;

    const nodes = {
      hint_start: {
        lines: Array.isArray(hint.lines) ? [...hint.lines] : [],
        choices: Array.isArray(hint.choices)
          ? hint.choices.map((c) => ({ ...c }))
          : undefined,
        next: hint.next ?? null,
        questHook: hint.questHook ?? null
      }
    };

    for (const [nodeId, node] of Object.entries(hint.nodes || {})) {
      nodes[nodeId] = {
        ...node,
        lines: Array.isArray(node.lines) ? [...node.lines] : [],
        choices: Array.isArray(node.choices)
          ? node.choices.map((c) => ({ ...c }))
          : undefined
      };
    }

    return {
      period,
      isNight,
      mode: 'hint',
      hintId: hint.id,
      startNode: 'hint_start',
      nodes
    };
  }

  // 4) 일상 대사 풀에서 랜덤 1개 선택 (직전 대사 연속 제외)
  const casualPool =
    (npcData.casualLines &&
      Array.isArray(npcData.casualLines[period]) &&
      npcData.casualLines[period].length > 0 &&
      npcData.casualLines[period]) ||
    (npcData.casualLines &&
      Array.isArray(npcData.casualLines.day) &&
      npcData.casualLines.day.length > 0 &&
      npcData.casualLines.day) ||
    npcData.dialogues ||
    [];

  const { index: casualIndex, entry: casualEntry } = pickCasualLine(
    npcId,
    period,
    casualPool
  );
  const casualLines = Array.isArray(casualEntry) ? [...casualEntry] : [casualEntry];

  // 5) 조건이 채워진 이야기 선택지가 있을 때만 선택지 표시 (기본은 숨김)
  const storyPool = npcData.storyChoices?.[period] || [];
  const unlockedStories = storyPool.filter((story) =>
    checkDialogueCondition(story.requires, context)
  );

  if (unlockedStories.length > 0) {
    const nodes = {};
    const choices = unlockedStories.map((story) => {
      const nodeKey = `story_${story.id}`;
      nodes[nodeKey] = {
        lines: Array.isArray(story.lines) ? [...story.lines] : [],
        next: null,
        clueId: story.clueId,
        clueTitle: story.clueTitle,
        questHook: story.questHook
      };
      return {
        id: story.id,
        text: story.text,
        next: nodeKey
      };
    });

    const laterTextLines =
      npcData.laterLines?.[period] ||
      npcData.laterLines?.day || ['응, 다음에 또 이야기하자.'];
    choices.push({
      id: 'later',
      text: '다음에 이야기하자.',
      next: 'story_later'
    });
    nodes.story_later = {
      lines: [...laterTextLines],
      next: null
    };
    nodes.story_start = {
      lines: casualLines,
      choices
    };

    return {
      period,
      isNight,
      mode: 'story_choices',
      casualIndex,
      startNode: 'story_start',
      nodes
    };
  }

  // 6) 평소: 선택지 없이 일상 대사 1개만 깔끔하게 출력
  return {
    period,
    isNight,
    mode: 'casual',
    casualIndex,
    startNode: 'casual',
    nodes: {
      casual: {
        lines: casualLines,
        next: null
      }
    }
  };
}
