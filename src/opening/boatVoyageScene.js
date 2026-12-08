// LITTLE DAY 오프닝 - 배 타고 가는 장면의 3D 바다·하늘·작은 배·먼 섬 만들기
// 낮은 사양에서도 부드럽도록 그림자 없는 단순한 둥근 클레이 도형만 사용하며,
// 장면이 끝날 때 dispose()로 모든 3D 물체(모양·재질·텍스처)를 완전히 정리합니다.

import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

const COLORS = {
  sea: 0x89d6eb,        // 맑고 잔잔한 파스텔 바다
  seaDeep: 0x72c6df,    // 조금 더 진한 물결 띠
  foam: 0xf7fdff,       // 하얀 물거품 · 배 물살
  woodLight: 0xe6be99,  // 배 몸체 밝은 원목
  woodDark: 0xb88365,   // 배 테두리 · 돛대 원목
  bench: 0xfff3e2,      // 배 안쪽 좌석
  sailCream: 0xfffaf2,  // 크림색 돛
  sailPink: 0xffb8cc,   // 분홍 돛 줄무늬 · 깃발
  cloud: 0xfffdf9,      // 몽글몽글 구름
  islandGrass: 0xaed9a0,// 멀리 보이는 달맞이 섬 초록 언덕
  islandPink: 0xf6b2c6, // 섬 위 분홍 나무
  islandRoof: 0xff9bb5, // 작은 등대 지붕
  lighthouse: 0xfffcf5  // 작은 하얀 등대
};

