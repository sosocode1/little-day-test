// LITTLE DAY 마을 시안 A/B/C (게임에 연결되지 않은 디자인 전용 파일)
// 기존 src/world 의 집·나무·가로등·분수 등을 그대로 재사용하고, 새 소품은 villageProps.js 에 있다.
// 좌표: x = 동(+), z = 남(+). 배는 남쪽 바다에서 들어온다.
import * as THREE from 'three';
import { createHouse } from '../../src/world/buildings.js';
import { createPlaza, createPathSegment } from '../../src/world/paths.js';
import { createTree, createBush, createFlowerBed, createForest } from '../../src/world/plants.js';
import { createLamp, createBench, createFountain, createGate, createSign } from '../../src/world/props.js';
import { createRng } from '../../src/world/materials.js';
import {
  createIsland, createFence, createMailbox, createShop, createStall, createBunting, createNoticeBoard,
  createDock, createBoat, createGuardBooth, createLighthouse, createCrates, createStream, createBridge,
  createCurvedPath, createSteppingStones, createVeggiePatch, createTiledPlaza, createPlanter, createFlagPole,
} from './villageProps.js';

const faceTo = (x, z, tx, tz) => Math.atan2(tx - x, tz - z);

function placer(group) {
  return (obj, x, z, rotY = 0, y = 0) => {
    obj.position.set(x, y, z);
    obj.rotation.y = rotY;
    group.add(obj);
    return obj;
  };
}

// 섬 북쪽 숲 (InstancedMesh 3개라 가볍다)
function northForest(cx, cz, rIn, rOut, seed, count = 90, maxZ = 4) {
  const rng = createRng(seed);
  const pos = [];
  for (let i = 0; i < count * 3 && pos.length < count; i++) {
    const a = rng() * Math.PI * 2;
    const r = rIn + rng() * (rOut - rIn);
    const x = cx + Math.cos(a) * r;
    const z = cz + Math.sin(a) * r;
    if (z > maxZ) continue;
    pos.push([x, z]);
  }
  return createForest(pos, seed);
}

// 집 + 울타리 마당 + 우편함 (마당 문은 집 정면 쪽에 뚫려 있다)
function fencedHome(group, x, z, rot, houseOpts, { yardW = 8, yardFront = 4.4, yardBack = 3, mailColor = 0xffccd9, extras = true, makeHouse = createHouse } = {}) {
  const g = new THREE.Group();
  g.add(makeHouse(houseOpts));
  const hw = yardW / 2;
  const gate = 1.0;
  // 로컬 좌표(정면 +z)로 울타리 그리기
  g.add(createFence([[-gate, yardFront], [-hw, yardFront], [-hw, -yardBack], [hw, -yardBack], [hw, yardFront], [gate, yardFront]]));
  const mb = createMailbox(mailColor);
  mb.position.set(gate + 0.5, 0, yardFront + 0.45);
  g.add(mb);
  if (extras) {
    const v = createVeggiePatch(1.8, 1.4);
    v.position.set(-hw + 1.3, 0, yardFront - 1.2);
    g.add(v);
    const fb = createFlowerBed(0.7, Math.floor(x * 7 + z));
    fb.position.set(hw - 1.1, 0, yardFront - 1.1);
    g.add(fb);
  }
  g.position.set(x, 0, z);
  g.rotation.y = rot;
  group.add(g);
  return g;
}

// 입구 공통: 부두 + 배 + 수달 초소 + 아치
function harborEntrance(group, { coastZ, gateZ, dockLen = 10, booth = [4.6, gateZ + 1.2, -0.35], makeGate = () => createGate(2.5), iconBadges = false }) {
  const place = placer(group);
  place(createDock(dockLen), 0, coastZ - 1.5, 0, 0.12);
  place(createBoat(), 2.9, coastZ + dockLen - 3, 0.12, -0.15);
  place(makeGate(), 0, gateZ);
  place(createGuardBooth({ iconBadge: iconBadges }), booth[0], booth[1], booth[2]);
  place(createSign(0xbfe3f0), -3.6, gateZ + 1.6, 0.3);
}

