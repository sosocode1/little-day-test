// LITTLE DAY 동글동글 집 3안 (게임 미연결 디자인 파일)
// 기존 createHouse 와 같은 사용법: 정면 = 로컬 +z, 바닥 = y 0, 폭 width / 깊이 depth.
// 특징: 모서리가 크게 둥근 몸통, 빵처럼 부푼 삼각 지붕(둥근 모서리 + 두툼한 테두리),
//       둥근 창(도넛 틀), 위가 둥근 문, 알약 모양 굴뚝, 동글한 꽃상자
// 밤 창문 불빛 연출용으로 유리 메쉬 이름은 'window-glass' 를 유지한다.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { clay } from '../../src/world/materials.js';

const rbox = (w, h, d, r = 0.06) => new RoundedBoxGeometry(w, h, d, 4, Math.min(r, w / 2 - 0.001, h / 2 - 0.001, d / 2 - 0.001));
const sphere = new THREE.SphereGeometry(1, 16, 12);

function mk(geo, color, [x, y, z], parent) {
  const m = new THREE.Mesh(geo, typeof color === 'number' ? clay(color) : color);
  m.position.set(x, y, z);
  m.castShadow = true;
  parent.add(m);
  return m;
}

function darker(hex, k = 0.85) {
  return new THREE.Color(hex).multiplyScalar(k).getHex();
}

function glass(geo, color) {
  const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color, roughness: 0.6, metalness: 0 }));
  m.name = 'window-glass';
  m.castShadow = false;
  return m;
}

// 모서리가 둥근 삼각형 (지붕 옆모양)
function roundedTriangle(w, h, r) {
  const s = new THREE.Shape();
  const L = [-w / 2, 0];
  const R = [w / 2, 0];
  const T = [0, h];
  const towards = (a, b, d) => {
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    return [a[0] + ((b[0] - a[0]) / len) * d, a[1] + ((b[1] - a[1]) / len) * d];
  };
  const p1 = towards(L, R, r);
  const p2 = towards(R, L, r);
  const p3 = towards(R, T, r);
  const p4 = towards(T, R, r * 1.2);
  const p5 = towards(T, L, r * 1.2);
  const p6 = towards(L, T, r);
  s.moveTo(...p1);
  s.lineTo(...p2);
  s.quadraticCurveTo(...R, ...p3);
  s.lineTo(...p4);
  s.quadraticCurveTo(...T, ...p5);
  s.lineTo(...p6);
  s.quadraticCurveTo(...L, ...p1);
  return s;
}

// 위가 둥근 모양 (문)
function archShape(w, h) {
  const s = new THREE.Shape();
  const r = w / 2;
  s.moveTo(-r, 0);
  s.lineTo(r, 0);
  s.lineTo(r, h - r);
  s.absarc(0, h - r, r, 0, Math.PI, false);
  s.lineTo(-r, 0);
  return s;
}

const extrude = (shape, depth, bevel = 0.06) =>
  new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 4, curveSegments: 18 });

// 둥근 창: 도넛 틀 + 유리 + 십자 창살 (+ 꽃상자)
function roundWindow(g, { x, y, z, r = 0.42, trim, glassColor, box, flowers = true, rotY = 0 }) {
  const w = new THREE.Group();
  w.position.set(x, y, z);
  w.rotation.y = rotY;
  mk(new THREE.TorusGeometry(r, 0.09, 10, 28), trim, [0, 0, 0.04], w);
  const gl = glass(new THREE.CircleGeometry(r, 28), glassColor);
  gl.position.z = 0.03;
  w.add(gl);
  mk(rbox(0.06, r * 2, 0.05, 0.02), trim, [0, 0, 0.06], w);
  mk(rbox(r * 2, 0.06, 0.05, 0.02), trim, [0, 0, 0.06], w);
  if (flowers) {
    mk(rbox(r * 2.2, 0.24, 0.34, 0.11), box, [0, -r - 0.18, 0.16], w);
    const cols = [0xff5d7a, 0xffc531, 0xffffff, 0xff8a3d];
    for (let i = 0; i < 4; i++) {
      const fx = -r * 0.75 + (i * r * 1.5) / 3;
      mk(sphere, 0x4f9a4a, [fx, -r - 0.02, 0.18], w).scale.set(0.13, 0.1, 0.13);
      mk(sphere, cols[i], [fx, -r + 0.06, 0.26], w).scale.setScalar(0.07);
    }
  }
  g.add(w);
}

