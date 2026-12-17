// LITTLE DAY 달맞이 마을 (1단계 배치 리뉴얼 — 시안 A: 아늑한 광장 상점가)
// 소품 생성은 villageProps.js, 구역별 배치와 충돌체는 villageLayout.js에 분리했습니다.
// createVillage() 반환 구조(group, colliders, spawn, houses, npcs, doorFronts, cottageEntrance, forestEntrance, noticeBoardTrigger, benchSeats, shopEntrances)를 유지합니다.

import * as THREE from 'three';
import { createPathSegment } from './paths.js';
import { createRoundHouse, roundPeakY } from './houseRound.js';
import { createTree, createBush, createFlowerBed } from './plants.js';
import { createLamp, createBench, createGate, createRoundGate, createSign } from './props.js';
import { createFlowerFountain } from './flowerFountain.js';
import { createNPC } from '../character/npc.js';
import { createIsland } from './villageProps.js';
import {
  faceTo,
  buildNorthForest,
  addPlazaAndShops,
  addRoofBunting,
  addSouthAvenueAndHarbor,
  addFencedHome
} from './villageLayout.js';

// 맵 크기 (섬 잔디 반지름 32, 플레이어 이동 가능 반경 28 + 남쪽 부두 통로)
export const VILLAGE_RADIUS = 32;
export const BOUNDARY_RADIUS = 28;

// 오브젝트 팩토리 레지스트리 (2단계: 동글동글 집 createRoundHouse 적용, 기존 buildings.js는 보관 유지)
export const assetFactories = {
  house: createRoundHouse,
  tree: createTree,
  bush: createBush,
  flowerBed: createFlowerBed,
  lamp: createLamp,
  bench: createBench,
  fountain: createFlowerFountain,
  gate: createGate,
  roundGate: createRoundGate,
  sign: createSign
};