// =====================================================================
// 시안 A: 아늑한 광장 상점가 — 광장을 가게들이 빙 둘러싸서 "마을 중심"이 확실하게 보인다
// =====================================================================
export function createConceptA({ makeHouse = createHouse, makeShop = createShop, shops: shopOverride = null, homes = null, lampScale = 1, tallBunting = false, makeLamp = null, lampBuntingY = 2.3, plazaLamps = true, roadLampZ = [11, 16, 21], roadPlanterZ = null, roofPeakY = null, makeGate, iconBadges = false } = {}) {
  const peaks = {}; // roofPeakY 가 있으면 지붕 꼭대기 좌표를 모아 가랜드를 잇는다
  const lamp = () => { if (makeLamp) return makeLamp(); const l = createLamp(); l.scale.setScalar(lampScale); return l; };
  const group = new THREE.Group();
  const place = placer(group);
  group.add(createIsland({ cx: 0, cz: -4, radius: 32 }));
  group.add(northForest(0, -4, 25, 31, 21, 95, 2));

  // 광장 (지금보다 넓고 테두리 돌 + 바닥 무늬)
  group.add(createTiledPlaza(7.2));
  place(createFountain(), 0, 0);
  const lampPos = [[4.6, 4.6], [-4.6, 4.6], [4.6, -4.6], [-4.6, -4.6]];
  if (plazaLamps) for (const [x, z] of lampPos) place(lamp(), x, z);
  if (roofPeakY) {
    // 가랜드는 아래에서 지붕 꼭대기끼리 잇는다 (광장에는 기둥 없음)
  } else if (tallBunting) {
    // 가랜드 전용 높은 깃발 기둥 4개 (광장 테두리 대각선). 줄 높이 약 4.1, 가장 낮은 깃발도 캐릭터 머리보다 한참 위
    const P = 6.2 / Math.SQRT2;
    const poles = [[-P, -P], [P, -P], [P, P], [-P, P]];
    for (const [x, z] of poles) place(createFlagPole(), x, z);
    group.add(createBunting([-P, 4.1, -P], [P, 4.1, P], { sag: 0.45 }));
    group.add(createBunting([P, 4.1, -P], [-P, 4.1, P], { sag: 0.45 }));
  } else {
    // 가로등에 바로 건다 (키 큰 가로등이면 lampBuntingY = 고리 높이)
    const sag = lampBuntingY > 3 ? 0.4 : 0.6;
    group.add(createBunting([-4.6, lampBuntingY, -4.6], [4.6, lampBuntingY, 4.6], { sag }));
    group.add(createBunting([4.6, lampBuntingY, -4.6], [-4.6, lampBuntingY, 4.6], { sag }));
  }
  place(createStall([0x9fd2f0, 0xfffaf2]), -5.3, 0.8, Math.PI / 2);
  place(createStall([0xffc2a8, 0xfffaf2], [0xffe08a, 0xc9b3ff, 0xff8f8f]), 5.3, 0.8, -Math.PI / 2);
  place(createNoticeBoard({ iconBadge: iconBadges }), 3.2, 5.8, faceTo(3.2, 5.8, 0, 14));
  for (const s of [-1, 1]) place(createBench(), s * 2.6, 3.6, Math.PI);

  // 가게 4채가 광장 북쪽을 반원으로 감싼다 (가운데는 숲으로 가는 길)
  const shops = [
    { a: -58, name: '카페', wall: 0xfff0d6, roof: 0xb6dcb0, door: 0x9fcf96, stripe: [0x9fcf96, 0xfffaf2] },
    { a: -27, name: '잡화점', wall: 0xffe4d6, roof: 0xffb7a8, door: 0xf3a6a0, stripe: [0xff9fb0, 0xfffaf2] },
    { a: 27, name: '꽃집', wall: 0xfff6c8, roof: 0xe3c7f0, door: 0xc9a7dc, stripe: [0xd8b8ee, 0xfffaf2] },
    { a: 58, name: '우체국', wall: 0xe9f4ff, roof: 0x9fc7ea, door: 0x7fb6d9, stripe: [0x9fc7ea, 0xfffaf2] },
  ];
  for (const s of shopOverride || shops) {
    const r = 12.4;
    const x = Math.sin((s.a * Math.PI) / 180) * r;
    const z = -Math.cos((s.a * Math.PI) / 180) * r;
    place(makeShop({ ...s, width: 4.8 }), x, z, faceTo(x, z, 0, 0));
    if (roofPeakY) peaks[s.name] = [x, roofPeakY(s), z];
    const k = 7 / r;
    group.add(createPathSegment([x * k, z * k], [x * 0.78, z * 0.78], 1.8));
  }

  // 큰길: 부두 → 아치 → 광장. 길가에 가로등과 화단 상자
  group.add(createPathSegment([0, 28], [0, 6.8], 3.4));
  for (const z of roadLampZ) for (const s of [-1, 1]) place(lamp(), s * 2.5, z);
  for (const z of roadPlanterZ || roadLampZ.map((v) => v + 2.5)) {
    for (const s of [-1, 1]) place(createPlanter(0xe3c29f, s < 0 ? 0xffb3c8 : 0xffe08a), s * 2.6, z, Math.PI / 2);
  }
  harborEntrance(group, { coastZ: 28, gateZ: 24.5, iconBadges, ...(makeGate ? { makeGate } : {}) });

  // 숲 가는 길 (북쪽)
  group.add(createPathSegment([0, -7], [0, -22], 2.4));
  place(createGate(1.5), 0, -22.5);
  place(createSign(0x9bd7ae), -2.2, -21, 0.3);

  // 주거지: 남쪽 양옆에 울타리 마당 집 3채
  const H = homes || [
    { wall: 0xcfeedd, roof: 0xffc2d4, door: 0xf0a8b8, isPlayerHouse: true, mail: 0xffccd9 },
    { wall: 0xffdcc8, roof: 0xb7d5f5, door: 0x9fc7ea, mail: 0xbfe3f0 },
    { wall: 0xfff0b8, roof: 0xe3c7f0, door: 0xc9a7dc, mail: 0xe3c7f0 },
  ];
  fencedHome(group, -13, 10, faceTo(-13, 10, 0, 10), H[0], { mailColor: H[0].mail, makeHouse });
  fencedHome(group, 13, 9, faceTo(13, 9, 0, 9), H[1], { mailColor: H[1].mail, makeHouse });
  fencedHome(group, 14, 19, faceTo(14, 19, 0, 19), H[2], { mailColor: H[2].mail, yardW: 7, makeHouse });
  if (roofPeakY) {
    peaks.home0 = [-13, roofPeakY(H[0]), 10];
    peaks.home1 = [13, roofPeakY(H[1]), 9];
    // 집 → 카페 → 잡화점 → (숲길 위) → 꽃집 → 우체국 → 주민 집: 광장을 빙 둘러 지붕 꼭대기끼리
    const names = Object.keys(peaks);
    const order = ['home0', names[0], names[1], names[2], names[3], 'home1'];
    for (let i = 0; i < order.length - 1; i++) {
      const a = peaks[order[i]];
      const b = peaks[order[i + 1]];
      const len = Math.hypot(b[0] - a[0], b[2] - a[2]);
      group.add(createBunting(a, b, { sag: Math.min(1.6, 0.25 + len * 0.08), size: 1.5 }));
    }
    // 광장 위를 가로지르는 긴 줄 1개 (카페 ↔ 우체국)
    group.add(createBunting(peaks[names[0]], peaks[names[3]], { sag: 1.6, size: 1.5 }));
  }
  group.add(createPathSegment([-2, 10], [-8.5, 10], 1.8));
  group.add(createPathSegment([2, 9], [8.5, 9], 1.8));
  group.add(createPathSegment([2, 19], [9.5, 19], 1.8));

  // 나무와 꽃
  const trees = [['cherry', -20, 2, 1.2], ['round', -19, 18, 1.1], ['round', 21, 3, 1], ['cherry', 21, 13, 1.1], ['round', -8, 20, 1], ['pine', -22, -8, 1.1], ['pine', 22, -9, 1.1], ['round', 8, 23, 0.9]];
  for (const [t, x, z, s] of trees) place(createTree(t, s), x, z);
  for (const [x, z, r] of [[-6, 15, 1.1], [6, 14, 1.0], [-17, -2, 1.2], [17, -2, 1.2]]) place(createFlowerBed(r, Math.floor(x * 3 + z)), x, z);
  return { group, startPos: [0, 17], plaza: [0, 0] };
}

