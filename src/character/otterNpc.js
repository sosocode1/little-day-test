// LITTLE DAY 수달 NPC 모델 (시안 A: 부두 경비원 '달이')
// design/chibiOtter.js 시안 A의 비율·색감·소품(남색 경비원 모자, 호루라기, 조개껍데기)을 유지하면서
// 게임 실행과 저사양 환경에 맞춰 폴리곤·텍스처 해상도를 가볍게 최적화했습니다.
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
const capsule = (color, r, len, pos) => mesh(new THREE.CapsuleGeometry(r, len, 6, 12), clay(color), pos);
const ring = (color, R, r, pos, scale = [1, 1, 1]) =>
  mesh(new THREE.TorusGeometry(R, r, 8, 24), clay(color), pos, scale, [Math.PI / 2, 0, 0]);
const lathe = (pts, seg = 28) => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), seg);

function tube(points, radius, color, tip = 1, seg = 16, rad = 8) {
  const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)));
  const geo = new THREE.TubeGeometry(curve, seg, radius, rad, false);
  const pos = geo.attributes.position;
  const v = new THREE.Vector3();
  const c = new THREE.Vector3();
  for (let i = 0; i <= seg; i++) {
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

// 플레이어(약 1.5m)와 비슷하거나 살짝 큰 비율 유지
export const OTTER_SIZE = {
  headCenterY: 1.14,
  head: [0.336, 0.278, 0.29],
  headScale: 1.08,
  rootScale: 1.05
};

// 얼굴 텍스처: 갈색 털 + 크림색 볼/턱, 점 눈 + 볼터치 (512x256으로 가볍게 생성)
function otterFace(fur, cream, closed) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const g = c.getContext('2d');
  g.scale(0.5, 0.5);

  g.fillStyle = hex(fur);
  g.fillRect(0, 0, 1024, 512);

  // 크림색 얼굴 아래쪽
  g.fillStyle = hex(cream);
  g.beginPath();
  g.moveTo(330, 300);
  g.bezierCurveTo(400, 262, 470, 268, 512, 300);
  g.bezierCurveTo(554, 268, 624, 262, 694, 300);
  g.bezierCurveTo(690, 420, 610, 512, 512, 512);
  g.bezierCurveTo(414, 512, 334, 420, 330, 300);
  g.fill();

  // 이마의 살짝 진한 털
  const top = g.createRadialGradient(512, 150, 10, 512, 150, 170);
  top.addColorStop(0, 'rgba(70,40,25,0.22)');
  top.addColorStop(1, 'rgba(70,40,25,0)');
  g.fillStyle = top;
  g.fillRect(300, 0, 424, 300);

  for (const s of [-1, 1]) {
    g.save();
    g.translate(512 + s * 118, 330);
    g.scale(1.25, 1);
    const b = g.createRadialGradient(0, 0, 2, 0, 0, 36);
    b.addColorStop(0, 'rgba(255,112,118,0.55)');
    b.addColorStop(0.6, 'rgba(255,128,130,0.25)');
    b.addColorStop(1, 'rgba(255,140,140,0)');
    g.fillStyle = b;
    g.beginPath();
    g.arc(0, 0, 36, 0, Math.PI * 2);
    g.fill();
    g.restore();

    const x = 512 + s * 72;
    const y = 280;
    g.lineCap = 'round';
    if (closed) {
      g.strokeStyle = '#24140f';
      g.lineWidth = 5;
      g.beginPath();
      g.moveTo(x - 12, y);
      g.quadraticCurveTo(x, y + 7, x + 12, y);
      g.stroke();
    } else {
      g.fillStyle = '#24140f';
      g.beginPath();
      g.ellipse(x, y, 13, 16, 0, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = '#fff';
      g.beginPath();
      g.arc(x - 4, y - 6, 4, 0, Math.PI * 2);
      g.fill();
    }
  }

  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 2;
  return t;
}

function makeHead(fur, cream, dark) {
  const head = new THREE.Group();
  head.position.y = OTTER_SIZE.headCenterY;
  head.scale.setScalar(OTTER_SIZE.headScale);

  const open = otterFace(fur, cream, false);
  const shut = otterFace(fur, cream, true);
  const mat = new THREE.MeshStandardMaterial({ map: open, roughness: 0.65, metalness: 0 });
  head.add(mesh(new THREE.SphereGeometry(1, 32, 24, -Math.PI / 2), mat, [0, 0, 0], OTTER_SIZE.head));

  // 통통한 주둥이(수염 패드) + 넓적한 코
  for (const s of [-1, 1]) {
    head.add(ball(cream, [s * 0.042, -0.088, 0.252], [0.054, 0.042, 0.046]));
  }
  head.add(ball(dark, [0, -0.052, 0.292], [0.036, 0.022, 0.02]));
  head.add(ball(0x6b4a3e, [0, -0.046, 0.304], [0.012, 0.006, 0.006]));
  head.add(tube([[0, -0.072, 0.298], [0, -0.088, 0.296]], 0.004, dark, 1, 6, 6));

  // 수염
  for (const s of [-1, 1]) {
    for (const k of [-1, 0, 1]) {
      head.add(
        tube(
          [
            [s * 0.07, -0.082 + k * 0.012, 0.27],
            [s * 0.13, -0.078 + k * 0.024, 0.262],
            [s * 0.18, -0.07 + k * 0.036, 0.235]
          ],
          0.0028,
          0x5c4034,
          1,
          8,
          6
        )
      );
    }
  }

  // 작고 동그란 귀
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

// 통통한 아트토이 몸통
const BODY_PTS = [
  [0.13, 0.23],
  [0.21, 0.3],
  [0.238, 0.42],
  [0.218, 0.55],
  [0.172, 0.68],
  [0.142, 0.79],
  [0.11, 0.86],
  [0.07, 0.89]
];
const DEPTH = 0.86;
const SMOOTH = new THREE.SplineCurve(BODY_PTS.map(([r, y]) => new THREE.Vector2(r, y)))
  .getPoints(24)
  .map((v) => [v.x, v.y]);

function radiusAt(y) {
  for (let i = 1; i < SMOOTH.length; i++) {
    const [r0, y0] = SMOOTH[i - 1];
    const [r1, y1] = SMOOTH[i];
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
  const torso = mesh(lathe([[0.001, 0.22], ...SMOOTH, [0.001, 0.895]], 32), clay(fur));
  torso.scale.z = DEPTH;
  g.add(torso);
  g.add(
    surface(
      14,
      14,
      (u, v) => {
        const y = 0.265 + v * 0.5;
        const half = 0.9 * Math.sqrt(Math.max(0, 1 - ((v - 0.5) * 2) ** 2));
        return onBody((u - 0.5) * 2 * half, y, 0.004);
      },
      belly
    )
  );
  return g;
}

function buildArms(group, fur, paw, pad) {
  return [-1, 1].map((s) => {
    const a = new THREE.Group();
    a.position.set(s * 0.145, 0.755, 0.005);
    a.rotation.z = s * 0.52;
    a.add(tube([[0, 0, 0], [s * 0.012, -0.095, 0], [s * 0.004, -0.185, 0.012]], 0.062, fur, 1.1, 12, 8));
    a.add(ball(paw, [s * 0.003, -0.215, 0.015], [0.071, 0.074, 0.068]));
    a.add(ball(pad, [-s * 0.012, -0.228, 0.079], [0.028, 0.025, 0.008]));
    group.add(a);
    return a;
  });
}

function buildLegs(group, fur, paw, pad) {
  for (const s of [-1, 1]) {
    const l = new THREE.Group();
    l.position.set(s * 0.115, 0.3, 0.005);
    l.add(capsule(fur, 0.09, 0.07, [0, -0.11, 0]));
    l.add(ball(paw, [s * 0.006, -0.225, 0.045], [0.118, 0.075, 0.145]));
    for (const k of [-1.5, -0.5, 0.5, 1.5]) {
      l.add(
        ball(
          pad,
          [s * 0.006 + k * 0.036, -0.222 - Math.abs(k) * 0.004, 0.182 - Math.abs(k) * 0.012],
          [0.016, 0.02, 0.01]
        )
      );
    }
    group.add(l);
  }
}

function buildTail(fur) {
  const t = new THREE.Group();
  t.position.set(0, 0.34, -0.16);
  t.add(
    tube(
      [
        [0, 0, 0],
        [0, -0.1, -0.12],
        [0.02, -0.2, -0.24],
        [0.06, -0.24, -0.36],
        [0.1, -0.21, -0.45]
      ],
      0.1,
      fur,
      0.4,
      16,
      8
    )
  );
  return t;
}

function buildScallop(color, rib) {
  const g = new THREE.Group();
  const fan = mesh(new THREE.CircleGeometry(0.075, 14, Math.PI * 0.18, Math.PI * 0.64), clay(color, THREE.DoubleSide));
  g.add(fan);
  for (let i = 0; i < 5; i++) {
    const a = Math.PI * (0.25 + i * 0.125);
    g.add(tube([[0, 0.004, 0.004], [Math.cos(a) * 0.068, Math.sin(a) * 0.068, 0.006]], 0.005, rib, 1, 6, 6));
  }
  g.add(ball(color, [0, 0.004, 0], [0.022, 0.014, 0.01]));
  return g;
}

const FUR = {
  fur: 0x8e5b3e,
  cream: 0xf4e2c8,
  dark: 0x3e261c,
  paw: 0x5e3a2a,
  pad: 0xc9917c
};

// 시안 A: 부두 경비원 수달 (남색 모자 + 빨간 끈 호루라기 + 조개껍데기)
export function buildOtterGuardModel() {
  const NAVY = 0x3c5778;
  const GOLD = 0xf0c25a;
  const WHITE = 0xfffaf2;

  const root = new THREE.Group();
  const { head, ears, blink } = makeHead(FUR.fur, FUR.cream, FUR.dark);
  root.add(head);

  const body = otterBody(FUR.fur, FUR.cream);
  root.add(body);

  const tail = buildTail(FUR.fur);
  root.add(tail);

  const [, aR] = buildArms(root, FUR.fur, FUR.paw, FUR.pad);
  buildLegs(root, FUR.fur, FUR.paw, FUR.pad);

  // 작은 남색 경비원 모자 + 흰 띠 + 금색 배지
  const cap = new THREE.Group();
  cap.position.set(0, 0.235, 0);
  cap.rotation.x = -0.12;
  cap.rotation.z = 0.12;
  cap.add(mesh(lathe([[0.001, 0], [0.15, 0], [0.165, 0.06], [0.17, 0.1], [0.001, 0.1]], 24), clay(NAVY)));
  cap.add(ring(WHITE, 0.152, 0.014, [0, 0.025, 0]));
  cap.add(
    mesh(
      new THREE.CylinderGeometry(0.13, 0.13, 0.014, 20, 1, false, -Math.PI / 2, Math.PI),
      clay(0x2a3c55),
      [0, 0.008, 0.06],
      [1, 1, 1.05]
    )
  );
  cap.add(ball(GOLD, [0, 0.07, 0.165], [0.028, 0.028, 0.01]));
  head.add(cap);

  // 빨간 호루라기 끈 + 금색 호루라기
  body.add(
    tube([onBody(-1.1, 0.87, 0.01), onBody(-0.6, 0.76, 0.012), onBody(-0.15, 0.66, 0.014), [0, 0.645, 0.2]], 0.008, 0xe86a5a, 1, 12, 6)
  );
  body.add(
    tube([onBody(1.1, 0.87, 0.01), onBody(0.6, 0.76, 0.012), onBody(0.15, 0.66, 0.014), [0, 0.645, 0.2]], 0.008, 0xe86a5a, 1, 12, 6)
  );
  const whistle = new THREE.Group();
  whistle.position.set(0, 0.6, 0.215);
  whistle.rotation.z = 0.4;
  whistle.add(ball(GOLD, [0, 0, 0], [0.034, 0.034, 0.03]));
  whistle.add(
    mesh(new THREE.CylinderGeometry(0.016, 0.018, 0.06, 12), clay(GOLD), [0.032, 0.02, 0], [1, 1, 1], [0, 0, -1.2])
  );
  body.add(whistle);

  // 오른손에 쥔 조개껍데기
  aR.rotation.x = -0.75;
  aR.rotation.z = 0.25;
  const shell = buildScallop(0xffc8b8, 0xf29a8a);
  shell.position.set(-0.01, -0.29, 0.07);
  shell.rotation.set(0.75, 0, -0.25);
  shell.scale.setScalar(1.7);
  aR.add(shell);

  root.scale.setScalar(OTTER_SIZE.rootScale);
  root.traverse((o) => {
    if (o.isMesh) o.castShadow = true;
  });

  return { root, headGroup: head, ears, tail, blink, body };
}

export function animateOtterGuard(model, time) {
  model.blink(time);
  model.headGroup.position.y = OTTER_SIZE.headCenterY + Math.sin(time * 2.2) * 0.006;
  model.tail.rotation.y = Math.sin(time * 2.0) * 0.22;
}
