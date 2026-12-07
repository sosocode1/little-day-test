// LITTLE DAY 오프닝 3D 인트로 - 주인공의 작은 방과 창밖 저녁 하늘
// 기존 마을/별장 색감(크림·분홍·원목)과 둥근 형태(RoundedBoxGeometry)에 맞추어 단순하고 가볍게 만듭니다.
// 마을 공용 재질(materials.js)을 쓰지 않고 전용 재질만 만들어, 끝날 때 안전하게 전부 정리(dispose)합니다.

import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

// 기존 별장(cottageInterior.js)과 어울리는 따뜻한 파스텔 클레이 색감
const COLORS = {
  wall: 0xfffaee,      // 부드러운 크림 벽
  baseboard: 0xffebdc, // 살구빛 걸레받이
  floor: 0xebd3b5,     // 따뜻한 원목 바닥
  woodDark: 0xb88365,  // 가구 진한 원목
  woodLight: 0xdeb89a, // 가구 밝은 원목
  pink: 0xffc4d4,      // 침구 · 커튼 분홍
  pinkDeep: 0xf4a4ba,  // 커튼 끈 · 포인트 분홍
  mint: 0xcfead9,      // 민트 포인트
  cream: 0xfffcf5,     // 시트 · 베개
  rugOuter: 0xfff6eb,  // 러그 바탕
  rugInner: 0xfce4ec,  // 러그 분홍 테두리
  lampShade: 0xfff4d6, // 스탠드 갓
  hillFar: 0x5c4c73,   // 창밖 먼 언덕 실루엣
  moon: 0xfff3c4       // 저녁 하늘 달
};

// 창문 중심과 책상 위 봉투가 내려앉을 위치 (다른 파일에서도 참고)
export const ROOM_ANCHORS = {
  windowCenter: new THREE.Vector3(0.55, 1.48, -1.9),
  deskLanding: new THREE.Vector3(0.58, 0.768, -1.12),
  playerPos: new THREE.Vector3(-0.18, 0, -0.05)
};