// =====================================================================
// 시안 B: 항구 거리 마을 — 배에서 내리면 바로 바닷가 집들이 줄지어 반겨 준다
// =====================================================================
export function createConceptB() {
  const group = new THREE.Group();
  const place = placer(group);
  const C = [0, -10];
  const R = 34;
  group.add(createIsland({ cx: C[0], cz: C[1], radius: R, beach: 3.5 }));
  group.add(northForest(C[0], C[1], 24, 32, 31, 100, -6));

  // 남쪽 해안 돌길(부둣가 산책로): 원호 모양
  const thetaStart = Math.PI * 1.5 - 0.62;
  const thetaLen = 1.24;
  const quay = new THREE.Mesh(new THREE.RingGeometry(29.5, R + 3.5, 48, 1, thetaStart, thetaLen), new THREE.MeshStandardMaterial({ color: 0xe9e1d3, roughness: 1 }));
  quay.rotation.x = -Math.PI / 2;
  quay.position.set(C[0], 0.04, C[1]);
  quay.receiveShadow = true;
  group.add(quay);
  const wall = new THREE.Mesh(new THREE.CylinderGeometry(R + 3.5, R + 3.5, 0.8, 48, 1, true, -0.62, 1.24), new THREE.MeshStandardMaterial({ color: 0xd8cfbf, roughness: 1, side: THREE.DoubleSide }));
  wall.position.set(C[0], -0.3, C[1]);
  group.add(wall);
  // 해안 난간 기둥 + 가로등 + 가랜드
  const arcPt = (deg, r) => {
    const a = (deg * Math.PI) / 180;
    return [C[0] + Math.sin(a) * r, C[1] + Math.cos(a) * r];
  };
  let prev = null;
  for (let d = -32; d <= 32; d += 8) {
    if (Math.abs(d) < 4) { prev = null; continue; }
    const [x, z] = arcPt(d, 36.4);
    place(createLamp(), x, z);
    if (prev) group.add(createBunting([prev[0], 2.25, prev[1]], [x, 2.25, z], { sag: 0.45 }));
    prev = [x, z];
  }
  place(createCrates(3), -8, 23.5, 0.3);
  place(createCrates(8), 9.5, 23.2, -0.4);
  place(createCrates(5), -17, 19.5, 0.8);

  // 바다를 바라보는 집과 가게 6채가 한 줄로 (빈틈 좁게)
  const row = [
    { d: -37, kind: 'house', opts: { wall: 0xcfeedd, roof: 0xffc2d4, door: 0xf0a8b8, isPlayerHouse: true } },
    { d: -25.5, kind: 'shop', opts: { name: '카페', wall: 0xfff0d6, roof: 0xb6dcb0, door: 0x9fcf96, stripe: [0x9fcf96, 0xfffaf2] } },
    { d: -13.5, kind: 'shop', opts: { name: '잡화점', wall: 0xffe4d6, roof: 0xffb7a8, door: 0xf3a6a0, stripe: [0xff9fb0, 0xfffaf2] } },
    { d: 13.5, kind: 'shop', opts: { name: '우체국', wall: 0xe9f4ff, roof: 0x9fc7ea, door: 0x7fb6d9, stripe: [0x9fc7ea, 0xfffaf2] } },
    { d: 25.5, kind: 'house', opts: { wall: 0xffdcc8, roof: 0xb7d5f5, door: 0x9fc7ea, height: 3.4 } },
    { d: 37, kind: 'house', opts: { wall: 0xfff0b8, roof: 0xe3c7f0, door: 0xc9a7dc } },
  ];
  for (const h of row) {
    const [x, z] = arcPt(h.d, 26.5);
    const rot = faceTo(x, z, C[0] + (x - C[0]) * 2, C[1] + (z - C[1]) * 2);
    place(h.kind === 'shop' ? createShop({ ...h.opts, width: 4.8 }) : createHouse({ width: 4.8, ...h.opts }), x, z, rot);
    // 집 앞 작은 계단길
    const [fx, fz] = arcPt(h.d, 29.8);
    const [hx, hz] = arcPt(h.d, 28.6);
    group.add(createPathSegment([hx, hz], [fx, fz], 1.6));
    if (h.kind === 'house') {
      const mb = createMailbox(h.opts.roof);
      const [mx, mz] = arcPt(h.d + 3.4, 29.2);
      place(mb, mx, mz, rot);
    }
  }

  // 부두 → 큰길(집 줄 사이 골목) → 작은 광장
  harborEntrance(group, { coastZ: 27.5, gateZ: 18.8, dockLen: 11, booth: [5.2, 24.2, -0.5] });
  group.add(createPathSegment([0, 25], [0, 9], 3.2));
  group.add(createPlaza(5));
  group.children[group.children.length - 1].position.set(0, 0, 4);
  place(createFountain(), 0, 4);
  place(createNoticeBoard(), -3.4, 8.2, faceTo(-3.4, 8.2, 0, 16));
  for (const s of [-1, 1]) place(createBench(), s * 3.2, 1, s < 0 ? Math.PI / 2 : -Math.PI / 2);
  for (const [x, z] of [[3.6, 7.6], [-3.6, 0.4], [3.6, 0.4]]) place(createLamp(), x, z);

  // 광장 뒤 숲길
  group.add(createPathSegment([0, -1], [0, -18], 2.4));
  place(createGate(1.5), 0, -18.5);

  // 동쪽 곶의 등대 (등대 퍼즐 연결)
  place(createLighthouse(), 25, 10);
  group.add(createPathSegment([3, 4], [22, 9.5], 1.6));

  // 집 뒤 정원과 나무
  const trees = [['round', -16, 6, 1.1], ['cherry', -9, 6, 1.1], ['round', 9, 6, 1], ['cherry', 16, 4, 1.1], ['pine', -22, -6, 1.1], ['round', -12, -8, 1], ['round', 12, -9, 1], ['pine', 20, -4, 1.1]];
  for (const [t, x, z, s] of trees) place(createTree(t, s), x, z);
  for (const [x, z, r] of [[-6, 11, 1.0], [6, 11, 1.0], [-14, 12, 1.1], [14, 12, 1.1]]) place(createFlowerBed(r, Math.floor(x * 5 + z)), x, z);
  return { group, startPos: [0, 30], plaza: [0, 4] };
}

