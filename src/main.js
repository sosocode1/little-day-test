import { createRenderer, onResize } from './core/renderer.js';
import { createCamera } from './camera/mainCamera.js';
import { createFollowCamera } from './camera/followCamera.js';
import { createScene } from './world/scene.js';
import { createPlayer, updatePlayer } from './character/player.js';
import { createInput } from './systems/input.js';
import { createTouchControls } from './systems/touchControls.js';
import { createOrientationGuard } from './systems/orientationGuard.js';
import { createInteractionSystem } from './systems/interaction.js';
import { createFlowerManager } from './world/collectibleFlower.js';
import { createDeliveryEffectManager } from './world/deliveryEffect.js';
import { createQuestSystem } from './systems/quest.js';
import { createInventorySystem } from './systems/inventory.js';
import { createInventoryUI } from './ui/inventoryUI.js';
import { createWardrobeUI } from './ui/wardrobeUI.js';
import { createVanityUI } from './ui/vanityUI.js';
import { createWelcomeGuideUI } from './ui/welcomeGuideUI.js';
import { createAboutUpdateUI } from './ui/aboutUpdateUI.js';
import { applyIconHud } from './ui/iconHud.js';
import { createNoticeBoardUI } from './ui/noticeBoardUI.js';
import { createBenchSitSystem } from './systems/benchSit.js';
import { createTimeUI } from './ui/timeUI.js';
import { createTimeSystem } from './systems/timeSystem.js';
import { createMoonflowerEvent } from './world/moonflowerEvent.js';
import { createSpaceManager } from './systems/spaceManager.js';
import { createLoadingScreen } from './ui/loadingScreen.js';
import { createAreaManager } from './world/areaManager.js';
import { createWorldMapUI } from './ui/worldMapUI.js';
import { createSaveSystem, loadSavedData, lockSaving } from './systems/saveSystem.js';
import { runLoginGate, createAccountButton } from './auth/loginGate.js';
import { showCharacterSelect } from './ui/characterSelectUI.js';
import { playOpeningIntro } from './opening/openingIntro.js';
import { playBoatVoyage } from './opening/boatVoyage.js';
// (기존 2D 분홍 봉투 컷신 invitationCutscene.js는 파일 보관만 하고 현재 흐름에서는 사용하지 않음)
import { createLighthousePuzzleSystem } from './systems/lighthousePuzzle.js';
import { createClueUI } from './ui/clueUI.js';
import { createLighthousePuzzleUI } from './ui/lighthousePuzzleUI.js';
import { DIALOGUE_QUEST_HOOKS } from './data/quest.js';
import { isAreaOpen } from './data/areaAccess.js';
import { registerServiceWorker } from './pwa/registerServiceWorker.js';

registerServiceWorker();

// 게임 내부 시간 시스템 초기화 (현실 시간보다 정확히 1시간 느린 실시간 1:1 진행)
const timeSystem = createTimeSystem();

// ?reset=1 URL 파라미터 감지 시 신규 유저 테스트를 위한 로컬스토리지 초기화
if (typeof window !== 'undefined' && new URLSearchParams(location.search).get('reset') === '1') {
  try {
    localStorage.clear();
  } catch (e) {}
}

// 모험가 로그인: 구글 로그인 시 계정에 저장된 기록을 이 기기에 먼저 맞춘 뒤 게임을 시작
// (Firebase 설정 전에는 아무 창 없이 지금처럼 바로 시작)
await runLoginGate();

const renderer = createRenderer(document.getElementById('app'));
const camera = createCamera();
const world = createScene(timeSystem);
const { scene, spawn, npcs, weatherSystem } = world;
onResize(renderer, camera);

// 캐릭터 선택 화면 사용 여부 (나중에 다시 켜려면 true로 바꾸면 됩니다)
const ENABLE_CHARACTER_SELECT = false;

// 캐릭터 성별 결정 (URL ?char= 우선 > 기존 저장 데이터 > 첫 방문)
const urlChar = new URLSearchParams(location.search).get('char');
const existingSave = loadSavedData();
let charType = 'female';
let isFirstVisitSelect = false;
let migratedFromMaleSave = false;

