// LITTLE DAY 여자 플레이어 캐릭터 (시안 3 기준 — 1단계 기본 코디: 민트 가든)
// - design/chibiLooks.js 의 좌표·크기·색상 수치를 기준으로 삼고, 삼각형 수를 ~6만 안팎으로 최적화
// - 걷기, 눈 깜빡임, 표정 6종, 화장대(헤어/머리색/피부색/눈색), 옷장(의상/신발/모자/헤어핀), 세이브 호환 지원
import * as THREE from 'three';
import { createDotFaceTextureSet } from './faceTexture.js';

export const CHIBI_SIZE = {
  headCenterY: 1.16,
  head: [0.288, 0.270, 0.276],
  shoulder: [0.14, 0.83],
  hip: [0.09, 0.47],
  armRadius: 0.056,
  legRadius: 0.062,
  hair: [0.318, 0.306, 0.306],
};

// 1단계 기본 코디: 민트 가든 (garden) — 2단계에서 navy / berry 추가 확장 가능
export const CHIBI_LOOKS = {
  garden: {
    name: '민트 가든',
    hair: 0x7a4a33,
    top: 0x5f9c89,
    trim: 0xfffaf0,
    bottom: 0xfbeec4,
    sock: 0xfffaf3,
    shoes: 0x8a4f3d,
    sole: 0x55302a,
    bangs: 'sweep',
    length: -0.46,
  },
};

const DEFAULT_SKIN = 0xffe3d3;
const DEFAULT_EYE = 0x2b1a16;
const LEGACY_FEMALE_HAIR = 0x6b4432;
const LEGACY_FEMALE_EYE = 0x523225;

// 모양은 유지하면서 삼각형 수를 6만 안팎으로 맞춘 공유 지오메트리/헬퍼
const sphere = new THREE.SphereGeometry(1, 20, 14);
const mats = new Map();

function clay(color, side = THREE.FrontSide) {
  const key = `${color}_${side}`;
  if (!mats.has(key)) {
    mats.set(key, new THREE.MeshStandardMaterial({ color, roughness: 0.55, side }));
  }
  return mats.get(key);
}

function makeMesh(geo, mat, pos = [0, 0, 0], scale = [1, 1, 1], rot = [0, 0, 0]) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(...pos);
  m.scale.set(...scale);
  m.rotation.set(...rot);
  return m;
}

const ball = (color, pos, scale, rot) => makeMesh(sphere, clay(color), pos, scale, rot);
const capsule = (color, r, len, pos) =>
  makeMesh(new THREE.CapsuleGeometry(r, len, 6, 16), clay(color), pos);
const ring = (color, R, r, pos, scale = [1, 1, 1]) =>
  makeMesh(new THREE.TorusGeometry(R, r, 8, 28), clay(color), pos, scale, [Math.PI / 2, 0, 0]);
const lathe = (pts, phiStart = 0, phiLength = Math.PI * 2, seg = 40) =>
  new THREE.LatheGeometry(
    pts.map(([r, y]) => new THREE.Vector2(r, y)),
    seg,
    phiStart,
    phiLength
  );

function tube(points, radius, color, tip = 1, seg = 24, rad = 10) {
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
  g.add(makeMesh(geo, clay(color)));
  for (const [t, k] of [[0, 1], [1, tip]]) {
    const p = curve.getPointAt(t);
    g.add(ball(color, [p.x, p.y, p.z], [radius * k, radius * k, radius * k]));
  }
  return g;
}

function surface(nu, nv, fn) {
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
  return geo;
}

const smooth = THREE.MathUtils.smoothstep;
const lerp = THREE.MathUtils.lerp;

// ---------- 머리카락 (시안 3 hairCap 기반 + 화장대 숏컷 호환) ----------
function hairLine(spec, phi) {
  const a = Math.abs(phi);
  let bang;
  if (spec.bangs === 'sweep') {
    bang =
      lerp(0.165, 0.062, smooth(phi, -0.55, 0.75)) +
      0.05 * Math.exp(-(((phi + 0.38) / 0.12) ** 2));
  } else if (spec.bangs === 'round') {
    bang = 0.055 + 0.035 * Math.cos(phi * 2.2);
  } else {
    bang = 0.072 + 0.008 * Math.abs(Math.sin(phi * 13));
  }
  const side = lerp(bang, 0.035, smooth(a, 0.8, 1.15));
  return lerp(side, spec.length, smooth(a, 1.74, 2.06));
}

