// LITTLE DAY 집 디자인 2안 (시안 A 수정판용, 게임 미연결)
// 기존 createHouse 와 같은 사용법: 정면 = 로컬 +z, 바닥 = y 0.
// 바뀐 점: 박공지붕(삼각 지붕) + 기와 줄무늬, 나무 모서리 기둥, 돌 기단, 문 위 작은 차양과 문등,
//          박공 동그란 창, 돌 굴뚝, 2층 집 변형(style: 'tall')
// 밤 창문 불빛 연출을 위해 유리 메쉬 이름은 기존처럼 'window-glass' 로 둔다.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { clay } from '../../src/world/materials.js';
import { awning, textBoard } from './villageProps.js';

const rbox = (w, h, d, r = 0.06) => new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2 - 0.001, h / 2 - 0.001, d / 2 - 0.001));
const cyl = (rt, rb, h, seg = 16) => new THREE.CylinderGeometry(rt, rb, h, seg);
const sphere = new THREE.SphereGeometry(1, 12, 8);

function mk(geo, color, [x, y, z], parent) {
  const m = new THREE.Mesh(geo, typeof color === 'number' ? clay(color) : color);
  m.position.set(x, y, z);
  m.castShadow = true;
  parent.add(m);
  return m;
}

// 색을 조금 어둡게 (지붕 줄무늬, 그림자 쪽 장식용)
function shade(hex, k = 0.82) {
  const c = new THREE.Color(hex);
  c.multiplyScalar(k);
  return c.getHex();
}

function glassMesh(geo, glass) {
  const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: glass, roughness: 0.6, metalness: 0 }));
  m.name = 'window-glass';
  return m;
}

// 창문: 틀 + 유리 + 십자 창살 + 덧창 + 꽃상자
function addWindow(g, { x, y, z, s = 1, trim, glass, shutter, box, flowers = true, rotY = 0 }) {
  const w = new THREE.Group();
  w.position.set(x, y, z);
  w.rotation.y = rotY;
  mk(rbox(1.0 * s, 1.0 * s, 0.12, 0.06), trim, [0, 0, 0.01], w);
  const gl = glassMesh(rbox(0.76 * s, 0.76 * s, 0.12, 0.04), glass);
  gl.position.set(0, 0, 0.04);
  w.add(gl);
  mk(rbox(0.07, 0.78 * s, 0.06, 0.02), trim, [0, 0, 0.1], w);
  mk(rbox(0.78 * s, 0.07, 0.06, 0.02), trim, [0, 0, 0.1], w);
  for (const sd of [-1, 1]) mk(rbox(0.3 * s, 0.95 * s, 0.08, 0.04), shutter, [sd * 0.68 * s, 0, 0.04], w);
  if (flowers) {
    mk(rbox(1.05 * s, 0.22, 0.32, 0.06), box, [0, -0.6 * s, 0.17], w);
    const cols = [0xff5d7a, 0xffc93c, 0xffffff, 0xff8a3d];
    for (let i = 0; i < 4; i++) {
      mk(sphere, 0x4f9a4a, [-0.36 * s + i * 0.24 * s, -0.45 * s, 0.2], w).scale.set(0.12, 0.1, 0.12);
      mk(sphere, cols[i], [-0.36 * s + i * 0.24 * s, -0.38 * s, 0.28], w).scale.setScalar(0.065);
    }
  }
  g.add(w);
}