function nameplateTexture(text) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 128;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#fff6e6';
  ctx.fillRect(0, 0, 512, 128);
  ctx.fillStyle = '#6b3f2c';
  ctx.font = 'bold 50px "Pretendard","WenQuanYi Zen Hei","Segoe UI",sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 256, 66);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function createRoundHouse({
  width = 5,
  depth = 4.4,
  style = 'cottage', // 'cottage' 1층 | 'tall' 2층
  wall = 0xfff1dc,
  roof = 0xff6f8e,
  door = 0x4aa3c9,
  trim = 0xfff6e6,
  base = 0xd9c2a3,
  wood = 0x9a6440,
  glassColor = 0x9fd3ea,
  isPlayerHouse = false,
  shop = false, // true 면 문 위 차양 대신 가게용 둥근 차양 자리
  attic = true, // false 면 지붕 앞 다락 창을 뺀다 (박공 간판 자리)
} = {}) {
  const g = new THREE.Group();
  g.name = isPlayerHouse ? 'player-cottage' : 'house';
  const H = style === 'tall' ? 4.0 : 2.6;
  const zf = depth / 2;
  const y0 = 0.32; // 기단 높이

  // 둥근 기단 + 아주 둥근 몸통
  mk(rbox(width + 0.5, y0 + 0.1, depth + 0.5, 0.2), base, [0, (y0 + 0.1) / 2 - 0.05, 0], g);
  mk(rbox(width, H, depth, 0.55), wall, [0, y0 + H / 2, 0], g);
  const top = y0 + H;

  // 빵처럼 부푼 지붕: 둥근 삼각형을 앞뒤로 길게 + 앞뒤에 두툼한 테두리
  const roofW = width + 0.9;
  const roofH = style === 'tall' ? 2.0 : 2.2;
  const roofD = depth + 0.5;
  const roofGeo = extrude(roundedTriangle(roofW, roofH, 0.55), roofD, 0.22);
  const roofMesh = mk(roofGeo, roof, [0, top - 0.35, -roofD / 2], g);
  // 지붕 앞면 동그란 다락 창
  if (attic) roundWindow(g, { x: 0, y: top - 0.35 + roofH * 0.38, z: roofD / 2 + 0.2, r: 0.34, trim, glassColor, box: wood, flowers: false });
  // 지붕 꼭대기 동글 장식
  mk(sphere, darker(roof, 0.9), [0, top - 0.35 + roofH + 0.08, 0], g).scale.set(0.24, 0.24, 0.24);
  void roofMesh;

  // 알약 모양 굴뚝
  const chim = new THREE.CapsuleGeometry(0.3, 1.1, 6, 14);
  mk(chim, base, [width * 0.24, top + roofH * 0.55, -depth * 0.12], g);
  mk(new THREE.TorusGeometry(0.3, 0.08, 8, 18), darker(base, 0.85), [width * 0.24, top + roofH * 0.55 + 0.8, -depth * 0.12], g).rotation.x = Math.PI / 2;

  // 위가 둥근 문 + 테두리 + 동그란 손잡이
  const doorW = 1.05;
  const doorH = 1.75;
  const frame = mk(extrude(archShape(doorW + 0.3, doorH + 0.15), 0.06, 0.05), trim, [0, y0, zf - 0.05], g);
  void frame;
  mk(extrude(archShape(doorW, doorH), 0.08, 0.04), door, [0, y0, zf + 0.0], g);
  mk(sphere, 0xffc531, [0.3, y0 + 0.85, zf + 0.16], g).scale.setScalar(0.08);
  // 문 앞 둥근 디딤돌
  mk(new THREE.CylinderGeometry(0.85, 0.9, 0.14, 24), base, [0, 0.07, zf + 0.75], g).scale.set(1, 1, 0.6);

  if (!shop) {
    // 문 위 조개 모양 작은 차양 (반쪽 원통)
    // 문 위 둥근 차양: 1/4 원통(위-앞쪽)을 옆으로 눕힘
    const can = mk(new THREE.CylinderGeometry(0.62, 0.62, 1.6, 20, 1, false, 0, Math.PI / 2), roof, [0, y0 + doorH + 0.02, zf + 0.02], g);
    can.rotation.set(0, 0, Math.PI / 2);
    // 문등 (둥근)
    mk(sphere, 0xfff1b8, [0.95, y0 + 1.6, zf + 0.18], g).scale.setScalar(0.13);
    mk(rbox(0.06, 0.2, 0.06, 0.02), wood, [0.95, y0 + 1.78, zf + 0.1], g);
  }

  // 창문: 정면 양쪽, 2층이면 위층 2개, 옆면 1개씩
  const wy = y0 + 1.35;
  for (const s of [-1, 1]) {
    roundWindow(g, { x: s * (width / 2 - 1.05), y: wy, z: zf + 0.0, trim, glassColor, box: wood });
    if (style === 'tall') roundWindow(g, { x: s * (width / 2 - 1.05), y: y0 + H - 0.85, z: zf, r: 0.34, trim, glassColor, box: wood, flowers: !shop && s < 0 });
    roundWindow(g, { x: s * (width / 2 + 0.0), y: wy, z: 0, trim, glassColor, box: wood, rotY: (s * Math.PI) / 2, flowers: false });
  }

  // 플레이어 집: "MY LITTLE HOME" 문패를 둥근 나무 판으로 (문 위)
  if (isPlayerHouse) {
    const plate = new THREE.Group();
    mk(rbox(1.5, 0.42, 0.08, 0.2), wood, [0, 0, 0], plate);
    const tp = new THREE.Mesh(new THREE.PlaneGeometry(1.32, 0.3), new THREE.MeshBasicMaterial({ map: nameplateTexture('MY LITTLE HOME') }));
    tp.position.z = 0.05;
    plate.add(tp);
    plate.position.set(0, y0 + doorH + 0.3, zf + 0.66); // 문 위 둥근 차양 앞면
    g.add(plate);
  }
  return g;
}