// =====================================================================
// 시안 C: 개울과 오솔길 정원 마을 — 구불구불한 길, 다리, 울타리 마당으로 "사는 동네" 느낌
// =====================================================================
export function createConceptC() {
  const group = new THREE.Group();
  const place = placer(group);
  group.add(createIsland({ cx: 0, cz: -4, radius: 32 }));
  group.add(northForest(0, -4, 25, 31, 41, 95, 2));

  // 개울 (섬을 동서로 가로지름) + 큰길 위 아치 다리
  group.add(createStream([[-34, 12], [-20, 8], [-8, 11.5], [1, 9], [12, 6], [22, 9], [34, 5]], 2.2));
  const bridge = createBridge(4.2, 2.4);
  place(bridge, 0.6, 9.3, 0.25);

  // 구불구불한 큰길: 부두 → 다리 → 광장
  group.add(createCurvedPath([[0, 28], [1.2, 22], [-1.6, 16], [0.2, 11.8]], 2.8));
  group.add(createCurvedPath([[1.2, 6.8], [2.6, 3], [0.6, -1], [0, -3]], 2.8));
  harborEntrance(group, { coastZ: 28, gateZ: 24.5 });
  const lampAt = [[-2.2, 19], [2.6, 14.5], [3.6, 4.8], [-1.8, 1.2]];
  for (const [x, z] of lampAt) place(createLamp(), x, z);

  // 작은 정원 광장 (분수 대신 큰 벚나무 + 벤치 원형 배치)
  group.add(createPlaza(4.6));
  group.children[group.children.length - 1].position.set(0, 0, -6);
  place(createTree('cherry', 1.5), 0, -6);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    place(createBench(), Math.sin(a) * 3.1, -6 + Math.cos(a) * 3.1, a + Math.PI);
  }
  place(createNoticeBoard(), 4.4, -2.6, faceTo(4.4, -2.6, 0, 6));
  place(createShop({ name: '카페', wall: 0xfff0d6, roof: 0xb6dcb0, door: 0x9fcf96, stripe: [0x9fcf96, 0xfffaf2], width: 4.6 }), -7, -12.5, faceTo(-7, -12.5, 0, -6));
  group.add(createPathSegment([-3.2, -8.5], [-5.4, -10.4], 1.6));

  // 집 3채: 각자 울타리 마당 + 우편함 + 텃밭, 큰길에서 오솔길이 갈라진다
  fencedHome(group, -14, -4, faceTo(-14, -4, -4, -2), { wall: 0xcfeedd, roof: 0xffc2d4, door: 0xf0a8b8, isPlayerHouse: true }, { mailColor: 0xffccd9 });
  fencedHome(group, 14, -6, faceTo(14, -6, 4, -4), { wall: 0xffdcc8, roof: 0xb7d5f5, door: 0x9fc7ea }, { mailColor: 0xbfe3f0 });
  fencedHome(group, 13, 18, faceTo(13, 18, 2, 17), { wall: 0xfff0b8, roof: 0xe3c7f0, door: 0xc9a7dc }, { mailColor: 0xe3c7f0, yardW: 7 });
  group.add(createCurvedPath([[-3.8, -4.5], [-6.5, -3.4], [-8.6, -3.2]], 1.6));
  group.add(createCurvedPath([[3.8, -5], [6.5, -5.4], [8.6, -5.1]], 1.6));
  group.add(createCurvedPath([[-0.8, 18.5], [3, 18.6], [7.6, 17.6]], 1.6));
  group.add(createSteppingStones([-12, 15], [-6.5, 18], 5));

  // 개울가 벤치·꽃·나무
  place(createBench(), -9, 14.2, Math.PI);
  place(createBench(), 9.5, 3.4, 0);
  const trees = [['round', -20, 2, 1.1], ['cherry', -16, 18, 1.2], ['round', 20, 0, 1], ['cherry', 21, 14, 1.1], ['round', -6, 22, 1], ['pine', -22, -10, 1.1], ['pine', 22, -12, 1.1], ['round', 7, 23, 0.9], ['round', -12, 13.5, 0.9], ['cherry', 7, 12.8, 1]];
  for (const [t, x, z, s] of trees) place(createTree(t, s), x, z);
  for (const [x, z, r] of [[-4.5, 14, 1.0], [5, 20.5, 1.0], [-11, 2.5, 1.1], [10, 1.5, 1.1], [-18, 10.5, 0.9]]) place(createFlowerBed(r, Math.floor(x * 5 + z)), x, z);
  for (const [x, z, s] of [[-17, 6, 1], [16, 8.5, 1.1], [-5, 4.6, 0.8]]) place(createBush(s), x, z);

  // 숲 가는 길 (북쪽)
  group.add(createCurvedPath([[0, -10.4], [-1.5, -15], [0.5, -20]], 2.2));
  place(createGate(1.5), 0.5, -21);
  return { group, startPos: [0, 17], plaza: [0, -6] };
}
