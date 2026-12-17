// LITTLE DAY 마을 구역별 배치 도우미 (시안 A: 아늑한 광장 상점가)
// village.js가 길어지지 않도록 지형·광장·상점가·부두 입구·울타리 주택지 배치와 충돌체(colliders) 생성을 분리했습니다.

import * as THREE from 'three';
import { createRoundHouse, createRoundShop, roundHouseCollider, roundPeakY } from './houseRound.js';
import { createPathSegment } from './paths.js';
import { createFlowerBed, createForest } from './plants.js';
import { createLamp, createBench, createRoundGate, createSign } from './props.js';
import { createFlowerFountain } from './flowerFountain.js';
import {
  createFountainGroundLights,
  FOUNTAIN_GROUND_LIGHT_POSITIONS,
  GROUND_LIGHT_COLLIDER_RADIUS
} from './fountainGroundLights.js';
import { createRng } from './materials.js';
import {
  createFence,
  createMailbox,
  createStall,
  createBunting,
  createNoticeBoard,
  createDock,
  createBoat,
  createGuardBooth,
  createTiledPlaza,
  createPlanter,
  createVeggiePatch
} from './villageProps.js';

export const faceTo = (x, z, tx, tz) => Math.atan2(tx - x, tz - z);

// 로컬 좌표를 (x, z, rotY) 월드 좌표로 변환 (울타리 충돌체 계산용)
function localToWorld(ox, oz, rotY, lx, lz) {
  const cos = Math.cos(rotY);
  const sin = Math.sin(rotY);
  return [ox + lx * cos + lz * sin, oz - lx * sin + lz * cos];
}

// 두 월드 점 사이를 막는 회전 박스(OBB) 충돌체 추가 (울타리 벽용)
function addSegmentCollider(colliders, a, b, thickness = 0.24) {
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
  if (len < 0.05) return;
  const rot = Math.atan2(b[0] - a[0], b[1] - a[1]);
  colliders.push({
    type: 'box',
    x: (a[0] + b[0]) / 2,
    z: (a[1] + b[1]) / 2,
    hw: thickness / 2,
    hd: len / 2 + 0.06,
    rot
  });
}

// ---------- 1. 섬 북쪽 숲 (InstancedMesh 기반) ----------
export function buildNorthForest(cx, cz, rIn, rOut, seed, count = 95, maxZ = 2) {
  const rng = createRng(seed);
  const pos = [];
  for (let i = 0; i < count * 3 && pos.length < count; i++) {
    const a = rng() * Math.PI * 2;
    const r = rIn + rng() * (rOut - rIn);
    const x = cx + Math.cos(a) * r;
    const z = cz + Math.sin(a) * r;
    if (z > maxZ) continue;
    // 북쪽 숲 길(x: -3.2 ~ 3.2, z < -18)은 나무가 길을 막지 않게 비워 둠
    if (z < -18 && Math.abs(x) < 3.4) continue;
    pos.push([x, z]);
  }
  return createForest(pos, seed);
}

