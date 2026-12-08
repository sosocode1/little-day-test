// LITTLE DAY 낮과 밤 환경 및 조명 관리 모듈 (Day & Night Lighting & Atmosphere)
import * as THREE from 'three';

// 판타지 하늘 시안(fantasySky.js) 팔레트 기준값 (조명·안개는 아래 KEYFRAMES의 기존 게임 값 유지)
const SKY_PALETTES = {
  day: {
    top: 0x3d8ff0,
    mid: 0x72c3ff,
    low: 0xb8ecff,
    horizon: 0xffe6f2,
    glow: 0xfff3c4,
    glowDir: [-0.5, 0.55, -0.6],
    glowStrength: 0.8
  },
  sunset: {
    top: 0x3b2a7a,
    mid: 0x8a4fc4,
    low: 0xff7fa8,
    horizon: 0xffc36b,
    glow: 0xffd27a,
    glowDir: [0.15, 0.12, -1.0],
    glowStrength: 1.2
  },
  night: {
    top: 0x0e1240,
    mid: 0x26267a,
    low: 0x4a3f9e,
    horizon: 0x48b9c9,
    glow: 0xb8a8ff,
    glowDir: [-0.37, 0.51, -0.78],
    glowStrength: 0.5
  }
};

function mixHexColor(hexA, hexB, alpha) {
  return new THREE.Color(hexA).lerp(new THREE.Color(hexB), alpha).getHex();
}

function mixPalette(pA, pB, alpha, overrideDir = null) {
  return {
    skyTop: mixHexColor(pA.top, pB.top, alpha),
    skyMid: mixHexColor(pA.mid, pB.mid, alpha),
    skyLow: mixHexColor(pA.low, pB.low, alpha),
    skyHorizon: mixHexColor(pA.horizon, pB.horizon, alpha),
    skyGlow: mixHexColor(pA.glow, pB.glow, alpha),
    skyGlowDir: overrideDir || [
      pA.glowDir[0] + (pB.glowDir[0] - pA.glowDir[0]) * alpha,
      pA.glowDir[1] + (pB.glowDir[1] - pA.glowDir[1]) * alpha,
      pA.glowDir[2] + (pB.glowDir[2] - pA.glowDir[2]) * alpha
    ],
    skyGlowStrength: pA.glowStrength + (pB.glowStrength - pA.glowStrength) * alpha
  };
}

function paletteFields(p) {
  return {
    skyTop: p.top,
    skyMid: p.mid,
    skyLow: p.low,
    skyHorizon: p.horizon,
    skyGlow: p.glow,
    skyGlowDir: p.glowDir,
    skyGlowStrength: p.glowStrength
  };
}

const WHITE_PALETTE = {
  top: 0xffffff,
  mid: 0xffffff,
  low: 0xffffff,
  horizon: 0xffffff,
  glow: 0xffffff,
  glowDir: [-0.42, 0.32, -0.82],
  glowStrength: 0.75
};

const NIGHT_SKY = paletteFields(SKY_PALETTES.night);
const DAWN_SKY_EARLY = mixPalette(SKY_PALETTES.sunset, WHITE_PALETTE, 0.30, [-0.36, 0.24, -0.88]);
const DAWN_SKY_LATE = mixPalette(SKY_PALETTES.sunset, WHITE_PALETTE, 0.30, [-0.44, 0.38, -0.78]);
const DAY_SKY = paletteFields(SKY_PALETTES.day);
const AFTERNOON_SKY = mixPalette(SKY_PALETTES.day, SKY_PALETTES.sunset, 0.5);
const SUNSET_SKY = paletteFields(SKY_PALETTES.sunset);
const DUSK_SKY = mixPalette(SKY_PALETTES.sunset, SKY_PALETTES.night, 0.5);