// 마을 레이아웃. 좌표: x = 동(+), z = 남(+). 남쪽 바다에 부두와 입구 아치, 북쪽에 가게 4채와 숲 입구.
export function createVillage() {
  const group = new THREE.Group();
  group.name = 'village';
  const colliders = [];
  const cameraObstacles = [];
  const f = assetFactories;

  const place = (obj, x, z, rotY = 0) => {
    obj.position.set(x, 0, z);
    obj.rotation.y = rotY;
    group.add(obj);
    return obj;
  };
  const circle = (x, z, r) => colliders.push({ type: 'circle', x, z, r });

  // ----- 1. 섬 지형 (잔디 + 모래 + 바다) & 북쪽 숲 -----
  group.add(createIsland({ cx: 0, cz: -4, radius: VILLAGE_RADIUS, beach: 3.5, sea: 140 }));
  const northForest = buildNorthForest(0, -4, 25, 31, 21, 95, 2);
  group.add(northForest);
  cameraObstacles.push(northForest);

  // ----- 2. 탁 트인 중앙 타일 광장 + 노점 2개 + 의뢰 게시판 + 벤치 + 북쪽 가게 4채 -----
  const { shopPeaks, fountain, noticeBoardTrigger, benchSeats, shopEntrances } = addPlazaAndShops(group, colliders, place, circle, f, cameraObstacles);

  // ----- 3. 남쪽 큰길(가로등 2쌍 + 화단 상자 1쌍) + 새 입구 게이트 + 입도 안내소 + 부두 & 배 -----
  const { otterPos } = addSouthAvenueAndHarbor(group, colliders, place, circle, f, cameraObstacles);

  // ----- 4. 북쪽 숲 가는 길 & 숲 입구 아치 (0, -22.5) -----
  group.add(createPathSegment([0, -7], [0, -22], 2.4));
  cameraObstacles.push(place(f.gate(1.5), 0, -22.5));
  colliders.push({ type: 'box', x: -1.5, z: -22.5, hw: 0.35, hd: 0.35, rot: 0 });
  colliders.push({ type: 'box', x: 1.5, z: -22.5, hw: 0.35, hd: 0.35, rot: 0 });

  place(f.sign(0x9bd7ae), -2.2, -21, 0.3);
  circle(-2.2, -21, 0.25);

  const forestEntrance = {
    x: 0,
    z: -22.5,
    radius: 1.9,
    // 숲에서 마을로 돌아올 때 아치 지붕에 카메라가 가려지지 않는 산책로 앞쪽 위치
    returnPos: new THREE.Vector3(0, 0, -18.5),
    returnYaw: Math.PI
  };

  // ----- 5. 남쪽 양옆 주거지: 동글동글 울타리 마당 집 3채 (A2_HOMES 색감, villager-a는 2층) -----
  const houses = [
    {
      id: 'player-cottage',
      x: -13,
      z: 10,
      rot: faceTo(-13, 10, 0, 10),
      yardW: 8,
      mailColor: 0xff6f8e,
      opts: { wall: 0xfff1dc, roof: 0xff6f8e, door: 0x4aa3c9, isPlayerHouse: true }
    },
    {
      id: 'villager-a',
      x: 13,
      z: 9,
      rot: faceTo(13, 9, 0, 9),
      yardW: 8,
      mailColor: 0x3f8fd1,
      opts: { wall: 0xffd3a8, roof: 0x3f8fd1, door: 0x2f6f9f, style: 'tall' }
    },
    {
      id: 'villager-b',
      x: 14,
      z: 19,
      rot: faceTo(14, 19, 0, 19),
      yardW: 7,
      mailColor: 0x9a6bd1,
      opts: { wall: 0xfff0a8, roof: 0x9a6bd1, door: 0x7a4fb0 }
    }
  ];

  const doorFronts = {};
  for (const h of houses) {
    addFencedHome(group, colliders, {
      id: h.id,
      x: h.x,
      z: h.z,
      rot: h.rot,
      houseOpts: h.opts,
      yardW: h.yardW,
      mailColor: h.mailColor,
      makeHouse: f.house,
      cameraObstacles
    });
    const front = 2.2 + 1.3;
    doorFronts[h.id] = [h.x + Math.sin(h.rot) * front, h.z + Math.cos(h.rot) * front];
  }

  // 지붕 꼭대기끼리 잇는 광장 가랜드 (별장 → 카페 → 잡화점 → 꽃집 → 우체국 → villager-a + 카페 ↔ 우체국)
  const roofPeaks = {
    ...shopPeaks,
    'player-cottage': [houses[0].x, roundPeakY(houses[0].opts), houses[0].z],
    'villager-a': [houses[1].x, roundPeakY(houses[1].opts), houses[1].z]
  };
  addRoofBunting(group, roofPeaks);

  // 각 집 마당 문에서 남쪽 큰길로 이어지는 연결 길
  group.add(createPathSegment([-2, 10], [-8.5, 10], 1.8));
  group.add(createPathSegment([2, 9], [8.5, 9], 1.8));
  group.add(createPathSegment([2, 19], [9.5, 19], 1.8));

  // 플레이어 별장 새 위치(-13, 10) 기준 현관 입장 트리거 및 퇴장 위치 (둥근 기단 + 디딤돌 반영)
  const cottageHome = houses[0];
  const cottageRot = cottageHome.rot;
  const cottageEntrance = {
    x: cottageHome.x + Math.sin(cottageRot) * 2.85,
    z: cottageHome.z + Math.cos(cottageRot) * 2.85,
    radius: 1.8,
    returnPos: new THREE.Vector3(
      cottageHome.x + Math.sin(cottageRot) * 3.55,
      0,
      cottageHome.z + Math.cos(cottageRot) * 3.55
    ),
    returnYaw: cottageRot
  };

  // ----- 6. 마을 나무와 꽃밭 -----
  const trees = [
    ['cherry', -20, 2, 1.2],
    ['round', -19, 18, 1.1],
    ['round', 21, 3, 1],
    ['cherry', 21, 13, 1.1],
    ['round', -8, 20, 1],
    ['pine', -22, -8, 1.1],
    ['pine', 22, -9, 1.1],
    ['round', 8, 23, 0.9]
  ];
  for (const [type, x, z, s] of trees) {
    cameraObstacles.push(place(f.tree(type, s), x, z));
    circle(x, z, 0.55 * s);
  }

  const beds = [
    [-6, 15, 1.1],
    [6, 14, 1.0],
    [-17, -2, 1.2],
    [17, -2, 1.2]
  ];
  beds.forEach(([x, z, r]) => {
    place(f.flowerBed(r, Math.floor(Math.abs(x * 3 + z))), x, z);
    circle(x, z, r * 0.9);
  });

  // ----- 7. 마을 주민 (NPC): 광장의 토끼·여우 + 부두/입도 안내소 앞 수달 '달이' -----
  const spawn = new THREE.Vector3(0, 0, 27.6);
  const rabbitNPC = createNPC('rabbit', -4.2, -1.6, Math.PI * 0.35);
  const foxNPC = createNPC('fox', 4.2, -1.6, -Math.PI * 0.35);
  const otterNPC = createNPC(
    'otter',
    otterPos[0],
    otterPos[1],
    faceTo(otterPos[0], otterPos[1], spawn.x, spawn.z)
  );
  group.add(rabbitNPC.root, foxNPC.root, otterNPC.root);
  colliders.push(rabbitNPC.collider, foxNPC.collider, otterNPC.collider);
  const npcs = [rabbitNPC, foxNPC, otterNPC];

  // 버니·폭시는 자기 자리 근처(반경 2m)를 천천히 산책 (달이는 부두 경비라 제자리)
  rabbitNPC.enableWander({ colliders, radius: 2.0 });
  foxNPC.enableWander({ colliders, radius: 2.0 });

  // 마을 이동 경계: 반경 28 원형 섬 + 남쪽 부두 끝(z = 36)까지 이어지는 통로
  const boundary = {
    type: 'island_with_dock',
    cx: 0,
    cz: 0,
    radius: BOUNDARY_RADIUS,
    dock: {
      minX: -1.15,
      maxX: 1.15,
      minZ: 24.5,
      maxZ: 36.0
    }
  };

  return {
    group,
    colliders,
    cameraObstacles,
    fountain,
    spawn,
    houses,
    npcs,
    doorFronts,
    cottageEntrance,
    forestEntrance,
    noticeBoardTrigger,
    benchSeats,
    shopEntrances,
    boundary,
    boundaryRadius: BOUNDARY_RADIUS
  };
}