// ---------- 2. 탁 트인 타일 광장 + 노점 + 의뢰 게시판 + 벤치 + 북쪽 가게 4채 ----------
export function addPlazaAndShops(group, colliders, place, circle, factories = {}, cameraObstacles = null) {
  const makeFountain = factories.fountain || createFlowerFountain;
  const makeBench = factories.bench || createBench;
  const addObstacle = (obj) => {
    if (cameraObstacles && obj) cameraObstacles.push(obj);
  };

  // 넓은 타일 광장 (반지름 7.2) + 꽃 분수 (광장 가로등·깃발 기둥 없이 탁 트이게 유지)
  group.add(createTiledPlaza(7.2));
  const fountain = place(makeFountain(), 0, 0);
  circle(0, 0, 1.75);

  // 꽃 분수 둘레 바닥등 8개 + 각 바닥등 충돌 원 (분수 바깥쪽 동선은 넓게 유지)
  place(createFountainGroundLights(), 0, 0);
  for (const [gx, gz] of FOUNTAIN_GROUND_LIGHT_POSITIONS) {
    circle(gx, gz, GROUND_LIGHT_COLLIDER_RADIUS);
  }

  // 노점 2개 + 충돌 박스
  addObstacle(place(createStall([0x4aa8e0, 0xfffaf2]), -5.3, 0.8, Math.PI / 2));
  colliders.push({ type: 'box', x: -5.3, z: 0.8, hw: 1.0, hd: 0.6, rot: Math.PI / 2 });

  addObstacle(place(createStall([0xff8a5c, 0xfffaf2], [0xffc531, 0xa07cf0, 0xff6a5c]), 5.3, 0.8, -Math.PI / 2));
  colliders.push({ type: 'box', x: 5.3, z: 0.8, hw: 1.0, hd: 0.6, rot: -Math.PI / 2 });

  // 의뢰 게시판 + 충돌 박스
  const boardRot = faceTo(3.2, 5.8, 0, 14);
  addObstacle(place(createNoticeBoard(), 3.2, 5.8, boardRot));
  colliders.push({ type: 'box', x: 3.2, z: 5.8, hw: 1.05, hd: 0.35, rot: boardRot });
  // 게시판 앞면(남쪽 큰길 방향) 1.1 지점: E 키 상호작용 위치 (뒤쪽 벤치 쪽에서는 반응하지 않음)
  const noticeBoardTrigger = {
    x: 3.2 + Math.sin(boardRot) * 1.1,
    z: 5.8 + Math.cos(boardRot) * 1.1,
    radius: 1.4
  };

  // 광장 벤치 2개 + 충돌 박스
  // benchSeats: 벤치 앞면(분수 쪽) 0.8 지점에 E 키로 앉는 자리 (depth = 서는 자리에서 좌석까지 거리)
  const benchSeats = [];
  for (const s of [-1, 1]) {
    const bx = s * 2.6;
    const bz = 3.6;
    const benchRot = Math.PI;
    place(makeBench(), bx, bz, benchRot);
    colliders.push({ type: 'box', x: bx, z: bz, hw: 0.9, hd: 0.45, rot: benchRot });
    benchSeats.push({
      id: s < 0 ? 'bench_west' : 'bench_east',
      x: bx + Math.sin(benchRot) * 0.8,
      z: bz + Math.cos(benchRot) * 0.8,
      rotY: benchRot,
      depth: 0.77,
      radius: 1.1,
      lookAt: { x: 0, z: 0 }
    });
  }

  // 광장 북쪽 반원 동글동글 가게 4채 (A3_SHOPS: 카페 · 잡화점 2층 · 꽃집 · 우체국 2층) + 그림 간판 막대 충돌
  const shops = [
    { a: -58, name: '카페', icon: 'cup', wall: 0xf6e2c4, roof: 0x4fae6a, door: 0x2f7d4a, stripe: [0x4fae6a, 0xfff6e6] },
    { a: -27, name: '잡화점', areaId: 'general_store', icon: 'basket', style: 'tall', wall: 0xffe0cf, roof: 0xe8604c, door: 0xb8452f, stripe: [0xe8604c, 0xfff6e6] },
    { a: 27, name: '꽃집', icon: 'flower', wall: 0xfff3c4, roof: 0xb46fd6, door: 0x7a4fb0, stripe: [0xb46fd6, 0xfff6e6] },
    { a: 58, name: '우체국', icon: 'letter', style: 'tall', wall: 0xe4f0fb, roof: 0x3a7fc7, door: 0x2a5f99, stripe: [0x3a7fc7, 0xfff6e6] }
  ];
  const r = 12.4;
  const shopW = 4.8;
  const shopD = 4.4;
  const shopZf = shopD / 2;
  const shopPeaks = {};
  // 가게 문 앞 E 키 지점 (areaId가 있는 가게만 실내로 들어감, 나머지는 '준비 중' 안내)
  const shopEntrances = [];
  for (const s of shops) {
    const rad = (s.a * Math.PI) / 180;
    const x = Math.sin(rad) * r;
    const z = -Math.cos(rad) * r;
    const rot = faceTo(x, z, 0, 0);
    addObstacle(place(createRoundShop({ ...s, width: shopW, depth: shopD }), x, z, rot));
    colliders.push(roundHouseCollider(x, z, rot, { width: shopW, depth: shopD }));
    shopPeaks[s.name] = [x, roundPeakY(s), z];

    // 문(앞면 shopZf) 바로 앞 디딤돌 위치에 출입 지점, 나올 때는 화분 사이 조금 더 앞에 섬
    const [ex, ez] = localToWorld(x, z, rot, 0, shopZf + 0.75);
    const [rx, rz] = localToWorld(x, z, rot, 0, shopZf + 1.5);
    shopEntrances.push({
      id: `shop_${s.icon}`,
      name: s.name,
      icon: s.icon,
      areaId: s.areaId || null,
      x: ex,
      z: ez,
      radius: 1.5,
      returnPos: new THREE.Vector3(rx, 0, rz),
      returnYaw: rot
    });

    // 가게 앞 양쪽 화분 원형 콜라이더 (왼쪽 -1.0, 오른쪽 +1.0)
    for (const s of [-1, 1]) {
      const [potX, potZ] = localToWorld(x, z, rot, s * 1.0, shopZf + 0.95);
      circle(potX, potZ, 0.32);
    }

    // 광장에서 각 가게 앞으로 이어지는 작은 길
    const k = 7 / r;
    group.add(createPathSegment([x * k, z * k], [x * 0.78, z * 0.78], 1.8));
  }

  return { shopPeaks, fountain, noticeBoardTrigger, benchSeats, shopEntrances };
}

