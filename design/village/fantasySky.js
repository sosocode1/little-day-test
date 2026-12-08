// LITTLE DAY 판타지 하늘 시안 (게임 미연결 디자인 파일)
// - 하늘 돔: 4단 그라데이션(지평선 → 낮은 하늘 → 중간 → 꼭대기) + 해/달 빛무리
// - 별: Points 1개 (노을 끝 ~ 밤)
// - 오로라 리본(안 2): 반투명 띠 2개, 셰이더로 일렁임 (밤·노을)
// - 구름: 완전히 불투명한 몽글몽글 구름. 윗면은 밝은 색, 아랫면은 시간대 색으로 물든다
// 무거운 라이브러리 없이 three.js 기본 기능만 사용
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

// 시간대별 팔레트. variant 1 = 꿈빛 그라데이션, 2 = 1 + 오로라·큰 달 행성
export const SKY_PRESETS = {
  day: {
    top: 0x3d8ff0, mid: 0x72c3ff, low: 0xb8ecff, horizon: 0xffe6f2,
    glow: 0xfff3c4, glowDir: [-0.5, 0.55, -0.6], glowStrength: 0.8,
    stars: 0, aurora: 0,
    cloudTop: 0xffffff, cloudBottom: 0xd9e6ff, cloudEmissive: 0.25,
    hemiSky: 0xffffff, hemiGround: 0xe9d8c8, hemi: 1.05, sun: 0xfff1dd, sunInt: 1.9, fog: 0xcfeaf7,
  },
  sunset: {
    top: 0x3b2a7a, mid: 0x8a4fc4, low: 0xff7fa8, horizon: 0xffc36b,
    glow: 0xffd27a, glowDir: [0.15, 0.12, -1.0], glowStrength: 1.2,
    stars: 0.45, aurora: 0.25,
    cloudTop: 0xffe1ef, cloudBottom: 0xff8a7a, cloudEmissive: 0.35,
    hemiSky: 0xffc9d8, hemiGround: 0x8a5a8a, hemi: 0.95, sun: 0xffa36b, sunInt: 1.3, fog: 0xc77fb0,
  },
  night: {
    top: 0x0e1240, mid: 0x26267a, low: 0x4a3f9e, horizon: 0x48b9c9,
    glow: 0xb8a8ff, glowDir: [-0.37, 0.51, -0.78], glowStrength: 0.5,
    stars: 1, aurora: 1,
    cloudTop: 0x9aa4e6, cloudBottom: 0x5a4f9e, cloudEmissive: 0.3,
    hemiSky: 0x7f86d6, hemiGround: 0x2a2550, hemi: 0.9, sun: 0x9fb4ff, sunInt: 0.55, fog: 0x2e2c78,
  },
};

const skyVert = `
  varying vec3 vDir;
  void main() {
    vDir = normalize(position);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;
const skyFrag = `
  uniform vec3 uTop, uMid, uLow, uHorizon, uGlow, uGlowDir;
  uniform float uGlowStrength;
  varying vec3 vDir;
  void main() {
    vec3 d = normalize(vDir);
    float h = clamp(d.y, 0.0, 1.0);
    vec3 c = mix(uHorizon, uLow, smoothstep(0.0, 0.12, h));
    c = mix(c, uMid, smoothstep(0.08, 0.32, h));
    c = mix(c, uTop, smoothstep(0.28, 0.75, h));
    // 해/달 빛무리 (넓게 + 좁게)
    float g = max(dot(d, normalize(uGlowDir)), 0.0);
    c = mix(c, uGlow, clamp((pow(g, 4.0) * 0.45 + pow(g, 40.0) * 0.7) * uGlowStrength, 0.0, 0.9));
    // 지평선 아래는 지평선 색 유지
    if (d.y < 0.0) c = uHorizon;
    gl_FragColor = vec4(c, 1.0);
    #include <colorspace_fragment>
  }
`;

const auroraVert = `
  varying vec2 vUv;
  void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