// 24시간 색상 및 조명 키프레임 정의
const KEYFRAMES = [
  {
    time: 0.0, // 한밤중 (00:00)
    sky: 0x1c2237,
    ...NIGHT_SKY,
    fog: 0x1c2237,
    hemiSky: 0x364366,
    hemiGround: 0x20253b,
    hemiInt: 0.72,
    dirColor: 0x8ea8e6,
    dirInt: 0.42
  },
  {
    time: 4.5, // 새벽 전 (04:30)
    sky: 0x252a42,
    ...NIGHT_SKY,
    fog: 0x252a42,
    hemiSky: 0x404d73,
    hemiGround: 0x282e47,
    hemiInt: 0.78,
    dirColor: 0x8ea8e6,
    dirInt: 0.44
  },
  {
    time: 5.3, // 새벽 미명 (05:18)
    sky: 0x755e78,
    ...DAWN_SKY_EARLY,
    fog: 0x755e78,
    hemiSky: 0xa285a3,
    hemiGround: 0x644c5a,
    hemiInt: 1.08,
    dirColor: 0xf7beaa,
    dirInt: 0.65
  },
  {
    time: 6.5, // 아침 일출 (06:30)
    sky: 0xfde3d4,
    ...DAWN_SKY_LATE,
    fog: 0xfde3d4,
    hemiSky: 0xfff4eb,
    hemiGround: 0xffd9e4,
    hemiInt: 1.50,
    dirColor: 0xffe4cb,
    dirInt: 0.95
  },
  {
    time: 8.0, // 오전 낮 시작 (08:00) — 또렷한 낮 조명 구간
    sky: 0xfbeee4,
    ...DAY_SKY,
    fog: 0xfbeee4,
    hemiSky: 0xffffff,
    hemiGround: 0xffe3ee,
    hemiInt: 1.05,
    dirColor: 0xfff1dd,
    dirInt: 1.90
  },
  {
    time: 12.0, // 정오 (12:00) — 또렷한 낮 조명 기준
    sky: 0xfbeee4,
    ...DAY_SKY,
    fog: 0xfbeee4,
    hemiSky: 0xffffff,
    hemiGround: 0xffe3ee,
    hemiInt: 1.05,
    dirColor: 0xfff1dd,
    dirInt: 1.90
  },
  {
    time: 16.0, // 오후 낮 유지 (16:00)
    sky: 0xfbeee4,
    ...DAY_SKY,
    fog: 0xfbeee4,
    hemiSky: 0xffffff,
    hemiGround: 0xffe3ee,
    hemiInt: 1.05,
    dirColor: 0xfff1dd,
    dirInt: 1.90
  },
  {
    time: 17.5, // 늦은 오후 골든 아워 (17:30)
    sky: 0xfce4d6,
    ...AFTERNOON_SKY,
    fog: 0xfce4d6,
    hemiSky: 0xffeedb,
    hemiGround: 0xf5c7d5,
    hemiInt: 1.55,
    dirColor: 0xffdbbe,
    dirInt: 1.10
  },
  {
    time: 18.5, // 저녁 노을 (18:30)
    sky: 0xf09d80,
    ...SUNSET_SKY,
    fog: 0xf09d80,
    hemiSky: 0xff9c80,
    hemiGround: 0xd96684,
    hemiInt: 1.30,
    dirColor: 0xff7b56,
    dirInt: 0.90
  },
  {
    time: 19.7, // 황혼 (19:42)
    sky: 0x453754,
    ...DUSK_SKY,
    fog: 0x453754,
    hemiSky: 0x6d567d,
    hemiGround: 0x3f3148,
    hemiInt: 0.92,
    dirColor: 0xa47096,
    dirInt: 0.52
  },
  {
    time: 21.0, // 밤 (21:00)
    sky: 0x1c2237,
    ...NIGHT_SKY,
    fog: 0x1c2237,
    hemiSky: 0x364366,
    hemiGround: 0x20253b,
    hemiInt: 0.72,
    dirColor: 0x8ea8e6,
    dirInt: 0.42
  },
  {
    time: 24.0, // 자정 랩어라운드 (24:00)
    sky: 0x1c2237,
    ...NIGHT_SKY,
    fog: 0x1c2237,
    hemiSky: 0x364366,
    hemiGround: 0x20253b,
    hemiInt: 0.72,
    dirColor: 0x8ea8e6,
    dirInt: 0.42
  }
];

