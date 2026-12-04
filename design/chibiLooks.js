// LITTLE DAY 캐릭터 시안 3 — 여자 코디 3종 (몸과 얼굴은 시안 2와 같음)
// 좌표: y가 위, 발바닥 = 0, 정면 = +z
import * as THREE from 'three';

export const SIZE = {
  headCenterY: 1.16,
  head: [0.288, 0.270, 0.276],  // 머리 반지름 [x, y, z]
  shoulder: [0.14, 0.83],
  hip: [0.09, 0.47],
  armRadius: 0.056,
  legRadius: 0.062,
  hair: [0.318, 0.306, 0.306],
};

// 코디별 색
export const LOOKS = {
  navy:   { name: '네이비 트위드', hair: 0xb99a7c, top: 0x2f3a5c, trim: 0xf4ead9, bottom: 0x2f3a5c, sock: 0xf4ead9, shoes: 0x2b3350, sole: 0x1d2236, bangs: 'blunt', length: -0.52 },
  garden: { name: '민트 가든',     hair: 0x7a4a33, top: 0x5f9c89, trim: 0xfffaf0, bottom: 0xfbeec4, sock: 0xfffaf3, shoes: 0x8a4f3d, sole: 0x55302a, bangs: 'sweep', length: -0.46 },
  berry:  { name: '베리 원피스',   hair: 0x2f2227, top: 0xfff7ee, trim: 0x5b3556, bottom: 0xc25a75, sock: 0xfff1ea, shoes: 0x6b2f45, sole: 0x3e1f2c, bangs: 'round', length: -0.48 },
};
const SKIN = 0xffe3d3;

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
const lathe = (pts, phiStart = 0, phiLength = Math.PI * 2, seg = 48) =>
  new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), seg, phiStart, phiLength);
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
function surface(nu, nv, fn) {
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
  return geo;
}
const smooth = THREE.MathUtils.smoothstep;
const lerp = THREE.MathUtils.lerp;

// ---------- 얼굴: 점 눈 + 넓은 볼터치 + 작은 입 (캔버스 그림) ----------
function faceTexture(skin, closed, female) {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 512;
  const g = c.getContext('2d');
  g.fillStyle = '#' + skin.toString(16).padStart(6, '0'); g.fillRect(0, 0, 1024, 512);
  for (const s of [-1, 1]) {
    g.save(); g.translate(512 + s * 108, 322); g.scale(1.25, 1);
    const b = g.createRadialGradient(0, 0, 2, 0, 0, 40);
    b.addColorStop(0, 'rgba(255,112,118,0.62)'); b.addColorStop(0.6, 'rgba(255,128,130,0.3)'); b.addColorStop(1, 'rgba(255,140,140,0)');
    g.fillStyle = b; g.beginPath(); g.arc(0, 0, 40, 0, 7); g.fill(); g.restore();
    const x = 512 + s * 66, y = 291;
    g.lineCap = 'round';
    if (closed) {
      g.strokeStyle = '#2b1a16'; g.lineWidth = 5; g.beginPath(); g.moveTo(x - 12, y); g.quadraticCurveTo(x, y + 7, x + 12, y); g.stroke();
    } else {
      g.fillStyle = '#2b1a16'; g.beginPath(); g.ellipse(x, y, 13, 16, 0, 0, 7); g.fill();
      g.fillStyle = '#fff'; g.beginPath(); g.arc(x - 4, y - 6, 4, 0, 7); g.fill();
      if (female) { g.strokeStyle = '#2b1a16'; g.lineWidth = 3.6; g.beginPath(); g.moveTo(x + s * 9, y - 8); g.lineTo(x + s * 18, y - 14); g.stroke(); }
    }
  }
  g.strokeStyle = '#c4605e'; g.lineWidth = 5; g.lineCap = 'round';
  g.beginPath(); g.moveTo(498, 342); g.quadraticCurveTo(512, 355, 526, 342); g.stroke();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}

