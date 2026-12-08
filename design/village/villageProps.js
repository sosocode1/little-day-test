// LITTLE DAY 마을 시안용 새 소품 모음 (게임 코드와 분리된 디자인 파일)
// 모든 소품은 src/world/materials.js 의 clay(무광 클레이) 재질을 공유해서 가볍게 만든다.
// 좌표 규칙은 게임과 같음: y가 위, 정면 = 로컬 +z
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { clay, createRng } from '../../src/world/materials.js';
import { createHouse } from '../../src/world/buildings.js';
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

// ---------- 글자 간판 텍스처 ----------
function textTexture(text, { bg = '#fffaf2', fg = '#6b3f2c', w = 512, h = 160, size = 86 } = {}) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = fg;
  ctx.font = `bold ${size}px "Pretendard","WenQuanYi Zen Hei","Malgun Gothic",sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, w / 2, h / 2 + 4);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function textBoard(text, w, h, opts) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: textTexture(text, opts) }));
  return m;
}

// ---------- 지형: 섬 + 모래사장 + 바다 ----------
export function createIsland({ cx = 0, cz = 0, radius = 30, beach = 3.5, sea = 140 } = {}) {
  const g = new THREE.Group();
  g.name = 'island';
  const seaMesh = new THREE.Mesh(new THREE.CircleGeometry(sea, 48), clay(0x9fd9ec));
  seaMesh.rotation.x = -Math.PI / 2;
  seaMesh.position.y = -0.25;
  seaMesh.receiveShadow = true;
  const shallow = new THREE.Mesh(new THREE.CircleGeometry(radius + beach + 4, 64), clay(0xb9e7ef));
  shallow.rotation.x = -Math.PI / 2;
  shallow.position.set(cx, -0.22, cz);
  const sand = new THREE.Mesh(cyl(radius + beach, radius + beach + 0.6, 0.4, 72), clay(0xf7e6c4));
  sand.position.set(cx, -0.25, cz);
  sand.receiveShadow = true;
  const grass = new THREE.Mesh(cyl(radius, radius + 0.3, 0.3, 72), clay(0xcdeebf));
  grass.position.set(cx, -0.15, cz);
  grass.receiveShadow = true;
  g.add(seaMesh, shallow, sand, grass);
  return g;
}

// ---------- 울타리 (여러 점을 잇는 나무 울타리) ----------
export function createFence(points, { color = 0xfffaf2, height = 0.75, gap = 0.32 } = {}) {
  const g = new THREE.Group();
  g.name = 'fence';
  const picket = rbox(0.12, height, 0.06, 0.04);
  const post = rbox(0.16, height + 0.12, 0.16, 0.05);
  for (let i = 0; i < points.length - 1; i++) {
    const [ax, az] = points[i];
    const [bx, bz] = points[i + 1];
    const len = Math.hypot(bx - ax, bz - az);
    const rot = Math.atan2(bx - ax, bz - az);
    mk(post, color, [ax, (height + 0.12) / 2, az], g);
    const n = Math.max(1, Math.floor(len / gap));
    for (let k = 1; k < n; k++) {
      const t = k / n;
      const p = mk(picket, color, [ax + (bx - ax) * t, height / 2, az + (bz - az) * t], g);
      p.rotation.y = rot + Math.PI / 2;
    }
    for (const y of [height * 0.35, height * 0.75]) {
      const rail = mk(rbox(0.05, 0.07, len, 0.02), color, [(ax + bx) / 2, y, (az + bz) / 2], g);
      rail.rotation.y = rot;
    }
  }
  const last = points[points.length - 1];
  mk(post, color, [last[0], (height + 0.12) / 2, last[1]], g);
  return g;
}

// ---------- 우편함 ----------
export function createMailbox(color = 0xffccd9) {
  const g = new THREE.Group();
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
  for (let i = 0; i < n; i++) {
    const s = mk(rbox(sw, 0.08, 1.0, 0.03), colors[i % 2], [x - width / 2 + sw * (i + 0.5), y, z + 0.45], parent);
    s.rotation.x = 0.38;
    const tip = mk(sphere, colors[i % 2], [x - width / 2 + sw * (i + 0.5), y - 0.22, z + 0.93], parent);
    tip.scale.set(sw / 2, 0.11, 0.11);
  }
}

// ---------- 상점 (기존 집 + 차양 + 간판 + 앞 소품) ----------
export function createShop({ name = '잡화점', wall = 0xfff0d6, roof = 0xffb7a8, door = 0xf3a6a0, stripe = [0xff9fb0, 0xfffaf2], width = 5 } = {}) {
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
  for (const s of [-1, 1]) {
    mk(cyl(0.26, 0.2, 0.4, 12), 0xde8b6a, [s * 1.9, 0.2, zf + 0.9], g);
    mk(sphere, 0x8fcf96, [s * 1.9, 0.52, zf + 0.9], g).scale.set(0.3, 0.26, 0.3);
    mk(sphere, 0xffb3c8, [s * 1.9 + 0.1, 0.7, zf + 0.95], g).scale.setScalar(0.08);
  }
  return g;
}

// ---------- 시장 노점 ----------
export function createStall(roofColors = [0x9fd2f0, 0xfffaf2], goods = [0xff8f8f, 0xffd36e, 0x9be08f]) {
  const g = new THREE.Group();
  g.name = 'stall';
  mk(rbox(1.8, 0.75, 0.9, 0.08), 0xe3c29f, [0, 0.375, 0], g);
  for (const [x, z] of [[-0.8, -0.38], [0.8, -0.38], [-0.8, 0.38], [0.8, 0.38]]) mk(cyl(0.05, 0.05, 1.9, 8), 0xd9b48c, [x, 0.95, z], g);
  const n = 5;
  for (let i = 0; i < n; i++) {
    const s = mk(rbox(2.1 / n, 0.08, 1.3, 0.03), roofColors[i % 2], [-1.05 + (2.1 / n) * (i + 0.5), 1.95, 0], g);
    s.rotation.x = 0.12;
  }
  const rng = createRng(goods.length * 7);
  for (let i = 0; i < 10; i++) {
    mk(sphere, goods[i % goods.length], [-0.65 + (i % 5) * 0.32, 0.86, -0.15 + Math.floor(i / 5) * 0.3 + rng() * 0.04], g).scale.setScalar(0.13);
  }
  return g;
}

// ---------- 가랜드 (삼각 깃발 줄) ----------
export function createBunting(a, b, { sag = 0.6, size = 1, colors = [0xffb3c8, 0xffe08a, 0xa8d8ff, 0xb9e8b0] } = {}) {
  const g = new THREE.Group();
  g.name = 'bunting';
  const [ax, ay, az] = a;
  const [bx, by, bz] = b;
  const len = Math.hypot(bx - ax, bz - az);
  const n = Math.max(4, Math.floor(len / (0.55 * size)));
  const flag = new THREE.ConeGeometry(0.16 * size, 0.32 * size, 3);
  const pts = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    pts.push(new THREE.Vector3(ax + (bx - ax) * t, ay + (by - ay) * t - Math.sin(Math.PI * t) * sag, az + (bz - az) * t));
  }
  const rope = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, 0.015, 4), clay(0xb98b6a));
  g.add(rope);
  const rot = Math.atan2(bx - ax, bz - az);
  for (let i = 1; i < n; i++) {
    const f = mk(flag, colors[i % colors.length], [pts[i].x, pts[i].y - 0.17 * size, pts[i].z], g);
    f.rotation.set(Math.PI, rot, 0);
  }
  return g;
}

// ---------- 게시판 (주민 의뢰판) ----------
export function createNoticeBoard({ iconBadge = false } = {}) {
  const g = new THREE.Group();
  g.name = 'notice-board';
  for (const s of [-1, 1]) mk(cyl(0.07, 0.08, 1.9, 8), 0x9c6c4c, [s * 0.85, 0.95, 0], g);
  mk(rbox(1.9, 1.1, 0.1, 0.06), 0xd9b48c, [0, 1.35, 0], g);
  const roof = mk(new THREE.ConeGeometry(1, 0.4, 4, 1).rotateY(Math.PI / 4), 0xffb7a8, [0, 2.1, 0], g);
  roof.scale.set(1.5, 1, 0.45);
  const papers = [[-0.5, 1.5, 0xfffaf2], [0.05, 1.45, 0xfff1b8], [0.55, 1.55, 0xffe2eb], [-0.2, 1.1, 0xe3f2ff], [0.45, 1.12, 0xfffaf2]];
  for (const [x, y, c] of papers) mk(rbox(0.38, 0.32, 0.03, 0.01), c, [x, y, 0.07], g).rotation.z = (x * 0.3) % 0.2;
  if (iconBadge) {
    // 글자 판 대신 지붕 꼭짓점에 동그란 그림 간판 (압정 쪽지 + 느낌표)
    const b = createRoundIconBadge('notice', '#c8503c', 0.34);
    b.position.set(0, 2.42, 0.2);
    g.add(b);
  } else {
    const title = textBoard('의뢰 게시판', 1.2, 0.26, { size: 70, h: 150 });
    title.position.set(0, 1.83, 0.08);
    g.add(title);
  }
  return g;
}

// ---------- 부두 + 배 ----------
export function createDock(length = 10, width = 2.6) {
  const g = new THREE.Group();
  g.name = 'dock';
  const plank = rbox(width, 0.12, 0.42, 0.03);
  for (let i = 0; i < length / 0.46; i++) {
    mk(plank, i % 2 ? 0xd9b48c : 0xe3c29f, [0, 0.0, i * 0.46], g);
  }
  for (let i = 0; i <= length; i += 2.4) {
    for (const s of [-1, 1]) {
      mk(cyl(0.12, 0.14, 1.4, 10), 0xb98b6a, [s * (width / 2 + 0.05), -0.25, i], g);
      mk(sphere, 0xfffaf2, [s * (width / 2 + 0.05), 0.48, i], g).scale.set(0.13, 0.05, 0.13);
    }
  }
  return g;
}

export function createBoat(hull = 0xffc2d4) {
  const g = new THREE.Group();
  g.name = 'boat';
  const body = mk(sphere, hull, [0, 0.1, 0], g);
  body.scale.set(1.3, 0.55, 2.8);
  mk(rbox(2.2, 0.1, 4.6, 0.05), 0xe3c29f, [0, 0.42, 0], g);
  mk(cyl(0.07, 0.08, 3.2, 8), 0xb98b6a, [0, 2.0, -0.2], g);
  const sail = mk(new THREE.ConeGeometry(1, 1, 3), 0xfffaf2, [0, 2.1, 0.5], g);
  sail.scale.set(0.08, 2.4, 1.2);
  sail.rotation.y = Math.PI / 2;
  mk(sphere, 0xffe08a, [0, 3.65, -0.2], g).scale.setScalar(0.14);
  return g;
}

// ---------- 수달 경비원 초소 (작은 부스) ----------
export function createGuardBooth({ iconBadge = false } = {}) {
  const g = new THREE.Group();
  g.name = 'guard-booth';
  mk(rbox(1.7, 1.9, 1.5, 0.18), 0xbfe3f0, [0, 0.95, 0], g);
  mk(rbox(1.2, 0.6, 0.1, 0.05), 0xfffaf2, [0, 1.25, 0.76], g);
  mk(rbox(1.0, 0.45, 0.12, 0.05), 0xd8f1fa, [0, 1.25, 0.78], g);
  mk(rbox(1.9, 0.12, 0.5, 0.04), 0xe3c29f, [0, 0.95, 0.9], g);
  const roof = mk(new THREE.ConeGeometry(1, 0.9, 4, 1).rotateY(Math.PI / 4), 0x7fb6d9, [0, 2.3, 0], g);
  roof.scale.set(1.35, 1, 1.25);
  if (iconBadge) {
    // 글자 판 대신 i 가 들어간 동그란 간판 (지붕 앞 꼭짓점 아래)
    const b = createRoundIconBadge('info', '#3a7fc7', 0.3);
    mk(rbox(0.08, 0.08, 0.6, 0.03), 0x9a6440, [0, 2.0, 1.05], g); // 간판을 매단 짧은 팔
    for (const dx of [-0.15, 0.15]) mk(cyl(0.012, 0.012, 0.12, 6), 0x5a3a24, [dx, 2.04 - 0.08, 1.32], g);
    b.position.set(0, 1.74, 1.32); // 지붕 처마보다 앞에 달아 가려지지 않게
    g.add(b);
  } else {
    const sign = textBoard('입도 안내소', 1.3, 0.3, { size: 72, h: 150, bg: '#fffaf2', fg: '#3f6b8c' });
    sign.position.set(0, 1.72, 0.77);
    g.add(sign);
  }
  // 수달 자리 표시 (실제 NPC는 게임에서 배치)
  const ring = mk(cyl(0.45, 0.45, 0.03, 20), 0xffe08a, [1.4, 0.02, 0.9], g);
  ring.castShadow = false;
  return g;
}

// ---------- 등대 ----------
export function createLighthouse() {
  const g = new THREE.Group();
  g.name = 'lighthouse';
  const H = 7;
  const seg = 5;
  for (let i = 0; i < seg; i++) {
    const r0 = 1.25 - (i / seg) * 0.45;
    const r1 = 1.25 - ((i + 1) / seg) * 0.45;
    mk(cyl(r1, r0, H / seg, 20), i % 2 ? 0xff9fb0 : 0xfffaf2, [0, (i + 0.5) * (H / seg), 0], g);
  }
  mk(cyl(1.0, 1.0, 0.15, 20), 0xfffaf2, [0, H + 0.07, 0], g);
  mk(cyl(0.55, 0.55, 0.8, 14), 0xfff1b8, [0, H + 0.55, 0], g);
  mk(new THREE.ConeGeometry(0.8, 0.8, 14), 0xff9fb0, [0, H + 1.35, 0], g);
  mk(cyl(1.6, 1.8, 0.5, 20), 0xd8d2c8, [0, 0.25, 0], g);
  return g;
}

// ---------- 나무 상자 / 통 ----------
export function createCrates(seed = 1) {
  const g = new THREE.Group();
  const rng = createRng(seed);
  mk(rbox(0.6, 0.6, 0.6, 0.06), 0xd9b48c, [0, 0.3, 0], g).rotation.y = rng();
  mk(rbox(0.5, 0.5, 0.5, 0.06), 0xe3c29f, [0.05, 0.85, 0.02], g).rotation.y = rng();
  mk(cyl(0.28, 0.28, 0.7, 14), 0xc79a74, [0.75, 0.35, 0.1], g);
  mk(cyl(0.3, 0.3, 0.06, 14), 0x9c6c4c, [0.75, 0.55, 0.1], g);
  return g;
}

// ---------- 개울 (여러 점을 따라가는 물길) + 아치 다리 ----------
export function createStream(points, width = 2.2) {
  const g = new THREE.Group();
  g.name = 'stream';
  const curve = new THREE.CatmullRomCurve3(points.map(([x, z]) => new THREE.Vector3(x, 0, z)));
  const N = 60;
  for (let i = 0; i < N; i++) {
    const p = curve.getPoint(i / N);
    const q = curve.getPoint((i + 1) / N);
    const len = p.distanceTo(q) + 0.15;
    const rot = Math.atan2(q.x - p.x, q.z - p.z);
    const bank = mk(rbox(width + 0.7, 0.06, len, 0.02), 0xe9d9bd, [(p.x + q.x) / 2, 0.02, (p.z + q.z) / 2], g);
    bank.rotation.y = rot;
    bank.castShadow = false;
    const w = mk(rbox(width, 0.06, len, 0.02), 0xa8dcef, [(p.x + q.x) / 2, 0.05, (p.z + q.z) / 2], g);
    w.rotation.y = rot;
    w.castShadow = false;
  }
  // 강가 조약돌
  const rng = createRng(5);
  for (let i = 0; i < 26; i++) {
    const t = rng();
    const p = curve.getPoint(t);
    const tan = curve.getTangent(t);
    const side = rng() > 0.5 ? 1 : -1;
    const off = (width / 2 + 0.45) * side;
    const s = mk(sphere, 0xd8d2c8, [p.x - tan.z * off, 0.08, p.z + tan.x * off], g);
    s.scale.set(0.18 + rng() * 0.12, 0.1, 0.16 + rng() * 0.1);
  }
  return g;
}

export function createBridge(span = 3.6, width = 2.2) {
  const g = new THREE.Group();
  g.name = 'bridge';
  const n = 9;
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1);
    const z = (t - 0.5) * span;
    const y = Math.sin(Math.PI * t) * 0.45 + 0.12;
    const p = mk(rbox(width, 0.14, span / n + 0.04, 0.04), i % 2 ? 0xe3c29f : 0xd9b48c, [0, y, z], g);
    p.rotation.x = Math.cos(Math.PI * t) * -0.35;
  }
  for (const s of [-1, 1]) {
    const pts = [];
    for (let i = 0; i <= 8; i++) {
      const t = i / 8;
      pts.push(new THREE.Vector3(s * width / 2, Math.sin(Math.PI * t) * 0.45 + 0.75, (t - 0.5) * span));
    }
    g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 16, 0.07, 6), clay(0xfffaf2)));
    for (const t of [0, 0.5, 1]) mk(cyl(0.07, 0.07, 0.7, 8), 0xfffaf2, [s * width / 2, Math.sin(Math.PI * t) * 0.45 + 0.4, (t - 0.5) * span], g);
  }
  return g;
}

// ---------- 휘어진 흙길 (점을 따라 둥근 원판을 이어 붙임) ----------
export function createCurvedPath(points, width = 2.2, color = 0xf0dfc4) {
  const curve = new THREE.CatmullRomCurve3(points.map(([x, z]) => new THREE.Vector3(x, 0, z)));
  const len = curve.getLength();
  const n = Math.ceil(len / (width * 0.28));
  const geo = new THREE.CylinderGeometry(width / 2, width / 2, 0.03, 20);
  const mesh = new THREE.InstancedMesh(geo, clay(color), n + 1);
  const d = new THREE.Object3D();
  for (let i = 0; i <= n; i++) {
    const p = curve.getPoint(i / n);
    d.position.set(p.x, 0.015, p.z);
    d.updateMatrix();
    mesh.setMatrixAt(i, d.matrix);
  }
  mesh.receiveShadow = true;
  mesh.name = 'curved-path';
  return mesh;
}

// ---------- 징검돌 ----------
export function createSteppingStones(a, b, count = 5) {
  const g = new THREE.Group();
  const rng = createRng(count + 3);
  for (let i = 0; i < count; i++) {
    const t = (i + 0.5) / count;
    const s = mk(cyl(0.38, 0.42, 0.08, 12), 0xe6ddd0, [a[0] + (b[0] - a[0]) * t + (rng() - 0.5) * 0.3, 0.04, a[1] + (b[1] - a[1]) * t], g);
    s.scale.set(1, 1, 0.8 + rng() * 0.3);
    s.castShadow = false;
  }
  return g;
}

// ---------- 텃밭 ----------
export function createVeggiePatch(w = 2.2, d = 1.6) {
  const g = new THREE.Group();
  mk(rbox(w, 0.18, d, 0.06), 0xc79a74, [0, 0.09, 0], g).castShadow = false;
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 4; c++) {
      const x = -w / 2 + 0.35 + c * ((w - 0.7) / 3);
      const z = -d / 2 + 0.3 + r * ((d - 0.6) / 2);
      mk(sphere, r === 1 ? 0xffa86b : 0x8fcf96, [x, 0.3, z], g).scale.set(0.16, 0.14, 0.16);
    }
  }
  return g;
}

// ---------- 돌 테두리가 있는 넓은 광장 바닥 (타일 무늬) ----------
export function createTiledPlaza(radius = 7) {
  const g = new THREE.Group();
  g.name = 'tiled-plaza';
  const base = mk(cyl(radius, radius, 0.06, 48), 0xf3e4cc, [0, 0.03, 0], g);
  base.castShadow = false;
  base.receiveShadow = true;
  // 바깥 테두리 돌
  const n = Math.floor(radius * 5.2);
  const stone = rbox(0.5, 0.1, 0.36, 0.05);
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const s = mk(stone, i % 2 ? 0xe9d4b6 : 0xdcc6a6, [Math.cos(a) * (radius - 0.2), 0.07, Math.sin(a) * (radius - 0.2)], g);
    s.rotation.y = -a + Math.PI / 2;
    s.castShadow = false;
  }
  // 바닥 별 무늬 (방사형 줄)
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const r = mk(rbox(0.22, 0.02, radius - 2.4, 0.01), 0xe9d4b6, [Math.cos(a) * (radius / 2 + 0.6), 0.065, Math.sin(a) * (radius / 2 + 0.6)], g);
    r.rotation.y = -a + Math.PI / 2 + Math.PI / 2;
    r.castShadow = false;
  }
  const ring = mk(cyl(2.6, 2.6, 0.02, 40), 0xe9d4b6, [0, 0.062, 0], g);
  ring.castShadow = false;
  return g;
}

// ---------- 화분 상자 (길가 장식) ----------
export function createPlanter(color = 0xe3c29f, flower = 0xffb3c8) {
  const g = new THREE.Group();
  mk(rbox(1.2, 0.45, 0.5, 0.08), color, [0, 0.22, 0], g);
  for (let i = 0; i < 4; i++) {
    mk(sphere, 0x8fcf96, [-0.42 + i * 0.28, 0.5, 0], g).scale.set(0.17, 0.14, 0.17);
    mk(sphere, i % 2 ? flower : 0xfffaf2, [-0.42 + i * 0.28, 0.62, 0.05], g).scale.setScalar(0.07);
  }
  return g;
}

// ---------- 가랜드용 높은 깃발 기둥 (높이 약 4.4) ----------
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

// ---------- 키 큰 둥근 가로등 (높이 약 4.5, 가랜드 고리 포함) ----------
// 동글동글 집과 어울리게: 둥근 받침, 동그란 마디가 있는 기둥, 버섯 모자 등갓, 동그란 전구.
// 가랜드는 높이 3.6 의 도넛 고리(buntingRing)에 건다. 밤 연출용 이름 'lamp-bulb', 'lamp-light' 유지.
export const TALL_LAMP_HOOK_Y = 3.6;
export function createTallLamp({ pole = 0x6b4a3a, cap = 0xff7f9f, accent = 0xffc531 } = {}) {
  const g = new THREE.Group();
  g.name = 'lamp';
  // 받침: 둥근 2단
  mk(cyl(0.34, 0.4, 0.22, 20), 0xe6d8c3, [0, 0.11, 0], g);
  mk(sphere, 0xe6d8c3, [0, 0.26, 0], g).scale.set(0.3, 0.14, 0.3);
  // 기둥 + 동그란 마디 3개
  mk(cyl(0.075, 0.09, 3.85, 12), pole, [0, 2.15, 0], g);
  for (const y of [0.55, 1.8, 3.0]) mk(sphere, pole, [0, y, 0], g).scale.set(0.15, 0.1, 0.15);
  // 가랜드 고리: 기둥을 감싼 도넛 + 양옆 작은 동그라미
  const ring = mk(new THREE.TorusGeometry(0.17, 0.05, 8, 20), accent, [0, TALL_LAMP_HOOK_Y, 0], g);
  ring.rotation.x = Math.PI / 2;
  ring.name = 'bunting-ring';
  // 위쪽 꼬부랑 장식 팔 2개
  for (const s of [-1, 1]) {
    const arm = mk(new THREE.TorusGeometry(0.22, 0.04, 8, 16, Math.PI * 1.2), pole, [s * 0.22, 3.95, 0], g);
    arm.rotation.z = s > 0 ? -0.3 : Math.PI + 0.3;
    mk(sphere, accent, [s * 0.44, 3.86, 0], g).scale.setScalar(0.06);
  }
  // 전구 (주간/야간 발광 제어용 독립 재질)
  const bulbMat = new THREE.MeshStandardMaterial({ color: 0xfff1b8, emissive: 0xffdf88, emissiveIntensity: 0.1, roughness: 1 });
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.3, 18, 14), bulbMat);
  bulb.name = 'lamp-bulb';
  bulb.position.set(0, 4.28, 0);
  g.add(bulb);
  const light = new THREE.PointLight(0xffdf88, 0, 11.0, 1.3);
  light.name = 'lamp-light';
  light.position.set(0, 4.2, 0);
  g.add(light);
  // 버섯 모자 등갓 + 꼭지
  const hat = mk(new THREE.SphereGeometry(0.46, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), cap, [0, 4.42, 0], g);
  hat.scale.set(1, 0.62, 1);
  mk(new THREE.TorusGeometry(0.42, 0.06, 8, 24), cap, [0, 4.43, 0], g).rotation.x = Math.PI / 2;
  mk(sphere, accent, [0, 4.78, 0], g).scale.setScalar(0.08);
  // 모자 위 흰 점 (버섯 느낌)
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + 0.4;
    mk(sphere, 0xfff6e6, [Math.cos(a) * 0.3, 4.6, Math.sin(a) * 0.3], g).scale.set(0.07, 0.035, 0.07);
  }
  g.traverse((o) => {
    if (o.isMesh && o.name === 'lamp-bulb') o.castShadow = false;
  });
  return g;
}

// ---------- 높고 둥근 입구 게이트 (부두 → 마을) ----------
// 통통한 둥근 기둥 2개 + 반원 아치(도넛 반쪽) + 꽃 장식 + 가운데 둥근 배 그림 엠블럼(글자 없음).
// 기둥 높이 3.0, 아치 꼭대기 약 5.9. 가운데 빈 공간 높이 약 5.4 라 캐릭터·카메라를 가리지 않는다.
function boatEmblemTexture(bg = '#3a7fc7') {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const x = c.getContext('2d');
  x.fillStyle = bg;
  x.beginPath(); x.arc(128, 128, 128, 0, Math.PI * 2); x.fill();
  x.strokeStyle = 'rgba(255,246,230,0.6)'; x.lineWidth = 8;
  x.beginPath(); x.arc(128, 128, 112, 0, Math.PI * 2); x.stroke();
  // 돛단배 + 물결 (지름의 절반 정도 크기)
  x.fillStyle = '#fff6e6';
  x.beginPath(); x.moveTo(128, 66); x.lineTo(128, 140); x.lineTo(176, 140); x.closePath(); x.fill();
  x.beginPath(); x.moveTo(122, 82); x.lineTo(122, 140); x.lineTo(88, 140); x.closePath(); x.fill();
  x.fillStyle = '#ff7f9f';
  x.beginPath(); x.moveTo(78, 148); x.lineTo(178, 148); x.quadraticCurveTo(170, 176, 128, 176); x.quadraticCurveTo(86, 176, 78, 148); x.fill();
  x.strokeStyle = '#fff6e6'; x.lineWidth = 7; x.lineCap = 'round';
  x.beginPath();
  for (let i = 0; i < 4; i++) { const sx = 82 + i * 24; x.moveTo(sx, 192); x.quadraticCurveTo(sx + 6, 184, sx + 12, 192); x.quadraticCurveTo(sx + 18, 200, sx + 24, 192); }
  x.stroke();
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// 꽃 장식: 앞(+z)을 보는 5장 꽃잎 + 노란 가운데 + 잎 2장 (버섯 모자 대신 꼭대기에)
function flowerTopper(parent, [x, y, z], size = 1, petal = 0xff7f9f) {
  const f = new THREE.Group();
  f.position.set(x, y, z);
  f.scale.setScalar(size);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 + Math.PI / 2;
    mk(sphere, petal, [Math.cos(a) * 0.28, Math.sin(a) * 0.28, 0], f).scale.set(0.2, 0.2, 0.1);
  }
  mk(sphere, 0xffc531, [0, 0, 0.06], f).scale.set(0.15, 0.15, 0.1);
  for (const s of [-1, 1]) {
    const leaf = mk(sphere, 0x5fb35a, [s * 0.36, -0.42, -0.02], f);
    leaf.scale.set(0.2, 0.09, 0.08);
    leaf.rotation.z = s * 0.5;
  }
  parent.add(f);
  return f;
}

export function createRoundGate({ halfWidth = 2.7, pillar = 0xfff1dc, arch = 0x3a7fc7, cap = 0xff7f9f, accent = 0xffc531, top = 'arch', topper = 'mushroom' } = {}) {
  const g = new THREE.Group();
  g.name = 'gate';
  const PH = top === 'arch' ? 3.0 : 3.6; // 기둥 높이 (아치 없는 안은 기둥을 조금 더 높게)
  for (const s of [-1, 1]) {
    const x = s * halfWidth;
    mk(cyl(0.62, 0.7, 0.3, 20), 0xd9c2a3, [x, 0.15, 0], g); // 받침
    // 통통한 마디 기둥 (둥근 덩어리 3개)
    const knots = PH > 3.2 ? [[0.75, 0.5], [1.65, 0.46], [2.55, 0.5], [3.3, 0.44]] : [[0.75, 0.5], [1.6, 0.46], [2.45, 0.5]];
    for (const [y, r] of knots) mk(sphere, pillar, [x, y, 0], g).scale.set(r, 0.52, r);
    mk(cyl(0.38, 0.38, PH - 0.3, 16), pillar, [x, PH / 2 + 0.15, 0], g);
    // 버섯 모자 + 꼭지
    if (topper === 'flower') {
      mk(sphere, pillar, [x, PH + 0.2, 0], g).scale.set(0.44, 0.4, 0.44); // 둥근 마무리 구슬
      flowerTopper(g, [x, PH + 0.95, 0], 1.0, cap);
      continue;
    }
    const hat = mk(new THREE.SphereGeometry(0.62, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), cap, [x, PH + 0.05, 0], g);
    hat.scale.set(1, 0.7, 1);
    mk(sphere, accent, [x, PH + 0.55, 0], g).scale.setScalar(0.11);
    if (top === 'knots') for (let i = 0; i < 4; i++) { const a = (i / 4) * Math.PI * 2 + 0.6; mk(sphere, 0xfff6e6, [x + Math.cos(a) * 0.4, PH + 0.38, Math.sin(a) * 0.4], g).scale.set(0.08, 0.04, 0.08); }
  }
  const flowers = [0xff5d7a, 0xffc531, 0xfff6e6, 0xff8a3d];
  const tex = boatEmblemTexture();
  const emblem = (r) => {
    const em = new THREE.Group();
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.14, 32), clay(0x9a6440));
    rim.rotation.x = Math.PI / 2;
    rim.castShadow = true;
    em.add(rim);
    for (const s of [-1, 1]) {
      const f = new THREE.Mesh(new THREE.CircleGeometry(r * 0.9, 32), new THREE.MeshBasicMaterial({ map: tex }));
      f.position.z = s * 0.075;
      f.rotation.y = s > 0 ? 0 : Math.PI;
      em.add(f);
    }
    return em;
  };
  let em;
  if (top === 'arch') {
    // 반원 아치 (도넛 반쪽) + 꽃 + 꼭대기 엠블럼
    const ring = mk(new THREE.TorusGeometry(halfWidth, 0.28, 14, 40, Math.PI), arch, [0, PH, 0], g);
    ring.name = 'gate-arch';
    for (let i = 1; i < 12; i++) {
      const a = (i / 12) * Math.PI;
      const fx = Math.cos(a) * halfWidth;
      const fy = PH + Math.sin(a) * halfWidth;
      mk(sphere, 0x4f9a4a, [fx, fy + 0.02, 0.22], g).scale.set(0.16, 0.13, 0.12);
      mk(sphere, flowers[i % 4], [fx * 1.02, fy + 0.08, 0.3], g).scale.setScalar(0.1);
    }
    em = emblem(0.62);
    em.position.set(0, PH + halfWidth + 0.15, 0);
  } else if (top === 'garland') {
    // 안 1: 버섯 모자 사이를 늘어진 꽃줄(초록 덩굴 + 꽃) + 가운데 매달린 둥근 엠블럼
    const y = PH + 0.15;
    const sag = 0.55;
    const n = 22;
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      const x = -halfWidth + t * halfWidth * 2;
      const yy = y - Math.sin(Math.PI * t) * sag;
      mk(sphere, i % 2 ? 0x4f9a4a : 0x5fb35a, [x, yy, 0], g).scale.set(0.2, 0.17, 0.17);
      if (i % 2 === 0 && i > 0 && i < n) mk(sphere, flowers[(i / 2) % 4], [x, yy + 0.06, 0.17], g).scale.setScalar(0.1);
    }
    for (const dx of [-0.2, 0.2]) mk(cyl(0.015, 0.015, 0.24, 6), 0x5a3a24, [dx, y - sag - 0.18, 0], g);
    em = emblem(0.4);
    em.position.set(0, y - sag - 0.68, 0);
  } else if (top === 'knots') {
    // 안 3: 기둥과 같은 디자인 — 위 가로대도 통통한 마디 구슬이 이어진 모양, 가운데에 버섯 모자
    const y = PH + 0.05;
    mk(cyl(0.36, 0.36, halfWidth * 2, 16), pillar, [0, y, 0], g).rotation.z = Math.PI / 2;
    const n = 7;
    for (let i = 0; i < n; i++) {
      const x = -halfWidth + ((i + 0.5) * halfWidth * 2) / n;
      mk(sphere, pillar, [x, y, 0], g).scale.set(0.5, 0.46, 0.46);
    }
    if (topper === 'flower') {
      flowerTopper(g, [0, y + 0.95, 0], 1.35, cap);
    } else {
    // 가운데 버섯 모자 + 꼭지 (기둥 모자보다 조금 크게)
    const hat = mk(new THREE.SphereGeometry(0.78, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), cap, [0, y + 0.3, 0], g);
    hat.scale.set(1, 0.7, 1);
    mk(sphere, accent, [0, y + 0.88, 0], g).scale.setScalar(0.13);
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2 + 0.3;
      mk(sphere, 0xfff6e6, [Math.cos(a) * 0.5, y + 0.6, Math.sin(a) * 0.5], g).scale.set(0.09, 0.045, 0.09);
    }
    }
    // 가로대 앞면에 작은 배 엠블럼 (매달지 않고 붙임)
    em = emblem(0.36);
    em.position.set(0, y - 0.05, 0.5);
  } else {
    // 안 2: 버섯 모자 위를 잇는 통통한 알약 모양 가로 빔 + 위에 꽃 + 빔 아래 매달린 엠블럼
    const y = PH + 0.42;
    const beam = mk(new THREE.CapsuleGeometry(0.26, halfWidth * 2, 8, 16), arch, [0, y, 0], g);
    beam.rotation.z = Math.PI / 2;
    for (let i = 0; i < 9; i++) {
      const x = -halfWidth * 0.8 + (i * halfWidth * 1.6) / 8;
      mk(sphere, 0x4f9a4a, [x, y + 0.24, 0], g).scale.set(0.17, 0.12, 0.15);
      mk(sphere, flowers[i % 4], [x, y + 0.33, 0.06], g).scale.setScalar(0.1);
    }
    for (const dx of [-0.2, 0.2]) mk(cyl(0.015, 0.015, 0.24, 6), 0x5a3a24, [dx, y - 0.36, 0], g);
    em = emblem(0.4);
    em.position.set(0, y - 0.86, 0);
  }
  g.add(em);
  return g;
}
