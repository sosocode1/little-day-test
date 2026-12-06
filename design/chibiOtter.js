// LITTLE DAY 수달 주민 시안 (섬 입구에서 주인공을 맞이하는 주민)
// 토끼·여우 시안(chibiAnimals.js)과 같은 아트토이 몸 형태를 사용합니다.
// 좌표: y가 위, 발바닥 = 0, 정면 = +z
import * as THREE from 'three';

const sphere = new THREE.SphereGeometry(1, 32, 24);
const mats = new Map();
function clay(color, side = THREE.FrontSide) {
  const key = color + '_' + side;
  if (!mats.has(key)) mats.set(key, new THREE.MeshStandardMaterial({ color, roughness: 0.55, side }));
  return mats.get(key);
}
function mesh(geo, mat, pos = [0, 0, 0], scale = [1, 1, 1], rot = [0, 0, 0]) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(...pos); m.scale.set(...scale); m.rotation.set(...rot);
  return m;
}
const ball = (color, pos, scale, rot) => mesh(sphere, clay(color), pos, scale, rot);
const capsule = (color, r, len, pos) => mesh(new THREE.CapsuleGeometry(r, len, 8, 20), clay(color), pos);
const ring = (color, R, r, pos, scale = [1, 1, 1]) => mesh(new THREE.TorusGeometry(R, r, 10, 40), clay(color), pos, scale, [Math.PI / 2, 0, 0]);
const lathe = (pts, seg = 48) => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), seg);
function tube(points, radius, color, tip = 1) {
  const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)));
  const seg = 40, rad = 12;
  const geo = new THREE.TubeGeometry(curve, seg, radius, rad, false);
  const pos = geo.attributes.position, v = new THREE.Vector3(), c = new THREE.Vector3();
  for (let i = 0; i <= seg; i++) {           // 끝으로 갈수록 가늘게
    const k = 1 + (tip - 1) * (i / seg);
    curve.getPointAt(i / seg, c);
    for (let j = 0; j <= rad; j++) {
      const n = i * (rad + 1) + j;
      v.fromBufferAttribute(pos, n).sub(c).multiplyScalar(k).add(c);
      pos.setXYZ(n, v.x, v.y, v.z);
    }
  }
  geo.computeVertexNormals();
  const g = new THREE.Group();
  g.add(mesh(geo, clay(color)));
  for (const [t, k] of [[0, 1], [1, tip]]) {  // 둥근 마감
    const p = curve.getPointAt(t);
    g.add(ball(color, [p.x, p.y, p.z], [radius * k, radius * k, radius * k]));
  }
  return g;
}
function surface(nu, nv, fn, color) {
  const verts = [], idx = [];
  for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) verts.push(...fn(i / nu, j / nv));
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) {
    const a = i * (nv + 1) + j, b = a + nv + 1;
    idx.push(a, a + 1, b, b, a + 1, b + 1);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return mesh(geo, clay(color, THREE.DoubleSide));
}
const lerp = THREE.MathUtils.lerp;
const hex = (c) => '#' + c.toString(16).padStart(6, '0');

// 토끼·여우와 같은 크기 기준 (플레이어보다 작아 보이지 않게)
export const OTTER_SIZE = { headCenterY: 1.14, head: [0.336, 0.278, 0.29], headScale: 1.08, rootScale: 1.05 };

