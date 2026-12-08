// 단순 2D(XZ 평면) 충돌: 원형 / 회전 박스(OBB) 콜라이더 + 마을 경계.
// 콜라이더: { type:'circle', x, z, r } | { type:'box', x, z, hw, hd, rot }  (rot = Y축 회전)

// 원(pos, radius)이 콜라이더와 겹치면 밖으로 밀어낸다.
export function resolveCollisions(pos, radius, colliders) {
  for (let iter = 0; iter < 2; iter++) {
    for (const c of colliders) {
      if (c.type === 'circle') {
        const dx = pos.x - c.x;
        const dz = pos.z - c.z;
        const min = c.r + radius;
        const d2 = dx * dx + dz * dz;
        if (d2 < min * min) {
          const d = Math.sqrt(d2) || 0.0001;
          pos.x = c.x + (dx / d) * min;
          pos.z = c.z + (dz / d) * min;
        }
      } else {
        pushOutOfBox(pos, radius, c);
      }
    }
  }
}

function pushOutOfBox(pos, radius, c) {
  const cos = Math.cos(c.rot);
  const sin = Math.sin(c.rot);
  const dx = pos.x - c.x;
  const dz = pos.z - c.z;
  // 월드 → 박스 로컬
  const lx = dx * cos - dz * sin;
  const lz = dx * sin + dz * cos;
  const cx = Math.max(-c.hw, Math.min(c.hw, lx));
  const cz = Math.max(-c.hd, Math.min(c.hd, lz));
  let nx = lx - cx;
  let nz = lz - cz;
  const d2 = nx * nx + nz * nz;
  let px;
  let pz;
  if (d2 > 0) {
    if (d2 >= radius * radius) return;
    const d = Math.sqrt(d2);
    px = cx + (nx / d) * radius;
    pz = cz + (nz / d) * radius;
  } else {
    // 중심이 박스 안: 가장 가까운 면으로 탈출
    const ox = c.hw - Math.abs(lx);
    const oz = c.hd - Math.abs(lz);
    if (ox < oz) {
      px = Math.sign(lx || 1) * (c.hw + radius);
      pz = lz;
    } else {
      px = lx;
      pz = Math.sign(lz || 1) * (c.hd + radius);
    }
  }
  // 로컬 → 월드
  pos.x = c.x + px * cos + pz * sin;
  pos.z = c.z - px * sin + pz * cos;
}

// 마을 경계(원형) 밖으로 나가지 못하게 한다.
export function clampToBoundary(pos, boundaryRadius) {
  const d = Math.hypot(pos.x, pos.z);
  if (d > boundaryRadius) {
    pos.x *= boundaryRadius / d;
    pos.z *= boundaryRadius / d;
  }
}

// 실내 경계(사각 바운딩 박스) 밖으로 나가지 못하게 한다.
export function clampToBox(pos, radius, box) {
  pos.x = Math.max(box.minX + radius, Math.min(box.maxX - radius, pos.x));
  pos.z = Math.max(box.minZ + radius, Math.min(box.maxZ - radius, pos.z));
}

// 섬(원형) + 남쪽 부두(사각 통로) 경계 안에 있는지 판정한다.
export function isInsideBoundary(x, z, radius, boundary) {
  if (boundary == null) return true;
  if (typeof boundary === 'number') {
    return Math.hypot(x, z) <= boundary - radius;
  }
  if (boundary.type === 'island_with_dock') {
    const cx = boundary.cx || 0;
    const cz = boundary.cz || 0;
    const r = boundary.radius - radius;
    if (Math.hypot(x - cx, z - cz) <= r) return true;
    const d = boundary.dock;
    if (
      d &&
      x >= d.minX + radius &&
      x <= d.maxX - radius &&
      z >= d.minZ &&
      z <= d.maxZ - radius
    ) {
      return true;
    }
    return false;
  }
  if (boundary.minX !== undefined) {
    return (
      x >= boundary.minX + radius &&
      x <= boundary.maxX - radius &&
      z >= boundary.minZ + radius &&
      z <= boundary.maxZ - radius
    );
  }
  return true;
}

// 섬(원형) + 부두(직사각 통로) 합집합 밖으로 나가지 못하게 부드럽게 제한한다.
export function clampToIslandWithDock(pos, radius, boundary) {
  if (isInsideBoundary(pos.x, pos.z, radius, boundary)) return;

  const cx = boundary.cx || 0;
  const cz = boundary.cz || 0;
  const r = Math.max(0.1, boundary.radius - radius);

  // 1) 원형 섬 경계 위의 가장 가까운 점
  const dx = pos.x - cx;
  const dz = pos.z - cz;
  const dist = Math.hypot(dx, dz) || 0.0001;
  const circX = cx + (dx / dist) * r;
  const circZ = cz + (dz / dist) * r;
  const dCircSq = (pos.x - circX) ** 2 + (pos.z - circZ) ** 2;

  // 2) 부두 통로 위의 가장 가까운 점
  const d = boundary.dock;
  if (d) {
    const dockX = Math.max(d.minX + radius, Math.min(d.maxX - radius, pos.x));
    const dockZ = Math.max(d.minZ, Math.min(d.maxZ - radius, pos.z));
    const dDockSq = (pos.x - dockX) ** 2 + (pos.z - dockZ) ** 2;
    if (dDockSq < dCircSq) {
      pos.x = dockX;
      pos.z = dockZ;
      return;
    }
  }

  pos.x = circX;
  pos.z = circZ;
}

// 카메라 등 점이 콜라이더 안(또는 margin 이내)에 있는지
export function isBlocked(x, z, margin, colliders) {
  const p = { x, z };
  for (const c of colliders) {
    if (c.type === 'circle') {
      if (Math.hypot(x - c.x, z - c.z) < c.r + margin) return true;
    } else {
      const cos = Math.cos(c.rot);
      const sin = Math.sin(c.rot);
      const dx = p.x - c.x;
      const dz = p.z - c.z;
      const lx = dx * cos - dz * sin;
      const lz = dx * sin + dz * cos;
      if (Math.abs(lx) < c.hw + margin && Math.abs(lz) < c.hd + margin) return true;
    }
  }
  return false;
}
