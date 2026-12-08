// LITTLE DAY 오프닝 - 3D 배 타고 가는 짧은 장면 (약 4.5초, 마을 로딩 화면 역할)
// 주인공(기존 여자 캐릭터 모델)이 귀여운 작은 배를 타고 잔잔한 바다를 흔들흔들 지나갑니다.
// 끝나거나 건너뛰기를 누르면 배·바다 3D 물체를 dispose()로 완전히 지워 마을에 남지 않게 합니다.

import * as THREE from 'three';
import { createPlayer } from '../character/player.js';
import { createBoatVoyageScene } from './boatVoyageScene.js';
import { INVITATION_UI_TEXT } from './invitationScript.js';
import { markInvitationSeen } from './invitationCutscene.js';

const VOYAGE_STYLE_ID = 'little-day-boat-voyage-style';
const DURATION_SEC = 4.6; // 약 4.5초 (3~5초 범위)

const VOYAGE_CSS = `
  .ld-voyage-layer {
    position: fixed;
    inset: 0;
    z-index: 810;
    pointer-events: none;
    font-family: "Pretendard", "Segoe UI", -apple-system, BlinkMacSystemFont, sans-serif;
    user-select: none;
  }

  /* 부드러운 크림빛 시작/끝 페이드 막 */
  .ld-voyage-fade {
    position: fixed;
    inset: 0;
    z-index: 820;
    background: #fff8fb;
    opacity: 1;
    transition: opacity 0.45s ease;
    pointer-events: none;
  }
  .ld-voyage-fade.clear { opacity: 0; }

  /* 우측 상단 건너뛰기 버튼 */
  .ld-voyage-skip {
    position: fixed;
    top: 18px;
    right: 18px;
    z-index: 825;
    padding: 8px 16px;
    border: 2px solid #ffd6e2;
    border-radius: 999px;
    background: rgba(255, 253, 250, 0.92);
    color: #9e4866;
    font-family: inherit;
    font-size: 13px;
    font-weight: 800;
    cursor: pointer;
    pointer-events: auto;
    box-shadow: 0 4px 12px rgba(130, 82, 102, 0.22);
    transition: transform 0.15s ease, background 0.15s ease;
  }
  .ld-voyage-skip:hover { transform: translateY(-2px); background: #fff0f6; }

  /* 하단 로딩 안내 알약 (마을로 이동 중임을 부드럽게 표시) */
  .ld-voyage-pill {
    position: fixed;
    left: 50%;
    bottom: 28px;
    transform: translateX(-50%);
    z-index: 815;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 8px;
    padding: 12px 24px 13px;
    border-radius: 999px;
    background: rgba(255, 253, 250, 0.92);
    border: 2px solid #ffd6e2;
    box-shadow: 0 10px 26px rgba(100, 125, 160, 0.22);
    color: #6b4354;
    white-space: nowrap;
  }
  .ld-voyage-text {
    font-size: 14.5px;
    font-weight: 800;
    letter-spacing: 0.01em;
  }
  .ld-voyage-bar-track {
    width: 168px;
    height: 6px;
    border-radius: 999px;
    background: #ffe5ee;
    overflow: hidden;
  }
  .ld-voyage-bar-fill {
    width: 0%;
    height: 100%;
    border-radius: 999px;
    background: linear-gradient(90deg, #ff9ab5, #ff7297);
  }
`;

