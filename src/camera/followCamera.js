import * as THREE from 'three';

const DEFAULT_DISTANCE = 5.0;
const HEIGHT_OFFSET = 1.0;
const DEFAULT_MIN_PITCH = 0.1;
const DEFAULT_MAX_PITCH = 1.3;
const SENSITIVITY = 0.005;
const ZOOM_SENSITIVITY = 0.003;

// 야외 벽 충돌 및 하늘 올려다보기 파라미터
const COLLISION_RAY_HEIGHT = 1.15;
const COLLISION_WALL_MARGIN = 0.34;
const COLLISION_HARD_MARGIN = 0.18;
const COLLISION_LOOKAHEAD = 0.36;
const COLLISION_MIN_DISTANCE = 0.95;
const LOOKUP_TARGET_BOOST = 0.85;
const MIN_GROUND_CLEARANCE = 0.35;

// 3인칭 추적 카메라 (yaw/pitch는 마우스 드래그, 줌은 마우스 휠, 실내/실외 가변 범위, 벽 충돌 방지 및 하늘 올려다보기 지원)
export function createFollowCamera(camera) {
  const state = {
    yaw: 0,
    pitch: 0.5,
    minPitch: DEFAULT_MIN_PITCH,
    maxPitch: DEFAULT_MAX_PITCH,
    distance: DEFAULT_DISTANCE,
    targetDistance: DEFAULT_DISTANCE,
    effectiveDistance: DEFAULT_DISTANCE,
    pinchLift: 0,
    minDistance: 2.0,
    maxDistance: 8.5,
    bounds: null
  };
  const target = new THREE.Vector3();
  const raycaster = new THREE.Raycaster();
  const fadedMeshes = new Map(); // mesh -> origMaterial
  let occluders = [];
  let occluderRoot = null;

  // 마을 등 야외 대형 구조물 전용 벽 충돌 목록 (실내 occluders 페이드와 분리)
  let rawCollisionObjects = [];
  let collisionEntries = [];
  let collisionCacheDirty = false;
  let candidateMeshes = [];

  // GC 방지용 재사용 벡터/박스
  const _rayOrigin = new THREE.Vector3();
  const _rayDir = new THREE.Vector3();
  const _subTarget = new THREE.Vector3();
  const _subDir = new THREE.Vector3();
  const _camRight = new THREE.Vector3();
  const _camUp = new THREE.Vector3();
  const _worldUp = new THREE.Vector3(0, 1, 0);
  const _offset = new THREE.Vector3();
  const _desired = new THREE.Vector3();
  const _boxHit = new THREE.Vector3();
  const _segRay = new THREE.Ray();

  function buildCollisionCache() {
    collisionEntries = [];
    for (const obj of rawCollisionObjects) {
      if (!obj) continue;
      obj.updateWorldMatrix(true, true);
      const meshes = [];
      let hasInstanced = false;
      obj.traverse((child) => {
        if (child.isMesh) {
          meshes.push(child);
          if (child.isInstancedMesh) hasInstanced = true;
        }
      });
      if (meshes.length === 0) continue;

      const box = new THREE.Box3().setFromObject(obj);
      if (box.isEmpty()) continue;
      box.expandByScalar(0.45);
      collisionEntries.push({ obj, meshes, box, hasInstanced });
    }
    collisionCacheDirty = false;
  }

  function isObjectVisibleInHierarchy(obj) {
    let cur = obj;
    while (cur) {
      if (!cur.visible) return false;
      cur = cur.parent;
    }
    return true;
  }

  // 캐릭터 머리 높이에서 목표 카메라 방향으로 다중 광선을 쏴 가장 가까운 벽/지붕 충돌 거리 계산
  function computeWallCollision(playerPos, desiredPos) {
    if (rawCollisionObjects.length === 0) return null;
    if (collisionCacheDirty) {
      buildCollisionCache();
    }
    if (collisionEntries.length === 0) return null;

    _rayOrigin.set(playerPos.x, playerPos.y + COLLISION_RAY_HEIGHT, playerPos.z);
    _rayDir.subVectors(desiredPos, _rayOrigin);
    const desiredLen = _rayDir.length();
    if (desiredLen < 0.05) return null;
    _rayDir.divideScalar(desiredLen);

    const checkLen = desiredLen + COLLISION_LOOKAHEAD;
    const checkLenSq = checkLen * checkLen;

    // 1단계: 미리 계산된 월드 Box3로 현재 광선 경로에 겹치는 가까운 물체만 선별
    candidateMeshes.length = 0;
    _segRay.set(_rayOrigin, _rayDir);
    for (let i = 0; i < collisionEntries.length; i++) {
      const entry = collisionEntries[i];
      if (!isObjectVisibleInHierarchy(entry.obj)) continue;

      // 북쪽 외곽 숲(InstancedMesh)은 플레이어가 숲 반경 근처에 있을 때만 검사해 중앙 광장 부하 제거
      if (entry.hasInstanced) {
        const distSqToOrigin = entry.box.distanceToPoint(_rayOrigin);
        if (distSqToOrigin > checkLen) continue;
        // 외곽 링 내부 빈 공간(남쪽/중앙 광장)은 빠르게 건너뜀
        const rFromForest = Math.hypot(_rayOrigin.x, _rayOrigin.z + 4);
        if (rFromForest < 15.5) continue;
      }

      if (entry.box.containsPoint(_rayOrigin)) {
        for (let j = 0; j < entry.meshes.length; j++) {
          candidateMeshes.push(entry.meshes[j]);
        }
      } else if (_segRay.intersectBox(entry.box, _boxHit)) {
        if (_boxHit.distanceToSquared(_rayOrigin) <= checkLenSq) {
          for (let j = 0; j < entry.meshes.length; j++) {
            candidateMeshes.push(entry.meshes[j]);
          }
        }
      }
    }

    if (candidateMeshes.length === 0) return null;

    // 2단계: 중심 광선 + 카메라 렌즈 여유(좌우 ±0.24m, 상하 +0.16/-0.14m) 5광선 검사
    _camRight.crossVectors(_rayDir, _worldUp);
    if (_camRight.lengthSq() < 1e-4) {
      _camRight.set(1, 0, 0);
    } else {
      _camRight.normalize();
    }
    _camUp.crossVectors(_camRight, _rayDir).normalize();

    const offsets = [
      [0, 0],
      [0.24, 0],
      [-0.24, 0],
      [0, 0.16],
      [0, -0.14]
    ];

    let minProjectedHit = Infinity;
    for (let k = 0; k < offsets.length; k++) {
      const [ox, oy] = offsets[k];
      _subTarget.copy(desiredPos);
      if (ox !== 0) _subTarget.addScaledVector(_camRight, ox);
      if (oy !== 0) _subTarget.addScaledVector(_camUp, oy);

      _subDir.subVectors(_subTarget, _rayOrigin);
      const subLen = _subDir.length();
      if (subLen < 0.05) continue;
      _subDir.divideScalar(subLen);

      raycaster.set(_rayOrigin, _subDir);
      raycaster.near = 0.15;
      raycaster.far = subLen + COLLISION_LOOKAHEAD;

      const hits = raycaster.intersectObjects(candidateMeshes, false);
      if (hits.length > 0) {
        const cosAngle = Math.max(0.5, _subDir.dot(_rayDir));
        const projDist = hits[0].distance * cosAngle;
        if (projDist < minProjectedHit) {
          minProjectedHit = projDist;
        }
      }
    }

    if (minProjectedHit === Infinity) return null;
    return { hitDist: minProjectedHit, rayLen: desiredLen };
  }

  // 벽에 바짝 붙어 카메라를 위로 들어올릴 때 차양/지붕과 겹치지 않게 최종 위치 한 번 더 검증
  function clampLiftedPositionToObstacles(playerPos, liftedPos) {
    if (candidateMeshes.length === 0) return;
    _rayOrigin.set(playerPos.x, playerPos.y + COLLISION_RAY_HEIGHT, playerPos.z);
    _subDir.subVectors(liftedPos, _rayOrigin);
    const len = _subDir.length();
    if (len < 0.05) return;
    _subDir.divideScalar(len);

    raycaster.set(_rayOrigin, _subDir);
    raycaster.near = 0.15;
    raycaster.far = len + COLLISION_HARD_MARGIN;
    const hits = raycaster.intersectObjects(candidateMeshes, false);
    if (hits.length > 0) {
      const safeLen = Math.max(0.22, hits[0].distance - COLLISION_HARD_MARGIN);
      if (safeLen < len) {
        liftedPos.copy(_rayOrigin).addScaledVector(_subDir, safeLen);
      }
    }
  }

  // 하늘 올려다보기(pitch < 0.1) 시 시선 높이 및 땅 관통 방지 거리 보정 계산
  function computePitchAdjustments(baseDist) {
    if (state.minPitch >= DEFAULT_MIN_PITCH || state.pitch >= DEFAULT_MIN_PITCH) {
      return { targetYOffset: HEIGHT_OFFSET, dist: baseDist };
    }
    const rawT = (DEFAULT_MIN_PITCH - state.pitch) / Math.max(0.001, DEFAULT_MIN_PITCH - state.minPitch);
    const cT = THREE.MathUtils.clamp(rawT, 0, 1);
    const lookUpT = cT * cT * (3 - 2 * cT);

    // 시선 높이를 살짝 위로 올려 최대로 올려다볼 때 캐릭터가 하늘을 가리지 않게 유지
    const targetYOffset = HEIGHT_OFFSET + LOOKUP_TARGET_BOOST * lookUpT;

    // 각도가 낮아질수록 카메라 거리를 부드럽게 축소 (너무 가까이 붙어 캐릭터로 화면이 차는 것은 방지)
    const minPitchDist = Math.min(baseDist, 2.4);
    const scaledDist = Math.max(minPitchDist, baseDist * (1.0 - 0.38 * lookUpT));

    // 땅 위(MIN_GROUND_CLEARANCE 이상)를 유지하는 최대 허용 거리
    let dist = scaledDist;
    const sinP = Math.sin(state.pitch);
    if (sinP < -0.001) {
      const groundMaxDist = Math.max(
        COLLISION_MIN_DISTANCE,
        (targetYOffset - MIN_GROUND_CLEARANCE) / (-sinP)
      );
      dist = Math.min(dist, groundMaxDist);
    }
    return { targetYOffset, dist };
  }

  function fadeMesh(mesh) {
    if (fadedMeshes.has(mesh)) return;
    const origMat = mesh.material;
    fadedMeshes.set(mesh, origMat);

    const mat = origMat.clone();
    mat.transparent = true;
    mat.opacity = 0.22;
    mat.depthWrite = false;
    mesh.material = mat;
  }

  function restoreMesh(mesh) {
    const origMat = fadedMeshes.get(mesh);
    if (!origMat) return;
    mesh.material.dispose();
    mesh.material = origMat;
    fadedMeshes.delete(mesh);
  }

  function clearAllFaded() {
    for (const [mesh, origMat] of fadedMeshes.entries()) {
      mesh.material.dispose();
      mesh.material = origMat;
    }
    fadedMeshes.clear();
  }

  function clampToBounds(pos) {
    if (!state.bounds) return;
    if (state.bounds.minX != null && state.bounds.maxX != null) {
      pos.x = THREE.MathUtils.clamp(pos.x, state.bounds.minX, state.bounds.maxX);
    }
    if (state.bounds.minY != null && state.bounds.maxY != null) {
      pos.y = THREE.MathUtils.clamp(pos.y, state.bounds.minY, state.bounds.maxY);
    }
    if (state.bounds.minZ != null && state.bounds.maxZ != null) {
      pos.z = THREE.MathUtils.clamp(pos.z, state.bounds.minZ, state.bounds.maxZ);
    }
  }

  return {
    get yaw() {
      return state.yaw;
    },
    set yaw(val) {
      state.yaw = val;
    },
    get pitch() {
      return state.pitch;
    },
    set pitch(val) {
      state.pitch = THREE.MathUtils.clamp(val, state.minPitch, state.maxPitch);
    },
    setPitchRange(min, max) {
      state.minPitch = min;
      state.maxPitch = Math.max(min, max);
      state.pitch = THREE.MathUtils.clamp(state.pitch, state.minPitch, state.maxPitch);
    },
    get distance() {
      return state.distance;
    },
    set distance(val) {
      const clamped = THREE.MathUtils.clamp(val, state.minDistance, state.maxDistance);
      state.targetDistance = clamped;
      state.distance = clamped;
      state.effectiveDistance = clamped;
    },
    get targetDistance() {
      return state.targetDistance;
    },
    get minDistance() {
      return state.minDistance;
    },
    get maxDistance() {
      return state.maxDistance;
    },
    setDistance(d, immediate = false) {
      const clamped = THREE.MathUtils.clamp(d, state.minDistance, state.maxDistance);
      state.targetDistance = clamped;
      if (immediate) {
        state.distance = clamped;
        state.effectiveDistance = clamped;
      }
    },
    setDistanceRange(min, max) {
      state.minDistance = Math.max(0.5, min);
      state.maxDistance = Math.max(state.minDistance, max);
      state.targetDistance = THREE.MathUtils.clamp(state.targetDistance, state.minDistance, state.maxDistance);
      state.distance = THREE.MathUtils.clamp(state.distance, state.minDistance, state.maxDistance);
      state.effectiveDistance = THREE.MathUtils.clamp(state.effectiveDistance, COLLISION_MIN_DISTANCE, state.maxDistance);
    },
    zoom(delta) {
      if (!delta) return;
      const safeDelta = THREE.MathUtils.clamp(delta, -400, 400);
      state.targetDistance = THREE.MathUtils.clamp(
        state.targetDistance + safeDelta * ZOOM_SENSITIVITY,
        state.minDistance,
        state.maxDistance
      );
    },
    setBounds(box) {
      state.bounds = box ? { ...box } : null;
    },
    clearBounds() {
      state.bounds = null;
    },
    getBounds() {
      return state.bounds;
    },
    setCollisionObjects(list) {
      rawCollisionObjects = Array.isArray(list) ? list : [];
      collisionEntries = [];
      collisionCacheDirty = true;
    },
    clearCollisionObjects() {
      rawCollisionObjects = [];
      collisionEntries = [];
      collisionCacheDirty = false;
    },
    setOccluders(list, rootGroup = null) {
      clearAllFaded();
      occluders = Array.isArray(list) ? list : [];
      occluderRoot = rootGroup || null;
    },
    clearOccluders() {
      clearAllFaded();
      occluders = [];
      occluderRoot = null;
    },
    setOrientation(yaw, pitch = 0.45) {
      state.yaw = yaw;
      if (pitch != null) {
        state.pitch = THREE.MathUtils.clamp(pitch, state.minPitch, state.maxPitch);
      }
    },
    snap(playerPos) {
      state.distance = state.targetDistance;
      const { targetYOffset, dist: pitchDist } = computePitchAdjustments(state.distance);
      target.set(playerPos.x, playerPos.y + targetYOffset, playerPos.z);

      _offset.set(
        Math.sin(state.yaw) * Math.cos(state.pitch),
        Math.sin(state.pitch),
        Math.cos(state.yaw) * Math.cos(state.pitch)
      );
      _desired.copy(target).addScaledVector(_offset, pitchDist);
      if (!state.bounds) {
        _desired.y = Math.max(playerPos.y + MIN_GROUND_CLEARANCE, _desired.y);
      }
      clampToBounds(_desired);

      // 야외 벽 충돌 즉시 반영 (벽 관통 방지 최우선 + 좁은 틈에선 머리 위로 들어올려 캐릭터 관통 방지)
      let finalDist = pitchDist;
      let finalLift = 0;
      const hitInfo = computeWallCollision(playerPos, _desired);
      if (hitInfo !== null) {
        const wallSafeDist = Math.max(0.22, hitInfo.hitDist - COLLISION_WALL_MARGIN);
        const safeRatio = Math.min(1, wallSafeDist / Math.max(0.05, hitInfo.rayLen));
        finalDist = Math.min(pitchDist, pitchDist * safeRatio);
        if (finalDist < COLLISION_MIN_DISTANCE) {
          const neededY = Math.sqrt(Math.max(0, COLLISION_MIN_DISTANCE * COLLISION_MIN_DISTANCE - finalDist * finalDist));
          finalLift = Math.min(1.05, neededY + 0.12);
        }
        _desired.copy(target).addScaledVector(_offset, finalDist);
        _desired.y += finalLift;
        if (finalLift > 0.01) {
          clampLiftedPositionToObstacles(playerPos, _desired);
        }
        if (!state.bounds) {
          _desired.y = Math.max(playerPos.y + MIN_GROUND_CLEARANCE, _desired.y);
        }
        clampToBounds(_desired);
      }
      state.effectiveDistance = finalDist;
      state.pinchLift = finalLift;
      camera.position.copy(_desired);

      if (occluders && occluders.length > 0) {
        const rayDir = camera.position.clone().sub(target);
        const dist = rayDir.length();
        if (dist > 0.1) {
          rayDir.normalize();
          raycaster.set(target, rayDir);
          raycaster.near = 0.1;
          raycaster.far = dist;
          const hits = raycaster.intersectObjects(occluders, true);
          if (hits.length > 0) {
            const safeDist = Math.max(state.minDistance, hits[0].distance - 0.25);
            if (safeDist < dist) {
              camera.position.copy(target).addScaledVector(rayDir, safeDist);
              clampToBounds(camera.position);
            }
          }
        }
      }

      camera.lookAt(target);
    },
    update(playerPos, look, dt, zoomDelta = 0) {
      state.yaw -= look.dx * SENSITIVITY;
      state.pitch = THREE.MathUtils.clamp(state.pitch + look.dy * SENSITIVITY, state.minPitch, state.maxPitch);

      if (zoomDelta) {
        const safeDelta = THREE.MathUtils.clamp(zoomDelta, -400, 400);
        state.targetDistance = THREE.MathUtils.clamp(
          state.targetDistance + safeDelta * ZOOM_SENSITIVITY,
          state.minDistance,
          state.maxDistance
        );
      }

      // 부드러운 거리 보간 (lerp)
      state.distance += (state.targetDistance - state.distance) * (1 - Math.exp(-12 * dt));

      const { targetYOffset, dist: pitchDist } = computePitchAdjustments(state.distance);
      target.set(playerPos.x, playerPos.y + targetYOffset, playerPos.z);
      _offset.set(
        Math.sin(state.yaw) * Math.cos(state.pitch),
        Math.sin(state.pitch),
        Math.cos(state.yaw) * Math.cos(state.pitch)
      );

      // 야외 벽·지붕 충돌 검사 (현재 목표 줌 거리 기준으로 벽 위치 탐색)
      _desired.copy(target).addScaledVector(_offset, pitchDist);
      if (!state.bounds) {
        _desired.y = Math.max(playerPos.y + MIN_GROUND_CLEARANCE, _desired.y);
      }
      clampToBounds(_desired);

      let wallHitInfo = null;
      if (rawCollisionObjects.length > 0) {
        wallHitInfo = computeWallCollision(playerPos, _desired);
        let targetEffDist = pitchDist;
        let hardCapDist = pitchDist;
        let targetPinchLift = 0;

        if (wallHitInfo !== null) {
          // 벽 밖을 지키는 것을 최우선으로 하되, 틈이 COLLISION_MIN_DISTANCE보다 좁으면 머리 위로 부드럽게 들어올림
          const wallSafeDist = Math.max(0.22, wallHitInfo.hitDist - COLLISION_WALL_MARGIN);
          const wallHardDist = Math.max(0.16, wallHitInfo.hitDist - COLLISION_HARD_MARGIN);
          const safeRatio = Math.min(1, wallSafeDist / Math.max(0.05, wallHitInfo.rayLen));
          const hardRatio = Math.min(1, wallHardDist / Math.max(0.05, wallHitInfo.rayLen));
          targetEffDist = Math.min(pitchDist, pitchDist * safeRatio);
          hardCapDist = Math.min(pitchDist, pitchDist * hardRatio);

          if (targetEffDist < COLLISION_MIN_DISTANCE) {
            const neededY = Math.sqrt(Math.max(0, COLLISION_MIN_DISTANCE * COLLISION_MIN_DISTANCE - targetEffDist * targetEffDist));
            targetPinchLift = Math.min(1.05, neededY + 0.12);
          }
        }

        // 벽에 가까워질 때는 즉시 안전선 안으로 당기고 부드럽게 안착, 벗어날 때는 부드럽게 복귀
        if (wallHitInfo !== null && targetEffDist < state.effectiveDistance) {
          state.effectiveDistance = Math.min(state.effectiveDistance, hardCapDist);
          state.effectiveDistance += (targetEffDist - state.effectiveDistance) * (1 - Math.exp(-20 * dt));
        } else if (targetEffDist < state.effectiveDistance) {
          state.effectiveDistance += (targetEffDist - state.effectiveDistance) * (1 - Math.exp(-14 * dt));
        } else {
          state.effectiveDistance += (targetEffDist - state.effectiveDistance) * (1 - Math.exp(-7.5 * dt));
        }

        const liftRate = targetPinchLift > state.pinchLift ? 18 : 8;
        state.pinchLift += (targetPinchLift - state.pinchLift) * (1 - Math.exp(-liftRate * dt));

        _desired.copy(target).addScaledVector(_offset, state.effectiveDistance);
        _desired.y += state.pinchLift;
        if (wallHitInfo !== null && state.pinchLift > 0.01) {
          clampLiftedPositionToObstacles(playerPos, _desired);
        }
        if (!state.bounds) {
          _desired.y = Math.max(playerPos.y + MIN_GROUND_CLEARANCE, _desired.y);
        }
        clampToBounds(_desired);
      } else {
        state.effectiveDistance = pitchDist;
        state.pinchLift = 0;
      }

      const desired = _desired;

      // 실내 장애물 충돌 감지 및 가림 투명도 처리 (Raycasting - 별장 전용 유지)
      const currentOccludingMeshes = new Set();
      if (occluders && occluders.length > 0) {
        const rayDir = desired.clone().sub(target);
        const desiredDist = rayDir.length();
        if (desiredDist > 0.1) {
          rayDir.normalize();
          raycaster.set(target, rayDir);
          raycaster.near = 0.1;
          raycaster.far = desiredDist;
          const hits = raycaster.intersectObjects(occluders, true);
          if (hits.length > 0) {
            const closest = hits[0];
            // 카메라와 장애물 사이에 안전 여유 거리(offset 0.25m) 적용하여 당김
            const safeDist = Math.max(state.minDistance, closest.distance - 0.25);
            if (safeDist < desiredDist) {
              desired.copy(target).addScaledVector(rayDir, safeDist);
              clampToBounds(desired);
            }

            // 시야를 가리는 장애물 오브젝트(및 그 가구 그룹 전체) 반투명 처리
            for (const hit of hits) {
              let topObj = hit.object;
              while (
                topObj.parent &&
                topObj.parent !== occluderRoot &&
                topObj.parent.type !== 'Scene'
              ) {
                topObj = topObj.parent;
              }
              topObj.traverse((child) => {
                if (child.isMesh) {
                  currentOccludingMeshes.add(child);
                }
              });
            }
          }
        }
      }

      // 더 이상 가리지 않는 오브젝트는 원래 불투명 재질로 즉시 복원
      for (const [mesh] of fadedMeshes.entries()) {
        if (!currentOccludingMeshes.has(mesh)) {
          restoreMesh(mesh);
        }
      }
      // 현재 가리고 있는 오브젝트 반투명 처리
      for (const mesh of currentOccludingMeshes) {
        fadeMesh(mesh);
      }

      // 벽 충돌 중일 때는 보간 경로가 벽/모서리 안으로 처지지 않도록 즉시 안전 지점 추적
      if (wallHitInfo !== null) {
        camera.position.lerp(desired, 1 - Math.exp(-28 * dt));
        // 현재 보간된 카메라 위치까지 시선이 벽에 막히면 즉시 벽 앞(desired)으로 정렬
        const camCheck = computeWallCollision(playerPos, camera.position);
        if (camCheck !== null && camCheck.hitDist < camCheck.rayLen - 0.08) {
          camera.position.copy(desired);
        }
      } else {
        camera.position.lerp(desired, 1 - Math.exp(-12 * dt));
      }
      if (!state.bounds) {
        camera.position.y = Math.max(playerPos.y + MIN_GROUND_CLEARANCE, camera.position.y);
      }
      clampToBounds(camera.position);
      camera.lookAt(target);
    },
  };
}
