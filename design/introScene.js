// LITTLE DAY 인트로 3D 연출 시안 (미리보기 전용, 게임 코드에는 연결하지 않음)
//
// 장면 순서 (약 12초)
//   0.0초  아침 햇살이 드는 주인공 방 (화면이 하얗게 밝아지며 시작)
//   2.0초  바람이 불어 창문이 활짝 열리고 꽃잎이 날아 들어옴
//   3.2초  주인공이 창문 쪽으로 고개를 돌림 (머리 위에 "!" 표시)
//   4.0초  분홍 초대장이 팔랑팔랑 방 안을 한 바퀴 날아다님 (카메라가 따라감)
//   8.6초  초대장이 주인공 앞에 사뿐히 멈추고 반짝임, 주인공이 두 팔로 받음
//  10.0초  카메라가 초대장 쪽으로 천천히 다가가고 화면이 하얗게 바뀜
//  12.2초  기존 초대장 컷신(봉투 열기 → 편지 → 대사)이 그대로 이어서 나옴
//
// 게임 원본 코드는 읽기만 합니다: 방(cottageInterior), 캐릭터(character), 기존 컷신(opening)
// 주소 끝에 ?char=male 을 붙이면 남자 캐릭터로 볼 수 있습니다.

import * as THREE from 'three';
import { createCottageInterior } from '../src/world/cottageInterior.js';
import { createCharacter } from '../src/character/character.js';
import { playInvitationCutscene } from '../src/opening/invitationCutscene.js';
import { INVITATION_SEEN_KEY } from '../src/opening/invitationScript.js';

const params = new URLSearchParams(location.search);
const CHAR_TYPE = params.get('char') === 'male' ? 'male' : 'female';
const CAPTURE_MODE = params.get('capture') === '1'; // 캡처용: 시간을 직접 지정해서 그림

const DURATION = 12.2; // 3D 연출 길이(초). 끝나면 기존 편지 컷신으로 넘어감

// ---------- 기본 무대 ----------
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
document.getElementById('app').appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0xfdf3f7);

const camera = new THREE.PerspectiveCamera(50, window.innerWidth / window.innerHeight, 0.05, 60);
window.addEventListener('resize', () => {
  renderer.setSize(window.innerWidth, window.innerHeight);
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
});

// 아침 느낌 조명: 은은한 하늘빛 + 창문 쪽에서 들어오는 따뜻한 햇살
scene.add(new THREE.HemisphereLight(0xfff6ee, 0xe9cdb8, 1.6));
const sun = new THREE.DirectionalLight(0xffe2c4, 1.5);
sun.position.set(-1.5, 5, -6);
sun.target.position.set(0.5, 0, 1);
sun.castShadow = true;
sun.shadow.mapSize.set(1024, 1024);
sun.shadow.camera.left = -4;
sun.shadow.camera.right = 4;
sun.shadow.camera.top = 4;
sun.shadow.camera.bottom = -4;
sun.shadow.bias = -0.001;
scene.add(sun, sun.target);

// ---------- 방: 게임의 별장 실내를 그대로 불러옴 ----------
const room = createCottageInterior();
scene.add(room.group);
room.group.updateMatrixWorld(true);

// 게임 실내는 천장이 뚫려 있어서(위에서 내려다보는 카메라용) 연출용 천장만 덮어 줌
const ceiling = new THREE.Mesh(
  new THREE.PlaneGeometry(7.4, 6.6),
  new THREE.MeshBasicMaterial({ color: 0xf3e3d3 })
);
ceiling.rotation.x = Math.PI / 2;
ceiling.position.y = 3.2;
scene.add(ceiling);

// 카메라 앞을 가리는 남쪽 벽(현관문 쪽)은 연출에서만 숨김
const tmp = new THREE.Vector3();
room.group.traverse((o) => {
  if (o.isMesh && o.getWorldPosition(tmp).z > 3.0) o.visible = false;
});

