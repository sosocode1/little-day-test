// LITTLE DAY 통합 세이브 & 로드 시스템 (Unified Save & Load System)
// - 플레이어 위치, 구역, 외형 커스터마이징, 장착 슬롯, 인벤토리, 퀘스트, 지역 해금 상태 통합 관리
// - 단일 데이터 구조 관리 및 localStorage 기반 자동 영구 저장
// - 기존 개별 localStorage 데이터 마이그레이션 및 하위 호환성 완벽 지원
// - 데이터 버전 관리 및 손상 시 안전한 기본값 폴백

import { isBlocked, isInsideBoundary } from './collision.js';
import { isAreaOpen } from '../data/areaAccess.js';

const SAVE_KEY = 'littleday_save_data';
const CURRENT_VERSION = 1;

// 저장 멈춤 스위치: 로그인으로 계정 기록을 내려받고 새로고침할 때, 지금 화면의 기록이 덮어쓰지 않게 함
let savingLocked = false;
export function lockSaving() {
  savingLocked = true;
}

export function loadSavedData() {
  try {
    if (typeof localStorage === 'undefined') return null;
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === 'object') {
      return parsed;
    }
  } catch (e) {
    console.warn('[SaveSystem] Corrupted save data, falling back to defaults:', e);
  }
  return null;
}

