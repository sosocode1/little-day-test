// LITTLE DAY 광장 꽃 분수 (design/village/fountainConcepts.js F1 시안 기반)
// - 크림색 수조 + 분홍 꽃잎 혹 12개 + 민트 줄기·잎 + 튤립 꽃잎 그릇
// - 물줄기 6개(셰이더) + 노란 꽃술 물기둥 + 포물선 물방울(InstancedMesh) + 수면 물결·반짝이 + 물결 고리
// - 밤 시간대에 물 셰이더가 과하게 튀지 않도록 uBright 유니폼(0.45 + 0.55 * dayFactor) 지원
// - 바닥 반지름 약 1.65 (기존 충돌 원 circle(0, 0, 1.75)과 호환)

import * as THREE from 'three';
import { clay } from './materials.js';

const WATER = 0x3fc1ec; // 또렷한 하늘색 물
const WATER_DEEP = 0x1f8fd6;
const FOAM = 0xeafcff;

function mk(geo, mat, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  m.castShadow = true;
  return m;
}

// 흘러내리는 물 셰이더 (dir = -1이면 위로 솟는 물기둥)
function flowMaterial(dir = 1, speed = 1.4, bands = 5, sheet = 0) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uBright: { value: 1.0 },
      uA: { value: new THREE.Color(WATER) },
      uB: { value: new THREE.Color(FOAM) },
      uDir: { value: dir },
      uSpeed: { value: speed },
      uBands: { value: bands },
      uSheet: { value: sheet }
    },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime, uBright, uDir, uSpeed, uBands, uSheet;
      uniform vec3 uA, uB;
      varying vec2 vUv;
      void main() {
        float wob = sin(vUv.x * 50.0 + uTime * 3.0) * 0.06;
        float f = fract(vUv.y * uBands + uDir * uTime * uSpeed + wob);
        float stripe = smoothstep(0.55, 0.75, f) * (1.0 - smoothstep(0.75, 0.95, f));
        vec3 col = mix(uA, uB, stripe * 0.85);
        // 아래 끝은 거품처럼 하얗게
        col = mix(col, uB, smoothstep(0.18, 0.0, vUv.y) * 0.7);
        float alpha = 0.92;
        if (uSheet > 0.5) {
          float streak = smoothstep(0.35, 1.0, sin(vUv.x * 90.0 + sin(vUv.x * 13.0) * 4.0) * 0.5 + 0.5);
          col = mix(uA, uB, streak * 0.6 + stripe * 0.35);
          col = mix(col, uB, smoothstep(0.15, 0.0, vUv.y) * 0.7);
          alpha = 0.42 + streak * 0.3 + stripe * 0.15;
        }
        gl_FragColor = vec4(col * uBright, alpha);
        #include <colorspace_fragment>
      }
    `,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide
  });
}

// 잔잔하게 반짝이는 수면 셰이더 (가운데서 퍼지는 물결 무늬 + 반짝이 점)
function poolMaterial() {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uBright: { value: 1.0 },
      uA: { value: new THREE.Color(WATER) },
      uD: { value: new THREE.Color(WATER_DEEP) },
      uB: { value: new THREE.Color(FOAM) }
    },
    vertexShader: `
      varying vec2 vP;
      void main() {
        vP = position.xy;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime, uBright;
      uniform vec3 uA, uD, uB;
      varying vec2 vP;
      void main() {
        float r = length(vP);
        vec3 col = mix(uA, uD, smoothstep(0.0, 1.6, r) * 0.45);
        float ring = sin(r * 9.0 - uTime * 3.2);
        col = mix(col, uB, smoothstep(0.82, 1.0, ring) * 0.55);
        // 반짝이 점
        float tw = sin(vP.x * 23.0 + uTime * 1.7) * sin(vP.y * 19.0 - uTime * 1.3);
        col = mix(col, vec3(1.0), smoothstep(0.93, 1.0, tw) * 0.8);
        gl_FragColor = vec4(col * uBright, 1.0);
        #include <colorspace_fragment>
      }
    `
  });
}

function pool(radius, y) {
  const m = new THREE.Mesh(new THREE.CircleGeometry(radius, 40), poolMaterial());
  m.rotation.x = -Math.PI / 2;
  m.position.y = y;
  return m;
}

// 둥근 그릇 (위가 열린 반구를 납작하게)
function bowl(radius, depth, color, y) {
  const g = new THREE.SphereGeometry(radius, 32, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2);
  const m = mk(g, clay(color), 0, y, 0);
  m.scale.y = depth / radius;
  return m;
}

// 휘어 떨어지는 물줄기 (튜브 + 흐르는 셰이더)
function stream(points, radius = 0.05, speed = 1.6) {
  const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)));
  const g = new THREE.TubeGeometry(curve, 16, radius, 8, false);
  // Tube 의 uv.x 가 길이 방향이라 셰이더에서 줄무늬가 흐르도록 uv 를 바꿔 준다
  const uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) {
    const u = uv.getX(i);
    uv.setXY(i, uv.getY(i), 1 - u);
  }
  return new THREE.Mesh(g, flowMaterial(1, speed, 4));
}

// 포물선 물방울 파티클 (InstancedMesh 1개)
function droplets(emitters, count = 60, size = 0.07) {
  const geo = new THREE.SphereGeometry(size, 8, 6);
  const mat = new THREE.MeshStandardMaterial({
    color: FOAM,
    emissive: WATER,
    emissiveIntensity: 0.35,
    roughness: 0.4
  });
  const mesh = new THREE.InstancedMesh(geo, mat, count);
  const seeds = [];
  for (let i = 0; i < count; i++) {
    const e = emitters[i % emitters.length];
    seeds.push({
      e,
      phase: Math.random(),
      spread: (Math.random() - 0.5) * 0.5,
      s: 0.7 + Math.random() * 0.6
    });
  }
  const dummy = new THREE.Object3D();
  mesh.userData.update = (t) => {
    for (let i = 0; i < count; i++) {
      const { e, phase, spread, s } = seeds[i];
      const life = e.life || 1.1;
      const k = (t / life + phase) % 1;
      const tt = k * life;
      const ang = e.angle + spread;
      const vh = e.vh * (0.85 + spread * 0.3);
      const x = e.pos[0] + Math.cos(ang) * vh * tt;
      const z = e.pos[2] + Math.sin(ang) * vh * tt;
      const y = e.pos[1] + e.vy * tt - 4.9 * tt * tt;
      dummy.position.set(x, Math.max(y, e.floor ?? 0), z);
      const sc = (y < (e.floor ?? 0) + 0.02 ? 0 : s) * (k < 0.08 ? k / 0.08 : 1);
      dummy.scale.setScalar(sc);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  };
  return mesh;
}

// 물이 떨어지는 자리에 퍼지는 하얀 물결 고리 (밤 밝기 연동 포함)
function splashRings(radius, y, n = 3) {
  const g = new THREE.Group();
  const baseColor = new THREE.Color(FOAM);
  const mats = [];
  for (let i = 0; i < n; i++) {
    const mat = new THREE.MeshBasicMaterial({
      color: FOAM,
      transparent: true,
      opacity: 0.8,
      depthWrite: false
    });
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.92, 1, 40), mat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = y;
    g.add(ring);
    mats.push([ring, mat, i / n]);
  }
  g.userData.update = (t, bright = 1.0) => {
    for (const [ring, mat, off] of mats) {
      const k = (t * 0.45 + off) % 1;
      ring.scale.setScalar(radius * (1 + k * 0.35));
      mat.opacity = 0.7 * (1 - k);
      mat.color.copy(baseColor).multiplyScalar(bright);
    }
  };
  return g;
}

// 모든 물 셰이더 시간·밝기(uTime, uBright) 및 부품 update를 한 번에 갱신
function attachUpdate(group) {
  const shaders = [];
  const updaters = [];
  group.traverse((o) => {
    if (o.material && o.material.uniforms && o.material.uniforms.uTime) {
      shaders.push(o.material);
    }
    if (o !== group && o.userData.update) {
      updaters.push(o.userData.update);
    }
  });
  group.userData.update = (t, bright = 1.0) => {
    for (const m of shaders) {
      m.uniforms.uTime.value = t;
      if (m.uniforms.uBright) {
        m.uniforms.uBright.value = bright;
      }
    }
    for (const u of updaters) {
      u(t, bright);
    }
  };
  return group;
}

// F1. 꽃 분수: 크림 수조 + 꽃잎 혹 12개 + 민트 줄기·잎 + 튤립 꽃잎 그릇 + 물줄기 6개 + 꽃술 물방울
export function createFlowerFountain() {
  const g = new THREE.Group();
  g.name = 'fountain';
  const cream = 0xfff0dc;
  const pink = 0xff8fb1;
  const pinkDeep = 0xf0668f;
  const mint = 0x7fd8b6;

  // 수조: 크림색 몸통 + 둘레에 통통한 꽃잎 혹 12개
  g.add(mk(new THREE.CylinderGeometry(1.55, 1.62, 0.42, 40), clay(cream), 0, 0.21, 0));
  const petalGeo = new THREE.SphereGeometry(0.3, 14, 10);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const p = mk(petalGeo, clay(i % 2 ? pink : 0xffb3c8), Math.cos(a) * 1.55, 0.42, Math.sin(a) * 1.55);
    p.scale.set(1, 0.55, 1);
    g.add(p);
  }
  g.add(pool(1.45, 0.43));

  // 줄기 + 잎 두 장
  g.add(mk(new THREE.CylinderGeometry(0.16, 0.24, 1.05, 16), clay(mint), 0, 0.85, 0));
  for (const s of [-1, 1]) {
    const leaf = mk(new THREE.SphereGeometry(0.28, 14, 10), clay(0x5cc48f), s * 0.3, 0.8, 0);
    leaf.scale.set(1.2, 0.35, 0.7);
    leaf.rotation.z = s * 0.5;
    g.add(leaf);
  }

  // 튤립 꽃잎 그릇: 꽃잎 6장이 둘러싼 컵
  const cupY = 1.35;
  g.add(bowl(0.62, 0.38, pinkDeep, cupY + 0.36));
  const tips = [];
  const cupPetalGeo = new THREE.SphereGeometry(0.36, 16, 12);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + Math.PI / 6;
    const pt = mk(cupPetalGeo, clay(i % 2 ? pink : 0xffa3c0), Math.cos(a) * 0.48, cupY + 0.28, Math.sin(a) * 0.48);
    pt.scale.set(0.75, 0.62, 0.42);
    pt.lookAt(Math.cos(a) * 3, cupY + 2.2, Math.sin(a) * 3);
    g.add(pt);
    tips.push(a);
  }
  g.add(pool(0.5, cupY + 0.46));

  // 꽃잎 끝마다 휘어 떨어지는 물줄기 6개 → 아래 수조로
  for (const a of tips) {
    const c = Math.cos(a);
    const s = Math.sin(a);
    g.add(
      stream(
        [
          [c * 0.62, cupY + 0.5, s * 0.62],
          [c * 0.92, cupY + 0.42, s * 0.92],
          [c * 1.12, cupY - 0.1, s * 1.12],
          [c * 1.2, 0.44, s * 1.2]
        ],
        0.055
      )
    );
  }
  g.add(splashRings(1.2, 0.44));

  // 꽃 가운데 노란 꽃술 + 퐁퐁 솟는 물 + 물방울
  g.add(mk(new THREE.SphereGeometry(0.14, 14, 10), clay(0xffd84d), 0, cupY + 0.5, 0));
  const jet = new THREE.Mesh(
    new THREE.CylinderGeometry(0.05, 0.1, 0.55, 12, 1, true),
    flowMaterial(-1, 1.8, 3)
  );
  jet.position.y = cupY + 0.8;
  g.add(jet);

  const em = [];
  for (let i = 0; i < 8; i++) {
    em.push({
      pos: [0, cupY + 1.05, 0],
      angle: (i / 8) * Math.PI * 2,
      vh: 0.55,
      vy: 1.6,
      life: 0.62,
      floor: cupY + 0.45
    });
  }
  g.add(droplets(em, 48, 0.055));

  return attachUpdate(g);
}