function hairPoint(spec, phi, v, grow = 1) {
  const [rx, ry, rz] = CHIBI_SIZE.hair;
  const edge = hairLine(spec, phi);
  const dome = (Math.PI / 2) * ry;
  const len = dome + Math.max(0, -edge);
  let y;
  let h;
  if (edge >= 0 || v * len <= dome) {
    const theta =
      edge >= 0 ? v * Math.acos(Math.min(1, edge / ry)) : ((v * len) / dome) * (Math.PI / 2);
    y = Math.cos(theta) * ry;
    h = Math.sin(theta);
  } else {
    y = -(v * len - dome);
    const d = -y / -spec.length;
    h = 1 + 0.09 * Math.sin(Math.PI * Math.min(1, d)) - 0.13 * smooth(d, 0.72, 1);
    if (spec.bangs === 'sweep' && spec.wave !== false) {
      h += 0.04 * Math.sin(-y * 38) * smooth(d, 0.3, 0.6);
    }
  }
  const groove = 1 + 0.006 * Math.cos(phi * 24) * smooth(v, 0.2, 0.7);
  return [
    Math.sin(phi) * h * rx * grow * groove,
    y * grow,
    Math.cos(phi) * h * rz * grow * groove,
  ];
}

function buildHairCap(hairColor, hairStyle) {
  const isShort = hairStyle === 'tufty' || hairStyle === 'shortBob';
  const spec = isShort
    ? { bangs: 'round', length: -0.18, wave: false }
    : { bangs: 'sweep', length: CHIBI_LOOKS.garden.length, wave: true };

  const g = new THREE.Group();
  g.name = 'hair';

  const capGeo = surface(120, 34, (u, v) => hairPoint(spec, -Math.PI + u * Math.PI * 2, v));
  g.add(makeMesh(capGeo, clay(hairColor, THREE.DoubleSide)));

  const edge = [];
  const edgePts = 140;
  for (let i = 0; i < edgePts; i++) {
    edge.push(new THREE.Vector3(...hairPoint(spec, -Math.PI + (i / edgePts) * Math.PI * 2, 1, 0.988)));
  }
  const edgeGeo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(edge, true), 200, 0.011, 6, true);
  g.add(makeMesh(edgeGeo, clay(hairColor)));
  return g;
}

// ---------- 머리 장식 / 액세서리 ----------
function buildBow(color, size = 1) {
  const g = new THREE.Group();
  g.add(ball(color, [0, 0, 0], [0.032, 0.034, 0.03]));
  for (const s of [-1, 1]) {
    g.add(ball(color, [s * 0.075, 0.018, 0], [0.074, 0.048, 0.028], [0, 0, s * 0.32]));
    g.add(
      tube(
        [
          [s * 0.012, -0.015, 0],
          [s * 0.045, -0.07, 0.004],
          [s * 0.062, -0.135, 0],
        ],
        0.022,
        color,
        1.15,
        16,
        8
      )
    );
  }
  g.scale.setScalar(size);
  return g;
}

function buildGardenHeadDecor() {
  const g = new THREE.Group();
  g.name = 'defaultHeadDecor';
  const b = buildBow(0xf6a5b4, 1.35);
  b.position.set(-0.17, 0.262, -0.06);
  b.rotation.set(-0.25, -0.25, 0.5);
  g.add(b);
  return g;
}

function buildChibiBeret(color, ribbonColor = null) {
  const g = new THREE.Group();
  g.add(ball(color, [0, 0.02, 0], [0.285, 0.118, 0.275]));
  g.add(ring(color, 0.215, 0.028, [0, -0.052, 0]));
  g.add(capsule(color, 0.018, 0.03, [0, 0.142, 0]));
  if (ribbonColor != null) {
    const rib = buildBow(ribbonColor, 0.45);
    rib.position.set(0.20, 0.025, 0.165);
    rib.rotation.set(-0.1, 0.72, -0.18);
    g.add(rib);
  }
  g.position.set(0.055, 0.26, -0.045);
  g.rotation.set(-0.16, 0, -0.22);
  return g;
}

function buildClayFlower(petalColor = 0xf8efe0, centerColor = 0xf0b84c, scale = 1) {
  const g = new THREE.Group();
  const pMat = clay(petalColor);
  const cMat = clay(centerColor);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 + Math.PI * 0.1;
    g.add(
      makeMesh(
        sphere,
        pMat,
        [Math.cos(a) * 0.022, Math.sin(a) * 0.022, 0],
        [0.018, 0.020, 0.010],
        [0, 0, a]
      )
    );
  }
  g.add(makeMesh(sphere, cMat, [0, 0, 0.008], [0.015, 0.015, 0.010]));
  g.scale.setScalar(scale);
  return g;
}

function buildClayBrooch(mainColor = 0xa8c8ff, goldColor = 0xffe680, scale = 1.4) {
  const g = new THREE.Group();
  const mMat = clay(goldColor);
  const gemMat = clay(mainColor);
  const starMat = clay(0xfff6cf);
  const points = 7;
  for (let i = 0; i < points; i++) {
    const t = (i / (points - 1)) * Math.PI * 0.85 - Math.PI * 0.42;
    const r = 0.025;
    const x = Math.cos(t) * r - 0.010;
    const y = Math.sin(t) * r;
    const s = 0.012 * Math.cos(t * 0.95);
    g.add(makeMesh(sphere, mMat, [x, y, 0], [s, s, s * 1.3]));
  }
  g.add(makeMesh(sphere, gemMat, [0.006, 0.002, 0.008], [0.011, 0.011, 0.009]));
  g.add(makeMesh(sphere, starMat, [0.016, 0.012, 0.005], [0.006, 0.006, 0.006]));
  g.scale.setScalar(scale);
  return g;
}

