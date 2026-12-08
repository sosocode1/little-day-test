// LITTLE DAY 판타지 하늘 장식 모듈 (별, 고리 달 행성, 오로라 커튼)
// - 참고 시안: design/village/fantasySky.js (variant 2)
// - 카메라 far(100), 하늘 돔 반지름(75), 구름 반지름(34~48) 사이(반지름 57~68)에 시야각 비율을 유지해 배치
// - 하늘 돔보다 앞(-90 ~ -79), 불투명 구름(-5, depthWrite: true)보다 뒤에 그려짐
import * as THREE from 'three';

function smoothstep(edge0, edge1, x) {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

const starVert = `
  attribute vec3 color;
  uniform float uSize;
  varying vec3 vColor;
  varying float vNormY;
  void main() {
    vColor = color;
    vNormY = normalize(position).y;
    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    gl_PointSize = clamp(uSize * (300.0 / max(1.0, -mvPosition.z)), 1.5, 7.0);
    gl_Position = projectionMatrix * mvPosition;
  }
`;

const starFrag = `
  uniform float uOpacity;
  uniform float uMinY;
  varying vec3 vColor;
  varying float vNormY;
  void main() {
    float dist = length(gl_PointCoord - vec2(0.5));
    if (dist > 0.5) discard;
    float shape = smoothstep(0.5, 0.12, dist);
    float yMask = smoothstep(uMinY - 0.08, uMinY + 0.08, vNormY);
    float alpha = shape * yMask * uOpacity;
    if (alpha < 0.01) discard;
    gl_FragColor = vec4(vColor, alpha);
    #include <colorspace_fragment>
  }
`;

const auroraVert = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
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

// 노을(복숭아색) / 밤(연보라) 고리 달 색상 (fantasySky.js 값 그대로)
const PLANET_SUNSET = {
  body: new THREE.Color(0xffd9c2),
  ring: new THREE.Color(0xffb3c8),
  spot: new THREE.Color(0xffc0a8)
};
const PLANET_NIGHT = {
  body: new THREE.Color(0xf3e9ff),
  ring: new THREE.Color(0xb9a4ff),
  spot: new THREE.Color(0xdcd0ff)
};

export function createFantasySkyExtras(scene) {
  const group = new THREE.Group();
  group.name = 'fantasy-sky-extras';
  scene.add(group);

  // =====================================================================
  // 1. 별 (Points 420개 — 밤 전체, 노을엔 하늘 위쪽만 약하게)
  // =====================================================================
  const STAR_COUNT = 420;
  const starPos = new Float32Array(STAR_COUNT * 3);
  const starCol = new Float32Array(STAR_COUNT * 3);
  const starTints = [
    new THREE.Color(0xffffff),
    new THREE.Color(0xfff1b8),
    new THREE.Color(0xc9d8ff),
    new THREE.Color(0xffc9e8)
  ];
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const STAR_RADIUS = 68;
  for (let i = 0; i < STAR_COUNT; i++) {
    const a = rnd() * Math.PI * 2;
    const y = 0.08 + rnd() * (1 - 0.08);
    const r = Math.sqrt(1 - y * y);
    starPos.set([Math.cos(a) * r * STAR_RADIUS, y * STAR_RADIUS, Math.sin(a) * r * STAR_RADIUS], i * 3);
    const t = starTints[i % 4];
    const k = 0.5 + rnd() * 0.5;
    starCol.set([t.r * k, t.g * k, t.b * k], i * 3);
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
  starGeo.setAttribute('color', new THREE.BufferAttribute(starCol, 3));

  const dpr = typeof window !== 'undefined' ? Math.min(window.devicePixelRatio || 1, 2) : 1;
  const starUniforms = {
    uSize: { value: 0.95 * dpr },
    uOpacity: { value: 0.0 },
    uMinY: { value: 0.12 }
  };
  const starMat = new THREE.ShaderMaterial({
    uniforms: starUniforms,
    vertexShader: starVert,
    fragmentShader: starFrag,
    transparent: true,
    depthWrite: false,
    fog: false
  });
  const stars = new THREE.Points(starGeo, starMat);
  stars.name = 'fantasy-stars';
  stars.renderOrder = -90;
  stars.frustumCulled = false;
  stars.visible = false;
  group.add(stars);

  // =====================================================================
  // 2. 오로라 커튼 2장 (밤에 세게, 노을엔 약하게 0.25, uTime 일렁임)
  //    게임 카메라(FOV 50°, MIN_PITCH 0.1) 시야 상단(고도 8°~22°)에 드리우도록 높이 배치
  // =====================================================================
  const auroraSpecs = [
    { r: 57, y: 15.5, h: 20, rotY: 0.2, a: 0x5cffc8, b: 0xb18cff },
    { r: 61, y: 18.0, h: 18, rotY: 2.3, a: 0xff8fd8, b: 0x7fd4ff }
  ];
  const auroras = [];
  for (const s of auroraSpecs) {
    const mat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uStrength: { value: 0 },
        uColA: { value: new THREE.Color(s.a) },
        uColB: { value: new THREE.Color(s.b) }
      },
      vertexShader: auroraVert,
      fragmentShader: auroraFrag,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      fog: false
    });
    const band = new THREE.Mesh(
      new THREE.CylinderGeometry(s.r, s.r, s.h, 64, 1, true, 0, Math.PI * 0.9),
      mat
    );
    band.position.y = s.y;
    band.rotation.y = s.rotY;
    band.renderOrder = -85;
    band.frustumCulled = false;
    band.visible = false;
    group.add(band);
    auroras.push({ mesh: band, mat });
  }

  // =====================================================================
  // 3. 고리 달린 큰 달 행성 (노을 복숭아색 <-> 밤 연보라, 낮 숨김)
  // =====================================================================
  const planet = new THREE.Group();
  planet.name = 'fantasy-ringed-moon';

  // 투명 패스에서 구름(불투명 패스, 거리 34~48)보다 뒤에 그려지되,
  // 행성 본체(body)가 고리(ring) 뒤쪽 절반을 자연스럽게 가리도록 body에만 depthWrite 적용
  const bodyMat = new THREE.MeshBasicMaterial({
    color: PLANET_NIGHT.body.clone(),
    fog: false,
    transparent: true,
    opacity: 0.0,
    depthWrite: true
  });
  const body = new THREE.Mesh(new THREE.SphereGeometry(9, 32, 20), bodyMat);
  body.renderOrder = -81;
  body.frustumCulled = false;
  planet.add(body);

  const ringMat = new THREE.MeshBasicMaterial({
    color: PLANET_NIGHT.ring.clone(),
    fog: false,
    transparent: true,
    opacity: 0.0,
    depthWrite: false
  });
  const ring = new THREE.Mesh(new THREE.TorusGeometry(14, 0.9, 8, 64), ringMat);
  ring.rotation.x = Math.PI / 2.4;
  ring.scale.set(1, 1, 0.25);
  ring.renderOrder = -79;
  ring.frustumCulled = false;
  planet.add(ring);

  const spotMat = new THREE.MeshBasicMaterial({
    color: PLANET_NIGHT.spot.clone(),
    fog: false,
    transparent: true,
    opacity: 0.0,
    depthWrite: false
  });
  for (const [x, y, r] of [[-3, 2, 1.8], [3.5, -1.5, 1.3], [0.5, 4.5, 1.0]]) {
    const spot = new THREE.Mesh(new THREE.CircleGeometry(r, 20), spotMat);
    spot.position.set(x, y, 8.9);
    spot.renderOrder = -80;
    spot.frustumCulled = false;
    planet.add(spot);
  }

  // 게임 카메라 시야(최대 고도 약 19°) 안에서 지평선 위로 웅장하게 보이면서 구름(34~48) 뒤에 놓이도록 거리 59, 고도 ~14°에 배치
  planet.scale.setScalar(0.38);
  planet.position.set(-22, 14.5, -53);
  planet.lookAt(0, 0, 0);
  planet.renderOrder = -80;
  planet.visible = false;
  group.add(planet);

  let isIndoorState = false;
  let animTime = 0;
  let lastNowMs = typeof performance !== 'undefined' ? performance.now() : 0;

  function setIndoor(isIndoor) {
    isIndoorState = !!isIndoor;
    if (isIndoorState) {
      group.visible = false;
    }
  }

  function update(time, dayFactor, weatherMod = null, dt = null, playerPos = null) {
    if (isIndoorState) {
      group.visible = false;
      return;
    }

    if (typeof dt === 'number' && Number.isFinite(dt)) {
      animTime += dt;
    } else if (typeof performance !== 'undefined') {
      const now = performance.now();
      const step = Math.min(0.05, Math.max(0, (now - lastNowMs) / 1000));
      lastNowMs = now;
      animTime += step;
    } else {
      animTime += 0.016;
    }

    if (playerPos) {
      group.position.set(playerPos.x, 0, playerPos.z);
    }

    // 맑음 계수: 맑음 1.0, 흐림·비·안개(setStoryFog 포함) -> 0.0으로 서서히 숨김
    let clearSky = 1.0;
    if (weatherMod) {
      if (typeof weatherMod.clearSky === 'number') {
        clearSky = Math.max(0, Math.min(1, weatherMod.clearSky));
      } else {
        const glow = weatherMod.sunGlowStrength ?? 0;
        const override = weatherMod.daySkyOverride ?? 1;
        clearSky = smoothstep(0.15, 0.85, glow) * Math.max(0, Math.min(1, override));
      }
    }

    const normTime = ((time % 24.0) + 24.0) % 24.0;
    const nightness = Math.max(0, Math.min(1, 1.0 - dayFactor));

    if (nightness <= 0.005 || clearSky <= 0.005) {
      group.visible = false;
      stars.visible = false;
      planet.visible = false;
      for (const a of auroras) a.mesh.visible = false;
      return;
    }

    group.visible = true;

    // 깊은 밤 비중 (18.5 노을 = 0.0 -> 20.5~04.5 밤 = 1.0 -> 06.5 새벽 = 0.0)
    let deepNight = 0.0;
    if (normTime >= 20.5 || normTime <= 4.5) {
      deepNight = 1.0;
    } else if (normTime > 18.5 && normTime < 20.5) {
      deepNight = smoothstep(18.5, 20.5, normTime);
    } else if (normTime > 4.5 && normTime < 6.5) {
      deepNight = 1.0 - smoothstep(4.5, 6.5, normTime);
    }

    // 1) 별: 노을(18.5시, nightness≈0.648)엔 하늘 위쪽만 0.45 강도, 밤엔 전체 1.0 강도
    const starOpacity = nightness * (0.694 + 0.306 * deepNight) * clearSky;
    stars.visible = starOpacity > 0.01;
    if (stars.visible) {
      starUniforms.uOpacity.value = starOpacity;
      starUniforms.uMinY.value = 0.24 - 0.16 * deepNight;
    }

    // 2) 오로라: 노을(18.5시)엔 0.25, 밤엔 1.0, 낮·악천후 숨김
    const auroraStrength = nightness * (0.386 + 0.614 * deepNight) * clearSky;
    const auroraVisible = auroraStrength > 0.01;
    for (const a of auroras) {
      a.mesh.visible = auroraVisible;
      if (auroraVisible) {
        a.mat.uniforms.uTime.value = animTime;
        a.mat.uniforms.uStrength.value = auroraStrength;
      }
    }

    // 3) 고리 달: 노을~밤~새벽 표시, 노을 복숭아색 <-> 밤 연보라 보간
    const planetAlpha = smoothstep(0.0, 0.55, nightness) * clearSky;
    planet.visible = planetAlpha > 0.01;
    if (planet.visible) {
      bodyMat.color.lerpColors(PLANET_SUNSET.body, PLANET_NIGHT.body, deepNight);
      ringMat.color.lerpColors(PLANET_SUNSET.ring, PLANET_NIGHT.ring, deepNight);
      spotMat.color.lerpColors(PLANET_SUNSET.spot, PLANET_NIGHT.spot, deepNight);

      bodyMat.opacity = planetAlpha;
      ringMat.opacity = 0.85 * planetAlpha;
      spotMat.opacity = planetAlpha;
    }
  }

  return {
    group,
    setIndoor,
    update
  };
}
