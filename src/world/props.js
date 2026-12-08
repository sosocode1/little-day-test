import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { clay, glow } from './materials.js';

const rbox = (w, h, d, r = 0.06) => new RoundedBoxGeometry(w, h, d, 3, r);
const cyl = (rt, rb, h, seg = 16) => new THREE.CylinderGeometry(rt, rb, h, seg);

function mk(geo, material, [x, y, z]) {
  const m = new THREE.Mesh(geo, material);
  m.position.set(x, y, z);
  return m;
}

export function createLamp() {
  const g = new THREE.Group();
  g.name = 'lamp';
  g.add(mk(cyl(0.1, 0.14, 0.2), clay(0x7a6658), [0, 0.1, 0]));
  g.add(mk(cyl(0.045, 0.06, 1.9), clay(0x7a6658), [0, 1.05, 0]));

  // 가로등 전구: 주간/야간 발광 제어가 가능한 독립 재질
  const bulbMat = new THREE.MeshStandardMaterial({
    color: 0xfff1b8,
    emissive: 0xffdf88,
    emissiveIntensity: 0.1,
    roughness: 1
  });
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.2, 14, 10), bulbMat);
  bulb.name = 'lamp-bulb';
  bulb.position.set(0, 2.1, 0);
  g.add(bulb);

  // 야간 가로등 웜 라이트 (기본 강도 0, 야간에 점등)
  const lampLight = new THREE.PointLight(0xffdf88, 0, 9.0, 1.3);
  lampLight.name = 'lamp-light';
  lampLight.position.set(0, 2.05, 0);
  g.add(lampLight);

  g.add(mk(new THREE.ConeGeometry(0.26, 0.2, 12), clay(0xff7f9f), [0, 2.38, 0]));
  g.traverse((o) => {
    if (o.isMesh && o.name !== 'lamp-bulb') o.castShadow = true;
  });
  return g;
}

// 벤치 (정면 = 로컬 +z)
export function createBench() {
  const g = new THREE.Group();
  g.name = 'bench';
  const wood = clay(0xc98d5a);
  g.add(mk(rbox(1.6, 0.1, 0.5), wood, [0, 0.45, 0]));
  g.add(mk(rbox(1.6, 0.45, 0.08), wood, [0, 0.78, -0.22]));
  g.add(mk(rbox(0.1, 0.45, 0.45), clay(0xb27a4c), [-0.65, 0.22, 0]));
  g.add(mk(rbox(0.1, 0.45, 0.45), clay(0xb27a4c), [0.65, 0.22, 0]));
  g.traverse((o) => (o.castShadow = o.isMesh));
  return g;
}

export function createFountain() {
  const g = new THREE.Group();
  g.name = 'fountain';
  g.add(mk(cyl(1.6, 1.7, 0.4, 32), clay(0xe6d8c3), [0, 0.2, 0]));
  g.add(mk(cyl(1.35, 1.35, 0.06, 32), clay(0x5cc0e6), [0, 0.38, 0]));
  g.add(mk(cyl(0.2, 0.28, 1.1, 14), clay(0xe6d8c3), [0, 0.9, 0]));
  g.add(mk(new THREE.SphereGeometry(0.34, 16, 12), clay(0x5cc0e6), [0, 1.5, 0]));
  g.add(mk(cyl(0.7, 0.5, 0.15, 24), clay(0xe6d8c3), [0, 1.05, 0]));
  g.traverse((o) => (o.castShadow = o.isMesh));
  return g;
}

// 마을 입구 아치 (북쪽 숲 입구용 — 유지)
export function createGate(halfWidth = 2.5) {
  const g = new THREE.Group();
  g.name = 'gate';
  const trim = clay(0xfffaf2);
  for (const s of [-1, 1]) {
    g.add(mk(rbox(0.7, 2.4, 0.7, 0.15), trim, [s * halfWidth, 1.2, 0]));
    g.add(mk(new THREE.SphereGeometry(0.42, 14, 10), clay(0xff7f9f), [s * halfWidth, 2.55, 0]));
  }
  g.add(mk(rbox(halfWidth * 2 + 0.7, 0.45, 0.55, 0.15), clay(0xff7f9f), [0, 2.3, 0]));
  g.add(mk(rbox(1.7, 0.6, 0.12, 0.06), clay(0x6fc79a), [0, 1.8, 0.05]));
  g.traverse((o) => (o.castShadow = o.isMesh));
  return g;
}

const roundGateSphere = new THREE.SphereGeometry(1, 14, 10);