// 따뜻한 아침/낮 파스텔 하늘 그라데이션 텍스처 (이미지 파일 없이 캔버스로 생성)
function createDaySkyTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  const grad = ctx.createLinearGradient(0, 0, 0, canvas.height);
  grad.addColorStop(0.0, '#88cbff'); // 위쪽: 맑은 하늘색
  grad.addColorStop(0.48, '#bce5ff'); // 부드러운 연하늘
  grad.addColorStop(0.8, '#ffe9ef'); // 수평선 근처 파스텔 분홍빛
  grad.addColorStop(1.0, '#fff7e8'); // 따뜻한 햇살 수평선
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createBoatVoyageScene() {
  const group = new THREE.Group();
  group.name = 'opening-boat-voyage-world';

  // 끝날 때 한꺼번에 dispose()하기 위해 만든 모든 리소스를 모아 둡니다.
  const geometries = [];
  const materials = [];
  const textures = [];

  const matCache = new Map();
  function clayMat(color) {
    if (!matCache.has(color)) {
      const m = new THREE.MeshStandardMaterial({
        color,
        roughness: 0.94,
        metalness: 0
      });
      matCache.set(color, m);
      materials.push(m);
    }
    return matCache.get(color);
  }

  const trackGeo = (g) => {
    geometries.push(g);
    return g;
  };
  const trackMat = (m) => {
    materials.push(m);
    return m;
  };
  const rbox = (w, h, d, r = 0.08) => trackGeo(new RoundedBoxGeometry(w, h, d, 2, r));

  function addMesh(parent, geo, mat, [x, y, z], [rx, ry, rz] = [0, 0, 0]) {
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(x, y, z);
    mesh.rotation.set(rx, ry, rz);
    mesh.castShadow = false;
    mesh.receiveShadow = false;
    parent.add(mesh);
    return mesh;
  }

  // ---------- 1. 파스텔 하늘 배경 & 둥근 구름 ----------
  const skyTex = createDaySkyTexture();
  textures.push(skyTex);
  const skyMat = trackMat(new THREE.MeshBasicMaterial({ map: skyTex }));
  addMesh(group, trackGeo(new THREE.PlaneGeometry(42, 18)), skyMat, [2, 5.5, -14]);

  const cloudGeo = trackGeo(new THREE.SphereGeometry(1, 12, 10));
  const cloudMat = trackMat(new THREE.MeshBasicMaterial({ color: COLORS.cloud }));
  const clouds = [];

  function makeCloud(x, y, z, scale) {
    const c = new THREE.Group();
    c.position.set(x, y, z);
    c.scale.setScalar(scale);
    const blobs = [
      [0, 0, 0, 0.9, 0.6, 0.6],
      [-0.7, -0.08, 0.05, 0.65, 0.48, 0.5],
      [0.72, -0.1, -0.05, 0.68, 0.5, 0.5],
      [0.2, 0.25, 0, 0.58, 0.45, 0.48]
    ];
    for (const [bx, by, bz, sx, sy, sz] of blobs) {
      const m = addMesh(c, cloudGeo, cloudMat, [bx, by, bz]);
      m.scale.set(sx, sy, sz);
    }
    group.add(c);
    clouds.push({ group: c, baseX: x, speed: 0.14 + scale * 0.08 });
  }
  makeCloud(-5.2, 4.4, -10.5, 1.15);
  makeCloud(0.6, 5.1, -11.2, 0.95);
  makeCloud(6.2, 4.2, -10.2, 1.25);

  // ---------- 2. 잔잔한 바다 & 반짝이는 물결 ----------
  const seaMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: COLORS.sea,
      roughness: 0.78,
      metalness: 0.04
    })
  );
  addMesh(group, trackGeo(new THREE.PlaneGeometry(46, 26)), seaMat, [2, 0, -2], [-Math.PI / 2, 0, 0]);

  // 바다 위 잔잔하게 떠다니는 파스텔 물결 띠들
  const waveGeo = rbox(1.2, 0.025, 0.14, 0.05);
  const waveMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: COLORS.foam,
      transparent: true,
      opacity: 0.55
    })
  );
  const waves = [];
  const waveCoords = [
    [-4.2, 0.02, -3.5],
    [-1.6, 0.02, -5.2],
    [1.8, 0.02, -3.8],
    [4.4, 0.02, -6.0],
    [-3.0, 0.02, 1.6],
    [0.5, 0.02, 2.2],
    [3.8, 0.02, 1.4],
    [-0.8, 0.02, -1.8],
    [2.6, 0.02, -1.5]
  ];
  waveCoords.forEach(([x, y, z], idx) => {
    const m = addMesh(group, waveGeo, waveMat, [x, y, z]);
    m.scale.x = 0.7 + (idx % 3) * 0.35;
    waves.push({ mesh: m, baseX: x, phase: idx * 0.85 });
  });

  // ---------- 3. 멀리 오른쪽에 보이는 달맞이 섬 실루엣 ----------
  const island = new THREE.Group();
  island.position.set(4.5, -0.05, -7.2);
  group.add(island);

  const hillGeo = trackGeo(new THREE.SphereGeometry(1, 16, 12));
  const mainHill = addMesh(island, hillGeo, clayMat(COLORS.islandGrass), [0, 0.1, 0]);
  mainHill.scale.set(2.5, 0.95, 1.7);
  const subHill = addMesh(island, hillGeo, clayMat(COLORS.islandGrass), [-1.6, 0.02, 0.35]);
  subHill.scale.set(1.3, 0.58, 1.1);

  // 아기자기한 분홍 나무 2그루
  const trunkGeo = trackGeo(new THREE.CylinderGeometry(0.06, 0.08, 0.45, 8));
  const crownGeo = trackGeo(new THREE.SphereGeometry(0.32, 12, 10));
  [
    [-0.95, 0.72, 0.35, 1.0],
    [1.1, 0.68, 0.4, 0.85]
  ].forEach(([tx, ty, tz, s]) => {
    addMesh(island, trunkGeo, clayMat(COLORS.woodDark), [tx, ty, tz]);
    const crown = addMesh(island, crownGeo, clayMat(COLORS.islandPink), [tx, ty + 0.34, tz]);
    crown.scale.setScalar(s);
  });

  // 작은 하얀 등대 (달맞이 섬 포인트)
  addMesh(island, trackGeo(new THREE.CylinderGeometry(0.16, 0.24, 0.95, 12)), clayMat(COLORS.lighthouse), [0.15, 1.15, -0.1]);
  addMesh(island, trackGeo(new THREE.ConeGeometry(0.24, 0.3, 12)), clayMat(COLORS.islandRoof), [0.15, 1.74, -0.1]);

  // ---------- 4. 귀여운 작은 나무 배 (+X 방향이 뱃머리) ----------
  const boat = new THREE.Group();
  boat.name = 'opening-cute-boat';
  group.add(boat);

  // 배 바닥과 좌우 둥근 선체
  addMesh(boat, rbox(2.1, 0.36, 1.05, 0.16), clayMat(COLORS.woodLight), [0, 0.18, 0]);
  // 뱃머리(+X) 뾰족둥근 앞부분
  const bow = addMesh(boat, trackGeo(new THREE.SphereGeometry(0.54, 14, 10)), clayMat(COLORS.woodLight), [0.95, 0.22, 0]);
  bow.scale.set(0.95, 0.42, 0.92);
  // 배 위쪽 테두리 난간 (진한 원목)
  addMesh(boat, rbox(2.15, 0.11, 0.12, 0.045), clayMat(COLORS.woodDark), [0, 0.42, 0.48]);
  addMesh(boat, rbox(2.15, 0.11, 0.12, 0.045), clayMat(COLORS.woodDark), [0, 0.42, -0.48]);
  addMesh(boat, rbox(0.14, 0.11, 1.04, 0.045), clayMat(COLORS.woodDark), [-1.02, 0.42, 0]);
  addMesh(boat, rbox(0.16, 0.11, 0.78, 0.045), clayMat(COLORS.woodDark), [1.06, 0.42, 0]);
  // 배 안쪽 크림색 바닥/좌석
  addMesh(boat, rbox(1.65, 0.08, 0.82, 0.04), clayMat(COLORS.bench), [-0.04, 0.34, 0]);

  // 뒤쪽 작은 돛대와 분홍 포인트 돛 (주인공 리본과 겹치지 않도록 배 뒤편 x = -0.82에 배치)
  addMesh(boat, trackGeo(new THREE.CylinderGeometry(0.036, 0.044, 1.95, 10)), clayMat(COLORS.woodDark), [-0.82, 1.24, -0.08]);
  const sailGroup = new THREE.Group();
  sailGroup.position.set(-0.82, 1.48, -0.08);
  boat.add(sailGroup);

  addMesh(sailGroup, rbox(0.72, 0.86, 0.05, 0.025), clayMat(COLORS.sailCream), [0.3, 0.02, 0], [0, -0.2, 0]);
  addMesh(sailGroup, rbox(0.7, 0.18, 0.06, 0.02), clayMat(COLORS.sailPink), [0.3, 0.02, 0.005], [0, -0.2, 0]);

  // 돛대 꼭대기 작은 분홍 깃발
  const flag = addMesh(boat, rbox(0.32, 0.16, 0.03, 0.015), clayMat(COLORS.sailPink), [-0.66, 2.15, -0.08]);

  // 배 뒤쪽으로 퍼지는 하얀 물살 거품 3줄
  const wakeGeo = rbox(0.45, 0.025, 0.16, 0.06);
  const wakes = [];
  for (let i = 0; i < 4; i++) {
    const mat = trackMat(
      new THREE.MeshBasicMaterial({
        color: COLORS.foam,
        transparent: true,
        opacity: 0.7 - i * 0.14
      })
    );
    const mesh = addMesh(boat, wakeGeo, mat, [-1.35 - i * 0.42, 0.03, (i % 2 === 0 ? 1 : -1) * 0.14]);
    wakes.push({ mesh, mat, baseX: -1.35 - i * 0.42, idx: i });
  }

  // 주인공 캐릭터를 태울 자리 (배 중앙-앞쪽, 바닥 높이 y = 0.37)
  const passengerAnchor = new THREE.Group();
  passengerAnchor.position.set(0.28, 0.37, 0.02);
  boat.add(passengerAnchor);

  return {
    group,
    boat,
    passengerAnchor,
    // 매 프레임 바다 물결·구름·깃발·물살 애니메이션
    update(elapsed) {
      // 구름이 느긋하게 흘러감
      for (const c of clouds) {
        c.group.position.x = c.baseX - elapsed * c.speed;
      }
      // 바다 물결이 부드럽게 반짝이며 이동
      for (const w of waves) {
        w.mesh.position.x = w.baseX - elapsed * 0.42;
        w.mesh.position.y = 0.02 + Math.sin(elapsed * 2.4 + w.phase) * 0.015;
      }
      // 돛과 깃발이 바람에 살랑살랑
      sailGroup.rotation.y = Math.sin(elapsed * 3.1) * 0.08;
      flag.rotation.y = Math.sin(elapsed * 6.5) * 0.18;
      // 배 뒤 물살 거품이 잔잔하게 퍼짐
      for (const wk of wakes) {
        const pulse = (elapsed * 1.4 + wk.idx * 0.25) % 1;
        wk.mesh.position.x = wk.baseX - pulse * 0.45;
        wk.mesh.scale.set(0.8 + pulse * 0.5, 1, 0.8 + pulse * 0.6);
        wk.mat.opacity = (1 - pulse) * 0.65;
      }
    },
    // 배·바다·하늘·섬의 모든 3D 모양·재질·텍스처를 메모리에서 완전히 정리
    dispose() {
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      textures.forEach((t) => t.dispose());
    }
  };
}