// 창문 찾기 (북쪽 벽 중앙, 높이 1.7)
const windowGroup = room.group.children.find(
  (c) => c.isGroup && Math.abs(c.position.y - 1.7) < 0.01 && c.position.z < -3
);
const WIN_Z = windowGroup.position.z;
const glass = windowGroup.children[1]; // 원래 유리(닫힌 창)
const crossBars = [windowGroup.children[2], windowGroup.children[3]];
const curtains = windowGroup.children.filter((c) => Math.abs(Math.abs(c.position.x) - 0.95) < 0.01);

// 창문 바깥 하늘 그림 (실제로 벽을 뚫지 않고 그림으로 바깥을 표현해서 가볍게)
function makeSkyTexture() {
  const cv = document.createElement('canvas');
  cv.width = 256;
  cv.height = 192;
  const g = cv.getContext('2d');
  const grad = g.createLinearGradient(0, 0, 0, 192);
  grad.addColorStop(0, '#9fd3f5');
  grad.addColorStop(0.65, '#d7efff');
  grad.addColorStop(1, '#ffe3ec');
  g.fillStyle = grad;
  g.fillRect(0, 0, 256, 192);
  // 햇살
  const sunG = g.createRadialGradient(60, 40, 4, 60, 40, 70);
  sunG.addColorStop(0, 'rgba(255,252,230,1)');
  sunG.addColorStop(1, 'rgba(255,252,230,0)');
  g.fillStyle = sunG;
  g.fillRect(0, 0, 256, 192);
  // 뭉게구름
  g.fillStyle = 'rgba(255,255,255,0.95)';
  const cloud = (x, y, s) => {
    [[0, 0, 1], [0.9, -0.35, 0.8], [1.7, 0, 0.9], [0.8, 0.25, 0.9]].forEach(([dx, dy, r]) => {
      g.beginPath();
      g.arc(x + dx * 16 * s, y + dy * 16 * s, 14 * r * s, 0, Math.PI * 2);
      g.fill();
    });
  };
  cloud(150, 70, 1.1);
  cloud(30, 120, 0.8);
  cloud(200, 140, 0.7);
  // 멀리 보이는 초록 언덕
  g.fillStyle = '#a9d8a0';
  g.beginPath();
  g.ellipse(70, 205, 120, 40, 0, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = '#93cc8c';
  g.beginPath();
  g.ellipse(210, 210, 110, 44, 0, 0, Math.PI * 2);
  g.fill();
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
const sky = new THREE.Mesh(
  new THREE.PlaneGeometry(1.56, 1.18),
  new THREE.MeshBasicMaterial({ map: makeSkyTexture() })
);
sky.position.set(0, 0, 0.072); // 창틀(두께 0.1) 앞면보다 살짝 앞
sky.visible = false;
windowGroup.add(sky);

// 양쪽으로 열리는 창문 두 짝 (경첩은 창틀 양 끝)
function makeSash(side) {
  const hinge = new THREE.Group();
  hinge.position.set(side * 0.78, 0, 0.075);
  const frameMat = new THREE.MeshStandardMaterial({ color: 0xffebdc, roughness: 1 });
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0xd5edfb, roughness: 0.3, transparent: true, opacity: 0.55
  });
  const w = 0.78;
  const pane = new THREE.Mesh(new THREE.BoxGeometry(w - 0.06, 1.12, 0.015), glassMat);
  pane.position.x = -side * w / 2;
  hinge.add(pane);
  const bar = (bw, bh, x, y) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, 0.04), frameMat);
    m.position.set(x, y, 0);
    m.castShadow = true;
    hinge.add(m);
  };
  bar(w, 0.06, -side * w / 2, 0.56);
  bar(w, 0.06, -side * w / 2, -0.56);
  bar(w, 0.05, -side * w / 2, 0);
  bar(0.06, 1.18, -side * 0.03, 0);
  bar(0.06, 1.18, -side * (w - 0.03), 0);
  windowGroup.add(hinge);
  return hinge;
}
const sashL = makeSash(-1);
const sashR = makeSash(1);
sashL.visible = sashR.visible = false;

// ---------- 주인공 ----------
const character = createCharacter(CHAR_TYPE);
const player = new THREE.Group();
player.add(character.root);
player.position.set(0.15, 0, 0.35);
scene.add(player);
const arms = character.parts && character.parts.armL ? [character.parts.armL, character.parts.armR] : null;