// ---------- 몸통 프로파일 & 치마 ----------
const PROFILE = [
  [0.142, 0.535],
  [0.15, 0.565],
  [0.132, 0.64],
  [0.138, 0.74],
  [0.14, 0.80],
  [0.116, 0.855],
  [0.065, 0.882],
];
const FULL_TORSO_PTS = [[0.001, 0.535], ...PROFILE, [0.001, 0.885]];

function radiusAt(y) {
  for (let i = 1; i < PROFILE.length; i++) {
    const [r0, y0] = PROFILE[i - 1];
    const [r1, y1] = PROFILE[i];
    if (y <= y1) return lerp(r0, r1, THREE.MathUtils.clamp((y - y0) / (y1 - y0), 0, 1));
  }
  return PROFILE[PROFILE.length - 1][0];
}

const onBody = (phi, y, lift = 0.004) => [
  Math.sin(phi) * (radiusAt(y) + lift),
  y,
  Math.cos(phi) * (radiusAt(y) + lift),
];

const patch = (color, y0, y1, half) =>
  makeMesh(
    surface(14, 10, (u, v) => {
      const y = lerp(y0, y1, v);
      return onBody((u - 0.5) * 2 * half(v), y);
    }),
    clay(color, THREE.DoubleSide)
  );

function stripeTexture(base, stripe) {
  const c = document.createElement('canvas');
  c.width = 4;
  c.height = 64;
  const x = c.getContext('2d');
  x.fillStyle = '#' + base.toString(16).padStart(6, '0');
  x.fillRect(0, 0, 4, 64);
  x.fillStyle = '#' + stripe.toString(16).padStart(6, '0');
  x.fillRect(0, 7, 4, 5);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function buildSkirt(profile, material, pleats, depth) {
  const geo = lathe(profile, 0, Math.PI * 2, 108);
  const pos = geo.attributes.position;
  const top = profile[0][1];
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const k = 1 + depth * Math.cos(Math.atan2(x, z) * pleats) * smooth(top - y, 0.02, 0.18);
    pos.setXYZ(i, x * k, y, z * k * 0.86);
  }
  geo.computeVertexNormals();
  return makeMesh(geo, material);
}

// ---------- 기본 코디(민트 가든) + 옷장 의상(원피스 / 멜빵바지) ----------
function buildGardenOutfit(look) {
  const torsoPart = new THREE.Group();
  torsoPart.name = 'gardenTorso';

  torsoPart.add(makeMesh(lathe(FULL_TORSO_PTS, 0, Math.PI * 2, 44), clay(look.top)));
  torsoPart.add(patch(look.trim, 0.745, 0.875, (v) => 0.68 * v + 0.01));
  for (const s of [-1, 1]) {
    torsoPart.add(
      ball(
        look.trim,
        onBody(s * 0.36, 0.855, 0.006),
        [0.052, 0.027, 0.016],
        [-0.35, s * 0.36, s * -0.45]
      )
    );
    torsoPart.add(
      tube(
        [onBody(0, 0.742, 0.007), onBody(s * 0.36, 0.80, 0.007), onBody(s * 0.62, 0.85, 0.006)],
        0.008,
        look.top,
        1,
        14,
        7
      )
    );
  }
  torsoPart.add(ball(0xf6a5b4, onBody(0, 0.83, 0.014), [0.022, 0.02, 0.015]));
  for (const y of [0.60, 0.655, 0.71]) {
    torsoPart.add(ball(0xe6b45c, onBody(0, y, 0.006), [0.014, 0.014, 0.012]));
  }
  torsoPart.add(ring(look.top, 0.146, 0.016, [0, 0.55, 0]));
  const c = onBody(0.55, 0.75, 0.012);
  torsoPart.add(ball(0xe8556a, c, [0.022, 0.025, 0.014]));
  torsoPart.add(ball(0x8fcf72, [c[0], c[1] + 0.025, c[2]], [0.02, 0.008, 0.012]));

  // 크림색 바탕(#fbeec4) + 민트 줄무늬(#5f9c89) 플리츠 치마
  const bodyPart = new THREE.Group();
  bodyPart.name = 'gardenSkirt';
  const skirtMat = new THREE.MeshStandardMaterial({
    map: stripeTexture(look.bottom, look.top),
    roughness: 0.65,
    side: THREE.DoubleSide,
  });
  bodyPart.add(
    buildSkirt(
      [
        [0.137, 0.555],
        [0.17, 0.50],
        [0.208, 0.42],
        [0.238, 0.345],
      ],
      skirtMat,
      18,
      0.065
    )
  );
  bodyPart.add(ring(look.top, 0.139, 0.014, [0, 0.553, 0], [1, 0.82, 1]));

  return { torsoPart, bodyPart };
}