export function createHouseV2({
  width = 5,
  depth = 4.4,
  style = 'cottage', // 'cottage' 1층 | 'tall' 2층
  wall = 0xffd7b5,
  roof = 0xe8604c,
  door = 0x3f8fb5,
  trim = 0xfff6e6,
  wood = 0x8b5a3c,
  stone = 0xc9b9a3,
  glass = 0x9fd3ea,
  shutter = null,
  isPlayerHouse = false,
  shop = false, // true 면 문 위 차양·박공 동그란 창 대신 가게 차양/간판 자리
} = {}) {
  const g = new THREE.Group();
  g.name = isPlayerHouse ? 'player-cottage' : 'house';
  const H = style === 'tall' ? 4.2 : 2.7; // 벽 높이
  const zf = depth / 2;
  shutter = shutter ?? door;

  // 돌 기단 + 벽
  mk(rbox(width + 0.4, 0.45, depth + 0.4, 0.12), stone, [0, 0.22, 0], g);
  mk(rbox(width, H, depth, 0.2), wall, [0, H / 2 + 0.4, 0], g);
  const top = H + 0.4;

  // 나무 모서리 기둥 + 2층 구분 띠
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) mk(rbox(0.26, H, 0.26, 0.08), wood, [sx * (width / 2 - 0.02), H / 2 + 0.4, sz * (depth / 2 - 0.02)], g);
  if (style === 'tall') mk(rbox(width + 0.08, 0.2, depth + 0.08, 0.06), wood, [0, 0.4 + H * 0.5, 0], g);

  // 박공지붕: 좌우 두 장의 두꺼운 판 + 기와 줄 + 용마루
  const pitch = 0.62; // 지붕 기울기 (라디안)
  const halfW = width / 2 + 0.45;
  const slabLen = halfW / Math.cos(pitch) + 0.1;
  const rise = Math.tan(pitch) * (width / 2 + 0.45);
  const roofDepth = depth + 0.9;
  for (const s of [-1, 1]) {
    const slab = new THREE.Group();
    slab.position.set(0, top + rise, 0);
    slab.rotation.z = s * -pitch;
    g.add(slab);
    mk(rbox(slabLen, 0.28, roofDepth, 0.1), roof, [s * slabLen / 2, 0, 0], slab);
    // 기와 줄무늬 (3줄)
    for (let i = 1; i <= 3; i++) {
      mk(rbox(0.12, 0.08, roofDepth + 0.02, 0.04), shade(roof, 0.84), [s * (slabLen * i) / 4, 0.16, 0], slab);
    }
  }
  const ridge = mk(cyl(0.2, 0.2, roofDepth + 0.1, 12), shade(roof, 0.8), [0, top + rise + 0.12, 0], g);
  ridge.rotation.x = Math.PI / 2;

  // 박공벽 (앞뒤 삼각형)
  const tri = new THREE.Shape();
  tri.moveTo(-width / 2, 0);
  tri.lineTo(width / 2, 0);
  tri.lineTo(0, rise - 0.05);
  tri.lineTo(-width / 2, 0);
  const gableGeo = new THREE.ExtrudeGeometry(tri, { depth: depth - 0.1, bevelEnabled: false });
  const gable = mk(gableGeo, wall, [0, top - 0.02, -(depth - 0.1) / 2], g);
  gable.castShadow = false;
  // 박공 동그란 창
  if (!shop) {
  mk(cyl(0.42, 0.42, 0.12, 20), trim, [0, top + rise * 0.38, zf + 0.0], g).rotation.x = Math.PI / 2;
  const roundGlass = glassMesh(cyl(0.3, 0.3, 0.14, 20), glass);
  roundGlass.rotation.x = Math.PI / 2;
  roundGlass.position.set(0, top + rise * 0.38, zf + 0.03);
  g.add(roundGlass);
  }

  // 돌 굴뚝
  mk(rbox(0.7, 1.6, 0.7, 0.12), stone, [width * 0.26, top + rise * 0.75, -depth * 0.18], g);
  mk(rbox(0.86, 0.18, 0.86, 0.06), shade(stone, 0.8), [width * 0.26, top + rise * 0.75 + 0.85, -depth * 0.18], g);

  // 문: 아치형 + 손잡이 + 문 위 작은 차양 + 문등
  const doorH = 1.7;
  mk(rbox(1.3, doorH + 0.15, 0.12, 0.06), wood, [0, 0.45 + doorH / 2, zf + 0.01], g);
  mk(rbox(1.05, doorH - 0.2, 0.14, 0.05), door, [0, 0.45 + (doorH - 0.2) / 2, zf + 0.04], g);
  const arch = mk(new THREE.CylinderGeometry(0.525, 0.525, 0.14, 20, 1, false, -Math.PI / 2, Math.PI), door, [0, 0.45 + doorH - 0.2, zf + 0.04], g);
  arch.rotation.x = -Math.PI / 2; // 반원이 위로 오게
  mk(sphere, 0xffc93c, [0.33, 0.45 + 0.8, zf + 0.14], g).scale.setScalar(0.07);
  if (!shop) {
    const canopy = mk(rbox(1.8, 0.14, 0.8, 0.05), roof, [0, 0.45 + doorH + 0.55, zf + 0.35], g);
    canopy.rotation.x = 0.3;
    for (const sd of [-1, 1]) mk(rbox(0.1, 0.42, 0.1, 0.03), wood, [sd * 0.75, 0.45 + doorH + 0.3, zf + 0.12], g);
    mk(cyl(0.11, 0.09, 0.22, 10), 0xfff1b8, [0.95, 0.45 + 1.55, zf + 0.15], g);
  }
  mk(rbox(1.8, 0.16, 0.9, 0.05), stone, [0, 0.5, zf + 0.6], g); // 현관 계단

  // 창문: 1층 양쪽, 2층(tall)이면 위층 2개 더, 옆면 1개씩
  const wy1 = 0.4 + 1.45;
  for (const s of [-1, 1]) {
    addWindow(g, { x: s * (width / 2 - 1.05), y: wy1, z: zf, trim, glass, shutter, box: wood });
    if (style === 'tall') addWindow(g, { x: s * (width / 2 - 1.05), y: 0.4 + H * 0.5 + 1.0, z: zf, s: 0.85, trim, glass, shutter, box: wood, flowers: s < 0 });
    addWindow(g, { x: s * (width / 2), y: wy1, z: 0, trim, glass, shutter, box: wood, rotY: s * Math.PI / 2, flowers: false });
  }
  if (style === 'tall' && !shop) {
    // 2층 작은 발코니
    mk(rbox(1.6, 0.12, 0.6, 0.04), wood, [0, 0.4 + H * 0.5 + 0.35, zf + 0.3], g);
    for (let i = 0; i < 6; i++) mk(cyl(0.035, 0.035, 0.5, 6), trim, [-0.7 + i * 0.28, 0.4 + H * 0.5 + 0.65, zf + 0.56], g);
    mk(rbox(1.6, 0.07, 0.07, 0.03), trim, [0, 0.4 + H * 0.5 + 0.92, zf + 0.56], g);
  }

  // 플레이어 집 표시: 문 옆 하트 간판 + 우편함은 마당 쪽(fencedHome)에서 처리
  if (isPlayerHouse) {
    const heart = new THREE.Group();
    mk(sphere, 0xff5d7a, [-0.12, 0.05, 0], heart).scale.setScalar(0.16);
    mk(sphere, 0xff5d7a, [0.12, 0.05, 0], heart).scale.setScalar(0.16);
    const tip = mk(new THREE.ConeGeometry(0.22, 0.3, 4), 0xff5d7a, [0, -0.15, 0], heart);
    tip.rotation.z = Math.PI;
    heart.position.set(0, 0.45 + doorH + 1.0, zf + 0.1); // 문 차양 위
    g.add(heart);
  }
  return g;
}

