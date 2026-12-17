// LITTLE DAY - 광장 잡화점 실내 (구경 전용, 사고팔기 없음)
// 내 집 실내(cottageInterior.js)와 같은 반환 구조(group, colliders, triggers, boundaryBox, cameraSettings, spawnPos, occluders)를 사용합니다.
// 낮은 사양을 위해 선반 위 작은 물건(과일·병·상자)은 InstancedMesh(같은 모양을 한 번에 그리기)로 묶고, 조명은 그림자 없는 실내등 1개만 씁니다.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { clay } from './materials.js';
import { createRoundIconBadge } from './houseRound.js';

const rbox = (w, h, d, r = 0.08) => new RoundedBoxGeometry(w, h, d, 3, r);

function mk(geo, color, [x, y, z], [rx, ry, rz] = [0, 0, 0], parent = null) {
  const m = new THREE.Mesh(geo, clay(color));
  m.position.set(x, y, z);
  m.rotation.set(rx, ry, rz);
  m.castShadow = true;
  m.receiveShadow = true;
  if (parent) parent.add(m);
  return m;
}

// 같은 모양 물건 여러 개를 한 번에 그리는 묶음 (색은 하나씩 다르게)
function createInstanceBatch(geo) {
  const items = [];
  return {
    add(x, y, z, color, sx = 1, sy = sx, sz = sx, ry = 0) {
      items.push({ x, y, z, color, sx, sy, sz, ry });
    },
    build() {
      const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, metalness: 0 });
      const mesh = new THREE.InstancedMesh(geo, mat, Math.max(1, items.length));
      const m = new THREE.Matrix4();
      const q = new THREE.Quaternion();
      const e = new THREE.Euler();
      const p = new THREE.Vector3();
      const s = new THREE.Vector3();
      const c = new THREE.Color();
      items.forEach((it, i) => {
        e.set(0, it.ry, 0);
        q.setFromEuler(e);
        p.set(it.x, it.y, it.z);
        s.set(it.sx, it.sy, it.sz);
        m.compose(p, q, s);
        mesh.setMatrixAt(i, m);
        mesh.setColorAt(i, c.setHex(it.color));
      });
      mesh.count = items.length;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      return mesh;
    }
  };
}