// 머리 위 "!" 말풍선
function makeBubbleTexture() {
  const cv = document.createElement('canvas');
  cv.width = cv.height = 128;
  const g = cv.getContext('2d');
  g.fillStyle = '#fffdf8';
  g.strokeStyle = '#ffb3c8';
  g.lineWidth = 8;
  g.beginPath();
  g.arc(64, 58, 46, 0, Math.PI * 2);
  g.fill();
  g.stroke();
  g.beginPath();
  g.moveTo(52, 98);
  g.lineTo(64, 122);
  g.lineTo(76, 98);
  g.fill();
  g.fillStyle = '#ff7297';
  g.font = '900 64px sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText('!', 64, 62);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
const bubble = new THREE.Sprite(new THREE.SpriteMaterial({ map: makeBubbleTexture(), transparent: true }));
bubble.scale.set(0.32, 0.32, 1);
bubble.position.set(0, 1.85, 0);
player.add(bubble);

// ---------- 초대장 봉투 (기존 CSS 봉투와 같은 분홍색) ----------
function makeEnvelopeTexture(front) {
  const cv = document.createElement('canvas');
  cv.width = 256;
  cv.height = 172;
  const g = cv.getContext('2d');
  g.fillStyle = '#ffd9e4';
  g.fillRect(0, 0, 256, 172);
  g.strokeStyle = '#ffb3c8';
  g.lineWidth = 5;
  g.strokeRect(3, 3, 250, 166);
  if (front) {
    // 뚜껑(삼각형)
    g.fillStyle = '#ffc2d3';
    g.beginPath();
    g.moveTo(0, 0);
    g.lineTo(128, 100);
    g.lineTo(256, 0);
    g.fill();
    g.strokeStyle = '#ffa6bf';
    g.stroke();
    // 하트 봉인
    g.fillStyle = '#ff7297';
    g.beginPath();
    g.arc(128, 100, 26, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#ffffff';
    g.font = '900 30px sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText('♥', 128, 102);
  } else {
    g.strokeStyle = '#ffb3c8';
    g.beginPath();
    g.moveTo(0, 172);
    g.lineTo(128, 80);
    g.lineTo(256, 172);
    g.stroke();
  }
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
const envelope = new THREE.Group();
const envInner = new THREE.Group(); // 팔랑거림(흔들림)은 안쪽 그룹에서
envelope.add(envInner);
const envMatFront = new THREE.MeshStandardMaterial({
  map: makeEnvelopeTexture(true), roughness: 0.8, emissive: 0xffd2df, emissiveIntensity: 0
});
const envMatBack = new THREE.MeshStandardMaterial({ map: makeEnvelopeTexture(false), roughness: 0.8 });
const envFront = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.28), envMatFront);
const envBack = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.28), envMatBack);
envFront.position.z = 0.004;
envBack.position.z = -0.004;
envBack.rotation.y = Math.PI;
envFront.castShadow = envBack.castShadow = true;
envInner.add(envFront, envBack);
envelope.visible = false;
scene.add(envelope);

