import { NPC_DATA } from '../data/dialogue.js';
import { buildRabbitToy, animateRabbit, buildFoxToy, animateFox } from './animalNpcs.js';
import { buildOtterGuardModel, animateOtterGuard } from './otterNpc.js';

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
  let joyTimer = 0;

  return {
    id: overrides.id || data.id || type,
    type,
    data,
    root: model.root,
    position: model.root.position,
    collider: { type: 'circle', x, z, r: overrides.colliderRadius ?? 0.55 },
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

      if (joyTimer > 0) {
        joyTimer = Math.max(0, joyTimer - dt);
        const hop = Math.abs(Math.sin(time * 9.5)) * 0.22 * Math.min(1, joyTimer * 1.4);
        model.root.position.y = hop;
        if (model.tail) {
          model.tail.rotation.y = Math.sin(time * 12) * 0.52;
        }
      } else if (model.root.position.y !== 0) {
        model.root.position.y = 0;
      }

      // 대화 중이거나 플레이어가 근접하면 플레이어 쪽으로 몸을 살짝 회전
      if (playerPos) {
        const dx = playerPos.x - model.root.position.x;
        const dz = playerPos.z - model.root.position.z;
        const dist = Math.hypot(dx, dz);

        if (isTalking || dist < 3.0) {
          const targetRotY = Math.atan2(dx, dz);
          let diff = targetRotY - currentRotY;
          diff = Math.atan2(Math.sin(diff), Math.cos(diff));
          currentRotY += diff * (1 - Math.exp(-8 * dt));
          model.root.rotation.y = currentRotY;
          return;
        }
      }

      // 원래 각도로 서서히 복귀
      let diff = initialRotY - currentRotY;
      diff = Math.atan2(Math.sin(diff), Math.cos(diff));
      currentRotY += diff * (1 - Math.exp(-4 * dt));
      model.root.rotation.y = currentRotY;
    }
  };
}
