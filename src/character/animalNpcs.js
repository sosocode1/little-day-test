// LITTLE DAY 동물 주민 NPC 모델 — 토끼(버니), 여우(폭시)
// design/chibiAnimals.js (B안: buildRabbitToy, buildFoxToy)의 모양·비율·색상·움직임을 유지하면서
// 수달 달이(otterNpc.js) 수준으로 폴리곤 분할 수, 얼굴 텍스처(512x256), 재질(roughness 0.65)을 최적화했습니다.
// 좌표: y가 위, 발바닥 = 0, 정면 = +z

import * as THREE from 'three';

const sphere = new THREE.SphereGeometry(1, 18, 14);
const mats = new Map();

function clay(color, side = THREE.FrontSide) {
  const key = `${color}_${side}`;
  if (!mats.has(key)) {
    mats.set(key, new THREE.MeshStandardMaterial({ color, roughness: 0.65, metalness: 0, side }));
  }
  return mats.get(key);
}

function mesh(geo, mat, pos = [0, 0, 0], scale = [1, 1, 1], rot = [0, 0, 0]) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(...pos);
  m.scale.set(...scale);
  m.rotation.set(...rot);
  return m;
}

const ball = (color, pos, scale, rot) => mesh(sphere, clay(color), pos, scale, rot);
const capsule = (color, r, len, pos) =>
  mesh(new THREE.CapsuleGeometry(r, len, 6, 12), clay(color), pos);
const ring = (color, R, r, pos, scale = [1, 1, 1]) =>
  mesh(new THREE.TorusGeometry(R, r, 8, 24), clay(color), pos, scale, [Math.PI / 2, 0, 0]);
const lathe = (pts, seg = 28, phiStart = 0, phiLength = Math.PI * 2) =>
  new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), seg, phiStart, phiLength);

function tube(points, radius, color, tip = 1, seg = 14, rad = 8) {
  const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)));
  const geo = new THREE.TubeGeometry(curve, seg, radius, rad, false);
  const pos = geo.attributes.position;
  const v = new THREE.Vector3();
  const c = new THREE.Vector3();
  for (let i = 0; i <= seg; i++) {
    // 끝으로 갈수록 가늘게(또는 굵게) 테이퍼 적용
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
  for (const [t, k] of [
    [0, 1],
    [1, tip]
  ]) {
    const p = curve.getPointAt(t);
    g.add(ball(color, [p.x, p.y, p.z], [radius * k, radius * k, radius * k]));
  }
  return g;
}

