// 주민 NPC 산책: 자기 자리(home) 근처를 천천히 걷다 멈추다 반복한다.
// - 목적지는 home 반경 안에서 고르고, 분수·바닥등·벤치·게시판·노점 등 충돌체에 닿지 않는 곳만 고른다.
// - 걷는 동안에도 resolveCollisions 로 밀어내서 물체를 통과하지 않는다.
// - 낮은 사양 배려: 산책 범위 근처 충돌체만 처음에 한 번 추려 두고, 매 프레임 계산은 그 목록만 쓴다.
import { resolveCollisions, isBlocked } from '../systems/collision.js';

const TWO_PI = Math.PI * 2;

function colliderNear(c, x, z, range) {
  if (c.type === 'circle') return Math.hypot(c.x - x, c.z - z) <= range + c.r;
  const extent = Math.hypot(c.hw || 0, c.hd || 0);
  return Math.hypot(c.x - x, c.z - z) <= range + extent;
}

export function createWanderer({
  root,
  collider,
  colliders = [],
  radius = 2.0,
  bodyRadius = 0.45,
  speed = 0.75,
  idleMin = 3,
  idleMax = 7
}) {
  const homeX = root.position.x;
  const homeZ = root.position.z;

  // 산책 범위 + 여유 거리 안의 충돌체만 (자기 자신 충돌 원은 제외)
  const nearby = colliders.filter((c) => c && c !== collider && colliderNear(c, homeX, homeZ, radius + 1.5));

  let state = 'idle';
  let idleTimer = 1.5 + Math.random() * 3; // 두 주민이 동시에 출발하지 않도록 첫 대기 시간을 섞음
  let targetX = homeX;
  let targetZ = homeZ;
  let heading = root.rotation.y;
  let walkTime = 0;
  let maxWalkTime = 0;

  const margin = bodyRadius + 0.15;

  function isPathClear(fromX, fromZ, toX, toZ) {
    const len = Math.hypot(toX - fromX, toZ - fromZ);
    const steps = Math.max(1, Math.ceil(len / 0.3));
    for (let i = 1; i <= steps; i++) {
      const t = i / steps;
      if (isBlocked(fromX + (toX - fromX) * t, fromZ + (toZ - fromZ) * t, margin, nearby)) return false;
    }
    return true;
  }

  // 자리 근처의 빈 곳 하나 고르기 (못 찾으면 home 으로 돌아감)
  function pickTarget() {
    const px = root.position.x;
    const pz = root.position.z;
    for (let tries = 0; tries < 8; tries++) {
      const a = Math.random() * TWO_PI;
      const r = radius * Math.sqrt(0.15 + Math.random() * 0.85);
      const tx = homeX + Math.cos(a) * r;
      const tz = homeZ + Math.sin(a) * r;
      if (Math.hypot(tx - px, tz - pz) < 0.8) continue; // 너무 짧은 걸음은 건너뜀
      if (isPathClear(px, pz, tx, tz)) return [tx, tz];
    }
    if (Math.hypot(homeX - px, homeZ - pz) > 0.5) return [homeX, homeZ];
    return null;
  }

  function startIdle(min = idleMin, max = idleMax) {
    state = 'idle';
    idleTimer = min + Math.random() * (max - min);
  }

  return {
    // 플레이어가 다가오거나 대화 중일 때: 걷기를 멈추고 잠깐 쉬었다가 다시 산책
    pause() {
      if (state === 'walk' || idleTimer < 1.5) startIdle(1.5, 3);
    },

    // 반환값: { moving: 걷는 중인지, heading: 바라볼 방향(라디안) }
    update(dt) {
      if (state === 'idle') {
        idleTimer -= dt;
        if (idleTimer <= 0) {
          const t = pickTarget();
          if (t) {
            [targetX, targetZ] = t;
            state = 'walk';
            walkTime = 0;
            maxWalkTime = Math.hypot(targetX - root.position.x, targetZ - root.position.z) / speed * 1.6 + 1.5;
          } else {
            startIdle();
          }
        }
        return { moving: false, heading };
      }

      const pos = root.position;
      const dx = targetX - pos.x;
      const dz = targetZ - pos.z;
      const dist = Math.hypot(dx, dz);
      walkTime += dt;

      // 도착했거나, 무언가에 막혀 너무 오래 걸리면 그 자리에서 쉬기
      if (dist < 0.12 || walkTime > maxWalkTime) {
        startIdle();
        return { moving: false, heading };
      }

      heading = Math.atan2(dx, dz);
      const step = Math.min(dist, speed * dt);
      pos.x += (dx / dist) * step;
      pos.z += (dz / dist) * step;
      resolveCollisions(pos, bodyRadius, nearby);

      // 산책 범위를 벗어나지 않게 제한
      const hx = pos.x - homeX;
      const hz = pos.z - homeZ;
      const hd = Math.hypot(hx, hz);
      const limit = radius + 0.3;
      if (hd > limit) {
        pos.x = homeX + (hx / hd) * limit;
        pos.z = homeZ + (hz / hd) * limit;
      }

      if (collider) {
        collider.x = pos.x;
        collider.z = pos.z;
      }
      return { moving: true, heading };
    }
  };
}