// ---------- 반짝이 / 꽃잎 ----------
function makeStarTexture() {
  const cv = document.createElement('canvas');
  cv.width = cv.height = 64;
  const g = cv.getContext('2d');
  const grad = g.createRadialGradient(32, 32, 0, 32, 32, 30);
  grad.addColorStop(0, 'rgba(255,255,240,1)');
  grad.addColorStop(0.25, 'rgba(255,236,170,0.9)');
  grad.addColorStop(1, 'rgba(255,220,230,0)');
  g.fillStyle = grad;
  g.beginPath();
  for (let i = 0; i < 8; i++) {
    const r = i % 2 ? 7 : 30;
    const a = (i / 8) * Math.PI * 2 - Math.PI / 2;
    g.lineTo(32 + Math.cos(a) * r, 32 + Math.sin(a) * r);
  }
  g.fill();
  return new THREE.CanvasTexture(cv);
}
const starMat = new THREE.SpriteMaterial({
  map: makeStarTexture(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending
});
const sparkles = [];
for (let i = 0; i < 14; i++) {
  const s = new THREE.Sprite(starMat);
  s.userData.seed = i * 1.37;
  s.visible = false;
  scene.add(s);
  sparkles.push(s);
}

const petalGeo = new THREE.CircleGeometry(0.035, 6);
petalGeo.scale(1, 0.6, 1);
const petalMats = [0xffc4d4, 0xffe0ea, 0xfff3c4].map(
  (c) => new THREE.MeshStandardMaterial({ color: c, side: THREE.DoubleSide, roughness: 1 })
);
const petals = [];
for (let i = 0; i < 22; i++) {
  const p = new THREE.Mesh(petalGeo, petalMats[i % 3]);
  p.userData = {
    start: 2.1 + (i % 11) * 0.22,
    life: 3.2 + (i % 5) * 0.4,
    dx: Math.sin(i * 2.3) * 1.9,
    dy: Math.cos(i * 1.7) * 0.5 - 0.9,
    dz: 2.6 + (i % 4) * 0.6,
    ox: Math.sin(i * 5.1) * 0.5,
    oy: Math.cos(i * 3.3) * 0.35
  };
  p.visible = false;
  scene.add(p);
  petals.push(p);
}

// ---------- 시간표 (키프레임) ----------
// CubicInterpolant: 지정한 시간마다 위치를 정해 두면 그 사이를 부드러운 곡선으로 이어 줌
function track(keys) {
  const times = keys.map((k) => k[0]);
  const values = keys.flatMap((k) => k[1]);
  const it = new THREE.CubicInterpolant(times, values, 3, new Array(3));
  const last = keys[keys.length - 1];
  return (t) => {
    if (t <= times[0]) return new THREE.Vector3(...keys[0][1]);
    if (t >= last[0]) return new THREE.Vector3(...last[1]);
    return new THREE.Vector3().fromArray(it.evaluate(t));
  };
}

const W = WIN_Z + 0.12; // 창문 바로 안쪽
const envPath = track([
  [4.0, [0.0, 1.72, W]],
  [4.7, [0.35, 2.05, -2.2]],
  [5.6, [1.5, 2.1, -1.2]],
  [6.5, [0.9, 2.15, 0.6]],
  [7.3, [-1.0, 1.9, 0.2]],
  [8.0, [-0.5, 1.45, 1.3]],
  [8.6, [0.15, 1.02, 0.85]],
  [12.2, [0.15, 1.0, 0.85]]
]);

const camPos = track([
  [0.0, [2.7, 2.5, 3.0]],
  [2.0, [2.3, 2.3, 2.8]],
  [3.6, [1.9, 1.7, 2.0]],
  [5.6, [2.4, 2.0, 2.2]],
  [7.2, [-1.6, 1.8, 2.7]],
  [8.6, [-0.1, 1.35, 2.75]],
  [10.0, [0.12, 1.22, 2.3]],
  [12.2, [0.15, 1.04, 1.32]]
]);
const camLook = track([
  [0.0, [-0.6, 1.1, -1.4]],
  [2.0, [-0.4, 1.3, -1.8]],
  [3.6, [0.0, 1.55, -2.6]],
  [4.0, [0.0, 1.6, -2.6]]
]);

const smooth = (a, b, t) => {
  const x = THREE.MathUtils.clamp((t - a) / (b - a), 0, 1);
  return x * x * (3 - 2 * x);
};
const backOut = (x) => {
  const c = 1.9;
  return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2);
};
function lerpAngle(a, b, k) {
  const d = Math.atan2(Math.sin(b - a), Math.cos(b - a));
  return a + d * k;
}

// ---------- 시간 t(초)의 화면 만들기 ----------
const fadeEl = document.getElementById('fade');
const look = new THREE.Vector3();
let playerYaw = -0.5;