// 저녁 노을 하늘 그라데이션 텍스처 만들기 (외부 이미지 파일 없이 캔버스로 생성)
function createEveningSkyTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  const grad = ctx.createLinearGradient(0, 0, 0, canvas.height);
  grad.addColorStop(0.0, '#36325c'); // 위쪽: 깊은 저녁 남보라
  grad.addColorStop(0.32, '#6d5686'); // 보라빛 노을
  grad.addColorStop(0.62, '#c87d91'); // 분홍빛 노을
  grad.addColorStop(0.84, '#f7b296'); // 살구빛 저녁 하늘
  grad.addColorStop(1.0, '#ffe3be'); // 아래쪽: 따뜻한 지평선
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createIntroRoom() {
  const group = new THREE.Group();
  group.name = 'opening-intro-room';

  // 끝날 때 한꺼번에 메모리 정리(dispose)하기 위해 만든 리소스를 모아 둡니다.
  const geometries = [];
  const materials = [];
  const textures = [];

  const matCache = new Map();
  function clayMat(color) {
    if (!matCache.has(color)) {
      const m = new THREE.MeshStandardMaterial({
        color,
        roughness: 0.96,
        metalness: 0
      });
      matCache.set(color, m);
      materials.push(m);
    }
    return matCache.get(color);
  }

  function trackGeo(geo) {
    geometries.push(geo);
    return geo;
  }

  function trackMat(mat) {
    materials.push(mat);
    return mat;
  }

  function rbox(w, h, d, r = 0.06) {
    return trackGeo(new RoundedBoxGeometry(w, h, d, 2, r));
  }

  function addMesh(parent, geo, mat, [x, y, z], [rx, ry, rz] = [0, 0, 0]) {
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(x, y, z);
    mesh.rotation.set(rx, ry, rz);
    mesh.castShadow = false;
    mesh.receiveShadow = false;
    parent.add(mesh);
    return mesh;
  }

  // ---------- 1. 바닥과 러그 ----------
  const ROOM_W = 5.4;
  const ROOM_D = 4.2;
  const ROOM_H = 3.3;

  addMesh(group, rbox(ROOM_W + 0.16, 0.14, ROOM_D + 0.16, 0.04), clayMat(COLORS.floor), [0.45, -0.07, 0.15]);
  addMesh(group, rbox(2.05, 0.02, 1.55, 0.25), clayMat(COLORS.rugOuter), [0.15, 0.01, 0.25]);
  addMesh(group, rbox(1.75, 0.022, 1.25, 0.2), clayMat(COLORS.rugInner), [0.15, 0.011, 0.25]);
  addMesh(group, rbox(1.3, 0.024, 0.85, 0.15), clayMat(COLORS.cream), [0.15, 0.012, 0.25]);

  // ---------- 2. 벽 (왼쪽 벽 + 창문이 뚫린 뒤쪽 벽) ----------
  const wallT = 0.14;
  const leftX = -2.2;
  // 왼쪽 벽
  addMesh(group, rbox(wallT, ROOM_H, ROOM_D + wallT, 0.03), clayMat(COLORS.wall), [leftX, ROOM_H / 2, 0.15]);
  addMesh(group, rbox(0.05, 0.16, ROOM_D, 0.02), clayMat(COLORS.baseboard), [leftX + 0.08, 0.08, 0.15]);

  // 뒤쪽 벽: 창문 구멍(x: -0.20 ~ 1.30, y: 0.92 ~ 2.04)을 비워 두고 4조각으로 배치
  // 오른쪽 벽을 넉넉히 늘려 화면 가장자리로 바깥 하늘이 새어 보이지 않게 합니다.
  const backZ = -1.9;
  addMesh(group, rbox(2.0, ROOM_H, wallT, 0.03), clayMat(COLORS.wall), [-1.2, ROOM_H / 2, backZ]); // 창 왼쪽
  addMesh(group, rbox(2.1, ROOM_H, wallT, 0.03), clayMat(COLORS.wall), [2.35, ROOM_H / 2, backZ]); // 창 오른쪽
  addMesh(group, rbox(1.56, 0.92, wallT, 0.03), clayMat(COLORS.wall), [0.55, 0.46, backZ]); // 창 아래
  addMesh(group, rbox(1.56, ROOM_H - 2.04, wallT, 0.03), clayMat(COLORS.wall), [0.55, 2.04 + (ROOM_H - 2.04) / 2, backZ]); // 창 위
  addMesh(group, rbox(ROOM_W + 0.2, 0.16, 0.05, 0.02), clayMat(COLORS.baseboard), [0.5, 0.08, backZ + 0.08]);

  // ---------- 3. 창문 틀, 열린 창짝, 분홍 커튼 ----------
  const winX = 0.55;
  const winY = 1.48;
  const winW = 1.5;
  const winH = 1.12;

  // 나무 창틀 (위·아래 턱·좌·우)
  addMesh(group, rbox(winW + 0.18, 0.08, 0.22, 0.03), clayMat(COLORS.woodLight), [winX, winY - winH / 2, backZ + 0.02]);
  addMesh(group, rbox(winW + 0.16, 0.07, 0.2, 0.03), clayMat(COLORS.woodLight), [winX, winY + winH / 2, backZ + 0.01]);
  addMesh(group, rbox(0.07, winH, 0.2, 0.025), clayMat(COLORS.woodLight), [winX - winW / 2, winY, backZ + 0.01]);
  addMesh(group, rbox(0.07, winH, 0.2, 0.025), clayMat(COLORS.woodLight), [winX + winW / 2, winY, backZ + 0.01]);

  // 바깥쪽으로 살짝 열린 나무 창짝 (봉투가 창문을 통해 자연스럽게 들어오도록 열어 둠)
  const sashGeo = rbox(0.32, winH - 0.1, 0.04, 0.015);
  addMesh(group, sashGeo, clayMat(COLORS.cream), [winX - winW / 2 - 0.08, winY, backZ - 0.18], [0, 0.95, 0]);
  addMesh(group, sashGeo, clayMat(COLORS.cream), [winX + winW / 2 + 0.08, winY, backZ - 0.18], [0, -0.95, 0]);

  // 커튼봉과 양옆 분홍 커튼
  const rodGeo = trackGeo(new THREE.CylinderGeometry(0.022, 0.022, winW + 0.62, 10));
  addMesh(group, rodGeo, clayMat(COLORS.woodDark), [winX, winY + winH / 2 + 0.14, backZ + 0.14], [0, 0, Math.PI / 2]);

  const curtainGeo = rbox(0.3, winH + 0.24, 0.08, 0.04);
  const tieGeo = rbox(0.33, 0.06, 0.1, 0.025);
  [-1, 1].forEach((side) => {
    const cx = winX + side * (winW / 2 + 0.13);
    addMesh(group, curtainGeo, clayMat(COLORS.pink), [cx, winY + 0.02, backZ + 0.12]);
    addMesh(group, tieGeo, clayMat(COLORS.pinkDeep), [cx, winY - 0.12, backZ + 0.13]);
  });

  // ---------- 4. 창밖 저녁 하늘, 달, 반짝이는 별 ----------
  const skyTex = createEveningSkyTexture();
  textures.push(skyTex);
  const skyMat = trackMat(new THREE.MeshBasicMaterial({ map: skyTex }));
  addMesh(group, trackGeo(new THREE.PlaneGeometry(8.5, 5.4)), skyMat, [0.5, 1.75, -3.7]);

  // 저녁 하늘 멀리 보이는 둥근 언덕 실루엣
  const hillMat = trackMat(new THREE.MeshBasicMaterial({ color: COLORS.hillFar }));
  const hillGeo = trackGeo(new THREE.SphereGeometry(1, 16, 12));
  const hill1 = addMesh(group, hillGeo, hillMat, [-0.5, 0.35, -3.45]);
  hill1.scale.set(2.2, 0.72, 0.25);
  const hill2 = addMesh(group, hillGeo, hillMat, [1.8, 0.3, -3.4]);
  hill2.scale.set(2.1, 0.65, 0.25);

  // 초승달/둥근 달
  const moonMat = trackMat(new THREE.MeshBasicMaterial({ color: COLORS.moon }));
  addMesh(group, trackGeo(new THREE.SphereGeometry(0.22, 14, 12)), moonMat, [1.35, 2.25, -3.4]);

  // 창밖에서 은은하게 반짝이는 별들
  const starGeo = trackGeo(new THREE.OctahedronGeometry(0.032, 0));
  const starBaseCoords = [
    [-0.25, 2.22, -3.35],
    [0.12, 2.02, -3.32],
    [0.52, 2.32, -3.35],
    [0.88, 2.05, -3.3],
    [1.68, 1.95, -3.32],
    [0.25, 1.65, -3.34],
    [1.15, 1.62, -3.3],
    [-0.08, 1.78, -3.35]
  ];
  const stars = starBaseCoords.map(([x, y, z], idx) => {
    const mat = trackMat(new THREE.MeshBasicMaterial({ color: 0xfff8d6, transparent: true, opacity: 0.85 }));
    const mesh = addMesh(group, starGeo, mat, [x, y, z]);
    return { mesh, mat, phase: idx * 0.9 };
  });

  // ---------- 5. 침대 (방 왼쪽 안쪽) ----------
  const bed = new THREE.Group();
  bed.position.set(-1.35, 0, -0.78);
  group.add(bed);

  // 나무 프레임 + 머리판
  addMesh(bed, rbox(1.26, 0.28, 1.92, 0.06), clayMat(COLORS.woodLight), [0, 0.18, 0]);
  addMesh(bed, rbox(1.3, 0.76, 0.12, 0.06), clayMat(COLORS.woodDark), [0, 0.44, -0.92]);
  // 매트리스
  addMesh(bed, rbox(1.16, 0.2, 1.78, 0.08), clayMat(COLORS.cream), [0, 0.36, 0.02]);
  // 분홍 이불 + 민트 포인트
  addMesh(bed, rbox(1.2, 0.21, 1.24, 0.09), clayMat(COLORS.pink), [0, 0.4, 0.28]);
  addMesh(bed, rbox(1.21, 0.16, 0.22, 0.07), clayMat(COLORS.mint), [0, 0.42, -0.28]);
  // 폭신한 베개
  addMesh(bed, rbox(0.68, 0.16, 0.36, 0.07), clayMat(COLORS.cream), [0, 0.51, -0.62], [0.14, 0, 0]);

  // 왼쪽 벽 위 작은 액자 (아기자기한 포인트)
  addMesh(group, rbox(0.05, 0.54, 0.44, 0.025), clayMat(COLORS.woodLight), [leftX + 0.08, 1.56, -0.75]);
  addMesh(group, rbox(0.055, 0.42, 0.32, 0.015), clayMat(COLORS.mint), [leftX + 0.09, 1.56, -0.75]);
  addMesh(group, rbox(0.06, 0.14, 0.14, 0.06), clayMat(COLORS.pink), [leftX + 0.095, 1.6, -0.75]);

  // ---------- 6. 책상 & 스탠드 (창문 아래) ----------
  const desk = new THREE.Group();
  desk.position.set(0.7, 0, -1.18);
  group.add(desk);

  // 책상 상판 (높이 y = 0.74)
  addMesh(desk, rbox(1.42, 0.08, 0.74, 0.035), clayMat(COLORS.woodLight), [0, 0.71, 0]);
  // 책상 다리 4개
  const legGeo = trackGeo(new THREE.CylinderGeometry(0.038, 0.032, 0.7, 10));
  [
    [-0.6, 0.35, -0.28],
    [0.6, 0.35, -0.28],
    [-0.6, 0.35, 0.28],
    [0.6, 0.35, 0.28]
  ].forEach((pos) => addMesh(desk, legGeo, clayMat(COLORS.woodDark), pos));

  // 책상 오른쪽 구석의 따뜻한 미니 스탠드 (별도 광원 없이 자체 발광만 사용해 가벼움 유지)
  addMesh(desk, trackGeo(new THREE.CylinderGeometry(0.09, 0.11, 0.04, 12)), clayMat(COLORS.pink), [0.48, 0.77, -0.14]);
  addMesh(desk, trackGeo(new THREE.CylinderGeometry(0.022, 0.022, 0.22, 8)), clayMat(COLORS.woodDark), [0.48, 0.88, -0.14]);
  const shadeMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: COLORS.lampShade,
      emissive: 0xffd79a,
      emissiveIntensity: 0.75,
      roughness: 0.9
    })
  );
  addMesh(desk, trackGeo(new THREE.ConeGeometry(0.15, 0.18, 14)), shadeMat, [0.48, 1.03, -0.14]);

  // 작은 둥근 나무 의자 (책상 오른쪽 앞으로 살짝 빼 두어 시야를 가리지 않음)
  const stool = new THREE.Group();
  stool.position.set(1.18, 0, -0.56);
  group.add(stool);
  addMesh(stool, trackGeo(new THREE.CylinderGeometry(0.21, 0.2, 0.06, 14)), clayMat(COLORS.pink), [0, 0.42, 0]);
  const stoolLegGeo = trackGeo(new THREE.CylinderGeometry(0.026, 0.022, 0.42, 8));
  [
    [-0.1, 0.21, -0.1],
    [0.1, 0.21, -0.1],
    [-0.1, 0.21, 0.1],
    [0.1, 0.21, 0.1]
  ].forEach((pos) => addMesh(stool, stoolLegGeo, clayMat(COLORS.woodDark), pos));

  return {
    group,
    // 매 프레임 창밖 별 반짝임 업데이트
    update(elapsed) {
      for (const s of stars) {
        const twinkle = 0.55 + 0.45 * Math.sin(elapsed * 2.2 + s.phase);
        s.mat.opacity = twinkle;
        s.mesh.scale.setScalar(0.8 + 0.35 * twinkle);
      }
    },
    // 인트로 종료 시 방의 모든 3D 모양·재질·텍스처 메모리 해제
    dispose() {
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      textures.forEach((t) => t.dispose());
    }
  };
}
