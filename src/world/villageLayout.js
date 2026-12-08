// LITTLE DAY 마을 구역별 배치 도우미 (시안 A: 아늑한 광장 상점가)
// village.js가 길어지지 않도록 지형·광장·상점가·부두 입구·울타리 주택지 배치와 충돌체(colliders) 생성을 분리했습니다.

import * as THREE from 'three';
import { createRoundHouse, createRoundShop, roundHouseCollider } from './houseRound.js';
import { createPathSegment } from './paths.js';
import { createFlowerBed, createForest } from './plants.js';
import { createLamp, createBench, createFountain, createGate, createSign } from './props.js';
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
  createVeggiePatch,
  createFlagPole
} from './villageProps.js';

const VILLAGE_LAMP_SCALE = 1.35;
const VILLAGE_LAMP_LIGHT_DISTANCE = 11.0;

// 마을 가로등을 1.35배로 키우고, 높아진 위치에 맞춰 밤 불빛 도달 거리도 11로 조정
function createScaledLamp(makeLamp) {
  const lamp = makeLamp();
  lamp.scale.setScalar(VILLAGE_LAMP_SCALE);
  const lampLight = lamp.getObjectByName('lamp-light');
  if (lampLight) {
    lampLight.distance = VILLAGE_LAMP_LIGHT_DISTANCE;
  }
  return lamp;
}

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

// ---------- 2. 타일 광장 + 가랜드 + 노점 + 의뢰 게시판 + 벤치 + 북쪽 가게 4채 ----------
export function addPlazaAndShops(group, colliders, place, circle, factories = {}) {
  const makeFountain = factories.fountain || createFountain;
  const makeLamp = factories.lamp || createLamp;
  const makeBench = factories.bench || createBench;

  // 넓은 타일 광장 (반지름 7.2) + 분수
  group.add(createTiledPlaza(7.2));
  place(makeFountain(), 0, 0);
  circle(0, 0, 1.75);

  // 광장 가로등 4개 (1.35배 크기, 콜라이더 반지름 0.27)
  const lampPos = [
    [4.6, 4.6],
    [-4.6, 4.6],
    [4.6, -4.6],
    [-4.6, -4.6]
  ];
  for (const [x, z] of lampPos) {
    place(createScaledLamp(makeLamp), x, z);
    circle(x, z, 0.27);
  }

  // 가랜드 전용 높은 깃발 기둥 4개 (광장 테두리 대각선, 가로등과 겹치지 않게 ±5.15 배치)
  // 기둥 꼭대기(높이 4.1)끼리 X자로 연결 (sag 0.45 → 제일 낮은 깃발 끝 약 3.32m로 머리·카메라와 안 겹침)
  const poleOffset = 5.15;
  const poles = [
    [-poleOffset, -poleOffset],
    [poleOffset, -poleOffset],
    [poleOffset, poleOffset],
    [-poleOffset, poleOffset]
  ];
  for (const [x, z] of poles) {
    place(createFlagPole(), x, z);
    circle(x, z, 0.25);
  }
  group.add(createBunting([-poleOffset, 4.1, -poleOffset], [poleOffset, 4.1, poleOffset], { sag: 0.45 }));
  group.add(createBunting([poleOffset, 4.1, -poleOffset], [-poleOffset, 4.1, poleOffset], { sag: 0.45 }));

  // 노점 2개 + 충돌 박스
  place(createStall([0x9fd2f0, 0xfffaf2]), -5.3, 0.8, Math.PI / 2);
  colliders.push({ type: 'box', x: -5.3, z: 0.8, hw: 1.0, hd: 0.6, rot: Math.PI / 2 });

  place(createStall([0xffc2a8, 0xfffaf2], [0xffe08a, 0xc9b3ff, 0xff8f8f]), 5.3, 0.8, -Math.PI / 2);
  colliders.push({ type: 'box', x: 5.3, z: 0.8, hw: 1.0, hd: 0.6, rot: -Math.PI / 2 });

  // 의뢰 게시판 + 충돌 박스
  const boardRot = faceTo(3.2, 5.8, 0, 14);
  place(createNoticeBoard(), 3.2, 5.8, boardRot);
  colliders.push({ type: 'box', x: 3.2, z: 5.8, hw: 1.05, hd: 0.35, rot: boardRot });

  // 광장 벤치 2개 + 충돌 박스
  for (const s of [-1, 1]) {
    place(makeBench(), s * 2.6, 3.6, Math.PI);
    colliders.push({ type: 'box', x: s * 2.6, z: 3.6, hw: 0.9, hd: 0.45, rot: Math.PI });
  }

  // 광장 북쪽 반원 동글동글 가게 4채 (A3_SHOPS: 카페 · 잡화점 2층 · 꽃집 · 우체국 2층) + 그림 간판 막대 충돌
  const shops = [
    { a: -58, name: '카페', icon: 'cup', wall: 0xf6e2c4, roof: 0x4fae6a, door: 0x2f7d4a, stripe: [0x4fae6a, 0xfff6e6] },
    { a: -27, name: '잡화점', icon: 'basket', style: 'tall', wall: 0xffe0cf, roof: 0xe8604c, door: 0xb8452f, stripe: [0xe8604c, 0xfff6e6] },
    { a: 27, name: '꽃집', icon: 'flower', wall: 0xfff3c4, roof: 0xb46fd6, door: 0x7a4fb0, stripe: [0xb46fd6, 0xfff6e6] },
    { a: 58, name: '우체국', icon: 'letter', style: 'tall', wall: 0xe4f0fb, roof: 0x3a7fc7, door: 0x2a5f99, stripe: [0x3a7fc7, 0xfff6e6] }
  ];
  const r = 12.4;
  const shopW = 4.8;
  const shopD = 4.4;
  const shopZf = shopD / 2;
  for (const s of shops) {
    const rad = (s.a * Math.PI) / 180;
    const x = Math.sin(rad) * r;
    const z = -Math.cos(rad) * r;
    const rot = faceTo(x, z, 0, 0);
    place(createRoundShop({ ...s, width: shopW, depth: shopD }), x, z, rot);
    colliders.push(roundHouseCollider(x, z, rot, { width: shopW, depth: shopD }));

    // 가게 앞 오른쪽 그림 간판 막대 원형 콜라이더 (반지름 0.2)
    const [signX, signZ] = localToWorld(x, z, rot, shopW / 2 - 0.35, shopZf + 1.25);
    circle(signX, signZ, 0.2);

    // 가게 앞 왼쪽 화분 원형 콜라이더
    const [potX, potZ] = localToWorld(x, z, rot, -1.0, shopZf + 0.95);
    circle(potX, potZ, 0.32);

    // 광장에서 각 가게 앞으로 이어지는 작은 길
    const k = 7 / r;
    group.add(createPathSegment([x * k, z * k], [x * 0.78, z * 0.78], 1.8));
  }
}