function surface(nu, nv, fn, color) {
  const verts = [];
  const idx = [];
  for (let i = 0; i <= nu; i++) {
    for (let j = 0; j <= nv; j++) {
      verts.push(...fn(i / nu, j / nv));
    }
  }
  for (let i = 0; i < nu; i++) {
    for (let j = 0; j < nv; j++) {
      const a = i * (nv + 1) + j;
      const b = a + nv + 1;
      idx.push(a, a + 1, b, b, a + 1, b + 1);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return mesh(geo, clay(color, THREE.DoubleSide));
}

const lerp = THREE.MathUtils.lerp;
const hex = (c) => '#' + c.toString(16).padStart(6, '0');

export const ANIMAL_SIZE = {
  headCenterY: 1.14,
  head: [0.328, 0.282, 0.29],
  headScale: 1.08,
  rootScale: 1.03
};

// ---------- 얼굴: 플레이어·달이와 통일된 점 눈 + 볼터치 (512x256 최적화) ----------
function animalFace(fur, kind, closed) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const g = c.getContext('2d');
  g.scale(0.5, 0.5);

  g.fillStyle = hex(fur);
  g.fillRect(0, 0, 1024, 512);

  if (kind === 'fox') {
    // 크림색 볼 털
    g.fillStyle = '#fff6ea';
    g.beginPath();
    g.moveTo(318, 322);
    g.bezierCurveTo(390, 292, 466, 296, 512, 334);
    g.bezierCurveTo(558, 296, 634, 292, 706, 322);
    g.bezierCurveTo(690, 430, 600, 512, 512, 512);
    g.bezierCurveTo(424, 512, 334, 430, 318, 322);
    g.fill();
  }

  for (const s of [-1, 1]) {
    g.save();
    g.translate(512 + s * 114, 326);
    g.scale(1.25, 1);
    const b = g.createRadialGradient(0, 0, 2, 0, 0, 38);
    b.addColorStop(0, 'rgba(255,112,118,0.6)');
    b.addColorStop(0.6, 'rgba(255,128,130,0.28)');
    b.addColorStop(1, 'rgba(255,140,140,0)');
    g.fillStyle = b;
    g.beginPath();
    g.arc(0, 0, 38, 0, Math.PI * 2);
    g.fill();
    g.restore();

    const x = 512 + s * 70;
    const y = 286;
    g.lineCap = 'round';
    if (closed) {
      g.strokeStyle = '#2b1a16';
      g.lineWidth = 5;
      g.beginPath();
      g.moveTo(x - 12, y);
      g.quadraticCurveTo(x, y + 7, x + 12, y);
      g.stroke();
    } else {
      g.fillStyle = '#2b1a16';
      g.beginPath();
      g.ellipse(x, y, 13, 16, 0, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = '#fff';
      g.beginPath();
      g.arc(x - 4, y - 6, 4, 0, Math.PI * 2);
      g.fill();
    }
  }

  if (kind === 'rabbit') {
    // 토끼 입
    g.strokeStyle = '#b8605e';
    g.lineWidth = 4.5;
    g.lineCap = 'round';
    g.beginPath();
    g.moveTo(512, 322);
    g.lineTo(512, 334);
    g.moveTo(512, 334);
    g.quadraticCurveTo(502, 348, 490, 338);
    g.moveTo(512, 334);
    g.quadraticCurveTo(522, 348, 534, 338);
    g.stroke();
  }

  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 2;
  return t;
}

function makeHead(fur, kind) {
  const head = new THREE.Group();
  head.position.y = ANIMAL_SIZE.headCenterY;
  head.scale.setScalar(ANIMAL_SIZE.headScale);
  const open = animalFace(fur, kind, false);
  const shut = animalFace(fur, kind, true);
  const mat = new THREE.MeshStandardMaterial({ map: open, roughness: 0.65, metalness: 0 });
  head.add(mesh(new THREE.SphereGeometry(1, 32, 24, -Math.PI / 2), mat, [0, 0, 0], ANIMAL_SIZE.head));
  const blink = (time) => {
    const map = time % 4.6 > 4.45 ? shut : open;
    if (mat.map !== map) mat.map = map;
  };
  return { head, blink };
}

// ---------- 동물 몸: 아래가 통통한 아트토이 몸통, 짧은 다리, 둥근 발 ----------
const BODY = [
  [0.13, 0.23],
  [0.205, 0.3],
  [0.232, 0.42],
  [0.214, 0.55],
  [0.17, 0.68],
  [0.142, 0.79],
  [0.11, 0.86],
  [0.07, 0.89]
];
const DEPTH = 0.86;

function radiusAt(y) {
  for (let i = 1; i < BODY.length; i++) {
    const [r0, y0] = BODY[i - 1];
    const [r1, y1] = BODY[i];
    if (y <= y1) return lerp(r0, r1, THREE.MathUtils.clamp((y - y0) / (y1 - y0), 0, 1));
  }
  return BODY[BODY.length - 1][0];
}

const onBody = (phi, y, lift = 0.006) => {
  const r = radiusAt(y) + lift;
  return [Math.sin(phi) * r, y, Math.cos(phi) * r * DEPTH];
};

function animalBody(fur, belly) {
  const g = new THREE.Group();
  const torso = mesh(lathe([[0.001, 0.22], ...BODY, [0.001, 0.895]], 32), clay(fur));
  torso.scale.z = DEPTH;
  g.add(torso);
  g.add(
    surface(
      14,
      14,
      (u, v) => {
        const y = 0.265 + v * 0.47;
        const half = 0.86 * Math.sqrt(Math.max(0, 1 - ((v - 0.5) * 2) ** 2));
        return onBody((u - 0.5) * 2 * half, y, 0.004);
      },
      belly
    )
  );
  return g;
}

function buildArms(group, fur, paw, pad) {
  const arms = [];
  for (const s of [-1, 1]) {
    const a = new THREE.Group();
    a.position.set(s * 0.145, 0.755, 0.005);
    a.rotation.z = s * 0.52;
    a.add(tube([[0, 0, 0], [s * 0.012, -0.095, 0], [s * 0.004, -0.185, 0.012]], 0.062, fur, 1.1, 12, 8));
    a.add(ball(paw, [s * 0.003, -0.215, 0.015], [0.071, 0.074, 0.068]));
    a.add(ball(pad, [-s * 0.012, -0.228, 0.079], [0.028, 0.025, 0.008]));
    group.add(a);
    arms.push(a);
  }
  return arms; // 산책 걸음 애니메이션용 (왼쪽, 오른쪽)
}

function buildLegs(group, fur, paw, pad) {
  const legs = [];
  for (const s of [-1, 1]) {
    const l = new THREE.Group();
    l.position.set(s * 0.115, 0.3, 0.005);
    l.add(capsule(fur, 0.09, 0.07, [0, -0.11, 0]));
    l.add(ball(paw, [s * 0.006, -0.225, 0.045], [0.112, 0.075, 0.14]));
    for (const k of [-1, 0, 1]) {
      // 발가락 젤리
      l.add(
        ball(
          pad,
          [s * 0.006 + k * 0.043, -0.222 - Math.abs(k) * 0.006, 0.178 - Math.abs(k) * 0.014],
          [0.019, 0.022, 0.011]
        )
      );
    }
    group.add(l);
    legs.push(l);
  }
  return legs; // 산책 걸음 애니메이션용 (왼쪽, 오른쪽)
}

function finish(root, parts) {
  root.scale.setScalar(ANIMAL_SIZE.rootScale);
  root.traverse((o) => {
    if (o.isMesh) o.castShadow = true;
  });
  return { root, ...parts };
}

// ---------- 토끼 주민 (버니) ----------
export function buildRabbitToy() {
  const FUR = 0xfff6ee;
  const PINK = 0xffb9c8;
  const DRESS = 0xa9dcc8;
  const WHITE = 0xfffdf9;

  const root = new THREE.Group();
  const { head, blink } = makeHead(FUR, 'rabbit');
  head.add(ball(0xf58f9c, [0, -0.045, 0.277], [0.028, 0.021, 0.02]));

  const ears = [-1, 1].map((s) => {
    const ear = new THREE.Group();
    ear.position.set(s * 0.115, 0.22, -0.02);
    ear.add(ball(FUR, [0, 0.21, 0], [0.082, 0.25, 0.054]));
    ear.add(ball(PINK, [0, 0.215, 0.034], [0.046, 0.19, 0.03]));
    ear.rotation.z = -s * 0.2;
    head.add(ear);
    return ear;
  });

  // 귀 옆 꽃 장식
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    head.add(
      ball(PINK, [0.19 + Math.cos(a) * 0.034, 0.215 + Math.sin(a) * 0.034, 0.13], [0.027, 0.027, 0.016])
    );
  }
  head.add(ball(0xffd76a, [0.19, 0.215, 0.145], [0.018, 0.018, 0.012]));
  root.add(head);

  const body = animalBody(FUR, 0xffe9e4);
  root.add(body);

  // 민트 케이프 + 흰 테두리 + 분홍 리본
  const cape = mesh(
    lathe([[0.178, 0.792], [0.152, 0.838], [0.118, 0.872], [0.082, 0.897]], 28),
    clay(DRESS, THREE.DoubleSide)
  );
  cape.scale.z = 0.9;
  body.add(cape);
  body.add(ring(WHITE, 0.178, 0.016, [0, 0.792, 0], [1, 0.9, 1]));
  body.add(ball(PINK, [0, 0.8, 0.17], [0.027, 0.027, 0.022]));
  for (const s of [-1, 1]) {
    body.add(ball(PINK, [s * 0.056, 0.808, 0.163], [0.055, 0.035, 0.02], [0, s * 0.2, s * 0.35]));
    body.add(
      tube([[s * 0.01, 0.785, 0.176], [s * 0.036, 0.738, 0.19], [s * 0.05, 0.692, 0.196]], 0.014, PINK, 1, 10, 6)
    );
  }

  const tail = new THREE.Group();
  tail.position.set(0, 0.37, -0.19);
  tail.add(ball(FUR, [0, 0, -0.04], [0.108, 0.108, 0.098]));
  root.add(tail);

  const arms = buildArms(root, FUR, FUR, PINK);
  const legs = buildLegs(root, FUR, FUR, PINK);

  return finish(root, { headGroup: head, ears, tail, body, blink, arms, legs });
}

export function animateRabbit(model, time) {
  model.blink(time);
  model.headGroup.position.y = ANIMAL_SIZE.headCenterY + Math.sin(time * 2.2) * 0.006;
  model.ears[0].rotation.z = 0.2 + Math.sin(time * 3) * 0.06;
  model.ears[1].rotation.z = -0.2 - Math.sin(time * 3 + 0.5) * 0.06;
  // 기쁨 반응(꼬리 흔들기) 종료 후 기본 각도로 복귀
  if (model.tail && model.tail.rotation.y !== 0) {
    model.tail.rotation.y = 0;
  }
}

// ---------- 여우 주민 (폭시) ----------
function foxTail(fur, tip) {
  const geo = lathe(
    [
      [0.001, 0],
      [0.05, 0.025],
      [0.095, 0.1],
      [0.13, 0.2],
      [0.125, 0.28],
      [0.088, 0.35],
      [0.045, 0.4],
      [0.001, 0.43]
    ],
    24
  );
  const pos = geo.attributes.position;
  const colors = [];
  const a = new THREE.Color(fur);
  const b = new THREE.Color(tip);
  for (let i = 0; i < pos.count; i++) {
    const c = pos.getY(i) > 0.29 ? b : a;
    colors.push(c.r, c.g, c.b);
  }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  return mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.65, metalness: 0 }));
}