// ---------- 머리카락 ----------
function hairLine(look, phi) {
  const a = Math.abs(phi);
  let bang;
  if (look.bangs === 'sweep') {                       // 옆으로 넘긴 앞머리
    bang = lerp(0.165, 0.062, smooth(phi, -0.55, 0.75)) + 0.05 * Math.exp(-(((phi + 0.38) / 0.12) ** 2));
  } else if (look.bangs === 'round') {                // 동그랗게 내린 앞머리
    bang = 0.055 + 0.035 * Math.cos(phi * 2.2);
  } else {                                            // 일자 앞머리
    bang = 0.072 + 0.008 * Math.abs(Math.sin(phi * 13));
  }
  const side = lerp(bang, 0.035, smooth(a, 0.8, 1.15));
  return lerp(side, look.length, smooth(a, 1.74, 2.06));
}
function hairPoint(look, phi, v, grow = 1) {
  const [rx, ry, rz] = SIZE.hair;
  const edge = hairLine(look, phi);
  const dome = (Math.PI / 2) * ry, len = dome + Math.max(0, -edge);
  let y, h;
  if (edge >= 0 || v * len <= dome) {
    const theta = edge >= 0 ? v * Math.acos(Math.min(1, edge / ry)) : ((v * len) / dome) * (Math.PI / 2);
    y = Math.cos(theta) * ry; h = Math.sin(theta);
  } else {
    y = -(v * len - dome);
    const d = -y / -look.length;
    h = 1 + 0.09 * Math.sin(Math.PI * Math.min(1, d)) - 0.13 * smooth(d, 0.72, 1);
    if (look.bangs === 'sweep') h += 0.04 * Math.sin(-y * 38) * smooth(d, 0.3, 0.6);   // 끝 웨이브
  }
  const groove = 1 + 0.006 * Math.cos(phi * 24) * smooth(v, 0.2, 0.7);
  return [Math.sin(phi) * h * rx * grow * groove, y * grow, Math.cos(phi) * h * rz * grow * groove];
}
function hairCap(look) {
  const g = new THREE.Group();
  g.add(mesh(surface(180, 48, (u, v) => hairPoint(look, -Math.PI + u * Math.PI * 2, v)), clay(look.hair, THREE.DoubleSide)));
  const edge = [];
  for (let i = 0; i < 200; i++) edge.push(new THREE.Vector3(...hairPoint(look, -Math.PI + (i / 200) * Math.PI * 2, 1, 0.988)));
  g.add(mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(edge, true), 400, 0.011, 8, true), clay(look.hair)));
  return g;
}

// ---------- 머리 장식 ----------
function bow(color, size = 1) {
  const g = new THREE.Group();
  g.add(ball(color, [0, 0, 0], [0.032, 0.034, 0.03]));
  for (const s of [-1, 1]) {
    g.add(ball(color, [s * 0.075, 0.018, 0], [0.074, 0.048, 0.028], [0, 0, s * 0.32]));
    g.add(tube([[s * 0.012, -0.015, 0], [s * 0.045, -0.07, 0.004], [s * 0.062, -0.135, 0]], 0.022, color, 1.15));
  }
  g.scale.setScalar(size);
  return g;
}
function headDecor(key, look) {
  const g = new THREE.Group();
  if (key === 'navy') {                                  // 머리띠 + 작은 리본
    const z = 0.045, k = Math.sqrt(1 - (z / SIZE.hair[2]) ** 2);
    const pts = [];
    for (let i = 0; i <= 12; i++) {
      const a = -1.55 + (i / 12) * 3.1;
      pts.push([Math.sin(a) * 0.327 * k, Math.cos(a) * 0.316 * k, z]);
    }
    g.add(tube(pts, 0.019, look.top));
    const b = bow(0xf2a9b8, 0.52); b.position.set(0.17, 0.275, 0.07); b.rotation.set(-0.2, 0, -0.55); g.add(b);
  } else if (key === 'garden') {                         // 큰 분홍 리본
    const b = bow(0xf6a5b4, 1.35); b.position.set(-0.17, 0.262, -0.06); b.rotation.set(-0.25, -0.25, 0.5); g.add(b);
  } else {                                               // 베리색 베레모 + 방울
    const h = beret(0xa83c5c); h.add(ball(0xfff1ea, [0.0, 0.175, 0], [0.042, 0.042, 0.042])); g.add(h);
  }
  return g;
}
function beret(color) {
  const g = new THREE.Group();
  g.add(ball(color, [0, 0.02, 0], [0.285, 0.118, 0.275]));
  g.add(ring(color, 0.215, 0.028, [0, -0.052, 0]));
  g.add(capsule(color, 0.018, 0.03, [0, 0.142, 0]));
  g.position.set(0.055, 0.26, -0.045);
  g.rotation.set(-0.16, 0, -0.22);
  return g;
}