// ---------- 3. 남쪽 큰길 + 가로등 3쌍 + 화단 상자 + 입구 아치 + 입도 안내소 + 부두 & 배 ----------
export function addSouthAvenueAndHarbor(group, colliders, place, circle, factories = {}) {
  const makeLamp = factories.lamp || createLamp;
  const makeGate = factories.gate || createGate;
  const makeSign = factories.sign || createSign;

  // 큰길: 부두(z = 28) → 광장(z = 6.8)
  group.add(createPathSegment([0, 28], [0, 6.8], 3.4));

  // 남쪽 큰길 양옆 가로등 3쌍 (1.35배, 반지름 0.27) + 화단 상자 6개 + 충돌체
  for (const z of [11, 16, 21]) {
    for (const s of [-1, 1]) {
      place(createScaledLamp(makeLamp), s * 2.5, z);
      circle(s * 2.5, z, 0.27);

      place(createPlanter(0xe3c29f, s < 0 ? 0xffb3c8 : 0xffe08a), s * 2.6, z + 2.5, Math.PI / 2);
      colliders.push({ type: 'box', x: s * 2.6, z: z + 2.5, hw: 0.32, hd: 0.68, rot: 0 });
    }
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
  colliders.push({ type: 'box', x: 2.9, z: 34.5, hw: 1.35, hd: 2.6, rot: 0.12 });

  // 마을 입구 아치 (z = 24.5) + 양쪽 기둥 충돌
  place(makeGate(2.5), 0, 24.5);
  colliders.push({ type: 'box', x: -2.5, z: 24.5, hw: 0.45, hd: 0.45, rot: 0 });
  colliders.push({ type: 'box', x: 2.5, z: 24.5, hw: 0.45, hd: 0.45, rot: 0 });

  // 입구 아치 옆 입도 안내소 (수달 경비원 초소) + 충돌 박스
  const boothX = 4.6;
  const boothZ = 25.7;
  const boothRot = -0.35;
  place(createGuardBooth(), boothX, boothZ, boothRot);
  colliders.push({ type: 'box', x: boothX, z: boothZ, hw: 1.05, hd: 1.05, rot: boothRot });

  // 입구 반대편 안내 표지판 + 충돌
  place(makeSign(0xbfe3f0), -3.6, 26.1, 0.3);
  circle(-3.6, 26.1, 0.3);

  // 수달 경비원 '달이'가 설 자리 (입도 안내소 노란 링 위, 부두 바로 앞)
  const [otterX, otterZ] = localToWorld(boothX, boothZ, boothRot, -1.55, 1.05);
  return { otterPos: [otterX, otterZ] };
}

// ---------- 4. 울타리 마당 집 (집 + 울타리 + 우편함 + 텃밭 + 꽃밭 + 모든 충돌체) ----------
export function addFencedHome(
  group,
  colliders,
  { id, x, z, rot, houseOpts, yardW = 8, yardFront = 4.4, yardBack = 3, mailColor = 0xffccd9, makeHouse = createRoundHouse }
) {
  const homeGroup = new THREE.Group();
  homeGroup.name = id || 'fenced-home';

  const house = makeHouse(houseOpts);
  house.name = id || house.name;
  homeGroup.add(house);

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