if (urlChar === 'male' || urlChar === 'female') {
  charType = urlChar;
} else if (existingSave) {
  if (ENABLE_CHARACTER_SELECT) {
    charType = existingSave.player?.charType === 'male' ? 'male' : 'female';
  } else {
    // 캐릭터 선택을 끈 동안에는 기존 남자 저장 데이터도 여자 캐릭터로 통일 (진행 기록은 유지)
    charType = 'female';
    migratedFromMaleSave = existingSave.player?.charType === 'male';
  }
} else {
  isFirstVisitSelect = true;
  if (ENABLE_CHARACTER_SELECT) {
    scene.add(world.village.group);
    camera.position.set(0, 4.5, 19);
    camera.lookAt(0, 1.2, 4);
    renderer.setAnimationLoop(() => {
      renderer.render(scene, camera);
    });
    charType = await showCharacterSelect();
  } else {
    charType = 'female';
  }
  // 오프닝 1단계: 3D 작은 방 인트로 → 방 위에서 바로 편지·대사 → "모험하러 가볼까요?"
  const introResult = await playOpeningIntro({ renderer, charType });
  if (!introResult.skipped) {
    // 오프닝 2단계: 3~5초 3D 배 타고 가는 장면 (마을 로딩 화면 역할) → 종료 후 마을 입장
    await playBoatVoyage({ renderer, charType });
  }
  renderer.setAnimationLoop(null);
}

// 캐릭터 생성
const player = createPlayer(charType, spawn);
scene.add(player);

const input = createInput(renderer.domElement);
// 폰·태블릿 터치 조작(조이스틱 + 상호작용 버튼). 터치 화면에서만 보임
const touchControls = createTouchControls(input);
// 폰은 가로 화면으로 (안드로이드는 가로 고정 시도, 아이폰은 세로일 때 돌려 달라는 안내)
createOrientationGuard();
const followCamera = createFollowCamera(camera);

// 로딩 화면 UI 생성
const loadingScreen = createLoadingScreen();

// 시스템 참조 래퍼 (지연 바인딩용)
let inventorySystem = null;
let questSystem = null;
let lighthousePuzzleSystem = null;

// 독립 3D 지역 관리자 (마을, 속삭이는 숲, 달빛 섬, 오래된 저택)
const areaManager = createAreaManager({
  scene,
  timeSystem,
  player,
  followCamera,
  loadingScreen,
  village: world.village,
  getSystems: () => ({ inventorySystem, questSystem, lighthousePuzzleSystem })
});

// 공간 전환 관리자 (마을 <-> 별장 실내 및 구역 이동)
world.cottage = areaManager.getCottage();
const spaceManager = createSpaceManager(world, player, followCamera, areaManager);

// 아이템 보관함, 옷장, 화장대, 조작 안내 가이드 및 퀘스트 시스템 초기화
inventorySystem = createInventorySystem(player);
const inventoryUI = createInventoryUI(inventorySystem);
const wardrobeUI = createWardrobeUI(inventorySystem);
const vanityUI = createVanityUI(player);
const welcomeGuideUI = createWelcomeGuideUI();
const flowerManager = createFlowerManager(scene);
const deliveryEffect = createDeliveryEffectManager(scene);
questSystem = createQuestSystem(inventorySystem);

// 첫 번째 환경 탐험 퍼즐 시스템: 오래된 등대의 비밀 (단서 UI + 퍼즐 UI)
lighthousePuzzleSystem = createLighthousePuzzleSystem({
  questSystem,
  inventorySystem
});
const clueUI = createClueUI();
const lighthousePuzzleUI = createLighthousePuzzleUI(lighthousePuzzleSystem);

// 기존 NPC 등대 관련 대화 훅과 메인 퀘스트('사라진 등대의 비밀') & 달빛 섬 해금 연동
const activateLighthouseLead = () => {
  if (!isAreaOpen('moonlight_island')) return;
  if (!areaManager.isUnlocked('moonlight_island')) {
    areaManager.unlockArea('moonlight_island');
    questSystem.ui.showToast('달빛 섬이 월드맵(M)에 해금되었습니다! 하얀 등대를 탐험해 보세요 🏝️✨', '🏝️', 3400);
  }
  questSystem.startLighthouseQuest(true);
};
questSystem.registerQuestHook(DIALOGUE_QUEST_HOOKS.HINT_LIGHTHOUSE_DAY, activateLighthouseLead);
questSystem.registerQuestHook(DIALOGUE_QUEST_HOOKS.DISCOVER_LIGHTHOUSE_CLUE, activateLighthouseLead);

// 월드맵 UI 생성 (단축키 M 및 우측 상단 플로팅 버튼)
const worldMapUI = createWorldMapUI(areaManager, questSystem, inventorySystem);

