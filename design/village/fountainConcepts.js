// 광장 분수 시안 3종 (게임 미연결). 동글동글 마을 + 판타지 하늘에 어울리게, 물이 흐르는 게 보이도록.
// 공통: 바닥 지름은 기존 분수와 비슷(반지름 약 1.65) → 충돌 원 circle(0, 0, 1.75) 그대로 써도 됨.
// 물 움직임은 가벼운 셰이더(줄무늬가 흘러내림) + 물방울 InstancedMesh 1개 + 물결 고리 몇 개만 사용.
// 사용: const f = createFountainF1(); scene.add(f); 매 프레임 f.userData.update(초)
import * as THREE from 'three';
import { clay } from '../../src/world/materials.js';

const WATER = 0x3fc1ec; // 또렷한 하늘색 물
const WATER_DEEP = 0x1f8fd6;
const FOAM = 0xeafcff;

function mk(geo, mat, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  m.castShadow = true;
  return m;
}

// ---------- 공통 물 재질 ----------

// 흘러내리는 물 (원기둥 벽, 줄무늬가 아래로 흐름). dir = -1 이면 위로 솟음 (가운데 물기둥)
function flowMaterial(dir = 1, speed = 1.4, bands = 5, sheet = 0) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uA: { value: new THREE.Color(WATER) },
      uB: { value: new THREE.Color(FOAM) },
      uDir: { value: dir },
      uSpeed: { value: speed },
      uBands: { value: bands },
      uSheet: { value: sheet },
    },
    vertexShader: `
      varying vec2 vUv;
      void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
    `,
    fragmentShader: `
      uniform float uTime, uDir, uSpeed, uBands, uSheet;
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
          // 얇은 물 커튼: 세로 물줄기 결 + 아래로 흐르는 옅은 띠, 반쯤 비쳐 안쪽 그릇이 보이게
          float streak = smoothstep(0.35, 1.0, sin(vUv.x * 90.0 + sin(vUv.x * 13.0) * 4.0) * 0.5 + 0.5);
          col = mix(uA, uB, streak * 0.6 + stripe * 0.35);
          col = mix(col, uB, smoothstep(0.15, 0.0, vUv.y) * 0.7);
          alpha = 0.42 + streak * 0.3 + stripe * 0.15;
        }
        gl_FragColor = vec4(col, alpha);
        #include <colorspace_fragment>
      }
    `,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
}

// 잔잔하게 반짝이는 물 표면 (위에서 내려다보는 원판). 가운데서 퍼지는 물결 무늬
function poolMaterial() {
  return new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uA: { value: new THREE.Color(WATER) }, uD: { value: new THREE.Color(WATER_DEEP) }, uB: { value: new THREE.Color(FOAM) } },
    vertexShader: `
      varying vec2 vP;
      void main() { vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
    `,
    fragmentShader: `
      uniform float uTime; uniform vec3 uA, uD, uB; varying vec2 vP;
      void main() {
        float r = length(vP);
        vec3 col = mix(uA, uD, smoothstep(0.0, 1.6, r) * 0.45);
        float ring = sin(r * 9.0 - uTime * 3.2);
        col = mix(col, uB, smoothstep(0.82, 1.0, ring) * 0.55);
        // 반짝이 점
        float tw = sin(vP.x * 23.0 + uTime * 1.7) * sin(vP.y * 19.0 - uTime * 1.3);
        col = mix(col, vec3(1.0), smoothstep(0.93, 1.0, tw) * 0.8);
        gl_FragColor = vec4(col, 1.0);
        #include <colorspace_fragment>
      }
    `,
  });
}

function pool(radius, y) {
  const m = new THREE.Mesh(new THREE.CircleGeometry(radius, 40), poolMaterial());
  m.rotation.x = -Math.PI / 2;
  m.position.y = y;
  return m;
}

// 흘러내리는 물 커튼 (위 반지름 → 아래 반지름, 위 높이 → 아래 높이)
function curtain(rTop, rBot, yTop, yBot, speed = 1.4) {
  const h = yTop - yBot;
  const g = new THREE.CylinderGeometry(rTop, rBot, h, 36, 1, true);
  const m = new THREE.Mesh(g, flowMaterial(1, speed, 3 + h * 2, 1));
  m.position.y = yBot + h / 2;
  return m;
}

// 가는 물줄기 (점 a 에서 b 로 휘어 떨어짐). 튜브 + 흐르는 셰이더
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

