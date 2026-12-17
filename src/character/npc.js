import { NPC_DATA } from '../data/dialogue.js';
import { buildRabbitToy, animateRabbit, buildFoxToy, animateFox } from './animalNpcs.js';
import { buildOtterGuardModel, animateOtterGuard } from './otterNpc.js';
import { createWanderer } from './npcWander.js';

// 걸을 때 다리·팔을 앞뒤로 흔들고 몸을 살짝 통통 튀게 함 (blend 0 = 가만히 선 자세)
function applyWalkPose(model, phase, blend) {
  const swing = Math.sin(phase);
  if (model.legs) {
    model.legs[0].rotation.x = swing * 0.55 * blend;
    model.legs[1].rotation.x = -swing * 0.55 * blend;
  }
  if (model.arms) {
    model.arms[0].rotation.x = -swing * 0.4 * blend;
    model.arms[1].rotation.x = swing * 0.4 * blend;
  }
  return Math.abs(Math.cos(phase)) * 0.035 * blend;
}

// 동물 NPC 모델 빌더 레지스트리 (추후 동물 NPC 추가 시 확장 가능)
const NPC_BUILDERS = {
  rabbit: {
    build: buildRabbitToy,
    interactRadius: 2.8,
    overheadRadius: 5.5,
    headHeight: 2.18,
    animate(model, time) {
      animateRabbit(model, time);
    }
  },
  fox: {
    build: buildFoxToy,
    interactRadius: 2.8,
    overheadRadius: 5.5,
    headHeight: 1.90,
    animate(model, time) {
      animateFox(model, time);
    }
  },
  otter: {
    build: buildOtterGuardModel,
    interactRadius: 2.9,
    overheadRadius: 6.0,
    headHeight: 1.92,
    animate(model, time) {
      animateOtterGuard(model, time);
    }
  }
};

// 동물 NPC 객체 생성 팩토리 (기존 외형·애니메이션·충돌 100% 유지)
export function createNPC(type, x, z, initialRotY = 0, overrides = {}) {
  const builderSpec = NPC_BUILDERS[type] || NPC_BUILDERS.fox;
  const model = builderSpec.build();
  const baseData = NPC_DATA[type] || NPC_DATA.fox;
  const data = { ...baseData, ...(overrides.data || {}) };

  model.root.position.set(x, 0, z);
  model.root.rotation.y = initialRotY;
  model.root.name = `npc-${overrides.id || type}`;

  let time = Math.random() * 10;
  let currentRotY = initialRotY;
  let restRotY = initialRotY; // 쉬고 있을 때 바라보는 방향 (산책하면 마지막으로 걸은 방향)
  let joyTimer = 0;
  let wanderer = null; // enableWander() 를 부른 주민만 산책 (달이는 제자리)
  let walkPhase = 0;
  let walkBlend = 0;

  const turnToward = (target, rate, dt) => {
    let diff = target - currentRotY;
    diff = Math.atan2(Math.sin(diff), Math.cos(diff));
    currentRotY += diff * (1 - Math.exp(-rate * dt));
    model.root.rotation.y = currentRotY;
  };

  return {
    id: overrides.id || data.id || type,
    type,
    data,
    root: model.root,
    position: model.root.position,
    collider: { type: 'circle', x, z, r: overrides.colliderRadius ?? 0.55 },

    // 자기 자리 근처 산책 켜기 (colliders: 마을 충돌체 목록, radius: 산책 반경)
    enableWander(options = {}) {
      wanderer = createWanderer({
        root: model.root,
        collider: this.collider,
        colliders: options.colliders || [],
        radius: options.radius ?? 2.0,
        bodyRadius: options.bodyRadius ?? 0.45,
        speed: options.speed ?? 0.75
      });
    },
    interactRadius: overrides.interactRadius ?? builderSpec.interactRadius ?? 2.8,
    overheadRadius: overrides.overheadRadius ?? builderSpec.overheadRadius ?? 5.5,
    headHeight: overrides.headHeight ?? builderSpec.headHeight ?? 1.8,
    talkable: data.talkable !== false,

    // 아이템 전달 등 기쁜 순간의 짧은 점프/반응 애니메이션 (기존 3D 모델 유지)
    playJoyReaction(duration = 2.2) {
      joyTimer = Math.max(joyTimer, duration);
    },

    // 플레이어를 바라보는 회전 및 아이들 애니메이션
    update(dt, playerPos = null, isTalking = false) {
      time += dt;

      builderSpec.animate(model, time, isTalking);

      // 대화 중이거나 플레이어가 근접하면 멈춰서 플레이어 쪽으로 몸을 회전
      let facePlayerRotY = null;
      if (playerPos) {
        const dx = playerPos.x - model.root.position.x;
        const dz = playerPos.z - model.root.position.z;
        if (isTalking || Math.hypot(dx, dz) < 3.0) {
          facePlayerRotY = Math.atan2(dx, dz);
        }
      }

      // 산책: 플레이어가 가까이 있거나 기쁨 반응 중이면 멈춤
      let moving = false;
      if (wanderer) {
        if (facePlayerRotY !== null || joyTimer > 0) {
          wanderer.pause();
        } else {
          const result = wanderer.update(dt);
          moving = result.moving;
          if (moving) restRotY = result.heading;
        }
      }
      walkBlend += ((moving ? 1 : 0) - walkBlend) * (1 - Math.exp(-8 * dt));
      if (walkBlend < 0.01) walkBlend = 0;
      if (moving) walkPhase += dt * 7.5;
      const bob = wanderer ? applyWalkPose(model, walkPhase, walkBlend) : 0;

      if (joyTimer > 0) {
        joyTimer = Math.max(0, joyTimer - dt);
        const hop = Math.abs(Math.sin(time * 9.5)) * 0.22 * Math.min(1, joyTimer * 1.4);
        model.root.position.y = hop;
        if (model.tail) {
          model.tail.rotation.y = Math.sin(time * 12) * 0.52;
        }
      } else if (model.root.position.y !== bob) {
        model.root.position.y = bob;
      }

      if (facePlayerRotY !== null) {
        turnToward(facePlayerRotY, 8, dt);
        return;
      }

      // 걷는 방향 또는 쉬는 방향으로 서서히 회전
      turnToward(restRotY, moving ? 6 : 4, dt);
    }
  };
}