// ---------- 얼굴: 갈색 털 + 크림색 볼/턱, 점 눈 + 볼터치 ----------
function otterFace(fur, cream, closed) {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 512;
  const g = c.getContext('2d');
  g.fillStyle = hex(fur); g.fillRect(0, 0, 1024, 512);
  // 크림색 얼굴 아래쪽 (수달 특유의 밝은 볼과 턱)
  g.fillStyle = hex(cream); g.beginPath();
  g.moveTo(330, 300);
  g.bezierCurveTo(400, 262, 470, 268, 512, 300);
  g.bezierCurveTo(554, 268, 624, 262, 694, 300);
  g.bezierCurveTo(690, 420, 610, 512, 512, 512);
  g.bezierCurveTo(414, 512, 334, 420, 330, 300);
  g.fill();
  // 이마의 살짝 진한 털
  const top = g.createRadialGradient(512, 150, 10, 512, 150, 170);
  top.addColorStop(0, 'rgba(70,40,25,0.22)'); top.addColorStop(1, 'rgba(70,40,25,0)');
  g.fillStyle = top; g.fillRect(300, 0, 424, 300);
  for (const s of [-1, 1]) {
    g.save(); g.translate(512 + s * 118, 330); g.scale(1.25, 1);
    const b = g.createRadialGradient(0, 0, 2, 0, 0, 36);
    b.addColorStop(0, 'rgba(255,112,118,0.55)'); b.addColorStop(0.6, 'rgba(255,128,130,0.25)'); b.addColorStop(1, 'rgba(255,140,140,0)');
    g.fillStyle = b; g.beginPath(); g.arc(0, 0, 36, 0, 7); g.fill(); g.restore();
    const x = 512 + s * 72, y = 280;
    g.lineCap = 'round';
    if (closed) {
      g.strokeStyle = '#24140f'; g.lineWidth = 5; g.beginPath(); g.moveTo(x - 12, y); g.quadraticCurveTo(x, y + 7, x + 12, y); g.stroke();
    } else {
      g.fillStyle = '#24140f'; g.beginPath(); g.ellipse(x, y, 13, 16, 0, 0, 7); g.fill();
      g.fillStyle = '#fff'; g.beginPath(); g.arc(x - 4, y - 6, 4, 0, 7); g.fill();
    }
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}

function makeHead(fur, cream, dark) {
  const head = new THREE.Group();
  head.position.y = OTTER_SIZE.headCenterY; head.scale.setScalar(OTTER_SIZE.headScale);
  const open = otterFace(fur, cream, false), shut = otterFace(fur, cream, true);
  const mat = new THREE.MeshStandardMaterial({ map: open, roughness: 0.62 });
  head.add(mesh(new THREE.SphereGeometry(1, 64, 48, -Math.PI / 2), mat, [0, 0, 0], OTTER_SIZE.head));
  // 통통한 주둥이(수염 패드 두 개) + 넓적한 코
  for (const s of [-1, 1]) head.add(ball(cream, [s * 0.042, -0.088, 0.252], [0.054, 0.042, 0.046]));
  head.add(ball(dark, [0, -0.052, 0.292], [0.036, 0.022, 0.02]));
  head.add(ball(0x6b4a3e, [0, -0.046, 0.304], [0.012, 0.006, 0.006]));   // 코 하이라이트 대신 살짝 밝은 점
  head.add(tube([[0, -0.072, 0.298], [0, -0.088, 0.296]], 0.004, dark));
  // 수염
  for (const s of [-1, 1]) for (const k of [-1, 0, 1]) {
    head.add(tube([[s * 0.07, -0.082 + k * 0.012, 0.27], [s * 0.13, -0.078 + k * 0.024, 0.262], [s * 0.18, -0.07 + k * 0.036, 0.235]], 0.0028, 0x5c4034));
  }
  // 작고 동그란 귀 (머리 옆쪽 낮게)
  const ears = [-1, 1].map((s) => {
    const e = new THREE.Group();
    e.position.set(s * 0.255, 0.135, -0.02);
    e.add(ball(fur, [0, 0, 0], [0.062, 0.056, 0.04]));
    e.add(ball(dark, [s * -0.004, 0, 0.026], [0.032, 0.03, 0.012]));
    e.rotation.y = s * 0.5;
    head.add(e);
    return e;
  });
  const blink = (time) => {
    const map = time % 4.6 > 4.45 ? shut : open;
    if (mat.map !== map) mat.map = map;
  };
  return { head, ears, blink };
}

// ---------- 몸: 토끼·여우와 같은 통통한 아트토이 몸통 ----------
const BODY = [[0.13, 0.23], [0.21, 0.30], [0.238, 0.42], [0.218, 0.55], [0.172, 0.68], [0.142, 0.79], [0.11, 0.86], [0.07, 0.89]];
const DEPTH = 0.86;
const SMOOTH = new THREE.SplineCurve(BODY.map(([r, y]) => new THREE.Vector2(r, y))).getPoints(40).map((v) => [v.x, v.y]);
function radiusAt(y) {
  for (let i = 1; i < SMOOTH.length; i++) {
    const [r0, y0] = SMOOTH[i - 1], [r1, y1] = SMOOTH[i];
    if (y <= y1) return lerp(r0, r1, THREE.MathUtils.clamp((y - y0) / (y1 - y0), 0, 1));
  }
  return SMOOTH[SMOOTH.length - 1][0];
}
const onBody = (phi, y, lift = 0.006) => {
  const r = radiusAt(y) + lift;
  return [Math.sin(phi) * r, y, Math.cos(phi) * r * DEPTH];
};
function otterBody(fur, belly) {
  const g = new THREE.Group();
  const torso = mesh(lathe([[0.001, 0.22], ...SMOOTH, [0.001, 0.895]], 64), clay(fur));
  torso.scale.z = DEPTH; g.add(torso);
  g.add(surface(24, 24, (u, v) => {                            // 배 털
    const y = 0.265 + v * 0.5;
    const half = 0.9 * Math.sqrt(Math.max(0, 1 - ((v - 0.5) * 2) ** 2));
    return onBody((u - 0.5) * 2 * half, y, 0.004);
  }, belly));
  return g;
}
function arms(group, fur, paw, pad) {
  return [-1, 1].map((s) => {
    const a = new THREE.Group();
    a.position.set(s * 0.145, 0.755, 0.005); a.rotation.z = s * 0.52;
    a.add(tube([[0, 0, 0], [s * 0.012, -0.095, 0], [s * 0.004, -0.185, 0.012]], 0.062, fur, 1.1));
    a.add(ball(paw, [s * 0.003, -0.215, 0.015], [0.071, 0.074, 0.068]));
    a.add(ball(pad, [-s * 0.012, -0.228, 0.079], [0.028, 0.025, 0.008]));
    group.add(a);
    return a;
  });
}
function legs(group, fur, paw, pad, boot) {
  for (const s of [-1, 1]) {
    const l = new THREE.Group(); l.position.set(s * 0.115, 0.30, 0.005);
    l.add(capsule(fur, 0.09, 0.07, [0, -0.11, 0]));
    if (boot) {                                                // 장화
      l.add(mesh(lathe([[0.001, -0.3], [0.1, -0.3], [0.104, -0.2], [0.1, -0.08], [0.108, -0.06], [0.001, -0.06]]), clay(boot), [0, 0.02, 0]));
      l.add(ball(boot, [s * 0.006, -0.235, 0.05], [0.112, 0.07, 0.14]));
    } else {
      l.add(ball(paw, [s * 0.006, -0.225, 0.045], [0.118, 0.075, 0.145]));  // 물갈퀴 느낌의 넓은 발
      for (const k of [-1.5, -0.5, 0.5, 1.5]) {
        l.add(ball(pad, [s * 0.006 + k * 0.036, -0.222 - Math.abs(k) * 0.004, 0.182 - Math.abs(k) * 0.012], [0.016, 0.02, 0.01]));
      }
    }
    group.add(l);
  }
}
// 굵고 끝이 가늘어지는 수달 꼬리
function otterTail(fur) {
  const t = new THREE.Group(); t.position.set(0, 0.34, -0.16);
  t.add(tube([[0, 0, 0], [0, -0.1, -0.12], [0.02, -0.2, -0.24], [0.06, -0.24, -0.36], [0.1, -0.21, -0.45]], 0.1, fur, 0.4));
  return t;
}
function finish(root, parts) {
  root.scale.setScalar(OTTER_SIZE.rootScale);
  root.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  return { root, ...parts };
}
function base(colors, boot) {
  const { fur, cream, dark, paw, pad } = colors;
  const root = new THREE.Group();
  const { head, ears, blink } = makeHead(fur, cream, dark);
  root.add(head);
  const body = otterBody(fur, cream); root.add(body);
  const tail = otterTail(fur); root.add(tail);
  const armL = arms(root, fur, paw, pad);
  legs(root, fur, paw, pad, boot);
  return { root, head, ears, blink, body, tail, arms: armL };
}

// 조개껍데기 (부채꼴 + 줄무늬)
function scallop(color, rib) {
  const g = new THREE.Group();
  const fan = mesh(new THREE.CircleGeometry(0.075, 24, Math.PI * 0.18, Math.PI * 0.64), clay(color, THREE.DoubleSide));
  g.add(fan);
  for (let i = 0; i < 5; i++) {
    const a = Math.PI * (0.25 + i * 0.125);
    g.add(tube([[0, 0.004, 0.004], [Math.cos(a) * 0.068, Math.sin(a) * 0.068, 0.006]], 0.005, rib));
  }
  g.add(ball(color, [0, 0.004, 0], [0.022, 0.014, 0.01]));
  return g;
}

const FUR = { fur: 0x8e5b3e, cream: 0xf4e2c8, dark: 0x3e261c, paw: 0x5e3a2a, pad: 0xc9917c };

// ---------- 시안 A: 부두 경비원 (모자 + 호루라기 + 조개) ----------
export function buildOtterGuard() {
  const NAVY = 0x3c5778, GOLD = 0xf0c25a, WHITE = 0xfffaf2;
  const m = base(FUR);
  const { head, body, arms: [aL, aR] } = m;
  // 작은 경비원 모자
  const cap = new THREE.Group(); cap.position.set(0, 0.235, 0.0); cap.rotation.x = -0.12; cap.rotation.z = 0.12;
  cap.add(mesh(lathe([[0.001, 0], [0.15, 0], [0.165, 0.06], [0.17, 0.1], [0.001, 0.1]]), clay(NAVY)));
  cap.add(ring(WHITE, 0.152, 0.014, [0, 0.025, 0]));
  cap.add(mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.014, 32, 1, false, -Math.PI / 2, Math.PI), clay(0x2a3c55), [0, 0.008, 0.06], [1, 1, 1.05]));
  cap.add(ball(GOLD, [0, 0.07, 0.165], [0.028, 0.028, 0.01]));
  head.add(cap);
  // 호루라기 끈 + 호루라기
  body.add(tube([onBody(-1.1, 0.87, 0.01), onBody(-0.6, 0.76, 0.012), onBody(-0.15, 0.66, 0.014), [0, 0.645, 0.2]], 0.008, 0xe86a5a));
  body.add(tube([onBody(1.1, 0.87, 0.01), onBody(0.6, 0.76, 0.012), onBody(0.15, 0.66, 0.014), [0, 0.645, 0.2]], 0.008, 0xe86a5a));
  const w = new THREE.Group(); w.position.set(0.0, 0.6, 0.215); w.rotation.z = 0.4;
  w.add(ball(GOLD, [0, 0, 0], [0.034, 0.034, 0.03]));
  w.add(mesh(new THREE.CylinderGeometry(0.016, 0.018, 0.06, 16), clay(GOLD), [0.032, 0.02, 0], [1, 1, 1], [0, 0, -1.2]));
  body.add(w);
  // 한 손에 조개를 쥐고 있음
  aR.rotation.x = -0.75; aR.rotation.z = 0.25;
  const shell = scallop(0xffc8b8, 0xf29a8a); shell.position.set(-0.01, -0.29, 0.07); shell.rotation.set(0.75, 0, -0.25); shell.scale.setScalar(1.7);
  aR.add(shell);
  return finish(m.root, { headGroup: m.head, ears: m.ears, tail: m.tail, blink: m.blink, body });
}