// 물방울: 정해진 출발점에서 포물선으로 튀어 오르고 떨어짐 (InstancedMesh 1개)
function droplets(emitters, count = 60, size = 0.07) {
  const geo = new THREE.SphereGeometry(size, 8, 6);
  const mat = new THREE.MeshStandardMaterial({ color: FOAM, emissive: WATER, emissiveIntensity: 0.35, roughness: 0.4 });
  const mesh = new THREE.InstancedMesh(geo, mat, count);
  const seeds = [];
  for (let i = 0; i < count; i++) {
    const e = emitters[i % emitters.length];
    seeds.push({ e, phase: Math.random(), spread: (Math.random() - 0.5) * 0.5, s: 0.7 + Math.random() * 0.6 });
  }
  const dummy = new THREE.Object3D();
  mesh.userData.update = (t) => {
    for (let i = 0; i < count; i++) {
      const { e, phase, spread, s } = seeds[i];
      const life = e.life || 1.1;
      const k = ((t / life + phase) % 1);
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

// 물이 떨어지는 자리에 퍼지는 하얀 물결 고리
function splashRings(radius, y, n = 3) {
  const g = new THREE.Group();
  const mats = [];
  for (let i = 0; i < n; i++) {
    const mat = new THREE.MeshBasicMaterial({ color: FOAM, transparent: true, opacity: 0.8, depthWrite: false });
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.92, 1, 40), mat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = y;
    g.add(ring);
    mats.push([ring, mat, i / n]);
  }
  g.userData.update = (t) => {
    for (const [ring, mat, off] of mats) {
      const k = (t * 0.45 + off) % 1;
      ring.scale.setScalar(radius * (1 + k * 0.35));
      mat.opacity = 0.7 * (1 - k);
    }
  };
  return g;
}

// 모든 움직이는 부품의 update 와 셰이더 시간을 한 번에 돌려주는 함수
function attachUpdate(group) {
  const shaders = [];
  const updaters = [];
  group.traverse((o) => {
    if (o.material && o.material.uniforms && o.material.uniforms.uTime) shaders.push(o.material);
    if (o !== group && o.userData.update) updaters.push(o.userData.update);
  });
  group.userData.update = (t) => {
    for (const m of shaders) m.uniforms.uTime.value = t;
    for (const u of updaters) u(t);
  };
  return group;
}

// 동글동글한 통통 테두리 (도넛)
function rim(radius, tube, color, y) {
  const m = mk(new THREE.TorusGeometry(radius, tube, 14, 48), clay(color), 0, y, 0);
  m.rotation.x = Math.PI / 2;
  return m;
}

// 둥근 그릇 (위가 열린 반구를 납작하게)
function bowl(radius, depth, color, y) {
  const g = new THREE.SphereGeometry(radius, 32, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2);
  const m = mk(g, clay(color), 0, y, 0);
  m.scale.y = depth / radius;
  return m;
}

// 바닥 받침 (둥근 몸통 수조)
function basin(r, h, body, rimColor) {
  const g = new THREE.Group();
  g.add(mk(new THREE.CylinderGeometry(r, r + 0.08, h, 40), clay(body), 0, h / 2, 0));
  g.add(rim(r - 0.02, 0.2, rimColor, h));
  return g;
}

// =====================================================================
// F1. 꽃 분수: 꽃잎 테두리 수조 + 튤립 꽃잎 그릇, 꽃잎 끝마다 물줄기가 떨어지고 꽃 가운데서 물이 퐁퐁
// =====================================================================
export function createFountainF1() {
  const g = new THREE.Group();
  g.name = 'fountain';
  const cream = 0xfff0dc, pink = 0xff8fb1, pinkDeep = 0xf0668f, mint = 0x7fd8b6;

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
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + Math.PI / 6;
    const pt = mk(new THREE.SphereGeometry(0.36, 16, 12), clay(i % 2 ? pink : 0xffa3c0), Math.cos(a) * 0.48, cupY + 0.28, Math.sin(a) * 0.48);
    pt.scale.set(0.75, 0.62, 0.42);
    pt.lookAt(Math.cos(a) * 3, cupY + 2.2, Math.sin(a) * 3);
    g.add(pt);
    tips.push(a);
  }
  g.add(pool(0.5, cupY + 0.46));

  // 꽃잎 끝마다 휘어 떨어지는 물줄기 6개 → 아래 수조로
  for (const a of tips) {
    const c = Math.cos(a), s = Math.sin(a);
    g.add(stream([[c * 0.62, cupY + 0.5, s * 0.62], [c * 0.92, cupY + 0.42, s * 0.92], [c * 1.12, cupY - 0.1, s * 1.12], [c * 1.2, 0.44, s * 1.2]], 0.055));
  }
  g.add(splashRings(1.2, 0.44));

  // 꽃 가운데 노란 꽃술 + 퐁퐁 솟는 물
  g.add(mk(new THREE.SphereGeometry(0.14, 14, 10), clay(0xffd84d), 0, cupY + 0.5, 0));
  const jet = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.1, 0.55, 12, 1, true), flowMaterial(-1, 1.8, 3));
  jet.position.y = cupY + 0.8;
  g.add(jet);
  const em = [];
  for (let i = 0; i < 8; i++) em.push({ pos: [0, cupY + 1.05, 0], angle: (i / 8) * Math.PI * 2, vh: 0.55, vy: 1.6, life: 0.62, floor: cupY + 0.45 });
  g.add(droplets(em, 48, 0.055));

  return attachUpdate(g);
}