function buildWardrobeDressOutfit(colors) {
  const topCol = colors.top ?? 0xffd9d3;
  const bottomCol = colors.bottom ?? 0xffe9e2;
  const trimCol = colors.trim ?? 0xfffaf2;
  const accentCol = colors.accent ?? 0xffa0b8;

  const torsoPart = new THREE.Group();
  torsoPart.name = 'wardrobeDressTorso';
  torsoPart.add(makeMesh(lathe(FULL_TORSO_PTS, 0, Math.PI * 2, 40), clay(topCol)));
  torsoPart.add(ring(trimCol, 0.072, 0.014, [0, 0.878, 0]));
  for (const s of [-1, 1]) {
    torsoPart.add(
      ball(
        trimCol,
        onBody(s * 0.34, 0.855, 0.006),
        [0.050, 0.024, 0.015],
        [-0.32, s * 0.34, s * -0.42]
      )
    );
  }
  const rib = buildBow(accentCol, 0.62);
  rib.position.set(...onBody(0, 0.815, 0.018));
  torsoPart.add(rib);

  const bodyPart = new THREE.Group();
  bodyPart.name = 'wardrobeDressSkirt';
  const skirtMat = new THREE.MeshStandardMaterial({
    color: bottomCol,
    roughness: 0.62,
    side: THREE.DoubleSide,
  });
  bodyPart.add(
    buildSkirt(
      [
        [0.138, 0.56],
        [0.176, 0.495],
        [0.218, 0.41],
        [0.246, 0.335],
      ],
      skirtMat,
      14,
      0.05
    )
  );
  bodyPart.add(ring(accentCol, 0.141, 0.014, [0, 0.556, 0], [1, 0.82, 1]));
  bodyPart.add(ring(trimCol, 0.242, 0.009, [0, 0.34, 0], [1, 0.86, 1]));

  return { torsoPart, bodyPart };
}

function buildWardrobePantsOutfit(colors) {
  const topCol = colors.top ?? 0xfff6ea;
  const bottomCol = colors.bottom ?? 0x7ca1d4;
  const accentCol = colors.accent ?? 0xffbd59;

  const torsoPart = new THREE.Group();
  torsoPart.name = 'wardrobePantsTorso';
  torsoPart.add(makeMesh(lathe(FULL_TORSO_PTS, 0, Math.PI * 2, 40), clay(topCol)));
  torsoPart.add(ring(topCol, 0.070, 0.014, [0, 0.878, 0]));

  const bib = [
    [0.001, 0.532],
    ...PROFILE.slice(0, 3).map(([r, y]) => [r + 0.006, y]),
    [0.144, 0.745],
    [0.001, 0.745],
  ];
  torsoPart.add(makeMesh(lathe(bib, 0, Math.PI * 2, 40), clay(bottomCol)));
  for (const s of [-1, 1]) {
    for (const z of [1, -1]) {
      const f = (phi) => (z > 0 ? phi : Math.PI - phi);
      torsoPart.add(
        tube(
          [
            onBody(f(s * 0.62), 0.74, 0.006),
            onBody(f(s * 0.7), 0.81, 0.008),
            onBody(f(s * 0.95), 0.862, 0.006),
          ],
          0.018,
          bottomCol,
          1,
          12,
          7
        )
      );
    }
    torsoPart.add(ball(accentCol, onBody(s * 0.54, 0.745, 0.016), [0.015, 0.015, 0.011]));
  }

  const bodyPart = new THREE.Group();
  bodyPart.name = 'wardrobePantsPelvis';
  bodyPart.add(ball(bottomCol, [0, 0.495, 0], [0.155, 0.115, 0.128]));
  bodyPart.add(ring(bottomCol, 0.141, 0.014, [0, 0.552, 0], [1, 0.82, 1]));

  return { torsoPart, bodyPart };
}

// ---------- 팔 / 다리 / 신발 ----------
function buildArm(s, look, skinColor) {
  const pivot = new THREE.Group();
  pivot.name = s < 0 ? 'armL' : 'armR';
  pivot.position.set(s * CHIBI_SIZE.shoulder[0], CHIBI_SIZE.shoulder[1], 0);
  pivot.rotation.z = s * 0.29;

  // 기본 민트 가디건 긴팔 소매
  const longSleeve = new THREE.Group();
  longSleeve.add(
    tube(
      [
        [0, 0, 0],
        [s * 0.012, -0.12, -0.004],
        [s * 0.004, -0.245, 0.006],
      ],
      CHIBI_SIZE.armRadius,
      look.top,
      1.12,
      20,
      10
    )
  );
  longSleeve.add(ring(look.top, 0.044, 0.023, [s * 0.004, -0.265, 0.006]));
  pivot.add(longSleeve);

  // 옷장 반팔 의상(원피스/멜빵)용 소매 + 피부 팔뚝 (기본 숨김)
  const shortSleeve = new THREE.Group();
  shortSleeve.visible = false;
  const puff = ball(look.top, [s * 0.008, -0.055, 0], [0.072, 0.082, 0.070]);
  const cuff = ring(look.trim, 0.052, 0.012, [s * 0.009, -0.115, -0.002]);
  const forearm = tube(
    [
      [s * 0.010, -0.11, -0.002],
      [s * 0.004, -0.265, 0.006],
    ],
    0.044,
    skinColor,
    0.92,
    12,
    8
  );
  shortSleeve.add(puff, cuff, forearm);
  pivot.add(shortSleeve);

  const hand = ball(skinColor, [0, -0.325, 0.008], [0.054, 0.064, 0.054]);
  const thumb = ball(skinColor, [-s * 0.04, -0.308, 0.036], [0.022, 0.032, 0.022]);
  pivot.add(hand, thumb);

  return { pivot, longSleeve, shortSleeve, puff, cuff, forearm, hand, thumb };
}