export function createSaveSystem({
  player,
  charType = 'female',
  areaManager,
  questSystem,
  inventorySystem,
  timeSystem,
  moonflowerEvent,
  flowerManager,
  weatherSystem = null,
  lighthousePuzzleSystem = null
}) {
  const normalizedCharType = charType === 'male' ? 'male' : 'female';
  let saveTimer = null;

  // 기존 개별 localStorage 키 마이그레이션 헬퍼
  function migrateLegacyData() {
    const legacy = {
      unlockedAreas: ['village', 'forest'],
      visitedAreas: ['village'],
      moonflowerDone: false,
      collectibles: {},
      guideSeen: false
    };

    try {
      if (typeof localStorage === 'undefined') return legacy;

      // 1. 달빛 꽃 이벤트 완료 여부
      if (localStorage.getItem('littleday_event_moonflower_done') === '1') {
        legacy.moonflowerDone = true;
      }

      // 2. 조작 가이드 열람 여부
      if (localStorage.getItem('littleday_guide_seen') === '1') {
        legacy.guideSeen = true;
      }

      // 3. 지역 해금 및 방문 상태
      for (const areaId of ['village', 'forest', 'moonlight_island', 'old_mansion']) {
        if (localStorage.getItem(`littleday_area_unlocked_${areaId}`) === '1') {
          if (!legacy.unlockedAreas.includes(areaId)) {
            legacy.unlockedAreas.push(areaId);
          }
        }
        if (localStorage.getItem(`littleday_area_visited_${areaId}`) === '1') {
          if (!legacy.visitedAreas.includes(areaId)) {
            legacy.visitedAreas.push(areaId);
          }
        }
      }

      // 4. 수집품 채집 상태
      for (const colId of ['forest_dew_mushroom', 'whisper_mint_herb']) {
        if (localStorage.getItem(`littleday_item_${colId}`) === '1') {
          legacy.collectibles[colId] = true;
        }
      }

      // 5. 퀘스트 완료 및 보상 아이템 상태
      if (localStorage.getItem('littleday_quest_completed') === '1') {
        legacy.questCompleted = true;
      }
      if (
        localStorage.getItem('littleday_item_moonlight_brooch') === '1' ||
        localStorage.getItem('littleday_quest_reward_claimed') === '1'
      ) {
        legacy.rewardClaimed = true;
      }
    } catch (e) {
      console.warn('[SaveSystem] Error reading legacy storage:', e);
    }

    return legacy;
  }

  // 통합 세이브 데이터 추출
  function collectSaveData() {
    // 1. 플레이어 위치 및 현재 지역
    const currentAreaId = areaManager ? areaManager.getCurrentAreaId() : 'village';
    const playerPos = player ? {
      x: Number(player.position.x.toFixed(3)),
      y: Number(player.position.y.toFixed(3)),
      z: Number(player.position.z.toFixed(3))
    } : { x: 0, y: 0, z: 11 };
    const playerRotY = player ? Number(player.rotation.y.toFixed(3)) : 0;

    // 2. 캐릭터 외형 커스터마이징 정보
    let appearance = null;
    if (player && typeof player.getAppearance === 'function') {
      appearance = player.getAppearance();
    } else if (player?.userData?.character?.getAppearance) {
      appearance = player.userData.character.getAppearance();
    }

    // 3. 인벤토리 및 장착 상태
    const invData = inventorySystem && typeof inventorySystem.getStateData === 'function'
      ? inventorySystem.getStateData()
      : { acquiredItemIds: [], equipped: {} };

    // 4. 퀘스트 상태
    const questData = questSystem && typeof questSystem.getStateData === 'function'
      ? questSystem.getStateData()
      : { id: 'fox_pink_flower', state: 'NOT_STARTED', collectedCount: 0, rewardClaimed: false };

    // 5. 월드 및 이벤트 상태
    const legacy = migrateLegacyData();
    const unlockedAreas = areaManager && typeof areaManager.getUnlockedAreas === 'function'
      ? areaManager.getUnlockedAreas()
      : legacy.unlockedAreas;

    const visitedAreas = areaManager && typeof areaManager.getVisitedAreas === 'function'
      ? areaManager.getVisitedAreas()
      : legacy.visitedAreas;

    const moonflowerDone = moonflowerEvent && typeof moonflowerEvent.isCompleted === 'function'
      ? moonflowerEvent.isCompleted()
      : legacy.moonflowerDone;

    // 6. 시간 상태
    const timeData = timeSystem ? {
      mode: timeSystem.getMode(),
      currentTime: Number(timeSystem.getTime().toFixed(4)),
      day: typeof timeSystem.getDay === 'function' ? timeSystem.getDay() : 1
    } : { mode: 'auto', currentTime: 12, day: 1 };

    return {
      version: CURRENT_VERSION,
      timestamp: Date.now(),
      player: {
        charType: normalizedCharType,
        areaId: currentAreaId,
        position: playerPos,
        rotationY: playerRotY
      },
      appearance: appearance ? {
        hairStyle: appearance.hairStyle,
        hair: appearance.hair,
        hairAccent: appearance.hairAccent,
        skin: appearance.skin,
        eyeColor: appearance.eyeColor,
        eyeStyle: appearance.eyeStyle,
        expression: appearance.expression,
        hatVisible: appearance.hatVisible !== false,
        bagVisible: appearance.bagVisible !== false
      } : null,
      inventory: invData,
      quest: questData,
      world: {
        unlockedAreas,
        visitedAreas,
        moonflowerDone,
        collectibles: legacy.collectibles
      },
      time: timeData,
      weather: weatherSystem && typeof weatherSystem.exportData === 'function'
        ? weatherSystem.exportData()
        : null,
      lighthousePuzzle: lighthousePuzzleSystem && typeof lighthousePuzzleSystem.getStateData === 'function'
        ? lighthousePuzzleSystem.getStateData()
        : null
    };
  }

  // 저장 실행 (디바운스 지원)
  function save(immediate = false) {
    if (immediate) {
      if (saveTimer) {
        clearTimeout(saveTimer);
        saveTimer = null;
      }
      doSave();
    } else {
      if (saveTimer) clearTimeout(saveTimer);
      saveTimer = setTimeout(doSave, 300);
    }
  }

  function doSave() {
    try {
      if (savingLocked) return false;
      if (typeof localStorage === 'undefined') return false;
      const data = collectSaveData();
      localStorage.setItem(SAVE_KEY, JSON.stringify(data));

      // 기존 개별 키 동기화 유지 (하위 호환성)
      if (data.world?.moonflowerDone) {
        localStorage.setItem('littleday_event_moonflower_done', '1');
      }
      if (data.quest?.state === 'COMPLETED' || data.quest?.rewardClaimed) {
        localStorage.setItem('littleday_quest_completed', '1');
        localStorage.setItem('littleday_quest_reward_claimed', '1');
      }
      if (
        Array.isArray(data.inventory?.acquiredItemIds) &&
        data.inventory.acquiredItemIds.includes('moonlight_brooch')
      ) {
        localStorage.setItem('littleday_item_moonlight_brooch', '1');
      }
      if (Array.isArray(data.world?.unlockedAreas)) {
        for (const id of data.world.unlockedAreas) {
          localStorage.setItem(`littleday_area_unlocked_${id}`, '1');
        }
      }
      if (Array.isArray(data.world?.visitedAreas)) {
        for (const id of data.world.visitedAreas) {
          localStorage.setItem(`littleday_area_visited_${id}`, '1');
        }
      }
      // 저장 완료 알림 (로그인한 경우 클라우드 저장이 이 신호를 듣고 계정에도 올림)
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new Event('littleday:saved'));
      }
      return true;
    } catch (e) {
      console.warn('[SaveSystem] Save failed:', e);
      return false;
    }
  }

  // 저장 데이터 로드
  function load() {
    try {
      if (typeof localStorage === 'undefined') return null;
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') {
        return parsed;
      }
    } catch (e) {
      console.warn('[SaveSystem] Corrupted save data, falling back to defaults:', e);
    }
    return null;
  }

  // 저장 데이터 복원 실행
  async function restore(savedData = null) {
    const data = savedData || load();
    if (!data) return false;

    try {
      // 1. 외형 커스터마이징 복원
      if (data.appearance && player) {
        if (typeof player.setAppearance === 'function') {
          player.setAppearance({
            hairStyle: data.appearance.hairStyle,
            hairColor: data.appearance.hair,
            hairAccent: data.appearance.hairAccent,
            skinColor: data.appearance.skin,
            eyeColor: data.appearance.eyeColor,
            eyeStyle: data.appearance.eyeStyle,
            expression: data.appearance.expression,
            hatVisible: data.appearance.hatVisible,
            bagVisible: data.appearance.bagVisible
          });
        }
      }

      // 2. 인벤토리 및 착용 장비 복원
      if (data.inventory && inventorySystem && typeof inventorySystem.restore === 'function') {
        inventorySystem.restore(data.inventory);
      }

      // 3. 퀘스트 상태 복원 및 수집품 인벤토리 수량 일관성 동기화 (전달 전 상태에서만 꽃 수량 보정)
      if (data.quest && questSystem && typeof questSystem.restore === 'function') {
        questSystem.restore(data.quest);
        const restoredFlowerIds =
          typeof questSystem.getCollectedFlowerIds === 'function' ? questSystem.getCollectedFlowerIds() : [];
        if (flowerManager && typeof flowerManager.syncCollected === 'function') {
          flowerManager.syncCollected(restoredFlowerIds);
        }
        const qState = typeof questSystem.getState === 'function' ? questSystem.getState() : null;
        if (
          inventorySystem &&
          typeof inventorySystem.syncCollectibleSources === 'function' &&
          restoredFlowerIds.length > 0 &&
          (qState === 'IN_PROGRESS' || qState === 'READY_TO_COMPLETE')
        ) {
          inventorySystem.syncCollectibleSources('pink_flower', restoredFlowerIds);
        }
      }

      // 3-B. 오래된 등대 퍼즐 및 단서 상태 복원 (지역 이동 전 복원하여 3D 시각 상태 즉시 동기화)
      if (data.lighthousePuzzle && lighthousePuzzleSystem && typeof lighthousePuzzleSystem.restore === 'function') {
        lighthousePuzzleSystem.restore(data.lighthousePuzzle);
      }

      // 4. 지역 해금 및 방문 상태 복원
      if (data.world?.unlockedAreas && areaManager && typeof areaManager.restoreUnlockedAreas === 'function') {
        areaManager.restoreUnlockedAreas(data.world.unlockedAreas);
      }
      if (data.world?.visitedAreas && areaManager && typeof areaManager.restoreVisitedAreas === 'function') {
        areaManager.restoreVisitedAreas(data.world.visitedAreas);
      }

      // 5. 달빛 꽃 이벤트 완료 상태 복원
      if (data.world?.moonflowerDone && moonflowerEvent && typeof moonflowerEvent.setCompleted === 'function') {
        moonflowerEvent.setCompleted(true);
      }

      // 6. 플레이어 위치 및 지역 복원
      if (data.player && areaManager) {
        const savedAreaId = data.player.areaId || 'village';
        const savedPos = data.player.position;
        const savedRotY = data.player.rotationY || 0;

        if (savedAreaId !== 'village') {
          if (!isAreaOpen(savedAreaId)) {
            // 닫힌 지역에 저장되어 있던 경우: 잠금 토스트 없이 마을 기본 시작 위치(부두 spawn)에서 시작
            const villageArea = typeof areaManager.getArea === 'function' ? areaManager.getArea('village') : null;
            if (villageArea?.spawn && player) {
              player.position.copy(villageArea.spawn);
              player.rotation.y = Math.PI;
            }
          } else {
            // 마을 이외의 열린 지역(예: 내 집 실내)으로 시작 복원
            await areaManager.travelTo(savedAreaId, savedPos, savedRotY);
          }
        } else if (savedPos && player) {
          // 예전 배치에서 저장된 위치가 새 건물·울타리 안이거나 바다 위라면 부두(spawn)로 안전하게 이동
          const villageArea = typeof areaManager.getArea === 'function' ? areaManager.getArea('village') : null;
          const villageColliders = villageArea?.colliders || areaManager.getActiveColliders?.() || [];
          const villageBoundary = areaManager.getActiveBoundary?.();
          const safeMargin = 0.35;
          const isInvalidOrBlocked =
            !Number.isFinite(savedPos.x) ||
            !Number.isFinite(savedPos.z) ||
            !isInsideBoundary(savedPos.x, savedPos.z, safeMargin, villageBoundary) ||
            isBlocked(savedPos.x, savedPos.z, safeMargin, villageColliders);

          if (isInvalidOrBlocked && villageArea?.spawn) {
            player.position.copy(villageArea.spawn);
            player.rotation.y = Math.PI;
            save(true);
          } else {
            player.position.set(savedPos.x, savedPos.y || 0, savedPos.z);
            player.rotation.y = savedRotY;
          }
        }
      }

      // 7. 게임 시간 상태 복원 (수동 시간 및 자동 모드 완벽 복원)
      if (data.time && timeSystem && typeof timeSystem.restore === 'function') {
        timeSystem.restore(data.time);
      }

      // 8. 날씨 상태 복원
      if (data.weather && weatherSystem && typeof weatherSystem.restore === 'function') {
        weatherSystem.restore(data.weather);
      }

      return true;
    } catch (e) {
      console.warn('[SaveSystem] Restore error:', e);
      return false;
    }
  }

  // 브라우저 닫기/새로고침 시 즉시 저장
  if (typeof window !== 'undefined') {
    window.addEventListener('beforeunload', () => save(true));
    window.addEventListener('pagehide', () => save(true));
  }

  // 인벤토리 상태 변경 시 자동 저장 구독
  if (inventorySystem && typeof inventorySystem.subscribe === 'function') {
    inventorySystem.subscribe(() => save(false));
  }

  // 퀘스트 상태 변경 시 자동 저장 구독
  if (questSystem && typeof questSystem.onStateChange === 'function') {
    questSystem.onStateChange(() => save(false));
  }

  // 시간 설정 변경 시 자동 저장 구독 (수동 시간 변경 시 저장)
  if (timeSystem && typeof timeSystem.onModeChange === 'function') {
    timeSystem.onModeChange(() => save(false));
  }

  // 날씨 변경, 자동 순환 설정 및 이야기용 안개 상태 변경 시 자동 저장 구독
  if (weatherSystem && typeof weatherSystem.onChange === 'function') {
    weatherSystem.onChange(() => save(false));
  }
  if (weatherSystem && typeof weatherSystem.onAutoCycleChange === 'function') {
    weatherSystem.onAutoCycleChange(() => save(false));
  }
  if (weatherSystem && typeof weatherSystem.onStoryFogChange === 'function') {
    weatherSystem.onStoryFogChange(() => save(true));
  }

  // 등대 퍼즐/단서 상태 변경 시 자동 저장 구독
  if (lighthousePuzzleSystem && typeof lighthousePuzzleSystem.subscribe === 'function') {
    lighthousePuzzleSystem.subscribe((_, eventType) => {
      if (eventType !== 'restored') {
        save(true);
      }
    });
  }

  return {
    save,
    load,
    restore,
    collectSaveData,
    clearSave() {
      try {
        if (typeof localStorage !== 'undefined') {
          localStorage.removeItem(SAVE_KEY);
        }
      } catch (e) {}
    }
  };
}
