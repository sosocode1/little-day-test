// LITTLE DAY 마을 소품 모듈 (시안 A 기반)
// 모든 소품은 materials.js의 clay() 재질을 공유하고, 반복 요소(울타리 말뚝, 광장 테두리 돌, 부두 널빤지 등)는
// InstancedMesh로 묶어 낮은 사양에서도 부드럽게 렌더링되도록 최적화했습니다.
// 좌표 규칙: y가 위, 정면 = 로컬 +z

import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { clay, createRng } from './materials.js';
import { createHouse } from './buildings.js';
import { createRoundIconBadge } from './houseRound.js';

const rbox = (w, h, d, r = 0.06) => new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2, h / 2, d / 2));
const cyl = (rt, rb, h, seg = 14) => new THREE.CylinderGeometry(rt, rb, h, seg);
const sphere = new THREE.SphereGeometry(1, 14, 10);

function mk(geo, color, [x, y, z], parent) {
  const m = new THREE.Mesh(geo, typeof color === 'number' ? clay(color) : color);
  m.position.set(x, y, z);
  m.castShadow = true;
  if (parent) parent.add(m);
  return m;
}

// InstancedMesh 생성 헬퍼 (반복 오브젝트의 드로우콜 최소화)
function makeInstanced(geo, color, transforms, { castShadow = true, receiveShadow = false } = {}) {
  const mesh = new THREE.InstancedMesh(geo, clay(color), transforms.length);
  const dummy = new THREE.Object3D();
  transforms.forEach((tr, idx) => {
    dummy.position.set(tr.x, tr.y, tr.z);
    dummy.rotation.set(tr.rx || 0, tr.ry || 0, tr.rz || 0);
    dummy.scale.set(tr.sx ?? 1, tr.sy ?? 1, tr.sz ?? 1);
    dummy.updateMatrix();
    mesh.setMatrixAt(idx, dummy.matrix);
  });
  mesh.castShadow = castShadow;
  mesh.receiveShadow = receiveShadow;
  return mesh;
}