// ---------- 치마 ----------
function stripeTexture(base, stripe) {
  const c = document.createElement('canvas'); c.width = 4; c.height = 64;
  const x = c.getContext('2d');
  x.fillStyle = '#' + base.toString(16).padStart(6, '0'); x.fillRect(0, 0, 4, 64);
  x.fillStyle = '#' + stripe.toString(16).padStart(6, '0'); x.fillRect(0, 7, 4, 5);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
function skirt(profile, material, pleats, depth) {
  const geo = lathe(profile, 0, Math.PI * 2, 144);
  const pos = geo.attributes.position;
  const top = profile[0][1];
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    const k = 1 + depth * Math.cos(Math.atan2(x, z) * pleats) * smooth(top - y, 0.02, 0.18);
    pos.setXYZ(i, x * k, y, z * k * 0.86);
  }
  geo.computeVertexNormals();
  return mesh(geo, material);
}

// 몸통 둘레 계산 (장식을 옷 표면에 붙일 때 사용)
const PROFILE = [[0.142, 0.535], [0.15, 0.565], [0.132, 0.64], [0.138, 0.74], [0.14, 0.80], [0.116, 0.855], [0.065, 0.882]];
function radiusAt(y) {
  for (let i = 1; i < PROFILE.length; i++) {
    const [r0, y0] = PROFILE[i - 1], [r1, y1] = PROFILE[i];
    if (y <= y1) return lerp(r0, r1, THREE.MathUtils.clamp((y - y0) / (y1 - y0), 0, 1));
  }
  return PROFILE.at(-1)[0];
}
const onBody = (phi, y, lift = 0.004) => [Math.sin(phi) * (radiusAt(y) + lift), y, Math.cos(phi) * (radiusAt(y) + lift)];
const patch = (color, y0, y1, half) => mesh(surface(16, 12, (u, v) => {
  const y = lerp(y0, y1, v);
  return onBody((u - 0.5) * 2 * half(v), y);
}), clay(color, THREE.DoubleSide));

function outfit(key, look, torso, body) {
  const full = [[0.001, 0.535], ...PROFILE, [0.001, 0.885]];
  if (key === 'navy') {
    torso.add(mesh(lathe(full, 0, Math.PI * 2, 64), clay(look.top)));
    torso.add(patch(look.trim, 0.80, 0.874, (v) => 0.55 * v + 0.02));                 // 안쪽 이너
    torso.add(ring(look.trim, 0.143, 0.011, [0, 0.60, 0]));                           // 재킷 밑단
    torso.add(ring(look.trim, 0.076, 0.012, [0, 0.878, 0]));
    torso.add(tube([0.60, 0.68, 0.74, 0.80].map((y) => onBody(0, y, 0.006)), 0.007, look.trim));
    for (const y of [0.635, 0.68, 0.725, 0.77]) torso.add(ball(0xfffdf8, onBody(0.12, y, 0.009), [0.012, 0.012, 0.012]));
    for (const s of [-1, 1]) {
      torso.add(tube([-0.9, -0.65, -0.4].map((p) => onBody(s * -p, 0.685, 0.006)), 0.008, look.trim));   // 주머니
      torso.add(tube([onBody(0, 0.80, 0.008), onBody(s * 0.3, 0.838, 0.01), onBody(s * 0.55, 0.865, 0.008)], 0.01, look.trim));  // 카라
    }
    const m = new THREE.MeshStandardMaterial({ color: look.bottom, roughness: 0.6, side: THREE.DoubleSide });
    body.add(skirt([[0.136, 0.575], [0.17, 0.51], [0.208, 0.43], [0.232, 0.355]], m, 10, 0.045));
  } else if (key === 'garden') {
    torso.add(mesh(lathe(full, 0, Math.PI * 2, 64), clay(look.top)));
    torso.add(patch(look.trim, 0.745, 0.875, (v) => 0.68 * v + 0.01));                // V넥 블라우스
    for (const s of [-1, 1]) {
      torso.add(ball(look.trim, onBody(s * 0.36, 0.855, 0.006), [0.052, 0.027, 0.016], [-0.35, s * 0.36, s * -0.45]));  // 둥근 카라
      torso.add(tube([onBody(0, 0.742, 0.007), onBody(s * 0.36, 0.80, 0.007), onBody(s * 0.62, 0.85, 0.006)], 0.008, look.top));
    }
    torso.add(ball(0xf6a5b4, onBody(0, 0.83, 0.014), [0.022, 0.02, 0.015]));
    for (const y of [0.60, 0.655, 0.71]) torso.add(ball(0xe6b45c, onBody(0, y, 0.006), [0.014, 0.014, 0.012]));
    torso.add(ring(look.top, 0.146, 0.016, [0, 0.55, 0]));
    const c = onBody(0.55, 0.75, 0.012);                                               // 딸기 브로치
    torso.add(ball(0xe8556a, c, [0.022, 0.025, 0.014]));
    torso.add(ball(0x8fcf72, [c[0], c[1] + 0.025, c[2]], [0.02, 0.008, 0.012]));
    const m = new THREE.MeshStandardMaterial({ map: stripeTexture(look.bottom, look.top), roughness: 0.65, side: THREE.DoubleSide });
    body.add(skirt([[0.137, 0.555], [0.17, 0.50], [0.208, 0.42], [0.238, 0.345]], m, 18, 0.065));
    body.add(ring(look.top, 0.139, 0.014, [0, 0.553, 0], [1, 0.82, 1]));
  } else {
    torso.add(mesh(lathe(full, 0, Math.PI * 2, 64), clay(look.top)));                  // 블라우스
    const bib = [[0.001, 0.532], ...PROFILE.slice(0, 3).map(([r, y]) => [r + 0.006, y]), [0.144, 0.745], [0.001, 0.745]];
    torso.add(mesh(lathe(bib, 0, Math.PI * 2, 64), clay(look.bottom)));
    for (const s of [-1, 1]) for (const z of [1, -1]) {                                // 어깨끈
      const f = (phi) => (z > 0 ? phi : Math.PI - phi);
      torso.add(tube([onBody(f(s * 0.62), 0.74, 0.006), onBody(f(s * 0.7), 0.81, 0.008), onBody(f(s * 0.95), 0.862, 0.006)], 0.019, look.bottom));
    }
    torso.add(ring(look.top, 0.07, 0.017, [0, 0.88, 0]));
    const b = bow(look.trim, 0.82); b.position.set(...onBody(0, 0.80, 0.028)); torso.add(b);
    for (const y of [0.60, 0.66]) torso.add(ball(0xf3d9a0, onBody(0, y, 0.011), [0.013, 0.013, 0.011]));
    const m = new THREE.MeshStandardMaterial({ color: look.bottom, roughness: 0.6, side: THREE.DoubleSide });
    body.add(skirt([[0.139, 0.56], [0.175, 0.49], [0.215, 0.41], [0.242, 0.33]], m, 12, 0.05));
    body.add(ring(look.trim, 0.141, 0.012, [0, 0.558, 0], [1, 0.82, 1]));
  }
}