function pose(t, dt) {
  // 1) 창문: 2.0초부터 바람에 열림
  const open = t < 2.0 ? 0 : backOut(THREE.MathUtils.clamp((t - 2.0) / 0.9, 0, 1));
  const isOpen = t >= 2.0;
  glass.visible = !isOpen;
  crossBars.forEach((b) => (b.visible = !isOpen));
  sky.visible = sashL.visible = sashR.visible = isOpen;
  sashL.rotation.y = -open * 1.75; // 왼쪽 창은 방 안쪽으로
  sashR.rotation.y = open * 1.75;
  // 커튼 살랑
  const wind = isOpen ? Math.exp(-(t - 2.0) * 0.5) : 0;
  curtains.forEach((c, i) => {
    const side = c.position.x > 0 ? 1 : -1;
    c.rotation.x = -wind * (0.35 + 0.12 * Math.sin(t * 7 + i));
    c.rotation.z = side * wind * 0.12 * Math.sin(t * 5 + i);
  });

  // 2) 꽃잎
  petals.forEach((p) => {
    const u = (t - p.userData.start) / p.userData.life;
    p.visible = u > 0 && u < 1;
    if (!p.visible) return;
    const d = p.userData;
    p.position.set(
      d.ox + d.dx * u + Math.sin(u * 9 + d.dx) * 0.15,
      1.7 + d.oy + d.dy * u + Math.sin(u * 7) * 0.12,
      W + d.dz * u
    );
    p.rotation.set(u * 9 + d.dx, u * 7, u * 5);
  });

  // 3) 주인공 방향: 처음엔 카메라 쪽 → 창문 → 초대장을 눈으로 따라감 → 초대장 앞
  let targetYaw = -0.5;
  if (t > 3.0) targetYaw = Math.PI;
  if (t > 4.6) {
    const e = envPath(t);
    targetYaw = Math.atan2(e.x - player.position.x, e.z - player.position.z);
  }
  if (t > 8.4) targetYaw = 0;
  playerYaw = lerpAngle(playerYaw, targetYaw, 1 - Math.exp(-6 * dt));
  player.rotation.y = playerYaw;
  character.update(dt, false); // 숨쉬기(대기) 동작은 게임 그대로

  // 팔 들어 올려 초대장 받기
  if (arms) {
    const lift = smooth(8.4, 9.2, t);
    arms.forEach((a, i) => {
      a.rotation.x = THREE.MathUtils.lerp(a.rotation.x, -1.15, lift);
      a.rotation.z = (i === 0 ? 1 : -1) * 0.15 * lift;
    });
  }

  // "!" 말풍선: 3.2 ~ 4.6초
  const bub = smooth(3.15, 3.35, t) * (1 - smooth(4.4, 4.6, t));
  bubble.visible = bub > 0.01;
  bubble.scale.setScalar(0.32 * backOut(bub));

  // 4) 초대장 비행
  envelope.visible = t >= 4.0;
  if (envelope.visible) {
    envelope.position.copy(envPath(t));
    const flying = 1 - smooth(8.2, 8.8, t);
    const grow = smooth(4.0, 4.6, t);
    envelope.scale.setScalar(0.35 + 0.65 * grow);
    // 날아가는 방향을 바라보며 종이처럼 팔랑팔랑
    const ahead = envPath(t + 0.08);
    const heading = Math.atan2(ahead.x - envelope.position.x, ahead.z - envelope.position.z);
    envelope.rotation.y = lerpAngle(0, heading + Math.PI / 2, flying);
    envInner.rotation.x = flying * (-0.9 + Math.sin(t * 9) * 0.5);
    envInner.rotation.z = flying * Math.sin(t * 6.5) * 0.45;
    envelope.position.y += (1 - flying) * Math.sin(t * 2.2) * 0.02; // 멈춘 뒤 둥실둥실
    envMatFront.emissiveIntensity = smooth(8.6, 9.6, t) * (0.35 + 0.1 * Math.sin(t * 5));
  }

  // 반짝이: 비행 중엔 꼬리, 멈춘 뒤엔 주변을 맴돔
  sparkles.forEach((s, i) => {
    s.visible = t > 4.1;
    if (!s.visible) return;
    const seed = s.userData.seed;
    if (t < 8.6) {
      const lag = 0.05 + (i % 7) * 0.06;
      s.position.copy(envPath(t - lag));
      s.position.x += Math.sin(seed * 3 + t * 4) * 0.06;
      s.position.y += Math.cos(seed * 2 + t * 5) * 0.06;
      s.scale.setScalar(0.1 * (1 - lag * 2));
    } else {
      const a = seed + t * 1.6;
      const r = 0.26 + 0.04 * Math.sin(t * 3 + seed);
      s.position.set(envelope.position.x + Math.cos(a) * r, envelope.position.y + Math.sin(a * 1.3) * 0.18, envelope.position.z + Math.sin(a) * r * 0.5);
      s.scale.setScalar(0.06 + 0.05 * Math.abs(Math.sin(t * 4 + seed)));
    }
  });

  // 5) 카메라
  camera.position.copy(camPos(t));
  if (t < 4.0) {
    look.copy(camLook(t));
  } else if (t < 8.6) {
    // 초대장을 부드럽게 따라봄 (방 중앙과 섞어서 어지럽지 않게)
    const follow = smooth(4.0, 4.8, t) * 0.92;
    look.copy(camLook(4.0)).lerp(envPath(t - 0.15), follow);
  } else {
    const k = smooth(8.6, 10.0, t);
    const prev = camLook(4.0).lerp(envPath(8.45), 0.92);
    look.copy(prev).lerp(new THREE.Vector3(0.15, 1.0, 0.85), k);
  }
  camera.lookAt(look);

  // 6) 화면 밝기: 하얗게 시작, 하얗게 끝
  const white = Math.max(1 - smooth(0, 1.3, t), smooth(11.3, 12.2, t));
  fadeEl.style.opacity = white.toFixed(3);
}