// ---------- 2-1. 지붕 꼭대기끼리 잇는 광장 가랜드 (콜라이더 없음) ----------
export function addRoofBunting(group, peaks) {
  const order = ['player-cottage', '카페', '잡화점', '꽃집', '우체국', 'villager-a'];
  for (let i = 0; i < order.length - 1; i++) {
    const a = peaks[order[i]];
    const b = peaks[order[i + 1]];
    if (!a || !b) continue;
    const len = Math.hypot(b[0] - a[0], b[2] - a[2]);
    group.add(createBunting(a, b, { sag: Math.min(1.6, 0.25 + len * 0.08), size: 1.5 }));
  }

  // 광장 위를 가로지르는 긴 줄 1개 (카페 ↔ 우체국)
  if (peaks['카페'] && peaks['우체국']) {
    group.add(createBunting(peaks['카페'], peaks['우체국'], { sag: 1.6, size: 1.5 }));
  }
}

// ---------- 3. 남쪽 큰길 + 가로등 2쌍 + 화단 상자 1쌍 + 새 입구 게이트 + 입도 안내소 + 부두 & 배 ----------
export function addSouthAvenueAndHarbor(group, colliders, place, circle, factories = {}, cameraObstacles = null) {
  const makeLamp = factories.lamp || createLamp;
  const makeRoundGate = factories.roundGate || createRoundGate;
  const makeSign = factories.sign || createSign;
  const addObstacle = (obj) => {
    if (cameraObstacles && obj) cameraObstacles.push(obj);
  };

  // 큰길: 부두(z = 28) → 광장(z = 6.8)
  group.add(createPathSegment([0, 28], [0, 6.8], 3.4));

  // 남쪽 큰길 양옆 가로등 2쌍 (원래 크기, 콜라이더 반지름 0.2)
  for (const z of [12, 20]) {
    for (const s of [-1, 1]) {
      place(makeLamp(), s * 2.5, z);
      circle(s * 2.5, z, 0.2);
    }
  }

  // 큰길 가운데 화단 상자 1쌍 (z = 16) + 충돌체
  for (const s of [-1, 1]) {
    place(createPlanter(0xc98d5a, s < 0 ? 0xff6f91 : 0xffc531), s * 2.6, 16, Math.PI / 2);
    colliders.push({ type: 'box', x: s * 2.6, z: 16, hw: 0.32, hd: 0.68, rot: 0 });
  }

  // 부두 (z = 26.5 ~ 36.5, 높이를 길과 자연스럽게 맞춘 y = 0.02)
  const dock = createDock(10, 2.6);
  dock.position.set(0, 0.02, 26.5);
  group.add(dock);

  // 부두 옆 정박된 배 + 충돌 박스 (부두에서 배 안으로 통과하지 않도록)
  const boat = createBoat();
  boat.position.set(2.9, -0.15, 34.5);
  boat.rotation.y = 0.12;
  group.add(boat);
  addObstacle(boat);
  colliders.push({ type: 'box', x: 2.9, z: 34.5, hw: 1.35, hd: 2.6, rot: 0.12 });

  // 마을 입구 둥근 게이트 (z = 24.5, 마디 구슬 + 꽃 장식 + 배 엠블럼) + 기둥 원형 충돌(x ±2.7, 반지름 0.6)
  addObstacle(place(makeRoundGate(), 0, 24.5));
  circle(-2.7, 24.5, 0.6);
  circle(2.7, 24.5, 0.6);

  // 입구 아치 옆 입도 안내소 (수달 경비원 초소) + 충돌 박스
  const boothX = 4.6;
  const boothZ = 25.7;
  const boothRot = -0.35;
  addObstacle(place(createGuardBooth(), boothX, boothZ, boothRot));
  colliders.push({ type: 'box', x: boothX, z: boothZ, hw: 1.05, hd: 1.05, rot: boothRot });

  // 입구 반대편 안내 표지판 + 충돌
  place(makeSign(0x7cc3e6), -3.6, 26.1, 0.3);
  circle(-3.6, 26.1, 0.3);

  // 수달 경비원 '달이'가 설 자리 (입도 안내소 노란 링 위, 부두 바로 앞)
  const [otterX, otterZ] = localToWorld(boothX, boothZ, boothRot, -1.55, 1.05);
  return { otterPos: [otterX, otterZ] };
}