// ---------- 시안 B: 꼬마 선원 (세일러 칼라 + 스카프 + 세일러 모자) ----------
export function buildOtterSailor() {
  const WHITE = 0xfffaf2, BLUE = 0x5a86b8, RED = 0xe8706a;
  const m = base(FUR);
  const { head, body } = m;
  // 세일러 모자 (흰 둥근 모자 + 파란 띠)
  const hat = new THREE.Group(); hat.position.set(0.04, 0.24, -0.01); hat.rotation.z = -0.22;
  hat.add(mesh(lathe([[0.001, 0], [0.12, 0], [0.13, 0.04], [0.118, 0.09], [0.001, 0.095]]), clay(WHITE)));
  hat.add(ring(BLUE, 0.123, 0.018, [0, 0.025, 0]));
  hat.add(ring(WHITE, 0.13, 0.02, [0, 0.0, 0], [1.08, 1.08, 1]));
  head.add(hat);
  // 세일러 칼라 (어깨를 덮는 케이프) + 파란 줄
  const collar = mesh(lathe([[0.19, 0.74], [0.17, 0.79], [0.14, 0.835], [0.112, 0.87], [0.08, 0.895]], 64), clay(WHITE, THREE.DoubleSide));
  collar.scale.z = 0.9; body.add(collar);
  body.add(ring(BLUE, 0.19, 0.01, [0, 0.745, 0], [1, 0.9, 1]));
  body.add(ring(BLUE, 0.176, 0.008, [0, 0.775, 0], [1, 0.9, 1]));
  // 빨간 스카프 리본
  body.add(ball(RED, [0, 0.79, 0.165], [0.03, 0.028, 0.024]));
  for (const s of [-1, 1]) {
    body.add(ball(RED, [s * 0.05, 0.795, 0.158], [0.05, 0.032, 0.02], [0, s * 0.2, s * 0.3]));
    body.add(tube([[s * 0.01, 0.775, 0.172], [s * 0.032, 0.72, 0.188], [s * 0.042, 0.67, 0.196]], 0.016, RED, 0.8));
  }
  return finish(m.root, { headGroup: m.head, ears: m.ears, tail: m.tail, blink: m.blink, body });
}