function sleeve(key, look, s, pivot) {
  pivot.add(tube([[0, 0, 0], [s * 0.012, -0.12, -0.004], [s * 0.004, -0.245, 0.006]], SIZE.armRadius, look.top, 1.12));
  if (key === 'berry') {
    pivot.add(ball(look.top, [s * 0.008, -0.045, 0], [0.083, 0.092, 0.08]));           // 퍼프 소매
    pivot.add(ball(look.top, [s * 0.006, -0.215, 0.005], [0.073, 0.066, 0.072]));
    pivot.add(ring(look.top, 0.043, 0.02, [s * 0.004, -0.27, 0.006]));
  } else {
    pivot.add(ring(look.top, 0.044, 0.023, [s * 0.004, -0.265, 0.006]));
    if (key === 'navy') pivot.add(ring(look.trim, 0.062, 0.009, [s * 0.004, -0.243, 0.006]));
  }
}

function footwear(key, look, pivot) {
  const tall = key === 'berry';
  const low = key === 'garden';
  const sockTop = low ? -0.165 : tall ? -0.2 : -0.215;
  pivot.add(mesh(new THREE.CylinderGeometry(0.071, 0.069, sockTop + 0.40, 32), clay(look.sock), [0, (sockTop - 0.40) / 2, 0]));
  pivot.add(ring(look.sock, 0.068, 0.012, [0, sockTop, 0]));
  if (low) {
    for (const y of [-0.19, -0.215]) pivot.add(ring(look.top, 0.07, 0.0055, [0, y, 0]));
  } else {
    const top = tall ? -0.25 : -0.31;
    pivot.add(mesh(new THREE.CylinderGeometry(0.081, 0.076, top + 0.41, 32), clay(look.shoes), [0, (top - 0.41) / 2, 0]));
    pivot.add(ring(look.shoes, 0.075, 0.015, [0, top, 0]));
    const laces = tall ? [-0.275, -0.31, -0.345, -0.38] : [-0.34, -0.375];
    for (const y of laces) pivot.add(ball(tall ? 0xffe9df : look.trim, [0, y, 0.08], [0.034, 0.006, 0.006]));
  }
  pivot.add(ball(look.shoes, [0, -0.405, 0.028], [0.087, 0.058, 0.112]));
  pivot.add(mesh(new THREE.CylinderGeometry(1, 0.95, 1, 32), clay(look.sole), [0, -0.455, 0.026], [0.085, 0.028, 0.11]));
  if (low) pivot.add(tube([[-0.062, -0.382, 0.062], [0, -0.35, 0.078], [0.062, -0.382, 0.062]], 0.012, look.shoes));
}