export function createGeneralStoreInterior() {
  const group = new THREE.Group();
  group.name = 'general-store-interior';
  const colliders = [];
  const occluders = [];

  const addOccluder = (obj) => {
    if (!obj) return;
    obj.traverse((child) => {
      if (child.isMesh) occluders.push(child);
    });
  };
  const addWall = (mesh) => {
    group.add(mesh);
    addOccluder(mesh);
    return mesh;
  };

  // 가게 크기: 폭 7.2m (x: -3.6 ~ 3.6), 깊이 6.4m (z: -3.2 ~ 3.2), 높이 3.2m, 출입문은 남쪽(+z)
  const ROOM_W = 7.2;
  const ROOM_D = 6.4;
  const ROOM_H = 3.2;

  // 팔레트 (잡화점 바깥의 빨간 지붕·크림 줄무늬와 맞춘 또렷한 색)
  const C_WALL = 0xfff0dc; // 크림 벽
  const C_WAINSCOT = 0xf08a6e; // 아래쪽 벽 판 (산호빛 빨강)
  const C_TRIM = 0xfff6e6; // 몰딩
  const C_FLOOR = 0xd9a06c; // 원목 바닥
  const C_FLOOR_TILE = 0xc98c58; // 바닥 줄무늬
  const C_WOOD = 0xa8693f; // 진한 나무
  const C_WOOD_LIGHT = 0xe2ae78; // 밝은 나무
  const C_RED = 0xe8604c; // 가게 대표색
  const C_MINT = 0x6fcfb0;
  const C_BRASS = 0xffc531;
  const C_BASKET = 0xc98a4a;

  // ---------- 1. 바닥 (원목 + 넓은 줄무늬) ----------
  group.add(mk(rbox(ROOM_W, 0.2, ROOM_D, 0.05), C_FLOOR, [0, -0.1, 0]));
  for (let i = 0; i < 4; i++) {
    const x = -ROOM_W / 2 + 0.9 + i * 1.8;
    group.add(mk(new THREE.BoxGeometry(0.9, 0.012, ROOM_D - 0.1), C_FLOOR_TILE, [x, 0.006, 0]));
  }

  // ---------- 2. 벽 (아래쪽 산호빛 판 + 크림 벽, 위는 카메라 시야를 위해 열림) ----------
  const WAIN_H = 1.0;
  const wallWithWainscot = (w, d, x, z) => {
    addWall(mk(rbox(w, ROOM_H, d, 0.08), C_WALL, [x, ROOM_H / 2, z]));
    const ww = w > d ? w : w + 0.04;
    const wd = d > w ? d : d + 0.04;
    addWall(mk(rbox(ww, WAIN_H, wd, 0.05), C_WAINSCOT, [x, WAIN_H / 2, z]));
    addWall(mk(rbox(ww + 0.02, 0.08, wd + 0.02, 0.03), C_TRIM, [x, WAIN_H, z]));
  };
  wallWithWainscot(ROOM_W, 0.2, 0, -ROOM_D / 2); // 북
  wallWithWainscot(0.2, ROOM_D, -ROOM_W / 2, 0); // 서
  wallWithWainscot(0.2, ROOM_D, ROOM_W / 2, 0); // 동

  // 남쪽 벽 (출입문 양옆 분할)
  const DOOR_W = 1.3;
  const sideW = (ROOM_W - DOOR_W) / 2;
  wallWithWainscot(sideW, 0.2, -ROOM_W / 2 + sideW / 2, ROOM_D / 2);
  wallWithWainscot(sideW, 0.2, ROOM_W / 2 - sideW / 2, ROOM_D / 2);
  addWall(mk(rbox(DOOR_W, ROOM_H - 2.2, 0.2, 0.08), C_WALL, [0, ROOM_H - (ROOM_H - 2.2) / 2, ROOM_D / 2]));

  // 출입문 (바깥 문과 같은 빨간 문 + 동그란 창 + 손잡이) + 줄무늬 발매트
  addWall(mk(rbox(DOOR_W + 0.15, 2.25, 0.1, 0.05), C_TRIM, [0, 1.125, ROOM_D / 2 - 0.02]));
  addWall(mk(rbox(DOOR_W - 0.05, 2.15, 0.12, 0.06), 0xb8452f, [0, 1.075, ROOM_D / 2 + 0.01]));
  addWall(mk(new THREE.CylinderGeometry(0.2, 0.2, 0.05, 20), 0xd5edfb, [0, 1.6, ROOM_D / 2 - 0.06], [Math.PI / 2, 0, 0]));
  addWall(mk(new THREE.SphereGeometry(0.055, 12, 8), C_BRASS, [-0.45, 1.05, ROOM_D / 2 - 0.06]));
  // 문 위 작은 종
  group.add(mk(new THREE.SphereGeometry(0.09, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), C_BRASS, [0.45, 2.05, ROOM_D / 2 - 0.12]));
  for (let i = 0; i < 3; i++) {
    group.add(mk(rbox(0.5, 0.025, 0.8, 0.02), i % 2 ? C_TRIM : C_RED, [-0.5 + i * 0.5, 0.013, ROOM_D / 2 - 0.55]));
  }

  // 벽 충돌 박스
  colliders.push({ type: 'box', x: 0, z: -ROOM_D / 2 - 0.1, hw: ROOM_W / 2, hd: 0.2, rot: 0 });
  colliders.push({ type: 'box', x: -ROOM_W / 2 - 0.1, z: 0, hw: 0.2, hd: ROOM_D / 2, rot: 0 });
  colliders.push({ type: 'box', x: ROOM_W / 2 + 0.1, z: 0, hw: 0.2, hd: ROOM_D / 2, rot: 0 });
  colliders.push({ type: 'box', x: 0, z: ROOM_D / 2 + 0.1, hw: ROOM_W / 2, hd: 0.2, rot: 0 });

  // 작은 물건 묶음 (과일·병·상자·병뚜껑)
  const fruits = createInstanceBatch(new THREE.SphereGeometry(1, 12, 9));
  const jars = createInstanceBatch(new THREE.CylinderGeometry(1, 1, 1, 14));
  const boxes = createInstanceBatch(rbox(1, 1, 1, 0.12));

  const FRUIT = [0xff4f4f, 0xffa63a, 0xffd84a, 0x8fd14f];
  const JAR = [0xff8fb0, 0x6fc3e8, 0xffd84a, 0x9a6bd1, 0x8fd14f, 0xff9a4a];
  const BOX = [0x4aa8e0, 0xffc531, 0xff6f8e, 0x6fcfb0, 0xa07cf0, 0xff8a5c];

  // ---------- 3. 북쪽 벽 큰 선반 2개 ----------
  const SHELF_W = 2.5;
  const SHELF_D = 0.5;
  const SHELF_Z = -ROOM_D / 2 + 0.1 + SHELF_D / 2 + 0.02;
  const LEVELS = [0.18, 0.78, 1.38, 1.98];
  const buildShelf = (sx, variant) => {
    const shelf = new THREE.Group();
    shelf.position.set(sx, 0, SHELF_Z);
    mk(rbox(SHELF_W, 2.3, 0.06, 0.03), C_WOOD_LIGHT, [0, 1.15, -SHELF_D / 2 + 0.03], [0, 0, 0], shelf);
    for (const s of [-1, 1]) {
      mk(rbox(0.1, 2.4, SHELF_D, 0.04), C_WOOD, [s * (SHELF_W / 2 - 0.05), 1.2, 0], [0, 0, 0], shelf);
    }
    for (const y of LEVELS) {
      mk(rbox(SHELF_W - 0.1, 0.07, SHELF_D, 0.03), C_WOOD, [0, y, 0], [0, 0, 0], shelf);
    }
    // 꼭대기 빨간 몰딩 + 몽글몽글 술
    mk(rbox(SHELF_W + 0.12, 0.14, SHELF_D + 0.08, 0.05), C_RED, [0, 2.45, 0], [0, 0, 0], shelf);
    for (let i = 0; i < 6; i++) {
      const x = -SHELF_W / 2 + 0.25 + i * ((SHELF_W - 0.5) / 5);
      mk(new THREE.SphereGeometry(0.07, 10, 8), i % 2 ? C_TRIM : C_RED, [x, 2.34, SHELF_D / 2 + 0.03], [0, 0, 0], shelf);
    }
    group.add(shelf);
    addOccluder(shelf);
    colliders.push({ type: 'box', x: sx, z: SHELF_Z, hw: SHELF_W / 2 + 0.05, hd: SHELF_D / 2 + 0.08, rot: 0 });

    // 선반 칸마다 물건 채우기 (월드 좌표)
    const wz = SHELF_Z + 0.02;
    const x0 = sx - SHELF_W / 2 + 0.35;
    const step = (SHELF_W - 0.7) / 5;
    for (let li = 0; li < LEVELS.length; li++) {
      const base = LEVELS[li] + 0.035;
      for (let k = 0; k < 6; k++) {
        const x = x0 + k * step;
        const kind = (li + variant + (k > 2 ? 1 : 0)) % 4;
        const pick = (arr) => arr[(k + li * 2 + variant) % arr.length];
        if (kind === 0) {
          // 과일 바구니
          mk(new THREE.CylinderGeometry(0.15, 0.12, 0.13, 12), C_BASKET, [x, base + 0.065, wz], [0, 0, 0], group);
          const fc = FRUIT[(k + variant) % FRUIT.length];
          fruits.add(x - 0.05, base + 0.16, wz, fc, 0.07);
          fruits.add(x + 0.05, base + 0.16, wz + 0.03, fc, 0.07);
          fruits.add(x, base + 0.21, wz - 0.02, fc, 0.068);
        } else if (kind === 1) {
          // 병 + 뚜껑
          jars.add(x, base + 0.13, wz, pick(JAR), 0.09, 0.26, 0.09);
          jars.add(x, base + 0.28, wz, 0xfff6e6, 0.095, 0.04, 0.095);
        } else if (kind === 2) {
          // 상자 2단
          boxes.add(x, base + 0.12, wz, pick(BOX), 0.26, 0.24, 0.22, (k % 2 ? 0.12 : -0.08));
          if (k % 2 === 0) boxes.add(x, base + 0.33, wz, pick(BOX.slice().reverse()), 0.2, 0.18, 0.18, 0.2);
        } else {
          // 통통한 캔 2개
          jars.add(x - 0.06, base + 0.09, wz, pick(JAR), 0.07, 0.18, 0.07);
          jars.add(x + 0.07, base + 0.09, wz + 0.04, pick(BOX), 0.07, 0.18, 0.07);
        }
      }
    }
  };
  buildShelf(-1.85, 0);
  buildShelf(1.85, 1);

  // 두 선반 사이 벽에 동그란 바구니 그림 간판 (글자 없음) + 아래 작은 꽃 화분
  const badge = createRoundIconBadge('basket', '#c4503f', 0.42, 0x9a6440);
  badge.position.set(0, 2.15, -ROOM_D / 2 + 0.17);
  group.add(badge);
  mk(new THREE.CylinderGeometry(0.2, 0.16, 0.32, 14), 0xc8643e, [0, 0.16, -ROOM_D / 2 + 0.4], [0, 0, 0], group);
  mk(new THREE.SphereGeometry(0.26, 12, 10), 0x4f9a4a, [0, 0.46, -ROOM_D / 2 + 0.4], [0, 0, 0], group).scale.set(1, 0.85, 1);
  for (const [dx, dz] of [[0.12, 0.12], [-0.13, 0.08], [0.02, -0.12]]) {
    fruits.add(dx, 0.62, -ROOM_D / 2 + 0.4 + dz, 0xff6f8e, 0.06);
  }
  colliders.push({ type: 'circle', x: 0, z: -ROOM_D / 2 + 0.4, r: 0.3 });

  // ---------- 4. 서쪽 벽 비스듬한 과일 상자 3개 ----------
  const crateFruit = [0xff4f4f, 0xffa63a, 0x8fd14f];
  for (let i = 0; i < 3; i++) {
    const cz = -0.9 + i * 1.05;
    const cx = -ROOM_W / 2 + 0.55;
    const crate = new THREE.Group();
    crate.position.set(cx, 0, cz);
    mk(rbox(0.75, 0.55, 0.9, 0.05), C_WOOD_LIGHT, [0, 0.275, 0], [0, 0, 0], crate);
    mk(rbox(0.77, 0.08, 0.92, 0.03), C_WOOD, [0, 0.2, 0], [0, 0, 0], crate);
    mk(rbox(0.6, 0.06, 0.78, 0.03), C_WOOD, [0, 0.58, 0], [0, 0, -0.25], crate);
    group.add(crate);
    // 비스듬한 상자 위로 소복이 쌓인 과일
    for (let a = 0; a < 3; a++) {
      for (let b = 0; b < 4; b++) {
        const lx = -0.2 + a * 0.18;
        const lz = -0.3 + b * 0.2;
        const y = 0.66 - lx * 0.26 + (a + b) % 2 * 0.02;
        fruits.add(cx + lx, y, cz + lz, crateFruit[i], 0.085);
      }
    }
    colliders.push({ type: 'box', x: cx, z: cz, hw: 0.42, hd: 0.48, rot: 0 });
  }

  // ---------- 5. 동쪽 계산대 (빨강·크림 줄무늬 앞판 + 계산기 + 종 + 사탕 병) ----------
  const counter = new THREE.Group();
  const CX = ROOM_W / 2 - 0.75;
  const CZ = 0.35;
  counter.position.set(CX, 0, CZ);
  counter.rotation.y = -Math.PI / 2; // 앞면이 방 안쪽(서쪽)을 바라봄
  mk(rbox(2.3, 0.9, 0.75, 0.06), C_WOOD_LIGHT, [0, 0.45, 0], [0, 0, 0], counter);
  for (let i = 0; i < 5; i++) {
    mk(rbox(0.42, 0.7, 0.04, 0.03), i % 2 ? C_TRIM : C_RED, [-0.9 + i * 0.45, 0.45, 0.385], [0, 0, 0], counter);
  }
  mk(rbox(2.45, 0.08, 0.85, 0.03), C_WOOD, [0, 0.94, 0], [0, 0, 0], counter);
  // 동글동글 계산기 (민트 몸통 + 크림 영수증 + 버튼)
  mk(rbox(0.5, 0.26, 0.38, 0.08), C_MINT, [-0.55, 1.11, -0.05], [0, 0, 0], counter);
  mk(rbox(0.36, 0.16, 0.06, 0.04), 0x2f6f5f, [-0.55, 1.27, -0.18], [-0.3, 0, 0], counter);
  mk(rbox(0.16, 0.12, 0.02, 0.01), C_TRIM, [-0.55, 1.33, -0.2], [0, 0, 0], counter);
  for (let i = 0; i < 3; i++) {
    mk(new THREE.SphereGeometry(0.03, 8, 6), [0xff6f8e, 0xffc531, 0xfff6e6][i], [-0.67 + i * 0.12, 1.25, 0.06], [0, 0, 0], counter);
  }
  // 손님 종
  mk(new THREE.CylinderGeometry(0.1, 0.1, 0.02, 14), C_WOOD, [0.15, 0.99, 0.2], [0, 0, 0], counter);
  mk(new THREE.SphereGeometry(0.08, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), C_BRASS, [0.15, 1.0, 0.2], [0, 0, 0], counter);
  // 사탕 병 (유리 대신 연하늘 + 알록달록 사탕)
  mk(new THREE.CylinderGeometry(0.14, 0.14, 0.3, 14), 0xd5edfb, [0.65, 1.13, 0.0], [0, 0, 0], counter);
  mk(new THREE.SphereGeometry(0.08, 10, 8), C_RED, [0.65, 1.32, 0.0], [0, 0, 0], counter);
  group.add(counter);
  addOccluder(counter);
  colliders.push({ type: 'box', x: CX, z: CZ, hw: 0.45, hd: 1.2, rot: 0 });
  // 사탕 병 속 사탕 (월드 좌표: 계산대 회전 -90도 반영)
  const candyColors = [0xff6f8e, 0xffd84a, 0x6fcfb0, 0xa07cf0];
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    fruits.add(CX + Math.cos(a) * 0.06, 1.04 + (i % 2) * 0.08, CZ + 0.65 + Math.sin(a) * 0.06, candyColors[i % 4], 0.04);
  }

  // 계산대 뒤 벽에 걸린 작은 선반 (병 4개)
  mk(rbox(0.3, 0.06, 1.6, 0.03), C_WOOD, [ROOM_W / 2 - 0.25, 1.75, CZ], [0, 0, 0], group);
  for (let i = 0; i < 4; i++) {
    jars.add(ROOM_W / 2 - 0.25, 1.89, CZ - 0.6 + i * 0.4, JAR[i + 1], 0.08, 0.22, 0.08);
    jars.add(ROOM_W / 2 - 0.25, 2.02, CZ - 0.6 + i * 0.4, 0xfff6e6, 0.085, 0.035, 0.085);
  }

  // ---------- 6. 가운데 둥근 진열대 (과일 탑 + 빵 바구니) ----------
  const TX = -0.2;
  const TZ = -0.6;
  const table = new THREE.Group();
  table.position.set(TX, 0, TZ);
  mk(new THREE.CylinderGeometry(0.8, 0.8, 0.1, 24), C_WOOD_LIGHT, [0, 0.72, 0], [0, 0, 0], table);
  mk(new THREE.CylinderGeometry(0.82, 0.82, 0.04, 24), C_RED, [0, 0.66, 0], [0, 0, 0], table);
  mk(new THREE.CylinderGeometry(0.14, 0.2, 0.66, 14), C_WOOD, [0, 0.33, 0], [0, 0, 0], table);
  mk(new THREE.CylinderGeometry(0.42, 0.45, 0.06, 20), C_WOOD, [0, 0.03, 0], [0, 0, 0], table);
  // 2단 접시
  mk(new THREE.CylinderGeometry(0.34, 0.3, 0.05, 18), C_TRIM, [-0.25, 0.8, 0], [0, 0, 0], table);
  mk(new THREE.CylinderGeometry(0.03, 0.03, 0.3, 8), C_TRIM, [-0.25, 0.95, 0], [0, 0, 0], table);
  mk(new THREE.CylinderGeometry(0.2, 0.17, 0.04, 16), C_TRIM, [-0.25, 1.1, 0], [0, 0, 0], table);
  // 빵 바구니
  mk(new THREE.CylinderGeometry(0.24, 0.2, 0.16, 14), C_BASKET, [0.35, 0.85, 0.1], [0, 0, 0], table);
  group.add(table);
  addOccluder(table);
  colliders.push({ type: 'circle', x: TX, z: TZ, r: 0.9 });
  // 접시 위 과일 탑 (월드 좌표)
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    fruits.add(TX - 0.25 + Math.cos(a) * 0.19, 0.89, TZ + Math.sin(a) * 0.19, FRUIT[i % 2], 0.08);
  }
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + 0.4;
    fruits.add(TX - 0.25 + Math.cos(a) * 0.09, 1.18, TZ + Math.sin(a) * 0.09, 0xffd84a, 0.07);
  }
  // 동글동글 빵
  for (const [dx, dz, ry] of [[0.28, 0.05, 0.3], [0.42, 0.16, -0.5], [0.33, 0.2, 1.2]]) {
    fruits.add(TX + dx, 0.97, TZ + dz, 0xe0a050, 0.11, 0.07, 0.07, ry);
  }

  // ---------- 7. 문 옆 장식: 바게트 통(서) + 큰 화분(동) ----------
  const barrel = new THREE.Group();
  const BX = -ROOM_W / 2 + 0.6;
  const BZ = ROOM_D / 2 - 0.65;
  barrel.position.set(BX, 0, BZ);
  mk(new THREE.CylinderGeometry(0.34, 0.3, 0.7, 16), C_WOOD_LIGHT, [0, 0.35, 0], [0, 0, 0], barrel);
  for (const y of [0.15, 0.55]) {
    mk(new THREE.TorusGeometry(0.33, 0.025, 6, 20), C_WOOD, [0, y, 0], [Math.PI / 2, 0, 0], barrel);
  }
  for (const [dx, dz, tilt] of [[-0.1, 0, 0.15], [0.1, 0.05, -0.12], [0, -0.1, 0.05]]) {
    mk(new THREE.CapsuleGeometry(0.06, 0.55, 4, 8), 0xe0a050, [dx, 0.85, dz], [tilt, 0, tilt * 0.6], barrel);
  }
  group.add(barrel);
  colliders.push({ type: 'circle', x: BX, z: BZ, r: 0.4 });

  const PX = ROOM_W / 2 - 0.6;
  const PZ = ROOM_D / 2 - 0.65;
  mk(new THREE.CylinderGeometry(0.3, 0.24, 0.5, 16), 0xc8643e, [PX, 0.25, PZ], [0, 0, 0], group);
  mk(new THREE.SphereGeometry(0.42, 14, 10), 0x4f9a4a, [PX, 0.8, PZ], [0, 0, 0], group).scale.set(1, 1.15, 1);
  colliders.push({ type: 'circle', x: PX, z: PZ, r: 0.38 });

  // 묶음 물건 씬에 추가 (그리기 3번으로 수십 개 물건 표시)
  group.add(fruits.build(), jars.build(), boxes.build());

  // ---------- 8. 천장 등 2개 + 실내 조명 1개 (그림자 없음, 낮은 사양 고려) ----------
  for (const lx of [-1.2, 1.2]) {
    const lamp = new THREE.Group();
    lamp.position.set(lx, 2.75, -0.3);
    mk(new THREE.CylinderGeometry(0.012, 0.012, 0.5, 6), 0x5a4a42, [0, 0.2, 0], [0, 0, 0], lamp);
    mk(new THREE.SphereGeometry(0.26, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), C_RED, [0, -0.05, 0], [0, 0, 0], lamp);
    const bulb = new THREE.Mesh(
      new THREE.SphereGeometry(0.08, 12, 8),
      new THREE.MeshStandardMaterial({ color: 0xfff3c8, emissive: 0xfff3c8, emissiveIntensity: 0.9 })
    );
    bulb.position.set(0, -0.08, 0);
    lamp.add(bulb);
    group.add(lamp);
  }
  const pointLight = new THREE.PointLight(0xffe8cc, 2.6, 10);
  pointLight.position.set(0, 2.5, -0.2);
  group.add(pointLight);

  // ---------- 9. 상호작용 지점 (구경만 가능: 나가기 1개) ----------
  const triggers = {
    exit: {
      id: 'exit',
      name: '마을 광장으로 나가기',
      prompt: '마을 광장으로 나가기',
      x: 0,
      z: 2.4,
      radius: 1.3
    }
  };

  const boundaryBox = {
    minX: -ROOM_W / 2 + 0.5,
    maxX: ROOM_W / 2 - 0.5,
    minZ: -ROOM_D / 2 + 0.5,
    maxZ: ROOM_D / 2 - 0.6
  };

  const cameraSettings = {
    distance: 3.4,
    minDistance: 2.0,
    maxDistance: 4.2,
    yaw: 0,
    pitch: 0.46,
    bounds: {
      minX: -3.4,
      maxX: 3.4,
      minY: 0.9,
      maxY: 3.6,
      minZ: -3.0,
      maxZ: 3.8
    }
  };

  return {
    group,
    colliders,
    triggers,
    boundaryBox,
    cameraSettings,
    spawnPos: new THREE.Vector3(0, 0, 0.95), // 문 안쪽, 진열대 앞에서 가게 안을 바라보며 시작
    occluders
  };
}