export function playBoatVoyage({ renderer, charType = 'female' }) {
  return new Promise((resolve) => {
    // ---------- 1. 화면 위 UI (페이드 / 하단 로딩 안내 / 건너뛰기) ----------
    const prevStyle = document.getElementById(VOYAGE_STYLE_ID);
    if (prevStyle) prevStyle.remove();
    const style = document.createElement('style');
    style.id = VOYAGE_STYLE_ID;
    style.textContent = VOYAGE_CSS;
    document.head.appendChild(style);

    const layer = document.createElement('div');
    layer.className = 'ld-voyage-layer';
    layer.innerHTML = `
      <div class="ld-voyage-fade"></div>
      <button type="button" class="ld-voyage-skip">${INVITATION_UI_TEXT.skip}</button>
      <div class="ld-voyage-pill" role="status" aria-live="polite">
        <span class="ld-voyage-text">${INVITATION_UI_TEXT.voyageLoading}</span>
        <div class="ld-voyage-bar-track">
          <div class="ld-voyage-bar-fill"></div>
        </div>
      </div>
    `;
    document.body.appendChild(layer);

    const fadeEl = layer.querySelector('.ld-voyage-fade');
    const skipBtn = layer.querySelector('.ld-voyage-skip');
    const barFill = layer.querySelector('.ld-voyage-bar-fill');

    // ---------- 2. 배 항해 전용 3D 장면, 카메라, 가벼운 조명 ----------
    const voyageScene = new THREE.Scene();
    voyageScene.background = new THREE.Color(0xbce5ff);

    const voyageCamera = new THREE.PerspectiveCamera(
      44,
      window.innerWidth / Math.max(window.innerHeight, 1),
      0.1,
      60
    );

    // 저사양 고려: 그림자 비활성화 + 가벼운 조명 2개만 사용
    const prevShadowEnabled = renderer.shadowMap.enabled;
    renderer.shadowMap.enabled = false;

    const hemiLight = new THREE.HemisphereLight(0xfff9f0, 0x76b8d4, 1.45);
    voyageScene.add(hemiLight);

    const sunLight = new THREE.DirectionalLight(0xfff2dc, 0.95);
    sunLight.position.set(4, 7, 5);
    sunLight.castShadow = false;
    voyageScene.add(sunLight);

    // ---------- 3. 바다·배·주인공 배치 ----------
    const world = createBoatVoyageScene();
    voyageScene.add(world.group);

    // 기존 여자(또는 지정된) 캐릭터 모델을 배 좌석에 태움
    const voyagePlayer = createPlayer(charType, new THREE.Vector3(0, 0, 0));
    // 배 진행 방향(+X)과 카메라 쪽을 함께 바라보는 귀여운 3/4 정면 각도
    voyagePlayer.rotation.y = 0.72;
    world.passengerAnchor.add(voyagePlayer);

    function updateAspect() {
      const aspect = window.innerWidth / Math.max(window.innerHeight, 1);
      voyageCamera.aspect = aspect;
      voyageCamera.updateProjectionMatrix();
    }
    updateAspect();
    window.addEventListener('resize', updateAspect);

    // ---------- 4. 종료 & 메모리 정리(dispose) ----------
    let finished = false;
    let fadeOutStarted = false;

    function finish(skipped) {
      if (finished) return;
      finished = true;

      // 오프닝 완료 기록 (새로고침 시 다시 나오지 않도록)
      markInvitationSeen();

      renderer.setAnimationLoop(null);
      window.removeEventListener('resize', updateAspect);
      skipBtn.removeEventListener('click', onSkip);

      // 주인공은 게임 공용 모양/재질을 공유하므로 dispose하지 않고 배에서 먼저 분리
      world.passengerAnchor.remove(voyagePlayer);

      // 배·바다·하늘·구름·섬의 모든 3D 물체를 메모리에서 완전히 정리
      world.dispose();
      voyageScene.remove(world.group);
      voyageScene.remove(hemiLight);
      voyageScene.remove(sunLight);

      // 렌더러 그림자 설정 원상복구
      renderer.shadowMap.enabled = prevShadowEnabled;

      if (skipped) {
        layer.remove();
        style.remove();
        resolve({ skipped: true });
      } else {
        // 마을이 뒤에서 부드럽게 나타나도록 크림빛 막을 0.45초간 천천히 걷어 냄
        skipBtn.remove();
        const pill = layer.querySelector('.ld-voyage-pill');
        if (pill) pill.remove();
        resolve({ skipped: false });
        requestAnimationFrame(() => {
          fadeEl.classList.add('clear');
          setTimeout(() => {
            layer.remove();
            style.remove();
          }, 500);
        });
      }
    }

    function onSkip() {
      finish(true);
    }
    skipBtn.addEventListener('click', onSkip);

    // ---------- 5. 4.6초 항해 루프 ----------
    const startMs = performance.now();
    let prevMs = startMs;
    const lookTarget = new THREE.Vector3();

    // 시작하자마자 페이드인
    requestAnimationFrame(() => {
      fadeEl.classList.add('clear');
    });

    renderer.setAnimationLoop((now) => {
      if (finished) return;
      const dt = Math.min((now - prevMs) / 1000, 0.05);
      prevMs = now;
      const elapsed = (now - startMs) / 1000;
      const progress = Math.min(1, elapsed / DURATION_SEC);

      // 하단 로딩 진행 바 채우기
      barFill.style.width = `${Math.round(progress * 100)}%`;

      // 배가 왼쪽에서 오른쪽(달맞이 섬 쪽)으로 흔들흔들 항해
      const boatX = THREE.MathUtils.lerp(-2.0, 1.85, progress);
      const boatY = Math.sin(elapsed * 2.8) * 0.075;
      world.boat.position.set(boatX, boatY, 0.35);
      world.boat.rotation.set(
        Math.cos(elapsed * 2.0) * 0.038, // 앞뒤 잔잔한 흔들림
        0.12 + Math.sin(elapsed * 1.3) * 0.04, // 섬 쪽을 살짝 향함
        Math.sin(elapsed * 2.4) * 0.06 // 좌우 귀여운 흔들흔들
      );

      // 주인공 숨쉬기·눈깜빡임 애니메이션
      if (voyagePlayer.userData.character) {
        voyagePlayer.userData.character.update(dt, false);
      }

      // 바다·구름·물살 업데이트
      world.update(elapsed);

      // 카메라가 배를 부드럽게 따라감 (모바일 세로 화면에서는 조금 뒤에서 촬영)
      const isNarrow = window.innerWidth / Math.max(window.innerHeight, 1) < 0.85;
      const camDistZ = isNarrow ? 6.6 : 4.7;
      voyageCamera.position.set(boatX * 0.55 + 0.35, 1.72, camDistZ);
      lookTarget.set(boatX * 0.82 + 0.45, 0.92, -0.35);
      voyageCamera.lookAt(lookTarget);

      // 마지막 0.45초 동안 크림빛으로 부드럽게 페이드아웃
      if (!fadeOutStarted && elapsed >= DURATION_SEC - 0.45) {
        fadeOutStarted = true;
        fadeEl.classList.remove('clear');
      }

      renderer.render(voyageScene, voyageCamera);

      if (elapsed >= DURATION_SEC) {
        finish(false);
      }
    });
  });
}