export function createChibi(key = 'navy') {
  const look = LOOKS[key];
  const root = new THREE.Group();
  const body = new THREE.Group(); root.add(body);

  const head = new THREE.Group(); head.position.y = SIZE.headCenterY; head.scale.setScalar(1.06);
  const open = faceTexture(SKIN, false, true), shut = faceTexture(SKIN, true, true);
  const headMat = new THREE.MeshStandardMaterial({ map: open, roughness: 0.62 });
  head.add(mesh(new THREE.SphereGeometry(1, 64, 48, -Math.PI / 2), headMat, [0, 0, 0], SIZE.head));
  head.add(ball(0xf7928c, [0, -0.052, 0.276], [0.025, 0.022, 0.022]));
  for (const s of [-1, 1]) {
    head.add(ball(SKIN, [s * 0.292, -0.045, 0.0], [0.04, 0.056, 0.032]));
    head.add(ball(0xf7b6a8, [s * 0.318, -0.047, 0.014], [0.016, 0.027, 0.012]));
    const pearl = key === 'navy' ? 0xfffdf8 : key === 'garden' ? 0xe6b45c : 0xf6d0d8;   // 귀걸이
    head.add(ball(pearl, [s * 0.322, -0.093, 0.016], [0.017, 0.017, 0.017]));
  }
  head.add(hairCap(look));
  head.add(headDecor(key, look));
  body.add(head);
  body.add(mesh(new THREE.CylinderGeometry(0.058, 0.066, 0.09, 32), clay(SKIN), [0, 0.875, 0]));

  const torso = new THREE.Group(); torso.scale.z = 0.8;
  outfit(key, look, torso, body);
  body.add(torso);

  const arms = [-1, 1].map((s) => {
    const pivot = new THREE.Group();
    pivot.position.set(s * SIZE.shoulder[0], SIZE.shoulder[1], 0);
    pivot.rotation.z = s * 0.29;
    sleeve(key, look, s, pivot);
    pivot.add(ball(SKIN, [0, -0.325, 0.008], [0.054, 0.064, 0.054]));
    pivot.add(ball(SKIN, [-s * 0.04, -0.308, 0.036], [0.022, 0.032, 0.022]));
    body.add(pivot);
    return pivot;
  });

  const knee = new THREE.MeshBasicMaterial({ color: 0xff8f8f, transparent: true, opacity: 0.2 });
  const legs = [-1, 1].map((s) => {
    const pivot = new THREE.Group();
    pivot.position.set(s * SIZE.hip[0], SIZE.hip[1], 0);
    pivot.add(capsule(SKIN, SIZE.legRadius, 0.17, [0, -0.11, 0]));
    pivot.add(mesh(sphere, knee, [0, -0.13, SIZE.legRadius - 0.004], [0.03, 0.03, 0.007]));
    footwear(key, look, pivot);
    root.add(pivot);
    return pivot;
  });

  root.traverse((o) => { if (o.isMesh && o.material !== knee) o.castShadow = true; });

  let t = 0, walk = 0;
  function update(dt, moving) {
    t += dt;
    walk += ((moving ? 1 : 0) - walk) * (1 - Math.exp(-10 * dt));
    const swing = Math.sin(t * 9.2) * walk;
    legs.forEach((l, i) => { l.rotation.x = swing * (i ? -0.55 : 0.55); });
    arms.forEach((a, i) => { a.rotation.x = swing * (i ? 0.55 : -0.55); });
    body.position.y = Math.abs(Math.sin(t * 9.2)) * 0.025 * walk + Math.sin(t * 2.2) * 0.004 * (1 - walk);
    const map = t % 4.2 > 4.05 ? shut : open;
    if (headMat.map !== map) headMat.map = map;
  }
  return { root, update };
}