// 밤 22:00 전용 미스터리 이벤트: 사라진 달빛 꽃 (The Lost Moonflower)
const moonflowerEvent = createMoonflowerEvent(scene, timeSystem, questSystem, inventorySystem);
const timeUI = createTimeUI(timeSystem, moonflowerEvent, weatherSystem);

// 통합 세이브 시스템 초기화 및 바인딩
const saveSystem = createSaveSystem({
  player,
  charType,
  areaManager,
  questSystem,
  inventorySystem,
  timeSystem,
  moonflowerEvent,
  flowerManager,
  weatherSystem,
  lighthousePuzzleSystem
});

// 이야기/퀘스트용 안개 제어 함수 (개발·테스트 시 브라우저 콘솔에서도 window.setStoryFog로 호출 가능)
export function setStoryFog(active, durationSec = 6) {
  weatherSystem.setStoryFog(active, durationSec);
  saveSystem.save(true);
  return {
    active: weatherSystem.isStoryFogActive(),
    durationSec,
    amount: Number(weatherSystem.getStoryFogAmount().toFixed(2))
  };
}

if (typeof window !== 'undefined') {
  window.setStoryFog = setStoryFog;
}

// 게임 중 계정 버튼 (게스트 → 구글 로그인, 로그인 → 로그아웃)
createAccountButton({
  lockSaving,
  showToast: (text, icon) => questSystem.ui.showToast(text, icon, 3000)
});

// 제작자 정보 · 업데이트 확인 버튼 (게임 시작 3초 뒤 자동으로 한 번 확인, 실패해도 게임은 그대로)
const aboutUpdateUI = createAboutUpdateUI();
setTimeout(() => aboutUpdateUI.autoCheck(), 3000);

// HUD 버튼을 아이콘만 있는 둥근 버튼으로 (PC·폰·태블릿 공통)
applyIconHud();

// 외형 스타일링 변경 시 자동 저장
vanityUI.onChange(() => saveSystem.save());

// 주기적 자동 저장 (25초 간격)
setInterval(() => saveSystem.save(), 25000);

// 세이브 데이터 복원 (외형, 장착, 퀘스트, 등대 퍼즐, 위치/지역)
// 기존 남자 저장에서 여자 캐릭터로 전환된 경우에는 외형만 여자 기본값으로 두고 나머지 기록을 복원합니다.
const restorePayload = migratedFromMaleSave ? { ...existingSave, appearance: null } : null;
saveSystem.restore(restorePayload).then(() => {
  if (isFirstVisitSelect || migratedFromMaleSave) {
    saveSystem.save(true);
  }
  if (flowerManager && questSystem && typeof flowerManager.syncCollected === 'function') {
    flowerManager.syncCollected(questSystem.getCollectedFlowerIds());
  }
  const islandArea = areaManager.getArea ? areaManager.getArea('moonlight_island') : null;
  if (islandArea && typeof islandArea.syncPuzzleState === 'function') {
    islandArea.syncPuzzleState(lighthousePuzzleSystem.getState());
  }
  if (followCamera && typeof followCamera.snap === 'function') {
    followCamera.snap(player.position);
  }
});

// 공간 이동 알림 (별장 진입 시 '우리 집에 돌아왔어요!' 토스트) 및 자동 저장
spaceManager.onSpaceChange((space) => {
  if (space === 'forest' && !areaManager.isUnlocked('moonlight_island')) {
    areaManager.unlockArea('moonlight_island');
  }
  saveSystem.save();
  if (space === 'cottage') {
    questSystem.ui.showToast('우리 집에 돌아왔어요! 편안하게 쉬어가세요 🏡✨', '🏡', 3000);
  } else if (space === 'general_store') {
    questSystem.ui.showToast('잡화점에 들어왔어요! 천천히 구경해 보세요 🧺✨', '🧺', 3000);
  } else if (space === 'village') {
    questSystem.ui.showToast('마을 광장으로 나왔어요! 기분 좋은 하루를 보내세요 🌿☀️', '🌿', 2500);
  } else if (space === 'forest') {
    questSystem.ui.showToast('신비로운 속삭이는 숲에 들어왔어요! 🌲✨', '🌲', 3200);
  } else if (space === 'moonlight_island') {
    questSystem.ui.showToast('달빛 섬에 도착했습니다! 북쪽 하얀 등대 주변을 탐험해 보세요 🏝️✨', '🏝️', 3200);
  } else if (space === 'old_mansion') {
    questSystem.ui.showToast('오래된 저택 정원에 들어왔습니다! 🏰✨', '🏰', 3200);
  }
});