function foxEar(s, fur, inner, dark) {
  const ear = new THREE.Group();
  ear.add(mesh(lathe([[0.092, 0], [0.082, 0.06], [0.058, 0.125], [0.04, 0.16]], 20), clay(fur), [0, 0, 0], [1, 1, 0.6]));
  ear.add(
    mesh(lathe([[0.041, 0.158], [0.027, 0.19], [0.012, 0.208], [0.001, 0.212]], 20), clay(dark), [0, 0, 0], [1, 1, 0.6])
  );
  ear.add(ball(inner, [0, 0.07, 0.047], [0.043, 0.072, 0.014]));
  ear.position.set(s * 0.17, 0.205, -0.01);
  ear.rotation.z = -s * 0.38;
  return ear;
}

export function buildFoxToy() {
  const FUR = 0xee8f5a;
  const CREAM = 0xfff6ea;
  const DARK = 0x5a342a;
  const SCARF = 0x6faa8c;
  const BAG = 0x8a5a44;
  const SOLE = 0x4e3027;

  const root = new THREE.Group();
  const { head, blink } = makeHead(FUR, 'fox');
  head.add(ball(CREAM, [0, -0.082, 0.236], [0.098, 0.064, 0.078])); // 주둥이
  head.add(ball(DARK, [0, -0.052, 0.31], [0.032, 0.024, 0.022])); // 코
  head.add(tube([[0, -0.07, 0.314], [0, -0.092, 0.314]], 0.0045, DARK, 1, 6, 6));
  for (const s of [-1, 1]) {
    head.add(
      tube([[0, -0.092, 0.314], [s * 0.018, -0.106, 0.308], [s * 0.038, -0.096, 0.296]], 0.0045, DARK, 1, 6, 6)
    );
  }
  const ears = [-1, 1].map((s) => {
    const e = foxEar(s, FUR, CREAM, DARK);
    head.add(e);
    return e;
  });
  root.add(head);

  const body = animalBody(FUR, CREAM);
  root.add(body);

  // 초록 목도리
  body.add(ring(SCARF, 0.103, 0.043, [0, 0.862, 0], [1, 0.92, 1]));
  body.add(ball(SCARF, [0.06, 0.835, 0.14], [0.048, 0.042, 0.034]));
  body.add(
    tube([[0.062, 0.825, 0.145], [0.085, 0.755, 0.17], [0.088, 0.68, 0.18]], 0.031, SCARF, 1.15, 12, 8)
  );

  // 크로스백
  body.add(
    tube(
      [[-0.9, 0.82], [-0.35, 0.71], [0.25, 0.6], [0.8, 0.5], [1.2, 0.45]].map(([p, y]) => onBody(p, y, 0.012)),
      0.013,
      SOLE,
      1,
      14,
      6
    )
  );
  body.add(
    tube(
      [[-2.2, 0.82], [-2.9, 0.71], [-3.6, 0.6], [-4.3, 0.5], [-5.08, 0.45]].map(([p, y]) => onBody(p, y, 0.012)),
      0.013,
      SOLE,
      1,
      14,
      6
    )
  );
  const bag = new THREE.Group();
  bag.position.set(...onBody(1.0, 0.41, 0.03));
  bag.rotation.y = 0.9;
  bag.add(ball(BAG, [0, 0, 0], [0.082, 0.072, 0.045]));
  bag.add(ball(SOLE, [0, 0.03, 0.012], [0.086, 0.044, 0.037]));
  bag.add(ball(0xe6b45c, [0, 0.006, 0.048], [0.014, 0.014, 0.01]));
  body.add(bag);

  // 풍성한 여우 꼬리
  const tail = new THREE.Group();
  tail.position.set(0, 0.34, -0.13);
  const swing = new THREE.Group();
  swing.rotation.y = 0.62;
  const t = foxTail(FUR, CREAM);
  t.rotation.x = -0.98;
  t.scale.set(1.5, 1.45, 1.5);
  swing.add(t);
  tail.add(swing);
  root.add(tail);

  const arms = buildArms(root, FUR, DARK, 0xc98a7a);
  const legs = buildLegs(root, FUR, DARK, 0xc98a7a);

  return finish(root, { headGroup: head, ears, tail, body, blink, arms, legs });
}

export function animateFox(model, time) {
  model.blink(time + 1.7);
  model.headGroup.position.y = ANIMAL_SIZE.headCenterY + Math.sin(time * 2.2) * 0.006;
  model.tail.rotation.y = Math.sin(time * 2.5) * 0.25;
  model.tail.rotation.z = Math.cos(time * 2.5) * 0.1;
}