// ---------- 시안 C: 노란 우비 탐험가 (우비 + 장화 + 돋보기) ----------
export function buildOtterRaincoat() {
  const YELLOW = 0xf6cf5c, YDARK = 0xe0ad3c, BROWN = 0x8a5a44;
  const m = base(FUR, YELLOW);
  const { head, body, arms: [aL, aR] } = m;
  // 우비 (몸통을 덮는 망토형) + 단추
  const coat = mesh(lathe([[0.25, 0.36], [0.245, 0.44], [0.225, 0.55], [0.18, 0.68], [0.15, 0.79], [0.118, 0.86], [0.085, 0.89]], 64), clay(YELLOW, THREE.DoubleSide));
  coat.scale.z = DEPTH; body.add(coat);
  for (const y of [0.5, 0.6, 0.7]) body.add(ball(0xfff4d8, onBody(0, y, 0.035), [0.017, 0.017, 0.01]));
  // 등 뒤로 넘긴 후드
  const hood = mesh(new THREE.SphereGeometry(1, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), clay(YDARK, THREE.DoubleSide), [0, 0.86, -0.12], [0.17, 0.11, 0.12], [-1.9, 0, 0]);
  body.add(hood);
  // 우비 소매
  for (const a of [aL, aR]) a.add(ring(YELLOW, 0.064, 0.022, [0, -0.17, 0.01], [1, 1, 1]));
  // 다른 손에 돋보기
  aL.rotation.x = -0.7; aL.rotation.z = -0.3;
  const mg = new THREE.Group(); mg.position.set(0.0, -0.27, 0.05);
  mg.add(mesh(new THREE.CylinderGeometry(0.012, 0.014, 0.1, 12), clay(BROWN), [0, 0.03, 0]));
  mg.add(mesh(new THREE.TorusGeometry(0.05, 0.011, 10, 32), clay(0xd99a3c), [0, 0.13, 0]));
  mg.add(mesh(new THREE.CircleGeometry(0.05, 32), new THREE.MeshStandardMaterial({ color: 0xcfe8f5, transparent: true, opacity: 0.55, roughness: 0.1, side: THREE.DoubleSide }), [0, 0.13, 0]));
  mg.rotation.x = 0.9;
  aL.add(mg);
  return finish(m.root, { headGroup: m.head, ears: m.ears, tail: m.tail, blink: m.blink, body });
}

export function animateOtter(model, time) {
  model.blink(time);
  model.headGroup.position.y = OTTER_SIZE.headCenterY + Math.sin(time * 2.2) * 0.006;
  model.tail.rotation.y = Math.sin(time * 2) * 0.2;
}
