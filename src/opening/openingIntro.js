// LITTLE DAY 오프닝 3D 인트로 연출 (약 13초)
//
// 진행 순서
//   1) 검은 화면이 서서히 밝아지며 주인공의 작은 방이 보임 (고른 남/여 캐릭터 재사용)
//   2) 창밖 저녁 하늘에서 반짝이는 초대장 봉투가 팔랑팔랑 날아 들어옴
//   3) 봉투가 책상 위에 살포시 내려앉고, 카메라가 천천히 봉투 쪽으로 다가감
//   4) 화면이 하얗게 전환되며 기존 초대장 컷신(봉투 클릭 → 편지 → 대사)으로 이어짐
// - 건너뛰기 버튼을 누르면 오프닝 전체(인트로 + 초대장)를 넘기고 바로 마을로 갑니다.
// - 끝나거나 건너뛰면 방과 봉투 3D 물체를 전부 메모리에서 정리(dispose)합니다.

import * as THREE from 'three';
import { createPlayer } from '../character/player.js';
import { createIntroRoom, ROOM_ANCHORS } from './introRoom.js';
import { createIntroEnvelope } from './introEnvelope.js';
import { INTRO_STYLE_ID, INTRO_CSS } from './introStyles.js';
import { hasSeenInvitation, markInvitationSeen } from './invitationCutscene.js';
import { INVITATION_UI_TEXT } from './invitationScript.js';

// 전체 연출 시간표 (초 단위) — 숫자를 바꾸면 길이를 쉽게 조절할 수 있습니다.
const TIMELINE = {
  fadeInAt: 0.08,   // 검은 막이 걷히기 시작하는 시점
  zoomStart: 9.2,   // 카메라가 봉투 쪽으로 다가가기 시작
  zoomEnd: 12.1,    // 카메라 줌 완료
  whiteStart: 12.0, // 화면이 하얗게 변하기 시작
  totalEnd: 13.0    // 인트로 종료 → 초대장 컷신으로 바통 터치
};