function smoothstep(edge0, edge1, x) {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

// 보간 헬퍼: 두 색상 선형 보간
const _c1 = new THREE.Color();
const _c2 = new THREE.Color();
function lerpColor(hexA, hexB, alpha, target) {
  _c1.setHex(hexA);
  _c2.setHex(hexB);
  target.lerpColors(_c1, _c2, alpha);
  return target;
}

export function createDayNightCycle(scene, timeSystem) {
  // 1. 기본 환경 조명 초기화
  scene.background = new THREE.Color(0xd6efff);
  scene.fog = new THREE.Fog(0xd2ecfc, 36, 95);

  const hemiLight = new THREE.HemisphereLight(0xffffff, 0xffe3ee, 1.05);
  scene.add(hemiLight);

  const mainLight = new THREE.DirectionalLight(0xfff1dd, 1.9);
  mainLight.name = 'celestial-light';
  mainLight.castShadow = true;
  mainLight.shadow.intensity = 0.6;
  mainLight.shadow.mapSize.set(2048, 2048);
  const cam = mainLight.shadow.camera;
  cam.left = cam.bottom = -16;
  cam.right = cam.top = 16;
  cam.near = 1;
  cam.far = 70;
  mainLight.shadow.bias = -0.0005;
  scene.add(mainLight, mainLight.target);

  // 2. 하늘 그라데이션 스카이돔 (지평선 -> 낮은 하늘 -> 중층 -> 상공 4단 그라데이션 + 2겹 해/달 빛무리)
  const skyUniforms = {
    uTopColor: { value: new THREE.Color(SKY_PALETTES.day.top) },
    uMidColor: { value: new THREE.Color(SKY_PALETTES.day.mid) },
    uLowColor: { value: new THREE.Color(SKY_PALETTES.day.low) },
    uHorizonColor: { value: new THREE.Color(SKY_PALETTES.day.horizon) },
    uSunDir: { value: new THREE.Vector3(...SKY_PALETTES.day.glowDir).normalize() },
    uSunGlowColor: { value: new THREE.Color(SKY_PALETTES.day.glow) },
    uSunGlowStrength: { value: SKY_PALETTES.day.glowStrength }
  };

  const skyDomeMat = new THREE.ShaderMaterial({
    uniforms: skyUniforms,
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    vertexShader: `
      varying vec3 vWorldDir;
      void main() {
        vWorldDir = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 uTopColor;
      uniform vec3 uMidColor;
      uniform vec3 uLowColor;
      uniform vec3 uHorizonColor;
      uniform vec3 uSunDir;
      uniform vec3 uSunGlowColor;
      uniform float uSunGlowStrength;
      varying vec3 vWorldDir;

      void main() {
        vec3 dir = normalize(vWorldDir);
        float h = clamp(dir.y, 0.0, 1.0);

        // 지평선(0.0) -> 낮은 하늘(0.12) -> 중층(0.32) -> 상공(0.75) 4단 그라데이션
        vec3 col = mix(uHorizonColor, uLowColor, smoothstep(0.0, 0.12, h));
        col = mix(col, uMidColor, smoothstep(0.08, 0.32, h));
        col = mix(col, uTopColor, smoothstep(0.28, 0.75, h));

        // 해/달 빛무리 (넓은 빛 + 작고 진한 빛 두 겹)
        if (uSunGlowStrength > 0.001) {
          float g = max(dot(dir, normalize(uSunDir)), 0.0);
          float glowAmt = clamp((pow(g, 4.0) * 0.45 + pow(g, 40.0) * 0.7) * uSunGlowStrength, 0.0, 0.9);
          col = mix(col, uSunGlowColor, glowAmt);
        }

        // 지평선 아래는 지평선 색 유지
        if (dir.y < 0.0) col = uHorizonColor;

        gl_FragColor = vec4(col, 1.0);
        #include <colorspace_fragment>
      }
    `
  });

  const skyDome = new THREE.Mesh(new THREE.SphereGeometry(75, 32, 24), skyDomeMat);
  skyDome.name = 'sky-dome';
  skyDome.renderOrder = -100;
  skyDome.frustumCulled = false;
  scene.add(skyDome);

  // 3. 하늘의 태양 & 달 3D 천체 오브젝트 생성 (클레이 토이 스타일)
  const skyGroup = new THREE.Group();
  skyGroup.name = 'celestial-sky';

  const sunGroup = new THREE.Group();
  const sunMat = new THREE.MeshBasicMaterial({ color: 0xfff0a8, fog: false });
  const sunMesh = new THREE.Mesh(new THREE.SphereGeometry(1.8, 18, 14), sunMat);
  const sunHaloInnerMat = new THREE.MeshBasicMaterial({
    color: 0xffe9a0,
    transparent: true,
    opacity: 0.5,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
    fog: false
  });
  const sunHaloOuterMat = new THREE.MeshBasicMaterial({
    color: 0xffe9a0,
    transparent: true,
    opacity: 0.2,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
    fog: false
  });
  const sunHalo = new THREE.Group();
  sunHalo.add(
    new THREE.Mesh(new THREE.RingGeometry(1.75, 2.6, 32), sunHaloInnerMat),
    new THREE.Mesh(new THREE.RingGeometry(2.6, 3.9, 32), sunHaloOuterMat)
  );
  sunGroup.add(sunMesh, sunHalo);
  skyGroup.add(sunGroup);

  const moonGroup = new THREE.Group();
  const moonMat = new THREE.MeshBasicMaterial({ color: 0xf4f3e6, fog: false });
  const moonMesh = new THREE.Mesh(new THREE.SphereGeometry(1.5, 18, 14), moonMat);
  const moonGlowMat = new THREE.MeshBasicMaterial({
    color: 0xd0ddff,
    transparent: true,
    opacity: 0.35,
    side: THREE.DoubleSide,
    fog: false
  });
  const moonGlow = new THREE.Mesh(new THREE.RingGeometry(1.7, 2.7, 24), moonGlowMat);
  moonGroup.add(moonMesh, moonGlow);
  skyGroup.add(moonGroup);

  scene.add(skyGroup);

  // 현재 보간된 색상 객체들 (GC 방지용 인스턴스 재사용)
  const currentSkyColor = new THREE.Color();
  const currentSkyTop = new THREE.Color();
  const currentSkyMid = new THREE.Color();
  const currentSkyLow = new THREE.Color();
  const currentSkyHorizon = new THREE.Color();
  const currentGlowColor = new THREE.Color();
  const currentGlowDir = new THREE.Vector3();
  const sunGlowDirTmp = new THREE.Vector3();
  const currentFogColor = new THREE.Color();
  const currentHemiSky = new THREE.Color();
  const currentHemiGround = new THREE.Color();
  const currentDirColor = new THREE.Color();

  const baseSky = new THREE.Color();
  const baseFog = new THREE.Color();
  const gradTop = new THREE.Color();
  const gradMid = new THREE.Color();
  const gradLow = new THREE.Color();
  const gradHorizon = new THREE.Color();
  const tintedColor = new THREE.Color();
  let lastDayFactor = 1.0;

  // 밤·노을 등 악천후 시 4색 그라데이션에 날씨 틴트 적용 + 채도를 회색 쪽으로 자연스럽게 눌러 줌
  function applyWeatherDesat(src, skyTint, badWeather, target) {
    target.setRGB(src.r * skyTint.r, src.g * skyTint.g, src.b * skyTint.b);
    if (badWeather > 0.0001) {
      const luma = target.r * 0.2126 + target.g * 0.7152 + target.b * 0.0722;
      const desat = badWeather * 0.55;
      target.r += (luma - target.r) * desat;
      target.g += (luma - target.g) * desat;
      target.b += (luma - target.b) * desat;
    }
    return target;
  }

  return {
    sun: mainLight,
    hemiLight,
    skyGroup,
    skyDome,

    getDayFactor() {
      return lastDayFactor;
    },

    setIndoor(isIndoor) {
      skyDome.visible = !isIndoor;
      skyGroup.visible = !isIndoor;
    },

    // 매 프레임 시간 및 플레이어 위치 기반 환경 갱신 (날씨 모디파이어 지원)
    update(playerPos, weatherMod = null) {
      const time = timeSystem.getTime() % 24.0;

      // 1. 키프레임 보간 파라미터 계산
      let kPrev = KEYFRAMES[0];
      let kNext = KEYFRAMES[1];
      for (let i = 0; i < KEYFRAMES.length - 1; i++) {
        if (time >= KEYFRAMES[i].time && time <= KEYFRAMES[i + 1].time) {
          kPrev = KEYFRAMES[i];
          kNext = KEYFRAMES[i + 1];
          break;
        }
      }

      const alpha = Math.max(0, Math.min(1, (time - kPrev.time) / (kNext.time - kPrev.time)));

      // 2. 색상 보간 적용
      lerpColor(kPrev.sky, kNext.sky, alpha, currentSkyColor);
      lerpColor(kPrev.skyTop, kNext.skyTop, alpha, currentSkyTop);
      lerpColor(kPrev.skyMid, kNext.skyMid, alpha, currentSkyMid);
      lerpColor(kPrev.skyLow, kNext.skyLow, alpha, currentSkyLow);
      lerpColor(kPrev.skyHorizon, kNext.skyHorizon, alpha, currentSkyHorizon);
      lerpColor(kPrev.skyGlow, kNext.skyGlow, alpha, currentGlowColor);
      currentGlowDir.set(
        kPrev.skyGlowDir[0] + (kNext.skyGlowDir[0] - kPrev.skyGlowDir[0]) * alpha,
        kPrev.skyGlowDir[1] + (kNext.skyGlowDir[1] - kPrev.skyGlowDir[1]) * alpha,
        kPrev.skyGlowDir[2] + (kNext.skyGlowDir[2] - kPrev.skyGlowDir[2]) * alpha
      ).normalize();
      const glowStrength = kPrev.skyGlowStrength + (kNext.skyGlowStrength - kPrev.skyGlowStrength) * alpha;

      lerpColor(kPrev.fog, kNext.fog, alpha, currentFogColor);
      lerpColor(kPrev.hemiSky, kNext.hemiSky, alpha, currentHemiSky);
      lerpColor(kPrev.hemiGround, kNext.hemiGround, alpha, currentHemiGround);
      lerpColor(kPrev.dirColor, kNext.dirColor, alpha, currentDirColor);

      const hemiInt = kPrev.hemiInt + (kNext.hemiInt - kPrev.hemiInt) * alpha;
      const dirInt = kPrev.dirInt + (kNext.dirInt - kPrev.dirInt) * alpha;

      // 낮 비중 계산 (07:30~17:00 = 1.0, 밤 = 0.0, 새벽/황혼 부드럽게 전환)
      let dayFactor = 0.0;
      if (time >= 7.5 && time <= 17.0) {
        dayFactor = 1.0;
      } else if (time >= 5.5 && time < 7.5) {
        dayFactor = smoothstep(5.5, 7.5, time);
      } else if (time > 17.0 && time <= 19.5) {
        dayFactor = 1.0 - smoothstep(17.0, 19.5, time);
      }
      lastDayFactor = dayFactor;

      // 3. 씬 배경, 스카이돔, 안개 및 조명 적용 (날씨 모디파이어 결합)
      skyDome.position.set(playerPos.x, 0, playerPos.z);

      if (weatherMod) {
        baseSky.setRGB(
          currentSkyColor.r * weatherMod.skyTint.r,
          currentSkyColor.g * weatherMod.skyTint.g,
          currentSkyColor.b * weatherMod.skyTint.b
        );
        baseFog.setRGB(
          currentFogColor.r * weatherMod.fogTint.r,
          currentFogColor.g * weatherMod.fogTint.g,
          currentFogColor.b * weatherMod.fogTint.b
        );

        const override = weatherMod.daySkyOverride ?? 0.0;
        const fogBlend = Math.max(0, Math.min(1, 1.0 - override));
        const clearSky = weatherMod.clearSky !== undefined
          ? weatherMod.clearSky
          : Math.max(0, Math.min(1, (weatherMod.sunGlowStrength ?? 0) / 0.92));
        const badWeather = 1.0 - clearSky;

        // 4색 판타지 그라데이션 + 밤/노을 악천후 시 회색 채도 억제
        applyWeatherDesat(currentSkyTop, weatherMod.skyTint, badWeather, gradTop);
        applyWeatherDesat(currentSkyMid, weatherMod.skyTint, badWeather, gradMid);
        applyWeatherDesat(currentSkyLow, weatherMod.skyTint, badWeather, gradLow);
        applyWeatherDesat(currentSkyHorizon, weatherMod.skyTint, badWeather, gradHorizon);

        // 안개(foggy / setStoryFog) 시 override=0에 맞춰 기존 균일 파스텔 안개 하늘 유지
        if (fogBlend > 0.0001) {
          gradTop.lerp(baseSky, fogBlend);
          gradMid.lerp(baseSky, fogBlend);
          gradLow.lerp(baseSky, fogBlend);
          gradHorizon.lerp(baseSky, fogBlend);
        }

        // 흐림·비일 때는 기존처럼 daySkyOverride * dayFactor로 weatherMod 하늘색 쪽으로 보간
        // (맑음일 때는 노을/새벽에 낮 하늘색이 섞여 탁해지지 않도록 키프레임 4색 그라데이션 그대로 유지)
        const weatherSkyBlend = override * dayFactor * badWeather;
        const weatherLow = weatherMod.skyLow || weatherMod.skyMid;

        skyUniforms.uTopColor.value.lerpColors(gradTop, weatherMod.skyTop, weatherSkyBlend);
        skyUniforms.uMidColor.value.lerpColors(gradMid, weatherMod.skyMid, weatherSkyBlend);
        skyUniforms.uLowColor.value.lerpColors(gradLow, weatherLow, weatherSkyBlend);
        skyUniforms.uHorizonColor.value.lerpColors(gradHorizon, weatherMod.skyHorizon, weatherSkyBlend);

        const fogSkyBlend = override * dayFactor;
        scene.background.copy(skyUniforms.uMidColor.value);
        scene.fog.color.lerpColors(baseFog, weatherMod.dayFog, fogSkyBlend);
        scene.fog.near = weatherMod.fogNear;
        scene.fog.far = weatherMod.fogFar;

        // 낮 시간에 맞춘 방향광/환경광 색감 보정 (안개는 0xffffff 곱셈으로 무변경)
        tintedColor.copy(currentHemiSky).multiply(weatherMod.hemiSkyTint);
        hemiLight.color.lerpColors(currentHemiSky, tintedColor, dayFactor);

        tintedColor.copy(currentHemiGround).multiply(weatherMod.hemiGroundTint);
        hemiLight.groundColor.lerpColors(currentHemiGround, tintedColor, dayFactor);
        hemiLight.intensity = hemiInt * weatherMod.hemiMult;

        tintedColor.copy(currentDirColor).multiply(weatherMod.dirColorTint);
        mainLight.color.lerpColors(currentDirColor, tintedColor, dayFactor);
        mainLight.intensity = dirInt * weatherMod.dirMult;

        const weatherGlowAtten = Math.max(0, Math.min(1, (weatherMod.sunGlowStrength ?? 0.92) / 0.92));
        skyUniforms.uSunGlowColor.value.copy(currentGlowColor);
        skyUniforms.uSunDir.value.copy(currentGlowDir);
        skyUniforms.uSunGlowStrength.value = glowStrength * weatherGlowAtten;
      } else {
        scene.background.copy(currentSkyMid);
        scene.fog.color.copy(currentFogColor);
        skyUniforms.uTopColor.value.copy(currentSkyTop);
        skyUniforms.uMidColor.value.copy(currentSkyMid);
        skyUniforms.uLowColor.value.copy(currentSkyLow);
        skyUniforms.uHorizonColor.value.copy(currentSkyHorizon);
        skyUniforms.uSunGlowColor.value.copy(currentGlowColor);
        skyUniforms.uSunDir.value.copy(currentGlowDir);
        skyUniforms.uSunGlowStrength.value = glowStrength;

        hemiLight.color.copy(currentHemiSky);
        hemiLight.groundColor.copy(currentHemiGround);
        hemiLight.intensity = hemiInt;

        mainLight.color.copy(currentDirColor);
        mainLight.intensity = dirInt;
      }

      // 4. 태양 & 달 궤도 공전 위치 계산
      const sunAngle = ((time - 6.0) / 24.0) * Math.PI * 2;
      const orbitRadius = 48.0;
      const orbitHeight = 32.0;

      const sunX = -Math.cos(sunAngle) * orbitRadius;
      const sunY = Math.sin(sunAngle) * orbitHeight;
      const sunZ = Math.sin(sunAngle) * 8.0 - 10.0;

      sunGroup.position.set(sunX, sunY, sunZ);
      sunGlowDirTmp.set(sunX, sunY, sunZ).normalize();
      const followSun = smoothstep(-4.0, 6.0, sunY);
      skyUniforms.uSunDir.value.copy(currentGlowDir).lerp(sunGlowDirTmp, followSun).normalize();
      sunHalo.lookAt(playerPos.x, playerPos.y, playerPos.z);
      const glowFactor = weatherMod ? weatherMod.sunGlowStrength : 1.0;
      sunGroup.visible = sunY > -4.0 && glowFactor > 0.05;
      sunHaloInnerMat.opacity = 0.5 * glowFactor;
      sunHaloOuterMat.opacity = 0.2 * glowFactor;

      // 달은 태양 반대편 (위상차 180도) — 밤 방향광 궤도는 유지하고 기존 작은 달 메시만 숨김(고리 달 표시)
      const moonX = -sunX;
      const moonY = -sunY;
      const moonZ = -sunZ - 10.0;

      moonGroup.position.set(moonX, moonY, moonZ);
      moonGlow.lookAt(playerPos.x, playerPos.y, playerPos.z);
      moonGroup.visible = false;
      const moonVisibility = weatherMod ? Math.max(0.25, 1.0 - (weatherMod.rainIntensity || 0) * 0.7) : 1.0;
      moonGlowMat.opacity = 0.35 * moonVisibility;

      // 천체 그룹의 중심을 플레이어 상공으로 부드럽게 추적
      skyGroup.position.set(playerPos.x, 0, playerPos.z);

      // 5. 방향광(Directional Light) 위치 및 타겟 설정
      const isDaytime = sunY >= 0;
      const lightSource = isDaytime ? sunGroup.position : moonGroup.position;

      const snapX = Math.round(playerPos.x / 2) * 2;
      const snapZ = Math.round(playerPos.z / 2) * 2;

      mainLight.target.position.set(snapX, 0, snapZ);

      const dirNorm = lightSource.clone().normalize();
      const lightDistance = 24.0;
      mainLight.position.set(
        snapX + dirNorm.x * lightDistance,
        Math.max(10.0, lightDistance * Math.abs(dirNorm.y)),
        snapZ + dirNorm.z * lightDistance
      );

      const shadowFactor = weatherMod?.shadowMult ?? 1.0;
      mainLight.shadow.intensity = (isDaytime ? 0.6 : 0.32) * shadowFactor;
    }
  };
}