// ---------- 가게 간판 그림 (캔버스에 직접 그림) ----------
function drawIcon(ctx, kind, cx, cy, s) {
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  if (kind === 'cup') {
    ctx.fillStyle = '#fff6e6';
    ctx.beginPath();
    ctx.moveTo(cx - 0.42 * s, cy - 0.12 * s);
    ctx.lineTo(cx + 0.34 * s, cy - 0.12 * s);
    ctx.quadraticCurveTo(cx + 0.3 * s, cy + 0.42 * s, cx - 0.04 * s, cy + 0.42 * s);
    ctx.quadraticCurveTo(cx - 0.38 * s, cy + 0.42 * s, cx - 0.42 * s, cy - 0.12 * s);
    ctx.fill();
    ctx.strokeStyle = '#fff6e6';
    ctx.lineWidth = 0.09 * s;
    ctx.beginPath();
    ctx.arc(cx + 0.38 * s, cy + 0.08 * s, 0.14 * s, -Math.PI / 2, Math.PI / 2);
    ctx.stroke();
    ctx.lineWidth = 0.07 * s;
    for (const dx of [-0.18, 0.06]) {
      ctx.beginPath();
      ctx.moveTo(cx + dx * s, cy - 0.24 * s);
      ctx.bezierCurveTo(cx + (dx - 0.1) * s, cy - 0.36 * s, cx + (dx + 0.1) * s, cy - 0.44 * s, cx + dx * s, cy - 0.56 * s);
      ctx.stroke();
    }
    ctx.fillStyle = '#fff6e6';
    ctx.fillRect(cx - 0.5 * s, cy + 0.46 * s, 0.9 * s, 0.07 * s);
  } else if (kind === 'basket') {
    ctx.strokeStyle = '#fff6e6';
    ctx.lineWidth = 0.08 * s;
    ctx.beginPath();
    ctx.arc(cx, cy - 0.02 * s, 0.34 * s, Math.PI, 0);
    ctx.stroke();
    ctx.fillStyle = '#fff6e6';
    ctx.beginPath();
    ctx.moveTo(cx - 0.5 * s, cy - 0.02 * s);
    ctx.lineTo(cx + 0.5 * s, cy - 0.02 * s);
    ctx.lineTo(cx + 0.36 * s, cy + 0.46 * s);
    ctx.lineTo(cx - 0.36 * s, cy + 0.46 * s);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ff5d7a';
    ctx.beginPath();
    ctx.arc(cx - 0.16 * s, cy - 0.08 * s, 0.13 * s, 0, Math.PI * 2);
    ctx.arc(cx + 0.14 * s, cy - 0.1 * s, 0.12 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#c98d5a';
    ctx.lineWidth = 0.04 * s;
    for (const t of [0.14, 0.3]) {
      ctx.beginPath();
      ctx.moveTo(cx - 0.45 * s, cy + t * s);
      ctx.lineTo(cx + 0.45 * s, cy + t * s);
      ctx.stroke();
    }
  } else if (kind === 'flower') {
    ctx.strokeStyle = '#7fd36a';
    ctx.lineWidth = 0.08 * s;
    ctx.beginPath();
    ctx.moveTo(cx, cy + 0.05 * s);
    ctx.lineTo(cx, cy + 0.55 * s);
    ctx.stroke();
    ctx.fillStyle = '#7fd36a';
    ctx.beginPath();
    ctx.ellipse(cx + 0.14 * s, cy + 0.36 * s, 0.14 * s, 0.07 * s, -0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff6e6';
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2 - Math.PI / 2;
      ctx.beginPath();
      ctx.arc(cx + Math.cos(a) * 0.2 * s, cy - 0.12 * s + Math.sin(a) * 0.2 * s, 0.15 * s, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#ffc531';
    ctx.beginPath();
    ctx.arc(cx, cy - 0.12 * s, 0.12 * s, 0, Math.PI * 2);
    ctx.fill();
  } else if (kind === 'info') {
    // 동그라미 안 i
    ctx.fillStyle = '#fff6e6';
    ctx.beginPath();
    ctx.arc(cx, cy - 0.34 * s, 0.1 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.roundRect(cx - 0.085 * s, cy - 0.16 * s, 0.17 * s, 0.56 * s, 0.07 * s);
    ctx.fill();
  } else if (kind === 'notice') {
    // 압정 꽂힌 쪽지 + 느낌표 (의뢰)
    ctx.fillStyle = '#fff6e6';
    ctx.save();
    ctx.translate(cx, cy + 0.04 * s);
    ctx.rotate(-0.08);
    ctx.beginPath();
    ctx.roundRect(-0.36 * s, -0.4 * s, 0.72 * s, 0.84 * s, 0.06 * s);
    ctx.fill();
    ctx.fillStyle = '#e8604c';
    ctx.beginPath();
    ctx.roundRect(-0.055 * s, -0.2 * s, 0.11 * s, 0.38 * s, 0.05 * s);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(0, 0.29 * s, 0.065 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    ctx.fillStyle = '#ffc531';
    ctx.beginPath();
    ctx.arc(cx, cy - 0.38 * s, 0.1 * s, 0, Math.PI * 2);
    ctx.fill();
  } else if (kind === 'letter') {
    ctx.fillStyle = '#fff6e6';
    const w = 0.9 * s;
    const h = 0.6 * s;
    ctx.beginPath();
    ctx.roundRect(cx - w / 2, cy - h / 2, w, h, 0.07 * s);
    ctx.fill();
    ctx.strokeStyle = '#3a7fc7';
    ctx.lineWidth = 0.05 * s;
    ctx.beginPath();
    ctx.moveTo(cx - w / 2 + 0.04 * s, cy - h / 2 + 0.04 * s);
    ctx.lineTo(cx, cy + 0.04 * s);
    ctx.lineTo(cx + w / 2 - 0.04 * s, cy - h / 2 + 0.04 * s);
    ctx.stroke();
    ctx.fillStyle = '#ff5d7a';
    ctx.beginPath();
    const hx = cx;
    const hy = cy + 0.1 * s;
    const k = 0.09 * s;
    ctx.moveTo(hx, hy + k * 1.2);
    ctx.bezierCurveTo(hx - k * 2, hy - k * 0.2, hx - k * 0.8, hy - k * 1.6, hx, hy - k * 0.5);
    ctx.bezierCurveTo(hx + k * 0.8, hy - k * 1.6, hx + k * 2, hy - k * 0.2, hx, hy + k * 1.2);
    ctx.fill();
  }
}

function signTexture(kind, name, bg) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.arc(128, 128, 128, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,246,230,0.6)';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.arc(128, 128, 112, 0, Math.PI * 2);
  ctx.stroke();
  // 글자 없이 그림만 크게 (한글 이름은 넣지 않는다)
  drawIcon(ctx, kind, 128, 128, 128); // 원 안에 여백이 넉넉하게
  void name;
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// 문 옆에 세운 나무 막대 + 팔에 매달린 둥근 간판 (그림만, 글자 없음). 원판은 앞(+z)을 본다.
export function createHangingSign(kind, name, color = 0x9a6440, bg = '#8a5636') {
  const g = new THREE.Group();
  g.name = 'hanging-sign';
  const wood = 0x7a4a2c;
  mk(new THREE.CylinderGeometry(0.22, 0.26, 0.16, 14), 0xc9b59a, [0, 0.08, 0], g); // 받침돌
  mk(new THREE.CylinderGeometry(0.07, 0.08, 2.9, 10), wood, [0, 1.45, 0], g); // 기둥
  mk(sphere, 0xffc531, [0, 2.95, 0], g).scale.setScalar(0.1);
  mk(rbox(1.0, 0.1, 0.1, 0.04), wood, [-0.45, 2.7, 0], g); // 팔 (문 쪽으로)
  mk(sphere, wood, [-0.95, 2.7, 0], g).scale.setScalar(0.07);
  for (const dx of [-0.65, -0.25]) mk(new THREE.CylinderGeometry(0.015, 0.015, 0.2, 6), 0x5a3a24, [dx, 2.56, 0], g);
  const disc = new THREE.Group();
  disc.position.set(-0.45, 2.05, 0);
  const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.44, 0.44, 0.1, 32), clay(color));
  rim.rotation.x = Math.PI / 2;
  rim.castShadow = true;
  disc.add(rim);
  const tex = signTexture(kind, name, bg);
  for (const s of [-1, 1]) {
    const face = new THREE.Mesh(new THREE.CircleGeometry(0.4, 32), new THREE.MeshBasicMaterial({ map: tex }));
    face.position.z = s * 0.056;
    face.rotation.y = s > 0 ? 0 : Math.PI;
    disc.add(face);
  }
  g.add(disc);
  return g;
}

// 둥근 가게: 둥근 집 + 몽글몽글 차양 + 매달린 그림 간판 + 앞 화분
// signStyle: 'pole' 땅에 세운 막대 (지금) | 'gable' 지붕 앞 박공에 큰 동그란 간판 | 'awning' 차양 가운데 엠블럼 | 'bracket' 옆벽에서 나온 나무 팔에 매달린 간판
export function createRoundShop({ name = '잡화점', icon = 'basket', stripe = [0xe8604c, 0xfff6e6], width = 4.8, signStyle = 'pole', ...opts } = {}) {
  const g = createRoundHouse({ ...opts, width, shop: true, attic: signStyle !== 'gable' });
  g.name = `shop-${name}`;
  const zf = (opts.depth ?? 4.4) / 2;
  const y0 = 0.32;
  // 몽글몽글 차양: 줄무늬 반원통 + 아래 동그란 술
  const aw = width - 0.7;
  const n = 7;
  for (let i = 0; i < n; i++) {
    const x = -aw / 2 + (aw / n) * (i + 0.5);
    const seg = mk(new THREE.CylinderGeometry(0.75, 0.75, aw / n + 0.01, 14, 1, false, 0, Math.PI / 2), stripe[i % 2], [x, y0 + 1.95, zf + 0.02], g);
    seg.rotation.z = Math.PI / 2;
    mk(sphere, stripe[i % 2], [x, y0 + 1.95, zf + 0.77], g).scale.set(aw / n / 2, 0.15, 0.12);
  }
  const signBg = '#' + new THREE.Color(stripe[0]).multiplyScalar(0.85).getHexString();
  const H = opts.style === 'tall' ? 4.0 : 2.6;
  const top = y0 + H;
  if (signStyle === 'pole') {
    const sign = createHangingSign(icon, name, 0x9a6440, signBg);
    // 가게 앞 오른쪽에 세움 (팔은 문 쪽으로, 차양보다 앞이라 가려지지 않음)
    sign.position.set(width / 2 - 0.35, 0, zf + 1.25);
    g.add(sign);
  } else if (signStyle === 'gable') {
    // 지붕 앞 박공(세모 면) 가운데에 큰 동그란 간판. 다락 창 자리. 둘레에 크림색 도넛 테
    const roofH = opts.style === 'tall' ? 2.0 : 2.2;
    const roofD = (opts.depth ?? 4.4) + 0.5;
    const r = 0.38; // 처음 시안 0.5 에서 줄임
    const badge = createRoundIconBadge(icon, signBg, r, 0x9a6440);
    badge.position.set(0, top - 0.35 + roofH * 0.4, roofD / 2 + 0.24);
    g.add(badge);
    const ring = mk(new THREE.TorusGeometry(r * 1.18, 0.07, 10, 32), 0xfff6e6, [0, badge.position.y, roofD / 2 + 0.22], g);
    void ring;
  } else if (signStyle === 'awning') {
    // 차양 가운데 위에 얹힌 동그란 엠블럼 (문 바로 위, 정면에서 잘 보임) + 양옆 작은 공 장식
    const r = 0.46;
    const badge = createRoundIconBadge(icon, signBg, r, 0xfff6e6);
    badge.position.set(0, y0 + 2.55, zf + 0.62);
    badge.rotation.x = -0.18;
    g.add(badge);
    for (const sx of [-1, 1]) mk(sphere, stripe[0], [sx * 0.72, y0 + 2.32, zf + 0.7], g).scale.setScalar(0.11);
  } else if (signStyle === 'bracket') {
    // 오른쪽 옆벽 앞쪽에서 튀어나온 나무 팔 + 소용돌이 받침 + 매달린 동그란 간판 (땅에 닿는 막대 없음)
    const wood = 0x7a4a2c;
    const ax = width / 2 - 0.05;
    const az = zf - 0.3;
    const ay = y0 + 2.45;
    mk(rbox(0.2, 0.6, 0.2, 0.07), wood, [ax + 0.04, ay - 0.12, az], g); // 벽 고정판
    mk(rbox(1.1, 0.14, 0.14, 0.06), wood, [ax + 0.52, ay, az], g); // 팔 (통통하게)
    mk(sphere, 0xffc531, [ax + 1.1, ay, az], g).scale.setScalar(0.11);
    // 팔 아래 둥근 받침 (사분원 고리)
    const brace = mk(new THREE.TorusGeometry(0.32, 0.05, 8, 16, Math.PI / 2), wood, [ax + 0.06, ay - 0.32, az], g);
    brace.rotation.z = 0;
    for (const dx of [0.35, 0.8]) mk(new THREE.CylinderGeometry(0.015, 0.015, 0.2, 6), 0x5a3a24, [ax + dx, ay - 0.14, az], g);
    const badge = createRoundIconBadge(icon, signBg, 0.44, 0x9a6440);
    badge.position.set(ax + 0.6, ay - 0.76, az);
    g.add(badge);
  }
  // 앞 화분
  for (const s of [-1, 1]) {
    if (s > 0 && signStyle === 'pole') continue; // 막대 간판이면 오른쪽은 간판 자리
    mk(new THREE.CylinderGeometry(0.26, 0.2, 0.4, 14), 0xc8643e, [s * 1.0, 0.2, zf + 0.95], g);
    mk(sphere, 0x4f9a4a, [s * 1.0, 0.52, zf + 0.95], g).scale.set(0.3, 0.26, 0.3);
    mk(sphere, stripe[0], [s * 1.0 + 0.1, 0.72, zf + 1.0], g).scale.setScalar(0.08);
  }
  return g;
}

// 동그란 그림 간판 판만 (막대 없이). 원판이 앞(+z)을 본다. 게시판·안내소처럼 건물에 바로 붙일 때 사용
export function createRoundIconBadge(kind, bg = '#8a5636', radius = 0.36, rimColor = 0x9a6440) {
  const disc = new THREE.Group();
  disc.name = 'icon-badge';
  const rim = new THREE.Mesh(new THREE.CylinderGeometry(radius * 1.1, radius * 1.1, 0.1, 32), clay(rimColor));
  rim.rotation.x = Math.PI / 2;
  rim.castShadow = true;
  disc.add(rim);
  const tex = signTexture(kind, '', bg);
  for (const s of [-1, 1]) {
    const face = new THREE.Mesh(new THREE.CircleGeometry(radius, 32), new THREE.MeshBasicMaterial({ map: tex }));
    face.position.z = s * 0.056;
    face.rotation.y = s > 0 ? 0 : Math.PI;
    disc.add(face);
  }
  return disc;
}