// =====================================================================
// F2. 3단 케이크 분수: 통통한 그릇 3단, 각 단 가장자리로 물이 커튼처럼 흘러내리고 맨 위는 물 우산
// =====================================================================
export function createFountainF2() {
  const g = new THREE.Group();
  g.name = 'fountain';
  const cream = 0xfff0dc, mint = 0x63cfae, coral = 0xff8a7a, sky = 0x7ab8ff;

  // 1단: 바닥 수조
  g.add(basin(1.55, 0.42, cream, mint));
  g.add(pool(1.48, 0.43));
  g.add(splashRings(1.15, 0.44));

  // 기둥
  g.add(mk(new THREE.CylinderGeometry(0.2, 0.3, 1.9, 16), clay(cream), 0, 1.15, 0));
  // 기둥에 감긴 구슬 마디 (게이트 기둥과 통일감)
  for (const y of [0.7, 1.55]) g.add(mk(new THREE.SphereGeometry(0.32, 16, 12), clay(cream), 0, y, 0));

  // 2단 그릇
  const y2 = 1.05;
  g.add(bowl(0.95, 0.32, cream, y2 + 0.3));
  g.add(rim(0.93, 0.11, coral, y2 + 0.3));
  g.add(pool(0.88, y2 + 0.26));
  g.add(curtain(0.98, 1.08, y2 + 0.3, 0.38, 1.6));

  // 3단 그릇
  const y3 = 1.85;
  g.add(bowl(0.58, 0.22, cream, y3 + 0.22));
  g.add(rim(0.56, 0.085, sky, y3 + 0.22));
  g.add(pool(0.52, y3 + 0.19));
  g.add(curtain(0.6, 0.7, y3 + 0.22, y2 + 0.28, 1.6));

  // 맨 위: 동그란 꼭지 + 물 우산 (사방으로 퍼지며 떨어지는 물방울)
  g.add(mk(new THREE.SphereGeometry(0.16, 14, 10), clay(coral), 0, y3 + 0.35, 0));
  const jet = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.08, 0.5, 12, 1, true), flowMaterial(-1, 2.0, 3));
  jet.position.y = y3 + 0.65;
  g.add(jet);
  const em = [];
  for (let i = 0; i < 12; i++) em.push({ pos: [0, y3 + 0.9, 0], angle: (i / 12) * Math.PI * 2, vh: 0.75, vy: 1.3, life: 0.7, floor: y3 + 0.18 });
  g.add(droplets(em, 72, 0.055));

  return attachUpdate(g);
}

