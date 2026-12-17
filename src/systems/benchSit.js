// 광장 벤치에 앉기 / 일어나기
// - 플레이어 위치(player.position)는 벤치 바로 앞 '서는 자리'에 그대로 두고,
//   캐릭터 모델(character.root)만 벤치 쪽으로 살짝 옮겨 앉은 모습처럼 보이게 합니다.
//   → 충돌 처리·카메라·저장 위치가 모두 벤치 앞 빈 땅 기준이라 일어날 때 벤치에 끼지 않습니다.
// - 매 프레임 캐릭터 기본 애니메이션(character.update) 다음에 앉은 자세를 덮어씁니다.

const SIT_BLEND_SPEED = 9; // 앉는 동작이 자연스럽게 이어지는 속도 (클수록 빠름)
const CAMERA_TURN_SPEED = 4.5; // 카메라가 앞쪽/원래 자리로 돌아가는 속도
const CAMERA_TOWARD_FOUNTAIN = 0.4; // 정면에서 분수 쪽으로 카메라를 살짝 돌리는 비율 (0 = 벤치 정면)

// 캐릭터 종류별 앉은 자세 값 (엉덩이 높이가 달라서 모델을 올리는 높이도 다름)
const POSES = {
  female: { lift: 0.09, thigh: -1.42, knee: 0, arm: -0.62 },
  male: { lift: 0.135, thigh: -1.5, knee: 1.2, arm: -0.6 }
};

function findKnee(legPivot) {
  if (!legPivot) return null;
  return legPivot.children.find((c) => c.name === 'knee') || null;
}

// 두 각도 사이의 가장 짧은 차이 (-π ~ π)
function angleDiff(to, from) {
  const d = to - from;
  return Math.atan2(Math.sin(d), Math.cos(d));
}

// followCamera: (선택) 앉을 때 앞쪽으로 돌리고 일어나면 원래 방향으로 돌려 놓을 3인칭 카메라
export function createBenchSitSystem(player, followCamera = null) {
  const character = player.userData.character;
  const parts = character.parts || {};
  const isMale = character.root.name === 'character-male';
  const pose = isMale ? POSES.male : POSES.female;
  const kneeL = findKnee(parts.legL);
  const kneeR = findKnee(parts.legR);

  let seat = null; // 지금 앉아 있는 벤치 정보
  let blend = 0; // 0 = 서 있음, 1 = 완전히 앉음
  let savedCameraYaw = null; // 앉기 전 카메라 방향 (일어나면 여기로 복귀)
  let cameraTargetYaw = null; // 지금 카메라가 부드럽게 돌아가는 목표 방향 (null = 돌리는 중 아님)

  // 카메라를 목표 방향으로 조금씩 돌리기. 사용자가 마우스로 돌리면 즉시 멈추고 사용자 조작을 따름
  function updateCamera(dt, userLooked) {
    if (!followCamera || cameraTargetYaw === null) return;
    if (userLooked) {
      cameraTargetYaw = null;
      return;
    }
    const diff = angleDiff(cameraTargetYaw, followCamera.yaw);
    if (Math.abs(diff) < 0.005) {
      followCamera.yaw = cameraTargetYaw;
      cameraTargetYaw = null;
      return;
    }
    followCamera.yaw += diff * (1 - Math.exp(-CAMERA_TURN_SPEED * dt));
  }

  function resetPose() {
    character.root.position.set(0, 0, 0);
    if (parts.head) parts.head.rotation.y = 0;
  }

  return {
    isSitting() {
      return seat !== null;
    },

    // seat: { x, z, rotY, depth, lookAt: { x, z } }
    sit(target) {
      if (!target) return;
      seat = target;
      blend = 0;
      // 벤치 앞 서는 자리로 맞추고 벤치가 바라보는 방향(분수 쪽 광장)으로 돌려 앉기
      player.position.set(target.x, 0, target.z);
      player.rotation.y = target.rotY;

      // 카메라를 캐릭터 앞쪽(분수 쪽으로 살짝 치우친 정면)으로 돌려 앉은 모습이 보이게
      if (followCamera) {
        savedCameraYaw = followCamera.yaw;
        let yaw = target.rotY;
        if (target.lookAt) {
          const toFountain = Math.atan2(target.lookAt.x - target.x, target.lookAt.z - target.z);
          yaw += angleDiff(toFountain, target.rotY) * CAMERA_TOWARD_FOUNTAIN;
        }
        // 현재 방향에서 가장 짧게 도는 쪽으로 목표값 정리
        cameraTargetYaw = followCamera.yaw + angleDiff(yaw, followCamera.yaw);
      }
    },

    stand() {
      if (!seat) return;
      seat = null;
      blend = 0;
      resetPose();
      // 앉기 전 카메라 방향으로 부드럽게 복귀
      if (followCamera && savedCameraYaw !== null) {
        cameraTargetYaw = followCamera.yaw + angleDiff(savedCameraYaw, followCamera.yaw);
        savedCameraYaw = null;
      }
    },

    // main.js 루프에서 호출. userLooked = 이번 프레임에 마우스로 카메라를 돌렸는지
    updateCamera(dt, userLooked = false) {
      updateCamera(dt, userLooked);
    },

    // main.js 루프에서 updatePlayer() 바로 다음에 호출 (앉은 자세 덮어쓰기)
    update(dt) {
      if (!seat) return;
      blend += (1 - blend) * (1 - Math.exp(-SIT_BLEND_SPEED * dt));
      const k = blend;

      // 모델을 벤치 좌석 위로 이동 (플레이어 기준 뒤쪽 = 벤치 쪽)
      character.root.position.set(0, pose.lift * k, -seat.depth * k);

      // 다리: 허벅지를 앞으로, (무릎이 있는 캐릭터는) 종아리를 아래로
      if (parts.legL) parts.legL.rotation.x = pose.thigh * k;
      if (parts.legR) parts.legR.rotation.x = pose.thigh * k;
      if (kneeL) kneeL.rotation.x = pose.knee * k;
      if (kneeR) kneeR.rotation.x = pose.knee * k;

      // 팔: 손을 무릎 위에 살포시
      if (parts.armL) parts.armL.rotation.x = pose.arm * k;
      if (parts.armR) parts.armR.rotation.x = pose.arm * k;

      // 고개: 분수 쪽으로 살짝 돌리기 (너무 꺾이지 않게 제한)
      if (parts.head && seat.lookAt) {
        const want = Math.atan2(seat.lookAt.x - seat.x, seat.lookAt.z - seat.z);
        let diff = want - seat.rotY;
        diff = Math.atan2(Math.sin(diff), Math.cos(diff));
        const yaw = Math.max(-0.55, Math.min(0.55, diff));
        parts.head.rotation.y = yaw * k;
      }
    }
  };
}