// ---------- 재생 ----------
const skipBtn = document.getElementById('skip');
const replayBtn = document.getElementById('replay');
const timeEl = document.getElementById('time');
let t = 0;
let playing = true;
let handedOff = false;
let lastNow = performance.now();
const getDelta = () => {
  const now = performance.now();
  const d = (now - lastNow) / 1000;
  lastNow = now;
  return d;
};

async function handOff() {
  handedOff = true;
  playing = false;
  skipBtn.hidden = true;
  pose(DURATION, 0.016);
  fadeEl.style.transition = 'opacity 0.6s ease';
  fadeEl.style.opacity = '0';
  // 기존 편지 컷신은 "한 번 본 기록"이 있으면 안 나오므로, 시안에서는 기록을 지우고 보여 줌
  try { localStorage.removeItem(INVITATION_SEEN_KEY); } catch (e) {}
  await playInvitationCutscene();
  replayBtn.hidden = false;
}

function restart() {
  document.querySelectorAll('.ld-invite-overlay').forEach((el) => el.remove());
  fadeEl.style.transition = '';
  t = 0;
  playerYaw = -0.5;
  playing = true;
  handedOff = false;
  skipBtn.hidden = false;
  replayBtn.hidden = true;
  getDelta();
}

skipBtn.addEventListener('click', () => { if (!handedOff) handOff(); });
replayBtn.addEventListener('click', restart);

if (CAPTURE_MODE) {
  // 캡처 스크립트가 시간을 직접 정해서 한 장씩 그림
  skipBtn.hidden = true;
  timeEl.hidden = false;
  let last = 0;
  window.__intro = {
    duration: DURATION,
    renderAt(time) {
      // 캐릭터 대기 동작과 방향 전환이 자연스럽도록 짧은 간격으로 따라잡기
      for (let s = last; s < time; s += 1 / 60) pose(Math.min(s, time), 1 / 60);
      pose(time, 1 / 60);
      last = time;
      timeEl.textContent = time.toFixed(1) + 's';
      renderer.render(scene, camera);
    },
    handOff
  };
} else {
  renderer.setAnimationLoop(() => {
    const dt = Math.min(getDelta(), 0.05);
    if (playing) {
      t += dt;
      if (t >= DURATION) handOff();
      else pose(t, dt);
    } else {
      character.update(dt, false);
    }
    renderer.render(scene, camera);
  });
}