function buildLeg(s, look, skinColor, kneeMat) {
  const pivot = new THREE.Group();
  pivot.name = s < 0 ? 'legL' : 'legR';
  pivot.position.set(s * CHIBI_SIZE.hip[0], CHIBI_SIZE.hip[1], 0);

  const thigh = capsule(skinColor, CHIBI_SIZE.legRadius, 0.17, [0, -0.11, 0]);
  const kneeBlush = makeMesh(sphere, kneeMat, [0, -0.13, CHIBI_SIZE.legRadius - 0.004], [0.03, 0.03, 0.007]);
  pivot.add(thigh, kneeBlush);

  // 양말 (garden 로우 삭스 + 민트 2줄 밴드)
  const sockGroup = new THREE.Group();
  const sockTop = -0.165;
  sockGroup.add(
    makeMesh(
      new THREE.CylinderGeometry(0.071, 0.069, sockTop + 0.40, 24),
      clay(look.sock),
      [0, (sockTop - 0.40) / 2, 0]
    )
  );
  sockGroup.add(ring(look.sock, 0.068, 0.012, [0, sockTop, 0]));
  for (const y of [-0.19, -0.215]) {
    sockGroup.add(ring(look.top, 0.07, 0.0055, [0, y, 0]));
  }
  pivot.add(sockGroup);

  // 옷장 멜빵바지 착용 시 종아리 바지 (기본 숨김)
  const pantsShin = makeMesh(
    new THREE.CylinderGeometry(0.069, 0.066, 0.25, 20),
    clay(0x7ca1d4),
    [0, -0.275, 0]
  );
  pantsShin.visible = false;
  pivot.add(pantsShin);

  // 메리제인 로우 슈즈 (garden 원본)
  const shoeBody = ball(look.shoes, [0, -0.405, 0.028], [0.087, 0.058, 0.112]);
  const sole = makeMesh(
    new THREE.CylinderGeometry(1, 0.95, 1, 24),
    clay(look.sole),
    [0, -0.455, 0.026],
    [0.085, 0.028, 0.11]
  );
  const strap = tube(
    [
      [-0.062, -0.382, 0.062],
      [0, -0.35, 0.078],
      [0.062, -0.382, 0.062],
    ],
    0.012,
    look.shoes,
    1,
    16,
    8
  );
  pivot.add(shoeBody, sole, strap);

  return { pivot, thigh, kneeBlush, sockGroup, pantsShin, shoeBody, sole, strap };
}