const interaction = createInteractionSystem(
  npcs,
  flowerManager,
  questSystem,
  player,
  inventoryUI,
  spaceManager,
  areaManager.getCottage(),
  world.village.cottageEntrance,
  wardrobeUI,
  vanityUI,
  welcomeGuideUI,
  moonflowerEvent,
  null,
  world.village.forestEntrance,
  areaManager,
  worldMapUI,
  timeSystem,
  saveSystem,
  lighthousePuzzleSystem,
  clueUI,
  lighthousePuzzleUI
);
interaction.setCamera(camera);
interaction.setDeliveryEffect(deliveryEffect);

// 광장 의뢰 게시판 창 (E 키로 열기, 📖 버튼으로 기존 퀘스트 저널 열기)
const noticeBoardUI = createNoticeBoardUI();
noticeBoardUI.onOpenJournal(() => questSystem.ui.openJournal());
interaction.setNoticeBoard(world.village.noticeBoardTrigger, noticeBoardUI);

// 광장 벤치에 앉기 (E 키로 앉고, E 키나 이동키로 일어나기)
const benchSit = createBenchSitSystem(player, followCamera);
interaction.setBenches(world.village.benchSeats, benchSit);

// 광장 가게 문 (잡화점 들어가기 / 다른 가게 '준비 중')
interaction.setShopEntrances(world.village.shopEntrances);
spaceManager.onSpaceChange(() => benchSit.stand());
if (typeof inventoryUI.setCanOpenPredicate === 'function') {
  inventoryUI.setCanOpenPredicate(() => !interaction.isInteracting());
}
if (questSystem?.ui && typeof questSystem.ui.setCanOpenPredicate === 'function') {
  questSystem.ui.setCanOpenPredicate(() => !interaction.isInteracting());
}

let last = performance.now();
renderer.setAnimationLoop((time) => {
  const dt = Math.min((time - last) / 1000, 0.05);
  last = time;

  // 게임 시간 및 시간 표시 UI 업데이트
  timeSystem.update(dt);
  timeUI.update();

  // 밤 22:00 미스터리 이벤트 갱신 (시간 체크, 푸른빛 오라 및 반딧불이 애니메이션)
  moonflowerEvent.update(dt, spaceManager.getCurrentSpace() !== 'village');

  // I 키 입력 시 아이템 보관함 토글 (대화창 등 다른 상호작용 모달 오픈 중에는 무시)
  if (input.consumeInventoryToggle()) {
    if (!interaction.isInteracting() || inventoryUI.isOpen()) {
      inventoryUI.toggle();
    }
  }

  // 동적 환경 업데이트 (낮과 밤 태양/달 궤도, 하늘/안개 색상, 가로등/창문/반딧불이 및 활성 지역 갱신)
  if (world.update) {
    world.update(player.position, spaceManager.isIndoor(), dt, spaceManager.getCurrentSpace(), areaManager, camera.position);
  }

  // 상호작용 및 NPC/꽃/별장/퀘스트 업데이트
  interaction.update(player.position, input, dt);

  // 창이 열려 있으면 터치 조이스틱·버튼 숨김
  touchControls.update(interaction.isInteracting());

  // 대화, 보상 모달, 보관함 오픈 또는 공간 전환 중에는 플레이어 이동 제한
  let moveAxis = interaction.isInteracting() ? { x: 0, y: 0 } : input.getMoveAxis();

  // 벤치에 앉아 있을 때 이동키를 누르면 일어나기만 하고, 다음 프레임부터 걷기
  if (benchSit.isSitting() && (moveAxis.x !== 0 || moveAxis.y !== 0)) {
    benchSit.stand();
    moveAxis = { x: 0, y: 0 };
  }

  // 현재 공간(야외 vs 별장 실내)에 맞는 콜라이더 및 경계 적용
  const activeColliders = spaceManager.getActiveColliders();
  const activeBoundary = spaceManager.getActiveBoundary();

  // 벤치에 앉거나 일어날 때 카메라 자동 회전 (마우스로 돌리면 자동 회전 멈춤)
  const look = input.consumeLook();
  benchSit.updateCamera(dt, look.dx !== 0 || look.dy !== 0);

  followCamera.update(player.position, look, dt, input.consumeZoom());
  updatePlayer(player, moveAxis, followCamera.yaw, dt, activeColliders, activeBoundary);
  benchSit.update(dt);
  renderer.render(scene, camera);
});
