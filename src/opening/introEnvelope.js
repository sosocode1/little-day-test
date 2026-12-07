// LITTLE DAY 오프닝 3D 인트로 - 반짝이며 팔랑팔랑 날아오는 3D 초대장 봉투
// 큰 이미지 없이 Three.js 기본 도형과 작은 캔버스 글로우만 사용하며, 종료 시 dispose()로 정리합니다.

import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { ROOM_ANCHORS } from './introRoom.js';

// 부드러운 원형 빛 번짐 텍스처 (봉투 주변의 신비한 후광)
function createGlowTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  const grad = ctx.createRadialGradient(64, 64, 4, 64, 64, 64);
  grad.addColorStop(0.0, 'rgba(255, 246, 210, 0.95)');
  grad.addColorStop(0.42, 'rgba(255, 206, 224, 0.52)');
  grad.addColorStop(1.0, 'rgba(255, 206, 224, 0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// 부드러운 시작/끝 곡선 (0~1 -> 0~1)
function smoothstep(t) {
  const c = Math.max(0, Math.min(1, t));
  return c * c * (3 - 2 * c);
}

// 3차 베지어 곡선 위의 한 점 계산 (창밖 -> 창문 -> 방 안 -> 책상 위)
function cubicBezier(p0, p1, p2, p3, u, out) {
  const inv = 1 - u;
  const b0 = inv * inv * inv;
  const b1 = 3 * inv * inv * u;
  const b2 = 3 * inv * u * u;
  const b3 = u * u * u;
  out.set(
    b0 * p0.x + b1 * p1.x + b2 * p2.x + b3 * p3.x,
    b0 * p0.y + b1 * p1.y + b2 * p2.y + b3 * p3.y,
    b0 * p0.z + b1 * p1.z + b2 * p2.z + b3 * p3.z
  );
  return out;
}

export function createIntroEnvelope() {
  const root = new THREE.Group();
  root.name = 'opening-intro-envelope';

  const geometries = [];
  const materials = [];
  const textures = [];

  const trackGeo = (g) => {
    geometries.push(g);
    return g;
  };
  const trackMat = (m) => {
    materials.push(m);
    return m;
  };

  // 봉투 본체 그룹 (비행 기울기와 책상 안착 회전을 담당)
  const card = new THREE.Group();
  root.add(card);

  // 1) 봉투 몸통 (연분홍 + 은은한 발광)
  const bodyGeo = trackGeo(new RoundedBoxGeometry(0.34, 0.22, 0.022, 2, 0.008));
  const bodyMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffe4ec,
      emissive: 0xffa8c2,
      emissiveIntensity: 0.24,
      roughness: 0.85,
      metalness: 0
    })
  );
  const bodyMesh = new THREE.Mesh(bodyGeo, bodyMat);
  card.add(bodyMesh);

  // 2) 봉투 삼각형 뚜껑 (+Z 앞면에 살짝 띄워서 배치)
  const flapShape = new THREE.Shape();
  flapShape.moveTo(-0.162, 0.102);
  flapShape.lineTo(0.162, 0.102);
  flapShape.lineTo(0, -0.018);
  flapShape.closePath();

  const flapGeo = trackGeo(new THREE.ShapeGeometry(flapShape));
  const flapMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffbed1,
      emissive: 0xff8fb2,
      emissiveIntensity: 0.22,
      roughness: 0.85,
      side: THREE.DoubleSide
    })
  );
  const flapMesh = new THREE.Mesh(flapGeo, flapMat);
  flapMesh.position.z = 0.013;
  card.add(flapMesh);

  // 3) 분홍 원형 봉인 스티커 + 가운데 작은 크림빛 하트 포인트
  const sealGeo = trackGeo(new THREE.CylinderGeometry(0.036, 0.036, 0.012, 16));
  const sealMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xff7297,
      emissive: 0xff5a87,
      emissiveIntensity: 0.35,
      roughness: 0.7
    })
  );
  const sealMesh = new THREE.Mesh(sealGeo, sealMat);
  sealMesh.rotation.x = Math.PI / 2;
  sealMesh.position.set(0, -0.01, 0.016);
  card.add(sealMesh);

  const dotGeo = trackGeo(new THREE.SphereGeometry(0.014, 10, 8));
  const dotMat = trackMat(new THREE.MeshBasicMaterial({ color: 0xfffaf0 }));
  const dotMesh = new THREE.Mesh(dotGeo, dotMat);
  dotMesh.position.set(0, -0.01, 0.023);
  dotMesh.scale.set(1, 0.9, 0.4);
  card.add(dotMesh);

  // 4) 봉투 주변의 은은한 빛 번짐 (스프라이트)
  const glowTex = createGlowTexture();
  textures.push(glowTex);
  const glowMat = trackMat(
    new THREE.SpriteMaterial({
      map: glowTex,
      transparent: true,
      opacity: 0.8,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    })
  );
  const glowSprite = new THREE.Sprite(glowMat);
  glowSprite.scale.set(0.7, 0.7, 1);
  root.add(glowSprite);

  // 5) 봉투 주위를 맴도는 작은 반짝이 입자 10개
  const sparkGeo = trackGeo(new THREE.OctahedronGeometry(0.018, 0));
  const sparkles = [];
  for (let i = 0; i < 10; i++) {
    const color = i % 2 === 0 ? 0xfff4bc : 0xffcfe0;
    const mat = trackMat(
      new THREE.MeshBasicMaterial({
        color,
        transparent: true,
        opacity: 0.9
      })
    );
    const mesh = new THREE.Mesh(sparkGeo, mat);
    root.add(mesh);
    sparkles.push({
      mesh,
      mat,
      angle: (i / 10) * Math.PI * 2,
      radius: 0.22 + (i % 3) * 0.07,
      speed: 1.4 + (i % 4) * 0.35,
      yOffset: ((i % 5) - 2) * 0.045
    });
  }

  // 비행 경로 좌표들
  const startOutside = new THREE.Vector3(1.02, 1.72, -2.75); // 창밖 저녁 하늘
  const throughWindow = new THREE.Vector3(
    ROOM_ANCHORS.windowCenter.x,
    ROOM_ANCHORS.windowCenter.y + 0.08,
    ROOM_ANCHORS.windowCenter.z - 0.05
  );
  const midRoom = new THREE.Vector3(0.24, 1.46, -0.85); // 방 안으로 부드럽게 호를 그리며 진입
  const aboveDesk = new THREE.Vector3(
    ROOM_ANCHORS.deskLanding.x,
    ROOM_ANCHORS.deskLanding.y + 0.22,
    ROOM_ANCHORS.deskLanding.z
  );
  const onDesk = ROOM_ANCHORS.deskLanding.clone();

  const tempPos = new THREE.Vector3();

  // 시작 위치에 대기
  root.position.copy(startOutside);
  root.visible = false;

  return {
    root,
    // t: 인트로 시작 후 흐른 시간(초)
    update(t) {
      // 0~1.4초: 아직 창밖 멀리에서 나타나기 전
      if (t < 1.4) {
        root.visible = false;
        return;
      }
      root.visible = true;

      if (t < 3.0) {
        // 1.4~3.0초: 창밖 저녁 하늘에서 서서히 나타나 살랑살랑 떠 있음
        const appear = smoothstep((t - 1.4) / 1.0);
        root.scale.setScalar(0.45 + 0.55 * appear);
        root.position.set(
          startOutside.x + Math.sin(t * 2.4) * 0.06,
          startOutside.y + Math.sin(t * 3.1) * 0.05,
          startOutside.z
        );
        card.rotation.set(
          -0.25 + Math.sin(t * 2.5) * 0.12,
          -0.35 + Math.cos(t * 2.0) * 0.16,
          Math.sin(t * 3.2) * 0.18
        );
        glowMat.opacity = 0.85 * appear;
      } else if (t < 8.0) {
        // 3.0~8.0초: 창문을 통과해 방 안으로 팔랑팔랑 날아듦
        root.scale.setScalar(1);
        const u = smoothstep((t - 3.0) / 5.0);
        cubicBezier(startOutside, throughWindow, midRoom, aboveDesk, u, tempPos);

        // 종이가 바람에 날리는 듯한 좌우·상하 팔랑임 (도착할수록 잦아듦)
        const flutterEnv = Math.sin(u * Math.PI);
        tempPos.x += Math.sin(t * 4.4) * 0.1 * flutterEnv;
        tempPos.y += Math.cos(t * 5.2) * 0.065 * flutterEnv;
        root.position.copy(tempPos);

        // 날아오는 동안 앞면이 잘 보이게 살짝 기울이며 흔들림
        card.rotation.set(
          -0.35 - 0.55 * u + Math.sin(t * 5.0) * 0.22 * flutterEnv,
          -0.25 * (1 - u) + Math.cos(t * 3.6) * 0.24 * flutterEnv,
          Math.sin(t * 4.6) * 0.32 * flutterEnv
        );
        glowMat.opacity = 0.72 + 0.18 * Math.sin(t * 5.0);
      } else if (t < 9.2) {
        // 8.0~9.2초: 책상 위로 살포시 내려앉으며 평평하게 눕힘
        root.scale.setScalar(1);
        const land = smoothstep((t - 8.0) / 1.2);
        root.position.lerpVectors(aboveDesk, onDesk, land);
        root.position.y += Math.sin(land * Math.PI) * 0.025;

        // 앞면(분홍 뚜껑과 하트 스티커)이 위(+Y)를 보도록 회전
        card.rotation.set(
          THREE.MathUtils.lerp(-0.9, -Math.PI / 2, land),
          0,
          THREE.MathUtils.lerp(0.05, 0.14, land)
        );
        glowMat.opacity = 0.68 + 0.15 * Math.sin(t * 4.0);
      } else {
        // 9.2초 이후: 책상 위에서 은은하게 반짝이며 대기
        root.scale.setScalar(1);
        root.position.copy(onDesk);
        card.rotation.set(-Math.PI / 2, 0, 0.14);
        glowMat.opacity = 0.58 + 0.18 * Math.sin(t * 3.8);
      }

      // 반짝이 입자들 회전 및 반짝임 + 책상 안착 후 빛 번짐이 책상에 잘리지 않도록 살짝 위로 올림
      const landed = t >= 8.4;
      glowSprite.position.y = landed ? 0.14 : 0;
      glowSprite.scale.setScalar(landed ? 0.54 : 0.7);
      const spread = landed ? 0.72 : 1.0;
      for (const sp of sparkles) {
        const a = sp.angle + t * sp.speed;
        const r = sp.radius * spread;
        sp.mesh.position.set(
          Math.cos(a) * r,
          (landed ? 0.06 : sp.yOffset) + Math.sin(t * 3.2 + sp.angle) * 0.04,
          Math.sin(a) * r * (landed ? 0.85 : 0.6)
        );
        const twinkle = 0.45 + 0.55 * Math.sin(t * 5.0 + sp.angle * 2);
        sp.mat.opacity = twinkle;
        sp.mesh.scale.setScalar(0.65 + 0.55 * twinkle);
      }
    },
    dispose() {
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      textures.forEach((t) => t.dispose());
    }
  };
}