// ---------- 글자 간판 텍스처 ----------
function textTexture(text, { bg = '#fffaf2', fg = '#6b3f2c', w = 512, h = 160, size = 86 } = {}) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = fg;
  ctx.font = `bold ${size}px "Pretendard","Malgun Gothic","Segoe UI",sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, w / 2, h / 2 + 4);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function textBoard(text, w, h, opts) {
  return new THREE.Mesh(
    new THREE.PlaneGeometry(w, h),
    new THREE.MeshBasicMaterial({ map: textTexture(text, opts) })
  );
}

// ---------- 지형: 섬(잔디 + 모래사장 + 얕은 바다 + 깊은 바다) ----------
export function createIsland({ cx = 0, cz = 0, radius = 32, beach = 3.5, sea = 140 } = {}) {
  const g = new THREE.Group();
  g.name = 'island';

  const seaMesh = new THREE.Mesh(new THREE.CircleGeometry(sea, 48), clay(0x4fb8dc));
  seaMesh.rotation.x = -Math.PI / 2;
  seaMesh.position.y = -0.25;
  seaMesh.receiveShadow = true;

  const shallow = new THREE.Mesh(new THREE.CircleGeometry(radius + beach + 4, 64), clay(0x86d6e8));
  shallow.rotation.x = -Math.PI / 2;
  shallow.position.set(cx, -0.22, cz);

  const sand = new THREE.Mesh(cyl(radius + beach, radius + beach + 0.6, 0.4, 72), clay(0xf3d08e));
  sand.position.set(cx, -0.25, cz);
  sand.receiveShadow = true;

  const grass = new THREE.Mesh(cyl(radius, radius + 0.3, 0.3, 72), clay(0x9fd46e));
  grass.position.set(cx, -0.15, cz);
  grass.receiveShadow = true;

  g.add(seaMesh, shallow, sand, grass);
  return g;
}

// ---------- 울타리 (InstancedMesh로 말뚝·기둥 최적화) ----------
export function createFence(points, { color = 0xfffaf2, height = 0.75, gap = 0.32 } = {}) {
  const g = new THREE.Group();
  g.name = 'fence';

  const postTransforms = [];
  const picketTransforms = [];

  for (let i = 0; i < points.length - 1; i++) {
    const [ax, az] = points[i];
    const [bx, bz] = points[i + 1];
    const len = Math.hypot(bx - ax, bz - az);
    const rot = Math.atan2(bx - ax, bz - az);

    postTransforms.push({ x: ax, y: (height + 0.12) / 2, z: az });

    const n = Math.max(1, Math.floor(len / gap));
    for (let k = 1; k < n; k++) {
      const t = k / n;
      picketTransforms.push({
        x: ax + (bx - ax) * t,
        y: height / 2,
        z: az + (bz - az) * t,
        ry: rot + Math.PI / 2
      });
    }

    for (const y of [height * 0.35, height * 0.75]) {
      const rail = mk(rbox(0.05, 0.07, len, 0.02), color, [(ax + bx) / 2, y, (az + bz) / 2], g);
      rail.rotation.y = rot;
    }
  }

  const last = points[points.length - 1];
  postTransforms.push({ x: last[0], y: (height + 0.12) / 2, z: last[1] });

  if (postTransforms.length > 0) {
    g.add(makeInstanced(rbox(0.16, height + 0.12, 0.16, 0.05), color, postTransforms));
  }
  if (picketTransforms.length > 0) {
    g.add(makeInstanced(rbox(0.12, height, 0.06, 0.04), color, picketTransforms));
  }
  return g;
}

// ---------- 우편함 ----------
export function createMailbox(color = 0xffccd9) {
  const g = new THREE.Group();
  g.name = 'mailbox';
  mk(cyl(0.04, 0.04, 0.95, 8), 0x9c6c4c, [0, 0.475, 0], g);
  mk(rbox(0.3, 0.26, 0.42, 0.06), color, [0, 1.0, 0], g);
  const top = mk(new THREE.CylinderGeometry(0.15, 0.15, 0.42, 14, 1, false, 0, Math.PI), color, [0, 1.13, 0], g);
  top.rotation.x = Math.PI / 2;
  top.rotation.z = Math.PI / 2;
  mk(rbox(0.03, 0.18, 0.1, 0.01), 0xff6b81, [0.17, 1.12, -0.05], g);
  return g;
}

// ---------- 줄무늬 차양 ----------
export function awning(width, colors, parent, [x, y, z]) {
  const n = 6;
  const sw = width / n;
  const slatGeo = rbox(sw, 0.08, 1.0, 0.03);
  for (let i = 0; i < n; i++) {
    const px = x - width / 2 + sw * (i + 0.5);
    const s = mk(slatGeo, colors[i % 2], [px, y, z + 0.45], parent);
    s.rotation.x = 0.38;
    const tip = mk(sphere, colors[i % 2], [px, y - 0.22, z + 0.93], parent);
    tip.scale.set(sw / 2, 0.11, 0.11);
  }
}

// ---------- 상점 (기존 createHouse + 차양 + 한글 간판 + 앞 화분 2개) ----------
export function createShop({
  name = '잡화점',
  wall = 0xfff0d6,
  roof = 0xffb7a8,
  door = 0xf3a6a0,
  stripe = [0xff9fb0, 0xfffaf2],
  width = 4.8
} = {}) {
  const g = createHouse({ wall, roof, door, width });
  g.name = `shop-${name}`;
  const zf = 2.2;
  awning(width - 0.6, stripe, g, [0, 2.2, zf]);

  // 지붕 앞 큰 간판
  mk(rbox(2.6, 0.75, 0.12, 0.08), 0x9c6c4c, [0, 3.05, zf + 0.12], g);
  const board = textBoard(name, 2.4, 0.6, { size: 92 });
  board.position.set(0, 3.05, zf + 0.19);
  g.add(board);

  // 가게 앞 화분 2개
  const potGeo = cyl(0.26, 0.2, 0.4, 12);
  for (const s of [-1, 1]) {
    mk(potGeo, 0xc8643e, [s * 1.9, 0.2, zf + 0.9], g);
    mk(sphere, 0x4f9a4a, [s * 1.9, 0.52, zf + 0.9], g).scale.set(0.3, 0.26, 0.3);
    mk(sphere, 0xff6f91, [s * 1.9 + 0.1, 0.7, zf + 0.95], g).scale.setScalar(0.08);
  }
  return g;
}

// ---------- 시장 노점 ----------
export function createStall(roofColors = [0x4aa8e0, 0xfffaf2], goods = [0xff8f8f, 0xffd36e, 0x9be08f]) {
  const g = new THREE.Group();
  g.name = 'stall';
  mk(rbox(1.8, 0.75, 0.9, 0.08), 0xc98d5a, [0, 0.375, 0], g);

  const postGeo = cyl(0.05, 0.05, 1.9, 8);
  for (const [x, z] of [
    [-0.8, -0.38],
    [0.8, -0.38],
    [-0.8, 0.38],
    [0.8, 0.38]
  ]) {
    mk(postGeo, 0xb27a4c, [x, 0.95, z], g);
  }

  const n = 5;
  const slatGeo = rbox(2.1 / n, 0.08, 1.3, 0.03);
  for (let i = 0; i < n; i++) {
    const s = mk(slatGeo, roofColors[i % 2], [-1.05 + (2.1 / n) * (i + 0.5), 1.95, 0], g);
    s.rotation.x = 0.12;
  }

  const rng = createRng(goods.length * 7);
  for (let i = 0; i < 10; i++) {
    mk(sphere, goods[i % goods.length], [-0.65 + (i % 5) * 0.32, 0.86, -0.15 + Math.floor(i / 5) * 0.3 + rng() * 0.04], g).scale.setScalar(0.13);
  }
  return g;
}

// ---------- 가랜드 (삼각 깃발 줄, size 옵션으로 깃발 크기·간격 조절) ----------
export function createBunting(a, b, { sag = 0.6, size = 1, colors = [0xff6f91, 0xffc531, 0x5fb0f0, 0x8fd16a] } = {}) {
  const g = new THREE.Group();
  g.name = 'bunting';
  const [ax, ay, az] = a;
  const [bx, by, bz] = b;
  const len = Math.hypot(bx - ax, bz - az);
  const n = Math.max(4, Math.floor(len / (0.55 * size)));
  const flagGeo = new THREE.ConeGeometry(0.16 * size, 0.32 * size, 3);

  const pts = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    pts.push(
      new THREE.Vector3(
        ax + (bx - ax) * t,
        ay + (by - ay) * t - Math.sin(Math.PI * t) * sag,
        az + (bz - az) * t
      )
    );
  }
  const rope = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, 0.015, 4), clay(0x92603e));
  g.add(rope);

  const rot = Math.atan2(bx - ax, bz - az);
  const byColor = new Map();
  for (let i = 1; i < n; i++) {
    const c = colors[i % colors.length];
    if (!byColor.has(c)) byColor.set(c, []);
    byColor.get(c).push({ x: pts[i].x, y: pts[i].y - 0.17 * size, z: pts[i].z, rx: Math.PI, ry: rot });
  }
  for (const [color, list] of byColor.entries()) {
    g.add(makeInstanced(flagGeo, color, list, { castShadow: false }));
  }
  return g;
}

// ---------- 게시판 (주민 의뢰판) ----------
export function createNoticeBoard() {
  const g = new THREE.Group();
  g.name = 'notice-board';
  const postGeo = cyl(0.07, 0.08, 1.9, 8);
  for (const s of [-1, 1]) mk(postGeo, 0x9c6c4c, [s * 0.85, 0.95, 0], g);
  mk(rbox(1.9, 1.1, 0.1, 0.06), 0xb27a4c, [0, 1.35, 0], g);

  const roof = mk(new THREE.ConeGeometry(1, 0.4, 4, 1).rotateY(Math.PI / 4), 0xe8604c, [0, 2.1, 0], g);
  roof.scale.set(1.5, 1, 0.45);

  const paperGeo = rbox(0.38, 0.32, 0.03, 0.01);
  const papers = [
    [-0.5, 1.5, 0xfffaf2],
    [0.05, 1.45, 0xfff1b8],
    [0.55, 1.55, 0xffe2eb],
    [-0.2, 1.1, 0xe3f2ff],
    [0.45, 1.12, 0xfffaf2]
  ];
  for (const [x, y, c] of papers) {
    mk(paperGeo, c, [x, y, 0.07], g).rotation.z = (x * 0.3) % 0.2;
  }

  const iconBadge = createRoundIconBadge('notice', '#c8503c', 0.24);
  iconBadge.position.set(0, 2.36, 0.2);
  g.add(iconBadge);
  return g;
}

// ---------- 부두 (InstancedMesh로 널빤지·기둥 최적화) ----------
export function createDock(length = 10, width = 2.6) {
  const g = new THREE.Group();
  g.name = 'dock';
  const plankGeo = rbox(width, 0.12, 0.42, 0.03);
  const darkPlanks = [];
  const lightPlanks = [];

  for (let i = 0; i < length / 0.46; i++) {
    const tr = { x: 0, y: 0, z: i * 0.46 };
    if (i % 2) darkPlanks.push(tr);
    else lightPlanks.push(tr);
  }
  if (darkPlanks.length) g.add(makeInstanced(plankGeo, 0xb27a4c, darkPlanks, { castShadow: false, receiveShadow: true }));
  if (lightPlanks.length) g.add(makeInstanced(plankGeo, 0xc98d5a, lightPlanks, { castShadow: false, receiveShadow: true }));

  const pilings = [];
  const caps = [];
  for (let i = 0; i <= length; i += 2.4) {
    for (const s of [-1, 1]) {
      const px = s * (width / 2 + 0.05);
      pilings.push({ x: px, y: -0.25, z: i });
      caps.push({ x: px, y: 0.48, z: i, sx: 0.13, sy: 0.05, sz: 0.13 });
    }
  }
  g.add(makeInstanced(cyl(0.12, 0.14, 1.4, 10), 0x92603e, pilings));
  g.add(makeInstanced(sphere, 0xfffaf2, caps, { castShadow: false }));
  return g;
}

// ---------- 부두 옆 정박된 배 ----------
export function createBoat(hull = 0xff7f9f) {
  const g = new THREE.Group();
  g.name = 'boat';
  const body = mk(sphere, hull, [0, 0.1, 0], g);
  body.scale.set(1.3, 0.55, 2.8);
  mk(rbox(2.2, 0.1, 4.6, 0.05), 0xc98d5a, [0, 0.42, 0], g);
  mk(cyl(0.07, 0.08, 3.2, 8), 0x92603e, [0, 2.0, -0.2], g);
  const sail = mk(new THREE.ConeGeometry(1, 1, 3), 0xfffaf2, [0, 2.1, 0.5], g);
  sail.scale.set(0.08, 2.4, 1.2);
  sail.rotation.y = Math.PI / 2;
  mk(sphere, 0xffc531, [0, 3.65, -0.2], g).scale.setScalar(0.14);
  return g;
}

// ---------- 수달 경비원 초소 (입도 안내소) ----------
export function createGuardBooth() {
  const g = new THREE.Group();
  g.name = 'guard-booth';
  mk(rbox(1.7, 1.9, 1.5, 0.18), 0x7cc3e6, [0, 0.95, 0], g);
  mk(rbox(1.2, 0.6, 0.1, 0.05), 0xfffaf2, [0, 1.25, 0.76], g);
  mk(rbox(1.0, 0.45, 0.12, 0.05), 0xd8f1fa, [0, 1.25, 0.78], g);
  mk(rbox(1.9, 0.12, 0.5, 0.04), 0xc98d5a, [0, 0.95, 0.9], g);

  const roof = mk(new THREE.ConeGeometry(1, 0.9, 4, 1).rotateY(Math.PI / 4), 0x3a7fc7, [0, 2.3, 0], g);
  roof.scale.set(1.35, 1, 1.25);

  // 지붕 아래에서 처마 앞으로 뻗은 짧은 나무 팔 + 가는 끈 2개 + 동그란 안내 그림 간판
  mk(rbox(0.08, 0.08, 0.6, 0.02), 0x7a4a2c, [0, 2.0, 1.05], g);
  for (const dx of [-0.08, 0.08]) {
    const cord = mk(cyl(0.012, 0.012, 0.14, 6), 0x5a3a24, [dx, 1.98, 1.32], g);
    cord.rotation.z = dx > 0 ? 0.42 : -0.42;
  }
  const iconBadge = createRoundIconBadge('info', '#3a7fc7', 0.21);
  iconBadge.position.set(0, 1.8, 1.32);
  g.add(iconBadge);

  // 달이(수달 경비원)가 서는 자리 앞 노란 안내 링 (길가 방향 왼쪽 앞)
  const ring = mk(cyl(0.48, 0.48, 0.03, 20), 0xffc531, [-1.55, 0.02, 1.05], g);
  ring.castShadow = false;
  return g;
}

// ---------- 텃밭 ----------
export function createVeggiePatch(w = 2.2, d = 1.6) {
  const g = new THREE.Group();
  g.name = 'veggie-patch';
  mk(rbox(w, 0.18, d, 0.06), 0xc79a74, [0, 0.09, 0], g).castShadow = false;
  const greens = [];
  const carrots = [];
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 4; c++) {
      const tr = {
        x: -w / 2 + 0.35 + c * ((w - 0.7) / 3),
        y: 0.3,
        z: -d / 2 + 0.3 + r * ((d - 0.6) / 2),
        sx: 0.16,
        sy: 0.14,
        sz: 0.16
      };
      if (r === 1) carrots.push(tr);
      else greens.push(tr);
    }
  }
  g.add(makeInstanced(sphere, 0x4f9a4a, greens));
  g.add(makeInstanced(sphere, 0xffa86b, carrots));
  return g;
}

// ---------- 돌 테두리가 있는 넓은 타일 광장 (InstancedMesh 최적화) ----------
export function createTiledPlaza(radius = 7.2) {
  const g = new THREE.Group();
  g.name = 'tiled-plaza';

  const base = mk(cyl(radius, radius, 0.06, 48), 0xf0d3a4, [0, 0.03, 0], g);
  base.castShadow = false;
  base.receiveShadow = true;

  // 바깥 테두리 돌
  const n = Math.floor(radius * 5.2);
  const stoneGeo = rbox(0.5, 0.1, 0.36, 0.05);
  const stoneA = [];
  const stoneB = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const tr = {
      x: Math.cos(a) * (radius - 0.2),
      y: 0.07,
      z: Math.sin(a) * (radius - 0.2),
      ry: -a + Math.PI / 2
    };
    if (i % 2) stoneA.push(tr);
    else stoneB.push(tr);
  }
  g.add(makeInstanced(stoneGeo, 0xd9ae78, stoneA, { castShadow: false, receiveShadow: true }));
  g.add(makeInstanced(stoneGeo, 0xc99a62, stoneB, { castShadow: false, receiveShadow: true }));

  // 바닥 별 무늬 (분수에서 바깥쪽으로 뻗는 방사형 줄)
  const rayGeo = rbox(0.22, 0.02, radius - 2.6, 0.01);
  const rays = [];
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const dist = 2.6 + (radius - 2.6) / 2;
    rays.push({
      x: Math.cos(a) * dist,
      y: 0.065,
      z: Math.sin(a) * dist,
      ry: Math.PI / 2 - a
    });
  }
  g.add(makeInstanced(rayGeo, 0xd9ae78, rays, { castShadow: false, receiveShadow: true }));

  const ring = mk(cyl(2.6, 2.6, 0.02, 40), 0xd9ae78, [0, 0.062, 0], g);
  ring.castShadow = false;
  return g;
}

// ---------- 화분 상자 (길가 장식) ----------
export function createPlanter(color = 0xc98d5a, flower = 0xff6f91) {
  const g = new THREE.Group();
  g.name = 'planter';
  mk(rbox(1.2, 0.45, 0.5, 0.08), color, [0, 0.22, 0], g);
  for (let i = 0; i < 4; i++) {
    mk(sphere, 0x4f9a4a, [-0.42 + i * 0.28, 0.5, 0], g).scale.set(0.17, 0.14, 0.17);
    mk(sphere, i % 2 ? flower : 0xfffaf2, [-0.42 + i * 0.28, 0.62, 0.05], g).scale.setScalar(0.07);
  }
  return g;
}

// ---------- 가랜드용 높은 깃발 기둥 (높이 약 4.45) ----------
export function createFlagPole(flag = 0xff7f9f) {
  const g = new THREE.Group();
  g.name = 'flag-pole';
  mk(cyl(0.2, 0.24, 0.25, 14), 0xe6d8c3, [0, 0.125, 0], g);
  mk(cyl(0.07, 0.09, 4.2, 10), 0x9a6440, [0, 2.3, 0], g);
  mk(sphere, 0xffc531, [0, 4.45, 0], g).scale.setScalar(0.14);
  const f = mk(new THREE.ConeGeometry(0.28, 0.7, 3), flag, [0.36, 4.15, 0], g);
  f.rotation.z = -Math.PI / 2;
  f.scale.set(1, 1, 0.25);
  return g;
}
