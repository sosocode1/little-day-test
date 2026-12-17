import { QuestState, QUEST_DATA, LIGHTHOUSE_QUEST_DATA, QUEST_REGISTRY, DIALOGUE_QUEST_HOOKS } from '../data/quest.js';
import {
  ID_CARD_QUEST_DATA,
  ID_CARD_STORY_FLAGS,
  ID_CARD_QUEST_HOOKS,
  getIdCardQuestProgress
} from '../data/idCardQuest.js';
import { createQuestUI } from '../ui/questUI.js';
import { isAreaOpen } from '../data/areaAccess.js';

export function createQuestSystem(inventorySystem = null) {
  const ui = createQuestUI();
  let state = QuestState.NOT_STARTED;
  let collectedCount = 0;
  let collectedFlowerIds = new Set();
  let rewardClaimed = false;
  let deliveredAt = null;
  let foxCompletedAt = null;
  const targetCount = QUEST_DATA.targetCount;
  const listeners = new Set();

  // 현재 HUD에 추적 중인 퀘스트 ID (null이면 추적 안 함)
  let trackedQuestId = null;
  let manualUntrack = false;

  // 메인 퀘스트('사라진 등대의 비밀') 다단계 진행 상태
  let mainQuests = {
    [LIGHTHOUSE_QUEST_DATA.id]: {
      id: LIGHTHOUSE_QUEST_DATA.id,
      title: LIGHTHOUSE_QUEST_DATA.title,
      active: false,
      completed: false,
      completedSteps: [],
      discoveredClueCount: 0,
      totalClues: 4,
      completedAt: null
    }
  };

  // NPC 대화 완료 상태, 1회성 암시 대사 열람 기록, 이야기 플래그, 밤 전용 단서 기록 및 퀘스트 훅 레지스트리
  let completedDialogues = new Set();
  let seenHints = new Set();
  let storyFlags = new Set();
  let discoveredClues = new Set();
  let triggeredQuestHooks = new Set();
  const questHookHandlers = new Map();

  // 집 열쇠 지급 (신분증 퀘스트 완료 보상 / 옛 저장 데이터 보호용). 이미 있으면 아무 일도 안 함
  function grantHouseKey() {
    storyFlags.add(ID_CARD_STORY_FLAGS.HOUSE_KEY);
    if (inventorySystem && typeof inventorySystem.addItem === 'function') {
      inventorySystem.addItem('house_key', 1, { sourceId: 'quest_reward_house_key' });
    }
  }

  function getLighthouseQuestSnapshot() {
    const q = mainQuests[LIGHTHOUSE_QUEST_DATA.id];
    return {
      ...q,
      steps: LIGHTHOUSE_QUEST_DATA.steps,
      completedSteps: [...q.completedSteps]
    };
  }

  // 기존 퀘스트 데이터/상태를 퀘스트 저널 뷰 모델로 정규화 (데이터 중복 생성 없음)
  function buildJournalData() {
    const main = [];
    const sub = [];
    const completed = [];

    // 0) 첫 번째 메인 퀘스트: 임시 신분증 발급
    const idCard = getIdCardQuestProgress(storyFlags);
    if (idCard.started || idCard.completed) {
      const isDone = idCard.completed;
      const stampsDone = isDone || idCard.stampCount >= ID_CARD_QUEST_DATA.targetStamps;
      const steps = [
        {
          id: 'collect_stamps',
          label: '주민 도장 받기',
          done: stampsDone,
          active: !isDone && !stampsDone,
          extraText: `(${isDone ? ID_CARD_QUEST_DATA.targetStamps : idCard.stampCount}/${ID_CARD_QUEST_DATA.targetStamps})`
        },
        {
          id: 'return_to_otter',
          label: '달이에게 돌아가기',
          done: isDone,
          active: !isDone && stampsDone,
          extraText: ''
        }
      ];

      const currentObjective = isDone
        ? '임시 신분증 발급 완료'
        : stampsDone
          ? '달이에게 돌아가기'
          : `주민 도장 받기 (${idCard.stampCount}/${ID_CARD_QUEST_DATA.targetStamps})`;

      const doneSteps = (stampsDone ? 1 : 0) + (isDone ? 1 : 0);
      const entry = {
        id: ID_CARD_QUEST_DATA.id,
        category: 'main',
        categoryLabel: '메인',
        title: ID_CARD_QUEST_DATA.title,
        icon: ID_CARD_QUEST_DATA.icon,
        description: ID_CARD_QUEST_DATA.description,
        giverNpcName: ID_CARD_QUEST_DATA.giverNpcName,
        status: isDone ? 'completed' : 'in_progress',
        statusLabel: isDone ? '완료됨' : '진행 중',
        currentObjective,
        progressText: isDone ? '완료' : `${doneSteps}/2 단계`,
        progressPercent: isDone ? 100 : stampsDone ? 75 : Math.round((idCard.stampCount / ID_CARD_QUEST_DATA.targetStamps) * 50),
        steps,
        rewards: ID_CARD_QUEST_DATA.rewards,
        completedAt: null,
        isTracked: !isDone && trackedQuestId === ID_CARD_QUEST_DATA.id
      };

      if (isDone) completed.push(entry);
      else main.push(entry);
    }

    // 1) 메인 퀘스트: 사라진 등대의 비밀
    const lq = mainQuests[LIGHTHOUSE_QUEST_DATA.id];
    if (lq && (lq.active || lq.completed)) {
      const doneSet = new Set(lq.completedSteps);
      const totalSteps = LIGHTHOUSE_QUEST_DATA.steps.length;
      const doneSteps = Math.min(totalSteps, doneSet.size);
      const isDone = Boolean(lq.completed || doneSteps >= totalSteps);

      let firstPendingFound = false;
      const steps = LIGHTHOUSE_QUEST_DATA.steps.map((step) => {
        const done = doneSet.has(step.id);
        let active = false;
        if (!done && !firstPendingFound) {
          firstPendingFound = true;
          active = true;
        }
        const extraText =
          step.id === 'find_clues'
            ? `(${lq.discoveredClueCount || 0}/${lq.totalClues || 4})`
            : '';
        return { id: step.id, label: step.label, done, active, extraText };
      });

      const activeStep = steps.find((s) => !s.done);
      const currentObjective = isDone
        ? '오래된 항해 기록 획득 완료'
        : activeStep
          ? `${activeStep.label}${activeStep.extraText ? ` ${activeStep.extraText}` : ''}`
          : '등대의 비밀을 밝혀보세요';

      const entry = {
        id: LIGHTHOUSE_QUEST_DATA.id,
        category: 'main',
        categoryLabel: '메인',
        title: LIGHTHOUSE_QUEST_DATA.title,
        icon: LIGHTHOUSE_QUEST_DATA.icon || '🏛️',
        description: LIGHTHOUSE_QUEST_DATA.description || '',
        giverNpcName: null,
        status: isDone ? 'completed' : 'in_progress',
        statusLabel: isDone ? '완료됨' : '진행 중',
        currentObjective,
        progressText: `${doneSteps}/${totalSteps} 단계`,
        progressPercent: Math.round((doneSteps / totalSteps) * 100),
        steps,
        rewards: LIGHTHOUSE_QUEST_DATA.rewards || [],
        completedAt: lq.completedAt || null,
        isTracked: !isDone && trackedQuestId === LIGHTHOUSE_QUEST_DATA.id
      };

      if (isDone) completed.push(entry);
      else main.push(entry);
    }

    // 2) 서브 퀘스트: 폭시의 작은 부탁
    if (state !== QuestState.NOT_STARTED) {
      const isDone = state === QuestState.COMPLETED;
      const isReady = state === QuestState.READY_TO_COMPLETE || state === QuestState.DELIVERED;
      const curCount = isDone || isReady ? targetCount : collectedCount;
      const steps = [
        {
          id: 'collect_pink_flower',
          label: '분홍색 꽃 3개 모으기',
          done: isDone || isReady,
          active: state === QuestState.IN_PROGRESS,
          extraText: `(${curCount}/${targetCount})`
        },
        {
          id: 'deliver_to_fox',
          label: '폭시에게 꽃 전달하기',
          done: isDone,
          active: isReady,
          extraText: ''
        }
      ];

      const currentObjective = isDone
        ? '폭시에게 분홍색 꽃 전달 완료'
        : isReady
          ? '폭시에게 분홍색 꽃 전달하기'
          : `분홍색 꽃 모으기 (${curCount}/${targetCount})`;

      const entry = {
        id: QUEST_DATA.id,
        category: 'sub',
        categoryLabel: '서브',
        title: QUEST_DATA.title,
        icon: QUEST_DATA.icon || '🌸',
        description: QUEST_DATA.description || '',
        giverNpcName: QUEST_DATA.giverNpcName || '폭시 (여우 주민)',
        status: isDone ? 'completed' : isReady ? 'ready' : 'in_progress',
        statusLabel: isDone ? '완료됨' : isReady ? '전달 가능' : '진행 중',
        currentObjective,
        progressText: isDone ? '완료' : isReady ? '전달 가능' : `${curCount}/${targetCount}개`,
        progressPercent: isDone ? 100 : isReady ? 85 : Math.round((curCount / targetCount) * 75),
        steps,
        rewards: QUEST_DATA.rewards || [],
        completedAt: foxCompletedAt || deliveredAt || null,
        isTracked: !isDone && trackedQuestId === QUEST_DATA.id
      };

      if (isDone) completed.push(entry);
      else sub.push(entry);
    }

    const activeList = [...main, ...sub];
    let trackedQuest = activeList.find((q) => q.id === trackedQuestId) || null;
    if (trackedQuestId && !trackedQuest) {
      trackedQuestId = null;
    }

    return {
      main,
      sub,
      completed,
      activeCount: activeList.length,
      trackedQuestId,
      trackedQuest
    };
  }

  // 광장 의뢰 게시판용 목록 (읽기 전용): 저널 데이터 재사용 + 아직 시작 안 한 기존 의뢰 안내
  function buildNoticeBoardData() {
    const journal = buildJournalData();
    const isVisible = (q) => q.id !== LIGHTHOUSE_QUEST_DATA.id || isAreaOpen('moonlight_island');
    const toCard = (q) => ({
      id: q.id,
      icon: q.icon,
      title: q.title,
      giverNpcName: q.giverNpcName || null,
      status: q.status,
      text: q.currentObjective,
      progressText: q.progressText
    });

    const available = [];
    const idCard = getIdCardQuestProgress(storyFlags);
    if (!idCard.started && !idCard.completed) {
      available.push({
        id: ID_CARD_QUEST_DATA.id,
        icon: ID_CARD_QUEST_DATA.icon,
        title: ID_CARD_QUEST_DATA.title,
        giverNpcName: ID_CARD_QUEST_DATA.giverNpcName,
        status: 'available',
        text: '부두의 달이에게 말을 걸어 보세요',
        progressText: ''
      });
    }
    if (state === QuestState.NOT_STARTED) {
      available.push({
        id: QUEST_DATA.id,
        icon: QUEST_DATA.icon || '🌸',
        title: QUEST_DATA.title,
        giverNpcName: QUEST_DATA.giverNpcName || null,
        status: 'available',
        text: '광장의 폭시에게 말을 걸어 보세요',
        progressText: ''
      });
    }

    return {
      available,
      active: [...journal.main, ...journal.sub].filter(isVisible).map(toCard),
      completed: journal.completed.filter(isVisible).map(toCard)
    };
  }

  function renderJournalUI() {
    const data = buildJournalData();
    if (ui && typeof ui.renderJournal === 'function') {
      ui.renderJournal(data);
    }
  }

  function renderMainQuestUI() {
    renderJournalUI();
  }

  function ensureAutoTrack(questId) {
    if (!questId) return;
    if (!trackedQuestId && !manualUntrack) {
      trackedQuestId = questId;
    }
  }

  function notify() {
    const journal = buildJournalData();
    for (const cb of listeners) {
      cb({
        state,
        collectedCount,
        targetCount,
        collectedFlowerIds: Array.from(collectedFlowerIds),
        rewardClaimed,
        deliveredAt,
        foxCompletedAt,
        trackedQuestId,
        manualUntrack,
        completedDialogues: Array.from(completedDialogues),
        seenHints: Array.from(seenHints),
        storyFlags: Array.from(storyFlags),
        discoveredClues: Array.from(discoveredClues),
        triggeredQuestHooks: Array.from(triggeredQuestHooks),
        mainQuests: {
          [LIGHTHOUSE_QUEST_DATA.id]: getLighthouseQuestSnapshot()
        },
        journal
      });
    }
  }

  function getQuestDef(questId = QUEST_DATA.id) {
    return QUEST_REGISTRY[questId] || QUEST_DATA;
  }

  // 보상 아이템 안전 지급 (중복 지급 원천 차단)
  function grantRewardsOnce(questDef) {
    if (rewardClaimed) return [];

    const granted = [];
    const rewards = Array.isArray(questDef.rewards) && questDef.rewards.length > 0
      ? questDef.rewards
      : questDef.reward
        ? [{ itemId: questDef.reward.id, count: questDef.reward.count || 1, ...questDef.reward }]
        : [];

    for (const r of rewards) {
      const itemId = r.itemId || r.id;
      const count = Math.max(1, Math.floor(Number(r.count) || 1));
      const rewardSourceId = `quest_reward_${questDef.id}_${itemId}`;
      if (inventorySystem && typeof inventorySystem.addItem === 'function') {
        inventorySystem.addItem(itemId, count, { sourceId: rewardSourceId });
      }
      granted.push({ ...r, itemId, count });
    }

    rewardClaimed = true;
    state = QuestState.COMPLETED;
    if (!foxCompletedAt) foxCompletedAt = Date.now();
    if (trackedQuestId === questDef.id) {
      trackedQuestId = null;
    }

    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem('littleday_quest_completed', '1');
        localStorage.setItem('littleday_quest_reward_claimed', '1');
        for (const r of granted) {
          localStorage.setItem(`littleday_item_${r.itemId}`, String(inventorySystem?.getItemCount?.(r.itemId) || r.count));
        }
      }
    } catch (e) {}

    renderJournalUI();
    notify();
    return granted;
  }

  const system = {
    ui,
    getState() {
      return state;
    },
    getCollectedCount() {
      return collectedCount;
    },
    getTargetCount() {
      return targetCount;
    },
    isRewardClaimed() {
      return rewardClaimed;
    },
    getInventoryCount(itemId = 'pink_flower') {
      if (inventorySystem && typeof inventorySystem.getItemCount === 'function') {
        return inventorySystem.getItemCount(itemId);
      }
      return collectedCount;
    },

    // 1 -> 2. 퀘스트 시작 (진행 전 -> 아이템 수집 중)
    startQuest() {
      if (state !== QuestState.NOT_STARTED) return false;
      state = QuestState.IN_PROGRESS;
      collectedCount = 0;
      collectedFlowerIds.clear();
      rewardClaimed = false;
      ensureAutoTrack(QUEST_DATA.id);
      renderJournalUI();
      ui.showToast('새 퀘스트 수락: 폭시의 작은 부탁', '🌸', 2600);
      notify();
      return true;
    },

    // 2 -> 3. 꽃 수집 (3개 수집 완료 시 '아이템 전달 가능' 상태로 전환)
    collectFlower(flower) {
      if (state !== QuestState.IN_PROGRESS) return false;
      if (flower.id && collectedFlowerIds.has(flower.id)) return false;
      if (!flower.collect()) return false;

      if (flower.id) {
        collectedFlowerIds.add(flower.id);
      }
      collectedCount = Math.min(targetCount, collectedCount + 1);

      // 인벤토리에 분홍색 꽃 자동 추가 (sourceId로 중복 추가 방지)
      if (inventorySystem && typeof inventorySystem.addItem === 'function') {
        const collectibleItemId = flower.type || 'pink_flower';
        inventorySystem.addItem(collectibleItemId, 1, { sourceId: flower.id || null });
      }

      if (collectedCount >= targetCount) {
        state = QuestState.READY_TO_COMPLETE;
        renderJournalUI();
        ui.showToast('분홍색 꽃 3개 수집 완료! 폭시에게 전달해 보세요! 🌸', '✨', 3000);
      } else {
        ui.showCollectToast(collectedCount, targetCount);
        renderJournalUI();
      }

      notify();
      return true;
    },

    // 확장 가능한 요구 아이템 보유 수량 검증
    getRequirementStatus(questId = QUEST_DATA.id) {
      const questDef = getQuestDef(questId);
      const reqList = Array.isArray(questDef.requirements) ? questDef.requirements : [];
      const evaluated = reqList.map((req) => {
        const owned = this.getInventoryCount(req.itemId);
        return {
          ...req,
          owned,
          satisfied: owned >= req.count
        };
      });
      const missing = evaluated.filter((r) => !r.satisfied);
      return {
        quest: questDef,
        canDeliver:
          state === QuestState.READY_TO_COMPLETE &&
          !rewardClaimed &&
          missing.length === 0,
        requirements: evaluated,
        missing
      };
    },

    // 3 -> 4 -> 5. NPC 아이템 전달 실행: 보유 검증 → 인벤토리 차감 → 전달 완료 → 보상 1회 지급 완료
    deliverQuestItems(questId = QUEST_DATA.id) {
      const questDef = getQuestDef(questId);

      if (state === QuestState.DELIVERED || state === QuestState.COMPLETED || rewardClaimed) {
        return { ok: false, reason: 'already_completed', quest: questDef };
      }

      const status = this.getRequirementStatus(questId);
      if (status.missing.length > 0) {
        return { ok: false, reason: 'insufficient_items', quest: questDef, missing: status.missing };
      }
      if (state !== QuestState.READY_TO_COMPLETE) {
        return { ok: false, reason: 'invalid_state', quest: questDef };
      }

      // 1) 인벤토리에서 요구 아이템 차감 (NPC 전달 인터페이스 재사용)
      for (const req of status.requirements) {
        if (inventorySystem && typeof inventorySystem.deliverItemToNpc === 'function') {
          const ok = inventorySystem.deliverItemToNpc(questDef.deliveryNpcId, req.itemId, req.count, {
            consume: true
          });
          if (!ok) {
            return { ok: false, reason: 'insufficient_items', quest: questDef, missing: [req] };
          }
        }
      }

      // 2) 상태: 전달 완료 (DELIVERED)
      state = QuestState.DELIVERED;
      deliveredAt = Date.now();
      completedDialogues.add('fox:quest_complete');
      renderJournalUI();
      notify();

      // 3) 보상 지급 (반짝이는 조개 1개, 중복 지급 원천 차단) -> 보상 지급 완료 (COMPLETED)
      const rewards = grantRewardsOnce(questDef);

      return {
        ok: true,
        quest: questDef,
        delivered: status.requirements,
        rewards
      };
    },

    // 기존 completeQuest 호출 하위 호환 (중복 지급 방지 유지)
    completeQuest(playerCharacter = null, onDone = null) {
      if (state === QuestState.COMPLETED && rewardClaimed) {
        return false;
      }
      if (
        state !== QuestState.IN_PROGRESS &&
        state !== QuestState.READY_TO_COMPLETE &&
        state !== QuestState.DELIVERED &&
        state !== QuestState.COMPLETED
      ) {
        return false;
      }

      const questDef = getQuestDef(QUEST_DATA.id);
      const granted = grantRewardsOnce(questDef);
      const mainReward = granted[0] || questDef.reward;
      ui.showRewardModal(
        {
          title: questDef.title,
          subtitle: '폭시에게 분홍색 꽃 3개를 전달했습니다!',
          ...mainReward
        },
        () => {
          if (onDone) onDone();
        }
      );
      return true;
    },

    // 폭시 전용 대사 배열 동적 생성 (하위 호환 유지)
    getFoxDialogues() {
      const currentFlowers = this.getInventoryCount('pink_flower');
      if (state === QuestState.NOT_STARTED) {
        return QUEST_DATA.dialogues.not_started;
      } else if (state === QuestState.IN_PROGRESS) {
        return QUEST_DATA.dialogues.in_progress(currentFlowers, targetCount);
      } else if (state === QuestState.READY_TO_COMPLETE) {
        return QUEST_DATA.dialogues.ready_to_complete;
      } else {
        return QUEST_DATA.dialogues.completed;
      }
    },

    // --- NPC 대화 상태 및 퀘스트 연동 구조 ---
    hasCompletedDialogue(npcId, period = 'day') {
      if (!npcId) return false;
      return completedDialogues.has(`${npcId}:${period}`);
    },
    hasMetNpc(npcId) {
      if (!npcId) return false;
      return completedDialogues.has(`${npcId}:day`) || completedDialogues.has(`${npcId}:night`);
    },
    hasSeenHint(hintId) {
      if (!hintId) return false;
      return seenHints.has(hintId);
    },
    getSeenHints() {
      return Array.from(seenHints);
    },
    markHintSeen(hintId) {
      if (!hintId || seenHints.has(hintId)) return false;
      seenHints.add(hintId);
      notify();
      return true;
    },
    // 집 문을 열 수 있는지 (신분증 퀘스트 완료 시 받는 집 열쇠)
    hasHouseKey() {
      return storyFlags.has(ID_CARD_STORY_FLAGS.HOUSE_KEY);
    },
    hasStoryFlag(flag) {
      if (!flag) return false;
      return storyFlags.has(flag);
    },
    getStoryFlags() {
      return Array.from(storyFlags);
    },
    setStoryFlag(flag, enabled = true) {
      if (!flag) return false;
      const changed = enabled ? !storyFlags.has(flag) : storyFlags.has(flag);
      if (!changed) return false;
      if (enabled) storyFlags.add(flag);
      else storyFlags.delete(flag);
      notify();
      return true;
    },
    hasSeenFoxCompletion() {
      return completedDialogues.has('fox:quest_complete');
    },
    getCompletedDialogues() {
      return Array.from(completedDialogues);
    },
    hasDiscoveredClue(clueId) {
      return discoveredClues.has(clueId);
    },
    getDiscoveredClues() {
      return Array.from(discoveredClues);
    },
    recordClue(clueId, title = null) {
      if (!clueId) return false;
      if (discoveredClues.has(clueId)) return false;
      discoveredClues.add(clueId);
      notify();
      return true;
    },
    // --- 퀘스트 저널 및 추적 관리 API ---
    getJournalData() {
      return buildJournalData();
    },
    getNoticeBoardData() {
      return buildNoticeBoardData();
    },
    getTrackedQuestId() {
      return trackedQuestId;
    },
    getTrackedQuest() {
      return buildJournalData().trackedQuest;
    },
    trackQuest(questId) {
      if (!questId) return false;
      const data = buildJournalData();
      const target = [...data.main, ...data.sub].find((q) => q.id === questId);
      if (!target) return false;
      trackedQuestId = questId;
      manualUntrack = false;
      renderJournalUI();
      notify();
      return true;
    },
    untrackQuest() {
      if (trackedQuestId === null && manualUntrack) return false;
      trackedQuestId = null;
      manualUntrack = true;
      renderJournalUI();
      notify();
      return true;
    },
    toggleTrackQuest(questId) {
      if (!questId) return false;
      if (trackedQuestId === questId) {
        return this.untrackQuest();
      }
      return this.trackQuest(questId);
    },

    // --- 메인 퀘스트('사라진 등대의 비밀') 관리 API ---
    startLighthouseQuest(showNotice = true) {
      const q = mainQuests[LIGHTHOUSE_QUEST_DATA.id];
      if (q.active) return false;
      q.active = true;
      ensureAutoTrack(LIGHTHOUSE_QUEST_DATA.id);
      renderJournalUI();
      if (showNotice) {
        ui.showToast('새 메인 퀘스트: 사라진 등대의 비밀 🏛️', '🏛️', 3000);
      }
      notify();
      return true;
    },
    getLighthouseQuestState() {
      return getLighthouseQuestSnapshot();
    },
    syncLighthouseQuest(progress = {}) {
      const q = mainQuests[LIGHTHOUSE_QUEST_DATA.id];
      const wasActive = q.active;
      const wasCompleted = q.completed;
      const prevStepsKey = q.completedSteps.join(',');
      const prevClueCount = q.discoveredClueCount;

      if (progress.active) q.active = true;

      const stepSet = new Set(q.completedSteps);
      if (progress.explored) stepSet.add('explore_lighthouse');
      if (progress.cluesFound) {
        stepSet.add('explore_lighthouse');
        stepSet.add('find_clues');
      }
      if (progress.deviceInspected) {
        stepSet.add('explore_lighthouse');
        stepSet.add('inspect_device');
      }
      if (progress.puzzleSolved) {
        stepSet.add('explore_lighthouse');
        stepSet.add('find_clues');
        stepSet.add('inspect_device');
        stepSet.add('solve_puzzle');
      }
      if (progress.rewardClaimed) {
        stepSet.add('explore_lighthouse');
        stepSet.add('find_clues');
        stepSet.add('inspect_device');
        stepSet.add('solve_puzzle');
        stepSet.add('obtain_log');
        q.completed = true;
        if (!q.completedAt) q.completedAt = Date.now();
        if (trackedQuestId === LIGHTHOUSE_QUEST_DATA.id) {
          trackedQuestId = null;
        }
      }

      // 정의된 순서대로 정렬
      q.completedSteps = LIGHTHOUSE_QUEST_DATA.steps
        .map((s) => s.id)
        .filter((id) => stepSet.has(id));

      if (typeof progress.discoveredClueCount === 'number') {
        q.discoveredClueCount = progress.discoveredClueCount;
      }
      if (typeof progress.totalClues === 'number') {
        q.totalClues = progress.totalClues;
      }

      if (!wasActive && q.active && !q.completed) {
        ensureAutoTrack(LIGHTHOUSE_QUEST_DATA.id);
      }

      const changed =
        wasActive !== q.active ||
        wasCompleted !== q.completed ||
        prevStepsKey !== q.completedSteps.join(',') ||
        prevClueCount !== q.discoveredClueCount;

      if (q.active || changed) {
        renderJournalUI();
      }
      if (changed) {
        notify();
      }
      return changed;
    },
    getTriggeredQuestHooks() {
      return Array.from(triggeredQuestHooks);
    },
    registerQuestHook(hookId, handler) {
      if (!hookId || typeof handler !== 'function') return;
      questHookHandlers.set(hookId, handler);
    },
    onNpcDialogueCompleted(npcId, result = {}, context = {}) {
      if (!npcId) return;
      const period = result.period || (context.isNight ? 'night' : 'day');
      const key = `${npcId}:${period}`;
      let changed = false;

      if (!completedDialogues.has(key)) {
        completedDialogues.add(key);
        changed = true;
      }

      const clues = Array.isArray(result.discoveredClues) ? result.discoveredClues : [];
      for (const clue of clues) {
        if (clue && clue.id && !discoveredClues.has(clue.id)) {
          discoveredClues.add(clue.id);
          changed = true;
          if (clue.title) {
            ui.showToast(`밤의 단서 기록: ${clue.title}`, '🌙', 3000);
          }
        }
      }

      const hooks = Array.isArray(result.triggeredQuestHooks) ? result.triggeredQuestHooks : [];
      for (const hookId of hooks) {
        if (!hookId) continue;
        if (!triggeredQuestHooks.has(hookId)) {
          triggeredQuestHooks.add(hookId);
          changed = true;
        }
        const handler = questHookHandlers.get(hookId);
        if (typeof handler === 'function') {
          handler({ npcId, period, result, player: context.player, npc: context.npc });
        }
      }

      if (changed) {
        notify();
      }
    },
    // NPC 머리 위 말풍선 상태 결정 ('quest' | 'night' | 'talk')
    getNpcIndicatorType(npcId, isNight = false) {
      if (npcId === 'otter' && getIdCardQuestProgress(storyFlags).readyToComplete) {
        return 'quest';
      }
      if (npcId === 'fox' && state === QuestState.READY_TO_COMPLETE) {
        return 'quest';
      }
      if (isNight) {
        return !completedDialogues.has(`${npcId}:night`) ? 'night' : 'talk';
      }
      if (npcId === 'fox' && state === QuestState.NOT_STARTED) {
        return 'quest';
      }
      return 'talk';
    },

    onStateChange(callback) {
      listeners.add(callback);
      return () => listeners.delete(callback);
    },
    getStateData() {
      const lq = mainQuests[LIGHTHOUSE_QUEST_DATA.id];
      return {
        id: QUEST_DATA.id,
        state,
        collectedCount,
        collectedFlowerIds: Array.from(collectedFlowerIds),
        rewardClaimed: Boolean(rewardClaimed || state === QuestState.COMPLETED),
        deliveredAt,
        foxCompletedAt,
        trackedQuestId,
        manualUntrack,
        completedDialogues: Array.from(completedDialogues),
        seenHints: Array.from(seenHints),
        storyFlags: Array.from(storyFlags),
        // 집 문 잠금이 생긴 뒤의 저장 데이터라는 표시 (없으면 옛 저장 → 열쇠 자동 지급)
        houseKeyLock: true,
        discoveredClues: Array.from(discoveredClues),
        triggeredQuestHooks: Array.from(triggeredQuestHooks),
        mainQuests: {
          [LIGHTHOUSE_QUEST_DATA.id]: {
            id: lq.id,
            active: Boolean(lq.active),
            completed: Boolean(lq.completed),
            completedSteps: [...lq.completedSteps],
            discoveredClueCount: lq.discoveredClueCount || 0,
            totalClues: lq.totalClues || 4,
            completedAt: lq.completedAt || null
          }
        }
      };
    },
    restore(savedData) {
      if (!savedData) return;

      if (savedData.state) {
        state = savedData.state;
        collectedCount = Math.max(0, Math.min(targetCount, Number(savedData.collectedCount) || 0));
        collectedFlowerIds = new Set(Array.isArray(savedData.collectedFlowerIds) ? savedData.collectedFlowerIds : []);
        deliveredAt = savedData.deliveredAt || null;
        foxCompletedAt = savedData.foxCompletedAt || deliveredAt || null;
        rewardClaimed = Boolean(
          savedData.rewardClaimed ||
          state === QuestState.COMPLETED ||
          (typeof localStorage !== 'undefined' && localStorage.getItem('littleday_quest_reward_claimed') === '1')
        );

        if (collectedCount > 0 && collectedFlowerIds.size === 0) {
          for (let i = 1; i <= collectedCount; i++) {
            collectedFlowerIds.add(`flower_${i}`);
          }
        }

        // 전달 완료 직후 중단된 저장 데이터가 있다면 안전하게 보상 1회 지급 후 완료 처리
        if (state === QuestState.DELIVERED && !rewardClaimed) {
          grantRewardsOnce(QUEST_DATA);
        }
      }

      if (Array.isArray(savedData.completedDialogues)) {
        completedDialogues = new Set(savedData.completedDialogues);
      }
      if (Array.isArray(savedData.seenHints)) {
        seenHints = new Set(savedData.seenHints);
      } else {
        seenHints = new Set();
      }
      if (Array.isArray(savedData.storyFlags)) {
        storyFlags = new Set(savedData.storyFlags);
      } else {
        storyFlags = new Set();
      }
      // 집 문 잠금 전에 만들어진 저장 데이터(이미 집을 쓰던 사람)이거나 신분증을 이미 받았다면 열쇠를 보장
      if (!savedData.houseKeyLock || storyFlags.has(ID_CARD_STORY_FLAGS.COMPLETED)) {
        grantHouseKey();
      }
      if (Array.isArray(savedData.discoveredClues)) {
        discoveredClues = new Set(savedData.discoveredClues);
      }
      if (Array.isArray(savedData.triggeredQuestHooks)) {
        triggeredQuestHooks = new Set(savedData.triggeredQuestHooks);
      }

      if (savedData.mainQuests && savedData.mainQuests[LIGHTHOUSE_QUEST_DATA.id]) {
        const savedLq = savedData.mainQuests[LIGHTHOUSE_QUEST_DATA.id];
        const lq = mainQuests[LIGHTHOUSE_QUEST_DATA.id];
        lq.active = Boolean(savedLq.active);
        lq.completed = Boolean(savedLq.completed);
        lq.completedSteps = Array.isArray(savedLq.completedSteps) ? [...savedLq.completedSteps] : [];
        lq.discoveredClueCount = Math.max(0, Number(savedLq.discoveredClueCount) || 0);
        lq.totalClues = Math.max(1, Number(savedLq.totalClues) || 4);
        lq.completedAt = savedLq.completedAt || null;
      }

      // 추적 퀘스트 상태 복원 (기존 세이브 하위 호환: trackedQuestId 미저장 시 진행 중인 첫 퀘스트 자동 선택)
      if ('trackedQuestId' in savedData) {
        trackedQuestId = savedData.trackedQuestId || null;
        manualUntrack = Boolean(savedData.manualUntrack);
      } else {
        manualUntrack = false;
        const snapshot = buildJournalData();
        const firstActive = snapshot.main[0] || snapshot.sub[0] || null;
        trackedQuestId = firstActive ? firstActive.id : null;
      }

      renderJournalUI();
      notify();
    },
    isFlowerCollected(flowerId) {
      return collectedFlowerIds.has(flowerId);
    },
    getCollectedFlowerIds() {
      return Array.from(collectedFlowerIds);
    }
  };

  // 기본 내장 퀘스트 훅 바인딩
  system.registerQuestHook(DIALOGUE_QUEST_HOOKS.START_FOX_FLOWER, () => {
    if (state === QuestState.NOT_STARTED) {
      system.startQuest();
    }
  });
  system.registerQuestHook('ack_fox_completion', () => {
    completedDialogues.add('fox:quest_complete');
  });

  // 임시 신분증 발급 메인 퀘스트 훅 바인딩
  const recordIdCardStamp = (stampFlag) => {
    if (
      !storyFlags.has(ID_CARD_STORY_FLAGS.STARTED) ||
      storyFlags.has(ID_CARD_STORY_FLAGS.COMPLETED) ||
      storyFlags.has(stampFlag)
    ) {
      return;
    }
    storyFlags.add(stampFlag);
    const { stampCount } = getIdCardQuestProgress(storyFlags);
    renderJournalUI();
    ui.showToast(`확인 도장 (${stampCount}/${ID_CARD_QUEST_DATA.targetStamps})`, '🪪', 2600);
    notify();
  };

  system.registerQuestHook(ID_CARD_QUEST_HOOKS.START, () => {
    if (
      storyFlags.has(ID_CARD_STORY_FLAGS.STARTED) ||
      storyFlags.has(ID_CARD_STORY_FLAGS.COMPLETED)
    ) {
      return;
    }
    storyFlags.add(ID_CARD_STORY_FLAGS.STARTED);
    ensureAutoTrack(ID_CARD_QUEST_DATA.id);
    renderJournalUI();
    ui.showToast('새 퀘스트: 임시 신분증 발급', '🪪', 2800);
    notify();
  });

  system.registerQuestHook(ID_CARD_QUEST_HOOKS.STAMP_RABBIT, () => {
    recordIdCardStamp(ID_CARD_STORY_FLAGS.STAMP_RABBIT);
  });

  system.registerQuestHook(ID_CARD_QUEST_HOOKS.STAMP_FOX, () => {
    recordIdCardStamp(ID_CARD_STORY_FLAGS.STAMP_FOX);
  });

  system.registerQuestHook(ID_CARD_QUEST_HOOKS.COMPLETE, () => {
    if (storyFlags.has(ID_CARD_STORY_FLAGS.COMPLETED)) return;
    storyFlags.add(ID_CARD_STORY_FLAGS.STARTED);
    storyFlags.add(ID_CARD_STORY_FLAGS.COMPLETED);
    if (inventorySystem && typeof inventorySystem.addItem === 'function') {
      inventorySystem.addItem('temp_id_card', 1, { sourceId: 'quest_reward_temp_id_card' });
    }
    grantHouseKey();
    if (trackedQuestId === ID_CARD_QUEST_DATA.id) {
      trackedQuestId = null;
    }
    renderJournalUI();
    ui.showToast('퀘스트 완료: 임시 신분증 + 집 열쇠를 받았어요! 🪪🔑', '🔑', 3600);
    notify();
  });

  // 저널 UI와 추적/열기 핸들러 바인딩 및 초기 HUD 렌더링
  if (ui && typeof ui.bindJournalHandlers === 'function') {
    ui.bindJournalHandlers({
      onToggleTrack: (questId) => system.toggleTrackQuest(questId),
      onUntrack: () => system.untrackQuest()
    });
  }
  renderJournalUI();

  return system;
}