// =====================================================================
// F3. 고래 분수: 통통한 수조 안에 동그란 아기 고래가 머리 위로 물을 뿜음 (섬·바다 느낌)
// =====================================================================
export function createFountainF3() {
  const g = new THREE.Group();
  g.name = 'fountain';
  const cream = 0xfff0dc, coral = 0xff8a7a, whale = 0x4f8fe8, belly = 0xdff3ff;

  g.add(basin(1.58, 0.48, cream, coral));
  g.add(pool(1.5, 0.49));
  // 수조 안 연잎 + 작은 꽃
  for (const [x, z, r] of [[-1.0, 0.55, 0.26], [0.95, -0.7, 0.22], [-0.6, -1.0, 0.2]]) {
    const pad = mk(new THREE.CylinderGeometry(r, r, 0.04, 18, 1, false, 0.4, Math.PI * 1.8), clay(0x5cc48f), x, 0.51, z);
    g.add(pad);
    g.add(mk(new THREE.SphereGeometry(0.07, 10, 8), clay(0xff8fb1), x + 0.05, 0.56, z));
  }

  // 받침 바위 (통통한 돌)
  const rock = mk(new THREE.SphereGeometry(0.55, 18, 12), clay(0xb9c6d6), 0, 0.42, 0);
  rock.scale.y = 0.6;
  g.add(rock);

  // 고래: 동그란 몸 + 흰 배 + 꼬리 + 지느러미 + 눈 + 볼터치
  const wg = new THREE.Group();
  wg.position.set(0, 0.95, 0);
  const body = mk(new THREE.SphereGeometry(0.6, 24, 18), clay(whale), 0, 0, 0);
  body.scale.set(1.15, 0.92, 1);
  wg.add(body);
  const bel = mk(new THREE.SphereGeometry(0.5, 20, 14), clay(belly), 0, -0.18, 0.2);
  bel.scale.set(1.05, 0.7, 0.9);
  wg.add(bel);
  // 꼬리 (뒤쪽 위로 들림, 하트 모양 두 덩이)
  const tail = new THREE.Group();
  tail.position.set(0, 0.25, -0.65);
  tail.rotation.x = -0.6;
  tail.add(mk(new THREE.CylinderGeometry(0.12, 0.22, 0.4, 12), clay(whale), 0, 0.15, 0));
  for (const s of [-1, 1]) {
    const lobe = mk(new THREE.SphereGeometry(0.2, 14, 10), clay(whale), s * 0.17, 0.38, 0);
    lobe.scale.set(1.2, 0.5, 0.8);
    lobe.rotation.z = s * 0.4;
    tail.add(lobe);
  }
  wg.add(tail);
  for (const s of [-1, 1]) {
    const fin = mk(new THREE.SphereGeometry(0.2, 12, 8), clay(whale), s * 0.62, -0.2, 0.15);
    fin.scale.set(0.9, 0.35, 0.6);
    fin.rotation.z = s * -0.5;
    wg.add(fin);
    // 눈 + 반짝이 + 볼터치
    wg.add(mk(new THREE.SphereGeometry(0.075, 12, 8), clay(0x26304a), s * 0.25, 0.08, 0.53));
    wg.add(mk(new THREE.SphereGeometry(0.025, 8, 6), clay(0xffffff), s * 0.25 + 0.02, 0.11, 0.6));
    const blush = mk(new THREE.SphereGeometry(0.075, 12, 8), clay(0xff9bb8), s * 0.38, -0.06, 0.47);
    blush.scale.set(1.2, 0.6, 0.4);
    wg.add(blush);
  }
  // 웃는 입
  const smile = mk(new THREE.TorusGeometry(0.08, 0.018, 8, 16, Math.PI), clay(0x26304a), 0, -0.04, 0.58);
  smile.rotation.z = Math.PI;
  wg.add(smile);
  // 머리 위 숨구멍
  wg.add(mk(new THREE.CylinderGeometry(0.06, 0.08, 0.08, 12), clay(0x3a72c4), 0, 0.53, 0.05));
  g.add(wg);

  // 숨구멍에서 솟는 물기둥 + 야자수처럼 퍼져 떨어지는 물줄기 5개 + 물방울
  const spoutY = 1.5;
  const jet = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, 0.75, 12, 1, true), flowMaterial(-1, 2.2, 4));
  jet.position.set(0, spoutY + 0.37, 0.05);
  g.add(jet);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 + 0.3;
    const c = Math.cos(a), s = Math.sin(a);
    g.add(stream([[0, spoutY + 0.72, 0.05], [c * 0.35, spoutY + 0.95, s * 0.35], [c * 0.8, spoutY + 0.6, s * 0.8], [c * 1.05, 0.5, s * 1.05]], 0.045, 1.8));
  }
  const em = [];
  for (let i = 0; i < 10; i++) em.push({ pos: [0, spoutY + 0.8, 0.05], angle: (i / 10) * Math.PI * 2, vh: 0.9, vy: 1.4, life: 0.85, floor: 0.5 });
  g.add(droplets(em, 60, 0.055));
  g.add(splashRings(1.05, 0.5));

  // 고래가 살짝 둥실둥실
  const baseUpdate = attachUpdate(g).userData.update;
  g.userData.update = (t) => {
    baseUpdate(t);
    wg.position.y = 0.95 + Math.sin(t * 1.6) * 0.03;
    wg.rotation.z = Math.sin(t * 1.1) * 0.04;
    tail.rotation.x = -0.6 + Math.sin(t * 2.2) * 0.12;
  };
  return g;
}

export const FOUNTAINS = { 1: createFountainF1, 2: createFountainF2, 3: createFountainF3 };