function easeInOutCubic(x) {
  const t = Math.max(0, Math.min(1, x));
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

export function playOpeningIntro({ renderer, charType = 'female' }) {
  // 이미 오프닝(초대장)을 본 적이 있다면 인트로도 건너뜀
  if (hasSeenInvitation()) {
    return Promise.resolve({ skipped: true });
  }

  return new Promise((resolve) => {
    // ---------- 1. 화면 위 UI (밝아짐/하얀 전환/건너뛰기) ----------
    const prevStyle = document.getElementById(INTRO_STYLE_ID);
    if (prevStyle) prevStyle.remove();
    const style = document.createElement('style');
    style.id = INTRO_STYLE_ID;
    style.textContent = INTRO_CSS;
    document.head.appendChild(style);

    const layer = document.createElement('div');
    layer.className = 'ld-intro-layer';
    layer.innerHTML = `
      <div class="ld-intro-fade-dark"></div>
      <div class="ld-intro-fade-white"></div>
      <button type="button" class="ld-intro-skip">${INVITATION_UI_TEXT.skip}</button>
    `;
    document.body.appendChild(layer);

    const darkFade = layer.querySelector('.ld-intro-fade-dark');
    const whiteFade = layer.querySelector('.ld-intro-fade-white');
    const skipBtn = layer.querySelector('.ld-intro-skip');

    // ---------- 2. 인트로 전용 3D 장면, 카메라, 가벼운 조명 ----------
    const introScene = new THREE.Scene();
    introScene.background = new THREE.Color(0x2a243d); // 창밖과 어울리는 부드러운 밤보라 배경

    const introCamera = new THREE.PerspectiveCamera(
      46,
      window.innerWidth / window.innerHeight,
      0.1,
      40
    );

    // 저사양에서도 부드럽도록 그림자 없는 조명 2개만 사용
    const prevShadowEnabled = renderer.shadowMap.enabled;
    renderer.shadowMap.enabled = false;

    const hemiLight = new THREE.HemisphereLight(0xffead8, 0x7a6582, 1.38);
    introScene.add(hemiLight);

    const sunsetLight = new THREE.DirectionalLight(0xffcca6, 0.95);
    sunsetLight.position.set(1.6, 2.7, -2.4);
    sunsetLight.castShadow = false;
    introScene.add(sunsetLight);

    // ---------- 3. 작은 방 + 주인공 캐릭터 + 3D 봉투 배치 ----------
    const room = createIntroRoom();
    introScene.add(room.group);

    // 기존 캐릭터 모델(남/여)을 그대로 재사용
    const introPlayer = createPlayer(charType, ROOM_ANCHORS.playerPos);
    const INITIAL_PLAYER_YAW = 0.42; // 처음엔 카메라 쪽을 살짝 바라보는 귀여운 각도
    introPlayer.rotation.y = INITIAL_PLAYER_YAW;
    introScene.add(introPlayer);

    const envelope = createIntroEnvelope();
    introScene.add(envelope.root);

    // 카메라 시작/종료 위치 (세로가 긴 휴대폰 화면에서는 약간 뒤로 빼서 방이 잘리지 않게 조정)
    const camStartPos = new THREE.Vector3();
    const camEndPos = new THREE.Vector3();
    const camStartLook = new THREE.Vector3(0.12, 1.05, -0.62);
    const camEndLook = new THREE.Vector3(
      ROOM_ANCHORS.deskLanding.x,
      ROOM_ANCHORS.deskLanding.y + 0.02,
      ROOM_ANCHORS.deskLanding.z
    );
    const currentLook = camStartLook.clone();

    function updateCameraPresets() {
      const aspect = window.innerWidth / Math.max(window.innerHeight, 1);
      introCamera.aspect = aspect;
      introCamera.updateProjectionMatrix();

      if (aspect < 0.85) {
        // 좁은(모바일) 화면: 캐릭터와 창문·책상이 함께 담기도록 조금 더 뒤에서 바라봄
        camStartPos.set(1.5, 2.02, 4.15);
        camStartLook.set(0.35, 1.08, -0.78);
        camEndPos.set(0.84, 1.56, -0.22);
      } else {
        // 일반 PC 화면
        camStartPos.set(1.52, 1.88, 2.48);
        camStartLook.set(0.12, 1.05, -0.62);
        camEndPos.set(0.76, 1.36, -0.46);
      }
    }
    updateCameraPresets();
    introCamera.position.copy(camStartPos);
    introCamera.lookAt(camStartLook);

    window.addEventListener('resize', updateCameraPresets);

    // ---------- 4. 종료 & 메모리 정리(dispose) ----------
    let finished = false;
    let whiteTriggered = false;
    let fadeInTriggered = false;

    function finish(skipped) {
      if (finished) return;
      finished = true;

      // 렌더 루프와 리스너 먼저 중단
      renderer.setAnimationLoop(null);
      window.removeEventListener('resize', updateCameraPresets);
      skipBtn.removeEventListener('click', onSkip);

      // 방과 봉투의 3D 물체(모양·재질·텍스처) 메모리 정리
      room.dispose();
      envelope.dispose();

      // 캐릭터는 게임 공용 모양/재질을 공유하므로 dispose하지 않고 장면에서만 안전하게 분리
      introScene.remove(introPlayer);
      introScene.remove(room.group);
      introScene.remove(envelope.root);
      introScene.remove(hemiLight);
      introScene.remove(sunsetLight);

      // 원래 렌더러 그림자 설정 복원
      renderer.shadowMap.enabled = prevShadowEnabled;

      if (skipped) {
        // 1번 옵션: 오프닝 전체 건너뛰기 → 초대장도 본 것으로 기록하고 바로 마을로
        markInvitationSeen();
        layer.remove();
        style.remove();
        resolve({ skipped: true });
      } else {
        // 자연스러운 하얀 전환: 초대장 컷신이 뒤에서 열릴 동안 하얀 막이 부드럽게 걷힘
        skipBtn.remove();
        darkFade.remove();
        resolve({ skipped: false });
        requestAnimationFrame(() => {
          whiteFade.classList.add('reveal');
          setTimeout(() => {
            layer.remove();
            style.remove();
          }, 600);
        });
      }
    }

    function onSkip() {
      finish(true);
    }
    skipBtn.addEventListener('click', onSkip);

    // ---------- 5. 13초 연출 루프 ----------
    const startMs = performance.now();
    let prevMs = startMs;
    const zoomFromPos = new THREE.Vector3();
    const zoomFromLook = new THREE.Vector3();
    let zoomCaptured = false;

    renderer.setAnimationLoop((now) => {
      if (finished) return;
      const dt = Math.min((now - prevMs) / 1000, 0.05);
      prevMs = now;
      const elapsed = (now - startMs) / 1000;

      // 1) 서서히 밝아짐
      if (!fadeInTriggered && elapsed >= TIMELINE.fadeInAt) {
        fadeInTriggered = true;
        darkFade.classList.add('clear');
      }

      // 2) 방(별 반짝임) + 봉투(팔랑팔랑 비행/안착) 업데이트
      room.update(elapsed);
      envelope.update(elapsed);

      // 3) 주인공 숨쉬기/눈깜빡임 + 봉투 쪽으로 고개/몸 돌리기
      if (introPlayer.userData.character) {
        introPlayer.userData.character.update(dt, false);
      }
      if (elapsed >= 3.2) {
        const dx = envelope.root.position.x - introPlayer.position.x;
        const dz = envelope.root.position.z - introPlayer.position.z;
        const targetYaw = Math.atan2(dx, dz);
        let diff = targetYaw - introPlayer.rotation.y;
        diff = Math.atan2(Math.sin(diff), Math.cos(diff));
        introPlayer.rotation.y += diff * (1 - Math.exp(-3.2 * dt));
      }

      // 4) 카메라 움직임: 봉투가 내려앉은 뒤 천천히 봉투 쪽으로 다가감
      if (elapsed < TIMELINE.zoomStart) {
        // 초반에는 방을 은은하게 숨 쉬듯 바라봄
        const sway = Math.sin(elapsed * 0.45) * 0.05;
        introCamera.position.set(camStartPos.x + sway, camStartPos.y, camStartPos.z);
        currentLook.copy(camStartLook);
        if (elapsed > 3.5) {
          // 봉투가 날아오는 동안 시선이 살짝 봉투를 따라감
          const follow = Math.min(1, (elapsed - 3.5) / 2.5) * 0.28;
          currentLook.lerp(envelope.root.position, follow);
        }
        introCamera.lookAt(currentLook);
      } else {
        if (!zoomCaptured) {
          zoomCaptured = true;
          zoomFromPos.copy(introCamera.position);
          zoomFromLook.copy(currentLook);
        }
        const zProgress = easeInOutCubic(
          (elapsed - TIMELINE.zoomStart) / (TIMELINE.zoomEnd - TIMELINE.zoomStart)
        );
        introCamera.position.lerpVectors(zoomFromPos, camEndPos, zProgress);
        currentLook.lerpVectors(zoomFromLook, camEndLook, zProgress);
        introCamera.lookAt(currentLook);
      }

      // 5) 마지막 하얀 전환 시작
      if (!whiteTriggered && elapsed >= TIMELINE.whiteStart) {
        whiteTriggered = true;
        whiteFade.classList.add('show');
      }

      renderer.render(introScene, introCamera);

      // 6) 연출 끝 → 기존 초대장 컷신으로 연결
      if (elapsed >= TIMELINE.totalEnd) {
        finish(false);
      }
    });
  });
}