// ---------- 4. 울타리 마당 집 (집 + 울타리 + 우편함 + 텃밭 + 꽃밭 + 모든 충돌체) ----------
export function addFencedHome(
  group,
  colliders,
  { id, x, z, rot, houseOpts, yardW = 8, yardFront = 4.4, yardBack = 3, mailColor = 0xffccd9, makeHouse = createRoundHouse, cameraObstacles = null }
) {
  const homeGroup = new THREE.Group();
  homeGroup.name = id || 'fenced-home';

  const house = makeHouse(houseOpts);
  house.name = id || house.name;
  homeGroup.add(house);
  if (cameraObstacles) {
    cameraObstacles.push(house);
  }

  const hw = yardW / 2;
  const gateHalf = 1.05; // 마당 정면 출입문 폭 약 2.1m (플레이어가 넉넉히 출입 가능)

  // 로컬 좌표(정면 +z) 울타리 점 목록 (앞문은 [-gateHalf, yardFront] ~ [gateHalf, yardFront] 비워 둠)
  const fencePts = [
    [-gateHalf, yardFront],
    [-hw, yardFront],
    [-hw, -yardBack],
    [hw, -yardBack],
    [hw, yardFront],
    [gateHalf, yardFront]
  ];
  homeGroup.add(createFence(fencePts));

  // 울타리 5개 변 각각에 충돌 박스 추가 (플레이어가 울타리를 통과하지 못함)
  for (let i = 0; i < fencePts.length - 1; i++) {
    const a = localToWorld(x, z, rot, fencePts[i][0], fencePts[i][1]);
    const b = localToWorld(x, z, rot, fencePts[i + 1][0], fencePts[i + 1][1]);
    addSegmentCollider(colliders, a, b, 0.26);
  }

  // 마당 앞 우편함 + 충돌
  const mbLocal = [gateHalf + 0.5, yardFront + 0.45];
  const mb = createMailbox(mailColor);
  mb.position.set(mbLocal[0], 0, mbLocal[1]);
  homeGroup.add(mb);
  const [mbX, mbZ] = localToWorld(x, z, rot, mbLocal[0], mbLocal[1]);
  colliders.push({ type: 'circle', x: mbX, z: mbZ, r: 0.3 });

  // 마당 안 텃밭 + 꽃밭
  const vegLocal = [-hw + 1.3, yardFront - 1.2];
  const veg = createVeggiePatch(1.8, 1.4);
  veg.position.set(vegLocal[0], 0, vegLocal[1]);
  homeGroup.add(veg);
  const [vegX, vegZ] = localToWorld(x, z, rot, vegLocal[0], vegLocal[1]);
  colliders.push({ type: 'box', x: vegX, z: vegZ, hw: 0.92, hd: 0.72, rot });

  const fbLocal = [hw - 1.1, yardFront - 1.1];
  const fb = createFlowerBed(0.7, Math.floor(Math.abs(x * 7 + z)));
  fb.position.set(fbLocal[0], 0, fbLocal[1]);
  homeGroup.add(fb);
  const [fbX, fbZ] = localToWorld(x, z, rot, fbLocal[0], fbLocal[1]);
  colliders.push({ type: 'circle', x: fbX, z: fbZ, r: 0.65 });

  // 집 본체 충돌 박스 (둥근 기단 폭+0.5, 깊이+0.5 기준)
  colliders.push(roundHouseCollider(x, z, rot, { width: houseOpts?.width ?? 5, depth: houseOpts?.depth ?? 4.4 }));

  homeGroup.position.set(x, 0, z);
  homeGroup.rotation.y = rot;
  group.add(homeGroup);

  return homeGroup;
}
