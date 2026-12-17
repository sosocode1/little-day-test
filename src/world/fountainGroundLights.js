// LITTLE DAY 광장 꽃 분수 둘레 바닥등 8개 + 바닥 빛 번짐 + 공용 PointLight 1개
// - 분수 중심(0, 0) 기준 반지름 2.3 원 위에 22.5° 오프셋으로 8등분 배치
// - 지오메트리·재질·그라데이션 캔버스 텍스처를 8개가 공유하고 castShadow는 꺼서 성능 부담 최소화

import * as THREE from 'three';
import { clay } from './materials.js';

export const GROUND_LIGHT_COUNT = 8;
export const GROUND_LIGHT_RADIUS = 2.3;
export const GROUND_LIGHT_ANGLE_OFFSET = Math.PI / 8; // 22.5° (남쪽 큰길·노점 축을 비우고 바닥 별 무늬 사이칸에 배치)
export const GROUND_LIGHT_COLLIDER_RADIUS = 0.18;

export const FOUNTAIN_GROUND_LIGHT_POSITIONS = Array.from({ length: GROUND_LIGHT_COUNT }, (_, i) => {
  const angle = (i / GROUND_LIGHT_COUNT) * Math.PI * 2 + GROUND_LIGHT_ANGLE_OFFSET;
  return [Math.cos(angle) * GROUND_LIGHT_RADIUS, Math.sin(angle) * GROUND_LIGHT_RADIUS];
});

// 가운데가 밝고 바깥이 투명해지는 동그란 그라데이션 텍스처 1장 생성
function createGlowTexture() {
  if (typeof document === 'undefined') return null;
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const half = size / 2;
  const grad = ctx.createRadialGradient(half, half, 0, half, half, half);
  grad.addColorStop(0.0, 'rgba(255, 255, 255, 1.0)');
  grad.addColorStop(0.35, 'rgba(255, 255, 255, 0.65)');
  grad.addColorStop(0.7, 'rgba(255, 255, 255, 0.22)');
  grad.addColorStop(1.0, 'rgba(255, 255, 255, 0.0)');

  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createFountainGroundLights() {
  const group = new THREE.Group();
  group.name = 'fountain-ground-lights';

  // 광장 안쪽 링(y = 0.072) 위에 자연스럽게 앉는 통통한 버섯/꽃봉오리 바닥등 공유 지오메트리
  const baseGeo = new THREE.CylinderGeometry(0.11, 0.14, 0.08, 16);
  const stemGeo = new THREE.CylinderGeometry(0.065, 0.095, 0.12, 14);
  const collarGeo = new THREE.SphereGeometry(0.115, 14, 10);
  const bulbGeo = new THREE.SphereGeometry(0.135, 16, 12);
  const glowGeo = new THREE.CircleGeometry(0.82, 24);

  // 꽃 분수 팔레트(크림·민트·연분홍)와 어울리는 클레이 재질
  const baseMat = clay(0xfff0dc);
  const stemMat = clay(0x7fd8b6);
  const collarMat = clay(0xffb3c8);

  // 빛나는 갓 공유 재질 (nightEffects.js에서 emissiveIntensity 제어)
  const bulbMat = new THREE.MeshStandardMaterial({
    color: 0xfff1b8,
    emissive: 0xffdf88,
    emissiveIntensity: 0.1,
    roughness: 0.85
  });

  // 바닥 빛 번짐 원판 공유 재질 (nightEffects.js에서 opacity·visible 제어)
  const glowTex = createGlowTexture();
  const glowMat = new THREE.MeshBasicMaterial({
    map: glowTex,
    color: 0xffdf88,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1
  });

  for (const [x, z] of FOUNTAIN_GROUND_LIGHT_POSITIONS) {
    const unit = new THREE.Group();
    unit.position.set(x, 0, z);

    const base = new THREE.Mesh(baseGeo, baseMat);
    base.position.y = 0.1;
    base.castShadow = false;
    unit.add(base);

    const stem = new THREE.Mesh(stemGeo, stemMat);
    stem.position.y = 0.18;
    stem.castShadow = false;
    unit.add(stem);

    const collar = new THREE.Mesh(collarGeo, collarMat);
    collar.position.y = 0.23;
    collar.scale.set(1, 0.42, 1);
    collar.castShadow = false;
    unit.add(collar);

    const bulb = new THREE.Mesh(bulbGeo, bulbMat);
    bulb.name = 'ground-light-bulb';
    bulb.position.y = 0.31;
    bulb.scale.set(1.05, 0.88, 1.05);
    bulb.castShadow = false;
    unit.add(bulb);

    // 광장 안쪽 링(y=0.072) 및 방사형 줄(y=0.075) 위 y=0.085에 배치해 z-fighting 방지
    const glow = new THREE.Mesh(glowGeo, glowMat);
    glow.name = 'ground-light-glow';
    glow.rotation.x = -Math.PI / 2;
    glow.position.y = 0.085;
    glow.visible = false;
    glow.castShadow = false;
    unit.add(glow);

    group.add(unit);
  }

  // 그룹 전체 공용 PointLight 1개 (그림자 계산 비활성화)
  const fountainLight = new THREE.PointLight(0xffdf88, 0, 7.0, 1.3);
  fountainLight.name = 'fountain-ground-light';
  fountainLight.position.set(0, 0.8, 0);
  fountainLight.castShadow = false;
  group.add(fountainLight);

  return group;
}