`;
const auroraFrag = `
  uniform float uTime, uStrength;
  uniform vec3 uColA, uColB;
  varying vec2 vUv;
  void main() {
    float x = vUv.x * 10.0;
    // 커튼처럼 위아래로 늘어진 빛 줄기 + 천천히 흔들림
    float wave = sin(x * 1.3 + uTime * 0.35) * 0.08 + sin(x * 3.1 - uTime * 0.2) * 0.04;
    float y = vUv.y - 0.35 - wave;
    float body = smoothstep(-0.25, 0.0, y) * (1.0 - smoothstep(0.0, 0.55, y)); // 아래는 또렷, 위로 갈수록 흐려짐
    float streak = 0.55 + 0.45 * sin(vUv.x * 140.0 + sin(vUv.x * 30.0 + uTime * 0.3) * 2.0);
    float edge = smoothstep(0.0, 0.18, vUv.x) * smoothstep(1.0, 0.82, vUv.x); // 양 끝 부드럽게 (이음새 없음)
    vec3 col = mix(uColA, uColB, clamp(y * 1.6 + 0.3, 0.0, 1.0));
    gl_FragColor = vec4(col, body * streak * edge * uStrength * 0.55);
  }
`;

export function createFantasySky(scene, { preset = 'day', variant = 1 } = {}) {
  const P = SKY_PRESETS[preset];
  const group = new THREE.Group();
  group.name = 'fantasy-sky';

  // 1) 하늘 돔
  const uni = {
    uTop: { value: new THREE.Color(P.top) },
    uMid: { value: new THREE.Color(P.mid) },
    uLow: { value: new THREE.Color(P.low) },
    uHorizon: { value: new THREE.Color(P.horizon) },
    uGlow: { value: new THREE.Color(P.glow) },
    uGlowDir: { value: new THREE.Vector3(...P.glowDir) },
    uGlowStrength: { value: P.glowStrength },
  };
  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(140, 32, 20),
    new THREE.ShaderMaterial({ uniforms: uni, vertexShader: skyVert, fragmentShader: skyFrag, side: THREE.BackSide, depthWrite: false, fog: false })
  );
  dome.renderOrder = -100;
  dome.frustumCulled = false;
  group.add(dome);
  scene.background = new THREE.Color(P.mid);
  scene.fog.color.set(P.fog);

  // 2) 별 (반짝이는 크기 다른 점들)
  if (P.stars > 0) {
    const N = 420;
    const pos = new Float32Array(N * 3);
    const col = new Float32Array(N * 3);
    const tints = [new THREE.Color(0xffffff), new THREE.Color(0xfff1b8), new THREE.Color(0xc9d8ff), new THREE.Color(0xffc9e8)];
    let seed = 7;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < N; i++) {
      const a = rnd() * Math.PI * 2;
      const minY = preset === 'sunset' ? 0.55 : 0.12; // 노을엔 하늘 꼭대기에만 별
      const y = minY + rnd() * (1 - minY);
      const r = Math.sqrt(1 - y * y);
      pos.set([Math.cos(a) * r * 130, y * 130, Math.sin(a) * r * 130], i * 3);
      const t = tints[i % 4];
      const k = (0.5 + rnd() * 0.5) * P.stars;
      col.set([t.r * k, t.g * k, t.b * k], i * 3);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const stars = new THREE.Points(g, new THREE.PointsMaterial({ size: 1.3, vertexColors: true, fog: false, transparent: true, depthWrite: false, sizeAttenuation: true }));
    stars.renderOrder = -90;
    group.add(stars);
  }

  // 3) 큰 달 / 행성 (안 2) — 밤·노을에 하늘 한쪽에 떠 있는 판타지 천체
  if (variant === 2 && preset !== 'day') {
    const planet = new THREE.Group();
    const body = new THREE.Mesh(new THREE.SphereGeometry(9, 32, 20), new THREE.MeshBasicMaterial({ color: preset === 'night' ? 0xf3e9ff : 0xffd9c2, fog: false }));
    planet.add(body);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(14, 0.9, 8, 64), new THREE.MeshBasicMaterial({ color: preset === 'night' ? 0xb9a4ff : 0xffb3c8, fog: false, transparent: true, opacity: 0.85 }));
    ring.rotation.x = Math.PI / 2.4;
    ring.scale.set(1, 1, 0.25);
    planet.add(ring);
    // 크레이터 대신 동그란 무늬
    for (const [x, y, r] of [[-3, 2, 1.8], [3.5, -1.5, 1.3], [0.5, 4.5, 1.0]]) {
      const spot = new THREE.Mesh(new THREE.CircleGeometry(r, 20), new THREE.MeshBasicMaterial({ color: preset === 'night' ? 0xdcd0ff : 0xffc0a8, fog: false }));
      spot.position.set(x, y, 8.9);
      planet.add(spot);
    }
    planet.position.set(-45, 62, -95);
    planet.lookAt(0, 0, 0);
    planet.renderOrder = -80;
    group.add(planet);
  }

  // 4) 오로라 리본 (안 2)
  const auroras = [];
  if (variant === 2 && P.aurora > 0) {
    const specs = [
      { r: 110, y: 52, h: 46, rotY: 0.2, a: 0x5cffc8, b: 0xb18cff },
      { r: 118, y: 60, h: 40, rotY: 2.3, a: 0xff8fd8, b: 0x7fd4ff },
    ];
    for (const s of specs) {
      const m = new THREE.ShaderMaterial({
        uniforms: { uTime: { value: 0 }, uStrength: { value: P.aurora }, uColA: { value: new THREE.Color(s.a) }, uColB: { value: new THREE.Color(s.b) } },
        vertexShader: auroraVert, fragmentShader: auroraFrag, transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false,
      });
      const band = new THREE.Mesh(new THREE.CylinderGeometry(s.r, s.r, s.h, 64, 1, true, 0, Math.PI * 0.9), m);
      band.position.y = s.y;
      band.rotation.y = s.rotY;
      band.renderOrder = -85;
      group.add(band);
      auroras.push(m);
    }
  }

  // 5) 불투명 몽글몽글 구름: 덩어리를 하나로 합치고, 아래쪽은 시간대 색으로 물들게 (정점 색 그라데이션)
  const cloudMat = new THREE.MeshStandardMaterial({ vertexColors: true, emissive: 0xffffff, emissiveIntensity: 0, roughness: 1, fog: false });
  cloudMat.onBeforeCompile = (sh) => {
    // 정점 색을 자체 발광에도 섞어 그늘에서도 탁해지지 않게
    sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance = vColor.rgb * ' + P.cloudEmissive.toFixed(2) + ';');
  };
  const cTop = new THREE.Color(P.cloudTop);
  const cBot = new THREE.Color(P.cloudBottom);
  const puffs = [[0, 0.6, 0, 3.0], [2.7, 0.0, 0.3, 2.3], [-2.7, -0.1, -0.2, 2.3], [1.1, 1.8, 0.2, 2.0], [-1.3, 1.5, 0, 1.8], [4.5, -0.5, 0, 1.6], [-4.4, -0.6, 0, 1.5]];
  const parts = puffs.map(([x, y, z, r]) => {
    const g = new THREE.SphereGeometry(1, 16, 12);
    g.scale(r, r * 0.9, r * 0.9);
    g.translate(x, y, z);
    return g;
  });
  const cloudGeo = mergeGeometries(parts);
  {
    const pos = cloudGeo.attributes.position;
    const col = new Float32Array(pos.count * 3);
    const tmp = new THREE.Color();
    for (let i = 0; i < pos.count; i++) {
      const t = THREE.MathUtils.smoothstep(pos.getY(i), -2.4, 1.2); // 아래 → 위
      tmp.copy(cBot).lerp(cTop, t);
      col.set([tmp.r, tmp.g, tmp.b], i * 3);
    }
    cloudGeo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  }
  const cloud = (scale) => {
    const c = new THREE.Mesh(cloudGeo, cloudMat);
    c.scale.setScalar(scale);
    return c;
  };
  const cloudSpecs = [
    [-60, 30, -70, 1.4], [-20, 38, -95, 1.1], [35, 33, -80, 1.5], [75, 28, -50, 1.2],
    [-85, 26, -20, 1.2], [90, 36, 10, 1.0], [-40, 42, 70, 1.2], [30, 30, 85, 1.3], [0, 46, -110, 0.9],
  ];
  for (const [x, y, z, s] of cloudSpecs) {
    const c = cloud(s);
    c.position.set(x, y, z);
    c.lookAt(0, y, 0);
    group.add(c);
  }

  scene.add(group);

  // 조명 색 (게임에서는 dayNightCycle 키프레임이 담당. 시안 미리보기용)
  scene.traverse((o) => {
    if (o.isHemisphereLight) { o.color.set(P.hemiSky); o.groundColor.set(P.hemiGround); o.intensity = P.hemi; }
    if (o.isDirectionalLight) { o.color.set(P.sun); o.intensity = P.sunInt; }
  });

  return {
    group,
    update(t) { for (const m of auroras) m.uniforms.uTime.value = t; },
  };
}