// =========================================================================
// 여자 플레이어 캐릭터 생성기 (기존 createCharacter 와 동일 API 유지)
// =========================================================================
export function createFemaleChibi(lookKey = 'garden') {
  const look = CHIBI_LOOKS[lookKey] || CHIBI_LOOKS.garden;

  const state = {
    skin: DEFAULT_SKIN,
    hair: look.hair,
    hairAccent: look.hair,
    eyeColor: DEFAULT_EYE,
    eyeStyle: 'round',
    expression: 'smile',
    hairStyle: 'longWave',
    outfit: 'daily',
    hatVisible: true,
    bagVisible: false,
    shoes: look.shoes,
    sole: look.sole,
    lashes: true,
  };

  const root = new THREE.Group();
  root.name = 'character-female';

  const body = new THREE.Group();
  root.add(body);

  // 1. 머리 + 점 눈 얼굴 + 귀/귀걸이 + 머리카락 + 기본 큰 분홍 리본
  const head = new THREE.Group();
  head.name = 'head';
  head.position.y = CHIBI_SIZE.headCenterY;
  head.scale.setScalar(1.06);

  let faceTextures = createDotFaceTextureSet({
    skin: state.skin,
    eyeColor: state.eyeColor,
    eyeStyle: state.eyeStyle,
    expression: state.expression,
    lashes: state.lashes,
  });

  const headMat = new THREE.MeshStandardMaterial({ map: faceTextures.open, roughness: 0.62 });
  const headMesh = makeMesh(
    new THREE.SphereGeometry(1, 48, 36, -Math.PI / 2),
    headMat,
    [0, 0, 0],
    CHIBI_SIZE.head
  );
  headMesh.name = 'headBase';
  head.add(headMesh);

  const face = new THREE.Group();
  face.name = 'face';
  const nose = ball(0xf7928c, [0, -0.052, 0.276], [0.025, 0.022, 0.022]);
  face.add(nose);

  const earOuters = [];
  for (const s of [-1, 1]) {
    const outer = ball(state.skin, [s * 0.292, -0.045, 0.0], [0.04, 0.056, 0.032]);
    const inner = ball(0xf7b6a8, [s * 0.318, -0.047, 0.014], [0.016, 0.027, 0.012]);
    const earring = ball(0xe6b45c, [s * 0.322, -0.093, 0.016], [0.017, 0.017, 0.017]);
    face.add(outer, inner, earring);
    earOuters.push(outer);
  }
  head.add(face);

  let hairGroup = buildHairCap(state.hair, state.hairStyle);
  head.add(hairGroup);

  const defaultDecor = buildGardenHeadDecor();
  head.add(defaultDecor);

  // 장착 소켓 슬롯 (머리, 등)
  const slots = {
    head: new THREE.Group(),
    back: new THREE.Group(),
  };
  slots.head.name = 'slot_head';
  slots.back.name = 'slot_back';
  head.add(slots.head);

  body.add(head);

  // 2. 목
  const neck = makeMesh(
    new THREE.CylinderGeometry(0.058, 0.066, 0.09, 24),
    clay(state.skin),
    [0, 0.875, 0]
  );
  neck.name = 'neck';
  body.add(neck);

  // 3. 몸통 & 의상 컨테이너 (기본: 민트 가든)
  const torso = new THREE.Group();
  torso.name = 'torso';
  torso.scale.z = 0.8;
  body.add(torso);

  slots.back.position.set(0, 0.72, -0.145);
  body.add(slots.back);

  const gardenOutfit = buildGardenOutfit(look);
  torso.add(gardenOutfit.torsoPart);
  body.add(gardenOutfit.bodyPart);

  let customTorsoOutfit = null;
  let customBodyOutfit = null;

  // 4. 팔 & 다리
  const arms = [-1, 1].map((s) => {
    const a = buildArm(s, look, state.skin);
    body.add(a.pivot);
    return a;
  });

  const kneeMat = new THREE.MeshBasicMaterial({ color: 0xff8f8f, transparent: true, opacity: 0.2 });
  const legs = [-1, 1].map((s) => {
    const l = buildLeg(s, look, state.skin, kneeMat);
    root.add(l.pivot);
    return l;
  });

  function applyShadows(target) {
    target.traverse((o) => {
      if (o.isMesh && o.material !== kneeMat) {
        o.castShadow = true;
        o.receiveShadow = true;
      }
    });
  }
  applyShadows(root);

  let t = 0;
  let walk = 0;
  let blinkTimer = 3.2;
  let blinkDuration = 0;

  const equippedSlots = { head: null, back: null, outfit: null, shoes: null };
  let equippedHeadIsHat = false;
  let currentOutfitMode = 'garden';

  function clearGroup(g) {
    while (g.children.length > 0) {
      g.remove(g.children[0]);
    }
  }

  function syncHeadDecor() {
    defaultDecor.visible = Boolean(state.hatVisible) && !equippedHeadIsHat;
  }

  function refreshFaceTextures() {
    const prev = faceTextures;
    faceTextures = createDotFaceTextureSet({
      skin: state.skin,
      eyeColor: state.eyeColor,
      eyeStyle: state.eyeStyle,
      expression: state.expression,
      lashes: state.lashes,
    });
    headMat.map = blinkDuration > 0 ? faceTextures.closed : faceTextures.open;
    headMat.needsUpdate = true;
    prev.dispose();
  }

  function rebuildHair() {
    head.remove(hairGroup);
    hairGroup = buildHairCap(state.hair, state.hairStyle);
    applyShadows(hairGroup);
    head.add(hairGroup);
    parts.hair = hairGroup;
  }

  function setGroupMaterial(g, mat) {
    g.traverse((o) => {
      if (o.isMesh) o.material = mat;
    });
  }

  function applySkinColor(skinHex) {
    const skinMat = clay(skinHex);
    neck.material = skinMat;
    for (const e of earOuters) e.material = skinMat;
    for (const a of arms) {
      a.hand.material = skinMat;
      a.thumb.material = skinMat;
      setGroupMaterial(a.forearm, skinMat);
    }
    if (currentOutfitMode !== 'pants') {
      for (const l of legs) {
        l.thigh.material = skinMat;
      }
    }
  }

  function clearCustomOutfit() {
    if (customTorsoOutfit) {
      torso.remove(customTorsoOutfit);
      customTorsoOutfit = null;
    }
    if (customBodyOutfit) {
      body.remove(customBodyOutfit);
      customBodyOutfit = null;
    }
  }

  function applyOutfit(mode, colors = {}) {
    currentOutfitMode = mode;
    clearCustomOutfit();

    const isGarden = mode === 'garden';
    const isPants = mode === 'pants';

    gardenOutfit.torsoPart.visible = isGarden;
    gardenOutfit.bodyPart.visible = isGarden;

    if (!isGarden) {
      const built = isPants ? buildWardrobePantsOutfit(colors) : buildWardrobeDressOutfit(colors);
      customTorsoOutfit = built.torsoPart;
      customBodyOutfit = built.bodyPart;
      applyShadows(customTorsoOutfit);
      applyShadows(customBodyOutfit);
      torso.add(customTorsoOutfit);
      body.add(customBodyOutfit);
    }

    const topCol = colors.top ?? look.top;
    const trimCol = isPants ? topCol : (colors.trim ?? look.trim);
    for (const a of arms) {
      a.longSleeve.visible = isGarden;
      a.shortSleeve.visible = !isGarden;
      if (!isGarden) {
        a.puff.material = clay(topCol);
        a.cuff.material = clay(trimCol);
      }
    }

    const pantsMat = clay(colors.bottom ?? 0x7ca1d4);
    const skinMat = clay(state.skin);
    for (const l of legs) {
      l.thigh.material = isPants ? pantsMat : skinMat;
      l.kneeBlush.visible = !isPants;
      l.sockGroup.visible = !isPants;
      l.pantsShin.visible = isPants;
      if (isPants) {
        l.pantsShin.material = pantsMat;
      }
    }
  }

  function applyShoeColors({ main, sole }) {
    const shoeMat = clay(main);
    const soleMat = clay(sole);
    for (const l of legs) {
      l.shoeBody.material = shoeMat;
      l.sole.material = soleMat;
      setGroupMaterial(l.strap, shoeMat);
    }
  }

  // 새 두상(SIZE.hair)과 큰 분홍 리본([-0.17, 0.262, -0.06])에 파묻히거나 겹치지 않게 정렬된 액세서리
  function buildAccessoryMesh(item) {
    if (item.modelType === 'beret' || item.id === 'mint_ribbon_beret') {
      const beret = buildChibiBeret(
        (item.colors && item.colors.main) || 0xb5e2cd,
        (item.colors && item.colors.ribbon) || 0xfff6ea
      );
      beret.name = `accessory_${item.id}`;
      applyShadows(beret);
      return beret;
    }

    if (item.modelType === 'sunflower' || item.id === 'sunflower_clip') {
      const sf = buildClayFlower(
        (item.colors && item.colors.petal) || 0xffce42,
        (item.colors && item.colors.center) || 0x7c4932,
        1.5
      );
      sf.name = `accessory_${item.id}`;
      sf.position.set(0.248, 0.125, 0.222);
      sf.rotation.set(-0.22, 0.72, -0.18);
      applyShadows(sf);
      return sf;
    }

    if (item.modelType === 'flower_pin' || item.id === 'pink_flower_pin') {
      const pin = buildClayFlower(
        (item.colors && item.colors.petal) || 0xff7597,
        (item.colors && item.colors.center) || 0xffe070,
        1.42
      );
      pin.name = `accessory_${item.id}`;
      pin.position.set(-0.248, 0.118, 0.224);
      pin.rotation.set(-0.22, -0.72, 0.18);
      applyShadows(pin);
      return pin;
    }

    if (item.modelType === 'moonflower' || item.id === 'moonflower') {
      const pin = buildClayFlower(
        (item.colors && item.colors.petal) || 0x82b4ff,
        (item.colors && item.colors.center) || 0xf0f4ff,
        1.45
      );
      pin.name = `accessory_${item.id}`;
      pin.position.set(-0.248, 0.118, 0.224);
      pin.rotation.set(-0.22, -0.72, 0.18);
      applyShadows(pin);
      return pin;
    }

    if (item.modelType === 'moonlight_brooch' || item.id === 'moonlight_brooch') {
      const brooch = buildClayBrooch(
        (item.colors && item.colors.main) || 0xa8c8ff,
        (item.colors && item.colors.gold) || 0xffe680,
        1.45
      );
      brooch.name = `accessory_${item.id}`;
      brooch.position.set(-0.248, 0.118, 0.224);
      brooch.rotation.set(-0.22, -0.72, 0.18);
      applyShadows(brooch);
      return brooch;
    }

    return null;
  }

  const parts = {
    body,
    torso,
    head,
    hair: hairGroup,
    face,
    hat: defaultDecor,
    bag: null,
    armL: arms[0].pivot,
    armR: arms[1].pivot,
    legL: legs[0].pivot,
    legR: legs[1].pivot,
    slots,
  };

  return {
    root,
    parts,

    equipAccessory(item) {
      if (!item) return false;
      const slotType = item.type || 'head';

      if (slotType === 'head') {
        clearGroup(slots.head);
        const mesh = buildAccessoryMesh(item);
        if (mesh) {
          equippedHeadIsHat = item.modelType === 'beret' || item.modelType === 'hat';
          slots.head.add(mesh);
          equippedSlots.head = item.id;
          syncHeadDecor();
          return true;
        }
        return false;
      }

      if (slotType === 'outfit') {
        const mode = item.outfitType === 'pants' ? 'pants' : 'dress';
        applyOutfit(mode, item.colors || {});
        equippedSlots.outfit = item.id;
        return true;
      }

      if (slotType === 'shoes') {
        applyShoeColors({
          main: (item.colors && item.colors.main) || state.shoes,
          sole: (item.colors && item.colors.sole) || state.sole,
        });
        equippedSlots.shoes = item.id;
        return true;
      }

      if (slotType === 'back') {
        clearGroup(slots.back);
        const mesh = buildAccessoryMesh(item);
        if (mesh) {
          slots.back.add(mesh);
          equippedSlots.back = item.id;
          return true;
        }
        return false;
      }

      return false;
    },

    unequipAccessory(slotType = 'head') {
      if (slotType === 'head') {
        clearGroup(slots.head);
        equippedHeadIsHat = false;
        equippedSlots.head = null;
        syncHeadDecor();
        return true;
      }

      if (slotType === 'outfit') {
        applyOutfit('garden', {});
        equippedSlots.outfit = null;
        return true;
      }

      if (slotType === 'shoes') {
        applyShoeColors({ main: state.shoes, sole: state.sole });
        equippedSlots.shoes = null;
        return true;
      }

      if (slotType === 'back') {
        clearGroup(slots.back);
        equippedSlots.back = null;
        return true;
      }

      return false;
    },

    getEquippedAccessory(slotType = 'head') {
      return equippedSlots[slotType] || null;
    },

    setAppearance(options = {}) {
      let hairChanged = false;
      let faceChanged = false;

      if (options.hairStyle && options.hairStyle !== state.hairStyle) {
        const mapped = options.hairStyle === 'bobBuns' ? 'longWave' : options.hairStyle;
        if (mapped !== state.hairStyle) {
          state.hairStyle = mapped;
          hairChanged = true;
        }
      }

      if (options.hairColor !== undefined) {
        // 기존 여자 세이브 기본값(0x6b4432)은 새 기본(0x7a4a33)으로 표시
        const nextHair = options.hairColor === LEGACY_FEMALE_HAIR ? look.hair : options.hairColor;
        if (nextHair !== state.hair) {
          state.hair = nextHair;
          state.hairAccent = options.hairAccent && options.hairColor !== LEGACY_FEMALE_HAIR
            ? options.hairAccent
            : nextHair;
          hairChanged = true;
        }
      }

      if (hairChanged) {
        rebuildHair();
      }

      if (options.skinColor !== undefined && options.skinColor !== state.skin) {
        state.skin = options.skinColor;
        applySkinColor(state.skin);
        faceChanged = true;
      }

      if (options.eyeColor !== undefined) {
        // 기존 여자 세이브 기본값(0x523225)은 새 기본(#2b1a16)으로 표시
        const nextEye = options.eyeColor === LEGACY_FEMALE_EYE ? DEFAULT_EYE : options.eyeColor;
        if (nextEye !== state.eyeColor) {
          state.eyeColor = nextEye;
          faceChanged = true;
        }
      }

      if (options.eyeStyle && options.eyeStyle !== state.eyeStyle) {
        state.eyeStyle = options.eyeStyle;
        faceChanged = true;
      }

      if (options.expression && options.expression !== state.expression) {
        state.expression = options.expression;
        faceChanged = true;
      }

      if (options.hatVisible !== undefined) {
        state.hatVisible = Boolean(options.hatVisible);
        syncHeadDecor();
      }

      if (options.bagVisible !== undefined) {
        state.bagVisible = Boolean(options.bagVisible);
      }

      if (faceChanged) {
        refreshFaceTextures();
      }

      return true;
    },

    getAppearance() {
      return { ...state };
    },

    equipFlowerPin() {
      return this.equipAccessory({
        id: 'pink_flower_pin',
        type: 'head',
        modelType: 'flower_pin',
        colors: { petal: 0xff6b8b, center: 0xffe070, leaf: 0x8ec89a },
      });
    },

    update(dt, moving) {
      t += dt;
      walk += ((moving ? 1 : 0) - walk) * (1 - Math.exp(-10 * dt));

      // 자연스러운 눈 깜빡임 (3.5 ~ 5.5초 주기)
      if (blinkDuration > 0) {
        blinkDuration -= dt;
        if (blinkDuration <= 0) {
          headMat.map = faceTextures.open;
          headMat.needsUpdate = true;
        }
      } else {
        blinkTimer -= dt;
        if (blinkTimer <= 0) {
          blinkDuration = 0.13;
          blinkTimer = 3.5 + Math.random() * 2.0;
          headMat.map = faceTextures.closed;
          headMat.needsUpdate = true;
        }
      }

      const swing = Math.sin(t * 9.2) * walk;
      legs[0].pivot.rotation.x = swing * 0.55;
      legs[1].pivot.rotation.x = -swing * 0.55;
      arms[0].pivot.rotation.x = -swing * 0.55;
      arms[1].pivot.rotation.x = swing * 0.55;
      body.position.y = Math.abs(Math.sin(t * 9.2)) * 0.025 * walk + Math.sin(t * 2.2) * 0.004 * (1 - walk);
    },
  };
}