// 가게 2안: 2안 집 + 줄무늬 차양 + 박공 아래 나무 간판 + 앞 화분
export function createShopV2({ name = '잡화점', stripe = [0xe8604c, 0xfffaf2], width = 4.8, ...opts } = {}) {
  const g = createHouseV2({ ...opts, width, shop: true });
  g.name = `shop-${name}`;
  const zf = (opts.depth ?? 4.4) / 2;
  awning(width - 0.4, stripe, g, [0, 2.75, zf]);
  const top = (opts.style === 'tall' ? 4.2 : 2.7) + 0.4; // 벽 꼭대기 높이
  mk(rbox(2.5, 0.72, 0.14, 0.08), opts.wood ?? 0x8b5a3c, [0, top + 0.55, zf + 0.05], g);
  const board = textBoard(name, 2.3, 0.56, { size: 92, bg: '#fff6e6', fg: '#5a3426' });
  board.position.set(0, top + 0.55, zf + 0.13);
  g.add(board);
  for (const s of [-1, 1]) {
    mk(cyl(0.26, 0.2, 0.4, 12), 0xc8643e, [s * 1.95, 0.2, zf + 1.0], g);
    mk(sphere, 0x4f9a4a, [s * 1.95, 0.52, zf + 1.0], g).scale.set(0.3, 0.26, 0.3);
    mk(sphere, stripe[0], [s * 1.95 + 0.1, 0.72, zf + 1.05], g).scale.setScalar(0.08);
  }
  return g;
}