// 둥근 배 그림 엠블럼 텍스처 (글자 없이 돛단배 + 물결 그림만)
function boatEmblemTexture(bg = '#3a7fc7') {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const x = c.getContext('2d');
  x.fillStyle = bg;
  x.beginPath();
  x.arc(128, 128, 128, 0, Math.PI * 2);
  x.fill();
  x.strokeStyle = 'rgba(255,246,230,0.6)';
  x.lineWidth = 8;
  x.beginPath();
  x.arc(128, 128, 112, 0, Math.PI * 2);
  x.stroke();
  // 돛단배 + 물결 (지름의 절반 정도 크기)
  x.fillStyle = '#fff6e6';
  x.beginPath();
  x.moveTo(128, 66);
  x.lineTo(128, 140);
  x.lineTo(176, 140);
  x.closePath();
  x.fill();
  x.beginPath();
  x.moveTo(122, 82);
  x.lineTo(122, 140);
  x.lineTo(88, 140);
  x.closePath();
  x.fill();
  x.fillStyle = '#ff7f9f';
  x.beginPath();
  x.moveTo(78, 148);
  x.lineTo(178, 148);
  x.quadraticCurveTo(170, 176, 128, 176);
  x.quadraticCurveTo(86, 176, 78, 148);
  x.fill();
  x.strokeStyle = '#fff6e6';
  x.lineWidth = 7;
  x.lineCap = 'round';
  x.beginPath();
  for (let i = 0; i < 4; i++) {
    const sx = 82 + i * 24;
    x.moveTo(sx, 192);
    x.quadraticCurveTo(sx + 6, 184, sx + 12, 192);
    x.quadraticCurveTo(sx + 18, 200, sx + 24, 192);
  }
  x.stroke();
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// 꽃 장식: 앞(+z)을 보는 5장 꽃잎 + 노란 가운데 + 잎 2장
function flowerTopper(parent, [x, y, z], size = 1, petal = 0xff7f9f) {
  const f = new THREE.Group();
  f.position.set(x, y, z);
  f.scale.setScalar(size);
  const petalMat = clay(petal);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 + Math.PI / 2;
    const p = mk(roundGateSphere, petalMat, [Math.cos(a) * 0.28, Math.sin(a) * 0.28, 0]);
    p.scale.set(0.2, 0.2, 0.1);
    p.castShadow = true;
    f.add(p);
  }
  const center = mk(roundGateSphere, clay(0xffc531), [0, 0, 0.06]);
  center.scale.set(0.15, 0.15, 0.1);
  center.castShadow = true;
  f.add(center);

  const leafMat = clay(0x5fb35a);
  for (const s of [-1, 1]) {
    const leaf = mk(roundGateSphere, leafMat, [s * 0.36, -0.42, -0.02]);
    leaf.scale.set(0.2, 0.09, 0.08);
    leaf.rotation.z = s * 0.5;
    leaf.castShadow = true;
    f.add(leaf);
  }
  parent.add(f);
  return f;
}

// 새 마을 입구 게이트 (통통한 마디 구슬 기둥·가로대 + 꽃 장식 + 작은 둥근 배 그림 엠블럼)
export function createRoundGate({ halfWidth = 2.7, pillar = 0xfff1dc, cap = 0xff7f9f } = {}) {
  const g = new THREE.Group();
  g.name = 'round-gate';
  const PH = 3.6;
  const baseMat = clay(0xd9c2a3);
  const pillarMat = clay(pillar);

  const addShadowMesh = (geo, mat, pos) => {
    const m = mk(geo, mat, pos);
    m.castShadow = true;
    g.add(m);
    return m;
  };

  // 1. 둥근 받침 + 통통한 마디 구슬 기둥 2개 + 양 끝 둥근 구슬 위 분홍 꽃
  const knots = [
    [0.75, 0.5],
    [1.65, 0.46],
    [2.55, 0.5],
    [3.3, 0.44]
  ];
  const baseGeo = cyl(0.62, 0.7, 0.3, 20);
  const shaftGeo = cyl(0.38, 0.38, PH - 0.3, 16);

  for (const s of [-1, 1]) {
    const x = s * halfWidth;
    addShadowMesh(baseGeo, baseMat, [x, 0.15, 0]);
    for (const [ky, kr] of knots) {
      addShadowMesh(roundGateSphere, pillarMat, [x, ky, 0]).scale.set(kr, 0.52, kr);
    }
    addShadowMesh(shaftGeo, pillarMat, [x, PH / 2 + 0.15, 0]);
    addShadowMesh(roundGateSphere, pillarMat, [x, PH + 0.2, 0]).scale.set(0.44, 0.4, 0.44);
    flowerTopper(g, [x, PH + 0.95, 0], 1.0, cap);
  }

  // 2. 위 가로대: 기둥과 같은 크림색 마디 구슬로 이어 한 몸처럼 구성
  const barY = PH + 0.05;
  const barCore = addShadowMesh(cyl(0.36, 0.36, halfWidth * 2, 16), pillarMat, [0, barY, 0]);
  barCore.rotation.z = Math.PI / 2;
  const n = 7;
  for (let i = 0; i < n; i++) {
    const x = -halfWidth + ((i + 0.5) * halfWidth * 2) / n;
    addShadowMesh(roundGateSphere, pillarMat, [x, barY, 0]).scale.set(0.5, 0.46, 0.46);
  }

  // 3. 가로대 가운데 더 큰 꽃 (1.35배)
  flowerTopper(g, [0, barY + 0.95, 0], 1.35, cap);

  // 4. 가로대 앞면에 작은 둥근 배 그림 엠블럼 (글자 없음)
  const tex = boatEmblemTexture();
  const em = new THREE.Group();
  const r = 0.36;
  const rim = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.14, 32), clay(0x9a6440));
  rim.rotation.x = Math.PI / 2;
  rim.castShadow = true;
  em.add(rim);
  const faceMat = tex
    ? new THREE.MeshBasicMaterial({ map: tex })
    : new THREE.MeshBasicMaterial({ color: 0x3a7fc7 });
  for (const s of [-1, 1]) {
    const face = new THREE.Mesh(new THREE.CircleGeometry(r * 0.9, 32), faceMat);
    face.position.z = s * 0.075;
    face.rotation.y = s > 0 ? 0 : Math.PI;
    em.add(face);
  }
  em.position.set(0, barY - 0.05, 0.5);
  g.add(em);

  return g;
}

// 안내 표지판
export function createSign(color = 0x6fc79a) {
  const g = new THREE.Group();
  g.name = 'sign';
  g.add(mk(cyl(0.05, 0.05, 1.2, 8), clay(0xb27a4c), [0, 0.6, 0]));
  g.add(mk(rbox(0.8, 0.45, 0.08), clay(color), [0, 1.2, 0]));
  g.traverse((o) => (o.castShadow = o.isMesh));
  return g;
}
